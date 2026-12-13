// The cast, the wait, and the fight. A bite is read, not mashed: nibbles
// dip the bobber a finger's width, the take pulls it under with a ring.
// In the fight the fish telegraphs its surges; reel through green, ease
// off in red, or the line parts and Mabel hears about it.
import { SURFACE_Y, LAKE_LEFT, LAKE_RIGHT, clamp, lerp } from './config.js';
import { rollBite, rodOf, lineOf } from './state.js';
import { sfx } from './audio.js';

export function castTarget(g, power) {
  const reach = (LAKE_RIGHT - 190) * rodOf(g).cast;
  const x = 210 + clamp(power, 0, 1) * reach;
  // Landing near structure (weed edge, log, rock) is the cast that matters.
  const structure = [430, 655, 880];
  const near = Math.min(...structure.map((s) => Math.abs(s - x)));
  const quality = clamp(1 - near / 260, 0.08, 1);
  return { x, quality };
}

export function beginCast(g, power) {
  const { x, quality } = castTarget(g, power);
  const windDrift = g.weather.id === 'wind' ? g.rng.range(-38, 14) : 0;
  g.cast = {
    phase: 'flight', t: 0, dur: 0.85 + power * 0.5,
    fromX: 196, fromY: SURFACE_Y - 128,
    bobX: clamp(x + windDrift, LAKE_LEFT + 60, LAKE_RIGHT - 24),
    bobY: SURFACE_Y, quality, power,
    lureY: SURFACE_Y, fish: null, bite: null,
    waitT: 0, nextNibble: 0, takeAt: 0, takeWindow: 0,
    rings: [], splashes: [],
  };
  g.mode = 'flight';
  sfx.cast();
}

export function updateFlight(g, dt) {
  const c = g.cast;
  c.t += dt;
  const k = clamp(c.t / c.dur, 0, 1);
  c.x = lerp(c.fromX, c.bobX, k);
  c.y = lerp(c.fromY, c.bobY, k) - Math.sin(k * Math.PI) * (120 + c.power * 90);
  if (k >= 1) {
    c.phase = 'wait';
    g.mode = 'wait';
    c.bite = rollBite(g, c.quality);
    const biteSpeed = g.weather.bite * (0.55 + c.quality);
    c.takeAt = g.rng.range(3.2, 8.5) / biteSpeed;
    c.nextNibble = g.rng.range(0.8, 1.8);
    c.fishX = c.bobX + g.rng.range(190, 320) * (g.rng.chance(0.5) ? 1 : -1);
    c.fishDir = c.fishX > c.bobX ? -1 : 1;
    addRing(c, c.bobX, 1);
    sfx.plip();
  }
}

export function lureDepthY(g) {
  const bed = bedY(g.cast ? g.cast.bobX : 600, g.spot);
  return SURFACE_Y + 14 + g.depth * (bed - SURFACE_Y - 46);
}
export function bedY(x, spot) {
  const base = spot === 'deep' ? 742 : spot === 'falls' ? 690 : spot === 'reeds' ? 706 : 664;
  return base + Math.sin(x * 0.011) * 16 + Math.sin(x * 0.004 + 2) * 22;
}

function addRing(c, x, strength) { c.rings.push({ x, r: 4, a: 0.75 * strength }); }
export function addSplash(c, x, y, n, spread = 130) {
  for (let i = 0; i < n; i++) {
    c.splashes.push({
      x, y, vx: (Math.random() - 0.5) * spread, vy: -Math.random() * 190 - 40,
      life: 0.55 + Math.random() * 0.4, t: 0,
    });
  }
}

export function updateWait(g, dt) {
  const c = g.cast;
  c.waitT += dt;
  // The fish closes on the lure; its shadow is the first thing you read.
  const lureY = lureDepthY(g);
  const approach = clamp(c.waitT / c.takeAt, 0, 1);
  const hoverX = c.bobX + c.fishDir * -46;
  c.fishX = lerp(c.fishX, hoverX, dt * (0.25 + approach * 0.9));
  c.fishY = lerp(c.fishY ?? lureY + 90, lureY + 16 + Math.sin(g.t * 2.1) * 7, dt * 1.4);
  c.bobDip = Math.max(0, (c.bobDip || 0) - dt * 26);
  if (c.waitT >= c.nextNibble && c.waitT < c.takeAt) {
    c.nextNibble = c.waitT + g.rng.range(0.7, 1.7);
    c.bobDip = 7;
    addRing(c, c.bobX, 0.5);
    sfx.nibble();
  }
  if (c.waitT >= c.takeAt && !c.took) {
    c.took = true;
    c.takeWindow = 0.85 + (1 - c.bite.species.power) * 0.55;
    c.bobDip = 30;
    addRing(c, c.bobX, 1.6);
    addSplash(c, c.bobX, SURFACE_Y, 10, 90);
    sfx.take();
  }
  if (c.took) {
    c.takeWindow -= dt;
    c.bobDip = 30;
    if (c.takeWindow <= 0) return 'missed';
  }
  updateFx(c, dt);
  return null;
}

