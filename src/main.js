import "./style.css";

import { initI18n, t } from "./core/i18n.js";
import * as perf from "./core/perf.js";
import { initSpeech } from "./core/speech.js";
import { initTheme } from "./features/theme.js";
// A app instalável: manifest, ícones e service worker (só em produção).
import { initPwa } from "./features/pwa.js";
import * as pipeline from "./core/pipeline.js";
import { initGrid } from "./features/grid.js";
import { initSonifier } from "./features/sonifier.js";
import { initControlSpeech } from "./features/controlSpeech.js";
import { initScan } from "./features/scan.js";
import { initSource } from "./features/source.js";
import { initCamera, estadoRastro } from "./features/camera.js";
import {
  initDeepLab,
  pontoNaMascara,
  getSegmentationAt,
  deslocarMascara,
  deslocamentoMascara,
} from "./features/deeplab.js";
import { initHelp } from "./features/help.js";
import { initHelpList } from "./features/helpList.js";
import { initSegnext, getBackboneCargaInicial, precarregaSegnext } from "./features/segnext.js";
// O sensor da GPU: avisa quando o processo grafico do browser morre, sem
// precisar de o adivinhar pelo comportamento do motor.
import { instalarSondaGPU } from "./core/gpuSonda.js";
// Os pesos dos modelos, guardados para a app funcionar sem rede depois de
// instalada. Vem depois do painel de segmentação, que é onde a nota mora.
import { initOfflineModelos, modeloEmCache } from "./features/offlineModels.js";
import { initDock } from "./features/dock.js";
import { initSettings } from "./features/settings.js";
import { initAiReview } from "./features/aiReview.js";
import { initShell } from "./features/shell.js";
import { initLanguage } from "./features/language.js";
import { initRemote } from "./features/remote.js";
import { initTraining } from "./features/training.js";
import { initWelcome, openWelcome, welcomeSeen } from "./features/welcome.js";

// Expor para debug no console do navegador
window.pipeline = pipeline;
// O estado do rastro da máscara (deslocamento, giro, erro): o mesmo que a
// bolinha de diagnóstico mostra, em números.
window.rastro = estadoRastro;
// A máscara em números: onde está o transformo, onde cai um ponto da
// frame dentro da máscara (e a folga que lhe resta até à borda), e o que
// se lê nesse ponto.
window.mascara = { pontoNaMascara, getSegmentationAt, deslocarMascara, deslocamentoMascara };
// As medicoes de cada etapa do ciclo: window.perf.relatorio() da os numeros,
// window.perf.zerar() comeca uma volta nova. Os ganhos de cada optimizacao
// ficam anotados em docs/desempenho.md.
window.perf = perf;
// O estado do palco em numeros: corre na consola do telefone quando a
// fotografia nao aparece, e diz se ela nao foi pintada ou se esta tapada.
window.palcoDebug = pipeline.palcoDebug;

// A abertura: a marca fica enquanto o modelo da segmentação carrega, e sai
// quando ele está na cache. O resto do app já começou por baixo dela; o que a
// abertura tapa é exactamente a espera que antes caía na primeira análise -
// a descida dos pesos - para a app não dar travadinhas depois de abrir.
//
// Na primeira visita, o welcome entra no mesmo instante em que a marca sai. O
// diálogo nativo vive na top layer e taparia o splash se abrisse por baixo,
// por isso é a abertura que espera pelo modelo e pelo welcome.
const primeiraVisita = !welcomeSeen();
const splash = document.getElementById("splash");
let splashSaiu = false;

function saiSplash() {
  if (!splash || splashSaiu) return;
  splashSaiu = true;
  if (primeiraVisita) {
    splash.remove();
    document.dispatchEvent(new CustomEvent("handsight:splashSaiu"));
    openWelcome();
    return;
  }
  splash.classList.add("saiu");
  // A marca sai: o palco mede-se outra vez, porque a barra e o cartão podem
  // ter mudado de lugar enquanto ela estava a tapar tudo.
  document.dispatchEvent(new CustomEvent("handsight:splashSaiu"));
  // Some da árvore de acessibilidade quando já não se vê.
  setTimeout(() => splash.remove(), 500);
}

