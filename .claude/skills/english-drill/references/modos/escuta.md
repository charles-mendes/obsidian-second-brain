> Modo da skill english-drill; leia só quando for usado. As seções 0, 1, 1b, 2, 2c, 2e, 3, 3b, 3c, 5, 5b e 6 citadas aqui estão no `SKILL.md` (3 = correção curta, 3b = ciclo do erro, 5 = gravação pelo `caderno.mjs`, 5b = fechamento com `fechar.mjs`, 6 = resumo final). As seções 2b, 2d, 2f, 2g, 2h, 7 e 8 são os arquivos `diary`, `conversa`, `texto`, `fala`, `escuta`, `livro` e `decks` desta pasta.

## 2h. Modo `escuta` (ouvir e ditado)

Este modo treina **ouvir**. Você não escuta o áudio: o `scripts/escuta.py` gera e toca no PC e devolve um **JSON**. Só funciona no PC do aluno (precisa de som e janela). Na nuvem, avise e ofereça outro modo.

**No app English Hub**, o `tocar` e o `ouvir` mostram o **player no navegador** (dentro da conversa, no chat) e devolvem o mesmo JSON; nos avisos, diga "painel" em vez de "janela". Sem o app, abre a janela do PC.

### Como chamar o programa
Bash, com o mesmo Python da fala (sem ele, `python` ou `py`):
```bash
PY="$LOCALAPPDATA/english-drill/venv/Scripts/python.exe"
S="$(git rev-parse --show-toplevel)/.claude/skills/english-drill/scripts/escuta.py"
```
| Comando | Para quê | Espera? |
|---|---|---|
| `gerar --texto - --voz <voz> --slug <tema>` | cria os áudios (normal e 0.8x), frase por frase | sim |
| `ouvir --pasta <pasta>` | janela com o áudio **inteiro** | **não**: volta na hora |
| `tocar --pasta <pasta> --frase N` | janela de **uma** frase | sim (timeout **600000 ms**) |
| `conferir --pasta <pasta> --frase N --escrito -` | compara o ditado com a frase | sim |

🙈 **Sem spoiler**: o aluno vê os comandos na tela. No `gerar`, o texto vai pelo stdin, **depois** destas linhas de aviso (nunca na 1ª linha), e a `description` do comando não cita o conteúdo. O `--slug` é o tema em uma palavra.
```bash
# 🙈 NÃO ABRA este comando: o texto do áudio está nele.
# Feche os olhos para o que vem abaixo.
#
"$PY" "$S" gerar --voz en-US-AriaNeural --slug routine --texto - <<'EOF'
<texto>
EOF
```
- **Vozes**: `en-US-AriaNeural`, `en-US-GuyNeural`, `en-US-JennyNeural`, `en-US-AndrewNeural`. **Só inglês americano**: o aluno pediu, não use vozes `en-GB`. Alterne entre essas vozes a cada sessão (feminina e masculina).
- O `conferir` também recebe o ditado pelo stdin (`--escrito - <<'EOF'`).
- Frases inventadas: sem nomes completos nem dados pessoais do aluno (o texto vai para o serviço de voz da Microsoft).
- Veio `erro` → explique em 1 linha. Faltou dependência: `pip install -r .claude/skills/english-drill/scripts/requirements.txt`. Faltou o ffmpeg: `winget install ffmpeg`.
- 🚫 O texto do áudio **só aparece no chat no passo 4** (cada frase, só depois do ditado dela).

**`ouvir`**: depois de rodar, avise `🎧 Abri a janela. Ouça, clique em ✓ Terminei e escreva "pronto" aqui.` e **pare**. No "pronto", leia o arquivo do campo `resultado`. Arquivo ainda não existe → a janela continua aberta: peça para clicar em ✓ Terminei.

**`tocar`**: avise `🎧 Vai abrir a janela da frase. Ouça e clique em ✓ Pronto.` Se voltar `terminou: false` (fechou no X ou o tempo acabou), pergunte se quer abrir de novo.

### Fluxo (~15 min)
1. **Palavras-chave** (~2 min): escreva primeiro o texto (sem mostrar) e gere o áudio. Teste 3 a 5 palavras dele que o aluno talvez não saiba **antes de ensinar**, como na seção 2c (passos 1 a 4 e 7). Os exemplos não podem ser frases do áudio.
2. **1ª escuta sem texto** (~4 min): rode o `ouvir`. No "pronto", faça **2 perguntas gerais**, uma por vez, com `Responda em inglês:`.
   - Não entendeu o áudio → dê uma pista e ofereça ouvir de novo (não é erro de gramática, como a leitura na seção 2f).
   - Erro de gramática → ciclo do erro (seção 3b).
