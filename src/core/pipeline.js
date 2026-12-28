// Image loading and the grayscale / colour filter pipeline.
//
// The picture keeps its own pixels: it is processed at its own resolution,
// capped so the filters stay quick, and it is never turned or squeezed. The
// canvas takes the shape of the screen, and the picture is fitted inside it.

import defaultLandscapeUrl from "../assets/canadian-rockies-river.jpg";
import { t } from "./i18n.js";
import {
  frame,
  computeFrameSize,
  setFrameSize,
  fitBox,
  effectiveKernel,
  display,
  displaySize,
  shouldTurn,
} from "./frame.js";
import { medianFilterSteps } from "./median.js";
import { medir, medido, acumular } from "./perf.js";
import { gpuViva, aoVoltarGPU } from "./gpuSonda.js";

// One canvas now: the stage shows a single picture, the simulated sensor
// output. The reference canvas is gone; the remote chooses the quadrant mode.
export const fCanvas = document.getElementById("filtered");
// The grid used to sit over the reference canvas; it now sits over this one.
export const oCanvas = fCanvas;

// O PALCO VIVE NA MEMORIA DO CPU.
//
// Este e o canvas que mostra a fotografia ao utilizador, e a fotografia e o
// que nao pode desaparecer. Com um canvas acelerado pela GPU, a morte do
// processo grafico do browser (o que acontece neste telefone quando o motor
// cria a sessao do WebGPU e o driver Vulkan da Adreno crasha) descarta a
// superficie de desenho: o canvas fica VAZIO, e repintar nao resolve - o
// contexto esta morto e as pinturas vao para o vazio.
//
// Com `willReadFrequently`, o Chrome guarda o canvas na memoria do CPU: o
// crash da GPU nao lhe toca, a fotografia continua no ecra, e a leitura de
// pixeis (a sentinela da vigia) deixa de passar pela GPU - o que era
// exactamente o que travava a thread principal enquanto o telefone
// reiniciava o processo grafico.
//
// O preco e uma pintura na CPU em vez de na GPU. O palco mostra uma
// fotografia (e, no ao vivo, cinco quadros por segundo) - trabalho que um
// Snapdragon 665 faz sem|esforco, e que nao vale a pena arriscar a fotografia
// por causa de um driver que crasha.
export const fCtx = fCanvas.getContext("2d", { willReadFrequently: true });

const levelsInput = document.getElementById("levels");
const kernelInput = document.getElementById("kernel");
const levelsVal = document.getElementById("levelsVal");
const kernelVal = document.getElementById("kernelVal");
const colourSwitch = document.getElementById("colourOn");
const filterSwitch = document.getElementById("filterOn");
const whiteBalanceSwitch = document.getElementById("whiteBalance");
const statusDiv = document.getElementById("status");

let baseImageData = null;
let filteredImageData = null;
// A frame filtrada do ao vivo e reciclada: um ImageData do tamanho da frame,
// reescrito a cada quadro em vez de um novo objeto por quadro.
let liveFilteredImageData = null;
let lastImage = null;
let filterTimer = null;
let filterToken = 0;
let statusTimer = null;
let layoutTimer = null;

// The enlarged block, in frame pixels. Null means the whole picture.
let crop = null;

// Fill mode: the picture and the live camera cover the whole canvas, cropping
// the excess at the edges, instead of fitting inside it with empty bands.
// On by default; only an explicit off (stored "0") fits the whole picture.
let fillMode = true;
// Training pictures are drawn to be seen whole: while their synthetic shapes
// are on the stage the fill stays out of the way.
let fillSuspenso = false;
const FILL_STORAGE_KEY = "handsight-fill";

// O estado do processamento ao vivo, declarado com o RESTO do estado do
// modulo: mais abaixo, `drawImageToCanvas` le-o - e uma declaracao `const`
// depois do primeiro uso e uma zona morta à espera de uma ordem de import
// que a dispare.
const liveFx = {
  ligado: false,
  largura: 0,
  altura: 0,
  quadros: 0,
  desde: 0,
  emCurso: false,
};

// The filter is a simulation of a camera sensor over a PHOTOGRAPH: it
// neutralises the lighting, smooths the grain and posterises the tones. A
// synthetic picture - the training mode draws flat shapes on a flat
// background, each one already sitting on the tone level the exercise asks
// for - has nothing to simulate, and the chain only damages it: white balance
// shifts the channels of a pink shape, the posterisation snaps its luminance,
// and the pink the legend and the spoken name promise comes out gray on the
// stage. While this flag is up the picture is shown exactly as it was drawn.
let filtroIgnorado = false;

/** Shows the picture as it is, without the sensor simulation. */
export function setFiltroIgnorado(on) {
  const next = !!on;
  if (next === filtroIgnorado) return;
  filtroIgnorado = next;
  // The picture that is on the stage has to be redone: with the flag going up
  // it goes back to what it was, and with it coming down it is filtered again.
  applyFilter();
}

// The live camera feed, when it is on. While it is set, the canvas shows the
// video exactly as it is: not filtered, not measured, not segmented. It is the
// camera, live - until the picture is captured, and then it is an ordinary
// picture again, with the ordinary process. The exception is the live
// processing (liveFx): when it is on, the stage shows the FILTERED frame.
let liveVideo = null;
let liveTimer = 0;

// ---- O quadro novo da camera ----
//
// A camera entrega 30 quadros por segundo; o ecra pede 60. O `currentTime` do
// video NAO serve para saber se chegou um quadro novo: numa stream da camera
// ele avanca a 60 - o relogio da media corre a 60 mesmo quando a imagem so
// muda a 30. Medido: 60 mudancas de `currentTime` por segundo para 30 mudancas
// de imagem. A camera estava a ser tratada DUAS vezes por cada quadro novo -
// metade do trabalho do ciclo ao vivo deitada fora.
//
// A chegada de um quadro verdadeiro diz-se de tres maneiras, por ordem:
//   1. `requestVideoFrameCallback`: o browser avisa quando um quadro novo foi
//      apresentado (Chrome e derivados);
//   2. a contagem de quadros descodificados (`getVideoPlaybackQuality`);
//   3. o `currentTime`, como ultimo recurso - e o que ha em quem nao tem as
//      outras duas.
let quadroPronto = false;
let idUltimoQuadro = -1;
let tempoMedia = -1;
// Quando foi visto o ultimo quadro novo. Serve de rede de seguranca: se o
// browser deixar de avisar, passamos a contar os quadros descodificados, e
// depois o relogio da media.
let ultimoQuadroTempo = 0;

function preparaQuadros(video) {
  quadroPronto = false;
  idUltimoQuadro = -1;
  tempoMedia = -1;
  ultimoQuadroTempo = performance.now();
  if (typeof video.requestVideoFrameCallback !== "function") return;
  const aoQuadro = () => {
    // O video trocou (ou a camera fechou): esta cadeia morre aqui.
    if (liveVideo !== video) return;
    quadroPronto = true;
    video.requestVideoFrameCallback(aoQuadro);
  };
  video.requestVideoFrameCallback(aoQuadro);
}

// Quantos quadros o browser ja descodificou deste video? `null` quando nao
// sabe.
function contagemDeQuadros(video) {
  if (typeof video.getVideoPlaybackQuality !== "function") return null;
  const qualidade = video.getVideoPlaybackQuality();
  const total = qualidade && qualidade.totalVideoFrames;
  return typeof total === "number" && total > 0 ? total : null;
}

// Houve um quadro novo desde a ultima vez? Devolve `true` e gasta o quadro.
function quadroNovo() {
  const video = liveVideo;
  if (!video) return false;

  // 1. O browser avisou que um quadro novo foi apresentado.
  if (quadroPronto) {
    quadroPronto = false;
    ultimoQuadroTempo = performance.now();
    const total = contagemDeQuadros(video);
    if (total !== null) idUltimoQuadro = total;
    return true;
  }

  // 2. A rede de seguranca: se o aviso parou, conta-se.
  const agora = performance.now();
  if (agora - ultimoQuadroTempo < 400) return false;

  const total = contagemDeQuadros(video);
  if (total !== null && total !== idUltimoQuadro) {
    idUltimoQuadro = total;
    quadroPronto = false;
    ultimoQuadroTempo = agora;
    return true;
  }

  // 3. Ultimo recurso: o relogio da media, que anda a 60 mesmo quando a
  //    imagem so muda a 30. Serve para a camera nunca ficar parada.
  if (video.currentTime === tempoMedia) return false;
  tempoMedia = video.currentTime;
  ultimoQuadroTempo = agora;
  return true;
}

/** A camera esta ligada neste momento? */
export function isCameraLive() {
  return liveVideo !== null;
}

