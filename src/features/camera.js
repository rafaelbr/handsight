// A camera como fonte de imagem.
//
// Um botao, duas accoes. A primeira vez, a camera liga JA A PROCESSAR: o
// video aparece no palco e o ciclo ao vivo corre a cada quadro - o mesmo
// que uma fotografia, mas sem parar. A segunda vez, a camera fecha e fica
// com a imagem: o quadro que estava no ecra e capturado e segue o processo
// de sempre, do principio - filtro, segmentacao, leitura.
//
// Nao ha "camera normal" e "camera ao vivo": a camera e sempre ao vivo, e o
// fecho e o momento de ficar com a imagem. Quem usava a seta esquerda para
// ligar o processamento ja nao precisa de a tocar.
//
// A imagem capturada entra pela mesma porta que todas as outras
// (drawImageToCanvas), por isso a quantizacao, a segmentacao, os quadrantes
// e a voz passam a medir a fotografia e nao o video.
//
// Com a camera aberta nao ha modo quadrante: a foto ampliada nao e o video, e
// escolher blocos de um quadro que muda a cada instante nao leva a nada. O
// modo sai ao abrir a camera e volta ao fechar. A SETA ESQUERDA do controle,
// que nos quadrantes move o bloco, passa a poder PARAR e VOLTAR a ligar o
// processamento ao vivo - para quem quiser ver a camera crua.
//
// A camera e desligada quando outra imagem entra no palco, e quando a janela
// perde o foco: uma camera que fica aberta aolingada nao e boa maniera.
//
// A camera simulada (cameraSim.js) NAO entra no caminho do usuario. Sem
// webcam, sem permissao ou com o aparelho ocupado, o app AVISA no estado: a
// falha e escrita na regiao viva e some sozinha depois de alguns segundos. A
// simulacao so existe em desenvolvimento, com ?cam=sim na URL, para
// ensaiar o caminho sem dispositivo: a etiqueta diz SIM e a mensagem de estado
// explica que o que entra e um desenho.

import {
  drawImageToCanvas,
  setLiveVideo,
  isCameraLive,
  isLiveFxOn,
  setLiveFx,
  liveFxInfo,
  showStatus,
  getLastImage,
  getBaseImageData,
} from "../core/pipeline.js";
import { t, text, speechLang } from "../core/i18n.js";
import { speak, speechSupported } from "../core/speech.js";
import { frame } from "../core/frame.js";
// A simulação saiu do caminho do usuário. Ela só existe em desenvolvimento,
// quando a URL pede ?cam=sim, e é importada dinamicamente aí dentro — assim o
// build de produção não carrega o desenho simulado nem o oferece como resposta
// a uma webcam em falta.
import {
  reSegmentarFrameAtual,
  limparMascara,
  deslocarMascara,
  deslocamentoMascara,
  pontoNaMascara,
} from "./deeplab.js";
import { isQuadrantMode, setQuadrantMode } from "./grid.js";
import { clearNoteUI } from "./sonifier.js";
import { suspendScanForLive, resumeScanForLive } from "./scan.js";
import { contar, medir } from "../core/perf.js";
import {
  measureSharpness,
  measureSharpnessData,
  isSharpEnough,
} from "../core/sharpness.js";

let stream = null;
let video = null;
// A simulação, só em desenvolvimento. O caminho do usuário é o getUserMedia:
// sem webcam, sem permissão ou com o aparelho ocupado, o app AVISA — não finge
// que tem uma câmera.
let sim = null;
// A câmera está a arrancar? Enquanto o navegador pede permissão, o botão fica
// ocupado: um segundo toque não deve abrir outro pedido por cima do primeiro.
let abrindo = false;
// A camera que esta aberta e de mentira? A etiqueta do palco diz SIM em vez
// de LIVE, e a mensagem de estado di-lo com todas as letras.
let eSimulacao = false;

// ---- A nitidez da captura ----
//
// A foto e o pedido de mascara ao vivo passam pela mesma pergunta: o quadro
// esta nitido? A medida e a de sharpness.js. Ate 5 capturas no total; para na
// primeira nitida e, se nenhuma chegar ao limiar, fica com a de maior nota.
const MAX_CAPTURAS = 5;
// Na foto, a camera ainda esta aberta e o autofoco precisa de tempo entre
// tentativas. No ao vivo, os candidatos sao os quadros novos do proprio
// video, que chegam sozinhos (~33 ms a 30 q/s); o limite de espera e so para
// o caso de o video parar.
const INTERVALO_RECAPTURA_MS = 200;
const ESPERA_QUADRO_AO_VIVO_MS = 600;

// Captura de foto em curso.
let capturando = false;
let capturaTimer = 0;
let capturaTentativas = 0;
let melhorFoto = null;
let melhorNota = -1;

// Coleta do quadro para um pedido de mascara ao vivo.
let coletaAtiva = false;
let coletaTimer = 0;
let coletaTentativas = 0;
let coletaMelhor = null;
let coletaMelhorNota = -1;

// O aviso da câmera: uma linha de estado, e nada mais.
//
// Antes era um cartão com um X para fechar, que aparecia do nada por cima do
// palco. Quem não vê a tela nunca o fechava - e o cartão a interromper era
// pior do que o aviso. Agora o motivo da falha é escrito no estado (a região
// viva que o leitor de tela lê) e some sozinho depois de alguns segundos.
const AVISO_MS = 8000;

function avisaCamera(chave) {
  const frase = t(chave);
  showStatus(frase, AVISO_MS);
  // O aviso também sai pela voz da app: quem não vê a tela precisa de ouvir
  // por que a câmera não abriu (sem câmera, permissão negada, aparelho
  // ocupado). Respeita o interruptor mestre da voz, como as outras falas.
  if (speechSupported() && document.getElementById("voiceGuidance")?.checked) {
    speak(frase, { lang: speechLang() });
  }
}

// A bolinha da máscara: o que o acompanhamento está a fazer. Vermelha quando
// uma máscara NOVA é pedida, verde quando a máscara se desloca sozinha. Os
// dois parecem movimento no ecrã, e sem esta bolinha não há maneira de os
// distinguir — é diagnóstico, para quem vê o ecrã.
let maskDot = null;
let maskDotTimer = 0;

function piscaMascara(tipo) {
  if (!maskDot) return;
  maskDot.classList.remove("is-novo", "is-deslocou");
  // Forçar o reflow, para a transição voltar a correr de seguida.
  void maskDot.offsetWidth;
  maskDot.classList.add(tipo === "nova" ? "is-novo" : "is-deslocou");
  clearTimeout(maskDotTimer);
  maskDotTimer = setTimeout(() => {
    maskDot.classList.remove("is-novo", "is-deslocou");
  }, 260);
}

// O elemento que traz o video. Fica na pagina mas fora da vista: alguns
// navegadores recusam tocar um video que nao esteja no documento.
// ---- A lanterna ----
//
// A lanterna do aparelho e uma ajuda e uma bateria: ligada a noite, deixa a
// cena mais clara (e uma cena mais clara e mais facil de ler), mas gasta.
//
// O Chrome no Android expoe a lanterna como uma capacidade da pista de
// video - `pista.getCapabilities().torch` - e e o browser que acende e
// apaga, com `applyConstraints`.
//
// Tres estados, porque "desligada" e "ligada" nao chegam: o automatico e o
// que resolve o problema sem o utilizador ter de estar a ver o ecra. E a
// app mede a luz da cena para decidir.
//
// O automatico tem histerese e um tempo minimo com a luz acesa, para nao
// oscilar: com a lanterna acesa a propria luz sobe o brilho medido, e sem
// essa folga a luz acendia e apagava sem parar.
const ESCURO = 45; // de 255: abaixo disto a cena esta escura
const CLARO = 120; // de 255: acima disto ja ha luz de sobra
const AMOSTRAS_ESCURAS = 2; // medicoes seguidas para acender
const AMOSTRAS_CLARAS = 4; // medicoes seguidas para apagar
const INTERVALO_VIGIA_MS = 600;
const MINUTO_LANTERNA_MS = 10000; // tempo minimo ligada, no automatico

let modoLanterna = "auto";
let lanternaLigada = false;
let vigiaLanterna = 0;
let amostrasEscuras = 0;
let amostrasClaras = 0;
let lanternaLigadaEm = 0;
let canvasBrilho = null;

// ---- A leitura automatica, com a camera ----
//
// A varredura de LINHAS percorre a imagem INTEIRA, e no ao vivo so a regiao
// central e processada: por isso a leitura automatica e desligada quando a
// camera abre, nesse modo. O modo COLUNA e diferente: as sondas descem uma
// faixa estreita, e essa faixa pode ser processada - por isso, no modo
// coluna, a leitura continua, a ler a frame viva.
//
// O estado de antes fica registado, para a foto que fica no palco ao fechar
// voltar a ter a varredura que tinha - a foto e a imagem inteira, e a varredura
// dela e outra vez possivel.
let autoScanAntesDaCamera = false;

// O modo coluna da leitura automática. E o mesmo interruptor do painel da
// leitura - e a condição que decide se a leitura continua ao vivo.
function modoColuna() {
  return !!document.getElementById("scanColumn")?.checked;
}

