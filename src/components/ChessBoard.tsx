import React, { useMemo, useState } from 'react';
import { Chess, Square } from 'chess.js';
import type { BoardArrow, PieceColor, PieceType } from '../types/chess';
import { getKingSquare, isPromotionMove } from '../chess/chessService';
import { ChessPieceSvg } from './ChessPieces';

export type BoardTheme = 'classic-emerald' | 'royal-navy' | 'warm-walnut';

const BOARD_THEMES: Record<BoardTheme, { light: string; dark: string; border: string; coordLight: string; coordDark: string }> = {
  'classic-emerald': {
    light: '#E8EDF2',
    dark: '#4E7A66',
    border: '#1E293B',
    coordLight: '#4E7A66',
    coordDark: '#E8EDF2',
  },
  'royal-navy': {
    light: '#E2E8F0',
    dark: '#3B5278',
    border: '#1E293B',
    coordLight: '#3B5278',
    coordDark: '#E2E8F0',
  },
  'warm-walnut': {
    light: '#F0D9B5',
    dark: '#B58863',
    border: '#5C3D2E',
    coordLight: '#B58863',
    coordDark: '#F0D9B5',
  },
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

interface ChessBoardProps {
  fen: string;
  orientation?: PieceColor;
  boardTheme?: BoardTheme;
  interactive?: boolean;
  showCoordinates?: boolean;
  showLegalMoves?: boolean;
  lastMove?: { from: string; to: string } | null;
  highlightSquares?: string[];
  arrows?: BoardArrow[];
  onMove?: (from: Square, to: Square, promotion?: PieceType) => boolean | void | Promise<boolean | void>;
  allowedColor?: PieceColor | 'both';
  sizeClassName?: string;
}

function squareToCoords(square: string, orientation: PieceColor): { x: number; y: number } {
  const fileIdx = square.charCodeAt(0) - 'a'.charCodeAt(0);
  const rankIdx = 8 - parseInt(square[1], 10);
  const col = orientation === 'w' ? fileIdx : 7 - fileIdx;
  const row = orientation === 'w' ? rankIdx : 7 - rankIdx;
  return { x: col * 12.5 + 6.25, y: row * 12.5 + 6.25 };
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  orientation = 'w',
  boardTheme = 'classic-emerald',
  interactive = true,
  showCoordinates = true,
  showLegalMoves = true,
  lastMove = null,
  highlightSquares = [],
  arrows = [],
  onMove,
  allowedColor = 'both',
  sizeClassName = 'w-full max-w-[540px]',
}) => {
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square; color: PieceColor } | null>(
    null
  );
  const [dragFrom, setDragFrom] = useState<Square | null>(null);

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const theme = BOARD_THEMES[boardTheme] || BOARD_THEMES['classic-emerald'];
  const highlightSet = useMemo(() => new Set(highlightSquares), [highlightSquares]);

  const legalTargets = useMemo(() => {
    if (!selectedSquare || !showLegalMoves) return new Map<string, boolean>();
    const moves = chess.moves({ square: selectedSquare, verbose: true });
    const map = new Map<string, boolean>();
    for (const m of moves) {
      map.set(m.to, Boolean(m.captured));
    }
    return map;
  }, [chess, selectedSquare, showLegalMoves]);

  const kingInCheckSq = useMemo(() => {
    if (!chess.inCheck()) return null;
    return getKingSquare(chess, chess.turn());
  }, [chess]);

  const canSelectPiece = (sq: Square): boolean => {
    if (!interactive) return false;
    const piece = chess.get(sq);
    if (!piece) return false;
    if (piece.color !== chess.turn()) return false;
    if (allowedColor !== 'both' && piece.color !== allowedColor) return false;
    return true;
  };

  const attemptMove = (from: Square, to: Square) => {
    if (!interactive || !onMove) return;
    if (from === to) {
      setSelectedSquare(null);
      return;
    }

    const legalMoves = chess.moves({ square: from, verbose: true });
    const match = legalMoves.find((m) => m.to === to);
    if (!match) {
      if (canSelectPiece(to)) {
        setSelectedSquare(to);
      } else {
        setSelectedSquare(null);
      }
      return;
    }

    if (isPromotionMove(chess, from, to)) {
      const piece = chess.get(from);
      setPendingPromotion({ from, to, color: piece?.color || chess.turn() });
      setSelectedSquare(null);
      return;
    }

    onMove(from, to);
    setSelectedSquare(null);
  };

  const handleSquareClick = (sq: Square) => {
    if (!interactive) return;

    if (selectedSquare) {
      if (selectedSquare === sq) {
        setSelectedSquare(null);
        return;
      }
      if (legalTargets.has(sq)) {
        attemptMove(selectedSquare, sq);
        return;
      }
    }

    if (canSelectPiece(sq)) {
      setSelectedSquare(sq);
    } else {
      setSelectedSquare(null);
    }
  };

  const displayRanks = orientation === 'w' ? RANKS : [...RANKS].reverse();
  const displayFiles = orientation === 'w' ? FILES : [...FILES].reverse();

  return (
    <div className={`relative mx-auto select-none ${sizeClassName}`}>
      <div
        className="relative aspect-square w-full overflow-hidden rounded-xl border-4 shadow-premium"
        style={{ borderColor: theme.border }}
        role="grid"
        aria-label="Interactive Chessboard"
      >
        <div className="grid h-full w-full grid-cols-8 grid-rows-8">
          {displayRanks.map((rank, rIdx) =>
            displayFiles.map((file, fIdx) => {
              const sq = `${file}${rank}` as Square;
              const isLight = (FILES.indexOf(file) + RANKS.indexOf(rank)) % 2 === 0;
              const piece = chess.get(sq);
              const isSelected = selectedSquare === sq;
              const isLastFrom = lastMove?.from === sq;
              const isLastTo = lastMove?.to === sq;
              const isHighlighted = highlightSet.has(sq);
              const isKingCheck = kingInCheckSq === sq;
              const isLegalTarget = legalTargets.has(sq);
              const isCaptureTarget = legalTargets.get(sq) === true;

              return (
                <button
                  key={sq}
                  type="button"
                  data-square={sq}
                  onClick={() => handleSquareClick(sq)}
                  onDragOver={(e) => {
                    if (interactive) e.preventDefault();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragFrom) {
                      attemptMove(dragFrom, sq);
                      setDragFrom(null);
                    }
                  }}
                  className="relative flex h-full w-full items-center justify-center p-0.5 focus:outline-none"
                  style={{
                    backgroundColor: isLight ? theme.light : theme.dark,
                  }}
                  aria-label={`Square ${sq}${piece ? ` ${piece.color === 'w' ? 'White' : 'Black'} ${piece.type}` : ''}`}
                >
                  {/* Last move golden overlay */}
                  {(isLastFrom || isLastTo) && (
                    <div className="pointer-events-none absolute inset-0 bg-gold-400/40" />
                  )}

                  {/* Custom lesson/hint highlight */}
                  {isHighlighted && (
                    <div className="pointer-events-none absolute inset-0 bg-emerald-400/40 ring-2 ring-inset ring-emerald-400" />
                  )}

                  {/* Selected square */}
                  {isSelected && (
                    <div className="pointer-events-none absolute inset-0 bg-emerald-500/45 ring-2 ring-inset ring-gold-300" />
                  )}

                  {/* King in check glow */}
                  {isKingCheck && (
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(239,68,68,0.85) 0%, rgba(220,38,38,0.55) 60%, rgba(185,28,28,0) 100%)',
                      }}
                    />
                  )}

                  {/* Legal move indicators */}
                  {isLegalTarget && !isCaptureTarget && (
                    <span className="pointer-events-none z-10 h-[28%] w-[28%] rounded-full bg-navy-950/35" />
                  )}
                  {isLegalTarget && isCaptureTarget && (
                    <span className="pointer-events-none absolute inset-1 z-10 rounded-full border-[4px] border-navy-950/35" />
                  )}

                  {/* Chess piece */}
                  {piece && (
                    <div
                      draggable={canSelectPiece(sq)}
                      onDragStart={() => {
                        if (canSelectPiece(sq)) {
                          setDragFrom(sq);
                          setSelectedSquare(sq);
                        }
                      }}
                      onDragEnd={() => setDragFrom(null)}
                      className={`z-10 h-[88%] w-[88%] transition-transform duration-150 ${
                        canSelectPiece(sq) ? 'cursor-grab active:cursor-grabbing hover:scale-105' : ''
                      }`}
                    >
                      <ChessPieceSvg color={piece.color} type={piece.type} />
                    </div>
                  )}

                  {/* Rank coordinate (left column) */}
                  {showCoordinates && fIdx === 0 && (
                    <span
                      className="pointer-events-none absolute left-1 top-0.5 z-10 text-[10px] font-bold leading-none opacity-80 sm:text-xs"
                      style={{ color: isLight ? theme.coordLight : theme.coordDark }}
                    >
                      {rank}
                    </span>
                  )}

                  {/* File coordinate (bottom row) */}
                  {showCoordinates && rIdx === 7 && (
                    <span
                      className="pointer-events-none absolute bottom-0.5 right-1 z-10 text-[10px] font-bold leading-none opacity-80 sm:text-xs"
                      style={{ color: isLight ? theme.coordLight : theme.coordDark }}
                    >
                      {file}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* SVG Arrow Overlay (AI Coach hints, best move, lesson demos) */}
        {arrows.length > 0 && (
          <svg
            viewBox="0 0 100 100"
            className="pointer-events-none absolute inset-0 z-20 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <marker id="arrowhead-gold" markerWidth="4" markerHeight="4" refX="2.4" refY="2" orient="auto">
                <polygon points="0 0, 4 2, 0 4" fill="#F5C451" />
              </marker>
              <marker id="arrowhead-emerald" markerWidth="4" markerHeight="4" refX="2.4" refY="2" orient="auto">
                <polygon points="0 0, 4 2, 0 4" fill="#10B981" />
              </marker>
              <marker id="arrowhead-red" markerWidth="4" markerHeight="4" refX="2.4" refY="2" orient="auto">
                <polygon points="0 0, 4 2, 0 4" fill="#EF4444" />
              </marker>
            </defs>
            {arrows.map((arrow, idx) => {
              const from = squareToCoords(arrow.from, orientation);
              const to = squareToCoords(arrow.to, orientation);
              const dx = to.x - from.x;
              const dy = to.y - from.y;
              const len = Math.hypot(dx, dy) || 1;
              const shorten = 2.6;
              const x2 = to.x - (dx / len) * shorten;
              const y2 = to.y - (dy / len) * shorten;
              const color = arrow.color || '#10B981';
              const markerId =
                color === '#F5C451'
                  ? 'url(#arrowhead-gold)'
                  : color === '#EF4444'
                    ? 'url(#arrowhead-red)'
                    : 'url(#arrowhead-emerald)';
              return (
                <line
                  key={`${arrow.from}-${arrow.to}-${idx}`}
                  x1={from.x}
                  y1={from.y}
                  x2={x2}
                  y2={y2}
                  stroke={color}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeOpacity="0.86"
                  markerEnd={markerId}
                />
              );
            })}
          </svg>
        )}

        {/* Pawn Promotion Picker Modal */}
        {pendingPromotion && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-navy-950/75 backdrop-blur-sm">
            <div className="rounded-2xl border border-gold-500/40 bg-navy-900 p-4 text-center shadow-2xl">
              <p className="mb-3 text-sm font-semibold text-gold-300">Choose Promotion Piece</p>
              <div className="flex gap-2">
                {(['q', 'r', 'b', 'n'] as PieceType[]).map((pieceType) => (
                  <button
                    key={pieceType}
                    type="button"
                    onClick={() => {
                      if (onMove) {
                        onMove(pendingPromotion.from, pendingPromotion.to, pieceType);
                      }
                      setPendingPromotion(null);
                    }}
                    className="h-14 w-14 rounded-xl border border-slate-700 bg-navy-800 p-2 transition hover:border-gold-400 hover:bg-navy-700"
                    aria-label={`Promote to ${pieceType}`}
                  >
                    <ChessPieceSvg color={pendingPromotion.color} type={pieceType} />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPendingPromotion(null)}
                className="mt-3 text-xs text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
