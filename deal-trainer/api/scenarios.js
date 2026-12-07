import { scenariosHandler } from '../lib/handlers.js';

export default function handler(req, res) {
  const { status, json } = scenariosHandler(req.query);
  res.status(status).json(json);
}
