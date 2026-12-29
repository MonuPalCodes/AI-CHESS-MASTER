import { Chess } from 'chess.js';
import type { EngineEvaluation } from '../types/chess';
import { evaluatePositionLocally } from './localEvaluator';

export type EngineStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface EngineStrengthPreset {
  id: 'beginner' | 'intermediate' | 'advanced';
  label: string;
  description: string;
  skillLevel: number; // Stockfish UCI Skill Level 0-20
  depth: number;
  movetimeMs: number;
  approxElo: string;
}

export const ENGINE_PRESETS: EngineStrengthPreset[] = [
  {
    id: 'beginner',
    label: 'Beginner Coach',
    description: 'Gentle opponent that makes human-like mistakes so you can practice fundamentals.',
    skillLevel: 1,
    depth: 4,
    movetimeMs: 250,
    approxElo: '~800–1000',
  },
  {
    id: 'intermediate',
    label: 'Club Player',
    description: 'Solid tactical opponent that punishes hanging pieces and plays sound openings.',
    skillLevel: 8,
    depth: 10,
    movetimeMs: 550,
    approxElo: '~1400–1700',
  },
  {
    id: 'advanced',
    label: 'Strong Master',
    description: 'Deep tactical calculation and sharp positional play powered by Stockfish NNUE.',
    skillLevel: 18,
    depth: 14,
    movetimeMs: 900,
    approxElo: '~2200+',
  },
];

export function mapStrengthToConfig(strength: number): { skillLevel: number; depth: number; movetimeMs: number } {
  const clamped = Math.max(1, Math.min(20, Math.round(strength)));
  if (clamped <= 5) {
    return { skillLevel: clamped - 1, depth: 4 + Math.floor(clamped / 2), movetimeMs: 250 };
  }
  if (clamped <= 12) {
    return { skillLevel: clamped, depth: 8 + Math.floor((clamped - 5) / 2), movetimeMs: 500 };
  }
  return { skillLevel: clamped, depth: 12 + Math.floor((clamped - 12) / 3), movetimeMs: 850 };
}

class StockfishEngineManager {
  private worker: Worker | null = null;
  private status: EngineStatus = 'idle';
  private errorMessage: string | null = null;
  private listeners = new Set<(status: EngineStatus, error: string | null) => void>();
  private queue: Promise<void> = Promise.resolve();

  getStatus(): { status: EngineStatus; errorMessage: string | null } {
    return { status: this.status, errorMessage: this.errorMessage };
  }

