// Screenshot states (?shot=cover|shop|dusk|ledger&seed=n): real game
// states, set up deterministically so the cover shows the fight, the
// counted catch and the ledger in one frame, every render.
import { recordCatch, settleDay } from './state.js';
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
      fishX: 648, fishY: 452, fishDir: -1,
      dist: 0.52, stamina: 0.9, tension: 0.68,
      surgeT: 2.2, surging: 0, telegraph: 0, jumpT: 0,
      rings: [{ x: 648, r: 30, a: 0.6 }, { x: 648, r: 58, a: 0.35 }],
      splashes: [],
    };
    g.message = 'Ledger Pike, 4.86 kg of bad temper. Ease off in the red.';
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
    // Rain at dusk over the reed beds: bobber dipping, a tench closing in.
    g.mode = 'wait';
    g.clock = 19 * 60 + 24;
    g.spot = 'reeds';
    g.weather = { id: 'rain', name: 'rain', bite: 1.4 };
    g.bait = 'corn';
    g.ownedBaits.add('corn');
    g.depth = 0.78;
    g.coins = 96;
    stockCreel(g);
    const tench = speciesById.tench;
    g.cast = {
      phase: 'wait', bobX: 672, bobY: 268, quality: 0.9, power: 0.74,
      bite: { species: tench, kg: 2.31, cm: 49, value: 19 },
      fishX: 626, fishY: 598, fishDir: 1, bobDip: 8, took: false,
      waitT: 3.4, takeAt: 5.2, nextNibble: 99,
      rings: [{ x: 672, r: 22, a: 0.7 }, { x: 672, r: 48, a: 0.4 }],
      splashes: [],
    };
    g.message = 'A nibble. Wait for the bobber to go under.';
    g.messageUntil = 999;
  } else if (shot === 'ledger') {
    g.clock = 20 * 60 + 48;
    g.spot = 'deep';
    g.coins = 141;
    g.weather = { id: 'clear', name: 'clear', bite: 1.0 };
    stockCreel(g);
    recordCatch(g, { species: speciesById.catfish, kg: 6.74, cm: 101, value: 41 });
    g.order.have = 3; g.order.done = true;
    settleDay(g);
    g.mode = 'ledger';
  }
  return g;
}
