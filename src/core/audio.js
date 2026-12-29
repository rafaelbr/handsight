// Shared Web Audio tone engine.
//
// There are two engines here:
//
//   - the single one, with one oscillator, reused by the manual probe and by
//     the line sweep, so the notes glide instead of clicking;
//   - the column one, with an oscillator per column, because in the column
//     mode every probe sounds at the same time, each with its own note, its
//     own loudness and its own side.

const DEGREES = [0, 2, 4, 5, 7, 9, 11];
const NAMES = ["C", "D", "E", "F", "G", "A", "B"];
const C4 = 261.6255653;

// The column mode has one voice per probe, and the probes slider goes up to
// twelve.
const POLY_MAX = 12;

let actx = null;
let osc = null;
let gain = null;
let toneFilter = null;
// The resume of a suspended context is asynchronous, and the promise is kept
// so that two calls do not start two resumes.
let resumePromise = null;
// When the resume was asked for. A resume requested before the first gesture
// can stay pending until the browser allows the sound - or forever, in a
// browser that only ever lets the context start on a gesture. A request that
// old must not block the next attempt.
let resumeStartedAt = 0;
const RESUME_RETRY_MS = 1500;
// The node that places the tone to the left or the right, and how it has to
// be driven: "stereo" for a StereoPannerNode, "panner" for a PannerNode on a
// circle, "none" when the browser has neither.
let panner = null;
let sounding = false;
let lastFreq = 0;
// The oscillator is started on the first note, never when the context is
// built. An oscillator started while the clock is frozen never sounds in some
// browsers - Firefox among them - and the context is born frozen in every
// browser that blocks the sound until a gesture. The chain is built now (the
// cost is paid before the first note); the start waits for a running clock.
let oscStarted = false;
// A note asked for while the clock is frozen.
//
// A context created outside a user gesture starts suspended, and while it is
// suspended its clock does not move. A ramp scheduled against that clock can
// be cancelled by the very next call - cancelAndHoldAtTime(now) cancels
// everything after a frozen now, so a release that arrives before the resume
// wipes the attack of the note that was being played, and the note is never
// heard. The note is therefore kept here and played when the clock runs.
let notaPendente = null;

// The voices of the column mode: one oscillator, one gain and one panner each.
let polyVoices = [];

// O VOLUME DO TOM.
//
// Um factor único, de 0 a 1, que multiplica tudo o que soa: o tom único da
// sonda, as vozes do modo coluna e as notas de classe. O cursor vive no
// painel de Quantização, mas o que ele mexe é o motor de áudio - e a leitura
// automática ouve o mesmo tom, com o mesmo volume. Por isso o factor está
// aqui, e não em cada uma das chamadas.
//
// O valor de partida é 75%: é o mesmo número da voz, e os dois juntos soam
// equilibrados - o tom não tapa a voz nem some debaixo dela. Quem os quiser
// diferentes mexe nos cursores, e cada um fica guardado.
let toneVolume = 0.75;

// O GANHO BASE DO TOM.
//
// Um número só, aqui, que vale para tudo o que a app toca como tom: a nota
// única da sonda, as vozes do modo coluna e as notas de classe. Antes estes
// três Tinham os seus números espalhados pelo ficheiro, e subir o tom era
// mudar três sítios ao mesmo tempo - e esquecer-se de um.
//
// O valor é o pico da forma de onda antes do cursor: 0,20 é o tom ao máximo,
// e o cursor multiplica-o (75% por omissão). Com 0,10 - o valor anterior -
// o tom não chegava ao volume da voz nem com o cursor no fim, e por isso os
// dois padrões não podiam ser o mesmo número.
const GANHO_TOM = 0.2;

// As vozes do modo coluna: a fração do ganho base que a coluna mais
// escura leva, e a que a mais clara leva. A forma é a mesma de sempre - o
// brilho manda na intensidade - e o que muda é o topo: as colunas somam
// umas às outras, e sete colunas ao mesmo tempo não podem encher o altifalante.
const POLI_MIN = 0.14;
const POLI_MAX = 0.75;

