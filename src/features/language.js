// O painel do idioma: um card de tela inteira com uma lista de idiomas.
//
// Tocar num idioma aplica-o logo e fecha o painel. O X (ou o Esc) fecha sem
// mudar nada. O d-pad, o OK do centro e o Voltar já não navegam este painel.
//
// O nome de cada idioma é o nome do próprio idioma (English, Português,
// Español), nunca traduzido: é assim que se reconhece a língua.

import { t, currentLang, setLang, localeLabel, localeShort, LOCALE_ORDER } from "../core/i18n.js";
import { showStatus } from "../core/pipeline.js";
import { openSheetFor, closeSheet } from "./shell.js";

let lista = null;
let indice = 0;
let ativo = false;

export function isLanguageActive() {
  return ativo;
}

export function isLanguageAtList() {
  const painel = document.getElementById("p-lang");
  return ativo && Boolean(painel) && !painel.hidden;
}

/** Abre o painel do idioma, com a linha do idioma em uso já selecionada. */
export function openLanguageList(opener = null) {
  const painel = document.getElementById("p-lang");
  if (!painel) return false;
  indice = Math.max(0, LOCALE_ORDER.indexOf(currentLang()));
  ativo = true;
  desenhaLista();
  openSheetFor(painel, opener || document.getElementById("langToggle"));
  atualizaBotoes();
  focaLinha();
  return true;
}

export function closeLanguage() {
  ativo = false;
  closeSheet();
  atualizaBotoes();
}

// A escolha muda o idioma: a interface inteira e a voz passam para ele.
function aplica(codigo) {
  if (!codigo) return;
  if (codigo !== currentLang()) setLang(codigo);
  showStatus(t("lang.set", { name: localeLabel(codigo) }), 2600);
}

function atualizaBotoes() {
  const botao = document.getElementById("langToggle");
  if (botao) botao.setAttribute("aria-expanded", String(ativo));
}

function desenhaLista() {
  if (!lista) return;
  lista.replaceChildren(
    ...LOCALE_ORDER.map((codigo, i) => {
      const li = document.createElement("li");
      li.className = "settings-item" + (i === indice ? " is-selected" : "");
      li.dataset.lang = codigo;
      if (i === indice) li.setAttribute("aria-current", "true");
      else li.removeAttribute("aria-current");

      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "settings-item-btn";
      botao.setAttribute("data-i18n-skip", "");
      botao.textContent = localeLabel(codigo);
      botao.addEventListener("click", () => {
        indice = i;
        aplica(codigo);
        closeLanguage();
      });
      li.append(botao);
      return li;
    }),
  );
}

function focaLinha() {
  const item = lista?.querySelector(".settings-item.is-selected .settings-item-btn");
  if (item) item.focus();
}

function syncCodigo() {
  const code = document.getElementById("langCode");
  if (code) code.textContent = localeShort(currentLang());
}

export function initLanguage() {
  lista = document.getElementById("langList");
  desenhaLista();

  const botao = document.getElementById("langToggle");
  botao?.addEventListener("click", () => {
    if (isLanguageAtList()) {
      closeLanguage();
      return;
    }
    openLanguageList(botao);
  });

  // O painel fechou por outro caminho (o X ou o Esc): o estado volta a
  // "fechado". Ignora o fecho de outras folhas (por exemplo, "Mais" quando o
  // painel do idioma o substitui).
  document.addEventListener("handsight:sheetclosed", (event) => {
    const fechada = event.detail?.sheet;
    if (fechada && fechada.id !== "p-lang") return;
    if (!ativo) return;
    ativo = false;
    atualizaBotoes();
  });

  // O motor de idiomas avisa toda a mudança: o código no botão e a linha
  // selecionada nunca ficam desatualizados.
  document.addEventListener("handsight:locale", (event) => {
    const proximo = event.detail?.lang;
    if (!proximo) return;
    syncCodigo();
    if (LOCALE_ORDER.includes(proximo)) {
      indice = LOCALE_ORDER.indexOf(proximo);
      desenhaLista();
    }
  });

  syncCodigo();
}

// Exposed for the console: which languages this build offers.
export function debugLanguage() {
  return { current: currentLang(), available: LOCALE_ORDER };
}