// O tempo mínimo: a marca não pisca quando o modelo já está guardado.
const SPLASH_MINIMO_MS = 700;
// O tecto: a abertura só espera pelo modelo que já está na cache. Se os pesos
// ainda estão a descer, a app abre ao fim de 3 s e o download continua em
// segundo plano; o painel de segmentação diz o que falta. Uma espera longa
// aqui deixava o ecrã preso em "CARREGANDO" a quem volta antes de os pesos
// acabarem.
const SPLASH_LIMITE_MS = 3000;

async function esperaPeloModelo() {
  if (!splash) {
    // Sem splash (outra página, um teste), o welcome abre no fim DESTE script:
    // aqui em cima o `openWelcome` saía logo - o `dialog` dele só existe depois
    // do `initWelcome()` lá em baixo - e a primeira visita passava sem aviso.
    if (primeiraVisita) setTimeout(openWelcome, 0);
    return;
  }

  // O aviso na língua da app. A abertura é a primeira coisa que se lê, e o
  // estado "CARREGANDO" diz o que se está à espera.
  const estado = document.getElementById("splashStatus");
  if (estado) estado.textContent = t("splash.loading");

  // No desenvolvimento não há service worker - o modelo é descarregado pela
  // análise - e a abertura não fica presa à espera de um cache que ninguém
  // enche. Sem Cache API também não há o que observar; e sem service worker
  // (um IP da rede local, que não é contexto seguro) a cache não serve a app,
  // por isso a abertura não espera por ela.
  if (
    !import.meta.env.PROD ||
    !("caches" in window) ||
    !("serviceWorker" in navigator)
  ) {
    setTimeout(saiSplash, SPLASH_MINIMO_MS);
    return;
  }

  // Na primeira visita não se espera pelo modelo: os termos têm de ser lidos
  // antes de qualquer uso, e prender a abertura 50 MB à espera deles era o
  // contrário disso. Os pesos continuam a descer por baixo do welcome - que é
  // tempo mais do que suficiente para a descida.
  if (primeiraVisita) {
    setTimeout(saiSplash, SPLASH_MINIMO_MS);
    return;
  }

  const inicio = performance.now();
  for (;;) {
    // O backbone da carga inicial é o da CPU (o leve no arranque): é esse que
    // interessa esperar antes de abrir; a GPU e o backbone maior vêm depois.
    let pronto = false;
    try {
      pronto = await modeloEmCache(getBackboneCargaInicial());
    } catch {
      pronto = false;
    }
    const decorrido = performance.now() - inicio;
    if (pronto && decorrido >= SPLASH_MINIMO_MS) return saiSplash();
    // Sem rede e sem pesos guardados não há descida para esperar: a app abre
    // e a segmentação diz o que falta quando for precisa.
    if (!navigator.onLine) return saiSplash();
    if (decorrido >= SPLASH_LIMITE_MS) return saiSplash();
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
}

// The stored language has to be applied before any module writes text, so the
// page never flashes English at someone who chose Portuguese. The voice list
// arrives asynchronously, so it is asked for early too: the first sentences are
// then spoken by the chosen voice instead of whatever the browser picks.
initI18n();
initSpeech();
// O anuncio das listas (Ajuda, Configuracoes, idioma) chega aqui: o texto ja
// vem traduzido no evento, e quem nao ve a tela precisa de o ouvir - e o
// destino e a regiao viva que o leitor de ecra le. Sem esta ligacao, quem
// navega com leitor de ecra ficava sem saber onde esta o cursor nas listas.
document.addEventListener("handsight:announce", (e) => {
  const texto = e.detail?.text;
  if (texto) pipeline.showStatus(texto, 2200);
});
initTheme();
// A PWA vem depois do tema: ela lê o tema para pintar a cor da barra do
// sistema, e observa-o para a acompanhar quando ele muda.
initPwa();

// Cada modulo e inicializado dentro de uma guarda: um que falhe nao pode
// levar os outros com ele. Sem isto, um `navigator.gpu` que exista mas seja
// `undefined` matava o init no ponto onde estava - e a app ficava sem
// painel de segmentacao, sem offline, sem nada do que vinha a seguir.
const arranca = (nome, fn) => {
  try {
    fn();
  } catch (erro) {
    console.error(`HandSight: o modulo ${nome} nao arrancou`, erro);
  }
};

arranca("palco", () => pipeline.initPipeline());
// O sensor da GPU vem logo a seguir ao palco: e ele que avisa, quando o
// processo grafico do browser morre, que o palco ficou vazio e que a GPU
// nao deve ser pedida outra vez.
arranca("sensor-gpu", () => {
  instalarSondaGPU();
});
arranca("blocos", () => initGrid());
arranca("som", () => initSonifier());
// O que a app fala que o leitor de tela nao sabe: o estado dos interruptores,
// o painel em que se esta, e o estado real da camera. Vem depois do som (que
// e quem fala) e antes do shell (que e quem abre os paineis).
arranca("fala-controlos", () => initControlSpeech());
arranca("varredura", () => initScan());
arranca("origem", () => initSource());
// A camera: o botao ao lado do Imagem. Abre a camera ao vivo JA A PROCESSAR
// e, no fecho, tira a foto do quadro actual e processa-a de novo.
arranca("camera", () => initCamera());
arranca("segmentacao", () => initDeepLab());
// The SegNeXt is the only engine: MSCAN + LightHamHead, the SegNeXt authors'
// own weights (Apache-2.0 end to end), four backbones to choose from. Florence,
// SlimSAM, SegFormer and DeepLab are out of the app.
arranca("motor", () => initSegnext());
// Os modelos para offline: o painel de segmentação já existe (o
// initDeepLab, mais acima, é que o constrói), por isso a nota já está no DOM.
arranca("offline", () => initOfflineModelos());
// O modelo da segmentação desce e carrega para a memória mal o site abre,
// sem esperar por uma imagem ou pela câmara: o palco e a voz avisam quando a
// carga começa e quando o modelo está pronto.
arranca("motor-pre-carga", () => {
  void precarregaSegnext();
});
// The AI review builds its own panel and its own mask layer, and reads the
// canvas the DeepLab module created, so it comes after it.
arranca("revisao", () => initAiReview());
// The menu buttons are on/off switches for each function; the settings of
// each function moved into the Settings panel (two levels: list, section).
arranca("menu", () => initDock());
// The help list: the "?" opens a list of subjects, and each one opens its
// explanation. Two levels, the same walk as the Settings.
arranca("ajuda", () => initHelpList());
arranca("definicoes", () => initSettings());
// After DeepLab: it builds its panel (and the help button inside it) at init,
// and the help wiring has to see that button to attach the popover.
arranca("ajuda-popover", () => initHelp());
arranca("idioma", () => initLanguage());
// O controle remoto: mede a largura útil, decide quantas colunas cabem e
// distribui os controlos entre a grelha e a folha "Mais", movendo os próprios
// nós (os ouvintes já ligados continuam neles). Vem antes do shell e do
// welcome, que precisam dos botões no lugar certo.
arranca("remoto", () => initRemote());
// The shell last: it hides the panels the other modules filled, and the image
// guides need the panes to exist.
arranca("shell", () => initShell());
// The training mode: it takes the stage when it is on, and the arrows change
// the picture and the difficulty. It comes after the shell, which owns the
// arrows, so the training knows where to put its hands.
arranca("treino", () => initTraining());
// O welcome por último: ele fica pronto por baixo do app. Na primeira visita
// abre no fim da abertura, para o aviso ser lido antes de qualquer uso.
arranca("welcome", () => initWelcome());

// A abertura só sai quando o modelo da segmentação está na cache. O motor já
// está inicializado (o backbone da sessão já foi escolhido), e é a cache que o
// service worker enche - ou que já tem os pesos da visita anterior.
void esperaPeloModelo();

// O tutorial NAO abre sozinho. Ele aparecia na primeira visita, por cima da
// imagem, antes de alguem pedir - e quem so quer usar o programa tinha de o
// fechar para chegar a fotografia. Agora abre quando a pessoa pede: e um dos
// itens da lista de Ajuda, no "?", ao lado de "The picture".
//
// NAO ha porta de ensaio na URL: enquanto uma existiu, bastou um endereco
// com ?howto=1 - que os testes deixaram ficar no separador - para o cartao
// voltar a abrir sozinho, e a pessoa nao tem como saber de onde veio. Quem
// quiser ver o painel ensaia-lo pelo "?", que e o caminho de sempre.