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
import { createRequire } from 'node:module';

const aqui = path.dirname(fileURLToPath(import.meta.url));
function aquiDir() { return aqui; }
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
  metodo: path.join(ing, '1 - Plano e Constância', 'Método de Estudo.md'),
  roteiro: path.join(ing, '1 - Plano e Constância', 'Roteiro B1 ao C2.md'),
  regras: path.join(ing, '5 - Meus Erros', 'Minhas Regras.md'),
  acao: path.join(ing, '2 - Aulas da Professora', 'Análise das Aulas', 'Plano de Ação.md'),
  decks: path.join(aquiDir(), '..', 'references', 'decks', 'indice.md'),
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
const KINDS = ['dia', 'review', 'deck', 'escuta', 'video', 'texto', 'fala', 'conversa', 'diary', 'ditado', 'nivel', 'unit', 'mix', 'curto', 'semana', 'teste'];
const GRUPO = { dia: 'Plano do dia', review: 'Revisão', curto: 'Revisão', mix: 'Tópicos', 'tópico': 'Tópicos', semana: 'Tópicos', teste: 'Teste mensal', unit: 'Livro', nivel: 'Livro', deck: 'Anki', escuta: 'Escuta', ditado: 'Escuta', video: 'Vídeo', texto: 'Leitura', fala: 'Fala', conversa: 'Escrita', diary: 'Escrita' };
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
  d.sessoes++; if (s.kind !== 'teste') { d.ac += s.ac; d.total += s.total; } // o teste mensal tem série própria e não entra no acerto do drill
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
    const tail = corpo.match(/\((\d{4}-\d\d-\d\d)[^)]*\)((?: ×\d+)?(?: · [^·]+)*)\s*$/) || [];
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
// "Em observação" (consertados na hora) não entra em itens: não é erro aberto. Só conta, para mostrar.
const emObservacao = (sec['Em observação'] || []).filter((l) => reItem.test(l)).length;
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
const meta = +(((hab.match(/Meta(?: para FDE)?:\s*\**\s*(\d(?:[.,]\d)?)/) || [])[1] || '5').replace(',', '.'));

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
const valid = sessoes.filter((s) => s.total > 0 && s.kind !== 'teste');   // o teste mensal fica de fora do acerto do drill
const totalQ = soma(valid, (s) => s.total), totalAc = soma(valid, (s) => s.ac);
const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
const porGrupo = {};
for (const s of valid) { const g = (porGrupo[s.grupo] ||= { grupo: s.grupo, sessoes: 0, ac: 0, total: 0 }); g.sessoes++; g.ac += s.ac; g.total += s.total; }
const porTopico = {};
for (const s of valid) { const t = s.kind === 'tópico' || s.kind === 'dia' || s.kind === 'unit' || s.kind === 'mix' ? s.topic : ''; if (!t) continue; const g = (porTopico[t] ||= { topico: t, sessoes: 0, ac: 0, total: 0 }); g.sessoes++; g.ac += s.ac; g.total += s.total; }
// Acerto por grupo (em vez de um percentual geral que mistura tudo): gramática, leitura, escuta, fala, livro (+ escrita e Anki).
const GRUPO_ACERTO = { dia: 'Gramática', review: 'Gramática', curto: 'Gramática', mix: 'Gramática', 'tópico': 'Gramática', semana: 'Gramática', unit: 'Livro', nivel: 'Livro', texto: 'Leitura', escuta: 'Escuta', ditado: 'Escuta', video: 'Vídeo', fala: 'Fala', conversa: 'Escrita', diary: 'Escrita', deck: 'Anki' };
const acertoG = {};
for (const s of valid) { const g = (acertoG[GRUPO_ACERTO[s.kind] || 'Gramática'] ||= { sessoes: 0, ac: 0, total: 0 }); g.sessoes++; g.ac += s.ac; g.total += s.total; }
const acertoPorGrupo = ['Gramática', 'Leitura', 'Escuta', 'Vídeo', 'Fala', 'Livro', 'Escrita', 'Anki'].filter((g) => acertoG[g]).map((g) => ({ grupo: g, ...acertoG[g], pct: pct(acertoG[g].ac, acertoG[g].total) }));
const testes = sessoes.filter((s) => s.kind === 'teste' && s.total > 0).map((s) => ({ data: s.data, rotulo: s.raw, ac: s.ac, total: s.total, pct: pct(s.ac, s.total) }));
const topicos = Object.values(porTopico).map((t) => ({ ...t, pct: pct(t.ac, t.total) })).sort((a, b) => b.total - a.total);
const nivelMedio = skills.length ? soma(skills, (s) => s.nivel) / skills.length : 0;
const CEFR = ['A1', 'A2', 'B1', 'B2', 'C1'];
const rotuloNivel = (x) => { const i = Math.min(4, Math.max(0, Math.floor(x + 1e-9) - 1)); return CEFR[i] + (x % 1 >= 0.5 ? '+' : ''); };
const minNivel = skills.length ? Math.min(...skills.map((s) => s.nivel)) : 0;
const habMaisBaixa = skills.filter((s) => s.nivel === minNivel).map((s) => `${s.nome} ${rotuloNivel(s.nivel)}`);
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
// Perfil de Escuta: os 2 sons que mais falham no ouvido (tabela "Causas" do Perfil de Escuta.md, gerado pelo escuta-perfil.mjs)
const perfilEscuta = ler(path.join(ing, '5 - Meus Erros', 'Perfil de Escuta.md')).split(/\r?\n/).map((l) => l.match(/^\| E\d \| \[\[#(.+?)\]\] \| (\d+) \| (\d+|✅ 0) \| (\d+) \|$/)).filter(Boolean)
  .map((m) => ({ causa: m[1], vezes: +m[2], abertos: m[3] === '✅ 0' ? 0 : +m[3] }));
perfilEscuta.filter((c) => c.abertos >= 2).slice(0, 2).forEach((c) => melhorar.push({ t: `Escuta: ${c.causa}`, d: `${c.abertos} erros abertos de ${c.vezes}. Detalhes e exemplos no Perfil de Escuta.`, tag: 'Escuta', nivel: c.abertos >= 5 ? 'alto' : 'medio' }));
if (vencidos.length) melhorar.push({ t: `${vencidos.length} itens de revisão vencidos`, d: 'Revisões em atraso enfraquecem a memória. Rode /english-drill review ou o plano do dia.', tag: 'Revisão', nivel: vencidos.length > 8 ? 'alto' : 'medio' });
const naoMedidas = skills.filter((s) => /estimad/i.test(s.origem));
if (naoMedidas.length) melhorar.push({ t: `${naoMedidas.length} habilidades ainda não medidas`, d: `${naoMedidas.map((s) => s.nome).join(', ')}. Faça escuta, fala e conversa por voz para medir de verdade.`, tag: 'Medição', nivel: 'medio' });
topicos.filter((t) => t.total >= 8 && t.pct !== null && t.pct < 60).slice(0, 2).forEach((t) => melhorar.push({ t: `Acerto baixo em ${t.topico}`, d: `${t.pct}% em ${t.total} questões (${t.sessoes} sessões).`, tag: 'Desempenho', nivel: 'medio' }));
if (semDias !== null && semDias >= 2) melhorar.push({ t: `${semDias} dias sem estudar`, d: 'A versão mínima de 10 min já conta como dia cumprido.', tag: 'Constância', nivel: semDias >= 4 ? 'alto' : 'medio' });
// Vídeos sem resumo (ou com o resumo ainda marcado como não escrito)
{
  const dirRes = path.join(ing, '6 - Prática', 'Resumos de Vídeos'), dirVid = path.join(ing, '6 - Prática', 'Vídeos');
  const norm = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const resumos = (() => { try { return fs.readdirSync(dirRes).filter((f) => !/Exemplo/i.test(f)).map((f) => ({ n: norm(f.replace(/[.]md$/, '')), pend: /Resumo ainda não escrito|⏳/.test(fs.readFileSync(path.join(dirRes, f), 'utf8')) })); } catch { return []; } })();
  const pend = [];
  try { for (const d of fs.readdirSync(dirVid)) { const j = path.join(dirVid, d, 'video.json'); if (!fs.existsSync(j)) continue; let t = ''; try { t = JSON.parse(fs.readFileSync(j, 'utf8')).titulo || ''; } catch {} if (!t) continue; const r = resumos.find((x) => x.n.includes(norm(t))); if (!r || r.pend) pend.push(t); } } catch { /* sem vídeos */ }
  if (pend.length) melhorar.push({ t: `${pend.length} vídeo(s) sem resumo`, d: pend.join(' · '), tag: 'Vídeos', nivel: 'baixo' });
}
// Aquecimento: os 3 padrões com mais erros abertos puxam 1 questão cada no bloco 1 do plano
const top3 = [...padroes].sort((a, b) => b.abertos - a.abertos).slice(0, 3).filter((p) => p.abertos > 0);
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
if (totalQ) bons.push({ t: `${totalQ} questões respondidas`, d: `${totalAc} acertos em ${valid.length} sessões.`, tag: 'Volume' });

const faltam = (plano.data === hojeStr ? plano.blocos.filter((b) => !b.ok) : []);
proximos.push(plano.data === hojeStr && !faltam.length && plano.blocos.length ? { t: 'Plano de hoje completo', d: 'Dia cumprido. Descanse ou faça um extra leve (deck ou conversa).' } : { t: 'Rodar o plano do dia', d: `/english-drill${faltam.length ? ` — faltam: ${faltam.map((b) => b.nome).join(', ')}` : ''}` });
if (vencidos.length) proximos.push({ t: 'Limpar revisões vencidas', d: `${vencidos.length} itens + ${palavrasVenc} palavras com revisão vencida.` });
if (topicoSemana[1]) proximos.push({ t: `Tópico da semana: ${topicoSemana[1]}`, d: topicoSemana[2] ? `Desde ${topicoSemana[2]}.` : '' });
if (top3.length) proximos.push({ t: 'Aquecimento com seus 3 padrões mais fortes de erro', d: top3.map((p) => `#${p.n} ${p.curto} (${p.abertos})`).join(' · ') + '. O plano do dia puxa 1 questão de cada.' });
if (naoMedidas.length) proximos.push({ t: 'Medir escuta e fala', d: 'Um bloco de escuta (ditado) e um de fala já dão evidência real para o octógono.' });

// ───────────── Conteúdo do vault: mapa, regras, jornada, plano, materiais ─────────────
const dirE = (...p) => path.join(ing, ...p);
const lsDir = (d) => { try { return fs.readdirSync(d); } catch { return []; } };
const wiki = (s) => limpa(String(s || '').replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2').replace(/\[\[([^\]]+)\]\]/g, '$1').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/`/g, ''));
const secPre = (S, pre) => S[Object.keys(S).find((k) => k.startsWith(pre))] || [];
const tabela = (L) => L.filter((l) => l.startsWith('|')).map(cells).filter((c) => !isSep(c)).slice(1);

// Mapa mental: as 14 aulas (regra, truque) + os erros abertos reais de cada padrão
const aulasPad = {};
try { const req = createRequire(import.meta.url); for (const a of req(dirE('5 - Meus Erros', 'Aulas PowerPoint', '_gerador', 'dados.js'))) aulasPad[a.n] = a; } catch { /* sem aulas: usa só o Perfil */ }
const mapa = padroes.map((p) => {
  const a = aulasPad[p.n];
  const reais = itens.filter((i) => i.tipo === 'ativo' && i.tags.includes('p' + p.n)).sort((x, y) => (y.data || '').localeCompare(x.data || '') || y.n - x.n).slice(0, 3).map((i) => ({ ruim: i.ruim, bom: i.bom, n: i.n }));
  return { n: p.n, nome: a ? limpa(a.nome) : p.nome, gancho: a ? limpa(a.gancho) : '', errado: a ? a.errado : '', certo: a ? a.certo : '', regras: a ? a.regras.slice(0, 3).map((r) => ({ t: r.t.replace(/^\d+\.\s*/, ''), d: r.d })) : [],
    truque: a && a.truque ? limpa(a.truque) : '', abertos: p.abertos, vezes: p.vezes, dominado: p.dominado, reais, ppt: a ? a.arq + '.pptx' : '' };
});

// Minhas Regras
const regras = []; { let pr = null, cur = null, m;
  for (const l of ler(F.regras).split('\n')) {
    if ((m = l.match(/^## Padrão (\d+) — (.+)/))) { pr = { n: +m[1], nome: limpa(m[2]) }; cur = null; continue; }
    if (pr && (m = l.match(/^- (\d{4}-\d\d-\d\d) · ❌ (.*?) → ✅ (.*)$/))) { cur = { ...pr, data: m[1], ruim: limpa(m[2]), bom: limpa(m[3]), regra: '', frase: '' }; regras.push(cur); continue; }
    if (cur && (m = l.match(/^\s+- 🧠 Minha regra: (.*)/))) cur.regra = limpa(m[1]);
    if (cur && (m = l.match(/^\s+- ✍️ Minha frase: (.*)/))) cur.frase = limpa(m[1]);
  } }

// Roteiro B1 → C2
const rotTxt = ler(F.roteiro), rotS = secoes(rotTxt), rotRes = tabela(rotS['Resumo'] || []);
const roteiro = Object.entries(rotS).map(([k, L]) => { const m = k.match(/^(\w\d) → (\w\d): (.+)/); if (!m) return null;
  const res = rotRes.find((c) => c[0].startsWith(m[1] + ' → ')) || [];
  return { de: m[1], para: m[2], titulo: limpa(m[3]), foco: wiki(res[1] || ''), ferramenta: wiki(res[2] || ''), intro: wiki(L.find((l) => l.trim() && !/^[-*|\s]/.test(l)) || ''),
    pontos: L.filter((l) => /^- /.test(l)).map((l) => wiki(l.slice(2))).slice(0, 6), sinal: wiki((L.find((l) => l.startsWith('**Sinal')) || '').replace(/^\*\*Sinal[^:]*:\*\*\s*/, '')) }; }).filter(Boolean);

// Método de Estudo: rotina diária
const metodoS = secoes(ler(F.metodo));
const rotina = tabela(secPre(metodoS, 'Rotina diária')).map((c) => ({ bloco: wiki(c[0]), min: +(c[1].match(/\d+/) || [0])[0], atividade: wiki(c[2]) }));
const principios = secPre(metodoS, 'Princípios').filter((l) => /^\d+\./.test(l)).map((l) => wiki(l.replace(/^\d+\.\s*/, '')));

// Plano de Ação da professora (4 semanas)
const acaoTxt = ler(F.acao), acaoS = secoes(acaoTxt);
const acaoTit = (acaoTxt.match(/^# Plano de Ação \((\d\d)\/(\d\d)\/(\d{4}) a (\d\d)\/(\d\d)\/(\d{4})\)/m) || []);
const acaoIni = acaoTit[1] ? `${acaoTit[3]}-${acaoTit[2]}-${acaoTit[1]}` : '', acaoFim = acaoTit[4] ? `${acaoTit[6]}-${acaoTit[5]}-${acaoTit[4]}` : '';
const semanas = tabela(secPre(acaoS, 'Tópico por semana')).map((c) => { const m = c[0].match(/(\d+)\*\*\s*\((\d\d)\/(\d\d)\)/); if (!m || !acaoIni) return null;
  const ano = +acaoIni.slice(0, 4) + (+m[3] < +acaoIni.slice(5, 7) ? 1 : 0), ini = `${ano}-${m[3]}-${m[2]}`;
  return { n: +m[1], ini, fim: fromDay(toDay(ini) + 6), topico: wiki(c[1]), porque: wiki(c[2]), cmd: wiki(c[3]) }; }).filter(Boolean);
const plano4 = acaoIni ? { ini: acaoIni, fim: acaoFim, meta: wiki((secPre(acaoS, 'Meta').find((l) => l.startsWith('**')) || '')),
  rotina: tabela(secPre(acaoS, 'Rotina diária')).map((c) => ({ bloco: wiki(c[0]), min: wiki(c[1]), fazer: wiki(c[2]), cmd: wiki(c[3]) })),
  semanas, calques: tabela(secPre(acaoS, 'Fichas de calques')).map((c) => ({ ideia: wiki(c[0]), disse: wiki(c[1]), diga: wiki(c[2]) })),
  emergencia: tabela(secPre(acaoS, 'Quando faltar a palavra')).map((c) => ({ situacao: wiki(c[0]), frase: wiki(c[1]) })) } : null;

// Decks do Anki
const decks = ler(F.decks).split('\n').filter((l) => l.startsWith('|')).map(cells).filter((c) => !isSep(c) && c[0] !== 'Deck').map((c) => ({ nome: wiki(c[0]), cartas: +c[1] || 0, palavras: +c[2] || 0, expr: +c[3] || 0, frases: +c[4] || 0, estudadas: +c[5] || 0, dificeis: +c[6] || 0, correcoes: +c[7] || 0 }));

// Notas de vocabulário (itens = linhas de tabela)
const notasVoc = ['Chunks', 'Collocations', 'Phrasal Verbs', 'Word Families'].map((nome) => { let rows = 0, hdr = 0, tab = false;
  for (const l of ler(dirE('4 - Vocabulário', nome + '.md')).split('\n')) { if (l.startsWith('|')) { if (!tab) { tab = true; hdr = 2; } if (hdr > 0) hdr--; else rows++; } else tab = false; }
  return { nome, itens: rows }; });
if (fs.existsSync(dirE('4 - Vocabulário', '1000 Chunks de Inglês.xlsx'))) notasVoc.unshift({ nome: '1000 Chunks (planilha)', itens: 1000, planilha: true });

// Materiais: vídeos resumidos, apostilas, aulas PPT, análises, prática
const materiais = [];
for (const f of lsDir(dirE('6 - Prática', 'Resumos de Vídeos')).filter((x) => x.endsWith('.md') && !/Exemplo/.test(x))) {
  const t = ler(dirE('6 - Prática', 'Resumos de Vídeos', f)), fm = (k) => (t.match(new RegExp('^' + k + ':\\s*(.+)$', 'm')) || [])[1] || '';
  materiais.push({ cat: 'Vídeo', titulo: limpa((t.match(/^# (?:Vídeo - )?(.+)$/m) || [, f])[1]), det: [fm('canal'), wiki((secPre(secoes(t), 'Ideia principal').find((l) => l.trim()) || '')).slice(0, 230)].filter(Boolean).join(' · '), data: fm('assistido'), link: fm('link') });
}
// Vídeos de entrevista da Lista de Vídeos (ainda sem resumo): aparecem como material para assistir, sem duplicar os que já têm resumo
{ const lista = ler(dirE('6 - Prática', 'Vídeos', 'Lista de Vídeos.md')), sec = (lista.split(/^## Extra — entrevistas.*$/m)[1] || '').split(/^## /m)[0];
  for (const l of sec.split('\n').filter((x) => /^\|\s*(⬜|🔄|✅)/.test(x))) {
    const c = l.split('|').map((x) => x.trim()), m = (c[2] || '').match(/^(.*?)\s*·\s*\[(.+)\]\((.+)\)$/), id = m && (m[3].match(/[?&]v=([\w-]+)/) || [])[1];
    if (m && id && !materiais.some((x) => x.link && x.link.includes(id))) materiais.push({ cat: 'Para assistir', titulo: m[2], det: `${m[1]} · ${c[3]} min · entrevista de emprego (${c[1] === '✅' ? 'assistido' : 'para assistir'})`, data: '', link: m[3] });
  } }
for (const f of lsDir(dirE('3 - Livro de Gramática', 'Apostilas')).filter((x) => x.endsWith('.md'))) materiais.push({ cat: 'Apostila', titulo: f.replace(/\.md$/, ''), det: 'Apostila gerada pela skill para a unidade do livro.', data: '', link: '' });
for (const f of lsDir(dirE('5 - Meus Erros', 'Aulas PowerPoint')).filter((x) => x.endsWith('.pptx')).sort()) materiais.push({ cat: 'Aula PPT', titulo: f.replace(/\.pptx$/, ''), det: '9 slides com roteiro do professor, para estudar e depois ensinar.', data: '', link: '' });
for (const f of lsDir(dirE('2 - Aulas da Professora', 'Análise das Aulas')).filter((x) => x.endsWith('.md'))) materiais.push({ cat: 'Análise', titulo: f.replace(/\.md$/, ''), det: 'Análise das aulas da professora.', data: '', link: '' });
for (const d of decks) materiais.push({ cat: 'Deck Anki', titulo: d.nome, det: `${d.cartas} cartas · ${d.estudadas} estudadas · ${d.dificeis} difíceis · ${d.correcoes} correções`, data: '', link: '' });
for (const n of notasVoc) materiais.push({ cat: 'Vocabulário', titulo: n.nome, det: `${n.itens} itens${n.planilha ? ' (planilha)' : ''}`, data: '', link: '' });
const falaWav = lsDir(dirE('6 - Prática', 'Fala')).filter((x) => x.endsWith('.wav'));
for (const f of falaWav) materiais.push({ cat: 'Prática', titulo: 'Gravação de fala', det: f, data: (f.match(/^(\d{4}-\d\d-\d\d)/) || [])[1] || '', link: '' });
const escutaDirs = lsDir(dirE('6 - Prática', 'Escuta')).filter((x) => fs.existsSync(path.join(dirE('6 - Prática', 'Escuta'), x)) && fs.statSync(path.join(dirE('6 - Prática', 'Escuta'), x)).isDirectory());
for (const d of escutaDirs) materiais.push({ cat: 'Prática', titulo: 'Áudio de escuta: ' + d.replace(/^\d{4}-\d\d-\d\d_/, ''), det: 'Áudio e ditado gerados pela skill.', data: (d.match(/^(\d{4}-\d\d-\d\d)/) || [])[1] || '', link: '' });
// Modo video: um item por vídeo estudado (partes já preparadas) e o baralho "Videos Dev" do Anki (palavras que o aluno não entendeu).
const dirVideos = dirE('6 - Prática', 'Vídeos');
const videosDev = lsDir(dirVideos).filter((x) => fs.existsSync(path.join(dirVideos, x, 'video.json')));
for (const d of videosDev) { let v = {}; try { v = JSON.parse(fs.readFileSync(path.join(dirVideos, d, 'video.json'), 'utf8')); } catch {} const partes = lsDir(path.join(dirVideos, d)).filter((x) => /^parte-\d+$/.test(x)).length; materiais.push({ cat: 'Prática', titulo: 'Vídeo de dev: ' + (v.titulo || d), det: `${v.canal || ''} · ${partes} parte(s) preparada(s) para ditado`, data: '', link: v.id ? 'https://www.youtube.com/watch?v=' + v.id : '' }); }
const palavrasVideo = ler(path.join(ing, '4 - Vocabulário', 'Anki Vídeos', 'palavras-videos.tsv')).split(/\r?\n/).slice(1).filter((l) => l.trim()).length;
if (palavrasVideo) materiais.push({ cat: 'Deck Anki', titulo: 'Videos Dev', det: `${palavrasVideo} palavras novas dos vídeos (importe Videos Dev.apkg no Anki)`, data: '', link: '' });
for (const f of lsDir(dirE('6 - Prática')).filter((x) => x.endsWith('.md'))) materiais.push({ cat: 'Prática', titulo: f.replace(/\.md$/, ''), det: 'Nota de prática.', data: '', link: '' });
const pratica = { fala: falaWav.length, escuta: escutaDirs.length, videosDev: videosDev.length, palavrasVideo, videos: materiais.filter((m) => m.cat === 'Vídeo').length, apostilas: materiais.filter((m) => m.cat === 'Apostila').length, ppt: materiais.filter((m) => m.cat === 'Aula PPT').length };

// Acerto por semana (segunda a domingo), só sessões completas; sessões interrompidas ficam à parte
const segunda = (s) => { const n = toDay(s); return fromDay(n - ((n + 3) % 7)); };   // 1970-01-01 foi quinta
const acertoSemanal = (() => { const m = new Map(); for (const s of sessoes) { if (s.total <= 0 || s.kind === "teste") continue; const k = segunda(s.data); const o = m.get(k) || { ini: k, ac: 0, total: 0, sessoes: 0, interrompidas: 0 }; if (s.parou) o.interrompidas++; else { o.ac += s.ac; o.total += s.total; o.sessoes++; } m.set(k, o); }
  return [...m.values()].sort((a, b) => a.ini.localeCompare(b.ini)).map((o) => ({ ...o, pct: o.total ? Math.round((o.ac / o.total) * 100) : null })); })();
// Arquivos de configuração do aluno (criados com valores padrão; podem ser editados à mão e não são sobrescritos)
const lerJson = (nome, padrao) => { const f = path.join(OUT_DIR, nome); if (!fs.existsSync(f)) { fs.mkdirSync(OUT_DIR, { recursive: true }); fs.writeFileSync(f, JSON.stringify(padrao, null, 2)); return padrao; } try { return { ...padrao, ...JSON.parse(fs.readFileSync(f, "utf8")) }; } catch { return padrao; } };
const metas = lerJson("metas.json", { dias7: 5, completas: 80, escuta1: 50, calcos: 10, base: 5, s3: 5, fila: 40, gapAviso: 3 });
const temas = lerJson("temas-vocab.json", {
  "Entrevista e trabalho": ["meeting", "meet", "agreement", "financial advisor"],
  "Dia a dia": [],
});
const temaDe = (w) => { for (const [tema, lista] of Object.entries(temas)) if (lista.some((x) => x.toLowerCase() === w.toLowerCase())) return tema; return "Dia a dia"; };
const vocabPorTema = Object.entries(palavras.filter((p) => !p.conhecida).reduce((o, p) => { const k = temaDe(p.w); o[k] = (o[k] || 0) + 1; return o; }, {})).map(([tema, n]) => ({ tema, n }));

// Escuta e vídeo: acerto na 1ª tentativa (ex.: "0/4 de 1ª" ou "10 frases, 0 de 1ª")
const prim1 = (lista) => { let ok = 0, tot = 0; for (const s of lista) { const m = s.raw.match(/(\d+)(?:\/(\d+))?\s*de 1ª/); if (!m) continue; const n = m[2] ? +m[2] : +((s.raw.match(/(\d+)\s*frases/) || [])[1] || 0); if (!n) continue; ok += +m[1]; tot += n; } return { ok, tot, pct: tot ? Math.round((ok / tot) * 100) : null }; };
const sessEscuta = sessoes.filter((s) => s.kind === "escuta" || s.kind === "video");
const esc1 = prim1(sessEscuta), esc1ant = prim1(sessEscuta.filter((s) => toDay(s.data) <= hoje - 7));

// Progresso por padrão: erros novos por semana, último erro e tendência (14 dias contra os 14 anteriores)
const semanasRec = [...Array(6)].map((_, i) => segunda(fromDay(hoje - 7 * (5 - i))));
const progressoPadroes = padroes.map((p) => {
  const tag = "p" + p.n, its = itens.filter((i) => i.data && i.tags.includes(tag));
  const porSemana = semanasRec.map((s) => its.filter((i) => segunda(i.data) === s).length);
  const ult = its.map((i) => i.data).sort().pop() || "";
  const rec = its.filter((i) => toDay(i.data) > hoje - 14).length, ant = its.filter((i) => toDay(i.data) <= hoje - 14 && toDay(i.data) > hoje - 28).length;
  return { n: p.n, nome: p.curto, abertos: p.abertos, porSemana, ultimo: ult, diasSem: ult ? hoje - toDay(ult) : null, rec, ant, tend: rec < ant ? "melhorou" : rec > ant ? "piorou" : "igual" };
}).sort((x, y) => y.abertos - x.abertos);
const novosPad = (re, de, ate) => { const ns = padroes.filter((p) => re.test(p.nome)).map((p) => "p" + p.n); return itens.filter((i) => i.data && i.tags.some((g) => ns.includes(g)) && toDay(i.data) > hoje - ate && toDay(i.data) <= hoje - de).length; };

const abertosDe = (re) => soma(padroes.filter((p) => re.test(p.nome)), (p) => p.abertos);
const completas = sessoes.filter((s) => s.total > 0 && s.kind !== "teste");
const pctCompl = (de, ate) => { const l = completas.filter((s) => toDay(s.data) > hoje - ate && toDay(s.data) <= hoje - de); return pct(l.filter((s) => !s.parou).length, l.length); };
const diasEm = (de, ate) => [...setDias].filter((d) => d > hoje - ate && d <= hoje - de).length;
const tend = (atual, ant, maiorMelhor) => (atual === null || ant === null || ant === undefined ? null : { delta: atual - ant, bom: atual === ant ? null : (atual > ant) === maiorMelhor });
const tendPad = (re) => { const r = novosPad(re, 0, 14), a = novosPad(re, 14, 28); return { delta: r - a, bom: r === a ? null : r < a, txt: r + " erros novos em 14 dias (antes: " + a + ")" }; };
const prontoEntrevista = [
  { id: "dias7", rotulo: "Dias estudados nos últimos 7", valor: diasEm(0, 7), meta: metas.dias7, fmt: "n", maiorMelhor: true, dica: "Constância vence volume.", tend: tend(diasEm(0, 7), diasEm(7, 14), true) },
  { id: "completas", rotulo: "Sessões concluídas (sem parar no meio)", valor: pctCompl(0, 14), meta: metas.completas, fmt: "%", maiorMelhor: true, dica: "Últimos 14 dias. Sessão curta e terminada vale mais.", tend: tend(pctCompl(0, 14), pctCompl(14, 28), true) },
  { id: "escuta1", rotulo: "Escuta e vídeo: acerto na 1ª tentativa", valor: esc1.pct, meta: metas.escuta1, fmt: "%", maiorMelhor: true, dica: esc1.tot ? esc1.ok + " de " + esc1.tot + " frases. Entrevista é ouvir uma vez só." : "Sem dados ainda.", tend: tend(esc1.pct, esc1ant.pct, true) },
  { id: "calcos", rotulo: "Tradução literal do português (abertos)", valor: abertosDe(/Calcos/i), meta: metas.calcos, fmt: "n", maiorMelhor: false, dica: "É o que mais denuncia o nível numa conversa.", tend: tendPad(/Calcos/i) },
  { id: "base", rotulo: "Verbo fora da forma base (abertos)", valor: abertosDe(/forma base|depois de .*to/i), meta: metas.base, fmt: "n", maiorMelhor: false, dica: "doesn't plays, can training.", tend: tendPad(/forma base|depois de .*to/i) },
  { id: "s3", rotulo: "-s da 3ª pessoa (abertos)", valor: abertosDe(/-s da 3/i), meta: metas.s3, fmt: "n", maiorMelhor: false, dica: "he works, she needs.", tend: tendPad(/-s da 3/i) },
  { id: "fila", rotulo: "Erros esperando na fila", valor: itens.filter((i) => i.tipo === "fila").length, meta: metas.fila, fmt: "n", maiorMelhor: false, dica: "Só " + ativos.length + " estudam por vez; o resto espera.", tend: null },
];
const gap = { dias: semDias, aviso: semDias !== null && semDias >= metas.gapAviso, ultimo: ultimo === null ? "" : fromDay(ultimo) };

// ───────────── Saída ─────────────
const data = {
  gerado: new Date().toLocaleString('sv-SE'), hoje: hojeStr, inicio: inicioStr,
  kpi: { sequencia: atual, maior, diasCumpridos: cumpridos, diasDecorridos: decorridos, sessoes: sessoes.length, questoes: totalQ, acertos: totalAc, pct: pct(totalAc, totalQ), semDias,
    abertos: abertosTotal, vezes: vezesTotal, ativos: ativos.length, fila: itens.filter((i) => i.tipo === 'fila').length, dominados: dominadosN, vencidos: vencidos.length,
    palavras: palavras.length, palavrasAprendendo: palavras.filter((p) => !p.conhecida).length, palavrasConhecidas: palavras.filter((p) => p.conhecida).length, palavrasVenc,
    emObservacao, habMaisBaixa, nivelMedio, nivelRotulo: rotuloNivel(nivelMedio), meta, metaRotulo: rotuloNivel(meta), aulas: aulas.length, tendencia },
  acertoSemanal, prontoEntrevista, progressoPadroes, vocabPorTema, gap, metasEntrevista: metas,
  dias, sessoes: sessoes.slice(-14).reverse(), porGrupo: Object.values(porGrupo).map((g) => ({ ...g, pct: pct(g.ac, g.total) })), acertoPorGrupo, testes, topicos,
  padroes, candidatos, verbosIrr, skills: skills.map((s) => ({ ...s, rotulo: rotuloNivel(s.nivel) })), skillHist,
  caixas: { erros: [1, 2, 3, 4, 5].map((c) => ativos.filter((i) => i.caixa === c).length), palavras: [1, 2, 3, 4, 5].map((c) => palavras.filter((p) => !p.conhecida && p.caixa === c).length) },
  erroPorDia, palavrasPorDia: palavras.reduce((o, p) => { if (p.data) o[p.data] = (o[p.data] || 0) + 1; return o; }, {}),
  topErros: [...ativos].sort((a, b) => b.n - a.n).slice(0, 6).map(({ chave, topico, ruim, bom, dica, n, caixa, revisar }) => ({ chave, topico, ruim, bom, dica, n, caixa, revisar })),
  sessoesAll: sessoes.map(({ data, raw, ac, total, parou, kind, grupo, topic }) => ({ data, raw, ac, total, parou, kind, grupo, topic })),
  itens: itens.map((i) => ({ ...i, venc: i.tipo === 'ativo' && !!i.revisar && toDay(i.revisar) <= hoje })),
  palavrasAll: palavras.map((p) => ({ ...p, venc: !p.conhecida && !!p.revisar && toDay(p.revisar) <= hoje })),
  mapa, regras, roteiro, rotina, principios, plano4, decks, notasVoc, materiais, pratica,
  unidades, unidadeAtual, nivelamento, aulas, topicoSemana: topicoSemana[1] || '', topicoDesde: topicoSemana[2] || '', plano,
  insights: { melhorar: melhorar.slice(0, 12), bons: bons.slice(0, 7), proximos },
};

const tpl = fs.readFileSync(path.join(aqui, 'dashboard.template.html'), 'utf8');
const rotulos = (t) => t.replace(/Calcos do português/g, 'Tradução literal do português');   // nome mais claro para o aluno (a fonte no vault não muda)
const json = rotulos(JSON.stringify(data)).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, (c) => '\\u' + c.charCodeAt(0).toString(16));
const html = tpl.replace('/*__DATA__*/null', () => json);
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT, html);
fs.writeFileSync(path.join(OUT_DIR, 'dados.json'), JSON.stringify({ kpi: data.kpi, plano: data.plano, topicoSemana: data.topicoSemana, hoje: data.hoje }));   // lido pelo chat (English/App)
console.log(`📊 Dashboard: ${dias.length} dias · ${sessoes.length} sessões · ${totalQ} questões (${acertoPorGrupo.map((g) => `${g.grupo} ${g.pct}%`).join(' · ') || 'sem acerto'}) · nível ${rotuloNivel(nivelMedio)} → ${OUT}`);

if (process.argv.includes('--abrir')) {
  if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '', OUT], { detached: true, stdio: 'ignore' }).unref();
  else spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [OUT], { detached: true, stdio: 'ignore' }).unref();
}
