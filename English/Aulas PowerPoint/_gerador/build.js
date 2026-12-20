// Gera os 14 PowerPoints. Uso (a partir desta pasta): node build.js
// Precisa do pacote pptxgenjs (npm install pptxgenjs). Edite dados.js para mudar o conteúdo.
const path = require("path");
const pptxgen = require("pptxgenjs");
const aulas = require("./dados.js");

const OUT = path.resolve(__dirname, "..");
const C = {
  board: "1E3B33", boardDark: "152A24", chalk: "F4F1E8", paper: "FFFFFF", soft: "EEF3F0",
  amber: "F2B134", red: "C8442F", redSoft: "FBE9E5", green: "2E8B57", greenSoft: "E3F3EA",
  ink: "1F2A27", muted: "5A6A64"
};
const HEAD = "Cambria", BODY = "Calibri";

function numero(n) { return String(n).padStart(2, "0"); }

function rodape(slide, dark) {
  slide.addText("Inglês em casa · padrões de erro", {
    x: 0.6, y: 7.0, w: 6, h: 0.3, fontFace: BODY, fontSize: 11, color: dark ? "A9BDB5" : C.muted, margin: 0, isTextBox: true
  });
}

function titulo(slide, texto, dark) {
  slide.addText(texto, {
    x: 0.6, y: 0.4, w: 12.1, h: 0.9, fontFace: HEAD, fontSize: 36, bold: true,
    color: dark ? C.chalk : C.board, margin: 0, valign: "middle", isTextBox: true
  });
}