/**
 * Põe o video da camera no palco (ou tira-o).
 *
 * Com o video no palco, o frame toma a forma do video - a imagem fica no
 * canvas como uma foto fica - e o canvas e repintado a cada quadro. Sem o
 * video, a fotografia que estava la volta para o sitio.
 */
export function setLiveVideo(video) {
  const estavaLigada = liveVideo !== null;
  liveVideo = video;

  if (liveTimer) {
    cancelAnimationFrame(liveTimer);
    liveTimer = 0;
  }

  if (video) {
    const size = computeFrameSize(video.videoWidth, video.videoHeight);
    setFrameSize(size.width, size.height);
    crop = null;
    preparaQuadros(video);
    layoutCanvases();

    const tick = () => {
      if (!liveVideo) return;
      // Um mesmo relogio para os dois estados do palco: com o ao vivo
      // ligado, cada volta do relogio trata de um quadro; sem ele, volta so a
      // repintar o video cru. Um relogio, e nao dois, para a camera nunca ter
      // dois ciclos a correr.
      if (!quadroNovo()) {
        liveTimer = requestAnimationFrame(tick);
        return;
      }
      if (liveFx.ligado) cicloAoVivo();
      else drawFiltered();
      liveTimer = requestAnimationFrame(tick);
    };
    liveTimer = requestAnimationFrame(tick);
    return;
  }

  if (!estavaLigada) return;
  // A fotografia que estava no palco antes da camera: volta, com a sua forma.
  if (lastImage) {
    const size = computeFrameSize(
      lastImage.naturalWidth || lastImage.width,
      lastImage.naturalHeight || lastImage.height,
    );
    setFrameSize(size.width, size.height);
    layoutCanvases();
  }
}

// The processed frame lives in an offscreen canvas: it is what the reading
// canvas draws and what the tone reading measures.
const frameCanvas = document.createElement("canvas");
const frameCtx = frameCanvas.getContext("2d", { willReadFrequently: true });


// Where the visible picture sits inside the canvas, in CSS pixels, and the
// device pixel ratio the canvas was sized for. In fill mode the visible
// picture is the whole canvas; in contain mode it is the fitted rectangle.
const rect = { x: 0, y: 0, width: 0, height: 0 };
// The full picture as drawn, in the same CSS pixels relative to the canvas.
// In contain mode it equals rect. In fill mode it is the whole active region
// (the picture or the selected block) drawn at cover scale, centred on the
// canvas: it can extend past the canvas edges, and the plate clips it. The
// grid reads it so its blocks stay over the picture's own pixels.
const pictureRect = { x: 0, y: 0, width: 0, height: 0 };
// The canvas box the geometry was last measured for, in CSS pixels.
const viewBox = { width: 0, height: 0 };
let ratio = 1;

// Per-channel gains for the illuminant of the loaded image. Recomputed once per
// image: one extra pass over the frame is far cheaper than repainting.
const NEUTRAL_GAINS = Object.freeze({ r: 1, g: 1, b: 1 });
// Fraction of the estimated correction that is actually applied. A full
// correction pulls genuinely cool subjects (blue sky, water, snow in shadow)
// towards gray and tints them warm in return; a partial one removes a lighting
// cast while keeping the scene's own colour balance.
const AWB_STRENGTH = 0.6;
let whiteGains = NEUTRAL_GAINS;

export function hasImage() {
  return baseImageData !== null;
}

export function getBaseImageData() {
  return baseImageData;
}

export function getFilteredImageData() {
  return filteredImageData;
}

export function getLastImage() {
  return lastImage;
}

// Where the visible picture sits inside the canvas, in CSS pixels. There is
// one canvas now: the argument is only kept so the modules that still name
// the old two keep reading it.
export function getImageRect() {
  return rect;
}

// The full picture as drawn, in CSS pixels relative to the canvas. It may
// extend past the canvas in fill mode.
export function getPictureRect() {
  return pictureRect;
}

// The active region: the enlarged block, or the whole picture when nothing is
// selected.
function baseRegion() {
  if (crop) return crop;
  return { sx: 0, sy: 0, sw: frame.width, sh: frame.height };
}

// Fill mode: the biggest centred part of the active region whose
// display-oriented shape matches the canvas. Drawing this region into the
// whole canvas is the same as object-fit: cover, and it keeps every consumer
// (probe, masks, reading, sweep) in the same frame coordinates.
function coverRegion(base) {
  if (!viewBox.width || !viewBox.height) return base;
  const canvasAspect = viewBox.width / viewBox.height;
  const dispW = display.turn ? base.sh : base.sw;
  const dispH = display.turn ? base.sw : base.sh;
  if (!dispW || !dispH) return base;
  const aspect = dispW / dispH;
  if (Math.abs(aspect - canvasAspect) < 1e-6) return base;
  // Um bloco escolhido na grelha é arredondado a pixéis inteiros: até 1 px
  // em cada lado, ou seja até ~2 px na largura para a forma do canvas. Essa
  // diferença não é um desvio a cortar; sem esta margem o bloco escolhido
  // voltava a ser recortado numa fracção de pixel e deixava de ser exatamente
  // a célula que estava à vista.
  if (Math.abs(dispW - dispH * canvasAspect) <= 2) return base;

  // Fractions of the base region that stay visible. When the display is
  // turned, the display width runs along the frame height and the display
  // height along the frame width.
  const fx = aspect > canvasAspect ? (dispH * canvasAspect) / dispW : 1;
  const fy = aspect > canvasAspect ? 1 : (dispW / canvasAspect) / dispH;
  const keepW = display.turn ? fy : fx;
  const keepH = display.turn ? fx : fy;
  const sw = base.sw * keepW;
  const sh = base.sh * keepH;
  return {
    sx: base.sx + (base.sw - sw) / 2,
    sy: base.sy + (base.sh - sh) / 2,
    sw,
    sh,
  };
}

export function isFillMode() {
  return fillMode && !fillSuspenso;
}

// The region shown on the stage when no block is selected: the whole frame,
// or, in fill mode, the centred part of it that covers the canvas. The
// quadrant grid divides this region, so the cells on screen are equal parts
// of what the user actually sees.
export function getWholeRegion() {
  const whole = { sx: 0, sy: 0, sw: frame.width, sh: frame.height };
  return isFillMode() ? coverRegion(whole) : whole;
}

// The enlarged block, in frame pixels, or the whole picture when nothing is
// selected. In fill mode it is the part of that region that covers the canvas.
export function getCrop() {
  const base = baseRegion();
  if (!isFillMode()) return base;
  return coverRegion(base);
}

// Shows one block enlarged. The crop is in frame pixels, so the mask and the
// tone reading keep pointing at the same part of the picture.
export function setCrop(next) {
  const value = next ? { ...next } : null;
  const same =
    (value === null && crop === null) ||
    (value !== null &&
      crop !== null &&
      value.sx === crop.sx &&
      value.sy === crop.sy &&
      value.sw === crop.sw &&
      value.sh === crop.sh);
  if (same) return;
  crop = value;
  // The visible region and the picture box both depend on the active region,
  // so the layout is measured again instead of only repainted.
  layoutCanvases();
}

export function showStatus(message, duration = 2000) {
  if (!statusDiv) return;
  clearTimeout(statusTimer);
  statusDiv.textContent = message;
  statusTimer = setTimeout(() => {
    statusDiv.textContent = "";
  }, duration);
}

export function getLevels() {
  let value = parseInt(levelsInput.value, 10);
  if (!Number.isFinite(value)) value = 6;
  value = Math.max(2, Math.min(12, value));
  levelsInput.value = String(value);
  levelsVal.textContent = String(value);
  return value;
}

export function getKernel() {
  let value = parseInt(kernelInput.value, 10);
  if (!Number.isFinite(value)) value = 10;
  value = Math.max(1, Math.min(15, value));
  kernelInput.value = String(value);
  kernelVal.textContent = String(value);
  return value;
}

/**
 * O estado do palco, em números, para descobrir porque é que a fotografia
 * está invisível num aparelho onde ela devia estar pintada.
 *
 * Corre na consola do telefone (`chrome://inspect`) no momento em que o palco
 * está em branco, e devolve: onde a foto está encaixada, quantos pixéis do
 * canvas têm conteúdo, o que está por cima dela no centro, se há máscara e
 * onde ela está, e as variáveis CSS que a posicionam. Medir é a única maneira
 * de separar "não foi pintada" de "foi pintada e está tapada".
 */
