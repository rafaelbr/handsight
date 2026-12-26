// O painel de Configurações: uma lista de seções e o painel de cada função.
//
// O botão de Configurações do controle remoto abre a LISTA; tocar numa linha
// abre a seção. O X (e o Esc) na seção volta à lista; o X na lista, ou o Esc,
// fecha as Configurações e devolve o foco ao botão que as abriu. O d-pad, o OK
// do centro e o Voltar já não navegam este painel.

import { text } from "../core/i18n.js";
import { openSheetFor, closeSheet } from "./shell.js";

// As seções, na ordem da lista. Cada uma aponta para o painel que já existe:
// nada de painel novo, só a porta de entrada. A Imagem ficou fora: o botão
// Imagem do controle remoto abre o seletor de ficheiros diretamente.
const SECOES = [
  { id: "display", painel: "p-display", nome: "Display" },
  { id: "quant", painel: "p-quant", nome: "Quantization" },
  { id: "seg", painel: "segSection", nome: "Segmentation" },
  { id: "read", painel: "p-read", nome: "Reading" },
  { id: "voice", painel: "p-voice", nome: "Voice" },
  { id: "train", painel: "p-train", nome: "Training" },
  { id: "review", painel: "p-review", nome: "External AI" },
];

let lista = null;
let nivel = "lista"; // "lista" | "secao"
let secaoAtual = null;
let indice = 0;
let abridor = null; // o botão que abriu as Configurações; recebe o foco ao fechar
// Transição interna: ao voltar de uma seção para a lista uma folha fecha e
// outra abre; o aviso de "folha fechada" não pode zerar o estado a meio.
let navegando = false;
let ativo = false;

export function isSettingsActive() {
  return ativo;
}

export function isSettingsAtList() {
  const painel = document.getElementById("p-settings");
  return ativo && nivel === "lista" && Boolean(painel) && !painel.hidden;
}

/** Abre as Configurações na lista (o primeiro nível). */
export function openSettingsList(opener = null) {
  nivel = "lista";
  secaoAtual = null;
  indice = 0;
  ativo = true;
  abridor = opener || null;
  desenhaLista();
  navegando = true;
  try {
    openSheetFor(document.getElementById("p-settings"), abridor);
  } finally {
    navegando = false;
  }
}

/** Abre a seção escolhida (o segundo nível). */
export function openSettingsSection(id) {
  const secao = SECOES.find((s) => s.id === id);
  if (!secao) return false;
  const painel = document.getElementById(secao.painel);
  if (!painel) return false;

  nivel = "secao";
  secaoAtual = id;
  ativo = true;
  indice = SECOES.findIndex((s) => s.id === id);
  navegando = true;
  try {
    openSheetFor(painel, abridor, { parent: voltaParaLista });
  } finally {
    navegando = false;
  }
  return true;
}

// O X/Esc dentro de uma seção: volta à lista sem fechar as Configurações.
function voltaParaLista() {
  nivel = "lista";
  secaoAtual = null;
  desenhaLista();
  navegando = true;
  try {
    openSheetFor(document.getElementById("p-settings"), abridor);
  } finally {
    navegando = false;
  }
}

export function closeSettings() {
  nivel = "lista";
  secaoAtual = null;
  ativo = false;
  closeSheet();
}

function desenhaLista() {
  if (!lista) return;
  lista.replaceChildren(
    ...SECOES.map((secao, i) => {
      const li = document.createElement("li");
      li.className = "settings-item" + (i === indice ? " is-selected" : "");
      li.dataset.section = secao.id;
      if (i === indice) li.setAttribute("aria-current", "true");
      else li.removeAttribute("aria-current");

      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "settings-item-btn";
      botao.textContent = text(secao.nome);
      botao.addEventListener("click", () => {
        indice = i;
        openSettingsSection(secao.id);
      });
      li.append(botao);
      return li;
    }),
  );
}

export function initSettings() {
  lista = document.getElementById("settingsList");
  desenhaLista();

  // O painel fechou por inteiro (X na lista, Esc): o estado volta a "fechado".
  document.addEventListener("handsight:sheetclosed", (event) => {
    if (navegando) return;
    const fechada = event.detail?.sheet;
    if (fechada && fechada.id !== "p-settings") return;
    if (ativo) {
      ativo = false;
      nivel = "lista";
      secaoAtual = null;
    }
  });
}
