// AI review: a reduced copy of the photo goes to the OpenAI-compatible service
// the USER configures and comes back as text plus polygons.
//
// It is deliberately a SEPARATE mask: its own canvas, its own legend, its own
// switch. The DeepLab mask keeps working exactly as before, and the two can be
// compared side by side - which is the whole point of this section for now.
//
// The app has no backend and no key of its own: the call is made directly from
// the browser to the endpoint the user fills in. Providers without CORS answer
// with a network error, and the panel says so in plain words.
//
// The polygons arrive in a normalised 0..999 space, the same convention
// Florence-2 uses. They are rasterised onto a canvas the size of the frame and
// then drawn with the same turn/crop path as the DeepLab mask, so both masks
// line up with the picture and with each other.

import { frame, display } from "../core/frame.js";
import {
  getLastImage,
  getCrop,
  drawFrameInto,
  showStatus,
} from "../core/pipeline.js";
import { t, text, translateClass, refreshLocale } from "../core/i18n.js";
import { speak } from "../core/speech.js";

// O serviço é livre: endpoint OpenAI-compatible, chave opcional e modelo em
// texto livre. O corpo do pedido é mínimo de propósito; o que um provedor
// precisa a mais entra pelo campo de JSON avançado.
const AI_MAX_TOKENS = 4000;
const AI_RETRY_TOKENS = 9000;

// A transparencia da mascara contra a fotografia. Vale UMA vez, na hora de
// compor: aplicar regiao a regiao acumularia (duas sobrepostas a 0.55 ficam
// a 0.80, tres a 0.91) e a foto desaparecia por baixo.
const MASK_ALPHA = 0.55;

// One class per colour, cycled. AI classes have no fixed palette, so the first
// shapes take the warm end of the scale and later ones keep going around: ten
// classes is already more than a photograph usually needs.
const AI_PALETTE = [
  [230, 112, 79],
  [233, 176, 74],
  [142, 186, 92],
  [78, 158, 133],
  [88, 140, 200],
  [126, 118, 190],
  [191, 108, 158],
  [206, 148, 112],
  [130, 172, 152],
  [168, 152, 108],
];

// The asking sentence is written IN the language wanted, not about it: asked in
// English the model answers in English even when told to use another language.
const REQUEST_BY_LANG = {
  en: "Describe this photograph, in English.",
  pt: "Descreva esta fotografia, em português.",
  es: "Describe esta fotografía, en español.",
};

const LANGUAGE_NAME = {
  en: "English",
  pt: "Portuguese",
  es: "Spanish",
};

function polygonSystemPrompt(language) {
  const name = LANGUAGE_NAME[language] || LANGUAGE_NAME.en;
  // The language is stated twice and in plain terms: left implicit, this model
  // answers in English no matter what the question says.
  return `You describe a photograph for a blind user. Everything you write - the description and every class name - must be in ${name}.

Reply with ONE JSON object and nothing else, in this exact shape:
{"descricao":"...","classes":["...","..."],"poligonos":[{"classe":"...","pontos":[x,y,x,y]}]}

Rules:
- "descricao" is 1 or 2 plain sentences describing the scene.
- "classes" lists every class name you mention, in order; index 0 is the first one.
- "poligonos" is one entry per visible region. "pontos" is a flat list of
  coordinates in a 0..999 square normalised to the image (0,0 top-left,
  999,999 bottom-right), 6 to 24 vertices, traced in order and CLOSED.
- Give real outlines, not boxes. Adjacent regions must share their border and
  the whole image must be covered by the regions.
- Order the regions the way a sighted person reads them, like a caption: for a
  landscape that is sky first, then the mountains, then what is on the ground.
- Only answer JSON: no markdown, no code fences, no comments.`;
}

const KEY_STORAGE = "handsight.ai.key";
const ENDPOINT_STORAGE = "handsight.ai.endpoint";
const MODEL_STORAGE = "handsight.ai.model";
const EXTRA_STORAGE = "handsight.ai.extra";
const ON_STORAGE = "handsight.ai.mask";

