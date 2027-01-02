// SegNeXt (ADE20K) as a segmentation engine: the same 150 classes as SegFormer,
// a convolutional architecture instead of a transformer, and - the reason it is
// here - weights whose licence is Apache-2.0 from end to end.
//
// The architecture (MSCAN + LightHamHead), the ImageNet pretraining and the
// ADE20K fine-tuning are the SegNeXt authors' own work; the SegFormer
// checkpoints build on NVIDIA's MiT pretraining, which OpenMMLab itself
// declared non-commercial in 2022. The bundles are converted from the .pth by
// a separate export project, one per backbone.
//
// Four backbones to choose from, the same way the DeepLab dataset is chosen.
// They differ only in size and precision (published ADE20K mIoU):
//
//   segnext-mscan-t   17 MB   41.1 mIoU   the fast one
//   segnext-mscan-s   53 MB   44.3 mIoU
//   segnext-mscan-b  106 MB   48.5 mIoU   the default: beats SegFormer-B3
//   segnext-mscan-l  187 MB   51.0 mIoU   the most precise
//
// The worker answers with exactly the structure the DeepLab worker builds, so
// the panel for this engine is the DeepLab one: the legend table, Min area,
// Confidence and the Overall confidence line. Only the dataset and the quality
// selectors are gone, replaced by the backbone selector.

import { frame } from "../core/frame.js";
import { getBaseImageData, repintarPalco, vigiarPalco, showStatus } from "../core/pipeline.js";
import { aoMorrerGPU } from "../core/gpuSonda.js";
import { t } from "../core/i18n.js";
import { setSegmentationSource } from "./deeplab.js";
import { anunciaLeitura } from "./sonifier.js";
import { acumular, contar } from "../core/perf.js";

// The backbones the panel offers. Each one is a whole model: its own weights,
// its own size, its own mIoU on ADE20K. They all come from the same place - the
// mmsegmentation-hosted checkpoints of the SegNeXt authors.
//
// `q8` marca os backbones que trazem tambem a versao quantizada (int8), que a
// CPU usaria quando o dispositivo nao tem GPU: o ort-web corre nucleos int8 e o
// ficheiro e um terco do original.
//
// HOJE ESTE CAMPO VALE FALSE EM TODOS, E ISSO E DE PROPÃ“SITO.
//
// A exportacao q8 foi feita e conferida contra o fp32. A conferencia mediu
// 0,879% de pixeis a mudar de classe em duas fotos (otimista) e 2,899% em
// vinte e quatro (verificacao independente). O limite que este projeto se
// impÃ´s e de 1%: menos de 1% dos pixeis pode mudar de classe. O q8 NAO
// passou, e por isso nao entra em uso.
//
// Alem disso, nenhum bundle tem o ficheiro `model_quantized.onnx`: nao ha o
// que carregar. O worker ja tratava disso (procura o ficheiro antes de o
// tentar), mas o painel anunciava "(~6 MB q8)" e esses numeros nunca
// desceriam - uma promessa que a app nao cumpre.
//
// `mbQ8` fica guardado como registo do peso que a versao quantizada teria,
// para o dia em que a conferencia der como boa. ate la, o caminho e o fp32.
export const BACKBONES_SEGNEXT = [
  { value: "segnext-mscan-t", label: "SegNeXt MSCAN-T", mb: 17, mbQ8: 6, miou: 41.1, nota: "rÃ¡pido", q8: false },
  { value: "segnext-mscan-s", label: "SegNeXt MSCAN-S", mb: 53, mbQ8: 17, miou: 44.3, nota: "equilibrado", q8: false },
  { value: "segnext-mscan-b", label: "SegNeXt MSCAN-B", mb: 106, mbQ8: 34, miou: 48.5, nota: "padrÃ£o", q8: false },
  { value: "segnext-mscan-l", label: "SegNeXt MSCAN-L", mb: 187, mbQ8: 60, miou: 51.0, nota: "preciso", q8: false },
];

// O MSCAN-S Ã© o padrÃ£o COM GPU: 53 MB e 44,3 mIoU â€” tÃ£o preciso quanto o
// SegFormer-B3, com metade do peso. Quem quiser mais precisÃ£o escolhe o L no
// painel; quem quiser velocidade escolhe o T.
const BACKBONE_PADRAO = "segnext-mscan-s";
// Sem GPU a app cai no MSCAN-T: 17 MB em vez de 53, e uma arquitectura trÃªs
// vezes mais pequena. A GPU do telefone morre com facilidade (o mapa do GPU
// process do Chrome Ã© reciclado, e nunca se sabe quando), e quando ela morre a
// rodada corre na CPU - onde o T leva um terÃ§o do tempo do S. A escolha NÃƒO Ã©
// guardada: quem quiser o S na CPU escolhe-o no painel, e a visita seguinte
// volta a comeÃ§ar no padrÃ£o do dispositivo.
const BACKBONE_SEM_GPU = "segnext-mscan-t";
let backboneAtual = BACKBONE_PADRAO;
// O utilizador escolheu o backbone a mao no painel? O omissao (S) pode usar o
// modelo leve (T) na CPU como arranque enquanto a GPU e tentada; um backbone
// escolhido a mao carrega primeiro na CPU com os seus proprios pesos.
let backboneEscolhido = false;

function usaModeloLeveNaCpu() {
  return !backboneEscolhido && backboneAtual === BACKBONE_PADRAO;
}

/**
 * O backbone com que a sessÃ£o comeÃ§a, dado o dispositivo. Sem GPU (ou com a GPU
 * jÃ¡ dada como morta nesta sessÃ£o), o mais pequeno.
 */
export function backboneInicial(temGpu) {
  return temGpu ? BACKBONE_PADRAO : BACKBONE_SEM_GPU;
}

export function getBackboneSegnext() {
  return backboneAtual;
}

// O backbone cujos pesos a carga de arranque leva primeiro a cache: o CPU
// primeiro usa o leve (T) no backbone de omissao; a GPU so vem depois.
export function getBackboneCargaInicial() {
  return usaModeloLeveNaCpu() ? BACKBONE_SEM_GPU : backboneAtual;
}

