// SegNeXt (ADE20K) in a background worker: the sixth segmentation engine, and
// the one with the cleanest licence.
//
// WHICH WEIGHTS
// -------------
// The architecture (MSCAN + LightHamHead), the ImageNet pretraining and the
// ADE20K fine-tuning are all the SegNeXt authors' own work (Guo et al.,
// NeurIPS 2022, repo Visual-Attention-Network/SegNeXt), Apache-2.0. No NVIDIA
// code and no NVIDIA weights anywhere in the chain - which is what separates it
// from the SegFormer engine of this app: those checkpoints build on NVIDIA's MiT
// pretraining, and OpenMMLab itself declared in 2022 that SegFormer was not
// commercially available.
//
// converted from the .pth checkpoints by the separate project
// a separate export project. Each bundle is verified against the PyTorch
// model (the largest difference measured was 2.4e-04) before it leaves there.
//
// THE HEAD RANDOMNESS, AND WHY IT WAS FIXED
// -----------------------------------------
// The Light-Ham head hides an NMF (matrix factorisation) whose bases are drawn
// with torch.rand on EVERY inference. Two consequences: the original PyTorch
// model is not deterministic (the same photograph gives slightly different
// masks on each run), and an exported ONNX bakes one single draw - never the one
// the verification reference used, which failed the export by ~2 logits.
// The converter sets rand_init=False, turning the bases into a registered
// buffer: deterministic, and the ONNX matches PyTorch (3.4e-05 for the T).
//
// WHAT COMES BACK
// ---------------
// Exactly the structure every other engine produces - one class per ADE20K
// label, one colour, a real softmax confidence - so the mask, the legend, Min
// area, Confidence, the sweep and the voice all work with no change. Two details
// specific to this architecture:
//   * the head outputs at 1/8 of the input (64x64 for a 512x512 input), not the
//     1/4 of the SegFormer head - the resample handles it;
//   * the head consumes only the last three stages (in_index=[1,2,3]).

import {
  env,
  AutoModelForSemanticSegmentation,
  AutoProcessor,
  RawImage,
} from "@huggingface/transformers";
import { PALETA } from "./segnextPalette.js";

// O WASM, configurado de verdade em vez de deixado ao acaso.
//
// O ort-web decide sozinho quantos threads usa e se liga o SIMD, e as duas
// decisÃµes sÃ£o mÃ¡s num telefone: ele pede tantos threads quantos nÃºcleos
// acha que existem - e um telefone de oito nÃºcleos com seis a meio de carga
// fica mais lento a acordar threads do que a usÃ¡-los. O SIMD Ã© ligado quando o
// navegador o tem, o que na prÃ¡tica Ã© sempre.
//
// Os threads precisam de SharedArrayBuffer, que precisa de isolamento de
// origem (COOP/COEP). O servidor de desenvolvimento e o de producao jÃ¡ o
// pedem (ver vite.config.js) - e e por isso que os pesos do modelo, que
// tambem vivem no mesmo sitio, nao raise problema nenhum. Onde o isolamento
// existir, os threads sao usados; onde nao existir (um servidor que nao
// mande os headers), o numero de threads e 1 - e so passa a quatro onde o
// isolamento existir. Pedir quatro sem ele nao ganha nada e enche a consola
// de avisos.
//
// O TELEFONE E O COMPUTADOR NAO SAO A MESMA MAQUINA.
//
// Medido num telemovel Android (2 nucleos grandes + 6 pequenos),
// com o MSCAN-T na CPU, tres inferencias cada:
//
//   threads | inferencia | pico do renderer
//       1   |   2,3 s    |  358 MB
//       2   |   1,4 s    |  335 MB   <- o mais rapido
//       3   |   3,2 s    |  329 MB
//       4   |   3,3 s    |  344 MB
//       6   |   2,7 s    |  333 MB
//       8   |   2,5 s    |  358 MB
//
// O que se ve e o oposto do que se espera: a partir do terceiro thread o
// trabalho cai para os nucleos PEQUENOS, que sao muito mais lentos, e o modelo
// fica MAIS LENTO do que com um thread so. Os dois nucleos grandes sao o que
// ha - e o `navigator.hardwareConcurrency` diz 8, que e o pior numero
// possivel para este aparelho.
//
// Medido num PC de muitos nucleos: 1 thread = 1,57 s, 2 = 0,96 s, 4 = 0,59 s,
// 8 = 0,48 s, 12 = 0,59 s, 16 = 0,49 s. Ate 8 e que rende; depois e plano.
//
// TRES LIMITES, E NENHUM E FIXO:
//
//   * o telefone: dois threads, e nao mais - e o optimum medido;
//   * a memoria: cada thread tem o seu arena, e o arena cresce com a
//     inferencia. Maquina com menos de 8 GiB fica com menos threads;
//   * os nucleos: NUNCA se usam todos. Dois ficam de reserva - um para a
//     interface do browser (que e o que o utilizador esta a olhar) e outro
//     para o resto do sistema. Usar todos os nucleos e o que faz um
//     computador parecer travado durante a analise.
//
// Um PC de 4 nucleos fica com 2 threads; um de 8, com 6; um de 28, com 8 (o
// tecto medido). Um telefone de 2 nucleos, com 1.
function numeroDeThreads(nucleos, memoriaGb, telefone) {
  if (telefone) {
    return Math.max(1, Math.min(2, nucleos - 1 || 1));
  }
  const teto = memoriaGb >= 8 ? 8 : memoriaGb >= 4 ? 4 : 2;
  // Dois nucleos de reserva: a interface e o sistema precisam deles.
  const disponiveis = Math.max(1, (nucleos || 4) - 2);
  return Math.max(1, Math.min(teto, disponiveis));
}

// O browser diz se e um telefone.
//
// A API de UA-CH (`navigator.userAgentData`) e o caminho limpo: o Chrome e o
// Edge em Android respondem com `mobile: true`, e no computador com `false`.
// Nos browsers que nao a tem (Firefox, Safari), cai no texto do UA.
function eTelefone() {
  try {
    if (typeof navigator === "undefined") return false;
    if (navigator.userAgentData && typeof navigator.userAgentData.mobile === "boolean") {
      return navigator.userAgentData.mobile;
    }
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
  } catch {
    return false;
  }
}

// O RELOGIO DA GPU
// =================
//
// No telefone, o driver Vulkan da Adreno crasha ao criar a sessao WebGPU.
// O Chrome reinicia o processo grafico - e a promessa da sessao pode ficar
// PENDURADA para sempre, sem rejeitar. Sem um relogio, a ronda ficava a
// espera e a mascara nunca aparecia.
//
// O relogio e generoso: criar a sessao e rapido (1-3 s) e uma inferencia
// WebGPU deste modelo tambem. Se o tempo passa sem resposta, e que a GPU
// morreu - e a ronda refeita na CPU, que e o que sempre acontece no
// telefone.
const TEMPO_LIMITE_GPU_CARGA_MS = 20000;
const TEMPO_LIMITE_GPU_INFERENCIA_MS = 45000;

// O AVISO DA PAGINA.
//
// A pagina tem um sensor da GPU (src/core/gpuSonda.js): quando o processo
// grafico do browser morre, o sensor avisa em um segundo. O worker esta
// nesse instante a espera da inferencia WebGPU - que nunca mais responde.
// A pagina manda-lhe o aviso, e o worker larga a ronda da GPU e refaze-a na
// CPU. E o caminho rapido; o relogio acima e a rede de seguranca.
let sinalGpuMorreu = null;

