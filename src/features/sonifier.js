// Tone and audio guidance for panel B: pointer, touch, keyboard and sweep.

import {
  frame,
  framePointToDisplay,
  displayPointToFrame,
} from "../core/frame.js";
import {
  fCanvas,
  hasImage,
  showStatus,
  getFilteredImageData,
  getImageRect,
  getCrop,
  isLiveFxOn,
} from "../core/pipeline.js";
import {
  ensureAudio,
  warmAudio,
  playLevel,
  ensurePoly,
  setPolyVoice,
  playPolyNote,
  resumePolyVoice,
  stopPolyVoice,
  fadePoly,
  fadeOut,
  noteForLevel,
  setPan,
  isSounding,
  audioWaking,
  setToneVolume,
  getToneVolume,
} from "../core/audio.js";
import {
  speak,
  speechSupported,
  stopSpeech,
  getVoiceVolume,
  setVoiceVolume,
} from "../core/speech.js";
import { basicColourName } from "../core/colourNames.js";
import { getMaskSource } from "./deeplab.js";
import {
  t,
  translateColour,
  translateClass,
  speechLang,
  formatNumber,
} from "../core/i18n.js";
import { getSegmentationAt } from "./deeplab.js";
import { isQuadrantMode, moveSelection } from "./grid.js";

const MIN_NOTE_MS = 150;
// Order the values are spoken in when several change in the same probe. The
// direction comes first - it is what the person asked for, and the value that
// follows is its answer ("Baixo. Azul."). The class and its confidence come
// before the color, which changes constantly and is only worth saying after
// the more useful information.
const VOICE_CHANNELS = [
  "direction",
  "quadrant",
  "level",
  "className",
  "confidence",
  "color",
];

// A espera antes de falar a direção.
//
// A app fala ATRÁS do leitor de tela: o leitor de tela diz o nome do botão
// quando o foco chega a ele, e a app acrescenta o que o toque fez. São as
// mesmas 700 ms que a fala dos controlos usa (controlSpeech.js), pelo mesmo
// motivo: as duas vozes não se atropelam.
//
// A espera é do CONJUNTO: a direção e o valor novo do ponto saem na mesma
// frase, depois do leitor. A direção não é uma frase à parte - uma frase
// cortada no meio, ou um valor dito antes da direção que o causou, são dois
// ruídos em vez de uma frase.
const ESPERA_DIRECAO_MS = 700;

// Channels whose change is worth interrupting the sentence in progress for:
// the block being read and the detected class. Brightness and color change
// constantly, so they keep waiting instead of cutting every word.
const PRIORITY_CHANNELS = ["quadrant", "className"];

let stage;
let hint;
let badge;
let dot;
// The extra dots of the column mode, one per column.
let dots = [];
let colorSwatch;
let colorName;
let levelsEl;
let autoEl;
let scanColumnEl;
let colourSwitch;
let voiceQuadrants;
let voiceColor;
let voiceLevel;
let voiceClass;
let voiceConfidence;
let voiceGuidance;
let voiceControlStates;
let voiceRateEl;
let voiceRateVal;
let spatialEl;
let classNotesEl;
let noteLengthEl;
let volumeEl;
let volumeVal;
let voiceVolumeEl;
let voiceVolumeVal;

let pointerDown = false;
let pointerId = null;
// O dedo sobre a imagem, com a leitura ligada ou desligada.
//
// A leitura automática cala a sonda do centro, mas o dedo continua lá: quem
// a desliga logo a seguir tem de ouvir a sonda outra vez, sem levantar o
// dedo e tornar a carregar. Por isso o estado do dedo é guardado à parte:
// `pointerDown` diz se a sonda está a responder ao dedo, e estes dois dizem
// se o dedo ainda está premido.
let fingerDown = false;
let fingerId = null;
// Onde o dedo está no ecrã. A câmara usa sempre o centro, mas numa
// fotografia o ponto é o sítio onde o dedo tocou - e é esse que a sonda tem
// de voltar a ler quando a leitura se desliga.
let fingerClient = null;
let keyHeld = false;
let probe = { x: 0, y: 0 };
let lastMoveAt = 0;
let pendingPoint = null;
let moveTimer = null;
let soundingSince = 0;
let releaseTimer = null;
let lastLevel = 0;
let speechActive = false;
let speechSession = 0;
let speechRate = 2;
let forceNextConfidence = false;
// A fila da leitura automática: os avisos do varrimento ("A ler de novo.", o
// fim, o arranque) saem pela MESMA voz das classes, uma frase de cada vez, em
// vez de uma segunda voz por cima delas.
let filaLeitura = [];
// A frase que está a ser dita agora (para não a repetir em dobro) e o seu
// tipo. O tipo decide o que uma classe nova pode cortar: avisos da leitura e
// frases dos controlos nunca são interrompidos; na leitura automática uma
// classe também espera que a classe anterior acabe, para não sair cortada a
// meio. Fora disso a classe continua a cortar o valor que estiver a soar.
let falaAtual = "";
let falaTipo = "";
let callbacksOciosos = [];
// The class notes: the class under each probe of the column mode, the one
// that was last heard, and the one that is being confirmed. A class has to
// be seen twice in a row before it counts: at the edge of a class the
// reading alternates, and a note on every alternation would be a buzz.
let columnClasses = [];
let columnPending = [];
// O que cada voz está a fazer: "note" (nota de classe), "fallback" (brilho
// contínuo porque ainda não há classe) ou "continuous" (notas de classe
// desligadas). Guarda a transição para calar ou retomar a voz certa.
let columnModes = [];
const lastAnnounced = emptyVoiceState();
const pendingAnnouncements = emptyVoiceState();

function isAutoReading() {
  return !!autoEl && autoEl.checked;
}

// Leitura automática no modo coluna: as sondas descem juntas e a voz diz só
// a classe do centro. Cor, nível e confiança mudam depressa demais e só
// cortavam a fala das classes e tapavam as notas das sondas.
function autoColumnReading() {
  return isAutoReading() && !!scanColumnEl?.checked;
}

function emptyVoiceState() {
  return Object.fromEntries(VOICE_CHANNELS.map((channel) => [channel, null]));
}

function voiceChannelEnabled(channel) {
  if (!voiceGuidance?.checked) return false;
  // A direção da sonda é uma fala da app como as outras: passa pelo interruptor
  // mestre e pelo das falas dos controlos ("Dizer estados dos controles").
  if (channel === "direction") return !!voiceControlStates?.checked;
  if (channel === "quadrant") return !!voiceQuadrants?.checked;
  if (autoColumnReading()) {
    if (channel === "color" || channel === "level" || channel === "confidence") {
      return false;
    }
  }
  if (channel === "level") return !!voiceLevel?.checked;
  if (channel === "color") return !!voiceColor?.checked;
  if (channel === "className") return !!voiceClass?.checked;
  // The confidence of a class is a DeepLab reading: Florence-2 gives no real
  // confidence, so the option says nothing while its mask is on screen.
  if (channel === "confidence") {
    return !!voiceConfidence?.checked;
  }
  return false;
}

function stopGuidanceSpeech() {
  speechSession += 1;
  speechActive = false;
  falaAtual = "";
  falaTipo = "";
  filaLeitura = [];
  Object.assign(pendingAnnouncements, emptyVoiceState());
  stopSpeech();
  // Quem esperava pela voz não fica preso (se a leitura parou, o token do
  // arranque já foi trocado e o callback não faz nada).
  rodarOciosos();
}

// Cuts the sentence in progress and lets the newest values be spoken at once.
// The session counter invalidates the old utterance callbacks, so they cannot
// restart the queue behind the sentence that replaces them.
function cutSpeech() {
  speechSession += 1;
  speechActive = false;
  falaAtual = "";
  falaTipo = "";
  stopSpeech();
}

