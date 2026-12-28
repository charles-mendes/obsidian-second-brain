> Modo da skill english-drill; leia só quando for usado. As seções 0, 1, 2, 2c, 3, 3b, 3c, 5, 5b e 6 citadas aqui estão no `SKILL.md` (3 = correção curta, 3b = ciclo do erro, 5 = gravação pelo `caderno.mjs`, 5b = fechamento com `fechar.mjs`, 6 = resumo final).

## 2j. Modo `calcos` (tradução literal do português)

Treina o **Padrão #p8** (calcos do português): a frase sai com a estrutura do português (*bill of water, a shield new, I have 35 years*). É o **treino principal** do #p8; `be-have`, `adverbs` e `diary` ficam como **apoio**. O modo mede se o aluno **pensa em inglês** em vez de traduzir palavra por palavra, e também se ele **não exagera** onde a tradução literal funciona.

**Calco** = estrutura ou expressão do português traduzida palavra por palavra (ordem das palavras, ter x ser/estar, artigo, preposição, verbo escolhido pela tradução, expressão de tempo, sujeito omitido, dupla negação). **Good x well não é calco**: fica em `adverbs` (não use como armadilha; se aparecer na resposta, corrija em 1 linha como erro fora do tópico).

### Estrutura: 10 questões (`calcos 6` aceita outro número; mantenha a proporção)

| Questões | Tipo | Como |
|---|---|---|
| 8 | **Tradução PT → EN** | frase curta em português natural (6 a 10 palavras, 1 verbo na maioria). **5 ou 6 com armadilha** de calco; **2 ou 3 sem armadilha** (a tradução literal funciona) |
| 2 | **Produção livre em inglês** | **sem nenhuma frase em português**: a pergunta ou a cena vem em inglês (`Tell me about your job and your family.`), escolhida para puxar uma estrutura onde o aluno costuma calcar. Resposta de 2 a 3 frases |

- **Ordem**: as produções livres são a **5ª** e a **10ª**. Nunca o mesmo tipo de armadilha em duas questões seguidas.
- **Contraste** (preferência): cada questão sem armadilha é o **par** de uma com armadilha, **mesmo molde, resultado diferente**, separadas por 2 ou mais questões. Exemplos de molde (nunca use a frase igual): *Tenho 35 anos* (be) x *Tenho dois filhos* (have funciona) · *Fui à igreja* (go to church) x *Fui ao mercado* (went to the market funciona) · *Comprei um escudo novo* (adjetivo antes) x *O escudo é novo* (ordem igual) · *a conta de água* (water bill) x *a conta do restaurante* (the bill from the restaurant / the restaurant bill, os dois valem).
- Sem armadilha **não é "mais fácil"**: o erro típico aqui é a **supercorreção** (aplicar a regra do calco onde não precisa).
- **Nível fixo**: ignore a dificuldade adaptativa (subir e descer). Vocabulário que o aluno já tem (`Conhecidas`, A1-A2 e `aulas.md`); palavra que ele não conhece segue a regra `📘 Palavra nova` (seção 3: ensina, tira a questão do total).

