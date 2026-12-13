// Glassmere layout and palette. One logical stage, scaled to the window;
// every module draws in these coordinates so screenshots match play.
export const W = 1280;
export const H = 800;
export const SURFACE_Y = 268;      // waterline
export const LAKE_LEFT = 118;      // open water starts past the dock
export const LAKE_RIGHT = 1012;    // ledger panel owns the right strip
export const PANEL_X = 1024;
export const DOCK_X = 96;
export const ANGLER = { x: 150, y: SURFACE_Y - 6 };

export const INK = '#17303a';
export const PAPER = '#f3ead6';
export const PAPER_DIM = '#d9cba6';
export const CORAL = '#e4572e';
export const GOLD = '#e9b44c';
export const TEAL = '#1d6f6a';

export const DAY_START = 5 * 60 + 40;   // 05:40, first light
export const DAY_END = 21 * 60;         // 21:00, Mabel locks the harbour gate
export const CAST_MINUTES = [24, 44];   // a cast, a wait, a fight: the clock cost

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function clockLabel(mins) {
  const h = Math.floor(mins / 60) % 24;
  const m = Math.floor(mins % 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}
export function daypart(mins) {
  if (mins < 7 * 60 + 30) return 'dawn';
  if (mins < 11 * 60) return 'morning';
  if (mins < 15 * 60 + 30) return 'midday';
  if (mins < 18 * 60 + 30) return 'afternoon';
  if (mins < 20 * 60) return 'dusk';
  return 'night';
}
