// O welcome: duas páginas, com a barra do topo do app e um rodapé de app.
//
//   1. Boas-vindas: a marca, a promessa, o resumo das funções e onde está
//      o manual (o ? do canto superior direito).
//   2. Segurança e privacidade: o aviso, que rola, com o aceite sempre à vista.
//
// A terceira página (os primeiros passos) foi retirada: o tutorial da
// fotografia continua na Ajuda, com desenho, e repetir os mesmos quatro
// passos no onboarding era conteúdo a mais - e a página que mais cara de
// "app de IA" fazia.
//
// O cabeçalho é o do app — a mesma `.topbar`, com idioma, tema e Ajuda — e o
// progresso do onboarding mora em baixo, por cima dos botões.
//
// O aceite é obrigatório e fica guardado uma vez por navegador
// (`handsight-welcome = "1"`). A caixa só liga o botão principal: quem avança
// é sempre o botão.
//
// O diálogo é nativo e vive FORA do #frame: o app por baixo fica inerte
// enquanto alguém lê o aviso. Por isso os painéis de Ajuda vivem fora do
// #frame também — são os mesmos que a barra do app abre, e o "?" da barra do
// welcome abre a MESMA lista.

import {
  text,
  currentLang,
  setLang,
  localeShort,
  localeLabel,
  LOCALE_ORDER,
} from "../core/i18n.js";
import {
  pauseScanForOverlay,
  resumeScanAfterOverlay,
} from "./scan.js";
import { readStoredTheme, bindThemeButton } from "./theme.js";
import { openHelpList, closeHelp, isHelpActive } from "./helpList.js";

const STORAGE_KEY = "handsight-welcome";
const TOTAL_PAGES = 2;

let dialog = null;
let body = null;
let progresso = null;
let passoEl = null;
let voltarBtn = null;
let avancarBtn = null;
let idiomaBtn = null;
let idiomaCodigo = null;
let idiomaCard = null;
let idiomaLista = null;
let ajudaBtn = null;
let aceitarCaixa = null;
let secaos = [];

let pagina = 1;
let revisao = false;
let aceiteGuardado = false;
let varrendoAntes = false;
let varrendoGuardado = false;
let focoVolta = null;

/** O aviso já foi aceito neste navegador? */
export function welcomeSeen() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function marcaAceite() {
  try {
    localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // Sem armazenamento, o welcome volta na visita seguinte - não há outro
    // caminho, e não há razão para travar a primeira utilização por isso.
  }
  aceiteGuardado = true;
}

function secaoAtual() {
  return secaos[ pagina - 1 ] || null;
}

// A página que o leitor de tela deve encontrar quando a página muda.
function tituloAtual() {
  const secao = secaoAtual();
  if (!secao) return null;
  return secao.querySelector("h1, h2");
}

function atualizaProgresso() {
  if (passoEl) passoEl.textContent = `${pagina} / ${TOTAL_PAGES}`;
  if (progresso) {
    const segmentos = progresso.querySelectorAll(".welcome-seg");
    segmentos.forEach((seg, i) => seg.classList.toggle("is-active", i < pagina));
  }
}

// O botão da direita muda de nome com a página. Na página 2 ele fica
// desligado até a caixa estar marcada; não é a caixa que avança.
function nomePrincipal() {
  if (pagina === 1) return text("Start");
  // A ultima pagina: o aviso ja foi lido (e aceite), e o botao mete a
  // pessoa dentro da app.
  return revisao ? text("Close") : text("Enter HandSight");
}

function podeFechar() {
  // Antes do aceite não há saída: nem X, nem Esc. Na última página, só com
  // a caixa marcada; em revisão, sempre.
  if (revisao || aceiteGuardado) return true;
  return pagina >= TOTAL_PAGES && Boolean(aceitarCaixa?.checked);
}

function atualizaBotoes() {
  if (avancarBtn) {
    const nome = nomePrincipal();
    avancarBtn.textContent = nome;
    avancarBtn.setAttribute("aria-label", nome);
    const precisaAceite = pagina === 2 && !revisao && !aceiteGuardado;
    avancarBtn.disabled = precisaAceite && !aceitarCaixa?.checked;
  }

  if (voltarBtn) {
    const nome = text("Back");
    voltarBtn.hidden = pagina === 1;
    voltarBtn.textContent = nome;
    voltarBtn.setAttribute("aria-label", nome);
  }
}

