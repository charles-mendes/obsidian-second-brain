#!/usr/bin/env node
// Gera o Dashboard de Inglês (HTML único, offline) a partir dos arquivos do vault.
// Saída: English/Dashboard/Dashboard de Inglês.html
//
// Uso (da raiz do repositório):
//   node --no-warnings .claude/skills/english-drill/scripts/dashboard.mjs [AAAA-MM-DD = "hoje" p/ testes] [--abrir]
//
// Fontes: Caderno de Erros (histórico, erros ativos/fila/dominados), Perfil de Erros (padrões),
// Habilidades (octógono), Minhas Palavras (vocabulário), Trilha do Livro (115 unidades),
// vídeos das aulas de terça. Nada é digitado à mão: rode ao fim de cada sessão e ele reflete o estudo real.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '..', '..', '..', '..');
const ing = path.join(raiz, 'English');
const F = {
  caderno: path.join(ing, '5 - Meus Erros', 'Caderno de Erros.md'),
  perfil: path.join(ing, '5 - Meus Erros', 'Perfil de Erros.md'),
  hab: path.join(ing, '5 - Meus Erros', 'Habilidades.md'),
  palavras: path.join(ing, '5 - Meus Erros', 'Minhas Palavras.md'),
  trilha: path.join(ing, '3 - Livro de Gramática', 'Trilha do Livro.md'),
  videos: path.join(ing, '2 - Aulas da Professora', 'Vídeos das Aulas'),
  constancia: path.join(ing, '1 - Plano e Constância', 'Constância.md'),
};
const OUT_DIR = path.join(ing, 'Dashboard');
const OUT = path.join(OUT_DIR, 'Dashboard de Inglês.html');