function guardaEstadoVarredura() {
  const varredura = document.getElementById("autoScan");
  autoScanAntesDaCamera = Boolean(varredura?.checked);
  if (!varredura?.checked) return;
  // No modo coluna, a leitura continua ao vivo: as sondas descem a faixa, e
  // so a faixa e processada. No modo linha, a varredura precisa da imagem
  // inteira - por isso sai, e volta quando a camera fechar e a foto ficar no
  // palco.
  if (modoColuna()) return;
  varredura.checked = false;
  varredura.dispatchEvent(new Event("change", { bubbles: true }));
}

function restauraVarredura() {
  if (!autoScanAntesDaCamera) return;
  autoScanAntesDaCamera = false;
  const varredura = document.getElementById("autoScan");
  if (!varredura || varredura.checked) return;
  varredura.checked = true;
  varredura.dispatchEvent(new Event("change", { bubbles: true }));
}

function pistaDaCamera() {
  const pistas = stream?.getVideoTracks?.() || [];
  return pistas[0] || null;
}

// O aparelho tem lanterna? Nem todos os telefones tem, e o computador nunca
// tem - no PC a camera e uma webcam. O Chrome expoe `torch: true` quando a
// camera tem lanterna; alguns aparelhos expoem a chave com o valor a false,
// e para esses nao ha lanterna.
function temLanterna() {
  const pista = pistaDaCamera();
  if (!pista) return false;
  const caps = pista.getCapabilities?.() || {};
  return caps.torch === true;
}

async function acendeLanterna(ligar) {
  const pista = pistaDaCamera();
  if (!pista || !temLanterna()) return false;
  if (ligar === lanternaLigada) return true;
  try {
    await pista.applyConstraints({ advanced: [{ torch: ligar }] });
    lanternaLigada = ligar;
    return true;
  } catch {
    // O browser recusou: a lanterna esta ocupada, ou o driver nao deixa.
    return false;
  }
}

// O brilho medio da cena, de 0 a 255. O quadro e reduzido para 32x24 antes
// de ser lido: sao 768 pixeles, e a conta e de um instante.
function brilhoDaCena() {
  const v = video;
  if (!v || !v.videoWidth || !v.videoHeight) return null;
  if (!canvasBrilho) {
    canvasBrilho = document.createElement("canvas");
    canvasBrilho.width = 32;
    canvasBrilho.height = 24;
  }
  const ctx = canvasBrilho.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  try {
    ctx.drawImage(v, 0, 0, canvasBrilho.width, canvasBrilho.height);
    const dados = ctx.getImageData(0, 0, canvasBrilho.width, canvasBrilho.height).data;
    let soma = 0;
    for (let i = 0; i < dados.length; i += 4) {
      soma += 0.2126 * dados[i] + 0.7152 * dados[i + 1] + 0.0722 * dados[i + 2];
    }
    return soma / (dados.length / 4);
  } catch {
    // O video ainda nao tem pixels (ou o browser nao deixa ler): sem medida.
    return null;
  }
}

// O que se diz quando o estado da lanterna muda. Quem nao ve a tela precisa
// de saber que a luz acendeu - e porquê.
function dizEstadoLanterna(frase) {
  if (!frase) return;
  showStatus(frase, 2600);
  if (speechSupported() && document.getElementById("voiceGuidance")?.checked) {
    speak(frase, { lang: speechLang() });
  }
}

function estadoLanterna() {
  if (modoLanterna === "on") return t("torch.stateOn");
  if (modoLanterna === "off") return t("torch.stateOff");
  return t("torch.stateAuto");
}

// O botao da lanterna: so aparece com a camera aberta, e o seu nome diz
// sempre o estado actual.
function marcaBotaoLanterna() {
  const botao = document.getElementById("torchBtn");
  if (!botao) return;
  const visivel = Boolean(stream);
  botao.hidden = !visivel;
  // A classe da luz e limpa mesmo com o botao escondido: senão fica a marca
  // de "acesa" de uma luz que ja se apagou, e a proxima abertura mostra-a
  // errada.
  botao.classList.toggle("is-on", lanternaLigada);
  // O palco sabe que a lanterna esta la: as etiquetas que moravam nesse
  // canto (a cor da imagem, o nome, a marca da varredura) descem para nao
  // ficarem por baixo do botao.
  const palco = botao.closest(".canvas-stage");
  if (palco) palco.classList.toggle("tem-lanterna", visivel);
  if (!visivel) return;
  const suporta = temLanterna();
  botao.setAttribute(
    "aria-label",
    suporta ? t("torch.label", { estado: estadoLanterna() }) : t("torch.unsupported"),
  );
}

// A vigia da luz: e ela que decide, no automatico, quando acender.
function vigiaLuz() {
  if (!stream) return;

  if (modoLanterna === "off") {
    if (lanternaLigada) acendeLanterna(false);
    return;
  }
  if (modoLanterna === "on") {
    if (!lanternaLigada) acendeLanterna(true);
    return;
  }

  const brilho = brilhoDaCena();
  if (brilho === null) return;

  if (!lanternaLigada) {
    amostrasClaras = 0;
    if (brilho < ESCURO) {
      amostrasEscuras += 1;
      if (amostrasEscuras >= AMOSTRAS_ESCURAS) {
        amostrasEscuras = 0;
        acendeLanterna(true).then((ok) => {
          if (!ok) return;
          lanternaLigadaEm = Date.now();
          marcaBotaoLanterna();
          dizEstadoLanterna(t("torch.dark"));
        });
      }
    } else {
      amostrasEscuras = 0;
    }
    return;
  }

  // Ja esta acesa. So se apaga com luz de sobra E depois de algum tempo
  // ligada: a propria lanterna sobe o brilho medido, e sem esta folga a luz
  // piscava sem parar.
  amostrasEscuras = 0;
  if (Date.now() - lanternaLigadaEm < MINUTO_LANTERNA_MS) return;
  if (brilho > CLARO) {
    amostrasClaras += 1;
    if (amostrasClaras >= AMOSTRAS_CLARAS) {
      amostrasClaras = 0;
      acendeLanterna(false).then((ok) => {
        if (!ok) return;
        marcaBotaoLanterna();
        dizEstadoLanterna(t("torch.light"));
      });
    }
  } else {
    amostrasClaras = 0;
  }
}

function iniciaVigiaLanterna() {
  paraVigiaLanterna();
  vigiaLanterna = setInterval(vigiaLuz, INTERVALO_VIGIA_MS);
}

function paraVigiaLanterna() {
  if (!vigiaLanterna) return;
  clearInterval(vigiaLanterna);
  vigiaLanterna = 0;
}

// O toque no botao: automatico -> sempre acesa -> desligada -> automatico.
function alternaLanterna() {
  if (!stream) return;
  if (!temLanterna()) {
    dizEstadoLanterna(t("torch.unsupported"));
    return;
  }
  const ordem = ["auto", "on", "off"];
  const seguinte = ordem[(ordem.indexOf(modoLanterna) + 1) % ordem.length];
  modoLanterna = seguinte;
  amostrasEscuras = 0;
  amostrasClaras = 0;

  if (modoLanterna === "off") {
    acendeLanterna(false).then(() => {
      marcaBotaoLanterna();
      dizEstadoLanterna(t("torch.label", { estado: estadoLanterna() }));
    });
    return;
  }
  if (modoLanterna === "on") {
    acendeLanterna(true).then((ok) => {
      lanternaLigadaEm = Date.now();
      marcaBotaoLanterna();
      dizEstadoLanterna(ok ? t("torch.label", { estado: estadoLanterna() }) : t("torch.unsupported"));
    });
    return;
  }
  // Automatico: a vigia decide a partir de agora.
  marcaBotaoLanterna();
  dizEstadoLanterna(t("torch.label", { estado: estadoLanterna() }));
}

// O BOTÃO IMAGEM e o BOTÃO CÂMERA. A lanterna entra aqui, com a camera: e a
// camera que tem a lanterna.
function oVideo() {
  if (video) return video;
  video = document.createElement("video");
  video.playsInline = true;
  video.muted = true;
  video.autoplay = true;
  video.className = "camera-feed";
  document.body.appendChild(video);
  return video;
}

// O botao acende e a etiqueta LIVE aparece: quem ve o ecra sabe, sem
// precisar de ver o video, que a camera esta aberta.
function marcaBotao(ligada, simulada = false) {
  const botao = document.getElementById("cameraBtn");
  if (botao) {
    botao.setAttribute("aria-pressed", String(ligada));
    // O rótulo muda com a ação do próximo toque: abrir ou capturar. Sem isso
    // o botão só diz "Câmera" e não diz o que vai acontecer.
    const rotulo = ligada ? text("Capture image") : text("Open camera");
    botao.setAttribute("aria-label", rotulo);
    botao.title = rotulo;
    botao.classList.toggle("is-on", ligada);
  }

  // Os controles mudam de funcao com a camera: a seta esquerda passa a ser o
  // processamento ao vivo, e as outras tres deixam de mover blocos. Quem
  // desenha os controles precisa de saber que a camera entrou ou saiu.
  document.dispatchEvent(new CustomEvent("handsight:camera", { detail: { on: ligada } }));

  const etiqueta = document.getElementById("cameraLive");
  if (!etiqueta) return;
  etiqueta.hidden = !ligada;
  if (!ligada) {
    etiqueta.classList.remove("is-sim");
    return;
  }
  etiqueta.classList.toggle("is-sim", simulada);

  // Com o processamento ao vivo, a etiqueta carrega a cadencia medida:
  // e o numero que diz se a maquina da conta do recado neste aparelho.
  if (isLiveFxOn()) {
    etiquetaCadencia();
    return;
  }
  // Numa camera de mentira diz-se SIM: quem nao ve o ecra tem de saber,
  // pelo texto e pela mensagem de estado, que o que entra e um desenho.
  etiqueta.textContent = simulada ? t("camera.simLabel") : t("camera.liveLabel");
}

