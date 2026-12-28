// Os pesos dos modelos, guardados para quando não há rede.
//
// A app instala-se como PWA e funciona sem rede: os pesos do MSCAN-T (17 MB) e
// do MSCAN-S (53 MB) são buscados durante a INSTALAÇÃO, pelo service worker
// (ver sw.js). Quando a app abre, este módulo confere se eles chegaram - e
// se faltou algum (uma instalação interrompida, uma ligação que caiu a meio),
// acaba o serviço em segundo plano.
//
// Não há botão: o utilizador não tem de pedir nada. A app fica pronta para
// segmentar sem rede, que é o que se espera de uma app instalada.
//
// A cache é do service worker e não da biblioteca (a do transformers.js): com
// as duas, cada peso estava guardado duas vezes. Ver sw.js e segnext.worker.js.

import { t } from "../core/i18n.js";
import { showStatus } from "../core/pipeline.js";

// O mesmo nome que o service worker usa. Se um dos dois mudar, o outro
// precisa de mudar também - e a cache antiga fica ali, a ocupar espaço.
const CACHE = "handsight-modelos-v1";

// A mesma trava do service worker e do worker de segmentacao (o nome e o URL
// absoluto do ficheiro). Evita que a pagina e o worker descarreguem os mesmos
// 53 MB ao mesmo tempo: quem chega primeiro guarda, os outros encontram.
const TRAVA_MODELO = "handsight-modelo:";

function comTravaDoModelo(href, fn) {
  const locks = typeof navigator !== "undefined" && navigator.locks;
  if (locks && typeof locks.request === "function") {
    return locks.request(`${TRAVA_MODELO}${href}`, fn);
  }
  return fn();
}

// Os ficheiros de cada backbone: a configuração, o processador e os pesos.
const FICHEIROS = ["config.json", "preprocessor_config.json", "onnx/model.onnx"];

// Os dois que interessam: o T é o que corre nos telefones (sem GPU) e o S é o
// de omissão. Os outros dois (106 MB e 187 MB) são para quem os pedir - e
// ficam guardados quando a primeira segmentação os usa.
export const BACKBONES_OFFLINE = ["segnext-mscan-t", "segnext-mscan-s"];

const PESOS = {
  "segnext-mscan-t": 17,
  "segnext-mscan-s": 53,
};

function urlDe(backbone, ficheiro) {
  return new URL(`models/${backbone}-ade20k/${ficheiro}`, document.baseURI).href;
}

function nomeDe(backbone) {
  return backbone.replace("segnext-mscan-", "MSCAN-");
}

// O que já está na cache: a lista de backbones completos (todos os ficheiros
// guardados) e os que estão a meio.
export async function estadoOffline() {
  // Sem service worker não há offline: a cache sozinha não serve de nada
  // quando não há quem a sirva. E o service worker só existe em contexto
  // seguro (https ou localhost) - num IP da rede local, não.
  if (!("caches" in window) || !("serviceWorker" in navigator)) {
    return { prontos: [], aMeio: [], suportado: false };
  }
  let cache;
  try {
    cache = await caches.open(CACHE);
  } catch {
    return { prontos: [], aMeio: [], suportado: false };
  }
  const prontos = [];
  const aMeio = [];
  for (const backbone of BACKBONES_OFFLINE) {
    let completos = true;
    let algum = false;
    for (const ficheiro of FICHEIROS) {
      const guardado = await cache.match(urlDe(backbone, ficheiro));
      if (guardado) algum = true;
      else completos = false;
    }
    if (completos) prontos.push(backbone);
    else if (algum) aMeio.push(backbone);
  }
  return { prontos, aMeio, suportado: true };
}

// Um backbone já está inteiro na cache? É a pergunta da abertura: enquanto os
// três ficheiros não estiverem lá, a marca fica e o estado diz "CARREGANDO".
// A resposta é lida da mesma cache que o service worker enche, por isso não
// interessa quem está a descarregar - o service worker ou o painel.
export async function modeloEmCache(backbone) {
  if (!backbone || !("caches" in window)) return false;
  try {
    const cache = await caches.open(CACHE);
    for (const ficheiro of FICHEIROS) {
      if (!(await cache.match(urlDe(backbone, ficheiro)))) return false;
    }
    return true;
  } catch {
    return false;
  }
}

