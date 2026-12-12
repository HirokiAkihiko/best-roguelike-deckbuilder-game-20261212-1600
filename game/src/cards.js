// The 36-card pool: four suits of nine. The ledger watches suits, so every
// card declares one. Effects are data; combat.js interprets them.
// fx keys: dmg, hits, block, draw, energy, poison, weak, vuln, str, heal,
// all (hits every foe), exhaust, selfDmg, gold, retainBlock.
export const SUITS = {
  ember: { name: "Ember", glyph: "🔥", color: "#e0653a" },
  tide: { name: "Tide", glyph: "🌊", color: "#4a90b8" },
  thorn: { name: "Thorn", glyph: "🌿", color: "#6a9a4a" },
  star: { name: "Star", glyph: "✦", color: "#8a6ac4" },
};

export const CARDS = [
  // ---- Ember: burst, self-harm bargains, strength ----
  { id: "spark-jab", name: "Spark Jab", suit: "ember", cost: 0, type: "Attack", glyph: "✨", fx: { dmg: 4 }, text: "Deal 4 damage." },
  { id: "cinder-cut", name: "Cinder Cut", suit: "ember", cost: 1, type: "Attack", glyph: "🗡️", fx: { dmg: 9 }, text: "Deal 9 damage." },
  { id: "twin-flames", name: "Twin Flames", suit: "ember", cost: 1, type: "Attack", glyph: "🔥", fx: { dmg: 5, hits: 2 }, text: "Deal 5 damage twice." },
  { id: "blood-kindling", name: "Blood Kindling", suit: "ember", cost: 0, type: "Skill", glyph: "🩸", fx: { selfDmg: 3, energy: 2, exhaust: true }, text: "Lose 3 HP. Gain 2 Energy. Exhaust." },
  { id: "forge-heart", name: "Forge Heart", suit: "ember", cost: 1, type: "Power", glyph: "⚒️", fx: { str: 2, exhaust: true }, text: "Gain 2 Strength. Exhaust." },
  { id: "ashen-guard", name: "Ashen Guard", suit: "ember", cost: 1, type: "Skill", glyph: "🛡️", fx: { block: 8, dmg: 3 }, text: "Gain 8 Block. Deal 3 damage." },
  { id: "wildfire", name: "Wildfire", suit: "ember", cost: 2, type: "Attack", glyph: "🌋", fx: { dmg: 11, all: true }, text: "Deal 11 damage to ALL foes." },
  { id: "pyre-oath", name: "Pyre Oath", suit: "ember", cost: 2, type: "Attack", glyph: "☄️", fx: { dmg: 22, selfDmg: 4 }, text: "Deal 22 damage. Lose 4 HP." },
  { id: "last-ember", name: "The Last Ember", suit: "ember", cost: 3, type: "Attack", glyph: "🌅", fx: { dmg: 34, exhaust: true }, text: "Deal 34 damage. Exhaust." },
  // ---- Tide: block, draw, weaken, flow ----
  { id: "ripple", name: "Ripple", suit: "tide", cost: 0, type: "Skill", glyph: "💧", fx: { block: 4, draw: 1 }, text: "Gain 4 Block. Draw 1." },
  { id: "tide-slap", name: "Tide Slap", suit: "tide", cost: 1, type: "Attack", glyph: "🐚", fx: { dmg: 7, weak: 1 }, text: "Deal 7 damage. Apply 1 Weak." },
  { id: "deep-current", name: "Deep Current", suit: "tide", cost: 1, type: "Skill", glyph: "🌀", fx: { draw: 3 }, text: "Draw 3 cards." },
  { id: "salt-wall", name: "Salt Wall", suit: "tide", cost: 1, type: "Skill", glyph: "🧂", fx: { block: 11 }, text: "Gain 11 Block." },
  { id: "undertow", name: "Undertow", suit: "tide", cost: 1, type: "Attack", glyph: "⚓", fx: { dmg: 6, vuln: 2 }, text: "Deal 6 damage. Apply 2 Vulnerable." },
  { id: "moon-tide", name: "Moon Tide", suit: "tide", cost: 2, type: "Skill", glyph: "🌙", fx: { block: 9, draw: 2, energy: 1 }, text: "Gain 9 Block. Draw 2. Gain 1 Energy." },
  { id: "drown-the-ledger", name: "Drown the Ledger", suit: "tide", cost: 2, type: "Skill", glyph: "📖", fx: { block: 14, forget: true, exhaust: true }, text: "Gain 14 Block. Ledger forgets your top suit. Exhaust." },
  { id: "tsunami-psalm", name: "Tsunami Psalm", suit: "tide", cost: 3, type: "Attack", glyph: "🌊", fx: { dmg: 18, all: true, weak: 1 }, text: "Deal 18 to ALL foes. Apply 1 Weak to all." },
  { id: "still-water", name: "Still Water", suit: "tide", cost: 1, type: "Power", glyph: "🪷", fx: { retainBlock: true, exhaust: true }, text: "Your Block no longer expires. Exhaust." },
  // ---- Thorn: poison, multi-hit, healing roots ----
  { id: "nettle", name: "Nettle", suit: "thorn", cost: 0, type: "Attack", glyph: "🌱", fx: { dmg: 3, poison: 2 }, text: "Deal 3 damage. Apply 2 Poison." },
  { id: "briar-lash", name: "Briar Lash", suit: "thorn", cost: 1, type: "Attack", glyph: "🌿", fx: { dmg: 4, hits: 3 }, text: "Deal 4 damage 3 times." },
  { id: "root-snare", name: "Root Snare", suit: "thorn", cost: 1, type: "Skill", glyph: "🪢", fx: { block: 7, weak: 2 }, text: "Gain 7 Block. Apply 2 Weak." },
  { id: "venom-bloom", name: "Venom Bloom", suit: "thorn", cost: 1, type: "Skill", glyph: "🌺", fx: { poison: 6 }, text: "Apply 6 Poison." },
  { id: "sap-draught", name: "Sap Draught", suit: "thorn", cost: 1, type: "Skill", glyph: "🍯", fx: { heal: 7, exhaust: true }, text: "Heal 7 HP. Exhaust." },
  { id: "thorn-mail", name: "Thorn Mail", suit: "thorn", cost: 2, type: "Power", glyph: "🦔", fx: { thorns: 3, exhaust: true }, text: "Whenever a foe hits you, it takes 3 damage. Exhaust." },
  { id: "overgrowth", name: "Overgrowth", suit: "thorn", cost: 2, type: "Attack", glyph: "🌳", fx: { dmg: 8, all: true, poison: 3 }, text: "Deal 8 to ALL foes. Apply 3 Poison to all." },
  { id: "heartwood", name: "Heartwood", suit: "thorn", cost: 2, type: "Skill", glyph: "🪵", fx: { block: 16, heal: 4 }, text: "Gain 16 Block. Heal 4 HP." },
  { id: "world-root", name: "The World-Root", suit: "thorn", cost: 3, type: "Attack", glyph: "🌍", fx: { dmg: 12, poison: 12, exhaust: true }, text: "Deal 12 damage. Apply 12 Poison. Exhaust." },
  // ---- Star: energy, copying the ledger, fate ----
  { id: "omen", name: "Omen", suit: "star", cost: 0, type: "Skill", glyph: "🔮", fx: { draw: 2, exhaust: true }, text: "Draw 2 cards. Exhaust." },
  { id: "star-shard", name: "Star Shard", suit: "star", cost: 1, type: "Attack", glyph: "💫", fx: { dmg: 8, draw: 1 }, text: "Deal 8 damage. Draw 1." },
  { id: "false-memory", name: "False Memory", suit: "star", cost: 1, type: "Skill", glyph: "🎭", fx: { falseMemory: true }, text: "Foes now 'remember' a suit you barely play." },
  { id: "constellation", name: "Constellation", suit: "star", cost: 1, type: "Attack", glyph: "✨", fx: { dmg: 3, hits: 4 }, text: "Deal 3 damage 4 times." },
  { id: "borrowed-light", name: "Borrowed Light", suit: "star", cost: 0, type: "Skill", glyph: "🕯️", fx: { energy: 1, draw: 1, exhaust: true }, text: "Gain 1 Energy. Draw 1. Exhaust." },
  { id: "gravity-well", name: "Gravity Well", suit: "star", cost: 2, type: "Attack", glyph: "🕳️", fx: { dmg: 14, vuln: 1, all: true }, text: "Deal 14 to ALL foes. Apply 1 Vulnerable to all." },
  { id: "written-in-stars", name: "Written in Stars", suit: "star", cost: 2, type: "Power", glyph: "📜", fx: { str: 1, drawPerTurn: 1, exhaust: true }, text: "Gain 1 Strength. Draw 1 extra card each turn. Exhaust." },
  { id: "supernova", name: "Supernova", suit: "star", cost: 3, type: "Attack", glyph: "💥", fx: { dmg: 26, all: true, exhaust: true }, text: "Deal 26 damage to ALL foes. Exhaust." },
  { id: "grudge-keeper", name: "Grudge-Keeper", suit: "star", cost: 2, type: "Attack", glyph: "👁️", fx: { grudge: true }, text: "Deal 6 per remembered suit (max 30)." },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// The starting deck: 12 cards, deliberately Ember-heavy so the ledger
// learns Ember first unless the player pivots on purpose.
export const STARTER_DECK = [
  "cinder-cut", "cinder-cut", "cinder-cut", "spark-jab", "twin-flames",
  "ashen-guard", "salt-wall", "salt-wall", "ripple", "nettle",
  "star-shard", "deep-current",
];

export function rewardPool(rng, count, ownedIds) {
  const pool = CARDS.filter((c) => !STARTER_DECK.includes(c.id) || ownedIds.length < 14);
  const picks = [];
  const used = new Set();
  while (picks.length < count && used.size < pool.length) {
    const c = pool[Math.floor(rng() * pool.length)];
    if (used.has(c.id)) continue;
    used.add(c.id);
    picks.push(c.id);
  }
  return picks;
}