// Fala UMA frase e chama `flushAnnouncements` quando ela acabar: é o único
// caminho para a voz da app, para que duas frases nunca falem por cima uma da
// outra. `tipo` diz que espécie de frase é ("classe", "valor", "aviso",
// "descricao" ou "controlo"); ver `falaTipo`.
function falarFrase(frase, rate = speechRate, tipo = "valor") {
  speechActive = true;
  falaAtual = frase;
  falaTipo = tipo;
  const session = speechSession;
  let completed = false;
  let watchdog = 0;

  const finish = () => {
    if (completed) return;
    completed = true;
    clearTimeout(watchdog);
    if (session !== speechSession) return;
    speechActive = false;
    falaAtual = "";
    falaTipo = "";
    // No instante seguinte: deixa o motor de fala assentar (speaking=false)
    // antes da frase seguinte — cancel()+speak() dentro do próprio onend pode
    // engolir a frase nova em alguns browsers.
    setTimeout(() => {
      if (session === speechSession) flushAnnouncements();
    }, 25);
  };

  // Rede de segurança: se o motor de fala nunca chamar onend/onerror, uma
  // frase presa calava a fila inteira para sempre. Ao fim de um tempo bem
  // maior que a fala normal, a fila segue.
  watchdog = setTimeout(finish, Math.max(4000, frase.length * 140 * (2 / rate)));

  const started = speak(frase, {
    lang: speechLang(),
    rate,
    onend: finish,
    onerror: finish,
  });
  if (!started) finish();
}

function flushAnnouncements() {
  if (speechActive) return;

  // Sem a voz mestre nada sai pela síntese: a fila fica limpa e quem esperava
  // pela voz (a leitura automática) pode avançar.
  if (!voiceGuidance?.checked) {
    filaLeitura = [];
    Object.assign(pendingAnnouncements, emptyVoiceState());
    rodarOciosos();
    return;
  }

  // A cor é falada do estado VIVO, nunca da fila. A fila espera pela frase que
  // está a soar, e quando chega a vez de falar a sonda já está noutro sítio:
  // a cor que ficava na fila era a de uma posição que já passou, dita como se
  // fosse a actual. O que se diz é a cor que está debaixo da sonda AGORA.
  if (voiceChannelEnabled("color")) {
    const viva = corEstavel ? corEstavel.nome : null;
    if (viva && viva !== lastAnnounced.color) {
      pendingAnnouncements.color = viva;
      lastAnnounced.color = viva;
    } else {
      // Já foi dita (ou a sonda não tem cor): não se repete.
      pendingAnnouncements.color = null;
    }
  } else {
    pendingAnnouncements.color = null;
  }

  const canais = VOICE_CHANNELS.filter(
    (channel) => voiceChannelEnabled(channel) && pendingAnnouncements[channel],
  );
  const parts = canais.map((channel) => pendingAnnouncements[channel]);

  // Na leitura automática os avisos da fila ("Leitura ligada.", "A ler de
  // novo.", a descrição da imagem, uma frase de controlo) saem à frente das
  // classes em espera: são o que diz em que ponto do ciclo estamos, e uma
  // classe é sempre substituída pela mais recente. Fora da leitura
  // automática, o valor do ponto vem primeiro, como sempre.
  if (isAutoReading() && filaLeitura.length) {
    const item = filaLeitura.shift();
    falarFrase(item.texto, item.rate, item.tipo);
    return;
  }

  // O valor do ponto (classe, cor) que já estava em espera sai primeiro; os
  // avisos da leitura automática ("A ler de novo.", "Imagem concluída.", o
  // arranque) entram na mesma fila e saem inteiros a seguir.
  if (parts.length) {
    Object.assign(pendingAnnouncements, emptyVoiceState());
    const prioridade = canais.some(
      (channel) => channel === "quadrant" || channel === "className",
    );
    falarFrase(`${parts.join(". ")}.`, speechRate, prioridade ? "classe" : "valor");
    return;
  }
  if (filaLeitura.length) {
    const item = filaLeitura.shift();
    falarFrase(item.texto, item.rate, item.tipo);
    return;
  }
  // A voz ficou calada: quem esperava por isso pode avançar agora.
  rodarOciosos();
}

// Corre quem esperava pela voz ficar calada (o arranque do varrimento).
function rodarOciosos() {
  if (!callbacksOciosos.length) return;
  const pendentes = callbacksOciosos;
  callbacksOciosos = [];
  for (const fn of pendentes) {
    try {
      fn();
    } catch {
      // um callback que falhe não pode calar os seguintes
    }
  }
}

/**
 * Uma frase pela voz da app, na MESMA fila das classes (os avisos da leitura
 * automática, a descrição falada da imagem): sai inteira, uma de cada vez,
 * sem cortar nem ser cortada. Devolve false quando a voz da app não está a
 * falar (sem Orientação por voz ou sem síntese): aí quem chama usa a região
 * viva do leitor de tela.
 *
 * `rate` é opcional: a descrição da imagem sai um pouco mais devagar que as
 * classes, como sempre saiu.
 */
export function anunciaLeitura(frase, { rate, tipo = "aviso" } = {}) {
  if (!frase) return false;
  if (!voiceGuidance?.checked || !speechSupported()) return false;
  // A mesma frase já a ser dita ou já à espera (o "A ler de novo." de cada
  // volta enquanto um painel fala) é um pedido só: sem isto a fila enchia-se
  // de repetições iguais e a voz ficava a repeti-las depois do controlo.
  if (
    (speechActive && falaAtual === frase) ||
    filaLeitura.some((item) => item.texto === frase)
  ) {
    return true;
  }
  const taxa = Number(rate) > 0 ? Number(rate) : speechRate;
  filaLeitura.push({ texto: frase, rate: taxa, tipo });
  if (!speechActive) flushAnnouncements();
  return true;
}

/**
 * Chama `fn` assim que a voz da app ficar calada (agora, se já estiver): a
 * leitura automática usa-o para só começar a descer depois de o aviso de
 * arranque ou o "A ler de novo." ter acabado. O watchdog de `falarFrase`
 * garante que um motor de fala preso não deixa este callback à espera para
 * sempre.
 */
export function quandoFalaAcabar(fn) {
  if (typeof fn !== "function") return;
  const calada =
    !speechActive &&
    filaLeitura.length === 0 &&
    !Object.values(pendingAnnouncements).some(Boolean);
  if (calada) {
    fn();
    return;
  }
  callbacksOciosos.push(fn);
}

// Collect every value that changed in the same probe before speaking, so the
// whole update becomes one short sentence in the fixed channel order.
//
// A espera é de zero milissegundos - a fila é descarregada no próximo
// instante. A DIREÇÃO é a excepção: ela espera pelo leitor de tela (700 ms),
// e a espera vale para a frase inteira - a direção e o valor novo do ponto
// saem juntos, depois da voz do leitor.
//
// A espera maior manda: se já há uma descarga marcada para daqui a pouco, uma
// marcação mais calma não a antecipa (a frase fica inteira), e uma mais
// urgente antecipa-a.
let flushTimer = null;
let flushDelay = 0;

function scheduleFlush(delay = 0) {
  if (flushTimer !== null) {
    if (delay <= flushDelay) return;
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  flushDelay = delay;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    flushDelay = 0;
    flushAnnouncements();
  }, delay);
}

function queueAnnouncement(channel, text) {
  if (!text || !voiceChannelEnabled(channel)) return;
  pendingAnnouncements[channel] = text;

  // A classe nova tem prioridade sobre o valor do ponto (a cor, o nível, a
  // confiança) e corta-o. Não corta, porém, um aviso da leitura, uma frase de
  // controlo nem — na leitura automática — a classe anterior: essas frases
  // acabam inteiras e a classe mais recente sai logo a seguir, já guardada em
  // `pendingAnnouncements`. A cortar a cada mudança, uma classe rápida ficava
  // uma sílaba e um painel aberto a meio não se ouvia.
  if (speechActive && PRIORITY_CHANNELS.includes(channel)) {
    const protege =
      falaTipo === "aviso" ||
      falaTipo === "controlo" ||
      (isAutoReading() && (falaTipo === "classe" || falaTipo === "descricao"));
    if (!protege) cutSpeech();
  }
  scheduleFlush();
}