// Descarrega os pesos de um backbone para a cache do service worker.
//
// O progresso vem em MB, porque é assim que o painel fala de pesos. O
// ficheiro grande é o ONNX: os dois JSON contam como quase nada, e por isso o
// progresso deles não se nota.
export async function guardaModelo(backbone, aoProgredir) {
  if (!("caches" in window)) throw new Error("sem cache");
  const cache = await caches.open(CACHE);
  const total = PESOS[backbone] || 0;
  let bytes = 0;
  const progresso = () => {
    if (!aoProgredir) return;
    // O progresso é em MB, como o resto do painel fala de pesos.
    aoProgredir({ backbone, feitos: Math.round(bytes / (1024 * 1024)), total });
  };
  for (const ficheiro of FICHEIROS) {
    const url = urlDe(backbone, ficheiro);
    await comTravaDoModelo(url, async () => {
      // Já está guardado? Não se volta a buscar.
      const guardado = await cache.match(url);
      if (guardado) {
        if (ficheiro.endsWith(".onnx")) {
          // Já estava cá: o progresso não andou, mas este ficheiro conta.
          bytes += total * 1024 * 1024;
          progresso();
        }
        return;
      }
      const resposta = await fetch(url, {
        cache: "no-store",
        // Quem esta a encher a cache guarda o ficheiro; o service worker so
        // encaminha (ver serveModelo em public/sw.js).
        headers: { "x-handsight-prefetch": "1" },
      });
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
      const tipo = (resposta.headers.get("content-type") || "").toLowerCase();
      if (tipo.includes("text/html")) throw new Error(`HTTP ${resposta.status} (HTML)`);
      // O corpo é lido pedaço a pedaço para o progresso ser honesto: um
      // ficheiro de 53 MB que aparecesse de uma vez daria um progresso que
      // salta de 0 para 100.
      const copia = await corpoComProgresso(resposta, (n) => {
        bytes += n;
        progresso();
      });
      await cache.put(url, copia);
    });
  }
  return backbone;
}

// Lê o corpo em pedaços e devolve uma Response nova com o mesmo conteúdo.
//
// O "Content-Length" é o mesmo: sem ele, a biblioteca que lê o modelo depois
// não saberia quanto espera, e o browser podia servir a resposta truncada.
async function corpoComProgresso(resposta, aoLer) {
  if (!resposta.body || !resposta.body.getReader) return resposta;
  const leitor = resposta.body.getReader();
  const partes = [];
  let total = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    partes.push(value);
    total += value.byteLength;
    aoLer(value.byteLength);
  }
  const headers = new Headers(resposta.headers);
  // O fetch ja descodificou o corpo; manter o content-encoding faria o
  // browser tentar descodifica-lo outra vez quando servisse a cache.
  headers.delete("Content-Encoding");
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/octet-stream");
  }
  headers.set("Content-Length", String(total));
  return new Response(new Blob(partes), {
    status: resposta.status,
    statusText: resposta.statusText,
    headers,
  });
}

// O espaço que falta: 70 MB é muito, e um telefone com o armazenamento
// cheio recusa o download no meio - aí é que o progresso é mais útil.
async function espacoLivre() {
  if (!navigator.storage?.estimate) return null;
  try {
    const { quota = 0, usage = 0 } = await navigator.storage.estimate();
    return quota - usage;
  } catch {
    return null;
  }
}

// O estado que o painel mostra, em texto.
export function textoDoEstado(estado, aGuardar, progresso) {
  if (!estado.suportado) return t("seg.offline.unsupported");
  if (aGuardar) {
    return t("seg.offline.saving", {
      name: nomeDe(progresso.backbone),
      done: progresso.feitos,
      total: progresso.total,
    });
  }
  if (estado.prontos.length === BACKBONES_OFFLINE.length) return t("seg.offline.ready");
  if (estado.prontos.length) {
    return t("seg.offline.partial", {
      saved: estado.prontos.map(nomeDe).join(", "),
      missing: BACKBONES_OFFLINE.filter((b) => !estado.prontos.includes(b)).map(nomeDe).join(", "),
    });
  }
  if (estado.aMeio.length) return t("seg.offline.half", { name: estado.aMeio.map(nomeDe).join(", ") });
  return t("seg.offline.none");
}