// A nota de classe: uma fracção do ganho base, como as colunas. Fica acima
// da voz para se ouvir por cima dela na leitura automática, sem esperar que a
// frase acabe.
const CLASSE_GANHO = 1.35;

/** O volume do tom, de 0 a 1. */
export function getToneVolume() {
  return toneVolume;
}

/**
 * Muda o volume do tom.
 *
 * O que já está a soar muda logo a seguir: o tom que estava no volume
 * antigo passa para o novo sem estalar, e as vozes do modo coluna levam o
 * volume novo no quadro seguinte.
 */
export function setToneVolume(value) {
  const numero = Number(value);
  const next = Number.isFinite(numero) ? Math.max(0, Math.min(1, numero)) : 0.75;
  if (next === toneVolume) return toneVolume;
  toneVolume = next;

  // O tom que está a soar: o volume novo entra sem estalar.
  if (sounding) rampGain(GANHO_TOM * toneVolume, 0.05);

  return toneVolume;
}

// How fast the tone slides from one side to the other. Comparable to the
// frequency glide, so a drag moves the note sideways as smoothly as it moves
// it up and down the scale.
const PAN_GLIDE = 0.03;

// A note of the scale: C4, D4, E4... and after the B it goes up to the C
// above. The column mode uses this to give every column a note of its own.
export function noteForStep(step) {
  const i = Math.max(0, Math.floor(step) || 0);
  const semitones = DEGREES[i % 7] + 12 * Math.floor(i / 7);
  return {
    freq: C4 * Math.pow(2, semitones / 12),
    name: NAMES[i % 7] + (4 + Math.floor(i / 7)),
  };
}

// The brightness level becomes a note: the darker the point, the lower.
export function noteForLevel(level) {
  return noteForStep(Math.max(0, level - 1));
}

// Moves the volume of a gain node without a click.
function rampNodeGain(node, target, seconds) {
  if (!actx || !node) return;
  const param = node.gain;

  // With the clock frozen nothing can be scheduled: the value is written
  // straight away, so a release cannot cancel a ramp that never existed. The
  // note itself is replayed when the clock runs (see notaPendente).
  if (actx.state !== "running") {
    param.value = target;
    return;
  }

  const now = actx.currentTime;

  if (typeof param.cancelAndHoldAtTime === "function") {
    try {
      param.cancelAndHoldAtTime(now);
    } catch {
      param.cancelScheduledValues(now);
    }
  } else {
    param.cancelScheduledValues(now);
  }

  param.linearRampToValueAtTime(target, now + seconds);
}

// Moves the volume of a node towards a value, without jumping.
//
// This is what the column voices need: their volume changes every frame, and
// a ramp that is cancelled and restarted every frame sounds like a tremolo.
// `setTargetAtTime` approaches the target smoothly and never jumps.
//
// Only what is scheduled AFTER `now` is cancelled: the value itself does not
// move, and the ramps already running keep their shape.
function glideNodeGain(node, target, seconds, now) {
  if (!actx || !node) return;
  const param = node.gain;

  // Same as rampNodeGain: a frozen clock takes no schedule, only the value.
  if (actx.state !== "running") {
    param.value = target;
    return;
  }

  try {
    param.cancelScheduledValues(now);
  } catch {
    // ignore
  }

  param.setTargetAtTime(target, now, seconds);
}

function rampGain(target, seconds) {
  rampNodeGain(gain, target, seconds);
}