// SO o texto da etiqueta: actualizar este a cada quadro Ǹ barato, e a
// cadencia assenta nos primeiros segundos - um numero escrito no arranque
// diria 60 quadros por segundo quando a realidade vem a ser cinco.
function etiquetaCadencia() {
  const etiqueta = document.getElementById("cameraLive");
  if (!etiqueta || etiqueta.hidden || !isLiveFxOn()) return;
  const { fps, largura, altura } = liveFxInfo();
  etiqueta.textContent = t("camera.liveFx.label", { fps, w: largura, h: altura });
}

// ---- O deslocamento e o giro da máscara ----
//
// A máscara descreve UMA imagem: a que o motor segmentou. Quando a câmara
// anda, essa imagem anda com ela — e a máscara tem de andar atrás, senão
// continua a descrever o que a câmara via há meio segundo.
//
// A medição é local e em duas fases: primeiro uma busca larga (±8 px, de 4
// em 4) e depois uma fina (±3 px, de 1 em 1) em volta do melhor. A busca é
// CENTRADA no deslocamento que a máscara já tem, porque o que se procura é o
// deslocamento TOTAL desde a imagem da máscara — e esse total muda de poucos
// pixéis entre dois quadros.
//
// O passo de 8 px do rastro antigo era o defeito: uma panagem de 3 px por
// quadro caía entre dois passos, a melhoria ficava a zero, a cena parecia ter
// mudado — e a máscara era pedida de novo em vez de ser deslocada. Ao pixel,
// a panagem vê-se e a máscara acompanha.
//
// E o GIRO: a câmara também roda, e a máscara tem de rodar com a imagem. O
// ângulo é procurado à parte (um vaivem de 6° dá 0,06° por quadro — muda
// devagar), e a busca do deslocamento usa a grelha já rodada.
//
// E a ESCALA: a câmara também se aproxima e afasta — a pé, a andar para a
// frente, e com o zoom. A cena cresce em torno do centro, e a máscara tem de
// crescer com ela; sem isto, a máscara ficava sempre do tamanho da imagem
// antiga e as fronteiras das classes afastavam-se do que se via. A escala é
// procurada como o giro, à volta do valor que já se sabe (muda devagar entre
// dois quadros), primeiro larga e depois fina, com interpolação.
//
// Três coisas saem da busca:
//   - o DESLOCAMENTO, o ÂNGULO e a ESCALA, que é onde e como a máscara é
//     desenhada;
//   - o ERRO DO CENTRO, que diz se a máscara ainda descreve o que se vê.
//
// As amostras fora do quadro não contam: a máscara pode sair do quadro a
// medida que a câmara anda, e isso não é um erro — é a borda da imagem.

// A grelha de comparação: 80×45 sobre 640×360 dá 8 px entre amostras. A
// resolução da BUSCA é outra coisa — a fase fina vai de 1 em 1.
const GRELHA_LARGURA = 80;
const GRELHA_ALTURA = 45;
const GRELHA_N = GRELHA_LARGURA * GRELHA_ALTURA;

// A posição de cada amostra: as colunas (a coordenada x) e as linhas (a
// coordenada y da primeira amostra da linha). A grelha é regular, por isso
// as colunas válidas num dado deslocamento são sempre um intervalo — e o
// teste de fora do quadro faz-se uma vez, não uma vez por amostra.
const GRELHA_X = new Int32Array(GRELHA_LARGURA);
const GRELHA_Y = new Int32Array(GRELHA_ALTURA);

// A mesma grelha, achatada: a posição de cada amostra. E a versão rodada,
// que é onde a amostra da âncora se vê no quadro quando a imagem rodou.
const GX = new Int32Array(GRELHA_N);
const GY = new Int32Array(GRELHA_N);
const RX = new Int32Array(GRELHA_N);
const RY = new Int32Array(GRELHA_N);
// O endereço da amostra no quadro, já multiplicado: na busca girada, o
// endereço do pixel é uma soma e não uma multiplicação.
const BASE = new Int32Array(GRELHA_N);

// O centro: a metade central da imagem, em cada eixo. Também é um
// rectângulo da grelha, por isso o erro do centro não precisa de teste por
// amostra. E o ponto em torno do qual a imagem roda.
let centroCol0 = 0;
let centroCol1 = 0;
let centroLin0 = 0;
let centroLin1 = 0;
let centroX = 0;
let centroY = 0;

// A busca larga: cobre o que a câmara pode andar entre dois quadros (a
// simulação anda 3 px por quadro) e dá o ponto de partida da fina.
const BUSCA_LARGA_PASSO = 4;
const BUSCA_LARGA_ALCANCE = 8;
// A busca fina: o resto, ao pixel.
const BUSCA_FINA_PASSO = 1;
const BUSCA_FINA_ALCANCE = 3;

// O giro: a procura do ângulo. Larga (±3°, de 1 em 1, sem interpolação) e
// fina (±1,25°, de 0,25 em 0,25, com interpolação).
const GIRO_LARGO_PASSO = 1;
const GIRO_LARGO_ALCANCE = 3;
const GIRO_FINO_PASSO = 0.25;
const GIRO_FINO_ALCANCE = 1.25;

// A escala: a procura do zoom. A larga cobre ±6%, de 1,5 em 1,5 (a câmara a
// andar para a frente muda pouco de um quadro para o outro); a fina desce a
// 0,15%, que a 400 px do centro vale 0,6 px de desvio na fronteira. A leitura
// da fina é interpolada, senão o erro em função da escala era um degrau de um
// pixel e não acertava o décimo de por cento.
const ESCALA_LARGA_PASSO = 0.015;
const ESCALA_LARGA_PASSOS = 4;
const ESCALA_FINA_PASSO = 0.0015;
const ESCALA_FINA_PASSOS = 10;

// A escala só é aceite quando muda mais do que o passo fino: abaixo disso, o
// que se mede é ruído do sensor, e corrigi-lo a cada quadro fazia a máscara
// tremer em vez de seguir a câmara.

// A máscara esticada demais: acima de 1,3× (ou abaixo de 1/1,3) desde a
// âncora, a máscara já está a cobrir uma imagem que o motor não segmentou.
// Aí pede-se uma nova, desenhada à escala de agora, em vez de continuar a
// esticar a antiga indefinidamente — e antes que a sobreposição com a imagem
// de referência fique pequena demais para a escala ser medida com rigor.
const ESCALA_NOVA_MAX = 1.3;
const ESCALA_NOVA_MIN = 1 / ESCALA_NOVA_MAX;

// A MARGEM DA SONDA: quantos pixéis de frame o centro da sonda pode ficar
// longe da borda da máscara antes de se pedir uma máscara nova.
//
// SEM MARGEM (0): o pedido sai no instante em que a sonda sai da máscara.
// É a regra simples — uma condição só, geométrica — e o que fica é o
// obvious: entre a sonda sair e a máscara nova chegar (uns 300 ms, o tempo
// do motor) não há classe para ler no centro. A voz fica em silêncio (não
// repete a classe) e a cor continua, porque vem do frame.
//
// Com margem (30), o pedido sai 30 px antes de a sonda sair e essa janela
// desaparece — ao preço de ~20% mais pedidos numa panagem contínua.
const MARGEM_SONDA = 0;

// O pedido de uma máscara NOVA. Durante o ensaio do deslocamento esteve
// desligado — o que se media era a máscara a seguir a câmara, e uma
// máscara nova a meio mudaria a âncora por baixo dos pés. O ensaio está
// feito; a regra nova (a sonda dentro da máscara e a escala entre 1/1,3 e
// 1,3) só existe com o pedido ligado. Para voltar ao modo de isolamento:
// false.
const PEDIR_MASCARA_NOVA = true;

// O cinzento do quadro actual, em Uint8: a busca fina vai ao pixel, e
// converter o ImageData dentro de cada comparação custaria mais do que a
// busca toda. Um byte por pixel e não quatro — a grelha toda cabe na cache
// e a busca passa a ser memória, não aritmética.
let cinzento = new Uint8Array(0);
let cinzentoLargura = 0;
let cinzentoAltura = 0;