function announceQuadrant(detail) {
  const reason = detail?.reason;
  if (reason === "image" || reason === "grid") {
    lastAnnounced.quadrant = null;
    return;
  }
  if (!voiceQuadrants?.checked) {
    lastAnnounced.quadrant = null;
    return;
  }

  const selected = Number(detail?.selected);
  let text = "";
  if (reason === "select" && Number.isInteger(selected) && selected >= 0) {
    text = t("speech.quadrant", { n: selected + 1 });
  } else if (reason === "deselect") {
    text = t("speech.quadrantDeselected");
  }
  if (!text || lastAnnounced.quadrant === text) return;

  lastAnnounced.quadrant = text;
  queueAnnouncement("quadrant", text);
}

function announceCurrentQuadrant() {
  if (!voiceQuadrants?.checked) return;
  const cells = [...document.querySelectorAll(".grid-cell")];
  const selected = cells.findIndex((cell) =>
    cell.classList.contains("is-selected"),
  );
  if (selected < 0) return;

  const text = t("speech.quadrant", { n: selected + 1 });
  lastAnnounced.quadrant = text;
  queueAnnouncement("quadrant", text);
}

// `semNivel` cala o canal do nivel. A leitura continua do ao vivo passa-o:
// o nivel e o valor da NOTA, e uma nota a cada quadro e irritante - o tom so
// deve soar quando a pessoa pede. A classe e a cor mudam a cada quadro e
// essas sao ditas.Como o ultimo valor anunciado nao e mexido aqui, o toque
// seguinte volta a anunciar o nivel sem se ter perdido.
function announceProbe(info, color, segmentation, { semNivel = false } = {}) {
  if (!semNivel && voiceLevel?.checked) {
    const levelText = t("speech.level", { n: info.level });
    if (lastAnnounced.level !== levelText) {
      lastAnnounced.level = levelText;
      queueAnnouncement("level", levelText);
    }
  }

  // A cor que chega aqui já passou pela histerese (ver corComHisterese): o nome
  // que se anuncia é o que se manteve, não o que a última leitura deu. O nível
  // não tem histerese - os degraus entre níveis são grandes e não salta.
  //
  // A cor NÃO é marcada como dita aqui: a frase é montada depois, e nesse
  // meantime a sonda pode ter mudado de sítio. Quem decide o que se diz é a
  // descarga (flushAnnouncements), que lê a cor que está debaixo da sonda
  // naquele momento.
  if (!corVeioDaMascara() && !colourSwitch?.checked) {
    lastAnnounced.color = null;
  } else if (voiceColor?.checked && color) {
    if (lastAnnounced.color !== color.nome) {
      queueAnnouncement("color", color.nome);
    }
  }

  if (!segmentation) {
    lastAnnounced.className = null;
    lastAnnounced.confidence = null;
    return;
  }

  // The spoken name is the translated one: comparing the translation also means
  // a language change is heard as a change, instead of being skipped because the
  // English class name underneath did not move.
  const className = translateClass(segmentation.className);
  const classChanged = lastAnnounced.className !== className;
  if (classChanged) {
    lastAnnounced.className = className;
    if (voiceClass?.checked) {
      queueAnnouncement("className", className);
    }
  }

  if (voiceConfidence?.checked && (classChanged || forceNextConfidence)) {
    const confidenceText = String(segmentation.confidencePercent);
    if (forceNextConfidence || lastAnnounced.confidence !== confidenceText) {
      lastAnnounced.confidence = confidenceText;
      queueAnnouncement("confidence", confidenceText);
    }
  }
  forceNextConfidence = false;
}

function syncHint() {
  if (!hint) return;
  hint.hidden = !hasImage() || isAutoReading();
}

// Reads the speech-rate slider and keeps the label, the accessible value and
// the rate used by the next utterance in sync.
function syncSpeechRate() {
  const value = Number(voiceRateEl?.value);
  const raw = Number.isFinite(value) ? value / 100 : 2;
  speechRate = Math.max(0.5, Math.min(3, raw));
  const shown = formatNumber(speechRate, 1);

  if (voiceRateEl) {
    voiceRateEl.setAttribute(
      "aria-valuetext",
      t("speech.rate.valuetext", { value: shown }),
    );
  }
  if (voiceRateVal) voiceRateVal.textContent = `${shown}×`;
}

// ---- O volume da voz ----
//
// O cursor vive no painel de Orientação por voz. O valor fica guardado, como o
// do tom: quem ouve a app durante muito tempo não quer escolher o volume da
// voz a cada visita.
const VOICE_VOLUME_KEY = "handsight-voice-volume";

// O volume guardado, ou 0,75 (75%) quando não há nada guardado - o mesmo
// número do tom, para os dois soarem equilibrados. O `getItem` devolve null
// quando a chave não existe - e `Number(null)` é 0, por isso a ausência tem
// de ser testada antes de converter.
function voiceVolumeGuardado() {
  try {
    const bruto = localStorage.getItem(VOICE_VOLUME_KEY);
    if (bruto === null || bruto === "") return 0.75;
    const numero = Number(bruto);
    if (!Number.isFinite(numero)) return 0.75;
    return Math.max(0, Math.min(1, numero));
  } catch {
    return 0.75;
  }
}

function guardaVoiceVolume(valor) {
  try {
    localStorage.setItem(VOICE_VOLUME_KEY, String(valor));
  } catch {
    // Sem localStorage: o volume fica só nesta sessão.
  }
}

function syncVoiceVolume() {
  if (!voiceVolumeEl) return;
  const percent = Number(voiceVolumeEl.value);
  if (!Number.isFinite(percent)) return;
  setVoiceVolume(Math.max(0, Math.min(1, percent / 100)));
  if (voiceVolumeVal) voiceVolumeVal.textContent = `${Math.round(percent)}%`;
  voiceVolumeEl.setAttribute(
    "aria-valuetext",
    t("voice.volume.valuetext", { value: Math.round(percent) }),
  );
}

function levelCount() {
  let n = parseInt(levelsEl.value, 10);
  if (!Number.isFinite(n)) n = 6;
  return Math.max(2, Math.min(12, n));
}

// ---- O volume do tom ----
//
// O cursor vive no painel de Quantização, mas o que ele mexe é o motor de
// áudio: o tom da sonda, as vozes do modo coluna e as notas de classe. A
// leitura automática ouve o mesmo tom, e por isso o mesmo volume - não há
// segundo volume, nem um que valha só para uma das leitura.
//
// O valor fica guardado, como o idioma e o tema: quem prefere um tom mais
// discreto não o quer escolher a cada visita.
const VOLUME_KEY = "handsight-tone-volume";

// O volume guardado, ou 0,75 (75%) quando não há nada guardado - o mesmo
// número da voz. O `getItem` devolve null quando a chave não existe - e
// `Number(null)` é 0, por isso a ausência tem de ser testada antes de
// converter; sem isso, uma instalação nova começava em silêncio.
function volumeGuardado() {
  try {
    const bruto = localStorage.getItem(VOLUME_KEY);
    if (bruto === null || bruto === "") return 0.75;
    const numero = Number(bruto);
    if (!Number.isFinite(numero)) return 0.75;
    return Math.max(0, Math.min(1, numero));
  } catch {
    // Sem localStorage (modo privado, ou uma politica que o bloqueie): o
    // volume vale só nesta sessão.
    return 0.75;
  }
}

function guardaVolume(valor) {
  try {
    localStorage.setItem(VOLUME_KEY, String(valor));
  } catch {
    // Sem localStorage: o volume fica só nesta sessão.
  }
}

// O cursor, o número ao lado dele e o valor que o leitor de tela ouve.
function syncVolume() {
  if (!volumeEl) return;
  const percent = Number(volumeEl.value);
  if (!Number.isFinite(percent)) return;
  const valor = Math.max(0, Math.min(1, percent / 100));
  setToneVolume(valor);
  if (volumeVal) volumeVal.textContent = `${Math.round(percent)}%`;
  volumeEl.setAttribute(
    "aria-valuetext",
    t("tone.volume.valuetext", { value: Math.round(percent) }),
  );
}

function quantize(gray) {
  const n = levelCount();
  const step = 255 / (n - 1);
  const index = Math.max(0, Math.min(n - 1, Math.round(gray / step)));
  return { level: index + 1, total: n };
}

