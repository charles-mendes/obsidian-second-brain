#!/usr/bin/env node
// English Hub — chat local que usa o Claude Code (sua assinatura) por baixo, com a skill /english-drill.
// Sem API key e sem dependências. Uso:  node English/App/servidor.mjs   (ou o "Iniciar English Hub.bat")
//
// Como funciona: cada mensagem vira uma chamada `claude -p ... --resume <sessão>` na raiz do repositório,
// então a skill, o Caderno, o Perfil e os scripts funcionam exatamente como no terminal. A saída é
// transmitida (SSE) para o navegador. Ao fim de cada resposta o dashboard é regenerado.
//
// Segurança: escuta só em 127.0.0.1, exige um token (cookie) gerado a cada inicialização e confere Host/Origin,
// porque quem fala com este servidor consegue pedir ao Claude para ler e gravar arquivos seus.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '..', '..');
const PORTA = +process.env.PORT || 4173;
const HOST = '127.0.0.1';
const TOKEN = crypto.randomBytes(24).toString('hex');
const DASH_HTML = path.join(raiz, 'English', 'Dashboard', 'Dashboard de Inglês.html');
const DASH_JSON = path.join(raiz, 'English', 'Dashboard', 'dados.json');
const DASH_JS = path.join(raiz, '.claude', 'skills', 'english-drill', 'scripts', 'dashboard.mjs');
const DIR_ESTADO = path.join(aqui, '.chat');
const F_SESSAO = path.join(DIR_ESTADO, 'sessao.json');
const F_HIST = path.join(DIR_ESTADO, 'historico.json');
const DIR_TMP = path.join(DIR_ESTADO, 'tmp');
const DIR_ESCUTA = path.join(raiz, 'English', '6 - Prática', 'Escuta');
const DIR_VIDEOS = path.join(raiz, 'English', '6 - Prática', 'Vídeos'); // modo video: partes cortadas do YouTube, mesmo formato do escuta
const SEGREDO = crypto.randomBytes(24).toString('hex'); // só os scripts da skill (fala.py/escuta.py) o recebem, por variável de ambiente
fs.mkdirSync(DIR_TMP, { recursive: true });

const lerJson = (f, pad) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return pad; } };
let sessao = lerJson(F_SESSAO, { id: null });
let historico = lerJson(F_HIST, []);
const salvar = () => { fs.writeFileSync(F_SESSAO, JSON.stringify(sessao)); fs.writeFileSync(F_HIST, JSON.stringify(historico.slice(-400))); };