let aiCanvas = null;
let aiCtx = null;
let legendBox = null;
let toggleBox = null;
let descriptionBox = null;
let busy = false;

// A área de mensagem visível do painel: o #status continua para leitor de tela,
// mas quem vê a tela precisa de ver o erro sem pedir nada.
let aiStatus = null;
let aiExtra = null;

// The last successful analysis, kept in frame-independent coordinates so it can
// be re-rasterised when the canvas changes size or a block is picked.
let lastResult = null;


// ===== Endpoint, key and model =====

export function getAiEndpoint() {
  try {
    return localStorage.getItem(ENDPOINT_STORAGE) || "";
  } catch {
    return "";
  }
}

export function setAiEndpoint(value) {
  try {
    localStorage.setItem(ENDPOINT_STORAGE, String(value || "").trim());
  } catch {
    // Sem armazenamento, o valor vive só nesta sessão.
  }
}

export function getAiKey() {
  try {
    // A chave de versões anteriores vivia em texto simples no localStorage,
    // onde qualquer script da mesma origem a lia. É apagada agora, para não
    // ficar ali à espera de alguém.
    localStorage.removeItem(KEY_STORAGE);
  } catch {
    // Sem armazenamento: nada a limpar.
  }
  try {
    // A chave vive na sessão do separador: sobrevive a recargas, mas morre
    // com o separador. O botão "Limpar chave" apaga-a na hora.
    return sessionStorage.getItem(KEY_STORAGE) || "";
  } catch {
    return "";
  }
}

export function setAiKey(value) {
  try {
    sessionStorage.setItem(KEY_STORAGE, String(value || "").trim());
  } catch {
    // A private window may refuse storage; the key then lives for this session
    // only, which is what happens anyway.
  }
}

export function clearAiKey() {
  try {
    sessionStorage.removeItem(KEY_STORAGE);
  } catch {
    // Nada a limpar: o campo continua limpo nesta sessão.
  }
}

export function getAiModel() {
  try {
    return localStorage.getItem(MODEL_STORAGE) || "";
  } catch {
    return "";
  }
}

export function setAiModel(value) {
  try {
    localStorage.setItem(MODEL_STORAGE, String(value || "").trim());
  } catch {
    // ignore
  }
}

export function getAiExtra() {
  try {
    return localStorage.getItem(EXTRA_STORAGE) || "";
  } catch {
    return "";
  }
}

export function setAiExtra(value) {
  try {
    localStorage.setItem(EXTRA_STORAGE, String(value || ""));
  } catch {
    // ignore
  }
}

// O JSON avançado é opcional. Um objeto mesclado no corpo do pedido vale para
// ajustes de provedor; qualquer outra coisa é recusada com uma mensagem clara.
export function parseAiExtra(raw) {
  const texto = String(raw || "").trim();
  if (!texto) return {};
  let parsed;
  try {
    parsed = JSON.parse(texto);
  } catch {
    return { error: t("ai.extraInvalid") };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { error: t("ai.extraInvalid") };
  }
  return { extra: parsed };
}

export function getAiMaskOn() {
  try {
    return localStorage.getItem(ON_STORAGE) !== "off";
  } catch {
    return true;
  }
}

function setAiMaskOn(on) {
  try {
    localStorage.setItem(ON_STORAGE, on ? "on" : "off");
  } catch {
    // ignore
  }
  if (aiCanvas) aiCanvas.hidden = !on || !lastResult;
}

export function isAiMaskOn() {
  return getAiMaskOn();
}


// ===== Panel =====

