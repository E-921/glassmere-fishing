// One angler, one ledger. Mabel the harbourmaster sets the day's dues and
// pins an order to the boathouse door; the creel has to cover both, or the
// shortfall comes out of tomorrow. Everything the HUD counts lives here.
import { DAY_START, DAY_END, daypart } from './config.js';
import { SPECIES, SPOTS, BAITS, RODS, LINES, WEATHERS, speciesById } from './species.js';

export function newGame(rng) {
  const g = {
    rng,
    mode: 'title',           // title | idle | charge | flight | wait | fight | caught | shop | ledger
    day: 1,
    clock: DAY_START,
    weather: WEATHERS[1],
    spot: 'reeds',
    bait: 'worm',
    ownedBaits: new Set(['worm']),
    rod: 0, line: 0,
    coins: 35,
    dues: 70,
    creel: [],               // today's unsold catch: {species, kg, cm, value, hour}
    log: {},                 // species id -> {count, bestKg}
    totalCaught: 0,
    totalEarned: 0,
    order: null,             // {species, need, have, bonus}
    message: '',
    messageUntil: 0,
    cast: null,              // live cast/fight object from fish.js
    power: 0,
    aimX: 620,
    depth: 0.45,             // lure depth as a fraction of the spot
    lastCatch: null,
    daySummary: null,
    paused: false,
    t: 0,
  };
  rollDay(g, true);
  return g;
}

export function rollDay(g, first = false) {
  g.clock = DAY_START;
  g.weather = g.rng.pick(WEATHERS);
  g.dues = 92 + g.day * 24 + (g.weather.id === 'rain' ? -12 : 0);
  const orderSpecies = g.rng.pick(SPECIES.filter((s) => s.rarity !== 'legendary'));
  g.order = {
    species: orderSpecies.id,
    need: g.rng.int(2, 4),
    have: 0,
    bonus: 30 + g.day * 8,
    done: false,
  };
  if (!first) g.creel = [];
}

export function say(g, text, seconds = 3.2) {
  g.message = text;
  g.messageUntil = g.t + seconds;
}

export function rodOf(g) { return RODS[g.rod]; }
export function lineOf(g) { return LINES[g.line]; }
export function baitOf(g) { return BAITS.find((b) => b.id === g.bait); }
export function spotUnlocked(g, spot) { return spot.unlock === 0 || g.ownedBaits.has('falls-pass') || g.coins >= 0 && g.fallsPass; }
export function creelValue(g) { return g.creel.reduce((sum, c) => sum + c.value, 0); }

// Which fish is down there? Spot, hour, depth and bait each vote; a fish
// outside its hour or water still exists, it just rarely bothers.
export function rollBite(g, castQuality) {
  const part = daypart(g.clock);
  const weights = SPECIES.map((s) => {
    let w = s.rarity === 'common' ? 10 : s.rarity === 'uncommon' ? 5.5 : s.rarity === 'rare' ? 2.2 : 0.55;
    if (!s.spots.includes(g.spot)) w *= 0.04;
    if (!s.hours.includes(part)) w *= 0.16;
    const mid = (s.depth[0] + s.depth[1]) / 2;
    const depthFit = 1 - Math.min(1, Math.abs(g.depth - mid) / 0.55);
    w *= 0.15 + depthFit * depthFit * 1.6;
    if (s.bait.includes(g.bait)) w *= 2.1; else w *= 0.45;
    return w;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = g.rng.next() * total;
  let species = SPECIES[0];
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) { species = SPECIES[i]; break; }
  }
  // A cast that lands on structure (weed edge, sunken log) draws the big end
  // of the range; a cast into open sand draws the runts.
  const sizeBias = 0.55 + castQuality * 0.75;
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) *
    Math.min(1, Math.pow(g.rng.next(), 1.7) * sizeBias + castQuality * 0.08);
  const cm = Math.round(species.cm[0] + (species.cm[1] - species.cm[0]) *
    ((kg - species.kg[0]) / Math.max(0.01, species.kg[1] - species.kg[0])));
  const value = Math.max(1, Math.round(species.coins * (0.55 + kg / species.kg[1] * 1.15)));
  return { species, kg: Math.round(kg * 100) / 100, cm, value };
}

export function recordCatch(g, bite) {
  const entry = {
    species: bite.species.id, kg: bite.kg, cm: bite.cm,
    value: bite.value, hour: g.clock,
  };
  const prev = g.log[bite.species.id];
  const isRecord = !prev || bite.kg > prev.bestKg;
  const isFirst = !prev;
  g.log[bite.species.id] = {
    count: (prev ? prev.count : 0) + 1,
    bestKg: Math.max(prev ? prev.bestKg : 0, bite.kg),
  };
  g.creel.push(entry);
  g.totalCaught += 1;
  if (g.order && !g.order.done && g.order.species === bite.species.id) {
    g.order.have += 1;
    if (g.order.have >= g.order.need) g.order.done = true;
  }
  g.lastCatch = { ...entry, isRecord, isFirst, name: bite.species.name };
  return g.lastCatch;
}

// Close the day: sell the creel, settle Mabel's order, pay the dues.
// Returns the ledger page the player reads before tomorrow.
export function settleDay(g) {
  const sold = creelValue(g);
  const orderBonus = g.order && g.order.done ? g.order.bonus : 0;
  const dues = g.dues;
  const net = sold + orderBonus - dues;
  g.coins = Math.max(0, g.coins + net);
  g.totalEarned += sold + orderBonus;
  const summary = {
    day: g.day, caught: g.creel.length, sold, orderBonus, dues, net,
    coins: g.coins,
    best: g.creel.length ? g.creel.reduce((a, b) => (b.kg > a.kg ? b : a)) : null,
    order: g.order ? { ...g.order, name: speciesById[g.order.species].name } : null,
  };
  g.daySummary = summary;
  return summary;
}

export function nextDay(g) {
  g.day += 1;
  rollDay(g);
  g.mode = 'idle';
  say(g, `Day ${g.day}. ${g.weather.name}, dues ${g.dues} coins. Mabel wants ${g.order.need} ${speciesById[g.order.species].name}.`, 5);
}

export function shopRows(g) {
  const rows = [];
  for (const b of BAITS) {
    if (b.price === 0) continue;
    rows.push({ kind: 'bait', id: b.id, name: b.name, price: b.price, note: b.note, owned: g.ownedBaits.has(b.id) });
  }
  if (!g.fallsPass) rows.push({ kind: 'pass', id: 'falls', name: 'Falls Pool pass', price: 90, note: 'Mabel unlocks the white-water gate', owned: false });
  RODS.forEach((r, i) => { if (i > g.rod) rows.push({ kind: 'rod', id: r.id, index: i, name: r.name, price: r.price, note: r.note, owned: false }); });
  LINES.forEach((l, i) => { if (i > g.line) rows.push({ kind: 'line', id: l.id, index: i, name: l.name, price: l.price, note: l.note, owned: false }); });
  return rows;
}

export function buyRow(g, row) {
  if (row.owned || g.coins < row.price) return false;
  g.coins -= row.price;
  if (row.kind === 'bait') { g.ownedBaits.add(row.id); g.bait = row.id; }
  if (row.kind === 'pass') { g.fallsPass = true; g.spot = 'falls'; }
  if (row.kind === 'rod') g.rod = row.index;
  if (row.kind === 'line') g.line = row.index;
  return true;
}

export function advanceClock(g, minutes) {
  g.clock += minutes;
  return g.clock >= DAY_END;
}
export { SPOTS };
