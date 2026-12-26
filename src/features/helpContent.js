// O CONTEUDO DA AJUDA: o manual rapido, um assunto por funcao.
//
// O English e a lingua de origem: cada frase vive aqui como a chave que o
// motor de traducao conhece. O Portuguese e o Espanhol vivem nos ficheiros de
// locale (core/locales/pt.js e es.js), como todas as outras frases da app -
// nada e traduzido a mao na hora, e nenhum servico e chamado.
//
// A forma de cada assunto e sempre a mesma:
//
//   nome     o que aparece na LISTA de assuntos (a chave de traducao)
//   para     o que a funcao faz e para que serve - o resumo rapido
//   passos   o passo a passo: cada passo e o BOTAO a apertar e o que acontece
//   nota     (opcional) o detalhe que nao cabe num passo
//
// Nao ha arte aqui. O texto e o que o leitor de tela le, e onze assuntos com
// desenhos sao onze desenhos para manter. O unico assunto com arte continua a
// ser o da fotografia (p-howto, em index.html), onde o desenho do botao
// ajuda mais do que a frase.
//
// A lista de assuntos vive em helpList.js: este ficheiro tem o QUE SE DIZ,
// aquele tem o COMO SE CHEGA A TUDO.

import { text, currentLang } from "../core/i18n.js";

/**
 * Traduz uma frase do manual.
 * Em inglês a frase É a chave: pedir a tradução só serviria para ir avisar no
 * consola que a frase não existe em inglês.
 */
export function traduz(frase) {
  if (!frase) return "";
  if (currentLang() === "en") return frase;
  return text(frase);
}