/** A pagina avisa que a GPU morreu: a ronda da GPU e abandonada. */
function gpuMorreuDoExterno() {
  if (sinalGpuMorreu) {
    const sinal = sinalGpuMorreu;
    sinalGpuMorreu = null;
    sinal();
  }
}

/** Uma promessa contra um relogio. */
function comRelogio(promessa, ms, mensagem) {
  let relogio = null;
  const espera = new Promise((_, rejeita) => {
    relogio = setTimeout(() => rejeita(new Error(mensagem)), ms);
  });
  return Promise.race([promessa, espera]).finally(() => {
    if (relogio) clearTimeout(relogio);
  });
}

/** A inferencia na GPU, contra o relogio e contra o aviso da pagina. */
function inferirNaGpu(promessa) {
  let relogio = null;
  const espera = new Promise((_, rejeita) => {
    relogio = setTimeout(
      () => rejeita(new Error("a GPU nao respondeu a tempo")),
      TEMPO_LIMITE_GPU_INFERENCIA_MS,
    );
  });
  const aviso = new Promise((_, rejeita) => {
    sinalGpuMorreu = () => rejeita(new Error("a GPU morreu a meio da analise"));
  });
  return Promise.race([promessa, espera, aviso]).finally(() => {
    if (relogio) clearTimeout(relogio);
    sinalGpuMorreu = null;
  });
}

// Quantos threads esta sessao vai usar. Fica registado para se poder ver - a
// app mostra-o nos dados da rodada, e da para confirmar no aparelho que a
// regra foi aplicada.
let threadsUsados = 0;

function configurarWasm() {
  try {
    const wasm = env.backends && env.backends.onnx && env.backends.onnx.wasm;
    if (!wasm) return;
    // O mesmo pedido, em comentario: os threads do WASM precisam de
    // SharedArrayBuffer, que precisa de isolamento de origem (COOP/COEP). O
    // servidor ja o pede; onde nao houver, o numero de threads e 1.
    const nucleos = (typeof navigator !== "undefined" && navigator.hardwareConcurrency) || 4;
    const memoriaGb = (typeof navigator !== "undefined" && navigator.deviceMemory) || 0;
    wasm.numThreads =
      typeof crossOriginIsolated !== "undefined" && crossOriginIsolated
        ? numeroDeThreads(nucleos, memoriaGb, eTelefone())
        : 1;
    if (wasm.simd !== undefined) wasm.simd = true;
    threadsUsados = wasm.numThreads;
  } catch {
    // Configurar Ã© um luxo: sem estes nÃºmeros o ort-web usa os seus.
  }
}

// The bundle is served by the app itself (public/models/<backbone>-ade20k), so
// it costs no Hub download and no Hub account. The path arrives with the
// request: the worker has no document to resolve a relative path against.

// One model per backbone, kept for the life of the page. Switching backbone
// does NOT dispose the previous one: killing a session that holds the GPU
// takes the adapter down for every engine (that is the rule of this app), and
// the weights are already on disk, so keeping them costs memory and nothing
// else. At most the four backbones the panel offers are ever loaded.
const MODELOS = new Map();
// A CPU fica sempre com a sua sessao guardada: e a que responde primeiro e a
// que continua a servir quando a GPU morre ou nao aceita o modelo. A GPU, quando
// fica pronta, entra em MODELOS por cima (a chave e o backbone pedido).
const MODELOS_CPU = new Map();

// The loads go one at a time, in a queue.
//
// Two requests that overlap - the user changed backbone while the previous
// model was still loading - used to SHARE one promise: the second request
// waited for the FIRST model's load, and then ran with it. The panel said
// MSCAN-T and the mask came from MSCAN-S, with nothing to say so.
//
// The queue is the promise of the last load: each request hangs its own load
// on it, so the second waits for the first to finish and then loads ITS
// model.
let filaCargas = Promise.resolve();

// What the plate can do. It is the same for every model: the adapter does
// not change from one backbone to the next.
let suporteFp16 = null;
let descricaoGpu = "";

// A GPU DESTE WORKER ja morreu.
//
// E o que acontece no telefone: o ort-web cria a sessao do WebGPU, o driver
// Vulkan da Adreno crasha dentro de `vkCreateComputePipelines`, e o Chrome
// reinicia o processo da GPU. Esse reinicio e o que faz a fotografia do palco
// desaparecer: o canvas 2D perde a superficie de desenho.
//
// A recuperacao dentro do worker (`recarregaNaCpu`) salva a RODADA, mas nao
// diz nada a app: a mascara aparece, e parece que tudo correu bem. A carga
// seguinte voltava a pedir o adaptador, a tentar o WebGPU, e a crashar o
// processo grafico outra vez - cada crash, uma reinicializacao da GPU e mais
// uma perda da foto.
//
// Por isso a memoria fica AQUI, no worker: a GPU morta nao e tentada outra
// vez enquanto este worker viver. A app e avisada, e guarda a marca no
// aparelho, para a proxima visita comecar ja na CPU.
let gpuMorta = false;
// O browser nao deu adaptador WebGPU neste worker. Nao e a GPU a morrer: e nao
// haver GPU (ou o browser nao a entregar). Fica-se na CPU e nao se volta a
// pedir o adaptador a cada backbone.
let gpuSemAdaptador = false;
// Estado da tentativa de subir para a GPU, por backbone: "pendente", "pronta"
// ou "falhou". Serve para nao repetir a tentativa e para saber se um modelo
// leve na CPU ainda pode responder por um backbone maior enquanto a GPU chega.
const gpuTentativas = new Map();
let gpuAquecendo = false;
// As tentativas de GPU correm uma de cada vez, pela ordem em que foram
// pedidas: duas sessoes WebGPU a nascer ao mesmo tempo (troca rapida de
// backbone) disputavam a mesma placa e a memoria.
let filaGpu = Promise.resolve();
// A subida para a GPU corre em segundo plano, mas nunca por cima de uma
// analise: no mesmo worker, criar a sessao WebGPU e a aquecimento (compilar os
// shaders) segura o processo grafico do browser durante segundos - e o
// processo grafico e PARTILHADO, trava-se a pagina inteira, não só este
// worker (medido: o mesmo acontece com a sessão numa worker separada, e matar
// a worker a meio não cancela a compilação já submetida). Sobreposto a uma
// rodada na CPU, fazia a pagina parar e a rodada passar de ~1 s para ~5 s. A
// GPU espera por isso uma janela de ociosidade antes de cada fase pesada:
// nenhuma rodada a correr, algum tempo sem pedidos e sem o utilizador a
// mexer (a pagina avisa com a mensagem "atividade": ponteiro, teclas, sondas
// da leitura, voz a falar e foco/visibilidade da janela).
let pedidosAtivos = 0;
let ultimaAtividade = 0;
const ESPERA_OCIOSA_MS = 2500;
// A pagina esta em foco e visivel? Com o seletor de ficheiros aberto (ou a
// aba escondida) o utilizador esta a meio de escolher a imagem que vem a
// seguir: a GPU nao pode comecar a subir nesse intervalo, ou a compilacao cai
// em cima do upload. A pagina avisa em blur/focus e visibilitychange.
let paginaEmFoco = true;
// A GPU de fundo so comeca a subir depois de a PRIMEIRA analise ter
// respondido. Antes disso a janela de ociosidade e a do arranque - o
// utilizador ainda nem tocou na app - e a sessao WebGPU e a compilacao dos
// shaders caem em cima da primeira imagem que ele escolhe: a pagina congela, a
// imagem parece nunca ser quantizada e a mascara fica parada a espera. A
// primeira analise responde sempre na CPU (depressa); a subida para a GPU vem
// depois, na janela de ociosidade.
let primeiraAnaliseRespondida = false;

