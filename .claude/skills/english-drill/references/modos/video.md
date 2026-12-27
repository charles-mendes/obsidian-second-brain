> Modo da skill english-drill; leia só quando for usado. As seções 3, 5, 5b e 6 citadas aqui estão no `SKILL.md`. Este modo usa o `scripts/escuta.py` (`tocar`, `conferir`, veja `escuta.md`) e o `scripts/video.py`. Só funciona no PC do aluno (som e internet).

## 2i. Modo `video [canal | título | link]` (ditado com vídeos de dev)

O aluno ouve um vídeo do YouTube sobre a vida de dev **frase por frase, na ordem do vídeo**, escreve o que entendeu, diz se entendeu o sentido e, se não, qual palavra não entendeu. A palavra vai para o **Anki** na hora. ~15 min por parte (10 frases).

### Arquivos
- **Lista**: `English/6 - Prática/Vídeos/Lista de Vídeos.md` (níveis 1 a 3, status ⬜/🔄/✅, feita das inscrições do YouTube do aluno em 2026-12-27). Sem argumento: o 1º 🔄, senão o 1º ⬜ do nível mais baixo. Com argumento (canal, parte do título ou link): procure na lista; link ou vídeo fora dela → rode `canal`/`preparar` mesmo assim e acrescente à lista.
- **Anki**: `English/4 - Vocabulário/Anki Vídeos/Videos Dev.apkg` (baralho **Videos Dev**, carta com o **áudio da frase**). O aluno dá dois cliques no `.apkg` para importar; importar de novo **atualiza** sem duplicar.

### Comandos (Bash, Python da fala; `PY` e `S` como no `escuta.md`, com `S=…/scripts/video.py`)
| Comando | Para quê |
|---|---|
| `canal --url <canal> --n 15` | lista os vídeos recentes (JSON: id, minutos, título) |
| `preparar --id <id\|link> --parte N [--frases 10] [--inicio 2:30]` | baixa o áudio, transcreve com o Whisper (1ª vez do vídeo: ~2 min; avise), corta uma pasta de frases **no formato do `escuta.py`**. `--max-palavras N` (padrão **12**, ditado A1-A2) corta as frases longas em pedaços de até N palavras, em vírgulas e pausas; só suba para 16-18 quando 3 partes seguidas tiverem 70% ou mais. `--inicio` pula abertura ou teaser; as partes são contadas **depois** dele, então use sempre o mesmo `--inicio` do vídeo |
| `anki --adicionar -` | grava palavras novas (uma linha de JSON por palavra no stdin) e refaz o `.apkg` |

`preparar` devolve `pasta`; use-a no `escuta.py tocar --pasta … --frase N` e `conferir`. O áudio nunca vai para o Git.
- **Parte nova**: pergunte a parte pela lista (`Parte 2/6`); a 1ª vez de um vídeo, use `--inicio` depois do teaser se a 1ª parte vier com frases soltas fora de contexto.
- Erro do yt-dlp (403, vídeo privado, sem internet): diga em 1 linha e ofereça outro vídeo da lista. **Nunca** tente contornar o bloqueio nem usar cookies do navegador sem o aluno pedir de novo nesta conversa.