// ── localizar o executável do Claude Code ──
function achaClaude() {
  if (process.env.CLAUDE_BIN) return { cmd: process.env.CLAUDE_BIN, shell: false };
  if (process.platform === 'win32') {
    const exe = path.join(process.env.APPDATA || '', 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe');
    if (fs.existsSync(exe)) return { cmd: exe, shell: false };
    return { cmd: 'claude', shell: true };
  }
  return { cmd: 'claude', shell: false };
}
const CLAUDE = achaClaude();

const FERRAMENTAS = ['Read', 'Edit', 'Write', 'Glob', 'Grep', 'Skill', 'Bash(node:*)', 'Bash(perl:*)', 'Bash(date:*)', 'Bash(git rev-parse:*)', 'Bash(grep:*)', 'Bash(ls:*)', 'Bash(*python*)', 'Bash(powershell:*)'];
const PY_VENV = path.join(process.env.LOCALAPPDATA || '', 'english-drill', 'venv', 'Scripts', 'python.exe').replace(/\\/g, '/');
const SCRIPTS = path.join(raiz, '.claude', 'skills', 'english-drill', 'scripts').replace(/\\/g, '/');
const SISTEMA = 'Rodando scripts Python: NÃO use $VARIÁVEL, $(...) nem redirecionamento (2>/dev/null) no comando Bash, pois isso exige aprovação que este app não pode dar. Use SEMPRE o comando simples com caminhos literais, por exemplo: ' +
  `"${PY_VENV}" "${SCRIPTS}/fala.py" --esperado "texto" (o mesmo vale para escuta.py, video.py e os outros scripts). ` +
  'Você está rodando dentro do app web "English Hub" (chat). O aluno responde pela caixa de texto do navegador e vê o seu texto em Markdown. ' +
  'Siga a skill english-drill normalmente (uma questão por vez, ciclo do erro, gravar no Caderno, rodar os scripts do fim de sessão). ' +
  'Não use a ferramenta de perguntas interativas; pergunte no próprio texto. Nos modos fala, escuta e video os scripts NÃO abrem janelas do Windows: o painel de gravação/áudio aparece aqui no próprio app, dentro da conversa (no chat, nunca solto na lateral). Em TODA pausa entre blocos (☕), além da frase da pausa, escreva numa linha só, entre linhas em branco, o marcador [[pausa:5]]: o app mostra aí um temporizador com o botão "Começar a contar", que conta até 5 minutos. Onde a skill diz "janela", diga "painel" (ex.: "🎙️ Vai aparecer um painel aqui na conversa. Leia o texto em voz alta e clique em Parar."). Avise antes, como a skill manda.';

// ── turno do Claude ──
let ocupado = null; // { child, abortado }

function resumoFerramenta(nome, input = {}) {
  const base = (p) => String(p || '').split(/[\\/]/).pop();
  if (nome === 'Read') return `📖 Lendo ${base(input.file_path)}`;
  if (nome === 'Edit' || nome === 'Write') return `✏️ Gravando ${base(input.file_path)}`;
  if (nome === 'Glob' || nome === 'Grep') return '🔎 Procurando nos arquivos';
  if (nome === 'Skill') return `🎓 Carregando a skill ${input.skill || ''}`.trim();
  if (nome === 'Bash') {
    // nunca mostre o comando: no modo escuta ele contém o texto do áudio (sem spoiler)
    const m = String(input.command || '').match(/scripts\/([\w-]+)\.(mjs|py|pl)/);
    return m ? `⚙️ Rodando ${m[1]}` : '⚙️ Executando comando';
  }
  return `🔧 ${nome}`;
}

function turno(texto, enviar) {
  const args = ['-p', '--output-format', 'stream-json', '--verbose', '--include-partial-messages', '--permission-mode', 'acceptEdits',
    '--allowedTools', FERRAMENTAS.join(','), '--append-system-prompt', SISTEMA];
  if (sessao.id) args.push('--resume', sessao.id);
  const env = { ...process.env, ENGLISH_HUB_URL: `http://${HOST}:${PORTA}`, ENGLISH_HUB_SEGREDO: SEGREDO }; delete env.CLAUDECODE;
  const child = spawn(CLAUDE.cmd, CLAUDE.shell ? args.map((a) => (/[\s"()*|&]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a)) : args, { cwd: raiz, env, shell: CLAUDE.shell, windowsHide: true });
  const est = { child, abortado: false };
  ocupado = est;
  let buf = '', recebeuTexto = false, textoAtual = '', stderr = '';
  const final = { texto: '', acoes: [] };
  const trata = (ev) => {
    if (ev.type === 'system' && ev.subtype === 'init' && ev.session_id) { sessao.id = ev.session_id; salvar(); enviar({ t: 'sessao', id: ev.session_id }); }
    else if (ev.type === 'stream_event') {
      const e = ev.event || {};
      if (e.type === 'content_block_start' && e.content_block?.type === 'text' && final.texto && !final.texto.endsWith('\n\n')) { final.texto += '\n\n'; enviar({ t: 'texto', v: '\n\n' }); }
      if (e.type === 'content_block_delta' && e.delta?.type === 'text_delta') { recebeuTexto = true; final.texto += e.delta.text; enviar({ t: 'texto', v: e.delta.text }); }
    } else if (ev.type === 'assistant') {
      for (const b of ev.message?.content || []) if (b.type === 'tool_use') { const r = resumoFerramenta(b.name, b.input); final.acoes.push(r); enviar({ t: 'acao', v: r }); }
    } else if (ev.type === 'result') {
      if (!recebeuTexto && ev.result) { final.texto = ev.result; enviar({ t: 'texto', v: ev.result }); }
      enviar({ t: 'fim', erro: !!ev.is_error, ms: ev.duration_ms, custo: ev.total_cost_usd, negadas: (ev.permission_denials || []).map((d) => d.tool_name).filter(Boolean) });
      if (ev.is_error && ev.result && !final.texto) final.texto = '⚠️ ' + ev.result;
    }
  };
  child.stdout.on('data', (d) => {
    buf += d.toString('utf8'); let i;
    while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!l) continue; try { trata(JSON.parse(l)); } catch { /* linha parcial */ } }
  });
  child.stderr.on('data', (d) => { stderr += d.toString('utf8'); });
  child.stdin.end(texto);
  return new Promise((resolve) => child.on('close', (codigo) => {
    ocupado = null;
    if (est.abortado) enviar({ t: 'fim', erro: false, parado: true });
    else if (codigo !== 0 && !final.texto) { final.texto = '⚠️ O Claude Code terminou com erro' + (stderr ? ':\n\n```\n' + stderr.slice(-600) + '\n```' : '.') ; enviar({ t: 'texto', v: final.texto }); enviar({ t: 'fim', erro: true }); }
    resolve(final);
  }));
}

function atualizaPainel() {
  return new Promise((ok) => execFile(process.execPath, ['--no-warnings', DASH_JS], { cwd: raiz, timeout: 60000 }, () => ok()));
}

// ── mídia no navegador (gravar a fala e tocar o áudio da escuta, no lugar das janelas do PC) ──
let atual = null;                 // função que envia eventos ao navegador, enquanto há um turno aberto
const midias = new Map();         // id -> { tipo, resolve?, resultado? }
const novoId = () => crypto.randomBytes(8).toString('hex');
const naEscuta = (rel, ext) => { const p = path.resolve(raiz, String(rel || '')); return [DIR_ESCUTA, DIR_VIDEOS].some((d) => p.startsWith(d + path.sep)) && p.endsWith(ext) ? p : null; };
const urlAudio = (p) => '/api/audio?f=' + encodeURIComponent(path.relative(raiz, p).split(path.sep).join('/'));
function cancelaMidias(soTurno) {
  if (midias.size) console.log('[midia] cancelando', [...midias.keys()].join(','), soTurno ? '(fim do turno ou conexão do chat fechou)' : '(nova conversa)');
  for (const [id, m] of midias) if (m.resolve || !soTurno) { if (m.resolve) m.resolve({ cancelado: true }); midias.delete(id); if (atual) atual({ t: 'midia_fim', id }); }
}
const corpoBuf = (req, max) => new Promise((ok, no) => { const a = []; let n = 0; req.on('data', (d) => { n += d.length; if (n > max) { no(new Error('grande')); req.destroy(); } else a.push(d); }); req.on('end', () => ok(Buffer.concat(a))); });
const gravaJson = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(o)); fs.renameSync(f + '.tmp', f); };

async function interno(req, res, u) {
  if (!igual(req.headers['x-hub-segredo'], SEGREDO)) { res.writeHead(403); return res.end('segredo inválido'); }
  if (req.method !== 'POST') { res.writeHead(405); return res.end(); }
  if (!atual) return json(res, 409, { erro: 'O navegador do English Hub não está esperando.' });
  const b = JSON.parse(await corpo(req) || '{}');
  const id = novoId();
  if (u.pathname === '/interno/fala') {
    const max = Math.max(1, Math.min(+b.max || 180, 480)), silencio = Math.max(1, Math.min(+b.silencio || 2.5, 20));
    const espera = new Promise((resolve) => { midias.set(id, { tipo: 'fala', resolve }); setTimeout(() => resolve({ erro: 'Tempo esgotado esperando a gravação.' }), (max + 90) * 1000).unref(); });
    let fechou = false; res.on('close', () => { if (!fechou && midias.has(id)) { midias.delete(id); atual && atual({ t: 'midia_fim', id }); } });
    atual({ t: 'midia', id, tipo: 'fala', esperado: String(b.esperado || ''), max, silencio });
    const r = await espera; fechou = true; midias.delete(id); atual && atual({ t: 'midia_fim', id });
    return json(res, 200, r);
  }
  if (u.pathname === '/interno/escuta') {
    const normal = naEscuta(b.normal, '.mp3'), lento = naEscuta(b.lento, '.mp3');
    if (!normal || !lento || !fs.existsSync(normal) || !fs.existsSync(lento)) return json(res, 400, { erro: 'Áudio fora da pasta de escuta.' });
    const ev = { t: 'midia', id, tipo: b.modo === 'completo' ? 'completo' : 'frase', titulo: String(b.titulo || '').slice(0, 80), normal: urlAudio(normal), lento: urlAudio(lento) };
    if (ev.tipo === 'completo') {
      const resultado = naEscuta(b.resultado, '.json');
      if (!resultado) return json(res, 400, { erro: 'Arquivo de resultado inválido.' });
      midias.set(id, { tipo: 'completo', resultado });
      atual(ev); return json(res, 200, { ok: true });
    }
    const max = Math.max(1, Math.min(+b.max || 300, 480));
    const espera = new Promise((resolve) => { midias.set(id, { tipo: 'frase', resolve }); setTimeout(() => resolve({ terminou: false }), (max + 30) * 1000).unref(); });
    let fechou = false; res.on('close', () => { if (!fechou && midias.has(id)) { midias.delete(id); atual && atual({ t: 'midia_fim', id }); } });
    atual({ ...ev, max });
    const r = await espera; fechou = true; midias.delete(id); atual && atual({ t: 'midia_fim', id, terminou: !!r.terminou });
    return json(res, 200, r);
  }
  res.writeHead(404); res.end();
}

function servirAudio(req, res, u) {
  const p = naEscuta(u.searchParams.get('f'), '.mp3');
  if (!p || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  const total = fs.statSync(p).size, r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  let ini = 0, fim = total - 1, code = 200;
  if (r && (r[1] || r[2])) { code = 206; if (r[1]) { ini = +r[1]; if (r[2]) fim = Math.min(+r[2], total - 1); } else ini = Math.max(0, total - +r[2]); }
  if (ini > fim || ini >= total) { res.writeHead(416, { 'content-range': `bytes */${total}` }); return res.end(); }
  const h = { 'content-type': 'audio/mpeg', 'accept-ranges': 'bytes', 'content-length': fim - ini + 1, 'cache-control': 'no-store' };
  if (code === 206) h['content-range'] = `bytes ${ini}-${fim}/${total}`;
  res.writeHead(code, h); fs.createReadStream(p, { start: ini, end: fim }).pipe(res);
}

// ── HTTP ──
const cookieTok = (req) => (req.headers.cookie || '').split(/;\s*/).map((c) => c.split('=')).find(([k]) => k === 'eh')?.[1];
const igual = (a, b) => a && b && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const hostOk = (req) => [`${HOST}:${PORTA}`, `localhost:${PORTA}`].includes(req.headers.host);
const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };
const corpo = (req) => new Promise((ok, no) => { let b = ''; req.on('data', (d) => { b += d; if (b.length > 2e5) { no(new Error('grande')); req.destroy(); } }); req.on('end', () => ok(b)); });

const server = http.createServer(async (req, res) => {
  try {
    if (!hostOk(req)) { res.writeHead(403); return res.end('host inválido'); }
    const u = new URL(req.url, `http://${req.headers.host}`);
    if (u.searchParams.get('t')) {       // entrada: troca o token da URL por um cookie e limpa a URL
      if (igual(u.searchParams.get('t'), TOKEN)) { res.writeHead(302, { 'set-cookie': `eh=${TOKEN}; HttpOnly; SameSite=Strict; Path=/`, location: '/' }); return res.end(); }
      res.writeHead(403); return res.end('token inválido');
    }
    if (u.pathname.startsWith('/interno/')) return await interno(req, res, u);
    if (!igual(cookieTok(req), TOKEN)) { res.writeHead(401, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('Acesso negado. Abra o app pelo "Iniciar English Hub" (o link com token aparece no terminal).'); }
    if (req.method === 'POST' && req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) { res.writeHead(403); return res.end('origem inválida'); }

    if (req.method === 'GET' && (u.pathname === '/' || u.pathname === '/index.html')) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); return res.end(fs.readFileSync(path.join(aqui, 'chat.html'))); }
    if (req.method === 'GET' && u.pathname === '/painel') {
      if (!fs.existsSync(DASH_HTML)) await atualizaPainel();
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); return res.end(fs.readFileSync(DASH_HTML));
    }
    if (req.method === 'GET' && (u.pathname === '/mapa' || u.pathname === '/mapa.pdf')) {
      const pdf = u.pathname.endsWith('.pdf'), arq = path.join(raiz, 'English', '5 - Meus Erros', 'Mapa Mental', 'Mapa Mental dos Erros.' + (pdf ? 'pdf' : 'html'));
      if (!fs.existsSync(arq)) { res.writeHead(404); return res.end('Rode o /english-drill para gerar o mapa.'); }
      res.writeHead(200, { 'content-type': pdf ? 'application/pdf' : 'text/html; charset=utf-8', 'cache-control': 'no-store' }); return res.end(fs.readFileSync(arq));
    }
    if (req.method === 'GET' && u.pathname === '/api/audio') return servirAudio(req, res, u);
    const mf = u.pathname.match(/^\/api\/midia\/(\w+)\/fim$/);
    if (req.method === 'POST' && mf) {
      const m = midias.get(mf[1]); if (!m) return json(res, 404, { erro: 'Pedido expirado.' });
      const dados = await corpoBuf(req, 32e6);
      if (/^audio\//.test(req.headers['content-type'] || '') && m.tipo === 'fala') {
        const wav = path.join(DIR_TMP, mf[1] + '.wav'); fs.writeFileSync(wav, dados); m.resolve({ wav });
      } else {
        const o = JSON.parse(dados.toString('utf8') || '{}');
        console.log('[midia] fim recebido', mf[1], JSON.stringify(o));
        if (m.tipo === 'fala') m.resolve(o.erro ? { erro: String(o.erro).slice(0, 200) } : { cancelado: true });
        else if (m.tipo === 'frase') m.resolve({ vezes_tocada: +o.vezes || 0, usou_lento: !!o.lento, terminou: !!o.terminou });
        else if (m.tipo === 'completo') { gravaJson(m.resultado, { vezes_voltou: +o.vezes || 0, usou_lento: !!o.lento, terminou: !!o.terminou }); midias.delete(mf[1]); }
      }
      return json(res, 200, { ok: true });
    }
    if (req.method === 'GET' && u.pathname === '/api/estado') {
      const d = lerJson(DASH_JSON, null);
      return json(res, 200, { historico, sessao: !!sessao.id, ocupado: !!ocupado, kpi: d && d.kpi, plano: d && d.plano, topicoSemana: d && d.topicoSemana, hoje: d && d.hoje });
    }
    if (req.method === 'POST' && u.pathname === '/api/nova') {
      if (ocupado) return json(res, 409, { erro: 'Aguarde a resposta terminar.' });
      sessao = { id: null }; historico = []; salvar(); return json(res, 200, { ok: true });
    }
    if (req.method === 'POST' && u.pathname === '/api/terminal') {   // abre o terminal do PC na pasta do projeto (raiz do repositório)
      const opts = { detached: true, stdio: 'ignore', windowsHide: false, cwd: raiz };
      if (process.platform === 'win32') spawn('cmd.exe', ['/c', 'start', '', '/D', raiz, 'powershell.exe', '-NoExit'], opts).unref();
      else if (process.platform === 'darwin') spawn('open', ['-a', 'Terminal', raiz], opts).unref();
      else spawn('x-terminal-emulator', [], opts).unref();
      return json(res, 200, { ok: true, pasta: raiz });
    }
    if (req.method === 'POST' && u.pathname === '/api/parar') {
      if (ocupado) { ocupado.abortado = true; ocupado.child.kill(); }
      return json(res, 200, { ok: true });
    }
    if (req.method === 'POST' && u.pathname === '/api/enviar') {
      if (ocupado) return json(res, 409, { erro: 'Ainda estou respondendo.' });
      let texto = String(JSON.parse(await corpo(req)).texto || '').trim();
      if (!texto) return json(res, 400, { erro: 'Mensagem vazia.' });
      historico.push({ r: 'u', texto, ts: Date.now() });
      // atalhos "/english-drill x" viram um pedido explícito de uso da skill
      const m = texto.match(/^\/english-drill(?:\s+(.*))?$/i);
      const prompt = m ? `Use a skill english-drill agora${m[1] ? ` com os argumentos: ${m[1]}` : ' sem argumentos (plano do dia)'}.` : texto;
      res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', connection: 'keep-alive' });
      const escreve = (o) => { if (!res.writableEnded) res.write(`data: ${JSON.stringify(o)}\n\n`); };
      let pos = 0; const midiasTurno = [], frasesAbertas = new Map();   // áudios completos e frases concluídas (✓ Pronto) ficam no histórico, na posição do texto em que apareceram
      const enviar = (o) => { if (o.t === 'texto') pos += o.v.length; else if (o.t === 'midia' && o.tipo === 'completo') midiasTurno.push({ tipo: o.tipo, titulo: o.titulo, normal: o.normal, lento: o.lento, pos }); else if (o.t === 'midia' && o.tipo === 'frase') frasesAbertas.set(o.id, o); else if (o.t === 'midia_fim' && o.terminou && frasesAbertas.has(o.id)) { const f = frasesAbertas.get(o.id); midiasTurno.push({ tipo: 'frase', titulo: f.titulo, normal: f.normal, lento: f.lento, pos }); } escreve(o); };
      const hb = setInterval(() => enviar({ t: 'ping' }), 15000);
      atual = enviar; res.on('close', () => { if (atual === enviar) { cancelaMidias(true); atual = null; } });
      const final = await turno(prompt, enviar);
      cancelaMidias(true);
      historico.push({ r: 'a', texto: final.texto, acoes: final.acoes, midias: midiasTurno, ts: Date.now() });
      salvar();
      await atualizaPainel();
      enviar({ t: 'painel', kpi: (lerJson(DASH_JSON, {}) || {}).kpi });
      clearInterval(hb); if (atual === enviar) atual = null; res.end();
      return;
    }
    res.writeHead(404); res.end('não encontrado');
  } catch (e) { if (!res.headersSent) json(res, 500, { erro: String(e.message || e) }); else res.end(); }
});

server.listen(PORTA, HOST, () => {
  const url = `http://${HOST}:${PORTA}/?t=${TOKEN}`;
  console.log(`\n  🎓 English Hub rodando\n  ${url}\n\n  (Feche esta janela para encerrar. O estudo usa a sua assinatura do Claude Code, sem API.)\n`);
  if (!process.argv.includes('--sem-abrir')) {
    if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
    else spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
  }
});
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `A porta ${PORTA} já está em uso (o English Hub já está aberto?). Use PORT=4174 node ...` : e); process.exit(1); });
process.on('SIGINT', () => { if (ocupado) ocupado.child.kill(); process.exit(0); });
