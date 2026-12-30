// Automatic reading: a probe sweeps the enlarged block in panel B, line by
// line, and plays the tone under it. Time based, so it is not throttled like
// requestAnimationFrame in background tabs.
//
// There are two ways of reading the same area:
//
//   - the line sweep (the original one): the probe crosses the area line by
//     line, and the pitch is the brightness of the point under it;
//   - the column mode: a vertical strip of the area is split into N vertical
//     columns, equally spaced, and the reading goes down each one, from left
//     to right. Every column has a probe, and all the probes descend
//     together, aligned: each one plays a note of its own (C4, D4, E4...), so
//     the pitch says which column is being read, the tone comes from the side
//     of the column, and the brightness of the point is the loudness of the
//     tone.
//
// The strip is always centred, and its width is measured in quadrants: 1
// quadrant means the middle third of a 3x3 grid (or the middle half of a 2x2,
// and so on), and the widest setting means the whole area, as it was before
// the width existed. The number of probes is always odd, so one probe sits
// exactly on the centre line: that one is the reference, and it is the one
// that says the class, the colour and the level out loud.
//
// Either way the reading works on the selected block, or on the whole picture
// when no block is chosen.

import { frame, effectiveKernel } from "../core/frame.js";
import {
  fCanvas,
  hasImage,
  getKernel,
  getFilteredImageData,
  getCrop,
  isLiveFxOn,
  setRegiaoAoVivo,
} from "../core/pipeline.js";
import { ensureAudio, fadeOut, fadePoly, noteForStep } from "../core/audio.js";
import { t, formatNumber } from "../core/i18n.js";
import {
  emitNote,
  emitColumnFrame,
  clearNoteUI,
  levelFromFrame,
  anunciaLeitura,
  quandoFalaAcabar,
} from "./sonifier.js";
import {
  hasSelection,
  selectedBlockText,
  selectedBlockPosition,
} from "./grid.js";

const LINE_PAUSE_MS = 500;
// The pause between the end of a reading and the next one, when the loop is
// on: short enough to feel like a repetition, long enough not to be a jump.
const LOOP_DELAY_MS = 200;

let stage;
let autoEl;
let autoAdvanceEl;
let speedEl;
let speedVal;
let stepYEl;
let stepYVal;
let columnEl;
let probesEl;
let probesVal;
let probesRowEl;
let probesDescEl;
let widthEl;
let widthVal;
let widthRowEl;
let widthDescEl;
let loopEl;
let classNotesEl;
let classNotesRowEl;
let noteLengthEl;
let noteLengthVal;
let noteLengthRowEl;
let classNotesHintEl;
let stepRowEl;
let stepDescEl;
let estBlockLabel;
let scanBadge;
let scanHint;
let scanLive;
let estBlock;
let estTotal;
let estAllLabel;
let quadrantVal;

let autoOn = false;
let scanTimer = null;
let scanPaused = false;
// Identifica o arranque pedido e a rede de segurança que o faz começar mesmo
// que a voz nunca dê por acabada.
let scanStartToken = 0;
let startFallbackTimer = 0;
let scanRow = 0;
let scanRows = 1;
let scanY = 0;
let scanXf = 0;
let scanX = -1;
// The column sweep: the probes of the area, one per column.
let scanColumns = 1;
let scanColumnPlan = [];
let scanYf = 0;
let scanYCol = -1;
let scanSnapshot = null;
let scanLast = 0;
let lastAnnouncedBlock = "";
// The loop repeats the reading: the start that follows says nothing, because
// the repeat was already announced.
let pendingSilentStart = false;

function speedPx() {
  const value = parseFloat(speedEl.value);
  return Number.isFinite(value) && value > 0 ? value : 160;
}

// The sweep can be in either engine: the line sweep uses the single tone,
// the column mode the many. Both go quiet together.
function silence() {
  fadeOut(0.12);
  fadePoly(0.12);
}

// The speed of the sweep, in pixels of the picture per second: the number on
// the slider is the number the sweep does. It was once scaled to the size of
// the frame (the slider was written for the 320 x 240 sensor), and that made
// the panel say 500 for a slider at 200 - a number nobody had set, and too
// fast to read with. What the panel says is what happens now.
function effectiveSpeed() {
  return speedPx();
}

function syncSpeedLabel() {
  const value = effectiveSpeed();
  speedVal.textContent = `${formatNumber(value, 0)} px/s`;
  speedEl.setAttribute("aria-valuetext", t("scan.speed.valuetext", { speed: value }));
}

function syncStepYLabel() {
  const value = parseInt(stepYEl.value, 10);
  stepYVal.textContent = `${value}%`;
  stepYEl.setAttribute("aria-valuetext", t("scan.step.valuetext", { value }));
}

function updateScanBadge() {
  if (scanBadge) {
    scanBadge.textContent = t("scan.badge", { speed: effectiveSpeed() });
  }
}