export function jig(g) {
  // A twitch of the lure: draws a curious fish sooner, spooks a nibbler
  // if you do it while the bobber is already dipping.
  const c = g.cast;
  if (!c || c.phase !== 'wait' || c.took) return;
  if (c.bobDip > 3) { c.takeAt += 1.6; c.fishX += c.fishDir * -70; }
  else c.takeAt = Math.max(c.waitT + 0.5, c.takeAt - 0.55);
  addRing(c, c.bobX, 0.7);
  sfx.nibble();
}

export function hookFish(g) {
  const c = g.cast;
  const s = c.bite.species;
  c.phase = 'fight';
  g.mode = 'fight';
  c.dist = clamp((c.bobX - 210) / (LAKE_RIGHT - 220), 0.25, 1); // 1 = far
  c.stamina = 0.55 + s.power * 0.75 + c.bite.kg / s.kg[1] * 0.45;
  c.tension = 0.32;
  c.surgeT = g.rng.range(1.4, 2.6);
  c.surging = 0;
  c.telegraph = 0;
  c.jumpT = 0;
  c.fishX = c.bobX;
  c.fishY = lureDepthY(g);
  c.reelClickT = 0;
  addSplash(c, c.bobX, SURFACE_Y, 26, 190);
  sfx.hook(); sfx.splash(1.2);
}

export function updateFight(g, dt, reeling) {
  const c = g.cast;
  const s = c.bite.species;
  const strength = lineOf(g).strength * rodOf(g).tension;
  // Surge cycle: a visible wind-up, then the run. Reeling through a surge
  // is how lines part; easing through it is the whole skill.
  c.surgeT -= dt;
  if (c.surgeT <= 0.55 && c.surging <= 0) c.telegraph = 1;
  if (c.surgeT <= 0) {
    c.surging = g.rng.range(0.8, 1.5);
    c.surgeT = g.rng.range(1.8, 3.4) / (0.6 + s.power * 0.6);
    c.telegraph = 0;
    if (s.fight === 'jump' && g.rng.chance(0.65)) {
      c.jumpT = 0.72;
      addSplash(c, c.fishX, SURFACE_Y, 30, 220);
      sfx.splash(1.3);
    }
  }
  if (c.surging > 0) c.surging -= dt;
  if (c.jumpT > 0) c.jumpT -= dt;

  const surgePull = c.surging > 0 ? 0.22 + s.power * 0.3 : 0;
  const basePull = 0.1 + s.power * 0.14;
  const reelPull = reeling ? 0.3 : 0.0;
  const relief = reeling ? 0.34 : 0.52;
  c.tension = clamp(c.tension + (basePull + surgePull + reelPull - relief) * dt * 1.6, 0.04, 1.3);
  if (c.tension > 0.55 && Math.random() < dt * 6) sfx.lineSing(c.tension);
  if (reeling) {
    c.reelClickT -= dt;
    if (c.reelClickT <= 0) { c.reelClickT = 0.09; sfx.reelClick(); }
  }
  // Ground gained only while the line is loaded but not screaming.
  if (reeling && c.tension < 0.92) {
    c.dist -= dt * (0.075 + (1 - s.power * 0.55) * 0.075) * (c.surging > 0 ? 0.25 : 1);
    c.stamina -= dt * 0.085;
  } else if (c.surging > 0) {
    c.dist += dt * 0.045 * s.power;         // it takes line back
    c.stamina -= dt * 0.03;
  } else {
    c.stamina -= dt * 0.018;
  }
  c.dist = clamp(c.dist, 0, 1.08);
  if (c.tension >= 0.92 + strength * 0.28) { sfx.snap(); return 'snapped'; }
  if (c.dist > 1.05) return 'spooled';
  if (c.dist <= 0.02 || c.stamina <= 0) return 'landed';

  // Fish position follows distance and fight style.
  const targetX = 235 + c.dist * (LAKE_RIGHT - 300);
  const dart = s.fight === 'dart' ? Math.sin(g.t * 3.1) * 46 : Math.sin(g.t * 1.6) * 22;
  c.fishX = lerp(c.fishX, targetX + dart, dt * 2.6);
  const lureY = lureDepthY(g);
  const deepY = bedY(c.fishX, g.spot) - 42;
  const wantY = s.fight === 'sulk' ? lerp(lureY, deepY, 0.72) : lureY + Math.sin(g.t * 2.3) * 26;
  c.fishY = c.jumpT > 0
    ? SURFACE_Y - Math.sin((0.72 - c.jumpT) / 0.72 * Math.PI) * 118
    : lerp(c.fishY, wantY, dt * 2.2);
  c.bobX = c.fishX;
  updateFx(c, dt);
  return null;
}

export function updateFx(c, dt) {
  for (const r of c.rings) { r.r += dt * 46; r.a -= dt * 0.55; }
  c.rings = c.rings.filter((r) => r.a > 0);
  for (const p of c.splashes) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt;
  }
  c.splashes = c.splashes.filter((p) => p.t < p.life);
}
