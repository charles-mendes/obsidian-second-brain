#!/usr/bin/env node
// Caderno de Erros + Vocabulário + contagens do Perfil, da skill /english-drill.
// O modelo só diz o que o aluno acertou ou errou; este script mexe nos arquivos (caixas, datas, ×N,
// lista ativa de 20, fila, dominados, checagem de 30 dias) com edições de linha, sem reescrever o resto.
//
// Uso:  node caderno.mjs resumo                 → estado (JSON): vencidos, palavras vencidas, checagem de 30 dias, nivelInicial,
//                                                 foco (bloco 3), niveis (Habilidades.md), teste mensal, itens em observação
//       node caderno.mjs aplicar < eventos.json → aplica os eventos, repõe a lista ativa e recalcula o Perfil (JSON)
//       node caderno.mjs fim                    → só repõe a lista ativa e recalcula o Perfil
// Opções: --dir <pasta "5 - Meus Erros">  --hoje AAAA-MM-DD (para testes)
//
// Eventos (JSON, um array ou {"eventos":[…]}):
//   {"t":"erro","chave":"pay","tags":["p1","p2"],"topico":"irregular","ruim":"I payed","bom":"I paid","dica":"…"}
//        "consertado":true → o aluno acertou no passo 1 do ciclo do erro. Erro NOVO e consertado vai para "## Em observação"
//        (sem caixa nem data); se o mesmo erro se repetir (consertado ou não), sai da observação e vai para a lista ativa (ou a fila).
//   {"t":"acerto","chave":"pay","tags":["p1"]}                  acerto num item do caderno (id opcional: "id":"pay #p1 #p2")
//        "producao":true → a questão foi de produção (tradução PT → EN, frase própria ou resposta livre). Item vencido na caixa 3
//        só vira dominado com producao:true (ou se for #som / #escuta); sem isso fica na caixa 3, revisar amanhã, sem somar ×N.
//   {"t":"checagem","chave":"pay","tags":["p1"],"acertou":true}  checagem de 30 dias de um item dominado
//   {"t":"palavra_nova","palavra":"receipt","pron":"ri-SÍIT","pt":"recibo","ex":"Can I have the receipt?"}
//   {"t":"palavra_acerto","palavra":"receipt"}  ·  {"t":"palavra_erro","palavra":"receipt"}
//   {"t":"sessao","topico":"dia (modals)","acertos":6,"total":7}   linha no Histórico de sessões
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_ATIVOS = 20, INTERVALO = { 1: 1, 2: 3, 3: 7 }, DIAS_CHECAGEM = 30, DIAS_TESTE = 30;
// Sessões que NÃO contam para o nível inicial das questões (não são de gramática com nota comparável)
const SEM_NIVEL = new Set(['escuta', 'ditado', 'texto', 'fala', 'nivel', 'nível', 'corrigir', 'deck', 'teste', 'calcos']);
const PRODUCAO = new Set(['fala', 'conversa', 'diary']); // sessões de produção (para a regra do foco de fala)
const aqui = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const cmd = args[0];
const DIR = opt('--dir') || path.resolve(aqui, '..', '..', '..', '..', 'English', '5 - Meus Erros');
const F = { caderno: path.join(DIR, 'Caderno de Erros.md'), palavras: path.join(DIR, 'Minhas Palavras.md'), perfil: path.join(DIR, 'Perfil de Erros.md'), hab: path.join(DIR, 'Habilidades.md') };