const ler = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n') : '');
const toDay = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
const fromDay = (n) => new Date(n * 86400000).toISOString().slice(0, 10);
const hojeStr = process.argv.slice(2).find((a) => /^\d{4}-\d\d-\d\d$/.test(a)) || new Date().toLocaleDateString('sv-SE');
const hoje = toDay(hojeStr);
const limpa = (s) => String(s || '').replace(/\*\*/g, '').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
const cells = (l) => l.split('|').slice(1, -1).map((c) => c.trim());
const isSep = (c) => c.every((x) => /^:?-+:?$/.test(x));
const secoes = (txt) => { const o = {}; let k = '_'; o[k] = []; for (const l of txt.split('\n')) { const m = l.match(/^## (.+)/); if (m) { k = m[1].trim(); o[k] = []; } else o[k].push(l); } return o; };

// ───────────── Histórico de sessões ─────────────
const KINDS = ['dia', 'review', 'deck', 'escuta', 'texto', 'fala', 'conversa', 'diary', 'ditado', 'nivel', 'unit', 'mix', 'curto', 'semana'];
const GRUPO = { dia: 'Plano do dia', review: 'Revisão', curto: 'Revisão', mix: 'Tópicos', 'tópico': 'Tópicos', semana: 'Tópicos', unit: 'Livro', nivel: 'Livro', deck: 'Anki', escuta: 'Escuta', ditado: 'Escuta', texto: 'Leitura', fala: 'Fala', conversa: 'Escrita', diary: 'Escrita' };
const RUIDO = /^(parou|\d+ª|continuação|bloco|tema|com texto|fim)/i;
function classifica(raw) {
  const first = raw.split(/[\s(]/)[0].toLowerCase();
  const parens = [...raw.matchAll(/\(([^)]*)\)/g)].map((m) => m[1].trim());
  let kind = KINDS.includes(first) ? first : 'tópico';
  let topic = kind === 'tópico' ? first : (parens.find((p) => !RUIDO.test(p)) || '').split(',')[0].trim();
  return { kind, grupo: GRUPO[kind] || 'Tópicos', topic };
}
const caderno = ler(F.caderno);
const sessoes = [];
for (const l of caderno.split('\n')) {
  const m = l.match(/^\|\s*(\d{4}-\d{2}-\d{2})\s*\|(.*)\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*$/);
  if (!m) continue;
  const raw = m[2].trim();
  sessoes.push({ data: m[1], raw, ac: +m[3], total: +m[4], parou: /parou/i.test(raw), ...classifica(raw) });
}
const topicoSemana = (caderno.match(/^Tópico da semana:\s*(.+?)(?:\s*\(desde (\d{4}-\d\d-\d\d)\))?\s*$/m) || []);
const planoLinha = (caderno.match(/^Plano do dia:\s*(.+)$/m) || [])[1] || '';
const plano = { data: (planoLinha.match(/(\d{4}-\d\d-\d\d)/) || [])[1] || '', blocos: [...planoLinha.matchAll(/([a-zçãéíóú]+)\s*(✅|⬜)/gi)].map((m) => ({ nome: m[1], ok: m[2] === '✅' })) };

// ───────────── Dias ─────────────
const porDia = new Map();
for (const s of sessoes) {
  const d = porDia.get(s.data) || { data: s.data, sessoes: 0, ac: 0, total: 0 };
  d.sessoes++; d.ac += s.ac; d.total += s.total;
  porDia.set(s.data, d);
}
const dias = [...porDia.values()].sort((a, b) => a.data.localeCompare(b.data)).map((d) => ({ ...d, pct: d.total ? Math.round((d.ac / d.total) * 100) : null }));
const setDias = new Set(dias.map((d) => toDay(d.data)));
let maior = 0, run = 0, prev = null;
for (const d of [...setDias].sort((a, b) => a - b)) { run = prev !== null && d === prev + 1 ? run + 1 : 1; maior = Math.max(maior, run); prev = d; }
let atual = 0;
for (let d = setDias.has(hoje) ? hoje : hoje - 1; setDias.has(d); d--) atual++;
const ultimo = dias.length ? toDay(dias[dias.length - 1].data) : null;
const trackerStr = (ler(F.constancia).match(/Início do tracker:\s*(\d{4}-\d{2}-\d{2})/) || [])[1];
const inicioStr = [trackerStr, dias[0] && dias[0].data].filter(Boolean).sort()[0] || hojeStr;   // o mais antigo entre o tracker e a 1ª sessão
const decorridos = Math.max(1, hoje - toDay(inicioStr) + 1);
const cumpridos = [...setDias].filter((d) => d >= toDay(inicioStr) && d <= hoje).length;

// ───────────── Caderno: erros ─────────────
const sec = secoes(caderno);
const itens = [];
const reItem = /^- \[( |x)\] ((?:#\S+ ?)+)· (.+?) · \*\*(.+?)\*\* — (.*)$/;
function addItens(nome, tipo) {
  for (const l of sec[nome] || []) {
    const m = l.match(reItem);
    if (!m) continue;
    const corpo = m[5];
    const e = corpo.match(/❌\s*(.*?)\s*→\s*✅\s*(.*?)(?:\s+—\s+💡\s*(.*?))?\s*\(\d{4}-\d\d-\d\d\)/s) || corpo.match(/❌\s*(.*?)\s*→\s*✅\s*(.*)$/);
    const tail = corpo.match(/\((\d{4}-\d\d-\d\d)\)((?: ×\d+)?(?: · [^·]+)*)\s*$/) || [];
    const t = tail[2] || '';
    itens.push({
      tipo, tags: m[2].trim().split(/\s+/).map((x) => x.replace('#', '')), chave: m[3], topico: m[4],
      ruim: e ? limpa(e[1]).split(' / ')[0] : '', bom: e ? limpa(e[2]).split(' / ')[0] : '', dica: e && e[3] ? limpa(e[3]).slice(0, 360) : '',
      data: tail[1] || '', n: +((t.match(/×(\d+)/) || [])[1] || 1), caixa: +((t.match(/caixa (\d)/) || [])[1] || 0),
      revisar: (t.match(/revisar (\d{4}-\d\d-\d\d)/) || [])[1] || '',
    });
  }
}
addItens('Erros para revisar', 'ativo'); addItens('Fila de espera', 'fila'); addItens('Dominados', 'dominado');
const ativos = itens.filter((i) => i.tipo === 'ativo');
const vencidos = ativos.filter((i) => i.revisar && toDay(i.revisar) <= hoje);
const erroPorDia = {};
for (const i of itens) if (i.data) erroPorDia[i.data] = (erroPorDia[i.data] || 0) + 1;

// ───────────── Perfil: padrões ─────────────
const perfil = ler(F.perfil);
const sp = secoes(perfil);
const padroes = [];
for (const l of sp['Padrões'] || []) {
  if (!l.startsWith('|')) continue;
  const c = cells(l);
  if (!/^\d+$/.test(c[0])) continue;
  const ab = /dominado/i.test(c[c.length - 1]) ? 0 : +c[c.length - 1];
  const nomeCru = limpa(c[1]);
  padroes.push({ n: +c[0], nome: nomeCru, curto: (nomeCru.split(/ \(|:/)[0].length > 52 ? nomeCru.split(/ \(|:/)[0].slice(0, 50).replace(/\s+\S*$/, '') + '…' : nomeCru.split(/ \(|:/)[0]), exemplos: limpa(c[2]).split(' · ').slice(0, 2), vezes: +c[c.length - 2] || 0, abertos: ab || 0, dominado: /dominado/i.test(c[c.length - 1]) });
}
const candidatos = [];
for (const l of sp['Candidatos a padrão (#novo)'] || []) {
  if (!l.startsWith('|')) continue;
  const c = cells(l);
  if (isSep(c) || c[0] === 'Ideia') continue;
  candidatos.push({ ideia: limpa(c[0]).slice(0, 80), vezes: +c[c.length - 1] || 0 });
}
const verbosIrr = limpa((perfil.match(/Entram com mais frequência[^:]*:\s*(.+?)\./) || [])[1] || '').split(/,\s*/).filter(Boolean);

// ───────────── Habilidades ─────────────
const hab = ler(F.hab), sh = secoes(hab);
const skills = [];
for (const l of sh['Níveis'] || []) {
  if (!l.startsWith('|')) continue;
  const c = cells(l);
  if (isSep(c) || c[0] === 'Habilidade') continue;
  skills.push({ nome: c[0], nivel: parseFloat(c[1].replace(',', '.')) || 0, origem: c[2], evidencia: c[3] || '' });
}
const skillHist = [];
for (const l of sh['Histórico de mudanças'] || []) {
  if (!l.startsWith('|')) continue;
  const c = cells(l);
  if (isSep(c) || c[0] === 'Data') continue;
  skillHist.push({ data: c[0], skill: c[1], de: c[2], para: c[3], motivo: c[4] || '' });
}
const meta = +((hab.match(/Meta para FDE:\s*(\d(?:[.,]\d)?)/) || [])[1] || 4);

// ───────────── Vocabulário ─────────────
const pal = secoes(ler(F.palavras));
const parsePal = (nome, conhecida) => (pal[nome] || []).filter((l) => /^- \[[ x]\]/.test(l)).map((l) => ({
  w: (l.match(/^- \[[ x]\] (.+?) \(/) || l.match(/^- \[[ x]\] (.+?) =/) || [])[1] || '', conhecida,
  pron: (l.match(/^- \[[ x]\] .+? \(([^)]*)\) =/) || [])[1] || '', sig: limpa((l.match(/ = (.+?)(?: · ex\.:| · aprendida|$)/) || [])[1] || '').slice(0, 200),
  ex: limpa((l.match(/ex\.:\s*(.+?)(?: · aprendida|$)/) || [])[1] || '').slice(0, 160),
  data: (l.match(/aprendida (\d{4}-\d\d-\d\d)/) || [])[1] || '', caixa: +((l.match(/caixa (\d)/) || [])[1] || 0),
  revisar: (l.match(/revisar (\d{4}-\d\d-\d\d)/) || [])[1] || '',
}));
const palavras = [...parsePal('Aprendendo', false), ...parsePal('Conhecidas', true)];
const palavrasVenc = palavras.filter((p) => !p.conhecida && p.revisar && toDay(p.revisar) <= hoje).length;

// ───────────── Livro ─────────────
const trilhaTxt = ler(F.trilha), st = secoes(trilhaTxt);
const unidades = [];
for (const [nome, ls] of Object.entries(st)) {
  for (const l of ls) {
    if (!l.startsWith('|')) continue;
    const c = cells(l);
    if (!/^\d+$/.test(c[0])) continue;
    const s = c[3] || '';
    unidades.push({ n: +c[0], secao: nome, tema: c[1], topico: c[2], status: s.includes('✅') ? 'ok' : s.includes('🟡') ? 'treino' : s.includes('🎯') ? 'prioridade' : s.includes('🔎') ? 'pular' : 'novo', nota: c[5] || '' });
  }
}
const unidadeAtual = (trilhaTxt.match(/^Unidade atual:\s*(.+)$/m) || [])[1] || '';
const nivelamento = (trilhaTxt.match(/^Nivelamento:\s*(.+)$/m) || [])[1] || '';

// ───────────── Aulas de terça ─────────────
let aulas = [];
try { aulas = fs.readdirSync(F.videos).map((f) => (f.match(/^(\d{4}-\d\d-\d\d)/) || [])[1]).filter(Boolean).sort(); } catch { /* sem vídeos */ }

// ───────────── Estatísticas ─────────────
const soma = (a, f) => a.reduce((s, x) => s + f(x), 0);
const valid = sessoes.filter((s) => s.total > 0);
const totalQ = soma(valid, (s) => s.total), totalAc = soma(valid, (s) => s.ac);
const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
const porGrupo = {};
for (const s of valid) { const g = (porGrupo[s.grupo] ||= { grupo: s.grupo, sessoes: 0, ac: 0, total: 0 }); g.sessoes++; g.ac += s.ac; g.total += s.total; }
const porTopico = {};
for (const s of valid) { const t = s.kind === 'tópico' || s.kind === 'dia' || s.kind === 'unit' || s.kind === 'mix' ? s.topic : ''; if (!t) continue; const g = (porTopico[t] ||= { topico: t, sessoes: 0, ac: 0, total: 0 }); g.sessoes++; g.ac += s.ac; g.total += s.total; }
const topicos = Object.values(porTopico).map((t) => ({ ...t, pct: pct(t.ac, t.total) })).sort((a, b) => b.total - a.total);
const nivelMedio = skills.length ? soma(skills, (s) => s.nivel) / skills.length : 0;
const CEFR = ['A1', 'A2', 'B1', 'B2', 'C1'];
const rotuloNivel = (x) => { const i = Math.min(4, Math.max(0, Math.floor(x + 1e-9) - 1)); return CEFR[i] + (x % 1 >= 0.5 ? '+' : ''); };
const abertosTotal = soma(padroes, (p) => p.abertos), vezesTotal = soma(padroes, (p) => p.vezes);
const dominadosN = itens.filter((i) => i.tipo === 'dominado').length + padroes.filter((p) => p.dominado).length;
const semDias = ultimo === null ? null : hoje - ultimo;
const ultimos = dias.filter((d) => d.pct !== null);
const med = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const tendencia = ultimos.length >= 6 ? Math.round(med(ultimos.slice(-3).map((d) => d.pct)) - med(ultimos.slice(0, 3).map((d) => d.pct))) : null;

// ───────────── Insights (gerados dos dados) ─────────────
const melhorar = [], bons = [], proximos = [];
[...padroes].sort((a, b) => b.abertos - a.abertos).slice(0, 4).filter((p) => p.abertos > 0).forEach((p) =>
  melhorar.push({ t: `#${p.n} ${p.curto}`, d: `${p.abertos} erros abertos de ${p.vezes}. Ex.: ${p.exemplos.join(' · ')}`, tag: 'Padrão de erro', nivel: p.abertos >= 10 ? 'alto' : 'medio' }));
if (vencidos.length) melhorar.push({ t: `${vencidos.length} itens de revisão vencidos`, d: 'Revisões em atraso enfraquecem a memória. Rode /english-drill review ou o plano do dia.', tag: 'Revisão', nivel: vencidos.length > 8 ? 'alto' : 'medio' });
const naoMedidas = skills.filter((s) => /estimad/i.test(s.origem));
if (naoMedidas.length) melhorar.push({ t: `${naoMedidas.length} habilidades ainda não medidas`, d: `${naoMedidas.map((s) => s.nome).join(', ')}. Faça escuta, fala e conversa por voz para medir de verdade.`, tag: 'Medição', nivel: 'medio' });
topicos.filter((t) => t.total >= 8 && t.pct !== null && t.pct < 60).slice(0, 2).forEach((t) => melhorar.push({ t: `Acerto baixo em ${t.topico}`, d: `${t.pct}% em ${t.total} questões (${t.sessoes} sessões).`, tag: 'Desempenho', nivel: 'medio' }));
if (semDias !== null && semDias >= 2) melhorar.push({ t: `${semDias} dias sem estudar`, d: 'A versão mínima de 10 min já conta como dia cumprido.', tag: 'Constância', nivel: semDias >= 4 ? 'alto' : 'medio' });
const prior = unidades.filter((u) => u.status === 'prioridade').length;
if (prior) melhorar.push({ t: `${prior} unidades do livro marcadas como prioridade`, d: 'Você errou no nivelamento: são as próximas a estudar.', tag: 'Livro', nivel: 'baixo' });

if (atual >= 2) bons.push({ t: `Sequência de ${atual} dias`, d: `Maior sequência: ${maior}. Constância vale mais que volume.`, tag: 'Constância' });
if (tendencia !== null && tendencia > 0) bons.push({ t: `Acerto subindo (+${tendencia} pts)`, d: 'Média dos últimos 3 dias de estudo contra os 3 primeiros.', tag: 'Evolução' });
padroes.filter((p) => p.vezes >= 5).map((p) => ({ p, r: 1 - p.abertos / p.vezes })).sort((a, b) => b.r - a.r).slice(0, 2).filter((x) => x.r >= 0.4).forEach(({ p, r }) =>
  bons.push({ t: `#${p.n} ${p.curto}`, d: `${Math.round(r * 100)}% dos erros já foram resolvidos (${p.vezes - p.abertos} de ${p.vezes}).`, tag: 'Padrão em queda' }));
if (dominadosN) bons.push({ t: `${dominadosN} itens/padrões dominados`, d: 'Saíram da lista aberta: conteúdo consolidado.', tag: 'Dominado' });
const forte = [...skills].sort((a, b) => b.nivel - a.nivel)[0];
if (forte) bons.push({ t: `${forte.nome} é a habilidade mais forte (${rotuloNivel(forte.nivel)})`, d: forte.evidencia, tag: 'Habilidade' });
const caixa3 = palavras.filter((p) => !p.conhecida && p.caixa >= 3).length;
if (caixa3) bons.push({ t: `${caixa3} palavras na caixa 3 ou mais`, d: 'Revisadas com sucesso várias vezes: já estão fixando.', tag: 'Vocabulário' });
const pular = unidades.filter((u) => u.status === 'pular' || u.status === 'ok').length;
if (pular) bons.push({ t: `${pular} unidades do livro já dominadas`, d: 'Concluídas ou aprovadas no nivelamento: pode pular.', tag: 'Livro' });
if (totalQ) bons.push({ t: `${totalQ} questões respondidas`, d: `${totalAc} acertos em ${valid.length} sessões (${pct(totalAc, totalQ)}%).`, tag: 'Volume' });

const faltam = (plano.data === hojeStr ? plano.blocos.filter((b) => !b.ok) : []);
proximos.push(plano.data === hojeStr && !faltam.length && plano.blocos.length ? { t: 'Plano de hoje completo', d: 'Dia cumprido. Descanse ou faça um extra leve (deck ou conversa).' } : { t: 'Rodar o plano do dia', d: `/english-drill${faltam.length ? ` — faltam: ${faltam.map((b) => b.nome).join(', ')}` : ''}` });
if (vencidos.length) proximos.push({ t: 'Limpar revisões vencidas', d: `${vencidos.length} itens + ${palavrasVenc} palavras com revisão vencida.` });
if (topicoSemana[1]) proximos.push({ t: `Tópico da semana: ${topicoSemana[1]}`, d: topicoSemana[2] ? `Desde ${topicoSemana[2]}.` : '' });
if (naoMedidas.length) proximos.push({ t: 'Medir escuta e fala', d: 'Um bloco de escuta (ditado) e um de fala já dão evidência real para o octógono.' });

// ───────────── Saída ─────────────
const data = {
  gerado: new Date().toLocaleString('sv-SE'), hoje: hojeStr, inicio: inicioStr,
  kpi: { sequencia: atual, maior, diasCumpridos: cumpridos, diasDecorridos: decorridos, sessoes: sessoes.length, questoes: totalQ, acertos: totalAc, pct: pct(totalAc, totalQ), semDias,
    abertos: abertosTotal, vezes: vezesTotal, ativos: ativos.length, fila: itens.filter((i) => i.tipo === 'fila').length, dominados: dominadosN, vencidos: vencidos.length,
    palavras: palavras.length, palavrasAprendendo: palavras.filter((p) => !p.conhecida).length, palavrasConhecidas: palavras.filter((p) => p.conhecida).length, palavrasVenc,
    nivelMedio, nivelRotulo: rotuloNivel(nivelMedio), meta, metaRotulo: rotuloNivel(meta), aulas: aulas.length, tendencia },
  dias, sessoes: sessoes.slice(-14).reverse(), porGrupo: Object.values(porGrupo).map((g) => ({ ...g, pct: pct(g.ac, g.total) })), topicos,
  padroes, candidatos, verbosIrr, skills: skills.map((s) => ({ ...s, rotulo: rotuloNivel(s.nivel) })), skillHist,
  caixas: { erros: [1, 2, 3, 4, 5].map((c) => ativos.filter((i) => i.caixa === c).length), palavras: [1, 2, 3, 4, 5].map((c) => palavras.filter((p) => !p.conhecida && p.caixa === c).length) },
  erroPorDia, palavrasPorDia: palavras.reduce((o, p) => { if (p.data) o[p.data] = (o[p.data] || 0) + 1; return o; }, {}),
  topErros: [...ativos].sort((a, b) => b.n - a.n).slice(0, 6).map(({ chave, topico, ruim, bom, dica, n, caixa, revisar }) => ({ chave, topico, ruim, bom, dica, n, caixa, revisar })),
  sessoesAll: sessoes.map(({ data, raw, ac, total, parou, kind, grupo, topic }) => ({ data, raw, ac, total, parou, kind, grupo, topic })),
  itens: itens.map((i) => ({ ...i, venc: i.tipo === 'ativo' && !!i.revisar && toDay(i.revisar) <= hoje })),
  palavrasAll: palavras.map((p) => ({ ...p, venc: !p.conhecida && !!p.revisar && toDay(p.revisar) <= hoje })),
  unidades, unidadeAtual, nivelamento, aulas, topicoSemana: topicoSemana[1] || '', topicoDesde: topicoSemana[2] || '', plano,
  insights: { melhorar: melhorar.slice(0, 7), bons: bons.slice(0, 7), proximos },
};

const tpl = fs.readFileSync(path.join(aqui, 'dashboard.template.html'), 'utf8');
const json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, (c) => '\\u' + c.charCodeAt(0).toString(16));
const html = tpl.replace('/*__DATA__*/null', () => json);
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT, html);
fs.writeFileSync(path.join(OUT_DIR, 'dados.json'), JSON.stringify({ kpi: data.kpi, plano: data.plano, topicoSemana: data.topicoSemana, hoje: data.hoje }));   // lido pelo chat (English/App)
console.log(`📊 Dashboard: ${dias.length} dias · ${sessoes.length} sessões · ${totalQ} questões (${pct(totalAc, totalQ)}%) · nível ${rotuloNivel(nivelMedio)} → ${OUT}`);

if (process.argv.includes('--abrir')) {
  if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '', OUT], { detached: true, stdio: 'ignore' }).unref();
  else spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [OUT], { detached: true, stdio: 'ignore' }).unref();
}