### Escolha das frases
1. Rode `caderno.mjs resumo`. Armadilhas saem dos itens **#p8**: **vencidos primeiro** (os de caixa 3 com `precisaProducao: true` vão em tradução ou produção livre), depois os ativos de maior ×N, depois a fila. Leia as linhas `#p8` do `Caderno de Erros.md` para ver o erro real e a forma certa.
2. **Misture ao menos 4 subtipos** por sessão. Os subtipos são **só seus**, nunca aparecem para o aluno antes da resposta:
   - **A. Ordem das palavras**: adjetivo depois do substantivo, tipo da conta (*bill of water*), posse com *of* (*farm of my manager*, *father birthday*).
   - **B. Ter x ser/estar**: idade, fome, sono, medo (*I have 35 years*).
   - **C. Artigo**: omitido com profissão e religião, ou colocado com país, *work*, *church*, *last Sunday* (*I'm developer*, *the Canada*, *to my work*).
   - **D. Verbo escolhido pela tradução**: *saber* → know, *passar tempo* → pass, *colocar na escola* → put, *conhecer um lugar* → know, *foi* (ir x ser), *voltar*.
   - **E. Preposição calcada**: *in last month*, *watch on the channel*, *was a vacation*.
   - **F. Tempo e quantidade**: *hoje cedo*, *hoje à noite*, *muito* (*many money*, *a lot of important*).
   - **G. Sujeito omitido e negação dupla**: *because have to wake up*, *I don't know nothing*.
3. **Frase nova sempre**: reescreva o item do caderno em outra cena (outro sujeito, lugar e objeto; mesmo ponto). Nunca a frase original do erro nem o texto de uma carta de `correcoes.md`. Cena de adulto brasileiro: trabalho remoto, programação, entrevista, família, igreja, comida, viagem (**nunca jogos**).
4. **Nunca use frase do teste mensal.** Antes da 1ª questão, leia o arquivo mais recente de `English/5 - Meus Erros/Testes/` (se a pasta existir) e **não repita nenhuma frase dele**, nem com troca só de nome ou de objeto. Prefira cenas diferentes das do teste.
5. **Não repita** frase já usada nesta sessão nem em sessão de `calcos` anterior que você ainda lembre do Histórico.

### Formato (igual para todas, para não entregar nada)
```
Questão 3/10 · Traduza para o inglês:
Minha irmã é professora de matemática.
```
```
Questão 5/10 · Responda em inglês (2 ou 3 frases):
Tell me about your last vacation.
```
- **Não revele a armadilha nem o subtipo antes da resposta**: nada de mini-resumo da regra, `treina:`, `⚠️`, `🟢` ou qualquer marca que diferencie a questão com armadilha da sem armadilha. Sem aquecimento, sem palavras do dia e sem flashes: as 10 questões já cobrem o caderno.
- `dica` → só pista **neutra e igual para todas as questões**: `Pense em como um nativo diria, não palavra por palavra.` Não diga o subtipo nem se há armadilha.
- **Uma questão por vez**, como no resto da skill.

### Corrigir
- **Aceite qualquer tradução correta e natural**, mesmo diferente da sua (sinônimos, contrações, americano x britânico, *light bill* x *electricity bill*). Mostre a forma mais comum em 1 linha. Correta mas menos natural → ✅ e **naturalidade guardada** (seção 3: tag `p8`, `topico: "naturalidade"`, não conta na nota).
- **Só agora** (depois da resposta) pode nomear o ponto. No acerto: `✅ Correto!` + 1 linha (`💡 Aqui o português engana: ...` na questão com armadilha; `💡 Aqui a tradução palavra por palavra funciona.` na sem armadilha).
- **Erro de calco** → ciclo do erro (3b), **sem mostrar a resposta no passo 1**: diga quantos erros há e uma pista do **lugar** (`Olhe a ordem das palavras no início`). O ciclo completo só vale para erro **repetido** (item do Caderno), no máximo 2 por sessão; os demais, ciclo leve. A ficha vai para `Minhas Regras.md` na seção `## Padrão 8 — Calcos do português`.
- **Supercorreção** (usou a regra do calco onde a tradução literal funciona, ex.: *I'm two children*): vale ❌, 1 linha de explicação e grave como `#novo` (chave 1 a 2 palavras, `topico: "calcos"`, dica `supercorreção: aqui o inglês é igual ao português`).
- **Produção livre**: vale ✅ se **não houver calco** na resposta. Erro de outro padrão (*goes* x *went*, -s) é corrigido em 1 linha e gravado com a tag certa, **sem contar na nota**. Cada calco encontrado vira um erro `#p8`; aponte a pista e peça nova tentativa (passo 1) antes de mostrar o certo.
- Errou o mesmo ponto 2 vezes → explique de outro jeito, comparando com o português (seção 3).

### Gravar (seção 5; um comando só no fim)
- `erro`: `tags: ["p8"]`, `topico: "calcos"` (ou o tópico do item já existente), `chave` igual à do Caderno quando for o **mesmo erro** (mesma palavra-chave e mesma forma certa), `consertado: true` se acertou no passo 1.
- `acerto` de item do caderno testado (incluindo teste de carona), **sempre com `"producao": true`**: toda tradução PT → EN e toda produção livre contam como produção. É isso que permite chegar a `dominado` (ver abaixo).
- `sessao`: `{"t":"sessao","topico":"calcos","acertos":X,"total":10}`. O Histórico mostra `calcos`; o painel conta como sessão de gramática do tópico `calcos`.
- Depois, `fechar.mjs` (5b).

### Quando um erro fecha (regra do `caderno.mjs`, sem mudança)
3 caixas de 1, 3 e 7 dias. **Só item vencido sobe de caixa**, então cada degrau acontece **em dia diferente**; acertar o mesmo item duas vezes no mesmo dia não adianta. Na caixa 3 ele só vira `dominado` com acerto em **produção** (por isso `producao: true` acima). Depois de 30 dias entra na checagem. Nunca mexa nas caixas à mão.

### Fim da sessão
1. **Quadro de contraste** (só se houve par): `mesmo molde, dois resultados`:
   ```
   Tenho 35 anos → I'm 35 (be)      |  Tenho dois filhos → I have two children (have funciona)
   ```
2. Resumo final (seção 6): `📊 Resultado: X/10`, `🌱` algo concreto que ele fez bem (incluindo acertar onde **não** precisava mudar), `🎯 Para treinar:` o subtipo que mais errou (agora pode nomear). `➡️ Próximo passo:` `/english-drill be-have` ou `adverbs` quando o erro for desses (apoio), senão `/english-drill calcos` de novo.
3. Histórico: `calcos`.
