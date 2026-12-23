// 배포된 내 옷장 앱 점검: 예시 옷 1벌 올리기 → (코디 짜기) → 그 옷 지우기
// 사용: node scripts/smoke.mjs https://<내 앱>.vercel.app '<CLOSET_PASS>' [--no-plan]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [url, pass, flag] = process.argv.slice(2);
if (!url || !pass) {
  console.error("사용: node scripts/smoke.mjs https://<내 앱>.vercel.app '<CLOSET_PASS>' [--no-plan]");
  process.exit(2);
}
const base = url.replace(/\/$/, '');
const call = async (path, body) => {
  const r = await fetch(`${base}/api/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'x-closet-pass': pass, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { error: text.slice(0, 200) }; }
  if (!r.ok) throw new Error(`${path} ${r.status}: ${data.error || text.slice(0, 200)}`);
  return data;
};
const step = async (name, fn) => {
  const t = Date.now();
  const v = await fn();
  console.log(`✓ ${name} (${((Date.now() - t) / 1000).toFixed(1)}초)`);
  return v;
};

let id;
try {
  const c = await step('비밀번호와 저장소 연결', () => call('closet'));
  console.log(`  지금 옷 ${c.items.length}벌, 코디 ${c.plan.outfits.length}개, 코디 모델 ${c.planner}`);
  const img = readFileSync(fileURLToPath(new URL('../docs/sample.jpg', import.meta.url)));
  const { item } = await step('사진 올리기 (태그와 정리본)', () =>
    call('upload', { image: 'data:image/jpeg;base64,' + img.toString('base64') }));
  id = item.id;
  console.log(`  ${item.category} / ${item.name}`);
  const png = await fetch(item.img);
  if (!png.ok) throw new Error(`정리본 이미지를 못 읽음 ${png.status}`);
  if (flag !== '--no-plan' && c.items.length < 1) {
    console.log('- 코디 짜기 건너뜀 (옷이 2벌 이상일 때만 짤 수 있어요)');
  } else if (flag !== '--no-plan') {
    const { plan } = await step('코디 짜기', () => call('plan', {}));
    console.log(`  코디 ${plan.outfits.length}개`);
  }
  await step('예시 옷 지우기', () => call('delete', { id }));
  id = null;
  console.log('OK');
  process.exit(0); // fetch 연결이 남아 있으면 node 가 안 끝나서 명시적으로 종료
} catch (e) {
  console.error('✗', e.message);
  if (id) await call('delete', { id }).catch(() => {});
  process.exit(1);
}