function sincronizaIdioma() {
  if (idiomaCodigo) idiomaCodigo.textContent = localeShort(currentLang());
  desenhaListaIdiomas();
}

// O card do idioma: a MESMA lista que a barra do topo abre, com os nomes dos
// próprios idiomas. Os nomes ficam fora da passagem de tradução (data-i18n-skip)
// porque "Português" é o nome da língua, não um texto a traduzir.
function desenhaListaIdiomas() {
  if (!idiomaLista) return;
  idiomaLista.replaceChildren(
    ...LOCALE_ORDER.map((codigo) => {
      const li = document.createElement("li");
      li.className = "settings-item";
      li.dataset.lang = codigo;
      if (codigo === currentLang()) li.setAttribute("aria-current", "true");
      else li.removeAttribute("aria-current");

      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "settings-item-btn";
      botao.setAttribute("data-i18n-skip", "");
      botao.textContent = localeLabel(codigo);
      botao.addEventListener("click", () => {
        if (codigo !== currentLang()) setLang(codigo);
        fechaCardIdioma();
      });
      li.append(botao);
      return li;
    }),
  );
}

function cardIdiomaAberto() {
  return Boolean(idiomaCard) && !idiomaCard.hidden;
}

function abreCardIdioma() {
  if (!idiomaCard) return;
  desenhaListaIdiomas();
  idiomaCard.hidden = false;
  idiomaBtn?.setAttribute("aria-expanded", "true");
  // O foco entra na linha do idioma em uso: quem usa o teclado cai direto na
  // escolha actual, e o Tab segue a lista a partir daí.
  requestAnimationFrame(() => {
    const actual = idiomaLista?.querySelector(".settings-item[aria-current] .settings-item-btn");
    (actual || idiomaLista?.querySelector(".settings-item-btn"))?.focus();
  });
}

function fechaCardIdioma({ devolverFoco = true } = {}) {
  if (!idiomaCard || idiomaCard.hidden) return;
  idiomaCard.hidden = true;
  idiomaBtn?.setAttribute("aria-expanded", "false");
  if (devolverFoco) idiomaBtn?.focus();
}

// A região que rola precisa de acesso pelo teclado: sem um tabindex, quem
// navega com o teclado não alcança a rolagem com as setas. O tabindex é posto
// só quando a região rola de facto - um contentor que não rola com tabindex
// seria uma paragem de Tab sem utilidade nenhuma.
function ajustaAcessoTelaRolante() {
  const scroll = secaoAtual()?.querySelector(".welcome-page-scroll");
  if (!scroll) return;
  if (scroll.scrollHeight > scroll.clientHeight) {
    scroll.setAttribute("tabindex", "0");
  } else {
    scroll.removeAttribute("tabindex");
  }
}

function mostraPagina(nova, { focar = true } = {}) {
  pagina = Math.max(1, Math.min(TOTAL_PAGES, nova));
  secaos.forEach((secao, i) => {
    secao.hidden = i + 1 !== pagina;
  });

  // O aceite vale páginas e modos: em revisão a caixa fica marcada e trancada.
  if (aceitarCaixa) {
    if (revisao || aceiteGuardado) {
      aceitarCaixa.checked = true;
      aceitarCaixa.disabled = true;
    } else {
      aceitarCaixa.disabled = false;
    }
  }

  atualizaProgresso();
  atualizaBotoes();
  ajustaAcessoTelaRolante();

  const scroll = secaoAtual()?.querySelector(".welcome-page-scroll");
  if (scroll) scroll.scrollTop = 0;

  if (focar) {
    const titulo = tituloAtual();
    if (titulo) {
      titulo.setAttribute("tabindex", "-1");
      titulo.focus({ preventScroll: true });
    } else {
      dialog?.focus();
    }
  }
}