export function palcoDebug() {
  const box = fCanvas.getBoundingClientRect();
  const ctx2 = fCtx;

  let opacos = 0;
  let amostras = 0;
  try {
    const dados = ctx2.getImageData(0, 0, fCanvas.width, fCanvas.height).data;
    for (let i = 3; i < dados.length; i += 4 * 53) {
      amostras += 1;
      if (dados[i] > 0) opacos += 1;
    }
  } catch {
    // Canvas não legível (falta de memória, por exemplo): fica registado.
  }

  const cx = Math.round(box.left + box.width / 2);
  const cy = Math.round(box.top + box.height / 2);
  const pilha = document.elementsFromPoint(cx, cy).map((el) =>
    el.id ? `#${el.id}` : el.className || el.tagName,
  );
  const mask = document.getElementById("segMask");
  const mascaraCaixa = mask ? mask.getBoundingClientRect() : null;
  const plate = fCanvas.closest(".plate");
  const vars = plate ? getComputedStyle(plate) : null;

  return {
    // Onde a foto está encaixada, em pixéis CSS.
    rect: { ...rect },
    // Se o modo preencher está ligado, e a caixa da imagem inteira desenhada.
    preenchimento: isFillMode(),
    imagemInteira: { ...pictureRect },
    // O tamanho do canvas (o que a foto é desenhada).
    canvas: { w: fCanvas.width, h: fCanvas.height },
    caixa: { w: Math.round(box.width), h: Math.round(box.height), top: Math.round(box.top) },
    virado: display.turn,
    // Se a maior parte disto for 0, a foto NÃO foi pintada.
    pixeisComConteudo: `${opacos}/${amostras}`,
    // O que está por cima do centro do palco: se não for #filtered, algo tapa.
    noCentro: pilha[0] || null,
    pilhaNoCentro: pilha.slice(0, 5),
    // A máscara: se existir e estiver visível fora do rect, é ela que tapa.
    mascara: mask
      ? {
          hidden: mask.hidden,
          bitmap: { w: mask.width, h: mask.height },
          caixa: mascaraCaixa
            ? {
                x: Math.round(mascaraCaixa.x),
                y: Math.round(mascaraCaixa.y),
                w: Math.round(mascaraCaixa.width),
                h: Math.round(mascaraCaixa.height),
              }
            : null,
          opacidade: getComputedStyle(mask).opacity,
        }
      : null,
    vars: vars
      ? {
          left: vars.getPropertyValue("--img-left"),
          top: vars.getPropertyValue("--img-top"),
          width: vars.getPropertyValue("--img-width"),
          height: vars.getPropertyValue("--img-height"),
        }
      : null,
    // As camadas de imagem: sem estas, não há nada para pintar.
    temFiltrada: Boolean(filteredImageData),
    temFotografia: Boolean(lastImage),
    // A última tentativa de pintura: com isto sabe-se se o palco ficou em
    // branco porque não houve caminho, porque a origem veio vazia ou porque o
    // desenho falhou.
    ultimaPintura,
  };
}

// ===== Filters =====

function grayscaleLevels(imgData, levels) {
  const d = imgData.data;
  const step = 255 / (levels - 1);
  for (let i = 0; i < d.length; i += 4) {
    const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const q = Math.round(g / step) * step;
    d[i] = d[i + 1] = d[i + 2] = q;
  }
}

// Colours the tone levels with the real hue of each pixel.
//
// The luminance is snapped to one of the "levels" steps, exactly like the gray
// path, and the three colour channels are then rescaled so the luminance lands
// on that step. Because the ratios between the channels are preserved, the hue
// survives untouched: whatever the number of levels, the pixel keeps the real
// colour and only its brightness steps become coarser.
function quantizeToneWithColour(imgData, levels) {
  const d = imgData.data;
  const step = 255 / (levels - 1);
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;

    if (luma <= 0) continue; // pure black has no hue to carry
    const q = Math.round(luma / step) * step;
    if (q === luma) continue; // already resting on a level

    const top = Math.max(r, g, b);
    // Scaling the three channels together keeps their ratios, so the hue and
    // the saturation of the pixel survive untouched. The ratio is capped by the
    // brightest channel: a saturated colour cannot physically reach the top
    // levels, and clipping it there would drag its hue sideways.
    const scale = Math.min(q / luma, 255 / top);
    d[i] = r * scale;
    d[i + 1] = g * scale;
    d[i + 2] = b * scale;
  }
}

// ===== Auto white balance =====

// Gray-World estimate of the lighting: the average of pixels that are probably
// neutral (mid-to-bright, low saturation) gives the colour cast, and the gains
// that neutralise it. Restricting the sample keeps a large colourful subject
// from dragging the estimate towards its own hue, and clamping keeps the
// correction believable for images that are already balanced. Images with no
// usable neutral sample fall back to the plain average.
export function computeWhiteGains(data, passo = 1) {
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;
  // O ao vivo le uma amostra em cada N pixels: a media sobre dezenas de milhar
  // de amostras e tao firme como sobre o milhao, e o varrimento da frame
  // inteira a cada quadro era uma das contas que segurava a camera.
  const salto = Math.max(1, Math.floor(passo)) * 4;

  for (let i = 0; i < data.length; i += salto) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 510;
    const sat = max === min ? 0 : l > 0.5 ? (max - min) / (510 - max - min) : (max - min) / (max + min);

    if (l < 0.2 || l > 0.95 || sat >= 0.5) continue;
    sumR += r;
    sumG += g;
    sumB += b;
    count++;
  }

  if (count < 50) {
    sumR = sumG = sumB = count = 0;
    for (let i = 0; i < data.length; i += salto) {
      sumR += data[i];
      sumG += data[i + 1];
      sumB += data[i + 2];
      count++;
    }
    if (count === 0) return NEUTRAL_GAINS;
  }

  const target = (sumR + sumG + sumB) / (3 * count);
  if (!target) return NEUTRAL_GAINS;

  const mix = (sum) => {
    const ratio = target / (sum / count);
    const clamped = Math.min(1.6, Math.max(0.6, ratio));
    return 1 + (clamped - 1) * AWB_STRENGTH;
  };
  return { r: mix(sumR), g: mix(sumG), b: mix(sumB) };
}

// Marks the gains as neutral when the correction would be imperceptible, so
// balanced images skip the extra pass entirely.
function isNeutral({ r, g, b }) {
  return Math.abs(r - 1) < 0.02 && Math.abs(g - 1) < 0.02 && Math.abs(b - 1) < 0.02;
}

function applyWhiteBalance(imgData) {
  const { r, g, b } = whiteGains;
  if (isNeutral(whiteGains)) return;
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = d[i] * r;
    d[i + 1] = d[i + 1] * g;
    d[i + 2] = d[i + 2] * b;
  }
}

// ===== Layout =====