function lumaOf(r, g, b) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

// Spatial audio is optional, so the switch is read defensively: a missing
// element means the tone stays centred instead of breaking.
function spatialEnabled() {
  return !spatialEl || spatialEl.checked;
}

// The class notes: instead of reading the brightness continuously, each
// probe plays its own note when the class under it changes.
function classNotesOn() {
  return !!classNotesEl?.checked;
}

// How long the note of a probe lasts, in milliseconds.
function noteLengthMs() {
  const value = parseInt(noteLengthEl?.value, 10);
  if (!Number.isFinite(value)) return 300;
  return Math.max(100, Math.min(2000, value));
}

// The class of each probe is forgotten between readings: the next descent
// starts from nothing, and the first class it finds is a change.
function resetColumnClasses() {
  columnClasses = [];
  columnPending = [];
  columnModes = [];
}

// A probe plays its note when the class under it changes. The class has to
// be seen twice in a row before it counts, so a border between two classes
// does not turn into a buzz of notes.
//
// Sem classe por baixo (máscara desligada, ainda a carregar, ou ponto fora da
// máscara) a sonda não fica calada: passa a ler o brilho continuamente, como
// quando as notas de classe estão desligadas, e volta às notas quando a
// classe aparece.
function playClassNote(index, probe, side, segmentation) {
  const name = segmentation ? segmentation.className : null;

  if (!name) {
    if (columnModes[index] !== "fallback") {
      columnModes[index] = "fallback";
      columnPending[index] = null;
      columnClasses[index] = null;
      resumePolyVoice(index);
    }
    setPolyVoice(index, probe.freq, probe.level, probe.total, side);
    return;
  }

  if (columnModes[index] !== "note") {
    columnModes[index] = "note";
    columnPending[index] = null;
    columnClasses[index] = null;
    stopPolyVoice(index);
  }

  const pending = columnPending[index];
  if (!pending || pending.name !== name) {
    columnPending[index] = { name, times: 1 };
    return;
  }

  pending.times += 1;
  if (pending.times < 2) return;
  if (columnClasses[index] === name) return;

  columnClasses[index] = name;
  playPolyNote(index, probe.freq, noteLengthMs(), side);
}

// Where the probe is becomes where the sound comes from: the left edge of the
// screen is the left ear, the right edge the right ear, and the middle of the
// picture is the centre of the head. The brightness keeps the pitch, so the
// two channels of information — position and level — never share the same
// cue.
//
// Where the sound comes from: the side of the screen the probe is on.
function panForPoint(x, y) {
  const region = getCrop();
  const point = framePointToDisplay(x, y, region);
  return Math.max(-1, Math.min(1, point.u * 2 - 1));
}

// The pixel buffer of the processed picture. It arrives either as an
// ImageData or as the plain array of bytes, and both are read the same way.
function pixelsOf(data) {
  if (!data) return null;
  return data.data instanceof Uint8ClampedArray ? data.data : data;
}

// The level under a point of the picture. The reading comes from the processed
// frame, so it is the exact value of the picture and not a resampled copy of
// it.
function levelAt(x, y) {
  if (!hasImage()) return null;
  const data = pixelsOf(getFilteredImageData());
  if (!data) return null;

  const px = Math.floor(x);
  const py = Math.floor(y);
  if (px < 0 || py < 0 || px >= frame.width || py >= frame.height) return null;

  const i = (py * frame.width + px) * 4;
  if (data[i + 3] === 0) return null;
  const q = quantize(lumaOf(data[i], data[i + 1], data[i + 2]));
  return { level: q.level, total: q.total };
}

export function levelFromFrame(data, x, y) {
  const pixels = pixelsOf(data);
  if (!pixels) return null;
  const px = Math.floor(x);
  const py = Math.floor(y);
  if (px < 0 || py < 0 || px >= frame.width || py >= frame.height) return null;

  const i = (py * frame.width + px) * 4;
  // A frame lida pode ser de outro tamanho (a foto anterior, no primeiro
  // quadro do ao vivo): melhor não ler do que ler fora do buffer.
  if (i + 2 >= pixels.length) return null;
  if (pixels[i + 3] === 0) return null;
  const q = quantize(lumaOf(pixels[i], pixels[i + 1], pixels[i + 2]));
  return { level: q.level, total: q.total };
}

/**
 * A cor do modo de treino vem da MASCARA, não da imagem: o interruptor que
 * coloriza a foto não a apaga - ela já está colorida na própria máscara.
 */
function corVeioDaMascara() {
  return getMaskSource() === "simulated";
}

function colorAt(x, y, data) {
  // The training mode: the colour comes from the MASK, not from the picture.
  // The training pictures are gray - the tones are the exercise - and what the
  // user sees on the stage is the mask painting each shape in its own colour.
  // Reading the picture here would name the gray of the shape ("white",
  // "gray") while the stage shows it blue, green or purple: the colour said
  // would not be the colour seen.
  if (corVeioDaMascara()) {
    const shape = getSegmentationAt(x, y);
    if (shape?.colour) {
      return { r: shape.colour[0], g: shape.colour[1], b: shape.colour[2] };
    }
  }

  const pixels = pixelsOf(data || getFilteredImageData());
  if (!pixels) return null;

  const px = Math.floor(x);
  const py = Math.floor(y);
  if (px < 0 || py < 0 || px >= frame.width || py >= frame.height) return null;

  const i = (py * frame.width + px) * 4;
  if (pixels[i + 3] === 0) return null;
  return { r: pixels[i], g: pixels[i + 1], b: pixels[i + 2] };
}

// The dot marks the probe over the picture, not over the whole canvas.
//
// The column mode has one probe per column, and they all sound at the same
// time, so it needs a dot for each of them: the first one is the dot of the
// page, the others are copies of it.
function placeDot(x, y, index = 0) {
  const el = dotFor(index);
  if (!el) return;
  const rect = getImageRect("filtered");
  const box = fCanvas.getBoundingClientRect();
  if (!rect.width || !rect.height || !box.width || !box.height) return;

  const point = framePointToDisplay(x, y, getCrop());
  const localX = point.u * rect.width + rect.x;
  const localY = point.v * rect.height + rect.y;

  el.style.left = `${(localX / box.width) * 100}%`;
  el.style.top = `${(localY / box.height) * 100}%`;
  el.hidden = false;
}

// The pool of dots: one per probe of the column mode.
function dotFor(index) {
  if (!dot) return null;
  if (index === 0) return dot;

  while (dots.length < index) {
    const copy = dot.cloneNode(false);
    copy.removeAttribute("id");
    // The column dots are smaller: with a dozen columns the big ones would
    // cover the picture. The size is in the CSS (`.note-dot.is-column`), and
    // the FIRST probe uses the page's own dot - which needs the class too, or
    // it would look bigger than its neighbours.
    copy.classList.add("is-column");
    copy.hidden = true;
    // After the last copy, so the dots keep the order of the columns.
    const last = dots.length ? dots[dots.length - 1] : dot;
    last.parentNode.insertBefore(copy, last.nextSibling);
    dots.push(copy);
  }

  return dots[index - 1] || dot;
}

function hideDots() {
  if (dot) dot.hidden = true;
  for (const el of dots) el.hidden = true;
  dot?.classList.remove("is-column");
}

// The dots of the columns are stale outside the column mode: the single
// probe takes the first one back and the others go away.
function hideColumnDots() {
  for (const el of dots) el.hidden = true;
  // The first probe goes back to the size of the page's dot: the smaller one
  // belongs to the column mode.
  dot?.classList.remove("is-column");
}

// ---- A cor tem histerese; o nível não ----
//
// A razão veio de uma medição com a câmara real, de frente para uma parede
// branca: o ruído do sensor faz a cor lida saltar entre cinza e branco, e os
// dois nomes ditos alternadamente não informam nada. O nível não precisa
// disto — os degraus entre níveis são grandes e o valor não sala.
//
// A cor nova só entra quando se repete COR_PERSISTENCIA leituras seguidas. Uma
// leitura isolada não muda o que se vê nem o que se ouve; o que aparece é a cor
// que se manteve.
const COR_PERSISTENCIA = 3;
let corEstavel = null;
let corCandidata = null;
let corVezes = 0;