// O painel: a nota diz o que está guardado. Não há botão - o utilizador não
// tem de pedir nada, e a app fica pronta sem rede sozinha.
export function initOfflineModelos() {
  const nota = document.getElementById("segOfflineNote");
  if (!nota) return;

  let estado = { prontos: [], aMeio: [], suportado: true };
  let aGuardar = false;
  let progresso = { backbone: "", feitos: 0, total: 0 };

  function pinta() {
    nota.textContent = textoDoEstado(estado, aGuardar, progresso);
  }

  async function atualiza() {
    estado = await estadoOffline();
    pinta();
  }

  async function guardaFalta() {
    if (aGuardar) return;
    // O espaço: 70 MB é muito para um telefone. Se não há lugar, a app
    // avisa em vez de deixar o download morrer a meio sem explicação.
    const livre = await espacoLivre();
    const preciso = BACKBONES_OFFLINE.filter((b) => !estado.prontos.includes(b)).reduce(
      (soma, b) => soma + (PESOS[b] || 0) * 1024 * 1024,
      0,
    );
    if (livre !== null && livre < preciso) {
      nota.textContent = t("seg.offline.noSpace", { need: Math.round(preciso / (1024 * 1024)) });
      return;
    }
    aGuardar = true;
    for (const backbone of BACKBONES_OFFLINE) {
      if (estado.prontos.includes(backbone)) continue;
      progresso = { backbone, feitos: 0, total: PESOS[backbone] || 0 };
      pinta();
      try {
        await guardaModelo(backbone, (p) => {
          progresso = p;
          pinta();
        });
      } catch (erro) {
        aGuardar = false;
        const mensagem = erro && erro.message ? erro.message : String(erro);
        nota.textContent = t("seg.offline.error", { error: mensagem });
        await atualiza();
        return;
      }
    }
    aGuardar = false;
    await atualiza();
    if (estado.prontos.length === BACKBONES_OFFLINE.length) {
      // Não passa por cima de um aviso que esteja na linha de estado (uma
      // foto acabada de tirar, um erro da câmara): o "modelos guardados" é
      // informação de fundo.
      const linha = document.getElementById("status");
      if (!linha || !linha.textContent) showStatus(t("seg.offline.ready"), 2600);
    }
  }

  // O painel muda de idioma como o resto: a nota.
  document.addEventListener("handsight:locale", () => {
    pinta();
  });

  atualiza().then(() => {
    void arrancaOffline(estado, guardaFalta);
    // A nota segue o que o service worker esta a fazer: enquanto ele busca
    // os pesos, o estado muda por baixo e a nota ficava parada no "ainda não
    // há modelos guardados".
    vigiaDoEstado(atualiza);
  });
}

// O estado muda por baixo (é o service worker que busca os pesos), e a nota
// tem de o acompanhar. A vigia é curta: um minuto chega para os 70 MB, e
// depois o estado ja está assente.
//
// A função deactualizar vem de fora: a que pinta a nota vive dentro de
// `initOfflineModelos`, e sem a passar por parametro esta funcao nem
// encontrava a variável.
function vigiaDoEstado(atualiza) {
  let voltas = 30;
  const timer = setInterval(async () => {
    voltas -= 1;
    if (voltas <= 0) {
      clearInterval(timer);
      return;
    }
    await atualiza();
  }, 2000);
}

// O arranque: quando a app abre, o service worker está a controlar a página
// (é ele que guarda e serve os pesos) e ainda falta algum modelo, o
// download acaba-se em segundo plano.
//
// Sem o service worker não há offline - a cache sozinha não serve de nada
// quando a app é aberta por um IP da rede local, que não é contexto seguro.
// Nesse caso a nota diz o que se passa e não se baixa 70 MB para nada.
async function arrancaOffline(estado, guardaFalta) {
  if (!("serviceWorker" in navigator)) return;
  if (!estado.suportado) return;
  if (estado.prontos.length === BACKBONES_OFFLINE.length) return;
  if (!navigator.onLine) return;

  // O worker regista-se no "load" e toma conta da página pouco depois
  // (`clients.claim`). Sem controlador ainda não há cache que sirva.
  try {
    await navigator.serviceWorker.ready;
  } catch {
    return;
  }
  if (!navigator.serviceWorker.controller) {
    await new Promise((resolve) => {
      const limite = setTimeout(resolve, 3000);
      navigator.serviceWorker.addEventListener(
        "controllerchange",
        () => {
          clearTimeout(limite);
          resolve();
        },
        { once: true },
      );
    });
  }
  if (!navigator.serviceWorker.controller) return;
  // O estado TEM de ser lido agora: enquanto se esperava pelo worker, ele
  // pode ter buscado os pesos todos. Sem esta releitura, a página ia buscar
  // os mesmos 70 MB outra vez - e os dois a descarregar o mesmo ficheiro ao
  // mesmo tempo.
  const agora = await estadoOffline();
  if (agora.prontos.length === BACKBONES_OFFLINE.length) return;
  showStatus(t("seg.offline.starting"), 3000);
  await guardaFalta();
}