export function setBackboneSegnext(valor) {
  const conhecido = BACKBONES_SEGNEXT.find((b) => b.value === valor);
  backboneAtual = conhecido ? valor : BACKBONE_PADRAO;
}

/**
 * The path of the bundle, relative to the ORIGIN and never an absolute URL.
 *
 * Two reasons it is a path and not `new URL(...).href`: a Web Worker has no
 * document to resolve a relative path against (so it has to come from here),
 * and the Transformers.js loader REJECTS an absolute http(s) URL as a model ID
 * ("Local file missing ... and download aborted due to invalid model ID") - it
 * only accepts a path or a Hub repository id. That error only shows up with an
 * empty browser cache, which is why it appeared in a fresh profile and not in
 * a tab that had already loaded the bundle.
 *
 * `pathname` starts with "/", so the worker's fetch resolves it against the
 * origin, and a build served from a subfolder still points at the right place
 * (the base URI carries the subfolder).
 */
function modeloUrl(backbone) {
  return new URL(`models/${backbone}-ade20k`, document.baseURI).pathname;
}

let worker = null;
// A janela da pagina tem o foco e esta visivel? Com o seletor de ficheiros
// aberto (ou a aba escondida) o worker poe a subida da GPU em pausa: o
// utilizador esta a escolher a imagem que vem a seguir.
let focoDaPagina = true;
function paginaAtiva() {
  return focoDaPagina && document.visibilityState !== "hidden";
}
// O arranque nao pergunta a GPU antes de carregar o modelo: a carga dos pesos
// comeca ja na CPU. A promessa fica resolvida para a pre-carga seguir na mesma
// volta; o adaptador so e pedido pelo worker depois de a CPU estar pronta.
let escolhaDoBackbone = Promise.resolve();
let busy = false;
// A GPU morreu nesta sessao: a proxima rodada corre na CPU, que nao morre.
let gpuFalhou = false;

// A GPU DESTE APARELHO ja morreu uma vez.
//
// O que acontece no telefone: o ort-web cria a sessao do WebGPU, o driver
// Vulkan da Adreno crasha dentro de `vkCreateComputePipelines`, e o Chrome
// reinicia o processo da GPU. Esse reinicio e o que faz a fotografia do palco
// desaparecer: o canvas 2D perde a superficie de desenho, e so volta com uma
// pintura nova (a que a rotacao do ecra provoca).
//
// A sessao recomeca, a app volta a pedir a GPU, e o crash repete-se. Cada
// tentativa custa uma reinicializacao do processo grafico E mais uma
// perda da foto. Por isso a morte da GPU e guardada no aparelho (localStorage):
// na proxima visita a app ja comeca na CPU, sem crashar o processo grafico
// e sem perder a imagem.
//
// A guarda tem uma validade: um driver pode ser actualizado e a GPU voltar a
// funcionar. Depois de uns dias a app volta a experimentar a GPU - uma vez.
// A GPU DESTE APARELHO ja crashou o processo grafico numa visita anterior.
//
// A marca nao impede a tentativa: a GPU e SEMPRE tentada, no telefone e no
// computador. E o que o utilizador pediu, e e o certo - uma app que desiste
// da GPU para sempre e uma app que nunca mais aproveita o que a maquina tem.
//
// O que a marca faz e outra coisa: o telefone onde a GPU crasha precisa de
// saber que ela crasha, para nao fingir que a GPU esta a trabalhar. E o que
// explica a troca automatica para o MSCAN-T na CPU quando a GPU cai a meio.
//
// (A tentativa tem preco: no telefone, cada visita paga um crash do processo
// grafico e uns segundos de espera. A app sabe o que fazer quando isso
// acontece - a ronda passa para a CPU e a fotografia fica no palco.)
const CHAVE_GPU_MORTA = "handsight-gpu-morta";
// Sete dias: tempo suficiente para uma actualizacao do Chrome ou do driver
// chegar, e curto o suficiente para a app nao se esquecer da GPU para sempre.
const GPU_MORTA_VALIDADE_MS = 7 * 24 * 60 * 60 * 1000;

// A GPU deste aparelho ja crashou o processo grafico numa visita anterior?
// A marca nao impede a tentativa - a GPU e sempre tentada. Serve para a app
// saber que aqui a GPU cai, e explicar isso no painel.
let gpuCaiuNesteAparelho = false;

function gpuMorreuAqui() {
  try {
    const marca = Number(localStorage.getItem(CHAVE_GPU_MORTA) || 0);
    if (!marca) return false;
    // A marca caducou: o driver pode ter sido actualizado. Apaga-se.
    if (Date.now() - marca > GPU_MORTA_VALIDADE_MS) {
      localStorage.removeItem(CHAVE_GPU_MORTA);
      return false;
    }
    return true;
  } catch {
    // Sem localStorage (modo privado, ou uma politica que o bloqueie): a
    // memoria da GPU fica so nesta sessao. E o comportamento de antes.
    return false;
  }
}

function marcaGpuMorta() {
  try {
    localStorage.setItem(CHAVE_GPU_MORTA, String(Date.now()));
  } catch {
    // Sem localStorage: a marca fica so nesta sessao (a variavel `gpuFalhou`).
  }
}

// O PROCESSO GRAFICO MORREU: a app passa ao modelo leve, na CPU.
//
// Nao e uma escolha estetica. O MSCAN-S sao 53 MB de pesos, e o arena do
// WASM cresce para centenas de megabytes enquanto infere: neste telefone
// (3,6 GB de RAM, ja sob pressao de memoria) o renderer chegava a 1,5 GB e
// o OOM killer do sistema matava o Chrome a meio da analise. O MSCAN-T sao
// 17 MB e cabe.
//
// Sem esta troca, a app insistia no modelo grande na CPU - e era a segunda
// metade do crash: a primeira era a GPU, a segunda era a memoria.
function passaParaModeloLeve() {
  if (backboneAtual === BACKBONE_SEM_GPU) return false;
  setBackboneSegnext(BACKBONE_SEM_GPU);
  refreshSegnextLabels();
  return true;
}

