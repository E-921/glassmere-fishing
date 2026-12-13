// Keyboard and mouse, translated into intentions the game loop reads.
// SPACE is the whole verb set: charge, cast, jig, hook, reel.
import { W, H, clamp } from './config.js';
import { wakeAudio } from './audio.js';

export const keys = new Set();
export const mouse = { x: 620, y: 300, down: false, clicked: null };
let pressQueue = [];

export function attachInput(canvas, onPress) {
  const toLogical = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) / r.width * W,
      y: (e.clientY - r.top) / r.height * H,
    };
  };
  window.addEventListener('keydown', (e) => {
    wakeAudio();
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!e.repeat) { keys.add(e.code); pressQueue.push(e.code); onPress(e.code); }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('mousemove', (e) => {
    const p = toLogical(e);
    mouse.x = clamp(p.x, 0, W); mouse.y = clamp(p.y, 0, H);
  });
  canvas.addEventListener('mousedown', (e) => {
    wakeAudio();
    mouse.down = true;
    const p = toLogical(e);
    mouse.clicked = p;
    pressQueue.push('Mouse');
    onPress('Mouse', p);
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });
}
export function spaceHeld() { return keys.has('Space') || mouse.down; }
export function drainPresses() { const q = pressQueue; pressQueue = []; return q; }
