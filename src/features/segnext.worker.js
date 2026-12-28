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
      if (!gpuMorta && !forcarCpu) {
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

// The model this request asked for: loaded, or taken from the cache.
//
// The pair (model, processor) is RETURNED, not kept in a global: two runs
// can be alive at the same time, and each one has to use ITS model. With a
// global, a load that finished in between changed the model under the run
// that was already inferindo.
async function ensureModel(url, run, forcarCpu, temQ8, urlLeve) {
  // In a browser the library refuses local files by default
  // (env.allowLocalModels is false outside Node): it only talks to the Hub.
  // The bundle lives on this app's own origin, so it is allowed here.
  env.allowLocalModels = true;
  // E sÃ³ ele: os quatro backbones vÃªm todos com a app, e um id que nÃ£o seja um
  // repositÃ³rio do Hub nunca deve virar um pedido Ã  rede. Sem esta linha, um
  // ficheiro local em falta era reportado como "invalid model ID" depois de a
  // biblioteca ainda tentar o Hub - uma mensagem que nÃ£o diz nada a quem estÃ¡
  // sem rede. Fechada a porta remota, o erro Ã© o que Ã©: o ficheiro nÃ£o estÃ¡.
  env.allowRemoteModels = false;
  // A cache dos pesos Ã© do service worker ("handsight-modelos-v1"), nÃ£o da
  // biblioteca: assim hÃ¡ UMA cÃ³pia dos 53 MB, e nÃ£o duas - e Ã© essa cache que
  // enche a instalaÃ§Ã£o da PWA antes de a app precisar do modelo.
  // A cache da biblioteca ficava a repetir o que o service worker jÃ¡ tem.
  env.useBrowserCache = false;
  // Os pesos vivem na cache do service worker. Por este adaptador a
  // biblioteca le-os de la - mesmo antes de o worker estar sob o controlo do
  // service worker - e nao cria a cache paralela dela.
  env.useCustomCache = true;
  env.customCache = cacheDosModelos;

  // JÃ¡ carregado nesta sessÃ£o: volta a usar, sem baixar nem parsear de novo.
  const guardado = MODELOS.get(url);
  if (guardado) return guardado;

  // A fila: esta carga espera que a anterior acabe. A promessa da fila Ã© a
  // da Ãºltima carga, e uma carga que falhou nÃ£o pÃ¡ra a seguinte.
  const minha = filaCargas.then(() => carregaModelo(url, run, forcarCpu, temQ8, urlLeve));
  filaCargas = minha.then(
    () => {},
    () => {},
  );
  return minha;
}

// The load itself. It only runs when the queue lets it, so two models are
// never loaded at the same time.
async function carregaModelo(url, run, forcarCpu, temQ8, urlLeve) {
  // Another round may have loaded it while this one waited in the queue.
  const guardado = MODELOS.get(url);
  if (guardado) return guardado;

  configurarWasm();

  const caps = await capacidadesDoDispositivo(forcarCpu);
  const adapter = forcarCpu || gpuMorta ? null : caps.adaptador;

  // CPU PRIMEIRO: a sessão WASM monta-se depressa e a segmentação começa a
  // funcionar já. A GPU é tentada por baixo, depois de a primeira resposta
  // sair (ver tentaGpuEmFundo): quando o modelo WebGPU fica pronto, as rodadas
  // seguintes passam a usá-lo. Num aparelho com GPU, o primeiro modelo na CPU
  // é o leve — é o que carrega mais depressa e o que cabe num telefone; a
  // GPU, quando ficar pronta, traz o backbone pedido.
  const urlCpu = adapter && urlLeve ? urlLeve : url;
  let dtype = await escolheDtype("wasm", temQ8, urlCpu);
  const options = { dtype, session_options: { ...OPCOES_SESSAO } };
  const registoUrl = urlCpu;

  const rotulo = urlCpu.split("/").filter(Boolean).pop() || urlCpu;

  // Os pesos (o ONNX e os dois JSON) para a cache ANTES de montar a sessão.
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
    detail: `Carregando ${rotulo} (pesos locais, ${dtype})`,
  }, run);

  // O que este adaptador sabe fazer. fp16 em WebGPU e OPCIONAL por placa: sem
  // a capacidade shader-fp16, um modelo em fp16 nao corre. Guarda-se a verdade
  // em vez de a adivinhar, e ela vem com a resposta (ver os tempos).
  if (adapter) {
    suporteFp16 = Boolean(adapter.features?.has?.("shader-fp16"));
    if (!descricaoGpu && adapter.info) {
      const i = adapter.info;
      descricaoGpu = [i.vendor, i.architecture, i.description]
        .filter(Boolean)
        .join(" ")
        .slice(0, 60);
    }
  }

  let carregado;
  try {
    post("status", {
      stage: "loading",
      detail: adapter
        ? "Carregando na CPU (a GPU é tentada a seguir)…"
        : "Sem GPU disponível, usando a CPU…",
    }, run);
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
    url: registoUrl,
    model: carregado[0],
    processor: carregado[1],
    // A precisao com que o modelo foi carregado (fp32 ou q8).
    dtype: dtype === "q8" ? "q8" : "fp32",
    device: "wasm",
    fp16: suporteFp16,
    gpu: descricaoGpu,
  };
  MODELOS.set(registoUrl, registo);
  // O modelo leve da CPU também responde pelo backbone pedido: a próxima
  // rodada não volta a carregar nada enquanto a GPU não fica pronta.
  if (registoUrl !== url) MODELOS.set(url, registo);
  return registo;
}