// The canvas takes the space the screen gives it. The backing store follows
// the device pixel ratio, so the picture is drawn at the resolution it is
// shown at.
function sizeCanvas(canvas, box) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
  const width = Math.max(1, Math.round(box.width * ratio));
  const height = Math.max(1, Math.round(box.height * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  return ratio;
}

// Draws a rectangle of the frame into a box of the canvas.
//
// When the display is turned, the source is drawn a quarter turn
// counterclockwise: the top left of the picture ends up at the bottom left of
// the box, and the picture fills the box in the shape it has on the screen.
// The target and the source rectangle are in the units of the canvas they are
// drawn on.
// `radius` rounds the corners of what is drawn, in those same units: the photo
// lives INSIDE the canvas, with the letterbox bands around it, so the radius of
// the card never reaches it - the rounding has to happen in the drawing.
export function drawFrameInto(ctx, source, sourceRect, target, radius = 0) {
  const { sx, sy, sw, sh } = sourceRect;
  const canto = Math.max(0, Math.min(radius, target.width / 2, target.height / 2));
  const arredonda = canto > 0 && typeof ctx.roundRect === "function";

  // O save e o restore andam sempre juntos, mesmo quando o desenho falha no
  // meio. Sem o finally, um drawImage que deite erro deixaria a rotação e a
  // escala do contexto a escorrer para a pintura seguinte - e a fotografia
  // passaria a ser desenhada fora do ecrã, sem nada na consola a dizê-lo.
  ctx.save();
  try {
    if (arredonda) {
      ctx.beginPath();
      ctx.roundRect(target.x, target.y, target.width, target.height, canto);
      ctx.clip();
    }

    if (!display.turn) {
      ctx.drawImage(
        source,
        sx,
        sy,
        sw,
        sh,
        target.x,
        target.y,
        target.width,
        target.height,
      );
      return;
    }

    const scale = Math.min(target.width / sh, target.height / sw);
    ctx.translate(target.x + target.width / 2, target.y + target.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.scale(scale, scale);
    ctx.drawImage(source, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
  } finally {
    ctx.restore();
  }
}

/**
 * The rounded corner of the photograph, in the units the canvas draws in.
 *
 * The value comes from the CSS token the cards use, so the photo, the mask and
 * the card cannot drift apart; and it is scaled by the bitmap/display ratio,
 * because on a retina screen the canvas has twice the pixels it has centimetres
 * - a radius in CSS pixels drawn as bitmap pixels would come out half the size.
 *
 * It is MEASURED once per layout and kept. Reading `getComputedStyle` and the
 * bounds from inside the camera loop - once per frame - forced a style and
 * layout pass 30-60 times a second, and was the difference between a smooth
 * camera and a stuttering one on a phone. The radius only changes when the
 * geometry changes, and that is exactly when layoutCanvases runs.
 */
let cantoDoPalco = 0;

function medirCantoDoPalco(box) {
  const plate = fCanvas.closest(".plate");
  if (!plate || !box.width) {
    cantoDoPalco = 0;
    return;
  }
  const css = Number.parseFloat(getComputedStyle(plate).getPropertyValue("--radius-lg"));
  if (!Number.isFinite(css) || css <= 0) {
    cantoDoPalco = 0;
    return;
  }
  cantoDoPalco = css * (fCanvas.width / box.width);
}

function cantoDaFoto() {
  return cantoDoPalco;
}

// The rectangle of the untouched photo that matches a rectangle of the frame.
// The frame may be smaller than the photo (the processing cap), so the frame
// rectangle is scaled into the photo's own pixels.
function sourceRectFor(source, region) {
  // A camera ao vivo e um video: as medidas dele chamam-se videoWidth e
  // videoHeight, nao naturalWidth.
  const width = source.naturalWidth || source.videoWidth || source.width;
  const height = source.naturalHeight || source.videoHeight || source.height;
  const kx = width / frame.width;
  const ky = height / frame.height;

  return {
    sx: region.sx * kx,
    sy: region.sy * ky,
    sw: region.sw * kx,
    sh: region.sh * ky,
  };
}

// A última pintura do palco, para diagnóstico: qual o caminho, que caixa, de
// onde veio a imagem e se falhou. Corre no telefone, pela consola, quando a
// fotografia não aparece - `palcoDebug()` devolve-a.
let ultimaPintura = null;

function drawFiltered() {
  // A GPU ESTA EM BAIXO: nao se pinta.
  //
  // O `clearRect` de baixo apagaria o que la estava, e o desenho que se
  // seguia nao assentaria (com a GPU morta, o canvas do browser nao aceita o
  // desenho). O resultado seria um palco VAZIO - a fotografia apagada sem
  // maneira de a repintar.
  //
  // A pintura fica para quando a GPU voltar (ver `aoVoltarGPU`).
  if (!gpuViva()) {
    ultimaPintura = {
      em: Date.now(),
      canvas: { w: fCanvas.width, h: fCanvas.height },
      rect: { w: Math.round(rect.width), h: Math.round(rect.height) },
      turn: display.turn,
      caminho: "GPU em baixo",
    };
    return;
  }

  // A pintura é registada mesmo quando falha: um erro no meio do desenho
  // deixaria o palco em branco e ninguém saberia porquê.
  const reg = {
    em: Date.now(),
    canvas: { w: fCanvas.width, h: fCanvas.height },
    rect: { w: Math.round(rect.width), h: Math.round(rect.height) },
    turn: display.turn,
  };

  fCtx.clearRect(0, 0, fCanvas.width, fCanvas.height);
  if (rect.width <= 0 || rect.height <= 0) {
    reg.caminho = "rect vazio";
    ultimaPintura = reg;
    return;
  }

  const region = getCrop();
  const target = {
    x: rect.x * ratio,
    y: rect.y * ratio,
    width: rect.width * ratio,
    height: rect.height * ratio,
  };

  // A camera ao vivo: o video e o que esta no palco, sem filtro e sem
  // medicao. E a camera como ela e, ate a imagem ser capturada.
  //
  // COM o processamento ao vivo ligado, o palco mostra o FILTRO do quadro,
  // como uma fotografia mostra: o video cru so aparece quando o ao vivo
  // esta desligado.
  if (
    liveVideo &&
    !liveFx.ligado &&
    liveVideo.readyState >= 2 &&
    liveVideo.videoWidth &&
    liveVideo.videoHeight
  ) {
    reg.caminho = "camera";
    try {
      drawFrameInto(
        fCtx,
        liveVideo,
        sourceRectFor(liveVideo, region),
        target,
        cantoDaFoto(),
      );
    } catch (erro) {
      reg.erro = String((erro && erro.message) || erro).slice(0, 140);
    }
    ultimaPintura = reg;
    return;
  }

  // COM o processamento ao vivo, o palco mostra o resultado do filtro — e so
  // isso. Antes de o primeiro filtro acabar, o frameCanvas esta vazio (foi
  // esvaziado quando o ao vivo ligou), e isso que se ve: a fotografia anterior
  // NAO volta ao palco, porque o palco passou a ser a camera.
  if (!liveFx.ligado && !filteredImageData) {
    reg.caminho = lastImage ? "fotografia original" : "sem imagem nenhuma";
    try {
      if (lastImage) {
        drawFrameInto(fCtx, lastImage, sourceRectFor(lastImage, region), target, cantoDaFoto());
      }
    } catch (erro) {
      reg.erro = String((erro && erro.message) || erro).slice(0, 140);
    }
    ultimaPintura = reg;
    return;
  }

  reg.caminho = "filtrada";
  reg.origem = { w: frameCanvas.width, h: frameCanvas.height };
  reg.alvo = { w: Math.round(target.width), h: Math.round(target.height) };
  try {
    drawFrameInto(fCtx, frameCanvas, region, target, cantoDaFoto());
  } catch (erro) {
    reg.erro = String((erro && erro.message) || erro).slice(0, 140);
  }
  ultimaPintura = reg;
}

// The picture's place inside the canvas, published as CSS variables so the
// labels and the badges stay over the picture and not over the empty space
// around it.
function setPlateVars(canvas, rect, box) {
  const plate = canvas.closest(".plate");
  if (!plate) return;
  if (!box.width || !box.height) return;

  plate.style.setProperty("--img-left", `${(rect.x / box.width) * 100}%`);
  plate.style.setProperty("--img-top", `${(rect.y / box.height) * 100}%`);
  plate.style.setProperty("--img-width", `${(rect.width / box.width) * 100}%`);
  plate.style.setProperty("--img-height", `${(rect.height / box.height) * 100}%`);
}

// Measures the visible picture rectangle and the full picture box for the
// current canvas box, display orientation and fill setting.
function updateGeometry(box) {
  viewBox.width = box.width;
  viewBox.height = box.height;
  const fill = isFillMode();

  if (fill) {
    rect.x = 0;
    rect.y = 0;
    rect.width = box.width;
    rect.height = box.height;
  } else {
    const size = displaySize();
    const fit = fitBox(box.width, box.height, size.width / size.height);
    rect.x = fit.x;
    rect.y = fit.y;
    rect.width = fit.width;
    rect.height = fit.height;
  }

  if (fill && box.width > 0 && box.height > 0) {
    const base = baseRegion();
    const dispW = display.turn ? base.sh : base.sw;
    const dispH = display.turn ? base.sw : base.sh;
    if (dispW > 0 && dispH > 0) {
      // Cover scale: the whole active region drawn so the visible part fills
      // the canvas, centred - the excess sticks out past the edges.
      const scale = Math.max(box.width / dispW, box.height / dispH);
      const width = dispW * scale;
      const height = dispH * scale;
      pictureRect.x = (box.width - width) / 2;
      pictureRect.y = (box.height - height) / 2;
      pictureRect.width = width;
      pictureRect.height = height;
    } else {
      pictureRect.x = 0;
      pictureRect.y = 0;
      pictureRect.width = 0;
      pictureRect.height = 0;
    }
  } else {
    pictureRect.x = rect.x;
    pictureRect.y = rect.y;
    pictureRect.width = rect.width;
    pictureRect.height = rect.height;
  }

  setPlateVars(fCanvas, rect, box);
}

// Sizes the canvas to the space it has, places the picture inside it and
// repaints. The picture is never distorted: it keeps its proportions, and
// what turns is the way it is shown, so a photo lying down can fill a stage
// standing up and a standing photo can fill a wide stage. The orientation is
// decided first; only afterwards the fill mode crops whatever sticks out.
export function layoutCanvases() {
  // A GPU ESTA EM BAIXO: nao se mexe no canvas.
  //
  // Redimensionar um canvas limpa-o, e com a GPU em baixo o desenho nao
  // assenta: o resultado e um palco VAZIO - a fotografia apagada sem
  // maneira de a repintar. Foi o que aconteceu no telefone: o crash da GPU
  // chegou no meio de um layout, o canvas ficou limpo, e o desenho que se
  // seguia foi para o vazio.
  //
  // Portanto, durante a falha da GPU o palco fica como esta - com a foto que
  // la estava - e a pintura volta quando a GPU voltar (ver `aoVoltarGPU`).
  if (!gpuViva()) return;

  const box = fCanvas.getBoundingClientRect();

  ratio = sizeCanvas(fCanvas, box);
  display.turn = shouldTurn(box.width, box.height);
  updateGeometry(box);
  medirCantoDoPalco(box);

  drawFiltered();

  document.dispatchEvent(new CustomEvent("handsight:layout"));
}

// ---- Fill mode ----

// Whether the fill is stored as on: on by default, and only an explicit "0"
// (the user turned it off) keeps the whole picture fitted with bands. Any
// failure (private mode, blocked storage) falls back to the default: on.
function fillGuardado() {
  try {
    return localStorage.getItem(FILL_STORAGE_KEY) !== "0";
  } catch {
    return true;
  }
}

/**
 * Turns the fill on or off: the stage picture and the live camera cover the
 * whole canvas, cropping the excess, instead of fitting inside it. The choice
 * is kept in localStorage unless `persist` is false.
 */
export function setFillMode(on, { persist = true } = {}) {
  const next = !!on;
  const changed = next !== fillMode;
  fillMode = next;
  if (persist) {
    try {
      localStorage.setItem(FILL_STORAGE_KEY, fillMode ? "1" : "0");
    } catch {
      // No storage: the choice stays for this session only.
    }
  }
  const input = document.getElementById("fillOn");
  if (input && input.checked !== fillMode) input.checked = fillMode;
  if (changed) layoutCanvases();
  return isFillMode();
}

/** Keeps the fill out of the way while synthetic training pictures are shown. */
export function setFillSuspended(on) {
  const next = !!on;
  if (next === fillSuspenso) return;
  fillSuspenso = next;
  layoutCanvases();
}

// The canvas changes size when the window changes, when the phone turns and
// when the app switches between the two pictures. One observer covers all of
// it.
//
// Tudo o que mede o palco passa pelo MESMO agendador. O observer do canvas
// dispara uma vez por alteração de tamanho, e uma rotação de ecrã produz uma
// rajada delas; medir e pintar em cada uma era uma série de layouts forçados
// no meio da animação - a app engolia um segundo. Agora a rajada inteira
// resolve-se numa única pintura, no quadro seguinte. Não se perde a foto: uma
// tab escondida não precisa de pintar, e ao voltar o visibilitychange mede o
// palco outra vez.
function watchLayout() {
  const schedule = () => {
    if (layoutTimer) return;
    layoutTimer = requestAnimationFrame(() => {
      layoutTimer = null;
      layoutCanvases();
    });
  };

  if (typeof ResizeObserver === "function") {
    const observer = new ResizeObserver(schedule);
    observer.observe(fCanvas);
  }

  // Os ouvintes de sempre ficam SEMPRE ligados, mesmo com o ResizeObserver a
  // funcionar. O observador só vê o canvas; estas cobrem o que muda a página
  // sem mudar o canvas - a barra do browser a encolher e a crescer no celular
  // (visualViewport), a virada do ecrã, e o splash e o welcome a saírem. Foi
  // a omissão deles que deixou a fotografia em branco até alguém rodar o ecrã.
  window.addEventListener("resize", schedule);
  window.addEventListener("orientationchange", schedule);
  // O viewport visual muda quando a barra do browser se esconde - e isso, num
  // celular, nao mexe no tamanho do canvas. Sem isto, a primeira foto ficava
  // por pintar nessa mudanca toda.
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", schedule);
  }
  // Uma fonte que chega depois da primeira medida muda a altura da barra e,
  // com ela, a altura do palco. Nada disso mexe no canvas a tempo.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(schedule).catch(() => {});
  }
  // O welcome e o splash saem: o palco mede-se outra vez.
  document.addEventListener("handsight:welcomeClosed", schedule);
  document.addEventListener("handsight:splashSaiu", schedule);

  // A tab that was in the background comes back with a canvas sized for a
  // window that no longer exists.
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) layoutCanvases();
  });

  // A página voltou do histórico (a ida e volta do botão "voltar" do
  // telemóvel): o browser restaura a página, mas o canvas fica em branco.
  // O "pageshow" diz-nos que isso aconteceu.
  window.addEventListener("pageshow", schedule);
}

