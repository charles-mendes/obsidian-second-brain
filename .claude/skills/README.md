# Skills de Inglês (Claude Code)

Duas skills do Claude Code para estudar inglês (nível A1-A2, falante de português).

| Skill | Comando | Para que serve |
|---|---|---|
| **english-drill** | `/english-drill [tópico] [nº]` | Exercícios de gramática, uma questão por vez, com correção em português, revisão espaçada e caderno de erros |
| **lang-tutor** | `/lang-tutor english portuguese beginner` | Modo tutor: corrige o seu inglês em cada mensagem enquanto você usa o Claude Code normalmente |

## Estrutura

```
.claude/skills/        (raiz do repositório)
├── README.md
├── english-drill/
│   ├── SKILL.md                  # fluxo, formato de correção, alertas e regras (não muda sozinho)
│   ├── scripts/padroes.pl       # gera as listas do "Padrões de Erro.md" a partir do Caderno
│   ├── scripts/decks.mjs        # lê os decks do Anki (Decks/*.apkg), revisa em lotes e gera references/decks/
│   ├── scripts/octogono.mjs    # gera o Octógono de Inglês.svg a partir de 5 - Meus Erros/Habilidades.md
│   └── references/
│       ├── falsos-cognatos.md    # tabela de falsos cognatos para brasileiro
│       ├── livro.md              # mapa das 115 unidades do livro da professora → tópico
│       ├── decks/               # material dos decks do Anki, já revisado (frases por tópico, palavras.tsv, dificeis.md, correcoes.md)
│       ├── pronuncia.md          # pronúncia "como brasileiro lê"
│       └── topicos/              # um arquivo por tópico (regra, erros típicos, exemplos)
│           ├── present-past.md  irregular.md  story.md  do-does-did.md  articles.md
│           ├── be-have.md  plurals.md  prepositions.md  phrasal.md
│           ├── continuous.md  future.md  past-continuous.md  questions.md  comparatives.md  pronouns.md
│           ├── present-perfect.md  verb-patterns.md  modals.md  there-it.md  auxiliaries.md  do-make.md
│           └── determiners.md  adverbs.md  clauses.md  passive.md  reported.md
└── lang-tutor/
    ├── SKILL.md                  # ajustada para usar só o guia de inglês
    ├── LICENSE.md                # MIT, autor original: samhamilton
    └── languages/
        ├── _common.md            # formatos de feedback e tabelas de nível
        └── english.md            # guia específico de inglês
```

Dados do aluno (fora da skill, em `5 - Meus Erros/`):

| Arquivo | O que guarda |
|---|---|
| `Caderno de Erros.md` | Histórico de sessões e cada erro com tag (`#p1`…), palavra-chave, caixa e data de revisão. Só 20 itens ficam ativos; o resto espera em `## Fila de espera`. Itens dominados vão para `## Dominados` |
| `Perfil de Erros.md` | Padrões de erro do aluno, contagens recalculadas a partir do caderno e candidatos a padrão novo |
| `Padrões de Erro.md` | Explicação de cada padrão (o que é, por que acontece, como consertar) e todos os erros do aluno em cada um. Listas geradas por `scripts/padroes.pl` a partir do Caderno |

## english-drill

Tópicos: `present-past`, `irregular`, `story`, `do-does-did`, `articles`, `be-have`, `plurals`, `prepositions`, `phrasal`, `continuous`, `future`, `past-continuous`, `questions`, `comparatives`, `pronouns`, `present-perfect`, `verb-patterns`, `modals`, `there-it`, `auxiliaries`, `do-make`, `determiners`, `adverbs`, `clauses`, `passive`, `reported`.
Modos: `mix`, `review`, `diary`, `calcos` e os do livro da professora: `unit N`, `próxima`, `nivel`, `apostila N`, `progresso`, `corrigir`. E `deck [nome]` para treinar com as cartas difíceis dos decks do Anki.

```
/english-drill irregular 10
/english-drill mix
/english-drill review      # só os erros com revisão vencida
/english-drill diary       # escreva 3-5 frases sobre ontem e receba a correção completa
/english-drill calcos      # 8 traduções PT → EN + 2 respostas livres, treino do Padrão 8 (calcos do português)
/english-drill nivel       # nivelamento no livro da professora (1 questão por unidade)
/english-drill próxima     # aula da próxima unidade do livro + questões + apostila
/english-drill unit 31     # uma unidade específica do livro
/english-drill progresso   # status das 115 unidades
```

Como funciona:
- **Aquecimento**: toda sessão começa com até 2 erros vencidos do caderno.
- **Revisão espaçada em caixas**: acertou um item vencido → sobe de caixa (revisa em 1, 3, 7 dias); depois da caixa 3 → dominado. Errou → volta para a caixa 1. Revisão agrupada por padrão.
- **Sessão do dia** (`/english-drill` sem argumento): 7 questões curtas (3 do caderno + 3 do tópico da semana + 1 frase livre), já começando pela 1ª questão.
- **Dificuldade adaptativa**: 3 acertos seguidos sobe o nível; 2 erros seguidos desce e reexplica.
- **Alertas** em toda correção: tipo de verbo irregular (de família, só no passado, totalmente irregular) e falsos cognatos.
- No fim, a skill atualiza o Caderno e o Perfil (nunca o próprio `SKILL.md`).
- **Livro da professora** (*Essential Grammar in Use*, 115 unidades): mapa Unit → tópico em `references/livro.md`; progresso em `3 - Livro de Gramática/Trilha do Livro.md`; uma apostila por unidade (com questionário e "Meus erros") em `3 - Livro de Gramática/Apostilas/`. Todo o conteúdo é original, sem copiar o livro.

## lang-tutor

```
/lang-tutor english portuguese beginner
```

Depois de ativado, vale para a sessão inteira. Escreva em inglês para receber correção; escreva em português para receber tradução e explicação.

Original: <https://github.com/hamsamilton/lang-tutor> (só os arquivos de inglês foram mantidos aqui).

## Instalação

O Claude Code lê as skills de `~/.claude/skills/`. As skills ficam **no repositório**, em `.claude/skills/` (raiz). Em sessões na nuvem ou em qualquer clone, o Claude Code as encontra sozinho. No Windows, `~/.claude/skills/english-drill` e `lang-tutor` são **atalhos (junction)** para estas pastas, então qualquer edição aqui vale na hora. Os dados do aluno ficam em `English/5 - Meus Erros/` e os caminhos nas skills são relativos à raiz do repositório.

Para recriar os atalhos numa máquina nova (no Claude Code, com `!` na frente):

```
! powershell -NoProfile -Command '$v="C:\Users\Charles Mendes\Documents\English Obsidian\.claude\skills"; $s="$env:USERPROFILE\.claude\skills"; foreach($n in "english-drill","lang-tutor"){ if(Test-Path "$s\$n"){ Remove-Item -Recurse -Force "$s\$n" }; New-Item -ItemType Junction -Path "$s\$n" -Target "$v\$n" }'
```
