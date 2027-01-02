// The segmentation panel: the controls, the legend and the mask on the stage.
//
// The model itself lives in segnext.js (the SegNeXt worker). This module is
// the interface around it: the panel it builds, the legend it fills and the
// painting of the mask over the photograph.

import { frame } from "../core/frame.js";
import {
  getLastImage,
  getBaseImageData,
  getCrop,
  getImageRect,
  drawFrameInto,
  repintarFoto,
  isCameraLive,
} from "../core/pipeline.js";
import { t, translateClass, formatNumber, refreshLocale, speechLang } from "../core/i18n.js";
import { speechSupported } from "../core/speech.js";
import { anunciaLeitura } from "./sonifier.js";
import { medir, contar } from "../core/perf.js";
import { runSegnext, refreshSegnextLabels, cancelSegnext } from "./segnext.js";
// O MaskFormer foi integrado e MEDIDO: o caminho mais rápido leva 38 s por foto
// (Swin-Tiny), contra ~1,8 s do SegFormer B3 com os pesos do OpenMMLab, que
// ainda tem qualidade equivalente. Ele fica fora do app por isso; os arquivos
// ficam em disco e a página docs/teste-mask2former.html guarda as medições.
// (O motor que ficou foi o SegNeXt, ainda mais leve.)

const DEFAULT_MIN_AREA = 0.5;
const MAX_MIN_AREA = 5;
const DEFAULT_CONFIDENCE = 0;
// A descrição da imagem pela lista de classes: ligada por defeito, guardada
// como o preenchimento da tela ("0" desliga, tudo o resto liga).
const DESCRIBE_STORAGE_KEY = "handsight-seg-describe";
// memory. This set mirrors successful loads so the UI can avoid redundant
// requests while the worker remains the source of truth for the models.
const loadedModelKeys = new Set();
let segmentationRequestId = 0;
// Cada imagem nova espera que a quantização seja pintada e apresentada antes
// de acordar o motor. O número sobe quando outra imagem, a câmara ou o treino
// tomam o palco: a espera antiga deixa de contar.
let esperaDaImagem = 0;
let lastSegmentation = null;

// Canvases de trabalho da mascara, criados UMA vez e reutilizados em cada
// pintura: a funcao que pinta corre a cada foto, a cada clique de opacidade e
// de area minima, e criava dois canvas novos de cada vez.
let mascaraFonte = null;
let mascaraFonteCtx = null;
let mascaraEscalada = null;
let mascaraEscaladaCtx = null;
let maskCanvas = null;
let maskCtx = null;
// The visible region the mask was last painted for (crop region and canvas
// size): a layout that leaves it unchanged only moves the mask in CSS.
let maskRegionKey = "";
let classLabel = null;
let workerStatusElement = null;
let workerStatusText = null;
let workerStatusTimer = null;
let overallConfidenceElement = null;
// The classes that are not on the mask: the probe stays quiet about them.
let hiddenColorKeys = new Set();
// The filtered map of the LAST paint: the sizes of the classes that stayed,
// the same ones the legend shows. The spoken description reads it, so what
// the ear hears is what the eye sees.
let lastFilteredInfo = null;
// Where the probe last was, so a language change can rebuild the class label
// for the same point instead of resetting it.
let lastProbePoint = null;
// Where the last mask came from: which engine drew it. Only the label in the
// panel changes; the rendering path is the same for all of them.
let maskSource = "segnext";

/**
 * Takes a mask produced by the engine and renders it with the path the
 * segmentation mask uses. `source` names who drew it ("segnext" or
 * "simulated"), and decides how the panel reads.
 *
 * `frameWidth` and `frameHeight` are the size of the FRAME, which is the size
 * the polygons were rasterised against.
 */
export function setSegmentationSource(segmentation, frameWidth, frameHeight, source) {
  lastSegmentation = {
    ...segmentation,
    // The renderer resizes the source map to the frame's own size.
    width: frameWidth,
    height: frameHeight,
  };
  maskSource = source || "segnext";
  // O deslocamento NÃO é reposto aqui. Esta máscara descreve a imagem de
  // referência, e é o deslocamento medido contra ela que a põe no sítio certo.
  // A reposição acontece quando uma imagem nova segue para o motor — aí há
  // referência nova, e o deslocamento recomeça do zero.
  renderMask();
  document.dispatchEvent(new CustomEvent("handsight:review"));
  // A máscara que chegou é a que a câmara esperava: quem a acompanha (a
  // câmara, no modo automático) precisa de saber que a imagem de referência
  // é agora a que esta máscara descreve.
  document.dispatchEvent(new CustomEvent("handsight:mascaraatualizada"));

  // A descrição falada é o retrato de uma ANÁLISE NOVA: só a máscara real a
  // dispara, e uma vez por resposta. A simulação do treino não passa por
  // aqui, e o ao vivo da câmara tem as suas próprias frases (e as classes
  // mudam a cada quadro — ler a lista toda a cada resposta seria um ruído
  // sem fim).
  if (source === "segnext" && !isCameraLive()) describeSegmentation();
}

export function getMaskSource() {
  return maskSource;
}

// ---- The simulated mask ----
//
// The training mode knows exactly what is in its pictures: the shapes are
// known, so the map handed to the app is the right one, without the model and
// without the download. The mask that was on the stage before goes back when
// the training ends.

let simulacaoAtiva = false;
let segmentacaoAntesDaSimulacao = null;
let fonteAntesDaSimulacao = null;

/** Is the mask on the stage a simulated one? */
export function isSimulatedSegmentation() {
  return simulacaoAtiva;
}

/**
 * Turns the simulation on, BEFORE the training picture arrives: with the flag
 * up the model does not run, and the mask that was there is kept aside to go
 * back when the training ends.
 */
export function beginSimulatedSegmentation() {
  if (simulacaoAtiva) return;
  segmentacaoAntesDaSimulacao = lastSegmentation;
  fonteAntesDaSimulacao = maskSource;
  simulacaoAtiva = true;
  // A resposta do modelo que estava a caminho pertence a outra imagem: ela
  // não pode chegar e pintar a máscara real por cima da simulada. O pedido
  // fica sem resposta - como acontece quando uma imagem nova entra.
  segmentationRequestId += 1;
  esperaDaImagem += 1;
  cancelSegnext();
}

/**
 * Hands over the simulated map. It has the same shape as the map the model
 * returns, so the rest of the app cannot tell the difference.
 */
export function setSimulatedSegmentation(segmentation, frameWidth, frameHeight) {
  if (!segmentation) return;
  beginSimulatedSegmentation();
  lastSegmentation = {
    ...segmentation,
    width: frameWidth || frame.width,
    height: frameHeight || frame.height,
  };
  maskSource = "simulated";
  renderMask();
  document.dispatchEvent(new CustomEvent("handsight:review"));
  document.dispatchEvent(new CustomEvent("handsight:mascaraatualizada"));
}

/** Takes the simulated mask away: the mask that was there goes back. */
export function clearSimulatedSegmentation({ restaurar = true } = {}) {
  if (!simulacaoAtiva) return;
  simulacaoAtiva = false;
  if (restaurar) {
    lastSegmentation = segmentacaoAntesDaSimulacao;
    maskSource = fonteAntesDaSimulacao || "segnext";
  } else {
    // A new photograph took the stage: the mask that was kept aside belongs
    // to the old one, so it cannot go back.
    lastSegmentation = null;
    maskSource = "segnext";
  }
  segmentacaoAntesDaSimulacao = null;
  fonteAntesDaSimulacao = null;
  renderMask();
  document.dispatchEvent(new CustomEvent("handsight:review"));
  document.dispatchEvent(new CustomEvent("handsight:mascaraatualizada"));

  // A máscara da fotografia estava ainda a caminho quando o treino começou:
  // ela foi pedida de novo, porque a resposta antiga já não conta.
  if (restaurar && !lastSegmentation && document.getElementById("segOn")?.checked) {
    setSegPhase("loading");
    runActiveSegmentation().catch(reportSegmentationError);
  }
}

