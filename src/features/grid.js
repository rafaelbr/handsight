// Selectable block grid over the picture.
//
// The grid divides the picture as it is shown — in fill mode the part that
// covers the canvas — into equal blocks, so every cell on screen is the same
// share of what the user is seeing. It only appears in quadrant mode — the
// Control button in the card head — and picking a block enlarges it in place.
// Leaving the mode brings the whole picture back.

import { display } from "../core/frame.js";
import {
  fCanvas,
  oCanvas,
  hasImage,
  getImageRect,
  getWholeRegion,
  setCrop,
} from "../core/pipeline.js";
import { t } from "../core/i18n.js";

const STEPS = [1, 4, 9, 16, 25];

// The grid state lives here, outside initGrid, because the toolbar in the card
// head drives it: it turns the mode on and off and moves the selection with the
// four arrow buttons.
let count = 1;
let cols = 1;
let rows = 1;
let selected = -1;
// Quadrant mode: on, the grid is visible and the blocks are pickable.
let pickMode = false;
let overlay = null;
let cells = [];
let imageReady = false;

export function hasSelection() {
  return selected >= 0;
}

export function selectedBlockText() {
  return selected < 0 ? "" : `${selected + 1} of ${cells.length}`;
}

// The same block as numbers, for sentences that build their own wording. The
// "5 of 9" string above stays the identity of a block, so it never changes
// language; this is what gets spoken.
export function selectedBlockPosition() {
  return { index: selected < 0 ? null : selected + 1, total: cells.length };
}

// Only perfect-square grids are offered, so every block keeps the same
// proportion as the whole picture.
function pickGrid(n) {
  const side = Math.max(1, Math.round(Math.sqrt(n)));
  return { cols: side, rows: side };
}

function notifySelection(reason = "selection") {
  document.dispatchEvent(
    new CustomEvent("handsight:selectionchange", {
      detail: { selected, cols, rows, count, reason },
    }),
  );
}

// The block, in the pixels of the processed picture: a cell is the same share
// of the whole visible region — the whole frame, or the covering crop in fill
// mode. Reading the visible region instead of the raw frame is what keeps the
// cells equal on screen when fill mode crops the picture.
function cropFor(index) {
  const region = getWholeRegion();
  const column = index % cols;
  const row = Math.floor(index / cols);
  const sx = Math.round(region.sx + (column * region.sw) / cols);
  const sy = Math.round(region.sy + (row * region.sh) / rows);
  const ex = Math.round(region.sx + ((column + 1) * region.sw) / cols);
  const ey = Math.round(region.sy + ((row + 1) * region.sh) / rows);
  return {
    sx,
    sy,
    sw: Math.max(1, ex - sx),
    sh: Math.max(1, ey - sy),
  };
}

// The grid sits over the picture as it is shown on the stage: in fill mode
// the covering crop fills the whole canvas; otherwise the picture keeps its
// own shape inside the canvas. The cells divide this rectangle, so they split
// the visible image equally.
//
// It only shows while a block is being chosen. Once one is picked the picture
// is enlarged and the grid would only get in the way: it hides, and the whole
// picture area goes back to the probe.
function layoutOverlay() {
  if (!overlay) return;
  const rect = getImageRect();
  const box = oCanvas.getBoundingClientRect();
  if (!rect.width || !rect.height || !box.width || !box.height) {
    overlay.hidden = true;
    return;
  }

  overlay.style.left = `${(rect.x / box.width) * 100}%`;
  overlay.style.top = `${(rect.y / box.height) * 100}%`;
  overlay.style.width = `${(rect.width / box.width) * 100}%`;
  overlay.style.height = `${(rect.height / box.height) * 100}%`;
  overlay.hidden = !imageReady || !pickMode || count <= 1 || selected >= 0;
}

// The blocks follow the picture as it is shown. Turned a quarter turn, the
// grid is transposed: the column of the picture becomes a row on the
// screen, and the row becomes a column.
function layoutCells() {
  cells.forEach((button, i) => {
    const column = i % cols;
    const row = Math.floor(i / cols);

    if (display.turn) {
      // Giro antihorário: a linha da frame corre da esquerda para a direita do
      // ecrã, e a coluna da frame corre de baixo para cima.
      button.style.left = `${(row / rows) * 100}%`;
      button.style.top = `${((cols - 1 - column) / cols) * 100}%`;
      button.style.width = `${100 / rows}%`;
      button.style.height = `${100 / cols}%`;
      return;
    }

    button.style.left = `${(column / cols) * 100}%`;
    button.style.top = `${(row / rows) * 100}%`;
    button.style.width = `${100 / cols}%`;
    button.style.height = `${100 / rows}%`;
  });
}

function buildGrid() {
  if (!overlay) return;
  overlay.querySelectorAll(".grid-cell").forEach((el) => el.remove());
  cells = [];

  if (count > 1) {
    const grid = pickGrid(count);
    cols = grid.cols;
    rows = grid.rows;
  } else {
    cols = 1;
    rows = 1;
  }

  if (count <= 1) {
    overlay.classList.remove("has-selection");
    syncSelectionUI();
    layoutOverlay();
    return;
  }

  for (let i = 0; i < count; i++) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "grid-cell";
    button.dataset.index = String(i);
    button.setAttribute("aria-pressed", "false");

    const number = document.createElement("span");
    number.className = "cell-num";
    number.textContent = String(i + 1);
    number.setAttribute("aria-hidden", "true");
    button.appendChild(number);

    button.addEventListener("click", () => pickCell(i));
    overlay.appendChild(button);
    cells.push(button);
  }

  layoutCells();
  layoutOverlay();
  syncSelectionUI();
}