// Every sentence is on one line on purpose: the i18n pass keys off the text
// node as it stands, and a line break inside a sentence would become part of
// the key.
function buildPanel() {
  const section = document.createElement("div");
  section.id = "aiBody";
  section.innerHTML = `
    <div class="aiRow">
      <label class="aiLabel" for="aiEndpoint">
        <span>Endpoint</span>
        <span class="aiHint" id="aiEndpointHint">Full OpenAI-compatible address, for chat completions.</span>
      </label>
      <input class="aiInput" type="url" id="aiEndpoint" autocomplete="off" spellcheck="false" aria-describedby="aiEndpointHint" placeholder="https://.../v1/chat/completions" required>
    </div>
    <div class="aiRow">
      <label class="aiLabel" for="aiKey">
        <span>API key</span>
        <span class="aiHint" id="aiKeyHint">Optional. Leave it empty for a local server without a key.</span>
      </label>
      <input class="aiInput" type="password" id="aiKey" autocomplete="off" spellcheck="false" aria-describedby="aiKeyHint" placeholder="Optional">
      <button class="aiClear" type="button" id="aiClear">Clear key</button>
    </div>
    <div class="aiRow">
      <label class="aiLabel" for="aiModel">
        <span>Model</span>
        <span class="aiHint" id="aiModelHint">Free text. It must be a model that reads images.</span>
      </label>
      <input class="aiInput" type="text" id="aiModel" autocomplete="off" spellcheck="false" aria-describedby="aiModelHint" placeholder="model-name" required>
    </div>
    <div class="aiRow">
      <label class="aiLabel" for="aiExtra">
        <span>Advanced</span>
        <span class="aiHint" id="aiExtraHint">Optional JSON object, merged into the request body.</span>
      </label>
      <textarea class="aiInput aiExtra" id="aiExtra" spellcheck="false" aria-describedby="aiExtraHint" placeholder='{"reasoning_effort":"low"}'></textarea>
    </div>
    <div class="aiActions">
      <button class="aiGo" type="button" id="aiAnalyse">Analyse image</button>
      <label class="aiToggle" for="aiMaskOn">
        <input type="checkbox" id="aiMaskOn" role="switch" aria-label="Show AI mask">
        <span class="switch-track" aria-hidden="true"><span class="switch-knob"></span></span>
        <span class="aiToggleText">Show mask</span>
      </label>
    </div>
    <p class="aiStatus" id="aiStatus" role="status" aria-live="polite"></p>
    <p class="aiNote" id="aiNote">The photo goes to the service you set, at the endpoint you wrote, with the key you give. Nothing else leaves this browser, and the local segmentation keeps working on its own with no key and no network.</p>
    <div class="aiLegendBox">
      <div class="aiLegendTitle" id="aiLegendTitle">Regions found</div>
      <div class="aiLegend" id="aiLegend"></div>
    </div>
    <p class="aiDescription" id="aiDescription" aria-live="polite"></p>
  `;
  return section;
}

// A mensagem visível do painel. O #status continua para o resto do app; aqui,
// quem vê a tela lê o erro sem ter de pedir nada.
function mostraMensagemAI(mensagem, tipo = "erro") {
  if (!aiStatus) return;
  aiStatus.textContent = mensagem || "";
  aiStatus.hidden = !mensagem;
  aiStatus.classList.toggle("is-ok", tipo === "ok");
  aiStatus.classList.toggle("is-erro", tipo === "erro");
}

function wirePanel() {
  const sheet = document.getElementById("p-review");
  if (!sheet) return;
  const body = sheet.querySelector(".sheet-body");
  if (!body) return;

  const slot = document.getElementById("aiSlot");
  const panel = buildPanel();
  if (slot) slot.replaceChildren(panel);
  else body.prepend(panel);

  // The panel was just added to the document, so it is the one piece of markup
  // that arrives in English: translating the document now puts it in the
  // language already chosen.
  refreshLocale();

  const endpointInput = sheet.querySelector("#aiEndpoint");
  const keyInput = sheet.querySelector("#aiKey");
  const modelInput = sheet.querySelector("#aiModel");
  const extraInput = sheet.querySelector("#aiExtra");
  const clearButton = sheet.querySelector("#aiClear");
  const maskToggle = sheet.querySelector("#aiMaskOn");
  const goButton = sheet.querySelector("#aiAnalyse");
  aiStatus = sheet.querySelector("#aiStatus");
  aiExtra = extraInput;

  if (endpointInput) {
    endpointInput.value = getAiEndpoint();
    endpointInput.addEventListener("change", () => setAiEndpoint(endpointInput.value));
  }
  if (keyInput) {
    keyInput.value = getAiKey();
    keyInput.addEventListener("change", () => {
      setAiKey(keyInput.value);
      showStatus(t("ai.keySaved"), 2000);
    });
  }
  if (modelInput) {
    modelInput.value = getAiModel();
    modelInput.addEventListener("change", () => {
      setAiModel(modelInput.value);
      showStatus(t("ai.modelSaved"), 2000);
    });
  }
  if (extraInput) {
    extraInput.value = getAiExtra();
    extraInput.addEventListener("change", () => setAiExtra(extraInput.value));
  }
  if (clearButton) {
    clearButton.addEventListener("click", () => {
      clearAiKey();
      if (keyInput) keyInput.value = "";
      showStatus(t("ai.keyCleared"), 2200);
    });
  }
  if (maskToggle) {
    maskToggle.checked = getAiMaskOn();
    maskToggle.addEventListener("change", () => setAiMaskOn(maskToggle.checked));
  }
  if (goButton) goButton.addEventListener("click", () => analyseImage());
}