/**
 * The training ended and a new picture is on the stage: the mask goes away
 * for good and the model reads the new frame.
 */
export function retomarMascaraReal() {
  if (!simulacaoAtiva) return;
  clearSimulatedSegmentation({ restaurar: false });
  limparMascara();
  if (document.getElementById("segOn")?.checked) {
    setSegPhase("loading");
    runActiveSegmentation().catch(reportSegmentationError);
  } else {
    setSegPhase("off");
  }
}

export async function initDeepLab() {
  const section = document.createElement("section");
  section.className = "sheet";
  section.id = "segSection";
  section.dataset.segPhase = "idle";
  section.setAttribute("role", "dialog");
  section.setAttribute("aria-modal", "true");
  section.setAttribute("aria-labelledby", "p-seg-t");
  section.hidden = true;
  section.innerHTML = `
    <div class="sheet-head">
      <div class="sheet-title">
        <span id="p-seg-t">Segmentation</span>
        <label class="master" for="segOn">
          <input type="checkbox" id="segOn" role="switch" checked aria-label="Enable mask" aria-describedby="segOn-desc">
          <span class="switch-track" aria-hidden="true"><span class="switch-knob"></span></span>
        </label>
        <button class="help" type="button" aria-label="Help: segmentation" aria-describedby="help-seg">?</button>
      </div>
      <div class="sheet-tools">
        <button class="sheet-close" type="button" data-close aria-label="Close">✕</button>
      </div>
    </div>
    <span class="sr-only" id="segOn-desc">When on, the detected classes are overlaid on panel B and spoken with audio guidance when the class changes. The model is loaded as soon as the app opens and its weights are kept for offline use.</span>
    <div class="sheet-body">
      <span class="help-pop" id="help-seg"><b>Enable mask</b> overlays the detected classes on <b>B</b> and lets the class be spoken as the probe moves. <b>Backbone</b> chooses which SegNeXt runs: they all know the same 150 ADE20K classes and differ in size and precision. <b>Describe the image</b> speaks the classes the model found when a new segmentation arrives — a spoken picture of the whole image, from the largest class to the smallest; it respects the Min area and Confidence filters and stays quiet on the live camera and during training. <b>Opacity</b> sets how strongly the mask covers <b>B</b>. <b>Min area</b> hides classes smaller than the chosen share of the image. <b>Confidence</b> hides the whole class when the model is not sure enough about it. <b>Overall confidence</b> is the average confidence of the classes on the mask, with each class counting according to the area it covers. The model runs in a background worker, and its weights are kept for the offline use.</span>
      <div id="segWorkerStatus" class="segWorkerStatus" role="status" aria-live="polite" hidden>
        <span class="segWorkerSpinner" aria-hidden="true"></span>
        <span id="segWorkerStatusText"></span>
      </div>
      <div id="segnextBlock">
        <div class="modelOptionRow">
          <label for="segnextBackbone">Backbone</label>
          <select id="segnextBackbone" aria-describedby="segnextBackboneHelp">
            <option value="segnext-mscan-t">SegNeXt MSCAN-T · ~17 MB · ~41,1 mIoU</option>
            <option value="segnext-mscan-s">SegNeXt MSCAN-S · ~53 MB · ~44,3 mIoU</option>
            <option value="segnext-mscan-b">SegNeXt MSCAN-B · ~106 MB · ~48,5 mIoU</option>
            <option value="segnext-mscan-l">SegNeXt MSCAN-L · ~187 MB · ~51,0 mIoU</option>
          </select>
        </div>
        <span class="sr-only" id="segnextBackboneHelp">Choose the backbone that runs the 150 ADE20K classes. MSCAN-S is the default and the lightest that is still as precise as the SegFormer-B3; MSCAN-L is the most precise; MSCAN-T is the fastest and the smallest. Every option is 17, 53, 106 or 187 MB and loads as soon as the app opens, staying cached for offline use; changing it analyses the photograph again.</span>
      </div>
      <div class="switchRow">
        <label class="switch" for="segDescribe">
          <input type="checkbox" id="segDescribe" data-fem role="switch" checked aria-describedby="segDescribe-desc">
          <span class="switch-track" aria-hidden="true"><span class="switch-knob"></span></span>
          <span class="switch-text">Describe the image</span>
        </label>
        <span class="sr-only" id="segDescribe-desc">When a new segmentation arrives, speaks the classes the model found in the picture — for example, in the image there are sky, mountain and tree. Only the classes that pass the Min area and Confidence filters are named. The live camera and the training mode are not described.</span>
      </div>
      <!-- Os pesos para trabalhar sem rede: chegam com a instalacao da app, e
           a nota diz o que ja esta guardado. Nao ha botao - ninguem tem de
           pedir nada, a app fica pronta sozinha. -->
      <p class="panelNote segOfflineNote" id="segOfflineNote" role="status" aria-live="polite"></p>
      <div class="sliderRow">
        <label for="segOpacity">Opacity</label>
        <!-- A máscara começa INVISÍVEL. Ela é calculada e lida pela sonda e
             pela voz desde o primeiro momento; o que zero faz é não a tapar com
             a foto. O padrão antigo (50%) punha uma camada de cor por cima da
             imagem para quem nunca tinha pedido máscara nenhuma. -->
        <input type="range" id="segOpacity" min="0" max="100" value="0">
        <span class="readout" id="segOpacityVal">0%</span>
      </div>
      <div class="sliderRow">
        <label for="segMinArea">Min area</label>
        <input
          type="range"
          id="segMinArea"
          min="0"
          max="${MAX_MIN_AREA}"
          step="0.1"
          value="${DEFAULT_MIN_AREA}"
          aria-describedby="segMinAreaHelp"
        >
        <span class="readout" id="segMinAreaVal">${formatPercent(DEFAULT_MIN_AREA)}</span>
      </div>
      <span class="sr-only" id="segMinAreaHelp">Hide detected classes that occupy less than the selected percentage of the image.</span>
      <div id="deeplabReport">
        <div class="sliderRow" id="segConfidenceRow">
          <label for="segConfidence">Confidence</label>
          <input
            type="range"
            id="segConfidence"
            min="0"
            max="100"
            step="1"
            value="${DEFAULT_CONFIDENCE}"
            aria-describedby="segConfidenceHelp"
          >
          <span class="readout" id="segConfidenceVal">${DEFAULT_CONFIDENCE}%</span>
        </div>
        <span class="sr-only" id="segConfidenceHelp">Hide the whole class when its average confidence is below the selected threshold. A class the model is unsure about is removed as a whole, never in pieces.</span>
        <div class="segOverallRow" id="segOverallRow">
          <span class="segOverallLabel" id="segOverallLabel">Overall confidence</span>
          <span class="readout" id="segOverallVal" aria-describedby="segOverallHelp">-</span>
        </div>
        <span class="sr-only" id="segOverallHelp">The average confidence of the classes shown on the mask, weighted by the area each one covers.</span>
        <div id="segLegend" class="segLegend" tabindex="0" role="group" aria-label="Segmentation legend"></div>
      </div>
    </div>
  `;
  // O painel entra no lugar reservado no HTML, entre o 02 e o 04.
  const slot = document.getElementById("segSlot");
  if (slot) slot.replaceChildren(section);
  else document.body.appendChild(section);

  // This section is built after the page loaded, so it is the one piece of
  // markup that arrives in English. Translating the document once more puts it
  // (and anything else added later) into the language already chosen.
  refreshLocale();
  workerStatusElement = document.getElementById("segWorkerStatus");
  workerStatusText = document.getElementById("segWorkerStatusText");
  overallConfidenceElement = document.getElementById("segOverallVal");

  const panelB = document.getElementById("filtered");
  const stage = panelB.closest(".canvas-stage");
  if (!stage) return;

  // A separate, transparent layer lets the mask be replaced cleanly whenever
  // a slider changes, without repainting or flickering the filtered image.
  maskCanvas = document.createElement("canvas");
  maskCanvas.id = "segMask";
  maskCanvas.className = "seg-mask";
  const maskSize = maskDisplaySize();
  maskCanvas.width = maskSize.width;
  maskCanvas.height = maskSize.height;
  maskCanvas.setAttribute("aria-hidden", "true");
  maskCanvas.hidden = true;
  stage.appendChild(maskCanvas);
  // A mascara vive na memoria do CPU, como o palco: e a camada que esta
  // POR CIMA da fotografia, e uma camada que desaparece deixa o utilizador
  // sem fotografia E sem mascara - sem nenhuma pista do que aconteceu.
  maskCtx = maskCanvas.getContext("2d", { willReadFrequently: true });
  maskRegionKey = maskRegionKeyNow();

  // The mask sits over the picture, not over the whole canvas: the canvas
  // takes the shape of the screen, the picture keeps its own. Its place comes
  // from the CSS variables the canvas publishes, so it never lags behind the
  // picture.
  document.addEventListener("handsight:layout", () => {
    // The fill setting may have changed, the window may have changed shape or
    // a grid block may have been picked: the visible region moves, so the mask
    // is sized and drawn again to keep the class colours on the pixels they
    // belong to.
    if (maskRegionKey !== maskRegionKeyNow()) {
      renderMask();
    }
  });

  classLabel = document.createElement("div");
  classLabel.id = "segClassLabel";
  classLabel.className = "seg-class-label";
  classLabel.setAttribute("role", "status");
  classLabel.setAttribute("aria-live", "polite");
  classLabel.setAttribute("aria-atomic", "true");
  classLabel.hidden = true;
  stage.appendChild(classLabel);

  // When spoken guidance is on, the class is already announced by the
  // sonifier; keep this label visual only to avoid a double announcement.
  // With guidance off, the live region is the accessible equivalent.
  const voiceGuidanceSwitch = document.getElementById("voiceGuidance");
  const syncClassLiveRegion = () => {
    if (!classLabel) return;
    if (voiceGuidanceSwitch?.checked) {
      classLabel.removeAttribute("role");
      classLabel.removeAttribute("aria-live");
      classLabel.removeAttribute("aria-atomic");
    } else {
      classLabel.setAttribute("role", "status");
      classLabel.setAttribute("aria-live", "polite");
      classLabel.setAttribute("aria-atomic", "true");
    }
  };
  syncClassLiveRegion();
  voiceGuidanceSwitch?.addEventListener("change", syncClassLiveRegion);

  const segOn = document.getElementById("segOn");
  const opacity = document.getElementById("segOpacity");
  const opacityVal = document.getElementById("segOpacityVal");
  const minArea = document.getElementById("segMinArea");
  const minAreaVal = document.getElementById("segMinAreaVal");
  const confidence = document.getElementById("segConfidence");
  const confidenceVal = document.getElementById("segConfidenceVal");

  updateMinAreaReadout(minArea, minAreaVal);
  updateConfidenceReadout(confidence, confidenceVal);

  // A language change rewrites every number and sentence this section owns:
  // readouts, the legend (class names included), the probe label and the model
  // status line. Rebuilding is idempotent, so it is safe during init too.
  document.addEventListener("handsight:locale", () => {
    updateMinAreaReadout(minArea, minAreaVal);
    updateConfidenceReadout(confidence, confidenceVal);
    if (opacityVal) opacityVal.textContent = `${opacity.value}%`;
    renderMask();
    // O seletor de backbone e desta secção: o nome de cada opcao e o seu
    // aria-label sao escritos com a lingua do momento. Sem esta chamada, a
    // ficha do backbone continuava na lingua de antes da mudanca.
    refreshSegnextLabels();
    // The probe label is rebuilt from the last point, so it keeps matching the
    // mask and the sweep instead of jumping to the top-left corner.
    if (lastProbePoint) showClassLabelAt(lastProbePoint.x, lastProbePoint.y);
  });

  opacity.addEventListener("input", () => {
    opacityVal.textContent = `${opacity.value}%`;
    renderMask();
  });

  minArea.addEventListener("input", () => {
    updateMinAreaReadout(minArea, minAreaVal);
    renderMask();
  });

  confidence.addEventListener("input", () => {
    updateConfidenceReadout(confidence, confidenceVal);
    renderMask();
  });

  // Os seletores de dataset e qualidade saíram do painel com o motor DeepLab:
  // o SegNeXt é o único motor e já vem com as classes e os pesos escolhidos.
  // Os elementos não existem mais, e ligar ouvinte neles quebraria a
  // inicialização inteira do app.

  // ---- O motor da segmentação ----
  // O seletor escolhe quem desenha a máscara: o SegNeXt (o motor real) ou a
  // simulação do modo de treino. Opacidade, área mínima e confiança valem
  // para os dois, porque são filtros da máscara, não do modelo.
  // Avisa o módulo de voz que o motor mudou, para ele recalcular as opções que
  // dependem da máscara. O evento é o único acoplamento entre os dois.
function refreshVoiceEngineOptions() {
  document.dispatchEvent(new CustomEvent("handsight:engine"));
}

function applyEngine(engine, options = {}) {
    // Trocar de motor para o anterior no meio: se a resposta dele chegasse
    // depois, escreveria na linha de status do motor que agora está na tela.
    const anterior = maskSource;
    if (anterior !== engine) {
      if (anterior === "segnext") cancelSegnext();
      // A fila do motor é abandonada pelo token de requisição.
      segmentationRequestId += 1;
    }

    const autoRun = options.autoRun !== false;
    maskSource = engine;

    // O SegNeXt é o único motor: classe e confiança de verdade, então a legenda,
    // o filtro de confiança e a confiança geral ficam. Opacidade e área mínima
    // estão fora do bloco, porque filtram a máscara, não o modelo.
    document.getElementById("voiceConfidenceRow")?.toggleAttribute("hidden", false);
    refreshVoiceEngineOptions();

    if (!autoRun) return;

    runSegnext();
  }

  // O SegNeXt é o único motor: o painel abre com o seletor de backbone.
  // O seletor de "Modelo" saiu - tinha uma única opção, que é um menu sem
  // escolha nenhuma. A informação que ele dava (o motor é local e traz as
  // 150 classes do ADE20K) está no texto de ajuda do painel.
  applyEngine("segnext", { autoRun: false });

  // A descrição da imagem: ligada de fábrica, guardada como o preenchimento.
  // O estado chega do armazenamento; o `checked` do HTML é o padrão ligado.
  const describeSwitch = document.getElementById("segDescribe");
  if (describeSwitch) {
    describeSwitch.checked = describeImageEnabled();
    describeSwitch.addEventListener("change", () => {
      setDescribeImage(describeSwitch.checked);
    });
  }

  segOn.addEventListener("change", async () => {
    if (!segOn.checked) {
      segmentationRequestId += 1;
      esperaDaImagem += 1;
      setSegPhase("off");
      renderMask();
      hideClassLabel();
      hideWorkerStatus();
      return;
    }

    if (!getLastImage()) {
      setSegPhase("idle");
      return;
    }

    try {
      await runActiveSegmentation();
    } catch (error) {
      reportSegmentationError(error);
    }
  });

  // The switch starts checked, so no change event fires on load. Segment the
  // image that may already be on screen.
  if (segOn.checked) {
    if (getLastImage()) {
      runActiveSegmentation().catch(reportSegmentationError);
    } else {
      setSegPhase("idle");
    }
  } else {
    setSegPhase("off");
  }
}

