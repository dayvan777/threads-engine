import { turnHandler } from '../lib/handlers.js';

export const config = { maxDuration: 60 };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const { status, json } = await turnHandler(req.body);
  res.status(status).json(json);
}
