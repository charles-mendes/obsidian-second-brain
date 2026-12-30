// Painel Renda Digital - servidor local (Node 18+, sem dependências).
// Dados: data/painel.json  ({ ideas: {id: {...}}, lucros: [{id, ideaId, date, amount, note}] })
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const DATA = path.join(DATA_DIR, 'painel.json');
const PORT = process.env.PORT || 3200;
const IDEIAS = new Set(['kits', 'produto', 'curso', 'saas', 'canal']);

fs.mkdirSync(DATA_DIR, { recursive: true });

function carregar() {
  try { return JSON.parse(fs.readFileSync(DATA, 'utf8')); } catch { return { ideas: {}, lucros: [] }; }
}
function salvar(estado) {
  // escrita atômica: grava num arquivo temporário e troca, para não corromper se o processo cair
  const tmp = DATA + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(estado, null, 2));
  fs.renameSync(tmp, DATA);
  // cópia de segurança diária
  const bak = path.join(DATA_DIR, `painel-${new Date().toLocaleDateString('sv-SE')}.bak.json`);
  if (!fs.existsSync(bak)) fs.copyFileSync(DATA, bak);
}

const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };
const readBody = (req) => new Promise((ok, fail) => {
  let b = '';
  req.on('data', (c) => { b += c; if (b.length > 1e6) { req.destroy(); fail(new Error('corpo grande demais')); } });
  req.on('end', () => { try { ok(b ? JSON.parse(b) : {}); } catch (e) { fail(e); } });
});
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };

// serializa as gravações: uma por vez
let fila = Promise.resolve();
const emFila = (fn) => (fila = fila.then(fn));

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname === '/api/estado' && req.method === 'GET') return json(res, 200, carregar());

    let m = url.pathname.match(/^\/api\/ideias\/([a-z0-9_-]+)$/);
    if (m && req.method === 'PUT') {
      if (!IDEIAS.has(m[1])) return json(res, 404, { erro: 'ideia desconhecida' });
      const body = await readBody(req);
      await emFila(() => { const e = carregar(); e.ideas[m[1]] = body; salvar(e); });
      return json(res, 200, { ok: true });
    }

    if (url.pathname === '/api/lucros' && req.method === 'POST') {
      const b = await readBody(req);
      const amount = Number(b.amount);
      if (!IDEIAS.has(b.ideaId) || !Number.isFinite(amount) || amount === 0 || !/^\d{4}-\d{2}-\d{2}$/.test(b.date || '')) {
        return json(res, 400, { erro: 'lançamento inválido' });
      }
      const rec = { id: crypto.randomUUID(), ideaId: b.ideaId, date: b.date, amount, note: String(b.note || '').slice(0, 300), createdAt: new Date().toISOString() };
      await emFila(() => { const e = carregar(); e.lucros.push(rec); salvar(e); });
      return json(res, 200, rec);
    }

    m = url.pathname.match(/^\/api\/lucros\/([\w-]+)$/);
    if (m && req.method === 'DELETE') {
      await emFila(() => { const e = carregar(); e.lucros = e.lucros.filter((l) => l.id !== m[1]); salvar(e); });
      return json(res, 200, { ok: true });
    }

    // arquivos estáticos
    const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    const file = path.normalize(path.join(PUBLIC, rel));
    if (!file.startsWith(PUBLIC + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('não encontrado'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    json(res, 500, { erro: e.message });
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Painel Renda Digital: http://localhost:${PORT}  (dados em ${DATA})`));