// Segmenta o quadro que esta na frame AGORA, sem os efeitos de uma imagem
// nova: o handsight:image zera o modo quadrante, limpa a mascara e dispara a
// revisao, e nada disso Ç¸ o que se quer a cada quadro do ao vivo. E o que o
// processamento ao vivo chama quando ha imagem nova na frame.
export function reSegmentarFrameAtual(imagem = null) {
  if (!document.getElementById("segOn")?.checked) return Promise.resolve(false);
  return runActiveSegmentation(imagem);
}

// Runs the model that is selected in the panel. There is only one engine:
// SegNeXt (MSCAN + LightHamHead). The training picture is the exception -
// its mask comes from the training itself, and a model has nothing to say
// about a drawing of shapes.
//
// `imagem` é o quadro a segmentar, quando quem pede já o escolheu (o ao vivo
// espera por um quadro nítido e manda esse, em vez do que estiver na frame
// quando o motor arranca). Sem ele, vale o quadro actual da frame.
function runActiveSegmentation(imagem = null) {
  // A training picture: the mask comes from the training itself, and the
  // model has nothing to say about a drawing of shapes.
  if (simulacaoAtiva) return Promise.resolve(false);
  runSegnext(null, imagem);
  return Promise.resolve(false);
}

function updateMinAreaReadout(input, output) {
  const value = Number(input.value);
  output.textContent = formatPercent(value);
  input.setAttribute(
    "aria-valuetext",
    t("seg.minArea.valuetext", { value: formatPercent(value) }),
  );
}

