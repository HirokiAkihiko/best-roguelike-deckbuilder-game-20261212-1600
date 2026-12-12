// Non-combat screens: title, the road map, rewards, rest, shop, events, end.
import { CARD_BY_ID } from "./cards.js";
import { RELIC_BY_ID } from "./enemies.js";
import { mapSvg, reachableIds, NODE_KINDS } from "./map.js";
import { cardHtml, ledgerPanel, esc } from "./render.js";
import { rememberedSuit, mostPlayedCard } from "./ledger.js";
import { SUITS } from "./cards.js";

export function titleScreen(state) {
  const remembered = rememberedSuit(state.ledger, state.relics);
  const grudge = mostPlayedCard(state.ledger);
  return `<div class="screen">
    <div style="font-size:64px;line-height:1">📖👁️🃏</div>
    <h1>The Deck That Remembers You</h1>
    <p class="sub">A roguelike deckbuilder where <b>the dungeon keeps notes</b>. Every card you play is written
    into the Grudge Ledger — by suit, by name, <b>across runs</b>. Play Ember too often and every foe opens
    warded against Ember… while your neglected suits strike as <b>Unremembered (+25%)</b>.
    Pivot, plant false memories, or drown the page. Fifteen rooms. One Ledger-Keeper at the end of the road.</p>
    <div class="statgrid">
      <div class="statbox"><div class="n">36</div><div class="l">Cards · 4 suits</div></div>
      <div class="statbox"><div class="n">12</div><div class="l">Relics</div></div>
      <div class="statbox"><div class="n">9</div><div class="l">Foes with intents</div></div>
      <div class="statbox"><div class="n">15</div><div class="l">Rooms to the boss</div></div>
      <div class="statbox"><div class="n">${state.ledger.runs}</div><div class="l">Runs remembered</div></div>
    </div>
    ${remembered ? `<p class="sub">👁️ The ledger already remembers your <b>${SUITS[remembered].name}</b>${grudge ? ` — and your <b>"${esc(grudge.name)}"</b> (×${grudge.count})` : ""}. They are waiting.</p>` : ""}
    <button class="bigbtn" data-act="start">▶ Begin the run (Enter)</button>
    <p class="sub" style="font-size:14px">Mouse: click a card, then a foe · Keys 1–9 play cards · E / Enter ends turn · V deck · M mute</p>
  </div>`;
}

export function mapScreen(state) {
  const reach = reachableIds(state.map, state.currentNodeId);
  const done = state.map.filter((n) => n.done).length;
  return `<div class="stage">
    ${ledgerPanel(state)}
    <div class="field" style="padding:12px 18px">
      <h2 style="margin:0;text-align:center;color:#ffd98a;font-size:27px">🗺️ Choose the next room — ${done}/15 cleared</h2>
      <p style="text-align:center;margin:4px 0 0;color:#d8ecd9;font-size:15px">Glowing rooms are reachable. The road ends at <b>👁️ THE LEDGER-KEEPER</b> — beat him to finish the run.</p>
      <div class="mapbig">${mapSvg(state.map, state.currentNodeId, reach, true)}</div>
    </div>
  </div>`;
}

export function rewardScreen(state) {
  const r = state.reward;
  const cards = r.cards.map((id, i) => cardHtml(state, id, { attrs: `data-reward="${i}"` })).join("");
  const relic = r.relic
    ? `<div class="choicebox" data-act="take-relic"><div class="icon">${RELIC_BY_ID[r.relic].glyph}</div>
       <h4>${esc(RELIC_BY_ID[r.relic].name)}</h4><p>${esc(RELIC_BY_ID[r.relic].text)}</p>
       <p style="margin-top:8px;color:#ffd98a;font-weight:bold">Click to take the relic</p></div>`
    : "";
  return `<div class="screen">
    <h2>🏆 Victory! +${r.gold} 🪙 gold</h2>
    <p class="sub">Add <b>one card</b> to your deck — remember, the ledger is watching which suit you feed.</p>
    <div class="choices">${cards}${relic}</div>
    <button class="ghost" data-act="skip-reward">Skip the card (keep the deck lean)</button>
  </div>`;
}

