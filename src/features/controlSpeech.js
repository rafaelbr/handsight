// O QUE A APP FALA QUE O LEITOR DE TELA NÃO SABE.
//
// O leitor de tela já diz o nome do botão quando o foco chega a ele, e o
// estado de um interruptor quando muda. Repetir isso ao mesmo tempo seria
// duas vozes a dizer a mesma coisa, e a segunda a tapar a primeira.
//
// A app fala o que o leitor não sabe:
//
//   - o CONTEXTO: em que painel se está, e quando se volta à tela principal.
//     Os painéis são `role="dialog"` modais e o foco entra neles; a app diz
//     também qual é o painel, para quem usa a orientação por voz não ficar
//     só com o nome do primeiro controlo focado.
//
//   - o ESTADO REAL da app: a câmara está a ver ao vivo, o processamento ao
//     vivo está ligado. O rótulo do botão não diz isso.
//
//   - e o nome do interruptor JUNTO com o estado ("Câmara, desligada"), mas
//     sempre ATRÁS do leitor de tela: a app espera 700 ms antes de falar,
//     tempo de o leitor acabar a sua frase. Assim as duas vozes nunca se
//     atropelam - e o que a app acrescenta é o que o leitor não sabia.
//
// Tudo isto passa pelo interruptor mestre "Orientação por voz" e pelo
// interruptor próprio "Dizer estados dos controlos".

import { t, text, speechLang } from "../core/i18n.js";
import { isCameraLive, isLiveFxOn } from "../core/pipeline.js";
import { isAnySheetOpen } from "./shell.js";
import { anunciaControlo } from "./sonifier.js";

// A espera antes de falar. O leitor de tela fala logo quando o foco muda;
// 700 ms é o tempo de uma frase curta do leitor, e dá tempo de a app falar
// DEPOIS, sem lhe cair em cima.
const ESPERA_MS = 700;

// Os controlos cujo estado a app conhece. A chave é o elemento: um estado
// por controlo, para não repetir o que já foi dito.
const estadosVistos = new WeakMap();

// As frases à espera de sair. Várias podem juntar-se (a câmara desliga e o
// painel fecha ao mesmo tempo) e saem na mesma frase.
let frases = [];
let temporizador = null;

// Durante o arranque da app há mudanças de estado que não são do utilizador
// (a câmara a sincronizar, os botões a acertar o rótulo). Não se fala
// disso: o arranque é silencioso.
let arranque = Date.now();

/** O interruptor mestre e o interruptor próprio: os dois têm de estar ligados. */
function falaLigada({ saltaMestre = false, saltaEstados = false } = {}) {
  const mestre = document.getElementById("voiceGuidance");
  const proprio = document.getElementById("voiceControlStates");
  if (!mestre?.checked && !saltaMestre) return false;
  if (proprio && !proprio.checked && !saltaEstados) return false;
  return true;
}

/**
 * O nome do controlo, em português, español ou inglês.
 *
 * A ordem é: o nome explícito (`data-speech`, para os botões cujo rótulo
 * muda com o estado - "Abrir câmara" não serve, porque o nome da função é
 * "Câmara"), o `aria-label`, o rótulo visível (o do botão do menu, `.lb`, ou
 * o do interruptor, `.switch-text`) e, por último, o texto do `<label>`
 * ligado ao controlo.
 */
function nomeDoControlo(el) {
  const explicito = el.getAttribute("data-speech");
  if (explicito) return text(explicito);

  const aria = el.getAttribute("aria-label");
  if (aria) return aria.trim();

  const visivel = el.querySelector(".lb, .switch-text");
  if (visivel) return (visivel.textContent || "").replace(/\s+/g, " ").trim();

  if (el.id) {
    const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
    if (label) {
      const proprio = label.querySelector(".switch-text");
      const bruto = proprio ? proprio.textContent : label.textContent;
      const limpo = (bruto || "").replace(/\s+/g, " ").trim();
      if (limpo) return limpo;
    }
  }

  return (el.textContent || "").replace(/\s+/g, " ").trim();
}

/**
 * O estado do controlo: ligado, desligado, ou null quando o controlo não é
 * um interruptor (um botão de acção - "Imagem", o "?" - não tem
 * estado: o leitor de tela lê o rótulo, e a app não repete).
 */
function estadoDoControlo(el) {
  const pressed = el.getAttribute("aria-pressed");
  if (pressed !== null) return pressed === "true";
  const checked = el.getAttribute("aria-checked");
  if (checked !== null) return checked === "true";
  if (el.type === "checkbox") return !!el.checked;
  return null;
}