// ===== The request =====

// A small JPEG is enough for a description and for outlines.
function frameToJpeg(maxSide) {
  const source = getLastImage();
  if (!source) return null;

  const scale = Math.min(1, maxSide / Math.max(source.width, source.height));
  const width = Math.max(1, Math.round(source.width * scale));
  const height = Math.max(1, Math.round(source.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(source, 0, 0, width, height);
  return {
    data: canvas.toDataURL("image/jpeg", 0.82).split(",")[1] || "",
    width,
    height,
  };
}

// Token ceilings. The hosted model reasons before it answers, and how much it
// thinks varies with the picture: sometimes 800 tokens, sometimes the whole
// budget. A first attempt that comes back empty because of that is retried
// once with more room, which is cheaper than always paying for the large one.
// Os tetos são fixos: uma primeira tentativa e um retry. Um provedor que
// precise de outro valor entra no campo Avançado.
function tokenCeilings() {
  return { first: AI_MAX_TOKENS, retry: AI_RETRY_TOKENS };
}

// Um endereço completo (http ou https) ou um caminho no próprio proxy do
// usuário. O Campo é livre, mas o app não aceita esquemas que o navegador não
// deva buscar aqui.
function endpointValido(valor) {
  const texto = String(valor || "").trim();
  if (!texto) return false;
  try {
    const url = new URL(texto, window.location.href);
    if (url.protocol === "https:") return true;
    // http: só no LOCAL: um Ollama/LM Studio na mesma máquina é comum e não
    // sai do computador. Para a rede, https: evita enviar a chave e a foto
    // à mostra (e o browser bloqueia pedidos http de uma página https).
    if (url.protocol === "http:") {
      const host = url.hostname;
      return (
        host === "localhost" ||
        host === "127.0.0.1" ||
        host === "[::1]" ||
        host === "::1" ||
        host === "0.0.0.0"
      );
    }
    return false;
  } catch {
    return false;
  }
}

function requestBody(language, maxTokens, extra) {
  // 768 px on the long side: enough for outlines to be recognisable, and it
  // keeps the request small enough for most services to answer quickly.
  const image = frameToJpeg(768);
  if (!image) return null;

  return {
    model: getAiModel(),
    max_tokens: maxTokens,
    messages: [
      { role: "system", content: polygonSystemPrompt(language) },
      {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: { url: `data:image/jpeg;base64,${image.data}` },
          },
          {
            type: "text",
            // In the language of the panel, so the description is read aloud
            // in the voice already being used.
            text: REQUEST_BY_LANG[language] || REQUEST_BY_LANG.en,
          },
        ],
      },
    ],
    // O que um provedor precisa a mais entra aqui, e só se for um objeto.
    ...(extra && typeof extra === "object" ? extra : {}),
  };
}

// Um servidor pendurado não pode prender o painel para sempre: o pedido aborta
// ao fim de dois minutos (o mesmo aviso do "a trabalhar" na barra de estado).
const AI_TIMEOUT = 120000;

