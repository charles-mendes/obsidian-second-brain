#!/usr/bin/env node
// decks.mjs — lê os decks do Anki do aluno e gera material para a skill /english-drill.
//
// Uso (Node 22.15+ ou 24, sem instalar nada: zstd e SQLite já vêm no Node):
//   node --no-warnings decks.mjs resumo            → Parte 1: resumo na tela (cartas, tipos, estatística, exemplos)
//   node --no-warnings decks.mjs exportar <arq>    → grava todas as cartas limpas em JSON (para a revisão e a geração)
//   Opções: --decks "<pasta>"  (padrão: English/4 - Vocabulário/Decks do Anki do vault)
//
// Lê: .apkg (zip com collection.anki21b [zstd] / .anki21 / .anki2 em SQLite) e .txt (separado por tab, linhas # ignoradas).
// Nunca altera os arquivos originais: o .apkg é extraído numa pasta temporária.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const modo = args[0] || 'resumo';
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..'); // raiz do repositório
const DECKS = opt('--decks', path.join(ROOT, 'English', '4 - Vocabulário', 'Decks do Anki'));

// ---------------------------------------------------------------- limpeza
const ENT = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'", rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', hellip: '…', ndash: '–', mdash: '—' };
export function limpar(s) {
  return String(s ?? '')
    .replace(/\[sound:[^\]]*\]/g, ' ')
    .replace(/<img[^>]*>/gi, ' ')
    .replace(/<br\s*\/?>|<\/div>|<\/p>|<\/li>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\{\{c\d+::(.*?)(::[^}]*)?\}\}/g, '$1')        // cloze: {{c1::forbade::V2}} → forbade
    .replace(/&(#?\w+);/g, (m, e) => ENT[e] ?? (e.startsWith('#') ? String.fromCharCode(+e.slice(1)) : m))
    .replace(/[​-‍﻿]/g, '').replace(/[’‘]/g, "'").replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ').trim();
}

// ---------------------------------------------------------------- idioma
const PT_W = new Set('que não nao eu você voce ele ela nós nos eles elas de da do das dos para pra uma um com é está esta estou são sao foi era meu minha seu sua isso isto aqui muito mais mas por como quando onde porque também tambem já ja ao à às na no nas nos pelo pela fazer ter vai vou'.split(' '));
const EN_W = new Set('the you i he she it we they is are am was were be been to of and a an in on at for with this that what do does did not have has had will would can could my your his her our their me him them there here how why when where which who'.split(' '));
export function idioma(s) {
  const t = s.toLowerCase();
  let pt = (t.match(/[ãõçáéíóúâêôà]/g) || []).length * 2, en = 0;
  for (const w of t.split(/[^a-zà-ú']+/)) { if (PT_W.has(w)) pt++; if (EN_W.has(w)) en++; }
  if (/\b\w+'(s|t|re|ll|ve|m|d)\b/.test(t)) en += 2;
  return { pt, en, lang: pt > en ? 'pt' : en > pt ? 'en' : '?' };
}

// ---------------------------------------------------------------- tipo
export function tipo(en) {
  const palavras = en.replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
  if (palavras.length === 1 || (palavras.length === 2 && palavras[0].toLowerCase() === 'to')) return 'palavra';
  if (palavras.length <= 4 && !/[.!?]$/.test(en)) return 'expressao';
  return 'frase';
}

// ---------------------------------------------------------------- campos por tipo de nota
// Campos conhecidos: o resto é descoberto pela detecção de idioma.
const CAMPO_IGNORAR = /^(id|audio|.*audio|image|imagem|attribution|transcription|type answer|occlusion|header|comments|add reverse|remark|vt\d)$/i;
function mapearNota(campos, valores) {
  const v = Object.fromEntries(campos.map((c, i) => [c, limpar(valores[i])]));
  const itens = [];
  const lower = Object.fromEntries(Object.entries(v).map(([k, x]) => [k.toLowerCase(), x]));
  // 1) Deck de palavras com definição em inglês (1000 Basic English Words)
  if (lower.word) {
    itens.push({ en: lower.word, pt: '', def: lower.definition || '', classe: lower['part of speech'] || '', origem: 'word' });
    if (lower.example) itens.push({ en: lower.example, pt: '', def: '', origem: 'example', palavra: lower.word });
    return itens;
  }
  // 2) Deck de verbos irregulares (V1/V2/V3 + exemplo em cloze)
  if (lower.v1) {
    itens.push({ en: lower.v1, pt: '', def: lower.definition || '', formas: [lower.v1, lower.v2, lower.v3], origem: 'verbo' });
    if (lower.example) itens.push({ en: lower.example, pt: '', def: '', origem: 'example', palavra: lower.v1 });
    return itens;
  }
  // 3) Frente/verso genérico: descobre qual lado é EN e qual é PT
  const txt = Object.entries(v).filter(([k, x]) => x && !CAMPO_IGNORAR.test(k)).map(([, x]) => x);
  if (!txt.length) return itens;
  const sc = txt.map(x => ({ x, ...idioma(x) }));
  const pt = [...sc].sort((a, b) => (b.pt - b.en) - (a.pt - a.en))[0];
  if (sc.length > 1 && pt.lang === 'pt') {
    const en = sc.filter(s => s !== pt).sort((a, b) => (b.en - b.pt) - (a.en - a.pt))[0];
    itens.push({ en: en.x, pt: pt.x, def: '', origem: 'frente-verso' });
  } else itens.push({ en: sc[0].x, pt: '', def: sc[1]?.x || '', origem: 'frente-verso-en' }); // nenhum lado em PT: frente = termo, verso = definição
  return itens;
}

// ---------------------------------------------------------------- tópicos (26 da skill)
const IRREG_BASE = 'be have do say go get make know think take see come want look give find tell feel leave put mean keep let begin seem show hear run hold bring write sit stand lose pay meet set learn lead understand speak read spend grow win teach buy send build fall cut sell drive break wear choose catch draw eat drink sleep sing swim ride fly forget forgive hide shoot steal wake throw shake hit hurt cost'.split(' ');
const IRREG_PAST = new Set('was were had did said went got made knew thought took saw came gave found told felt left put meant kept let began seemed showed heard ran held brought wrote sat stood lost paid met set learnt led understood spoke read spent grew won taught bought sent built fell cut sold drove broke wore chose caught drew ate drank slept sang swam rode flew forgot forgave hid shot stole woke threw shook hit hurt cost'.split(' '));
const PARTIC = new Set('been had done said gone got gotten made known thought taken seen come given found told felt left put meant kept let begun shown heard run held brought written sat stood lost paid met set learnt learned led understood spoken read spent grown won taught bought sent built fallen cut sold driven broken worn chosen caught drawn eaten drunk slept sung swum ridden flown forgotten forgiven hidden shot stolen woken thrown shaken hit hurt cost'.split(' '));
export function carregarIrregulares(cartas) { // completa as listas com o deck de verbos irregulares, se houver
  for (const c of cartas) if (c.formas) { const [, v2, v3] = c.formas.map(f => (f || '').toLowerCase().split(/[\/,]/)[0].trim()); if (v2 && !v2.endsWith('ed')) IRREG_PAST.add(v2); if (v3 && !v3.endsWith('ed')) PARTIC.add(v3); }
}
const PARTICULAS = '(up|out|off|on|down|away|back|over|in|into|through|around|along|after|for|across)';
const PHRASAL_V = '(get|got|getting|gets|go|went|goes|going|gone|come|came|comes|coming|take|took|takes|taking|taken|put|puts|putting|look|looks|looked|looking|give|gave|gives|given|turn|turned|turns|call|called|calls|pick|picked|find|found|set|sets|run|ran|runs|break|broke|broken|bring|brought|carry|carried|figure|figured|show|showed|work|worked|wake|woke|grow|grew|hang|hung|keep|kept|make|made|check|checked|fill|filled|sort|sorted|back|backed|fall|fell|hold|held|move|moved|pass|passed|point|pointed|shut|throw|threw|try|tried|log|logged|sign|signed|speed|slow|catch|caught|drop|dropped|end|ended|let|leave|left|stand|stood|sit|sat|cut|run)';
const RE = {
  'do-does-did': /\b(do|does|did|don't|doesn't|didn't)\b/,
  'present-perfect': null, // função abaixo
  passive: null,
  future: /\b(will|won't|shall)\b|'ll\b|\b(am|is|are|'m|'re|'s)\s+going\s+to\s+\w+/,
  'past-continuous': /\b(was|were|wasn't|weren't)\s+(\w+ly\s+)?\w+ing\b/,
  continuous: /\b(am|is|are|'m|'re|isn't|aren't)\s+(\w+ly\s+)?(?!going to)\w{2,}ing\b/,
  modals: /\b(can|can't|cannot|could|couldn't|should|shouldn't|must|mustn't|might|may|have to|has to|had to|would like|'d like)\b/,
  'there-it': /\bthere\s+(is|are|was|were|will be|has been|have been|isn't|aren't|wasn't|weren't)\b|\bthere's\b|^it('s| is| was) \w+/i,
  reported: /\b(said|told \w+|asked \w+)\s+(that|if|whether|to)\b|\b(know|tell me|wonder) (where|what|when|why|how|if|who)\b/,
  'verb-patterns': /\b(want|wants|wanted|need|needs|needed|decide[ds]?|plan(s|ned)?|hope[ds]?|forg[eo]t|learn(ed|t|s)?|try|tried|would like|'d like)\s+(\w+\s+)?to\s+\w+|\b(enjoy|enjoys|enjoyed|finish(ed|es)?|stop(ped|s)?|mind|suggest(ed|s)?|avoid(ed|s)?|keep|kept)\s+\w+ing\b|\b(want|told|asked)\s+(me|you|him|her|us|them)\s+to\b/,
  auxiliaries: /\b(yes|no),\s+(i|you|he|she|it|we|they)\s+(do|does|did|am|is|are|was|were|have|has|had|can|will|don't|doesn't|didn't|'m not|isn't|aren't|wasn't|weren't|haven't|hasn't|can't|won't)\b|\b(so|neither|nor)\s+(do|does|did|am|is|are|was|were|have|has|can|will)\s+(i|you|he|she|we|they)\b|,\s*(don't|doesn't|didn't|isn't|aren't|wasn't|weren't|haven't|hasn't|can't|won't|do|does|did|is|are|was|were|have|has|can|will)\s+(you|he|she|it|we|they|i)\s*\?|\b(me too|me neither|i don't either|i do too)\b/,
  'do-make': /\b(make|makes|made|making)\s+(a\s+|an\s+|the\s+)?(mistake|decision|money|plan|call|noise|progress|effort|sense|friends|difference|choice|deal|change|request|sure|fun|room|bed|fortune|living|appointment|list|breakfast|lunch|dinner|coffee)|\b(get|gets|got|getting|gotten)\s+(angry|lost|married|dressed|tired|better|worse|ready|home|bored|sick|old|upset|wet|hungry|nervous|fired|hired|promoted)\b|\b(do|does|did|doing)\s+(the\s+|my\s+|your\s+)?(homework|dishes|business|job|work|best|research|favor|favour|exercise|laundry)|\bgo\s+\w+ing\b|\bhave\s+(breakfast|lunch|dinner|a shower|a break|a meeting|fun|a good time)/,
  determiners: /\b(some|any|anything|anyone|anybody|nothing|nobody|someone|somebody|something|much|many|few|little|every|everyone|everybody|everything|all|most|both|either|neither|none|these|those)\b/,
  adverbs: /\b(always|usually|often|sometimes|never|rarely|already|still|yet|too|enough|\w{3,}ly)\b/,
  clauses: /\b(if|when|because|although|while|unless|until|who|which|whose)\b|,\s*so\b|\bthat\s+(i|you|he|she|it|we|they)\b/,
  questions: /^(what|where|when|why|who|whom|which|how)\b.*\?$/i,
  comparatives: /\b(\w+er|more|less|better|worse)\s+than\b|\b(the\s+(most|least|best|worst|\w+est))\b|\bas\s+\w+\s+as\b/,
  pronouns: /\b(myself|yourself|himself|herself|itself|ourselves|themselves|mine|yours|hers|ours|theirs|whose)\b|\b\w+'s\s+(car|house|phone|book|job|mother|father|wife|husband|friend|name)/,
  plurals: /\b(children|people|men|women|feet|teeth|mice|information|advice|news|furniture|equipment|homework|money)\b/,
  articles: /\b(an)\s+\w+|\b(at|go to|went to)\s+(work|home|school|church|bed)\b/,
  prepositions: /\b(in|on|at)\s+(the\s+)?(morning|afternoon|evening|night|monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekend|january|february|march|april|may|june|july|august|september|october|november|december|\d{1,2}(:\d\d)?\s*(am|pm|o'clock)?|\d{4})\b|\b(since|until|during|ago|for\s+\d+|arrive[ds]?\s+(in|at))\b/,
  'be-have': /^(i|you|he|she|it|we|they|my \w+|the \w+)\s+(am|is|are|was|were|'m|'re|'s)\s+(?!\w+ing\b)/i,
};
export function topicos(en) {
  const t = en.toLowerCase().replace(/[’]/g, "'");
  const out = new Set();
  const words = t.split(/[^a-z']+/).filter(Boolean);
  for (const [k, re] of Object.entries(RE)) if (re && re.test(t)) out.add(k);
  // present perfect: have/has + particípio (sem "to")
  if (/\b(have|has|haven't|hasn't|'ve)\s+(\w+\s+)?(\w+ed|\w+en)\b/.test(t) || words.some((w, i) => /^(have|has|haven't|hasn't)$|'ve$/.test(w) && (PARTIC.has(words[i + 1]) || PARTIC.has(words[i + 2])) && words[i + 1] !== 'to')) out.add('present-perfect');
  // passiva: be + particípio
  if (words.some((w, i) => /^(is|are|was|were|been|be|being|isn't|aren't|wasn't|weren't)$/.test(w) && (PARTIC.has(words[i + 1]) || /^\w+ed$/.test(words[i + 1] || '')) && !['tired', 'interested', 'excited', 'bored', 'worried', 'married', 'surprised', 'scared', 'used', 'supposed'].includes(words[i + 1]))) out.add('passive');
  // phrasal verbs
  if (new RegExp(`\\b${PHRASAL_V}\\s+(\\w+\\s+)?${PARTICULAS}\\b`).test(t)) out.add('phrasal');
  // passado: irregular / regular, e "story" (2+ verbos no passado)
  const passIrreg = words.filter((w, i) => IRREG_PAST.has(w) && !['have', 'has', 'had', 'be', 'to'].includes(words[i - 1]) && !(w === 'read' || w === 'put' || w === 'cut' || w === 'set' || w === 'let' || w === 'hit' || w === 'hurt' || w === 'cost') );
  const passReg = words.filter((w, i) => /^\w{3,}ed$/.test(w) && !['have', 'has', 'had', 'is', 'are', 'was', 'were', 'be', 'been', 'get', 'got'].includes(words[i - 1]) && !['need', 'feed', 'seed', 'speed', 'bed', 'red', 'shed', 'tired', 'interested', 'excited', 'bored', 'worried', 'married', 'surprised', 'scared', 'used', 'supposed'].includes(w));
  if (passIrreg.length) out.add('irregular');
  if (passIrreg.length + passReg.length >= 1 && /\b(yesterday|last|ago|this morning|in \d{4})\b/.test(t)) out.add('present-past');
  if (passIrreg.length + passReg.length >= 2) out.add('story');
  if (/\b(usually|every day|every week|always|often)\b/.test(t) && /\b(he|she|it)\s+\w+s\b/.test(t)) out.add('present-past');
  return [...out];
}

// ---------------------------------------------------------------- leitura dos decks
function lerApkg(arquivo) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'deck-'));
  try {
    execFileSync('unzip', ['-o', '-q', arquivo, 'collection.anki21b', 'collection.anki21', 'collection.anki2', '-d', tmp], { stdio: 'ignore' });
  } catch { /* unzip devolve erro se algum nome não existir; os que existem são extraídos */ }
  let db;
  if (fs.existsSync(path.join(tmp, 'collection.anki21b'))) {
    fs.writeFileSync(path.join(tmp, 'col.db'), zlib.zstdDecompressSync(fs.readFileSync(path.join(tmp, 'collection.anki21b'))));
    db = path.join(tmp, 'col.db');
  } else db = ['collection.anki21', 'collection.anki2'].map(f => path.join(tmp, f)).find(fs.existsSync);
  if (!db) throw new Error('sem coleção dentro do .apkg');
  const con = new DatabaseSync(db, { readOnly: true });
  const tabelas = new Set(con.prepare("select name from sqlite_master where type='table'").all().map(r => r.name));
  // campos de cada tipo de nota: esquema novo (tabela fields) ou antigo (JSON em col.models)
  const campos = {};
  if (tabelas.has('fields')) for (const r of con.prepare('select ntid, ord, name from fields order by ntid, ord').all()) (campos[r.ntid] ??= [])[r.ord] = r.name;
  else { const m = JSON.parse(con.prepare('select models from col').get().models || '{}'); for (const [id, mm] of Object.entries(m)) campos[id] = mm.flds.map(f => f.name); }
  // estatística por nota (soma/pior das cartas da nota) + quantas vezes apertou "Errei" (revlog ease=1)
  const est = {};
  let temEst = false;
  const errei = {};
  if (tabelas.has('revlog')) for (const r of con.prepare('select cid, sum(ease=1) n from revlog group by cid').all()) errei[r.cid] = r.n;
  if (tabelas.has('cards')) for (const r of con.prepare('select id, nid, reps, lapses, factor from cards').all()) {
    const e = (est[r.nid] ??= { reps: 0, lapses: 0, ease: null, errei: 0 });
    e.reps += r.reps; e.lapses = Math.max(e.lapses, r.lapses); e.errei += errei[r.id] || 0;
    if (r.factor > 0) e.ease = e.ease == null ? r.factor / 1000 : Math.min(e.ease, r.factor / 1000);
    if (r.reps > 0) temEst = true;
  }
  const notas = con.prepare('select id, mid, flds from notes').all();
  con.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  const cartas = [];
  for (const n of notas) {
    const nomes = campos[n.mid] || n.flds.split('\x1f').map((_, i) => `campo${i}`);
    const e = est[n.id] || { reps: 0, lapses: 0, ease: null, errei: 0 };
    for (const it of mapearNota(nomes, n.flds.split('\x1f'))) cartas.push({ ...it, reps: e.reps, lapses: e.lapses, ease: e.ease, errei: e.errei });
  }
  return { cartas, temEst, notas: notas.length };
}
function lerTxt(arquivo) {
  const linhas = fs.readFileSync(arquivo, 'utf8').split(/\r?\n/).filter(l => l && !l.startsWith('#'));
  const cartas = linhas.flatMap(l => mapearNota(['Front', 'Back'], l.split('\t')).map(it => ({ ...it, reps: 0, lapses: 0, ease: null, errei: 0 })));
  return { cartas, temEst: false, notas: linhas.length };
}

// Difícil = regra do aluno (lapses >= 3 ou ease < 2.0) OU apertou "Errei" pelo menos 1 vez no histórico.
// (Com pouco tempo de estudo ninguém chega a 3 lapses; o "Errei" do revlog é o sinal real de dificuldade.)
export const ehDificil = c => c.lapses >= 3 || (c.ease != null && c.ease < 2.0) || c.errei >= 1;
export const pesoDificil = c => c.errei * 10 + c.lapses * 5 + (c.ease != null && c.ease < 2.5 ? (2.5 - c.ease) * 10 : 0);

export function lerTodos(pasta = DECKS) {
  const decks = [];
  for (const f of fs.readdirSync(pasta).sort()) {
    const arq = path.join(pasta, f), ext = path.extname(f).toLowerCase();
    if (ext !== '.apkg' && ext !== '.txt') continue;
    const nome = path.basename(f, ext);
    const r = ext === '.apkg' ? lerApkg(arq) : lerTxt(arq);
    decks.push({ nome, ...r });
  }
  // remover duplicadas entre os decks (mesmo inglês normalizado); guarda em quais decks aparece
  const vistos = new Map(); let dup = 0;
  for (const d of decks) {
    d.unicas = [];
    for (const c of d.cartas) {
      if (!c.en) continue;
      const chave = c.en.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9' ]/g, '').replace(/\s+/g, ' ').trim();
      if (!chave) continue;
      if (vistos.has(chave)) { dup++; const v = vistos.get(chave); v.decks.add(d.nome); v.errei = Math.max(v.errei, c.errei); v.lapses = Math.max(v.lapses, c.lapses); v.dificil = ehDificil(v); continue; }
      const carta = { ...c, chave, deck: d.nome, decks: new Set([d.nome]), tipo: tipo(c.en) };
      carta.dificil = ehDificil(carta);
      vistos.set(chave, carta); d.unicas.push(carta);
    }
  }
  const todas = decks.flatMap(d => d.unicas);
  carregarIrregulares(todas);
  for (const c of todas) c.topicos = c.tipo === 'palavra' ? [] : topicos(c.en);
  return { decks, todas, dup };
}

// ---------------------------------------------------------------- seleção (o que entra nos arquivos gerados)
const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(SKILL, 'references', 'decks');
const VOCAB = opt('--vocab', path.join(ROOT, 'English', '5 - Meus Erros', 'Minhas Palavras.md'));
const PERFIL = opt('--perfil', path.join(ROOT, 'English', '5 - Meus Erros', 'Perfil de Erros.md'));
const REVISAO = path.join(OUT, 'revisao.tsv');
export const TOPICOS = ['present-past', 'irregular', 'story', 'do-does-did', 'articles', 'be-have', 'plurals', 'prepositions', 'phrasal', 'continuous', 'future', 'past-continuous', 'questions', 'comparatives', 'pronouns', 'present-perfect', 'verb-patterns', 'modals', 'there-it', 'auxiliaries', 'do-make', 'determiners', 'adverbs', 'clauses', 'passive', 'reported'];
const MAX_FRASES = 40, MAX_DIFICEIS = 100;

function conhecidas() {
  if (!fs.existsSync(VOCAB)) return new Set();
  const t = fs.readFileSync(VOCAB, 'utf8'); const i = t.indexOf('## Conhecidas');
  return new Set(i < 0 ? [] : [...t.slice(i).matchAll(/^- \[x\] (.+?) \(/gm)].map(m => m[1].toLowerCase().trim()));
}
const bomTamanho = c => { const n = c.en.split(/\s+/).length; return n >= 4 && n <= 16 ? 0 : 1; };
export function selecionar(todas, rev = lerRevisao()) {
  const known = conhecidas();
  const excluida = c => { const r = rev.get(c.chave); return r && (r.status === "fora" || r.status === "duvidosa"); };
  const util = c => !excluida(c) && !/:\s*$/.test(c.en) && (c.dificil || c.en.split(/\s+/).length <= 20);
  todas = todas.filter(util);
  const palavras = todas.filter(c => (c.tipo === 'palavra' || (c.tipo === 'expressao' && /Collocations|Girias/.test(c.deck))) && !known.has(c.en.toLowerCase()));
  const frasesPorTop = {}; const usadas = new Set();
  const cand = Object.fromEntries(TOPICOS.map(t => [t, todas.filter(c => c.tipo !== 'palavra' && c.topicos.includes(t))]));
  // tópicos com menos candidatas escolhem primeiro, para não ficarem sem frase
  for (const t of [...TOPICOS].sort((a, b) => cand[a].length - cand[b].length)) {
    const ord = [...cand[t]].sort((a, b) => pesoDificil(b) - pesoDificil(a) || bomTamanho(a) - bomTamanho(b) || (b.pt ? 1 : 0) - (a.pt ? 1 : 0) || a.topicos.length - b.topicos.length);
    const sel = ord.filter(c => !usadas.has(c.chave)).slice(0, MAX_FRASES);
    if (sel.length < MAX_FRASES) sel.push(...ord.filter(c => usadas.has(c.chave) && !sel.includes(c)).slice(0, MAX_FRASES - sel.length));
    sel.forEach(c => usadas.add(c.chave)); frasesPorTop[t] = sel;
  }
  const dificeis = todas.filter(c => c.dificil).sort((a, b) => pesoDificil(b) - pesoDificil(a)).slice(0, MAX_DIFICEIS);
  const todasSel = new Map();
  for (const c of [...dificeis, ...Object.values(frasesPorTop).flat(), ...palavras]) todasSel.set(c.chave, c);
  return { palavras, frasesPorTop, dificeis, sel: [...todasSel.values()] };
}

// ---------------------------------------------------------------- revisão (Parte 1.5)
// revisao.tsv: chave · status (ok|corrigido|duvidosa|fora) · en · pt · motivo · deck · orig — reaproveitado em novas rodadas
function lerRevisao() {
  const m = new Map();
  if (fs.existsSync(REVISAO)) for (const l of fs.readFileSync(REVISAO, 'utf8').split('\n').slice(1)) {
    if (!l.trim()) continue; const [chave, status, en, pt, motivo, deck, orig] = l.split('\t'); m.set(chave, { status, en, pt, motivo, deck, orig });
  }
  return m;
}
function gravarRevisao(m) {
  fs.mkdirSync(OUT, { recursive: true });
  const linhas = ['chave\tstatus\ten\tpt\tmotivo\tdeck\torig', ...[...m].map(([k, r]) => [k, r.status, r.en, r.pt, r.motivo || '', r.deck, r.orig || ''].map(x => String(x ?? '').replace(/[\t\n]/g, ' ')).join('\t'))];
  fs.writeFileSync(REVISAO, linhas.join('\n') + '\n');
}
const LOTE = 50;
function lotesPendentes(sel, rev) {
  const pend = sel.filter(c => !rev.has(c.chave)).sort((a, b) => (a.tipo === 'palavra') - (b.tipo === 'palavra') || a.deck.localeCompare(b.deck));
  const lotes = []; for (let i = 0; i < pend.length; i += LOTE) lotes.push(pend.slice(i, i + LOTE));
  return lotes;
}

// ---------------------------------------------------------------- geração (Parte 2)
const PADROES = [ // ligação carta → padrão do Perfil (heurística; o que não encaixa fica em "vocabulário")
  ['p1', c => c.topicos.includes('story')],
  ['p11', c => /\b(to|did|didn't|does|doesn't|don't|will|can|must|should)\s+\w+/.test(c.en.toLowerCase()) && c.topicos.some(t => ['verb-patterns', 'do-does-did', 'modals'].includes(t))],
  ['p2', c => c.formas || c.topicos.includes('irregular')],
  ['p4', c => c.topicos.includes('phrasal') || c.topicos.includes('prepositions')],
  ['p10', c => c.topicos.includes('present-past') || c.topicos.includes('continuous')],
  ['p8', c => c.tipo === 'expressao'],
];
function nomesPadroes() {
  const n = {}; if (fs.existsSync(PERFIL)) for (const m of fs.readFileSync(PERFIL, 'utf8').matchAll(/^\| (\d+) \| \*\*(.+?)\*\*/gm)) n['p' + m[1]] = m[2].replace(/\*/g, '');
  return n;
}
const esc = s => String(s ?? '').replace(/\|/g, '\\|');
export function gerar(decks, todas) {
  const rev = lerRevisao();
  const { palavras, frasesPorTop, dificeis } = selecionar(todas, rev);
  const final = c => { const r = rev.get(c.chave); return !r || r.status !== "ok" && r.status !== "corrigido" ? null : { ...c, en: r.en || c.en, pt: r.pt || c.pt, corrigida: r.status === 'corrigido' }; };
  let semRevisao = 0; const f = c => { if (!rev.has(c.chave)) semRevisao++; return final(c); };
  fs.mkdirSync(path.join(OUT, 'frases'), { recursive: true });
  const hoje = new Date().toISOString().slice(0, 10);
  const cab = `<!-- gerado por scripts/decks.mjs em ${hoje}; rode de novo se os decks mudarem. Não edite à mão (exceto correções, ver SKILL.md). -->\n`;
  // palavras.tsv
  const pal = palavras.map(f).filter(Boolean).filter(c => c.pt).sort((a, b) => b.dificil - a.dificil || pesoDificil(b) - pesoDificil(a) || a.en.localeCompare(b.en));
  fs.writeFileSync(path.join(OUT, 'palavras.tsv'), 'palavra\ttraducao\tdeck\tdificil\tlapses\terrei\n' + pal.map(c => [c.en, c.pt, c.deck, c.dificil ? 'sim' : 'não', c.lapses, c.errei].join('\t')).join('\n') + '\n');
  // frases/<tópico>.md
  const contTop = {};
  for (const t of TOPICOS) {
    const fr = (frasesPorTop[t] || []).map(f).filter(c => c && c.pt);
    contTop[t] = fr.length;
    fs.writeFileSync(path.join(OUT, 'frases', `${t}.md`), `${cab}# Frases dos decks — ${t}\n\nFrases reais dos decks do Anki do aluno, já revisadas (Parte 1.5). Use como **ponto de partida** e sempre **reescreva** a frase na questão (nunca a carta igual).\n🔥 = o aluno já errou essa carta no Anki.\n\n` +
      (fr.length ? fr.map((c, i) => `${i + 1}. ${c.dificil ? '🔥 ' : ''}${c.en} — ${c.pt} · *${c.deck}*${c.corrigida ? ' · ✏️ corrigida' : ''}`).join('\n') : '_Nenhuma frase dos decks neste tópico._') + '\n');
  }
  // dificeis.md (agrupado por padrão do Perfil)
  const nomes = nomesPadroes(); const grupos = {};
  for (const c of dificeis.map(f).filter(Boolean)) { const p = (PADROES.find(([, fn]) => fn(c)) || ['vocab'])[0]; (grupos[p] ??= []).push(c); }
  let dif = `${cab}# Cartas difíceis dos decks (top ${MAX_DIFICEIS})\n\nDifícil = apertou "Errei" pelo menos 1 vez no Anki, ou lapses ≥ 3, ou ease < 2,0. Ordenadas pelo número de erros. Agrupadas pelos padrões do [[Perfil de Erros]] quando a carta testa o mesmo ponto (ligação automática, aproximada).\n`;
  for (const p of [...PADROES.map(x => x[0]), 'vocab']) if (grupos[p]) {
    dif += `\n## ${p === 'vocab' ? 'Vocabulário (sem padrão de gramática)' : `#${p} — ${nomes[p] || ''}`}\n\n` + grupos[p].map(c => `- ${c.en}${c.pt ? ' — ' + c.pt : ''} · *${c.deck}* · errou ${c.errei}×${c.lapses ? ` · lapses ${c.lapses}` : ''}${c.topicos?.length ? ` · {${c.topicos.join(', ')}}` : ''}`).join('\n') + '\n';
  }
  fs.writeFileSync(path.join(OUT, 'dificeis.md'), dif);
  // correcoes.md
  const corr = [...rev.values()].filter(r => r.status === "corrigido" || r.status === "duvidosa");
  const porDeckCorr = {}; for (const r of corr.filter(r => r.status === 'corrigido')) porDeckCorr[r.deck] = (porDeckCorr[r.deck] || 0) + 1;
  fs.writeFileSync(path.join(OUT, 'correcoes.md'), `${cab}# Correções das cartas dos decks\n\nCartas com erro (inglês, tradução ou naturalidade). Os arquivos de treino usam a versão ✅. Os decks originais do Anki **não** foram alterados.\nFormato: deck · ❌ original → ✅ corrigido · 💡 motivo. ⚠️ = duvidosa, fica fora do treino.\n\n` +
    corr.sort((a, b) => a.deck.localeCompare(b.deck)).map(r => r.status === 'duvidosa' ? `- ⚠️ ${r.deck} · ${r.orig || r.en} · 💡 ${r.motivo}` : `- ${r.deck} · ❌ ${r.orig} → ✅ ${r.en}${r.pt ? ' (' + r.pt + ')' : ''} · 💡 ${r.motivo}`).join('\n') + '\n');
  // indice.md
  let ind = `${cab}# Decks do Anki — índice\n\n> Gerado por \`scripts/decks.mjs\`; rode de novo se os decks mudarem (\`node --no-warnings scripts/decks.mjs gerar\`). As revisões ficam em \`revisao.tsv\` e são reaproveitadas.\n\n| Deck | Cartas únicas | Palavras | Expressões | Frases | Estudadas no Anki | Difíceis | Correções |\n|---|---|---|---|---|---|---|---|\n`;
  for (const d of decks) { const t = { palavra: 0, expressao: 0, frase: 0 }; for (const c of d.unicas) t[c.tipo]++; ind += `| ${d.nome} | ${d.unicas.length} | ${t.palavra} | ${t.expressao} | ${t.frase} | ${d.unicas.filter(c => c.reps > 0).length} | ${d.unicas.filter(c => c.dificil).length} | ${porDeckCorr[d.nome] || 0} |\n`; }
  ind += `\n**Arquivos:** \`palavras.tsv\` (${pal.length} palavras/expressões, difíceis primeiro) · \`frases/<tópico>.md\` (até ${MAX_FRASES} por tópico) · \`dificeis.md\` (top ${MAX_DIFICEIS}) · \`correcoes.md\` (${corr.length} itens)\n\n**Frases por tópico:** ` + TOPICOS.map(t => `${t} ${contTop[t]}`).join(' · ') + '\n';
  fs.writeFileSync(path.join(OUT, 'indice.md'), ind);
  return { pal: pal.length, contTop, dif: dificeis.length, corr: corr.length, semRevisao };
}

// ---------------------------------------------------------------- modos
if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/').replace(/^\//, '')}` || process.argv[1].endsWith('decks.mjs')) {
  const { decks, todas, dup } = lerTodos();
  if (modo === 'lotes') { // mostra o lote N pendente de revisão (ou só a contagem)
    const rev = lerRevisao(); const s = selecionar(todas, rev); const { sel } = s; const lotes = lotesPendentes(sel, rev);
    const n = args[1];
    if (args.includes('--motivo')) { // depuração: por que cada carta foi selecionada
      const por = c => [s.dificeis.includes(c) ? 'difícil' : '', s.palavras.includes(c) ? 'palavras' : '', ...Object.entries(s.frasesPorTop).filter(([, l]) => l.includes(c)).map(([t]) => t)].filter(Boolean).join(',');
      (lotes[+n - 1] || []).forEach((c, i) => console.log(`${i + 1} [${por(c)}] errei=${c.errei} ${c.en.split(/\s+/).length}w ${c.en.slice(0, 50)}`)); process.exit(0);
    }
    if (n == null) { console.log(`${sel.length} cartas selecionadas · ${sel.length - lotes.flat().length} já revisadas · ${lotes.length} lotes pendentes de ${LOTE}`); process.exit(0); }
    const lote = lotes[+n - 1] || []; console.log(`LOTE ${n}/${lotes.length} (${lote.length} cartas)  formato: id | inglês | português (ou =definição em inglês)`);
    lote.forEach((c, i) => console.log(`${i + 1} | ${c.en} | ${c.pt || '=' + (c.def || '').slice(0, 70)}`));
  } else if (modo === 'aplicar') { // aplicar <n> <arquivo>: linhas "id<TAB>ok|corrigido|duvidosa<TAB>en<TAB>pt<TAB>motivo"; ids não listados = ok como estão
    const rev = lerRevisao(); const { sel } = selecionar(todas, rev); const lote = lotesPendentes(sel, rev)[+args[1] - 1];
    if (!lote) throw new Error('lote inexistente');
    const res = new Map(fs.readFileSync(args[2], 'utf8').split(/\r?\n/).filter(l => l.trim()).map(l => { const [id, status, en, pt, motivo] = l.split(/\t|\s*\|\|\s*/).map(x => (x ?? '').trim()); return [/^\d+$/.test(id) ? +id : id.toLowerCase(), { status, en, pt, motivo }]; })); // id = número no lote OU a frase em inglês original
    let semPt = 0;
    lote.forEach((c, i) => {
      const r = res.get(i + 1) ?? res.get(c.en.toLowerCase());
      const v = r ? { status: r.status, en: r.en || c.en, pt: r.pt || c.pt, motivo: r.motivo || '', deck: c.deck, orig: c.en + (c.pt ? ' (' + c.pt + ')' : '') } : { status: 'ok', en: c.en, pt: c.pt, motivo: '', deck: c.deck };
      if ((v.status === 'ok' || v.status === 'corrigido') && !v.pt) { semPt++; return; } // sem tradução: continua pendente
      rev.set(c.chave, v);
    });
    gravarRevisao(rev);
    console.log(`lote ${args[1]} aplicado: ${res.size} anotações · ${semPt} ainda sem tradução`);
  } else if (modo === 'gerar') {
    const r = gerar(decks, todas);
    console.log(`gerado em ${OUT}: palavras.tsv ${r.pal} · dificeis ${r.dif} · correções ${r.corr} · cartas sem revisão (deixadas de fora) ${r.semRevisao}`);
    console.log('frases por tópico: ' + Object.entries(r.contTop).map(([k, v]) => `${k} ${v}`).join(' · '));
  } else if (modo === 'resumo') {
    console.log(`Pasta: ${DECKS}\n`);
    for (const d of decks) {
      const t = { palavra: 0, expressao: 0, frase: 0 }; let comPt = 0, dif = 0;
      for (const c of d.unicas) { t[c.tipo]++; if (c.pt) comPt++; if (c.dificil) dif++; }
      const lados = comPt ? `EN + PT (${comPt}/${d.unicas.length} com tradução)` : 'só inglês (verso = definição/exemplo em inglês)';
      console.log(`■ ${d.nome}\n  notas: ${d.notas} · cartas úteis: ${d.cartas.length} · únicas: ${d.unicas.length}\n  tipos: ${t.palavra} palavras · ${t.expressao} expressões · ${t.frase} frases\n  lados: ${lados}\n  estatística do Anki: ${d.temEst ? `sim (${dif} difíceis)` : 'NÃO (exportado sem agendamento: reps/lapses = 0)'}`);
      const ex = d.unicas.filter((_, i) => i % Math.max(1, Math.floor(d.unicas.length / 5)) === 0).slice(0, 5);
      for (const c of ex) console.log(`    · [${c.tipo}] ${c.en.slice(0, 80)}${c.pt ? '  →  ' + c.pt.slice(0, 60) : c.def ? '  =  ' + c.def.slice(0, 60) : ''}${c.topicos?.length ? '  {' + c.topicos.join(', ') + '}' : ''}`);
      console.log('');
    }
    const porTop = {};
    for (const c of todas) if (c.tipo !== 'palavra') for (const k of (c.topicos.length ? c.topicos : ['outro'])) porTop[k] = (porTop[k] || 0) + 1;
    console.log(`Total: ${todas.length} cartas únicas · ${dup} duplicadas removidas entre/dentro dos decks`);
    console.log('Frases/expressões por tópico: ' + Object.entries(porTop).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · '));
  } else if (modo === 'exportar') {
    const out = args[1]; if (!out) throw new Error('uso: exportar <arquivo.json>');
    fs.writeFileSync(out, JSON.stringify(todas.map(c => ({ ...c, decks: [...c.decks] }))));
    console.log(`${todas.length} cartas gravadas em ${out}`);
  } else console.log('modos: resumo | exportar <arquivo.json>');
}