// The first line is at kernel/2 and the last at the bottom minus kernel/2,
// equally spaced. The slider gives the target spacing as a percentage of the
// height. The sweep runs over the enlarged block, in the pixels of the
// processed picture.
function lineStep(region = getCrop()) {
  let percent = parseInt(stepYEl.value, 10);
  if (!Number.isFinite(percent) || percent < 1) percent = 1;
  if (percent > 20) percent = 20;

  const kernel = effectiveKernel(getKernel());
  const half = Math.floor(kernel / 2);
  const firstY = region.sy + half;
  const lastY = region.sy + region.sh - 1 - half;
  const available = lastY - firstY;

  if (available <= 0) {
    return { stepY: 1, rows: 1, firstY: region.sy, lastY: region.sy };
  }

  const targetStep = Math.max(1, Math.round((region.sh * percent) / 100));
  const intervals = Math.max(1, Math.round(available / targetStep));
  const stepY = available / intervals;

  return { stepY, rows: intervals + 1, firstY, lastY };
}

function gridCount() {
  const value = quadrantVal ? parseInt(quadrantVal.textContent, 10) : 1;
  return Number.isFinite(value) && value > 0 ? value : 1;
}

// ---- The column mode ----
//
// The area is split into N vertical columns, equally spaced: the width of the
// area divided by N. Every column has a probe, and all the probes descend
// together, aligned: they sound at the same time, each one with its own note
// (the pitch), its own loudness (the brightness of the point) and its own
// side (where the column is).
//
// The central column is the reference for what is seen: the class, the colour
// and the level that are announced come from it, so the voice says one thing
// at a time instead of one thing per column. The other columns are the map:
// their notes and their sides say how the picture is spread out.

// The switch lives in the automatic reading panel.
function columnMode() {
  return !!columnEl?.checked;
}

// A leitura automática NA CÂMERA AO VIVO.
//
// A varredura de linhas percorre a imagem inteira linha a linha, e no ao vivo
// só a região processada existe: por isso, no ao vivo, a varredura de linhas
// não corre. O modo coluna é different: as sondas descem uma faixa estreita,
// e essa faixa pode ser processada - é o que a leitura automática lê.
//
// Uma condição só, como o resto: a câmera ao vivo pede o modo coluna.
function podeLerAoVivo() {
  return isLiveFxOn() && columnMode();
}

// A frame viva que a leitura lê: a filtrada, quando o seu tamanho é o da
// frame. Antes do primeiro quadro do ao vivo, o que lá está é a foto
// anterior - e é melhor não ler nada do que ler a imagem errada.
function frameViva() {
  const data = getFilteredImageData();
  if (!data) return null;
  if (data.width !== frame.width || data.height !== frame.height) return null;
  return data;
}

// A região que o ao vivo processa enquanto a leitura automática está a
// correr: as sondas, e nada mais.
//
// Sem notas de classe, o que soa é o brilho do ponto - e o brilho só é o do
// filtro se o ponto foi processado. Com as notas de classe, o que soa é a
// classe, e ela vem da máscara: a janela central chega.
//
// O plano vem de columnPlan(), que é o MESMO de onde a leitura tira as
// colunas que lê (columnTick). Isso não é um detalhe: se a região usasse o
// plano guardado no início da passagem, a região e a leitura discordariam
// sempre que os controlos mudassem de meio da passagem - e, pior, no fim de
// cada volta a leitura pára 200 ms e a região voltava à janela central, e o
// palco via as faixas sumirem e reaparecerem a cada volta.
//
// E o plano do que está a LER, não o estado do ciclo: enquanto a leitura
// automática está ligada no modo coluna, a região são as sondas - mesmo na
// pausa entre voltas.
function regiaoAoVivoDasSondas() {
  if (!podeLerAoVivo()) return null;
  if (classNotesOn()) return null;
  if (!autoOn) return null;
  const plan = columnPlan();
  if (!plan.columns.length) return null;
  return { x: plan.columns.map((coluna) => coluna.x) };
}