function fecha({ devolverFoco = true } = {}) {
  if (!dialog?.open) return;
  // A caixa marcada e o aceite dado: quem ticked a caixa aceitou o aviso,
  // mesmo que tenha saido pelo Esc em vez do botao. Sem isto, o aviso
  // voltava na visita seguinte.
  if (aceitarCaixa?.checked && !aceiteGuardado) marcaAceite();
  // A folha da Ajuda volta ao body, que e o sitio dela na app.
  moveAjuda(false);
  dialog.close();
  document.getElementById("frame")?.removeAttribute("inert");
  const status = document.getElementById("status");
  status?.setAttribute("aria-live", "polite");

  // O palco ficou debaixo do diálogo durante a leitura: agora que ele sai, a
  // imagem é medida e pintada outra vez. Sem isto, um layout que só mudou
  // enquanto o diálogo estava aberto (a barra do browser a encolher, uma fonte
  // a chegar) deixaria a fotografia em branco até alguém rodar o ecrã.
  document.dispatchEvent(new CustomEvent("handsight:welcomeClosed"));

  if (varrendoAntes) resumeScanAfterOverlay(varrendoGuardado);
  varrendoAntes = false;

  if (devolverFoco) {
    if (focoVolta && document.contains(focoVolta)) {
      focoVolta.focus({ preventScroll: true });
    } else {
      document.getElementById("pickImage")?.focus({ preventScroll: true });
    }
  }
  focoVolta = null;
  revisao = false;
}

function acaoPrincipal() {
  if (pagina === 2 && !revisao && !aceiteGuardado) {
    // A caixa só liga o botão. O aceite acontece aqui, no clique de quem
    // decidiu continuar - e a página seguinte abre logo.
    if (!aceitarCaixa?.checked) return;
    marcaAceite();
  }

  if (pagina < TOTAL_PAGES) mostraPagina(pagina + 1);
  else fecha();
}

function acaoVoltar() {
  if (pagina === 1) return;
  mostraPagina(pagina - 1);
}

function onCancel(event) {
  // Sem aceite, Esc não sai: volta uma página. Na primeira, não faz nada.
  event.preventDefault();
  if (podeFechar()) {
    fecha();
    return;
  }
  if (pagina > 1) acaoVoltar();
}

// A folha da Ajuda vive fora do dialogo, no body. Com o welcome aberto ela
// precisa de estar DENTRO do dialogo: um <dialog> modal cria o seu proprio
// contexto de empilhamento, e nada do que esta fora dele passa para a
// frente - a folha ficaria por baixo do welcome, invisivel. Ao fechar, ela
// volta ao body, que e o sitio dela na app.
const FOLHAS_AJUDA = ["p-help", "p-help-topic", "p-howto", "p-safety", "p-train"];

function moveAjuda(dentro) {
  if (!dialog) return;
  for (const id of FOLHAS_AJUDA) {
    const folha = document.getElementById(id);
    if (!folha) continue;
    const destino = dentro ? dialog : document.body;
    if (folha.parentElement !== destino) destino.append(folha);
  }
}

// A Ajuda é a lista da app: o "?" da barra do welcome abre e fecha a MESMA
// folha que o "?" da barra do app abre. A folha vive fora do #frame, que
// está inerte enquanto o aviso é lido.
function abreFechaAjuda() {
  if (isHelpActive()) {
    closeHelp();
    moveAjuda(false);
    ajudaBtn?.setAttribute("aria-expanded", "false");
    ajudaBtn?.focus();
    return;
  }
  if (cardIdiomaAberto()) fechaCardIdioma();
  // As folhas entram no diálogo antes de abrir, para o foco entrar já dentro
  // do <dialog> e não se perder com a mudança de pai.
  moveAjuda(true);
  openHelpList(ajudaBtn);
  ajudaBtn?.setAttribute("aria-expanded", "true");
}

/** Abre o welcome. `review` mostra o aviso já aceite; `focusBack` recebe o foco ao fechar. */
function onKeydown(event) {
  if (event.key !== "Escape") return;
  // Com o card do idioma aberto, o Esc fecha o card - e so o card. Quem
  // estava a ler a lista nao perde o aviso por causa de uma tecla.
  if (cardIdiomaAberto()) {
    event.preventDefault();
    event.stopPropagation();
    fechaCardIdioma();
    return;
  }
  // Com a Ajuda aberta, o Esc fecha a Ajuda - e a Ajuda e dona do Esc enquanto
  // esta aberta (o shell ja a fecha sozinho; aqui so nao deixamos o welcome
  // roubar a tecla).
  if (isHelpActive()) return;
  // O Esc e do welcome. Nao pode chegar ao documento e fechar a lista de
  // Ajuda que esta por baixo, senao o foco nao tem para onde voltar.
  event.preventDefault();
  event.stopPropagation();
  if (podeFechar()) {
    fecha();
    return;
  }
  if (pagina > 1) acaoVoltar();
}