function updateConfidenceReadout(input, output) {
  const value = Number(input.value);
  output.textContent = `${formatNumber(value)}%`;
  input.setAttribute(
    "aria-valuetext",
    t("seg.confidence.valuetext", { value: formatNumber(value) }),
  );
}

// One decimal, but a trailing ",0" (or ".0") is dropped: 0,5% and 2%, not
// 0,50% and 2,0%.
function formatPercent(value) {
  const number = Number(value);
  const safeValue = Number.isFinite(number) ? number : 0;
  return `${formatNumber(safeValue, 1).replace(/[,.]0$/, "")}%`;
}

// O nome do modelo que desenhou a máscara no ecrã, e o conjunto de classes que
// usou. O SegNeXt é o único motor (e a simulação do treino desenha a máscara
// ela própria): a etiqueta é sempre a dele.
function activeDatasetLabel() {
  return "SegNeXt Apache-2.0";
}

// The status line inside the Segmentation panel. It carries the state of the
// work: what is happening now, and what went wrong. The state is kept on the
// element so the spinner can stop turning once there is nothing left to wait
// for.
function showWorkerStatus(message, autoHideMs = 0, state = "loading") {
  if (!workerStatusElement || !workerStatusText) return;
  clearTimeout(workerStatusTimer);
  workerStatusText.textContent = message;
  workerStatusElement.dataset.state = state;
  workerStatusElement.hidden = false;

  if (autoHideMs > 0) {
    workerStatusTimer = setTimeout(() => {
      workerStatusElement.hidden = true;
    }, autoHideMs);
  }
}

function hideWorkerStatus() {
  clearTimeout(workerStatusTimer);
  if (workerStatusElement) workerStatusElement.hidden = true;
}

function setSegPhase(phase) {
  // Keeps the current model phase on the section so future UI can react to it
  // (loading / ready / error / off / idle).
  const section = document.getElementById("segSection");
  if (section) section.dataset.segPhase = phase;
}

function reportSegmentationError(error) {
  console.error("DeepLab segmentation failed:", error);
  setSegPhase("error");
  // The failure stays on screen until the next attempt: a model that cannot be
  // downloaded has to be visible, not a line that vanishes in five seconds.
  showWorkerStatus(t("status.segFailed"), 0, "error");
}

function colorKey(r, g, b) {
  return (r << 16) | (g << 8) | b;
}

/**
 * Removes classes whose share of the segmentation map is below minAreaPercent.
 * The color-coded segmentation output uses each legend color to identify one
 * detected class. Pixels from discarded classes become transparent.
 */
export function filterSegmentationByArea(segmentation, minAreaPercent) {
  const width = Number(segmentation?.width) || 0;
  const height = Number(segmentation?.height) || 0;
  const totalPixels = width * height;
  const requested = Number(minAreaPercent);
  const threshold = Math.max(
    0,
    Math.min(MAX_MIN_AREA, Number.isFinite(requested) ? requested : DEFAULT_MIN_AREA),
  );
  const data = new Uint8ClampedArray(segmentation?.segmentationMap || []);
  const colorCounts = new Map();
  const legendColors = new Map();

  for (const [name, color] of Object.entries(segmentation?.legend || {})) {
    if (!Array.isArray(color) || color.length < 3) continue;
    const key = colorKey(color[0], color[1], color[2]);
    const names = legendColors.get(key) || [];
    names.push(name);
    legendColors.set(key, names);
  }

  if (totalPixels > 0 && data.length >= totalPixels * 4) {
    for (let offset = 0; offset < totalPixels * 4; offset += 4) {
      const key = colorKey(data[offset], data[offset + 1], data[offset + 2]);
      colorCounts.set(key, (colorCounts.get(key) || 0) + 1);
    }
  }

  const hiddenColorKeys = new Set();
  if (threshold > 0 && totalPixels > 0) {
    const minimumPixels = (totalPixels * threshold) / 100;
    for (const [key, count] of colorCounts) {
      if (legendColors.has(key) && count < minimumPixels) {
        hiddenColorKeys.add(key);
      }
    }

    if (hiddenColorKeys.size > 0) {
      for (let offset = 0; offset < totalPixels * 4; offset += 4) {
        const key = colorKey(data[offset], data[offset + 1], data[offset + 2]);
        if (hiddenColorKeys.has(key)) data[offset + 3] = 0;
      }
    }
  }

  return {
    data,
    width,
    height,
    threshold,
    colorCounts,
    legendColors,
    hiddenColorKeys,
  };
}

/**
 * Hides the classes the model is not confident enough about.
 *
 * The decision is taken for the whole class, never for single pixels: a class
 * whose average confidence is below the threshold leaves the mask entirely.
 * Removing only the unsure pixels would cut holes in regions the model was
 * mostly sure about, which is exactly what the picture should not show.
 */
export function filterByConfidence(segmentation, areaFilteredData, thresholdPercent) {
  const data = new Uint8ClampedArray(areaFilteredData);
  const requested = Number(thresholdPercent);
  const threshold = Math.max(
    0,
    Math.min(100, Number.isFinite(requested) ? requested : DEFAULT_CONFIDENCE),
  );
  const hiddenColorKeys = new Set();
  if (threshold <= 0) return { data, hiddenColorKeys };

  const confidenceByColor = segmentation?.confidenceByColor;
  if (!confidenceByColor) return { data, hiddenColorKeys };

  for (const [key, confidence] of confidenceByColor) {
    const value = Number(confidence);
    if (!Number.isFinite(value)) continue;
    if (value * 100 < threshold) hiddenColorKeys.add(key);
  }
  if (hiddenColorKeys.size === 0) return { data, hiddenColorKeys };

  // Every pixel of a hidden class becomes transparent, in one pass.
  const width = Number(segmentation?.width) || 0;
  const height = Number(segmentation?.height) || 0;
  const totalPixels = width * height;
  for (let offset = 0; offset < totalPixels * 4; offset += 4) {
    const key = colorKey(data[offset], data[offset + 1], data[offset + 2]);
    if (hiddenColorKeys.has(key)) data[offset + 3] = 0;
  }

  return { data, hiddenColorKeys };
}

/**
 * The confidence of the whole picture: the average of the class confidences,
 * weighted by the area each class covers. A class that covers half the
 * picture counts twice as much as one that covers a quarter of it.
 */
export function overallConfidence(entries) {
  let weighted = 0;
  let weight = 0;

  for (const entry of entries || []) {
    if (entry.hidden) continue;
    const confidence = Number(entry.averageConfidence);
    if (!Number.isFinite(confidence)) continue;
    weighted += confidence * entry.count;
    weight += entry.count;
  }

  return weight > 0 ? weighted / weight : null;
}

