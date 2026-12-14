// Screenshot states (?shot=cover|shop|dusk|ledger&seed=n): real game
// states, set up deterministically so the cover shows the fight, the
// counted catch and the ledger in one frame, every render.
import { recordCatch } from './state.js';
import { speciesById } from './species.js';

function stockCreel(g) {
  const stock = [
    ['perch', 0.62, 26, 7], ['roach', 0.41, 22, 5], ['trout', 1.14, 38, 21],
    ['perch', 0.78, 29, 8], ['bream', 1.86, 43, 14], ['tench', 1.42, 41, 13],
  ];
  for (const [id, kg, cm, value] of stock) {
    recordCatch(g, { species: speciesById[id], kg, cm, value });
  }
  g.order = { species: 'perch', need: 3, have: 2, bonus: 46, done: false };
}

export function applyShot(g, shot) {
  g.t = 14.6;
  if (shot === 'cover') {
    // Mid-fight at dawn: a Ledger Pike on the line, tension amber,
    // creel counted and priced in the ledger panel.
    g.mode = 'fight';
    g.clock = 6 * 60 + 42;
    g.spot = 'reeds';
    g.bait = 'spinner';
    g.ownedBaits.add('spinner');
    g.coins = 128;
    g.weather = { id: 'clear', name: 'clear', bite: 1.0 };
    g.dues = 116;
    stockCreel(g);
    const pike = speciesById.pike;
    g.cast = {
      phase: 'fight', bobX: 648, bobY: 268, quality: 0.94, power: 0.8,
      bite: { species: pike, kg: 4.86, cm: 84, value: 38 },
      fishX: 596, fishY: 458, fishDir: -1,
      dist: 0.52, stamina: 0.72, tension: 0.88,
      surgeT: 0.4, surging: 0, telegraph: 1, jumpT: 0,
      rings: [{ x: 648, r: 44, a: 0.9 }, { x: 648, r: 84, a: 0.55 }],
      splashes: [{ x: 604, y: 254 }, { x: 626, y: 242 }, { x: 648, y: 236 }, { x: 672, y: 244 }, { x: 694, y: 256 }, { x: 714, y: 264 }],
    };
    g.message = 'Winding up — ease off, or the line parts.';
    g.messageUntil = 999;
  } else if (shot === 'shop') {
    g.mode = 'shop';
    g.clock = 13 * 60 + 15;
    g.spot = 'shallows';
    g.coins = 214;
    g.weather = { id: 'overcast', name: 'overcast', bite: 1.25 };
    g.dues = 116;
    g.ownedBaits.add('bread'); g.ownedBaits.add('corn');
    stockCreel(g);
  } else if (shot === 'dusk') {
    // Rain at dusk over the reed beds: the take, bobber under, tench on the lure.
    g.mode = 'wait';
    g.clock = 19 * 60 + 24;
    g.spot = 'reeds';
    g.weather = { id: 'rain', name: 'rain', bite: 1.4 };
    g.bait = 'corn';
    g.ownedBaits.add('corn');
    g.depth = 0.6;
    g.coins = 96;
    g.dues = 116;
    stockCreel(g);
    const tench = speciesById.tench;
    g.cast = {
      phase: 'wait', bobX: 672, bobY: 268, quality: 0.9, power: 0.74,
      bite: { species: tench, kg: 2.31, cm: 49, value: 19 },
      fishX: 612, fishY: 492, fishDir: 1, bobDip: 30, took: true,
      waitT: 3.4, takeAt: 5.2, nextNibble: 99,
      rings: [{ x: 672, r: 42, a: 0.95 }, { x: 672, r: 80, a: 0.55 }],
      splashes: [{ x: 644, y: 260 }, { x: 672, y: 252 }, { x: 700, y: 261 }],
    };
    g.message = 'The bobber goes under. That is the take. Strike.';
    g.messageUntil = 999;
  } else if (shot === 'ledger') {
    // The landed catch at night: a Bell Catfish in the creel, counted
    // against the dues, order filled in the ledger panel beside it.
    g.clock = 20 * 60 + 12;
    g.spot = 'deep';
    g.coins = 141;
    g.weather = { id: 'clear', name: 'clear', bite: 1.0 };
    g.dues = 116;
    stockCreel(g);
    recordCatch(g, { species: speciesById.catfish, kg: 6.74, cm: 101, value: 41 });
    g.order.have = 3; g.order.done = true;
    g.mode = 'caught';
  }
  return g;
}
