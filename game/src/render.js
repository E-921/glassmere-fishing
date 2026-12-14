// The lake, drawn as a cutaway: sky and hills above the waterline, the
// whole darkening column below it, so a hooked fish is never hidden.
// Palettes follow the clock; each spot keeps its own furniture.
import { W, H, SURFACE_Y, LAKE_RIGHT, ANGLER, clamp, lerp, daypart } from './config.js';
import { bedY } from './fish.js';

const SKIES = {
  dawn:      { top: '#7d94b8', mid: '#e8b98a', low: '#f6d9a8', sun: '#ffd9a0', sunY: 196, hill: '#5c7268', hill2: '#42584e', water: ['#93c9b6', '#338078', '#1a4a4c'], dark: 0.12 },
  morning:   { top: '#8fc3dd', mid: '#cfe6e2', low: '#f2ecd2', sun: '#fff3c4', sunY: 92,  hill: '#6d8a72', hill2: '#4c6a54', water: ['#8fc4b4', '#35766c', '#1a4748'], dark: 0 },
  midday:    { top: '#6fb2d8', mid: '#bfe0e4', low: '#eef0d8', sun: '#fff8d8', sunY: 58,  hill: '#77936f', hill2: '#52704f', water: ['#93c8b2', '#3a7d6e', '#1d4c4a'], dark: 0 },
  afternoon: { top: '#7fb0cc', mid: '#dcc9a2', low: '#f4dcb0', sun: '#ffe9b0', sunY: 128, hill: '#6a8266', hill2: '#4a624c', water: ['#84b8a6', '#327065', '#1a4546'], dark: 0.05 },
  dusk:      { top: '#4c5a8a', mid: '#c97a5e', low: '#f0b478', sun: '#ffb070', sunY: 218, hill: '#46586a', hill2: '#32444e', water: ['#74a89e', '#2f6668', '#163a44'], dark: 0.3 },
  night:     { top: '#16223c', mid: '#24344e', low: '#3a4a5c', sun: '#e8ecf2', sunY: 76,  hill: '#24343e', hill2: '#18262e', water: ['#33565e', '#1a3a42', '#0b222b'], dark: 0.55 },
};
function skyOf(g) {
  const base = SKIES[daypart(g.clock)];
  if (g.weather.id === 'overcast') {
    return { ...base, dark: base.dark + 0.1 };
  }
  if (g.weather.id === 'rain') {
    return { ...base, dark: base.dark + 0.22 };
  }
  return base;
}
// Deterministic scatter: same reeds and stones every frame, no stored map.
function scatter(i, salt = 0) {
  let h = (i * 2654435761 + salt * 40503) >>> 0;
  h ^= h >> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >> 15;
  return (h >>> 0) / 4294967296;
}

export function drawScene(ctx, g) {
  const sky = skyOf(g);
  drawSky(ctx, g, sky);
  drawHills(ctx, g, sky);
  if (g.spot === 'falls') drawFalls(ctx, g, sky);
  drawWater(ctx, g, sky);
  drawBed(ctx, g, sky);
  drawAmbientFish(ctx, g);
  drawDockAndAngler(ctx, g, sky);
  drawLineAndBobber(ctx, g);
  drawForeground(ctx, g, sky);
  if (g.weather.id === 'rain') drawRain(ctx, g);
  if (sky.dark > 0) { ctx.fillStyle = `rgba(10,18,34,${sky.dark * 0.35})`; ctx.fillRect(0, 0, LAKE_RIGHT + 12, H); }
}