export function ensureAudio() {
  if (actx) {
    if (actx.state === "suspended") resumeAudio();
    return true;
  }

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return false;

  try {
    // "interactive" asks for the smallest buffer the browser can manage. The
    // default ("balanced") trades latency for fewer dropouts, and in a
    // sonification app the note has to arrive with the picture - not a tenth
    // of a second later.
    actx = new AudioCtx({ latencyHint: "interactive" });
  } catch {
    try {
      actx = new AudioCtx();
    } catch {
      return false;
    }
  }

  osc = actx.createOscillator();
  osc.type = "triangle";
  osc.frequency.value = C4;

  panner = createPanNode();

  toneFilter = actx.createBiquadFilter();
  toneFilter.type = "lowpass";
  toneFilter.frequency.value = 2600;
  toneFilter.Q.value = 0.4;

  gain = actx.createGain();
  gain.gain.value = 0;

  osc.connect(toneFilter);
  toneFilter.connect(gain);
  gain.connect(panner.node || actx.destination);
  if (panner.node) panner.node.connect(actx.destination);

  if (actx.state === "suspended") resumeAudio();

  return true;
}

// Starts the oscillator - on a running clock, and only once. Called from the
// first note, so the start always happens against a clock that moves.
function startOscillator() {
  if (oscStarted) return true;
  if (!actx || actx.state !== "running") return false;
  try {
    osc.start();
    oscStarted = true;
  } catch {
    // A browser may refuse twice on the same node; the note then stays quiet
    // until a fresh page.
    return false;
  }
  return true;
}

// Has a real gesture been seen on this document?
//
// The browser's own answer is `navigator.userActivation.hasBeenActive`: the
// document that was never touched has no permission to make noise, and the
// `resume()` that asks for it is refused - with a message in the console.
//
// The API is recent. In the browsers that do not have it, the flag below is
// the fallback: the app listens for the gestures anyway, so it knows when the
// first one arrives.
let gestoVisto = false;

function temActivacao() {
  const ativacao = navigator.userActivation;
  if (ativacao) return ativacao.hasBeenActive === true;
  return gestoVisto;
}

// Wakes a suspended context.
//
// While the context is suspended its clock is FROZEN, so a note scheduled
// against that clock waits for the resume to complete before it can be
// heard: the note arrives late, and the lateness is the resume's. The resume
// is asynchronous, so the promise is kept and the calls collapse into one.
function resumeAudio() {
  if (!actx) return;

  // The clock runs: nothing to wake. A resume left over from before the
  // context started is forgotten here - a browser may start the context by
  // itself, and the promise that asked for it may never settle.
  if (actx.state === "running") {
    resumePromise = null;
    tocaNotaPendente();
    return;
  }

  // Without a gesture the browser refuses the resume anyway, and says so in
  // the console. Asking anyway only produces noise and a promise that never
  // settles: the context stays suspended and the note waits - which is
  // exactly what happens without the request. The first gesture wakes it
  // (see the `wake` listener), and that gesture is the one that counts.
  if (!temActivacao()) return;

  // A pending request blocks a new one only while it is fresh: after that it
  // may be a request the browser never intended to answer, and the gesture
  // that has just happened is exactly the moment it can say yes.
  if (resumePromise && performance.now() - resumeStartedAt < RESUME_RETRY_MS) {
    return;
  }

  resumePromise = null;

  try {
    const pedido = actx.resume();
    resumeStartedAt = performance.now();
    resumePromise = pedido;
    pedido
      .then(() => {
        if (resumePromise === pedido) resumePromise = null;
        // The clock runs now: the note that was waiting for it is played.
        tocaNotaPendente();
      })
      .catch(() => {
        // The browser may refuse until the next user gesture.
        if (resumePromise === pedido) resumePromise = null;
      });
  } catch {
    resumePromise = null;
  }
}

// The note that arrived while the clock was frozen. It is played now, against
// the running clock, exactly as if the gesture had come a moment later.
function tocaNotaPendente() {
  if (!notaPendente) return;
  const level = notaPendente.level;
  notaPendente = null;
  playLevel(level);
}

