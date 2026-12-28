// Testes do caderno.mjs, em pastas temporárias com dados inventados (nunca nos arquivos do aluno).
// Rode: node --test .claude/skills/english-drill/scripts/caderno.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'caderno.mjs');
const HOJE = '2026-12-22';

const item = (tags, chave, n, cauda, topico = 'irregular') =>
  `- [${cauda.startsWith(' · dominado') ? 'x' : ' '}] ${tags.map((t) => `#${t}`).join(' ')} · ${chave} · **${topico}** — ❌ ${chave}ed → ✅ ${chave}d — 💡 regra de ${chave} (2026-11-20)${n > 1 ? ` ×${n}` : ''}${cauda}`;

function montar({ ativos, fila = [], dominados = [], palavras, historico, obs, foco, habilidades } = {}) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cad-'));
  const cad = ['---', 'tags:', '  - ingles', '---', '', '# Caderno de Erros — Inglês', '', 'Tópico da semana: modals (desde 2026-12-20)', ...(foco ? [foco] : []), '',
    '## Histórico de sessões', '', '| Data | Tópico | Acertos | Total |', '|---|---|---|---|', ...(historico || ['| 2026-12-20 | dia (modals) | 2 | 10 |']), '',
    '## Erros para revisar', '', 'Lista **ativa**: no máximo 20 itens.', '', ...ativos, '',
    '## Fila de espera', '', 'Erros abertos que aguardam vaga.', '', ...fila, '',
    ...(obs ? ['## Em observação', '', 'Consertados na hora.', '', ...obs, ''] : []),
    '## Pronúncia', '', 'Seção que a skill não conhece e precisa ficar intacta.', '',
    '## Dominados', '', 'Itens que saíram da lista aberta.', '', ...dominados, ''];
  fs.writeFileSync(path.join(d, 'Caderno de Erros.md'), cad.join('\r\n'));
  fs.writeFileSync(path.join(d, 'Perfil de Erros.md'), ['# Perfil de Erros — Inglês', '', 'Última atualização: 2026-12-01', '', '## Padrões', '',
    '| # | Padrão | Exemplos reais do aluno | Quantas vezes | Abertos |', '|---|---|---|---|---|',
    '| 1 | **Um** | *a* | 99 | 99 |', '| 2 | **Dois** | *b* | 99 | 99 |', '| 3 | **Três** | *c* | 99 | 99 |', '',
    '## Candidatos a padrão (#novo)', ''].join('\r\n'));
  if (habilidades) fs.writeFileSync(path.join(d, 'Habilidades.md'), ['# Habilidades de Inglês', '', '## Níveis', '', '| Habilidade | Nível | Origem | Evidência |', '|---|---|---|---|', ...habilidades, '', '## Histórico de mudanças', ''].join('\n'));
  if (palavras) fs.writeFileSync(path.join(d, 'Minhas Palavras.md'), ['# Vocabulário', '', '## Aprendendo', '', ...palavras.aprendendo, '', '## Conhecidas', '', ...(palavras.conhecidas || []), ''].join('\n'));
  return d;
}
const rodar = (dir, cmd, eventos) => {
  const r = spawnSync('node', [SCRIPT, cmd, '--dir', dir, '--hoje', HOJE], { input: JSON.stringify(eventos || []), encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
};
const ler = (dir, f = 'Caderno de Erros.md') => fs.readFileSync(path.join(dir, f), 'utf8');
const secao = (txt, nome) => { const l = txt.split(/\r?\n/); const i = l.findIndex((x) => x === `## ${nome}`); let j = l.findIndex((x, k) => k > i && /^## /.test(x)); if (j < 0) j = l.length; return l.slice(i + 1, j).filter((x) => x.startsWith('- [')); };
const vinte = (extra = {}) => Array.from({ length: 20 }, (_, i) => { const k = i + 1; return item(['p1'], `k${k}`, extra[k]?.n ?? 1, ` · caixa ${extra[k]?.caixa ?? 1} · revisar ${extra[k]?.rev ?? '2026-12-30'}`); });

test('acerto de item vencido sobe a caixa e agenda por 3 dias', () => {
  const d = montar({ ativos: [item(['p1'], 'pay', 1, ' · caixa 1 · revisar 2026-12-21')] });
  const r = rodar(d, 'aplicar', [{ t: 'acerto', chave: 'pay', tags: ['p1'] }]);
  assert.equal(r.subiram, 1);
  assert.match(secao(ler(d), 'Erros para revisar')[0], /· caixa 2 · revisar 2026-12-25$/);
});

test('acerto de item não vencido não mexe em nada', () => {
  const linha = item(['p1'], 'pay', 2, ' · caixa 1 · revisar 2026-12-23');
  const d = montar({ ativos: [linha] });
  const antes = ler(d); const r = rodar(d, 'aplicar', [{ t: 'acerto', chave: 'pay', tags: ['p1'] }]);
  assert.equal(r.subiram, 0);
  assert.equal(secao(ler(d), 'Erros para revisar')[0], linha);
  assert.equal(ler(d).split('\r\n').length, antes.split('\r\n').length);
});

test('erro repetido volta à caixa 1, soma ×N, junta tag e exemplo', () => {
  const d = montar({ ativos: [item(['p1'], 'pay', 1, ' · caixa 2 · revisar 2026-12-21')] });
  rodar(d, 'aplicar', [{ t: 'erro', chave: 'pay', tags: ['p2'], topico: 'irregular', ruim: 'I payed', bom: 'payd' }]);
  const l = secao(ler(d), 'Erros para revisar')[0];
  assert.match(l, /^- \[ \] #p1 #p2 · pay /);
  assert.match(l, /❌ payed \/ I payed → ✅ payd \/ payd/);
  assert.match(l, /\(2026-11-20\) ×2 · caixa 1 · revisar 2026-12-23$/);
});

test('erro novo com a lista ativa cheia vai para a fila', () => {
  const d = montar({ ativos: vinte() });
  const r = rodar(d, 'aplicar', [{ t: 'erro', chave: 'novo', tags: ['p3'], topico: 'articles', ruim: 'a apple', bom: 'an apple', dica: 'vogal' }]);
  assert.equal(r.ativos, 20); assert.equal(r.novos, 1);
  const cad = ler(d);
  assert.equal(secao(cad, 'Erros para revisar').length, 20);
  assert.match(secao(cad, 'Fila de espera').at(-1), /#p3 · novo · \*\*articles\*\* — ❌ a apple → ✅ an apple — 💡 vogal \(2026-12-22\) · fila$/);
});

test('erro novo com vaga na lista ativa entra com caixa 1 e revisar amanhã', () => {
  const d = montar({ ativos: [item(['p1'], 'pay', 1, ' · caixa 1 · revisar 2026-12-30')] });
  rodar(d, 'aplicar', [{ t: 'erro', chave: 'leave', tags: ['p1'], topico: 'irregular', ruim: 'leaved', bom: 'left' }]);
  assert.match(secao(ler(d), 'Erros para revisar')[1], /· caixa 1 · revisar 2026-12-23$/);
});

test('erro de item da fila sobe para a ativa; com a lista cheia, o de menor ×N desce para o início da fila', () => {
  const ativos = vinte({ 5: { n: 1, caixa: 3 }, 6: { n: 1, caixa: 1 }, 7: { n: 4 } }); // k5 e k6: ×1; k5 tem caixa mais alta
  const d = montar({ ativos, fila: [item(['p2'], 'wake', 2, ' · fila'), item(['p2'], 'sleep', 1, ' · fila')] });
  const r = rodar(d, 'aplicar', [{ t: 'erro', chave: 'sleep', tags: ['p2'], topico: 'irregular', ruim: 'sleeped', bom: 'slept' }]);
  const cad = ler(d);
  assert.equal(secao(cad, 'Erros para revisar').length, 20);
  assert.ok(secao(cad, 'Erros para revisar').some((x) => /· sleep · .*×2 · caixa 1 · revisar 2026-12-23$/.test(x)));
  assert.match(secao(cad, 'Fila de espera')[0], /· k5 · .*· fila$/); // empate de ×N: a caixa mais alta desce, e vai para o início
  assert.equal(r.desceram, 1);
});

test('item dominado sai da ativa e a vaga é preenchida pelo da fila de maior ×N', () => {
  const ativos = [item(['p1'], 'pay', 3, ' · caixa 3 · revisar 2026-12-22'), ...vinte().slice(1, 20)];
  const d = montar({ ativos, fila: [item(['p2'], 'a', 2, ' · fila'), item(['p2'], 'b', 5, ' · fila'), item(['p2'], 'c', 5, ' · fila')] });
  const r = rodar(d, 'aplicar', [{ t: 'acerto', chave: 'pay', tags: ['p1'], producao: true }]); // caixa 3 → dominado exige produção
  const cad = ler(d);
  assert.equal(r.dominados, 1);
  assert.match(secao(cad, 'Dominados')[0], /^- \[x\] #p1 · pay · .* · dominado 2026-12-22$/);
  assert.ok(!secao(cad, 'Erros para revisar').some((x) => x.includes('· pay ·')));
  assert.equal(secao(cad, 'Erros para revisar').length, 20);
  assert.match(secao(cad, 'Erros para revisar').at(-1), /· b · .*×5 · caixa 1 · revisar 2026-12-23$/); // maior ×N, empate: o mais antigo (b antes de c)
});

test('checagem de 30 dias: só elegível com 30 dias ou mais e sem "checado"; acerto grava "checado" e não volta', () => {
  const dom = [item(['p1'], 'velho', 2, ' · dominado 2026-11-10'), item(['p1'], 'novo', 2, ' · dominado 2026-12-10'), item(['p1'], 'feito', 2, ' · dominado 2026-10-01 · checado 2026-11-15')];
  const d = montar({ ativos: [], dominados: dom });
  const est = rodar(d, 'resumo');
  assert.equal(est.checagemElegiveis, 1); assert.equal(est.checagem30dias[0].chave, 'velho');
  const r = rodar(d, 'aplicar', [{ t: 'checagem', chave: 'velho', tags: ['p1'], acertou: true }]);
  assert.equal(r.checados, 1);
  assert.match(secao(ler(d), 'Dominados')[0], /· dominado 2026-11-10 · checado 2026-12-22$/);
  assert.equal(rodar(d, 'resumo').checagemElegiveis, 0);
});

test('checagem de 30 dias errada: o item volta para a lista ativa na caixa 1 e soma ×N', () => {
  const d = montar({ ativos: [], dominados: [item(['p1'], 'velho', 2, ' · dominado 2026-11-10')] });
  rodar(d, 'aplicar', [{ t: 'checagem', chave: 'velho', tags: ['p1'], acertou: false }]);
  const cad = ler(d);
  assert.equal(secao(cad, 'Dominados').length, 0);
  assert.match(secao(cad, 'Erros para revisar')[0], /^- \[ \] #p1 · velho · .*×3 · caixa 1 · revisar 2026-12-23$/);
});

test('Perfil: recalcula Quantas vezes e Abertos, reordena e marca padrão dominado', () => {
  const d = montar({ ativos: [item(['p2'], 'a', 3, ' · caixa 1 · revisar 2026-12-30'), item(['p2', 'p3'], 'b', 1, ' · caixa 1 · revisar 2026-12-30')],
    dominados: [item(['p1'], 'c', 4, ' · dominado 2026-12-01 · checado 2026-12-02')] });
  rodar(d, 'fim');
  const linhas = ler(d, 'Perfil de Erros.md').split('\r\n').filter((x) => /^\| \d+ \|/.test(x));
  assert.deepEqual(linhas.map((x) => x.split(' | ').slice(-2).join('|').replace(' |', '')), ['4|2', '1|1', '4|✅ dominado']);
  assert.match(linhas[0], /^\| 2 \|/); assert.match(linhas[2], /^\| 1 \|/);
  assert.match(ler(d, 'Perfil de Erros.md'), /Última atualização: 2026-12-22/);
});

test('o resto do arquivo fica intacto: CRLF, seção Pronúncia e linhas não tocadas', () => {
  const outras = item(['p1'], 'x1', 1, ' · caixa 1 · revisar 2026-12-30');
  const d = montar({ ativos: [item(['p1'], 'pay', 1, ' · caixa 1 · revisar 2026-12-21'), outras] });
  rodar(d, 'aplicar', [{ t: 'acerto', chave: 'pay', tags: ['p1'] }, { t: 'sessao', topico: 'dia (modals)', acertos: 5, total: 7 }]);
  const cad = ler(d);
  assert.ok(!/[^\r]\n/.test(cad), 'todas as quebras continuam CRLF');
  assert.ok(cad.includes('## Pronúncia\r\n\r\nSeção que a skill não conhece e precisa ficar intacta.'));
  assert.ok(secao(cad, 'Erros para revisar').includes(outras));
  assert.ok(cad.includes('| 2026-12-20 | dia (modals) | 2 | 10 |\r\n| 2026-12-22 | dia (modals) | 5 | 7 |'));
});

test('item ambíguo gera aviso e não quebra o resto', () => {
  const d = montar({ ativos: [item(['p1'], 'pay', 1, ' · caixa 1 · revisar 2026-12-21'), item(['p11'], 'pay', 1, ' · caixa 1 · revisar 2026-12-21')] });
  const r = rodar(d, 'aplicar', [{ t: 'acerto', chave: 'pay' }]);
  assert.match(r.avisos[0], /ambíguo/);
  const r2 = rodar(d, 'aplicar', [{ t: 'acerto', id: 'pay #p11' }]);
  assert.equal(r2.subiram, 1);
});

test('vocabulário: palavra nova, acerto sobe caixa, caixa 3 vira conhecida, erro no mesmo dia não soma ×N', () => {
  const d = montar({ ativos: [], palavras: { aprendendo: [
    '- [ ] bill (bíl) = conta · ex.: I paid the bill. · aprendida 2026-11-23 · caixa 1 · revisar 2026-12-21',
    '- [ ] meet (míit) = encontrar · ex.: I meet him. · aprendida 2026-11-24 ×2 · caixa 3 · revisar 2026-12-22',
    '- [ ] loot (lúut) = itens · ex.: Good loot. · aprendida 2026-11-29 · caixa 2 · revisar 2026-12-30'] } });
  rodar(d, 'aplicar', [
    { t: 'palavra_nova', palavra: 'receipt', pron: 'ri-SÍIT', pt: 'recibo', ex: 'Can I have the receipt?' },
    { t: 'palavra_acerto', palavra: 'bill' }, { t: 'palavra_acerto', palavra: 'meet' }, { t: 'palavra_acerto', palavra: 'loot' },
    { t: 'palavra_erro', palavra: 'receipt' }]);
  const p = ler(d, 'Minhas Palavras.md');
  assert.match(p, /- \[ \] bill \(bíl\) = conta · ex\.: I paid the bill\. · aprendida 2026-11-23 · caixa 2 · revisar 2026-12-25/);
  assert.match(p, /## Conhecidas\n\n- \[x\] meet \(míit\) = encontrar · ex\.: I meet him\. · aprendida 2026-11-24 ×2 · conhecida 2026-12-22/);
  assert.match(p, /loot .* caixa 2 · revisar 2026-12-30/); // não venceu: não mexe
  assert.match(p, /receipt \(ri-SÍIT\) = recibo · ex\.: Can I have the receipt\? · aprendida 2026-12-22 · caixa 1 · revisar 2026-12-23\n/); // sem ×N
  assert.ok(!p.includes('\r'));
});

test('resumo lista os vencidos por ×N e a linha de status', () => {
  const d = montar({ ativos: [item(['p1'], 'a', 2, ' · caixa 1 · revisar 2026-12-21'), item(['p1'], 'b', 5, ' · caixa 1 · revisar 2026-12-10'), item(['p1'], 'c', 1, ' · caixa 1 · revisar 2026-12-30')],
    fila: [item(['p2'], 'f', 1, ' · fila')] });
  const e = rodar(d, 'resumo');
  assert.deepEqual(e.itensVencidos.map((x) => x.chave), ['b', 'a']);
  assert.equal(e.linha, '📒 Ativos: 3 (2 vencidos) · fila: 1');
});

test('chave com espaço e data com texto extra (formatos que já existem no Caderno real) são lidos e preservados', () => {
  const l1 = '- [ ] #p8 · have to · **modals** — ❌ I have that work → ✅ I have to work — 💡 tenho que = have to (2026-12-06) ×2 · caixa 1 · revisar 2026-12-21';
  const l2 = '- [ ] #p10 #p9 · usually · **present-past** — ❌ a → ✅ b — 💡 c (2026-11-23; 2026-12-21: usually Marta order) ×10 · caixa 2 · revisar 2026-12-21';
  const d = montar({ ativos: [l1, l2] });
  rodar(d, 'aplicar', [{ t: 'acerto', chave: 'have to', tags: ['p8'] }, { t: 'acerto', chave: 'usually', tags: ['p9'] }]);
  const s = secao(ler(d), 'Erros para revisar');
  assert.match(s[0], /· have to · .* ×2 · caixa 2 · revisar 2026-12-25$/);
  assert.match(s[1], /\(2026-11-23; 2026-12-21: usually Marta order\) ×10 · caixa 3 · revisar 2026-12-29$/);
});

// ───────────── regras novas: nivelInicial, observação, produção, foco, níveis, teste mensal ─────────────
const nivelDe = (historico) => rodar(montar({ ativos: [], historico }), 'resumo').nivelInicial;

test('nivelInicial: última sessão de gramática com total ≥ 5 abaixo de 60% → 1; senão 2; sem histórico → 2', () => {
  assert.equal(nivelDe(['| 2026-12-20 | dia (modals) | 8 | 10 |', '| 2026-12-21 | review | 2 | 6 |']), 1);
  assert.equal(nivelDe(['| 2026-12-20 | dia (modals) | 2 | 10 |', '| 2026-12-21 | prepositions | 6 | 8 |']), 2);
  assert.equal(nivelDe(['| 2026-12-21 | review | 3 | 5 |']), 2, '60% exato não é "abaixo de 60%"');
  assert.equal(nivelDe(['| 2026-12-21 | review | 5 | 9 |']), 1);
  assert.equal(nivelDe([]), 2);
  const r = rodar(montar({ ativos: [], historico: ['| 2026-12-21 | unit 4 (continuous) | 4 | 5 |'] }), 'resumo');
  assert.deepEqual(r.nivelInicialBase, { data: '2026-12-21', sessao: 'unit 4 (continuous)', acertos: 4, total: 5 });
});

test('nivelInicial ignora escuta, ditado, texto, fala, nivel, corrigir, deck, teste, calcos e sessões com menos de 5 questões', () => {
  assert.equal(nivelDe(['| 2026-12-10 | dia (modals) | 9 | 10 |', '| 2026-12-11 | escuta (do-does-did) | 1 | 6 |', '| 2026-12-12 | fala (do-does-did, 4 frases) | 0 | 5 |',
    '| 2026-12-13 | deck (todos) | 0 | 8 |', '| 2026-12-14 | nivel (Present) | 3 | 9 |', '| 2026-12-15 | texto (modals) | 1 | 5 |', '| 2026-12-16 | ditado (x) | 0 | 6 |',
    '| 2026-12-17 | corrigir | 1 | 7 |', '| 2026-12-18 | teste (2026-12) | 4 | 20 |', '| 2026-12-19 | dia (modals) (parou na 3) | 0 | 4 |',
    '| 2026-12-20 | calcos | 3 | 10 |']), 2);
});

test('erro novo consertado vai para "Em observação" (seção criada depois da Fila), sem caixa nem revisão; Perfil conta ×N mas não Abertos', () => {
  const d = montar({ ativos: [item(['p1'], 'a', 1, ' · caixa 1 · revisar 2026-12-30')], fila: [item(['p2'], 'f', 1, ' · fila')] });
  const r = rodar(d, 'aplicar', [
    { t: 'erro', chave: 'leave', tags: ['p1'], topico: 'irregular', ruim: 'leaved', bom: 'left', consertado: true },
    { t: 'erro', chave: 'x', tags: ['p3'], topico: 'articles', ruim: 'a x', bom: 'an x', consertado: true }]);
  assert.equal(r.observacao, 2); assert.equal(r.novos, 0);
  const cad = ler(d);
  assert.deepEqual(secao(cad, 'Em observação'), ['- [ ] #p1 · leave · **irregular** — ❌ leaved → ✅ left (2026-12-22) · observação', '- [ ] #p3 · x · **articles** — ❌ a x → ✅ an x (2026-12-22) · observação']);
  assert.ok(!secao(cad, 'Erros para revisar').concat(secao(cad, 'Fila de espera')).some((x) => /· (leave|x) ·/.test(x)), 'não entram na lista ativa nem na fila');
  assert.ok(cad.indexOf('## Fila de espera') < cad.indexOf('## Em observação') && cad.indexOf('## Em observação') < cad.indexOf('## Pronúncia'));
  assert.ok(!/[^\r]\n/.test(cad), 'todas as quebras continuam CRLF');
  assert.ok(cad.includes('## Pronúncia\r\n\r\nSeção que a skill não conhece e precisa ficar intacta.'));
  const linhas = ler(d, 'Perfil de Erros.md').split('\r\n').filter((x) => /^\| \d+ \|/.test(x));
  const por = (n) => linhas.find((x) => x.startsWith(`| ${n} |`));
  assert.match(por(1), /\| 2 \| 1 \|$/); // a (ativo) + leave (observação): 2 vezes, 1 aberto
  assert.match(por(3), /\| 1 \| 0 \|$/); // só observação: conta a vez, não conta aberto, e não vira "dominado"
});

test('Caderno antigo sem "Em observação": o resumo funciona e a seção só é criada quando um erro consertado chega', () => {
  const d = montar({ ativos: [item(['p1'], 'a', 1, ' · caixa 1 · revisar 2026-12-30')] });
  const e = rodar(d, 'resumo'); assert.equal(e.emObservacao, 0); assert.equal(e.linha, '📒 Ativos: 1 (0 vencidos) · fila: 0');
  assert.ok(!ler(d).includes('Em observação'));
  rodar(d, 'aplicar', [{ t: 'erro', chave: 'novo', tags: ['p2'], topico: 'x', ruim: 'a', bom: 'b' }]); // não consertado: segue como antes
  assert.ok(!ler(d).includes('Em observação'));
});

test('erro repetido de item em observação soma ×N e sai: lista ativa se houver vaga, senão fila (consertado ou não)', () => {
  const comVaga = montar({ ativos: [], obs: [item(['p1'], 'pay', 1, ' · observação')] });
  const r = rodar(comVaga, 'aplicar', [{ t: 'erro', chave: 'pay', tags: ['p1'], topico: 'irregular', ruim: 'payed', bom: 'payd' }]);
  assert.equal(r.saiuObservacao, 1); assert.equal(r.voltaram, 1);
  assert.equal(secao(ler(comVaga), 'Em observação').length, 0);
  assert.match(secao(ler(comVaga), 'Erros para revisar')[0], /^- \[ \] #p1 · pay · .* ×2 · caixa 1 · revisar 2026-12-23$/);
  const cheia = montar({ ativos: vinte(), obs: [item(['p1'], 'pay', 1, ' · observação')] });
  rodar(cheia, 'aplicar', [{ t: 'erro', chave: 'pay', tags: ['p1'], topico: 'irregular', ruim: 'payed', bom: 'payd', consertado: true }]); // repetido e consertado também sai
  assert.equal(secao(ler(cheia), 'Em observação').length, 0);
  assert.equal(secao(ler(cheia), 'Erros para revisar').length, 20);
  assert.match(secao(ler(cheia), 'Fila de espera').at(-1), /^- \[ \] #p1 · pay · .* ×2 · fila$/);
});

test('item em observação não é revisado: acerto não mexe, e ele não conta em ativos nem em vencidos', () => {
  const linha = item(['p1'], 'pay', 1, ' · observação');
  const d = montar({ ativos: [item(['p1'], 'a', 1, ' · caixa 1 · revisar 2026-12-21')], obs: [linha] });
  const e = rodar(d, 'resumo');
  assert.equal(e.ativos, 1); assert.equal(e.vencidos, 1); assert.equal(e.emObservacao, 1);
  assert.equal(e.linha, '📒 Ativos: 1 (1 vencidos) · fila: 0 · 👀 1 em observação');
  rodar(d, 'aplicar', [{ t: 'acerto', chave: 'pay', tags: ['p1'], producao: true }]);
  assert.deepEqual(secao(ler(d), 'Em observação'), [linha]);
});

test('caixa 3 sem produção: continua na caixa 3, revisar amanhã, sem ×N, com aviso; com producao:true vira dominado', () => {
  const l = item(['p1'], 'pay', 3, ' · caixa 3 · revisar 2026-12-22');
  const d = montar({ ativos: [l] });
  const r = rodar(d, 'aplicar', [{ t: 'acerto', chave: 'pay', tags: ['p1'] }]);
  assert.equal(r.dominados, 0); assert.equal(r.semProducao, 1); assert.match(r.avisos[0], /produção/);
  assert.match(secao(ler(d), 'Erros para revisar')[0], /×3 · caixa 3 · revisar 2026-12-23$/);
  assert.equal(secao(ler(d), 'Dominados').length, 0);
  const d2 = montar({ ativos: [l] });
  const r2 = rodar(d2, 'aplicar', [{ t: 'acerto', chave: 'pay', tags: ['p1'], producao: true }]);
  assert.equal(r2.dominados, 1); assert.deepEqual(r2.avisos, []);
  assert.match(secao(ler(d2), 'Dominados')[0], /· dominado 2026-12-22$/);
});

test('caixa 3 de item #som e #escuta vira dominado sem producao (a revisão já é leitura em voz alta ou ditado); caixas 1 e 2 não mudam de regra', () => {
  const d = montar({ ativos: [item(['som'], 'walked', 2, ' · caixa 3 · revisar 2026-12-22', 'pronúncia'), item(['escuta'], 'on it', 1, ' · caixa 3 · revisar 2026-12-22', 'escuta'),
    item(['p1'], 'pay', 1, ' · caixa 2 · revisar 2026-12-22')] });
  const r = rodar(d, 'aplicar', [{ t: 'acerto', chave: 'walked', tags: ['som'] }, { t: 'acerto', chave: 'on it', tags: ['escuta'] }, { t: 'acerto', chave: 'pay', tags: ['p1'] }]);
  assert.equal(r.dominados, 2); assert.equal(r.subiram, 1); assert.deepEqual(r.avisos, []);
});

test('resumo marca precisaProducao nos vencidos da caixa 3 (exceto #som e #escuta)', () => {
  const d = montar({ ativos: [item(['p1'], 'a', 5, ' · caixa 3 · revisar 2026-12-20'), item(['p1'], 'b', 4, ' · caixa 2 · revisar 2026-12-20'),
    item(['som'], 'c', 3, ' · caixa 3 · revisar 2026-12-20', 'pronúncia')] });
  const por = Object.fromEntries(rodar(d, 'resumo').itensVencidos.map((x) => [x.chave, x.precisaProducao]));
  assert.deepEqual(por, { a: true, b: false, c: false });
});

test('teste mensal: o resumo sugere quando não há teste ou o último tem 30 dias ou mais', () => {
  const t = (rows) => rodar(montar({ ativos: [], historico: rows }), 'resumo').testeMensal;
  assert.deepEqual(t(['| 2026-12-20 | dia (modals) | 2 | 10 |']), { ultimo: null, dias: null, sugerir: true, linha: '🧪 Ainda não há teste mensal. Sugira /english-drill teste.' });
  const velho = t(['| 2026-11-22 | teste (2026-11) | 9 | 20 |']); assert.equal(velho.dias, 30); assert.equal(velho.sugerir, true); assert.match(velho.linha, /2026-11-22 \(30 dias\)/);
  const recente = t(['| 2026-11-01 | teste (2026-11) | 9 | 20 |', '| 2026-12-12 | teste (2026-12) | 12 | 20 |']);
  assert.equal(recente.ultimo, '2026-12-12'); assert.equal(recente.dias, 10); assert.equal(recente.sugerir, false); assert.equal(recente.linha, null);
  assert.equal(t(['| 2026-11-23 | teste (2026-11) | 9 | 20 |']).sugerir, false); // 29 dias
});

test('foco de fala: enquanto vale, bloco 3 é fala, exceto quando as 2 últimas sessões de produção foram fala (aí escrita)', () => {
  const F1 = 'Foco: fala (até 2027-01-17)';
  const b3 = (historico, foco = F1) => rodar(montar({ ativos: [], historico, foco }), 'resumo').foco;
  assert.equal(b3(['| 2026-12-20 | conversa | 4 | 8 |']).bloco3, 'fala');
  assert.equal(b3(['| 2026-12-20 | fala (a) | 2 | 5 |', '| 2026-12-21 | fala (b) | 3 | 5 |']).bloco3, 'escrita');
  assert.equal(b3(['| 2026-12-20 | fala (a) | 2 | 5 |', '| 2026-12-21 | diary | 3 | 5 |', '| 2026-12-22 | fala (b) | 3 | 5 |']).bloco3, 'fala');
  assert.equal(b3(['| 2026-12-20 | fala (a) | 2 | 5 |', '| 2026-12-21 | fala (b) | 3 | 5 |', '| 2026-12-22 | escuta (c) | 3 | 5 |']).bloco3, 'escrita'); // escuta/dia não são produção
  assert.equal(b3(['| 2026-12-20 | fala (a) | 2 | 5 |', '| 2026-12-21 | fala (b, parou antes) | 0 | 0 |', '| 2026-12-22 | conversa | 1 | 2 |']).bloco3, 'fala'); // Total 0 não conta
  assert.equal(b3([]).bloco3, 'fala');
  const velho = b3(['| 2026-12-20 | fala (a) | 2 | 5 |'], 'Foco: fala (até 2026-12-21)'); assert.equal(velho.ativo, false); assert.equal(velho.bloco3, null);
  assert.equal(rodar(montar({ ativos: [] }), 'resumo').foco, null); // sem a linha: volta à alternância atual
  assert.equal(b3(['| 2026-12-20 | fala (a) | 2 | 5 |'], 'Foco: fala (até 2026-12-22)').ativo, true); // o último dia ainda vale
});

test('niveis: lidos do Habilidades.md (com a habilidade mais baixa); sem o arquivo → null', () => {
  const d = montar({ ativos: [], habilidades: ['| Gramática | 1.5 | medido | x |', '| Leitura | 2.5 | estimado | y |', '| Escuta | 2 | medido | z |', '| Fala | 2.5 | medido | w |', '| Pronúncia | 1.5 | estimado | v |'] });
  const n = rodar(d, 'resumo').niveis;
  assert.deepEqual([n.gramatica, n.leitura, n.escuta, n.fala], ['A1+', 'A2+', 'A2', 'A2+']);
  assert.deepEqual(n.maisBaixa, ['Gramática A1+', 'Pronúncia A1+']);
  assert.equal(rodar(montar({ ativos: [] }), 'resumo').niveis, null);
});
