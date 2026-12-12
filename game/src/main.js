// The Deck That Remembers You — run flow, input, and screenshot staging.
// Screens: title → map → combat/reward/rest/shop/event/treasure → victory/defeat.
import { CARD_BY_ID, STARTER_DECK, rewardPool, SUITS } from "./cards.js";
import { relicChoices } from "./enemies.js";
import { buildMap, reachableIds } from "./map.js";
import { loadLedger, saveLedger } from "./ledger.js";
import {
  mulberry32, startCombat, playCard, endTurn, combatWon, needsTarget, cardCost,
} from "./combat.js";
import { topBar, combatScreen } from "./render.js";
import {
  titleScreen, mapScreen, rewardScreen, restScreen, shopScreen,
  eventScreen, treasureScreen, removeScreen, deckScreen, endScreen, EVENTS,
} from "./screens.js";
import { sfx, toggleMute } from "./audio.js";

const app = document.getElementById("app");
const statusEl = document.getElementById("status");
const params = new URLSearchParams(location.search);

const state = {
  screen: "title",
  prevScreen: null,
  rng: mulberry32(Number(params.get("seed") || 20261213)),
  ledger: loadLedger(),
  hp: 72, maxHp: 72, gold: 60,
  deck: [...STARTER_DECK],
  relics: [],
  map: [], currentNodeId: null, roomsCleared: 0,
  combat: null, reward: null, shop: null, event: null,
  treasureRelic: null, treasureGold: 0,
  heroPoison: 0, heroWeak: 0, heroVuln: 0,
  log: [], floats: [], muted: false,
  removeReturn: "map",
};

function announce(text) { statusEl.textContent = text; }

function render() {
  let body = "";
  switch (state.screen) {
    case "title": body = titleScreen(state); break;
    case "map": body = mapScreen(state); break;
    case "combat": body = combatScreen(state); break;
    case "reward": body = rewardScreen(state); break;
    case "rest": body = restScreen(state); break;
    case "shop": body = shopScreen(state); break;
    case "event": body = eventScreen(state); break;
    case "treasure": body = treasureScreen(state); break;
    case "remove": body = removeScreen(state); break;
    case "deck": body = deckScreen(state); break;
    case "victory": case "defeat": body = endScreen(state); break;
    default: body = titleScreen(state);
  }
  app.innerHTML = topBar(state) + body;
}

function newRun() {
  state.rng = mulberry32((Date.now() % 2147483647) || 7);
  state.hp = 72; state.maxHp = 72; state.gold = 60;
  state.deck = [...STARTER_DECK];
  state.relics = [];
  state.map = buildMap(state.rng);
  state.currentNodeId = null;
  state.roomsCleared = 0;
  state.combat = null;
  state.heroPoison = 0; state.heroWeak = 0; state.heroVuln = 0;
  state.log = [{ text: "📖 A new page. The ledger turns to it slowly.", cls: "gold" }];
  state.screen = "map";
  announce("Run started. Choose a room.");
  render();
}

function gainGold(n) {
  const total = state.relics.includes("misers-lens") ? Math.round(n * 1.4) : n;
  state.gold += total;
  sfx.gold();
  return total;
}

function gainRelic(id) {
  if (id && !state.relics.includes(id)) {
    state.relics.push(id);
    state.log.unshift({ text: `✨ Relic gained.`, cls: "gold" });
  }
}