// ---- A descrição falada da imagem ----
//
// A segmentação já sabe o que está na fotografia — só falta dizê-lo. Quando
// uma análise nova chega, a lista das classes que ficaram na máscara (as
// mesmas que a legenda mostra: as que passam nos filtros de área e de
// confiança) vira uma frase única: "Na imagem há céu, montanha e árvore."
// É o retrato da imagem inteira, e sai pela MESMA voz da orientação, um
// pouco mais devagar para que os nomes se ouçam bem.
//
// É uma aproximação honesta de uma IA de análise de imagem: cada nome vem
// do modelo, na língua da app, do maior para o menor pedaço.

/** Lê a opção "Descrever a imagem" (ligada por defeito). */
export function describeImageEnabled() {
  try {
    return localStorage.getItem(DESCRIBE_STORAGE_KEY) !== "0";
  } catch {
    return true;
  }
}

function setDescribeImage(on) {
  try {
    localStorage.setItem(DESCRIBE_STORAGE_KEY, on ? "1" : "0");
  } catch {
    // Sem localStorage (modo privado): o valor fica só nesta sessão.
  }
}

/**
 * A frase da imagem: as classes visíveis, do maior pedaço para o menor,
 * unidas pelo "e" da língua ("céu, montanha e árvore").
 *
 * Os filtros já correram — a legenda e a máscara usam o MESMO resultado
 * (guardado pela última pintura), por isso a descrição nunca discorda do que
 * está na tela: o que a legenda esconde, a descrição não diz.
 */
function describeSentence() {
  if (!lastSegmentation?.legend || !lastFilteredInfo) return null;

  const totalPixels = (lastFilteredInfo.width || 0) * (lastFilteredInfo.height || 0);
  const classes = [];
  for (const [name, color] of Object.entries(lastSegmentation.legend)) {
    if (!Array.isArray(color) || color.length < 3) continue;
    const key = colorKey(color[0], color[1], color[2]);
    if (hiddenColorKeys.has(key)) continue;
    const count = lastFilteredInfo.colorCounts.get(key) || 0;
    if (totalPixels > 0 && count === 0) continue;
    classes.push({ name, count });
  }
  if (classes.length === 0) return null;

  // Do maior pedaço para o menor: quem ouve a frase ouve primeiro o que
  // domina a imagem.
  classes.sort((a, b) => b.count - a.count);
  const names = classes.map((entry) => lowerClassName(translateClass(entry.name)));
  return t("seg.describe.image", {
    list: joinClassNames(names),
    n: names.length,
  });
}

/**
 * Legend labels come capitalized ("Céu", "Montanha"); no meio da frase vão em
 * minúscula ("céu, montanha e árvore"), como se escreve naturalmente. Siglas
 * como "TV" ficam como estão.
 */
function lowerClassName(name) {
  if (!name) return name;
  if (name.length > 1 && name === name.toLocaleUpperCase(speechLang())) return name;
  return name.charAt(0).toLocaleLowerCase(speechLang()) + name.slice(1);
}

/**
 * Joins the class names with the list style of the active language: "sky,
 * mountain and tree" / "céu, montanha e árvore". The Intl.ListFormat does
 * the conjunction, and a single name goes out unjoined.
 */
function joinClassNames(names) {
  if (names.length === 1) return names[0];
  try {
    const formatter = new Intl.ListFormat(speechLang(), {
      style: "long",
      type: "conjunction",
    });
    return formatter.format(names);
  } catch {
    return names.join(", ");
  }
}

/**
 * Speaks the description of the image: the classes of the mask that arrived,
 * in the language of the app, through the same voice as the guidance. Only
 * a REAL, NEW analysis speaks — the training simulation and the live camera
 * stay out (the caller checks both).
 */
function describeSegmentation() {
  if (!describeImageEnabled()) return false;
  if (!speechSupported()) return false;
  // O interruptor mestre da voz manda em tudo o que é falado, como no treino
  // e na câmara: com a orientação desligada, a descrição fica calada.
  if (!document.getElementById("voiceGuidance")?.checked) return false;

  const sentence = describeSentence();
  if (!sentence) return false;

  // A descrição entra na MESMA fila da voz das classes (sonifier): sai inteira
  // e uma de cada vez - se a leitura automática estiver a falar, espera a
  // frase dela acabar em vez de a cortar. Um pouco mais devagar que o normal,
  // para que os nomes das classes se distingam.
  return anunciaLeitura(sentence, { rate: 0.95, tipo: "descricao" });
}

function updateLegend(
  legend,
  filtered,
  confidenceFiltered = null,
  confidenceThreshold = 0,
  confidenceByColor = null,
) {
  const container = document.getElementById("segLegend");
  if (!container) return;

  container.replaceChildren();

  // O motor e um so (SegNeXt): nao ha ramos por escolher aqui, e a legenda
  // e sempre a do mesmo modelo.

  const entries = Object.entries(legend || {});
  if (entries.length === 0) {
    const empty = document.createElement("div");
    empty.className = "segLegend-note";
    empty.textContent = t("seg.legend.empty");
    container.appendChild(empty);
    updateOverallConfidence(null);
    return;
  }

  const title = document.createElement("div");
  title.className = "segLegend-title";
  title.textContent = t("seg.legend.title", { dataset: activeDatasetLabel() });
  container.appendChild(title);

  const totalPixels = (filtered?.width || 0) * (filtered?.height || 0);
  const confidenceHidden = confidenceFiltered?.hiddenColorKeys || new Set();
  let hiddenByAreaCount = 0;
  let hiddenByConfidenceCount = 0;
  const summaryEntries = [];

  const table = document.createElement("table");
  table.className = "segLegend-table";

  const head = document.createElement("thead");
  const headerRow = document.createElement("tr");

  const classHeader = document.createElement("th");
  classHeader.scope = "col";
  classHeader.textContent = t("seg.legend.class");

  const areaHeader = document.createElement("th");
  areaHeader.scope = "col";
  areaHeader.className = "segLegend-area";
  areaHeader.textContent = "A";
  areaHeader.title = t("seg.legend.area");
  areaHeader.setAttribute("aria-label", t("seg.legend.area"));

  const confidenceHeader = document.createElement("th");
  confidenceHeader.scope = "col";
  confidenceHeader.className = "segLegend-confidence";
  confidenceHeader.textContent = "C";
  confidenceHeader.title = t("seg.legend.confidence");
  confidenceHeader.setAttribute("aria-label", t("seg.legend.confidence"));

  headerRow.append(classHeader, areaHeader, confidenceHeader);
  head.appendChild(headerRow);
  table.appendChild(head);

  const body = document.createElement("tbody");

  for (const [name, color] of entries) {
    if (!Array.isArray(color) || color.length < 3) continue;

    const key = colorKey(color[0], color[1], color[2]);
    const count = filtered?.colorCounts.get(key) || 0;
    const area = totalPixels > 0 ? (count / totalPixels) * 100 : 0;
    const hiddenByArea = filtered?.hiddenColorKeys.has(key) || false;
    const hiddenByConfidence = confidenceHidden.has(key);
    const hidden = hiddenByArea || hiddenByConfidence;
    if (hiddenByArea) hiddenByAreaCount += 1;
    // A class the area filter already took out is not counted again here:
    // the confidence note says how many more classes left the mask.
    if (hiddenByConfidence && !hiddenByArea) hiddenByConfidenceCount += 1;

    const averageConfidence = confidenceByColor?.get(key);
    summaryEntries.push({
      count,
      hidden,
      averageConfidence,
    });

    const row = document.createElement("tr");
    row.className = `segLegend-item${hidden ? " is-filtered" : ""}`;
    if (hiddenByArea && hiddenByConfidence) row.dataset.hiddenBy = "both";
    else if (hiddenByArea) row.dataset.hiddenBy = "area";
    else if (hiddenByConfidence) row.dataset.hiddenBy = "confidence";

    const classCell = document.createElement("td");
    const classContent = document.createElement("span");
    classContent.className = "segLegend-class";
    const swatch = document.createElement("span");
    swatch.className = "segLegend-swatch";
    swatch.style.backgroundColor = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
    swatch.setAttribute("aria-hidden", "true");

    const label = document.createElement("span");
    label.className = "segLegend-name";
    label.textContent = translateClass(name);
    classContent.append(swatch, label);
    classCell.appendChild(classContent);
    if (hiddenByArea && hiddenByConfidence) {
      classCell.title = t("seg.legend.rowHiddenBoth");
    } else if (hiddenByArea) {
      classCell.title = t("seg.legend.rowHiddenArea");
    } else if (hiddenByConfidence) {
      classCell.title = t("seg.legend.rowHiddenConfidence");
    }

    const areaCell = document.createElement("td");
    areaCell.className = "segLegend-area";
    areaCell.textContent = formatPercent(area);
    areaCell.title = t("seg.legend.cellArea", {
      value: formatPercent(area),
    });

    const confidenceCell = document.createElement("td");
    confidenceCell.className = "segLegend-confidence";
    confidenceCell.textContent =
      averageConfidence === undefined
        ? "—"
        : formatPercent(averageConfidence * 100);
    confidenceCell.title =
      averageConfidence === undefined
        ? t("seg.legend.confidenceNone")
        : t("seg.legend.cellConfidence", {
            value: formatPercent(averageConfidence * 100),
          });

    row.append(classCell, areaCell, confidenceCell);
    body.appendChild(row);
  }

  table.appendChild(body);
  container.appendChild(table);

  const note = document.createElement("div");
  note.className = "segLegend-note";
  // What was removed, and why: the area filter and the confidence filter are
  // two different decisions, and the legend says which one took each class
  // out.
  const notes = [];
  if (hiddenByAreaCount > 0) {
    notes.push(
      t("seg.legend.noteHidden", {
        n: hiddenByAreaCount,
        threshold: formatPercent(filtered.threshold),
      }),
    );
  } else {
    notes.push(t("seg.legend.noteAll"));
  }
  if (confidenceThreshold > 0 && hiddenByConfidenceCount > 0) {
    notes.push(
      t("seg.legend.noteConfidence", {
        n: hiddenByConfidenceCount,
        threshold: formatNumber(confidenceThreshold),
      }),
    );
  }
  notes.push(t("seg.legend.noteConfidenceMeaning"));
  note.textContent = notes.join(" ");
  container.appendChild(note);

  updateOverallConfidence(overallConfidence(summaryEntries));
}

