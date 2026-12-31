// O service worker da HandSight: TUDO o que a app precisa para arrancar fica
// guardado no install - o HTML, os assets do build (o JS, o CSS, as fontes, a
// fotografia de fundo, os workers e o WASM), os ícones e o manifest.
// A app inteira abre sem rede, incluindo a segmentação.
//
// Os pesos dos modelos da segmentação (360 MB no total, 53 MB só do backbone
// por omissão) têm uma cache só deles: "handsight-modelos-v1". Assim que um
// backbone é baixado - na primeira segmentação, ou a pedido, pelo botão
// "Guardar para offline" do painel - ele fica guardado, e a app segmenta
// sem rede a partir daí.
//
// As regras:
//
//   - navegação (o HTML): primeiro a rede, com o HTML guardado por baixo.
//     Quem está offline abre a app na mesma; quem está online recebe sempre a
//     versão nova;
//   - assets com nome medido (JS, CSS, fontes, as imagens do projeto):
//     guardados primeiro, actualizados por baixo. O nome deles muda quando o
//     conteúdo muda, portanto uma cópia velha nunca é servida por engano;
//   - modelos: a cache deles, servida do que já está guardado. É o que faz a
//     app funcionar sem rede depois da primeira vez;
//   - tudo o que for de outra origem: rede, e ponto.
//
// A lista dos assets do build vem de `sw-assets.json`, escrito pelo plugin do
// Vite a cada build (ver vite.config.js): os nomes levam um hash, e nenhuma
// lista escrita à mão poderia estar certa.
//
// O worker só é registado em produção (ver src/features/pwa.js): com o servidor
// de desenvolvimento a app muda a cada gravação, e um cache aí só ia fazer
// batota.

// A versao do casco. Sobe de numero quando o build muda: e o que faz o
// browser instalar o worker de novo, e o worker novo volta a guardar os
// assets do build novo (a lista vem do `sw-assets.json`, com os hashes
// certos). Sem esta subida, a PWA instalada continuaria a servir o build
// antigo - e o novo nunca entraria na cache.
//
// A cache dos MODELOS tem versao propria e NAO e apagada aqui: os 70 MB dos
// pesos sao preciosos e nao mudam a cada build.
const CACHE = "handsight-shell-v44";

// Os pesos dos modelos. Cache separada da do casco: os pesos mudam de longe
// em longe e valem 70 MB - não é para irem para dentro com o casco e
// desaparecerem a cada actualização da app.
const CACHE_MODELOS = "handsight-modelos-v1";

// A mesma trava que o worker de segmentacao e a pagina usam (`navigator.locks`),
// com o URL absoluto do ficheiro como nome. Quem chega primeiro descarrega e
// guarda; os outros esperam e encontram o ficheiro na cache, sem baixar outra
// vez os mesmos 53 MB. O prefixo tem de ser igual nos tres sitios.
const TRAVA_MODELO = "handsight-modelo:";

function comTravaDoModelo(href, fn) {
  const locks = typeof navigator !== "undefined" && navigator.locks;
  if (locks && typeof locks.request === "function") {
    return locks.request(`${TRAVA_MODELO}${href}`, fn);
  }
  return fn();
}

// O mínimo para a app abrir sozinha, sem rede.
const SHELL = [
  "./",
  "./manifest.webmanifest",
  "./sw-assets.json",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon.svg",
  "./icons/favicon-48.png",
];

// Não se guarda nada disto: o que vem de outra origem. Os workers e o WASM da
// app são guardados - vêm na lista do build. Os pesos dos modelos têm cache
// própria (ver serveModelo).
function naoSeGuarda(url) {
  if (url.origin !== self.location.origin) return true;
  return false;
}