function enterNode(nodeId) {
  const node = state.map.find((n) => n.id === nodeId);
  if (!node || !reachableIds(state.map, state.currentNodeId).includes(nodeId)) return;
  state.currentNodeId = nodeId;
  node.visited = true;
  state.heroPoison = 0; state.heroWeak = 0; state.heroVuln = 0;
  if (node.kind === "fight" || node.kind === "elite" || node.kind === "boss") {
    startCombat(state, node);
    state.screen = "combat";
    announce(`Combat: ${state.combat.foes.map((f) => f.name).join(", ")}.`);
  } else if (node.kind === "rest") {
    state.screen = "rest";
  } else if (node.kind === "shop") {
    const cards = rewardPool(state.rng, 4, state.deck).map((id) => ({
      id, price: 45 + CARD_BY_ID[id].cost * 25 + Math.floor(state.rng() * 20), sold: false,
    }));
    const relic = relicChoices(state.rng, state.relics, 1)[0] || null;
    state.shop = { cards, relic, relicPrice: 150, relicSold: false };
    state.screen = "shop";
  } else if (node.kind === "event") {
    state.event = EVENTS[Math.floor(state.rng() * EVENTS.length)];
    state.screen = "event";
  } else if (node.kind === "treasure") {
    state.treasureGold = gainGold(60 + Math.floor(state.rng() * 50));
    state.treasureRelic = relicChoices(state.rng, state.relics, 1)[0] || null;
    state.screen = "treasure";
  }
  render();
}

function finishRoom() {
  const node = state.map.find((n) => n.id === state.currentNodeId);
  if (node && !node.done) { node.done = true; state.roomsCleared += 1; }
  if (node && node.kind === "boss") {
    state.ledger.runs += 1;
    state.ledger.wins += 1;
    saveLedger(state.ledger);
    state.screen = "victory";
    sfx.win();
  } else {
    state.screen = "map";
  }
  render();
}

function afterCombat() {
  const node = state.combat.node;
  if (state.relics.includes("field-ration")) {
    state.hp = Math.min(state.maxHp, state.hp + 6);
  }
  const gold = gainGold(node.kind === "elite" ? 55 : node.kind === "boss" ? 0 : 24 + Math.floor(state.rng() * 18));
  if (node.kind === "boss") { finishRoom(); return; }
  const count = state.relics.includes("star-map") ? 4 : 3;
  state.reward = {
    gold,
    cards: rewardPool(state.rng, count, state.deck),
    relic: node.kind === "elite" ? relicChoices(state.rng, state.relics, 1)[0] || null : null,
    relicTaken: false,
  };
  state.screen = "reward";
  sfx.win();
  render();
}

function checkCombatEnd() {
  if (state.hp <= 0) {
    state.hp = 0;
    state.ledger.runs += 1;
    saveLedger(state.ledger);
    state.screen = "defeat";
    sfx.lose();
    render();
    return true;
  }
  if (state.screen === "combat" && combatWon(state)) {
    afterCombat();
    return true;
  }
  return false;
}

function tryPlay(handIdx, targetUid) {
  const c = state.combat;
  if (!c || handIdx < 0 || handIdx >= c.hand.length) return;
  const card = CARD_BY_ID[c.hand[handIdx]];
  if (cardCost(state, card) > c.energy) {
    announce(`Not enough energy for ${card.name}.`);
    return;
  }
  if (needsTarget(card) && !targetUid) {
    c.selected = handIdx;
    announce(`${card.name} selected. Choose a foe.`);
    render();
    return;
  }
  if (playCard(state, handIdx, targetUid)) {
    announce(`Played ${card.name}.`);
    if (!checkCombatEnd()) render();
  }
}

function applyEvent(fx) {
  if (fx === "relic-grudge") {
    gainRelic(relicChoices(state.rng, state.relics, 1)[0]);
    const top = Object.entries(state.ledger.suits).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
    state.ledger.suits[top] += 4;
    saveLedger(state.ledger);
  } else if (fx === "heal12") state.hp = Math.min(state.maxHp, state.hp + 12);
  else if (fx === "gold70") gainGold(70);
  else if (fx === "gold55") gainGold(55);
  else if (fx === "gold35") gainGold(35);
  else if (fx === "duel") {
    state.hp = Math.max(1, state.hp - 10);
    for (const id of rewardPool(state.rng, 2, state.deck)) state.deck.push(id);
  } else if (fx === "shrine") {
    const least = Object.entries(state.ledger.suits).reduce((a, b) => (b[1] < a[1] ? b : a))[0];
    const pool = Object.values(CARD_BY_ID).filter((c) => c.suit === least && !STARTER_DECK.includes(c.id));
    for (let i = 0; i < 2 && pool.length; i++) {
      state.deck.push(pool.splice(Math.floor(state.rng() * pool.length), 1)[0].id);
    }
    gainGold(20);
    state.log.unshift({ text: `🕯️ The shrine honors your neglected ${SUITS[least].name}.`, cls: "good" });
  }
  finishRoom();
}