// One POST, answered as { ok, status, content, finish }. The content is the
// assistant message; finish is the stop reason, which is what tells an empty
// answer apart from a real one. A rede/CORS devolvida como falha de fetch cai
// em `network`, porque não há status HTTP a mostrar.
async function postRequest(body) {
  const endpoint = getAiEndpoint();
  const key = getAiKey();
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  // A chave é opcional: um servidor local (Ollama, LM Studio) costuma não
  // pedir nenhuma, e um Bearer vazio só suja o pedido.
  if (key) headers.Authorization = `Bearer ${key}`;

  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), AI_TIMEOUT);
  let response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controle.signal,
    });
  } catch (error) {
    // Abortar por timeout chega aqui como erro de fetch: marcado à parte,
    // para o painel dizer "não respondeu" em vez de culpar o CORS.
    if (error && error.name === "AbortError") {
      return { ok: false, status: 0, network: false, timedOut: true, content: "", finish: null };
    }
    return { ok: false, status: 0, network: true, content: "", finish: null };
  } finally {
    clearTimeout(timer);
  }

  const raw = await response.text();

  if (!response.ok) {
    return { ok: false, status: response.status, network: false, content: "", finish: null };
  }

  let data = null;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: true, status: response.status, network: false, content: "", finish: null };
  }

  const choice = data?.choices?.[0];
  const conteudo = choice?.message?.content;
  // Alguns provedores devolvem o conteúdo em pedaços (array de {text}). Um
  // texto simples ou um array cobrem a maioria; o resto cai no parseFailed.
  const texto = Array.isArray(conteudo)
    ? conteudo
        .map((parte) => (typeof parte === "string" ? parte : parte?.text || ""))
        .join("")
    : conteudo || "";

  return {
    ok: true,
    status: response.status,
    network: false,
    content: texto,
    finish: choice?.finish_reason || null,
  };
}

// Respostas que qualquer serviço OpenAI-compatible dá quando o endereço, a
// chave ou o modelo não batem certo. A mensagem é o que importa: quem lê sabe
// onde mexer.
function mensagemErroHTTP(status) {
  if (status === 401 || status === 403) return t("ai.authFailed");
  if (status === 404) return t("ai.notFound");
  if (status === 429) return t("ai.rateLimit");
  return t("ai.failed");
}

// The statuses a busy host answers when it is briefly unavailable. Giving up
// on the first one looks like "the service stopped answering" when in fact it
// is just flaky, so there is a little patience.
const TRANSIENT_STATUS = new Set([429, 500, 502, 503, 504]);
const TRANSIENT_TRIES = 3;
const TRANSIENT_PAUSE = 4000;