// O SENSOR DA GPU avisa que o processo grafico do browser morreu.
//
// E o aviso mais cedo e mais claro que existe: o motor ainda pode nem ter
// percebido que a GPU foi abaixo (a sessao do WebGPU fica a espera, e a
// ronda demora), mas o browser ja sabe. A partir daqui a app nao pede mais
// a GPU: a proxima ronda corre na CPU, e o worker tambem fica a saber.
//
// A marca vai para o aparelho, para a proxima visita comecar ja na CPU.
aoMorrerGPU(() => {
  gpuFalhou = true;
  marcaGpuMorta();
  passaParaModeloLeve();
  // A GPU morreu a meio da ronda: o worker esta a espera de uma inferencia
  // WebGPU que nunca mais responde. Diz-se-lhe agora - e a ronda refeita-se
  // na CPU, que e o que sempre acontece no telefone.
  //
  // O palco NAO se repinta aqui: com a GPU em baixo o desenho nao assenta, e
  // um layout limpava o canvas sem poder repinta-lo. A pintura volta quando a
  // GPU voltar (ver `aoVoltarGPU`, no pipeline).
  try {
    worker?.postMessage({ type: "gpu-morreu" });
  } catch {
    // O worker morreu: a recuperacao do `error` trata do caso.
  }
});
// Mortes de worker seguidas, para a recuperacao nao virar ciclo.
let mortesSeguidas = 0;
// A request that arrived while the model was working: it runs as soon as the
// current one finishes. Only the LAST one is kept, not a queue: at five live
// frames a second the mask has to follow the frame on screen, and a queue of
// frames from the past would only waste the machine. The callback travels
// with it: the combined engine (SegNeXt + SlimSAM) asks for the raw result,
// and a queued run that lost its callback would leave that engine waiting for
// an answer that never comes.
let queued = null;
let onDoneNaFila = null;
// A imagem que viaja com o pedido: a da rodada em curso e a do pedido que
// ficou na fila. O ao vivo manda o quadro que escolheu (o mais nítido de até
// 5), e a máscara tem de descrever esse quadro - não o que estiver na frame
// quando o motor finalmente arrancar.
let imagemAtual = null;
let imagemNaFila = null;
// O callback da rodada EM CURSO. Quando o worker morre, a rodada morre com ele:
// sem guardar o callback aqui, quem pediu essa mascara ficava a esperar uma
// resposta que nunca chegava (o motor combinado encosta e nao solta mais).
let respostaAtual = null;
// Which run the answer on its way belongs to. A run the user left behind is
// ignored, and never answers the run that came after it.
//
// It grows when a run STARTS, not when it is asked for: the number identifies
// the run whose answer is on its way. Growing it on every request - the way
// this once did - made every answer arrive with a number the app no longer
// expected, and the engine sat there busy for ever.
let runId = 0;

export function isSegnextBusy() {
  return busy;
}

/**
 * The user picked another engine. The run in flight is not answered anymore:
 * the worker keeps going (its weights stay cached for the next time), and the
 * answer it sends is dropped because it no longer carries the current runId.
 *
 * The worker is NOT terminated: killing it while it holds a WebGPU session
 * takes the GPU adapter down with it, and the next engine then fails with
 * "no available backend found".
 */
export function cancelSegnext() {
  runId += 1;
  queued = false;
  onDoneNaFila = null;
  imagemNaFila = null;
  respostaAtual = null;
  imagemAtual = null;
  busy = false;
  setBusy(false);
  limparErroModelo();
}

