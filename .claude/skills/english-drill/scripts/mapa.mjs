#!/usr/bin/env node
// Gera "English/5 - Meus Erros/Mapa Mental/Mapa Mental dos Erros.html" (e o .pdf) a partir do
// Perfil de Erros + Caderno de Erros. Rode sempre por último, junto de padroes.pl.
//
// Uso (da raiz do repo):  node --no-warnings .claude/skills/english-drill/scripts/mapa.mjs [--sem-pdf]
// Regras do mapa:
//  - cartões = os 8 padrões com mais erros ABERTOS (padrão novo entra sozinho; o que zera sai);
//  - cada cartão mostra a regra, o truque e os erros reais mais recentes do aluno;
//  - "▼2" / "▲1" = variação dos erros abertos desde a última geração (estado em .mapa-estado.json);
//  - padrões sem erro aberto vão para a faixa "Dominados"; os demais abertos, para "Em observação";
//  - ideias de #novo com 2+ ocorrências aparecem como "Candidatos".
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '../../../..');
const dirIng = path.join(raiz, 'English', '5 - Meus Erros');
const dirMapa = path.join(dirIng, 'Mapa Mental');
const htmlPath = path.join(dirMapa, 'Mapa Mental dos Erros.html');
const pdfPath = path.join(dirMapa, 'Mapa Mental dos Erros.pdf');
const estadoPath = path.join(dirMapa, '.mapa-estado.json');
const semPdf = process.argv.includes('--sem-pdf');

const ler = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const limpa = (s) => esc(s.replace(/\*\*/g, '').replace(/\*/g, '').trim());

// ---- conteúdo fixo dos padrões (vem das 14 aulas; faltando, usa só o Perfil) ----
let aulas = {};
try {
  const req = createRequire(import.meta.url);
  const lista = req(path.join(raiz, 'English', '5 - Meus Erros', 'Aulas PowerPoint', '_gerador', 'dados.js'));
  for (const a of lista) aulas[a.n] = a;
} catch { /* sem aulas: segue só com o Perfil */ }