function estaOcioso() {
  return (
    paginaEmFoco &&
    pedidosAtivos === 0 &&
    Date.now() - ultimaAtividade >= ESPERA_OCIOSA_MS
  );
}

// Espera ate haver uma janela de ociosidade. Volta false se a GPU ja nao
// interessa (morreu ou nao ha adaptador).
async function esperaOciosidade() {
  while (!gpuMorta && !gpuSemAdaptador) {
    if (estaOcioso()) return true;
    const falta = !paginaEmFoco
      ? 500
      : pedidosAtivos > 0
        ? 200
        : Math.max(80, ESPERA_OCIOSA_MS - (Date.now() - ultimaAtividade));
    await new Promise((resolve) => setTimeout(resolve, Math.min(falta, 500)));
  }
  return false;
}

// Every message carries the runId of the run that produced it: if the user
// switched engines in the middle, the app drops this answer without killing
// the worker - and the GPU with it, which is what leaves the next engine
// without an accelerator.
//
// The id is read per REQUEST and posted with the answer: one single global
// would tag an answer with the run that started after it, and the app would
// drop the answer it was waiting for.
let runAtual = 0;

function post(type, data, run = runAtual) {
  self.postMessage({ type, data: { ...data, runId: run } });
}

// O QUE O DISPOSITIVO SABE FAZER
// -------------------------------
// A precisao do modelo nao e uma preferencia: e uma consequencia do que a
// maquina sabe fazer.
//
//  * WebGPU: fp32. O QDQ (o formato do q8) nao e acelerado na GPU - o
//    ort-web desquantiza para fp32 antes de calcular - e o gpu ficaria com o
//    mesmo peso e a mesma velocidade. E a precisao que a conferencia mediu.
//
//  * WASM (a CPU): q8, quando o bundle o traz. O ort-web tem nucleos int8 (e
//    e o seu proprio padrao no CPU) e o ficheiro quantizado e um terco do
//    original: o download, a memoria e o tempo de carga poupam-se logo.
//
// A escolha e sempre uma TENTATIVA: se o bundle nao trouxer a versao
// quantizada, ou se ela nao carregar, a app volta ao fp32 sem alarcar
// ninguem.
async function capacidadesDoDispositivo(forcarCpu = false) {
  const caps = { adaptador: null, memoriaGb: 0, nucleos: 0 };
  try {
    caps.nucleos = (typeof navigator !== "undefined" && navigator.hardwareConcurrency) || 0;
    // A memoria que o browser diz que a maquina tem (Chrome e Edge). Nao
    // existe noutros: ai vale zero, e nenhuma escolha e feita por falta de
    // informacao.
    caps.memoriaGb = (typeof navigator !== "undefined" && navigator.deviceMemory) || 0;
  } catch {
    // Sem numeros: o dispositivo e tratado como o minimo.
  }
  try {
    if (typeof navigator !== "undefined" && "gpu" in navigator) {
      // A GPU ja morreu neste worker: nao se pede o adaptador. Pedi-lo acorda
      // o processo grafico, e acorda-lo e o que crashed o que se quer evitar.
      if (!gpuMorta && !forcarCpu && !gpuSemAdaptador) {
        // Com um relogio: se o processo grafico estiver a reiniciar, o
        // pedido pode ficar pendurado, e uma ronda a espera de um adaptador
        // que nao vem e uma ronda que nao acaba.
        caps.adaptador = await comRelogio(
          navigator.gpu.requestAdapter(),
          8000,
          "a GPU nao deu adaptador a tempo",
        );
      }
    }
  } catch {
    caps.adaptador = null;
  }
  return caps;
}

// A versao quantizada do bundle existe? A pergunta e feita ao servidor, e nao
// assumida: um servidor de aplicacao (Vite included) devolve a pagina HTML
// com um 200 para qualquer caminho que nao exista, e a biblioteca - que
// espera um ficheiro ONNX - tenta entao ler essa HTML como se fosse um modelo.
// Daqui nasce um erro que nao tem nada a ver com o que aconteceu.
//
// Por isso o ficheiro e procurado ANTES de tentar carrega-lo, e o tipo do que
// veio e verificado: so o "application/octet-stream" (ou o "onnx") conta.
async function ficheiroExiste(base, nome) {
  try {
    const resposta = await fetch(`${base}/onnx/${nome}`, { method: "HEAD" });
    if (!resposta.ok) return false;
    const tipo = (resposta.headers.get("content-type") || "").toLowerCase();
    return tipo.includes("onnx") || tipo.includes("octet-stream");
  } catch {
    return false;
  }
}

// A precisao consoante o dispositivo. `temQ8` diz se o bundle traz a versao
// quantizada: sem ela, nem se tenta.
async function escolheDtype(device, temQ8, base) {
  if (!temQ8) return "fp32";
  if (device !== "wasm") return "fp32";
  if (!(await ficheiroExiste(base, "model_quantized.onnx"))) return "fp32";
  return "q8";
}

// A cache dos pesos e a do service worker ("handsight-modelos-v1"). O
// transformers.js le e escreve nela por este adaptador: assim le os pesos
// locais mesmo antes de o worker estar sob o controlo do service worker, e
// nao cria a cache paralela da biblioteca.
const CACHE_MODELOS = "handsight-modelos-v1";

function chaveDaCache(chave) {
  try {
    return new URL(String(chave), self.location.href).href;
  } catch {
    return String(chave);
  }
}

function respostaDeModeloValida(resposta) {
  if (!resposta || !resposta.ok) return false;
  const tipo = (resposta.headers.get("content-type") || "").toLowerCase();
  // Um servidor de aplicacao devolve HTML com 200 para um ficheiro que nao
  // existe; isso nunca e um peso nem um JSON de configuracao.
  return !tipo.includes("text/html");
}

const cacheDosModelos = {
  async match(chave) {
    try {
      if (typeof caches === "undefined") return undefined;
      const cache = await caches.open(CACHE_MODELOS);
      const resposta = await cache.match(chaveDaCache(chave));
      return respostaDeModeloValida(resposta) ? resposta : undefined;
    } catch {
      return undefined;
    }
  },
  async put(chave, resposta) {
    try {
      if (typeof caches === "undefined") return;
      const cache = await caches.open(CACHE_MODELOS);
      await cache.put(chaveDaCache(chave), resposta);
    } catch {
      // Sem cache (modo privado, quota cheia): a carga segue com o que veio da rede.
    }
  },
};