// Creates the context before it is needed.
//
// Creating an AudioContext costs tens of milliseconds, and a context created
// outside a user gesture starts suspended. Both costs used to land on the
// FIRST note - the one the user was waiting for: the note that created the
// context arrived late, and the notes played while the context was still
// suspended were scheduled against a frozen clock and arrived late too.
//
// The app calls this when it starts, so the context is built and waiting.
//
// BUT only if the user has already touched the page: a context born before
// any gesture starts suspended anyway, and the browser says so in the console
// ("The AudioContext was not allowed to start"). When there has been no
// gesture yet, the context waits for the first one - and then it is born
// running, which is what we want. The cost of creating it lands on that first
// touch, and the note of that touch is played by `playLevel`, which asks for
// the context itself.
export function warmAudio() {
  if (!temActivacao()) return false;
  return ensureAudio();
}

// A context born outside a user gesture only wakes up on one. The app has
// gestures everywhere, so the first one wakes the audio - and by then the
// context is already built.
if (typeof window !== "undefined" && typeof document !== "undefined") {
  const wake = () => {
    // From here on the document counts as activated. In a browser that has
    // `navigator.userActivation` this flag is only a fallback - but in a
    // browser that does not, it is the only proof there is.
    gestoVisto = true;

    // O contexto pode ainda nao existir: o primeiro gesto e a occasiao de o
    // criar, e um contexto criado dentro de um gesto arranca a correr. A
    // criacao fica para o fim do gesto (o documento ja tem activacao), para
    // nao atrasar o toque que a provocou.
    if (!actx) {
      setTimeout(() => {
        if (!actx) ensureAudio();
      }, 0);
      return;
    }
    resumeAudio();
  };
  window.addEventListener("pointerdown", wake, { capture: true });
  window.addEventListener("keydown", wake, { capture: true });
  // A click covers the activations that come without a pointer or a key:
  // a screen reader, a switch, a voice command.
  window.addEventListener("click", wake, { capture: true });
}

// The node that places the tone to the left or the right.
//
// A StereoPannerNode is the plain answer, but it is not everywhere yet, so a
// PannerNode sitting on a circle in front of the listener is the fallback:
// same idea, positions instead of a pan value. Either way the level of the
// note does not change, only the side it comes from, and a browser with
// neither node simply keeps the tone centred.
function createPanNode() {
  try {
    if (typeof actx.createStereoPanner === "function") {
      const node = actx.createStereoPanner();
      node.pan.value = 0;
      return { node, mode: "stereo" };
    }

    const node = actx.createPanner();
    node.panningModel = "equalpower";
    node.distanceModel = "inverse";
    node.refDistance = 1;
    node.rolloffFactor = 0; // never quieter with distance, side only
    return { node, mode: "panner" };
  } catch {
    return { node: null, mode: "none" };
  }
}

// Moves a tone to the left or the right: -1 full left, 0 centre, +1 full
// right. Called for every probe point, so the tone glides instead of jumping
// when the pointer or the sweep moves.
function applyPan(pan, value, now) {
  if (!pan || !pan.node || pan.mode === "none") return;

  const v = value < -1 ? -1 : value > 1 ? 1 : value;

  if (pan.mode === "stereo") {
    pan.node.pan.setTargetAtTime(v, now, PAN_GLIDE);
    return;
  }

  // Same side on a circle in front of the listener: left edge, centre, right
  // edge. rolloffFactor 0 keeps the distance from changing the level.
  const angle = v * (Math.PI / 2);
  const x = Math.sin(angle) * 10;
  const z = -Math.cos(angle) * 10;

  try {
    pan.node.positionX.setTargetAtTime(x, now, PAN_GLIDE);
    pan.node.positionZ.setTargetAtTime(z, now, PAN_GLIDE);
  } catch {
    // Older browsers only expose the legacy setPosition method, which jumps.
    pan.node.setPosition(x, 0, z);
  }
}

export function setPan(value) {
  if (!actx) return;
  applyPan(panner, value, actx.currentTime);
}

