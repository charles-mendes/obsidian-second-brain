#!/usr/bin/env node
// Gera "Octógono de Inglês.svg" a partir da tabela "## Níveis" de "Habilidades.md".
// Uso (a partir da raiz do repositório):
//   node --no-warnings .claude/skills/english-drill/scripts/octogono.mjs [pasta "Análise de Inglês"]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const DIR = process.argv[2] || path.join(ROOT, 'English', 'Análise de Inglês');
const MD = path.join(DIR, 'Habilidades.md');
const SVG = path.join(DIR, 'Octógono de Inglês.svg');
const META = 4;                      // B2
const NIVEIS = ['A1', 'A2', 'B1', 'B2', 'C1'];

const txt = fs.readFileSync(MD, 'utf8').replace(/\r\n/g, '\n');
const data = (txt.match(/Última atualização:\s*(\d{4}-\d{2}-\d{2})/) || [])[1] || '';
const sec = txt.split(/^## Níveis\s*$/m)[1];
if (!sec) { console.error('Seção "## Níveis" não encontrada em Habilidades.md'); process.exit(1); }

const skills = [];
for (const l of sec.split(/^## /m)[0].split('\n')) {
  if (!l.startsWith('|')) continue;
  const c = l.split('|').slice(1, -1).map(s => s.trim());
  const v = parseFloat((c[1] || '').replace(',', '.'));
  if (c.length < 3 || !Number.isFinite(v)) continue;          // cabeçalho e separador
  skills.push({ nome: c[0], v: Math.min(5, Math.max(1, v)), medido: /^medido/i.test(c[2]) });
}
if (skills.length < 3) { console.error('Tabela de níveis com poucas linhas.'); process.exit(1); }

const nivel = v => { const b = Math.floor(v); return NIVEIS[Math.min(b, 5) - 1] + (v - b >= 0.5 ? '+' : ''); };
const N = skills.length, CX = 260, CY = 285, R = 160;
const pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / N; return [CX + r * Math.cos(a), CY + r * Math.sin(a)]; };
const pts = f => skills.map((k, i) => pt(i, R * f(k) / 5).map(n => n.toFixed(1)).join(',')).join(' ');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 570" width="520" role="img" aria-label="Octógono de habilidades de inglês" font-family="Segoe UI, Arial, sans-serif">
<rect x="0.5" y="0.5" width="519" height="569" rx="12" fill="#ffffff" stroke="#d5dce4"/>
<text x="24" y="38" font-size="18" font-weight="700" fill="#18212c">Octógono de Inglês</text>
<text x="24" y="58" font-size="12" fill="#5b6776">Atualizado em ${data} · meta B2</text>\n`;
for (let r = 1; r <= 5; r++) s += `<polygon points="${pts(() => r)}" fill="none" stroke="#d5dce4"/>\n`;
skills.forEach((_, i) => { const p = pt(i, R); s += `<line x1="${CX}" y1="${CY}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}" stroke="#d5dce4"/>\n`; });
for (let r = 1; r <= 5; r++) s += `<text x="${CX + 4}" y="${(CY - R * r / 5 + 11).toFixed(1)}" font-size="10" fill="#5b6776">${NIVEIS[r - 1]}</text>\n`;
s += `<polygon points="${pts(() => META)}" fill="none" stroke="#c2570c" stroke-width="2" stroke-dasharray="6 5"/>\n`;
s += `<polygon points="${pts(k => k.v)}" fill="rgba(11,114,133,0.2)" stroke="#0b7285" stroke-width="3" stroke-linejoin="round"/>\n`;
skills.forEach((k, i) => {
  const p = pt(i, R * k.v / 5), l = pt(i, R + 26);
  const anc = l[0] < CX - 8 ? 'end' : l[0] > CX + 8 ? 'start' : 'middle';
  s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.5" fill="#0b7285"/>\n`;
  s += `<text x="${l[0].toFixed(1)}" y="${(l[1] - 1).toFixed(1)}" text-anchor="${anc}" font-size="13" font-weight="600" fill="#18212c">${esc(k.nome)}${k.medido ? '' : ' *'}</text>\n`;
  s += `<text x="${l[0].toFixed(1)}" y="${(l[1] + 14).toFixed(1)}" text-anchor="${anc}" font-size="12" font-weight="700" fill="#0b7285">${nivel(k.v)}</text>\n`;
});
s += `<line x1="24" y1="536" x2="46" y2="536" stroke="#0b7285" stroke-width="3"/><text x="52" y="540" font-size="12" fill="#5b6776">Seu nível</text>
<line x1="132" y1="536" x2="154" y2="536" stroke="#c2570c" stroke-width="2" stroke-dasharray="6 5"/><text x="160" y="540" font-size="12" fill="#5b6776">Meta B2</text>
<text x="236" y="540" font-size="12" fill="#5b6776">* estimado, ainda não medido</text>
</svg>\n`;
fs.writeFileSync(SVG, s);
console.log(`Octógono atualizado: ${skills.map(k => `${k.nome} ${nivel(k.v)}`).join(' · ')}`);