export function openWelcome({ review = false, focusBack = null } = {}) {
  if (!dialog) return;
  revisao = !!review;
  focoVolta = focusBack;
  aceiteGuardado = welcomeSeen();

  // Numa primeira leitura, a caixa começa vazia mesmo que o navegador tenha
  // restaurado o formulário. Em revisão, ou com aceite guardado, fica marcada
  // e trancada por `mostraPagina`.
  if (!revisao && !aceiteGuardado && aceitarCaixa) {
    aceitarCaixa.checked = false;
  }

  if (!dialog.open) {
    // A leitura automática não continua por baixo do diálogo.
    varrendoGuardado = pauseScanForOverlay();
    varrendoAntes = true;

    document.getElementById("frame")?.setAttribute("inert", "");
    const status = document.getElementById("status");
    status?.setAttribute("aria-live", "off");

    dialog.showModal();

  // A folha da Ajuda entra no dialogo: fora dele ficaria por baixo.
  moveAjuda(true);
  }

  sincronizaIdioma();
  mostraPagina(review ? 2 : 1);
}

export function closeWelcome() {
  fecha();
}

export function initWelcome() {
  dialog = document.getElementById("welcome");
  body = document.getElementById("welcomeBody");
  progresso = dialog?.querySelector(".welcome-progress");
  passoEl = document.getElementById("welcomeStep");
  voltarBtn = document.getElementById("welcomeBack");
  avancarBtn = document.getElementById("welcomeNext");
  idiomaBtn = document.getElementById("welcomeLangBtn");
  idiomaCodigo = document.getElementById("welcomeLangCode");
  idiomaCard = document.getElementById("welcomeLangSheet");
  idiomaLista = document.getElementById("welcomeLangList");
  ajudaBtn = document.getElementById("welcomeHelpBtn");
  aceitarCaixa = document.getElementById("welcomeAccept");
  secaos = body ? [...body.querySelectorAll(".welcome-page")] : [];

  if (!dialog) return;

  // A barra do app é a mesma: o tema do welcome é o tema da app, e o botão
  // tem o nome e o comportamento dos do app.
  readStoredTheme();
  bindThemeButton(document.getElementById("welcomeThemeBtn"));

  voltarBtn?.addEventListener("click", acaoVoltar);
  avancarBtn?.addEventListener("click", acaoPrincipal);

  // O idioma: o quadrado abre e fecha o card; o X do card fecha sem mudar. O
  // card vive dentro do diálogo, e não é um painel do app — nada aqui passa
  // pelo shell.js.
  idiomaBtn?.addEventListener("click", () => {
    if (cardIdiomaAberto()) fechaCardIdioma();
    else abreCardIdioma();
  });
  idiomaCard?.querySelectorAll(".sheet-close").forEach((botao) => {
    botao.addEventListener("click", () => fechaCardIdioma());
  });

  // A Ajuda: a MESMA lista que o ? da barra do app abre. Os painéis vivem
  // fora do #frame precisamente para isto - o #frame está inerte enquanto o
  // aviso é lido, e um painel dentro dele não seria alcançável nem focável.
  ajudaBtn?.addEventListener("click", () => {
    abreFechaAjuda();
  });

  // A folha da Ajuda pode fechar-se sozinha: o X, o Esc, o Voltar. O shell
  // avisa, e a marca de cima sai com ela.
  document.addEventListener("handsight:sheetclosed", () => {
    if (!isHelpActive()) {
      moveAjuda(false);
      ajudaBtn?.setAttribute("aria-expanded", "false");
    }
  });

  // A caixa só muda o estado do botão. Nunca avança sozinha.
  aceitarCaixa?.addEventListener("change", atualizaBotoes);

  dialog.addEventListener("cancel", onCancel);
  dialog.addEventListener("keydown", onKeydown);

  // A região que rola muda com o tamanho da janela: uma página que cabia
  // passa a rolar, e uma que rolava pode deixar de rolar. O tabindex segue-a.
  window.addEventListener("resize", () => {
    if (dialog.open) ajustaAcessoTelaRolante();
  });

  // O idioma pode mudar pelo seletor do welcome; o evento mantém o código do
  // quadrado e os nomes dos botões na língua certa. (A lista da Ajuda é da
  // app, e ela própria refaz-se com a língua.)
  document.addEventListener("handsight:locale", () => {
    if (!dialog.open) return;
    sincronizaIdioma();
    // setLang já traduziu o DOM; os nomes escritos pelo JS (Back, Continue,
    // Enter HandSight) são refeitos aqui na língua nova.
    atualizaBotoes();
  });

  sincronizaIdioma();
  atualizaBotoes();
}