export const ASSUNTOS = [
  {
    id: "remoto",
    nome: "The remote and More",
    para:
      "All controls live on one remote: the arrow pad on the left and a two-row grid of icon-only buttons on the right. Functions that do not fit move to More.",
    passos: [
      {
        acao: "Use the arrow pad.",
        detalhe:
          "The arrows move blocks in Quadrants mode or the probe otherwise; the middle button turns Quadrants on and off. With the camera open, the left arrow starts and stops live processing.",
      },
      {
        acao: "Open More for the missing functions.",
        detalhe:
          "More lists only the functions that did not fit, plus the language and theme when they do not fit. Each button there does the same as on the remote; on a wide screen everything fits and More disappears.",
      },
      {
        acao: "Open and close panels.",
        detalhe:
          "Touching a button opens its full-screen panel and puts the focus inside it. The X or Escape closes it and returns the focus to the opener; in Settings and Help, the X on a section returns to the list.",
      },
      {
        acao: "Use External AI directly.",
        detalhe:
          "The External AI button on the remote, or in More, opens the External AI panel straight away.",
      },
    ],
    nota:
      "The arrow pad, the middle button and Back no longer navigate panels: use touch, Tab and Enter, and the X or Escape to go back.",
  },

  {
    id: "camara",
    nome: "The camera",
    para:
      "The camera opens as a live camera: the video is on the stage and the whole HandSight runs on it, frame by frame. When you close it, the frame on screen becomes a picture, and it is processed again from the start.",
    passos: [
      {
        acao: "Press Camera.",
        detalhe:
          "The live camera opens: the video is on the stage and the tones, the classes and the mask follow what the camera sees. Nothing is recorded and nothing is sent away: the image stays on this device.",
      },
      {
        acao: "Move around, and listen.",
        detalhe:
          "Every frame goes through the same machine as a photo. The tone measures the centre of the frame, and the mask follows what is in front of you.",
      },
      {
        acao: "Press Back, or Camera again, to keep the picture.",
        detalhe:
          "The camera closes and the frame on screen becomes a photo. It goes through the whole process again — filter, segmentation, reading — and the photo stays on the stage, ready for the quadrants.",
      },
      {
        acao: "Press Torch to change the light.",
        detalhe:
          "The torch button floats in the top right corner of the picture, and only appears while the camera is open. It has three states: off, automatic and always on. In automatic, the app turns it on when the scene is dark and turns it off when there is light again.",
      },
    ],
    nota:
      "If there is no camera, or the permission is refused, HandSight says so and the photo options keep working.",
  },

  {
    id: "ao-vivo",
    nome: "Live camera",
    para:
      "The live camera runs the whole HandSight on the video, frame by frame: the tones, the classes and the mask follow what the camera sees. It is for looking around. The picture is what you get when you close it.",
    passos: [
      {
        acao: "The camera opens already processing.",
        detalhe:
          "There is no separate live mode to turn on: pressing Camera opens the live camera, and the processing starts with it.",
      },
      {
        acao: "Press the left arrow to stop the processing.",
        detalhe:
          "The camera stays open and the stage shows the raw camera, without the filter and without the mask. Press it again to start the processing over.",
      },
      {
        acao: "Read the label on the picture.",
        detalhe:
          "It says the rate of the live processing, in frames per second — the number that says whether this machine keeps up.",
      },
      {
        acao: "Read automatically while the camera is open.",
        detalhe:
          "With Column mode on, the automatic reading keeps reading the live frame: the probes descend the strip as the camera sees it, and only the strip of the probes is quantized, so the machine keeps up. In line mode the reading waits for the picture, because the line sweep needs the whole image.",
      },
      {
        acao: "Press Back to close and keep the picture.",
        detalhe:
          "The frame on screen becomes a photo and is processed again from the start: what was measured live is measured again on the photo, at the full size.",
      },
    ],
    nota:
      "The camera closes by itself when the window loses focus, so it is never left on by accident.",
  },

  {
    id: "quadrantes",
    nome: "Quadrants and the probe",
    para:
      "Quadrants split the picture into blocks, and the probe reads the point under your finger. Use the blocks to hear one small detail of a big picture, and the probe to know exactly where you are.",
    passos: [
      {
        acao: "Press Quadrants.",
        detalhe:
          "The grid appears on the picture and the first block is selected.",
      },
      {
        acao: "Press the arrows.",
        detalhe:
          "The selection moves from block to block; the chosen block is enlarged, and the number in the middle of the control says which one it is.",
      },
      {
        acao: "Press and hold on the picture.",
        detalhe:
          "The tone of the point under your finger sounds: level 1, the darkest, plays C, and the scale goes up from there. Drag to slide between levels, release to stop.",
      },
      {
        acao: "With the picture focused, use the arrow keys.",
        detalhe:
          "The probe moves in the direction you see on the screen and plays the same notes. Shift plus an arrow moves one pixel at a time.",
      },
      {
        acao: "Press Escape.",
        detalhe: "The tone stops.",
      },
    ],
  },

  {
    id: "leitura",
    nome: "Automatic reading",
    para:
      "The automatic reading sweeps the picture for you, line by line or column by column, and plays the tones as it goes. It lets you hear a whole picture without touching the screen.",
    passos: [
      {
        acao: "Press Reading on the remote, or in More.",
        detalhe:
          "The automatic reading starts. It reads the selected block, or the whole picture when no block is selected.",
      },
      {
        acao: "Press Reading again to stop it.",
        detalhe: "The Escape key stops it too.",
      },
      {
        acao: "Open Settings, then Reading.",
        detalhe:
          "Column mode divides a centred strip into columns, each one with its own probe, all descending together. Line mode reads row by row, from the top.",
      },
      {
        acao: "Set Probes and Strip width.",
        detalhe:
          "How many columns read at once, and how wide the strip is, measured in quadrants.",
      },
      {
        acao: "Set Speed and Vertical step.",
        detalhe:
          "How fast the probes move, and how much they skip between lines. The estimate under the controls says how long the reading takes.",
      },
      {
        acao: "Turn Class notes on.",
        detalhe:
          "Instead of reading the brightness continuously, each probe plays a short note when the class under it changes. It needs the segmentation mask on.",
      },
      {
        acao: "Read the live camera in column mode.",
        detalhe:
          "With the camera open and Column mode on, the automatic reading reads the live frame: the probes descend the strip as the camera sees it. With Class notes off, only the strip of the probes is quantized, so the camera keeps its rate; with Class notes on, the notes come from the mask and the reading follows the classes.",
      },
    ],
    nota:
      "With Auto advance on, the reading goes from one block to the next by itself; with Repeat on, it starts again. With the live camera open, the reading works in column mode, on the live frame.",
  },

  {
    id: "segmentacao",
    nome: "Segmentation",
    para:
      "The segmentation names what is in the picture - the 150 classes of ADE20K - and draws the mask over it. It is what lets the app say car, person or sky, instead of only a tone.",
    passos: [
      {
        acao: "Press Segmentation on the remote, or in More.",
        detalhe:
          "The mask is computed on this device, by the SegNeXt model. Nothing is downloaded at this moment and nothing leaves the phone.",
      },
      {
        acao: "Wait for the status to say the mask is ready.",
        detalhe:
          "The first run takes a few seconds; the later ones are faster.",
      },
      {
        acao: "Set Opacity.",
        detalhe:
          "How strongly the mask is drawn over the picture. At 0 the mask is still computed and read, but the picture is not covered.",
      },
      {
        acao: "Set Minimum area and Confidence.",
        detalhe:
          "Classes smaller than the chosen area are dropped, and a class whose confidence is below the limit is removed altogether.",
      },
      {
        acao: "Choose the Backbone.",
        detalhe:
          "MSCAN-T is the smallest (17 MB), MSCAN-S the default (53 MB), and B and L the most accurate (106 MB and 187 MB). Changing it analyses the picture again.",
      },
      {
        acao: "Move the probe.",
        detalhe:
          "The class under the probe is spoken, with its confidence, when the voice is on.",
      },
    ],
  },

  {
    id: "quantizacao",
    nome: "Quantization",
    para:
      "The quantization turns the photo into what a simple sensor would see: the image is reduced to a few brightness levels and smoothed. Fewer levels make it simpler to read, but less detailed.",
    passos: [
      {
        acao: "Press Quantization on the remote, or in More.",
        detalhe:
          "Turns the whole processing on or off. With it off, the stage shows the untouched photo.",
      },
      {
        acao: "Open Settings, then Quantization.",
        detalhe: "The same controls, with the values beside them.",
      },
      {
        acao: "Set Levels, from 2 to 12.",
        detalhe:
          "How many brightness levels the image is reduced to. Fewer levels, a more abstract picture and a simpler scale of notes.",
      },
      {
        acao: "Set Kernel, from 1 to 15.",
        detalhe:
          "The size of the smoothing window. Bigger values remove more noise and soften the edges.",
      },
      {
        acao: "Turn Colourise on or off.",
        detalhe:
          "On, every level keeps the real colour of that part of the photo; off, the picture is in shades of grey.",
      },
      {
        acao: "Turn White balance on or off.",
        detalhe:
          "On, the colour cast of the light is measured and most of it is removed, so white surfaces stop looking yellow. The tone reading is not affected.",
      },
    ],
  },

  {
    id: "voz",
    nome: "Voice",
    para:
      "The voice says what the tones only suggest: the block, the brightness level, the class and the colour. The spatial audio moves the tone to the left or the right ear, following the probe.",
    passos: [
      {
        acao: "Press Voice on the remote, or in More.",
        detalhe:
          "Turns all the spoken guidance on or off. The tones keep working.",
      },
      {
        acao: "Open Settings, then Voice.",
        detalhe:
          "Each thing that can be said has its own switch: Quadrants, Colour, Brightness level, Class and Class confidence.",
      },
      {
        acao: "Set Speech speed.",
        detalhe: "From half speed to twice the normal.",
      },
      {
        acao: "Turn Spatial audio on.",
        detalhe:
          "The note follows the probe sideways: what is on the left of the picture sounds on the left. Headphones make it clearest.",
      },
    ],
    nota:
      "When several values change at once, they are spoken in this order: block, brightness level, class, confidence, colour.",
  },

  {
    id: "treino",
    nome: "Training",
    para:
      "The training mode replaces the photo with flat geometric shapes, so you can practise hearing tones, blocks and classes without needing a picture. The mask is simulated: the app knows what is under the probe.",
    passos: [
      {
        acao: "Press Training on the remote, or in More.",
        detalhe:
          "The stage shows a picture made of shapes, and the mask is simulated.",
      },
      {
        acao: "Press the right arrow.",
        detalhe: "The next picture of the level.",
      },
      {
        acao: "Press the left arrow.",
        detalhe: "The previous picture.",
      },
      {
        acao: "Press the up arrow.",
        detalhe:
          "A harder level: more shapes and more tone levels. The down arrow goes back to an easier one.",
      },
      {
        acao: "Read the three counters.",
        detalhe:
          "Level, picture number, and how many tone levels the exercise uses: 3 for Beginner, 5 for Intermediate, 8 for Advanced.",
      },
      {
        acao: "Keep using everything else.",
        detalhe:
          "The automatic reading sweeps the shapes, and the tones carry the brightness of each point.",
      },
    ],
    nota:
      "While the training is on, quadrants are off and the levels are forced to 3, 5 or 8. When you leave, your settings come back.",
  },

  {
    id: "ia",
    nome: "AI review",
    para:
      "The AI review sends a reduced copy of the picture to an AI service that you configure, and gets a description and a list of regions back. Everything else in HandSight works without it, and without any network.",
    passos: [
      {
        acao: "Press External AI on the remote, or open Settings, then External AI.",
        detalhe:
          "The panel with the endpoint, the key, the model and the button.",
      },
      {
        acao: "Fill in the endpoint and the key.",
        detalhe:
          "An OpenAI-compatible address, with https. The key stays in this browser tab and is forgotten when you close it.",
      },
      {
        acao: "Fill in the model name.",
        detalhe:
          "A model that can read images. Advanced takes extra JSON for the request.",
      },
      {
        acao: "Press Analyse image.",
        detalhe:
          "The picture is reduced to 768 px on the long side and sent to that service. The description is spoken as soon as it arrives.",
      },
      {
        acao: "Turn Show mask on or off.",
        detalhe:
          "The regions the AI found are drawn over the picture, apart from the local mask.",
      },
    ],
    nota:
      "This is the only part of HandSight that sends the picture anywhere. Without an endpoint and a key, nothing leaves the device.",
  },

  {
    id: "offline",
    nome: "Install and offline",
    para:
      "HandSight can be installed like an app and works with no network at all. The models come with it, so the segmentation works on a train, in the countryside, or with the data off.",
    passos: [
      {
        acao: "Install it from the browser.",
        detalhe:
          "Use the install option of Chrome: the menu, then Add to Home screen or Install app.",
      },
      {
        acao: "Open it from the home screen.",
        detalhe:
          "It then opens full screen, without the browser bars.",
      },
      {
        acao: "Let the models be saved.",
        detalhe:
          "MSCAN-T (17 MB) and MSCAN-S (53 MB) are saved when the app is installed; the bigger ones are saved the first time you choose them. If a download is interrupted, the app continues it.",
      },
      {
        acao: "Keep working offline.",
        detalhe:
          "The photo, the tones, the mask and the training never leave the device. Only the AI review uses the network.",
      },
    ],
    nota:
      "The app checks for a new version by itself, and reloads once when it finds one.",
  },
];