// Os pesos de um modelo: a cache deles, e só deles.
//
// O que já está guardado serve já - é o que faz a app segmentar sem rede. O
// que não está vem da rede e fica guardado para a próxima vez, sem esperar
// por quem pediu (e sem o bloquear): a primeira segmentação guarda o modelo,
// e a segunda já o tem à mão.
//
// A cache é do service worker e não da biblioteca: assim há UMA cópia dos
// pesos, e não duas (a biblioteca tem a sua - "transformers-cache" - e o
// worker desliga-a, ver segnext.worker.js).
async function serveModelo(pedido, url) {
  const cache = await caches.open(CACHE_MODELOS);
  const href = url.href;
  const guardado = await cache.match(href);
  if (guardado) return guardado;

  // Quem esta a encher a cache (o worker ou a pagina) pede com este cabecalho:
  // ele proprio guarda o ficheiro debaixo da trava do modelo. O service worker
  // so encaminha para a rede; se esperasse pela mesma trava que quem pediu,
  // ficava em deadlock.
  if (pedido.headers.get("x-handsight-prefetch") === "1") {
    try {
      return await fetch(pedido);
    } catch {
      return new Response("Offline, and this model was never cached.", {
        status: 504,
        headers: { "Content-Type": "text/plain" },
      });
    }
  }

  // O pedido normal (um cliente antigo, ou o proprio browser a ler um peso)
  // espera pela mesma trava: se outro sitio ja esta a descarregar aquele
  // ficheiro, encontra-o guardado quando a trava abrir, sem outra descarga.
  try {
    return await comTravaDoModelo(href, async () => {
      const jaGuardado = await cache.match(href);
      if (jaGuardado) return jaGuardado;
      const resposta = await fetch(pedido);
      if (resposta && resposta.ok && resposta.type === "basic") {
        const tipo = (resposta.headers.get("content-type") || "").toLowerCase();
        if (!tipo.includes("text/html")) {
          const copia = resposta.clone();
          await cache.put(href, copia).catch(() => {});
        }
      }
      return resposta;
    });
  } catch {
    return new Response("Offline, and this model was never cached.", {
      status: 504,
      headers: { "Content-Type": "text/plain" },
    });
  }
}

// O mesmo ficheiro, encontrado no cache de duas maneiras.
//
// A busca pelo PEDIDO falha em silêncio quando o pedido chega com um
// `cache: "no-store"` ou com credenciais diferentes daquelas com que o
// install o guardou - e foi isso que deixou a app instalada a abrir um casco
// vazio: o HTML servia do cache, e o JS e o CSS falhavam com ERR_FAILED sem
// ninguém saber porquê. A busca pelo URL identifica o ficheiro, e é ela que
// manda. (Medido: `caches.match(pedido)` dava falso onde `caches.match(url)`
// acertava.)
async function guardado(pedido) {
  // Só o casco DESTA versão. `caches.match` sem cache procura em todas as
  // caches, incluindo as versões antigas do casco (antes de o activate as
  // apagar) e outras caches da origem: um ficheiro velho podia ser servido no
  // lugar do novo, e a app ficava a correr um build que já não existe.
  const cache = await caches.open(CACHE);
  const peloPedido = await cache.match(pedido);
  if (peloPedido) return peloPedido;
  return cache.match(new URL(pedido.url).href, { ignoreSearch: true });
}

// Os pesos dos dois backbones que interessam: o T (17 MB, o dos telefones) e
// o S (53 MB, o de omissão). Vêm com a INSTALAÇÃO: é o que o utilizador
// pediu - instalar a app e ter os modelos, para depois funcionar sem rede.
//
// O B e o L (106 MB e 187 MB) não vêm: quem os escolher busca-os na
// segmentação, e ficam guardados na mesma cache.
const MODELOS_PWA = [
  ["segnext-mscan-t", ["config.json", "preprocessor_config.json", "onnx/model.onnx"]],
  ["segnext-mscan-s", ["config.json", "preprocessor_config.json", "onnx/model.onnx"]],
];

// Os pesos de um modelo, para a cache deles.
//
// A busca é feita ficheiro a ficheiro e cada um é posto na cache assim que
// chega: se a ligação cair a meio, o que já desceu fica guardado e o resto
// continua depois. Um ficheiro que falhe não deita o install abaixo - a app
// instala-se na mesma e o modelo acaba de ser buscado pela página.
//
// O PRAZO é o que impede que a instalação fique à espera dos 70 MB: passado
// esse tempo, o que estiver em falta fica para a página acabar. A app fica
// instalada na mesma - e o que a app não pode fazer (sem os pesos) é
// segmentar, o que a página resolve logo a seguir.
const PRAZO_MODELOS = 90000;