// ===== O palco pode perder o desenho =====
//
// A fotografia do palco vive num canvas 2D, e um canvas 2D pode perder o
// conteudo sem que ninguém avise: quando o browser reinicia o processo da
// GPU - o que acontece quando o motor de segmentação carrega dezenas de MB de
// pesos e cria a sessão do WebGPU/WASM - a superficie de desenho é descartada
// e o canvas fica vazio. O codigo esta bem, a fotografia esta no `frameCanvas`,
// mas o que se ve no ecra é um retangulo vazio.
//
// Antes, a unica maneira de resolver isto era rodar o ecra: a rotação dispara
// o `resize`, que mede o palco e o repinta (`layoutCanvases`). Este modulo
// chama essa mesma pintura sozinho, nos momentos em que o desenho se perde -
// depois de o modelo carregar e depois de a mascara pintar.
//
// E ha uma sentinela: um bloco de 32x32 pxeis no meio da fotografia, desenho
// para um canvas de 1x1. Onde ha desenho, o alpha e 255 (mesmo que a foto seja
// preta); onde o canvas foi limpo, e 0.
//
// A sonda e deliberadamente barata: 32x32 pxeis copiados para um canvas de um
// pixel, e so esse pixel e lido de volta. Ler o canvas INTEIRO (o que o
// getImageData faria) seria megabytes de leitura da GPU - e a vigia correria
// justamente quando o telefone ja esta a sofrer com o modelo.
//
// MAS: quando a GPU esta MORTA, esta leitura e o que trava a thread
// principal. Um `drawImage` de um canvas acelerado para outro canvas obriga o
// browser a ler a superficie de GPU - e se a GPU foi abaixo e o Chrome ainda
// nao a reiniciou (neste telefone demora 44 segundos), essa leitura fica a
// espera. A app inteira deixa de responder: e o "fica tudo meio travando".
//
// Por isso a vigia pergunta primeiro ao sensor da GPU. Se a GPU esta em baixo,
// a vigia NAO le: o sensor ja sabe que o palco esta vazio, e a pintura fica
// para quando a GPU voltar.
let sentinelaTimer = null;

// O canvas de 1 pixel onde a sonda e feita.
const sonda = document.createElement("canvas");
sonda.width = 1;
sonda.height = 1;
const sondaCtx = sonda.getContext("2d", { willReadFrequently: true });

// O alpha do bloco do meio da fotografia: 255 quando o desenho esta la, 0
// quando o canvas foi limpo. `null` quando nao ha photographia para vigiar.
function pixelDaSentinela() {
  if (rect.width <= 0 || rect.height <= 0) return null;
  const caixa = fCanvas.getBoundingClientRect();
  if (!caixa.width || !caixa.height) return null;
  const ratio = fCanvas.width / caixa.width;
  // O centro da fotografia, em pxeis do canvas.
  const centroX = (rect.x + rect.width / 2) * ratio;
  const centroY = (rect.y + rect.height / 2) * ratio;
  const lado = 32;
  const x = Math.min(Math.max(0, centroX - lado / 2), Math.max(0, fCanvas.width - lado));
  const y = Math.min(Math.max(0, centroY - lado / 2), Math.max(0, fCanvas.height - lado));
  try {
    sondaCtx.clearRect(0, 0, 1, 1);
    sondaCtx.drawImage(fCanvas, x, y, lado, lado, 0, 0, 1, 1);
    return sondaCtx.getImageData(0, 0, 1, 1).data[3];
  } catch {
    // A leitura falhou (o contexto foi perdido): trata-se como vazio, para
    // a pintura ir la repintar.
    return 0;
  }
}

// O palco esta vazio quando devia ter a fotografia? A fotografia e a ultima
// coisa desenhada; enquanto ela nao for repintada, o retangulo fica vazio.
function palcoPerdeuODesenho() {
  if (!lastImage && !filteredImageData) return false;
  const alpha = pixelDaSentinela();
  // Quase zero: um bloco totalmente transparente no meio da foto e coisa rara
  // (so numa imagem com transparencia), e um bloco com alpha baixo mas nao
  // zero ainda e desenho.
  return alpha !== null && alpha < 8;
}

// Repinta o palco: e a MESMA pintura que a rotacao do ecra provoca (medir o
// palco, pintar a fotografia, repintar a mascara por cima). Chamar e o que
// resolve o "a fotografia desapareceu" sem obrigar ninguem a rodar o ecra.
export function repintarPalco() {
  if (!fCanvas) return;
  layoutCanvases();
}

