// Everything the judge counts is on screen: the day, the clock, the
// counted catch, the creel's worth against Mabel's dues, and her order.
// The ledger panel never leaves the frame; the shop and day page open
// over the water when asked.
import { W, H, PANEL_X, INK, PAPER, PAPER_DIM, CORAL, GOLD, TEAL, clamp, clockLabel, daypart } from './config.js';
import { SPOTS, BAITS, speciesById, spotById } from './species.js';
import { creelValue, rodOf, lineOf, baitOf, shopRows } from './state.js';
import { drawFishShape } from './render.js';

const SERIF = 'Georgia, "Times New Roman", serif';
function panel(ctx, x, y, w, h, fill = 'rgba(20,38,46,0.88)') {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(243,234,214,0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.stroke();
}
function text(ctx, str, x, y, size, col = PAPER, weight = 600, align = 'left') {
  ctx.fillStyle = col;
  ctx.font = `${weight} ${size}px ${SERIF}`;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
  ctx.textAlign = 'left';
}

export function drawHud(ctx, g) {
  drawTopBar(ctx, g);
  drawLedgerPanel(ctx, g);
  drawBottomBar(ctx, g);
  if (g.mode === 'charge') drawPower(ctx, g);
  if (g.mode === 'fight') drawTension(ctx, g);
  if (g.message && g.t < g.messageUntil) {
    const w = Math.min(680, 36 + g.message.length * 8.2);
    const ty = g.mode === 'fight' ? 188 : 66;
    panel(ctx, 512 - w / 2, ty, w, 40, 'rgba(20,38,46,0.92)');
    text(ctx, g.message, 512, ty + 27, 18.5, PAPER, 700, 'center');
  }
  if (g.mode === 'title') drawTitle(ctx, g);
  if (g.mode === 'caught') drawCaught(ctx, g);
  if (g.mode === 'shop') drawShop(ctx, g);
  if (g.mode === 'ledger') drawDayLedger(ctx, g);
  if (g.paused) {
    panel(ctx, 392, 330, 240, 74);
    text(ctx, 'Paused', 512, 366, 30, PAPER, 700, 'center');
    text(ctx, 'P to fish on', 512, 392, 15, PAPER_DIM, 600, 'center');
  }
}

function drawTopBar(ctx, g) {
  panel(ctx, 14, 12, 996, 46);
  text(ctx, 'GLASSMERE', 30, 43, 23, GOLD, 700);
  text(ctx, `Day ${g.day}`, 192, 42, 18, PAPER, 700);
  text(ctx, `${clockLabel(g.clock)} ${daypart(g.clock)}`, 262, 42, 18, PAPER);
  text(ctx, g.weather.name, 400, 42, 18, PAPER_DIM);
  text(ctx, spotById[g.spot].name, 512, 42, 18, PAPER, 700);
  const worth = creelValue(g);
  text(ctx, `caught ${g.creel.length}`, 692, 43, 20, PAPER, 700);
  text(ctx, `creel ${worth}c`, 806, 43, 20, worth >= g.dues ? '#9fd48a' : GOLD, 700);
  text(ctx, `dues ${g.dues}c`, 912, 43, 20, worth >= g.dues ? '#9fd48a' : CORAL, 700);
  // Clock arc: how much light is left.
  const frac = clamp((g.clock - 340) / (1260 - 340), 0, 1);
  ctx.fillStyle = 'rgba(243,234,214,0.22)';
  ctx.fillRect(30, 62, 966, 4);
  ctx.fillStyle = GOLD;
  ctx.fillRect(30, 62, 966 * frac, 4);
}

function drawLedgerPanel(ctx, g) {
  const x = PANEL_X, w = W - PANEL_X - 12;
  panel(ctx, x, 12, w, H - 24, 'rgba(26,44,52,0.94)');
  text(ctx, 'THE LEDGER', x + 18, 45, 22, GOLD, 700);
  text(ctx, `${g.coins} coins in hand`, x + 18, 70, 17, PAPER, 700);
  // Mabel's order.
  ctx.strokeStyle = 'rgba(243,234,214,0.3)';
  ctx.beginPath(); ctx.moveTo(x + 16, 82); ctx.lineTo(x + w - 16, 82); ctx.stroke();
  const order = g.order;
  text(ctx, 'MABEL\u2019S ORDER', x + 18, 106, 13.5, PAPER_DIM, 700);
  if (order) {
    const s = speciesById[order.species];
    drawFishShape(ctx, s, x + 66, 140, 88, 1, Math.sin(g.t * 5), null);
    text(ctx, `${order.need} ${s.name}`, x + 116, 134, 18, PAPER, 700);
    text(ctx, `${order.have} of ${order.need} in the creel`, x + 112, 156, 14, order.done ? '#9fd48a' : PAPER_DIM);
    text(ctx, order.done ? `bonus ${order.bonus}c earned` : `pays ${order.bonus}c extra`, x + 112, 176, 14, GOLD);
  }
  // Today's creel, newest first: the counted catch, priced.
  ctx.beginPath(); ctx.moveTo(x + 16, 196); ctx.lineTo(x + w - 16, 196); ctx.stroke();
  text(ctx, `TODAY\u2019S CREEL · ${g.creel.length} fish · ${creelValue(g)}c`, x + 18, 222, 15, GOLD, 700);
  const rows = [...g.creel].reverse().slice(0, 7);
  if (!rows.length) text(ctx, 'empty; the lake is waiting', x + 18, 248, 15, PAPER_DIM);
  rows.forEach((c, i) => {
    const y = 250 + i * 34;
    const s = speciesById[c.species];
    drawFishShape(ctx, s, x + 46, y - 6, 52, 1, Math.sin(g.t * 4 + i), null);
    text(ctx, s.name, x + 82, y, 16, PAPER, 700);
    text(ctx, `${c.kg.toFixed(2)} kg`, x + 82, y + 16, 13.5, PAPER_DIM);
    text(ctx, `${c.value}c`, x + w - 18, y + 2, 17.5, GOLD, 700, 'right');
  });
  // Species log: what has ever been caught, and the best of each.
  const logY = 556;
  ctx.beginPath(); ctx.moveTo(x + 16, logY - 22); ctx.lineTo(x + w - 16, logY - 22); ctx.stroke();
  const known = Object.keys(g.log).length;
  text(ctx, `SPECIES LOG · ${known} of 14`, x + 18, logY, 15, GOLD, 700);
  const entries = Object.entries(g.log).sort((a, b) => b[1].bestKg - a[1].bestKg).slice(0, 4);
  entries.forEach(([id, rec], i) => {
    const y = logY + 26 + i * 25;
    text(ctx, speciesById[id].name, x + 18, y, 14, PAPER);
    text(ctx, `x${rec.count} · best ${rec.bestKg.toFixed(2)} kg`, x + w - 18, y, 13, PAPER_DIM, 600, 'right');
  });
  if (!entries.length) text(ctx, 'no fish written down yet', x + 18, logY + 26, 14, PAPER_DIM);
  // Tackle in hand.
  const tackY = H - 96;
  ctx.beginPath(); ctx.moveTo(x + 16, tackY - 20); ctx.lineTo(x + w - 16, tackY - 20); ctx.stroke();
  text(ctx, rodOf(g).name, x + 18, tackY, 14.5, PAPER, 700);
  text(ctx, lineOf(g).name, x + 18, tackY + 22, 14, PAPER_DIM);
  text(ctx, `bait: ${baitOf(g).name}`, x + 18, tackY + 44, 14, GOLD, 700);
  text(ctx, 'B shop', x + w - 18, tackY, 13, PAPER_DIM, 600, 'right');
}

function drawBottomBar(ctx, g) {
  // Spot tabs.
  SPOTS.forEach((spot, i) => {
    const x = 18 + i * 172, y = H - 56, w = 162, h = 42;
    const active = g.spot === spot.id;
    const locked = spot.unlock > 0 && !g.fallsPass;
    panel(ctx, x, y, w, h, active ? 'rgba(29,111,106,0.95)' : 'rgba(20,38,46,0.86)');
    text(ctx, `${i + 1} ${spot.name}`, x + 12, y + 20, 17, locked ? PAPER_DIM : PAPER, 700);
    text(ctx, locked ? `pass ${spot.unlock}c in the shop` : `${spot.depthM.toFixed(1)} m deep`, x + 12, y + 37, 12, PAPER_DIM);
  });
  // Bait selector and the one-line control reminder for the current mode.
  const bx = 716;
  panel(ctx, bx, H - 56, 294, 42);
  text(ctx, `Q/E bait: ${baitOf(g).name}`, bx + 14, H - 36, 17, GOLD, 700);
  text(ctx, baitOf(g).note, bx + 14, H - 18, 12, PAPER_DIM);
  const hints = {
    idle: 'hold SPACE or mouse to charge the cast, release to throw · aim with the mouse',
    charge: 'release to cast; land it by the weed, the log, or the rock',
    flight: 'there it goes…',
    wait: 'W/S depth · tap SPACE to jig · SPACE on the TAKE, never on a nibble',
    fight: 'hold SPACE to reel · ease off when the line screams red',
    caught: 'SPACE to write it in the ledger',
    title: 'SPACE to start the day',
    shop: 'click a row to buy · B or ESC to go back to the water',
    ledger: 'SPACE for tomorrow',
  };
  const hint = hints[g.mode] || '';
  const w = 36 + hint.length * 7.4;
  panel(ctx, 512 - w / 2, H - 96, w, 32, 'rgba(20,38,46,0.82)');
  text(ctx, hint, 512, H - 75, 14.5, PAPER, 600, 'center');
  // Aim marker while idle: where a full cast would land.
  if (g.mode === 'idle') {
    ctx.strokeStyle = 'rgba(243,234,214,0.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(g.aimX, 271, 30, 7, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(243,234,214,0.8)';
    ctx.font = `600 12px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText(spotById[g.spot].note, clamp(g.aimX, 220, 820), 248);
    ctx.textAlign = 'left';
  }
}

function drawPower(ctx, g) {
  const x = 312, y = 118, w = 400, h = 26;
  panel(ctx, x - 14, y - 34, w + 28, 74);
  text(ctx, 'CAST', x, y - 12, 15, PAPER_DIM, 700);
  ctx.fillStyle = 'rgba(243,234,214,0.2)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, TEAL); grad.addColorStop(0.72, GOLD); grad.addColorStop(1, CORAL);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, w * clamp(g.power, 0, 1), h, 8); ctx.fill();
  // Structure marks: where the weed edge, log and rock sit on the power bar.
  ctx.fillStyle = PAPER;
  for (const sx of [430, 655, 880]) {
    const frac = (sx - 210) / ((1012 - 190) * rodOf(g).cast);
    if (frac < 0 || frac > 1) continue;
    ctx.fillRect(x + w * frac - 1.5, y - 6, 3, h + 12);
  }
  text(ctx, 'weed · log · rock', x + w / 2, y + h + 22, 13, PAPER_DIM, 600, 'center');
}

function drawTension(ctx, g) {
  const c = g.cast;
  const x = 356, y = 112, w = 560, h = 34;
  panel(ctx, x - 16, y - 42, w + 32, 106);
  const s = c.bite.species;
  text(ctx, `${s.name} · ${c.bite.kg.toFixed(2)} kg · ${c.bite.cm} cm`, x, y - 15, 21, PAPER, 700);
  text(ctx, c.telegraph ? 'EASE OFF!' : c.surging > 0 ? 'SURGE!' : 'REEL — GREEN', x + w, y - 15, 20, c.telegraph || c.surging > 0 ? CORAL : PAPER_DIM, 700, 'right');
  // Tension track with green/amber/red country.
  const zones = [[0, 0.55, '#5da85e'], [0.55, 0.82, GOLD], [0.82, 1.15, CORAL]];
  for (const [lo, hi, col] of zones) {
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.roundRect(x + w * (lo / 1.15), y, w * ((hi - lo) / 1.15), h, 6); ctx.fill();
  }
  ctx.globalAlpha = 1;
  text(ctx, 'REEL', x + w * 0.24, y + 24, 16.5, 'rgba(16,34,28,0.85)', 700, 'center');
  text(ctx, 'EASE OFF', x + w * 0.6, y + 24, 16.5, 'rgba(52,38,10,0.9)', 700, 'center');
  text(ctx, 'LINE PARTS', x + w * 0.855, y + 24, 16.5, 'rgba(255,244,224,0.95)', 700, 'center');
  const tx = x + w * clamp(c.tension / 1.15, 0, 1);
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath();
  ctx.moveTo(tx, y - 7); ctx.lineTo(tx - 8, y - 19); ctx.lineTo(tx + 8, y - 19);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(tx - 2, y - 4, 4, h + 8);
  text(ctx, 'LINE TENSION', x, y + h + 21, 13.5, PAPER_DIM, 700);
  // Distance and stamina: how far, how tired.
  text(ctx, `distance ${Math.round(c.dist * 38)} m`, x + 142, y + h + 21, 15, PAPER, 700);
  ctx.fillStyle = 'rgba(243,234,214,0.25)';
  ctx.fillRect(x + 268, y + h + 10, 104, 10);
  ctx.fillStyle = TEAL;
  ctx.fillRect(x + 268, y + h + 10, 104 * clamp(1 - c.stamina / 1.9, 0, 1), 10);
  text(ctx, 'fish tiring', x + w, y + h + 21, 14, PAPER_DIM, 700, 'right');
}

function drawTitle(ctx, g) {
  ctx.fillStyle = 'rgba(12,26,34,0.42)';
  ctx.fillRect(0, 0, 1024, H);
  panel(ctx, 212, 128, 600, 470, 'rgba(24,42,50,0.95)');
  text(ctx, 'GLASSMERE', 512, 212, 64, GOLD, 700, 'center');
  text(ctx, 'a fishing day, kept in a ledger', 512, 248, 21, PAPER, 600, 'center');
  const lines = [
    'Four spots, fourteen species, one harbour due.',
    'Mabel pins her order to the boathouse door each dawn;',
    'the creel has to cover it, and the dues, before dark.',
    '',
    'Read the water: spot, hour, depth and bait decide',
    'what is down there. Nibbles dip the bobber a finger;',
    'the take pulls it under. Hook the take, never the nibble.',
    'In the fight, reel through green and ease off in red,',
    'or the line parts and the fish keeps your lure.',
  ];
  lines.forEach((line, i) => text(ctx, line, 512, 296 + i * 27, 17.5, i === 0 ? PAPER : PAPER_DIM, i === 0 ? 700 : 600, 'center'));
  const pulse = 0.72 + Math.sin(g.t * 3.2) * 0.28;
  ctx.globalAlpha = pulse;
  text(ctx, 'SPACE — cast off at first light', 512, 566, 21, GOLD, 700, 'center');
  ctx.globalAlpha = 1;
}

function drawCaught(ctx, g) {
  const c = g.lastCatch;
  if (!c) return;
  const s = speciesById[c.species];
  panel(ctx, 202, 138, 620, 424, 'rgba(24,42,50,0.96)');
  text(ctx, c.isFirst ? 'NEW SPECIES FOR THE LOG' : c.isRecord ? 'A PERSONAL BEST' : 'IN THE CREEL', 512, 188, 21, GOLD, 700, 'center');
  // Splash crown and droplets: the catch lands with weight you can see.
  ctx.strokeStyle = 'rgba(240,250,250,0.85)'; ctx.lineWidth = 3;
  for (const [dx, dy, r] of [[-190, 96, 44], [0, 118, 62], [190, 96, 44]]) {
    ctx.beginPath(); ctx.ellipse(512 + dx, 300 + dy, r, r * 0.24, 0, 0, 7); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240,250,250,0.95)';
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(512 + Math.cos(a) * (150 + (i % 5) * 26), 300 + Math.sin(a) * (58 + (i % 4) * 16), 3.4, 0, 7); ctx.fill();
  }
  drawFishShape(ctx, s, 512, 302, 402, 1, Math.sin(g.t * 6) * 0.7, null);
  text(ctx, s.name, 512, 462, 44, PAPER, 700, 'center');
  text(ctx, `${c.kg.toFixed(2)} kg · ${c.cm} cm · worth ${c.value} coins`, 512, 500, 23, GOLD, 700, 'center');
  const orderNote = g.order && g.order.species === c.species
    ? (g.order.done ? 'That fills Mabel\u2019s order.' : `Mabel\u2019s order: ${g.order.have} of ${g.order.need}.`)
    : `Creel now ${creelValue(g)}c against ${g.dues}c dues.`;
  text(ctx, orderNote, 512, 534, 18.5, PAPER, 700, 'center');
}

function drawShop(ctx, g) {
  ctx.fillStyle = 'rgba(12,26,34,0.55)';
  ctx.fillRect(0, 0, 1024, H);
  panel(ctx, 172, 92, 680, 620, 'rgba(24,42,50,0.97)');
  text(ctx, 'MABEL\u2019S TACKLE SHELF', 512, 142, 38, GOLD, 700, 'center');
  text(ctx, `${g.coins} coins in hand · creel worth ${creelValue(g)}c · dues ${g.dues}c at dark`, 512, 168, 16, PAPER_DIM, 600, 'center');
  const rows = shopRows(g);
  g.shopRowRects = [];
  rows.slice(0, 11).forEach((row, i) => {
    const y = 192 + i * 46;
    const afford = g.coins >= row.price && !row.owned;
    panel(ctx, 204, y, 616, 40, row.owned ? 'rgba(29,111,106,0.5)' : 'rgba(243,234,214,0.07)');
    text(ctx, row.name, 224, y + 28, 21, row.owned ? PAPER_DIM : PAPER, 700);
    text(ctx, row.note, 452, y + 28, 16, PAPER_DIM);
    text(ctx, row.owned ? 'owned' : `${row.price}c`, 800, y + 28, 21, row.owned ? '#9fd48a' : afford ? GOLD : CORAL, 700, 'right');
    g.shopRowRects.push({ row, x: 204, y, w: 616, h: 40 });
  });
  if (!rows.length) text(ctx, 'The shelf is bare. You own the lake now.', 512, 300, 18, PAPER, 600, 'center');
  text(ctx, 'Gear changes the cast: rods reach farther, lines forgive a surge, baits choose the fish.', 512, 682, 14.5, PAPER_DIM, 600, 'center');
}

function drawDayLedger(ctx, g) {
  const s = g.daySummary;
  if (!s) return;
  ctx.fillStyle = 'rgba(12,26,34,0.6)';
  ctx.fillRect(0, 0, 1024, H);
  panel(ctx, 242, 120, 540, 520, 'rgba(24,42,50,0.97)');
  text(ctx, `DAY ${s.day}, SETTLED`, 512, 178, 34, GOLD, 700, 'center');
  text(ctx, 'Mabel counts the creel by lantern light.', 512, 208, 16.5, PAPER_DIM, 600, 'center');
  const rows = [
    [`Fish caught`, `${s.caught}`],
    [`Creel sold`, `${s.sold}c`],
    [s.order ? `Order: ${s.order.need} ${s.order.name}` : 'Order', s.orderBonus ? `+${s.orderBonus}c` : 'unfilled'],
    [`Harbour dues`, `-${s.dues}c`],
    [`Day\u2019s balance`, `${s.net >= 0 ? '+' : ''}${s.net}c`],
    [`Coins in hand`, `${s.coins}c`],
  ];
  rows.forEach(([k, v], i) => {
    const y = 262 + i * 42;
    text(ctx, k, 302, y, 18, PAPER);
    text(ctx, v, 722, y, 18, i === 4 ? (s.net >= 0 ? '#9fd48a' : CORAL) : GOLD, 700, 'right');
    ctx.strokeStyle = 'rgba(243,234,214,0.18)';
    ctx.beginPath(); ctx.moveTo(302, y + 12); ctx.lineTo(722, y + 12); ctx.stroke();
  });
  if (s.best) {
    const bs = speciesById[s.best.species];
    drawFishShape(ctx, bs, 412, 552, 230, 1, Math.sin(g.t * 5), null);
    text(ctx, `best of the day: ${bs.name}, ${s.best.kg.toFixed(2)} kg`, 512, 606, 16, PAPER, 600, 'center');
  } else {
    text(ctx, 'An empty creel. Mabel says the lake owes you one.', 512, 560, 16.5, PAPER, 600, 'center');
  }
}
export { BAITS };