function ensureWorker() {
  if (worker) return worker;
  worker = new Worker(new URL("./segnext.worker.js", import.meta.url), {
    type: "module",
  });
  // O estado do foco ao nascer: o worker espera a janela de ociosidade a
  // contar deste aviso (e sem foco nao a considera). Se a mensagem falhar, o
  // proximo evento de foco ou atividade repete o estado.
  try {
    worker.postMessage({ type: "atividade", foco: paginaAtiva() });
  } catch {
    // O worker acabou de nascer: o aviso perde-se sem consequencia.
  }
  // O aviso do modelo e do WORKER, nao de uma rodada: chega aqui mesmo que a
  // rodada que pediu a carga tenha sido cancelada ou trocada (o runId 0 do
  // aviso nunca casa com o runId de uma rodada, por isso o listener da rodada
  // ignora-o e este, que vive enquanto o worker viver, apanha-o sempre).
  worker.addEventListener("message", (event) => {
    const { type, data } = event.data || {};

    // A GPU morreu: e um facto do APARELHO, nao de uma rodada. O listener da
    // rodada tambem o apanha quando ha uma; este garante o caso da carga de
    // arranque, em que ainda nao existe rodada nenhuma.
    if (type === "gpu-morreu") {
      gpuFalhou = true;
      gpuCaiuNesteAparelho = true;
      marcaGpuMorta();
      if (passaParaModeloLeve()) {
        sendStatus(t("segnext.gpuLost"), { spinner: true, state: "loading" });
      }
      return;
    }

    if (type === "model") {
      if (data?.state === "loading") comecouCargaModelo();
      else if (data?.state === "loaded") terminouCargaModelo();
      return;
    }

    // A CPU ja carregou e o worker foi tentar a GPU: nao ha adaptador WebGPU
    // neste aparelho. Nao e uma GPU que morreu - nao se marca o aparelho nem se
    // fala de falha. O omissao passa a ser o modelo leve, como antes.
    if (type === "gpu-indisponivel") {
      if (!backboneEscolhido && backboneAtual === BACKBONE_PADRAO) {
        passaParaModeloLeve();
      }
      return;
    }

    // A carga de arranque falhou (fora de qualquer rodada: runId 0). Se uma
    // analise ja esta em curso, e o erro dela (com o runId da rodada) que
    // interessa: o listener da rodada sabe recuperar, e matar o worker aqui
    // deixava a rodada sem resposta. Sem rodada, o worker fica envenenado
    // pela primeira criacao de sessao falhada: e deitado fora para a proxima
    // analise comecar com um worker novo.
    if (type === "error" && data?.runId === 0) {
      if (busy) return;
      const texto = String(data.message || "");
      const foiGpu = /gpu|GPUBuffer|external Instance|AbortError|device/i.test(texto);
      const semModelo =
        /Local file missing|not found locally|local_files_only|Failed to fetch|NetworkError|Load failed|Unexpected token|is not valid JSON|protobuf parsing failed/i.test(
          texto,
        );
      if (data.reiniciar === true && worker) {
        worker.terminate();
        worker = null;
      }
      if (foiGpu) {
        gpuFalhou = true;
        marcaGpuMorta();
        passaParaModeloLeve();
      }
      sendStatus(
        semModelo ? t("segnext.modelMissing") : `${t("segnext.failed")} (${data.message})`,
        { spinner: false, state: "error" },
      );
      falhouModelo(
        semModelo ? "segnext.modelMissing" : foiGpu ? "segnext.gpuLost" : "segnext.failed",
      );
      return;
    }

    // O progresso do download dos pesos aparece no aviso do palco enquanto a
    // carga esta em curso; a voz so fala no inicio e no fim.
    if (type === "status" && estadoModelo === "loading" && data?.stage === "downloading") {
      detalheCarga = {
        mb: Math.round((data.loaded / 1048576) * 10) / 10,
        total: Math.round((data.total / 1048576) * 10) / 10,
      };
      renderAvisoModelo();
    }
  });
  worker.addEventListener("error", (event) => {
    // A GPU do telefone morre sozinha - ecra bloqueado, app em segundo plano,
    // GPU process reciclado - e leva o worker com ela. Sem esta recuperacao a
    // mascara nunca mais aparecia: o worker morto ficava nesta variavel, e
    // ninguem o criava de novo. Agora a morte limpa a referencia, o pedido
    // volta a correr e, se a culpa foi da GPU, corre na CPU - que nao morre.
    const texto = event.message || "desconhecido";
    sendStatus(`${t("segnext.failed")} (worker: ${texto})`, {
      spinner: false,
      state: "error",
    });
    falhouModelo("segnext.failed");
    if (/gpu|GPUBuffer|external Instance|AbortError|device/i.test(texto)) {
      gpuFalhou = true;
      // A GPU deste aparelho ja crashou o processo grafico. Fica marcado:
      // a proxima visita comeca na CPU, sem repetir o crash.
      marcaGpuMorta();
    }
    worker = null;
    busy = false;
    setBusy(false);
    // A rodada que estava a correr ficou sem resposta. Se a fila tiver alguem,
    // e por ele que se comeca; senao repete-se o pedido atual uma vez. Duas
    // mortes seguidas param a recuperacao, para nao haver ciclo.
    const tinhaFila = queued;
    const naFila = tinhaFila ? onDoneNaFila : null;
    const imagemDaFila = tinhaFila ? imagemNaFila : null;
    const morta = respostaAtual;
    const imagemMorta = imagemAtual;
    queued = false;
    onDoneNaFila = null;
    imagemNaFila = null;
    respostaAtual = null;
    imagemAtual = null;
    // Quem pediu a rodada morta fica a saber: leva null, como nas outras
    // falhas. Sem isto, o motor combinado (o unico que passa callback) ficava
    // esperado para sempre a mascara que nunca vem.
    if (mortesSeguidas < 2) {
      mortesSeguidas += 1;
      // Com fila, o pedido de la corre e a rodada morta leva null. Sem fila,
      // o pedido morto REPETE-SE com o callback dele - ele ainda leva a sua
      // resposta, da rodada nova.
      if (morta && naFila !== morta) morta(null);
      // A imagem viaja com o pedido repetido: a rodada nova tem de analisar
      // o mesmo quadro que a morta (ou o da fila, que e mais novo).
      runSegnext(naFila || morta, tinhaFila ? imagemDaFila : imagemMorta);
    } else {
      // Duas mortes seguidas: ninguem repete nada, e todos os que esperavam
      // levam null.
      mortesSeguidas = 0;
      if (morta && naFila !== morta) morta(null);
      if (naFila) naFila(null);
    }
  });
  return worker;
}

function sendStatus(text, options = {}) {
  const line = document.getElementById("segWorkerStatus");
  const span = document.getElementById("segWorkerStatusText");
  const spinner = document.querySelector(".segWorkerSpinner");
  if (line) {
    line.hidden = false;
    line.dataset.state = options.state || "loading";
  }
  if (spinner) spinner.hidden = options.spinner === false;
  if (span) span.textContent = text;
}

// ---- O aviso do modelo no palco ----
//
// O aviso vive no palco, nao na folha de Segmentacao (que esta fechada na
// maior parte do tempo). Um estado so, tres destinos: o texto visivel no
// palco, o espelho no #status (a regiao viva do leitor de tela) e a voz da
// app (anunciaLeitura, que respeita a Orientacao por voz). O worker avisa
// quando uma carga comeca e quando acaba; uma carga que ja esta em cache nao
// avisa nada, porque nada foi carregado.
const AVISO_MODELO_MS = 6000;
let estadoModelo = "idle"; // idle | loading | loaded | error
let detalheCarga = null; // { mb, total } durante o download dos pesos
let erroModelo = null; // chave de msg do erro (para trocar de idioma)
let avisoModeloTimer = 0;

function textoDoAvisoModelo() {
  if (estadoModelo === "loading") {
    if (detalheCarga && Number.isFinite(detalheCarga.mb)) {
      return detalheCarga.total > 0
        ? `${t("segnext.downloading")} ${detalheCarga.mb} / ${detalheCarga.total} MB`
        : `${t("segnext.downloading")} ${detalheCarga.mb} MB`;
    }
    return t("segnext.modelLoading");
  }
  if (estadoModelo === "loaded") return t("segnext.modelLoaded");
  if (estadoModelo === "error" && erroModelo) return t(erroModelo);
  return "";
}

function renderAvisoModelo() {
  const box = document.getElementById("stageNotice");
  const span = document.getElementById("stageNoticeText");
  if (!box || !span) return;
  const texto = textoDoAvisoModelo();
  if (!texto) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  box.dataset.state = estadoModelo === "loaded" ? "ready" : estadoModelo;
  if (span.textContent !== texto) span.textContent = texto;
}

function anunciarModelo(texto, duracao) {
  if (!texto) return;
  showStatus(texto, duracao);
  anunciaLeitura(texto, { tipo: "aviso" });
}

function comecouCargaModelo() {
  const jaEstava = estadoModelo === "loading";
  estadoModelo = "loading";
  detalheCarga = null;
  erroModelo = null;
  clearTimeout(avisoModeloTimer);
  renderAvisoModelo();
  if (jaEstava) return;
  anunciarModelo(textoDoAvisoModelo(), 8000);
}