export function restScreen(state) {
  const heal = Math.round(state.maxHp * 0.35);
  return `<div class="screen">
    <h2>🔥 A quiet fire, off the record</h2>
    <p class="sub">For one room, nothing is written down. Choose:</p>
    <div class="choices">
      <div class="choicebox" data-act="rest-heal"><div class="icon">❤️</div><h4>Rest</h4>
        <p>Heal <b>${heal} HP</b> (${state.hp}/${state.maxHp} → ${Math.min(state.maxHp, state.hp + heal)}).${state.relics.includes("keepers-key") ? "<br>🗝️ Keeper's Key: +6 max HP too." : ""}</p></div>
      <div class="choicebox" data-act="rest-forge"><div class="icon">⚒️</div><h4>Forge a grudge</h4>
        <p>Remove <b>one card</b> from your deck forever. A leaner deck is a harder book to read.</p></div>
      <div class="choicebox" data-act="rest-study"><div class="icon">📚</div><h4>Study the ledger</h4>
        <p>Gain <b>45 gold</b> and heal 8 HP by learning what they wrote about you.</p></div>
    </div>
  </div>`;
}

export function shopScreen(state) {
  const items = state.shop.cards.map((item, i) => {
    const card = CARD_BY_ID[item.id];
    return `<div class="shopitem">${cardHtml(state, item.id, { attrs: item.sold ? "" : `data-shop="${i}"` })}
      <div class="price">${item.sold ? "SOLD" : `🪙 ${item.price} gold`}</div></div>`;
  }).join("");
  const relic = state.shop.relic && !state.shop.relicSold
    ? `<div class="choicebox" data-act="buy-relic" style="width:210px"><div class="icon">${RELIC_BY_ID[state.shop.relic].glyph}</div>
       <h4>${esc(RELIC_BY_ID[state.shop.relic].name)}</h4><p>${esc(RELIC_BY_ID[state.shop.relic].text)}</p>
       <p style="margin-top:8px;color:#ffd98a;font-weight:bold">🪙 ${state.shop.relicPrice} gold</p></div>`
    : "";
  return `<div class="screen">
    <h2>🪙 The Margin Trader</h2>
    <p class="sub">"I sell what the ledger forgot." You carry <b>${state.gold} gold</b>. Click a card to buy it into your deck.</p>
    <div class="shoprow">${items}${relic}</div>
    <div style="display:flex;gap:12px">
      <button class="ghost" data-act="shop-remove" ${state.gold < 60 ? "disabled" : ""}>✂️ Remove a card — 60 gold</button>
      <button data-act="leave">Leave the shop →</button>
    </div>
  </div>`;
}

export const EVENTS = [
  {
    id: "torn-page-event", icon: "📄", title: "A page, torn out",
    text: "Someone ripped their own page from the ledger and left it here. The ink still moves.",
    choices: [
      { label: "Read it aloud", detail: "Gain a random relic. The ledger learns your voice: +4 to your top suit.", fx: "relic-grudge" },
      { label: "Burn it", detail: "Heal 12 HP. Nothing learned, nothing owed.", fx: "heal12" },
      { label: "Pocket it", detail: "Gain 70 gold.", fx: "gold70" },
    ],
  },
  {
    id: "mirror-duelist", icon: "🪞", title: "The mirror duelist",
    text: "Your reflection shuffles a deck identical to yours — and it has read every note about you.",
    choices: [
      { label: "Duel your habits", detail: "Lose 10 HP, gain 2 random cards. Pain is a teacher.", fx: "duel" },
      { label: "Bow and pass", detail: "Gain 35 gold for good manners.", fx: "gold35" },
    ],
  },
  {
    id: "forgotten-shrine", icon: "🕯️", title: "Shrine of the Unremembered",
    text: "Candles for every suit nobody plays. The shrine rewards neglect.",
    choices: [
      { label: "Pray to your least-played suit", detail: "Gain 2 cards of that suit and 20 gold.", fx: "shrine" },
      { label: "Take the offerings", detail: "Gain 55 gold. The candles gutter.", fx: "gold55" },
    ],
  },
];