// O computador, a pagina e o service worker partilham a mesma trava por
// ficheiro. Quem chega primeiro descarrega e guarda; os outros esperam e
// encontram o ficheiro na cache, sem o descarregar outra vez.
function comTravaDoModelo(href, fn) {
  const nome = `handsight-modelo:${href}`;
  if (
    typeof navigator !== "undefined" &&
    navigator.locks &&
    typeof navigator.locks.request === "function"
  ) {
    return navigator.locks.request(nome, fn);
  }
  return fn();
}

function cabecalhosSemCodificacao(resposta) {
  const cabecalhos = new Headers(resposta.headers);
  // O fetch ja descodificou o corpo. Um content-encoding que ficasse aqui
  // faria o browser tentar descodifica-lo outra vez quando o servir da cache.
  cabecalhos.delete("content-encoding");
  cabecalhos.delete("content-length");
  return cabecalhos;
}

async function garantirFicheiroNaCache(href, run, silencioso = false) {
  if (typeof caches === "undefined") return;
  let cache;
  try {
    cache = await caches.open(CACHE_MODELOS);
  } catch {
    return;
  }
  const existente = await cache.match(href).catch(() => null);
  if (respostaDeModeloValida(existente)) return;
  if (existente) await cache.delete(href).catch(() => {});

  await comTravaDoModelo(href, async () => {
    const agora = await cache.match(href).catch(() => null);
    if (respostaDeModeloValida(agora)) return;
    if (agora) await cache.delete(href).catch(() => {});
    let resposta;
    try {
      resposta = await fetch(href, {
        cache: "no-store",
        headers: { "x-handsight-prefetch": "1" },
      });
    } catch {
      throw new Error(`Failed to fetch ${href}`);
    }
    if (!resposta || !resposta.ok) {
      throw new Error(`Failed to fetch ${href} (HTTP ${resposta ? resposta.status : 0})`);
    }
    const tipo = (resposta.headers.get("content-type") || "").toLowerCase();
    if (tipo.includes("text/html")) {
      // Um servidor de aplicacao devolve HTML com 200 para um ficheiro que
      // nao existe; ler isso como modelo so daria um erro sem sentido.
      throw new Error(`Failed to fetch ${href}: Unexpected token '<'`);
    }
    const codificado = Boolean(resposta.headers.get("content-encoding"));
    const total = codificado ? 0 : Number(resposta.headers.get("content-length")) || 0;
    const grande = href.includes("/onnx/") || total >= 1048576;
    let carregados = 0;
    let ultimoAviso = 0;
    const avisar = (forcado) => {
      if (silencioso || !grande) return;
      const agora = Date.now();
      if (!forcado && agora - ultimoAviso < 200) return;
      ultimoAviso = agora;
      post("status", { stage: "downloading", loaded: carregados, total }, run);
    };
    const cabecalhos = cabecalhosSemCodificacao(resposta);
    let corpoPut;
    if (!resposta.body || typeof resposta.body.getReader !== "function") {
      let copia;
      try {
        copia = await resposta.arrayBuffer();
      } catch {
        throw new Error(`Failed to fetch ${href}`);
      }
      carregados = copia.byteLength;
      corpoPut = new Response(copia, {
        status: resposta.status,
        statusText: resposta.statusText,
        headers: cabecalhos,
      });
    } else {
      avisar(true);
      const leitor = resposta.body.getReader();
      const fluxo = new ReadableStream({
        async pull(controlador) {
          try {
            const { done, value } = await leitor.read();
            if (done) {
              controlador.close();
              return;
            }
            carregados += value.byteLength;
            avisar(false);
            controlador.enqueue(value);
          } catch (erro) {
            controlador.error(erro);
          }
        },
        cancel(motivo) {
          return leitor.cancel(motivo);
        },
      });
      corpoPut = new Response(fluxo, {
        status: resposta.status,
        statusText: resposta.statusText,
        headers: cabecalhos,
      });
    }
    try {
      await cache.put(href, corpoPut);
    } catch {
      // Sem espaco ou cache indisponivel: a carga segue pela rede, como antes.
    }
    if (grande) avisar(true);
  });
}

// Os tres ficheiros de um bundle (o peso e os dois JSON). Ficam todos na
// cache ANTES de o relogio da GPU comecar: assim o tempo de um download
// grande nunca e confundido com uma GPU que nao responde.
async function garantirPesosNaCache(url, dtype, run, silencioso = false) {
  const ficheiros = [
    "config.json",
    "preprocessor_config.json",
    dtype === "q8" ? "onnx/model_quantized.onnx" : "onnx/model.onnx",
  ];
  for (const nome of ficheiros) {
    const href = new URL(`${url}/${nome}`, self.location.href).href;
    await garantirFicheiroNaCache(href, run, silencioso);
  }
}

// Um modelo guardado serve esta carga? Um registo GPU nao serve quando a GPU
// ja morreu ou a pagina pediu CPU; um modelo leve da CPU guardado por baixo do
// backbone maior serve o arranque (cpuLeve) e enquanto a GPU esta a ser
// tentada, mas nao substitui um backbone escolhido a mao quando a GPU falhou.
function podeUsarGuardado(registo, url, forcarCpu, cpuLeve) {
  if (!registo) return false;
  if (registo.device === "webgpu" && (forcarCpu || gpuMorta)) return false;
  if (!cpuLeve && registo.url !== url) {
    // So o arranque automatico (ou a espera pela GPU) aceita o modelo leve
    // no lugar do backbone pedido. Com a GPU morta ou a CPU forcada, um
    // backbone escolhido a mao carrega os seus proprios pesos.
    return !forcarCpu && !gpuMorta && gpuTentativas.get(url) === "pendente";
  }
  return true;
}

// The model this request asked for: loaded, or taken from the cache.
//
// The pair (model, processor) is RETURNED, not kept in a global: two runs
// can be alive at the same time, and each one has to use ITS model. With a
// global, a load that finished in between changed the model under the run
// that was already inferindo.
async function ensureModel(url, run, forcarCpu, temQ8, urlLeve, cpuLeve = false) {
  // In a browser the library refuses local files by default
  // (env.allowLocalModels is false outside Node): it only talks to the Hub.
  // The bundle lives on this app's own origin, so it is allowed here.
  env.allowLocalModels = true;
  // E só ele: os quatro backbones vêm todos com a app, e um id que não seja um
  // repositório do Hub nunca deve virar um pedido à rede. Sem esta linha, um
  // ficheiro local em falta era reportado como "invalid model ID" depois de a
  // biblioteca ainda tentar o Hub - uma mensagem que não diz nada a quem está
  // sem rede. Fechada a porta remota, o erro é o que é: o ficheiro não está.
  env.allowRemoteModels = false;
  // A cache dos pesos é do service worker ("handsight-modelos-v1"), não da
  // biblioteca: assim há UMA cópia dos 53 MB, e não duas - e é essa cache que
  // enche a instalação da PWA antes de a app precisar do modelo.
  // A cache da biblioteca ficava a repetir o que o service worker já tem.
  env.useBrowserCache = false;
  // Os pesos vivem na cache do service worker. Por este adaptador a
  // biblioteca le-os de la - mesmo antes de o worker estar sob o controlo do
  // service worker - e nao cria a cache paralela dela.
  env.useCustomCache = true;
  env.customCache = cacheDosModelos;

  // Já carregado nesta sessão: volta a usar, sem baixar nem parsear de novo.
  const guardado = MODELOS.get(url);
  if (podeUsarGuardado(guardado, url, forcarCpu, cpuLeve)) {
    if (guardado.device === "wasm" && !forcarCpu) agendarGpuEmFundo(url);
    return guardado;
  }

  // A fila: esta carga espera que a anterior acabe. A promessa da fila é a
  // da última carga, e uma carga que falhou não pára a seguinte.
  const minha = filaCargas.then(() =>
    carregaModelo(url, run, forcarCpu, temQ8, urlLeve, cpuLeve),
  );
  filaCargas = minha.then(
    () => {},
    () => {},
  );
  return minha;
}