// ───────────── datas ─────────────
const pad = (n) => String(n).padStart(2, '0');
const HOJE = opt('--hoje') || (() => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; })();
const soma = (data, dias) => { const [a, m, d] = data.split('-').map(Number); const x = new Date(Date.UTC(a, m - 1, d + dias)); return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}`; };
const dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

// ───────────── arquivo em linhas (preserva CRLF/LF e tudo o que não for tocado) ─────────────
class Doc {
  constructor(file) {
    this.file = file; const txt = fs.readFileSync(file, 'utf8');
    this.eol = txt.includes('\r\n') ? '\r\n' : '\n'; this.bom = txt.charCodeAt(0) === 0xfeff;
    this.l = (this.bom ? txt.slice(1) : txt).split(/\r?\n/);
  }
  salvar() { fs.writeFileSync(this.file, (this.bom ? '\ufeff' : '') + this.l.join(this.eol)); }
  tem(nome) { return this.l.some((x) => x.replace(/\s+$/, '') === `## ${nome}`); }
  secao(nome) { // [início do cabeçalho, fim exclusivo]
    const i = this.l.findIndex((x) => x.replace(/\s+$/, '') === `## ${nome}`);
    if (i < 0) throw new Error(`Seção "## ${nome}" não existe em ${path.basename(this.file)}.`);
    let j = this.l.findIndex((x, k) => k > i && /^## /.test(x)); if (j < 0) j = this.l.length;
    return [i, j];
  }
  itens(nome, re) { const [a, b] = this.secao(nome); const r = []; for (let k = a + 1; k < b; k++) if (re(this.l[k])) r.push(k); return r; }
  remover(idx) { return this.l.splice(idx, 1)[0]; }
  // insere no fim do bloco de itens da seção (ou, sem itens, depois da última linha com texto)
  inserirFim(nome, re, linha) {
    const it = this.itens(nome, re);
    if (it.length) { this.l.splice(it[it.length - 1] + 1, 0, linha); return; }
    const [a, b] = this.secao(nome); let p = b - 1; while (p > a && this.l[p].trim() === '') p--;
    this.l.splice(p + 1, 0, '', linha); // seção sem itens: deixa uma linha em branco antes do 1º
  }
  inserirInicio(nome, re, linha) {
    const it = this.itens(nome, re);
    if (it.length) { this.l.splice(it[0], 0, linha); return; }
    this.inserirFim(nome, re, linha);
  }
}