// The confidence of the whole picture, as a weighted average of the classes.
function updateOverallConfidence(value) {
  if (!overallConfidenceElement) return;
  overallConfidenceElement.textContent =
    value === null || value === undefined
      ? "—"
      : formatPercent(value * 100);
}

// The size of the visible region as it is shown on the stage: the active
// crop (already the covering part in fill mode). The mask canvas lives at
// this size, so drawing the region into it never stretches the classes away
// from the picture.
function maskDisplaySize() {
  const { sw, sh } = getCrop();
  return {
    width: Math.max(1, Math.round(sw)),
    height: Math.max(1, Math.round(sh)),
  };
}

// Identifies everything that moves the mask's pixels on the stage: the
// visible region and the mask canvas size. A layout that leaves this key
// unchanged only moves the mask in CSS, so the mask does not need repainting.
function maskRegionKeyNow() {
  const region = getCrop();
  const size = maskDisplaySize();
  return `${region.sx},${region.sy},${region.sw},${region.sh}|${size.width}x${size.height}`;
}

// The mask lives at the resolution of the visible region: it follows the
// frame when a new photo arrives, so the class colours sit exactly on the
// pixels they were predicted for. When the fill setting crops it, the mask is
// sized and drawn again with it.
function resizeMaskCanvas() {
  if (!maskCanvas) return;
  const size = maskDisplaySize();
  if (maskCanvas.width !== size.width || maskCanvas.height !== size.height) {
    maskCanvas.width = size.width;
    maskCanvas.height = size.height;
  }
}

// A pintura da mascara: dois canvas temporarios, um putImageData e dois
// drawImage por mascara nova. Mede-se para saber se a mascara tambem pesa no
// ciclo - e pesa, se a medicao o disser.


function renderMask() {
  medir("mascara.pintar", () => pintarMascara());
  contar("mascara.pinturas");
  // A mascara acabada de ser pintada e, com ela, a fotografia. Se o browser
  // tiver reiniciado a GPU entretanto (o que acontece quando se aloca uma
  // superficie grande, como a mascara), o palco fica vazio - e so volta
  // quando algo o repinta. A fotografia e repintada aqui, sem medir nada.
  repintarFoto();
}

function pintarMascara() {
  if (!maskCtx || !maskCanvas) return;

  resizeMaskCanvas();
  maskRegionKey = maskRegionKeyNow();
  // The mask canvas takes the shape of the visible region on the screen (the
  // selected block or the covering crop in fill mode). Clearing the whole
  // canvas keeps old classes from bleeding through under the new ones.
  maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);

  if (!lastSegmentation) {
    maskCanvas.hidden = true;
    hiddenColorKeys = new Set();
    lastFilteredInfo = null;
    updateLegend({}, null, null, 0, null);
    document.dispatchEvent(new CustomEvent("handsight:review"));
    return;
  }

  const minAreaInput = document.getElementById("segMinArea");
  const minArea = minAreaInput ? Number(minAreaInput.value) : DEFAULT_MIN_AREA;
  const filtered = filterSegmentationByArea(lastSegmentation, minArea);

  const confidenceInput = document.getElementById("segConfidence");
  const confidenceThreshold = confidenceInput
    ? Number(confidenceInput.value)
    : DEFAULT_CONFIDENCE;
  const confidenceFiltered = filterByConfidence(
    lastSegmentation,
    filtered.data,
    confidenceThreshold,
  );
  updateLegend(
    lastSegmentation.legend,
    filtered,
    confidenceFiltered,
    confidenceThreshold,
    lastSegmentation.confidenceByColor,
  );

  // The classes that are not on the mask: the probe stays quiet about them.
  hiddenColorKeys = new Set([
    ...filtered.hiddenColorKeys,
    ...confidenceFiltered.hiddenColorKeys,
  ]);
  // E a descrição falada lê os tamanhos da MESMA pintura: os filtros já
  // decidiram o que fica, e a frase usa o que ficou.
  lastFilteredInfo = filtered;

  const segOn = document.getElementById("segOn");
  if (!segOn?.checked) {
    maskCanvas.hidden = true;
    // The review still runs: with the mask hidden it has to say so, rather
    // than leaving the last observations on screen as if they were current.
    document.dispatchEvent(new CustomEvent("handsight:review"));
    return;
  }

  // Source canvas: exactly the size returned by the segmentation map.
  // Canvases de trabalho REUTILIZADOS: pintar a mascara criava dois canvas
  // novos a cada chamada (e ela corre a cada foto, a cada filtro de opacidade
  // e de area) - so o GC limpava, no meio do ao vivo.
  if (!mascaraFonte) {
    mascaraFonte = document.createElement("canvas");
    mascaraFonteCtx = mascaraFonte.getContext("2d");
    mascaraEscalada = document.createElement("canvas");
    mascaraEscaladaCtx = mascaraEscalada.getContext("2d");
  }
  const sourceMaskCanvas = mascaraFonte;
  if (sourceMaskCanvas.width !== filtered.width || sourceMaskCanvas.height !== filtered.height) {
    sourceMaskCanvas.width = filtered.width;
    sourceMaskCanvas.height = filtered.height;
  } else {
    mascaraFonteCtx.clearRect(0, 0, sourceMaskCanvas.width, sourceMaskCanvas.height);
  }
  mascaraFonteCtx.putImageData(
    new ImageData(confidenceFiltered.data, filtered.width, filtered.height),
    0,
    0,
  );

  // Resized copy: the size of the picture, so the mask lines up with it.
  const resizedMaskCanvas = mascaraEscalada;
  if (resizedMaskCanvas.width !== frame.width || resizedMaskCanvas.height !== frame.height) {
    resizedMaskCanvas.width = frame.width;
    resizedMaskCanvas.height = frame.height;
  } else {
    mascaraEscaladaCtx.clearRect(0, 0, resizedMaskCanvas.width, resizedMaskCanvas.height);
  }
  mascaraEscaladaCtx.drawImage(sourceMaskCanvas, 0, 0, frame.width, frame.height);

  // Sem a régua na tela (ou com um valor impróprio), a máscara fica INVISÍVEL:
  // ela é desenhada e lida, mas não aparece sobre a foto. O padrão é zero.
  const opacityValue = Number(document.getElementById("segOpacity")?.value);
  const opacity = Number.isFinite(opacityValue) ? opacityValue / 100 : 0;

  maskCtx.save();
  maskCtx.globalAlpha = opacity;
  drawMaskForCurrentSelection(maskCtx, resizedMaskCanvas);
  maskCtx.restore();
  // The mask is on the stage again: it was hidden while there was nothing to
  // paint or while its switch was off.
  maskCanvas.hidden = false;

  // The mask settled: tell the local review it has new material to read.
  document.dispatchEvent(new CustomEvent("handsight:review"));
}