// A âncora: a imagem com que a máscara é comparada e o transformo dela desde
// o quadro actual (deslocamento, giro e escala). A âncora é a imagem da
// máscara que está no ecrã — mas, enquanto um pedido está em curso, é a imagem
// do PEDIDO, que é mais nova e por isso melhor para a busca. A LIGAÇÃO entre
// as duas é o transformo que o pedido introduziu, e só muda quando uma das
// duas muda.
let ancora = null;
let ancoraLargura = 0;
let ancoraAltura = 0;
let deslocX = 0;
let deslocY = 0;
// O giro total desde a âncora, em graus, no sentido dos ponteiros do
// relógio (o mesmo sentido do `rotate` do CSS).
let angulo = 0;
// A escala total desde a âncora: 1 é a imagem que a máscara descreve; 1,2 é
// uma cena 20% maior (câmara mais perto, ou zoom).
let escala = 1;
let ligacaoX = 0;
let ligacaoY = 0;
let ligacaoAngulo = 0;
let ligacaoEscala = 1;
// Os números da última busca: o erro de encaixe e o erro do centro. Serve
// para se ver o que a máscara está a fazer sem ter de adivinhar.
let ultimoErro = 0;
let ultimoCentro = 0;
// A folga da sonda: quantos pixéis de frame faltam para a sonda sair da
// máscara. E o motivo da última máscara nova pedida — "sonda" (a sonda está a
// sair) ou "escala" (a máscara cresceu além de 1,3×, ou encolheu abaixo de
// 1/1,3, desde a âncora).
let ultimoFolga = 0;
let ultimoMotivo = "";
let contadorPedidos = 0;

function preparaGrelha(w, h) {
  const sw = w / GRELHA_LARGURA;
  const sh = h / GRELHA_ALTURA;
  for (let i = 0; i < GRELHA_LARGURA; i += 1) {
    GRELHA_X[i] = Math.floor(i * sw);
  }
  for (let j = 0; j < GRELHA_ALTURA; j += 1) {
    GRELHA_Y[j] = Math.floor(j * sh);
  }
  for (let j = 0; j < GRELHA_ALTURA; j += 1) {
    for (let i = 0; i < GRELHA_LARGURA; i += 1) {
      const k = j * GRELHA_LARGURA + i;
      GX[k] = GRELHA_X[i];
      GY[k] = GRELHA_Y[j];
    }
  }
  // O centro: as colunas e as linhas do meio.
  centroCol0 = Math.max(0, Math.min(GRELHA_LARGURA, Math.ceil((w * 0.25) / sw)));
  centroCol1 = Math.max(0, Math.min(GRELHA_LARGURA, Math.ceil((w * 0.75) / sw)));
  centroLin0 = Math.max(0, Math.min(GRELHA_ALTURA, Math.ceil((h * 0.25) / sh)));
  centroLin1 = Math.max(0, Math.min(GRELHA_ALTURA, Math.ceil((h * 0.75) / sh)));
  // O ponto em torno do qual a imagem roda: o meio do quadro.
  centroX = w / 2;
  centroY = h / 2;
}

// O cinzento do quadro, na resolucao toda: a busca fina precisa dos pixels
// um a um.
function preparaCinzento(dados) {
  const w = dados.width;
  const h = dados.height;
  if (cinzentoLargura !== w || cinzentoAltura !== h) {
    cinzento = new Uint8Array(w * h);
    cinzentoLargura = w;
    cinzentoAltura = h;
  }
  const d = dados.data;
  // Luma em inteiros: 77 + 150 + 29 = 256, e a aritmética inteira é mais
  // rápida que a de ponto flutuante num passe inteiro sobre a imagem.
  for (let i = 0, k = 0; i < cinzento.length; i += 1, k += 4) {
    cinzento[i] = (d[k] * 77 + d[k + 1] * 150 + d[k + 2] * 29) >> 8;
  }
}

// A grelha de uma imagem: as amostras que a comparação usa.
function grelhaDe(dados) {
  const v = new Uint8Array(GRELHA_N);
  const w = dados.width;
  for (let k = 0; k < GRELHA_N; k += 1) {
    const i = k % GRELHA_LARGURA;
    const j = (k / GRELHA_LARGURA) | 0;
    const p = (GRELHA_Y[j] * w + GRELHA_X[i]) * 4;
    v[k] = (dados.data[p] * 77 + dados.data[p + 1] * 150 + dados.data[p + 2] * 29) >> 8;
  }
  return v;
}