app.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-act],[data-hand],[data-foe],[data-node],[data-reward],[data-shop],[data-event],[data-remove]");
  if (!el) return;
  if (el.dataset.hand !== undefined) { tryPlay(Number(el.dataset.hand)); return; }
  if (el.dataset.foe && state.combat && state.combat.selected !== null) {
    tryPlay(state.combat.selected, el.dataset.foe);
    return;
  }
  if (el.dataset.node) { enterNode(el.dataset.node); return; }
  if (el.dataset.reward !== undefined) {
    state.deck.push(state.reward.cards[Number(el.dataset.reward)]);
    sfx.gold();
    finishRoom();
    return;
  }
  if (el.dataset.shop !== undefined) {
    const item = state.shop.cards[Number(el.dataset.shop)];
    if (item && !item.sold && state.gold >= item.price) {
      state.gold -= item.price;
      item.sold = true;
      state.deck.push(item.id);
      sfx.gold();
      render();
    }
    return;
  }
  if (el.dataset.event !== undefined) {
    applyEvent(state.event.choices[Number(el.dataset.event)].fx);
    return;
  }
  if (el.dataset.remove !== undefined) {
    state.deck.splice(Number(el.dataset.remove), 1);
    if (state.removeReturn === "shop") { state.screen = "shop"; render(); }
    else finishRoom();
    return;
  }
  switch (el.dataset.act) {
    case "start": newRun(); break;
    case "end":
      if (state.screen === "combat") {
        endTurn(state);
        if (!checkCombatEnd()) render();
      }
      break;
    case "deck":
      state.prevScreen = state.screen;
      state.screen = "deck";
      render();
      break;
    case "close-deck":
      state.screen = state.prevScreen || "map";
      render();
      break;
    case "mute":
      state.muted = toggleMute();
      render();
      break;
    case "skip-reward": finishRoom(); break;
    case "take-relic":
      gainRelic(state.reward.relic);
      state.reward.relic = null;
      render();
      break;
    case "rest-heal": {
      if (state.relics.includes("keepers-key")) state.maxHp += 6;
      state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * 0.35));
      finishRoom();
      break;
    }
    case "rest-forge":
      state.removeReturn = "map";
      state.screen = "remove";
      render();
      break;
    case "rest-study":
      gainGold(45);
      state.hp = Math.min(state.maxHp, state.hp + 8);
      finishRoom();
      break;
    case "buy-relic":
      if (state.shop.relic && state.gold >= state.shop.relicPrice) {
        state.gold -= state.shop.relicPrice;
        gainRelic(state.shop.relic);
        state.shop.relic = null;
        state.shop.relicSold = true;
        render();
      }
      break;
    case "shop-remove":
      if (state.gold >= 60) {
        state.gold -= 60;
        state.removeReturn = "shop";
        state.screen = "remove";
        render();
      }
      break;
    case "cancel-remove":
      state.screen = state.removeReturn === "shop" ? "shop" : "rest";
      render();
      break;
    case "take-treasure":
      gainRelic(state.treasureRelic);
      finishRoom();
      break;
    case "leave": finishRoom(); break;
    default: break;
  }
});

