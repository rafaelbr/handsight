// A lista de Ajuda: uma lista de assuntos e a explicação de cada um.
//
// O "?" do controle remoto abre a LISTA; tocar num assunto abre a sua
// explicação. O X (e o Esc) no assunto volta à lista; o X na lista, ou o Esc,
// fecha a Ajuda e devolve o foco ao botão que a abriu. O d-pad, o OK do centro
// e o Voltar já não navegam a Ajuda.

import { openSheetFor, closeSheet } from "./shell.js";
import { ASSUNTOS, desenhaTopico, traduz } from "./helpContent.js";

const ITENS = [
  { id: "howto", painel: "p-howto", nome: "How to add an image" },
  ...ASSUNTOS.map((a) => ({ id: a.id, conteudo: a.id, nome: a.nome })),
  { id: "seguranca", painel: "p-safety", nome: "Safety and privacy" },
];

const FOLHAS_AJUDA = new Set([
  "p-help",
  "p-help-topic",
  "p-howto",
  "p-safety",
  "p-train",
]);

let lista = null;
let nivel = "lista"; // "lista" | "secao"
let itemAtual = null;
let indice = 0;
let abridor = null;
let navegando = false;
let ativo = false;

export function isHelpActive() {
  return ativo;
}

export function isHelpAtList() {
  const painel = document.getElementById("p-help");
  return ativo && nivel === "lista" && Boolean(painel) && !painel.hidden;
}

/** Abre a ajuda na lista (o primeiro nível). */
export function openHelpList(opener = null) {
  nivel = "lista";
  itemAtual = null;
  indice = 0;
  ativo = true;
  abridor = opener || null;
  desenhaLista();
  navegando = true;
  try {
    openSheetFor(document.getElementById("p-help"), abridor);
  } finally {
    navegando = false;
  }
}

/** Abre o item escolhido (o segundo nível). */
export function openHelpSection(id) {
  const item = ITENS.find((i) => i.id === id);
  if (!item) return false;

  const painel = item.painel
    ? document.getElementById(item.painel)
    : document.getElementById("p-help-topic");
  if (!painel) return false;

  if (item.conteudo) desenhaTopico(item.conteudo);

  nivel = "secao";
  itemAtual = id;
  indice = ITENS.findIndex((i) => i.id === id);
  navegando = true;
  try {
    openSheetFor(painel, abridor, { parent: voltaParaLista });
  } finally {
    navegando = false;
  }
  if (item.conteudo) {
    document.getElementById("helpTopicBody")?.focus?.();
  }
  return true;
}

// O X/Esc dentro de um assunto: volta à lista sem fechar a Ajuda.
function voltaParaLista() {
  nivel = "lista";
  itemAtual = null;
  desenhaLista();
  navegando = true;
  try {
    openSheetFor(document.getElementById("p-help"), abridor);
  } finally {
    navegando = false;
  }
}

export function closeHelp() {
  nivel = "lista";
  itemAtual = null;
  ativo = false;
  closeSheet();
}

function desenhaLista() {
  if (!lista) return;
  lista.replaceChildren(
    ...ITENS.map((item, i) => {
      const li = document.createElement("li");
      li.className = "settings-item" + (i === indice ? " is-selected" : "");
      li.dataset.help = item.id;
      if (i === indice) li.setAttribute("aria-current", "true");
      else li.removeAttribute("aria-current");

      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "settings-item-btn";
      botao.textContent = traduz(item.nome);
      botao.addEventListener("click", () => {
        indice = i;
        openHelpSection(item.id);
      });
      li.append(botao);
      return li;
    }),
  );
}

export function initHelpList() {
  lista = document.getElementById("helpList");
  desenhaLista();

  // A língua mudou: a lista e o assunto aberto são refeitos na língua nova.
  document.addEventListener("handsight:locale", () => {
    desenhaLista();
    if (nivel !== "secao" || !itemAtual) return;
    const item = ITENS.find((i) => i.id === itemAtual);
    if (item?.conteudo) desenhaTopico(item.conteudo);
  });

  document.addEventListener("handsight:sheetclosed", (event) => {
    if (navegando) return;
    const fechada = event.detail?.sheet;
    if (fechada && !FOLHAS_AJUDA.has(fechada.id)) return;
    if (ativo) {
      ativo = false;
      nivel = "lista";
      itemAtual = null;
    }
  });
}
