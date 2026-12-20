// Conteúdo das 14 aulas (um PowerPoint por padrão de erro).
// Explicações em português, exemplos em inglês. Gerado a partir de "Padrões de Erro.md".
// Para regerar os arquivos: node build.js (veja o LEIAME na pasta acima).

module.exports = [
  {
    n: 1, arq: "01 - Volta pro presente no segundo verbo",
    nome: "Volta pro presente no 2º verbo",
    gancho: "Começou no passado e, depois do \"and\", voltou para o presente",
    errado: "Yesterday I paid the bill and leave home.",
    certo: "Yesterday I paid the bill and left home.",
    comp: ["Ontem eu paguei a conta e saí de casa. (a história inteira já é passado)", "Yesterday I paid the bill and left home. (os DOIS verbos vão para o passado)"],
    porque: [
      "A palavra de tempo (yesterday) fica no começo da frase, e o cérebro \"esquece\" dela no meio.",
      "Depois de and, but ou so, a gente começa um verbo novo e escolhe o tempo no automático (presente).",
      "No inglês, o tempo precisa aparecer em CADA verbo da história."
    ],
    regras: [
      { t: "1. Uma palavra de tempo, vários verbos", d: "Yesterday, last week ou ago valem para todos os verbos da frase." },
      { t: "2. And, but, so não reiniciam o tempo", d: "Depois deles, o verbo continua no passado." },
      { t: "3. Conte os verbos", d: "Antes de escrever, conte quantos verbos a frase tem e ponha todos no passado." },
      { t: "4. Revise antes de enviar", d: "Leia de novo procurando só os verbos: algum ficou no presente?" }
    ],
    exemplos: [
      ["Yesterday I woke up and take a shower.", "Yesterday I woke up and took a shower.", "take → took"],
      ["She came home and cook dinner.", "She came home and cooked dinner.", "cook → cooked"],
      ["We went to the mall, but we don't buy anything.", "We went to the mall, but we didn't buy anything.", "don't → didn't"],
      ["He shot me and get my loot.", "He shot me and got my loot.", "get → got"],
      ["I found a blueprint and building a shield.", "I found a blueprint and built a shield.", "building → built"]
    ],
    truque: "Conte os verbos! Frase com 2 verbos = 2 passados. Sublinhe cada verbo antes de escrever.",
    exercicios: [
      ["Last night I ate pizza and watch TV.", "watched"],
      ["My wife cooked lunch and clean the kitchen.", "cleaned"],
      ["We arrived late, but they wait for us.", "waited"],
      ["Yesterday I opened the app and see an error.", "saw"],
      ["She called me and say hello.", "said"],
      ["I paid the bill and leave.", "left"]
    ],
    exTipo: "Corrija o segundo verbo",
    resumo: ["Uma palavra de tempo vale para a frase inteira.", "And, but e so não \"zeram\" o tempo.", "2 verbos na frase = 2 verbos no passado."],
    missao: "Escreva 3 frases sobre ontem com 2 verbos em cada. Depois sublinhe os dois verbos.",
    treinar: "/english-drill story"
  },
  {
    n: 2, arq: "02 - Regulariza verbo irregular com -ed",
    nome: "Regulariza verbo irregular com -ed",
    gancho: "Coloca -ed em verbo que muda de forma sozinho",
    errado: "We payed the bill.",
    certo: "We paid the bill.",
    comp: ["Português: comprar → comprei. A regra serve para quase todos os verbos.", "Inglês: buy → bought. Os verbos mais comuns NÃO seguem a regra do -ed."],
    porque: [
      "A regra do -ed funciona para a maioria dos verbos, e o cérebro aplica em todos.",
      "Isso é natural: crianças americanas também falam \"goed\" e \"buyed\" quando pequenas.",
      "Os verbos mais usados do inglês são justamente os irregulares."
    ],
    regras: [
      { t: "1. Verbo muito comum? Desconfie", d: "Think, pay, buy, go, get, take, say... quase sempre são irregulares." },
      { t: "2. Aprenda por famílias", d: "think/thought, buy/bought · pay/paid, say/said · teach/taught." },
      { t: "3. Alguns não mudam nada", d: "cost, put, cut, hit, let: cost = cost (sem -ed, sem -s)." },
      { t: "4. Na dúvida, procure", d: "Se não sabe o passado, não invente -ed: consulte a lista." }
    ],
    exemplos: [
      ["We payed the bill.", "We paid the bill.", "pay → paid"],
      ["He thinked it was easy.", "He thought it was easy.", "think → thought"],
      ["She teached English at school.", "She taught English at school.", "teach → taught"],
      ["The keyboard costed 200 reais.", "The keyboard cost 200 reais.", "cost → cost"],
      ["I buyed bread yesterday.", "I bought bread yesterday.", "buy → bought"]
    ],
    truque: "-ed é para verbo comum e regular (work → worked). Verbo de uso diário? Pergunte: \"será irregular?\".",
    exercicios: [
      ["Yesterday I ___ (buy) a new phone.", "bought"],
      ["She ___ (say) hello and left.", "said"],
      ["My brother ___ (pay) the rent.", "paid"],
      ["They ___ (think) it was cheap.", "thought"],
      ["The class ___ (cost) 500 reais.", "cost"],
      ["He ___ (teach) me a trick.", "taught"]
    ],
    exTipo: "Escreva o passado do verbo",
    resumo: ["Verbo comum do dia a dia costuma ser irregular.", "Aprenda os irregulares em famílias.", "Cost, put e cut não mudam."],
    missao: "Escolha 5 irregulares por dia (da lista) e escreva 1 frase com cada.",
    treinar: "/english-drill irregular"
  },
  {
    n: 3, arq: "03 - Confunde verbos irregulares parecidos",
    nome: "Confunde verbos irregulares parecidos",
    gancho: "Sabe que é irregular, mas usa o passado de outro verbo",
    errado: "A player thought my loot.",
    certo: "A player took my loot.",
    comp: ["\"Pegar\" em português serve para tudo: pegar o ônibus, pegar a ideia, pegar o presente.", "Em inglês: take (pegar/levar), get (receber/conseguir), catch (apanhar)."],
    porque: [
      "Os passados irregulares são curtos e parecidos: took, thought, taught, got.",
      "Alguns verbos misturam sentidos em português (\"pegar\" pode ser take ou get).",
      "Se você ligar só ao SOM da palavra, é fácil trocar. Ligue ao SENTIDO."
    ],
    regras: [
      { t: "1. Ligue ao sentido", d: "took = pegou/levou · got = recebeu/conseguiu · paid = pagou." },
      { t: "2. thought ≠ taught ≠ took", d: "thought = pensou · taught = ensinou · took = pegou." },
      { t: "3. Volte para o presente", d: "Na dúvida, descubra o verbo base primeiro (take, think, teach) e só depois passe." },
      { t: "4. Treine em pares", d: "Estude os passados parecidos juntos, sempre com um exemplo cada." }
    ],
    exemplos: [
      ["A player thought my loot.", "A player took my loot.", "pegou = took"],
      ["I took a gift from my boss.", "I got a gift from my boss.", "recebi = got"],
      ["My teacher thought us English.", "My teacher taught us English.", "ensinou = taught"],
      ["I got the bill (paguei).", "I paid the bill.", "paguei = paid"],
      ["She took (pensou) it was easy.", "She thought it was easy.", "pensou = thought"]
    ],
    truque: "Faça a pergunta: qual é o VERBO no presente e o que ele significa? Só depois escolha o passado.",
    exercicios: [
      ["My wife ___ English at school. (ensinou)", "taught"],
      ["I ___ the bus to work. (peguei)", "took"],
      ["I ___ it was easy. (pensei)", "thought"],
      ["I ___ a message from my boss. (recebi)", "got"],
      ["We ___ the bill together. (pagamos)", "paid"],
      ["She ___ her bag and left. (pegou)", "took"]
    ],
    exTipo: "Escolha: took · thought · taught · got · paid",
    resumo: ["Passados parecidos: ligue ao sentido, não ao som.", "took = pegou · got = recebeu · paid = pagou.", "thought (pensou) ≠ taught (ensinou)."],
    missao: "Faça 5 cartões: verbo + passado + frase sua com took, thought, taught, got e paid.",
    treinar: "/english-drill irregular"
  },
  {
    n: 4, arq: "04 - Preposição com lugar e movimento",
    nome: "Preposição com lugar e movimento",
    gancho: "Usa at onde o inglês usa to — e põe preposição onde não tem",
    errado: "I went at the office.",
    certo: "I went to the office.",
    comp: ["Português: \"fui no escritório\", \"saí de casa\", \"cheguei em casa\".", "Inglês: went to the office · left home · got home (home não leva preposição)."],
    porque: [
      "O português usa \"em / a / para / de\" de um jeito diferente do inglês.",
      "\"Fui no escritório\" parece \"went at\", mas o inglês pede to.",
      "Home é um caso especial: já traz a ideia de \"para casa\"."
    ],
    regras: [
      { t: "1. Movimento = to", d: "go to the office · come to the party · went to church." },
      { t: "2. Posição = at / in", d: "I'm at work, at church, at home, in the office." },
      { t: "3. Home não leva preposição", d: "go home, leave home, get home (nunca to home)." },
      { t: "4. Leave não leva preposição", d: "I left the restaurant (não left at / from). Get out precisa de of." }
    ],
    exemplos: [
      ["I went at the bank.", "I went to the bank.", "movimento → to"],
      ["He left at house.", "He left home.", "home: sem preposição"],
      ["She went to home.", "She went home.", "home: sem to"],
      ["We went the church.", "We went to church.", "faltou o to"],
      ["I got out at the building.", "I got out of the building.", "get out of"]
    ],
    truque: "Pergunta rápida: estou INDO ou ESTOU lá? Indo = to. Estou lá = at. E home fica sozinho.",
    exercicios: [
      ["I went ___ the supermarket.", "to"],
      ["She goes ___ home at 6.", "(nada) — goes home"],
      ["He is ___ work now.", "at"],
      ["We left ___ the restaurant at 9.", "(nada) — left the restaurant"],
      ["They got out ___ the car.", "of"],
      ["I arrived ___ home at 7.", "(nada) — arrived home"]
    ],
    exTipo: "Complete (ou escreva \"nada\")",
    resumo: ["Indo para um lugar: to.", "Home e leave: sem preposição.", "Estar em um lugar: at ou in."],
    missao: "Descreva seu dia de ontem em 5 frases usando go to, leave home e get home.",
    treinar: "/english-drill prepositions"
  },
  {
    n: 5, arq: "05 - Palavras parecidas",
    nome: "Palavras parecidas",
    gancho: "Troca palavras que soam ou se escrevem quase igual",
    errado: "My wifi cooks very well.",
    certo: "My wife cooks very well.",
    comp: ["Português: \"conta\" e \"construir\" não se parecem em nada.", "Inglês: bill (conta) e build (construir) quase se escrevem igual."],
    porque: [
      "Quando a palavra ainda é nova, o cérebro guarda só o \"formato\" dela.",
      "Aí palavras parecidas (bill/build, wife/wifi, now/new) se misturam.",
      "A solução é aprender as duas JUNTAS, cada uma com um exemplo."
    ],
    regras: [
      { t: "1. Aprenda em par", d: "bill (conta) x build (construir) · wife (esposa) x wifi (internet)." },
      { t: "2. Um exemplo para cada", d: "I paid the bill. / They build houses." },
      { t: "3. Olhe a classe da palavra", d: "Depois de a/the vem coisa (the meeting). Depois de I/we vem ação (we meet)." },
      { t: "4. Leia a frase toda", d: "Pergunte: essa palavra faz sentido aqui? Wifi cozinha? Não — wife." }
    ],
    exemplos: [
      ["I paid the build.", "I paid the bill.", "bill = conta"],
      ["I want the office yesterday.", "I went to the office yesterday.", "want (querer) x went (foi)"],
      ["I can't leave new.", "I can't leave now.", "now = agora, new = novo"],
      ["We meeting every Monday.", "We meet every Monday.", "meet = encontrar, meeting = reunião"],
      ["He is a good play.", "He is a good player.", "player = jogador"]
    ],
    truque: "Dê um \"apelido\" às duas palavras: wife = esposa (ela cozinha) · wifi = internet (não cozinha). A frase tem que fazer sentido.",
    exercicios: [
      ["I have a meeting / meet at 10.", "meeting"],
      ["My wife / wifi is a doctor.", "wife"],
      ["They bill / build houses.", "build"],
      ["He is a good play / player.", "player"],
      ["I leave now / new.", "now"],
      ["Yesterday I want / went to the bank.", "went"]
    ],
    exTipo: "Escolha a palavra certa",
    resumo: ["Estude palavras parecidas em pares.", "Cada uma com sua frase-exemplo.", "A frase precisa fazer sentido."],
    missao: "Monte uma mini-lista com 5 pares parecidos e uma frase para cada palavra.",
    treinar: "/english-drill review"
  },
  {
    n: 6, arq: "06 - She e he para coisas",
    nome: "She e he para coisas",
    gancho: "Chama de ela uma coisa que, em inglês, é it",
    errado: "The meeting began at 10. She was long.",
    certo: "The meeting began at 10. It was long.",
    comp: ["Português: a reunião → ela · o aplicativo → ele (toda coisa tem gênero).", "Inglês: reunião, aplicativo, carro, casa → it (coisa não tem gênero)."],
    porque: [
      "No português, toda coisa é masculina ou feminina: \"a reunião... ela começou\".",
      "O cérebro traduz o gênero junto e usa she ou he.",
      "No inglês, só pessoas (e às vezes bichos de estimação) usam she/he."
    ],
    regras: [
      { t: "1. Coisa = it", d: "The app is good. It has a nice design." },
      { t: "2. Dono de coisa = its", d: "The app has its own login. (Sem apóstrofo!)" },
      { t: "3. Pessoa = he / she", d: "My brother is tall. He plays soccer." },
      { t: "4. Objeto da frase", d: "Também é it: I love it. I bought it. I need it." }
    ],
    exemplos: [
      ["My phone is new. He is black.", "My phone is new. It is black.", "phone = it"],
      ["The class started. She was boring.", "The class started. It was boring.", "class = it"],
      ["The app has she own login.", "The app has its own login.", "its = dono de coisa"],
      ["I bought a car. I love him.", "I bought a car. I love it.", "objeto: it"],
      ["The company is big. She has 500 workers.", "The company is big. It has 500 workers.", "company = it"]
    ],
    truque: "Pergunte: é pessoa? Sim = he/she. Não = it. Ignore o gênero do português!",
    exercicios: [
      ["The movie was long. ___ was boring.", "It"],
      ["My sister is a nurse. ___ works at night.", "She"],
      ["I have a new car. I love ___.", "it"],
      ["The website is slow. ___ has too many ads.", "It"],
      ["My boss is kind. ___ always helps me.", "He / She"],
      ["The dog hurt ___ leg.", "its"]
    ],
    exTipo: "Complete com he, she, it ou its",
    resumo: ["Coisa em inglês é it.", "Dono de coisa: its.", "Só pessoas usam he/she."],
    missao: "Descreva 3 coisas da sua casa (celular, carro, sofá) em 2 frases cada, usando it.",
    treinar: "/english-drill pronouns"
  },
  {
    n: 7, arq: "07 - Artigo e plural com tempo",
    nome: "Artigo e plural com tempo",
    gancho: "Põe the nos dias da semana e s depois de every",
    errado: "I go to church on the Saturday.",
    certo: "I go to church on Saturday.",
    comp: ["Português: \"no sábado\" (em + o) · \"todos os dias\" (plural).", "Inglês: on Saturday (sem the) · every day (singular)."],
    porque: [
      "O português junta em + o = \"no\", e parece que o artigo precisa aparecer.",
      "\"Todos os dias\" está no plural, então o -s vem junto.",
      "No inglês, dia da semana não leva the, e every vem com palavra no singular."
    ],
    regras: [
      { t: "1. Dia da semana: on, sem the", d: "on Monday · on Saturday · on weekends." },
      { t: "2. Every + singular", d: "every day · every week · every night (nunca every days)." },
      { t: "3. Hábito no plural", d: "on Saturdays = todo sábado (aqui o -s é permitido)." },
      { t: "4. Parte do dia", d: "in the morning · in the afternoon · at night." }
    ],
    exemplos: [
      ["I work on the Monday.", "I work on Monday.", "sem the"],
      ["I study every days.", "I study every day.", "every + singular"],
      ["We go out every single days.", "We go out every single day.", "every single day"],
      ["I wake up at the night.", "I wake up at night.", "at night"],
      ["I rest on the afternoon.", "I rest in the afternoon.", "in the afternoon"]
    ],
    truque: "Dia da semana é como um nome próprio: Saturday, assim como Pedro, não pede the.",
    exercicios: [
      ["I go to church on ___ Sunday.", "(nada) — on Sunday"],
      ["I study English every ___ (day/days).", "day"],
      ["We rest ___ Saturdays. (todo sábado)", "on"],
      ["She wakes up early ___ the morning.", "in"],
      ["I sleep late ___ night.", "at"],
      ["They visit us every ___ (week/weeks).", "week"]
    ],
    exTipo: "Complete",
    resumo: ["On + dia da semana, sem the.", "Every + singular.", "On Saturdays = todo sábado."],
    missao: "Escreva sua rotina da semana: 3 frases com on + dia e 2 com every.",
    treinar: "/english-drill articles"
  },
  {
    n: 8, arq: "08 - Calcos do português",
    nome: "Calcos do português",
    gancho: "Traduz palavra por palavra e a frase sai com a cara do português",
    errado: "I have 35 years. / I passed two weeks.",
    certo: "I'm 35. / I spent two weeks.",
    comp: ["Português: tenho 35 anos · passei duas semanas · bill of light.", "Inglês: I'm 35 · I spent two weeks · light (electricity) bill."],
    porque: [
      "É o caminho natural de quem pensa em português e depois traduz.",
      "Cada palavra pode até estar certa, mas a MONTAGEM é do português.",
      "É o erro mais comum do aluno brasileiro: a frase só \"soa estranha\"."
    ],
    regras: [
      { t: "1. Adjetivo antes", d: "a new shield (não a shield new) · a quick shower." },
      { t: "2. Tipo da conta antes", d: "water bill · electricity bill · phone bill." },
      { t: "3. Idade e sensações com be", d: "I'm 35 · I'm hungry · I'm cold (nunca have)." },
      { t: "4. Aprenda blocos prontos", d: "this morning · go to church · spend time · I went to X (não travel in)." }
    ],
    exemplos: [
      ["I have 35 years.", "I'm 35 (years old).", "idade = be"],
      ["I bought a shield new.", "I bought a new shield.", "adjetivo antes"],
      ["I paid the bill of water.", "I paid the water bill.", "tipo antes"],
      ["I passed two weeks in Rio.", "I spent two weeks in Rio.", "passar tempo = spend"],
      ["I returned to the gym.", "I went back to the gym.", "voltar = go back"]
    ],
    truque: "Antes de falar, pergunte: \"como um americano diria isso?\" — e use blocos prontos em vez de traduzir.",
    exercicios: [
      ["Tenho 28 anos.", "I'm 28."],
      ["Paguei a conta de luz.", "I paid the electricity bill."],
      ["Comprei um carro novo.", "I bought a new car."],
      ["Tenho fome.", "I'm hungry."],
      ["Passei o fim de semana em casa.", "I spent the weekend at home."],
      ["Não tenho tempo.", "I don't have time."]
    ],
    exTipo: "Traduza para o inglês",
    resumo: ["Não traduza palavra por palavra.", "Idade e sensações: be.", "Aprenda blocos prontos (spend time, go back)."],
    missao: "Cada dia, descubra 2 frases do português que não se traduzem literalmente e anote o jeito certo.",
    treinar: "/english-drill be-have"
  },
  {
    n: 9, arq: "09 - S da 3a pessoa",
    nome: "-s da 3ª pessoa",
    gancho: "Esquece o -s com he/she/it — ou põe o -s com I",
    errado: "She usually order pizza.",
    certo: "She usually orders pizza.",
    comp: ["Português: eu trabalho · ele trabalha · nós trabalhamos (todas as pessoas mudam).", "Inglês: I work · he works · we work (só he/she/it mudam)."],
    porque: [
      "No português, todos os verbos mudam; no inglês, só a 3ª pessoa muda.",
      "A mudança é só um -s pequeno, fácil de esquecer no meio da frase.",
      "Quando há usually/always entre o sujeito e o verbo, o -s \"se perde\" ainda mais."
    ],
    regras: [
      { t: "1. He / she / it = -s", d: "She works · he drives · it costs · my boss decides." },
      { t: "2. I / you / we / they = sem -s", d: "I work · you work · they work." },
      { t: "3. Don't / doesn't", d: "O -s vai para o auxiliar: she doesn't work (verbo sem -s)." },
      { t: "4. Verbos especiais", d: "go → goes · have → has · study → studies · watch → watches." }
    ],
    exemplos: [
      ["She usually order pizza.", "She usually orders pizza.", "she + -s"],
      ["My boss drive to work.", "My boss drives to work.", "my boss = he/she"],
      ["I usually plays soccer.", "I usually play soccer.", "I: sem -s"],
      ["He have a new car.", "He has a new car.", "have → has"],
      ["My brother go to church.", "My brother goes to church.", "go → goes"]
    ],
    truque: "Troque o sujeito por he/she/it na cabeça: my sister → she → -s. My friends → they → sem -s.",
    exercicios: [
      ["My sister ___ (work) at a bank.", "works"],
      ["He ___ (have) two kids.", "has"],
      ["They ___ (play) soccer on Sundays.", "play"],
      ["The app ___ (cost) 10 dollars.", "costs"],
      ["My wife ___ (go) to church.", "goes"],
      ["I usually ___ (take) the bus.", "take"]
    ],
    exTipo: "Escreva o verbo no presente",
    resumo: ["He/she/it → verbo com -s.", "I/you/we/they → sem -s.", "Go→goes, have→has."],
    missao: "Descreva a rotina de 3 pessoas da família em 2 frases cada, sem esquecer o -s.",
    treinar: "/english-drill present-past"
  },
  {
    n: 10, arq: "10 - Tempo verbal não segue a palavra de tempo",
    nome: "Tempo verbal não segue a palavra de tempo",
    gancho: "Diz \"last Sunday\" e põe o verbo no presente",
    errado: "Last Sunday we goes to church.",
    certo: "Last Sunday we went to church.",
    comp: ["Português: ontem eu fui · normalmente eu vou (a palavra e o verbo combinam).", "Inglês: yesterday I went · usually I go (a palavra de tempo manda no verbo)."],
    porque: [
      "Você escolhe o tempo do verbo \"no automático\", sem olhar para a palavra que já diz qual é.",
      "A palavra de tempo (last Sunday, usually, now) é a dica mais forte da frase.",
      "O erro costuma aparecer em frases com DUAS palavras de tempo diferentes."
    ],
    regras: [
      { t: "1. Procure a palavra de tempo primeiro", d: "Só depois de achar a palavra escreva o verbo." },
      { t: "2. Hábito = presente", d: "usually, always, every day, on Sundays → I go." },
      { t: "3. Terminou = passado", d: "yesterday, last week, ago, in 2020 → I went." },
      { t: "4. Agora = -ing", d: "now, right now, today, this week → I'm going." }
    ],
    exemplos: [
      ["Last Sunday we goes to church.", "Last Sunday we went to church.", "last Sunday → passado"],
      ["Usually he bought bread.", "Usually he buys bread.", "usually → presente"],
      ["Yesterday he brings the cake.", "Yesterday he brought the cake.", "yesterday → passado"],
      ["I'm going to church every Sunday.", "I go to church every Sunday.", "every Sunday → presente"],
      ["Last week she cooks lasagna.", "Last week she cooked lasagna.", "last week → passado"]
    ],
    truque: "Faça uma tabelinha mental: usually = presente · last/yesterday = passado · now = -ing. Cada verbo segue a SUA palavra.",
    exercicios: [
      ["Yesterday I ___ (go) to the gym.", "went"],
      ["She usually ___ (drink) coffee.", "drinks"],
      ["Last week we ___ (visit) my mom.", "visited"],
      ["Right now they ___ (watch) TV.", "are watching"],
      ["On Sundays I ___ (go) to church.", "go"],
      ["Two days ago he ___ (buy) a phone.", "bought"]
    ],
    exTipo: "Escolha o tempo certo",
    resumo: ["A palavra de tempo manda no verbo.", "usually = presente · last = passado · now = -ing.", "Cada verbo segue a sua palavra."],
    missao: "Escreva 3 frases com \"usually ... but yesterday ...\" mudando só a palavra de tempo.",
    treinar: "/english-drill present-past"
  },
  {
    n: 11, arq: "11 - Verbo depois de to, do, did, will na forma base",
    nome: "Verbo depois de to, do, did, will fora da forma base",
    gancho: "Muda o verbo duas vezes na mesma frase",
    errado: "I forgot to paid the rent.",
    certo: "I forgot to pay the rent.",
    comp: ["Português: esqueci de pagar · ela vai trabalhar · não sei.", "Inglês: forgot to pay · did she work? · she doesn't know (só UM verbo muda)."],
    porque: [
      "No inglês, o passado ou o -s aparece uma vez só, no primeiro verbo da frase.",
      "Quando você usa to, do, did, will, can, o segundo verbo já é só a \"ideia\" do verbo.",
      "Por isso o segundo verbo fica na forma base: sem -ed, sem -s, sem -ing."
    ],
    regras: [
      { t: "1. Depois de to → forma base", d: "forgot to pay · want to go · need to buy." },
      { t: "2. Depois de do / does / did → base", d: "Did you pay? Does she work? I didn't go." },
      { t: "3. Depois de modal → base", d: "can pay · will go · must study · should sleep." },
      { t: "4. O passado só uma vez", d: "I forgot (passado) to pay (base)." }
    ],
    exemplos: [
      ["I forgot to paid the bill.", "I forgot to pay the bill.", "to + base"],
      ["Does he lives here?", "Does he live here?", "does + base"],
      ["Where did you found this phone?", "Where did you find this phone?", "did + base"],
      ["She doesn't works on Saturdays.", "She doesn't work on Saturdays.", "doesn't + base"],
      ["I can training with you tonight.", "I can train with you tonight.", "can + base"]
    ],
    truque: "O passado/-s é como um \"carimbo\": só pode ser usado UMA vez por frase, no primeiro verbo. O segundo fica limpinho.",
    exercicios: [
      ["Did you ___ (see) the new movie?", "see"],
      ["He doesn't ___ (like) coffee.", "like"],
      ["I forgot to ___ (call) my mom.", "call"],
      ["She can ___ (speak) English.", "speak"],
      ["We didn't ___ (go) to the party.", "go"],
      ["Does your boss ___ (work) on Saturdays?", "work"]
    ],
    exTipo: "Escreva o verbo na forma certa",
    resumo: ["Depois de to, do, did, does, can, will: verbo na base.", "O passado aparece uma vez só.", "Sem -ed, sem -s, sem -ing no segundo verbo."],
    missao: "Escreva 5 perguntas com Did/Does e responda cada uma (afirmativa e negativa).",
    treinar: "/english-drill do-does-did"
  },
  {
    n: 12, arq: "12 - Nao sabe o passado do irregular",
    nome: "Não sabe o passado do irregular",
    gancho: "Esquece o passado do verbo e chuta outro (ou deixa no presente)",
    errado: "This morning I take a shower and wook up late.",
    certo: "This morning I took a shower and woke up late.",
    comp: ["Português: acordei · tomei · quebrei (cada verbo muda sozinho).", "Inglês: woke · took · broke (também mudam, mas são decoreba)."],
    porque: [
      "É um verbo que você ainda não decorou — e por isso o cérebro \"chuta\".",
      "O chute costuma seguir uma família parecida (take → taught, wake → wook).",
      "Isso mostra que você está usando as regras, e isso é bom sinal."
    ],
    regras: [
      { t: "1. Estude por famílias", d: "take/took, shake/shook · wake/woke, break/broke, speak/spoke." },
      { t: "2. Os 20 mais usados primeiro", d: "go, get, take, make, see, come, know, think, leave, pay..." },
      { t: "3. Ouça o som", d: "woke combina com spoke e broke (som \"ôu\")." },
      { t: "4. Revise todo dia", d: "5 verbos por dia, em frases suas, valem mais que uma lista de 50." }
    ],
    exemplos: [
      ["I take a shower yesterday.", "I took a shower yesterday.", "take → took"],
      ["He wook up early.", "He woke up early.", "wake → woke"],
      ["She breaked the glass.", "She broke the glass.", "break → broke"],
      ["We drived to Curitiba.", "We drove to Curitiba.", "drive → drove"],
      ["They speaked with the manager.", "They spoke with the manager.", "speak → spoke"]
    ],
    truque: "Aprenda em pares que rimam: woke–broke–spoke · took–shook · bought–thought–brought.",
    exercicios: [
      ["Yesterday I ___ (wake) up at 6.", "woke"],
      ["She ___ (take) a quick shower.", "took"],
      ["He ___ (drive) to work.", "drove"],
      ["We ___ (speak) with the teacher.", "spoke"],
      ["They ___ (bring) cake to the party.", "brought"],
      ["I ___ (write) an email to my boss.", "wrote"]
    ],
    exTipo: "Escreva o passado",
    resumo: ["Irregulares se aprendem por famílias.", "5 verbos por dia, em frases suas.", "Errar o chute é normal: o importante é revisar."],
    missao: "Monte um quadro com 3 famílias de irregulares e escreva uma frase com cada verbo.",
    treinar: "/english-drill irregular"
  },
  {
    n: 13, arq: "13 - Monta errado o -ing",
    nome: "Monta errado o -ing",
    gancho: "Esquece o am/is/are, ou esquece o -ing",
    errado: "On Tuesdays I going to my English class.",
    certo: "On Tuesdays I go to my English class.",
    comp: ["Português: estou indo · eu vou (o \"estou\" some na fala do dia a dia).", "Inglês: I am going (as duas peças juntas) · I go (rotina)."],
    porque: [
      "Em português o \"estou\" não parece obrigatório; no inglês ele é.",
      "O -ing e o am/is/are andam SEMPRE juntos, como um par de meias.",
      "Além disso, rotina (every day, on Tuesdays) não usa -ing: usa presente simples."
    ],
    regras: [
      { t: "1. -ing precisa de am/is/are", d: "I am going · she is cooking · they are working." },
      { t: "2. Am/is/are + verbo sem -ing não existe", d: "I'm live ✗ → I live (rotina) ou I'm living (agora)." },
      { t: "3. Pergunta com be", d: "What are you doing? Is she cooking? (não do you cooking)" },
      { t: "4. Rotina = presente simples", d: "every day, on Tuesdays, usually → I go, she works." }
    ],
    exemplos: [
      ["On Tuesdays I going to class.", "On Tuesdays I go to class.", "rotina = presente"],
      ["I'm live in Pinhais.", "I live in Pinhais.", "live = rotina"],
      ["What do you cooking?", "What are you cooking?", "pergunta com are"],
      ["She cooking dinner now.", "She is cooking dinner now.", "faltou is"],
      ["They are work today.", "They are working today.", "faltou -ing"]
    ],
    truque: "-ing e am/is/are são uma dupla: se um aparece, o outro vem junto. Rotina? Nem um nem outro.",
    exercicios: [
      ["Right now I ___ (study) English.", "am studying"],
      ["She usually ___ (cook) on Sundays.", "cooks"],
      ["What ___ you ___ (do) now?", "are ... doing"],
      ["They ___ (watch) TV at the moment.", "are watching"],
      ["I ___ (work) every day.", "work"],
      ["My husband ___ (drive) to work right now.", "is driving"]
    ],
    exTipo: "Presente simples ou -ing?",
    resumo: ["-ing sempre com am/is/are.", "Rotina: presente simples, sem -ing.", "Pergunta com -ing usa be, não do."],
    missao: "Escreva 3 frases sobre o que você faz TODO dia e 3 sobre o que está fazendo AGORA.",
    treinar: "/english-drill continuous"
  },
  {
    n: 14, arq: "14 - There is e there are",
    nome: "There is / there are",
    gancho: "Diz \"existe\" ou \"tem\" com exist, have ou will be",
    errado: "In the internet have a lot of sites.",
    certo: "On the internet there are a lot of sites.",
    comp: ["Português: Tem muita coisa aqui · Vai ter uma festa (sem sujeito).", "Inglês: There are a lot of things here · There will be a party (sempre com there)."],
    porque: [
      "Em português \"tem\" e \"existe\" funcionam sem sujeito.",
      "Em inglês toda frase precisa de sujeito, e o sujeito \"vazio\" é there.",
      "Você usa have (possuir) ou exist, que não são o que o inglês usa para \"haver\"."
    ],
    regras: [
      { t: "1. Um só: there is", d: "There is a good site. There is a bank near here." },
      { t: "2. Vários: there are", d: "There are a lot of sites. There are two kids." },
      { t: "3. Futuro e passado", d: "There will be a party · There was a problem · There were two cars." },
      { t: "4. Have é para quem possui", d: "I have a car (eu tenho). Lugar com coisas = there is/are." }
    ],
    exemplos: [
      ["In this city have many parks.", "In this city there are many parks.", "tem = there are"],
      ["Exist a good site for this.", "There is a good site for this.", "existe = there is"],
      ["Tomorrow will be a party.", "Tomorrow there will be a party.", "vai ter = there will be"],
      ["Has a bank near here?", "Is there a bank near here?", "pergunta: Is there"],
      ["In the room had two people.", "In the room there were two people.", "passado: there were"]
    ],
    truque: "Quer dizer \"tem / há / existe\"? Pense na palavra there + is/are. Quer dizer \"possui\"? Aí sim: have.",
    exercicios: [
      ["Na minha rua tem um banco.", "There is a bank on my street."],
      ["Tem muitas pessoas aqui.", "There are a lot of people here."],
      ["Vai ter uma festa amanhã.", "There will be a party tomorrow."],
      ["Tem um problema?", "Is there a problem?"],
      ["Tinha dois carros na garagem.", "There were two cars in the garage."],
      ["Eu tenho dois filhos.", "I have two kids."]
    ],
    exTipo: "Traduza para o inglês",
    resumo: ["Tem / há / existe = there is (um) ou there are (vários).", "Futuro: there will be · passado: there was/were.", "Have é para posse (eu tenho)."],
    missao: "Descreva seu bairro em 5 frases com there is e there are.",
    treinar: "/english-drill semana there-it"
  }
];