/**
 * A cor, com histerese. Devolve sempre a cor estabilizada (ou `null` quando não
 * há cor nenhuma), para quem vê e para quem ouve lerem a MESMA — a amostra, o
 * nome no ecrã e a voz.
 */
function corComHisterese(color) {
  if (!color || (!corVeioDaMascara() && colourSwitch && !colourSwitch.checked)) {
    // A cor some por completo: a que estava guardada era de uma leitura em
    // que a imagem ainda era colorida, e dizê-la agora seria dizer uma cor
    // que já não está no ecrã.
    corEstavel = null;
    corCandidata = null;
    corVezes = 0;
    return null;
  }

  const nome = translateColour(basicColourName(color.r, color.g, color.b));

  // O modo de treino: a cor vem da máscara, que sabe exactamente o que está
  // debaixo da sonda. Não há ruído para filtrar - e a persistência só servia
  // para a cor chegar tarde, depois de a sonda já ter saído da forma. Aqui a
  // cor muda no instante em que a forma muda.
  if (corVeioDaMascara()) {
    corEstavel = { nome, ...color };
    corCandidata = null;
    corVezes = 0;
    return corEstavel;
  }

  // A primeira cor entra logo: esperar três leituras para a sonda mostrar
  // alguma coisa seria começar calada.
  if (!corEstavel) {
    corEstavel = { nome, ...color };
    corCandidata = null;
    corVezes = 0;
    return corEstavel;
  }

  // A cor que já está: continua, e a candidata morre.
  if (nome === corEstavel.nome) {
    corCandidata = null;
    corVezes = 0;
    return corEstavel;
  }

  if (corCandidata && nome === corCandidata.nome) {
    corVezes += 1;
  } else {
    corCandidata = { nome, ...color };
    corVezes = 1;
  }

  if (corVezes >= COR_PERSISTENCIA) {
    corEstavel = corCandidata;
    corCandidata = null;
    corVezes = 0;
  }
  return corEstavel;
}

// A histerese é de uma sessão de leitura: a sonda sai do ponto, e a próxima
// leitura começa sem cor nenhuma.
function zerarHistereseCor() {
  corEstavel = null;
  corCandidata = null;
  corVezes = 0;
}

function updateColor(color) {
  if (!colorSwatch || !colorName) return;

  if (!color) {
    colorSwatch.hidden = true;
    colorName.hidden = true;
    return;
  }

  colorSwatch.style.backgroundColor = `rgb(${color.r}, ${color.g}, ${color.b})`;
  colorSwatch.hidden = false;
  colorName.textContent = color.nome;
  colorName.hidden = false;
}

// Turns a level into sound. Shared by the pointer, the keyboard and the sweep.
export function emitNote(info, x, y, pixels = null) {
  if (!playLevel(info.level)) return;

  setPan(spatialEnabled() ? panForPoint(x, y) : 0);

  probe = { x, y };
  placeDot(x, y);
  hideColumnDots();

  const color = corComHisterese(colorAt(x, y, pixels));
  updateColor(color);

  if (info.level !== lastLevel) {
    lastLevel = info.level;
    if (badge) {
      const note = noteForLevel(info.level);
      badge.textContent = `${note.name} · ${info.level}/${info.total}`;
    }
  }

  if (badge) badge.hidden = false;
  if (stage) {
    stage.classList.add("is-playing");
    stage.classList.add("is-used");
  }

  const segmentation = getSegmentationAt(x, y);
  document.dispatchEvent(
    new CustomEvent("handsight:probe", {
      detail: { x, y },
    }),
  );
  announceProbe(info, color, segmentation);
}

// The column mode: every column sounds at the same time, each with its own
// note (the pitch), its own loudness (the brightness of the point) and its
// own side (where the column is). The probes descend together, aligned.
//
// The central column is the reference for what is seen: the class, the colour
// and the level that are announced come from it, so the voice says one thing
// at a time instead of one thing per column. The other columns are the map:
// their notes and their sides say how the picture is spread out.
export function emitColumnFrame(probes) {
  if (!probes || probes.length === 0) return;

  // The notes need the voices, but the READING does not: in a browser that
  // blocks the sound until a gesture the clock can still be frozen here, and
  // the dots, the colour, the badge and the speech have nothing to do with
  // it. Only the notes wait for the audio; the reading never does.
  ensurePoly(probes.length);

  // A primeira sonda é o ponto da página, e no modo coluna ele é igual aos
  // outros: sem esta classe ficava maior do que os seus vizinhos.
  dot?.classList.add("is-column");

  const central = Math.floor((probes.length - 1) / 2);
  let reference = null;
  const notes = classNotesOn();

  probes.forEach((probe, index) => {
    const side = spatialEnabled() ? panForPoint(probe.x, probe.y) : 0;

    if (notes) {
      // The class notes: the probe plays its own note when the class under it
      // changes. Without a class it falls back to the continuous brightness
      // tone, so it never goes silent while the mask loads or is off.
      playClassNote(index, probe, side, getSegmentationAt(probe.x, probe.y));
    } else {
      if (columnModes[index] !== "continuous") {
        columnModes[index] = "continuous";
        columnPending[index] = null;
        columnClasses[index] = null;
        resumePolyVoice(index);
      }
      setPolyVoice(index, probe.freq, probe.level, probe.total, side);
    }

    placeDot(probe.x, probe.y, index);
    if (index === central) reference = probe;
  });

  // Fewer probes than the reading before: the copies left over go away,
  // instead of staying on the picture pointing at columns that no longer
  // sound.
  for (const extra of dots.slice(probes.length - 1)) extra.hidden = true;

  if (!reference) return;

  const info = { level: reference.level, total: reference.total };
  const color = corComHisterese(colorAt(reference.x, reference.y, reference.pixels));
  updateColor(color);

  const badgeText = `${reference.noteName} · ${info.level}/${info.total}`;
  if (badge && badge.textContent !== badgeText) badge.textContent = badgeText;
  lastLevel = info.level;

  if (badge) badge.hidden = false;
  if (stage) {
    stage.classList.add("is-playing");
    stage.classList.add("is-used");
  }

  const segmentation = getSegmentationAt(reference.x, reference.y);
  document.dispatchEvent(
    new CustomEvent("handsight:probe", {
      detail: { x: reference.x, y: reference.y },
    }),
  );
  announceProbe(info, color, segmentation);
}

export function clearNoteUI(stopVoice = true) {
  // A histerese da cor é de uma leitura: a próxima começa sem cor nenhuma.
  zerarHistereseCor();
  // The class of each probe is also from one reading: the next descent
  // starts over, and the first class it finds is a change.
  resetColumnClasses();
  if (releaseTimer) {
    clearTimeout(releaseTimer);
    releaseTimer = null;
  }
  if (moveTimer) {
    clearTimeout(moveTimer);
    moveTimer = null;
  }

  pendingPoint = null;
  lastLevel = 0;
  if (stopVoice) stopGuidanceSpeech();

  if (stage) stage.classList.remove("is-playing");
  if (badge) badge.hidden = true;
  hideDots();
  if (colorSwatch) colorSwatch.hidden = true;
  if (colorName) colorName.hidden = true;
}

function stopSounding(silent = false) {
  clearNoteUI(silent);
  fadeOut(0.14);
}

function releaseNote(immediate = false) {
  const age = performance.now() - soundingSince;

  // A very fast click still needs to be audible: hold the note briefly.
  if (!immediate && age < MIN_NOTE_MS) {
    if (releaseTimer) clearTimeout(releaseTimer);
    releaseTimer = setTimeout(() => {
      releaseTimer = null;
      stopSounding();
    }, MIN_NOTE_MS - age);
    return;
  }

  stopSounding();
}

