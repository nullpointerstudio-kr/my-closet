import { authed, loadItems, loadPlan, planner } from './_lib.js';
export default async function handler(req, res) {
  if (!authed(req, res)) return;
  const [items, plan] = await Promise.all([loadItems(), loadPlan()]);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ items, plan, planner: planner().name });
}
