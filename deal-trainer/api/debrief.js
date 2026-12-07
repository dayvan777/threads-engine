import { debriefHandler } from '../lib/handlers.js';

export const config = { maxDuration: 120 };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const { status, json } = await debriefHandler(req.body);
  res.status(status).json(json);
}