// The loop repeats the SAME area: when the reading ends, it starts again
// after a short pause, without changing the block.
function loopOn() {
  return !!loopEl?.checked;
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

// How many columns the strip is split into. The number is always ODD: an odd
// count puts one probe exactly on the centre line of the strip, which is the
// reference for what is announced, and keeps the two halves symmetric. The
// slider steps by 2 from 1, so the value already comes odd; this is the
// guarantee, for the day the value comes from anywhere else.
function probeCount() {
  let value = parseInt(probesEl?.value, 10);
  if (!Number.isFinite(value)) value = 7;
  if (value % 2 === 0) value += 1;
  return Math.max(1, Math.min(13, value));
}

// The grid is square, so the number of columns of a quadrant count is its
// square root: 9 quadrants are 3 columns by 3 rows.
function gridCols() {
  return Math.max(1, Math.round(Math.sqrt(gridCount())));
}

// How wide the strip is, in quadrants. The widest it can be is the whole
// grid: with 9 quadrants, 3; with 1 quadrant, 1 - a single quadrant is the
// whole area, and there is nothing to narrow.
function columnWidth() {
  const max = gridCols();
  let value = parseInt(widthEl?.value, 10);
  if (!Number.isFinite(value)) value = 1;
  return Math.max(1, Math.min(max, value));
}

// The strip is centred on the area. Its width is measured in quadrants of the
// PICTURE, not of the area being read: with one block selected the area is
// already a single quadrant, and "one quadrant" has to mean that whole block,
// not a third of it. The strip never leaves the area - it is clamped to it,
// because the reading only reaches what is inside the crop.
function stripRegion(region) {
  const cols = gridCols();
  const units = columnWidth();
  const quadrant = frame.width / cols;
  const width = Math.max(1, Math.min(quadrant * units, region.sw));
  const sx = region.sx + (region.sw - width) / 2;
  return { sx, sw: width };
}

// The probe reads its own column. With one probe there is nothing to divide:
// it sits on the centre line. With more, the first and the last take the ends
// of the strip and the ones in between share the space between them - so an
// odd count always leaves one on the centre.
function columnX(strip, index, count) {
  if (count <= 1) return strip.sx + strip.sw / 2;
  return strip.sx + (index * strip.sw) / (count - 1);
}

function columnPlan() {
  const region = getCrop();
  const kernel = effectiveKernel(getKernel());
  const half = Math.floor(kernel / 2);
  const count = probeCount();
  const strip = stripRegion(region);
  const firstY = region.sy + half;
  const lastY = Math.max(firstY, region.sy + region.sh - 1 - half);
  const last = region.sx + region.sw - 1;

  const columns = [];
  for (let i = 0; i < count; i += 1) {
    const note = noteForStep(i);
    const x = Math.round(columnX(strip, i, count));
    columns.push({
      x: Math.max(region.sx, Math.min(last, x)),
      freq: note.freq,
      noteName: note.name,
    });
  }

  return { region, count, firstY, lastY, columns, strip };
}

// The vertical step belongs to the line sweep: in the column mode the reading
// goes down the column pixel by pixel. The probes belong to the column mode,
// and so do the class notes: they only make sense with the probes.
function syncModeRows() {
  const columns = columnMode();
  if (stepRowEl) stepRowEl.hidden = columns;
  if (stepDescEl) stepDescEl.hidden = columns;
  if (probesRowEl) probesRowEl.hidden = !columns;
  if (probesDescEl) probesDescEl.hidden = !columns;
  if (widthRowEl) widthRowEl.hidden = !columns;
  if (widthDescEl) widthDescEl.hidden = !columns;
  if (classNotesRowEl) classNotesRowEl.hidden = !columns;
  if (noteLengthRowEl) noteLengthRowEl.hidden = !columns;
  syncClassNotesHint();
}

// The class notes need the mask: the class comes from it. Without the mask
// the probes would be silent, and the panel says so instead of leaving the
// user wondering.
function syncClassNotesHint() {
  if (!classNotesHintEl) return;
  const seg = document.getElementById("segOn");
  // Before the segmentation panel exists there is nothing to warn about: the
  // mask comes on with it.
  const maskOn = !seg || seg.checked;
  classNotesHintEl.hidden = !(classNotesOn() && !maskOn);
}

function syncProbesLabel() {
  if (!probesEl) return;
  const value = probeCount();
  if (probesVal) probesVal.textContent = String(value);
  probesEl.setAttribute(
    "aria-valuetext",
    t("scan.probes.valuetext", { n: value }),
  );
}

function syncWidthLabel() {
  if (!widthEl) return;
  const value = columnWidth();
  if (widthVal) widthVal.textContent = String(value);
  widthEl.setAttribute(
    "aria-valuetext",
    t("scan.width.valuetext", { n: value, total: gridCols() }),
  );
}

// The widest the strip can be is the whole grid, and the grid changes with the
// quadrant count: 9 quadrants allow 3, 1 quadrant allows 1. The slider follows
// the count, and a width that no longer fits comes down to the new maximum.
function syncWidthRange() {
  if (!widthEl) return;
  widthEl.max = String(gridCols());
  const value = columnWidth();
  if (parseInt(widthEl.value, 10) !== value) widthEl.value = String(value);
  syncWidthLabel();
}

function syncNoteLengthLabel() {
  if (!noteLengthEl) return;
  const value = noteLengthMs();
  if (noteLengthVal) noteLengthVal.textContent = `${formatNumber(value, 0)} ms`;
  noteLengthEl.setAttribute(
    "aria-valuetext",
    t("scan.notelength.valuetext", { value: formatNumber(value, 0) }),
  );
}

// How long the reading of an area takes, in seconds.
function estimateSeconds(region) {
  const speed = effectiveSpeed();

  if (columnMode()) {
    // The columns descend together, so the time is one descent, not one per
    // column.
    return Math.max(1, region.sh) / speed;
  }

  const lines = lineStep(region).rows;
  return (
    lines * (region.sw / speed) +
    Math.max(0, lines - 1) * (LINE_PAUSE_MS / 1000)
  );
}

// The size of one block of the grid, taken from the area being read. The grid
// is always square, so a block is a slice of the width and of the height.
function blockRegion(region) {
  const side = Math.max(1, Math.round(Math.sqrt(gridCount())));
  return {
    sx: region.sx,
    sy: region.sy,
    sw: Math.max(1, Math.round(region.sw / side)),
    sh: Math.max(1, Math.round(region.sh / side)),
  };
}

// Duration readout. The unit words come from the locale, because Portuguese and
// Spanish write 0,5 where English writes 0.5 and the abbreviations differ.
function fmtSeconds(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return t("scan.time.none");

  if (seconds < 60) {
    // Under 10 s a tenth is worth showing; past that it is just noise.
    const value =
      seconds < 10
        ? formatNumber(seconds, 1)
        : formatNumber(Math.round(seconds), 0);
    return t("scan.time.seconds", { n: value });
  }

  let minutes = Math.floor(seconds / 60);
  let rest = Math.round(seconds - minutes * 60);
  if (rest === 60) {
    minutes += 1;
    rest = 0;
  }

  if (minutes < 60) {
    return rest
      ? t("scan.time.minutesSeconds", {
          n: formatNumber(minutes),
          m: formatNumber(rest),
        })
      : t("scan.time.minutes", { n: formatNumber(minutes) });
  }

  const hours = Math.floor(minutes / 60);
  minutes -= hours * 60;
  return minutes
    ? t("scan.time.hoursMinutes", {
        n: formatNumber(hours),
        m: formatNumber(minutes),
      })
    : t("scan.time.hours", { n: formatNumber(hours) });
}

function updateEstimate() {
  const region = getCrop();
  const count = gridCount();
  const selected = hasSelection();

  // What is being read now: the selected block, or the whole picture.
  const now = estimateSeconds(region);
  // And what one block of the grid would take.
  const perBlock = estimateSeconds(selected ? region : blockRegion(region));

  if (estBlockLabel) {
    estBlockLabel.textContent = selected
      ? t("scan.est.block")
      : t("scan.est.image");
  }
  if (estBlock) estBlock.textContent = fmtSeconds(now);
  if (estAllLabel) {
    estAllLabel.textContent = t("scan.est.all", { n: count });
  }
  if (estTotal) estTotal.textContent = fmtSeconds(perBlock * count);
}

function snapshotFrame() {
  if (!hasImage()) return null;
  const data = getFilteredImageData();
  if (!data) return null;
  // Uma COPIA. No ao vivo a frame filtrada e reciclada a cada quadro novo da
  // camera, e uma varredura tem de ler a imagem que estava no ecra quando
  // comecou - se lesse a frame viva, as ultimas linhas da varredura seriam
  // lidas na imagem que chegou entretanto.
  const pixels = data.data instanceof Uint8ClampedArray ? data.data : new Uint8ClampedArray(data.data);
  return {
    width: data.width,
    height: data.height,
    data: new Uint8ClampedArray(pixels),
  };
}

// The reading runs on the selected block, or on the whole picture when no
// block is chosen: the sweep does not need a block to work.
function scanReady() {
  return autoOn && !scanPaused && hasImage();
}

function beginLine() {
  if (!scanReady()) return;

  const step = lineStep();
  scanRows = step.rows;
  if (scanRow >= scanRows) scanRow = 0;

  scanY = Math.round(step.firstY + scanRow * step.stepY);
  scanXf = 0;
  scanX = -1;
  scanSnapshot = snapshotFrame();

  if (!scanSnapshot || !ensureAudio()) {
    stopScan();
    return;
  }

  if (scanBadge) scanBadge.hidden = false;
  updateScanBadge();
  scanLast = performance.now();
  scanTimer = setTimeout(scanTick, 0);
}

function scanTick() {
  scanTimer = null;
  if (!scanReady()) return;

  const now = performance.now();
  let dt = now - scanLast;
  scanLast = now;
  if (!Number.isFinite(dt) || dt < 0) dt = 0;
  if (dt > 200) dt = 200;

  const region = getCrop();
  // O último pixel é um inteiro: no recorte de preenchimento a largura pode
  // ser fraccionária, e comparar o x inteiro com region.sw - 1 nunca dava
  // verdade - a varredura ficava presa na última coluna, sem acabar.
  const lastX = Math.max(0, Math.floor(region.sw - 1));
  scanXf += (effectiveSpeed() * dt) / 1000;
  if (scanXf > lastX) scanXf = lastX;

  const nx = Math.floor(scanXf);
  if (nx !== scanX && scanSnapshot) {
    scanX = nx;
    const info = levelFromFrame(scanSnapshot, region.sx + nx, scanY);
    if (info) emitNote(info, region.sx + nx, scanY, scanSnapshot);
  }

  if (scanX >= lastX) {
    endLine();
    return;
  }

  scanTimer = setTimeout(scanTick, 16);
}

function endLine() {
  if (scanRow >= scanRows - 1) {
    finishScan();
    return;
  }

  silence();
  scanTimer = setTimeout(() => {
    scanTimer = null;
    if (!scanReady()) return;
    scanRow += 1;
    beginLine();
  }, LINE_PAUSE_MS);
}

// The column sweep: every probe starts at the top of its column, and they
// all descend together.
function beginColumn() {
  if (!scanReady()) return;

  const plan = columnPlan();
  scanColumns = plan.count;
  scanColumnPlan = plan.columns;
  scanYf = plan.firstY;
  scanYCol = -1;
  // No ao vivo não há cópia: a leitura é da frame viva, que muda a cada
  // quadro. A cópia é para a fotografia, onde a imagem é a mesma do princípio
  // ao fim da leitura.
  scanSnapshot = isLiveFxOn() ? null : snapshotFrame();

  if ((!scanSnapshot && !isLiveFxOn()) || !ensureAudio()) {
    stopScan();
    return;
  }

  if (scanBadge) scanBadge.hidden = false;
  updateScanBadge();

  scanLast = performance.now();
  scanTimer = setTimeout(columnTick, 0);
}

function columnTick() {
  scanTimer = null;
  if (!scanReady()) return;

  // The mode changed under the sweep: start again with the right one.
  if (!columnMode()) {
    startScan();
    return;
  }

  const now = performance.now();
  let dt = now - scanLast;
  scanLast = now;
  if (!Number.isFinite(dt) || dt < 0) dt = 0;
  if (dt > 200) dt = 200;

  const plan = columnPlan();
  // O mesmo cuidado da varredura de linhas: a última linha é um inteiro. Com
  // o recorte de preenchimento, plan.lastY pode ter fracção, e o y inteiro
  // nunca chegava lá: a descida parava no fundo sem terminar nem repetir.
  const lastY = Math.max(Math.floor(plan.firstY), Math.floor(plan.lastY));
  scanYf += (effectiveSpeed() * dt) / 1000;
  if (scanYf > lastY) scanYf = lastY;

  const ny = Math.floor(scanYf);
  if (ny !== scanYCol) {
    scanYCol = ny;

    // A frame que se lê: a viva, no ao vivo; a cópia, na fotografia.
    const pixels = isLiveFxOn() ? frameViva() : scanSnapshot;
    if (!pixels) {
      // Ainda não há frame viva (o primeiro quadro do ao vivo está a
      // caminho): a descida espera, sem tocar em nada.
      scanTimer = setTimeout(columnTick, 16);
      return;
    }

    // All the probes read at the same height, each one in its own column.
    const probes = [];
    for (const column of plan.columns) {
      const info = levelFromFrame(pixels, column.x, ny);
      if (!info) continue;
      probes.push({
        x: column.x,
        y: ny,
        freq: column.freq,
        noteName: column.noteName,
        level: info.level,
        total: info.total,
        pixels,
      });
    }
    if (probes.length) emitColumnFrame(probes);
  }

  if (scanYCol >= lastY) {
    finishScan();
    return;
  }

  scanTimer = setTimeout(columnTick, 16);
}

function finishScan() {
  scanStartToken += 1;
  if (startFallbackTimer) {
    clearTimeout(startFallbackTimer);
    startFallbackTimer = 0;
  }
  if (scanTimer) {
    clearTimeout(scanTimer);
    scanTimer = null;
  }

  silence();
  if (stage) stage.classList.remove("is-scanning");
  if (scanBadge) {
    scanBadge.hidden = true;
    scanBadge.textContent = "";
  }
  showScanHintKey(null);

  scanSnapshot = null;
  scanRow = 0;
  scanColumnPlan = [];
  lastAnnouncedBlock = "";

  // O loop repete a MESMA area quando a leitura nao tem blocos por onde
  // avancar. Na varredura de linhas, com um bloco escolhido e o avanco
  // automatico ligado, um ciclo inteiro e a IMAGEM toda: o loop espera pelo
  // ultimo bloco e so ai comeca de novo, em vez de repetir o mesmo bloco
  // para sempre. No modo coluna a leitura desce a area inteira numa
  // descida, e repetir a mesma area e repetir o ciclo.
  const cicloInteiro =
    !columnMode() && hasSelection() && !!autoAdvanceEl?.checked;
  const repeteAgora = loopOn() && autoOn && !cicloInteiro;

  if (repeteAgora) {
    // The repeat says so once, and the start that follows stays quiet: two
    // announcements for the same reading would talk over each other.
    pendingSilentStart = true;
    announce(t("scan.live.looping"));
    setTimeout(() => {
      if (autoOn && loopOn()) startScan();
      else pendingSilentStart = false;
    }, LOOP_DELAY_MS);
  } else {
    const cells = [...document.querySelectorAll(".grid-cell")];
    const currentIndex = cells.findIndex((el) =>
      el.classList.contains("is-selected"),
    );
    const nextIndex = currentIndex + 1;
    const advance = !!autoAdvanceEl?.checked && autoOn;

    if (advance && currentIndex >= 0 && nextIndex < cells.length) {
      announce(t("scan.live.nextBlock"));
      setTimeout(() => {
        if (autoOn && autoAdvanceEl?.checked) {
          // The next block starts right away; skip the repeated "Reading block"
          // announcement and let the quadrant update carry the position.
          lastAnnouncedBlock = `${nextIndex + 1} of ${cells.length}`;
          cells[nextIndex].click();
        }
      }, 200);
    } else if (advance && currentIndex >= 0) {
      // The last block of a cycle. With the loop on, the cycle starts again
      // from the first block after the same pause; without it, it just says
      // that everything was read.
      if (loopOn() && autoOn) {
        pendingSilentStart = true;
        announce(t("scan.live.looping"));
        setTimeout(() => {
          if (autoOn && loopOn() && cells.length) {
            lastAnnouncedBlock = `1 of ${cells.length}`;
            cells[0].click();
          } else pendingSilentStart = false;
        }, LOOP_DELAY_MS);
      } else {
        announce(t("scan.live.allRead"));
      }
    } else {
      // Without a selected block the reading covered the whole picture, and
      // there is no next block to go to.
      announce(
        currentIndex >= 0
          ? t("scan.live.blockFinished")
          : t("scan.live.imageFinished"),
      );
    }
  }

  setTimeout(() => {
    if (stage && !stage.classList.contains("is-scanning")) clearNoteUI(false);
  }, 180);
}

// The hint remembers which sentence it is showing, so a language change can
// rebuild it instead of leaving the old language on screen.
let hintKey = null;

function showScanHintKey(key) {
  hintKey = key;
  showScanHint(key ? t(key) : "");
}

function showScanHint(text) {
  if (!scanHint) return;
  scanHint.textContent = text || "";
  scanHint.hidden = !text;
}

let announceTimer = 0;

// Um aviso da leitura automática. Com a Orientação por voz ligada, sai pela
// MESMA voz das classes, na fila do sonifier — uma voz de cada vez, nunca a
// região viva do leitor de tela por cima das classes que estão a ser ditas.
// Sem a voz da app, vai para a região viva (que vive fora do painel, por isso
// é ouvida mesmo com o painel fechado).
function announce(message) {
  if (!message) return;
  if (anunciaLeitura(message)) return;
  if (!scanLive) return;
  clearTimeout(announceTimer);
  announceTimer = 0;
  if (scanLive.textContent === message) {
    // A mesma frase outra vez (o "A ler de novo." de cada volta) só é ouvida
    // pelo leitor de tela se a região mudar: limpa primeiro e escreve já a
    // seguir.
    scanLive.textContent = "";
    announceTimer = setTimeout(() => {
      announceTimer = 0;
      scanLive.textContent = message;
    }, 60);
  } else {
    scanLive.textContent = message;
  }
}

function startScan() {
  if (!autoOn) return;

  // No ao vivo, a varredura de linhas não corre: ela precisa da imagem
  // inteira, e no ao vivo só a região processada existe. O modo coluna é o
  // que desce uma faixa, e essa faixa pode ser processada.
  if (isLiveFxOn() && !columnMode()) {
    stopScan();
    announce(t("scan.live.liveNeedsColumns"));
    return;
  }

  if (scanTimer) {
    clearTimeout(scanTimer);
    scanTimer = null;
  }

  scanRow = 0;
  scanColumnPlan = [];
  scanPaused = false;
  const token = ++scanStartToken;

  if (!hasImage()) {
    stopScan();
    announce(t("scan.live.onNoImage"));
    return;
  }

  if (stage) stage.classList.add("is-scanning");
  showScanHintKey("scan.hint.stop");

  // The loop already said that the reading starts again: the block is not
  // announced a second time.
  const silent = pendingSilentStart;
  pendingSilentStart = false;

  // A frase de arranque é curta: "Leitura ligada." — o modo, o número de
  // colunas e a velocidade estão no painel. A volta do loop já disse
  // "A ler de novo." e não repete isto.
  lastAnnouncedBlock = !isLiveFxOn() && hasSelection() ? selectedBlockText() : "";

  const arrancar = () => {
    if (token !== scanStartToken) return;
    if (startFallbackTimer) {
      clearTimeout(startFallbackTimer);
      startFallbackTimer = 0;
    }
    if (!autoOn || scanPaused || !hasImage() || scanTimer) return;
    if (columnMode()) beginColumn();
    else beginLine();
  };

  // A volta do loop (e a passagem ao bloco seguinte) recomeça já, como sempre:
  // o varrimento volta ao topo sem esperar pela voz.
  if (silent) {
    arrancar();
    return;
  }

  announce(t("scan.live.on"));
  // Ao ATIVAR a leitura, espera-se que a fala de arranque acabe antes de o
  // varrimento descer: começa limpa, do topo, sem falar por cima. Com a voz da
  // app desligada, ou se o motor de fala falhar, a fila está vazia e o
  // varrimento começa já; a rede de segurança garante que um callback perdido
  // nunca impede o arranque.
  clearTimeout(startFallbackTimer);
  startFallbackTimer = setTimeout(arrancar, 8000);
  quandoFalaAcabar(arrancar);
}

function stopScan() {
  scanStartToken += 1;
  if (startFallbackTimer) {
    clearTimeout(startFallbackTimer);
    startFallbackTimer = 0;
  }
  if (scanTimer) {
    clearTimeout(scanTimer);
    scanTimer = null;
  }

  scanPaused = false;
  scanSnapshot = null;
  scanRow = 0;
  scanColumnPlan = [];
  lastAnnouncedBlock = "";
  pendingSilentStart = false;

  if (stage) stage.classList.remove("is-scanning");
  if (scanBadge) {
    scanBadge.hidden = true;
    scanBadge.textContent = "";
  }
  if (scanHint) {
    scanHint.hidden = true;
    scanHint.textContent = "";
  }

  silence();
  clearNoteUI();
}

function suspendScan() {
  scanStartToken += 1;
  if (startFallbackTimer) {
    clearTimeout(startFallbackTimer);
    startFallbackTimer = 0;
  }
  if (scanTimer) {
    clearTimeout(scanTimer);
    scanTimer = null;
  }

  scanPaused = true;
  lastAnnouncedBlock = "";
  pendingSilentStart = false;

  if (stage) stage.classList.remove("is-scanning");
  if (scanBadge) scanBadge.hidden = true;
  if (scanHint) scanHint.hidden = true;

  silence();
  clearNoteUI();
}

function resumeScan() {  if (!autoOn || !scanPaused) return;
  startScan();
}

// A leitura automática não continua por baixo de um ecrã inteiro: com o
// welcome ou outro overlay aberto, ela para e volta quando o overlay fecha.
export function pauseScanForOverlay() {
  if (!autoOn || scanPaused) return false;
  suspendScan();
  return true;
}

export function resumeScanAfterOverlay(paused) {
  if (!paused) return;
  resumeScan();
}

// A leitura automática pára com o processamento ao vivo: sem quadros
// processados, não há nada novo para ler. Quando o processamento volta, a
// leitura recomeça sobre a frame viva.
export function suspendScanForLive() {
  if (!autoOn || scanPaused) return false;
  suspendScan();
  return true;
}

export function resumeScanForLive() {
  if (!autoOn || !scanPaused) return false;
  resumeScan();
  return true;
}

function setAuto(on) {
  // A leitura automatica no ao vivo da camera so corre em modo coluna: a
  // varredura de linhas precisa da imagem inteira, e nesse modo so a regiao
  // central e processada. Ligar a varredura com a camera ao vivo em modo
  // linha daria leituras de pixeis crus.
  // Ela nao desliga sozinha - quem a desliga e a camera, ao entrar no modo.
  if (on && isLiveFxOn() && !columnMode()) {
    announce(t("scan.live.liveNeedsColumns"));
    return;
  }

  autoOn = !!on;
  if (autoEl.checked !== autoOn) autoEl.checked = autoOn;

  // Auto-advance is an independent preference: it stays editable while
  // automatic reading is off and keeps its value when reading stops.

  if (autoOn) {
    // O startScan anuncia a leitura que começa (ou porque não pode começar);
    // um aviso antes seria logo substituído por este.
    startScan();
  } else {
    // Calla primeiro (o stopScan pára a voz da leitura) e só depois diz que
    // ela desligou.
    stopScan();
    announce(t("scan.live.off"));
  }

  document.dispatchEvent(new CustomEvent("handsight:autochange"));
}

// Panel B can change under the sweep (new image, chosen block, filter change).
// The grid repaints a crop a moment after a click, so re-target a little later.
function retargetScan() {
  if (!autoOn) return;
  setTimeout(() => {
    if (autoOn && !scanPaused) startScan();
  }, 140);
}

export function initScan() {
  stage = fCanvas.closest(".canvas-stage");
  autoEl = document.getElementById("autoScan");
  autoAdvanceEl = document.getElementById("autoAdvance");
  speedEl = document.getElementById("scanSpeed");
  speedVal = document.getElementById("scanSpeedVal");
  stepYEl = document.getElementById("scanStepY");
  stepYVal = document.getElementById("scanStepYVal");
  columnEl = document.getElementById("scanColumn");
  probesEl = document.getElementById("scanProbes");
  probesVal = document.getElementById("scanProbesVal");
  probesRowEl = document.getElementById("scanProbesRow");
  probesDescEl = document.getElementById("scanProbesDesc");
  widthEl = document.getElementById("scanWidth");
  widthVal = document.getElementById("scanWidthVal");
  widthRowEl = document.getElementById("scanWidthRow");
  widthDescEl = document.getElementById("scanWidthDesc");
  loopEl = document.getElementById("scanLoop");
  classNotesEl = document.getElementById("scanClassNotes");
  classNotesRowEl = document.getElementById("scanClassNotesRow");
  noteLengthEl = document.getElementById("scanNoteLength");
  noteLengthVal = document.getElementById("scanNoteLengthVal");
  noteLengthRowEl = document.getElementById("scanNoteLengthRow");
  classNotesHintEl = document.getElementById("scanClassNotesHint");
  stepRowEl = document.getElementById("scanStepRow");
  stepDescEl = document.getElementById("scanStepDesc");
  estBlockLabel = document.getElementById("estBlockLabel");
  scanBadge = document.getElementById("scanBadge");
  scanHint = document.getElementById("scanHint");
  scanLive = document.getElementById("scan-live");
  estBlock = document.getElementById("estBlock");
  estTotal = document.getElementById("estTotal");
  estAllLabel = document.getElementById("estAllLabel");
  quadrantVal = document.getElementById("quadrantsVal");

  autoEl.addEventListener("change", () => setAuto(autoEl.checked));

  // The mode changes how the reading is done, so the sweep starts again.
  columnEl?.addEventListener("change", () => {
    syncModeRows();
    retargetScan();
    updateEstimate();
  });

  probesEl?.addEventListener("input", () => {
    syncProbesLabel();
    retargetScan();
    updateEstimate();
  });

  // The width of the strip changes where the probes are: the reading starts
  // again, so the map of the strip is the one asked for.
  widthEl?.addEventListener("input", () => {
    syncWidthLabel();
    retargetScan();
    updateEstimate();
  });

  // The loop takes effect at the end of the reading in progress: there is no
  // need to throw the reading away and start it again.
  loopEl?.addEventListener("change", () => {
    // Nothing to do: the switch is read when the reading ends.
  });

  // The class notes change what the probes sound: the sweep starts again.
  classNotesEl?.addEventListener("change", () => {
    syncClassNotesHint();
    retargetScan();
  });

  noteLengthEl?.addEventListener("input", () => {
    syncNoteLengthLabel();
  });

  // The class notes need the mask. When it comes on, the warning goes away.
  // The listener is on the document, not on the switch: the segmentation
  // panel is built after this one, so the switch does not exist yet.
  document.addEventListener("change", (event) => {
    if (event.target?.id !== "segOn") return;
    syncClassNotesHint();
  });

  speedEl.addEventListener("input", () => {
    syncSpeedLabel();
    if (autoOn) updateScanBadge();
    updateEstimate();
  });

  stepYEl.addEventListener("input", () => {
    syncStepYLabel();
    updateEstimate();
  });

  const kernelEl = document.getElementById("kernel");
  if (kernelEl) kernelEl.addEventListener("input", updateEstimate);

  const quadrantEl = document.getElementById("quadrants");
  if (quadrantEl) {
    quadrantEl.addEventListener("input", () => {
      // A new quadrant count is a new scale for the strip: the width follows
      // the grid before the reading starts again.
      syncWidthRange();
      retargetScan();
      updateEstimate();
    });
  }

  document.addEventListener("handsight:painted", () => {
    // No ao vivo, o quadro é novo a cada instante: a leitura não recomeça a
    // cada quadro (ela desce pela frame viva). Fora do ao vivo, o quadro novo
    // é o filtro a terminar, e a leitura recomeça sobre ele.
    if (isLiveFxOn()) return;
    retargetScan();
    updateEstimate();
  });

  // O processamento ao vivo ligou: a leitura passa a ser da frame viva.
  document.addEventListener("handsight:livefx", (event) => {
    if (!event.detail?.on) return;
    if (!autoOn) return;
    startScan();
  });

  document.addEventListener("handsight:selectionchange", (event) => {
    // Only the grid changes the area being read. The settings and the help
    // have their own event, so opening them does not throw the reading away.
    if (!event.detail) return;
    syncWidthRange();
    retargetScan();
    updateEstimate();
  });

  document.addEventListener("handsight:image", () => {
    // A new photo means a new frame, and the frame sets the scale of the
    // sweep: the speed and the estimate are read again.
    syncSpeedLabel();
    syncWidthRange();
    updateEstimate();
    // A foto que entra é a imagem inteira: se a leitura estava suspensa (o
    // processamento ao vivo parado), ela volta sobre a foto.
    if (autoOn && scanPaused) resumeScan();
    else retargetScan();
  });

  window.addEventListener("blur", () => {
    if (autoOn) suspendScan();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (autoOn) suspendScan();
    } else {
      resumeScan();
    }
  });

  window.addEventListener("focus", resumeScan);

  // Esc stops the sweep from anywhere on the page, not only from the canvas.
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && autoOn) setAuto(false);
  });

  syncSpeedLabel();
  syncStepYLabel();
  syncProbesLabel();
  syncWidthLabel();
  syncNoteLengthLabel();
  syncModeRows();
  // A região que o ao vivo processa enquanto a leitura automática está a
  // correr: as sondas, e nada mais.
  setRegiaoAoVivo(regiaoAoVivoDasSondas);
  // The quadrant count sets how wide the strip may be, and the count is known
  // before this panel opens.
  syncWidthRange();
  updateEstimate();

  // The sweep speaks its own progress, so a language change refreshes what is
  // on screen and what the live region says about the block being read.
  document.addEventListener("handsight:locale", () => {
    syncSpeedLabel();
    syncStepYLabel();
    syncProbesLabel();
    syncWidthLabel();
    syncNoteLengthLabel();
    updateEstimate();
    // Forget the block already announced so it is spoken again in the new
    // language, and rebuild the hint, which is a sentence too.
    lastAnnouncedBlock = "";
    if (hintKey) showScanHintKey(hintKey);

    // Say the block being read now, instead of waiting for the next line: at a
    // slow speed that could be seconds away.
    const scanning = stage && stage.classList.contains("is-scanning");
    if (autoOn && scanning && hasSelection()) {
      const position = selectedBlockPosition();
      announce(
        columnMode()
          ? t("scan.live.readingBlockColumns", {
              n: position.index ?? "?",
              total: position.total,
              speed: effectiveSpeed(),
            })
          : t("scan.live.readingBlock", {
              n: position.index ?? "?",
              total: position.total,
              speed: effectiveSpeed(),
            }),
      );
    } else if (autoOn && scanning) {
      announce(
        columnMode()
          ? t("scan.live.readingImageColumns", {
              n: probeCount(),
              speed: effectiveSpeed(),
            })
          : t("scan.live.readingImage", { speed: effectiveSpeed() }),
      );
    }
  });
}
