/**
 * Chess sounds are synthesized with the Web Audio API,
 * so there are no audio files to download or host.
 */

export type SoundName =
  | "move"
  | "capture"
  | "castle"
  | "check"
  | "promote"
  | "start"
  | "win"
  | "lose"
  | "draw"
  | "notify"
  | "tick";

const STORAGE_KEY = "chess_sound_enabled";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;

function readPref(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "0";
  } catch {
    return true;
  }
}

let enabled = typeof window !== "undefined" ? readPref() : true;

export function isSoundEnabled() {
  return enabled;
}

export function setSoundEnabled(value: boolean) {
  enabled = value;
  try {
    localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
  } catch {
    // ignore
  }
}

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
  }
  return ctx;
}

/** Mobile browsers only play audio after the user has interacted with the page once. */
export function unlockAudio() {
  const c = getContext();
  if (c && c.state === "suspended") void c.resume();
}

if (typeof window !== "undefined") {
  for (const evt of ["pointerdown", "touchend", "keydown"]) {
    window.addEventListener(evt, unlockAudio, { passive: true });
  }
}

// ------------------------------------------
// Building blocks
// ------------------------------------------

interface ToneOptions {
  type?: OscillatorType;
  gain?: number;
  endFreq?: number;
}

function tone(
  c: AudioContext,
  freq: number,
  start: number,
  dur: number,
  { type = "sine", gain = 0.2, endFreq }: ToneOptions = {},
) {
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + dur);

  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

  osc.connect(g);
  g.connect(master!);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

function noise(
  c: AudioContext,
  start: number,
  dur: number,
  { freq = 1500, q = 1, gain = 0.3 } = {},
) {
  if (!noiseBuffer) {
    noiseBuffer = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  const src = c.createBufferSource();
  src.buffer = noiseBuffer;

  const filter = c.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = q;

  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

  src.connect(filter);
  filter.connect(g);
  g.connect(master!);
  src.start(start);
  src.stop(start + dur + 0.02);
}

// ------------------------------------------
// Sound definitions
// ------------------------------------------

function woodTock(c: AudioContext, t: number, pitch = 1) {
  tone(c, 190 * pitch, t, 0.09, { gain: 0.5, endFreq: 90 * pitch });
  noise(c, t, 0.05, { freq: 1800 * pitch, q: 1, gain: 0.35 });
}

const SOUNDS: Record<SoundName, (c: AudioContext, t: number) => void> = {
  move: (c, t) => woodTock(c, t),

  capture: (c, t) => {
    tone(c, 150, t, 0.14, { gain: 0.65, endFreq: 60 });
    noise(c, t, 0.1, { freq: 1200, q: 0.8, gain: 0.65 });
    noise(c, t + 0.045, 0.05, { freq: 2400, q: 1, gain: 0.3 });
  },

  castle: (c, t) => {
    woodTock(c, t, 0.9);
    woodTock(c, t + 0.13, 1.1);
  },

  check: (c, t) => {
    woodTock(c, t);
    tone(c, 880, t + 0.07, 0.14, { type: "triangle", gain: 0.28 });
    tone(c, 880, t + 0.23, 0.18, { type: "triangle", gain: 0.28 });
  },

  promote: (c, t) => {
    woodTock(c, t);
    [523, 659, 784, 1047].forEach((f, i) =>
      tone(c, f, t + 0.08 + i * 0.07, 0.14, { type: "triangle", gain: 0.2 }),
    );
  },

  start: (c, t) => {
    tone(c, 392, t, 0.16, { type: "triangle", gain: 0.25 });
    tone(c, 523, t + 0.14, 0.24, { type: "triangle", gain: 0.25 });
  },

  win: (c, t) => {
    [523, 659, 784, 1047].forEach((f, i) =>
      tone(c, f, t + i * 0.12, 0.3, { type: "triangle", gain: 0.26 }),
    );
  },

  lose: (c, t) => {
    [392, 330, 262, 196].forEach((f, i) =>
      tone(c, f, t + i * 0.14, 0.34, { type: "triangle", gain: 0.24 }),
    );
  },

  draw: (c, t) => {
    tone(c, 440, t, 0.22, { type: "triangle", gain: 0.22 });
    tone(c, 349, t + 0.2, 0.32, { type: "triangle", gain: 0.22 });
  },

  notify: (c, t) => {
    tone(c, 660, t, 0.12, { type: "sine", gain: 0.25 });
    tone(c, 880, t + 0.1, 0.16, { type: "sine", gain: 0.25 });
  },

  tick: (c, t) => {
    tone(c, 1100, t, 0.05, { type: "square", gain: 0.08 });
  },
};

export function playSound(name: SoundName) {
  if (!enabled) return;
  const c = getContext();
  if (!c) return;
  if (c.state === "suspended") void c.resume();

  try {
    SOUNDS[name](c, c.currentTime);
  } catch {
    // never let an audio failure break the game
  }
}

/** Pick the sound from the SAN: O-O castle, x capture, = promotion, + / # check. */
export function playMoveSound(san: string) {
  if (san.includes("+") || san.includes("#")) playSound("check");
  else if (san.includes("=")) playSound("promote");
  else if (san.startsWith("O-O")) playSound("castle");
  else if (san.includes("x")) playSound("capture");
  else playSound("move");
}