function pause(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// The whole attempt, with the two kinds of retry this API needs: more room when
// the model thought too long, and plain patience when the host is flaky.
async function analyseWithRetries(body, ceilings) {
  let attempt = await postRequest(body);

  if (attempt.ok && !attempt.content && attempt.finish === "length") {
    mostraMensagemAI(t("ai.retrying"));
    attempt = await postRequest({ ...body, max_tokens: ceilings.retry });
  }

  let tries = 0;
  while (!attempt.ok && !attempt.network && TRANSIENT_STATUS.has(attempt.status) && tries < TRANSIENT_TRIES) {
    tries += 1;
    mostraMensagemAI(`${t("ai.unstable")} (${attempt.status}, ${tries}/${TRANSIENT_TRIES})`);
    await pause(TRANSIENT_PAUSE);
    attempt = await postRequest(body);
  }

  return attempt;
}

export async function analyseImage() {
  if (busy) return;

  if (!hasPicture()) {
    mostraMensagemAI(t("ai.noImage"));
    return;
  }

  if (!endpointValido(getAiEndpoint())) {
    mostraMensagemAI(t("ai.endpointMissing"));
    document.getElementById("aiEndpoint")?.focus();
    return;
  }

  if (!getAiModel()) {
    mostraMensagemAI(t("ai.modelMissing"));
    document.getElementById("aiModel")?.focus();
    return;
  }

  const extra = parseAiExtra(getAiExtra());
  if (extra.error) {
    mostraMensagemAI(extra.error);
    document.getElementById("aiExtra")?.focus();
    return;
  }

  const language = languageCode();
  const ceilings = tokenCeilings();
  const body = requestBody(language, ceilings.first, extra.extra);
  if (!body) {
    mostraMensagemAI(t("ai.noImage"));
    return;
  }

  busy = true;
  setBusy(true);
  mostraMensagemAI(t("ai.working"));
  showStatus(t("ai.working"), 120000);

  // `finally` is what keeps the button usable: a failure inside the try used to
  // return early and leave the panel stuck on "busy" forever, with no way to
  // try again except reloading the page.
  try {
    const attempt = await analyseWithRetries(body, ceilings);

    if (!attempt.ok) {
      // O CORS/rede não tem status: a mensagem diz o que fazer. Os status HTTP
      // têm a sua própria leitura - 401/403, 404, 429 e o resto.
      if (attempt.network) mostraMensagemAI(t("ai.cors"));
      else if (attempt.timedOut) mostraMensagemAI(t("ai.timeout"));
      else if (attempt.status) mostraMensagemAI(`${mensagemErroHTTP(attempt.status)} (${attempt.status})`);
      else mostraMensagemAI(t("ai.failed"));
      return;
    }

    const parsed = parseAnswer(attempt.content);

    if (!parsed) {
      mostraMensagemAI(t("ai.parseFailed"));
      return;
    }

    lastResult = normaliseResult(parsed);
    if (!lastResult || !lastResult.regions.length) {
      mostraMensagemAI(t("ai.empty"));
      return;
    }

    paintLegend(lastResult);
    paintDescription(lastResult);
    drawAiMask();
    setAiMaskOn(sheetToggle()?.checked !== false);
    mostraMensagemAI(t("ai.done"), "ok");
    showStatus(t("ai.done"), 2500);

    // The description is spoken right away: it is the whole point of the
    // analysis, and it enters the same queue as the guidance values.
    if (lastResult.description) {
      speakText(lastResult.description);
    }
  } catch (error) {
    mostraMensagemAI(`${t("ai.failed")} (${String(error && error.message).slice(0, 80)})`);
  } finally {
    setBusy(false);
    busy = false;
  }
}


// ===== Parsing =====

function languageCode() {
  // O CODIGO de duas letras ("pt"), nao o nome: quem pede aqui sao os mapas
  // REQUEST_BY_LANG e LANGUAGE_NAME, que indexam por codigo. A devolver o
  // nome, ambos caiam no fallback e o pedido saia sempre em ingles.
  const lang = String(document.documentElement.lang || "en").toLowerCase();
  const code = lang.slice(0, 2);
  return code in REQUEST_BY_LANG ? code : "en";
}

function hasPicture() {
  return !!document.getElementById("filtered") && !!getLastImage();
}

function pickContent(raw) {
  try {
    const data = JSON.parse(raw);
    const choice = data?.choices?.[0];
    return choice?.message?.content || "";
  } catch {
    // A 202-style answer or an HTML error page: nothing to read.
    return "";
  }
}

// The model is told to answer JSON only, but answers drift: prose before, a
// code fence, a trailing sentence. Taking the widest JSON span and trying to
// repair it covers all of that without a second request.
function parseAnswer(text) {
  if (!text) return null;
  let candidate = text.trim();

  const fenced = candidate.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) candidate = fenced[1].trim();

  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  candidate = candidate.slice(start, end + 1);

  try {
    return JSON.parse(candidate);
  } catch {
    // Single quotes or a trailing comma are the usual suspects.
    try {
      return JSON.parse(
        candidate
          .replace(/,\s*([}\]])/g, "$1")
          .replace(/'/g, '"'),
      );
    } catch {
      return null;
    }
  }
}