// ---- A GPU é tentada depois da CPU ----
//
// A primeira análise corre na CPU: a segmentação funciona depressa, sem
// esperar pela sessão WebGPU (que demora a montar e a compilar os shaders).
// Depois de a resposta da CPU sair, a GPU é tentada por baixo, sem segurar
// nenhuma rodada: quando o modelo WebGPU fica pronto, as rodadas seguintes
// passam a usá-lo. Se não houver adaptador ou a GPU não aceitar o modelo, a
// CPU que já está carregada continua a servir.
const gpuEmFundo = new Set();

function agendarGpuEmFundo(url) {
  if (!url || gpuMorta || gpuEmFundo.has(url)) return;
  gpuEmFundo.add(url);
  // Deixa a resposta da CPU sair primeiro.
  setTimeout(() => {
    tentaGpuEmFundo(url).catch(() => {});
  }, 60);
}

async function tentaGpuEmFundo(url) {
  if (gpuMorta) return;
  try {
    const caps = await capacidadesDoDispositivo(false);
    const adapter = caps.adaptador;
    if (!adapter || gpuMorta) return;
    suporteFp16 = Boolean(adapter.features?.has?.("shader-fp16"));
    if (!descricaoGpu && adapter.info) {
      const i = adapter.info;
      descricaoGpu = [i.vendor, i.architecture, i.description]
        .filter(Boolean)
        .join(" ")
        .slice(0, 60);
    }
    // A GPU usa sempre fp32: garante os pesos fp32 na cache sem avisos de
    // progresso (a leitura já está a funcionar na CPU).
    await garantirPesosNaCache(url, "fp32", runAtual, true).catch(() => {});
    const modeloP = AutoModelForSemanticSegmentation.from_pretrained(url, {
      dtype: "fp32",
      device: "webgpu",
      session_options: { ...OPCOES_SESSAO },
    });
    const carregado = await Promise.all([
      comRelogio(
        modeloP,
        TEMPO_LIMITE_GPU_CARGA_MS,
        "a GPU nao respondeu a tempo",
      ),
      AutoProcessor.from_pretrained(url),
    ]);
    if (gpuMorta) return;
    const actual = MODELOS.get(url);
    if (actual && actual.device === "webgpu") return;
    const gpuRegisto = {
      url,
      model: carregado[0],
      processor: carregado[1],
      dtype: "fp32",
      device: "webgpu",
      fp16: suporteFp16,
      gpu: descricaoGpu,
    };
    // A primeira inferência na GPU compila os shaders e pode levar alguns
    // segundos: faz-se já, em segundo plano, para a primeira análise que usar
    // a GPU ser rápida. Até lá, as rodadas continuam na CPU.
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
      return;
    }
    if (gpuMorta) return;
    MODELOS.set(url, gpuRegisto);
  } catch (error) {
    // A GPU não aceitou o modelo (ou não respondeu): fica a CPU, que já está
    // a servir. Se foi o driver que morreu, o sensor da página avisa e manda
    // a mensagem gpu-morreu ao worker.
    if (gpuMorreu(error)) gpuMorta = true;
  }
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
  const url = registo.url;
  const urlCpu = urlLeve || url;
  // A GPU morreu a serio. A memoria fica aqui, para a carga seguinte nao a
  // tentar outra vez, e a app e avisada para guardar a marca no aparelho.
  gpuMorta = true;
  post("gpu-morreu", { mensagem: "A GPU parou a meio" }, run);
  // O modelo pesado nao volta a ser usado: sai da tabela (para a proxima
  // rodada nao o encontrar como se ainda servisse) e o leve entra no lugar.
  // A sessao WebGPU que morreu NAO leva dispose(): no ort-web, libertar uma
  // sessao com o contexto perdido pode estragar a memoria WASM e a carga
  // seguinte na CPU falha com "memory access out of bounds". Sem a entrada na
  // tabela, o garbage collector liberta-a.
  if (MODELOS.get(url)?.model === registo.model) MODELOS.delete(url);
  const dtypeCpu = registo.dtype === "q8" ? "q8" : "fp32";
  if (urlCpu !== url) {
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
  const novo = { ...registo, url: urlCpu, model: modelo, processor: processador, device: "wasm" };
  MODELOS.set(urlCpu, novo);
  return novo;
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
  const { pixels, width, height, runId, url, urlLeve, forcarCpu, temQ8 } = pedido;
  // O id desta rodada fica preso a ela: dois pedidos sobrepostos (o ao vivo
  // pede um quadro enquanto o anterior ainda estÃ¡ a correr) trocavam as
  // respostas, e a app descartava a que estava Ã  espera.
  const run = runId;
  runAtual = run;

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
      registo = await ensureModel(url || "/models/segnext-mscan-b-ade20k", run, forcarCpu, temQ8, urlLeve);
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

    // A CPU respondeu: agora sim, tenta a GPU por baixo (uma vez por
    // backbone). Quando ela ficar pronta, a próxima rodada já corre nela.
    if (registo.device === "wasm" && !forcarCpu && !gpuMorta) {
      agendarGpuEmFundo(url);
    }
  } catch (error) {
    post("error", { message: textoDoErro(error) }, run);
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