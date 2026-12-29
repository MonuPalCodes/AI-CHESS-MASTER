// Web Audio API procedural sound effects — zero external audio files required, 100% offline.

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainValue = 0.08,
  delay = 0
): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(gainValue, ctx.currentTime + delay + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration + 0.02);
  } catch {
    // Ignore audio errors in headless/test environments
  }
}

export type ChessSoundType = 'move' | 'capture' | 'check' | 'castle' | 'promote' | 'success' | 'error' | 'gameover';

export function playChessSound(type: ChessSoundType, enabled = true): void {
  if (!enabled) return;
  switch (type) {
    case 'move':
      playTone(320, 0.08, 'triangle', 0.09);
      break;
    case 'capture':
      playTone(210, 0.11, 'sawtooth', 0.08);
      playTone(150, 0.09, 'triangle', 0.07, 0.03);
      break;
    case 'check':
      playTone(620, 0.12, 'square', 0.07);
      playTone(840, 0.16, 'triangle', 0.08, 0.07);
      break;
    case 'castle':
      playTone(300, 0.07, 'triangle', 0.08);
      playTone(420, 0.09, 'triangle', 0.08, 0.07);
      break;
    case 'promote':
      playTone(440, 0.09, 'triangle', 0.09);
      playTone(554, 0.09, 'triangle', 0.09, 0.07);
      playTone(659, 0.14, 'triangle', 0.1, 0.14);
      break;
    case 'success':
      playTone(523, 0.1, 'sine', 0.09);
      playTone(659, 0.12, 'sine', 0.09, 0.09);
      playTone(784, 0.2, 'sine', 0.1, 0.18);
      break;
    case 'error':
      playTone(220, 0.14, 'sawtooth', 0.06);
      playTone(185, 0.18, 'sawtooth', 0.06, 0.1);
      break;
    case 'gameover':
      playTone(392, 0.14, 'triangle', 0.09);
      playTone(523, 0.14, 'triangle', 0.09, 0.12);
      playTone(659, 0.25, 'triangle', 0.1, 0.24);
      break;
  }
}