document.addEventListener("keydown", (ev) => {
  const key = ev.key.toLowerCase();
  if (key === "m") { state.muted = toggleMute(); render(); return; }
  if (key === "v" && state.screen !== "deck") {
    state.prevScreen = state.screen;
    state.screen = "deck";
    render();
    return;
  }
  if (key === "escape") {
    if (state.screen === "deck") { state.screen = state.prevScreen || "map"; render(); }
    else if (state.combat) { state.combat.selected = null; render(); }
    return;
  }
  if (key === "enter" && ["title", "victory", "defeat"].includes(state.screen)) { newRun(); return; }
  if (state.screen === "combat") {
    if (key === "e" || key === "enter" || key === " ") {
      ev.preventDefault();
      endTurn(state);
      if (!checkCombatEnd()) render();
    } else if (/^[1-9]$/.test(key)) {
      tryPlay(Number(key) - 1);
    }
  }
});

// ---- screenshot staging: deterministic, informative frames (?shot=...) ----
function stageShot(name) {
  state.rng = mulberry32(20261213);
  state.map = buildMap(state.rng);
  state.deck = [...STARTER_DECK, "wildfire", "venom-bloom", "false-memory", "moon-tide", "briar-lash", "grudge-keeper"];
  state.relics = ["wax-seal", "iron-bookmark", "star-map"];
  state.gold = 148;
  state.hp = 54; state.maxHp = 72;
  state.ledger = {
    suits: { ember: 17, tide: 5, thorn: 8, star: 3 },
    cards: { "Cinder Cut": 11, "Twin Flames": 6, Nettle: 5 },
    runs: 3, wins: 1, lastSuit: "ember",
  };
  state.log = [
    { text: "👁️ Grudge filed: \"Cinder Cut\" played 11×.", cls: "bad" },
    { text: "📖 The ledger remembers your EMBER — foes open with Ward.", cls: "bad" },
    { text: "🌿 Played Nettle (UNREMEMBERED +25%!)", cls: "good" },
    { text: "🏆 Elite defeated. Relic gained: Iron Bookmark.", cls: "gold" },
  ];
  const markDone = (rows) => {
    for (const n of state.map) if (n.row < rows) { n.done = true; n.visited = true; }
    state.roomsCleared = state.map.filter((n) => n.done).length;
  };
  if (name === "cover" || name === "boss") {
    markDone(name === "boss" ? 5 : 3);
    const node = name === "boss"
      ? state.map.find((n) => n.kind === "boss")
      : state.map.find((n) => n.row === 3);
    state.currentNodeId = node.id;
    node.visited = true;
    startCombat(state, node);
    if (name === "cover") {
      // A second foe makes intents + adaptation read at a glance.
      state.combat.foes[0].hp = Math.round(state.combat.foes[0].maxHp * 0.62);
      state.combat.foes[0].poison = 4;
      state.combat.foes.push({
        ...state.combat.foes[0], uid: "ink-imp-9", id: "ink-imp", name: "Ink Imp",
        shape: "imp", hue: "#7a4a8a", hp: 21, maxHp: 34, block: 10, poison: 0,
        moves: [{ kind: "attack", n: 5, hits: 2 }], moveIdx: 0,
      });
      state.combat.hand = ["cinder-cut", "nettle", "false-memory", "salt-wall", "wildfire"];
      state.combat.energy = 3;
      state.combat.block = 8;
    } else {
      state.combat.foes[0].hp = 121;
      state.combat.hand = ["grudge-keeper", "moon-tide", "briar-lash", "drown-the-ledger", "last-ember"];
      state.combat.energy = 3;
      state.combat.block = 11;
      state.combat.strength = 2;
    }
    state.screen = "combat";
  } else if (name === "map") {
    markDone(2);
    const cur = state.map.find((n) => n.row === 1);
    state.currentNodeId = cur.id;
    state.screen = "map";
  } else if (name === "reward") {
    markDone(3);
    state.reward = { gold: 58, cards: ["drown-the-ledger", "supernova", "world-root", "false-memory"], relic: "torn-page", relicTaken: false };
    state.screen = "reward";
  }
  render();
}

const shot = params.get("shot");
if (shot) stageShot(shot);
else render();
