> Modo da skill english-drill; leia só quando for usado. As seções 0, 1, 1b, 2, 2c, 2e, 3, 3b, 3c, 5, 5b e 6 citadas aqui estão no `SKILL.md` (3 = correção curta, 3b = ciclo do erro, 5 = gravação pelo `caderno.mjs`, 5b = fechamento com `fechar.mjs`, 6 = resumo final). As seções 2b, 2d, 2f, 2g, 2h, 7 e 8 são os arquivos `diary`, `conversa`, `texto`, `fala`, `escuta`, `livro` e `decks` desta pasta.

## 2g. Modo `fala` (falar no microfone)

Você **não escuta áudio**. O `scripts/fala.py` grava e transcreve no PC e devolve um **JSON**: é ele que você lê. Só funciona no PC do aluno (precisa de microfone e janela). Na nuvem, avise e ofereça outro modo.

**No app English Hub** (chat no navegador) o programa detecta o app sozinho (variáveis `ENGLISH_HUB_URL`/`ENGLISH_HUB_SEGREDO`) e usa o **microfone do navegador**: o painel de gravação aparece dentro da conversa, no chat, em vez da janela do PC. O comando, o JSON e o fluxo são os mesmos; só troque "janela" por "painel" nos avisos. Sem o app, abre a janela de sempre.

**Limite** (diga 1 vez, na 1ª sessão de `fala` do Histórico): o Whisper mostra se **você foi entendido**, não se o sotaque está perfeito. Ele tende a "adivinhar" palavras, então é mais tolerante que um nativo.

### Como chamar o programa
- Rode com **timeout de 600000 ms**, usando o Python do ambiente da fala e o caminho completo do script (Bash, na raiz do repositório):
  ```bash
  "$LOCALAPPDATA/english-drill/venv/Scripts/python.exe" "$(git rev-parse --show-toplevel)/.claude/skills/english-drill/scripts/fala.py" --esperado "I usually wake up late." 2>/dev/null
  ```
  Sem esse ambiente, tente `python` ou `py`. Se faltar dependência: `pip install -r .claude/skills/english-drill/scripts/requirements.txt`. O texto vai entre **aspas duplas** (por causa de *didn't*).
- Antes de rodar, avise: `🎙️ Vai abrir uma janela. Leia o texto em voz alta e clique em Parar (ou fique uns 3 s em silêncio).`
- Veio `cancelado` ou `erro` → explique em 1 linha e ofereça tentar de novo ou responder digitando. Não conta na nota.

### Fluxo (~15 min)
1. **Leitura** (~3 min): texto curto, **3 a 4 frases** no nível de Fala do `resumo` (sem ele, A1-A2), no estilo da seção 2f, sobre o tópico (o argumento ou o da semana), cheio dos sons difíceis do aluno. Use `--esperado "<texto>" --silencio 4`, para a pausa entre frases não cortar.
2. **Correção da leitura**: para os itens de `comparacao` (palavras que saíram diferentes do esperado), **no máximo 3 pontos por rodada**, os mais importantes primeiro. **`baixa_confianca` sozinha não é erro**: se a palavra saiu como esperada e o Whisper só teve dúvida, não corrija, não conte na nota e não grave no Caderno; peça `Repete essa frase mais uma vez?` (1 vez, sem nota). Só conta se a palavra **também** está em `comparacao`:
   - **o que o Whisper entendeu** x **o que era esperado**;
   - **o som que provavelmente falhou** (lista abaixo e `references/pronuncia.md`);
   - **como falar**, com a pronúncia aproximada: `Ouvi "walk"; era woke (uôuk).`
3. **Repetir** (~2 min): só as frases com erro. Mostre o que melhorou.
4. **Pares mínimos** (~2 min) dos sons que falharam. O PC fala as duas palavras (PowerShell):
   ```powershell
   Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
   $v = $s.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -like 'en-*' } | Select-Object -First 1
   if ($v) { $s.SelectVoice($v.VoiceInfo.Name); $s.Rate = -2; $s.Speak("think. sink.") } else { "SEM VOZ EM INGLÊS" }
   ```
   Sem voz em inglês: explique como instalar (Configurações → Hora e idioma → Fala → Adicionar vozes) e siga sem áudio.
   Depois o aluno fala **uma** palavra do par (`--esperado "think"`): acerto se o Whisper escreveu a palavra pedida. Palavra solta confunde mais o Whisper: se errar, dê uma 2ª tentativa.
5. **Fala livre** (~8 min, o centro da sessão): `Responda em inglês: Tell me about your day.` Rode **sem** `--esperado`, com `--silencio 5` (para dar tempo de pensar). Corrija como no `diary`: primeiro a **gramática** (ciclo do erro, seção 3b, sobre o texto `transcrito`), depois, **só se o aluno pedir**, até **2 pontos de pronúncia** (palavras de `baixa_confianca`, ditas como dúvida, nunca como erro) e o **ritmo** (`palavras_por_minuto` e `pausas`). Se o transcrito parecer estranho, confirme: `Você quis dizer ...?` Com o `foco` de fala ativo (`resumo`), faça **2 a 3 perguntas seguidas** (a pergunta, um acompanhamento, um `Why?`), e a **missão da semana** entra aqui como fala livre.

### Erros típicos de brasileiro (checar primeiro)
- **th**: *think* → *sink / tink* · *three* → *tree*.
- **i curto x longo**: *ship / sheep* · *live / leave* · *it / eat*.
- **-ed final**: *walked* sem o /t/ (sai *walk*), ou com sílaba a mais ("uóquedi").
- **"i" a mais no fim**: *big* → "bigui" · *dog* → "dógui" (o Whisper entende outra palavra ou fica com pouca confiança).
- **h inicial**: *house, happy* (sai mudo ou vira "rr").
- **-s da 3ª pessoa**: *wakes* → *wake* (na leitura é pronúncia; na fala livre, conta como gramática, #p9).

### Nota, Caderno e Histórico
- **Nota**: cada frase da leitura vale 1 questão (✅ sem item em `comparacao`, na **1ª tentativa**; `baixa_confianca` sozinha não tira o ✅). A fala livre vale 1 questão (✅ sem erro de gramática). Os pares mínimos e a repetição não contam.
- **Caderno**: erro de pronúncia usa a tag `#som` e o tópico `pronúncia`, com as mesmas listas e caixas dos outros (seção 5):
  ```
  - [ ] #som · walked · **pronúncia** — ❌ falei "walk" → ✅ walked /wɔkt/ (uókt) — 💡 o -ed soa /t/ depois de k (AAAA-MM-DD) · fila
  ```
  `#som` não é padrão de gramática: não entra no Perfil.
- **Revisão** de um item `#som` (aquecimento, `review`, sessão curta, plano do dia): vira uma **frase para ler em voz alta** pelo `fala.py`. Pergunte antes de abrir a janela. Se não der (nuvem ou o aluno não quer falar), pule o item sem mover a caixa.
- **Histórico**: `fala (<tópico>, <n> frases, <ppm> ppm)`, com as palavras por minuto da **fala livre** (sem ela, as da leitura, escrevendo `ppm leitura`).