// The load itself. It only runs when the queue lets it, so two models are
// never loaded at the same time.
async function carregaModelo(url, run, forcarCpu, temQ8, urlLeve, cpuLeve = false) {
  // Another round may have loaded it while this one waited in the queue.
  const guardado = MODELOS.get(url);
  if (podeUsarGuardado(guardado, url, forcarCpu, cpuLeve)) {
    if (guardado.device === "wasm" && !forcarCpu) agendarGpuEmFundo(url);
    return guardado;
  }

  // CPU PRIMEIRO: nenhuma pergunta ao adaptador WebGPU acontece antes de a
  // sessao WASM estar pronta. O caminho leve e o arranque do backbone de
  // omissao (S): em aparelhos com GPU o S chega depois, em segundo plano; sem
  // GPU, o T e o que fica. Um backbone escolhido a mao carrega primeiro na
  // CPU com os seus proprios pesos.
  const urlCpu = cpuLeve && urlLeve ? urlLeve : url;
  const cpuGuardado = MODELOS_CPU.get(urlCpu);
  if (cpuGuardado) {
    MODELOS.set(urlCpu, cpuGuardado);
    if (urlCpu !== url) MODELOS.set(url, cpuGuardado);
    if (!forcarCpu) agendarGpuEmFundo(url);
    return cpuGuardado;
  }

  // A carga comeca aqui, depois da fila e da cache: quem espera por esta carga
  // ouve o aviso uma vez; quem chega depois encontra-a pronta e nao ouve nada.
  // Vai com runId 0 (fora de qualquer rodada): o aviso e do modelo, nao de uma
  // rodada que pode ser cancelada ou trocada a meio da carga.
  post("model", { state: "loading" }, 0);

  configurarWasm();

  let dtype = await escolheDtype("wasm", temQ8, urlCpu);
  const options = { dtype, session_options: { ...OPCOES_SESSAO } };
  const rotulo = urlCpu.split("/").filter(Boolean).pop() || urlCpu;

  // Os pesos (o ONNX e os dois JSON) para a cache ANTES de montar a sessao.
  try {
    await garantirPesosNaCache(urlCpu, dtype, run);
  } catch (error) {
    if (dtype !== "q8") throw error;
    dtype = "fp32";
    options.dtype = dtype;
    await garantirPesosNaCache(urlCpu, dtype, run);
  }

  post("status", {
    stage: "loading",
    detail: `Carregando ${rotulo} na CPU (pesos locais, ${dtype})`,
  }, run);

  let carregado;
  try {
    carregado = await Promise.all([
      AutoModelForSemanticSegmentation.from_pretrained(urlCpu, {
        ...options,
        device: "wasm",
      }),
      AutoProcessor.from_pretrained(urlCpu),
    ]);
  } catch (error) {
    if (dtype === "q8") {
      // O bundle nao traz a versao quantizada (ou ela nao carrega): volta ao
      // fp32, que esta sempre la. O erro original fica de fora - o que
      // interessa e que a app continue a funcionar.
      post("status", { stage: "loading", detail: "Sem pesos quantizados, usando precisão completa…" }, run);
      carregado = await Promise.all([
        AutoModelForSemanticSegmentation.from_pretrained(urlCpu, {
          dtype: "fp32",
          device: "wasm",
          session_options: { ...OPCOES_SESSAO },
        }),
        AutoProcessor.from_pretrained(urlCpu),
      ]);
      dtype = "fp32";
    } else {
      throw error;
    }
  }

  const registo = {
    url: urlCpu,
    model: carregado[0],
    processor: carregado[1],
    // A precisao com que o modelo foi carregado (fp32 ou q8).
    dtype: dtype === "q8" ? "q8" : "fp32",
    device: "wasm",
    fp16: suporteFp16,
    gpu: descricaoGpu,
  };
  MODELOS_CPU.set(urlCpu, registo);
  MODELOS.set(urlCpu, registo);
  // O modelo leve da CPU tambem responde pelo backbone maior enquanto a GPU
  // nao chega: a proxima rodada nao espera nem volta a carregar nada.
  if (urlCpu !== url) MODELOS.set(url, registo);
  // O modelo esta pronto: o aviso do palco passa a "carregado" e a voz diz.
  post("model", { state: "loaded", url: registo.url, device: "wasm" }, 0);

  // So agora, com a CPU pronta e a responder, se tenta a GPU.
  if (!forcarCpu) agendarGpuEmFundo(url);
  return registo;
}

// ---- A GPU e tentada depois da CPU ----
//
// A primeira sessao e sempre WASM (CPU): a segmentacao comeca a funcionar
// depressa, sem esperar pela sessao WebGPU nem pelos shaders. Depois de a
// CPU estar pronta, e em segundo plano, pede-se o adaptador WebGPU e carrega-se
// o modelo pedido para a GPU, com uma inferencia de aquecimento. Quando fica
// pronta, as rodadas seguintes usam a GPU. Se nao houver adaptador ou a GPU
// nao aceitar, a CPU que ja esta carregada continua a servir.
function agendarGpuEmFundo(url) {
  if (!url || gpuMorta || gpuSemAdaptador) return;
  if (!primeiraAnaliseRespondida) return;
  if (gpuTentativas.has(url)) return;
  const actual = MODELOS.get(url);
  if (actual && actual.device === "webgpu") return;
  gpuTentativas.set(url, "pendente");
  filaGpu = filaGpu
    .then(async () => {
      // Deixa a resposta da CPU sair primeiro.
      await new Promise((resolve) => setTimeout(resolve, 60));
      await tentaGpuEmFundo(url).catch(() => {
        gpuTentativas.set(url, "falhou");
      });
    })
    .catch(() => {
      // Uma tentativa que falhe nao pode prender as seguintes.
      gpuTentativas.set(url, "falhou");
    });
}