async function guardaModelos() {
  const fim = Date.now() + PRAZO_MODELOS;
  const cache = await caches.open(CACHE_MODELOS);
  for (const [backbone, ficheiros] of MODELOS_PWA) {
    for (const ficheiro of ficheiros) {
      const url = new URL(`models/${backbone}-ade20k/${ficheiro}`, self.location.href).href;
      try {
        await comTravaDoModelo(url, async () => {
          const jaLa = await cache.match(url);
          if (jaLa) return;
          const restante = fim - Date.now();
          if (restante <= 0) return;
          const ctrl = new AbortController();
          const limite = setTimeout(() => ctrl.abort(), restante);
          try {
            const resposta = await fetch(url, { cache: "no-store", signal: ctrl.signal });
            if (!resposta.ok) return;
            const tipo = (resposta.headers.get("content-type") || "").toLowerCase();
            if (tipo.includes("text/html")) return;
            // O corpo ja vem descodificado do fetch: guardar sem o cabecalho de
            // codificacao evita que o browser tente descodifica-lo outra vez.
            const cabecalhos = new Headers(resposta.headers);
            cabecalhos.delete("content-encoding");
            cabecalhos.delete("content-length");
            const guardar = new Response(resposta.body, {
              status: resposta.status,
              statusText: resposta.statusText,
              headers: cabecalhos,
            });
            await cache.put(url, guardar);
          } finally {
            clearTimeout(limite);
          }
        });
      } catch {
        // Sem rede, sem tempo ou com o ficheiro em falta: fica para a página
        // tratar. O que já desceu fica guardado.
      }
    }
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // Um ficheiro que falhe não pode deitar abaixo a instalação inteira.
      await Promise.allSettled(SHELL.map((u) => cache.add(u)));

      // A lista dos ficheiros do build, com o hash certo deste build. Sem ela a
      // app instalada abria o HTML do cache mas não o JS nem o CSS: um casco
      // vazio, com o palco em branco e nada a funcionar.
      try {
        const resposta = await fetch("./sw-assets.json", { cache: "no-store" });
        if (resposta.ok) {
          const { assets } = await resposta.json();
          if (Array.isArray(assets) && assets.length) {
            await Promise.allSettled(assets.map((u) => cache.add(u)));
          }
        }
      } catch {
        // Sem a lista, o install fica com o casco apenas: a app continua a
        // funcionar online, e o shell é actualizado à próxima visita.
      }

      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await caches
        .keys()
        .then((nomes) =>
          Promise.all(
            nomes
              // Só as versões antigas do CASCO saem. A cache dos MODELOS fica:
              // apagá-la a cada actualização obrigava o telemóvel a descarregar
              // 70 MB outra vez, e sem rede a segmentação deixava de abrir.
              // Os pesos mudam de longe em longe, e a instalação volta a buscá-los
              // quando um build novo os traz.
              .filter((n) => n.startsWith("handsight-shell-") && n !== CACHE)
              .map((n) => caches.delete(n)),
          ),
        );
      await self.clients.claim();

      // E os modelos: 70 MB que a app leva com ela. Vêm aqui, e não na
      // instalação - a instalação é rápida e não pode ficar à espera deles
      // (se o utilizador fechar a app a meio, o service worker ficava por
      // instalar e a app perdia o offline inteiro). O worker já está activo e
      // a página já está sob o seu controlo: os pesos chegam em segundo
      // plano, e o que faltar a página acaba.
      await guardaModelos();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const pedido = event.request;
  if (pedido.method !== "GET") return;

  const url = new URL(pedido.url);
  if (naoSeGuarda(url)) return;

  // Os pesos dos modelos: cache própria, servidos do que já está guardado.
  if (url.pathname.includes("/models/")) {
    event.respondWith(serveModelo(pedido, url));
    return;
  }

  // Um pedido com intervalo (o WASM pede por pedaços) não é uma resposta
  // inteira: guardá-la daria um ficheiro cortado no cache.
  if (pedido.headers.get("range")) return;

  // O HTML: rede primeiro, cache por baixo.
  if (pedido.mode === "navigate") {
    event.respondWith(
      fetch(pedido)
        .then((resposta) => {
          const copia = resposta.clone();
          caches.open(CACHE).then((cache) => cache.put("./", copia));
          return resposta;
        })
        .catch(async () => {
          return (
            (await guardado(pedido)) ||
            new Response("Offline, and the app was never cached.", {
              status: 504,
              headers: { "Content-Type": "text/plain" },
            })
          );
        }),
    );
    return;
  }

  // Os assets: o que está guardado serve já; a rede actualiza por baixo.
  event.respondWith(
    (async () => {
      const tem = await guardado(pedido);
      if (tem) {
        // A actualização é feita sem esperar por ela: quem pede leva a cópia
        // guardada, e a nova cópia fica para o próximo pedido.
        fetch(pedido)
          .then((resposta) => {
            if (resposta && resposta.status === 200 && resposta.type === "basic") {
              const copia = resposta.clone();
              caches.open(CACHE).then((cache) => cache.put(pedido, copia));
            }
          })
          .catch(() => {});
        return tem;
      }
      try {
        return await fetch(pedido);
      } catch {
        return new Response("Offline, and this file was never cached.", {
          status: 504,
          headers: { "Content-Type": "text/plain" },
        });
      }
    })(),
  );
});