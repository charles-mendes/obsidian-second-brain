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

function montar({ ativos, fila = [], dominados = [], palavras } = {}) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cad-'));
  const cad = ['---', 'tags:', '  - ingles', '---', '', '# Caderno de Erros — Inglês', '', 'Tópico da semana: modals (desde 2026-12-20)', '',
    '## Histórico de sessões', '', '| Data | Tópico | Acertos | Total |', '|---|---|---|---|', '| 2026-12-20 | dia (modals) | 2 | 10 |', '',
    '## Erros para revisar', '', 'Lista **ativa**: no máximo 20 itens.', '', ...ativos, '',
    '## Fila de espera', '', 'Erros abertos que aguardam vaga.', '', ...fila, '',
    '## Pronúncia', '', 'Seção que a skill não conhece e precisa ficar intacta.', '',
    '## Dominados', '', 'Itens que saíram da lista aberta.', '', ...dominados, ''];
  fs.writeFileSync(path.join(d, 'Caderno de Erros.md'), cad.join('\r\n'));
  fs.writeFileSync(path.join(d, 'Perfil de Erros.md'), ['# Perfil de Erros — Inglês', '', 'Última atualização: 2026-12-01', '', '## Padrões', '',
    '| # | Padrão | Exemplos reais do aluno | Quantas vezes | Abertos |', '|---|---|---|---|---|',
    '| 1 | **Um** | *a* | 99 | 99 |', '| 2 | **Dois** | *b* | 99 | 99 |', '| 3 | **Três** | *c* | 99 | 99 |', '',
    '## Candidatos a padrão (#novo)', ''].join('\r\n'));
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
  const r = rodar(d, 'aplicar', [{ t: 'acerto', chave: 'pay', tags: ['p1'] }]);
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
