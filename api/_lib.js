// 공통: 인증, OpenAI(태그, 플랫레이), OpenRouter(Claude), Blob 저장
import { put, list, del } from '@vercel/blob';
import { timingSafeEqual, createHash } from 'node:crypto';

export const IMG_MODEL = process.env.CLOSET_IMG_MODEL || 'gpt-image-2.5-sunburst';
export const TAG_MODEL = process.env.CLOSET_TAG_MODEL || 'gpt-4.1-mini';
export const PLAN_MODEL = process.env.CLOSET_PLAN_MODEL || 'anthropic/claude-sonnet-5.6';
const FIELDS = ['id', 'name', 'category', 'color', 'season', 'style', 'warmth', 'notes'];

const h = s => createHash('sha256').update(String(s)).digest();
// 비밀번호는 12자 이상만 허용: 요청 횟수 제한이 없어서 짧은 숫자 비밀번호는 대입 공격으로 뚫린다
export function authed(req, res) {
  const pass = (process.env.CLOSET_PASS || '').trim(); // 환경 변수 끝 공백·줄바꿈 때문에 영영 안 맞는 일 방지 (화면도 trim 함)
  if (pass.length < 12) { res.status(500).json({ error: 'CLOSET_PASS 를 12자 이상으로 설정해 주세요' }); return false; }
  if (!timingSafeEqual(h(String(req.headers['x-closet-pass'] || '').trim()), h(pass))) { res.status(401).json({ error: '비밀번호가 틀렸어요' }); return false; }
  return true;
}

export const FLAT_PROMPT =
  'Recreate exactly this garment as a premium e-commerce flat-lay product photo. ' +
  'The garment is perfectly steamed, wrinkle-free and laid flat, front view, symmetric, centered, ' +
  'filling about 80% of the frame, on a pure white (#FFFFFF) seamless background with a very soft natural shadow. ' +
  'Keep the exact color, fabric texture, prints, graphics, text, logos, buttons, zippers, pockets and proportions. ' +
  'Remove hanger, hands, people, furniture and everything else. Only this one item, no props, no added text.';
export const SHOE_PROMPT =
  'Recreate exactly these shoes as a premium e-commerce product photo: the pair placed neatly side by side, ' +
  '3/4 top view, clean and new-looking, centered on a pure white (#FFFFFF) seamless background with a soft shadow. ' +
  'Keep exact color, material, logos and shape. Remove everything else. No added text.';
export const TAG_PROMPT =
  '이 옷 사진을 보고 JSON 하나만 답해. 키: ' +
  'name(한국어 짧은 상품명, 예: "카키 MA-1 항공점퍼"), ' +
  'category(정확히 하나: 아우터|상의|니트|셔츠|하의|원피스|신발|모자|가방|액세서리), ' +
  'color(주색 1~2개 배열, 반드시 이 목록의 단어만: 검정|흰색|아이보리|회색|네이비|파랑|하늘|데님|초록|카키|베이지|갈색|빨강|버건디|분홍|노랑|주황|보라), colorHex(주색 #RRGGBB), ' +
  'season(배열, 봄|여름|가을|겨울), style(배열, 캐주얼|미니멀|스트릿|포멀|스포티|빈티지 중), ' +
  'warmth(1~5, 5가 가장 따뜻), notes(로고, 프린트, 소재 특징 한 줄). 가운데점 문자는 쓰지 마.';

async function okJson(r, what) {
  const t = await r.text();
  if (!r.ok) throw new Error(`${what} ${r.status}: ${t.slice(0, 300)}`);
  return JSON.parse(t);
}

export async function tag(jpg) {
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: TAG_MODEL, response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: [
        { type: 'text', text: TAG_PROMPT },
        { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + jpg.toString('base64') } },
      ] }],
    }),
  });
  const d = await okJson(r, '태그');
  return JSON.parse(d.choices[0].message.content);
}