// Onde fica cada amostra quando a imagem rodou de `theta` graus em torno do
// centro do quadro e cresceu de `zoom`. A grade transformada é o que a busca
// do deslocamento usa: o conteúdo da âncora procura-se no sítio onde ele
// está, e não onde estava.
function preparaGiro(theta, zoom = 1) {
  const W = cinzentoLargura;
  if (!theta && zoom === 1) {
    RX.set(GX);
    RY.set(GY);
    for (let k = 0; k < GRELHA_N; k += 1) BASE[k] = GY[k] * W + GX[k];
    return;
  }
  const rad = (theta * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  for (let k = 0; k < GRELHA_N; k += 1) {
    const px = (GX[k] - centroX) * zoom;
    const py = (GY[k] - centroY) * zoom;
    const x = Math.round(centroX + px * c - py * s);
    const y = Math.round(centroY + px * s + py * c);
    RX[k] = x;
    RY[k] = y;
    BASE[k] = y * W + x;
  }
}

/**
 * O erro entre a âncora e o quadro actual, com a âncora deslocada de
 * (dx, dy). As amostras fora do quadro não contam.
 *
 * Quando a imagem não rodou NEM mudou de escala, as amostras da grelha
 * continuam alinhadas com as colunas do quadro — e então o teste de fora do
 * quadro faz-se uma vez por linha, e não uma vez por amostra. É a via rápida,
 * e é a que se usa sempre que a câmara não rodou nem se aproximou.
 */
function erroAncoragem(ref, dx, dy) {
  const W = cinzentoLargura;
  const H = cinzentoAltura;
  if (!angulo && escala === 1) {
    let i0 = 0;
    let i1 = GRELHA_LARGURA;
    while (i0 < i1 && GRELHA_X[i0] + dx < 0) i0 += 1;
    while (i1 > i0 && GRELHA_X[i1 - 1] + dx >= W) i1 -= 1;
    let soma = 0;
    let n = 0;
    for (let j = 0; j < GRELHA_ALTURA; j += 1) {
      const y = GRELHA_Y[j] + dy;
      if (y < 0 || y >= H) continue;
      const base = j * GRELHA_LARGURA;
      const linha = y * W + dx;
      for (let i = i0; i < i1; i += 1) {
        soma += Math.abs(ref[base + i] - cinzento[linha + GRELHA_X[i]]);
        n += 1;
      }
    }
    return n ? soma / n : Number.POSITIVE_INFINITY;
  }
  // Com a grade rodada, as amostras já não caem em colunas: cada uma tem o
  // seu sítio, e o teste é por amostra.
  let soma = 0;
  let n = 0;
  const offset = dy * W + dx;
  for (let k = 0; k < GRELHA_N; k += 1) {
    const x = RX[k] + dx;
    const y = RY[k] + dy;
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    soma += Math.abs(ref[k] - cinzento[BASE[k] + offset]);
    n += 1;
  }
  return n ? soma / n : Number.POSITIVE_INFINITY;
}

/**
 * O erro do CENTRO: o quanto o conteúdo do centro do quadro actual difere
 * do conteúdo do centro da âncora, já deslocada.
 *
 * É só um número de diagnóstico: quem decide é a sonda (ver
 * acompanharMascara). A comparação de conteúdo deixou de ser uma condição
 * — é o que fazia a app pedir uma máscara nova quando a câmara mudava de
 * luz, e não quando a cena mudava.
 */
function erroCentro(ref, dx, dy) {
  const W = cinzentoLargura;
  const H = cinzentoAltura;
  let soma = 0;
  let n = 0;
  for (let j = centroLin0; j < centroLin1; j += 1) {
    const base = j * GRELHA_LARGURA;
    for (let i = centroCol0; i < centroCol1; i += 1) {
      const k = base + i;
      const x = RX[k] + dx;
      const y = RY[k] + dy;
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      soma += Math.abs(ref[k] - cinzento[y * W + x]);
      n += 1;
    }
  }
  return n ? soma / n : Number.POSITIVE_INFINITY;
}

/**
 * O erro com o giro `theta` e a escala `zoom`: a âncora contra o quadro, com a
 * grelha rodada e ampliada e deslocada de (dx, dy).
 *
 * A leitura do quadro é INTERPOLADA. Sem isso, o erro em função do ângulo (ou
 * da escala) seria um degrau de um pixel e a busca não acertaria o quarto de
 * grau nem o décimo de por cento — que é o que faz falta para a máscara não
 * tremer.
 */
function erroGiro(ref, dx, dy, theta, zoom = escala) {
  const W = cinzentoLargura;
  const H = cinzentoAltura;
  const rad = (theta * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  let soma = 0;
  let n = 0;
  for (let k = 0; k < GRELHA_N; k += 1) {
    const px = GX[k] - centroX;
    const py = GY[k] - centroY;
    const fx = centroX + (px * c - py * s) * zoom + dx;
    const fy = centroY + (px * s + py * c) * zoom + dy;
    const xi = Math.floor(fx);
    const yi = Math.floor(fy);
    if (xi < 0 || yi < 0 || xi + 1 >= W || yi + 1 >= H) continue;
    const ax = fx - xi;
    const ay = fy - yi;
    const bx = 1 - ax;
    const by = 1 - ay;
    const p = yi * W + xi;
    const v =
      cinzento[p] * bx * by +
      cinzento[p + 1] * ax * by +
      cinzento[p + W] * bx * ay +
      cinzento[p + W + 1] * ax * ay;
    soma += Math.abs(ref[k] - v);
    n += 1;
  }
  return n ? soma / n : Number.POSITIVE_INFINITY;
}

/**
 * O mesmo erro, mas a ler o quadro no pixel mais próximo: sem interpolação.
 *
 * É a busca LARGA do ângulo e da escala: ela só precisa de achar a vizinhança
 * (o grau, ou o por cento, certo), e a leitura simples é mais barata. O quarto
 * de grau e o décimo de por cento são o que a busca fina procura, e essa
 * precisa da interpolação.
 */
function erroGiroGrosso(ref, dx, dy, theta, zoom = escala) {
  const W = cinzentoLargura;
  const H = cinzentoAltura;
  const rad = (theta * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  let soma = 0;
  let n = 0;
  for (let k = 0; k < GRELHA_N; k += 1) {
    const px = GX[k] - centroX;
    const py = GY[k] - centroY;
    const x = Math.round(centroX + (px * c - py * s) * zoom) + dx;
    const y = Math.round(centroY + (px * s + py * c) * zoom) + dy;
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    soma += Math.abs(ref[k] - cinzento[y * W + x]);
    n += 1;
  }
  return n ? soma / n : Number.POSITIVE_INFINITY;
}

/**
 * O ângulo com que a imagem rodou desde a âncora.
 *
 * A busca é feita à volta do ângulo que já se sabe (o giro muda devagar), em
 * duas fases: uma larga, de 1 em 1 grau, e uma fina, de 0,25 em 0,25.
 */
function medirGiro(ref) {
  let melhor = angulo;
  let erro = Number.POSITIVE_INFINITY;
  for (let a = -GIRO_LARGO_ALCANCE; a <= GIRO_LARGO_ALCANCE; a += GIRO_LARGO_PASSO) {
    const theta = angulo + a;
    const e = erroGiroGrosso(ref, deslocX, deslocY, theta, escala);
    if (e < erro) {
      erro = e;
      melhor = theta;
    }
  }
  for (let a = -GIRO_FINO_ALCANCE; a <= GIRO_FINO_ALCANCE; a += GIRO_FINO_PASSO) {
    const theta = melhor + a;
    const e = erroGiro(ref, deslocX, deslocY, theta, escala);
    if (e < erro) {
      erro = e;
      melhor = theta;
    }
  }
  return melhor;
}

/**
 * A escala com que a cena cresceu desde a âncora.
 *
 * A busca é feita à volta da escala que já se sabe (a câmara não salta de
 * tamanho entre dois quadros), em duas fases: uma larga, de 1,5 em 1,5 por
 * cento, e uma fina, de 0,15 em 0,15, com leitura interpolada.
 */
function medirEscala(ref) {
  let melhor = escala;
  let erro = Number.POSITIVE_INFINITY;
  for (let i = -ESCALA_LARGA_PASSOS; i <= ESCALA_LARGA_PASSOS; i += 1) {
    const zoom = escala + i * ESCALA_LARGA_PASSO;
    if (zoom <= 0.2) continue;
    const e = erroGiroGrosso(ref, deslocX, deslocY, angulo, zoom);
    if (e < erro) {
      erro = e;
      melhor = zoom;
    }
  }
  for (let i = -ESCALA_FINA_PASSOS; i <= ESCALA_FINA_PASSOS; i += 1) {
    const zoom = melhor + i * ESCALA_FINA_PASSO;
    if (zoom <= 0.2) continue;
    const e = erroGiro(ref, deslocX, deslocY, angulo, zoom);
    if (e < erro) {
      erro = e;
      melhor = zoom;
    }
  }
  return melhor;
}

/**
 * Onde está a âncora agora: o deslocamento que a põe no sítio do quadro
 * actual. A busca é centrada no deslocamento que já se sabe — larga, de 4 em
 * 4, e depois fina, ao pixel.
 */
function medirDeslocamento(ref) {
  // A fase larga: o ponto de partida.
  let bx = deslocX;
  let by = deslocY;
  let erroLargo = Number.POSITIVE_INFINITY;
  for (let dy = -BUSCA_LARGA_ALCANCE; dy <= BUSCA_LARGA_ALCANCE; dy += BUSCA_LARGA_PASSO) {
    for (let dx = -BUSCA_LARGA_ALCANCE; dx <= BUSCA_LARGA_ALCANCE; dx += BUSCA_LARGA_PASSO) {
      const e = erroAncoragem(ref, deslocX + dx, deslocY + dy);
      if (e < erroLargo) {
        erroLargo = e;
        bx = deslocX + dx;
        by = deslocY + dy;
      }
    }
  }

  // A fase fina: ao pixel, em volta do melhor.
  let fx = bx;
  let fy = by;
  let erro = Number.POSITIVE_INFINITY;
  for (let dy = -BUSCA_FINA_ALCANCE; dy <= BUSCA_FINA_ALCANCE; dy += BUSCA_FINA_PASSO) {
    for (let dx = -BUSCA_FINA_ALCANCE; dx <= BUSCA_FINA_ALCANCE; dx += BUSCA_FINA_PASSO) {
      const e = erroAncoragem(ref, bx + dx, by + dy);
      if (e < erro) {
        erro = e;
        fx = bx + dx;
        fy = by + dy;
      }
    }
  }

  // O centro: com o deslocamento achado, e a tolerância de um pixel ou dois
  // (o pixel a mais não é uma mudança de cena).
  let centro = Number.POSITIVE_INFINITY;
  for (let dy = -2; dy <= 2; dy += 1) {
    for (let dx = -2; dx <= 2; dx += 1) {
      const e = erroCentro(ref, fx + dx, fy + dy);
      if (e < centro) centro = e;
    }
  }

  return { dx: fx, dy: fy, erro, centro };
}

/**
 * O transformo total da máscara no ecrã: o deslocamento, o giro e a escala
 * desde a âncora, compostos com a ligação (a parte que a máscara antiga tem e
 * a nova ainda não tem).
 *
 * A ligação não se soma à pressa quando há giro: o deslocamento antigo é
 * rodado pelo ângulo actual e ampliado pela escala actual, porque é a rotação
 * e a escala que acontecem DEPOIS dele.
 */
function transformoTotal() {
  const rad = (angulo * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return {
    dx: deslocX + escala * (ligacaoX * c - ligacaoY * s),
    dy: deslocY + escala * (ligacaoX * s + ligacaoY * c),
    angulo: angulo + ligacaoAngulo,
    escala: escala * ligacaoEscala,
  };
}

/**
 * O rastro de um quadro. Devolve `true` quando a máscara nova tem de ser
 * pedida — o conteúdo do centro já não corresponde ao da máscara actual.
 */
function acompanharMascara() {
  const dados = getBaseImageData();
  if (!dados) return true;

  // A comparação é da máscara: sem ela, não há o que deslocar nem o que
  // pedir. E o quadro tem de ser do mesmo tamanho do que a âncora — se
  // mudou, a âncora ficou para trás e a máscara nova é a resposta.
  if (!document.getElementById("segOn")?.checked) return false;
  if (ancora && (ancoraLargura !== dados.width || ancoraAltura !== dados.height)) {
    limpaAncora();
  }

  preparaGrelha(dados.width, dados.height);
  medir("acompanhamento.cinzento", () => preparaCinzento(dados));

  // Sem âncora ainda não há máscara que deslocar: pede-se a primeira, e a
  // âncora passa a ser a imagem que segue para o motor (ver o ouvinte do
  // segmentando).
  if (!ancora) {
    contar("mascara.nova");
    piscaMascara("nova");
    return true;
  }

  // O DESLOCAMENTO primeiro, com o giro e a escala que se sabem. Depois a
  // ESCALA, com o deslocamento novo, e outra vez o deslocamento, agora com a
  // escala certa: a escala e o deslocamento estão ligados (uma cena maior
  // desloca as bordas), e medir só um deles com o outro errado enviesa os
  // dois. O GIRO é o último, com os dois já assentes.
  const antesX = deslocX;
  const antesY = deslocY;
  const ajuste = medir("acompanhamento.busca", () => medirDeslocamento(ancora));
  deslocX = ajuste.dx;
  deslocY = ajuste.dy;
  let erroAjuste = ajuste.erro;
  let centroAjuste = ajuste.centro;

  const novaEscala = medir("acompanhamento.escala", () => medirEscala(ancora));
  const escalou = Math.abs(novaEscala - escala) > ESCALA_FINA_PASSO;
  if (escalou) {
    escala = novaEscala;
    preparaGiro(angulo, escala);
    contar("mascara.escalou");
    const refino = medir("acompanhamento.refino", () => medirDeslocamento(ancora));
    deslocX = refino.dx;
    deslocY = refino.dy;
    erroAjuste = refino.erro;
    centroAjuste = refino.centro;
  }
  ultimoErro = Math.round(erroAjuste * 100) / 100;
  ultimoCentro = Math.round(centroAjuste * 100) / 100;
  const andou = deslocX !== antesX || deslocY !== antesY;

  const novoAngulo = medir("acompanhamento.giro", () => medirGiro(ancora));
  const girou = novoAngulo !== angulo;
  if (girou) {
    angulo = novoAngulo;
    preparaGiro(angulo, escala);
    contar("mascara.girou");
    // O giro mudou a posição das amostras: a escala é medida outra vez, agora
    // com o ângulo novo. Sem isto, um giro de 1° enganava a escala em cerca de
    // 1% quando a cena já estava ampliada.
    const escalaComAngulo = medir("acompanhamento.escala2", () => medirEscala(ancora));
    if (Math.abs(escalaComAngulo - escala) > ESCALA_FINA_PASSO) {
      escala = escalaComAngulo;
      preparaGiro(angulo, escala);
      contar("mascara.escalou");
    }
  }

  // A máscara que está no ecrã é a que a âncora de antes descreve; a
  // ligação é a diferença entre as duas, e só muda quando um pedido entra.
  const total = transformoTotal();
  if (andou || girou || escalou) {
    contar("mascara.deslocada");
    piscaMascara("deslocou");
    deslocarMascara(total.dx, total.dy, total.angulo, total.escala);
  } else {
    contar("mascara.parada");
  }

  // A sonda tem de estar dentro da máscara. Enquanto não estiver, não há
  // classe para ler no centro — e a leitura não pode ser encostada à
  // borda da máscara, que daria uma classe errada dita com confiança.
  //
  // A segunda condição é a ESCALA: uma máscara esticada mais de 1,3× (ou
  // encolhida abaixo de 1/1,3) já está a descrever uma imagem que o motor não
  // segmentou. Nesse ponto pede-se uma nova, desenhada à escala de agora.
  //
  // O ponto é medido contra a ÂNCORA — a imagem do pedido em curso — e não
  // contra a máscara que está no ecrã: é a máscara que está a chegar que
  // tem de cobrir a sonda, e enquanto ela não chega não se pede outra.
  const ponto = pontoNaMascara(frame.width / 2, frame.height / 2, {
    dx: deslocX,
    dy: deslocY,
    angulo,
    escala,
  });
  ultimoFolga = Math.round(ponto.folga);
  if (!ponto.dentro || ponto.folga < MARGEM_SONDA) {
    ultimoMotivo = "sonda";
    if (!PEDIR_MASCARA_NOVA) {
      // Em isolamento: a máscara nova não é pedida, e a âncora continua a
      // ser a mesma — a máscara pode continuar a ser deslocada contra ela.
      // O contador é outro: a sonda saiu, mas não houve máscara nova.
      contar("mascara.sonda");
      return false;
    }
    contar("mascara.nova");
    contar("mascara.nova.sonda");
    piscaMascara("nova");
    return true;
  }

  if (escala > ESCALA_NOVA_MAX || escala < ESCALA_NOVA_MIN) {
    ultimoMotivo = "escala";
    if (!PEDIR_MASCARA_NOVA) return false;
    contar("mascara.nova");
    contar("mascara.nova.escala");
    piscaMascara("nova");
    return true;
  }

  ultimoMotivo = "";
  return false;
}

// A imagem que segue para o motor passa a ser a âncora: a máscara que
// chegar descreve-a, e é contra ela que o deslocamento é medido.
//
// A ligação com a âncora anterior não se perde: a máscara que está no ecrã
// continua a descrever a imagem antiga, e o seu transformo não muda por causa
// do pedido. Por isso a ligação guarda o transformo total de agora (posição,
// giro e escala), e o local recomeça do zero — e some quando a máscara nova
// chega.
document.addEventListener("handsight:segmentando", (event) => {
  if (!isLiveFxOn()) return;
  // O evento leva a imagem do pedido: no ao vivo é o quadro escolhido pela
  // nitidez, que já pode não ser o que está na frame agora.
  const dados = event.detail?.image || getBaseImageData();
  if (!dados) return;
  preparaGrelha(dados.width, dados.height);
  const total = transformoTotal();
  ligacaoX = total.dx;
  ligacaoY = total.dy;
  ligacaoAngulo = total.angulo;
  ligacaoEscala = total.escala;
  deslocX = 0;
  deslocY = 0;
  angulo = 0;
  escala = 1;
  ancora = grelhaDe(dados);
  ancoraLargura = dados.width;
  ancoraAltura = dados.height;
  preparaGiro(0, 1);
});

// A máscara chegou: ela descreve a âncora, e o deslocamento que a põe no
// sítio é o da âncora. A ligação desaparece.
document.addEventListener("handsight:mascaraatualizada", () => {
  if (!isLiveFxOn()) return;
  ligacaoX = 0;
  ligacaoY = 0;
  ligacaoAngulo = 0;
  ligacaoEscala = 1;
  const total = transformoTotal();
  deslocarMascara(total.dx, total.dy, total.angulo, total.escala);
});

// Esquece a âncora: sem ela não há máscara a deslocar.
function limpaAncora() {
  ancora = null;
  ancoraLargura = 0;
  ancoraAltura = 0;
  deslocX = 0;
  deslocY = 0;
  angulo = 0;
  escala = 1;
  ligacaoX = 0;
  ligacaoY = 0;
  ligacaoAngulo = 0;
  ligacaoEscala = 1;
  preparaGiro(0, 1);
}

/**
 * O estado do rastro, para se ver na consola do navegador o que a máscara
 * está a fazer: onde está, quanto rodou, quanto cresceu, e quão bem casa com
 * a cena.
 */
export function estadoRastro() {
  return {
    dx: deslocX,
    dy: deslocY,
    angulo: Math.round(angulo * 100) / 100,
    escala: Math.round(escala * 1000) / 1000,
    erro: ultimoErro,
    centro: ultimoCentro,
    folga: ultimoFolga,
    motivo: ultimoMotivo,
    pedidos: contadorPedidos,
  };
}

export function alternaProcessamento() {
  if (!isCameraLive()) return;
  const ligar = !isLiveFxOn();
  // A coleta morre nas duas direções: ao desligar não há quadros que a
  // alimentem, e ao ligar o primeiro quadro recomeça do princípio.
  cancelaColeta();
  setLiveFx(ligar);

  if (ligar) {
    // AFoto que estava no palco pode ter deixado a sonda noutro ponto: o
    // centro comeca limpo, e o primeiro quadro ao vivo poe-na la.
    clearNoteUI();
    // A leitura automatica, no ao vivo, so corre em modo coluna: a varredura
    // de linhas varre a imagem inteira, e aqui so a regiao central e
    // processada. No modo coluna a leitura continua, a ler a frame viva.
    if (!modoColuna()) {
      const varredura = document.getElementById("autoScan");
      if (varredura?.checked) {
        varredura.checked = false;
        varredura.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
    showStatus(t("camera.liveFx.on", liveFxInfo()), 4000);
    // A leitura automatica volta com o processamento: a frame viva volta a
    // ter coisas novas para ler.
    resumeScanForLive();
  } else {
    // O centro com que o portão compara morre com o ao vivo: a próxima vez que
    // ligar, o primeiro quadro não tem com quem comparar, e a máscara é pedida.
    limpaAncora();
    // A leitura automatica para com o processamento: sem quadros processados
    // nao ha nada novo para ler. Ela volta quando o processamento volta.
    suspendScanForLive();
    showStatus(t("camera.liveFx.off"), 2200);
  }
  marcaBotao(true, eSimulacao);
  // O estado novo do ao vivo interessa a quem desenha os controles: a seta
  // esquerda muda de aspecto (e de nome) com ele.
  document.dispatchEvent(new CustomEvent("handsight:livefx", { detail: { on: ligar } }));
}

// O video precisa de metadados antes de ter largura e altura: e o tamanho
// dele que decide a forma da imagem no palco.
function esperaMetadados(v) {
  if (v.videoWidth && v.videoHeight) return Promise.resolve();
  return new Promise((resolve) => {
    let timer = 0;
    const pronto = () => {
      clearTimeout(timer);
      v.removeEventListener("loadedmetadata", pronto);
      resolve();
    };
    // Se os metadados nunca chegarem, nao ficamos a espera para sempre.
    timer = setTimeout(pronto, 3000);
    v.addEventListener("loadedmetadata", pronto);
  });
}

async function liga() {
  if (abrindo || isCameraLive()) return;

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    avisaCamera("camera.notice.unsupported");
    return;
  }

  const botao = document.getElementById("cameraBtn");
  abrindo = true;
  if (botao) {
    botao.setAttribute("aria-busy", "true");
    botao.disabled = true;
  }
  showStatus(t("camera.opening"), 6000);

  // O caminho do usuário: a câmera de trás no telefone, a webcam no
  // computador. "ideal" deixa o navegador escolher o que existe.
  //
  // A simulação só existe EM DESENVOLVIMENTO e só quando a URL pede
  // ?cam=sim: o import é dinâmico, por isso o build de produção não carrega
  // o desenho. ?cam=sim&limpa=1 é a mesma cena sem a luz que muda e sem o
  // ruído do sensor, para medir o que eles acrescentam (docs/desempenho.md).
  try {
    const params = new URLSearchParams(location.search);
    const forcada = import.meta.env.DEV && params.get("cam") === "sim";
    const camLimpa = params.get("limpa") === "1";

    if (forcada) {
      const { createSimulatedStream } = await import("./cameraSim.js");
      sim = createSimulatedStream({ realista: !camLimpa });
      stream = sim.stream;
      eSimulacao = true;
    } else {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        eSimulacao = false;
      } catch (error) {
        const nome = (error && error.name) || "";

        // O usuário não autorizou: nada de simular a câmera por ele. O aviso
        // diz como autorizar, porque o app não pode pedir de novo sozinho.
        if (nome === "NotAllowedError" || nome === "SecurityError") {
          stream = null;
          avisaCamera("camera.notice.denied");
          return;
        }

        // Não há câmera nenhuma neste aparelho: o app avisa e segue de fotos.
        if (
          nome === "NotFoundError" ||
          nome === "DevicesNotFoundError" ||
          nome === "OverconstrainedError"
        ) {
          stream = null;
          avisaCamera("camera.notice.none");
          return;
        }

        // Câmera ocupada por outro programa, ou erro do próprio dispositivo.
        stream = null;
        avisaCamera("camera.notice.busy");
        return;
      }
    }

    const v = oVideo();
    v.srcObject = stream;
    await esperaMetadados(v);
    try {
      await v.play();
    } catch {
      // Um navegador que recuse o toque automatico mostra a imagem assim que o
      // video tiver quadros; a captura usa o mesmo elemento.
    }

    // A camera nao convive com o modo quadrante: a foto ampliada nao e o video,
    // e escolher blocos de um quadro que muda a cada instante nao leva a nada.
    // O modo sai ao abrir a camera - e volta a estar disponivel ao fechar.
    if (isQuadrantMode()) setQuadrantMode(false);

    // A mascara que estava no palco e da FOTOGRAFIA anterior: por cima do video
    // ela anuncia classes que a camera nao ve. Sai com ela - e volta, se o
    // processamento ao vivo for ligado, com as classes do proprio video.
    limparMascara();

    setLiveVideo(v);
    // E a leitura automatica: no modo linha ela sai (a varredura de linhas
    // precisa da imagem inteira, e aqui so a regiao central e processada);
    // no modo coluna ela continua, a ler a frame viva.
    guardaEstadoVarredura();
    // O PROCESSAMENTO AO VIVO entra com a camera. Nao ha "camera normal" e
    // "camera ao vivo": a camera abre a processar, e o fecho e o momento de
    // ficar com a imagem. A seta esquerda fica para quem quer parar o
    // processamento e ver a camera crua.
    setLiveFx(true);
    // A câmera abriu: o aviso de falha anterior já não faz sentido - e o
    // estado que se segue escreve por cima dele.
    marcaBotao(true, eSimulacao);
    // A lanterna: o botão aparece e a vigia da luz começa a medir a cena.
    // O modo é o automático em cada abertura - quem quer outra coisa toca
    // no botão.
    modoLanterna = "auto";
    amostrasEscuras = 0;
    amostrasClaras = 0;
    // A luz que ficou da abertura anterior ja se apagou com a pista antiga.
    // Se o estado interno dissesse "acesa", o botao mostraria a luz acesa
    // (e nao esta) e o automatico nunca a acenderia - porque acredita que
    // ja esta acesa. A camera nova comeca com a luz apagada.
    lanternaLigada = false;
    lanternaLigadaEm = 0;
    marcaBotaoLanterna();
    iniciaVigiaLanterna();
    showStatus(eSimulacao ? t("camera.sim") : t("camera.on"), eSimulacao ? 6000 : 2600);
  } catch (error) {
    // Falhou até o caminho interno (a simulação, em desenvolvimento): o
    // usuário vê o mesmo tratamento de qualquer outra falha.
    stream = null;
    if (sim) {
      sim.stop();
      sim = null;
    }
    eSimulacao = false;
    avisaCamera("camera.notice.busy");
  } finally {
    abrindo = false;
    if (botao) {
      botao.removeAttribute("aria-busy");
      botao.disabled = false;
    }
  }
}

// Fecha a camera. `restaurarFoto` traz de volta a fotografia que estava no
// palco antes - com o filtro e a mascara dela. Sem isso, o palco ficava com
// o ULTIMO QUADRO DO VIDEO esticado por cima da foto (a frame do ao vivo e
// mais pequena que a da fotografia), e a mascara do video la desenhada, a
// anunciar classes que a foto nao tem. Quem captura passa false: a
// fotografia que entra a seguir e a nova, e reprocessar a antiga seria
// trabalho deitado ao lixo.
function desliga({ restaurarFoto = true } = {}) {
  // Capturas e coletas pendentes morrem com a camera: os temporizadores nao
  // podem acordar depois de a pista ter parado.
  cancelaCaptura();
  cancelaColeta();
  // O processamento ao vivo sai com a camera: sem video nao ha o que
  // processar, e um ciclo a correr sem camera Ǹ trabalho deitado ao lixo.
  if (isLiveFxOn()) setLiveFx(false);
  // A lanterna tambem: uma luz que fica acesa depois de a camera fechar
  // gasta a bateria sem ninguem a ver.
  paraVigiaLanterna();
  // O pedido de desligar pode falhar - a pista ja pode ter acabado quando a
  // promessa resolve - mas a luz apaga-se de qualquer maneira com a camera.
  // O estado interno tem de dizer "desligada" na mesma: se ficar a dizer
  // "acesa", a proxima abertura mostra o botao com a luz acesa (e nao esta)
  // e o automatico nunca a acende, porque acredita que ja esta acesa.
  acendeLanterna(false);
  lanternaLigada = false;
  lanternaLigadaEm = 0;
  amostrasEscuras = 0;
  amostrasClaras = 0;
  // O centro com que o portao compara morre com a camera.
  limpaAncora();

  if (stream) {
    for (const pista of stream.getTracks()) pista.stop();
    stream = null;
  }
  // A simulacao tem o seu desenho continuo: cancela-lo tambem, senao o
  // canvas continua a trabalhar com a camera ja desligada.
  if (sim) {
    sim.stop();
    sim = null;
  }
  if (video) video.srcObject = null;
  eSimulacao = false;
  setLiveVideo(null);

  if (restaurarFoto && getLastImage()) {
    // A mesma porta por onde entra um ficheiro: a foto e reprocessada, e o
    // handsight:image que ela dispara limpa a mascara do video e volta a
    // desenhar a da fotografia.
    drawImageToCanvas(getLastImage());
    // A camera fechou sem levar a imagem (a janela perdeu o foco): a varredura
    // que estava ligada antes volta, porque a foto que esta no palco e a
    // imagem inteira.
    restauraVarredura();
  }
  marcaBotao(false);
  marcaBotaoLanterna();
}

// O quadro que esta no ecra agora, levado para um canvas: e uma imagem
// como outra qualquer, com a sua resolucao e os seus pixels.
function captura() {
  if (!video || !video.videoWidth || !video.videoHeight) return null;
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas;
}

// Cancela uma captura de foto em curso (timer e estado). A foto ja escolhida
// fica com quem chamou.
function cancelaCaptura() {
  if (capturaTimer) {
    clearTimeout(capturaTimer);
    capturaTimer = 0;
  }
  capturando = false;
  capturaTentativas = 0;
  melhorFoto = null;
  melhorNota = -1;
  document.getElementById("cameraBtn")?.removeAttribute("aria-busy");
}

// Fecha a camera e fica com `foto` (ou, sem ela, mostra o erro de sempre).
// `desfocada` diz que nenhuma das capturas chegou ao limiar e foi usada a
// mais nitida: a mensagem de estado di-lo, para quem nao ve a imagem.
function terminaCaptura(foto, desfocada = false) {
  cancelaCaptura();
  desliga({ restaurarFoto: false });
  if (!foto) {
    showStatus(t("camera.error"), 3000);
    // Sem quadro para guardar, a fotografia anterior volta ao palco: e
    // melhor um palco com a foto de antes do que um palco vazio.
    const anterior = getLastImage();
    if (anterior) drawImageToCanvas(anterior);
    return;
  }
  // Daqui em diante e uma imagem como outra qualquer: o mesmo processo de um
  // ficheiro, do URL ou da colagem - e um processamento novo, do principio.
  drawImageToCanvas(foto);
  document.dispatchEvent(new CustomEvent("handsight:imageloaded"));
  // A foto e a imagem inteira: a varredura que estava ligada antes da camera
  // volta a poder correr sobre ela.
  restauraVarredura();
  if (desfocada) showStatus(t("camera.capturedBlurry"), 4000);
  else showStatus(t("camera.captured"), 2600);
}

// Uma tentativa da foto: mede a nitidez do quadro actual e ou fica com ele
// (nitido, ou a quinta e ultima captura), ou espera um pouco e tenta outra
// vez. A camera fica aberta durante as tentativas: e o video ao vivo que da
// os quadros novos, e o autofoco precisa desse tempo para assentar.
function proximaCaptura() {
  if (!capturando) return;
  const foto = captura();
  if (!foto) {
    terminaCaptura(melhorFoto, !isSharpEnough(melhorNota) && !document.hidden);
    return;
  }
  capturaTentativas += 1;
  const nota = measureSharpness(foto);
  if (nota > melhorNota) {
    melhorNota = nota;
    melhorFoto = foto;
  }
  // Com a aba escondida nao se tenta outra vez: o video pode estar parado, e
  // a camera deve fechar ja.
  if (isSharpEnough(nota) || capturaTentativas >= MAX_CAPTURAS || document.hidden) {
    terminaCaptura(melhorFoto, !isSharpEnough(melhorNota) && !document.hidden);
    return;
  }
  // O aviso sai uma vez por captura (nao a cada tentativa): a regiao de
  // estado e viva, e repetir a mesma frase quatro vezes em menos de um
  // segundo so estorva.
  if (capturaTentativas === 1) showStatus(t("camera.blurryRetry"), 2600);
  capturaTimer = setTimeout(() => {
    capturaTimer = 0;
    proximaCaptura();
  }, INTERVALO_RECAPTURA_MS);
}

// Fecha a camera AO VIVO e fica com a imagem.
//
// O quadro que estava no ecra passa a uma fotografia, e a fotografia segue o
// mesmo caminho de qualquer ficheiro: filtro, segmentacao, leitura. Nao ha
// mais "fechar sem imagem": a camera ao vivo serve para VER, e o fecho e o
// momento de ficar com a imagem.
//
// A captura e BEFORE de desligar: depois de a pista parar, ja nao ha quadro
// nenhum para guardar. Se o primeiro quadro nao estiver nitido, a camera
// continua aberta e tira mais (ate 5 no total), sempre com a melhor em mao;
// so entao fecha.
function fechaComCaptura() {
  if (capturando) return;
  // A camera vai fechar: uma coleta de mascara ao vivo a meio nao tem para
  // quem acabar.
  cancelaColeta();
  document.getElementById("cameraBtn")?.setAttribute("aria-busy", "true");
  capturando = true;
  capturaTentativas = 0;
  melhorFoto = null;
  melhorNota = -1;
  proximaCaptura();
}

export function isCameraOn() {
  return isCameraLive();
}

export function desligaCamera({ restaurarFoto = true } = {}) {
  if (stream || isCameraLive()) desliga({ restaurarFoto });
}

function alterna() {
  // Enquanto a captura procura o quadro mais nitido, toques no botao nao
  // abrem outra captura nem fecham a camera a meio.
  if (capturando) return;
  if (!isCameraLive()) {
    liga();
    return;
  }

  // A camera ja esta aberta: este toque e o "tirar a foto".
  fechaComCaptura();
}

// ---- O quadro certo para a máscara ao vivo ----
//
// Um pedido de máscara nova (o portão de acompanharMascara) é a "captura" do
// ao vivo: é o quadro que segue para o motor. O quadro em que o portão deu
// luz verde é o primeiro candidato. Nítido, segue já, sem espera. Desfocado,
// a coleta espera os próximos quadros novos do vídeo — até 5 candidatos no
// total — para no primeiro nítido e, se nenhum chegar ao limiar, fica com o
// de maior nota. O palco, a leitura e a taxa continuam normais: só não nasce
// outro pedido de máscara enquanto esta coleta escolhe o quadro.
function cancelaColeta() {
  if (coletaTimer) {
    clearTimeout(coletaTimer);
    coletaTimer = 0;
  }
  coletaAtiva = false;
  coletaTentativas = 0;
  coletaMelhor = null;
  coletaMelhorNota = -1;
}

function finalizaColetaAoVivo() {
  if (!coletaAtiva) return;
  const quadro = coletaMelhor;
  cancelaColeta();
  if (!quadro || !isLiveFxOn() || !isCameraLive()) return;
  contadorPedidos += 1;
  contar("mascara.pedidos");
  reSegmentarFrameAtual(quadro);
}

// Avalia o quadro actual da frame como candidato. Se for nítido, ou se já
// forem 5, fecha a coleta e manda o melhor; senão, arma o limite de espera
// para o próximo quadro novo.
function avaliaQuadroAoVivo() {
  const dados = getBaseImageData();
  if (!dados) {
    finalizaColetaAoVivo();
    return;
  }
  if (coletaTimer) {
    clearTimeout(coletaTimer);
    coletaTimer = 0;
  }
  coletaTentativas += 1;
  const nota = measureSharpnessData(dados);
  if (nota > coletaMelhorNota) {
    coletaMelhorNota = nota;
    coletaMelhor = dados;
  }
  if (isSharpEnough(nota) || coletaTentativas >= MAX_CAPTURAS) {
    finalizaColetaAoVivo();
    return;
  }
  // Se o vídeo parar sem chegar outro quadro, o melhor que há segue dentro
  // deste limite em vez de a coleta ficar à espera para sempre.
  coletaTimer = setTimeout(finalizaColetaAoVivo, ESPERA_QUADRO_AO_VIVO_MS);
}

function iniciaColetaAoVivo() {
  cancelaColeta();
  coletaAtiva = true;
  coletaTentativas = 0;
  coletaMelhor = null;
  coletaMelhorNota = -1;
  avaliaQuadroAoVivo();
}

export function initCamera() {
  // A bolinha da máscara: diagnóstico do acompanhamento.
  maskDot = document.getElementById("maskDot");
  document.getElementById("cameraBtn")?.addEventListener("click", alterna);

  // A lanterna: o botao que muda entre automatico, sempre acesa e
  // desligada. O nome do botao diz sempre o estado, para quem nao ve a tela.
  document.getElementById("torchBtn")?.addEventListener("click", alternaLanterna);
  // A lingua mudou: o nome do botao e escrito de novo.
  document.addEventListener("handsight:locale", marcaBotaoLanterna);

  // O aviso da câmera: uma linha de estado que some sozinha. Não há botão
  // para fechar, e a língua nova não precisa de repetir o gesto.

  // Ha imagem nova na frame ao vivo: a mascara segue-a, para as classes
  // serem as do quadro que se ve, e nao as da fotografia anterior. E a
  // etiqueta acompanha a cadencia, que muda a cada quadro.
  document.addEventListener("handsight:liveframe", () => {
    if (!isLiveFxOn()) {
      cancelaColeta();
      return;
    }
    if (capturando) {
      // A foto está a ser tirada: a camera vai fechar, nao vale a pena pedir
      // mascara para quadros que ja nao vao estar no palco.
      cancelaColeta();
      etiquetaCadencia();
      return;
    }
    if (coletaAtiva) {
      // A coleta está a escolher o quadro do pedido que já nasceu: este
      // quadro novo é o candidato seguinte.
      avaliaQuadroAoVivo();
      etiquetaCadencia();
      return;
    }
    // O portão e o deslocamento primeiro: só se o centro mudou a sério é que a
    // máscara nova é pedida. Quando não mudou, a máscara fica onde estava —
    // deslocada, se a câmara andou — e o motor descansa. O quadro em que o
    // portão abriu é o primeiro candidato da coleta (nítido segue já).
    const precisaNova = medir("acompanhamento", () => acompanharMascara());
    if (precisaNova) iniciaColetaAoVivo();
    etiquetaCadencia();
  });

  // A cadencia muda a cada quadro: a etiqueta acompanha-a.
  //
  // O PROCESSAMENTO e a CAMERA sao coisas diferentes: a seta esquerda pára o
  // processamento, mas a camera continua aberta. Por isso a etiqueta LIVE
  // fica no canto - o que parou foi o processamento, nao a camera. E a
  // cadencia deixa de valer (ja nao ha quadros processados), por isso a
  // etiqueta volta a dizer so AO VIVO.
  document.addEventListener("handsight:livefx", () => {
    if (isLiveFxOn()) {
      marcaBotao(true, eSimulacao);
      return;
    }
    // Sem processamento ao vivo não há quadros novos para a coleta esperar.
    cancelaColeta();
    if (isCameraLive()) {
      marcaBotao(true, eSimulacao);
      return;
    }
    marcaBotao(false);
  });

  // Outra imagem no palco: a camera da o lugar. O handsight:imageloaded e o
  // que dispara quando a imagem veio de um ficheiro ou de um URL. A foto
  // ja esta no palco, por isso nao ha nada para restaurar.
  document.addEventListener("handsight:imageloaded", () => {
    desligaCamera({ restaurarFoto: false });
    // A imagem que entrou e a imagem inteira: a varredura que a camera
    // desligou ao abrir volta.
    restauraVarredura();
  });

  // A janela perdeu o foco: a camera fecha. Nao ha porque deixar uma camera
  // aberta a luz acesa.
  //
  // E o fecho tem a mesma regra do botão Câmera: fica com o quadro. Quem saiu do
  // app (uma chamada, o ecrã apagado) volta e encontra a imagem do ultimo
  // quadro, e nao a fotografia de antes - que a camera veio substituir. A
  // captura e barata (um canvas do tamanho do video); o processamento novo
  // espera, e corre quando a app volta a ser vista.
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return;
    if (!isCameraLive()) {
      desligaCamera();
      return;
    }
    cancelaColeta();
    // Já havia uma captura à procura do quadro nítido: fica com a melhor que
    // tem em mão, sem esperar as tentativas que faltam.
    if (capturando) {
      terminaCaptura(melhorFoto, !isSharpEnough(melhorNota));
      return;
    }
    fechaComCaptura();
  });

  marcaBotao(false);
}