function drawMaskForCurrentSelection(ctx, resizedMaskCanvas) {
  const { sx, sy, sw, sh } = getCrop();
  drawFrameInto(
    ctx,
    resizedMaskCanvas,
    { sx, sy, sw, sh },
    { x: 0, y: 0, width: ctx.canvas.width, height: ctx.canvas.height },
  );
}

function hideClassLabel() {
  if (classLabel) classLabel.hidden = true;
}

/**
 * Tira a máscara do palco. Sem excepção: nada de deixar a da fotografia
 * anterior lá pendurada.
 *
 * Quem chama isto é a câmara, quando abre. Sem esta limpeza, a máscara da
 * última fotografia continuava desenhada por cima do vídeo — as cores e a
 * legenda diziam "parede", "céu", "pessoa" de uma imagem que já não estava
 * no palco, e quem olhasse para o ecrã lia as classes erradas para o que a
 * câmara estava a ver.
 *
 * A limpeza é completa de propósito: o mapa, a legenda, o rótulo da sonda e a
 * resposta em curso. Sem cancelar a corrida a meio, a resposta que chega
 * depois pintaria a máscara velha outra vez — e o painel voltaria ao estado
 * "loading" sem nada para carregar.
 */
export function limparMascara() {
  segmentationRequestId += 1;
  // A câmara a abrir também limpa a máscara: a espera de segmentação da
  // fotografia que estava no palco deixa de contar.
  esperaDaImagem += 1;
  lastSegmentation = null;
  mascaraDx = 0;
  mascaraDy = 0;
  mascaraAngulo = 0;
  mascaraEscala = 1;
  if (maskCanvas) maskCanvas.style.transform = "";
  hideClassLabel();
  resizeMaskCanvas();
  // O canvas inteiro, não só o rectângulo da frame: um clearRect só na frame
  // deixava um canto sujo.
  if (maskCtx && maskCanvas) maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
  if (maskCanvas) maskCanvas.hidden = true;
  hiddenColorKeys = new Set();
  lastFilteredInfo = null;
  updateLegend({}, null, null, 0, null);
  if (maskSource === "segnext") cancelSegnext();
  hideWorkerStatus();
  setSegPhase("idle");
  // A revisão local corre outra vez: com a máscara fora do ecrã, ela tem de
  // dizer isso, e não deixar as observações antigas no ar como se fossem
  // do quadro actual.
  document.dispatchEvent(new CustomEvent("handsight:review"));
}

/**
 * Returns the detected class and confidence for a point in panel B, including
 * the current grid crop. Voice guidance uses the same mapping as the visible
 * probe label, so speech and label always agree.
 */
// ---- A máscara deslocada ----
//
// A máscara não é refeita a cada quadro: ela é DESLOCADA para onde a câmara
// andou, e a classe do centro passa a ser lida no ponto deslocado. Assim, com
// a câmara parada numa coisa, não há pedido nenhum ao motor; e quando a câmara
// gira, a máscara nova chega e o deslocamento volta a zero.
//
// O deslocamento é medido em pixéis DA FRAME, e quem o sabe é a câmara (é ela
// que vê o vídeo) — ver deslocarMascara.
let mascaraDx = 0;
let mascaraDy = 0;
// O giro, em graus, no sentido dos ponteiros do relógio (o mesmo do
// `rotate` do CSS).
let mascaraAngulo = 0;
// A escala desde a imagem de referência: 1 é o tamanho com que a máscara foi
// pintada; 1,2 é uma cena 20% maior (câmara mais perto, ou zoom).
let mascaraEscala = 1;

/**
 * Diz à máscara onde a imagem que a descreve está AGORA, em pixéis da frame,
 * e como está: deslocada, rodada e ampliada.
 *
 * Os valores são ABSOLUTOS — o total desde a imagem de referência — e não
 * incrementos: quem os mede já os mede contra essa referência (ver o rastro no
 * `camera.js`). Somar aqui em cima de um valor que já é o total foi um bug: a
 * partir do segundo quadro de movimento a leitura já estava errada.
 *
 * E quando uma máscara nova chega, o deslocamento NÃO é reposto: ela descreve
 * a imagem de referência, e é esse total que a põe no sítio. A reposição
 * acontece quando uma imagem nova segue para o motor — aí há referência nova.
 */
export function deslocarMascara(dx, dy, angulo = 0, escala = 1) {
  const mudou =
    dx !== mascaraDx ||
    dy !== mascaraDy ||
    angulo !== mascaraAngulo ||
    escala !== mascaraEscala;
  mascaraDx = dx;
  mascaraDy = dy;
  mascaraAngulo = angulo;
  mascaraEscala = escala;
  if (!mudou) return;
  // A máscara no ecrã acompanha: mover o canvas por transformação custa nada,
  // ao contrário de a redesenhar (17,6 ms) a cada quadro.
  if (maskCanvas) {
    maskCanvas.style.transform = transformoMascara();
  }
  document.dispatchEvent(new CustomEvent("handsight:review"));
}

/**
 * O transformo da máscara no ecrã, em CSS.
 *
 * O deslocamento vem em pixéis da FRAME, mas o CSS trabalha em pixéis do
 * ECRÃ — e os dois não são a mesma coisa: uma imagem de 640 px da frame pode
 * estar a ocupar 786 px no ecrã. Aplicar o número da frame como se fosse do
 * ecrã fazia a máscara ficar sempre atrás, e a diferença crescia com o
 * afastamento do centro — que é exactamente o que se via.
 *
 * A conta é a ampliação: quantos pixéis de ecrã vale um pixel da frame.
 */
function transformoMascara() {
  const rect = getImageRect();
  const regiao = getCrop();
  if (!maskCanvas || !rect || !regiao || !regiao.sw || !regiao.sh) return "";
  if (!rect.width || !rect.height) return "";

  const tx = mascaraDx * (rect.width / regiao.sw);
  const ty = mascaraDy * (rect.height / regiao.sh);

  const partes = [];
  if (tx || ty) partes.push(`translate(${tx}px, ${ty}px)`);
  if (mascaraAngulo) partes.push(`rotate(${mascaraAngulo}deg)`);
  // A escala vem DEPOIS do giro na cadeia do CSS, e por isso é aplicada
  // primeiro: o ponto da máscara cresce em torno do centro, depois roda, e só
  // então é deslocado. É esta a ordem que `pontoNaMascara` desfaz.
  if (mascaraEscala !== 1) partes.push(`scale(${mascaraEscala})`);
  return partes.join(" ");
}

