// O controle remoto universal: o d-pad e a grelha de teclas num só bloco.
//
// Em retrato (o rail fica em baixo): d-pad à esquerda (140 px) e grelha à
// direita, com duas linhas de 68 px (140 px de altura, como o d-pad). O
// botão tem ícone por cima e o nome por baixo; o número de colunas é o que
// couber com um mínimo de 64 px por botão e as colunas esticam até à margem
// direita, para o ar ser o mesmo em todo o lado:
//
//   colunas = floor((larguraDisponível + 4) / (64 + 4))
//
// Em paisagem/desktop (o rail é a coluna da direita): d-pad em cima e a
// grelha por baixo, na vertical, com 2 colunas de 68 px (140 px, igual ao
// d-pad) e tantas linhas quantas couberem na altura do rail. O número de
// linhas é limitado a 4.
//
// A fila por prioridade é a mesma nas duas orientações:
//   Leitura, Treino, Idioma, Tema.
//
// O que não couber é movido - o próprio nó, nunca uma cópia - para #moreList,
// dentro da folha "Mais" (#p-more). São 8 controlos (4 da fila + Imagem,
// Câmera, Ajustes e Ajuda): 4 colunas em retrato ou 4 linhas em paisagem
// mostram tudo e o botão "Mais" desaparece. Voz, Segmentação, Quantização e
// IA Externa vivem só nas Configurações, cada uma com o seu interruptor geral
// no topo da secção. Os ouvintes já ligados aos botões continuam nos mesmos
// nós quando eles mudam de sítio.

const GAP = 4;
const DPAD = 140; // 3 x 44 + 2 x 4
const BTN_PORTRAIT_W = 64; // largura mínima para contar colunas; depois esticam
const BTN_LANDSCAPE_W = 68; // 2 x 68 + 4 = 140: a grelha tem a largura do d-pad
const BTN_H = 54;
const MAX_COLS = 4; // 4 x 2 = 8: todos os controlos cabem
const MAX_ROWS = 4; // 2 x 4 = 8: todos os controlos cabem
const TOTAL_CONTROLS = 8; // fila (4) + Imagem, Câmera, Ajustes, Ajuda

const SELECTORS = {
  image: "#pickImage",
  camera: "#cameraBtn",
  settings: "#settingsBtn",
  more: "#moreBtn",
  help: "#stageHelp",
  read: '.dock-btn[data-toggle="read"]',
  train: '.dock-btn[data-toggle="train"]',
  lang: "#langToggle",
  theme: "#themeToggle",
};

const QUEUE = [
  "read",
  "train",
  "lang",
  "theme",
];

let rail = null;
let grid = null;
let moreList = null;
let morePanel = null;
let nodes = {};
let lastSignature = "";

function isLandscape() {
  return window.matchMedia("(min-aspect-ratio: 1/1)").matches;
}

// O espaço entre o d-pad e o menu vive no CSS (.rail .remote, gap) e é o
// mesmo --rail-pad do padding do rail: 12 px em retrato, 16 px em paisagem
// (7 px em paisagem baixa). Ler o valor real em vez de o repetir aqui mantém
// as contas das colunas/linhas sempre certas.
function remoteGap(axis) {
  const remote = rail?.querySelector(".remote");
  const styles = remote ? getComputedStyle(remote) : null;
  const raw = styles ? (axis === "column" ? styles.columnGap : styles.rowGap) : "";
  const value = parseFloat(raw);
  if (Number.isFinite(value)) return value;
  return axis === "column" ? 12 : 16;
}

function computePortraitColumns() {
  // Abaixo de 320 px a grelha fica com duas colunas: a Câmera passa para
  // "Mais" e os lugares fixos (Imagem, Ajuda, Ajustes, Mais) cabem inteiros.
  if (window.innerWidth < 320) return 2;

  const styles = getComputedStyle(rail);
  const padL = parseFloat(styles.paddingLeft) || 0;
  const padR = parseFloat(styles.paddingRight) || 0;
  const inner = rail.clientWidth - padL - padR;
  const available = Math.max(0, inner - DPAD - remoteGap("column"));
  const cols = Math.floor((available + GAP) / (BTN_PORTRAIT_W + GAP));
  return Math.max(2, Math.min(MAX_COLS, cols || 2));
}

function computeLandscapeRows() {
  const styles = getComputedStyle(rail);
  const padT = parseFloat(styles.paddingTop) || 0;
  const padB = parseFloat(styles.paddingBottom) || 0;
  const inner = rail.clientHeight - padT - padB;
  const available = Math.max(0, inner - DPAD - remoteGap("row"));
  const rows = Math.floor((available + GAP) / (BTN_H + GAP));
  return Math.max(2, Math.min(MAX_ROWS, rows || 2));
}