// Repinta SO a fotografia, sem medir nada. E o que se usa quando a pintura
// vem depois de uma alocacao grande (a mascara, por exemplo): o desenho da
// foto e reposto sem forcar um layout, que num telefone custa.
export function repintarFoto() {
  if (!fCanvas) return;
  drawFiltered();
}

// A sentinela: de tempos a tempos, confirmar que o palco ainda tem desenho.
// A fotografia so e repintada quando falta - e o preco e um bloco de 32x32.
function vigiaDoPalco() {
  if (document.hidden) return;
  // A GPU esta em baixo: o palco esta vazio, mas a LEITURA que o confirmava
  // seria o que trava a thread principal. O sensor ja sabe - a pintura fica
  // para a GPU voltar.
  if (!gpuViva()) return;
  if (palcoPerdeuODesenho()) {
    repintarPalco();
  }
}

// A vigia comeca quando o motor comeca (a janela perigosa: o modelo carrega,
// a GPU reinicia) e acaba quando a mascara esta na tela.
export function vigiarPalco(ligado) {
  if (sentinelaTimer) {
    clearInterval(sentinelaTimer);
    sentinelaTimer = null;
  }
  if (!ligado) return;
  sentinelaTimer = setInterval(vigiaDoPalco, 2000);
}

// A GPU volta: o palco volta a poder ser pintado. A pintura que se fez
// enquanto ela estava em baixo foi para o vazio - o canvas do palco perdeu a
// superficie de desenho com a GPU, e o que ficou no ecrã foi um rectangulo
// vazio.
//
// E este e o momento que resolve o "a imagem desaparece": a pintura que a
// rotacao do ecra provocava e feita aqui sozinha, quando a GPU volta.
aoVoltarGPU(() => {
  repintarPalco();
});

// ===== Pipeline =====

// The filter of the picture, as a generator: the median smoothing is the
// long part, and it is done in blocks so the page keeps answering while a
// big picture is processed.
function* filterSteps(imgData, levels, kernel, colour) {
  // Neutralise the lighting first, so both the gray and the posterized colour
  // paths work on pixels that are already balanced.
  if (whiteBalanceSwitch?.checked) {
    medir("balancoBranco", () => applyWhiteBalance(imgData));
  }

  if (colour) {
    // Colour path: smooth the pixels with the median window first, without
    // quantizing them, so the regions end up uniform (a soft, blurred look
    // with flat colour). Then snap the luminance of every pixel to a level,
    // carrying the real hue along.
    yield* medido("mediana", medianFilterSteps(imgData, kernel, true));
    medir("quantizacao", () => quantizeToneWithColour(imgData, levels));
  } else {
    // Gray path: luminance levels first, then the median window, so the
    // smoothing works on the posterized tones.
    medir("quantizacao", () => grayscaleLevels(imgData, levels));
    yield* medido("mediana", medianFilterSteps(imgData, kernel, false));
  }
}

// Hands the browser its turn back between two blocks of work. A message
// channel is used instead of a timer because the browser delays nested
// timers, and that delay would be paid once per block.
const idle = (() => {
  const queue = [];
  if (typeof MessageChannel !== "function") {
    return (job) => {
      queue.push(job);
      setTimeout(() => {
        const next = queue.shift();
        if (next) next();
      }, 0);
    };
  }

  const channel = new MessageChannel();
  channel.port1.onmessage = () => {
    const next = queue.shift();
    if (next) next();
  };
  return (job) => {
    queue.push(job);
    channel.port2.postMessage(0);
  };
})();

// Runs a generator in blocks: a few milliseconds of work, then the browser
// gets its turn back. A filter that is replaced while it runs simply stops.
function runInBlocks(generator, done) {
  const token = filterToken;
  const step = () => {
    if (token !== filterToken) return;

    const started = performance.now();
    let result;
    do {
      result = generator.next();
      if (result.done) break;
    } while (performance.now() - started < 16);

    if (!result.done) {
      idle(step);
      return;
    }
    done();
  };
  step();
}

export function applyFilter() {
  if (!baseImageData) return;

  clearTimeout(filterTimer);
  // A filter already in flight gives way to this one.
  filterToken++;
  // O ciclo inteiro, medido do princípio ao fim: o que sobrar daqui menos a
  // soma das etapas esta fora delas - e esse tanto e o que ha a procurar.
  const inicioQuadro = performance.now();
  // Ao vivo, o filtro corre a cada quadro: escrever "a processar" e apag-lo
  // cinquenta milissegundos depois faria a linha de estado piscar sem parar.
  // O numero de quadros por segundo, esse, e mostrado no painel.
  if (statusDiv && !liveFx.ligado) {
    statusDiv.textContent = t("status.processing");
  }

  filterTimer = setTimeout(() => {
    // A copia da frame: um array novo por quadro, para o filtro trabalhar
    // sem estragar o original.
    const imgData = medir("copia", () =>
      new ImageData(
        new Uint8ClampedArray(baseImageData.data),
        baseImageData.width,
        baseImageData.height,
      ),
    );

    // The Quantization master switch (default on) gates the whole filter:
    // off leaves the reading view as the untouched photograph, for a direct
    // comparison.
    const enabled = !filterSwitch || filterSwitch.checked;
    const levels = getLevels();
    // The kernel was written for the 320 x 240 sensor; scaling it keeps the
    // same look now that the picture is processed at its own resolution.
    const kernel = effectiveKernel(getKernel());
    const colour = Boolean(colourSwitch && colourSwitch.checked);

    const generator =
      enabled && !filtroIgnorado
        ? filterSteps(imgData, levels, kernel, colour)
        : (function* empty() {})();

    runInBlocks(generator, () => {
      filteredImageData = imgData;
      medir("pintura", () => {
        frameCtx.putImageData(imgData, 0, 0);
        drawFiltered();
      });

      // Do not clear a message that was shown after this filter was scheduled
      if (statusDiv && statusDiv.textContent === t("status.processing")) {
        statusDiv.textContent = "";
      }

      acumular("ciclo", performance.now() - inicioQuadro);
      document.dispatchEvent(new CustomEvent("handsight:painted"));
    });
  }, 50);
}

export function drawImageToCanvas(img) {
  lastImage = img;

  // Uma fotografia que entra com o processamento ao vivo ligado fecha o ao
  // vivo. Sem isto, a frame mudava de tamanho (a fotografia e maior que o
  // quadro da camera) e a mascara passava a medir a fotografia - o corte, a
  // escala e o lugar da mascara deixavam de bater certo com o que se via.
  if (liveFx.ligado) setLiveFx(false);

  const sourceWidth = img.naturalWidth || img.width;
  const sourceHeight = img.naturalHeight || img.height;
  const size = computeFrameSize(sourceWidth, sourceHeight);
  setFrameSize(size.width, size.height);

  // The offscreen frame holds the picture at the resolution it is processed
  // and measured at.
  frameCanvas.width = size.width;
  frameCanvas.height = size.height;
  frameCtx.clearRect(0, 0, size.width, size.height);
  frameCtx.drawImage(
    img,
    0,
    0,
    sourceWidth,
    sourceHeight,
    0,
    0,
    size.width,
    size.height,
  );

  try {
    baseImageData = frameCtx.getImageData(0, 0, size.width, size.height);
    whiteGains = computeWhiteGains(baseImageData.data);
  } catch (error) {
    whiteGains = NEUTRAL_GAINS;
    baseImageData = null;
    showStatus(t("status.corsImage"), 3000);
    return;
  }

  // A new picture starts without an enlarged block.
  crop = null;
  layoutCanvases();

  document.dispatchEvent(new CustomEvent("handsight:image"));
  applyFilter();
}

// Load the bundled landscape once so the tool is useful before the first upload.
function loadDefaultImage() {
  const img = new Image();
  img.alt = "Canadian Rockies with a river under a cloudy sky";
  img.onload = () => {
    // A camera aberta tem o palco: quem abriu a camera quer a camera, e a
    // imagem do fundo nao entra por cima dela. (E, se entrasse, a frame
    // mudava de tamanho com o ao vivo ligado - e a mascara passava a medir
    // a fotografia em vez da camera.)
    if (liveVideo) return;
    drawImageToCanvas(img);
  };
  img.onerror = () => showStatus(t("status.defaultLoadFailed"), 4000);
  img.src = defaultLandscapeUrl;
}

