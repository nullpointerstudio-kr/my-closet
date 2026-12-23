import { authed, deleteItem, readBody } from './_lib.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!authed(req, res)) return;
  const { id } = await readBody(req);
  if (!/^[A-Za-z0-9_-]+$/.test(id || '')) return res.status(400).json({ error: 'id 오류' });
  res.json({ deleted: await deleteItem(id) });
}