function terminouCargaModelo() {
  estadoModelo = "loaded";
  detalheCarga = null;
  erroModelo = null;
  clearTimeout(avisoModeloTimer);
  renderAvisoModelo();
  anunciarModelo(textoDoAvisoModelo(), 5000);
  avisoModeloTimer = setTimeout(() => {
    if (estadoModelo !== "loaded") return;
    estadoModelo = "idle";
    renderAvisoModelo();
  }, AVISO_MODELO_MS);
}

function falhouModelo(chave) {
  estadoModelo = "error";
  detalheCarga = null;
  erroModelo = chave || "segnext.failed";
  clearTimeout(avisoModeloTimer);
  renderAvisoModelo();
  anunciarModelo(textoDoAvisoModelo(), 6000);
}

// Um erro antigo nao fica no palco quando uma rodada nova comeca: se o modelo
// estiver em cache, o resultado chega sem passar por "carregando".
function limparErroModelo() {
  if (estadoModelo !== "error") return;
  estadoModelo = "idle";
  erroModelo = null;
  renderAvisoModelo();
}

// No button: the analysis starts on its own when the engine is chosen. The
// busy state goes on the panel itself.
function setBusy(on) {
  const section = document.getElementById("segSection");
  if (!section) return;
  if (on) section.setAttribute("aria-busy", "true");
  else section.removeAttribute("aria-busy");
}

/**
 * Runs the engine on the photograph and hands the mask to the shared renderer.
 *
 * `onDone` receives the worker's WHOLE answer - the class map, the confidences,
 * the names - and is called with null when the run fails. It is the seam the
 * combined engine uses to take the classes apart before SlimSAM contours them;
 * the panel engines pass nothing here.
 */
