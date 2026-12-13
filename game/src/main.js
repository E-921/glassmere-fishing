// Glassmere: the loop that ties spot, hour, depth and bait to a bite,
// and a bite to the ledger. One day runs 05:40 to 21:00; every cast
// spends clock, so where and when you fish is the strategy.
import { W, H, clamp, CAST_MINUTES, clockLabel } from './config.js';
import { SPOTS, BAITS, speciesById } from './species.js';
import { makeRng, hashSeed } from './random.js';
import {
  newGame, say, recordCatch, settleDay, nextDay, buyRow,
  advanceClock, creelValue,
} from './state.js';
import { beginCast, updateFlight, updateWait, updateFight, jig, hookFish, castTarget } from './fish.js';
import { drawScene } from './render.js';
import { drawHud } from './hud.js';
import { attachInput, keys, mouse, spaceHeld } from './input.js';
import { sfx, setRain } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = params.has('seed') ? hashSeed(params.get('seed')) : (Date.now() % 2147483647);
const g = newGame(makeRng(seed));
if (params.has('shot')) applyShot(g, params.get('shot'));
setRain(g.weather.id === 'rain');
window.__glassmere = g; // play-test handle; harmless in the hosted copy

function resize() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = Math.round(W * scale * devicePixelRatio);
  canvas.height = Math.round(H * scale * devicePixelRatio);
  canvas.style.width = `${Math.round(W * scale)}px`;
  canvas.style.height = `${Math.round(H * scale)}px`;
  canvas.style.left = `${Math.round((innerWidth - W * scale) / 2)}px`;
  canvas.style.top = `${Math.round((innerHeight - H * scale) / 2)}px`;
  canvas.style.position = 'fixed';
}
addEventListener('resize', resize);
resize();

function announce(text) { status.textContent = text; }

function endCastDayCheck() {
  // The clock only bites between casts: finish the fight you are in,
  // then Mabel locks the gate.
  if (g.clock >= 21 * 60 && g.mode === 'idle') {
    settleDay(g);
    g.mode = 'ledger';
    sfx.page();
    announce(`Day ${g.day} settled.`);
    return true;
  }
  return false;
}

function finishCast(minutes) {
  advanceClock(g, minutes);
  g.cast = null;
  g.mode = 'idle';
  endCastDayCheck();
}

function onPress(code, point) {
  if (code === 'KeyP') { g.paused = !g.paused; return; }
  if (g.paused) return;
  if (g.mode === 'title' && (code === 'Space' || code === 'Mouse')) {
    g.mode = 'idle';
    say(g, `Day 1, ${g.weather.name}. Dues ${g.dues}c by dark. Mabel wants ${g.order.need} ${speciesById[g.order.species].name}.`, 5.5);
    sfx.page();
    return;
  }
  if (g.mode === 'ledger' && (code === 'Space' || code === 'Mouse')) {
    nextDay(g);
    setRain(g.weather.id === 'rain');
    sfx.page();
    return;
  }
  if (g.mode === 'caught' && (code === 'Space' || code === 'Mouse')) {
    finishCast(g.rng.int(CAST_MINUTES[0], CAST_MINUTES[1]));
    return;
  }
  if (code === 'KeyB' || code === 'KeyL') {
    if (g.mode === 'idle') { g.mode = 'shop'; sfx.page(); }
    else if (g.mode === 'shop') { g.mode = 'idle'; sfx.page(); }
    return;
  }
  if (code === 'Escape' && g.mode === 'shop') { g.mode = 'idle'; return; }
  if (g.mode === 'shop' && code === 'Mouse' && point && g.shopRowRects) {
    const hit = g.shopRowRects.find((r) => point.x >= r.x && point.x <= r.x + r.w && point.y >= r.y && point.y <= r.y + r.h);
    if (hit) {
      if (buyRow(g, hit.row)) {
        sfx.coin();
        say(g, `${hit.row.name} is yours. ${g.coins} coins left.`, 3);
        if (hit.row.kind === 'bait') g.mode = 'idle';
      } else {
        sfx.denied();
        say(g, hit.row.owned ? 'Already on your shelf.' : `Mabel shakes her head: ${hit.row.price}c, and you hold ${g.coins}c.`, 3);
      }
    }
    return;
  }
  if (g.mode === 'idle') {
    const spotKeys = ['Digit1', 'Digit2', 'Digit3', 'Digit4'];
    const idx = spotKeys.indexOf(code);
    if (idx >= 0) { chooseSpot(idx); return; }
    if (code === 'Mouse' && point && point.y > H - 62 && point.x < 700) {
      chooseSpot(Math.floor((point.x - 18) / 172));
      return;
    }
    if (code === 'KeyQ' || code === 'KeyE') { cycleBait(code === 'KeyE' ? 1 : -1); return; }
    if (code === 'Space' || code === 'Mouse') {
      g.mode = 'charge';
      g.power = 0;
      g.chargeDir = 1;
      sfx.castCharge();
      return;
    }
  }
  if (g.mode === 'wait' && (code === 'Space' || code === 'Mouse')) {
    const c = g.cast;
    if (c.took) {
      hookFish(g);
      say(g, `${c.bite.species.name} on! Reel green, ease red.`, 2.6);
      announce(`Hooked a ${c.bite.species.name}.`);
    } else {
      jig(g);
    }
  }
}

