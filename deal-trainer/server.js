// Local server: serves public/ and the same API handlers as the Vercel functions.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scenariosHandler, turnHandler, debriefHandler } from './lib/handlers.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const PORT = Number(process.env.PORT) || 3111;

async function readJson(req) {
  let data = '';
  for await (const chunk of req) {
    data += chunk;
    if (data.length > 200_000) throw new Error('body too large');
  }
  return data ? JSON.parse(data) : {};
}

function send(res, status, json) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(json));
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname === '/api/scenarios') {
      const r = scenariosHandler(Object.fromEntries(url.searchParams));
      return send(res, r.status, r.json);
    }
    if (url.pathname === '/api/turn' || url.pathname === '/api/debrief') {
      if (req.method !== 'POST') return send(res, 405, { error: 'method' });
      const body = await readJson(req);
      const r = url.pathname === '/api/turn' ? await turnHandler(body) : await debriefHandler(body);
      return send(res, r.status, r.json);
    }
    const file = path.normalize(path.join(root, url.pathname === '/' ? 'index.html' : url.pathname));
    if (!file.startsWith(root)) return send(res, 403, { error: 'forbidden' });
    const content = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    res.end(content);
  } catch (err) {
    if (err.code === 'ENOENT') return send(res, 404, { error: 'not found' });
    send(res, 400, { error: 'bad request' });
  }
}).listen(PORT, () => console.log(`Trainer on http://localhost:${PORT}${process.env.TRAINER_MOCK === '1' ? ' (mock mode)' : ''}`));
