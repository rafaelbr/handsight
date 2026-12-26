// App shell: o painel modal, o controle remoto e os seus botões.
//
// A página nunca rola; só um painel rola, dentro de si mesmo. Um painel é uma
// folha de tela inteira com aria-modal="true": ao abrir, o foco entra nele, o
// resto da app fica inerte, o Tab fica preso lá dentro e o X (ou o Esc) fecha
// e devolve o foco ao botão que o abriu.
//
// As secções das Configurações e os assuntos da Ajuda têm dois níveis: o X (e
// o Esc) num painel de segundo nível volta à lista; o X na lista fecha o
// painel todo. Os botões do d-pad, o OK do centro e o Voltar já não navegam
// painéis: são só da imagem, da sonda, dos quadrantes e da câmara.

import { t, text, formatNumber } from "../core/i18n.js";
import { isCameraLive, isLiveFxOn } from "../core/pipeline.js";
import { alternaFuncao } from "./dock.js";
import { openSettingsList } from "./settings.js";
import { openHelpList } from "./helpList.js";
import { alternaProcessamento } from "./camera.js";
import {
  setQuadrantMode,
  isQuadrantMode,
  moveSelection,
  canMove,
  blocksCount,
  hasSelection,
  selectedBlockPosition,
} from "./grid.js";
import { moveProbe } from "./sonifier.js";
import { isTrainingOn, trainingArrow, trainingHub } from "./training.js";

let scrim = null;
let appEl = null;
let openSheet = null;
let openOpener = null;
let openParent = null;

// ---- O tutorial ilustrado ----

const HOWTO_KEY = "handsight-howto-seen";

export function openHowto() {
  const painel = document.getElementById("p-howto");
  if (!painel) return false;
  openSheetFor(painel, null);
  return true;
}

/** O tutorial ja foi visto? (a primeira visita e a unica que o traz sozinho) */
export function howtoSeen() {
  try {
    return localStorage.getItem(HOWTO_KEY) === "1";
  } catch {
    return false;
  }
}

function markHowtoSeen() {
  try {
    localStorage.setItem(HOWTO_KEY, "1");
  } catch {
    /* sem armazenamento: o tutorial volta a aparecer, e nao ha nada a fazer */
  }
}

// ---- Painéis modais ----

export function isSheetOpen(sheet) {
  return openSheet === sheet;
}

export function getOpenSheet() {
  return openSheet;
}

export function isAnySheetOpen() {
  return openSheet !== null;
}

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

function isVisibleFocusable(el) {
  if (!el || el.disabled || el.hidden) return false;
  if (el.closest("[hidden]") || el.closest("[inert]")) return false;
  if (el.getAttribute("aria-hidden") === "true") return false;
  const styles = getComputedStyle(el);
  return styles.display !== "none" && styles.visibility !== "hidden";
}

function focusableIn(sheet) {
  if (!sheet) return [];
  return [...sheet.querySelectorAll(FOCUSABLE)].filter(isVisibleFocusable);
}

function focusIntoSheet(sheet, explicit = null) {
  if (explicit && sheet.contains(explicit) && isVisibleFocusable(explicit)) {
    explicit.focus({ preventScroll: true });
    return;
  }

  const preferred = sheet.querySelector("[data-autofocus]");
  if (preferred && isVisibleFocusable(preferred)) {
    preferred.focus({ preventScroll: true });
    return;
  }

  const selected = sheet.querySelector(
    ".settings-item.is-selected .settings-item-btn",
  );
  if (selected && isVisibleFocusable(selected)) {
    selected.focus({ preventScroll: true });
    return;
  }

  const body = sheet.querySelector(".sheet-body");
  if (body && body.hasAttribute("tabindex") && isVisibleFocusable(body)) {
    body.focus({ preventScroll: true });
    return;
  }

  const main = [...sheet.querySelectorAll(FOCUSABLE)].find(
    (el) =>
      isVisibleFocusable(el) &&
      !el.matches("[data-close]") &&
      !el.classList.contains("help"),
  );
  if (main) {
    main.focus({ preventScroll: true });
    return;
  }

  const close = sheet.querySelector("[data-close]");
  if (close && isVisibleFocusable(close)) {
    close.focus({ preventScroll: true });
    return;
  }

  if (!sheet.hasAttribute("tabindex")) sheet.setAttribute("tabindex", "-1");
  sheet.focus({ preventScroll: true });
}