export function initPipeline() {
  // Com guarda, como os tres interruptores a seguir: um controle em falta no
  // HTML nao pode matar o init inteiro - o palco ficava sem a imagem de
  // entrada e sem filtro, sem nenhum aviso.
  if (levelsInput)
    levelsInput.addEventListener("input", () => {
      levelsVal.textContent = levelsInput.value;
      applyFilter();
    });

  if (kernelInput)
    kernelInput.addEventListener("input", () => {
      kernelVal.textContent = kernelInput.value;
      applyFilter();
    });

  if (colourSwitch) colourSwitch.addEventListener("change", applyFilter);
  if (filterSwitch) filterSwitch.addEventListener("change", applyFilter);
  if (whiteBalanceSwitch) whiteBalanceSwitch.addEventListener("change", applyFilter);

  // The fill setting: restored before the first picture arrives, and saved
  // again by every flip of its switch in Settings, Display.
  fillMode = fillGuardado();
  const fillSwitch = document.getElementById("fillOn");
  if (fillSwitch) {
    fillSwitch.checked = fillMode;
    fillSwitch.addEventListener("change", () => setFillMode(fillSwitch.checked));
  }

  watchLayout();
  loadDefaultImage();
}

// =====================================================================
// ---- O processamento AO VIVO ----
//
// Enquanto a camera esta ligada, o video e pintado tal e qual: sem filtro,
// sem medicao, sem mascara. E a camera como ela e. O botao flutuante ao
// lado do palco liga o processamento ao vivo, e a partir dalcada quadro
// passa pela MAQUINA DE SEMPRE - a mesma mediana, os mesmos niveis, a
// mesma segmentacao. O tom e a varredura passam a medir o que a camera ve,
// e nao a ultima fotografia.
//
// O ciclo e conduzido pelo proprio filtro: um quadro entra, o filtro corre,
// e quando ele acaba (handsight:painted) entra o seguinte. NAO ha
// temporizador a marcar passos - o ritmo e o que a maquina der, que e
// exactamente o que interessa medir. Se o filtro e lento, o ao vivo e
// lento, e ve-se no numero de quadros por segundo.
//
// A resolucao e o primeiro s itio a mexer quando se quiser ganhar
// desempenho: a mediana e por pixel, e a camera entrega muito mais pixels
// do que o palco precisa. O tecto esta aqui, e islamar ou descer nao
// muda mais nada no caminho.
// =====================================================================

// O lado maximo da frame ao vivo. A camera entrega 1280x720 (ou mais); a
// mediana e por pixel, e processar isso a cada quadro e caro. Este tecto
// deixa a frame a 640 de lado, o que divide os pixels por quatro contra
// o 720p - o bastante para ver o desempenho sem esperar uma eternidade.
const LIVE_FX_MAX_SIDE = 640;

/** O processamento ao vivo esta ligado? */
export function isLiveFxOn() {
  return liveFx.ligado;
}

// O tamanho da frame ao vivo: o do video, com o tecto.
function tamanhoAoVivo(video) {
  const size = computeFrameSize(video.videoWidth, video.videoHeight);
  const lado = Math.max(size.width, size.height);
  if (lado <= LIVE_FX_MAX_SIDE) return size;
  const k = LIVE_FX_MAX_SIDE / lado;
  return {
    width: Math.max(1, Math.round(size.width * k)),
    height: Math.max(1, Math.round(size.height * k)),
  };
}

// ---- A regiao central de analise ----
//
// A regiao e a unica parte da frame que o modo automatico processa, e ela VE-SE:
// aparece no palco como um quadrado de cor plana, quantizado. Era assim que
// estava melhor, e a medicao deu-lhe razao - a leitura ja era estavel com a
// janela do kernel (0 mudancas de nivel em 75 amostras), portanto uma janela
// maior nao comprava nada e so escondia o que se estava a passar.
//
// O lado e o dobro da janela mais um: com kernel 10 a janela e 21 e a regiao
// 43. O centro da regiao fica com uma janela completa de folga em todos os
// lados, que e a margem que faz a mediana do centro ser a mediana do centro.
// (O lado e impar porque a janela centrada num pixel e sempre 2*half+1.)
function tamanhoRegiaoCentral() {
  const kernel = effectiveKernel(getKernel());
  const janela = Math.max(3, 2 * Math.floor(kernel / 2) + 1);
  return Math.max(7, 2 * janela + 1);
}

// ---- A região que o ao vivo processa ----
//
// Por omissão, o ao vivo processa a janela central: um quadrado no meio da
// frame, que é o que a sonda manual lê. A varredura em modo coluna precisa de
// outra região - as sondas, e nada mais - e é por isso que a região é um
// registo: quem precisa de outra coisa regista-a aqui, e o pipeline faz as
// contas que essa região pede.
//
// O registo é uma função: ela é chamada a cada quadro, e devolve as colunas
// das sondas (ou nada, para a janela central).
let regiaoAoVivo = null;

/** A região que o ao vivo processa, quando o registo está. */
export function setRegiaoAoVivo(fn) {
  regiaoAoVivo = typeof fn === "function" ? fn : null;
}

// O quadro ao vivo, do principio ao fim.
//
// Um so caminho, e nao passa pelo applyFilter: la ha uma copia da imagem
// inteira, um passe de balanco de branco sobre a imagem inteira, a mediana
// sobre a imagem inteira e a quantizacao sobre a imagem inteira - e de tudo
// isso so o pixel central e lido. Aqui, tudo se passa na janela do centro.
function quadroAoVivo() {
  if (!liveVideo || !liveFx.ligado) return false;
  const w = liveFx.largura;
  const h = liveFx.altura;

  // 1. O video cru no frameCanvas: e o que o palco ve.
  //
  // So se redimensiona quando o tamanho muda. Escrever `canvas.width` a cada
  // quadro reinicia o contexto e a superficie de desenho - trabalho que nao
  // pinta nada de novo, e que a 30 q/s se nota no telefone.
  if (frameCanvas.width !== w || frameCanvas.height !== h) {
    frameCanvas.width = w;
    frameCanvas.height = h;
  }
  medir("captura.video", () => {
    frameCtx.drawImage(liveVideo, 0, 0, w, h);
  });

  // 2. A frame crua: duas coisas a precisam. O motor de segmentacao le-a
  //    (a mascara vem dela, nao da imagem filtrada), e os pesos do balanco de
  //    branco calculam-se sobre a IMAGEM INTEIRA - uma media sobre mais
  //    amostras e mais robusta do que sobre a janela. No ao vivo a media le
  //    uma amostra em cada quatro pixels: a luz nao muda de pixel para pixel,
  //    e a estimativa fica a mesma.
  try {
  medir("captura.leitura", () => {
      baseImageData = frameCtx.getImageData(0, 0, w, h);
    });
  } catch {
    return false;
  }
  medir("ganhosBrancos", () => {
    whiteGains = computeWhiteGains(baseImageData.data, 4);
  });

  // 3. A regiao processada: a janela central, ou as sondas quando a varredura
  //    ao vivo esta a correr. Sao as sondas e nada mais - a camera consome
  //    muito recurso, e o que a leitura precisa e so a faixa que desce.
  const pedido = regiaoAoVivo ? regiaoAoVivo() : null;
  const regiao =
    pedido && Array.isArray(pedido.x) && pedido.x.length
      ? processarFaixasSondas(pedido.x)
      : processarJanelaCentral();

  // 4. O que a sonda le: o centro da frame, ja processado.
  //
  // A frame filtrada e a CRUA com a regiao substituida - e isso que esta no
  // palco. Construila por copia evita a segunda leitura da frame inteira
  // (getImageData) que aqui havia a cada quadro: o putImageData ja sabia que
  // pixeis mudaram, e a leitura de volta obrigava a GPU a devolver o quadro
  // todo so para o voltar a copiar.
  medir("aoVivo.marcar", () => {
    for (const r of regiao.rects) {
      const img = new ImageData(new Uint8ClampedArray(r.data), r.w, r.h);
      frameCtx.putImageData(img, r.x0, r.y0);
    }
  });

  medir("aoVivo.leitura", () => {
    if (
      !liveFilteredImageData ||
      liveFilteredImageData.width !== w ||
      liveFilteredImageData.height !== h
    ) {
      liveFilteredImageData = new ImageData(w, h);
    }
    liveFilteredImageData.data.set(baseImageData.data);
    const dados = liveFilteredImageData.data;
    for (const r of regiao.rects) {
      for (let y = 0; y < r.h; y++) {
        const destino = ((r.y0 + y) * w + r.x0) * 4;
        const origem = y * r.w * 4;
        dados.set(
          r.data.subarray(origem, origem + r.w * 4),
          destino,
        );
      }
    }
    filteredImageData = liveFilteredImageData;
  });
  return true;
}

// A frame filtrada do ao vivo e reciclada: um ImageData do tamanho da frame,
// reescrito a cada quadro em vez de um novo objeto (e uma nova leitura do
// canvas) por quadro.