export function runSegnext(onDone, imagem = null) {
  if (busy) {
    // Only the newest request survives: the one that arrived before it was
    // for a frame that is already off the screen.
    queued = true;
    onDoneNaFila = onDone;
    imagemNaFila = imagem || null;
    contar("mascara.enfileiradas");
    return;
  }
  const thisRun = (runId += 1);
  const resposta = onDone;

  const image = imagem || getBaseImageData();
  if (!image) {
    sendStatus(t("ai.noImage"), { spinner: false, state: "error" });
    return;
  }

  busy = true;
  setBusy(true);
  sendStatus(t("segnext.loading"));
  limparErroModelo();
  // A janela perigosa: enquanto o modelo carrega e corre, o browser pode
  // reiniciar a GPU e o canvas do palco fica vazio. A vigia confirma, de
  // tempos a tempos, que a fotografia continua la.
  vigiarPalco(true);

  // Se o Worker nem nasce (falta de memoria, CSP, URL quebrada), o busy aqui
  // em cima ficava preso para sempre - e nenhuma mascara voltava a aparecer.
  let w;
  try {
    w = ensureWorker();
  } catch (error) {
    busy = false;
    setBusy(false);
    respostaAtual = null;
    const detail = String((error && error.message) || error).slice(0, 90);
    sendStatus(`${t("segnext.failed")} (worker: ${detail})`, {
      spinner: false,
      state: "error",
    });
    falhouModelo("segnext.failed");
    if (resposta) resposta(null);
    return;
  }

  // As medidas da frame NESTA rodada: a resposta chega com as do quadro que
  // foi analisado, e a mascara tem de ser desenhada sobre o quadro que esta
  // no palco - nao sobre um que chegou entretanto.
  const frameLargura = frame.width;
  const frameAltura = frame.height;

  // A volta inteira: do pedido a resposta. Mede-se aqui e nao no worker
  // porque o que interessa ao ciclo ao vivo Ã© o TODO - o tempo que a mascara
  // leva a aparecer no palco depois de o quadro estar la. O tempo que o motor
  // gasta sozinho (mascara.motor) vem com a resposta.
  const inicioMascara = performance.now();

  const onMessage = (event) => {
    const { type, data } = event.data || {};

    // A MORTE DA GPU e um facto do APARELHO, nao da rodada: e lida antes de
    // qualquer filtro por `runId`. Se a rodada foi trocada no meio, a app
    // ainda tem de saber que a GPU morreu - e de o guardar, para a proxima
    // visita nao repetir o crash.
    if (type === "gpu-morreu") {
      // A GPU deste aparelho crashou o processo grafico do browser. O worker
      // avisa para a app saber: a memoria fica aqui (a proxima carga vai para a
      // CPU) e a marca vai para o aparelho (para a app saber que aqui a GPU
      // cai - a tentativa volta a ser feita na proxima visita).
      //
      // O palco NAO se repinta aqui: com a GPU em baixo o desenho nao
      // assenta, e um layout limpava o canvas sem poder repinta-lo. A pintura
      // volta quando a GPU voltar.
      gpuFalhou = true;
      gpuCaiuNesteAparelho = true;
      marcaGpuMorta();
      // O modelo grande na CPU nao cabe na memoria deste aparelho: a analise
      // continua com o leve.
      if (passaParaModeloLeve()) {
        sendStatus(t("segnext.gpuLost"), { spinner: true, state: "loading" });
      }
      return;
    }

    // Esta rodada ja foi trocada ou cancelada (o motor mudou, a imagem mudou,
    // o utilizador cancelou): o listener sai e a mensagem e ignorada. Sem
    // esta guarda, uma rodada morta continuava a escrever no painel - o
    // estado do SegNeXt saltava para a corrida velha no meio da nova.
    if (thisRun !== runId) {
      w.removeEventListener("message", onMessage);
      return;
    }

    // A mensagem e de outra rodada. Isso nao diz nada sobre ESTA rodada: o
    // worker e um so, e cada rodada poe o seu listener no mesmo worker - a
    // mensagem da rodada velha chega a todos.
    //
    // A comparacao que interessa e a da PROPRIA rodada com a rodada atual do
    // motor (thisRun com runId): se esta rodada ja foi trocada ou cancelada,
    // o listener sai - e so ele. Uma mensagem de uma rodada velha que chegue
    // a uma rodada VIVA era o que tirava o listener da rodada viva, e a app
    // ficava a espera de uma mascara que ja tinha chegado (a troca de
    // backbone encravava assim).
    //
    // Antes a comparacao era com o runId da mensagem, e o listener da rodada
    // nova saia quando a velha falava - e nao voltava a ouvir a resposta que
    // era a sua.
    if (data?.runId !== undefined && data.runId !== thisRun) {
      return;
    }

    if (type === "status") {
      if (data.stage === "downloading") {
        const mb = Math.round((data.loaded / 1048576) * 10) / 10;
        const total = Math.round((data.total / 1048576) * 10) / 10;
        // Sem Content-Length Util (o servidor responde com gzip e o browser
        // descodifica o corpo): mostra so o que ja desceu, em vez de "x / 0".
        sendStatus(
          total > 0
            ? `${t("segnext.downloading")} ${mb} / ${total} MB`
            : `${t("segnext.downloading")} ${mb} MB`,
        );
      } else {
        sendStatus(data.detail || t("segnext.loading"));
      }
      // O MODELO JA CARREGOU (a fase "encoding" e a primeira depois da
      // carga). E o momento perigoso: o browser reinicia o processo da GPU
      // para accomodar os pesos e a sessao, e o canvas do palco perde o
      // desenho - a fotografia desaparece e so voltava se alguem rodasse o
      // ecra. A pintura e a mesma que a rotacao faz.
      if (data.stage === "encoding") {
        repintarPalco();
      }
      return;
    }

    w.removeEventListener("message", onMessage);

    if (type === "error") {
      // A vigia acaba: o motor parou, e o palco fica como esta.
      vigiarPalco(false);
      // A GPU morreu com a rodada a meio. O worker pode atÃ© estar vivo, mas a
      // sessÃ£o WebGPU dele jÃ¡ nÃ£o serve: se a app esperar por ela, a mÃ¡scara
      // nunca mais aparece - e Ã© isso que acontecia no telefone. A rodada Ã©
      // recomeÃ§ada, dessa vez na CPU, que nÃ£o morre.
      const texto = String(data.message || "");
      const foiGpu = /gpu|GPUBuffer|external Instance|AbortError|device/i.test(texto);

      // A CARGA do modelo falhou. O worker fica envenenado: a biblioteca
      // guarda em memÃ³ria o estado da primeira criaÃ§Ã£o de sessÃ£o e, se essa
      // falhou, todas as seguintes falham com o mesmo erro sem sequer tentar.
      // Sem matar o worker, o painel ficava a dar o mesmo erro para sempre.
      const recarregar = data.reiniciar === true;
      if (recarregar && worker) {
        worker.terminate();
        worker = null;
      }
      if (foiGpu) {
        gpuFalhou = true;
        // A GPU deste aparelho ja crashou o processo grafico. Fica marcado:
        // a proxima visita comeca na CPU, sem repetir o crash.
        marcaGpuMorta();
        // E o modelo pesado vai para fora: na CPU, os 53 MB do MSCAN-S
        // enchem a memoria do telefone ate o sistema matar o Chrome.
        passaParaModeloLeve();
      }

      // O modelo nÃ£o estÃ¡ no servidor (ou a rede caiu a meio do descarregamento).
      // A mensagem da biblioteca fala de "invalid model ID" e de um caminho:
      // quem vÃª o painel precisa de saber o que fazer, nÃ£o o nome do ficheiro.
      // Os pesos sÃ£o a Ãºnica coisa que a app nÃ£o guarda no casco; depois de uma
      // primeira anÃ¡lise com rede, a cache da biblioteca serve as seguintes.
      //
      // O mesmo sintoma aparece de outra maneira: um servidor de aplicaÃ§Ã£o
      // (Vite incluÃ­do) responde com a pÃ¡gina HTML e um 200 a qualquer caminho
      // que nÃ£o exista, e a biblioteca - que espera um ONNX ou um JSON - tenta
      // ler essa HTML como se fosse o ficheiro. DaÃ­ o "Unexpected token '<'"
      // e o "protobuf parsing failed": nos dois casos o que falta Ã© o ficheiro.
      const semModelo =
        /Local file missing|not found locally|local_files_only|Failed to fetch|NetworkError|Load failed|Unexpected token|is not valid JSON|protobuf parsing failed/i.test(
          texto,
        );
      sendStatus(
        semModelo ? t("segnext.modelMissing") : `${t("segnext.failed")} (${data.message})`,
        { spinner: false, state: "error" },
      );
      falhouModelo(
        semModelo ? "segnext.modelMissing" : foiGpu ? "segnext.gpuLost" : "segnext.failed",
      );

      // Quem pediu esta rodada fica Ã  espera da que vem a seguir: a referÃªncia
      // passa para a variÃ¡vel, e o caminho de baixo sÃ³ a chama se a rodada
      // nÃ£o puder ser recomeÃ§ada.
      const estavaPor = resposta;
      finish(false);

      if ((foiGpu || recarregar) && mortesSeguidas < 2) {
        mortesSeguidas += 1;
        if (worker) {
          worker.terminate();
          worker = null;
        }
        runSegnext(estavaPor, image);
        return;
      }

      if (estavaPor) estavaPor(null);
      return;
    }

    if (type !== "result") {
      if (resposta) resposta(null);
      finish(false);
      return;
    }

    try {
      // Quem pediu o resultado cru Ã© o motor combinado: ele pinta no fim, com
      // os contornos do SlimSAM. Pintar aqui faria a mÃ¡scara piscar - primeiro
      // a do SegNeXt, depois a do combinado - e a legenda mostraria um tÃ­tulo
      // que a pessoa nÃ£o escolheu.
      contar("mascara.respostas");
      acumular("mascara.resposta", performance.now() - inicioMascara);
      acumular("mascara.motor", Number(data.ms) || 0);
      // Uma rodada que chega ao fim: a recuperacao por morte de worker volta a
      // valer para a proxima.
      mortesSeguidas = 0;
      // As fases, uma a uma: o `ms` de sempre media o que vem DEPOIS do modelo.
      // O modelo, que e a suspeita, ninguÃ©m media - e agora mede-se.
      const fases = data.tempos || {};
      acumular("mascara.modelo", Number(fases.modelo) || 0);
      acumular("mascara.carga", Number(fases.carga) || 0);
      acumular("mascara.processador", Number(fases.processador) || 0);
      // Quantos threads do CPU a ronda usou. E a regra decidindo em campo: o
      // numero diz se a maquina e grande (e ate 8) ou um telefone (2).
      if (fases.threads) acumular("mascara.threads", Number(fases.threads) || 0);
      // Em que dispositivo o modelo correu: webgpu ou wasm. E se a placa sabe fp16,
      // que em WebGPU e opcional por adaptador - sem shader-fp16 um modelo fp16
      // nao corre. Medido, nao adivinhado.
      contar(fases.dispositivo === "webgpu" ? "mascara.webgpu" : "mascara.cpu");
      if (fases.fp16 === true) contar("mascara.fp16");
      else if (fases.fp16 === false) contar("mascara.semFp16");
      if (!resposta) setSegmentationSource(data, frameLargura, frameAltura, "segnext");
      sendStatus(t("segnext.done"), { spinner: false, state: "ready" });
      // A mascara esta na tela. A pintura do palco e a ultima coisa que se
      // faz: a mascara e pintada por cima da fotografia, e e aqui que o
      // desenho se perde se a GPU tiver reiniciado entretanto.
      vigiarPalco(false);
      repintarPalco();
      if (resposta) resposta(data);
      finish(true);
    } catch (error) {
      const detail = String((error && error.message) || error).slice(0, 90);
      sendStatus(`${t("segnext.failed")}: ${detail}`, {
        spinner: false,
        state: "error",
      });
      finish(false);
    }
  };

  w.addEventListener("message", onMessage);

  contar("mascara.pedidos");

  // A rodada em curso fica registada: e a ela que a recuperacao responde se o
  // worker morrer com o pedido a meio. A imagem viaja com ela pela mesma razao.
  respostaAtual = resposta;
  imagemAtual = image;

  // A imagem que acabou de seguir: quem acompanha a mÃ¡scara precisa de a
  // marcar como referÃªncia, porque Ã© dela que a mÃ¡scara que vai chegar
  // descreve. Sem isto, a referÃªncia seria o quadro do pedido â€” e quando o
  // motor estÃ¡ ocupado o pedido espera, e a mÃ¡scara descreveria um quadro
  // mais novo do que a referÃªncia. O evento leva a imagem: no ao vivo ela e
  // o quadro escolhido pela nitidez, que ja pode nao ser o da frame.
  document.dispatchEvent(
    new CustomEvent("handsight:segmentando", { detail: { image } }),
  );

  // The pixels are transferred, not copied: a 1 MP frame is 4 MB.
  const copy = new Uint8ClampedArray(image.data);
  w.postMessage(
    {
      type: "segment",
      pixels: copy,
      width: image.width,
      height: image.height,
      url: modeloUrl(backboneAtual),
      // O modelo leve e o destino da recuperacao quando a GPU cai: e ele que
      // cabe na memoria do telefone e corre na CPU.
      urlLeve: modeloUrl(BACKBONE_SEM_GPU),
      runId: thisRun,
      // A GPU ja morreu uma vez nesta sessao: nao se insiste nela.
      forcarCpu: gpuFalhou,
      // O arranque do backbone de omissao usa o modelo leve na CPU e so
      // depois tenta a GPU; um backbone escolhido a mao carrega primeiro na
      // CPU com os seus proprios pesos.
      cpuLeve: usaModeloLeveNaCpu(),
      // O bundle deste backbone traz a versao quantizada? E o worker que
      // decide se a usa: na CPU sim, na GPU nao (o QDQ nao e acelerado).
      temQ8: Boolean(BACKBONES_SEGNEXT.find((b) => b.value === backboneAtual)?.q8),
    },
    [copy.buffer],
  );

  function finish(ok) {
    busy = false;
    respostaAtual = null;
    imagemAtual = null;
    setBusy(false);
    void ok;
    // Uma rodada cancelada nao leva a fila com ela: quem cancelou (outro motor,
    // um backbone novo) ja marcou queued como falso. A imagem guardada segue
    // com o pedido que estava a espera.
    if (queued) {
      queued = false;
      const guardado = onDoneNaFila;
      const imagemGuardada = imagemNaFila;
      onDoneNaFila = null;
      imagemNaFila = null;
      runSegnext(guardado, imagemGuardada);
    }
  }
}