export function playLevel(level) {
  if (!ensureAudio()) return false;

  // The clock is frozen (the context is still suspended): nothing is
  // scheduled now. The note is kept - the last one asked for - and played when
  // the resume completes, in the same click that woke the audio.
  if (actx.state !== "running") {
    notaPendente = { level };
    resumeAudio();
    return true;
  }

  notaPendente = null;

  // The clock runs now. The oscillator is started here if it never was: its
  // start is what the first note needs, and it must not happen against a
  // frozen clock (see oscStarted).
  if (!oscStarted && !startOscillator()) {
    // The clock was not running after all: the note waits for it again.
    notaPendente = { level };
    resumeAudio();
    return true;
  }

  const note = noteForLevel(level);
  const now = actx.currentTime;

  if (!sounding) {
    try {
      osc.frequency.cancelScheduledValues(now);
    } catch {
      // ignore
    }
    osc.frequency.setValueAtTime(note.freq, now);
    rampGain(GANHO_TOM * toneVolume, 0.018);
    sounding = true;
  } else if (Math.abs(note.freq - lastFreq) > 0.01) {
    // Fast but smooth glide while dragging or sweeping.
    osc.frequency.setTargetAtTime(note.freq, now, 0.012);
  }

  lastFreq = note.freq;
  return true;
}

// ---- The column mode: many tones at once ----
//
// Every probe of the column mode sounds together, so each one needs its own
// oscillator: its own pitch (the note of the column), its own loudness (the
// brightness of the point) and its own side (where the column is).

// Makes the pool of voices big enough for the probes, and no bigger.
export function ensurePoly(count) {
  if (!ensureAudio()) return false;

  // The voices of the column mode are born on a running clock as well: an
  // oscillator started while the context is suspended never sounds in every
  // browser. While the clock is frozen the notes are skipped, and the next
  // frame - a few milliseconds later - builds them.
  if (actx.state !== "running") {
    resumeAudio();
    return false;
  }

  const wanted = Math.max(1, Math.min(POLY_MAX, count));

  while (polyVoices.length > wanted) {
    const voice = polyVoices.pop();
    try {
      voice.osc.stop();
    } catch {
      // ignore
    }
    try {
      voice.osc.disconnect();
      voice.gain.disconnect();
      if (voice.pan.node) voice.pan.node.disconnect();
    } catch {
      // ignore
    }
  }

  while (polyVoices.length < wanted) {
    const voiceOsc = actx.createOscillator();
    voiceOsc.type = "triangle";
    voiceOsc.frequency.value = C4;

    const voiceGain = actx.createGain();
    voiceGain.gain.value = 0;

    const voicePan = createPanNode();

    voiceOsc.connect(voiceGain);
    voiceGain.connect(voicePan.node || actx.destination);
    if (voicePan.node) voicePan.node.connect(actx.destination);
    voiceOsc.start();

    polyVoices.push({
      osc: voiceOsc,
      gain: voiceGain,
      pan: voicePan,
      freq: C4,
      side: 0,
      level: 0,
      until: 0,
    });
  }

  return true;
}

// One column: the pitch is the note of the column, the loudness is the
// brightness of the point, and the side is where the column is.
export function setPolyVoice(index, freq, level, total, pan) {
  const voice = polyVoices[index];
  if (!voice || !actx) return false;

  const now = actx.currentTime;
  const steps = Math.max(1, (total || 1) - 1);
  const norm = Math.max(0, Math.min(1, ((level || 1) - 1) / steps));
  const target = GANHO_TOM * (POLI_MIN + norm * (POLI_MAX - POLI_MIN)) * toneVolume;

  if (Math.abs(freq - voice.freq) > 0.01) {
    voice.osc.frequency.setTargetAtTime(freq, now, 0.012);
    voice.freq = freq;
  }

  // The volume glides: it changes every frame, and a ramp cancelled every
  // frame would be heard as a tremolo. The glide only runs when the target
  // really changes, so the envelope is not restarted at every frame.
  if (Math.abs(target - voice.level) > 0.0005) {
    glideNodeGain(voice.gain, target, 0.05, now);
    voice.level = target;
  }

  if (pan !== voice.side) {
    applyPan(voice.pan, pan, now);
    voice.side = pan;
  }

  return true;
}

