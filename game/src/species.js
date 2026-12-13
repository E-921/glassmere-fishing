// The lake's fourteen species, four spots, and the tackle shelf.
// A species cares about spot, depth band, hour, and bait; the player reads
// those four things or fishes empty water. Fight style shapes the reel-in:
// darters run sideways, sulkers sound deep, jumpers leave the water.
export const SPECIES = [
  { id: 'minnow',   name: 'Glass Minnow',   kg: [0.04, 0.16], cm: [7, 13],   coins: 2,   depth: [0.1, 0.35], spots: ['shallows', 'reeds'], hours: ['dawn', 'morning', 'afternoon'], bait: ['worm', 'bread'], fight: 'dart', power: 0.12, body: '#b9d6d2', back: '#5d8f8a', belly: '#eef6f0', mark: 'stripe', rarity: 'common' },
  { id: 'perch',    name: 'Brass Perch',    kg: [0.2, 0.9],   cm: [16, 31],  coins: 6,   depth: [0.25, 0.6], spots: ['reeds', 'shallows', 'falls'], hours: ['dawn', 'morning', 'dusk'], bait: ['worm', 'spinner'], fight: 'dart', power: 0.3, body: '#c9a94e', back: '#6d5a24', belly: '#f0dfae', mark: 'bars', rarity: 'common' },
  { id: 'roach',    name: 'Ember Roach',    kg: [0.15, 0.7],  cm: [15, 28],  coins: 5,   depth: [0.15, 0.45], spots: ['shallows', 'reeds'], hours: ['morning', 'afternoon', 'dusk'], bait: ['bread', 'worm'], fight: 'dart', power: 0.24, body: '#c7cdd4', back: '#5f6d7a', belly: '#f4f1e8', mark: 'finred', rarity: 'common' },
  { id: 'bream',    name: 'Copper Bream',   kg: [0.6, 2.4],   cm: [28, 48],  coins: 11,  depth: [0.55, 0.9], spots: ['deep', 'shallows'], hours: ['midday', 'afternoon', 'dusk'], bait: ['worm', 'bread', 'corn'], fight: 'sulk', power: 0.42, body: '#b98a52', back: '#6e4f2a', belly: '#ecd9b4', mark: 'deepbody', rarity: 'common' },
  { id: 'tench',    name: 'Velvet Tench',   kg: [0.7, 2.8],   cm: [30, 52],  coins: 14,  depth: [0.6, 0.95], spots: ['reeds', 'deep'], hours: ['dawn', 'dusk', 'night'], bait: ['worm', 'corn'], fight: 'sulk', power: 0.5, body: '#5f7a45', back: '#33482a', belly: '#c9cf9d', mark: 'redeye', rarity: 'uncommon' },
  { id: 'pike',     name: 'Ledger Pike',    kg: [1.2, 6.5],   cm: [45, 96],  coins: 26,  depth: [0.3, 0.7], spots: ['reeds', 'falls'], hours: ['dawn', 'morning', 'dusk'], bait: ['spinner', 'minnowbait'], fight: 'jump', power: 0.72, body: '#7d9455', back: '#42552c', belly: '#e6e8c8', mark: 'spots', rarity: 'uncommon' },
  { id: 'trout',    name: 'Falls Trout',    kg: [0.4, 1.8],   cm: [26, 46],  coins: 18,  depth: [0.2, 0.55], spots: ['falls'], hours: ['dawn', 'morning', 'afternoon', 'dusk'], bait: ['fly', 'spinner', 'worm'], fight: 'jump', power: 0.58, body: '#a8b8a2', back: '#4c6152', belly: '#f2e3c2', mark: 'troutspots', rarity: 'uncommon' },
  { id: 'char',     name: 'Lantern Char',   kg: [0.5, 2.2],   cm: [28, 50],  coins: 22,  depth: [0.65, 1.0], spots: ['deep'], hours: ['dusk', 'night', 'dawn'], bait: ['fly', 'minnowbait'], fight: 'dart', power: 0.55, body: '#8a5a68', back: '#46303e', belly: '#e8a06a', mark: 'charspots', rarity: 'uncommon' },
  { id: 'catfish',  name: 'Bell Catfish',   kg: [2.0, 9.0],   cm: [55, 118], coins: 34,  depth: [0.75, 1.0], spots: ['deep'], hours: ['dusk', 'night'], bait: ['worm', 'minnowbait', 'corn'], fight: 'sulk', power: 0.85, body: '#5c6470', back: '#31383f', belly: '#c8cdd2', mark: 'whiskers', rarity: 'rare' },
  { id: 'eel',      name: 'Ribbon Eel',     kg: [0.5, 1.6],   cm: [48, 88],  coins: 16,  depth: [0.7, 1.0], spots: ['reeds', 'deep'], hours: ['night', 'dusk'], bait: ['worm'], fight: 'dart', power: 0.48, body: '#6b7a5e', back: '#39432f', belly: '#d8dcb8', mark: 'eel', rarity: 'uncommon' },
  { id: 'carp',     name: 'Mabel\u2019s Carp', kg: [2.5, 11.0], cm: [52, 104], coins: 42, depth: [0.5, 0.9], spots: ['shallows', 'deep'], hours: ['midday', 'afternoon', 'dawn'], bait: ['corn', 'bread'], fight: 'sulk', power: 0.9, body: '#b08a4f', back: '#6b4e26', belly: '#eedcae', mark: 'scales', rarity: 'rare' },
  { id: 'sturgeon', name: 'Old Tollkeeper', kg: [6.0, 18.0],  cm: [90, 152], coins: 80,  depth: [0.8, 1.0], spots: ['deep'], hours: ['night', 'dawn'], bait: ['minnowbait', 'worm'], fight: 'sulk', power: 1.15, body: '#7a7f7c', back: '#42463f', belly: '#d9dcd2', mark: 'plates', rarity: 'legendary' },
  { id: 'koi',      name: 'Paper Koi',      kg: [0.8, 3.0],   cm: [34, 62],  coins: 55,  depth: [0.2, 0.5], spots: ['shallows'], hours: ['morning', 'midday'], bait: ['bread', 'corn'], fight: 'jump', power: 0.6, body: '#e8e2d4', back: '#c9542e', belly: '#faf6ea', mark: 'koipatch', rarity: 'rare' },
  { id: 'mothfish', name: 'Dusk Mothfish',  kg: [0.3, 1.1],   cm: [20, 38],  coins: 20,  depth: [0.05, 0.3], spots: ['falls', 'reeds'], hours: ['dusk', 'night'], bait: ['fly'], fight: 'jump', power: 0.4, body: '#9a8ab0', back: '#55486e', belly: '#e6ddf2', mark: 'wingfin', rarity: 'rare' },
];
export const speciesById = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