function computePortraitLayout() {
  const cols = computePortraitColumns();
  const rows = 2;
  const slots = cols * rows;
  const allFit = slots >= TOTAL_CONTROLS;
  const slotFor = new Array(slots).fill(null);
  const overflow = [];

  const put = (col, row, id) => {
    slotFor[(col - 1) * 2 + row] = id;
  };

  put(1, 0, "image");
  put(cols, 0, "settings");

  if (cols > 2) {
    put(1, 1, "camera");
    put(cols - 1, 1, "help");
  } else {
    put(1, 1, "help");
    overflow.push("camera");
  }

  if (!allFit) put(cols, 1, "more");

  const capacity = allFit ? QUEUE.length : Math.max(0, slots - 5);
  const direct = QUEUE.slice(0, capacity);
  overflow.push(...QUEUE.slice(capacity));

  let next = 0;
  for (let col = 1; col <= cols && next < direct.length; col++) {
    for (let row = 0; row < 2; row++) {
      const idx = (col - 1) * 2 + row;
      if (slotFor[idx] !== null) continue;
      slotFor[idx] = direct[next++];
    }
  }
  while (next < direct.length) overflow.push(direct[next++]);

  return { mode: "portrait", cols, rows, allFit, slotFor, overflow };
}

function computeLandscapeLayout() {
  const cols = 2;
  const rows = computeLandscapeRows();
  const slots = cols * rows;
  const allFit = slots >= TOTAL_CONTROLS;
  const slotFor = new Array(slots).fill(null);
  const overflow = [];

  const put = (row, col, id) => {
    slotFor[row * 2 + col] = id;
  };

  // A primeira linha fica junto ao d-pad (que está em cima).
  put(0, 0, "image");
  put(0, 1, "camera");

  const last = rows - 1;
  let anchors = 2;

  if (allFit) {
    // Com 7 linhas tudo cabe: Ajustes e Ajuda fecham a última linha e o
    // botão Mais desaparece.
    put(last, 0, "settings");
    put(last, 1, "help");
    anchors += 2;
  } else {
    put(last, 0, "settings");
    put(last, 1, "more");
    anchors += 2;
    if (rows >= 3) {
      put(rows - 2, 1, "help");
      anchors += 1;
    } else {
      overflow.push("help");
    }
  }

  const capacity = Math.max(0, allFit ? QUEUE.length : slots - anchors);
  const direct = QUEUE.slice(0, capacity);
  overflow.push(...QUEUE.slice(capacity));

  let next = 0;
  for (let row = 0; row < rows && next < direct.length; row++) {
    for (let col = 0; col < cols; col++) {
      const idx = row * 2 + col;
      if (slotFor[idx] !== null) continue;
      slotFor[idx] = direct[next++];
    }
  }
  while (next < direct.length) overflow.push(direct[next++]);

  return { mode: "landscape", cols, rows, allFit, slotFor, overflow };
}

function computeLayout() {
  return isLandscape() ? computeLandscapeLayout() : computePortraitLayout();
}

function syncMoreExpanded() {
  if (!nodes.more) return;
  const open = Boolean(morePanel && morePanel.classList.contains("show"));
  nodes.more.setAttribute("aria-expanded", String(open));
}

function applyLayout(layout) {
  if (!grid || !moreList) return;
  const { mode, cols, rows, allFit, slotFor, overflow } = layout;

  grid.style.setProperty("--grid-cols", String(cols));
  grid.style.setProperty("--grid-rows", String(rows));

  const signature = `${mode}|${cols}x${rows}|${slotFor.join(",")}|${overflow.join(",")}|${allFit ? "all" : "more"}`;
  if (signature === lastSignature) return;
  lastSignature = signature;

  const active = document.activeElement;

  // A ordem no DOM segue a ordem dos lugares: coluna a coluna em retrato
  // (grid-auto-flow: column) e linha a linha em paisagem (row). Mover um nó
  // não perde os ouvintes já ligados.
  const gridOrder = slotFor.filter(Boolean);
  for (const id of gridOrder) {
    const el = nodes[id];
    if (el) grid.append(el);
  }

  const moreBtn = nodes.more;
  if (moreBtn) {
    if (allFit) {
      moreBtn.hidden = true;
      moreBtn.setAttribute("aria-expanded", "false");
      grid.append(moreBtn);
    } else {
      moreBtn.hidden = false;
    }
  }

  for (const id of overflow) {
    const el = nodes[id];
    if (el) moreList.append(el);
  }

  if (allFit && morePanel?.classList.contains("show")) {
    morePanel.querySelector("[data-close]")?.click();
  } else {
    syncMoreExpanded();
  }

  if (
    active &&
    Object.values(nodes).includes(active) &&
    active !== moreBtn &&
    !active.hidden &&
    !active.closest("[hidden]") &&
    !active.closest("[inert]")
  ) {
    active.focus({ preventScroll: true });
  }
}

function relayout() {
  applyLayout(computeLayout());
}

export function initRemote() {
  rail = document.getElementById("rail");
  grid = document.getElementById("ctlGrid") || document.querySelector(".ctl-grid");
  moreList = document.getElementById("moreList");
  morePanel = document.getElementById("p-more");
  if (!rail || !grid || !moreList) return;

  nodes = {};
  for (const [id, selector] of Object.entries(SELECTORS)) {
    const el = document.querySelector(selector);
    if (el) nodes[id] = el;
  }

  relayout();

  if ("ResizeObserver" in window) {
    let raf = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(relayout);
    });
    observer.observe(rail);
  }
  window.addEventListener("resize", relayout);
  document.addEventListener("handsight:layout", relayout);

  document.addEventListener("handsight:sheetopen", syncMoreExpanded);
  document.addEventListener("handsight:sheetclosed", syncMoreExpanded);
}
