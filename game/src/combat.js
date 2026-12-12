// Combat engine: turns, energy, intents, statuses, and the ledger's teeth.
import { CARD_BY_ID } from "./cards.js";
import { ENEMY_BY_ID, encounterFor } from "./enemies.js";
import {
  recordPlay, rememberedSuit, mostPlayedCard, learnedSuitCount,
  suitMultiplier, forgetSuit, plantFalseMemory,
} from "./ledger.js";
import { sfx } from "./audio.js";

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(rng, arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function startCombat(state, node) {
  const rng = state.rng;
  const remembered = rememberedSuit(state.ledger, state.relics);
  const grudge = mostPlayedCard(state.ledger);
  state.combat = {
    node,
    turn: 0,
    energy: 3,
    block: state.relics.includes("wax-seal") ? 8 : 0,
    strength: state.relics.includes("iron-bookmark") ? 1 : 0,
    retainBlock: false,
    thorns: 0,
    drawPerTurn: 0,
    cardsPlayedThisTurn: 0,
    drawPile: shuffle(rng, state.deck),
    discardPile: [],
    exhaustPile: [],
    hand: [],
    selected: null,
    remembered,
    grudge,
    foes: encounterFor(node, rng).map((id, i) => {
      const base = ENEMY_BY_ID[id];
      const hpScale = node.kind === "boss" ? 1 : 1 + node.row * 0.08;
      const hp = Math.round(base.hp * hpScale);
      return {
        uid: `${id}-${i}`, id, name: base.name, shape: base.shape, hue: base.hue,
        hp, maxHp: hp, block: remembered ? 6 + node.row * 2 : 0,
        poison: 0, weak: 0, vuln: 0, strength: 0,
        moves: base.moves, moveIdx: Math.floor(rng() * base.moves.length),
        adaptedTo: remembered,
      };
    }),
  };
  if (remembered) {
    state.log.unshift({ text: `📖 The ledger remembers your ${remembered.toUpperCase()} — foes open with Ward. Other suits hit +25%.`, cls: "bad" });
  }
  if (grudge) {
    state.log.unshift({ text: `👁️ Grudge filed: "${grudge.name}" played ${grudge.count}×. They are watching for it.`, cls: "bad" });
  }
  beginTurn(state, true);
}

export function intentOf(foe) {
  const move = foe.moves[foe.moveIdx % foe.moves.length];
  if (move.kind === "attack") {
    let n = move.n + foe.strength;
    if (foe.weak > 0) n = Math.floor(n * 0.75);
    const hits = move.hits || 1;
    return { ...move, shown: n, label: `⚔️ Attacks ${n}${hits > 1 ? ` ×${hits}` : ""}${move.poison ? ` +${move.poison}☠️` : ""}`, cls: "" };
  }
  if (move.kind === "defend") return { ...move, label: `🛡️ Defends +${move.n}`, cls: "calm" };
  if (move.kind === "buff") return { ...move, label: `⬆️ ${move.label}`, cls: "buff" };
  return { ...move, label: `🌀 ${move.label}`, cls: "buff" };
}

export function drawCards(state, count) {
  const c = state.combat;
  for (let i = 0; i < count; i++) {
    if (!c.drawPile.length) {
      if (!c.discardPile.length) return;
      c.drawPile = shuffle(state.rng, c.discardPile);
      c.discardPile = [];
      state.log.unshift({ text: "🔀 Discard shuffled back into the deck.", cls: "" });
    }
    if (c.hand.length >= 10) return;
    c.hand.push(c.drawPile.pop());
  }
}

function beginTurn(state, first = false) {
  const c = state.combat;
  c.turn += 1;
  c.cardsPlayedThisTurn = 0;
  c.energy = 3 + (first && state.relics.includes("ember-pocket") ? 1 : 0);
  if (!c.retainBlock && !first) c.block = 0;
  const draw = 5 + c.drawPerTurn + (first && state.relics.includes("second-quill") ? 1 : 0);
  drawCards(state, draw);
  sfx.turn();
}

export function cardCost(state, card) {
  const c = state.combat;
  if (state.relics.includes("tide-bell") && c.cardsPlayedThisTurn === 2) return 0;
  return card.cost;
}

export function needsTarget(card) {
  return Boolean(card.fx.dmg || card.fx.poison || card.fx.weak || card.fx.vuln || card.fx.grudge) && !card.fx.all;
}

function floatNum(state, target, text, cls) {
  state.floats.push({ id: Math.random().toString(36).slice(2), target, text, cls });
  setTimeout(() => { state.floats = state.floats.filter((f) => f.text !== text || f.target !== target); }, 1200);
}

export function damageFoe(state, foe, raw, card) {
  const c = state.combat;
  let amount = raw;
  if (card) amount = Math.round(amount * suitMultiplier(card.suit, c.remembered));
  if (foe.vuln > 0) amount = Math.round(amount * 1.5);
  const blocked = Math.min(foe.block, amount);
  foe.block -= blocked;
  const dealt = amount - blocked;
  foe.hp -= dealt;
  floatNum(state, foe.uid, dealt > 0 ? `-${dealt}` : "Blocked", dealt > 0 ? "" : "block");
  if (dealt > 0) sfx.hit(); else sfx.block();
  return dealt;
}

export function damageHero(state, raw, sourceFoe) {
  const c = state.combat;
  const blocked = Math.min(c.block, raw);
  c.block -= blocked;
  const dealt = raw - blocked;
  state.hp -= dealt;
  floatNum(state, "hero", dealt > 0 ? `-${dealt}` : "Blocked", dealt > 0 ? "hurt" : "block");
  if (dealt > 0) sfx.hurt(); else sfx.block();
  if (sourceFoe && c.thorns > 0 && dealt >= 0) {
    sourceFoe.hp -= c.thorns;
    floatNum(state, sourceFoe.uid, `🌵-${c.thorns}`, "");
  }
  return dealt;
}

export function playCard(state, handIdx, targetUid) {
  const c = state.combat;
  const cardId = c.hand[handIdx];
  const card = CARD_BY_ID[cardId];
  if (!card) return false;
  const cost = cardCost(state, card);
  if (cost > c.energy) return false;
  const target = c.foes.find((f) => f.uid === targetUid && f.hp > 0)
    || c.foes.find((f) => f.hp > 0);
  if (needsTarget(card) && !target) return false;

  c.energy -= cost;
  c.hand.splice(handIdx, 1);
  c.cardsPlayedThisTurn += 1;
  c.selected = null;
  recordPlay(state.ledger, card);
  const fx = card.fx;
  const targets = fx.all ? c.foes.filter((f) => f.hp > 0) : target ? [target] : [];
  sfx.play();

  if (fx.selfDmg) { state.hp -= fx.selfDmg; floatNum(state, "hero", `-${fx.selfDmg}`, "hurt"); }
  if (fx.block) { c.block += fx.block; floatNum(state, "hero", `🛡️+${fx.block}`, "block"); sfx.block(); }
  if (fx.str) c.strength += fx.str;
  if (fx.retainBlock) c.retainBlock = true;
  if (fx.thorns) c.thorns += fx.thorns;
  if (fx.drawPerTurn) c.drawPerTurn += fx.drawPerTurn;
  if (fx.energy) c.energy += fx.energy;
  if (fx.heal) {
    state.hp = Math.min(state.maxHp, state.hp + fx.heal);
    floatNum(state, "hero", `+${fx.heal}❤️`, "heal");
  }
  if (fx.forget) {
    forgetSuit(state.ledger, c.remembered);
    state.log.unshift({ text: "🌊 A page drowns. The ledger forgets.", cls: "good" });
    c.remembered = null;
    for (const f of c.foes) f.adaptedTo = null;
  }
  if (fx.falseMemory) {
    const planted = plantFalseMemory(state.ledger, state.relics);
    state.log.unshift({ text: `🎭 False memory planted: they now "remember" your ${planted.toUpperCase()}.`, cls: "good" });
    c.remembered = planted;
    for (const f of c.foes) f.adaptedTo = planted;
  }
  if (fx.grudge && target) {
    const dmg = Math.min(30, 6 * Math.max(1, learnedSuitCount(state.ledger, state.relics)));
    damageFoe(state, target, dmg + c.strength, card);
  }
  if (fx.dmg) {
    for (const foe of targets) {
      for (let h = 0; h < (fx.hits || 1); h++) {
        if (foe.hp > 0) damageFoe(state, foe, fx.dmg + c.strength, card);
      }
    }
  }
  const poisonBonus = state.relics.includes("thorn-crown") ? 2 : 0;
  for (const foe of targets) {
    if (fx.poison) foe.poison += fx.poison + poisonBonus;
    if (fx.weak) foe.weak += fx.weak;
    if (fx.vuln) foe.vuln += fx.vuln;
  }
  if (fx.draw) { drawCards(state, fx.draw); sfx.draw(); }

  if (fx.exhaust) c.exhaustPile.push(cardId);
  else c.discardPile.push(cardId);

  const mult = suitMultiplier(card.suit, c.remembered);
  const note = mult < 1 ? " (remembered: -30%)" : mult > 1 && fx.dmg ? " (UNREMEMBERED +25%!)" : "";
  state.log.unshift({ text: `${card.glyph} Played ${card.name}${note}`, cls: mult > 1 && fx.dmg ? "good" : "" });
  state.log = state.log.slice(0, 30);
  return true;
}

export function endTurn(state) {
  const c = state.combat;
  c.discardPile.push(...c.hand);
  c.hand = [];
  c.selected = null;
  for (const foe of c.foes) {
    if (foe.hp <= 0) continue;
    if (foe.poison > 0) {
      foe.hp -= foe.poison;
      floatNum(state, foe.uid, `☠️-${foe.poison}`, "heal");
      foe.poison = Math.max(0, foe.poison - 1);
      if (foe.hp <= 0) { state.log.unshift({ text: `☠️ ${foe.name} melts from poison.`, cls: "good" }); continue; }
    }
    const intent = intentOf(foe);
    if (intent.kind === "attack") {
      for (let h = 0; h < (intent.hits || 1); h++) {
        if (state.hp > 0) damageHero(state, intent.shown, foe);
      }
      if (intent.poison) state.heroPoison = (state.heroPoison || 0) + intent.poison;
      state.log.unshift({ text: `⚔️ ${foe.name} hits for ${intent.shown}${intent.hits > 1 ? ` ×${intent.hits}` : ""}.`, cls: "bad" });
    } else if (intent.kind === "defend") {
      foe.block += intent.n;
      state.log.unshift({ text: `🛡️ ${foe.name} defends (+${intent.n} Block).`, cls: "" });
    } else if (intent.kind === "buff") {
      foe.strength += foe.id === "ledger-keeper" || foe.id === "starved-oracle" ? 3 : 2;
      state.log.unshift({ text: `⬆️ ${foe.name}: ${intent.label}.`, cls: "bad" });
    } else {
      if (foe.id === "ink-imp") state.heroWeak = 2;
      else state.heroVuln = 2;
      state.log.unshift({ text: `🌀 ${foe.name}: ${intent.label}.`, cls: "bad" });
    }
    foe.moveIdx += 1;
    if (foe.weak > 0) foe.weak -= 1;
    if (foe.vuln > 0) foe.vuln -= 1;
  }
  if (state.heroPoison > 0 && state.hp > 0) {
    state.hp -= state.heroPoison;
    floatNum(state, "hero", `☠️-${state.heroPoison}`, "hurt");
    state.heroPoison = Math.max(0, state.heroPoison - 1);
  }
  state.log = state.log.slice(0, 30);
  if (state.hp > 0 && c.foes.some((f) => f.hp > 0)) beginTurn(state);
}

export function combatWon(state) {
  return state.combat && state.combat.foes.every((f) => f.hp <= 0);
}