function restoreFocus(opener) {
  const target =
    opener &&
    opener.isConnected &&
    !opener.disabled &&
    !opener.closest("[hidden]") &&
    !opener.closest("[inert]")
      ? opener
      : null;
  if (target) {
    target.focus({ preventScroll: true });
    return;
  }

  // O botão que abriu pode ter passado para a folha "Mais" (que fechou). Nesse
  // caso, o foco volta ao botão "Mais" do controle remoto.
  const moreBtn = document.getElementById("moreBtn");
  if (moreBtn && !moreBtn.hidden && !moreBtn.closest("[hidden]")) {
    moreBtn.focus({ preventScroll: true });
    return;
  }

  const fallback =
    document.querySelector("#dock button:not([disabled]):not([hidden])") ||
    document.getElementById("pickImage") ||
    document.getElementById("filtered");
  fallback?.focus?.({ preventScroll: true });
}

/** Fecha o painel aberto e devolve o foco ao botão que o abriu. */
export function closeSheet({ restore = true } = {}) {
  if (!openSheet) return;
  const closed = openSheet;
  const opener = openOpener;

  closed.hidden = true;
  closed.classList.remove("show");
  scrim?.classList.remove("show");
  appEl?.removeAttribute("inert");

  openSheet = null;
  openOpener = null;
  openParent = null;

  document.dispatchEvent(
    new CustomEvent("handsight:sheetclosed", { detail: { sheet: closed } }),
  );

  if (restore) restoreFocus(opener);
}

/** O X e o Esc: num painel de segundo nível volta à lista; na lista fecha. */
export function requestCloseSheet() {
  if (!openSheet) return;
  if (typeof openParent === "function") {
    const voltar = openParent;
    voltar();
    return;
  }
  closeSheet();
}

/**
 * Abre uma folha modal. `opener` é o botão que a abriu (recebe o foco de
 * volta); `parent` é a função que volta ao nível anterior, quando existe.
 */
export function openSheetFor(sheet, opener = null, options = {}) {
  if (!sheet) return;

  if (openSheet === sheet) {
    closeSheet();
    return;
  }

  let abridor = opener;
  if (!abridor && document.activeElement && document.activeElement !== document.body) {
    const ativo = document.activeElement;
    if (!sheet.contains(ativo)) abridor = ativo;
  }

  const parent = typeof options.parent === "function" ? options.parent : null;

  if (openSheet) closeSheet({ restore: false });

  // Sem animação: um painel que aparece a meio de um fade pode ficar preso
  // numa aba escondida, onde o relógio da animação não avança.
  sheet.hidden = false;
  sheet.classList.add("show");
  sheet.setAttribute("aria-modal", "true");
  scrim?.classList.add("show");
  appEl?.setAttribute("inert", "");

  openSheet = sheet;
  openOpener = abridor;
  openParent = parent;

  focusIntoSheet(sheet, options.focus || null);

  document.dispatchEvent(
    new CustomEvent("handsight:sheetopen", {
      detail: { sheet, opener: abridor },
    }),
  );
}

// ---- Os controles do palco ----
//
// O d-pad tem quatro setas e o botão de Quadrantes no centro. As setas andam
// entre os blocos no modo quadrantes e movem a sonda fora dele; com a câmera
// aberta, a seta esquerda liga e desliga o processamento ao vivo. O Voltar
// sair do modo quadrantes ou larga o bloco escolhido; com a câmera aberta, é
// a câmera que o ouve primeiro (tira a foto e fecha).

const DIRS = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

const ACOES_SETA = {
  up: "Up",
  down: "Down",
  left: "Left",
  right: "Right",
};

const NOMES_SETA = {
  up: { selecao: "Move selection up", sonda: "Move probe up" },
  down: { selecao: "Move selection down", sonda: "Move probe down" },
  left: { selecao: "Move selection left", sonda: "Move probe left" },
  right: { selecao: "Move selection right", sonda: "Move probe right" },
};

function etiquetaSeta(name) {
  if (isTrainingOn()) return etiquetaSetaTreino(name);

  const aoVivo = isCameraLive();

  if (aoVivo) {
    if (name === "left") {
      return isLiveFxOn()
        ? text("Stop live processing")
        : text("Start live processing");
    }
    return text("Not available with the camera on");
  }

  const nome = isQuadrantMode() ? NOMES_SETA[name].selecao : NOMES_SETA[name].sonda;
  return text(nome);
}

