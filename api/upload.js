import { authed, tag, flatlay, putFile, readBody } from './_lib.js';
export const config = { maxDuration: 300 };
// 본문: { image: "data:image/jpeg;base64,..." }  (폰에서 1536px JPEG 로 줄여서 보냄)
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!authed(req, res)) return;
  const { image } = await readBody(req);
  const b64 = String(image || '').split(',').pop();
  if (!b64) return res.status(400).json({ error: '사진이 없어요' });
  const jpg = Buffer.from(b64, 'base64');
  if (jpg.length > 8e6) return res.status(413).json({ error: '사진이 너무 커요' });
  const id = 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  try {
    const t = await tag(jpg);
    const [{ png, usage }, raw] = await Promise.all([
      flatlay(jpg, t.category),
      putFile(`items/${id}_raw.jpg`, jpg, 'image/jpeg'),
    ]);
    const img = await putFile(`items/${id}.png`, png, 'image/png');
    const item = { ...t, color: [].concat(t.color || []), id, img: img.url, raw: raw.url, createdAt: new Date().toISOString(), usage };
    await putFile(`meta/${id}.json`, JSON.stringify(item), 'application/json');
    res.json({ item });
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: String(e.message || e) });
  }
}