/**
 * A sonda anda um passo, na direção do ecrã.
 *
 * É o que as setas do teclado fazem sobre o canvas - e o que os botões de
 * seta fazem quando não há blocos para escolher (sem modo quadrante, sem
 * painel aberto, sem câmara e sem treino): aí não há bloco nenhum para
 * andar, e a seta que não faz nada é pior do que uma seta apagada.
 *
 * As setas seguem o ECRÃ: a direita é a direita no ecrã.
 *
 * `fino` é o Shift: um pixel de cada vez, em vez do passo normal.
 *
 * `direcao` é o que se diz quando a sonda se mexe ("Baixo"). Vem dos botões
 * de seta, que são o ÚNICO caminho em que o toque é um botão: o teclado já
 * tem o nome da tecla, e o dedo sobre a imagem tem o tom.
 *
 * A direção entra na fila ANTES de a sonda se mexer, para a frase sair
 * inteira: «Baixo. Azul.» - a direção e o valor novo do ponto na mesma
 * frase, e pela voz que já está a falar da imagem. Se a direção saísse
 * depois, noutra frase, cortava o valor a meio (ou o valor era dito primeiro,
 * e a direção chegava depois de já não fazer sentido).
 */
export function moveProbe(dx, dy, fino = false, direcao = "") {
  const falaDirecao = !!direcao && voiceChannelEnabled("direction");
  if (falaDirecao) pendingAnnouncements.direction = direcao;

  const step = fino ? 1 : Math.max(1, Math.round(8 * frame.scale));
  const region = getCrop();
  if (!region) {
    if (falaDirecao) pendingAnnouncements.direction = null;
    return false;
  }

  const start = framePointToDisplay(probe.x, probe.y, region);
  const uSpan = region.sw;
  const vSpan = region.sh;
  let u = start.u;
  let v = start.v;
  if (dx < 0) u -= step / uSpan;
  if (dx > 0) u += step / uSpan;
  if (dy < 0) v -= step / vSpan;
  if (dy > 0) v += step / vSpan;
  u = Math.max(0, Math.min(1, u));
  v = Math.max(0, Math.min(1, v));

  const point = displayPointToFrame(u, v, region);
  const moveu = playPoint(point.x, point.y);
  if (!moveu) {
    // A sonda não se mexeu (sem imagem, ou o som não está pronto): a direção
    // não se diz, porque nada aconteceu.
    if (falaDirecao) pendingAnnouncements.direction = null;
    return false;
  }

  // A frase inteira espera pelo leitor de tela: a direção e o valor novo
  // saem juntos, depois da voz dele.
  if (falaDirecao) scheduleFlush(ESPERA_DIRECAO_MS);
  return true;
}

function playPoint(x, y) {
  const info = levelAt(x, y);
  if (!info) return false;

  if (!ensureAudio()) {
    showStatus(t("status.audioUnavailable"), 2200);
    return false;
  }

  if (releaseTimer) {
    clearTimeout(releaseTimer);
    releaseTimer = null;
  }

  soundingSince = performance.now();
  emitNote(info, x, y);

  // The note can be waiting for the browser's audio: the first press in a
  // browser that blocks the sound until a gesture is heard a moment later, and
  // without this line it would look like a note that never came.
  if (audioWaking()) showStatus(t("status.audioWaking"), 3000);
  return true;
}

/**
 * A fala de um CONTROLO (o que se ligou, o que se desligou, em que painel se
 * esta).
 *
 * Sai pela MESMA voz da orientacao - mesmo volume, mesma velocidade - e CORTA
 * a frase da imagem que esteja a soar: um controlo que se liga ou se desliga
 * e mais importante do que a cor que estava a ser lida.
 *
 * E uma frase so, com o ponto no fim: quem chama isto (controlSpeech.js) ja
 * juntou tudo o que tinha a dizer num so momento.
 *
 * `mesmoDesligado` e para a ultima frase: a do proprio interruptor mestre
 * (e a do interruptor dos estados) quando ele e desligado. Sem isso, a app
 * calava-se sem dizer nada - e quem a desligou ouve um silencio sem
 * explicação, quando a frase "Orientacao por voz, desligada" era o que
 * faltava.
 */
export function anunciaControlo(frase, { mesmoDesligado = false } = {}) {
  if (!frase) return false;
  if (!voiceGuidance?.checked && !mesmoDesligado) return false;

  // A frase da imagem em curso cede o lugar: um painel que abre ou um
  // interruptor que muda é mais importante do que a classe que estava a ser
  // dita (o que ficou em espera sai a seguir, já em `flushAnnouncements`).
  cutSpeech();

  const session = speechSession;
  speechActive = true;
  falaAtual = frase;
  falaTipo = "controlo";
  let completed = false;
  let watchdog = 0;

  const finish = () => {
    if (completed) return;
    completed = true;
    clearTimeout(watchdog);
    if (session !== speechSession) return;
    speechActive = false;
    falaAtual = "";
    falaTipo = "";
    // O que ficou na fila da imagem (a cor, a classe) e os avisos da leitura
    // saem a seguir, depois de o motor de fala assentar.
    setTimeout(() => {
      if (session === speechSession) flushAnnouncements();
    }, 25);
  };

  watchdog = setTimeout(finish, Math.max(4000, frase.length * 140 * (2 / speechRate)));
  const started = speak(frase, {
    lang: speechLang(),
    rate: speechRate,
    onend: finish,
    onerror: finish,
  });
  if (!started) finish();
  return true;
}

/**
 * A leitura de um ponto da frame SEM som: o ponto da sonda fica marcado, a cor
 * aparece, a classe da mascara e anunciada - a sonda a trabalhar como se
 * estivesse premida, sem a nota.
 *
 * E o que o modo automatico da camera corre a cada quadro: os valores mudam
 * com a imagem da webcam, e quem nao ve o ecra precisa de os ouvir mudar. O
 * tom, esse, nao: uma nota a cada quadro e irritante, e so serve quando a
 * pessoa toca na tela - ver tocarCentro, mais abaixo.
 *
 * Repetir a leitura a cada quadro e barato de proposito: nada aqui percorre a
 * imagem inteira (um pixel de cada vez, uma legenda que so se anuncia quando o
 * valor muda). O anuncio ja compara com o ultimo dito, por isso uma cena parada
 * nao repete a mesma frase.
 */
export function lerSemTom(x, y, pixels = null) {
  const info = levelAt(x, y);
  if (!info) return false;

  probe = { x, y };
  placeDot(x, y);

  const color = corComHisterese(colorAt(x, y, pixels));
  updateColor(color);

  // A legenda da nota (E4 - 3/6) e do tom: nao ha tom aqui, e uma legenda
  // velha no ecra diria que ha som quando nao ha. Ela so aparece quando o
  // toque na tela toca a nota - e some sozinha quando a nota acaba.

  const segmentation = getSegmentationAt(x, y);
  document.dispatchEvent(new CustomEvent("handsight:probe", { detail: { x, y } }));
  announceProbe(info, color, segmentation, { semNivel: true });
  return true;
}

// A point on the screen becomes a point of the picture. The canvas takes the
// shape of the screen, so the picture is first located inside it, and then the
// enlarged block is taken into account.
function pointFromClient(clientX, clientY) {
  const box = fCanvas.getBoundingClientRect();
  const rect = getImageRect("filtered");
  if (!box.width || !box.height || !rect.width || !rect.height) return null;

  const u = (clientX - box.left - rect.x) / rect.width;
  const v = (clientY - box.top - rect.y) / rect.height;
  if (u < 0 || v < 0 || u >= 1 || v >= 1) return null;

  return displayPointToFrame(u, v, getCrop());
}

// O ponto que ficou a espera (o throttler de 60 Hz). Quando o dedo sai da
// imagem, esse ponto ja nao vale: tocaria depois, com o dedo la fora.
function cancelPendingPoint() {
  pendingPoint = null;
  if (moveTimer) {
    clearTimeout(moveTimer);
    moveTimer = null;
  }
}

// Cap updates at ~60 Hz, but never depend on requestAnimationFrame.
function queuePoint(x, y) {
  const now = performance.now();
  if (now - lastMoveAt >= 16) {
    lastMoveAt = now;
    playPoint(x, y);
    return;
  }

  pendingPoint = { x, y };
  if (moveTimer) return;

  moveTimer = setTimeout(() => {
    moveTimer = null;
    const point = pendingPoint;
    pendingPoint = null;
    if (point && pointerDown) {
      lastMoveAt = performance.now();
      playPoint(point.x, point.y);
    }
  }, 16);
}

