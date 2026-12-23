import { authed, loadItems, loadPlan, savePlan, claude, slim, cleanIds, readBody } from './_lib.js';
export const config = { maxDuration: 300 };
const MAX_OUTFITS = 12; // 바꾸면 README '할 수 있는 것'의 개수도 같이 고친다
// 본문: {}  → 코디+부족한 옷 다시 짜기 / { trip: "도쿄 3박 4일, 12월" } → 여행 짐 추가 / { removeTrip: "..." }
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!authed(req, res)) return;
  const body = await readBody(req);
  const [items, plan] = await Promise.all([loadItems(), loadPlan()]);
  const ids = new Set(items.map(x => x.id));
  const closet = JSON.stringify(slim(items));
  try {
    if (body.removeTrip) {
      plan.trips = plan.trips.filter(t => t.trip !== body.removeTrip);
    } else if (body.trip) {
      if (!items.length) return res.status(400).json({ error: '옷장이 비어 있어요' });
      const t = await claude(
        '너는 개인 스타일리스트다. 아래 옷장에 있는 옷만으로 여행 짐을 싸라.\n' +
        `여행: ${body.trip}\n옷장(JSON): ${closet}\n` +
        'JSON 하나만 답해: {"title":"짧은 제목","summary":"한두 문장",' +
        '"days":[{"label":"1일 차","title":"코디 이름","itemIds":[...],"why":"한 줄"}],' +
        '"packList":[옷 id...],"missing":["옷장에 없어서 따로 챙길 것"]}. ' +
        '같은 옷을 여러 날 돌려 입어 짐을 최소로 해라. 한국어 문장은 쉬운 존댓말(~요)로, 가운데점 문자는 쓰지 마. 날씨에 맞는 옷(예: 겨울 신발)이 옷장에 없으면 summary 에 솔직히 적고 missing 에 넣어라. itemIds 는 반드시 옷장의 id 만.');
      t.trip = body.trip;
      t.days = cleanIds(t.days, ids);
      t.packList = (t.packList || []).filter(i => ids.has(i));
      plan.trips = [...plan.trips.filter(x => x.trip !== body.trip), t];
    } else {
      if (items.length < 2) return res.status(400).json({ error: '옷이 2벌 이상 있어야 코디를 짤 수 있어요' });
      const r = await claude(
        '너는 개인 스타일리스트다. 아래 옷장의 옷만 조합해서 코디를 짜고, 옷장의 빈 곳을 찾아라.\n' +
        `옷장(JSON): ${closet}\n` +
        'JSON 하나만 답해: {"outfits":[{"title":"예: 코듀로이 자켓, 올블랙","desc":"두 문장 이내",' +
        '"occasion":"출근|데이트|주말|여행|모임 중","itemIds":[...]}],' +
        '"gaps":[{"item":"없는 옷","why":"이게 있으면 코디가 몇 개 더 늘어나는지 근거","pairsWith":[id...]}]}. ' +
        `코디는 가능한 만큼 최대 ${MAX_OUTFITS}개,` + ' 각 코디는 상의(또는 니트)+하의+신발을 기본으로, 계절이 맞게. ' +
        'itemIds, pairsWith 는 반드시 옷장의 id 만. 한국어 문장은 쉬운 존댓말(~요)로, 가운데점 문자는 쓰지 마.');
      plan.outfits = cleanIds(r.outfits, ids).slice(0, MAX_OUTFITS); // 프롬프트만으로는 개수가 보장되지 않아 서버에서 자른다
      plan.gaps = (r.gaps || []).map(g => ({ ...g, pairsWith: (g.pairsWith || []).filter(i => ids.has(i)) }));
      plan.updatedAt = new Date().toISOString();
    }
    await savePlan(plan);
    res.json({ plan });
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: String(e.message || e) });
  }
}
