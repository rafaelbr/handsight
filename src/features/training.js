// The training mode: pictures made of geometric shapes, to practise reading
// with the tones.
//
// The mode replaces the External AI in the menu. The External AI keeps its own
// button in its panel, so the menu button was not needed for it; the training
// mode does need one, because it is a mode and not a single action.
//
// While the mode is on:
//
//   - the picture on the stage is a training picture: flat shapes, filled, on
//     a flat background, each one already sitting on the tone level the level
//     asks for;
//   - the sensor simulation is OFF: there is no camera here to simulate, and
//     the white balance and the posterisation would only take the colour of
//     the shapes away - the colour the legend, the readout and the spoken name
//     all promise. The picture is shown exactly as it was drawn;
//   - the segmentation mask is SIMULATED: the training knows exactly what is
//     in the picture, so the map handed to the app is the right one, without
//     the model and without the download;
//   - the left and right arrows change the picture, and the up and down
//     arrows change the difficulty.
//
// The difficulty is two things at once: how many shapes the picture has, and
// how close their grays are to each other. It also brings the number of
// quantization levels: fewer levels, fewer tones to tell apart, and an easier
// picture.

import {
  drawImageToCanvas,
  getLastImage,
  showStatus,
  setFiltroIgnorado,
  setFillSuspended,
} from "../core/pipeline.js";
import { frame } from "../core/frame.js";
import { t, text, speechLang, formatNumber } from "../core/i18n.js";
import { speak, speechSupported } from "../core/speech.js";
import { setQuadrantMode, isQuadrantMode } from "./grid.js";
import {
  beginSimulatedSegmentation,
  setSimulatedSegmentation,
  clearSimulatedSegmentation,
  retomarMascaraReal,
} from "./deeplab.js";
import {
  NIVEIS,
  FORMAS,
  CLASSE,
  CORES,
  pintaForma,
} from "./trainingShapes.js";

// The training pictures are square, so a circle is a circle.
const LADO = 640;

let ligado = false;
let nivel = 0;
let indice = 0;

let trainOn = null;
let levelsEl = null;
let badge = null;
let liveEl = null;
let levelEl = null;
let imageEl = null;
let levelsReadEl = null;

// What was on the stage before the training took it over.
let imagemGuardada = null;
let imagemDoTreino = null;
let quadranteGuardado = false;
let levelsGuardados = null;
let minAreaGuardado = null;
let segGuardado = null;

export function isTrainingOn() {
  return ligado;
}

/** The name of the level, in the language in use. */
export function trainingLevelName() {
  return text(NIVEIS[nivel].nome);
}

/** What the middle of the arrow cross shows: the picture and the level. */
export function trainingHub() {
  const imagens = NIVEIS[nivel].imagens;
  return {
    position: `${formatNumber(indice + 1)}/${formatNumber(imagens.length)}`,
    level: trainingLevelName(),
    image: indice + 1,
    total: imagens.length,
  };
}

// ---- The picture and its mask ----

function constroiImagem() {
  const nivelActual = NIVEIS[nivel];
  const imagem = nivelActual.imagens[indice];

  const canvas = document.createElement("canvas");
  canvas.width = LADO;
  canvas.height = LADO;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const fundo = nivelActual.fundo;
  ctx.fillStyle = `rgb(${fundo}, ${fundo}, ${fundo})`;
  ctx.fillRect(0, 0, LADO, LADO);
  for (const forma of imagem.formas) pintaForma(ctx, forma, LADO, LADO, nivelActual.niveis);

  return canvas;
}

