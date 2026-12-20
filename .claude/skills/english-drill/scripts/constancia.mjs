#!/usr/bin/env node
// Atualiza o tracker de "Constância.md" a partir da tabela "Histórico de sessões" do Caderno de Erros.
// Cada data com pelo menos uma sessão conta como dia cumprido (a versão mínima de 10 min também conta).
// Uso (a partir da raiz do repositório):
//   node --no-warnings .claude/skills/english-drill/scripts/constancia.mjs [AAAA-MM-DD = "hoje" para testes]
// Só reescreve o trecho entre <!-- tracker --> e <!-- /tracker -->. O resto da nota é do aluno.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const CADERNO = path.join(ROOT, 'English', '5 - Meus Erros', 'Caderno de Erros.md');
const NOTA = path.join(ROOT, 'English', '1 - Plano e Constância', 'Constância.md');
const SEMANAS_MIN = 4;
const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

const lerMd = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

// --- datas (UTC puro, para não sofrer com fuso/horário de verão) ---
const toDay = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
const fromDay = n => new Date(n * 86400000).toISOString().slice(0, 10);
const dow = n => (new Date(n * 86400000).getUTCDay() + 6) % 7;        // 0 = segunda
const br = n => { const [, m, d] = fromDay(n).split('-'); return `${d}/${m}`; };
const hojeStr = process.argv[2] || new Date().toLocaleDateString('sv-SE');   // AAAA-MM-DD, horário local
const hoje = toDay(hojeStr);

// --- sessões ---
const caderno = lerMd(CADERNO);
const porDia = new Map();                                                  // dia → nº de sessões
for (const l of caderno.split('\n')) {
  const m = l.match(/^\|\s*(\d{4}-\d{2}-\d{2})\s*\|/);
  if (m) porDia.set(toDay(m[1]), (porDia.get(toDay(m[1])) || 0) + 1);
}
if (!porDia.size) { console.error('Nenhuma sessão encontrada no Histórico de sessões.'); process.exit(1); }

// --- nota ---
let nota = lerMd(NOTA);
const ini = nota.indexOf('<!-- tracker -->'), fim = nota.indexOf('<!-- /tracker -->');
if (ini < 0 || fim < ini) { console.error('Marcações <!-- tracker --> / <!-- /tracker --> não encontradas em Constância.md'); process.exit(1); }
const inicioStr = (nota.match(/Início do tracker:\s*(\d{4}-\d{2}-\d{2})/) || [])[1];
if (!inicioStr) { console.error('Linha "Início do tracker: AAAA-MM-DD" não encontrada em Constância.md'); process.exit(1); }
const inicio = toDay(inicioStr);
const inicioSemana = inicio - dow(inicio);

// --- contas ---
const feito = d => porDia.has(d);
const decorridos = Math.max(0, hoje - inicio + 1);
const cumpridos = [...porDia.keys()].filter(d => d >= inicio && d <= hoje).length;

const datas = [...porDia.keys()].sort((a, b) => a - b);
let maior = 0, run = 0, prev = null;
for (const d of datas) { run = prev !== null && d === prev + 1 ? run + 1 : 1; maior = Math.max(maior, run); prev = d; }
let atual = 0;
for (let d = feito(hoje) ? hoje : hoje - 1; feito(d); d--) atual++;
const ultimo = Math.max(...datas.filter(d => d <= hoje), -Infinity);
const semDias = Number.isFinite(ultimo) ? hoje - ultimo : null;

// --- tabela ---
const semanas = Math.max(SEMANAS_MIN, Math.floor((hoje - inicioSemana) / 7) + 1);
const sim = '✅', falha = '❌', fut = '·', antes = '';
let tab = `| Semana | ${DIAS.join(' | ')} |\n|---|${DIAS.map(() => '---').join('|')}|\n`;
for (let w = 0; w < semanas; w++) {
  const seg = inicioSemana + w * 7;
  const cel = DIAS.map((_, i) => {
    const d = seg + i;
    if (d < inicio) return antes;
    if (feito(d)) return porDia.get(d) > 1 ? `${sim}×${porDia.get(d)}` : sim;
    return d > hoje ? fut : (d === hoje ? '⏳' : falha);
  });
  tab += `| ${w + 1} (${br(seg)}) | ${cel.join(' | ')} |\n`;
}

let status;
if (semDias === null) status = '';
else if (semDias === 0) status = `Hoje já conta. 🔥`;
else if (semDias === 1) status = `Último estudo: ontem. Estude hoje e a sequência continua.`;
else status = `⚠️ ${semDias} dias sem estudar (último: ${br(ultimo)}). Faça a versão mínima de 10 min hoje.`;

const bloco = `<!-- tracker -->
Atualizado em ${hojeStr} pelo \`/english-drill\` (script \`constancia.mjs\`). Não edite este trecho à mão.

${tab}
✅ estudou (×N = N sessões no dia) · ❌ pulou · ⏳ hoje ainda não · · futuro

**Dias cumpridos:** ${cumpridos}/${decorridos} · **Sequência atual:** ${atual} · **Maior sequência:** ${maior}

${status}
<!-- /tracker -->`;

nota = nota.slice(0, ini) + bloco + nota.slice(fim + '<!-- /tracker -->'.length);
fs.writeFileSync(NOTA, nota);
console.log(`Constância: ${cumpridos}/${decorridos} dias · sequência ${atual} · maior ${maior}` + (semDias > 1 ? ` · ${semDias} dias parado` : ''));