// Polygon vertices in 0..999 become frame fractions, and class names become
// colours.
//
// The vertices arrive in a normalised 0..999 space, so the size of the
// picture is NOT needed here: the fractions are what the drawing code wants.
// The old second parameter (`image`) was never read - it was a leftover from
// when the vertices were in pixels.
function normaliseResult(parsed) {
  const classes = Array.isArray(parsed?.classes) ? parsed.classes.slice(0, 10) : [];
  const indexOf = (name) => {
    const wanted = String(name || "").trim().toLowerCase();
    if (!wanted) return -1;
    return classes.findIndex((c) => String(c).toLowerCase() === wanted);
  };

  const polygons = Array.isArray(parsed?.poligonos) ? parsed.poligonos : [];
  const regions = [];

  for (const item of polygons) {
    const raw = item?.pontos ?? item?.points ?? item?.vertices;
    const points = Array.isArray(raw) ? raw : [];
    const name = String(item?.classe ?? item?.clase ?? item?.label ?? item?.class ?? "").trim();

    const vertices = [];
    for (let i = 0; i + 1 < points.length; i += 2) {
      const x = Number(points[i]);
      const y = Number(points[i + 1]);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      vertices.push([
        Math.max(0, Math.min(999, x)) / 999,
        Math.max(0, Math.min(999, y)) / 999,
      ]);
    }
    if (vertices.length < 3) continue;

    // A class the answer forgot to list still deserves a colour: it is added
    // here, as long as the palette has room for it.
    let classIndex = indexOf(name);
    if (classIndex < 0 && name && classes.length < AI_PALETTE.length) {
      classes.push(name);
      classIndex = classes.length - 1;
    }

    regions.push({
      name: classIndex >= 0 ? classes[classIndex] : name || t("ai.region"),
      vertices,
    });
  }

  // A polygon drawn with no classes at all still shows something, and the
  // legend says so.
  if (!regions.length) return null;

  return {
    description: typeof parsed?.descricao === "string" ? parsed.descricao.trim() : "",
    classes: classes.length ? classes : [t("ai.region")],
    regions,
    // Uma cor por CLASSE (a legenda agrupa por classe): a mascara e a legenda
    // passam a concordar quando duas regioes partilham a mesma classe.
    colors: (classes.length ? classes : [t("ai.region")]).map(
      (_, i) => AI_PALETTE[i % AI_PALETTE.length],
    ),
  };
}


// ===== Drawing =====

function drawAiMask() {
  if (!aiCtx || !aiCanvas || !lastResult) return;

  // The mask canvas takes the shape of the visible region AS IT IS SHOWN:
  // the crop of the picture drawn on the stage, with its sides swapped when
  // the display is turned (a phone in portrait), and already the part that
  // covers the canvas in fill mode. Sizing it to the frame instead would
  // stretch the mask against the photo.
  const region = getCrop();
  const shown = {
    width: Math.max(1, Math.round(display.turn ? region.sh : region.sw)),
    height: Math.max(1, Math.round(display.turn ? region.sw : region.sh)),
  };
  if (aiCanvas.width !== shown.width || aiCanvas.height !== shown.height) {
    aiCanvas.width = shown.width;
    aiCanvas.height = shown.height;
  }
  aiCtx.clearRect(0, 0, aiCanvas.width, aiCanvas.height);

  // The polygons live in the photo's own space, so they are filled in a
  // scratch canvas the size of the frame and then drawn through the same
  // turn/crop path as the DeepLab mask.
  const width = frame.width;
  const height = frame.height;
  const scratch = document.createElement("canvas");
  scratch.width = width;
  scratch.height = height;
  const scratchCtx = scratch.getContext("2d");

  lastResult.regions.forEach((region, index) => {
    // A cor segue a CLASSE, como a legenda: duas regioes da mesma classe
    // partilham a cor dentro e fora da mascara. Regioes cuja classe nao coube
    // na lista (paleta cheia) caem para a cor da sua ordem.
    const classIndex = lastResult.classes.indexOf(region.name);
    const color =
      lastResult.colors[classIndex >= 0 ? classIndex : index] ||
      AI_PALETTE[index % AI_PALETTE.length];
    // OPACO no scratch: cada pixel fica com a cor da ULTIMA regiao que ali
    // passou, como numa mascara de classes. A transparencia unica fica para
    // a composicao, logo a seguir - aqui acumularia sobreposicao sobre
    // sobreposicao e tapava a fotografia.
    scratchCtx.globalAlpha = 1;
    scratchCtx.fillStyle = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
    scratchCtx.beginPath();
    region.vertices.forEach(([x, y], i) => {
      const px = x * width;
      const py = y * height;
      if (i === 0) scratchCtx.moveTo(px, py);
      else scratchCtx.lineTo(px, py);
    });
    scratchCtx.closePath();
    scratchCtx.fill();

    // The fill alone leaves a soft edge where two regions meet; a thin stroke
    // in the same colour keeps the border readable without a dark seam.
    scratchCtx.globalAlpha = 1;
    scratchCtx.strokeStyle = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
    scratchCtx.lineWidth = Math.max(1, Math.round(width / 400));
    scratchCtx.stroke();
  });

  // A UNICA transparencia: a mascara inteira entra na fotografia a 55%,
  // exactamente o que uma regiao isolada dava antes - nem as sobreposicoes
  // nem o traco escurecem o conjunto.
  aiCtx.save();
  aiCtx.globalAlpha = MASK_ALPHA;
  try {
    drawFrameInto(
      aiCtx,
      scratch,
      region,
      { x: 0, y: 0, width: aiCanvas.width, height: aiCanvas.height },
    );
  } finally {
    aiCtx.restore();
  }

  aiCanvas.hidden = !getAiMaskOn();
}