/** O deslocamento, o giro e a escala actuais da máscara, para quem a acompanha. */
export function deslocamentoMascara() {
  return { dx: mascaraDx, dy: mascaraDy, angulo: mascaraAngulo, escala: mascaraEscala };
}

/**
 * Onde está, na máscara, o ponto (x, y) da frame — a volta do transformo:
 * primeiro o deslocamento, depois o giro, e por fim a escala. E a FOLGA que
 * esse ponto tem até à borda da máscara, em pixéis da frame.
 *
 * A folga é o que separa "a sonda ainda está dentro da máscara" de "a
 * sonda já saiu": quando o ponto sai, não há classe para ler ali. A
 * leitura devolve então nada, em vez de encostar o ponto à borda e ler
 * uma classe errada com toda a confiança.
 *
 * `deslocamento` são os valores a que a pergunta é feita. Por omissão, os
 * que estão no ecrã — a máscara que se vê. O rastro passa os seus (a
 * deslocação medida contra a âncora), porque é essa que diz se a máscara
 * que está a chegar vai cobrir a sonda.
 */
export function pontoNaMascara(x, y, deslocamento = null) {
  const dx = deslocamento ? deslocamento.dx : mascaraDx;
  const dy = deslocamento ? deslocamento.dy : mascaraDy;
  const angulo = deslocamento ? deslocamento.angulo : mascaraAngulo;
  const escala = deslocamento ? deslocamento.escala ?? 1 : mascaraEscala;

  const cx = frame.width / 2;
  const cy = frame.height / 2;
  let px = x - dx;
  let py = y - dy;
  if (angulo) {
    const rad = (-angulo * Math.PI) / 180;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    const ax = px - cx;
    const ay = py - cy;
    px = cx + ax * c - ay * s;
    py = cy + ax * s + ay * c;
  }
  if (escala !== 1) {
    px = cx + (px - cx) / escala;
    py = cy + (py - cy) / escala;
  }
  const folga = Math.min(px, py, frame.width - 1 - px, frame.height - 1 - py);
  return { x: px, y: py, folga, dentro: folga >= 0 };
}

export function getSegmentationAt(x, y) {
  if (!lastSegmentation || !document.getElementById("segOn")?.checked) {
    return null;
  }

  const width = lastSegmentation.width;
  const height = lastSegmentation.height;
  const classMap = lastSegmentation.classMap;
  const confidenceMap = lastSegmentation.confidenceMap;
  if (!width || !height || !classMap || !confidenceMap) return null;

  // A máscara está deslocada e rodada: o que se vê agora no centro é o que
  // estava no ponto anterior da imagem que foi segmentada. A classe certa
  // está lá — e para lá vai o ponto pela VOLTA do transformo: primeiro o
  // giro, depois o deslocamento.
  //
  // E quando o ponto cai FORA da máscara, não há classe para ler ali: a
  // leitura devolve nada. Encostar o ponto à borda daria uma classe errada,
  // dita com a confiança toda — o pior modo de falhar com quem não vê.
  const ponto = pontoNaMascara(x, y);
  if (!ponto.dentro) return null;
  const px = ponto.x;
  const py = ponto.y;

  // The probe is already in the pixels of the picture, so it maps straight
  // onto the map the model returned.
  const sourceX = Math.min(
    width - 1,
    Math.max(0, Math.floor((px / frame.width) * width)),
  );
  const sourceY = Math.min(
    height - 1,
    Math.max(0, Math.floor((py / frame.height) * height)),
  );
  const pixel = sourceY * width + sourceX;
  const classId = classMap[pixel];
  const confidence = confidenceMap[pixel];
  if (classId === undefined || !Number.isFinite(confidence)) return null;

  const className =
    lastSegmentation.classNames?.[classId] || t("seg.classFallback", { n: classId });

  // A class that is not on the mask is not announced: the picture does not
  // show it either.
  const color = lastSegmentation.legend?.[className];
  let colour = null;
  if (Array.isArray(color) && color.length >= 3) {
    const key = colorKey(color[0], color[1], color[2]);
    if (hiddenColorKeys.has(key)) return null;
    colour = color;
  }

  return {
    className,
    confidence,
    confidencePercent: Math.max(
      0,
      Math.min(100, Math.round(confidence * 100)),
    ),
    // The colour the legend paints this class with. The training mode reads
    // the colour from here: its pictures are gray (the tones are the
    // exercise), and the colour the user sees on the stage is the mask's.
    colour,
  };
}

function showClassLabelAt(x, y) {
  if (!classLabel) return;

  const segmentation = getSegmentationAt(x, y);
  if (!segmentation) {
    hideClassLabel();
    return;
  }

  const value = document.createElement("span");
  value.textContent = `${translateClass(segmentation.className)} ${formatNumber(segmentation.confidencePercent, 1)}`;
  const suffix = document.createElement("span");
  suffix.className = "sr-only";
  suffix.textContent = ` ${t("seg.probe.suffix")}`;
  classLabel.replaceChildren(value, suffix);
  classLabel.hidden = false;
}

// A imagem tem de aparecer quantizada ANTES de o motor de segmentação
// acordar. A primeira inferência na GPU compila os shaders no processo
// gráfico do browser e segura o ecrã inteiro durante segundos; começada no
// mesmo instante em que a fotografia entra, essa travagem apanha a
// quantização ainda por apresentar e o palco fica com a imagem crua, parado,
// à espera da máscara. Esperar pela pintura e por um quadro apresentado põe
// a imagem final no ecrã primeiro; a segmentação corre depois, na GPU como
// sempre (com a queda para a CPU se ela faltar).

function esperaQuadroApresentado() {
  return new Promise((resolve) => {
    const pousa = () => setTimeout(resolve, 48);
    if (typeof requestAnimationFrame !== "function" || document.hidden) {
      pousa();
      return;
    }
    requestAnimationFrame(() => {
      if (document.hidden) pousa();
      else requestAnimationFrame(pousa);
    });
  });
}

function esperaPinturaDaImagem() {
  return new Promise((resolve) => {
    let terminado = false;
    const fim = () => {
      if (terminado) return;
      terminado = true;
      clearTimeout(relogio);
      document.removeEventListener("handsight:painted", fim);
      esperaQuadroApresentado().then(resolve);
    };
    // Rede de segurança: um filtro que não chegue ao fim não pode deixar a
    // segmentação pendurada para sempre.
    const relogio = setTimeout(fim, 10000);
    document.addEventListener("handsight:painted", fim);
  });
}

// Re-segment when a new image is loaded.
document.addEventListener("handsight:image", async () => {
  // A training picture: the mask comes with it, already built. The model must
  // not run, and the mask of the photograph that was here must not be wiped.
  if (simulacaoAtiva) return;

  // A máscara da imagem anterior sai primeiro: nada de ficar no palco a
  // anunciar classes que já não são as da imagem nova.
  limparMascara();
  // `limparMascara` acabou de subir o número: este é o da imagem que entrou.
  const estaImagem = esperaDaImagem;

  if (!document.getElementById("segOn")?.checked) {
    setSegPhase("off");
    return;
  }

  await esperaPinturaDaImagem();
  // Outra imagem, a câmara ou o treino tomaram o palco entretanto.
  if (estaImagem !== esperaDaImagem) return;
  if (simulacaoAtiva) return;
  if (!document.getElementById("segOn")?.checked) {
    setSegPhase("off");
    return;
  }

  setSegPhase("loading");
  try {
    await runActiveSegmentation();
  } catch (error) {
    reportSegmentationError(error);
  }
});

// Keep the mask aligned with the reading view when a grid block is enlarged.
document.addEventListener("handsight:selectionchange", () => {
  hideClassLabel();
  renderMask();
});

// The sonifier reports every manual probe point on panel B.
document.addEventListener("handsight:probe", (event) => {
  const { x, y } = event.detail || {};
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  lastProbePoint = { x: Math.round(x), y: Math.round(y) };
  showClassLabelAt(lastProbePoint.x, lastProbePoint.y);
});