// The mask, painted with the same brush as the picture: the background first,
// then every shape in the order of the picture, so the one on top is the last
// one painted and the one that wins. The pixels are then read back, and each
// one names its class.
//
// The colours here are the flat colours of the classes, not the brightness of
// the level: the mask is what the legend, the readout and the spoken name read,
// and a class has one colour there whatever the brightness of the shape is.
//
// The result has the same shape as the map the model hands over, so the rest
// of the app cannot tell the difference.
function constroiMascara(lado) {
  const nivelActual = NIVEIS[nivel];
  const imagem = nivelActual.imagens[indice];
  const tamanho = Math.max(1, Math.round(lado));

  const canvas = document.createElement("canvas");
  canvas.width = tamanho;
  canvas.height = tamanho;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;

  // The background of the mask is the background of the picture, in its own
  // gray: the legend lists it, and the swatch has to be the gray that is there.
  const cinzaFundo = Number.isFinite(nivelActual.fundo)
    ? nivelActual.fundo
    : (CORES[CLASSE.fundo] || [64, 64, 64])[0];
  const fundo = [cinzaFundo, cinzaFundo, cinzaFundo];
  ctx.fillStyle = corCss(fundo);
  ctx.fillRect(0, 0, tamanho, tamanho);
  for (const forma of imagem.formas) {
    pintaForma(ctx, forma, tamanho, tamanho, nivelActual.niveis, CORES[CLASSE[forma.tipo]]);
  }

  // The class of each colour. Only the classes this picture has are on the
  // list: the legend of the panel shows the shapes that are really there.
  const classNames = [CLASSE.fundo, ...FORMAS.map((tipo) => CLASSE[tipo])];
  const presentes = new Set([CLASSE.fundo]);
  for (const forma of imagem.formas) presentes.add(CLASSE[forma.tipo]);

  const legend = {};
  const classeDaCor = new Map();
  for (const [classId, nome] of classNames.entries()) {
    if (!presentes.has(nome)) continue;
    const cor = nome === CLASSE.fundo ? fundo : CORES[nome] || [128, 128, 128];
    legend[nome] = cor;
    classeDaCor.set((cor[0] << 16) | (cor[1] << 8) | cor[2], classId);
  }

  // Every class of this mask is certain of itself: the training knows exactly
  // what it drew.
  const confidenceByColor = new Map();
  for (const chave of classeDaCor.keys()) confidenceByColor.set(chave, 1);

  const pintura = ctx.getImageData(0, 0, tamanho, tamanho);
  const data = pintura.data;
  const total = tamanho * tamanho;
  const classMap = new Int32Array(total);
  const confidenceMap = new Float32Array(total).fill(1);

  // The edges of the shapes are antialiased, and there the pixel is a mix of
  // the colour of the shape and the colour of what is under it. The nearest of
  // the two is the one that is read: a pixel of edge either way is a pixel
  // nobody probes, and the class next to it is the same.
  const lista = [...classeDaCor].map(([chave, classId]) => ({
    r: (chave >> 16) & 255,
    g: (chave >> 8) & 255,
    b: chave & 255,
    classId,
  }));

  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    let classId = classeDaCor.get(
      (data[i] << 16) | (data[i + 1] << 8) | data[i + 2],
    );
    if (classId === undefined) {
      let melhor = 0;
      let perto = Infinity;
      for (const cor of lista) {
        const dr = data[i] - cor.r;
        const dg = data[i + 1] - cor.g;
        const db = data[i + 2] - cor.b;
        const d = dr * dr + dg * dg + db * db;
        if (d < perto) {
          perto = d;
          melhor = cor.classId;
        }
      }
      classId = melhor;
    }
    classMap[p] = classId;
  }

  return {
    width: tamanho,
    height: tamanho,
    segmentationMap: data,
    confidenceMap,
    classMap,
    classNames,
    legend,
    confidenceByColor,
  };
}

function corCss(cor) {
  return `rgb(${cor[0]}, ${cor[1]}, ${cor[2]})`;
}

// ---- The settings the training borrows ----

// The quantization levels are what the difficulty changes: fewer levels, fewer
// tones to tell apart. The training pictures are drawn on that grid already -
// every shape sits on a level of the filter it comes with - so the picture and
// the tones agree without the filter running over them.
function aplicaNiveis() {
  if (!levelsEl) return;
  const quantos = NIVEIS[nivel].niveis;
  if (parseInt(levelsEl.value, 10) === quantos) return;
  levelsEl.value = String(quantos);
  levelsEl.dispatchEvent(new Event("input", { bubbles: true }));
}

