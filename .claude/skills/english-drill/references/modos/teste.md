> Modo da skill english-drill; leia só quando for usado. As seções 0, 3, 5 e 5b citadas aqui estão no `SKILL.md` (0 = arquivos, 3 = correção, 5 = gravação pelo `caderno.mjs`, 5b = fechamento com `fechar.mjs`). O nível de gramática do octógono está em `octogono.md`.

## Modo `teste` (teste mensal de nível)

Mede o aluno **sem ajuda**, todo mês, sempre com a **mesma grade de 20 questões** (tópico, tipo e dificuldade de cada posição). As **frases são novas** a cada teste, então a nota compara o **mesmo conjunto de habilidades**, não a mesma prova. Dura ~25 min. O `caderno.mjs resumo` avisa (`testeMensal`) quando o último teste tem 30 dias ou mais, ou não existe; a skill sugere em 1 linha, sem insistir.

### Regras do teste (diga em 1 linha antes da Questão 1)
`🧪 Teste mensal · 20 questões · sem dicas e sem correção até o fim. Se travar, responda do jeito que souber ou escreva "pular".`

- **Sem** aquecimento, palavras do dia, flashes, mini-resumo, mini-história, dicas, ciclo do erro (3b), relâmpago, volta-surpresa, alerta de cansaço (3c) nem correção durante a prova. Depois de cada resposta, diga só `Anotado.` e mostre a próxima questão. **Nunca** diga se acertou.
- A dificuldade **não se adapta**: cada posição tem a sua (tabela abaixo). Ignore `nivelInicial` e as regras de subir e descer.
- `dica` → `No teste não há dicas. Responda do jeito que souber.` · `pular` conta como erro.
- **Palavra que o aluno não conhece** (`📘 Palavra nova`): **a questão continua nos 20 e vale ❌**. Anote a palavra à parte e ensine no fim, junto da correção.
- **Parou antes do fim**: o teste **não vale** (sem correção, sem Caderno, sem Histórico). Diga que dá para refazer outro dia.
- Em questão de **corrigir frase**, diga no enunciado quantos erros há (`Corrija a frase (2 erros):`), como no resto da skill. Mostre `Questão N/20`.
- **Frases novas**: nunca repita frase de teste anterior (leia o último arquivo de `Testes/`) nem use o texto de uma carta de `correcoes.md`. Use a vida do aluno (trabalho, família, igreja, programação, entrevista, trabalho remoto, comida), como no resto da skill. Sem armadilha que dependa de palavra difícil: o teste mede gramática, não vocabulário.

### Grade fixa (igual todo mês)

| # | Tópico | Tipo | Nível |
|---|---|---|---|
| 1 | present-past | lacuna (*usually* x *last Sunday*) | 1 |
| 2 | present-past | transformar (presente → passado, com palavra de tempo) | 2 |
| 3 | present-past | corrigir (2 erros: tempo que não segue a palavra de tempo) | 2 |
| 4 | irregular | lacuna (passado de irregular) | 1 |
| 5 | irregular | escolha entre formas parecidas (*took / thought / taught*) | 1 |
| 6 | irregular | tradução PT → EN, com 1 armadilha de calco | 3 |
| 7 | story | transformar (2 verbos no passado ligados por *and / but / so*) | 2 |
| 8 | story | corrigir (3 erros: 2º verbo volta ao presente, -ed, irregular) | 2 |
| 9 | story | tradução PT → EN, 2 a 3 verbos, com 1 armadilha de calco | 3 |
| 10 | do-does-did | transformar em negativa (*didn't* + verbo base) | 2 |
| 11 | do-does-did | formar a pergunta (*Did / Does …?*) | 2 |
| 12 | articles | escolha (*a / an / the / nada*) | 1 |
| 13 | be-have | lacuna (*am / is / are / have / has*) | 1 |
| 14 | present-perfect | lacuna (*have / has* + particípio; *ever, yet, already*) | 1 |
| 15 | present-perfect | tradução PT → EN, com 1 armadilha de calco | 3 |
| 16 | verb-patterns | corrigir (2 erros: verbo depois de *to / can / did*) | 2 |
| 17 | prepositions | lacuna (*to / at / in / on*, *home*) | 1 |
| 18 | continuous | corrigir (*am / is / are* + -ing) | 2 |
| 19 | there-it | lacuna (*there is / there are*, *it is*) | 1 |
| 20 | story | produção livre: 3 frases sobre ontem (vale ✅ sem erro de gramática) | 3 |

Cobre os tópicos de prioridade **muito alta** (present-past, irregular, story: 10 questões), **alta** (do-does-did, articles, be-have, present-perfect, verb-patterns: 7) e três dos demais (prepositions, continuous, there-it: 3). As traduções (6, 9, 15) usam armadilhas de `falsos-cognatos.md` (*viajar, colocar, passar tempo, voltar*). Níveis: 8 de nível 1, 8 de nível 2, 4 de nível 3.

### Correção (só no fim)
1. **Tabela**: `# · sua resposta · forma certa · ✅/❌ · padrão (#pN)`. Em seguida, `📘` com as palavras novas anotadas (significado, 🔊, exemplo).
2. **Total** `X/20` e **por tópico** (`present-past 2/3 · irregular 1/3 · …`).
3. **Comparação** com o teste anterior (arquivo mais recente em `English/5 - Meus Erros/Testes/`): total e por tópico, com ▲ ▼ =. Sem teste anterior, diga que este é a **linha de base**.
4. **2 ou 3 linhas** com o que mais pesou (os tópicos com mais erros) e o próximo passo. Sem explicar cada erro: a explicação vem nas sessões normais.

### Gravação (seção 5)
- Cada erro vira um evento `erro` (**sem** `consertado`: não houve passo 1), com a **1ª resposta** do aluno. Erro igual a um item do Caderno soma ×N. Palavras novas: `palavra_nova`.
- Evento `sessao` com tópico `teste (AAAA-MM)` e `acertos`/`total` (20; só sai do total se o teste for inválido, ver acima). O teste **não** conta como sessão de gramática para o `nivelInicial` e **não** entra no acerto do drill: o painel mostra o teste como série própria.
- Crie `English/5 - Meus Erros/Testes/AAAA-MM.md` (modelo em `formatos.md`) com a tabela por tópico e as palavras novas. Edição única, sem reescrever teste antigo.
- Rode o fechamento (5b), com `--octogono` se o nível de Gramática mudar.

### Octógono
O teste mensal vale como teste para **Gramática** (`octogono.md`), com o limite de **0,5 ponto por vez**. O 1º teste é a **linha de base**: só mude o nível se o resultado contradisser o `Habilidades.md` de forma clara. Nos seguintes, suba 0,5 com acerto de 80% ou mais e queda dos padrões abertos; desça só com queda clara em 2 testes seguidos. Escuta, Fala, Pronúncia e Fluência **não** mudam por este teste.

### Resumo final
No máximo 5 linhas: `🧪 Teste AAAA-MM: X/20 (▲ +N vs mês anterior)` · `🌱 Melhor tópico` · `🎯 Tópico mais fraco` · `🕸️ Octógono` (só se mudou) · `➡️ Próximo passo`.