// Picking a block enlarges it. Picking the same block again changes nothing —
// the whole picture only comes back when the mode is left.
function pickCell(index) {
  if (!pickMode) return;
  if (index === selected) return;

  selected = index;
  setCrop(cropFor(selected));
  syncSelectionUI();
  notifySelection("select");
}

function syncSelectionUI() {
  cells.forEach((button, i) => {
    const on = i === selected;
    const column = i % cols;
    const row = Math.floor(i / cols);
    button.classList.toggle("is-selected", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");

    const label = t(on ? "grid.cell.selected" : "grid.cell.idle", {
      i: i + 1,
      total: count,
      col: column + 1,
      row: row + 1,
    });
    if (button.getAttribute("aria-label") !== label) {
      button.setAttribute("aria-label", label);
    }
  });

  if (!overlay) return;
  overlay.classList.toggle("has-selection", selected >= 0);
  // Picking a block hides the grid: the picture is enlarged and read from now
  // on, so the whole picture area belongs to the probe again.
  layoutOverlay();

  if (selected < 0) {
    fCanvas.setAttribute("aria-label", t("grid.canvasB"));
  } else {
    const column = selected % cols;
    const row = Math.floor(selected / cols);
    fCanvas.setAttribute(
      "aria-label",
      t("grid.canvasBCrop", {
        i: selected + 1,
        total: count,
        col: column + 1,
        row: row + 1,
      }),
    );
  }
}

// ---- The Control button: the quadrant mode ----

export function setQuadrantMode(on) {
  const next = !!on && count > 1;
  const changed = next !== pickMode;
  pickMode = next;

  if (!next) {
    const had = selected >= 0;
    selected = -1;
    setCrop(null);
    syncSelectionUI();
    if (had) notifySelection("deselect");
  }

  layoutOverlay();
  // O evento é uma MUDANÇA do modo, não uma chamada: com o modo já desligado
  // (uma imagem nova a chegar, por exemplo) não há nada a anunciar - sem isto
  // a fala dos controlos dizia "Quadrantes, desligado" do nada e cortava a
  // descrição da imagem que estava a começar.
  if (changed) {
    document.dispatchEvent(new CustomEvent("handsight:quadmode", { detail: { on: next } }));
  }
}

export function isQuadrantMode() {
  return pickMode;
}

// How many blocks the grid has right now: one means there is nothing to pick.
export function blocksCount() {
  return count;
}

// ---- The four arrows ----

// Whether the selection can still move in that direction. At the edge of the
// grid it cannot, which is why the button is disabled there.
export function canMove(dx, dy) {
  if (!pickMode || count <= 1) return false;
  if (selected < 0) return true;

  const column = selected % cols;
  const row = Math.floor(selected / cols);
  if (dx > 0) return column < cols - 1;
  if (dx < 0) return column > 0;
  if (dy > 0) return row < rows - 1;
  if (dy < 0) return row > 0;
  return false;
}

// One block per press, clamped at the edges: the last block on the left does
// not move left. With nothing selected, the first press picks the first block,
// so the arrows are never dead.
export function moveSelection(dx, dy) {
  if (!canMove(dx, dy)) return false;

  if (selected < 0) {
    pickCell(0);
    return true;
  }

  let column = selected % cols;
  let row = Math.floor(selected / cols);

  if (dx > 0) column = Math.min(cols - 1, column + 1);
  if (dx < 0) column = Math.max(0, column - 1);
  if (dy > 0) row = Math.min(rows - 1, row + 1);
  if (dy < 0) row = Math.max(0, row - 1);

  pickCell(row * cols + column);
  return true;
}

export function initGrid() {
  const quadrantInput = document.getElementById("quadrants");
  const quadrantVal = document.getElementById("quadrantsVal");
  overlay = document.getElementById("gridOverlay");

  function updateLiveText() {
    quadrantVal.textContent = String(count);
    if (count <= 1) {
      quadrantInput.setAttribute("aria-valuetext", t("grid.valuetext.single"));
    } else {
      quadrantInput.setAttribute(
        "aria-valuetext",
        t("grid.valuetext.many", { n: count, cols, rows }),
      );
    }
  }

  function setQuadrantCount(n) {
    const index = STEPS.indexOf(n);
    if (index < 0) return;

    const changed = count !== n || quadrantInput.value !== String(index);
    quadrantInput.value = String(index);

    if (!changed) {
      updateLiveText();
      return;
    }

    const hadSelection = selected >= 0;
    count = n;
    selected = -1;
    setCrop(null);
    if (count <= 1) setQuadrantMode(false);
    buildGrid();
    updateLiveText();
    notifySelection(hadSelection ? "deselect" : "grid");
  }

  quadrantInput.addEventListener("input", () => {
    setQuadrantCount(STEPS[parseInt(quadrantInput.value, 10)] || 1);
  });

  document.addEventListener("handsight:image", () => {
    const hadSelection = selected >= 0;
    imageReady = hasImage();
    selected = -1;
    setCrop(null);
    buildGrid();
    notifySelection(hadSelection ? "deselect" : "image");
  });

  document.addEventListener("handsight:painted", () => {
    imageReady = true;
    layoutOverlay();
  });

  // The canvas changed shape: the grid follows the picture inside it, and
  // the blocks follow the way the picture is turned.
  document.addEventListener("handsight:layout", () => {
    layoutCells();
    layoutOverlay();
  });

  // Block labels and the reading view description all come from the current
  // grid state, so a language change only needs a refresh.
  document.addEventListener("handsight:locale", () => {
    updateLiveText();
    syncSelectionUI();
  });

  // Initialise with the default 3 x 3 grid, hidden until an image arrives.
  count = STEPS[parseInt(quadrantInput.value, 10)] || 1;
  buildGrid();
  updateLiveText();
}