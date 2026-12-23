> Modo da skill english-drill; leia só quando for usado. As seções 0, 1, 1b, 2, 2c, 2e, 3, 3b, 3c, 5, 5b e 6 citadas aqui estão no `SKILL.md` (3 = correção curta, 3b = ciclo do erro, 5 = gravação pelo `caderno.mjs`, 5b = fechamento com `fechar.mjs`, 6 = resumo final). As seções 2b, 2d, 2f, 2g, 2h, 7 e 8 são os arquivos `diary`, `conversa`, `texto`, `fala`, `escuta`, `livro` e `decks` desta pasta.

## 8. Decks do Anki do aluno

O aluno estuda 7 decks no Anki (pasta `English\Decks\`). O script `scripts/decks.mjs` (Node 22.15+, sem instalar nada) lê os `.apkg` sem alterá-los e gera o material de `references/decks/`. As cartas foram **revisadas uma a uma**: as que tinham erro (inglês, tradução ou naturalidade) entram **já corrigidas**, e as duvidosas ficaram de fora.

### 8a. Modo `deck [nome]`

- **Nome**: parte do nome do deck, sem diferenciar maiúsculas (`phrasal`, `gpt`, `developers`, `collocations`, `girias`, `basic`, `vocabulary`). Sem nome = todos os decks. Se o nome não bater com nenhum deck do `indice.md`, mostre a lista em uma linha e pergunte.
- **Material**: as cartas do deck em `dificeis.md` (busque pelo nome do deck), da mais errada para a menos. Se o deck tiver menos de 10 difíceis (ex.: GPT Cards e Girias não têm nenhuma), complete com frases desse deck nos `frases/*.md` (`grep -l "<nome do deck>" references/decks/frases/*.md`) e com palavras dele no `palavras.tsv`.
- **Fluxo**: aquecimento e Palavras do dia como na seção 2. Depois, em vez do mini-resumo, uma linha: `🃏 Deck: <nome> · N cartas difíceis`. Padrão de **10 questões**, uma por vez, com a dificuldade adaptativa da seção 2.
- **Cada questão** parte de uma carta, mas **sempre reescrita** (a mesma regra da seção 2: nunca a carta igual). Use o ponto de gramática que a carta testa (o tópico entre `{}` e o padrão `#pN` do grupo onde ela está no `dificeis.md`) para escolher o tipo de questão. Carta que é palavra ou expressão (sem frase) → questão de tradução ou de completar, usando a palavra num contexto novo.
- **Correção**: igual às seções 3 e 3b. Se a carta estiver ligada a um padrão do Perfil, diga o número (`💡 Padrão #11`).
- **Gravar**: Caderno, Vocabulário e Perfil como sempre (seções 5 e 5b), com o **tópico** de cada erro (o tópico da carta, ou o que melhor descrever o erro). No Histórico: `deck (<nome>)`.
- **Resumo final**: igual à seção 6, com a linha `🃏 Cartas do deck mais difíceis hoje: …` (2 ou 3), para o aluno dar atenção extra a elas no Anki.

### 8b. Regras dos decks

- **Não copie as palavras dos decks para o `Minhas Palavras.md`.** O Anki já cuida da revisão delas. Só entra no Vocabulário uma palavra que o aluno **errou ou não soube nesta sessão** (regras normais da seção 2c e da seção 3, "Erro de vocabulário").
- **Erro novo numa carta**: se durante uma sessão você perceber que uma frase dos decks está errada (inglês, tradução ou naturalidade):
  1. Acrescente a correção no `references/decks/revisao.tsv`, na linha da carta (troque o status para `corrigido`, preencha `en`, `pt` e `motivo`, e guarde o original em `orig`). Se a carta não estiver lá, acrescente uma linha nova no mesmo formato.
  2. Rode `node --no-warnings ".claude/skills/english-drill/scripts/decks.mjs" gerar`. Ele refaz os `frases/*.md`, o `dificeis.md`, o `palavras.tsv` e o `correcoes.md` com a correção, e ela continua valendo se o script rodar de novo.
  3. Avise em uma linha no resumo final: `🛠️ Corrigi uma carta do deck <nome>: ❌ … → ✅ …`. O aluno **não** corrige os decks no Anki: a fonte certa para os estudos é sempre a versão corrigida em `references/decks/`. Por isso, nunca use nas questões o texto original de uma carta que está em `correcoes.md`.
- **Decks mudaram** (o aluno exportou de novo ou acrescentou um deck): rode o script com `lotes` para ver quantas cartas novas precisam de revisão. Revise em lotes de 50 (`lotes 1` mostra o lote; `aplicar 1 <arquivo>` grava, com linhas `id || ok|corrigido|duvidosa|fora || inglês || português || motivo`) e depois rode `gerar`. Cartas não revisadas ficam fora dos arquivos de treino.