function etiquetaSetaTreino(name) {
  const acao =
    {
      left: text("Previous training picture"),
      right: text("Next training picture"),
      up: text("Harder training level"),
      down: text("Easier training level"),
    }[name] || "";
  const hub = trainingHub();
  return `${acao}. ${t("train.arrow.state", {
    level: hub.level,
    image: formatNumber(hub.image),
    total: formatNumber(hub.total),
  })}`;
}

function initStageTools() {
  const quadBtn = document.getElementById("quadMode");
  const pickImage = document.getElementById("pickImage");
  const hubValue = document.getElementById("dirHubValue");
  const voltarBtn = document.getElementById("voltar");
  const dirButtons = {};
  for (const name of Object.keys(DIRS)) {
    dirButtons[name] = document.getElementById(
      `dir${name[0].toUpperCase()}${name.slice(1)}`,
    );
  }

  function syncControls() {
    const aoVivo = isCameraLive();
    const treino = isTrainingOn();

    if (quadBtn) {
      quadBtn.setAttribute("aria-pressed", String(isQuadrantMode()));
      quadBtn.disabled = aoVivo || blocksCount() <= 1;
    }
    for (const [name, button] of Object.entries(dirButtons)) {
      if (!button) continue;
      if (treino) {
        button.disabled = false;
        const rotulo = etiquetaSetaTreino(name);
        button.setAttribute("aria-label", rotulo);
        button.title = rotulo;
        button.removeAttribute("aria-pressed");
        continue;
      }
      if (aoVivo && name !== "left") {
        button.disabled = true;
        const rotulo = etiquetaSeta(name);
        button.setAttribute("aria-label", rotulo);
        button.title = rotulo;
        button.removeAttribute("aria-pressed");
        continue;
      }
      button.disabled = false;
      const rotulo = etiquetaSeta(name);
      button.setAttribute("aria-label", rotulo);
      button.title = rotulo;
      if (name === "left") {
        if (isCameraLive()) button.setAttribute("aria-pressed", String(isLiveFxOn()));
        else button.removeAttribute("aria-pressed");
      }
    }
    if (hubValue) {
      if (treino) {
        hubValue.textContent = trainingHub().position;
      } else {
        const position = selectedBlockPosition();
        hubValue.textContent = position.index ? String(position.index) : "–";
      }
    }

    // O Voltar pertence ao palco e à câmera: sair dos quadrantes ou do bloco
    // escolhido, ou fechar a câmera (quem trata esse caso é a própria câmera,
    // que ouve o botão antes do shell).
    if (voltarBtn) {
      const quadrantes = isQuadrantMode();
      const blocoEscolhido = hasSelection();
      voltarBtn.disabled = !aoVivo && !quadrantes && !blocoEscolhido;
      let rotulo;
      if (aoVivo) {
        rotulo = text("Close the camera");
      } else if (quadrantes) {
        rotulo = text("Exit quadrants");
      } else if (blocoEscolhido) {
        rotulo = text("Show the whole picture");
      } else {
        rotulo = text("Back");
      }
      voltarBtn.setAttribute("aria-label", rotulo);
      voltarBtn.title = rotulo;
    }
  }

  quadBtn?.addEventListener("click", () => {
    setQuadrantMode(!isQuadrantMode());
  });

  // O botão Imagem abre direto o seletor de ficheiros.
  pickImage?.addEventListener("click", () => {
    document.getElementById("upload")?.click();
  });

  for (const [name, button] of Object.entries(dirButtons)) {
    button?.addEventListener("click", () => {
      if (isTrainingOn()) {
        trainingArrow(name);
        return;
      }
      if (isCameraLive()) {
        if (name === "left") alternaProcessamento();
        return;
      }
      if (!isQuadrantMode()) {
        moveProbe(DIRS[name][0], DIRS[name][1], false, text(ACOES_SETA[name]));
        return;
      }
      moveSelection(...DIRS[name]);
    });
  }

  // O Voltar no palco: sai do modo quadrantes, ou larga o bloco escolhido e
  // volta à imagem inteira. Com a câmera aberta, o ouvinte da câmera corre
  // antes e trata do fecho.
  voltarBtn?.addEventListener("click", () => {
    if (getOpenSheet() && !isSheetOpen(document.getElementById("p-more"))) return;
    if (isQuadrantMode()) {
      setQuadrantMode(false);
      return;
    }
    if (hasSelection()) setQuadrantMode(false);
  });

  document.addEventListener("handsight:selectionchange", syncControls);
  document.addEventListener("handsight:quadmode", syncControls);
  document.addEventListener("handsight:image", syncControls);
  document.addEventListener("handsight:layout", syncControls);
  document.addEventListener("handsight:livefx", syncControls);
  document.addEventListener("handsight:camera", syncControls);
  document.addEventListener("handsight:imageloaded", syncControls);
  document.addEventListener("handsight:train", syncControls);

  syncControls();
}