### Fluxo
1. **Abertura** (~1 min): `📺 <canal> — <título> · parte N/M · ~X min`. Mostre **só isso**, sem o texto. Pergunte fone (como no `escuta`).
2. **Frase por frase, na ordem** (`n` = 1..10):
   1. **Antes de tocar**, diga quantas palavras a frase tem, para ele não chutar: `🔢 Esta frase tem N palavras.` (`palavras` da frase no `frases.json`; sai da transcrição e pode errar por 1, então é referência, não regra). Só o número, nunca o texto. Rode `tocar` e avise `🎧 Ouça e clique em ✓ Pronto.` Depois: `✍️ Escreva o que você ouviu (ou "?" se não entendeu nada):`.
   2. Rode `conferir` com o que ele escreveu e mostre a diferença como no `escuta.md` (você/era, palavras em **negrito**), **mais** a tradução da frase inteira em 1 linha.
   3. Pergunte: `Você entendeu o sentido? (sim / não: qual palavra?)`.
      - **Sim** → próxima frase.
      - **Não, palavra X** → `📘 Palavra nova`: significado **no contexto da frase**, pronúncia aproximada, 1 exemplo curto (não é frase do vídeo) e grave no Anki (abaixo). Aceite várias palavras. Se ele só pedir a pronúncia, **não** vai para o Anki.
   - Frase que ele **escreveu certa mas diz que não entendeu**: só o sentido falhou → explique o trecho (gíria, phrasal verb) e mande a expressão inteira para o Anki (`oncall`, `take PTO`).
   - Frase escrita **errada mas ele entendeu o sentido**: é erro de escuta (finais, contração, palavras grudadas, palavra fraca). Explique por que soa assim e grave no Caderno como `#escuta` **com a tag de causa** `#e1` a `#e5` (seção "Classificar" do `escuta.md`). No evento do `caderno.mjs`: `"tags":["escuta","e3"]`.
   - **O áudio pode vir com pedaço de outra frase** (fim da anterior ou começo da seguinte, por causa do corte). Se o que ele ouviu bate com um pedaço de fora, diga `✂️ O corte veio sujo` e **não conte** como erro. Frase muito curta (≤ 4 palavras) costuma ser pedaço de uma frase maior: avise antes.
   - **A transcrição é automática** (Whisper) e pode errar. Se a versão dele soar mais certa, diga `🤖 A transcrição pode estar errada aqui`, **não conte** como erro e não grave no Caderno.
   - 0.8x e repetições valem como no `escuta`: certa ouvindo ≤ 2 vezes e sem 0.8x = ✅; senão ✅ `(precisou repetir)`.
   - Cansaço: ofereça parar na frase atual (a parte fica 🔄 com o nº da próxima frase na lista).
3. **Fecho da parte** (~2 min): ouça a parte inteira (`ouvir`, texto na tela dessa vez) e leia as palavras novas. Mostre `🃏 N palavras novas foram para o Anki (baralho Videos Dev)` e, se foi a 1ª vez, `👉 Dê dois cliques em Videos Dev.apkg para importar no Anki`.

### Gravar a palavra no Anki
Uma linha de JSON por palavra (forma base ou a expressão completa), **depois** do ensino. Não cite o conteúdo do vídeo no `description` do comando.
```bash
"$PY" "$S" anki --adicionar - <<'EOF2'
{"palavra":"oncall","traducao":"de plantão (suporte técnico)","frase":"<a frase do vídeo>","video":"<canal> - <título curto>","pasta":"<pasta do preparar>","frase_n":2}
EOF2
```
O comando devolve `adicionadas` (as repetidas são ignoradas). **Não** copie essas palavras para o `Minhas Palavras.md` (o Anki cuida da revisão, como na seção 8b do `decks.md`).

### Nota, Lista e Histórico
- **Nota**: cada frase vale 1 questão (✅/❌ como acima). Palavra desconhecida e transcrição errada não tiram o ✅.
- **Lista**: ao fim, marque na tabela `🔄` (parte feita, anote `parte N/M`) ou `✅` (todas as partes). Edição pontual.
- **Histórico**: `video (<canal>: <título curto>, parte N/M, <n> frases, <k> de 1ª, <p> palavras novas)`. `<k>` = frases certas ouvindo 1 vez e sem 0.8x.
- **Fechamento**: Caderno + Histórico + `fechar.mjs`, como no `escuta.md` (seção 5b). Conta como bloco de **escuta** no plano do dia.

### Material
Comece pelo Nível 1 da lista (fala a ~140 palavras/min). Quando 3 partes seguidas tiverem `<k>/<n>` de 70% ou mais, suba para o Nível 2.