export function eventScreen(state) {
  const ev = state.event;
  const choices = ev.choices.map((ch, i) => `<div class="choicebox" data-event="${i}">
    <h4>${esc(ch.label)}</h4><p>${esc(ch.detail)}</p></div>`).join("");
  return `<div class="screen">
    <div style="font-size:58px;line-height:1">${ev.icon}</div>
    <h2>${esc(ev.title)}</h2>
    <p class="sub">${esc(ev.text)}</p>
    <div class="choices">${choices}</div>
  </div>`;
}

export function treasureScreen(state) {
  const relic = state.treasureRelic;
  return `<div class="screen">
    <div style="font-size:64px;line-height:1">🎁</div>
    <h2>A cache the ledger missed</h2>
    <p class="sub">+<b>${state.treasureGold} gold</b>${relic ? ` and a relic:` : "."}</p>
    ${relic ? `<div class="choicebox" data-act="take-treasure"><div class="icon">${RELIC_BY_ID[relic].glyph}</div>
      <h4>${esc(RELIC_BY_ID[relic].name)}</h4><p>${esc(RELIC_BY_ID[relic].text)}</p>
      <p style="margin-top:8px;color:#ffd98a;font-weight:bold">Click to take it</p></div>`
      : `<button class="bigbtn" data-act="leave">Take the gold →</button>`}
  </div>`;
}

export function removeScreen(state) {
  const cards = state.deck.map((id, i) => cardHtml(state, id, { attrs: `data-remove="${i}"` })).join("");
  return `<div class="screen">
    <h2>✂️ Remove one card from your deck</h2>
    <p class="sub">It is gone for the rest of the run. The ledger keeps its notes regardless.</p>
    <div class="deckgrid">${cards}</div>
    <button class="ghost" data-act="cancel-remove">Cancel</button>
  </div>`;
}

export function deckScreen(state) {
  const counts = {};
  for (const id of state.deck) counts[id] = (counts[id] || 0) + 1;
  const cards = Object.entries(counts).map(([id, n]) =>
    cardHtml(state, id, { attrs: `title="${esc(CARD_BY_ID[id].name)} ×${n}"` })).join("");
  return `<div class="screen">
    <h2>🃏 Your deck — ${state.deck.length} cards</h2>
    <div class="deckgrid">${cards}</div>
    <button class="bigbtn" data-act="close-deck">Back (Esc)</button>
  </div>`;
}

export function endScreen(state) {
  const won = state.screen === "victory";
  const remembered = rememberedSuit(state.ledger, state.relics);
  const grudge = mostPlayedCard(state.ledger);
  return `<div class="screen">
    <div style="font-size:70px;line-height:1">${won ? "👑📖✨" : "💀📖"}</div>
    <h1>${won ? "The ledger closes — you win!" : "Written off."}</h1>
    <p class="sub">${won
      ? "The Ledger-Keeper stamps your page <b>UNREADABLE</b> and lets you go. But the book keeps your habits for the next run…"
      : "The Keeper files your page under <b>predictable</b>. The ledger keeps your habits for the next run — pivot earlier."}</p>
    <div class="statgrid">
      <div class="statbox"><div class="n">${state.roomsCleared}/15</div><div class="l">Rooms cleared</div></div>
      <div class="statbox"><div class="n">${state.deck.length}</div><div class="l">Cards in deck</div></div>
      <div class="statbox"><div class="n">${state.relics.length}</div><div class="l">Relics held</div></div>
      <div class="statbox"><div class="n">${state.gold}</div><div class="l">Gold carried</div></div>
      <div class="statbox"><div class="n">${remembered ? SUITS[remembered].glyph : "—"}</div><div class="l">${remembered ? `Remembered: ${SUITS[remembered].name}` : "Nothing remembered"}</div></div>
      <div class="statbox"><div class="n">${grudge ? `×${grudge.count}` : "—"}</div><div class="l">${grudge ? esc(grudge.name) : "No grudge"}</div></div>
    </div>
    <button class="bigbtn" data-act="start">▶ New run — they remember (Enter)</button>
  </div>`;
}

export function nodeLabel(kind) {
  return NODE_KINDS[kind] ? NODE_KINDS[kind].label : kind;
}