/**
 * A ACÇÃO de um botão: o que o toque faz, e não o nome do botão.
 *
 * O leitor de tela diz "Imagem" quando o foco chega ao botão; a app diz
 * "Adicionar imagem" - que é o que o toque faz, e que o leitor não sabe.
 *
 * A ação vem em `data-acao`, e é escrita e apagada pelo dono do botão.
 *
 * As setas NÃO passam por aqui: a direção que a sonda mexe é uma fala da
 * imagem, e sai na mesma frase do valor novo do ponto («Baixo. Azul.»), pela
 * fila do sonifier. Duas falas em cima uma da outra - a direção a cortar o
 * valor a meio - são duas vozes a dizer a mesma coisa ao mesmo tempo.
 */
function acaoDoControlo(el) {
  const acao = el.getAttribute("data-acao");
  return acao ? text(acao) : "";
}

/**
 * O que a app sabe e o leitor não: a câmara a ver ao vivo.
 *
 * O rótulo do botão muda com o estado ("Abrir câmara" / "Fechar câmara"),
 * mas isso não diz que a app está a receber imagens e a processá-las. É essa
 * a informação que a app acrescenta.
 */
function extraDoControlo(el) {
  if (el.id === "cameraBtn" && isCameraLive()) return t("control.extra.live");
  return "";
}

/** A frase de um interruptor: o nome, o estado, e o que a app sabe de mais. */
function fraseDoControlo(el, ligado) {
  const nome = nomeDoControlo(el);
  if (!nome) return "";
  // O género: em português e espanhol o estado concorda com o nome ("Câmera,
  // ligada", "Quadrantes, ligado"). Os controlos de nome feminino estão
  // marcados no HTML com `data-fem`.
  const feminino = el.hasAttribute("data-fem");
  const estado = ligado
    ? t(feminino ? "control.on.f" : "control.on")
    : t(feminino ? "control.off.f" : "control.off");
  const extra = extraDoControlo(el);
  const frase = `${nome}, ${estado}`;
  return extra ? `${frase}, ${extra}` : frase;
}

/**
 * Junta uma frase à lista e arma a espera.
 *
 * A frase só sai se a fala dos controlos estiver ligada - e o interruptor
 * mestre manda em tudo.
 *
 * `saltaMestre` e `saltaEstados` são as duas excepções: um interruptor que
 * acabou de ser desligado pode dizer a SUA própria desligada (é a última
 * frase antes do silêncio), e para isso tem de passar a porta que ele
 * acabou de fechar - mas só essa. O mestre continua a mandar: se a voz
 * está desligada, nem a despedida se ouve.
 */
function agendaFala(frase, { saltaMestre = false, saltaEstados = false } = {}) {
  if (!frase) return;
  if (!falaLigada({ saltaMestre, saltaEstados })) return;
  // O ponto final fica no fim da frase toda: as mensagens ja trazem o seu
  // ("Painel Configurações.") e sem tirar o ponto saiam dois pontos.
  frases.push(frase.replace(/\.+\s*$/, ""));
  if (temporizador) clearTimeout(temporizador);
  temporizador = setTimeout(() => {
    temporizador = null;
    const texto = frases.join(". ");
    frases = [];
    if (!texto) return;
    // A fala da imagem cede o lugar: um controlo que se liga ou se desliga
    // é mais importante do que a cor que estava a ser lida.
    anunciaControlo(`${texto}.`, { mesmoDesligado: saltaMestre });
  }, ESPERA_MS);
}

/**
 * Que porta é que este controlo manda?
 *
 * O mestre («Orientação por voz») manda em toda a voz. O das falas dos
 * controlos («Dizer estados dos controlos») manda só nestas frases. E os
 * botões do menu são o mesmo estado noutro sítio, por isso contam como o
 * interruptor que mandam.
 */
function portasDoControlo(el) {
  const mestre = el.id === "voiceGuidance";
  const estados = el.id === "voiceControlStates";
  return { mestre, estados };
}

/**
 * Fala o estado de um controlo, se mudou.
 *
 * O estado é guardado por controlo: a mesma mudança não é dita duas vezes,
 * mesmo que dois caminhos diferentes a vejam (o clique e o evento). O estado
 * pode vir do próprio controlo ou ser dado por quem sabe melhor - o evento
 * dos quadrantes diz o estado novo antes de o DOM o escrever.
 */