// Rebuilds the panel labels in the chosen language, like every other module.
export function refreshSegnextLabels() {
  // A mÃ¡scara deste motor nÃ£o tem textos prÃ³prios: a legenda e os status vÃªm
  // do dicionÃ¡rio de classes e das mensagens, que o passe de idioma jÃ¡ cuida.
  // O seletor de backbone Ã© o Ãºnico texto daqui, e ele Ã© montado com o nome do
  // backbone, o peso e o mIoU de cada um.
  const select = document.getElementById("segnextBackbone");
  if (!select) return;
  for (const option of BACKBONES_SEGNEXT) {
    const opt = select.querySelector(`option[value="${option.value}"]`);
    if (opt) {
      // O peso que se mostra e o do fp32; o q8 (que a CPU usa) vem entre
      // parenteses, para ninguem achar que 17 MB e o que vai sempre descer.
      const pesos = option.q8
        ? `~${option.mb} MB (~${option.mbQ8} MB q8)`
        : `~${option.mb} MB`;
      opt.textContent = `${option.label} Â· ${pesos} Â· ~${option.miou} mIoU`;
      opt.title = t("segnext.backbone.note", {
        name: option.label,
        mb: option.mb,
        miou: option.miou,
      });
    }
  }
  select.value = backboneAtual;
  select.setAttribute(
    "aria-label",
    t("segnext.backbone.help", { name: backboneLabel(backboneAtual) }),
  );
}

function backboneLabel(valor) {
  const achado = BACKBONES_SEGNEXT.find((b) => b.value === valor);
  return achado ? achado.label : BACKBONE_PADRAO;
}