async function tentaGpuEmFundo(url) {
  if (gpuMorta || gpuSemAdaptador) {
    gpuTentativas.set(url, "falhou");
    return;
  }
  if (!(await esperaOciosidade())) {
    gpuTentativas.set(url, "falhou");
    return;
  }
  const caps = await capacidadesDoDispositivo(false);
  const adapter = caps.adaptador;
  if (!adapter) {
    // Nao ha GPU (ou o browser nao a entrega): nao e morte da GPU, nao se
    // marca o aparelho. A pagina troca o backbone de omissao pelo leve.
    gpuSemAdaptador = true;
    gpuTentativas.set(url, "falhou");
    post("gpu-indisponivel", {}, 0);
    return;
  }
  if (gpuMorta) {
    gpuTentativas.set(url, "falhou");
    return;
  }

  // O que este adaptador sabe fazer. fp16 em WebGPU e OPCIONAL por placa: sem
  // a capacidade shader-fp16, um modelo em fp16 nao corre. Guarda-se a verdade
  // em vez de a adivinhar, e ela vem com a resposta (ver os tempos).
  suporteFp16 = Boolean(adapter.features?.has?.("shader-fp16"));
  if (!descricaoGpu && adapter.info) {
    const i = adapter.info;
    descricaoGpu = [i.vendor, i.architecture, i.description]
      .filter(Boolean)
      .join(" ")
      .slice(0, 60);
  }

  let carregado;
  try {
    // A GPU usa sempre fp32. Os pesos sao garantidos na cache sem avisos de
    // progresso: a leitura ja esta a funcionar na CPU.
    await garantirPesosNaCache(url, "fp32", 0, true);
    // O download dos pesos pode ter demorado e o utilizador voltou a analisar
    // entretanto: a sessao WebGPU so nasce quando houver nova janela livre.
    if (!(await esperaOciosidade())) {
      gpuTentativas.set(url, "falhou");
      return;
    }
    const modeloP = AutoModelForSemanticSegmentation.from_pretrained(url, {
      dtype: "fp32",
      device: "webgpu",
      session_options: { ...OPCOES_SESSAO },
    });
    carregado = await Promise.all([
      comRelogio(
        modeloP,
        TEMPO_LIMITE_GPU_CARGA_MS,
        "a GPU nao respondeu a tempo",
      ),
      AutoProcessor.from_pretrained(url),
    ]);
  } catch (error) {
    // A GPU nao aceitou o modelo (ou nao respondeu): fica a CPU, que ja esta a
    // servir. Nao se avisa a pagina nem se marca o aparelho: uma falha
    // passageira nao e uma GPU morta.
    if (gpuMorreu(error)) gpuMorta = true;
    gpuTentativas.set(url, "falhou");
    return;
  }
  if (gpuMorta || gpuSemAdaptador) {
    gpuTentativas.set(url, "falhou");
    return;
  }

  const gpuRegisto = {
    url,
    model: carregado[0],
    processor: carregado[1],
    dtype: "fp32",
    device: "webgpu",
    fp16: suporteFp16,
    gpu: descricaoGpu,
  };

  // A primeira inferencia na GPU compila os shaders e pode levar alguns
  // segundos: faz-se ja, em segundo plano, para a primeira rodada que usar a
  // GPU ser rapida. Ate la, as rodadas continuam na CPU. Espera-se outra vez
  // pela janela livre: o aquecimento nao pode apanhar uma analise a meio.
  if (!(await esperaOciosidade())) {
    gpuTentativas.set(url, "falhou");
    return;
  }
  gpuAquecendo = true;
  try {
    const dummy = new Uint8ClampedArray(64 * 64 * 4).fill(128);
    const ent = await gpuRegisto.processor(new RawImage(dummy, 64, 64, 4));
    await comRelogio(
      gpuRegisto.model(ent),
      TEMPO_LIMITE_GPU_CARGA_MS,
      "a GPU nao respondeu a tempo",
    );
  } catch (error) {
    if (gpuMorreu(error)) gpuMorta = true;
    gpuTentativas.set(url, "falhou");
    return;
  } finally {
    gpuAquecendo = false;
  }
  if (gpuMorta) {
    gpuTentativas.set(url, "falhou");
    return;
  }
  MODELOS.set(url, gpuRegisto);
  gpuTentativas.set(url, "pronta");
}

function gpuMorreu(error) {
  const texto = String((error && error.message) || error);
  // O AbortError do mapAsync com "a valid external Instance reference no longer
  // exists" e o que a GPU do telefone lanca quando morre - ecra bloqueado, app
  // em segundo plano, GPU process reciclado. Ele chegava no meio de uma fase
  // que ja tinha try/catch proprio (a leitura dos logits), e ninguem o apanhava.
  return /webgpu|adapter|backend|DEVICE_REMOVED|requestDevice|gpu|external Instance reference|AbortError/i.test(
    texto,
  );
}

// The GPU died halfway: the model goes to the CPU. The old one is NOT disposed
// from memory (disposing takes the adapter down), but it is not used again:
// the CPU one takes its place in the table.
async function recarregaNaCpu(registo, run, urlLeve) {
  const urlOriginal = registo.url;
  const alvo = urlLeve || urlOriginal;
  // A GPU morreu a serio. A memoria fica aqui, para a carga seguinte nao a
  // tentar outra vez, e a app e avisada para guardar a marca no aparelho.
  gpuMorta = true;
  post("gpu-morreu", { mensagem: "A GPU parou a meio" }, run);

  // O modelo GPU que morreu sai da tabela: nao pode voltar a ser usado. A
  // sessao WebGPU que morreu NAO leva dispose(): no ort-web, libertar uma
  // sessao com o contexto perdido pode estragar a memoria WASM e a carga
  // seguinte na CPU falha com "memory access out of bounds". Sem a entrada na
  // tabela, o garbage collector liberta-a.
  for (const [chave, valor] of MODELOS) {
    if (valor.model === registo.model) MODELOS.delete(chave);
  }

  // A CPU ja pode ter o modelo leve carregado desde o arranque: nesse caso a
  // rodada continua logo nele, sem repetir o aviso de carga.
  let cpu = MODELOS_CPU.get(alvo) || MODELOS_CPU.get(urlOriginal);
  if (!cpu) {
    const urlCpu = alvo;
    const dtypeCpu = registo.dtype === "q8" ? "q8" : "fp32";
    post("model", { state: "loading" }, 0);
    if (urlCpu !== urlOriginal) {
      await garantirPesosNaCache(urlCpu, dtypeCpu, run);
    }
    post("status", { stage: "loading", detail: "A GPU parou no meio, usando a CPU..." }, run);
    const [modelo, processador] = await Promise.all([
      AutoModelForSemanticSegmentation.from_pretrained(urlCpu, {
        dtype: dtypeCpu,
        device: "wasm",
        session_options: { ...OPCOES_SESSAO },
      }),
      AutoProcessor.from_pretrained(urlCpu),
    ]);
    cpu = { ...registo, url: urlCpu, model: modelo, processor: processador, device: "wasm", dtype: dtypeCpu };
    MODELOS_CPU.set(urlCpu, cpu);
    MODELOS.set(urlCpu, cpu);
    post("model", { state: "loaded", url: urlCpu, device: "wasm" }, 0);
  } else {
    MODELOS.set(cpu.url, cpu);
  }
  // Depois de a GPU cair, o modelo leve responde tambem pelo backbone pedido:
  // a pagina troca o seletor para o leve, mas uma rodada que chegue antes disso
  // nao pode voltar a carregar o modelo pesado na CPU.
  MODELOS.set(urlOriginal, cpu);
  return cpu;
}

// A carga do modelo mal a app abre, sem esperar por uma analise: e a mesma
// carga de uma rodada (ensureModel), fora de qualquer rodada (runId 0).
//
// O worker avisa que comecou e que acabou (model) e o download aparece no
// aviso do palco (status). Se falhar, o erro vai com runId 0 e reiniciar: a
// pagina mostra-o e deita fora o worker, que fica envenenado pela primeira
// criacao de sessao falhada - a proxima analise recomeca com um worker novo.
async function preCarrega(pedido) {
  const { url, urlLeve, forcarCpu, temQ8, cpuLeve } = pedido;
  if (!url) return;
  try {
    await ensureModel(
      url,
      0,
      Boolean(forcarCpu),
      Boolean(temQ8),
      urlLeve,
      Boolean(cpuLeve),
    );
  } catch (error) {
    post("error", { message: textoDoErro(error), reiniciar: true }, 0);
  }
}