function build(a) {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.title = `Aula ${numero(a.n)} — ${a.nome}`;
  pres.author = "Aula de inglês em casa";
  pres.theme = { headFontFace: HEAD, bodyFontFace: BODY };

  // 1. Capa
  let s = pres.addSlide();
  s.background = { color: C.board };
  s.addShape(pres.ShapeType.ellipse, { x: 0.8, y: 1.0, w: 1.9, h: 1.9, fill: { color: C.amber }, line: { color: C.amber } });
  s.addText(numero(a.n), { x: 0.8, y: 1.0, w: 1.9, h: 1.9, align: "center", valign: "middle", fontFace: HEAD, fontSize: 60, bold: true, color: C.boardDark, margin: 0, isTextBox: true });
  s.addText("AULA", { x: 3.1, y: 1.0, w: 6, h: 0.5, fontFace: BODY, fontSize: 18, bold: true, color: C.amber, charSpacing: 6, margin: 0, isTextBox: true });
  s.addText(a.nome, { x: 3.1, y: 1.5, w: 9.4, h: 1.7, fontFace: HEAD, fontSize: 44, bold: true, color: C.chalk, valign: "top", margin: 0, isTextBox: true });
  s.addText(a.gancho, { x: 0.8, y: 4.0, w: 11.7, h: 1.0, fontFace: BODY, fontSize: 24, italic: true, color: "CFE0D8", valign: "top", margin: 0, isTextBox: true });
  s.addText(`Padrão ${a.n} de 14 · Aula para estudar e ensinar`, { x: 0.8, y: 6.3, w: 10, h: 0.4, fontFace: BODY, fontSize: 16, color: "A9BDB5", margin: 0, isTextBox: true });
  s.addNotes(`PROFESSOR: Abra a aula com calma. Diga: "Hoje vamos ver um erro muito comum de quem fala português e aprende inglês: ${a.gancho.toLowerCase()}." Avise que errar faz parte e que a aula tem 4 partes: ver o erro, entender o motivo, aprender a regra e praticar. Tempo total sugerido: 20 a 25 minutos.`);

  // 2. O erro
  s = pres.addSlide();
  s.background = { color: C.paper };
  titulo(s, "O erro de hoje");
  s.addShape(pres.ShapeType.roundRect, { x: 0.6, y: 1.6, w: 5.9, h: 3.0, rectRadius: 0.15, fill: { color: C.redSoft }, line: { color: C.red, width: 1.5 } });
  s.addText("✗  ERRADO", { x: 0.9, y: 1.8, w: 5.3, h: 0.5, fontFace: BODY, fontSize: 18, bold: true, color: C.red, margin: 0, isTextBox: true });
  s.addText(a.errado, { x: 0.9, y: 2.4, w: 5.3, h: 2.0, fontFace: HEAD, fontSize: 28, color: C.ink, valign: "top", margin: 0, isTextBox: true });
  s.addShape(pres.ShapeType.roundRect, { x: 6.83, y: 1.6, w: 5.9, h: 3.0, rectRadius: 0.15, fill: { color: C.greenSoft }, line: { color: C.green, width: 1.5 } });
  s.addText("✓  CERTO", { x: 7.13, y: 1.8, w: 5.3, h: 0.5, fontFace: BODY, fontSize: 18, bold: true, color: C.green, margin: 0, isTextBox: true });
  s.addText(a.certo, { x: 7.13, y: 2.4, w: 5.3, h: 2.0, fontFace: HEAD, fontSize: 28, color: C.ink, valign: "top", margin: 0, isTextBox: true });
  s.addText("Pergunta para a aluna: o que mudou entre as duas frases?", { x: 0.6, y: 5.2, w: 12.1, h: 0.8, fontFace: BODY, fontSize: 24, bold: true, color: C.board, margin: 0, isTextBox: true });
  s.addText("Tente achar a diferença antes de ver a explicação.", { x: 0.6, y: 5.9, w: 12.1, h: 0.5, fontFace: BODY, fontSize: 18, color: C.muted, margin: 0, isTextBox: true });
  rodape(s); s.slideNumber = { x: 12.2, y: 6.95, fontFace: BODY, fontSize: 12, color: C.muted };
  s.addNotes(`PROFESSOR: Mostre só a frase errada primeiro (cubra a certa com a mão). Pergunte: "O que você acha que está estranho?". Deixe pensar uns 20 segundos. Depois mostre a certa e peça que ela diga qual foi a diferença.\n\nErrado: ${a.errado}\nCerto: ${a.certo}`);

  // 3. Por que acontece
  s = pres.addSlide();
  s.background = { color: C.paper };
  titulo(s, "Por que isso acontece?");
  const bullets = a.porque.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < a.porque.length - 1, paraSpaceAfter: 12 } }));
  s.addText(bullets, { x: 0.6, y: 1.6, w: 7.2, h: 4.9, fontFace: BODY, fontSize: 20, color: C.ink, valign: "top", margin: 0, isTextBox: true });
  s.addShape(pres.ShapeType.roundRect, { x: 8.2, y: 1.6, w: 4.55, h: 4.9, rectRadius: 0.15, fill: { color: C.soft }, line: { color: C.soft } });
  s.addText("Em português", { x: 8.45, y: 1.8, w: 4.1, h: 0.4, fontFace: BODY, fontSize: 16, bold: true, color: C.muted, margin: 0, isTextBox: true });
  s.addText(a.comp[0], { x: 8.45, y: 2.25, w: 4.1, h: 1.9, fontFace: BODY, fontSize: 17, color: C.ink, valign: "top", margin: 0, isTextBox: true });
  s.addText("Em inglês", { x: 8.45, y: 4.2, w: 4.1, h: 0.4, fontFace: BODY, fontSize: 16, bold: true, color: C.green, margin: 0, isTextBox: true });
  s.addText(a.comp[1], { x: 8.45, y: 4.65, w: 4.1, h: 1.7, fontFace: BODY, fontSize: 17, color: C.ink, valign: "top", margin: 0, isTextBox: true });
  rodape(s); s.slideNumber = { x: 12.2, y: 6.95, fontFace: BODY, fontSize: 12, color: C.muted };
  s.addNotes("PROFESSOR: Reforce que o erro tem explicação lógica e não é falta de capacidade. Todo brasileiro comete esse erro porque o português funciona diferente. Compare as duas colunas da direita em voz alta. Pergunte: \"Isso faz sentido para você?\"");

  // 4. A regra
  s = pres.addSlide();
  s.background = { color: C.paper };
  titulo(s, "A regra, passo a passo");
  const pos = [[0.6, 1.5], [6.83, 1.5], [0.6, 4.2], [6.83, 4.2]];
  a.regras.forEach((r, i) => {
    const [x, y] = pos[i];
    s.addShape(pres.ShapeType.roundRect, { x, y, w: 5.9, h: 2.5, rectRadius: 0.12, fill: { color: C.soft }, line: { color: C.soft } });
    s.addText(r.t, { x: x + 0.3, y: y + 0.2, w: 5.3, h: 0.6, fontFace: HEAD, fontSize: 20, bold: true, color: C.board, margin: 0, valign: "top", isTextBox: true });
    s.addText(r.d, { x: x + 0.3, y: y + 0.9, w: 5.3, h: 1.4, fontFace: BODY, fontSize: 18, color: C.ink, margin: 0, valign: "top", isTextBox: true });
  });
  rodape(s); s.slideNumber = { x: 12.2, y: 6.95, fontFace: BODY, fontSize: 12, color: C.muted };
  s.addNotes("PROFESSOR: Explique uma regra por vez, com calma, e peça que ela repita com as próprias palavras. Escreva um exemplo no caderno para cada regra. Se ela se perder, volte ao exemplo do slide 2.");

  // 5. Exemplos
  s = pres.addSlide();
  s.background = { color: C.paper };
  titulo(s, "Mais exemplos");
  const head = (t, color) => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color }, fontFace: BODY, fontSize: 16 } });
  const linhas = [[head("✗ Errado", C.red), head("✓ Certo", C.green), head("Dica", C.board)]];
  a.exemplos.forEach(e => {
    linhas.push([
      { text: e[0], options: { fontFace: BODY, fontSize: 16, color: C.ink, fill: { color: C.redSoft } } },
      { text: e[1], options: { fontFace: BODY, fontSize: 16, bold: true, color: C.ink, fill: { color: C.greenSoft } } },
      { text: e[2], options: { fontFace: BODY, fontSize: 15, italic: true, color: C.muted, fill: { color: C.soft } } }
    ]);
  });
  s.addTable(linhas, { x: 0.6, y: 1.5, w: 12.1, colW: [4.6, 4.6, 2.9], rowH: [0.5, 0.85, 0.85, 0.85, 0.85, 0.85], border: { type: "solid", color: "FFFFFF", pt: 2 }, valign: "middle", margin: [0.05, 0.15, 0.05, 0.15] });
  rodape(s); s.slideNumber = { x: 12.2, y: 6.95, fontFace: BODY, fontSize: 12, color: C.muted };
  s.addNotes("PROFESSOR: Leia a frase errada em voz alta e peça que ela diga a certa antes de mostrar. Se ela acertar, elogie. Se errar, aponte onde está o problema com a dica da última coluna, sem dar a resposta de uma vez.");

  // 6. Truque
  s = pres.addSlide();
  s.background = { color: C.board };
  s.addText("O TRUQUE DO PROFESSOR", { x: 0.8, y: 1.2, w: 11, h: 0.5, fontFace: BODY, fontSize: 18, bold: true, color: C.amber, charSpacing: 4, margin: 0, isTextBox: true });
  s.addText(a.truque, { x: 0.8, y: 2.0, w: 11.7, h: 3.2, fontFace: HEAD, fontSize: 34, color: C.chalk, valign: "top", margin: 0, isTextBox: true });
  s.addText(`Exemplo para guardar:  ${a.certo}`, { x: 0.8, y: 5.6, w: 11.7, h: 0.9, fontFace: BODY, fontSize: 20, italic: true, color: "CFE0D8", valign: "top", margin: 0, isTextBox: true });
  rodape(s, true); s.slideNumber = { x: 12.2, y: 6.95, fontFace: BODY, fontSize: 12, color: "A9BDB5" };
  s.addNotes("PROFESSOR: Esse é o hábito que resolve o erro no dia a dia. Peça que ela repita o truque em voz alta e que invente uma frase usando o exemplo. Incentive-a a lembrar do truque ANTES de falar ou escrever.");

  // 7. Praticar
  s = pres.addSlide();
  s.background = { color: C.paper };
  titulo(s, "Vamos praticar");
  s.addText(a.exTipo, { x: 0.6, y: 1.4, w: 12.1, h: 0.5, fontFace: BODY, fontSize: 20, italic: true, color: C.muted, margin: 0, isTextBox: true });
  const itens = a.exercicios.map((e, i) => ({ text: `${i + 1}.  ${e[0]}`, options: { breakLine: i < a.exercicios.length - 1, paraSpaceAfter: 10 } }));
  s.addText(itens, { x: 0.6, y: 2.1, w: 12.1, h: 4.5, fontFace: BODY, fontSize: 26, color: C.ink, valign: "top", margin: 0, isTextBox: true });
  rodape(s); s.slideNumber = { x: 12.2, y: 6.95, fontFace: BODY, fontSize: 12, color: C.muted };
  s.addNotes("PROFESSOR: Uma questão por vez. Peça que ela responda em voz alta ou escreva no caderno ANTES de passar para a próxima. Se errar, pergunte \"o que você olhou primeiro na frase?\" e use o truque. Só mostre o slide de respostas no fim.");

  // 8. Respostas
  s = pres.addSlide();
  s.background = { color: C.paper };
  titulo(s, "Respostas");
  const rl = [[head("Questão", C.board), head("Resposta", C.green)]];
  a.exercicios.forEach((e, i) => rl.push([
    { text: `${i + 1}.  ${e[0]}`, options: { fontFace: BODY, fontSize: 18, color: C.ink, fill: { color: C.soft } } },
    { text: e[1], options: { fontFace: BODY, fontSize: 18, bold: true, color: C.ink, fill: { color: C.greenSoft } } }
  ]));
  s.addTable(rl, { x: 0.6, y: 1.5, w: 12.1, colW: [7.1, 5.0], rowH: [0.5, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7], border: { type: "solid", color: "FFFFFF", pt: 2 }, valign: "middle", margin: [0.05, 0.15, 0.05, 0.15] });
  rodape(s); s.slideNumber = { x: 12.2, y: 6.95, fontFace: BODY, fontSize: 12, color: C.muted };
  s.addNotes("PROFESSOR: Confira com ela, uma por uma. Para cada erro, peça que ela explique por que a resposta é essa. Anote os erros dela: é o que vai para a revisão de amanhã. Mais de 4 acertos em 6 = pode seguir para o próximo padrão.");

  // 9. Resumo
  s = pres.addSlide();
  s.background = { color: C.board };
  s.addText("RESUMO", { x: 0.8, y: 0.7, w: 8, h: 0.5, fontFace: BODY, fontSize: 18, bold: true, color: C.amber, charSpacing: 4, margin: 0, isTextBox: true });
  const rs = a.resumo.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < a.resumo.length - 1, paraSpaceAfter: 14 } }));
  s.addText(rs, { x: 0.8, y: 1.4, w: 6.6, h: 4.4, fontFace: BODY, fontSize: 24, color: C.chalk, valign: "top", margin: 0, isTextBox: true });
  s.addShape(pres.ShapeType.roundRect, { x: 7.9, y: 1.4, w: 4.8, h: 4.4, rectRadius: 0.15, fill: { color: C.amber }, line: { color: C.amber } });
  s.addText("MISSÃO DA SEMANA", { x: 8.2, y: 1.65, w: 4.2, h: 0.45, fontFace: BODY, fontSize: 16, bold: true, color: C.boardDark, charSpacing: 2, margin: 0, isTextBox: true });
  s.addText(a.missao, { x: 8.2, y: 2.25, w: 4.2, h: 3.3, fontFace: BODY, fontSize: 20, color: C.boardDark, valign: "top", margin: 0, isTextBox: true });
  s.addText(`Para treinar no computador:  ${a.treinar}`, { x: 0.8, y: 6.2, w: 11.9, h: 0.5, fontFace: BODY, fontSize: 16, color: "CFE0D8", margin: 0, isTextBox: true });
  s.slideNumber = { x: 12.2, y: 6.95, fontFace: BODY, fontSize: 12, color: "A9BDB5" };
  s.addNotes("PROFESSOR: Peça que ela diga, sem olhar, os 3 pontos do resumo. Combine a missão da semana e marque quando vão conferir (por exemplo, na próxima aula). Elogie o esforço: errar e corrigir é como se aprende.");

  const arquivo = path.join(OUT, `${a.arq}.pptx`);
  return pres.writeFile({ fileName: arquivo }).then(() => arquivo);
}

(async () => {
  for (const a of aulas) {
    const f = await build(a);
    console.log("ok", path.basename(f));
  }
})();