function falaEstado(el, estado = null, { forcar = false } = {}) {
  if (!el) return;
  const valor = estado === null ? estadoDoControlo(el) : estado;
  if (valor === null) return;
  const anterior = estadosVistos.get(el);
  if (!forcar && anterior === valor) return;
  estadosVistos.set(el, valor);
  // O interruptor mestre e o dos estados podem falar a SUA propria desligada
  // - é a ultima frase antes de a app se calar. Cada um salta a sua porta, e
  // só a sua: o mestre continua a mandar em tudo.
  const portas = portasDoControlo(el);
  agendaFala(fraseDoControlo(el, valor), {
    saltaMestre: !valor && portas.mestre,
    saltaEstados: !valor && portas.estados,
  });
}

/** O título de um painel, para dizer em que card se está. */
function tituloDoPainel(painel) {
  const ref = painel.getAttribute("aria-labelledby");
  if (ref) {
    const alvo = document.getElementById(ref);
    if (alvo) {
      const texto = (alvo.textContent || "").replace(/\s+/g, " ").trim();
      if (texto) return texto;
    }
  }
  const titulo = painel.querySelector(".sheet-title");
  if (titulo) {
    const span = titulo.querySelector("span") || titulo;
    const texto = (span.textContent || "").replace(/\s+/g, " ").trim();
    if (texto) return texto;
  }
  return "";
}

export function initControlSpeech() {
  arranque = Date.now();

  // O clique é o caminho normal. O estado do controlo já mudou quando o
  // evento chega aqui (o clique da interface é tratado antes, no próprio
  // botão), por isso o que se lê é o estado novo.
  //
  // A câmara fica de fora: ela abre (e fecha) DEPOIS do clique, e o estado
  // real - a ver ao vivo - só se sabe quando a câmara já está de pé. Quem
  // fala dela é o evento da câmara.
  document.addEventListener("click", (event) => {
    const alvo = event.target?.closest?.(
      "button, [role='switch'], input[type='checkbox']",
    );
    if (!alvo) return;
    if (alvo.id === "cameraBtn") return;
    // A leitura automática fala por si (o arranque, as voltas e o fim), pela
    // mesma voz das classes: repetir aqui o estado do interruptor seria uma
    // segunda frase a cortá-las.
    if (alvo.id === "autoScan" || alvo.dataset?.toggle === "read") return;
    // O estado lê-se DEPOIS do clique: os botões do controle remoto só trocam
    // o aria-checked no ouvinte do shell, que corre depois deste. Ler aqui o
    // estado diria o valor antigo ("Leitura, desligada" ao ligar).
    setTimeout(() => {
      // Um botão de ACÇÃO não tem estado: o leitor de tela lê o nome, e a app
      // diz o que o toque faz. Um interruptor tem estado: é esse o que a app
      // acrescenta ao que o leitor já disse.
      if (estadoDoControlo(alvo) === null) {
        const acao = acaoDoControlo(alvo);
        if (acao) agendaFala(acao);
        return;
      }
      falaEstado(alvo);
    }, 0);
  });

  // O painel que se abre. O foco entra no painel; a app diz o título do
  // painel para quem usa a orientação por voz.
  document.addEventListener("handsight:sheetopen", (event) => {
    const painel = event.detail?.sheet;
    if (!painel) return;
    const titulo = tituloDoPainel(painel);
    if (!titulo) return;
    agendaFala(t("control.panel", { name: titulo }));
  });

  // O painel que fecha: se não ficou nenhum aberto, voltou-se à tela
  // principal. O leitor de tela anuncia o elemento que recebe o foco, mas
  // não diz que se saiu do painel.
  //
  // A espera de um instante é importante: a app fecha um painel para abrir
  // outro (as Configurações são dois níveis), e sem a espera diria "tela
  // principal" e logo a seguir o nome do painel novo.
  document.addEventListener("handsight:sheetclosed", () => {
    setTimeout(() => {
      if (isAnySheetOpen()) return;
      agendaFala(t("control.main"));
    }, 0);
  });

  // O modo quadrantes: muda com o clique (e o clique já fala), mas também
  // quando uma imagem nova o desliga sozinho.
  document.addEventListener("handsight:quadmode", (event) => {
    if (Date.now() - arranque < 1500) return;
    const botao = document.getElementById("quadMode");
    if (!botao) return;
    falaEstado(botao, !!event.detail?.on);
  });

  // A câmara: o botão fala com o clique, mas o estado real (a ver ao vivo)
  // só se sabe aqui.
  document.addEventListener("handsight:camera", (event) => {
    if (Date.now() - arranque < 1500) return;
    const botao = document.getElementById("cameraBtn");
    if (!botao) return;
    falaEstado(botao, !!event.detail?.on);
  });
}