function paintLegend(result) {
  if (!legendBox) return;
  legendBox.replaceChildren();

  const counts = new Map();
  result.regions.forEach((region) => {
    counts.set(region.name, (counts.get(region.name) || 0) + 1);
  });

  result.classes.forEach((name, index) => {
    const found = counts.get(name);
    if (!found) return;

    const color = result.colors[
      result.regions.findIndex((r) => r.name === name)
    ] || AI_PALETTE[index % AI_PALETTE.length];

    const row = document.createElement("div");
    row.className = "aiLegendRow";
    const swatch = document.createElement("span");
    swatch.className = "aiSwatch";
    swatch.style.background = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
    const label = document.createElement("span");
    label.textContent = translateClass(name);
    row.append(swatch, label);
    legendBox.append(row);
  });
}

function paintDescription(result) {
  if (!descriptionBox) return;
  descriptionBox.textContent = result.description || t("ai.noDescription");
  descriptionBox.hidden = !result.description;
}

function speakText(text) {
  const lang = document.documentElement.lang || "en";
  const speech = { en: "en-US", pt: "pt-BR", es: "es-ES" }[lang] || "en-US";
  speak(text, { lang: speech, rate: 1.05 });
}

function sheetToggle() {
  return document.getElementById("aiMaskOn");
}

function setBusy(on) {
  const button = document.getElementById("aiAnalyse");
  if (!button) return;
  button.disabled = on;
  button.setAttribute("aria-busy", String(on));
}


// ===== Init =====

// Não há chave que venha com o app: o usuário escreve a sua no painel, e ela
// fica na sessão do navegador dele (o `sessionStorage`), não em texto simples
// no `localStorage`. O botão "Limpar chave" apaga-a.

export function initAiReview() {
  const stage = document.querySelector(".canvas-stage");
  if (!stage) return;

  aiCanvas = document.createElement("canvas");
  aiCanvas.id = "aiMask";
  aiCanvas.className = "seg-mask ai-mask";
  aiCanvas.setAttribute("aria-hidden", "true");
  aiCanvas.hidden = true;
  stage.appendChild(aiCanvas);
  // Na memoria do CPU, como o palco e a mascara: a layer da IA esta por
  // cima da fotografia, e um crash da GPU nao a pode levar.
  aiCtx = aiCanvas.getContext("2d", { willReadFrequently: true });

  wirePanel();

  toggleBox = document.getElementById("aiMaskOn");
  legendBox = document.getElementById("aiLegend");
  descriptionBox = document.getElementById("aiDescription");

  // The AI mask is redrawn whenever the picture moves, so it keeps lining up
  // with the photo: a new image, a turned window or a picked block.
  document.addEventListener("handsight:layout", () => drawAiMask());
  document.addEventListener("handsight:mask", () => drawAiMask());
}