// ───────────── itens do caderno ─────────────
const RE_ERRO = /^- \[( |x)\] ((?:#\w+ )+)· (.+?) · \*\*(.+?)\*\* — (.*?) \((\d{4}-\d\d-\d\d)([^)]*)\)( ×(\d+))?(.*)$/;
const SEC = { ativo: 'Erros para revisar', fila: 'Fila de espera', obs: 'Em observação', dominado: 'Dominados' };
const ehItem = (x) => RE_ERRO.test(x);
function lerErro(linha) {
  const m = RE_ERRO.exec(linha); if (!m) return null;
  const resto = m[10];
  return { x: m[1] === 'x', tags: m[2].trim().split(/\s+/).map((t) => t.slice(1)), chave: m[3], topico: m[4], corpo: m[5], data: m[6], extra: m[7], n: m[9] ? +m[9] : 1,
    caixa: +((resto.match(/caixa (\d)/) || [])[1] || 0), revisar: (resto.match(/revisar (\d{4}-\d\d-\d\d)/) || [])[1] || '',
    dominado: (resto.match(/dominado (\d{4}-\d\d-\d\d)/) || [])[1] || '', checado: (resto.match(/checado (\d{4}-\d\d-\d\d)/) || [])[1] || '' };
}
function fmtErro(e, fim) { // fim: 'ativo' | 'fila' | 'obs' | 'dominado'
  const cauda = fim === 'ativo' ? ` · caixa ${e.caixa} · revisar ${e.revisar}` : fim === 'fila' ? ' · fila' : fim === 'obs' ? ' · observação'
    : ` · dominado ${e.dominado}${e.checado ? ` · checado ${e.checado}` : ''}`;
  return `- [${fim === 'dominado' ? 'x' : ' '}] ${e.tags.map((t) => `#${t}`).join(' ')} · ${e.chave} · **${e.topico}** — ${e.corpo} (${e.data}${e.extra || ""})${e.n > 1 ? ` ×${e.n}` : ''}${cauda}`;
}
function carregar(doc) {
  const r = [];
  for (const [tipo, nome] of Object.entries(SEC)) {
    if (tipo === 'obs' && !doc.tem(nome)) continue; // Caderno antigo, sem a seção "Em observação"
    for (const idx of doc.itens(nome, ehItem)) r.push({ ...lerErro(doc.l[idx]), tipo, idx });
  }
  return r;
}
const venceu = (e) => e.revisar && e.revisar <= HOJE;
const pesos = (a, b) => b.n - a.n || a.revisar.localeCompare(b.revisar); // maior ×N, depois o mais atrasado

// "Mesmo erro" = mesma palavra-chave e a mesma forma certa (✅), mesmo que o padrão seja outro (pay #p1 e pay #p2 → paid).
const mesmaForma = (e, ev) => !!ev.bom && (e.corpo.match(/→ ✅ (.*?)(?: — 💡|$)/)?.[1] || '').toLowerCase().split(' / ').includes(String(ev.bom).toLowerCase());
function achar(doc, ev) {
  const todos = carregar(doc);
  const tags = (ev.tags || []).map((t) => String(t).replace(/^#/, ''));
  let c = ev.id ? todos.filter((e) => `${e.chave} ${e.tags.map((t) => `#${t}`).join(' ')}` === ev.id) : todos.filter((e) => e.chave.toLowerCase() === String(ev.chave).toLowerCase() && (!tags.length || e.tags.some((t) => tags.includes(t)) || mesmaForma(e, ev)));
  if (c.length > 1) { const ex = c.filter((e) => e.tags.length === tags.length && e.tags.every((t) => tags.includes(t))); if (ex.length === 1) c = ex; }
  if (c.length > 1) throw new Error(`Item ambíguo "${ev.chave}": ${c.map((e) => `${e.chave} ${e.tags.map((t) => `#${t}`).join(' ')}`).join(' | ')}. Use "id".`);
  return c[0] || null;
}
const nAtivos = (doc) => doc.itens(SEC.ativo, ehItem).length;
const ehProd = (e) => e.tags.some((t) => t === 'som' || t === 'escuta'); // revisão por leitura em voz alta / ditado já é produção

// Cria "## Em observação" logo depois da Fila de espera, sem mexer no resto do arquivo.
function garantirObs(doc) {
  if (doc.tem(SEC.obs)) return;
  const [, b] = doc.secao(SEC.fila);
  const novo = [`## ${SEC.obs}`, '', 'Erros que o aluno consertou na hora, na 1ª vez. Sem caixa nem revisão. Se o mesmo erro voltar, o item vai para a lista ativa (ou para a fila).', ''];
  if (b > 0 && doc.l[b - 1].trim() !== '') novo.unshift('');
  doc.l.splice(b, 0, ...novo);
}
// Erro repetido de item em observação: sai da observação → lista ativa se houver vaga, senão fila.
function saiObservacao(doc, st, e) {
  doc.remover(e.idx); st.saiuObservacao++;
  if (nAtivos(doc) < MAX_ATIVOS) doc.inserirFim(SEC.ativo, ehItem, fmtErro({ ...e, caixa: 1, revisar: soma(HOJE, 1) }, 'ativo'));
  else doc.inserirFim(SEC.fila, ehItem, fmtErro(e, 'fila'));
}

// Se a lista ativa passou de 20, o de menor ×N (empate: caixa mais alta, depois o mais novo) desce para o início da fila.
function cortarAtivos(doc, st, poupar) {
  while (nAtivos(doc) > MAX_ATIVOS) {
    const at = carregar(doc).filter((e) => e.tipo === 'ativo' && !(poupar && idDe(e) === idDe(poupar)));
    at.sort((a, b) => a.n - b.n || b.caixa - a.caixa || b.data.localeCompare(a.data));
    const d = at[0]; doc.remover(d.idx); doc.inserirInicio(SEC.fila, ehItem, fmtErro(d, 'fila')); st.desceram++;
  }
}
// Vaga aberta: sobe da fila o de maior ×N (empate: o mais antigo).
function repor(doc, st) {
  while (nAtivos(doc) < MAX_ATIVOS) {
    const f = carregar(doc).filter((e) => e.tipo === 'fila'); if (!f.length) break;
    f.sort((a, b) => b.n - a.n || a.data.localeCompare(b.data)); const e = f[0];
    doc.remover(e.idx); doc.inserirFim(SEC.ativo, ehItem, fmtErro({ ...e, caixa: 1, revisar: soma(HOJE, 1) }, 'ativo')); st.subiramDaFila++;
  }
}
function reabrir(doc, st, e) { // erro repetido de item da fila ou dominado: volta para a lista ativa
  doc.remover(e.idx);
  const novo = { ...e, caixa: 1, revisar: soma(HOJE, 1), dominado: '', checado: '' };
  doc.inserirFim(SEC.ativo, ehItem, fmtErro(novo, 'ativo')); st.subiramDaFila++; cortarAtivos(doc, st, novo);
}

function evErro(doc, st, ev) {
  const tags = (ev.tags && ev.tags.length ? ev.tags : ['novo']).map((t) => String(t).replace(/^#/, ''));
  const e = achar(doc, ev);
  if (!e) { // erro novo
    const novo = { tags, chave: String(ev.chave).toLowerCase(), topico: ev.topico || 'gramática', n: 1, data: HOJE, dominado: '', checado: '',
      corpo: `❌ ${ev.ruim} → ✅ ${ev.bom}${ev.dica ? ` — 💡 ${ev.dica}` : ''}` };
    if (ev.consertado === true) { garantirObs(doc); doc.inserirFim(SEC.obs, ehItem, fmtErro(novo, 'obs')); st.observacao++; return; }
    if (nAtivos(doc) < MAX_ATIVOS) doc.inserirFim(SEC.ativo, ehItem, fmtErro({ ...novo, caixa: 1, revisar: soma(HOJE, 1) }, 'ativo'));
    else doc.inserirFim(SEC.fila, ehItem, fmtErro(novo, 'fila'));
    st.novos++; return;
  }
  // mesmo erro: junta tags e exemplo, soma ×N
  const [head, dica] = e.corpo.split(' — 💡 ');
  const m = /^❌ (.*) → ✅ (.*)$/.exec(head);
  if (m && ev.ruim && !m[1].split(' / ').includes(ev.ruim)) e.corpo = `❌ ${m[1]} / ${ev.ruim} → ✅ ${m[2]} / ${ev.bom}${dica ? ` — 💡 ${dica}` : ''}`;
  for (const t of tags) if (!e.tags.includes(t)) e.tags.push(t);
  e.tags = e.tags.filter((t) => !(t === 'novo' && e.tags.length > 1));
  e.n += 1; st.voltaram++;
  if (e.tipo === 'ativo') { doc.l[e.idx] = fmtErro({ ...e, caixa: 1, revisar: soma(HOJE, 1) }, 'ativo'); }
  else if (e.tipo === 'obs') saiObservacao(doc, st, e);
  else reabrir(doc, st, e);
}
function evAcerto(doc, st, ev) {
  const e = achar(doc, ev); if (!e) { st.avisos.push(`acerto: item "${ev.chave}" não encontrado`); return; }
  if (e.tipo !== 'ativo' || !venceu(e)) return; // fila, observação, dominado ou ainda não venceu: não mexe
  if (e.caixa >= 3) {
    if (ev.producao !== true && !ehProd(e)) { // dominado exige produção (PT → EN, frase própria, resposta livre)
      doc.l[e.idx] = fmtErro({ ...e, revisar: soma(HOJE, 1) }, 'ativo'); st.semProducao++;
      st.avisos.push(`acerto "${e.chave}": na caixa 3 só vira dominado com questão de produção (tradução PT → EN, frase própria ou resposta livre). Ficou na caixa 3, revisar amanhã. Teste de novo e mande "producao": true.`);
      return;
    }
    doc.remover(e.idx); doc.inserirFim(SEC.dominado, ehItem, fmtErro({ ...e, dominado: HOJE, checado: '' }, 'dominado')); st.dominados++; return;
  }
  const c = e.caixa + 1; doc.l[e.idx] = fmtErro({ ...e, caixa: c, revisar: soma(HOJE, INTERVALO[c]) }, 'ativo'); st.subiram++;
}
function evChecagem(doc, st, ev) {
  const e = achar(doc, ev); if (!e || e.tipo !== 'dominado') { st.avisos.push(`checagem: "${ev.chave}" não está em Dominados`); return; }
  if (ev.acertou) { doc.l[e.idx] = fmtErro({ ...e, checado: HOJE }, 'dominado'); st.checados++; }
  else { e.n += 1; st.voltaram++; reabrir(doc, st, e); st.checagemErrada++; }
}

// ───────────── vocabulário ─────────────
const RE_PAL = /^- \[( |x)\] (.+?) \((.*?)\) = (.*?) · ex\.: (.*?) · aprendida (\d{4}-\d\d-\d\d)( ×(\d+))?(.*)$/;
function lerPal(linha) {
  const m = RE_PAL.exec(linha); if (!m) return null; const r = m[9];
  return { x: m[1] === 'x', palavra: m[2], pron: m[3], pt: m[4], ex: m[5], data: m[6], n: m[8] ? +m[8] : 1,
    caixa: +((r.match(/caixa (\d)/) || [])[1] || 0), revisar: (r.match(/revisar (\d{4}-\d\d-\d\d)/) || [])[1] || '', conhecida: (r.match(/conhecida (\d{4}-\d\d-\d\d)/) || [])[1] || '' };
}
const fmtPal = (p, conhecida) => `- [${conhecida ? 'x' : ' '}] ${p.palavra} (${p.pron}) = ${p.pt} · ex.: ${p.ex} · aprendida ${p.data}${p.n > 1 ? ` ×${p.n}` : ''}${conhecida ? ` · conhecida ${HOJE}` : ` · caixa ${p.caixa} · revisar ${p.revisar}`}`;
const ehPal = (x) => RE_PAL.test(x);
function acharPal(doc, nome) {
  for (const sec of ['Aprendendo', 'Conhecidas']) for (const idx of doc.itens(sec, ehPal)) { const p = lerPal(doc.l[idx]); if (p.palavra.toLowerCase() === String(nome).toLowerCase()) return { ...p, idx, sec }; }
  return null;
}
function palErro(doc, st, p, ev) {
  const mesmaSessao = p.data === HOJE; // ensinada hoje: não soma ×N
  const novo = { ...p, n: mesmaSessao ? p.n : p.n + 1, caixa: 1, revisar: soma(HOJE, 1), pron: ev.pron || p.pron, pt: ev.pt || p.pt, ex: ev.ex || p.ex };
  if (p.sec === 'Conhecidas') { doc.remover(p.idx); doc.inserirFim('Aprendendo', ehPal, fmtPal(novo, false)); } else doc.l[p.idx] = fmtPal(novo, false);
  st.palavrasRevistas++;
}
function evPalavra(doc, st, ev) {
  const p = acharPal(doc, ev.palavra);
  if (ev.t === 'palavra_nova') {
    if (!p) { doc.inserirFim('Aprendendo', ehPal, fmtPal({ palavra: ev.palavra, pron: ev.pron, pt: ev.pt, ex: ev.ex, data: HOJE, n: 1, caixa: 1, revisar: soma(HOJE, 1) }, false)); st.palavrasNovas++; }
    else palErro(doc, st, p, ev);
    return;
  }
  if (!p) { st.avisos.push(`palavra "${ev.palavra}" não encontrada`); return; }
  if (ev.t === 'palavra_erro') return palErro(doc, st, p, ev);
  if (p.sec !== 'Aprendendo' || !p.revisar || p.revisar > HOJE) return; // ainda não venceu: não mexe
  if (p.caixa >= 3) { doc.remover(p.idx); doc.inserirFim('Conhecidas', ehPal, fmtPal(p, true)); st.palavrasConhecidas++; }
  else { const c = p.caixa + 1; doc.l[p.idx] = fmtPal({ ...p, caixa: c, revisar: soma(HOJE, INTERVALO[c]) }, false); st.palavrasRevistas++; }
}

// ───────────── histórico ─────────────
function evSessao(doc, ev) {
  const [a, b] = doc.secao('Histórico de sessões'); let k = b;
  while (k > a + 1 && !/^\|/.test(doc.l[k - 1])) k--;
  doc.l.splice(k, 0, `| ${HOJE} | ${ev.topico} | ${ev.acertos} | ${ev.total} |`);
}

// ───────────── Perfil: contagens ─────────────
function perfil(cad, st) {
  if (!fs.existsSync(F.perfil)) return;
  const vezes = {}, abertos = {}, obs = {}; // observação conta em "Quantas vezes", não em "Abertos"
  for (const e of carregar(cad)) for (const t of e.tags) { vezes[t] = (vezes[t] || 0) + e.n; if (e.tipo === 'obs') obs[t] = (obs[t] || 0) + 1; else if (!e.x) abertos[t] = (abertos[t] || 0) + 1; }
  const pf = new Doc(F.perfil); const [a, b] = pf.secao('Padrões');
  const RE = /^(\| (\d+) \| .*? \| )(\d+) \| ([^|]*?) \|\s*$/;
  const linhas = []; let ini = -1;
  for (let k = a + 1; k < b; k++) { const m = RE.exec(pf.l[k]); if (m) { if (ini < 0) ini = k; linhas.push({ n: +m[2], pre: m[1], velha: pf.l[k] }); } }
  if (!linhas.length) return;
  const novas = linhas.map((r, ordem) => { const ab = abertos[`p${r.n}`] || 0, vz = vezes[`p${r.n}`] || 0; return { ...r, ordem, ab, texto: `${r.pre}${vz} | ${ab ? ab : obs[`p${r.n}`] ? '0' : '✅ dominado'} |` }; });
  novas.sort((x, y) => (!x.ab - !y.ab) || (y.ab - x.ab) || x.ordem - y.ordem);
  const mudou = novas.some((r, i) => r.texto !== linhas[i].velha);
  linhas.forEach((_, i) => { pf.l[ini + i] = novas[i].texto; });
  for (const t of Object.keys(vezes)) if (/^p\d+$/.test(t) && !linhas.some((r) => `p${r.n}` === t)) st.avisos.push(`padrão ${t} está no Caderno mas não tem linha no Perfil`);
  const iu = pf.l.findIndex((x) => /^Última atualização:/.test(x));
  if (mudou && iu >= 0) pf.l[iu] = `Última atualização: ${HOJE}`;
  pf.salvar(); st.perfilAtualizado = mudou;
}

// ───────────── estado e comandos ─────────────
const novoSt = () => ({ observacao: 0, saiuObservacao: 0, semProducao: 0, novos: 0, voltaram: 0, subiram: 0, dominados: 0, checados: 0, checagemErrada: 0, subiramDaFila: 0, desceram: 0, palavrasNovas: 0, palavrasRevistas: 0, palavrasConhecidas: 0, avisos: [] });
const idDe = (e) => `${e.chave} ${e.tags.map((t) => `#${t}`).join(' ')}`;

// ───────────── histórico, nível inicial, foco, níveis, teste mensal ─────────────
function lerHistorico(doc) {
  if (!doc.tem('Histórico de sessões')) return [];
  const [a, b] = doc.secao('Histórico de sessões'), r = [];
  for (let k = a + 1; k < b; k++) {
    const m = /^\|\s*(\d{4}-\d\d-\d\d)\s*\|(.*)\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*$/.exec(doc.l[k]); if (!m) continue;
    r.push({ data: m[1], raw: m[2].trim(), tipo: m[2].trim().split(/[\s(]/)[0].toLowerCase(), ac: +m[3], total: +m[4] });
  }
  return r;
}
// Dificuldade inicial: última sessão de gramática (total ≥ 5, fora de escuta/texto/fala/nivel/deck/teste…) abaixo de 60% → 1; senão 2.
function nivelInicial(hist) {
  for (let k = hist.length - 1; k >= 0; k--) {
    const h = hist[k]; if (h.total < 5 || SEM_NIVEL.has(h.tipo)) continue;
    return { nivel: h.ac * 100 < 60 * h.total ? 1 : 2, base: { data: h.data, sessao: h.raw, acertos: h.ac, total: h.total } };
  }
  return { nivel: 2, base: null };
}
// "Foco: fala (até AAAA-MM-DD)": enquanto vale, o bloco 3 é fala, exceto quando as 2 últimas sessões de produção foram fala (aí é escrita).
function foco(doc, hist) {
  const l = doc.l.find((x) => /^Foco:/.test(x)); if (!l) return null;
  const m = /^Foco:\s*([^\s(]+)\s*\(até (\d{4}-\d\d-\d\d)\)/.exec(l); if (!m) return null;
  const ativo = HOJE <= m[2], tema = m[1].toLowerCase();
  const ultimas = hist.filter((h) => PRODUCAO.has(h.tipo) && h.total > 0).slice(-2).map((h) => h.tipo);
  const bloco3 = ativo && tema === 'fala' ? (ultimas.length === 2 && ultimas.every((t) => t === 'fala') ? 'escrita' : 'fala') : null;
  return { tema, ate: m[2], ativo, ultimasProducao: ultimas, bloco3 };
}
const rotuloNivel = (x) => ['A1', 'A2', 'B1', 'B2', 'C1'][Math.min(4, Math.max(0, Math.floor(x + 1e-9) - 1))] + (x % 1 >= 0.5 ? '+' : '');
const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function niveis() { // do Habilidades.md; sem o arquivo → null (a skill usa A1-A2)
  if (!fs.existsSync(F.hab)) return null;
  const hab = new Doc(F.hab); if (!hab.tem('Níveis')) return null;
  const [a, b] = hab.secao('Níveis'), todas = {};
  for (let k = a + 1; k < b; k++) {
    const c = hab.l[k].split('|').slice(1, -1).map((x) => x.trim()); if (c.length < 3 || !/^\d/.test(c[1])) continue;
    const v = parseFloat(c[1].replace(',', '.')); todas[semAcento(c[0])] = { nome: c[0], nivel: v, rotulo: rotuloNivel(v), origem: c[2] };
  }
  const lista = Object.values(todas); if (!lista.length) return null;
  const min = Math.min(...lista.map((x) => x.nivel));
  const r = (k) => todas[k]?.rotulo || null;
  return { gramatica: r('gramatica'), leitura: r('leitura'), escuta: r('escuta'), fala: r('fala'), maisBaixa: lista.filter((x) => x.nivel === min).map((x) => `${x.nome} ${x.rotulo}`), todas };
}
// Teste mensal: sugerir quando o último "teste (AAAA-MM)" do Histórico tem 30 dias ou mais, ou não existe.
function testeMensal(hist) {
  const ult = hist.filter((h) => h.tipo === 'teste').map((h) => h.data).sort().at(-1) || null, d = ult ? dias(ult, HOJE) : null, sugerir = !ult || d >= DIAS_TESTE;
  return { ultimo: ult, dias: d, sugerir, linha: sugerir ? (ult ? `🧪 O último teste mensal foi em ${ult} (${d} dias). Sugira /english-drill teste.` : '🧪 Ainda não há teste mensal. Sugira /english-drill teste.') : null };
}

function estado() {
  const cad = new Doc(F.caderno), todos = carregar(cad), hist = lerHistorico(cad), ni = nivelInicial(hist);
  const ativos = todos.filter((e) => e.tipo === 'ativo'), fila = todos.filter((e) => e.tipo === 'fila'), obs = todos.filter((e) => e.tipo === 'obs');
  const venc = ativos.filter(venceu).sort(pesos);
  const pal = fs.existsSync(F.palavras) ? new Doc(F.palavras) : null;
  const palavras = pal ? pal.itens('Aprendendo', ehPal).map((i) => lerPal(pal.l[i])) : [];
  const palVenc = palavras.filter((p) => p.revisar && p.revisar <= HOJE).sort((a, b) => b.n - a.n || a.revisar.localeCompare(b.revisar));
  const checagem = todos.filter((e) => e.tipo === 'dominado' && e.dominado && !e.checado && dias(e.dominado, HOJE) >= DIAS_CHECAGEM && !e.tags.some((t) => t === 'som' || t === 'escuta'))
    .sort((a, b) => a.dominado.localeCompare(b.dominado));
  const it = (e) => ({ id: idDe(e), chave: e.chave, tags: e.tags, topico: e.topico, n: e.n, caixa: e.caixa, revisar: e.revisar, corpo: e.corpo });
  return { hoje: HOJE, ativos: ativos.length, vencidos: venc.length, fila: fila.length, emObservacao: obs.length, palavrasVencidas: palVenc.length,
    nivelInicial: ni.nivel, nivelInicialBase: ni.base, foco: foco(cad, hist), niveis: niveis(), testeMensal: testeMensal(hist),
    linha: `📒 Ativos: ${ativos.length} (${venc.length} vencidos) · fila: ${fila.length}${obs.length ? ` · 👀 ${obs.length} em observação` : ''}${palVenc.length ? ` · 📘 ${palVenc.length} palavras para revisar` : ''}`,
    itensVencidos: venc.map((e) => ({ ...it(e), precisaProducao: e.caixa >= 3 && !ehProd(e) })), palavras: palVenc.map((p) => ({ palavra: p.palavra, pron: p.pron, pt: p.pt, n: p.n, caixa: p.caixa, revisar: p.revisar })),
    checagem30dias: checagem.slice(0, 1).map((e) => ({ ...it(e), dominado: e.dominado })), checagemElegiveis: checagem.length };
}
function proxima(cad) {
  const todos = carregar(cad).filter((e) => e.tipo === 'ativo' && e.revisar), pal = fs.existsSync(F.palavras) ? new Doc(F.palavras) : null;
  const palavras = pal ? pal.itens('Aprendendo', ehPal).map((i) => lerPal(pal.l[i])).filter((p) => p.revisar) : [];
  const datas = [...todos.map((e) => e.revisar), ...palavras.map((p) => p.revisar)].sort(); if (!datas.length) return null;
  const d = datas[0] < soma(HOJE, 1) ? soma(HOJE, 1) : datas[0];
  return { data: d, itens: todos.filter((e) => e.revisar <= d).length, palavras: palavras.filter((p) => p.revisar <= d).length };
}

function aplicar(eventos) {
  const st = novoSt(), cad = new Doc(F.caderno), pal = fs.existsSync(F.palavras) ? new Doc(F.palavras) : null;
  for (const ev of eventos) {
    try {
      if (ev.t === 'erro') evErro(cad, st, ev);
      else if (ev.t === 'acerto') evAcerto(cad, st, ev);
      else if (ev.t === 'checagem') evChecagem(cad, st, ev);
      else if (ev.t === 'sessao') evSessao(cad, ev);
      else if (/^palavra_/.test(ev.t)) { if (!pal) throw new Error('Minhas Palavras.md não existe'); evPalavra(pal, st, ev); }
      else st.avisos.push(`evento desconhecido: ${ev.t}`);
    } catch (e) { st.avisos.push(`${ev.t} ${ev.chave || ev.palavra || ''}: ${e.message}`); }
  }
  repor(cad, st); cad.salvar(); if (pal) pal.salvar(); perfil(cad, st);
  const ativos = nAtivos(cad), fila = carregar(cad).filter((e) => e.tipo === 'fila').length, pr = proxima(cad);
  return { ...st, ativos, fila, proxima: pr,
    linhaCaderno: `📒 ${ativos} ativos + ${fila} na fila (−${st.dominados} dominados, +${st.novos} novos${st.observacao ? `, 👀 +${st.observacao} em observação` : ''}${st.subiramDaFila ? `, ↑${st.subiramDaFila} subiram da fila` : ''}) · ⬆️ ${st.subiram} subiram de caixa${st.palavrasNovas || st.palavrasConhecidas ? ` · 📘 +${st.palavrasNovas} palavras` : ''}`,
    linhaRevisao: pr ? `📅 Próxima revisão: ${pr.data} (${pr.itens} itens + ${pr.palavras} palavras)` : '📅 Próxima revisão: sem itens agendados' };
}

try {
  if (!fs.existsSync(F.caderno)) throw new Error(`Caderno não encontrado: ${F.caderno}`);
  if (cmd === 'resumo') console.log(JSON.stringify(estado(), null, 1));
  else if (cmd === 'aplicar') {
    const arq = args[1] && !args[1].startsWith('--') ? args[1] : null; // opcional: arquivo .json em vez de stdin
    const txt = fs.readFileSync(arq || 0, 'utf8').trim(); const j = txt ? JSON.parse(txt) : [];
    console.log(JSON.stringify(aplicar(Array.isArray(j) ? j : j.eventos || []), null, 1));
  } else if (cmd === 'fim') console.log(JSON.stringify(aplicar([]), null, 1));
  else { console.error('Uso: caderno.mjs resumo | aplicar [arquivo.json] (ou < eventos.json) | fim   [--dir <pasta>] [--hoje AAAA-MM-DD]'); process.exit(2); }
} catch (e) { console.error(`ERRO: ${e.message}`); process.exit(1); }