// ---- Perfil: tabela de padrões e candidatos ----
const perfil = ler(path.join(dirIng, 'Perfil de Erros.md'));
const dataPerfil = (perfil.match(/Última atualização: (\S+)/) || [])[1] || '';
const padroes = [];
const candidatos = [];
let secao = '';
for (const l of perfil.split('\n')) {
  if (/^## Padrões/.test(l)) secao = 'p';
  else if (/^## Candidatos/.test(l)) secao = 'c';
  else if (/^## /.test(l)) secao = '';
  if (!l.startsWith('|')) continue;
  const c = l.split('|').slice(1, -1).map((x) => x.trim());
  if (secao === 'p' && /^\d+$/.test(c[0])) {
    padroes.push({ n: +c[0], nome: limpa(c[1]), vezes: +c[c.length - 2], abertos: +c[c.length - 1], reais: [], dominados: 0 });
  } else if (secao === 'c' && c.length >= 3 && !/^-+$/.test(c[0]) && c[0] !== 'Ideia') {
    candidatos.push({ ideia: limpa(c[0]), vezes: +c[c.length - 1] || 0 });
  }
}

// ---- Caderno: erros reais por padrão (abertos primeiro, mais novos primeiro) ----
const re = /^- \[( |x)\] ((?:#\w+ )+)· (\S+) · \*\*(.+?)\*\* — (.*?) \((\d{4}-\d\d-\d\d)\)( ×(\d+))?(.*)$/;
const itens = [];
let secCad = '';
for (const l of ler(path.join(dirIng, 'Caderno de Erros.md')).split('\n')) {
  if (/^## /.test(l)) secCad = l.slice(3).trim();
  if (secCad === 'Em observação') continue; // consertado na hora, ainda em observação: não é erro aberto
  const m = l.match(re);
  if (!m) continue;
  const corpo = m[5];
  const e = corpo.match(/❌\s*(.*?)\s*→\s*✅\s*(.*?)(?:\s+—\s+💡|$)/);
  if (!e) continue;
  const pega = (s) => s.split(' / ')[0].replace(/\.\.\./g, '…').trim();
  itens.push({
    tags: m[2].trim().split(' ').map((t) => t.replace('#p', '')),
    dom: m[1] === 'x', data: m[6], n: +(m[8] || 1),
    ruim: pega(e[1]), bom: pega(e[2]),
  });
}
for (const p of padroes) {
  const meus = itens.filter((i) => i.tags.includes(String(p.n)));
  p.dominados = meus.filter((i) => i.dom).length;
  p.reais = meus.filter((i) => !i.dom).sort((a, b) => b.data.localeCompare(a.data) || b.n - a.n).slice(0, 3);
}

// ---- estado anterior (para ▲▼) ----
let antes = {};
try { antes = JSON.parse(fs.readFileSync(estadoPath, 'utf8')).abertos || {}; } catch { /* primeira vez */ }
const delta = (p) => {
  if (!(p.n in antes)) return '';
  const d = p.abertos - antes[p.n];
  return d === 0 ? '' : d < 0 ? ` <i class="dn">▼${-d}</i>` : ` <i class="up">▲${d}</i>`;
};

// ---- seleção ----
const abertos = padroes.filter((p) => p.abertos > 0).sort((a, b) => b.abertos - a.abertos || b.vezes - a.vezes);
const cards = abertos.slice(0, 8);
const resto = abertos.slice(8);
const dominados = padroes.filter((p) => p.abertos === 0);
const totalAbertos = abertos.reduce((s, p) => s + p.abertos, 0);

// ---- HTML ----
const card = (p, i) => {
  const a = aulas[p.n];
  const titulo = a ? limpa(a.nome) : p.nome;
  let h = `    <section class="card c${i + 1}">\n      <h2><b>${i + 1}</b> ${titulo} <small>#${p.n} · ${p.abertos} abertos${delta(p)} · ${p.vezes}×</small></h2>\n      <ul>\n`;
  if (a) {
    h += `        <li><span class="x">${esc(a.errado)}</span></li>\n        <li><span class="ok">${esc(a.certo)}</span></li>\n`;
    for (const r of a.regras.slice(0, 2)) h += `        <li><b>${esc(r.t.replace(/^\d+\.\s*/, ''))}:</b> ${esc(r.d)}</li>\n`;
  } else {
    h += `        <li>${p.nome}</li>\n`;
  }
  if (p.reais.length) {
    h += `        <li class="meus">Os meus, ainda abertos:</li>\n`;
    for (const r of p.reais) h += `        <li><span class="x">${esc(r.ruim)}</span> → <span class="ok">${esc(r.bom)}</span></li>\n`;
  }
  h += `      </ul>\n`;
  if (a && a.truque) h += `      <div class="tip">${esc(a.truque)}</div>\n`;
  return h + `    </section>\n`;
};

const prioridades = cards.slice(0, 3).map((p, i) => {
  const a = aulas[p.n];
  return `        <li>${i + 1}. ${a ? limpa(a.nome) : p.nome} <span>#${p.n} · ${p.abertos} erros abertos</span></li>`;
}).join('\n');

const pos = Math.min(4, Math.ceil(cards.length / 2));
const blocos = cards.map(card);
const hub = `    <div class="hub" id="hub">
      <h1>Meus erros de inglês</h1>
      <p>${abertos.length} padrões abertos · ${totalAbertos} erros abertos · ${esc(dataPerfil)}</p>
      <ol>
${prioridades}
      </ol>
    </div>
`;
const mapa = [...blocos.slice(0, pos), hub, ...blocos.slice(pos)].join('\n');

const faixas = [];
if (resto.length) faixas.push(`<p class="faixa"><b>Em observação</b> (ainda abertos, fora do top 8): ${resto.map((p) => `#${p.n} ${(aulas[p.n] ? limpa(aulas[p.n].nome) : p.nome)} (${p.abertos})`).join(' · ')}</p>`);
const cand = candidatos.filter((c) => c.vezes >= 2);
if (cand.length) faixas.push(`<p class="faixa"><b>Candidatos a padrão</b> (2+ ocorrências): ${cand.map((c) => `${c.ideia} (${c.vezes}×)`).join(' · ')}</p>`);
faixas.push(dominados.length
  ? `<p class="faixa ok-f"><b>Dominados 🏆</b> (zeraram os erros abertos): ${dominados.map((p) => `#${p.n} ${aulas[p.n] ? limpa(aulas[p.n].nome) : p.nome}`).join(' · ')}</p>`
  : `<p class="faixa ok-f"><b>Dominados 🏆</b> nenhum ainda. Quando um padrão zerar os erros abertos, ele sai do mapa e aparece aqui.</p>`);

const css = fs.readFileSync(path.join(aqui, 'mapa.css'), 'utf8');
const script = `{
  const map = document.getElementById('map'), svg = document.getElementById('lines'), hub = document.getElementById('hub');
  const draw = () => {
    const m = map.getBoundingClientRect(), h = hub.getBoundingClientRect();
    const hx = h.left + h.width / 2 - m.left, hy = h.top + h.height / 2 - m.top;
    svg.innerHTML = [...map.querySelectorAll('.card')].map(c => {
      const r = c.getBoundingClientRect(), cx = r.left + r.width / 2 - m.left, cy = r.top + r.height / 2 - m.top;
      const col = getComputedStyle(c).getPropertyValue('--c').trim();
      const qx = (hx + cx) / 2 + (cy - hy) * 0.12, qy = (hy + cy) / 2 - (cx - hx) * 0.12;
      return '<path d="M' + hx + ' ' + hy + ' Q' + qx + ' ' + qy + ' ' + cx + ' ' + cy + '" fill="none" stroke="' + col + '" stroke-width="5" stroke-linecap="round" opacity=".75"/>';
    }).join('');
  };
  new ResizeObserver(draw).observe(map);
  window.addEventListener('beforeprint', draw); window.addEventListener('afterprint', draw);
  if (document.fonts) document.fonts.ready.then(draw);
}`;

const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mapa dos Meus Erros</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Nunito:wght@400;600;800&display=swap" rel="stylesheet">
<!-- GERADO por .claude/skills/english-drill/scripts/mapa.mjs a partir do Perfil e do Caderno. Não edite à mão. -->
<style>
${css}
</style>
</head>
<body>
<main class="sheet">
  <div class="map" id="map">
    <svg id="lines" aria-hidden="true"></svg>

${mapa}
  </div>
  <div class="faixas">
${faixas.map((f) => '    ' + f).join('\n')}
  </div>
  <p class="how">Como estudar: cubra os ✓ com a mão, leia o ✗ e corrija em voz alta. O mapa se refaz ao fim de cada sessão: padrão que zera sai do mapa; padrão novo ou que cresce entra. ▼ = menos erros abertos desde a última vez; ▲ = mais.</p>
</main>
<script>
${script}
</script>
</body>
</html>
`;

fs.mkdirSync(dirMapa, { recursive: true });
fs.writeFileSync(htmlPath, html);
fs.writeFileSync(estadoPath, JSON.stringify({ data: dataPerfil, abertos: Object.fromEntries(padroes.map((p) => [p.n, p.abertos])) }, null, 1));

// ---- PDF (Edge ou Chrome, se existirem) ----
let pdf = 'sem PDF';
if (!semPdf) {
  const cands = [
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  ];
  const nav = cands.find((c) => fs.existsSync(c));
  if (nav) {
    const r = spawnSync(nav, ['--headless', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=8000',
      `--print-to-pdf=${pdfPath}`, 'file:///' + htmlPath.replace(/\\/g, '/')], { timeout: 60000 });
    pdf = r.status === 0 && fs.existsSync(pdfPath) ? 'PDF atualizado' : 'PDF falhou';
  }
}
console.log(`🗺️ Mapa mental: ${cards.length} cartões · ${abertos.length} padrões abertos · ${dominados.length} dominados · ${pdf}`);