// Um worker que morre com uma promessa por apanhar deixa a app Ã  espera para
// sempre: a mÃ¡scara nunca mais aparece, e ninguÃ©m fica a saber porquÃª. Foi o
// que o telefone fez - o AbortError do GPUBuffer.mapAsync chegou no meio da
// leitura dos logits, uma fase sem try/catch prÃ³prio, e o worker calou-se. O
// wrapper transforma o que escapou na resposta de erro que a app sabe ler.
self.addEventListener("message", (event) => {
  const { type } = event.data || {};
  // A pagina viu a GPU morrer (o sensor dela). A ronda que estiver a correr
  // na GPU e abandonada, e a proxima corre na CPU.
  if (type === "gpu-morreu") {
    gpuMorta = true;
    gpuMorreuDoExterno();
    return;
  }
  // A pagina avisa que o utilizador esta a mexer - a tocar, a varrer com as
  // setas, a ler a imagem. A GPU de fundo espera por uma janela sem nada
  // disto, e os pedidos de segmentacao sozinhos nao chegam para a saber.
  if (type === "atividade") {
    if (typeof event.data.foco === "boolean") paginaEmFoco = event.data.foco;
    ultimaAtividade = Date.now();
    return;
  }
  // A carga de arranque: os pesos descem e o modelo fica em memoria antes de
  // qualquer fotografia ou camara.
  if (type === "preload") {
    preCarrega(event.data || {});
    return;
  }
  if (type !== "segment") return;
  segmenta(event.data || {}).catch((error) => {
    post("error", { message: textoDoErro(error) }, runAtual);
  });
});

// The two warnings the onnxruntime throws on every session ("Some nodes were
// not assigned to the preferred execution providers") say nothing the app does
// not say already: the device in use comes in the phases of the answer (webgpu
// or wasm) and the panel shows "Sem GPU disponÃ­vel, usando a CPUâ€¦" before it
// goes there. What is left in everyone's console is noise - and noise in a
// console hides the error that matters.
//
// The level is asked for when the session is created: `logSeverityLevel: 3`
// leaves only the errors. The property `env.backends.onnx.logLevel` - the way
// it used to be done - does not exist in this version of the library, and
// setting it did nothing at all.
const OPCOES_SESSAO = { logSeverityLevel: 3 };

function textoDoErro(error) {
  return String((error && error.message) || error).slice(0, 240);
}

// A promessa que mata o worker nÃ£o passa pelo `catch` de segmenta: o onnxruntime
// lanca o mapAsync DEPOIS de a ter iniciado, e a rejeiÃ§Ã£o nasce sem dono. Foi
// exactamente o que o telefone fez - "Uncaught (in promise) AbortError", e a
// mÃ¡scara nunca mais apareceu, porque a app nÃ£o ficou a saber de nada.
//
// Duas verdades da plataforma que este listener compensa:
//   * num worker existe `unhandledrejection`, e ele apanha o que escapou;
//   * mas do lado de fora, esse mesmo evento NÃƒO dispara o `error` do objeto
//     Worker - a app nÃ£o Ã© avisada por essa porta.
// Por isso a resposta de erro Ã©posta daqui: assim a app sabe sempre, e pode
// recomeÃ§ar sozinha em vez de esperar para sempre.
self.addEventListener("unhandledrejection", (event) => {
  event.preventDefault();
  post("error", { message: textoDoErro(event.reason) }, runAtual);
});