export const SPOTS = [
  { id: 'shallows', name: 'The Shallows', note: 'warm sand, roach and the koi at noon', depthM: 3.2, unlock: 0 },
  { id: 'reeds', name: 'Reed Beds', note: 'perch and pike hold in the stems', depthM: 4.6, unlock: 0 },
  { id: 'deep', name: 'The Deep Hole', note: 'cold water; char, catfish, the Tollkeeper', depthM: 9.5, unlock: 0 },
  { id: 'falls', name: 'Falls Pool', note: 'white water; trout rise all day', depthM: 5.4, unlock: 90 },
];
export const spotById = Object.fromEntries(SPOTS.map((s) => [s.id, s]));

export const BAITS = [
  { id: 'worm', name: 'Worms', price: 0, note: 'everything eats a worm, slowly' },
  { id: 'bread', name: 'Bread crust', price: 25, note: 'roach, carp and the Paper Koi' },
  { id: 'corn', name: 'Sweetcorn', price: 40, note: 'bream, tench, big carp' },
  { id: 'spinner', name: 'Brass spinner', price: 70, note: 'perch and pike chase the flash' },
  { id: 'fly', name: 'Dusk flies', price: 85, note: 'trout and mothfish, near the top' },
  { id: 'minnowbait', name: 'Live minnow', price: 110, note: 'pike, catfish, the Tollkeeper' },
];

export const RODS = [
  { id: 'hazel', name: 'Hazel wand', price: 0, cast: 0.72, tension: 0.8, note: 'your grandfather\u2019s; bends like a bow' },
  { id: 'ash', name: 'Ash rod', price: 120, cast: 0.88, tension: 1.0, note: 'reaches the far reed line' },
  { id: 'carbon', name: 'Carbon Ledger', price: 320, cast: 1.0, tension: 1.25, note: 'Mabel swears it hums near big fish' },
];
export const LINES = [
  { id: 'gut', name: 'Gut line', price: 0, strength: 0.8, note: 'snaps if you bully a surge' },
  { id: 'braid', name: 'Braided line', price: 90, strength: 1.15, note: 'forgives one bad second' },
  { id: 'wire', name: 'Wire leader', price: 210, strength: 1.5, note: 'pike teeth mean nothing now' },
];
export const WEATHERS = [
  { id: 'clear', name: 'clear', bite: 1.0, note: 'flat light, honest fish' },
  { id: 'overcast', name: 'overcast', bite: 1.25, note: 'fish feed longer under cloud' },
  { id: 'rain', name: 'rain', bite: 1.4, note: 'rings everywhere; takes hide in them' },
  { id: 'wind', name: 'west wind', bite: 0.8, note: 'casts drift; the bobber lies a little' },
];