export async function flatlay(jpg, category) {
  const fd = new FormData();
  fd.append('model', IMG_MODEL);
  fd.append('prompt', category === '신발' ? SHOE_PROMPT : FLAT_PROMPT);
  fd.append('size', '1024x1024');
  fd.append('quality', 'medium');
  fd.append('image', new Blob([jpg], { type: 'image/jpeg' }), 'raw.jpg');
  const r = await fetch('https://api.openai.com/v1/images/edits', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: fd,
  });
  const d = await okJson(r, '플랫레이');
  return { png: Buffer.from(d.data[0].b64_json, 'base64'), usage: d.usage };
}

// 코디·여행 짐을 짜는 모델: OPENROUTER_API_KEY 가 있으면 Claude, 없으면 OpenAI 키 하나로 GPT 가 짠다
export const planner = () => process.env.OPENROUTER_API_KEY
  ? { name: 'Claude', model: PLAN_MODEL } : { name: 'GPT', model: process.env.CLOSET_PLAN_MODEL_OPENAI || 'gpt-5.4-mini' };
export async function claude(prompt) {
  const p = planner();
  const or = p.name === 'Claude';
  const r = await fetch(or ? 'https://openrouter.ai/api/v1/chat/completions' : 'https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${or ? process.env.OPENROUTER_API_KEY : process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: p.model, messages: [{ role: 'user', content: prompt }], ...(or ? {} : { response_format: { type: 'json_object' } }) }),
  });
  const d = await okJson(r, p.name);
  const m = d.choices[0].message.content.match(/\{[\s\S]*\}/);
  if (!m) throw new Error(`${p.name} 답에 JSON 없음`);
  return JSON.parse(m[0]);
}

// 옷 사진과 meta 는 옷마다 새 id 경로라 덮어쓸 일이 없다. 같은 경로를 다시 쓰는 데이터(계획 등)는 savePlan 방식을 써라.
export const putFile = (path, body, type) =>
  put(path, body, { access: 'public', contentType: type, addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 0 });

async function readUrl(url) {
  const r = await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' });
  return r.ok ? r.json() : null;
}

export async function loadItems() {
  const out = [];
  let cursor;
  do {
    const r = await list({ prefix: 'meta/', cursor, limit: 1000 });
    out.push(...r.blobs);
    cursor = r.cursor;
  } while (cursor);
  const items = await Promise.all(out.map(b => readUrl(b.url)));
  return items.filter(Boolean).sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
}

// 계획은 덮어쓰지 않고 매번 새 파일로 쓴다. 같은 경로를 덮어쓰면 Blob CDN 이 옛 내용이나 404 를 돌려줘서
// (실측: 4번 중 4번 옛값/404) 다음 저장이 빈 계획 위에 덮어써 코디가 날아간다.
const EMPTY = () => ({ outfits: [], trips: [], gaps: [] });
async function planBlobs() {
  const r = await list({ prefix: 'plan/', limit: 1000 });
  return r.blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
}
export async function loadPlan() {
  const [newest] = await planBlobs();
  if (!newest) return EMPTY();
  const p = await readUrl(newest.url);
  if (!p) throw new Error('계획 파일을 못 읽었어요. 잠시 뒤 다시 해 주세요');
  return p;
}
export async function savePlan(plan) {
  const b = await put(`plan/${Date.now()}.json`, JSON.stringify(plan), { access: 'public', contentType: 'application/json', addRandomSuffix: true });
  const old = (await planBlobs()).filter(x => x.url !== b.url).slice(4).map(x => x.url); // 최근 5개만 남김
  if (old.length) await del(old);
}

export async function deleteItem(id) {
  const r = await list({ prefix: `items/${id}` });
  const m = await list({ prefix: `meta/${id}.json` });
  const urls = [...r.blobs, ...m.blobs].map(b => b.url);
  if (urls.length) await del(urls);
  return urls.length;
}

export const slim = items => items.map(x => Object.fromEntries(FIELDS.map(k => [k, x[k]])));

export function cleanIds(objs, ids, key = 'itemIds') {
  return (objs || []).map(o => ({ ...o, [key]: (o[key] || []).filter(i => ids.has(i)) })).filter(o => o[key].length);
}

export async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return JSON.parse(Buffer.concat(chunks).toString() || '{}');
}