function drawSky(ctx, g, sky) {
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, sky.top); grad.addColorStop(0.62, sky.mid); grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, LAKE_RIGHT + 12, SURFACE_Y + 2);
  // Sun (or moon) with a soft halo, tracking the clock across the lake.
  const sunX = 190 + ((g.clock - 340) / 920) * 700;
  const halo = ctx.createRadialGradient(sunX, sky.sunY, 4, sunX, sky.sunY, 120);
  halo.addColorStop(0, sky.sun + 'cc'); halo.addColorStop(1, sky.sun + '00');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 130, sky.sunY - 130, 260, 260);
  ctx.fillStyle = sky.sun;
  ctx.beginPath(); ctx.arc(sunX, sky.sunY, daypart(g.clock) === 'night' ? 17 : 24, 0, 7); ctx.fill();
  if (daypart(g.clock) === 'night') {
    ctx.fillStyle = sky.top;
    ctx.beginPath(); ctx.arc(sunX + 9, sky.sunY - 5, 14, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(240,244,255,0.85)';
    for (let i = 0; i < 70; i++) {
      const x = scatter(i, 7) * LAKE_RIGHT, y = scatter(i, 8) * 190;
      ctx.globalAlpha = 0.35 + scatter(i, 9) * 0.6;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Clouds: flat-bottomed drifts, grey-bellied when the weather turns.
  const cloudCol = g.weather.id === 'rain' || g.weather.id === 'overcast' ? 'rgba(96,106,110,0.85)' : 'rgba(255,250,238,0.88)';
  ctx.fillStyle = cloudCol;
  for (let i = 0; i < 6; i++) {
    const speed = g.weather.id === 'wind' ? 26 : 7;
    const x = ((scatter(i, 3) * 1300 + g.t * speed) % 1250) - 90;
    const y = 34 + scatter(i, 4) * 96;
    const s = 0.7 + scatter(i, 5) * 0.9;
    ctx.beginPath();
    ctx.ellipse(x, y, 74 * s, 17 * s, 0, 0, 7);
    ctx.ellipse(x - 38 * s, y + 5 * s, 46 * s, 13 * s, 0, 0, 7);
    ctx.ellipse(x + 42 * s, y + 4 * s, 52 * s, 14 * s, 0, 0, 7);
    ctx.fill();
  }
  // Gulls at dawn and dusk, swifts at midday.
  ctx.strokeStyle = 'rgba(38,52,60,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const x = ((scatter(i, 11) * 1100 + g.t * (14 + i * 3)) % 1150) - 40;
    const y = 66 + scatter(i, 12) * 90 + Math.sin(g.t * 1.7 + i * 2) * 7;
    const flap = Math.sin(g.t * 6 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(x - 11, y + flap); ctx.quadraticCurveTo(x - 4, y - 4, x, y);
    ctx.quadraticCurveTo(x + 4, y - 4, x + 11, y + flap);
    ctx.stroke();
  }
}

function drawHills(ctx, g, sky) {
  for (const [col, base, amp, salt] of [[sky.hill, 216, 54, 21], [sky.hill2, 248, 40, 22]]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, SURFACE_Y + 2);
    for (let x = 0; x <= LAKE_RIGHT + 12; x += 24) {
      const y = base - Math.abs(Math.sin(x * 0.004 + salt)) * amp - scatter(Math.floor(x / 24), salt) * 12;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(LAKE_RIGHT + 12, SURFACE_Y + 2);
    ctx.closePath(); ctx.fill();
  }
  // Pine silhouettes on the near ridge.
  ctx.fillStyle = sky.hill2;
  for (let i = 0; i < 46; i++) {
    const x = 30 + scatter(i, 31) * (LAKE_RIGHT - 40);
    const y = 252 - Math.abs(Math.sin(x * 0.004 + 22)) * 40;
    const h = 20 + scatter(i, 32) * 26;
    ctx.beginPath();
    ctx.moveTo(x, y - h); ctx.lineTo(x - h * 0.24, y); ctx.lineTo(x + h * 0.24, y);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 1.5, y - 3, 3, 6);
  }
}

function drawFalls(ctx, g, sky) {
  // The cliff and its white water at the far end of the pool.
  ctx.fillStyle = '#4c4a44';
  ctx.beginPath();
  ctx.moveTo(880, SURFACE_Y); ctx.lineTo(918, 96); ctx.lineTo(1012, 70);
  ctx.lineTo(LAKE_RIGHT + 12, SURFACE_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d5a50';
  for (let i = 0; i < 14; i++) {
    const x = 905 + scatter(i, 41) * 100, y = 110 + scatter(i, 42) * 140;
    ctx.beginPath(); ctx.ellipse(x, y, 16 + scatter(i, 43) * 22, 8 + scatter(i, 44) * 9, scatter(i, 45), 0, 7); ctx.fill();
  }
  const grad = ctx.createLinearGradient(0, 84, 0, SURFACE_Y);
  grad.addColorStop(0, 'rgba(238,248,248,0.95)');
  grad.addColorStop(1, 'rgba(196,228,228,0.75)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(948, 84);
  for (let y = 84; y <= SURFACE_Y; y += 16) ctx.lineTo(948 + Math.sin(y * 0.08 + g.t * 7) * 4, y);
  for (let y = SURFACE_Y; y >= 84; y -= 16) ctx.lineTo(986 + Math.sin(y * 0.07 - g.t * 6) * 4, y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const x = 954 + i * 5;
    ctx.beginPath();
    ctx.moveTo(x, 92 + ((g.t * 190 + i * 37) % 60));
    ctx.lineTo(x + 2, 150 + ((g.t * 190 + i * 37) % 60));
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240,250,250,0.5)';
  for (let i = 0; i < 10; i++) {
    const x = 930 + scatter(i, 46) * 80, y = SURFACE_Y - 4 - scatter(i, 47) * 16;
    ctx.beginPath(); ctx.ellipse(x, y, 20 + scatter(i, 48) * 18, 6, 0, 0, 7); ctx.fill();
  }
}

function drawWater(ctx, g, sky) {
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  grad.addColorStop(0, sky.water[0]); grad.addColorStop(0.45, sky.water[1]); grad.addColorStop(1, sky.water[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, LAKE_RIGHT + 12, H - SURFACE_Y);
  // Sun glitter path and drifting surface lines.
  const sunX = 190 + ((g.clock - 340) / 920) * 700;
  ctx.fillStyle = 'rgba(255,240,200,0.22)';
  for (let i = 0; i < 42; i++) {
    const y = SURFACE_Y + 6 + scatter(i, 51) * 130;
    const spread = 26 + (y - SURFACE_Y) * 0.55;
    const x = sunX + (scatter(i, 52) - 0.5) * spread * 2 + Math.sin(g.t * 1.4 + i) * 6;
    ctx.fillRect(x, y, 12 + scatter(i, 53) * 30, 2.2);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const y = SURFACE_Y + 3 + scatter(i, 54) * 44;
    const x = (scatter(i, 55) * 1100 + g.t * (6 + scatter(i, 56) * 9)) % 1120 - 30;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 16, y - 2.5, x + 34, y);
    ctx.stroke();
  }
  // Light rays slanting into the column, gone at night.
  if (daypart(g.clock) !== 'night' && g.weather.id !== 'rain') {
    ctx.fillStyle = 'rgba(255,246,210,0.085)';
    for (let i = 0; i < 6; i++) {
      const x = 180 + i * 150 + Math.sin(g.t * 0.24 + i * 2.2) * 22;
      ctx.beginPath();
      ctx.moveTo(x, SURFACE_Y); ctx.lineTo(x + 44, SURFACE_Y);
      ctx.lineTo(x + 150, H); ctx.lineTo(x + 40, H);
      ctx.closePath(); ctx.fill();
    }
  }
  // Depth strata: the column darkens in bands you can read depth against.
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = `rgba(8,28,36,${0.05 + i * 0.045})`;
    ctx.fillRect(0, SURFACE_Y + 92 + i * 92, LAKE_RIGHT + 12, 92);
  }
  // Suspended motes and rising bubbles.
  ctx.fillStyle = 'rgba(240,248,240,0.35)';
  for (let i = 0; i < 60; i++) {
    const x = scatter(i, 61) * LAKE_RIGHT;
    const y = SURFACE_Y + 24 + ((scatter(i, 62) * 470 + g.t * (3 + scatter(i, 63) * 6)) % 480);
    ctx.beginPath(); ctx.arc(x + Math.sin(g.t + i) * 4, y, 1.3, 0, 7); ctx.fill();
  }
  for (let i = 0; i < 16; i++) {
    const x = 200 + scatter(i, 64) * 760;
    const y = H - ((g.t * (14 + scatter(i, 65) * 20) + scatter(i, 66) * 500) % 500);
    if (y < SURFACE_Y + 16) continue;
    ctx.strokeStyle = 'rgba(230,246,246,0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(x, y, 2 + scatter(i, 67) * 3, 0, 7); ctx.stroke();
  }
}

function drawBed(ctx, g, sky) {
  // Lake bed with the spot's furniture: weed, log, rocks, sand.
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= LAKE_RIGHT + 12; x += 20) ctx.lineTo(x, bedY(x, g.spot) + 34);
  ctx.lineTo(LAKE_RIGHT + 12, H);
  ctx.closePath();
  const bedGrad = ctx.createLinearGradient(0, 620, 0, H);
  bedGrad.addColorStop(0, g.spot === 'shallows' ? '#8a7a52' : '#4e5a46');
  bedGrad.addColorStop(1, '#2c362c');
  ctx.fillStyle = bedGrad;
  ctx.fill();
  // Stones and shells.
  for (let i = 0; i < 40; i++) {
    const x = 130 + scatter(i, 71) * 870;
    const y = bedY(x, g.spot) + 40 + scatter(i, 72) * 44;
    ctx.fillStyle = i % 5 === 0 ? 'rgba(232,220,192,0.8)' : 'rgba(90,98,92,0.9)';
    ctx.beginPath();
    ctx.ellipse(x, y, 5 + scatter(i, 73) * 13, 3 + scatter(i, 74) * 6, scatter(i, 75), 0, 7);
    ctx.fill();
  }
  // The sunken log at 655 and the rock at 880: cast-to structure.
  ctx.save();
  ctx.translate(655, bedY(655, g.spot) + 26);
  ctx.rotate(-0.06);
  ctx.fillStyle = '#4a3a28';
  ctx.beginPath(); ctx.ellipse(0, 0, 92, 17, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#5d4a32';
  ctx.beginPath(); ctx.ellipse(-84, 0, 15, 15, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#3a2c1e'; ctx.lineWidth = 2;
  for (const r of [10, 6]) { ctx.beginPath(); ctx.ellipse(-84, 0, r, r, 0, 0, 7); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(46,36,24,0.8)';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(-70 + i * 8, -9 + i * 4); ctx.lineTo(78, -6 + i * 4); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#57605c';
  ctx.beginPath(); ctx.ellipse(880, bedY(880, g.spot) + 22, 58, 30, 0.1, 0, 7); ctx.fill();
  ctx.fillStyle = '#68736c';
  ctx.beginPath(); ctx.ellipse(862, bedY(880, g.spot) + 8, 34, 17, -0.15, 0, 7); ctx.fill();
  // Weed beds, densest at the reeds; each blade sways on its own clock.
  const weedCount = g.spot === 'reeds' ? 150 : g.spot === 'deep' ? 46 : 84;
  for (let i = 0; i < weedCount; i++) {
    const cluster = [430, 655, 880][i % 3];
    const x = i % 4 === 0 ? 140 + scatter(i, 81) * 850 : cluster + (scatter(i, 82) - 0.5) * 190;
    const base = bedY(x, g.spot) + 38;
    const h = 52 + scatter(i, 83) * (g.spot === 'reeds' ? 210 : 130);
    const sway = Math.sin(g.t * 1.15 + i * 1.37) * 9;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(72,122,74,0.85)' : 'rgba(46,96,64,0.85)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.quadraticCurveTo(x + sway * 0.4, base - h * 0.55, x + sway, base - h);
    ctx.stroke();
  }
  // Lily pads where the shallows warm up.
  if (g.spot === 'shallows' || g.spot === 'reeds') {
    for (let i = 0; i < 9; i++) {
      const x = 380 + scatter(i, 91) * 560 + Math.sin(g.t * 0.7 + i) * 3;
      const y = SURFACE_Y + 3 + scatter(i, 92) * 9;
      ctx.fillStyle = '#3f7a4c';
      ctx.beginPath(); ctx.ellipse(x, y, 21, 5.5, 0, 0.35, 6.6); ctx.fill();
      if (i % 3 === 0) {
        ctx.fillStyle = '#e8a7bf';
        ctx.beginPath(); ctx.ellipse(x + 6, y - 4, 6, 4.4, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#f2cf6b';
        ctx.beginPath(); ctx.arc(x + 6, y - 5, 2.2, 0, 7); ctx.fill();
      }
    }
  }
}

// Ambient fish: silhouettes that make the water feel occupied, plus the
// one that is coming for your lure, drawn at full species detail.
export function drawAmbientFish(ctx, g) {
  const c = g.cast;
  for (let i = 0; i < 9; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const speed = 13 + scatter(i, 101) * 17;
    let x = (scatter(i, 102) * 1200 + g.t * speed * dir) % 1180;
    if (x < -60) x += 1180;
    const y = SURFACE_Y + 70 + scatter(i, 103) * 330 + Math.sin(g.t * 0.9 + i * 2.4) * 12;
    const size = 26 + scatter(i, 104) * 44;
    ctx.save();
    ctx.globalAlpha = 0.26;
    drawFishShape(ctx, null, x, y, size, dir, Math.sin(g.t * 5 + i * 1.8), 'rgba(16,42,48,0.9)');
    ctx.restore();
  }
  if (c && (g.mode === 'wait' || g.mode === 'fight') && c.bite) {
    const s = c.bite.species;
    const size = 122 + (c.bite.cm / 152) * 342;
    const dir = g.mode === 'fight' ? -1 : c.fishDir;
    const flap = Math.sin(g.t * (c.surging > 0 ? 13 : 7)) * (c.telegraph ? 1.5 : 1);
    // Telegraph: the fish flashes pale and shakes before it runs.
    if (c.telegraph) {
      ctx.save();
      ctx.globalAlpha = 0.16 + Math.sin(g.t * 26) * 0.08;
      drawFishShape(ctx, s, c.fishX, c.fishY, size * 1.04, dir, flap, '#ffffff');
      ctx.restore();
    }
    // Pale halo so the hooked fish is the hero of the frame, even shrunk.
    ctx.save();
    ctx.fillStyle = 'rgba(255,240,200,0.14)';
    ctx.beginPath(); ctx.ellipse(c.fishX, c.fishY, size * 0.62, size * 0.3, 0, 0, 7); ctx.fill();
    ctx.restore();
    drawFishShape(ctx, s, c.fishX, c.fishY, size, dir, flap, null);
  }
}

// One fish, drawn from its species card: back, flank, belly, fins, and the
// marking that names it (perch bars, pike spots, catfish whiskers...).
export function drawFishShape(ctx, species, x, y, size, dir, flap, silhouette) {
  const SHAPE = { pike: 0.23, eel: 0.14, sturgeon: 0.26, catfish: 0.33, carp: 0.44, koi: 0.4, bream: 0.52, trout: 0.3, char: 0.3, minnow: 0.26 };
  const L = size, Hh = size * (species ? (SHAPE[species.id] ?? 0.36) : 0.36);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const body = silhouette || species.body;
  const back = silhouette || species.back;
  const belly = silhouette || species.belly;
  const wag = flap * L * 0.05;
  // Tail fin.
  ctx.fillStyle = back;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.62, -Hh * 0.62 + wag, -L * 0.66, -Hh * 0.58 + wag);
  ctx.quadraticCurveTo(-L * 0.56, wag * 0.6, -L * 0.66, Hh * 0.58 + wag);
  ctx.quadraticCurveTo(-L * 0.6, Hh * 0.4 + wag, -L * 0.42, 0);
  ctx.fill();
  // Body: nose right, deep at the gill, narrow at the tail wrist.
  const grad = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
  grad.addColorStop(0, back); grad.addColorStop(0.45, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.bezierCurveTo(L * 0.34, -Hh * 0.52, L * 0.02, -Hh * 0.56, -L * 0.3, -Hh * 0.3);
  ctx.bezierCurveTo(-L * 0.44, -Hh * 0.16, -L * 0.44, Hh * 0.16, -L * 0.3, Hh * 0.3);
  ctx.bezierCurveTo(L * 0.02, Hh * 0.56, L * 0.34, Hh * 0.5, L * 0.5, 0);
  ctx.fill();
  if (!silhouette) { // dark rim so the fish reads against any water
    ctx.strokeStyle = 'rgba(10,28,34,0.55)';
    ctx.lineWidth = Math.max(1.6, L * 0.012);
    ctx.stroke();
  }
  if (!silhouette && species) {
    ctx.save();
    ctx.clip();
    drawMarking(ctx, species, L, Hh);
    // Scale arcs catching the light.
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1.4;
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < 7; i++) {
        const sx = L * 0.3 - i * L * 0.09, sy = -Hh * 0.26 + r * Hh * 0.17;
        ctx.beginPath(); ctx.arc(sx, sy, L * 0.045, 0.3, 2.6); ctx.stroke();
      }
    }
    ctx.restore();
  }
  // Dorsal and pectoral fins.
  ctx.fillStyle = back;
  ctx.globalAlpha = silhouette ? 1 : 0.88;
  ctx.beginPath();
  ctx.moveTo(L * 0.12, -Hh * 0.42);
  ctx.quadraticCurveTo(-L * 0.08, -Hh * (species && species.mark === 'wingfin' ? 1.05 : 0.78), -L * 0.26, -Hh * 0.34);
  ctx.quadraticCurveTo(-L * 0.05, -Hh * 0.44, L * 0.12, -Hh * 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(L * 0.16, Hh * 0.3, L * 0.095, Hh * 0.14, 0.7 + flap * 0.22, 0, 7);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (!silhouette && species) {
    // Gill curve, eye, mouth.
    ctx.strokeStyle = 'rgba(20,34,38,0.45)';
    ctx.lineWidth = Math.max(1.6, L * 0.014);
    ctx.beginPath();
    ctx.arc(L * 0.3, 0, Hh * 0.42, -1.15, 1.15);
    ctx.stroke();
    ctx.fillStyle = species.mark === 'redeye' ? '#b23a2a' : '#14242a';
    ctx.beginPath(); ctx.arc(L * 0.37, -Hh * 0.14, Math.max(2.4, L * 0.028), 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(L * 0.38, -Hh * 0.17, Math.max(1, L * 0.01), 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(20,34,38,0.55)';
    ctx.lineWidth = Math.max(1.4, L * 0.012);
    ctx.beginPath();
    ctx.moveTo(L * 0.5, Hh * 0.05);
    ctx.quadraticCurveTo(L * 0.44, Hh * 0.12, L * 0.4, Hh * 0.08);
    ctx.stroke();
    if (species.mark === 'whiskers') {
      ctx.strokeStyle = 'rgba(226,232,234,0.85)';
      ctx.lineWidth = Math.max(1.4, L * 0.01);
      for (const [dx, dy] of [[0.1, 0.2], [0.08, 0.34], [0.11, -0.05]]) {
        ctx.beginPath();
        ctx.moveTo(L * 0.48, Hh * 0.06);
        ctx.quadraticCurveTo(L * (0.48 + dx), Hh * dy, L * (0.44 + dx * 1.5), Hh * (dy + 0.16));
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawMarking(ctx, s, L, Hh) {
  if (s.mark === 'bars') {
    ctx.fillStyle = 'rgba(58,48,20,0.55)';
    for (let i = 0; i < 5; i++) {
      const x = L * 0.26 - i * L * 0.14;
      ctx.beginPath();
      ctx.moveTo(x, -Hh * 0.55); ctx.lineTo(x - L * 0.05, -Hh * 0.55);
      ctx.lineTo(x - L * 0.09, Hh * 0.55); ctx.lineTo(x - L * 0.02, Hh * 0.55);
      ctx.closePath(); ctx.fill();
    }
  } else if (s.mark === 'stripe') {
    ctx.fillStyle = 'rgba(38,84,84,0.65)';
    ctx.fillRect(-L * 0.44, -Hh * 0.07, L * 0.92, Hh * 0.14);
  } else if (s.mark === 'spots' || s.mark === 'troutspots' || s.mark === 'charspots') {
    ctx.fillStyle = s.mark === 'charspots' ? 'rgba(240,150,90,0.8)' : s.mark === 'troutspots' ? 'rgba(150,60,40,0.7)' : 'rgba(238,242,190,0.72)';
    for (let i = 0; i < 34; i++) {
      const x = L * 0.36 - scatter(i, 201) * L * 0.78;
      const y = (scatter(i, 202) - 0.5) * Hh * 0.92;
      ctx.beginPath(); ctx.arc(x, y, L * (0.009 + scatter(i, 203) * 0.012), 0, 7); ctx.fill();
    }
  } else if (s.mark === 'finred') {
    ctx.fillStyle = 'rgba(196,74,44,0.8)';
    ctx.beginPath(); ctx.ellipse(-L * 0.05, Hh * 0.34, L * 0.16, Hh * 0.16, 0.4, 0, 7); ctx.fill();
  } else if (s.mark === 'koipatch') {
    ctx.fillStyle = 'rgba(201,84,46,0.9)';
    for (const [x, y, r] of [[0.22, -0.18, 0.17], [-0.08, 0.08, 0.2], [-0.3, -0.14, 0.13]]) {
      ctx.beginPath(); ctx.ellipse(L * x, Hh * y, L * r, Hh * r * 1.5, 0.4, 0, 7); ctx.fill();
    }
  } else if (s.mark === 'plates') {
    ctx.fillStyle = 'rgba(240,242,236,0.75)';
    for (let i = 0; i < 7; i++) {
      const x = L * 0.34 - i * L * 0.12;
      ctx.beginPath();
      ctx.moveTo(x, -Hh * 0.34); ctx.lineTo(x + L * 0.045, -Hh * 0.16); ctx.lineTo(x - L * 0.045, -Hh * 0.16);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x, Hh * 0.02, L * 0.032, Hh * 0.1, 0, 0, 7); ctx.fill();
    }
  } else if (s.mark === 'scales') {
    ctx.strokeStyle = 'rgba(92,64,28,0.5)';
    ctx.lineWidth = 2;
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.arc(L * 0.32 - i * L * 0.095, -Hh * 0.3 + r * Hh * 0.2, L * 0.052, 0.2, 2.8);
        ctx.stroke();
      }
    }
  } else if (s.mark === 'wingfin') {
    ctx.fillStyle = 'rgba(226,214,244,0.75)';
    ctx.beginPath(); ctx.ellipse(L * 0.05, Hh * 0.1, L * 0.3, Hh * 0.34, -0.5, 0, 7); ctx.fill();
  }
}

function drawDockAndAngler(ctx, g, sky) {
  // Boathouse wall and dock planks on the left bank.
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(0, SURFACE_Y - 168, 74, 168);
  ctx.fillStyle = '#4a3826';
  for (let i = 0; i < 6; i++) ctx.fillRect(0, SURFACE_Y - 168 + i * 28, 74, 3);
  ctx.fillStyle = '#6e563c';
  ctx.beginPath();
  ctx.moveTo(-6, SURFACE_Y - 168); ctx.lineTo(44, SURFACE_Y - 212); ctx.lineTo(96, SURFACE_Y - 168);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = daypart(g.clock) === 'night' || daypart(g.clock) === 'dusk' ? '#ffd98a' : '#31444e';
  ctx.fillRect(18, SURFACE_Y - 138, 34, 42);
  ctx.strokeStyle = '#3c2e1e'; ctx.lineWidth = 4;
  ctx.strokeRect(18, SURFACE_Y - 138, 34, 42);
  ctx.beginPath(); ctx.moveTo(35, SURFACE_Y - 138); ctx.lineTo(35, SURFACE_Y - 96); ctx.stroke();
  // Mabel's order pinned to the boathouse door.
  ctx.fillStyle = '#f3ead6';
  ctx.fillRect(56, SURFACE_Y - 128, 30, 40);
  ctx.fillStyle = '#b23a2a';
  ctx.beginPath(); ctx.arc(71, SURFACE_Y - 124, 3, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(23,48,58,0.7)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(61, SURFACE_Y - 114 + i * 7);
    ctx.lineTo(81 - (i % 2) * 7, SURFACE_Y - 114 + i * 7);
    ctx.stroke();
  }
  // Dock.
  ctx.fillStyle = '#7a5f3e';
  ctx.fillRect(0, SURFACE_Y - 8, 196, 12);
  ctx.fillStyle = '#654e32';
  for (let x = 6; x < 196; x += 26) ctx.fillRect(x, SURFACE_Y - 8, 3, 12);
  ctx.fillStyle = '#4e3c26';
  ctx.fillRect(28, SURFACE_Y + 4, 12, 92);
  ctx.fillRect(162, SURFACE_Y + 4, 12, 118);
  // Creel basket and lantern on the dock.
  ctx.fillStyle = '#a97e46';
  ctx.beginPath();
  ctx.moveTo(96, SURFACE_Y - 8); ctx.lineTo(104, SURFACE_Y - 38); ctx.lineTo(140, SURFACE_Y - 38); ctx.lineTo(148, SURFACE_Y - 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,62,30,0.8)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(100 + i * 3, SURFACE_Y - 14 - i * 7);
    ctx.lineTo(144 - i * 3, SURFACE_Y - 14 - i * 7);
    ctx.stroke();
  }
  const lanternLit = ['dusk', 'night', 'dawn'].includes(daypart(g.clock));
  if (lanternLit) {
    const glow = ctx.createRadialGradient(66, SURFACE_Y - 34, 3, 66, SURFACE_Y - 34, 74);
    glow.addColorStop(0, 'rgba(255,196,96,0.55)'); glow.addColorStop(1, 'rgba(255,196,96,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-10, SURFACE_Y - 110, 152, 152);
  }
  ctx.fillStyle = '#2c3438';
  ctx.fillRect(58, SURFACE_Y - 52, 16, 26);
  ctx.fillStyle = lanternLit ? '#ffc460' : '#8fa5ad';
  ctx.fillRect(61, SURFACE_Y - 48, 10, 17);
  ctx.fillStyle = '#2c3438';
  ctx.fillRect(56, SURFACE_Y - 56, 20, 5);

  // The angler: oilskin coat, hat, and a rod that bends with the load.
  const ax = ANGLER.x, ay = ANGLER.y;
  const c = g.cast;
  const bend = g.mode === 'fight' ? clamp(c.tension, 0, 1.15) : g.mode === 'charge' ? -g.power * 0.5 : 0.12;
  const lean = g.mode === 'fight' ? -bend * 7 : g.mode === 'charge' ? g.power * 6 : Math.sin(g.t * 0.8) * 1.6;
  ctx.strokeStyle = '#24343e';
  ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 52); ctx.lineTo(ax - 13, ay - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 5, ay - 52); ctx.lineTo(ax + 17, ay - 2); ctx.stroke();
  ctx.fillStyle = '#1c2a32';
  ctx.fillRect(ax - 22, ay - 7, 20, 7);
  ctx.fillRect(ax + 9, ay - 7, 21, 7);
  // Coat.
  const coat = ctx.createLinearGradient(ax - 18, ay - 116, ax + 20, ay - 40);
  coat.addColorStop(0, '#c95f2e'); coat.addColorStop(1, '#9c4520');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(ax - 17 + lean * 0.4, ay - 44);
  ctx.quadraticCurveTo(ax - 21 + lean, ay - 92, ax - 9 + lean, ay - 112);
  ctx.quadraticCurveTo(ax + 4 + lean, ay - 120, ax + 13 + lean, ay - 110);
  ctx.quadraticCurveTo(ax + 20 + lean * 0.5, ay - 78, ax + 17, ay - 44);
  ctx.quadraticCurveTo(ax, ay - 36, ax - 17 + lean * 0.4, ay - 44);
  ctx.fill();
  ctx.fillStyle = '#7e3818';
  ctx.fillRect(ax - 16 + lean * 0.6, ay - 66, 33, 6);
  // Head and sou'wester.
  ctx.fillStyle = '#d9a077';
  ctx.beginPath(); ctx.arc(ax + 3 + lean, ay - 126, 12.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#e9b44c';
  ctx.beginPath(); ctx.ellipse(ax + 3 + lean, ay - 134, 21, 6, -0.08, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + 3 + lean, ay - 136, 12, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#5a3a26';
  ctx.beginPath(); ctx.arc(ax + 8 + lean, ay - 118, 7.5, 0.2, 2.7); ctx.fill();
  // Arms to the rod grip.
  const gripX = ax + 30 + lean, gripY = ay - 88;
  ctx.strokeStyle = '#b65327';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(ax + 10 + lean, ay - 104); ctx.quadraticCurveTo(ax + 28 + lean, ay - 96, gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 6 + lean, ay - 98); ctx.quadraticCurveTo(ax + 20 + lean, ay - 80, gripX - 9, gripY + 9); ctx.stroke();
  ctx.fillStyle = '#d9a077';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, 7); ctx.fill();
  // Rod: a tapered curve; the tip is where the line leaves.
  const rodLen = 254;
  const rodAngle = g.mode === 'charge' ? -0.5 - g.power * 0.75 : -0.62 + bend * 0.34;
  const tipX = gripX + Math.cos(rodAngle) * rodLen - bend * 62;
  const tipY = gripY + Math.sin(rodAngle) * rodLen + bend * 66;
  g.rodTip = { x: tipX, y: tipY };
  ctx.strokeStyle = '#3a2c1e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 12);
  ctx.quadraticCurveTo(
    gripX + Math.cos(rodAngle) * rodLen * 0.55,
    gripY + Math.sin(rodAngle) * rodLen * 0.55 - bend * 8,
    tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#6e563c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(gripX, gripY);
  ctx.quadraticCurveTo(gripX + Math.cos(rodAngle) * rodLen * 0.6, gripY + Math.sin(rodAngle) * rodLen * 0.6 - bend * 6, tipX, tipY);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#8a9296';
  ctx.beginPath(); ctx.arc(gripX - 4, gripY + 13, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#4c565c';
  ctx.beginPath(); ctx.arc(gripX - 4, gripY + 13, 4.4, 0, 7); ctx.fill();
}

function drawLineAndBobber(ctx, g) {
  const c = g.cast;
  if (!c || !g.rodTip) return;
  const tip = g.rodTip;
  ctx.lineWidth = 1.7;
  if (g.mode === 'flight') {
    ctx.strokeStyle = 'rgba(240,244,240,0.85)';
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + c.x) / 2, Math.min(tip.y, c.y) - 34, c.x, c.y);
    ctx.stroke();
    drawBobber(ctx, c.x, c.y, 0);
    return;
  }
  if (g.mode === 'wait' || g.mode === 'fight') {
    const dip = g.mode === 'wait' ? (c.bobDip || 0) : 0;
    const bobY = SURFACE_Y - 4 + dip + Math.sin(g.t * 2.2) * 2.2;
    const fishX = c.fishX ?? c.bobX;
    const fishY = c.fishY ?? SURFACE_Y + 120;
    // Line: rod tip to bobber (sagging when slack, straight when loaded),
    // then down through the water to the fish's mouth.
    const slack = g.mode === 'fight' ? clamp(1 - c.tension, 0, 1) * 46 : 30;
    ctx.strokeStyle = g.mode === 'fight' && c.tension > 0.82 ? 'rgba(255,214,150,0.98)' : 'rgba(240,244,240,0.88)';
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + c.bobX) / 2, (tip.y + bobY) / 2 + slack, c.bobX, bobY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(226,240,238,0.75)';
    ctx.beginPath();
    ctx.moveTo(c.bobX, bobY + 4);
    if (g.mode === 'fight') {
      const mouthX = fishX - (96 + (c.bite.cm / 152) * 300) * 0.48;
      ctx.quadraticCurveTo((c.bobX + mouthX) / 2 + Math.sin(g.t * 9) * (c.tension * 7), (bobY + fishY) / 2, mouthX, fishY);
    } else {
      const lureY = SURFACE_Y + 14 + g.depth * (bedY(c.bobX, g.spot) - SURFACE_Y - 46);
      ctx.quadraticCurveTo(c.bobX + Math.sin(g.t * 1.6) * 9, (bobY + lureY) / 2, c.bobX + Math.sin(g.t * 1.6) * 13, lureY);
      // The lure itself: a brass bead and hook glinting at depth.
      const lx = c.bobX + Math.sin(g.t * 1.6) * 13;
      ctx.fillStyle = '#e9b44c';
      ctx.beginPath(); ctx.arc(lx, lureY, 4.6, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(240,244,240,0.9)';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(lx + 3, lureY + 7, 5, 0.4, 4.4); ctx.stroke();
      // Depth ticks beside the line so the setting reads at a glance.
      ctx.fillStyle = 'rgba(243,234,214,0.75)';
      ctx.font = '600 12px Georgia, serif';
      ctx.fillText(`${(g.depth * 9.5).toFixed(1)} m`, lx + 14, lureY + 4);
    }
    ctx.stroke();
    if (g.mode === 'wait') drawBobber(ctx, c.bobX, bobY, dip);
    // Rings and splash droplets.
    for (const r of c.rings || []) {
      ctx.strokeStyle = `rgba(245,250,248,${clamp(r.a, 0, 1)})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(r.x, SURFACE_Y + 3, r.r, r.r * 0.24, 0, 0, 7); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(240,250,250,0.92)';
    for (const p of c.splashes || []) {
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.8, 0, 7); ctx.fill();
    }
    // The take: a ring and a word, impossible to miss in the frame.
    if (g.mode === 'wait' && c.took) {
      ctx.strokeStyle = '#e4572e';
      ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.ellipse(c.bobX, SURFACE_Y + 2, 46 + Math.sin(g.t * 18) * 5, 13, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(16,30,38,0.88)';
      ctx.beginPath(); ctx.roundRect(c.bobX - 74, SURFACE_Y - 92, 148, 50, 10); ctx.fill();
      ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = '#ffb59d';
      ctx.font = '700 36px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('TAKE!', c.bobX, SURFACE_Y - 56);
      ctx.textAlign = 'left';
    }
  }
}

function drawBobber(ctx, x, y, dip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.4, 1.4);
  ctx.rotate(Math.sin(x * 0.01) * 0.12 + dip * 0.006);
  ctx.fillStyle = '#f3ead6';
  ctx.beginPath(); ctx.ellipse(0, 0, 9, 12, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#c93a26';
  ctx.beginPath(); ctx.ellipse(0, -5, 8.4, 7.4, 0, Math.PI, 0); ctx.fill();
  ctx.fillRect(-1.6, -19, 3.2, 9);
  ctx.fillStyle = '#e9b44c';
  ctx.beginPath(); ctx.arc(0, -20, 3.4, 0, 7); ctx.fill();
  ctx.restore();
}

function drawForeground(ctx, g, sky) {
  // Near reeds framing the shot, heaviest at the reed beds.
  const count = g.spot === 'reeds' ? 42 : 20;
  for (let i = 0; i < count; i++) {
    const x = 8 + scatter(i, 111) * 150 + (i % 3 === 0 ? 820 + scatter(i, 112) * 150 : 0);
    if (x > 170 && x < 820) continue;
    const h = 120 + scatter(i, 113) * 190;
    const sway = Math.sin(g.t * 1.3 + i * 1.9) * 8;
    ctx.strokeStyle = i % 4 === 0 ? 'rgba(52,88,54,0.92)' : 'rgba(36,70,48,0.92)';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway * 0.3, H - h * 0.6, x + sway, H - h);
    ctx.stroke();
    if (i % 5 === 0) {
      ctx.fillStyle = '#6e4a2a';
      ctx.beginPath(); ctx.ellipse(x + sway, H - h - 12, 5, 17, sway * 0.02, 0, 7); ctx.fill();
    }
  }
  // Waterline highlight so sky and lake never blur together.
  ctx.fillStyle = 'rgba(255,252,240,0.5)';
  ctx.fillRect(0, SURFACE_Y - 1.5, LAKE_RIGHT + 12, 3);
}

function drawRain(ctx, g) {
  ctx.strokeStyle = 'rgba(214,232,238,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const x = (scatter(i, 121) * 1150 + g.t * 130) % 1120 - 30;
    const y = (scatter(i, 122) * 850 + g.t * 620) % 830;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 22);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,248,248,0.4)';
  for (let i = 0; i < 22; i++) {
    const x = scatter(i, 123) * LAKE_RIGHT;
    const r = ((g.t * 26 + i * 13) % 22) + 3;
    ctx.beginPath(); ctx.ellipse(x, SURFACE_Y + 4 + scatter(i, 124) * 26, r, r * 0.24, 0, 0, 7); ctx.stroke();
  }
}
export { lerp };