export function initShell() {
  scrim = document.getElementById("scrim");
  appEl = document.querySelector(".app");
  if (!appEl) return;

  // Os botões do controle remoto (e os que passam para a folha "Mais") são
  // tratados por delegação no documento: assim continuam a funcionar quer
  // estejam na grelha quer estejam em #moreList, sem duplicar ouvintes.
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest(".dock-btn, #aiReviewBtn, #moreBtn");
    if (!button || button.disabled) return;

    if (button.id === "moreBtn") {
      const panel = document.getElementById("p-more");
      if (panel) openSheetFor(panel, button);
      return;
    }
    if (button.dataset.toggle) {
      alternaFuncao(button.dataset.toggle, button);
      return;
    }
    if (button.classList.contains("dock-settings")) {
      openSettingsList(button);
      return;
    }
    const panelId = button.dataset.panel;
    if (panelId) {
      const panel = document.getElementById(panelId);
      if (panel) openSheetFor(panel, button);
    }
  });

  // O X de qualquer folha da app: fecha, ou volta à lista quando está num
  // painel de segundo nível (Configurações/Ajuda).
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const closeBtn = target.closest("[data-close]");
    if (!closeBtn || !closeBtn.closest(".sheet")) return;
    event.preventDefault();
    requestCloseSheet();
  });

  // Os botões que mudam o palco por baixo da folha "Mais" (Câmera e Voltar)
  // fecham primeiro a folha: a ação seguinte acontece com o palco à vista.
  const moreList = document.getElementById("moreList");
  moreList?.addEventListener(
    "click",
    (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const button = target.closest("button");
      if (!button) return;
      if (button.matches("#cameraBtn, #voltar, #pickImage") && isSheetOpen(moreList.closest(".sheet"))) {
        closeSheet();
      }
    },
    true,
  );

  document.addEventListener("keydown", (event) => {
    if (!openSheet) return;

    if (event.key === "Escape") {
      event.preventDefault();
      requestCloseSheet();
      return;
    }

    if (event.key !== "Tab") return;
    const items = focusableIn(openSheet);
    if (!items.length) {
      event.preventDefault();
      if (!openSheet.hasAttribute("tabindex")) openSheet.setAttribute("tabindex", "-1");
      openSheet.focus({ preventScroll: true });
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (event.shiftKey) {
      if (active === first || !openSheet.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !openSheet.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  });

  // Uma página nova nunca deixa um painel marcado como aberto.
  document.querySelectorAll(".sheet").forEach((sheet) => {
    sheet.hidden = true;
    sheet.classList.remove("show");
  });

  // A Ajuda abre a LISTA de assuntos; cada item abre a explicação. O botão
  // que abriu fica guardado para receber o foco quando a Ajuda fechar.
  const stageHelp = document.getElementById("stageHelp");
  stageHelp?.addEventListener("click", () => {
    openHelpList(stageHelp);
  });

  // Fechar o tutorial pelo X marca que ele já foi visto.
  document
    .querySelector("#p-howto [data-close]")
    ?.addEventListener("click", markHowtoSeen);

  // O painel Imagem sai do caminho quando a nova fotografia chega ao palco.
  document.addEventListener("handsight:imageloaded", () => {
    const sourcePanel = document.getElementById("p-source");
    if (sourcePanel && openSheet === sourcePanel) closeSheet();
  });

  // Uma imagem nova recomeça na imagem inteira, com o modo desligado.
  document.addEventListener("handsight:image", () => {
    setQuadrantMode(false);
  });

  initStageTools();
}
