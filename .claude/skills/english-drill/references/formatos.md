# Modelos de arquivo (só para criar um arquivo que não existe)

Os arquivos do aluno ficam em `English/5 - Meus Erros/`. Se um deles não existir, crie com o modelo abaixo. Se existir, **nunca reescreva**: o `scripts/caderno.mjs` e as edições de trecho cuidam do resto.

## Caderno de Erros.md

```markdown
# Caderno de Erros — Inglês

Gerado pela skill /english-drill. Revise com `/english-drill review`.
Cada erro tem a tag do padrão (#p1, #p2… ou #novo) e a palavra-chave. Padrões em [[Perfil de Erros]].

Tópico da semana: <tópico> (desde AAAA-MM-DD)
Foco: fala (até AAAA-MM-DD)          ← opcional, só o aluno define; sem a linha, não há foco

## Histórico de sessões

| Data | Tópico | Acertos | Total |
|---|---|---|---|

## Erros para revisar

Lista **ativa**: no máximo 20 itens. Só estes entram no aquecimento, no `review` e na sessão curta.

## Fila de espera

Erros abertos que aguardam vaga na lista ativa (sem caixa). Quando um item ativo é dominado, sobe o 1º da fila (maior ×N, depois o mais antigo).

## Em observação

Erros que o aluno consertou na hora, na 1ª vez. Sem caixa nem revisão: não contam como abertos. Se o mesmo erro voltar, o item sai daqui e vai para a lista ativa (ou a fila). Linha: `- [ ] #pN · <palavra-chave> · **<tópico>** — ❌ … → ✅ … (AAAA-MM-DD) · observação`. O `caderno.mjs` cria esta seção sozinho num Caderno antigo.

## Dominados

Itens que saíram da lista aberta (mantidos aqui como histórico).
```

## Minhas Palavras.md (Vocabulário)

```markdown
# Vocabulário — Inglês

Gerado pela skill /english-drill. Revise com `/english-drill review`.
Palavras que o aluno não sabia, com pronúncia aproximada ("como brasileiro lê"). Mesma revisão em caixas do [[Caderno de Erros]]. Padrões em [[Perfil de Erros]].

## Aprendendo

## Conhecidas

Palavras que saíram da lista "Aprendendo" (mantidas aqui como histórico).
```

## Minhas Regras.md

Cabeçalho `# Minhas Regras — Inglês` e uma linha: `Fichas feitas pela skill /english-drill: o erro, a regra com as minhas palavras e uma frase minha. Padrões em [[Padrões de Erro]].` Depois, uma seção por padrão (`## Padrão N — nome`, o mesmo nome de `Padrões de Erro.md`) e `## Sem padrão (#novo)`.

## História.md

```markdown
# História — Inglês
Personagens: <nome, quem é> · ...
## Enredo até agora
<3 a 5 linhas, em português>
## Último capítulo (AAAA-MM-DD)
<título · o gancho que ficou aberto, 1 linha>
```

## Missão.md

```markdown
# Missão da semana — Inglês
## <tópico> (desde AAAA-MM-DD): <a tarefa>
- AAAA-MM-DD · tentativa 1: <o que o aluno disse ou escreveu>
- AAAA-MM-DD · versão final: ...
- 👏 Melhorou: <1 linha>
```

## Testes/AAAA-MM.md (teste mensal)

```markdown
# Teste mensal AAAA-MM — Inglês

Resultado: X/20 · mês anterior: Y/20 (▲ +N) · grade e regras em [[Caderno de Erros]] (modo `teste`)

| Tópico | Acertos | Total |
|---|---|---|
| present-past | 2 | 3 |
| irregular | 1 | 3 |
| story | 1 | 4 |
| do-does-did | 1 | 2 |
| articles | 1 | 1 |
| be-have | 1 | 1 |
| present-perfect | 0 | 2 |
| verb-patterns | 0 | 1 |
| prepositions | 1 | 1 |
| continuous | 0 | 1 |
| there-it | 1 | 1 |

📘 Palavras novas: <palavra = significado>, …
```
Os eventos do Caderno (`erro`, `acerto`, `checagem`, `palavra_*`, `sessao`) estão no cabeçalho de `scripts/caderno.mjs` e na seção 5 do `SKILL.md`.