  subscribe(listener: (status: EngineStatus, error: string | null) => void): () => void {
    this.listeners.add(listener);
    listener(this.status, this.errorMessage);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setStatus(status: EngineStatus, errorMessage: string | null = null): void {
    this.status = status;
    this.errorMessage = errorMessage;
    for (const fn of this.listeners) {
      fn(status, errorMessage);
    }
  }

  async init(): Promise<boolean> {
    if (this.status === 'ready' && this.worker) return true;
    if (typeof Worker === 'undefined') {
      this.setStatus('error', 'Web Workers are not supported in this browser environment.');
      return false;
    }

    this.setStatus('loading', null);

    try {
      this.terminate();
      const workerUrl = new URL('./engine/stockfish-19-lite-single.js', window.location.href).href;
      const worker = new Worker(workerUrl);

      const ready = await new Promise<boolean>((resolve) => {
        const timeout = window.setTimeout(() => {
          resolve(false);
        }, 10000);

        worker.onmessage = (event: MessageEvent) => {
          const line = typeof event.data === 'string' ? event.data : String(event.data || '');
          if (line.includes('uciok')) {
            worker.postMessage('isready');
          } else if (line.includes('readyok')) {
            window.clearTimeout(timeout);
            resolve(true);
          }
        };

        worker.onerror = () => {
          window.clearTimeout(timeout);
          resolve(false);
        };

        worker.postMessage('uci');
      });

      if (!ready) {
        worker.terminate();
        this.setStatus(
          'error',
          'Stockfish WebAssembly engine could not initialize. You can retry or continue with the built-in local evaluator.'
        );
        return false;
      }

      this.worker = worker;
      this.setStatus('ready', null);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error initializing Stockfish WebAssembly.';
      this.setStatus('error', `Stockfish load failed: ${msg}`);
      return false;
    }
  }

  async retry(): Promise<boolean> {
    this.terminate();
    return this.init();
  }

  terminate(): void {
    if (this.worker) {
      try {
        this.worker.terminate();
      } catch {
        // Ignore
      }
      this.worker = null;
    }
  }

  /**
   * Analyses a FEN position using Stockfish WASM in a Web Worker.
   * Automatically serializes concurrent calls and falls back cleanly to the local evaluator if WASM is unavailable.
   */
  async evaluate(
    fen: string,
    options?: { depth?: number; movetimeMs?: number; skillLevel?: number }
  ): Promise<EngineEvaluation> {
    let result: EngineEvaluation | null = null;

    this.queue = this.queue.then(async () => {
      if (this.status === 'idle') {
        await this.init();
      }

      if (this.status !== 'ready' || !this.worker) {
        result = evaluatePositionLocally(fen, 2, options?.skillLevel ?? 10);
        return;
      }

      const depth = options?.depth ?? 10;
      const movetimeMs = options?.movetimeMs ?? 450;
      const skillLevel = options?.skillLevel ?? 20;

      const chess = new Chess(fen);
      const sideSign = chess.turn() === 'w' ? 1 : -1;

      result = await new Promise<EngineEvaluation>((resolve) => {
        const worker = this.worker!;
        let bestCp = 0;
        let bestMate: number | null = null;
        let bestPv: string[] = [];
        let reachedDepth = 0;

        const fallbackTimer = window.setTimeout(() => {
          try {
            worker.postMessage('stop');
          } catch {
            // ignore
          }
          resolve(evaluatePositionLocally(fen, 2, skillLevel));
        }, Math.max(4000, movetimeMs + 3500));

        worker.onmessage = (event: MessageEvent) => {
          const line = typeof event.data === 'string' ? event.data : String(event.data || '');

          if (line.startsWith('info ')) {
            const depthMatch = line.match(/\bdepth (\d+)/);
            if (depthMatch) reachedDepth = parseInt(depthMatch[1], 10);

            const cpMatch = line.match(/\bscore cp (-?\d+)/);
            if (cpMatch) {
              bestCp = parseInt(cpMatch[1], 10) * sideSign;
              bestMate = null;
            }

            const mateMatch = line.match(/\bscore mate (-?\d+)/);
            if (mateMatch) {
              const rawMate = parseInt(mateMatch[1], 10);
              bestMate = rawMate * sideSign;
              bestCp = bestMate > 0 ? 1500 : -1500;
            }

            const pvMatch = line.match(/\bpv (.+)$/);
            if (pvMatch) {
              bestPv = pvMatch[1].trim().split(/\s+/);
            }
          } else if (line.startsWith('bestmove ')) {
            window.clearTimeout(fallbackTimer);
            const parts = line.split(/\s+/);
            const bestMoveUci = parts[1] && parts[1] !== '(none)' ? parts[1] : bestPv[0] || '';
            resolve({
              cp: bestCp,
              mate: bestMate,
              bestMoveUci,
              pv: bestPv,
              depth: reachedDepth || depth,
              source: 'stockfish-wasm',
            });
          }
        };

        worker.postMessage('stop');
        worker.postMessage(`setoption name Skill Level value ${Math.max(0, Math.min(20, skillLevel))}`);
        worker.postMessage(`position fen ${fen}`);
        worker.postMessage(`go depth ${depth} movetime ${movetimeMs}`);
      });
    });

    await this.queue;
    return result || evaluatePositionLocally(fen, 2, options?.skillLevel ?? 10);
  }

  async getBestMoveForStrength(fen: string, strength: number): Promise<EngineEvaluation> {
    const cfg = mapStrengthToConfig(strength);
    return this.evaluate(fen, cfg);
  }
}

export const stockfishEngine = new StockfishEngineManager();

export function formatEvaluationLabel(cp: number, mate: number | null): string {
  if (mate !== null) {
    if (mate === 0) return 'Mate';
    return mate > 0 ? `M${mate}` : `-M${Math.abs(mate)}`;
  }
  const pawns = cp / 100;
  if (Math.abs(pawns) < 0.15) return '0.0';
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

export function explainEvaluationSimply(cp: number, mate: number | null): string {
  if (mate !== null) {
    if (mate > 0) return `White has a forced checkmate in ${Math.abs(mate)} move${Math.abs(mate) === 1 ? '' : 's'}!`;
    if (mate < 0) return `Black has a forced checkmate in ${Math.abs(mate)} move${Math.abs(mate) === 1 ? '' : 's'}!`;
    return 'Checkmate on the board.';
  }
  const abs = Math.abs(cp);
  const side = cp >= 0 ? 'White' : 'Black';
  if (abs < 45) return 'The position is roughly equal — both sides have fair chances.';
  if (abs < 130) return `${side} has a slight advantage (about a pawn's worth of better activity).`;
  if (abs < 300) return `${side} has a clear advantage and is in control.`;
  return `${side} has a winning advantage — stay focused and convert cleanly.`;
}
