// Nine foes of the Ledger Court. Each has a readable intent cycle; the
// ledger's remembered suit changes how they open the fight (see combat.js).
// Art is drawn as inline SVG from the `shape` recipe in render.js.
export const ENEMIES = [
  { id: "ink-imp", name: "Ink Imp", hp: 34, tier: 1, shape: "imp", hue: "#7a4a8a",
    moves: [{ kind: "attack", n: 7 }, { kind: "attack", n: 5, hits: 2 }, { kind: "debuff", label: "Scribbles Weak" }] },
  { id: "moth-scribe", name: "Moth Scribe", hp: 40, tier: 1, shape: "moth", hue: "#b8a06a",
    moves: [{ kind: "attack", n: 6 }, { kind: "buff", label: "Gains 2 Strength" }, { kind: "attack", n: 10 }] },
  { id: "toll-golem", name: "Toll Golem", hp: 58, tier: 1, shape: "golem", hue: "#6a7a72",
    moves: [{ kind: "attack", n: 11 }, { kind: "defend", n: 12 }, { kind: "attack", n: 8, hits: 2 }] },
  { id: "briar-witch", name: "Briar Witch", hp: 52, tier: 2, shape: "witch", hue: "#4a7a3a",
    moves: [{ kind: "attack", n: 9, poison: 2 }, { kind: "debuff", label: "Hexes Vulnerable" }, { kind: "attack", n: 14 }] },
  { id: "drowned-knight", name: "Drowned Knight", hp: 78, tier: 2, shape: "knight", hue: "#3a6a8a",
    moves: [{ kind: "attack", n: 13 }, { kind: "defend", n: 16 }, { kind: "attack", n: 7, hits: 3 }] },
  { id: "starved-oracle", name: "Starved Oracle", hp: 66, tier: 2, shape: "oracle", hue: "#8a6ac4",
    moves: [{ kind: "buff", label: "Reads your deck: +3 Strength" }, { kind: "attack", n: 16 }, { kind: "attack", n: 9, hits: 2 }] },
  { id: "ember-warden", name: "Ember Warden", hp: 96, tier: 3, shape: "warden", hue: "#b34a26",
    moves: [{ kind: "attack", n: 15 }, { kind: "attack", n: 9, hits: 2 }, { kind: "defend", n: 20 }] },
  { id: "archivist", name: "The Archivist", hp: 110, tier: 3, shape: "archivist", hue: "#a97c3f",
    moves: [{ kind: "attack", n: 12, hits: 2 }, { kind: "buff", label: "Files a grudge: +2 Strength" }, { kind: "attack", n: 24 }] },
  { id: "ledger-keeper", name: "THE LEDGER-KEEPER", hp: 165, tier: 4, shape: "keeper", hue: "#e0b34a", boss: true,
    moves: [{ kind: "attack", n: 16, hits: 2 }, { kind: "buff", label: "Recites your habits: +3 Strength" },
            { kind: "attack", n: 30 }, { kind: "defend", n: 26 }] },
];

export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

export function encounterFor(node, rng) {
  if (node.kind === "boss") return ["ledger-keeper"];
  if (node.kind === "elite") return [node.row >= 3 ? "archivist" : "ember-warden"];
  const tier = node.row <= 1 ? 1 : node.row <= 3 ? 2 : 3;
  const pool = ENEMIES.filter((e) => e.tier === tier && !e.boss);
  const count = node.row === 0 ? 1 : rng() < 0.45 ? 2 : 1;
  const picks = [];
  for (let i = 0; i < count; i++) picks.push(pool[Math.floor(rng() * pool.length)].id);
  if (node.row >= 4 && rng() < 0.4) picks.push("ink-imp");
  return picks;
}

// Twelve relics. combat.js / main.js check these ids at the named moment.
export const RELICS = [
  { id: "wax-seal", name: "Wax Seal", glyph: "🔴", text: "Start each combat with 8 Block." },
  { id: "second-quill", name: "Second Quill", glyph: "🪶", text: "Draw 1 extra card on turn 1." },
  { id: "ember-pocket", name: "Ember Pocket", glyph: "🧡", text: "Gain 1 Energy on turn 1." },
  { id: "field-ration", name: "Field Ration", glyph: "🍞", text: "Heal 6 HP after each combat." },
  { id: "misers-lens", name: "Miser's Lens", glyph: "🔎", text: "Gain 40% more gold." },
  { id: "torn-page", name: "Torn Page", glyph: "📄", text: "The ledger needs 2 more plays to learn a suit." },
  { id: "false-ink", name: "False Ink", glyph: "🖋️", text: "Foes adapt to the WRONG suit (your least-played)." },
  { id: "iron-bookmark", name: "Iron Bookmark", glyph: "🔖", text: "Start each combat with 1 Strength." },
  { id: "tide-bell", name: "Tide Bell", glyph: "🔔", text: "Every 3rd card each turn costs 0." },
  { id: "thorn-crown", name: "Thorn Crown", glyph: "👑", text: "Poison you apply is +2." },
  { id: "star-map", name: "Star Map", glyph: "🗺️", text: "See one extra reward card (choose from 4)." },
  { id: "keepers-key", name: "Keeper's Key", glyph: "🗝️", text: "Rest sites also raise max HP by 6." },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export function relicChoices(rng, owned, count) {
  const pool = RELICS.filter((r) => !owned.includes(r.id));
  const picks = [];
  while (picks.length < count && pool.length) {
    picks.push(pool.splice(Math.floor(rng() * pool.length), 1)[0].id);
  }
  return picks;
}