// One short note in one column: the note of the column, for the time asked
// for. This is the class-note mode: the probes are quiet, and a probe only
// sounds when the class under it changes.
export function playPolyNote(index, freq, durationMs, pan) {
  const voice = polyVoices[index];
  if (!voice || !actx) return false;

  // A frozen clock takes no envelope: the note is skipped, and the next
  // change of class - after the clock is running - plays it.
  if (actx.state !== "running") return false;

  const now = actx.currentTime;
  const seconds = Math.max(0.05, (durationMs || 300) / 1000);
  const level = GANHO_TOM * CLASSE_GANHO * toneVolume;
  const param = voice.gain.gain;

  if (typeof param.cancelAndHoldAtTime === "function") {
    try {
      param.cancelAndHoldAtTime(now);
    } catch {
      param.cancelScheduledValues(now);
    }
  } else {
    param.cancelScheduledValues(now);
  }

  if (Math.abs(freq - voice.freq) > 0.01) {
    voice.osc.frequency.setValueAtTime(freq, now);
    voice.freq = freq;
  }

  // A short attack, the note held for the time asked, and a short release.
  param.linearRampToValueAtTime(level, now + 0.02);
  param.setValueAtTime(level, now + seconds);
  param.linearRampToValueAtTime(0, now + seconds + 0.06);

  if (pan !== voice.side) {
    applyPan(voice.pan, pan, now);
    voice.side = pan;
  }

  voice.until = now + seconds + 0.06;
  return true;
}

// Uma voz que estava a tocar uma nota de classe volta à leitura contínua do
// brilho: segura o valor actual para o glide seguinte partir dele, sem saltar,
// e obriga o próximo setPolyVoice a aplicar o alvo.
export function resumePolyVoice(index) {
  const voice = polyVoices[index];
  if (!voice || !actx) return;
  const param = voice.gain.gain;
  if (actx.state === "running") {
    try {
      if (typeof param.cancelAndHoldAtTime === "function") {
        param.cancelAndHoldAtTime(actx.currentTime);
      } else {
        param.cancelScheduledValues(actx.currentTime);
      }
    } catch {
      // ignore
    }
  }
  voice.until = 0;
  voice.level = 0;
}

// Cala uma voz de coluna antes de voltar às notas de classe: a leitura
// contínua não pode ficar presa no último brilho.
export function stopPolyVoice(index, seconds = 0.04) {
  const voice = polyVoices[index];
  if (!voice || !actx) return;
  rampNodeGain(voice.gain, 0, seconds);
  voice.until = 0;
  voice.level = 0;
}

// The column voices go quiet together.
export function fadePoly(seconds = 0.14) {
  if (!actx) return;
  for (const voice of polyVoices) {
    rampNodeGain(voice.gain, 0, seconds);
    // The voice is silent now: the next glide has to start from zero, or the
    // volume would stay where it was.
    voice.level = 0;
  }
}

export function fadeOut(seconds = 0.14) {
  if (!actx) return;
  // The note is over: whatever was waiting for a clock that never came, or
  // that has not woken up yet, is dropped.
  notaPendente = null;
  rampGain(0, seconds);
  sounding = false;
}

export function stopAudio() {
  fadeOut(0.08);
}

export function isSounding() {
  return sounding;
}

// Is a note waiting for the clock to run?
//
// True only while the context is still suspended: a note has been asked for
// and is heard the moment the browser's audio wakes up, in the same gesture
// that woke it. The interface uses it to say so, because a first note that
// takes a moment in a browser that blocks the sound until a gesture looks
// like silence otherwise.
export function audioWaking() {
  return Boolean(notaPendente);
}