async function segmenta(pedido) {
  const { pixels, width, height, runId, url, urlLeve, forcarCpu, temQ8, cpuLeve } = pedido;
  // O id desta rodada fica preso a ela: dois pedidos sobrepostos (o ao vivo
  // pede um quadro enquanto o anterior ainda estÃ¡ a correr) trocavam as
  // respostas, e a app descartava a que estava Ã  espera.
  const run = runId;
  runAtual = run;
  // O aquecimento nao se interrompe a meio; a rodada espera por ele para nao
  // correr a inferencia em cima da compilacao dos shaders - que era o que
  // travava a pagina. O limite existe para o caso patologico de um
  // aquecimento pendurado (o relogio dele e de 20 s): passado este teto a
  // rodada corre na CPU de qualquer forma - lenta, mas responde. Enquanto
  // espera, o painel diz o que falta: um spinner mudo parecia a app encravada.
  if (gpuAquecendo) {
    post("status", { stage: "waiting", detail: "Preparando a aceleração gráfica…" }, run);
  }
  const esperaAquecimento = Date.now();
  while (gpuAquecendo && Date.now() - esperaAquecimento < 12000) {
    await new Promise((resolve) => setTimeout(resolve, 80));
  }
  pedidosAtivos += 1;
  ultimaAtividade = Date.now();

  // Os tempos de cada fase, um a um. O `ms` que jÃ¡ vinha na resposta media
  // sÃ³ o que vem DEPOIS do modelo - a leitura dos logits e o mapa de classes.
  // O tempo do modelo, que Ã© a suspeita de sempre, ninguÃ©m media.
  const tempos = {};
  let t = performance.now();

  try {
    // O MODELO desta rodada: o que foi pedido, nÃ£o o que estiver em cache de
    // outra. A carga tem o seu proprio try: quando ela falha, o worker fica
    // envenenado. A biblioteca guarda em memoria o estado da PRIMEIRA criacao
    // de sessao (o `wasmInitPromise`) e usa-o para as seguintes - se essa
    // primeira falhou, todas as outras falham com o mesmo erro, sem chegar a
    // tentar nada. O worker tem de morrer para a proxima ronda recomecar
    // limpa, e e isso que o `reiniciar` diz a pagina.
    let registo;
    try {
      registo = await ensureModel(
        url || "/models/segnext-mscan-b-ade20k",
        run,
        forcarCpu,
        temQ8,
        urlLeve,
        Boolean(cpuLeve),
      );
    } catch (error) {
      post("error", { message: textoDoErro(error), reiniciar: true }, run);
      return;
    }
    tempos.carga = performance.now() - t;
    post("status", { stage: "encoding", detail: "Preparando a imagemâ€¦" }, run);
    const image = new RawImage(pixels, width, height, 4);

    // A inferÃªncia inteira - preparar a imagem, correr o modelo e LER os
    // logits - Ã© uma sÃ³ fase para o efeito da recuperaÃ§Ã£o. A morte da GPU nÃ£o
    // respeita as fronteiras das funÃ§Ãµes: ela pode cair no mapAsync, jÃ¡ fora
    // do try do modelo, e aÃ­ sÃ³ refazendo tudo na CPU se safa a rodada.
    let inputs;
    let output;
    let small;
    t = performance.now();
    try {
      const tProc = performance.now();
      inputs = await registo.processor(image);
      tempos.processador = performance.now() - tProc;
      post("status", { stage: "segmenting", detail: "Procurando as classesâ€¦" }, run);
      // Na GPU, a inferencia corre contra o relogio e contra o aviso da
      // pagina: se a GPU morreu a meio, a ronda refeita-se na CPU.
      output =
        registo.device === "webgpu"
          ? await inferirNaGpu(registo.model(inputs))
          : await registo.model(inputs);
      small = argmaxAndConfidence(output.logits || output);
    } catch (error) {
      if (registo.device !== "webgpu" || (!gpuMorreu(error) && !gpuMorta)) throw error;
      registo = await recarregaNaCpu(registo, run, urlLeve);
      const tProc = performance.now();
      inputs = await registo.processor(image);
      tempos.processador = performance.now() - tProc;
      output = await registo.model(inputs);
      small = argmaxAndConfidence(output.logits || output);
    }
    tempos.modelo = performance.now() - t;
    // Em que dispositivo o modelo correu. A volta ser maior que a soma das
    // fases, ou o modelo custar 119 ms, pode ser so o motor a cair na CPU.
    tempos.dispositivo = registo.device;
    tempos.precisao = registo.dtype;
    tempos.threads = threadsUsados;
    tempos.fp16 = registo.fp16;
    tempos.gpu = registo.gpu;
    const started = Date.now();

    // The model works at its own size; the mask is drawn at the frame's.
    const ids = resampleIds(small.ids, small.width, small.height, width, height);
    const confidence = resampleConfidence(
      small.confidence,
      small.width,
      small.height,
      width,
      height,
    );

    // The names come from the model, and the colours from this palette: one
    // class, one colour, like every other engine.
    const id2label = registo.model.config?.id2label || {};
    const classNames = [];
    for (let c = 0; c < small.numClasses; c += 1) {
      classNames.push(String(id2label[c] ?? c).trim() || `class ${c}`);
    }

    const totalPixels = width * height;
    const segmentationMap = new Uint8ClampedArray(totalPixels * 4);
    const confidenceMap = new Float32Array(totalPixels);
    const classMap = new Int32Array(totalPixels);
    const confidenceSums = new Map();
    const confidenceCounts = new Map();
    const usedColors = new Map();

    for (let pixel = 0; pixel < totalPixels; pixel += 1) {
      const classId = ids[pixel];
      const color = PALETA[classId % PALETA.length];
      const offset = pixel * 4;

      segmentationMap[offset] = color[0];
      segmentationMap[offset + 1] = color[1];
      segmentationMap[offset + 2] = color[2];
      segmentationMap[offset + 3] = 255;

      confidenceMap[pixel] = Math.max(0, Math.min(1, confidence[pixel]));
      classMap[pixel] = classId;

      const key = colorKey(color[0], color[1], color[2]);
      confidenceSums.set(key, (confidenceSums.get(key) || 0) + confidenceMap[pixel]);
      confidenceCounts.set(key, (confidenceCounts.get(key) || 0) + 1);
      if (!usedColors.has(key)) usedColors.set(key, classNames[classId] || `class ${classId}`);
    }

    const legend = {};
    for (const [key, name] of usedColors) {
      legend[name] = [(key >> 16) & 255, (key >> 8) & 255, key & 255];
    }

    const confidenceByColor = new Map();
    for (const [key, count] of confidenceCounts) {
      confidenceByColor.set(key, confidenceSums.get(key) / count);
    }

    const ms = Date.now() - started;

    post("result", {
      legend,
      height,
      width,
      segmentationMap,
      confidenceMap,
      classMap,
      classNames,
      confidenceByColor,
      ms,
      classes: classNames.length,
      tempos,
    }, run);
    // A primeira analise ja respondeu, sempre na CPU. So agora a GPU de fundo
    // pode comecar a subir - e espera pela janela de ociosidade, que agora
    // inclui a leitura em voz alta da descricao.
    primeiraAnaliseRespondida = true;
    if (!forcarCpu) agendarGpuEmFundo(url || "/models/segnext-mscan-b-ade20k");
  } catch (error) {
    post("error", { message: textoDoErro(error) }, run);
  } finally {
    pedidosAtivos = Math.max(0, pedidosAtivos - 1);
    ultimaAtividade = Date.now();
  }
}

// One colour per class, 150 distinct ones (segnextPalette.js): the legend,
// the filters and the description are keyed by colour, so two classes sharing
// a colour were merged into one row and the second one vanished from the
// legend and the sentence.
function colorKey(r, g, b) {
  return (r << 16) | (g << 8) | b;
}

// Argmax + softmax at the model's own resolution. The logits arrive as NCHW -
// the CLASS is the slow index: pixel p, class c lives at c * (H*W) + p. Reading
// them pixel-major is the mistake that once produced ~1% for all 150 classes.
function argmaxAndConfidence(logits) {
  const data = logits.data;
  const [, numClasses, height, width] = logits.dims;
  const total = height * width;
  const ids = new Int32Array(total);
  const confidence = new Float32Array(total);

  for (let pixel = 0; pixel < total; pixel += 1) {
    let best = 0;
    let bestValue = -Infinity;
    for (let c = 0; c < numClasses; c += 1) {
      const value = data[c * total + pixel];
      if (value > bestValue) {
        bestValue = value;
        best = c;
      }
    }
    let sum = 0;
    for (let c = 0; c < numClasses; c += 1) {
      sum += Math.exp(data[c * total + pixel] - bestValue);
    }
    ids[pixel] = best;
    confidence[pixel] = 1 / sum;
  }

  return { ids, confidence, width, height, numClasses };
}

// Nearest-neighbour of the class ids, the same way DeepLab resizes its own.
function resampleIds(ids, srcWidth, srcHeight, dstWidth, dstHeight) {
  const out = new Int32Array(dstWidth * dstHeight);
  for (let y = 0; y < dstHeight; y += 1) {
    const sy = Math.min(srcHeight - 1, Math.floor((y * srcHeight) / dstHeight));
    for (let x = 0; x < dstWidth; x += 1) {
      const sx = Math.min(srcWidth - 1, Math.floor((x * srcWidth) / dstWidth));
      out[y * dstWidth + x] = ids[sy * srcWidth + sx];
    }
  }
  return out;
}

// Bilinear resample of the confidence, the same way DeepLab resizes its own.
function resampleConfidence(values, srcWidth, srcHeight, dstWidth, dstHeight) {
  const out = new Float32Array(dstWidth * dstHeight);
  for (let y = 0; y < dstHeight; y += 1) {
    const fy = (y * (srcHeight - 1)) / Math.max(1, dstHeight - 1);
    const y0 = Math.min(srcHeight - 1, Math.floor(fy));
    const y1 = Math.min(srcHeight - 1, y0 + 1);
    const wy = fy - y0;
    for (let x = 0; x < dstWidth; x += 1) {
      const fx = (x * (srcWidth - 1)) / Math.max(1, dstWidth - 1);
      const x0 = Math.min(srcWidth - 1, Math.floor(fx));
      const x1 = Math.min(srcWidth - 1, x0 + 1);
      const wx = fx - x0;
      const top = values[y0 * srcWidth + x0] * (1 - wx) + values[y0 * srcWidth + x1] * wx;
      const bottom = values[y1 * srcWidth + x0] * (1 - wx) + values[y1 * srcWidth + x1] * wx;
      out[y * dstWidth + x] = top * (1 - wy) + bottom * wy;
    }
  }
  return out;
}