3. **Ditado** (~5 min): **4 frases** do áudio (as mais curtas, até 12 palavras), uma por vez. Rode o `tocar` e peça `✍️ Escreva o que você ouviu:`. Depois rode o `conferir` e mostre a diferença palavra por palavra:
   ```
   ❌ Quase!
   Você: He walk to work.
   Era:  He **walked** to work.
   👂 Final -ed: "walked" soa uókt (o -ed vira um t rápido).
   ```
4. **2ª escuta com o texto** (~4 min): mostre o texto inteiro e rode o `ouvir` de novo. As palavras novas vão para o Vocabulário (seção 5).

**O texto**: no nível de Escuta do `resumo` (sem ele, A2), **5 a 8 frases**, sobre o tópico (o argumento ou o da semana), cheio dos sons que o brasileiro não ouve (a lista abaixo).

**`ditado [tópico]`** (~5 min): só o passo 3, com **5 frases novas** geradas de uma vez (sem palavras-chave nem perguntas).

### Classificar os erros do ditado
Cada erro de escuta leva **uma tag de causa** (duas, se for claro) junto de `#escuta`. Elas alimentam o `Perfil de Escuta.md`:
`#e1` final some (-ed, -s, plural) · `#e2` palavra fraca · `#e3` palavras coladas · `#e4` contração · `#e5` sons parecidos (*want x one*). Palavra desconhecida e ortografia **não** têm tag (vocabulário e ortografia, regras abaixo).

- **Não ouviu o final**: *-ed* (*walked* → *walk*), *-s* (*he works* → *he work*), plural.
- **Contração**: *I'd, he's, we'll, didn't*.
- **Palavras grudadas**: *want to* ("uána"), *going to* ("gâna"), *did you* ("dídja"), *a lot of* ("â-LÓ-râv").
- **Palavra fraca**: *a, the, to, of, and, can* soam quase sem vogal ("â, dhâ, tâ, âv, ân, kân").
- **Palavra desconhecida**: é vocabulário, não escuta. Ensine e mande para o Vocabulário (`📘 Palavra nova`).
- **Ortografia**: ouviu, mas escreveu errado. Corrija em 1 linha. **Não conta como erro de escuta.**

Em cada erro de escuta, explique **por que** soa assim, com a pronúncia aproximada do `pronuncia.md`. Não há ciclo do erro no ditado: a correção é direta.

### Nota, Caderno e Histórico
- **Nota**: cada pergunta vale 1 questão e cada frase do ditado também.
  - Certa ouvindo no máximo **2 vezes** (`vezes_tocada`) e **sem 0.8x** (`usou_lento: false`) → ✅.
  - Certa com mais vezes ou com 0.8x → ✅ `(precisou repetir)`.
  - Erro de ortografia e palavra desconhecida não tiram o ✅.
- **Caderno**: erro de escuta usa a tag `#escuta` e o tópico `escuta`, com as mesmas listas e caixas dos outros (seção 5). `#escuta` não entra no Perfil.
  ```
  - [ ] #escuta #e1 · walked · **escuta** — ❌ ouvi "walk" → ✅ era "walked" (uókt) — 💡 o -ed soa /t/ depois de k (AAAA-MM-DD) · fila
  ```
- **Revisão** de um item `#escuta` (aquecimento, `review`, sessão curta, plano do dia): **ditado de uma frase nova** com o mesmo som. Com **3 ou mais itens abertos** de uma causa no `Perfil de Escuta.md`, escolha frases cheias dessa causa (`gerar` com 1 frase e `tocar`). Pergunte antes de abrir a janela. Se não der (nuvem ou sem fone), pule sem mover a caixa.
- **Histórico**: `escuta (<tópico>, <n> frases, média de <x> repetições, <k>/<n> de 1ª)` (no `ditado`, troque o começo para `ditado`). `<n>` = frases do ditado; `<x>` = média de `vezes_tocada`; `<k>` = frases certas ouvindo **1 vez** e sem 0.8x.

### Material
- No nível atual, indique o **VOA Learning English** (série *Let's Learn English*), porque é falado mais devagar.
- Quando **3 sessões seguidas** de `escuta`/`ditado` no Histórico tiverem `<k>/<n>` de **80% ou mais**, sugira subir para o **BBC 6 Minute English**.
