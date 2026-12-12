// Tiny WebAudio synth: no files, no network. M toggles mute.
let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export const sfx = {
  play: () => tone(520, 0.12, "triangle", 0.08, 780),
  hit: () => tone(160, 0.16, "sawtooth", 0.1, 70),
  block: () => tone(240, 0.14, "square", 0.05, 180),
  draw: () => tone(880, 0.07, "sine", 0.04, 1180),
  hurt: () => tone(110, 0.25, "sawtooth", 0.12, 55),
  gold: () => { tone(1320, 0.09, "sine", 0.06); setTimeout(() => tone(1760, 0.12, "sine", 0.06), 70); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, "triangle", 0.09), i * 120)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, "triangle", 0.09), i * 160)),
  turn: () => tone(392, 0.1, "sine", 0.05, 523),
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