function chooseSpot(idx) {
  const spot = SPOTS[idx];
  if (!spot) return;
  if (spot.unlock > 0 && !g.fallsPass) {
    sfx.denied();
    say(g, `The Falls gate is locked. Mabel sells the pass for ${spot.unlock}c (B).`, 3.4);
    return;
  }
  g.spot = spot.id;
  say(g, `${spot.name}: ${spot.note}.`, 3);
  sfx.page();
}

function cycleBait(dir) {
  const owned = BAITS.filter((b) => g.ownedBaits.has(b.id));
  const i = owned.findIndex((b) => b.id === g.bait);
  g.bait = owned[(i + dir + owned.length) % owned.length].id;
  say(g, `Bait: ${owned[(i + dir + owned.length) % owned.length].name}.`, 2);
}

attachInput(canvas, onPress);

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (g.paused) dt = 0;
  if (params.has('shot')) dt = 0; // screenshot states hold still
  g.t += dt;
  update(dt);
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  ctx.fillStyle = '#0d1b22';
  ctx.fillRect(0, 0, W, H);
  drawScene(ctx, g);
  drawHud(ctx, g);
}
requestAnimationFrame(frame);

function update(dt) {
  if (dt === 0) return;
  g.aimX = clamp(mouse.x, 230, 990);
  if (g.mode === 'idle') {
    if (keys.has('KeyA')) g.depth = clamp(g.depth - dt * 0.5, 0.05, 1);
    if (keys.has('KeyD')) g.depth = clamp(g.depth + dt * 0.5, 0.05, 1);
  }
  if (g.mode === 'charge') {
    g.power += dt * 0.85 * g.chargeDir;
    if (g.power >= 1) { g.power = 1; g.chargeDir = -1; }
    if (g.power <= 0 && g.chargeDir < 0) g.chargeDir = 1;
    if (!spaceHeld()) {
      const power = Math.max(0.14, g.power);
      beginCast(g, power);
      const { quality } = castTarget(g, power);
      if (quality > 0.82) say(g, 'Right against the structure. That is the cast.', 2.4);
      else if (quality < 0.25) say(g, 'Open sand. The runts live there.', 2.4);
    }
  }
  if (g.mode === 'flight') updateFlight(g, dt);
  if (g.mode === 'wait') {
    if (keys.has('KeyW') || keys.has('ArrowUp')) g.depth = clamp(g.depth - dt * 0.45, 0.05, 1);
    if (keys.has('KeyS') || keys.has('ArrowDown')) g.depth = clamp(g.depth + dt * 0.45, 0.05, 1);
    const result = updateWait(g, dt);
    if (result === 'missed') {
      say(g, 'Too slow. It spat the hook and took the bait.', 3.2);
      sfx.splash(0.7);
      finishCast(g.rng.int(CAST_MINUTES[0], CAST_MINUTES[1]));
    }
  }
  if (g.mode === 'fight') {
    const result = updateFight(g, dt, spaceHeld());
    if (result === 'landed') {
      const caught = recordCatch(g, g.cast.bite);
      g.mode = 'caught';
      sfx.landed();
      announce(`Caught ${caught.name}, ${caught.kg} kilograms, worth ${caught.value} coins. Creel ${creelValue(g)} coins.`);
    } else if (result === 'snapped') {
      say(g, `The line parted. The ${g.cast.bite.species.name} keeps your ${g.bait}.`, 3.6);
      finishCast(g.rng.int(CAST_MINUTES[0], CAST_MINUTES[1]));
    } else if (result === 'spooled') {
      say(g, 'It took every metre of line and then the knot.', 3.6);
      finishCast(g.rng.int(CAST_MINUTES[0], CAST_MINUTES[1]));
    }
  }
  if (g.mode === 'idle') endCastDayCheck();
}
export { clockLabel };
