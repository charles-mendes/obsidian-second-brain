#!/usr/bin/env node
// Perfil de Escuta: conta os erros de ESCUTA (#escuta) por causa (#e1 a #e5) e grava "English/5 - Meus Erros/Perfil de Escuta.md".
// Separado do Perfil de Erros (gramática): aqui o aluno sabe a gramática e falha no ouvido.
// Uso (a partir da raiz do repositório):  node --no-warnings .claude/skills/english-drill/scripts/escuta-perfil.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '..', '..', '..', '..');
const DIR = path.join(raiz, 'English', '5 - Meus Erros');
const CADERNO = path.join(DIR, 'Caderno de Erros.md');
const SAIDA = path.join(DIR, 'Perfil de Escuta.md');

// Causas fixas (a skill marca cada erro de escuta com uma ou duas delas).
const CAUSAS = {
  e1: { nome: 'Final da palavra some (-ed, -s, plural)', como: 'O -ed vira um /t/ ou /d/ rápido e o -s é fraco: *walked* soa "uókt", *works* soa "uérks".', treino: 'Ouça o fim de cada verbo: se a frase está no passado, procure o /t/ ou /d/ no final.' },
  e2: { nome: 'Palavra fraca (a, the, to, of, it, in, and)', como: 'Palavras de função quase perdem a vogal: *to* soa "tâ", *of* soa "âv", *and* soa "ân".', treino: 'Em cada frase, conte primeiro as palavras fortes; as fracas ficam nos buracos entre elas.' },
  e3: { nome: 'Palavras coladas (want to, did you, on it)', como: 'Uma palavra emenda na outra: *did you* soa "dídja", *on it* soa "ó-nít".', treino: 'Ouça de novo no 0.8x e separe onde uma palavra termina e a outra começa.' },
  e4: { nome: 'Contração (I\'ll, he\'s, didn\'t, we\'d)', como: 'A contração é curta: *I\'ll* soa "ail", *he\'s* soa "hiz".', treino: 'Quando faltar uma palavra no que você ouviu, teste se há uma contração escondida.' },
  e5: { nome: 'Sons parecidos (want x one, call x cool, ship x sheep)', como: 'Duas palavras com som quase igual; o contexto decide.', treino: 'Ouça a frase inteira, não a palavra solta: o sentido separa as duas.' },
};
const SEM = { nome: 'Causa ainda não marcada', como: 'Erro de escuta sem a tag #e1 a #e5.', treino: 'Marque a causa na próxima revisão.' };

const re = /^- \[( |x)\] ((?:#\w+ )+)· (.+?) · \*\*(.+?)\*\* — (.*?) \((\d{4}-\d\d-\d\d)[^)]*\)( ×(\d+))?(.*)$/;
const dados = Object.fromEntries([...Object.keys(CAUSAS), 'sem'].map((k) => [k, { vezes: 0, abertos: 0, dominados: 0, itens: [] }]));
let secao = '', total = 0;
for (const l of fs.readFileSync(CADERNO, 'utf8').split(/\r?\n/)) {
  const h = l.match(/^## (.+?)\s*$/); if (h) { secao = h[1]; continue; }
  const m = l.match(re); if (!m) continue;
  const tags = m[2].trim().split(/\s+/).map((t) => t.slice(1));
  if (!tags.includes('escuta')) continue;
  const dom = m[1] === 'x', obs = secao === 'Em observação', n = m[8] ? +m[8] : 1;
  const causas = tags.filter((t) => CAUSAS[t]); if (!causas.length) causas.push('sem');
  const ex = m[5].split(' — 💡 ')[0].replace(/^❌ /, '').replace(/ → ✅ /, ' → ✅ ');
  total++;
  for (const c of causas) {
    const d = dados[c]; d.vezes += n; if (dom) d.dominados++; else if (!obs) d.abertos++;
    d.itens.push({ chave: m[3], ex, n, dom, obs, data: m[6] });
  }
}

const ordem = [...Object.keys(CAUSAS), 'sem'].filter((k) => dados[k].itens.length).sort((a, b) => dados[b].abertos - dados[a].abertos || dados[b].vezes - dados[a].vezes);
const hoje = new Date().toISOString().slice(0, 10);
const nome = (k) => (k === 'sem' ? SEM : CAUSAS[k]);
let md = `---\ntags:\n  - ingles\n  - erros\n  - escuta\n---\n\n# Perfil de Escuta — Inglês\n\n`;
md += `Gerado por \`escuta-perfil.mjs\` a partir dos itens \`#escuta\` do [[Caderno de Erros]] (modos \`escuta\`, \`ditado\` e \`video\`). Não edite à mão.\n`;
md += `Aqui estão os **sons** que você não ouve, não a gramática: para a gramática, veja o [[Perfil de Erros]].\n\nÚltima atualização: ${hoje} · ${total} erros de escuta registrados\n\n`;
if (!total) md += '_Nenhum erro de escuta registrado ainda._\n';
else {
  const topo = ordem.filter((k) => k !== 'sem' && dados[k].abertos).slice(0, 3);
  if (topo.length) md += `> [!tip] Seus sons mais difíceis agora\n${topo.map((k, i) => `> ${i + 1}. **${nome(k).nome}** (${dados[k].abertos} abertos)`).join('\n')}\n\n`;
  md += '## Causas\n\n| # | Causa | Vezes | Abertos | Dominados |\n|---|---|---|---|---|\n';
  for (const k of ordem) md += `| ${k === 'sem' ? '–' : k.toUpperCase()} | [[#${nome(k).nome}]] | ${dados[k].vezes} | ${dados[k].abertos || '✅ 0'} | ${dados[k].dominados} |\n`;
  for (const k of ordem) {
    const c = nome(k), d = dados[k];
    md += `\n## ${c.nome}\n\n**Como soa:** ${c.como}\n\n**Como treinar:** ${c.treino}\n\n**Meus erros:**\n`;
    for (const i of d.itens.sort((a, b) => (a.dom - b.dom) || (a.obs - b.obs) || b.n - a.n))
      md += `- ${i.dom ? '✅' : i.obs ? '👀' : '🔄'} *${i.chave}* — ${i.ex} · desde ${i.data}${i.n > 1 ? ` ×${i.n}` : ''}\n`;
  }
}
fs.writeFileSync(SAIDA, md);
console.log(`Perfil de Escuta.md atualizado: ${total} erros, ${ordem.filter((k) => k !== 'sem').length} causas.`);