// ---- A folha do assunto ----

function elemento(tag, classe, conteudo) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (conteudo) el.textContent = conteudo;
  return el;
}

/**
 * Desenha o assunto escolhido na folha da Ajuda.
 * O texto e traduzido com `text()`: e o mesmo caminho que a lista usa, e o
 * que garante que trocar de lingua troca o manual todo.
 */
export function desenhaTopico(id) {
  const assunto = ASSUNTOS.find((a) => a.id === id);
  const corpo = document.getElementById("helpTopicBody");
  const titulo = document.getElementById("p-help-topic-t");
  if (!assunto || !corpo) return false;

  titulo.textContent = traduz(assunto.nome);
  corpo.replaceChildren();
  // O foco pode entrar aqui: quem usa leitor de ecra precisa de ouvir o
  // resumo e o passo a passo, e nao ficar no botao da lista que ja ficou
  // escondido.
  corpo.setAttribute("tabindex", "-1");

  // O resumo: o que a funcao faz, e para que serve.
  corpo.append(elemento("p", "sheet-note help-resumo", traduz(assunto.para)));

  // O passo a passo: o botao a apertar, e o que acontece a seguir.
  corpo.append(elemento("h3", "help-subtitulo", traduz("Step by step")));
  const lista = elemento("ol", "help-passos");
  for (const passo of assunto.passos) {
    const li = elemento("li", "help-passo");
    li.append(elemento("b", null, traduz(passo.acao)));
    if (passo.detalhe) {
      li.append(document.createTextNode(" "));
      li.append(elemento("span", null, traduz(passo.detalhe)));
    }
    lista.append(li);
  }
  corpo.append(lista);

  if (assunto.nota) {
    corpo.append(elemento("p", "sheet-note help-nota", traduz(assunto.nota)));
  }
  return true;
}
