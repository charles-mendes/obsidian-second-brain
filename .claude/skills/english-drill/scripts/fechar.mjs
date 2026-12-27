#!/usr/bin/env node
// Fechamento da sessão da skill /english-drill: roda os scripts na ordem certa e mostra um resumo curto.
// Uso (a partir da raiz do repositório):  node --no-warnings .claude/skills/english-drill/scripts/fechar.mjs [--octogono]
// Ordem: caderno (repõe a lista ativa e recalcula o Perfil) → padrões → perfil de escuta → mapa mental → octógono (só com --octogono)
//        → constância → dashboard.
// Um passo que falha não para os outros: todos leem os arquivos já salvos e não dependem da saída um do outro.
// (Se o "caderno" falhar, os números dos demais podem estar um pouco defasados; o aviso diz isso.)
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '..', '..', '..', '..');
const node = (arq, ...a) => [process.execPath, ['--no-warnings', path.join(aqui, arq), ...a]];
const passos = [
  { nome: 'caderno', cmd: node('caderno.mjs', 'fim') },
  // caminho relativo à raiz, com barras normais: o perl do Git no Windows não resolve o FindBin com o caminho absoluto
  { nome: 'padrões', cmd: ['perl', [path.relative(raiz, path.join(aqui, 'padroes.pl')).split(path.sep).join('/')]] },
  { nome: 'perfil de escuta', cmd: node('escuta-perfil.mjs') },
  { nome: 'mapa', cmd: node('mapa.mjs') },
  ...(process.argv.includes('--octogono') ? [{ nome: 'octógono', cmd: node('octogono.mjs') }] : []),
  { nome: 'constância', cmd: node('constancia.mjs') },
  { nome: 'dashboard', cmd: node('dashboard.mjs') },
];

const res = [], falhas = []; let constancia = '';
for (const p of passos) {
  const r = spawnSync(p.cmd[0], p.cmd[1], { cwd: raiz, encoding: 'utf8', timeout: 180000, windowsHide: true });
  const saida = `${r.stdout || ''}${r.stderr || ''}`.trim().split(/\r?\n/).filter(Boolean);
  if (r.error || r.status !== 0) {
    const util = saida.filter((l) => !/^\s*(at |Node\.js v)/.test(l)); // sem a pilha de chamadas
    const motivo = r.error ? (r.error.code === 'ENOENT' ? `programa "${p.cmd[0]}" não encontrado` : r.error.message) : (util.find((l) => /erro|error|cannot|não/i.test(l)) || util.at(-1) || `saiu com código ${r.status}`);
    falhas.push(`${p.nome}: ${motivo.slice(0, 160)}`); res.push(`⚠️ ${p.nome}`); continue;
  }
  res.push(`✅ ${p.nome}`);
  if (p.nome === 'constância') constancia = saida.find((l) => l.startsWith('Constância')) || saida.at(-1) || '';
  if (p.nome === 'padrões' && saida.some((l) => l.startsWith('SEM SEÇÃO: p'))) falhas.push(`padrões: ${saida.filter((l) => l.startsWith('SEM SEÇÃO: p')).join(', ')} (escreva a seção do padrão novo em Padrões de Erro.md e rode de novo)`);
}
console.log(res.join(' · '));
if (constancia) console.log(`🔥 ${constancia}`);
if (falhas.length) {
  console.log(`⚠️ ${falhas.length} aviso(s):`); for (const f of falhas) console.log(`  - ${f}`);
  if (falhas.some((f) => f.startsWith('caderno:'))) console.log('  (o passo "caderno" falhou: contagens do Perfil, mapa e painel podem estar defasados)');
}
process.exit(falhas.some((f) => !f.startsWith('padrões:')) ? 1 : 0);
