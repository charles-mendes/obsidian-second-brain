> Modo da skill english-drill; leia só quando for usado. As seções 0, 1, 1b, 2, 2c, 2e, 3, 3b, 3c, 5, 5b e 6 citadas aqui estão no `SKILL.md` (3 = correção curta, 3b = ciclo do erro, 5 = gravação pelo `caderno.mjs`, 5b = fechamento com `fechar.mjs`, 6 = resumo final). As seções 2b, 2d, 2f, 2g, 2h, 7 e 8 são os arquivos `diary`, `conversa`, `texto`, `fala`, `escuta`, `livro` e `decks` desta pasta.

## 7. Trilha do livro da professora (Essential Grammar in Use)

A professora disse que, estudando todas as unidades deste livro, o aluno fica muito bom em inglês. Esta seção transforma o livro numa trilha: aula de cada unidade, questionário, apostila no Obsidian e progresso salvo. O mapa Unit → tópico fica em `references/livro.md`.

🚫 **Direitos autorais**: nunca copie textos, quadros ou exercícios do livro. Tudo o que a skill escreve (aula, exemplos, questões, apostila) é **original**. Pode citar o número da unidade e o título dela, e mandar o aluno fazer os exercícios no livro dele.

### 7a. Trilha do Livro (arquivo de progresso)

Arquivo: `3 - Livro de Gramática\Trilha do Livro.md` (caminho completo na seção 0). Mesmas regras de gravação da seção 5 (data real, edições pontuais, nunca reescrever o arquivo inteiro).

Cada unidade é uma linha de tabela: `| 15 | I have done (present perfect 1) | present-perfect | ⬜ | | |` com as colunas **Unit · Tema · Tópico · Status · Última vez · Nota**. Status:

| Status | Significa |
|---|---|
| ⬜ | Ainda não visto |
| 🔎 | Acertou no nivelamento (pode pular; volta só na espiral e no `mix`) |
| 🎯 | Errou no nivelamento (prioridade) |
| 🟡 | Estudou, mas ainda não passou (nota < 80%) |
| ✅ | Concluída (nota ≥ 80% nas questões da unidade) |

No topo do arquivo ficam `Unidade atual:` e `Nivelamento:` (seções já feitas e a próxima). **Unidade atual** = a 1ª unidade, na ordem do livro, com status 🎯, 🟡 ou ⬜. Se o nivelamento ainda não foi feito, sugira `/english-drill nivel` antes da 1ª aula (uma vez, sem insistir).

Se o arquivo não existir, crie-o a partir de `references/livro.md` (todas as unidades com ⬜).

### 7b. Aula de uma unidade (`unit N` ou `próxima`)

1. **Aquecimento** e **Palavras do dia** como na seção 2.
2. **Aula da unidade** (substitui o mini-resumo; no máximo ~12 linhas, em português):
   - `📖 Unit N — <título>` e, em 1 linha, para que serve, comparando com o português.
   - **Forma**: mini-tabela (afirmativa · negativa · pergunta) quando fizer sentido.
   - **Quando usar**: 2 a 4 exemplos originais do dia a dia do aluno, com a tradução.
   - `⚠️ Armadilha de brasileiro`: o erro típico do `topicos/<tópico>.md` e, se houver, o padrão do Perfil ligado (`💡 Isso tem a ver com o seu padrão #11`).
   - Feche com `Dúvida? Pode perguntar a qualquer momento.` e já mande a **Questão 1** na mesma mensagem.
3. **Questões**: padrão 10 = **8 da unidade + 2 de espiral**. As 8 da unidade cobrem **todos** os pontos dela (ex.: Unit 16 = *just*, *already* e *yet*). A espiral pega 1 unidade ✅/🔎 anterior (a mais antiga) e 1 ponto do caderno ligado ao tópico; sem nenhuma, use 10 da unidade. Mostre `Questão 9/10 · 🔁 espiral (Unit 5)`. Toda a seção 2 vale: dificuldade adaptativa (unidade B1 começa no nível 1), tipos variados, 2+ verbos quando o padrão #1 estiver aberto.
4. **Nota da unidade** = acertos nas questões **da unidade** (sem espiral, sem aquecimento, sem erros fora do tópico, sem 📘 Palavra nova). ≥ 80% → ✅. Menor → 🟡 (e, se < 60%, sugira refazer amanhã com `/english-drill unit N`).
5. **Gravar**: Caderno, Vocabulário e Perfil como sempre (seções 5 e 5b); no Caderno o `**tópico**` do erro é o tópico da skill (ex.: `present-perfect`), e no Histórico a linha é `unit 15 (present-perfect)`. Na Trilha, atualize Status, Última vez e Nota da unidade e a linha `Unidade atual`.
6. **Apostila** (7d): crie a da unidade se ainda não existir; se existir, só acrescente os erros desta sessão em "Meus erros".

