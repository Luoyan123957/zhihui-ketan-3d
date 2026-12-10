const storageKey = 'xiaoke-sound-muted';
let muted = false;
try { muted = localStorage.getItem(storageKey) === 'true'; } catch {}
let audio;

const notes = {
  switch: [[820, 0, 0.041, 0.12, 'triangle', 245]],
  impact: [[220, 0, 0.16, 0.15, 'triangle', 82], [510, 0, 0.066, 0.035, 'sine']],
  short: [[175, 0, 0.2, 0.085, 'sine'], [175, 0.28, 0.14, 0.06, 'sine']],
  success: [[659.25, 0, 0.14, 0.10, 'sine'], [880, 0.10, 0.22, 0.10, 'sine']]
};

export function unlockSound() {
  if (muted) return;
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Context) return;
  try {
    audio ||= new Context();
    if (audio.state !== 'running') audio.resume().catch(() => {});
  } catch {}
}

export function isSoundMuted() {
  return muted;
}

export function setSoundMuted(value) {
  muted = value;
  if (muted) audio?.suspend().catch(() => {});
  else unlockSound();
  try { localStorage.setItem(storageKey, String(muted)); } catch {}
}

export function playSound(effect) {
  if (muted || audio?.state !== 'running') return;
  for (const [frequency, delay, duration, volume, wave, end = frequency] of notes[effect] || []) {
    const at = audio.currentTime + delay;
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, at);
    oscillator.frequency.exponentialRampToValueAtTime(end, at + duration);
    envelope.gain.setValueAtTime(0.001, at);
    envelope.gain.linearRampToValueAtTime(volume, at + 0.006);
    envelope.gain.exponentialRampToValueAtTime(0.001, at + duration);
    oscillator.connect(envelope).connect(audio.destination);
    oscillator.start(at);
    oscillator.stop(at + duration + 0.01);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
  }
}