const ARROWS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

export function initSonifier() {
  // The audio context is built now, not when the first note is asked for:
  // creating it costs tens of milliseconds, and that cost used to land on
  // the first note - the one the user was waiting for.
  warmAudio();

  stage = fCanvas.closest(".canvas-stage");
  hint = document.getElementById("noteHint");
  badge = document.getElementById("noteBadge");
  dot = document.getElementById("noteDot");
  colorSwatch = document.getElementById("colorSwatch");
  colorName = document.getElementById("colorName");
  levelsEl = document.getElementById("levels");
  autoEl = document.getElementById("autoScan");
  scanColumnEl = document.getElementById("scanColumn");
  colourSwitch = document.getElementById("colourOn");
  voiceQuadrants = document.getElementById("voiceQuadrants");
  voiceColor = document.getElementById("voiceColor");
  voiceLevel = document.getElementById("voiceLevel");
  voiceClass = document.getElementById("voiceClass");
  voiceConfidence = document.getElementById("voiceConfidence");
  voiceGuidance = document.getElementById("voiceGuidance");
  voiceControlStates = document.getElementById("voiceControlStates");
  voiceRateEl = document.getElementById("voiceRate");
  voiceRateVal = document.getElementById("voiceRateVal");
  voiceVolumeEl = document.getElementById("voiceVolume");
  voiceVolumeVal = document.getElementById("voiceVolumeVal");
  spatialEl = document.getElementById("spatialAudio");
  classNotesEl = document.getElementById("scanClassNotes");
  noteLengthEl = document.getElementById("scanNoteLength");
  volumeEl = document.getElementById("toneVolume");
  volumeVal = document.getElementById("toneVolumeVal");

  const voiceOptions = [
    { element: voiceQuadrants, channel: "quadrant" },
    { element: voiceColor, channel: "color" },
    { element: voiceLevel, channel: "level" },
    { element: voiceClass, channel: "className" },
    { element: voiceConfidence, channel: "confidence" },
  ];

  if (!speechSupported()) {
    if (voiceGuidance) {
      voiceGuidance.checked = false;
      voiceGuidance.disabled = true;
      voiceGuidance.closest(".master")?.setAttribute(
        "title",
        "Speech synthesis is not available in this browser",
      );
    }
    for (const { element } of voiceOptions) {
      if (!element) continue;
      element.checked = false;
      element.disabled = true;
      element.closest(".switch")?.setAttribute(
        "title",
        "Speech synthesis is not available in this browser",
      );
    }
  }

  fCanvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || pointerDown) return;

    // O dedo sobre a imagem é um facto, não uma opção: fica registado mesmo
    // com a leitura automática ligada. Quando a leitura se desliga, a sonda
    // tem de voltar ao que fazia antes - com o tom - sem esperar que a
    // pessoa levante o dedo e tornasse a carregar.
    //
    // O primeiro dedo fica registado: um segundo dedo não toma o lugar
    // (a sonda responde a um só ponto de cada vez).
    if (!fingerDown) {
      fingerDown = true;
      fingerId = event.pointerId;
      fingerClient = { x: event.clientX, y: event.clientY };
    }

    // Com a leitura automática ligada, o toque não escolhe ponto: quem fala
    // é a leitura, no seu centro (ver o bloco da leitura ao vivo, mais
    // abaixo).
    //
    // No modo ao vivo da câmara, o toque também não escolhe ponto: onde a
    // pessoa tocar, o que soa é o CENTRO. A imagem muda a cada quadro, e um
    // ponto debaixo do dedo passado um instante já não diz nada do que se vê
    // agora. O centro é o sítio que a sonda já leva a cada quadro - o toque
    // só lhe junta o som.
    if (isAutoReading()) return;

    const point = isLiveFxOn()
      ? { x: Math.floor(frame.width / 2), y: Math.floor(frame.height / 2) }
      : pointFromClient(event.clientX, event.clientY);
    if (!point) return;
    if (!playPoint(point.x, point.y)) return;

    pointerDown = true;
    pointerId = event.pointerId;
    try {
      fCanvas.setPointerCapture(event.pointerId);
    } catch {
      // pointer capture is a nice-to-have
    }
    event.preventDefault();
  });

  fCanvas.addEventListener("pointermove", (event) => {
    // O dedo mudou de sítio: o registo do dedo segue-o, para a sonda voltar
    // ao sítio certo quando a leitura se desliga. Isto corre mesmo com a
    // leitura ligada - com a leitura ligada, o dedo não comanda a sonda, mas
    // continua a ser um facto.
    if (fingerDown && event.pointerId === fingerId) {
      fingerClient = { x: event.clientX, y: event.clientY };
    }
    if (!pointerDown || event.pointerId !== pointerId) return;
    // Com a leitura automática ligada, a sonda do centro cala-se (ver o
    // bloco da leitura ao vivo, mais abaixo): o dedo que ficou premido não
    // volta a pôr o tom.
    if (isAutoReading()) return;
    // Com a camera ao vivo o ponto e sempre o centro (ver o pointerdown).
    if (isLiveFxOn()) {
      queuePoint(Math.floor(frame.width / 2), Math.floor(frame.height / 2));
      return;
    }
    const point = pointFromClient(event.clientX, event.clientY);
    if (point) {
      queuePoint(point.x, point.y);
      return;
    }
    // O DEDO SAIU DA IMAGEM: a nota para.
    //
    // Quem perde a referencia do fim da imagem nao pode ficar a ouvir o
    // ultimo tom: sozinho, fora da imagem, o tom nao diz nada - e parece que
    // a app ainda esta a medir. O dedo continua premido (o toque nao
    // acabou), mas o som para; se o dedo voltar a entrar na imagem, o tom
    // volta.
    cancelPendingPoint();
    if (!keyHeld) releaseNote(true);
  });

  // O ponteiro saiu do canvas (sem captura, ou no fim dela): o mesmo caso.
  // O toque nao acaba - so o som para.
  fCanvas.addEventListener("pointerleave", () => {
    if (!pointerDown) return;
    cancelPendingPoint();
    if (!keyHeld) releaseNote(true);
  });

  function endPointer(event) {
    const id = event && event.pointerId !== undefined ? event.pointerId : null;

    // O dedo saiu: some do registo do dedo, com ou sem leitura ligada. É o
    // que faz a sonda voltar ao normal quando a leitura se desliga - e o
    // registo tem de cair aqui, mesmo quando a leitura estava ligada e a
    // sonda não estava a responder.
    if (fingerDown && (id === null || id === fingerId)) {
      fingerDown = false;
      fingerId = null;
      fingerClient = null;
    }

    if (!pointerDown) return;
    if (id !== null && id !== pointerId) return;
    pointerDown = false;
    pointerId = null;
    if (!keyHeld) releaseNote();
  }

  // O dedo já não está premido: limpa o registo. Serve para os casos em que
  // o fim do toque não chega (a janela perde o foco, a página é escondida,
  // o utilizador carrega Escape) - sem isto, a sonda podia ficar à espera
  // de um dedo que já não existe.
  function limpaDedo() {
    fingerDown = false;
    fingerId = null;
    fingerClient = null;
  }

  fCanvas.addEventListener("pointerup", endPointer);
  fCanvas.addEventListener("pointercancel", endPointer);
  fCanvas.addEventListener("lostpointercapture", endPointer);
  window.addEventListener("pointerup", endPointer);
  window.addEventListener("pointercancel", endPointer);

  fCanvas.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      pointerDown = false;
      keyHeld = false;
      limpaDedo();
      stopSounding(true);
      return;
    }

    if (isAutoReading()) return;
    if (!ARROWS.includes(event.key)) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    event.preventDefault();
    // As setas só mudam de quadrante: fora do modo quadrantes não movem a
    // sonda nem varrem o palco.
    if (!isQuadrantMode()) return;
    const delta = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[event.key];
    moveSelection(delta[0], delta[1]);
  });

  fCanvas.addEventListener("blur", () => {
    keyHeld = false;
    if (!pointerDown && !isAutoReading()) stopSounding(true);
  });

  window.addEventListener("blur", () => {
    pointerDown = false;
    keyHeld = false;
    limpaDedo();
    stopSounding(true);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pointerDown = false;
      keyHeld = false;
      limpaDedo();
      stopSounding(true);
    }
  });

  if (autoEl) {
    autoEl.addEventListener("change", () => {
      syncHint();
      if (autoEl.checked) {
        pointerDown = false;
        keyHeld = false;
        stopSounding(true);
      }
    });
  }

  if (voiceGuidance) {
    voiceGuidance.addEventListener("change", () => {
      stopGuidanceSpeech();
      Object.assign(lastAnnounced, emptyVoiceState());
      forceNextConfidence = false;
      if (voiceGuidance.checked) announceCurrentQuadrant();
    });
  }

  for (const { element, channel } of voiceOptions) {
    if (!element) continue;
    element.addEventListener("change", () => {
      // Só o canal que mudou é esquecido: a frase que estiver a soar (o
      // título do painel, uma classe) acaba inteira, e a fala do controlo
      // que chega daqui a pouco (controlSpeech) é que a substitui.
      lastAnnounced[channel] = null;
      pendingAnnouncements[channel] = null;
      if (channel === "confidence") {
        forceNextConfidence = element.checked;
      }
      if (channel === "quadrant" && element.checked) {
        announceCurrentQuadrant();
      }
    });
  }

  document.addEventListener("handsight:selectionchange", (event) => {
    announceQuadrant(event.detail);
  });

  if (voiceRateEl) {
    voiceRateEl.addEventListener("input", syncSpeechRate);
    syncSpeechRate();
  }

  // O volume da voz: o cursor do painel de Orientação por voz. O valor
  // guardado entra logo, antes da primeira frase.
  if (voiceVolumeEl) {
    voiceVolumeEl.value = String(Math.round(voiceVolumeGuardado() * 100));
    syncVoiceVolume();
    voiceVolumeEl.addEventListener("input", () => {
      syncVoiceVolume();
      guardaVoiceVolume(getVoiceVolume());
    });
  }

  // O volume do tom: o cursor do painel de Quantização. O valor guardado
  // entra logo, antes da primeira nota - e antes de a app fazer barulho.
  if (volumeEl) {
    volumeEl.value = String(Math.round(volumeGuardado() * 100));
    syncVolume();
    volumeEl.addEventListener("input", () => {
      syncVolume();
      guardaVolume(getToneVolume());
    });
  }

  // The class notes change what the probes sound: the classes heard are
  // forgotten, so the next descent starts from nothing.
  if (classNotesEl) {
    classNotesEl.addEventListener("change", () => {
      resetColumnClasses();
    });
  }

  // The colour name on screen comes from the probe colour, and the spoken
  // channels are rebuilt on the next point. Only the visible text is refreshed
  // here, so nothing is re-announced by a language change alone.
  document.addEventListener("handsight:locale", () => {
    syncSpeechRate();
    // O valor que o leitor de tela ouve também é uma frase.
    syncVolume();
    syncVoiceVolume();
    // O nome da cor no ecrã é traduzido pela histerese também: a cor estável
    // guarda o nome traduzido, e mudar de idioma obriga-a a ser refeita.
    if ((colourSwitch?.checked || corVeioDaMascara()) && probe) {
      zerarHistereseCor();
      const color = colorAt(probe.x, probe.y);
      if (color) updateColor(corComHisterese(color));
    }
  });

  // Toggling while a note is held takes effect at once, instead of waiting for
  // the next point: centred when off, back to the held position when on.
  if (spatialEl) {
    spatialEl.addEventListener("change", () => {
      if (!isSounding()) return;
      setPan(spatialEnabled() ? panForX(probe.x) : 0);
    });
  }

  // ---- a leitura ao vivo, no centro ----
  //
  // A imagem da webcam muda a cada quadro, e a leitura do centro tem de mudar
  // com ela - que era o que faltava. A classe e a cor mudavam a cada quadro, e
  // a nota não: quem mantinha o dedo no ecrã ouvia a primeira nota e tinha de
  // levantar e tornar a carregar para ouvir a seguinte.
  //
  // Agora, com o dedo premido, cada quadro do ao vivo relê o centro e a nota
  // acompanha (a frequência desliza, não salta). Sem dedo, a nota não toca:
  // ver lerSemTom. É a mesma distinção de uma sonda premida na fotografia.
  //
  // E COM A LEITURA AUTOMÁTICA LIGADA, O CENTRO CALA-SE.
  //
  // A sonda do centro é a que fica no meio da imagem e a cada quadro diz a
  // cor e a classe do que está lá. Ao mesmo tempo, a leitura automática em
  // modo coluna tem a SUA coluna central como referência - e é essa que diz
  // a classe, a cor e o nível, no mesmo instante e do mesmo sítio. As duas
  // vozes a falar do mesmo ponto ao mesmo tempo baralham quem ouve: a
  // resposta fica ambígua, e já não se sabe se a frase é da leitura ou da
  // sonda.
  //
  // Por isso, com a leitura ligada, a sonda do centro não fala: nem tom, nem
  // cor, nem classe. Só a leitura fala. E quando a leitura é desligada, a
  // sonda volta ao normal - no quadro seguinte.
  document.addEventListener("handsight:painted", () => {
    if (!isLiveFxOn()) return;
    // A leitura automática fala pelo centro: a sonda do centro cala-se.
    if (isAutoReading()) return;
    const x = Math.floor(frame.width / 2);
    const y = Math.floor(frame.height / 2);
    if (pointerDown) playPoint(x, y);
    else lerSemTom(x, y);
  });

  // A leitura automática liga e desliga - e a sonda do centro acompanha.
  document.addEventListener("handsight:autochange", () => {
    if (isAutoReading()) {
      // O tom que a sonda tivesse a dar (o dedo estava premido) cala: a
      // leitura automática começa agora, e as duas a falar ao mesmo tempo é
      // a confusão que o pedido quer tirar. Só se mexe no tom se havia tom -
      // as notas da leitura não são tocadas aqui.
      if (!isLiveFxOn()) return;
      cancelPendingPoint();
      if (isSounding() || audioWaking()) releaseNote(true);
      // E o que a sonda tinha a preparar para dizer não se diz: quem fala
      // agora é a leitura, com a sua própria coluna de referência.
      Object.assign(pendingAnnouncements, emptyVoiceState());
      return;
    }

    // A leitura parou: a sonda do centro volta a falar, e volta a dizer o
    // que está lá agora - mesmo que a leitura já o tenha dito. Sem isto, o
    // valor ficava marcado como já anunciado e o centro calava-se até a
    // cor ou a classe mudarem.
    lastAnnounced.className = null;
    lastAnnounced.confidence = null;
    lastAnnounced.color = null;

    // E o tom: se o dedo continuar premido, a sonda volta ao que fazia
    // antes - com tom, cor e classe. Sem isto, a sonda calava-se até a
    // pessoa levantar o dedo e tornasse a carregar, e quem a usava ficava
    // sem o som que já tinha.
    if (fingerDown) {
      pointerDown = true;
      pointerId = fingerId;
      const point = isLiveFxOn()
        ? { x: Math.floor(frame.width / 2), y: Math.floor(frame.height / 2) }
        : fingerClient
          ? pointFromClient(fingerClient.x, fingerClient.y)
          : null;
      if (point) playPoint(point.x, point.y);
    }
  });

  if (colourSwitch) {
    colourSwitch.addEventListener("change", () => {
      lastAnnounced.color = null;
      // No modo de treino a cor não vem da foto: ela vem da máscara, e o
      // interruptor que coloriza a foto não a apaga. Só se limpa quando a
      // cor é mesmo da imagem.
      if (!corVeioDaMascara()) updateColor(null);
      else if (probe) updateColor(corComHisterese(colorAt(probe.x, probe.y)));
    });
  }

  document.addEventListener("handsight:image", syncHint);
  document.addEventListener("handsight:painted", syncHint);
  document.addEventListener("handsight:autochange", syncHint);

  syncHint();
}