// The training keeps every shape on the mask: a shape hidden by the minimum
// area would be a shape the exercise could not find.
function aplicaMinArea() {
  const el = document.getElementById("segMinArea");
  if (!el) return;
  if (parseFloat(el.value) === 0) return;
  el.value = "0";
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

function restauraMinArea() {
  const el = document.getElementById("segMinArea");
  if (!el || minAreaGuardado === null) return;
  el.value = String(minAreaGuardado);
  el.dispatchEvent(new Event("input", { bubbles: true }));
  minAreaGuardado = null;
}

// The mask of the training is the right one, so the mask has to be on: the
// exercise is about reading shapes, and the simulated mask says which shape
// is under the probe.
function ligaMascara() {
  const el = document.getElementById("segOn");
  if (!el) return;
  segGuardado = el.checked;
  if (el.checked) return;
  // The flag is already up: the change does not send the model to work.
  el.checked = true;
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

function restauraMascara() {
  const el = document.getElementById("segOn");
  if (!el || segGuardado === null) return;
  const antes = el.checked;
  el.checked = segGuardado;
  // Only a real change sends the model to work: the switch was already on,
  // and the mask that comes back is the one of the photograph that was here.
  if (el.checked !== antes) el.dispatchEvent(new Event("change", { bubbles: true }));
  segGuardado = null;
}

// ---- What is on the stage ----

function mostraImagem() {
  const canvas = constroiImagem();
  if (!canvas) return;

  // The flag goes up BEFORE the picture: the model must not run on a training
  // picture, and the mask of the photograph that was here must not be wiped.
  beginSimulatedSegmentation();
  drawImageToCanvas(canvas);
  imagemDoTreino = canvas;

  // The frame took the size of the picture: the mask is built at that size,
  // so the shapes sit exactly on the pixels they were drawn for.
  setSimulatedSegmentation(
    constroiMascara(frame.width),
    frame.width,
    frame.height,
  );

  sincroniza();
}

function sincroniza() {
  const nivelActual = NIVEIS[nivel];
  const total = nivelActual.imagens.length;
  const nome = trainingLevelName();
  const posicao = `${formatNumber(indice + 1)}/${formatNumber(total)}`;

  if (badge) {
    badge.textContent = `${text("Training")} · ${nome} · ${posicao}`;
    badge.hidden = false;
  }
  if (levelEl) levelEl.textContent = nome;
  if (imageEl) imageEl.textContent = posicao;
  if (levelsReadEl) levelsReadEl.textContent = formatNumber(nivelActual.niveis);

  if (liveEl) {
    liveEl.textContent = t("train.live.changed", {
      level: nome,
      image: formatNumber(indice + 1),
      total: formatNumber(total),
    });
  }

  // Who cannot see the screen hears what changed: the level and the picture.
  // The shapes are not said - they are what the exercise asks for.
  if (speechSupported() && document.getElementById("voiceGuidance")?.checked) {
    speak(
      t("train.live.changed", {
        level: nome,
        image: formatNumber(indice + 1),
        total: formatNumber(total),
      }),
      { lang: speechLang() },
    );
  }

  // The arrows and the middle of the cross show the new state.
  document.dispatchEvent(new CustomEvent("handsight:train"));
}

// ---- The mode ----

function entraNoTreino() {
  ligado = true;
  nivel = 0;
  indice = 0;

  // The sensor simulation goes away before the picture comes in: the picture
  // is painted, and then it is shown as it is.
  setFiltroIgnorado(true);
  // Training pictures are drawn to be seen whole: the fill stays out of the
  // way until the training ends.
  setFillSuspended(true);

  imagemGuardada = getLastImage();
  quadranteGuardado = isQuadrantMode();
  // The four arrows belong to the training now, and the block of the grid
  // would be one more thing to keep straight.
  if (quadranteGuardado) setQuadrantMode(false);

  levelsEl = levelsEl || document.getElementById("levels");
  if (levelsEl) {
    levelsGuardados = parseInt(levelsEl.value, 10);
    aplicaNiveis();
  }

  const minAreaEl = document.getElementById("segMinArea");
  if (minAreaEl) {
    minAreaGuardado = parseFloat(minAreaEl.value);
    aplicaMinArea();
  }

  // The flag comes up first: from here on the model stays out of the way.
  beginSimulatedSegmentation();
  ligaMascara();

  aplicaNiveis();
  mostraImagem();
  showStatus(t("train.on"), 2200);
}

function saiDoTreino({ restaurarImagem = true } = {}) {
  if (!ligado) return;
  ligado = false;

  // The photograph that comes back is a photograph again: the sensor
  // simulation returns with it, and the picture is filtered once more.
  setFiltroIgnorado(false);
  // The stage is a picture again: the fill setting returns too.
  setFillSuspended(false);

  // The photograph only goes back if it is still the one that was there: a new
  // picture loaded during the training owns the stage now. With no photograph
  // to go back to (the stage started empty, without a picture), the training
  // picture stays on the stage - it is a picture like any other.
  const aindaENosso = getLastImage() === imagemDoTreino;
  if (restaurarImagem && aindaENosso && imagemGuardada) {
    // The flag is still up, so the picture goes back without the model
    // running on it: the mask of that photograph is dealt with right after.
    drawImageToCanvas(imagemGuardada);
  }

  if (aindaENosso) {
    // The mask goes back to the model's: the picture that comes next is the
    // one that was here, and it has to be segmented for real.
    clearSimulatedSegmentation();
  } else {
    // A new photograph: the mask that was kept aside belongs to the old one,
    // so it goes away and the model reads the new frame.
    retomarMascaraReal();
  }

  if (levelsEl && levelsGuardados !== null) {
    levelsEl.value = String(levelsGuardados);
    levelsEl.dispatchEvent(new Event("input", { bubbles: true }));
    levelsGuardados = null;
  }
  restauraMinArea();
  restauraMascara();

  imagemGuardada = null;
  imagemDoTreino = null;

  if (quadranteGuardado) setQuadrantMode(true);
  quadranteGuardado = false;

  if (badge) badge.hidden = true;
  if (liveEl) liveEl.textContent = "";

  document.dispatchEvent(new CustomEvent("handsight:train"));
  showStatus(t("train.off"), 2200);
}

export function setTraining(on) {
  const novo = !!on;
  if (novo === ligado) return ligado;

  if (novo) entraNoTreino();
  else saiDoTreino();

  if (trainOn && trainOn.checked !== ligado) trainOn.checked = ligado;
  return ligado;
}

// ---- The arrows ----

/**
 * The arrows of the training: left and right change the picture, up and down
 * change the difficulty. Up is the harder level - the ladder metaphor.
 */
export function trainingArrow(name) {
  if (!ligado) return false;

  const imagens = NIVEIS[nivel].imagens;

  if (name === "left" || name === "right") {
    const passo = name === "right" ? 1 : -1;
    indice = (indice + passo + imagens.length) % imagens.length;
  } else if (name === "up" || name === "down") {
    const passo = name === "up" ? 1 : -1;
    const novo = Math.max(0, Math.min(NIVEIS.length - 1, nivel + passo));
    if (novo === nivel) return true;
    nivel = novo;
    // The new level brings its own pictures: the first one is the start.
    indice = 0;
    aplicaNiveis();
  } else {
    return false;
  }

  mostraImagem();
  return true;
}

export function initTraining() {
  trainOn = document.getElementById("trainOn");
  badge = document.getElementById("trainBadge");
  liveEl = document.getElementById("train-live");
  levelEl = document.getElementById("trainLevel");
  imageEl = document.getElementById("trainImage");
  levelsReadEl = document.getElementById("trainLevelsVal");
  levelsEl = document.getElementById("levels");

  trainOn?.addEventListener("change", () => setTraining(trainOn.checked));

  // A photograph loaded while the training is on takes the stage back: the
  // exercise is over, and the mask of the new picture has to be the real one.
  document.addEventListener("handsight:imageloaded", () => {
    if (!ligado) return;
    saiDoTreino({ restaurarImagem: false });
    if (trainOn) trainOn.checked = false;
  });

  // A language change rewrites the names: the level, the badge and the
  // sentence the live region says.
  document.addEventListener("handsight:locale", () => {
    if (!ligado) return;
    sincroniza();
  });
}