// Filtra a regiao central: extrai-a da frame, corre o filtro de sempre sobre
// ela (balanco de branco, mediana com o kernel efectivo, quantizacao com os
// niveis) e devolve-a ao sitio. O filtro e o MESMO da fotografia - nao ha dois
// caminhos para divergirem - so que sobre 1849 pixeis em vez de 230 400.
function processarJanelaCentral() {
  const w = liveFx.largura;
  const h = liveFx.altura;
  const lado = tamanhoRegiaoCentral();
  const metade = Math.floor(lado / 2);
  const cx = Math.floor(w / 2);
  const cy = Math.floor(h / 2);
  // A regiao nunca sai da frame: se o kernel algum dia crescer mais que a
  // imagem, ela encolhe para o que existe.
  const m = Math.min(metade, Math.floor(Math.min(w, h) / 2));
  const x0 = cx - m;
  const y0 = cy - m;
  const ladoReal = 2 * m + 1;

  // Extrair. A regiao vive num objecto com a forma de um ImageData, que e tudo
  // o que o filtro precisa - nao ha canvas intermédio.
  const copia = new Uint8ClampedArray(ladoReal * ladoReal * 4);
  medir("aoVivo.copiar", () => {
    for (let y = 0; y < ladoReal; y++) {
      const origem = ((y0 + y) * w + x0) * 4;
      copia.set(baseImageData.data.subarray(origem, origem + ladoReal * 4), y * ladoReal * 4);
    }
  });

  aplicaFiltroAoVivo({ width: ladoReal, height: ladoReal, data: copia });

  // O quadro filtrado (cru + regiao) e reconstruido por quem chamou, sem uma
  // segunda leitura do canvas. A copia filtrada vai inteira: e ela que
  // substitui a regiao no quadro.
  return { rects: [{ x0, y0, w: ladoReal, h: ladoReal, data: copia }] };
}

// O filtro de sempre, sobre uma regiao: o mesmo caminho da fotografia, para
// os dois nao divergirem. O interruptor mestre da quantizacao vale aqui
// tambem: desligado, a leitura e sobre a imagem como a camera a deu.
function aplicaFiltroAoVivo(regiao) {
  const ligado = !filterSwitch || filterSwitch.checked;
  if (!ligado) return;

  const levels = getLevels();
  const kernel = effectiveKernel(getKernel());
  const cor = Boolean(colourSwitch && colourSwitch.checked);

  // O gerador corre de uma vez: a regiao e pequena, e ceder o ecra a meio de
  // 1849 pixeis nao serve ninguem.
  const passos = filterSteps(regiao, levels, kernel, cor);
  let passo = passos.next();
  while (!passo.done) passo = passos.next();
}

// As faixas das sondas: uma faixa estreita por coluna, com a largura da
// janela da mediana.
//
// O centro da faixa e a sonda, e ai a mediana e a mesma que a da imagem
// inteira: a janela cabe toda dentro da faixa. As bordas da faixa ficam com
// a janela aparada (a mediana aperta as bordas), e ninguem as le - a leitura
// so passa pela coluna do meio.
//
// O preco: uma faixa por sonda, com a altura toda da frame. E muito mais
// barato do que a imagem inteira, e muito mais barato do que a faixa larga
// que os quadrantes desenhariam - que o ao vivo nao pode pagar.
function processarFaixasSondas(xs) {
  const w = liveFx.largura;
  const h = liveFx.altura;
  const kernel = effectiveKernel(getKernel());
  const half = Math.floor(kernel / 2);
  const rects = [];
  const vistos = new Set();

  for (const bruto of xs) {
    const x = Math.round(bruto);
    if (!Number.isFinite(x)) continue;
    const x0 = Math.max(0, Math.min(w - 1, x - half));
    const x1 = Math.max(0, Math.min(w - 1, x + half));
    const largura = x1 - x0 + 1;
    // Duas sondas na mesma faixa.processam a mesma faixa: uma so.
    const chave = `${x0}:${largura}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);

    const copia = new Uint8ClampedArray(largura * h * 4);
    medir("aoVivo.copiar", () => {
      for (let y = 0; y < h; y++) {
        const origem = (y * w + x0) * 4;
        copia.set(baseImageData.data.subarray(origem, origem + largura * 4), y * largura * 4);
      }
    });

    aplicaFiltroAoVivo({ width: largura, height: h, data: copia });
    rects.push({ x0, y0: 0, w: largura, h, data: copia });
  }

  return { rects };
}
// A cadencia medida desde que o ao vivo ligou: quadros por segundo.
function cadenciaAoVivo() {
  if (!liveFx.desde) return 0;
  const segundos = (performance.now() - liveFx.desde) / 1000;
  return segundos > 0 ? liveFx.quadros / segundos : 0;
}

/** O que o ao vivoesta a fazer: cadencia e tamanho da frame, para mostrar. */
export function liveFxInfo() {
  return {
    fps: Math.round(cadenciaAoVivo()),
    largura: liveFx.largura,
    altura: liveFx.altura,
  };
}

/**
 * Liga ou desliga o processamento ao vivo. Devolve o estado novo.
 */
export function setLiveFx(on) {
  const queria = !!on;
  if (queria === liveFx.ligado) return liveFx.ligado;
  if (queria && !liveVideo) return false;

  liveFx.ligado = queria;
  liveFx.emCurso = false;

  if (queria) {
    const size = tamanhoAoVivo(liveVideo);
    liveFx.largura = size.width;
    liveFx.altura = size.height;
    liveFx.quadros = 0;
    liveFx.desde = performance.now();
    setFrameSize(size.width, size.height);
    // O palco passa a ter o tamanho do quadro ao vivo, e fica VAZIO: o que
    // aparece no palco e o processado, e o primeiro filtro ainda nao acabou.
    // Sem isto o palco mostraria a fotografia anterior, que nao e o que a
    // camera ve. O vazio dura o tempo do primeiro filtro.
    frameCanvas.width = size.width;
    frameCanvas.height = size.height;
    frameCtx.clearRect(0, 0, size.width, size.height);
    layoutCanvases();
    document.dispatchEvent(new CustomEvent("handsight:livefx", { detail: { on: true } }));
    cicloAoVivo();
    return true;
  }

  liveFx.desde = 0;
  document.dispatchEvent(new CustomEvent("handsight:livefx", { detail: { on: false } }));
  // O quadro volta a ter a forma do que esta no palco.
  //
  // Com a camera ABERTA, o que esta no palco e o VIDEO — e a forma do video
  // que decide a forma da imagem. A fotografia que estava la antes nao manda:
  // o video e 16:9 e a foto pode ser 4:3, e nesse caso o video era desenhado
  // numa caixa com a forma errada — a imagem estreitava e torcia.
  //
  // Sem camera, e a fotografia que manda: o ao vivo trabalhava noutro
  // tamanho, e e o dela que a imagem volta a ter.
  if (liveVideo && liveVideo.videoWidth && liveVideo.videoHeight) {
    const size = computeFrameSize(liveVideo.videoWidth, liveVideo.videoHeight);
    setFrameSize(size.width, size.height);
    layoutCanvases();
  } else if (lastImage) {
    const size = computeFrameSize(
      lastImage.naturalWidth || lastImage.width,
      lastImage.naturalHeight || lastImage.height,
    );
    setFrameSize(size.width, size.height);
    layoutCanvases();
  }
  drawFiltered();
  return false;
}

// O ciclo. Um quadro entra, e no fim do quadro entra o seguinte: nao ha
// temporizador a marcar passos, e o ritmo e o que a maquina der. O quadro
// acaba num handsight:painted, que e o sinal para o proximo - e para a
// mascara ser avisada de que ha imagem nova.
function cicloAoVivo() {
  if (!liveFx.ligado || liveFx.emCurso) return;
  liveFx.emCurso = true;
  const inicioQuadro = performance.now();

  if (quadroAoVivo()) {
    liveFx.quadros += 1;
    medir("pintura", () => drawFiltered());
    document.dispatchEvent(new CustomEvent("handsight:painted"));
  }

  liveFx.emCurso = false;
  acumular("ciclo", performance.now() - inicioQuadro);
}

// O quadro ao vivo acaba num handsight:painted. Quem continua o ciclo e o
// relogio (o tick do setLiveVideo), nao este ouvinte: chama-lo daqui seria
// recursivo - quadro, painted, quadro, painted... - e o separador nunca mais
// teria a vez. Aqui so se larga a bandeira e se avisa quem segmenta.
document.addEventListener("handsight:painted", () => {
  if (!liveFx.ligado) return;
  liveFx.emCurso = false;
  // Ha imagem nova na frame: quem segmenta ao vivo precisa de a ver.
  document.dispatchEvent(new CustomEvent("handsight:liveframe"));
});