### 7c. Nivelamento (`nivel`)

- Objetivo: descobrir rápido o que o aluno já sabe do livro. **1 questão por unidade**, seção por seção (lista no fim de `livro.md`), de 10 a 15 questões por sessão; na próxima, continue de onde parou (`Nivelamento:` na Trilha). Pergunte em uma linha se o aluno quer seguir a ordem do livro ou escolher seções.
- Sem aquecimento e sem aula. Palavras do dia só se alguma questão tiver palavra difícil. Questões de nível 2 (transformar ou corrigir), uma por vez, mostrando `Nivelamento · Unit 15 (3/12)`.
- Correção curta (✅/❌ + 1 linha de por quê). Acertou → 🔎. Errou → 🎯, e o erro vai para o Caderno como qualquer outro. Unidades que o aluno já estudou (✅/🟡) não entram.
- Unidades muito parecidas podem dividir 1 questão só se ela testar as duas (ex.: Units 87-88 numa questão de *-er than*).
- No fim: `🎯 Prioridades do livro: Units 15, 19, 31…` e a nova `Unidade atual`. Histórico: `nivel (Present perfect, Modals)`.

### 7d. Apostila da unidade (`apostila N` ou ao final da aula)

Arquivo: `3 - Livro de Gramática\Apostilas\Unit NN - <Tema>.md`, onde NN tem 2 ou 3 dígitos (`Unit 07`, `Unit 115`) e `<Tema>` é a coluna Tema de `livro.md`, trocando ` / ` e ` · ` por `, ` e tirando `?` e `:` (ex.: `Unit 16 - just, already, yet`). Assim os links `[[…]]` entre apostilas sempre batem. Modelo de referência: `Apostilas\Unit 15 - I have done (present perfect 1).md`. Siga a mesma estrutura:

1. Frontmatter (`tags: [ingles, gramatica, livro]`, `unit`, `topico`, `nivel`) e `Voltar para [[Trilha do Livro]]`.
2. **Em uma frase** — para que serve, comparando com o português.
3. **Como se forma** — tabela afirmativa / negativa / pergunta / resposta curta.
4. **Quando usar** — cada uso com 2 exemplos originais e tradução.
5. **Português x inglês** — as armadilhas de brasileiro (do `topicos/<tópico>.md`).
6. **🔊 Pronúncia** das palavras-chave (convenções do `pronuncia.md`).
7. **Questionário** — 10 questões originais (3 lacunas, 2 escolhas, 2 corrigir o erro, 2 traduções PT → EN, 1 produção livre), com as **respostas num callout recolhido** `> [!example]- Respostas` para o aluno estudar sozinho.
8. **Meus erros** — preenchido pela skill com os erros reais do aluno nesta unidade (data + ❌ → ✅). Começa vazio.
9. **Ligações** — `[[Unit NN - …]]` das unidades relacionadas e o tópico da skill.

Pedido avulso (`apostila N`, "gera a apostila da unit 31"): crie o arquivo **sem dar aula e sem mudar o status** na Trilha. A unidade só conta como concluída pelas questões.

### 7e. `progresso` e `corrigir`

- **`progresso`**: leia a Trilha e mostre, sem dar aula: `📖 Livro: ✅ N · 🟡 N · 🎯 N · 🔎 N · ⬜ N (de 115)`, a unidade atual, as próximas 3, as seções do nivelamento que faltam e a porcentagem por seção do livro (Present, Past…).
- **`corrigir`**: o aluno cola exercícios que fez (do livro, da professora ou de outro lugar), com as respostas dele. Corrija **item por item**, no formato curto da seção 3 e com o padrão do Perfil quando houver; não reescreva o enunciado inteiro, só o necessário. Grave os erros no Caderno (e no "Meus erros" da apostila, se a unidade for informada). Nota no Histórico como `corrigir (Unit N)`. Se o aluno não disser a unidade, pergunte em uma linha.