// Wires the panel at init. The worker is created on the first run.
export function initSegnext() {
  // O backbone com que a sessÃ£o comeÃ§a depende do dispositivo: sem GPU, o mais
  // pequeno. A escolha nÃ£o Ã© guardada - cada visita comeÃ§a no padrÃ£o dela.
  //
  // O `navigator.gpu` pode EXISTIR e ser `undefined` (um browser que anuncia
  // a API e nÃ£o a entrega). Perguntar se a propriedade estÃ¡ lÃ¡ nÃ£o chega:
  // Ã© o objecto que conta. E um erro aqui matava o init inteiro da app -
  // o painel de segmentaÃ§Ã£o, o offline e tudo o que viesse depois ficavam
  // por inicializar.
  const gpu = typeof navigator !== "undefined" ? navigator.gpu : undefined;
  const temApiGpu = Boolean(gpu && typeof gpu.requestAdapter === "function");

  // A GPU DESTE APARELHO ja crashou o processo grafico numa visita anterior.
  // A marca nao impede a tentativa: o worker carrega primeiro o modelo na CPU
  // e so depois tenta a GPU, para a segmentacao comecar depressa.
  gpuCaiuNesteAparelho = gpuMorreuAqui();

  // O backbone com que a sessao comeca: com a API WebGPU presente, o melhor
  // (MSCAN-S); sem ela, o leve (MSCAN-T). O adaptador de verdade so e pedido
  // pelo worker DEPOIS de a CPU estar pronta: se nao houver GPU, a pagina
  // recebe `gpu-indisponivel` e passa ao leve.
  if (backboneAtual === BACKBONE_PADRAO) {
    setBackboneSegnext(backboneInicial(temApiGpu));
  }

  refreshSegnextLabels();

  // O aviso do modelo no palco e escrito a partir das mensagens da lingua
  // activa: quando o idioma muda, o aviso que estiver visivel muda com ele.
  document.addEventListener("handsight:locale", () => {
    if (estadoModelo !== "idle") renderAvisoModelo();
  });

  // Trocar o backbone Ã© trocar o modelo: a anÃ¡lise roda de novo com o peso novo.
  // Quem decide a fila Ã© o runSegnext â€” se o motor estiver ocupado, o pedido
  // espera em vez de se perder.
  document.getElementById("segnextBackbone")?.addEventListener("change", (event) => {
    backboneEscolhido = true;
    setBackboneSegnext(event.target.value);
    refreshSegnextLabels();
    runSegnext();
  });

  // O BATIMENTO DE ATIVIDADE. A GPU de fundo so sobe numa janela de ociosidade,
  // e o worker, sozinho, so ve os pedidos de segmentacao - mas o utilizador
  // toca, varre com as setas e lÃª a imagem sem pedir nada ao modelo. Sem este
  // aviso, a sessao WebGPU e o aquecimento podiam comecar no meio de uma
  // exploracao e travar a pagina sob as maos de quem a usa.
  instalaBatimentoDeAtividade();
}

// Manda ao worker, com limitacao de ritmo, o sinal de que ha maos a mexer. Os
// eventos sao os da maos (ponteiro, teclas, roda) e o "handsight:probe", que o
// sonifier dispara a cada sonda - incluindo as da leitura automatica, que nao
// passa por nenhum evento de ponteiro.
function instalaBatimentoDeAtividade() {
  let ultimoPulso = 0;
  const pulso = () => {
    const agora = Date.now();
    if (agora - ultimoPulso < 300) return;
    ultimoPulso = agora;
    try {
      worker?.postMessage({ type: "atividade" });
    } catch {
      // O worker pode estar a renascer: o pulso e so um aviso, perde-se.
    }
  };
  for (const tipo of ["pointerdown", "pointermove", "keydown", "wheel"]) {
    document.addEventListener(tipo, pulso, { passive: true, capture: true });
  }
  document.addEventListener("handsight:probe", pulso, { passive: true });
  // A VOZ tambem e atividade: a descricao da imagem comeca logo depois do
  // resultado e dura segundos, sem um unico evento de ponteiro. Enquanto a
  // sintese fala (ou tem uma frase na fila), o batimento continua - a GPU de
  // fundo nao sobe por cima da leitura.
  const voz = () => {
    try {
      const sintese = window.speechSynthesis;
      if (sintese && (sintese.speaking || sintese.pending)) pulso();
    } catch {
      // Sem sintese de voz: nao ha leitura para avisar.
    }
  };
  setInterval(voz, 400);

  // FOCO E VISIBILIDADE: enquanto o seletor de ficheiros nativo esta aberto a
  // janela perde o foco - e esse o momento em que a proxima imagem esta a ser
  // escolhida. A GPU nao pode comecar a subir agora; quando a janela volta a
  // ter foco, a contagem da ociosidade recomeca.
  const avisarFoco = () => {
    try {
      worker?.postMessage({ type: "atividade", foco: paginaAtiva() });
    } catch {
      // O worker pode estar a renascer: o aviso perde-se, o estado segue no
      // proximo evento.
    }
  };
  window.addEventListener("blur", () => {
    focoDaPagina = false;
    avisarFoco();
  });
  window.addEventListener("focus", () => {
    focoDaPagina = true;
    avisarFoco();
  });
  document.addEventListener("visibilitychange", avisarFoco);
}

// A carga dos pesos mal a app abre, sem esperar por uma imagem: o worker
// descarrega os pesos (se ainda nao estiverem na cache) e carrega o modelo
// PRIMEIRO na CPU; o palco e a voz avisam quando comeca e quando esta pronto.
// So depois de a CPU estar pronta o worker tenta a GPU, em segundo plano. Se
// uma analise ja correu antes disto, o worker ja tem o modelo e o pedido nao
// carrega nada.
export function precarregaSegnext() {
  return escolhaDoBackbone.then(() => {
    let w;
    try {
      w = ensureWorker();
    } catch {
      return;
    }
    try {
      w.postMessage({
        type: "preload",
        url: modeloUrl(backboneAtual),
        urlLeve: modeloUrl(BACKBONE_SEM_GPU),
        forcarCpu: gpuFalhou,
        temQ8: Boolean(BACKBONES_SEGNEXT.find((b) => b.value === backboneAtual)?.q8),
        cpuLeve: usaModeloLeveNaCpu(),
      });
    } catch {
      // Sem worker nao ha carga de arranque; a primeira analise trata disso.
    }
  });
}