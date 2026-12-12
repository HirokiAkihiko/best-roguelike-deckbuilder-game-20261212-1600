// Rendering: DOM cards, SVG foes drawn from recipes, ledger + map rails.
import { CARD_BY_ID, SUITS } from "./cards.js";
import { RELIC_BY_ID } from "./enemies.js";
import { mapSvg, reachableIds } from "./map.js";
import { intentOf, cardCost } from "./combat.js";
import { rememberedSuit, mostPlayedCard, learnThreshold } from "./ledger.js";

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

// One SVG recipe per foe kind: silhouette, eyes, signature prop.
export function foeSvg(foe, size = 150) {
  const h = foe.hue;
  const dark = "#10181c";
  const eye = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd98a"/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="${dark}"/>`;
  const bodies = {
    imp: `<path d="M50 118 Q28 70 44 40 L34 14 L58 32 Q75 22 92 32 L116 14 L106 40 Q122 70 100 118 Z" fill="${h}"/>
      <path d="M44 118 L38 140 L58 140 L62 118 M88 118 L92 140 L112 140 L106 118" fill="${h}"/>${eye(62, 58)}${eye(88, 58)}
      <path d="M60 82 Q75 94 90 82" stroke="${dark}" stroke-width="4" fill="none"/><path d="M118 96 L140 70" stroke="#f3e5c3" stroke-width="5"/><circle cx="142" cy="66" r="7" fill="#2b1c08"/>`,
    moth: `<ellipse cx="38" cy="66" rx="34" ry="48" fill="${h}" opacity=".75" transform="rotate(-24 38 66)"/>
      <ellipse cx="112" cy="66" rx="34" ry="48" fill="${h}" opacity=".75" transform="rotate(24 112 66)"/>
      <ellipse cx="75" cy="82" rx="24" ry="52" fill="${h}"/><circle cx="75" cy="34" r="19" fill="${h}"/>
      <path d="M64 20 Q48 2 34 6 M86 20 Q102 2 116 6" stroke="${h}" stroke-width="5" fill="none"/>${eye(68, 34, 6)}${eye(82, 34, 6)}
      <rect x="58" y="86" width="34" height="26" rx="3" fill="#f3e5c3"/><path d="M64 94 H86 M64 101 H86" stroke="#8a6530" stroke-width="2.5"/>`,
    golem: `<rect x="34" y="46" width="82" height="76" rx="14" fill="${h}"/><rect x="50" y="14" width="50" height="38" rx="9" fill="${h}"/>
      <rect x="12" y="54" width="24" height="62" rx="11" fill="${h}"/><rect x="114" y="54" width="24" height="62" rx="11" fill="${h}"/>
      <rect x="44" y="122" width="24" height="24" rx="6" fill="${h}"/><rect x="82" y="122" width="24" height="24" rx="6" fill="${h}"/>
      ${eye(64, 32, 6)}${eye(86, 32, 6)}<circle cx="75" cy="82" r="15" fill="#ffd98a"/><text x="75" y="89" text-anchor="middle" font-size="17" font-weight="bold" fill="#5d4216">¢</text>`,
    witch: `<path d="M75 8 L104 52 L46 52 Z" fill="#2c4a1e"/><ellipse cx="75" cy="54" rx="42" ry="9" fill="#2c4a1e"/>
      <circle cx="75" cy="72" r="21" fill="#c9b18a"/><path d="M48 146 Q52 92 75 90 Q98 92 102 146 Z" fill="${h}"/>
      ${eye(67, 70, 4.5)}${eye(83, 70, 4.5)}<path d="M104 146 L128 74" stroke="#5d4028" stroke-width="6"/><circle cx="130" cy="68" r="11" fill="#8fce62"/>
      <path d="M30 120 Q18 96 34 84 M120 126 Q134 104 120 90" stroke="#40602c" stroke-width="6" fill="none"/>`,
    knight: `<path d="M48 146 L54 66 Q75 50 96 66 L102 146 Z" fill="${h}"/><path d="M52 58 Q75 16 98 58 L92 66 L58 66 Z" fill="#9ab8c9"/>
      <rect x="58" y="52" width="34" height="7" fill="${dark}"/>${eye(66, 55, 3.5)}${eye(84, 55, 3.5)}
      <path d="M75 14 Q96 4 104 22 Q88 24 78 34" fill="#4a90b8"/>
      <path d="M112 60 L128 128 L104 128 L100 66 Z" fill="#7ab8e0"/><path d="M24 140 L40 62" stroke="#d6efff" stroke-width="6"/><path d="M32 84 L48 78" stroke="#d8a94e" stroke-width="5"/>`,
    oracle: `<path d="M40 146 Q44 66 75 34 Q106 66 110 146 Z" fill="${h}"/><circle cx="75" cy="58" r="24" fill="#e8dcc8"/>
      <circle cx="75" cy="58" r="13" fill="none" stroke="#5a428a" stroke-width="4"/>${eye(75, 58, 7)}
      <path d="M34 40 Q75 8 116 40" stroke="#ffd98a" stroke-width="4" fill="none"/>
      <circle cx="40" cy="34" r="5" fill="#ffd98a"/><circle cx="75" cy="20" r="6" fill="#ffd98a"/><circle cx="110" cy="34" r="5" fill="#ffd98a"/>
      <path d="M52 118 Q75 106 98 118" stroke="#ffd98a" stroke-width="4" fill="none"/>`,
    warden: `<path d="M42 146 L50 62 Q75 44 100 62 L108 146 Z" fill="${h}"/><circle cx="75" cy="42" r="23" fill="#3a2410"/>
      <path d="M52 34 Q40 8 58 4 Q56 20 66 28 M98 34 Q110 8 92 4 Q94 20 84 28 M75 22 Q75 0 88 2 Q80 14 84 24" fill="#e0653a"/>
      ${eye(66, 42, 5)}${eye(84, 42, 5)}<path d="M62 58 Q75 66 88 58" stroke="#ffd98a" stroke-width="4" fill="none"/>
      <circle cx="75" cy="96" r="17" fill="#ffd98a"/><circle cx="75" cy="96" r="9" fill="#e0653a"/>
      <path d="M118 146 L126 58" stroke="#5d4028" stroke-width="7"/><circle cx="127" cy="50" r="13" fill="#e0653a"/>`,
    archivist: `<rect x="30" y="30" width="90" height="116" rx="8" fill="${h}"/><rect x="40" y="40" width="70" height="96" rx="5" fill="#f3e5c3"/>
      <path d="M48 58 H102 M48 72 H102 M48 86 H88" stroke="#8a6530" stroke-width="3.5"/>
      ${eye(62, 112, 6)}${eye(88, 112, 6)}<path d="M120 60 L142 40 M120 96 L144 96" stroke="${h}" stroke-width="9" stroke-linecap="round"/>
      <circle cx="146" cy="36" r="8" fill="#f3e5c3"/><path d="M22 70 L4 52" stroke="${h}" stroke-width="9" stroke-linecap="round"/>`,
    keeper: `<path d="M28 148 Q34 52 75 26 Q116 52 122 148 Z" fill="#241708"/>
      <path d="M40 148 Q46 66 75 44 Q104 66 110 148 Z" fill="${h}"/>
      <circle cx="75" cy="74" r="27" fill="#f3e5c3"/><circle cx="75" cy="74" r="16" fill="none" stroke="#8a3b1e" stroke-width="5"/>${eye(75, 74, 9)}
      <path d="M75 8 L86 30 L75 40 L64 30 Z" fill="#ffd98a"/>
      <rect x="46" y="112" width="58" height="34" rx="4" fill="#571f16"/><path d="M54 122 H96 M54 132 H96" stroke="#ffd98a" stroke-width="3"/>
      <path d="M24 96 Q6 76 18 54 M126 96 Q144 76 132 54" stroke="${h}" stroke-width="10" fill="none" stroke-linecap="round"/>`,
  };
  const body = bodies[foe.shape] || bodies.imp;
  return `<svg width="${size}" height="${size}" viewBox="0 0 150 150" role="img" aria-label="${esc(foe.name)}">${body}</svg>`;
}

export function cardHtml(state, cardId, opts = {}) {
  const card = CARD_BY_ID[cardId];
  const c = state.combat;
  const cost = c ? cardCost(state, card) : card.cost;
  const remembered = c ? c.remembered : rememberedSuit(state.ledger, state.relics);
  let tag = "";
  if (remembered && card.fx.dmg) {
    tag = card.suit === remembered
      ? `<span class="tag remembered">REMEMBERED -30%</span>`
      : `<span class="tag unremembered">UNREMEMBERED +25%</span>`;
  }
  const unplayable = c && cost > c.energy && opts.inHand;
  return `<div class="card suit-${card.suit} ${opts.selected ? "selected" : ""} ${unplayable ? "unplayable" : ""}"
    ${opts.handIdx !== undefined ? `data-hand="${opts.handIdx}"` : ""} ${opts.attrs || ""} title="${esc(card.name)} — ${esc(card.text)}">
    <div class="cost">${cost}</div>${tag}
    <div class="cname">${esc(card.name)}</div>
    <div class="art">${card.glyph}</div>
    <div class="ctype">${SUITS[card.suit].glyph} ${SUITS[card.suit].name} · ${card.type}</div>
    <div class="ctext">${esc(card.text)}</div>
    ${opts.key ? `<div class="key">${opts.key}</div>` : ""}
  </div>`;
}

export function topBar(state) {
  const hpPct = Math.max(0, Math.round((state.hp / state.maxHp) * 100));
  return `<div class="topbar">
    <div class="title">📖 The Deck That Remembers You<small>36 cards · 12 relics · 9 foes · 15 rooms · one grudge ledger</small></div>
    <div class="pill">❤️ <b>${state.hp}/${state.maxHp}</b></div>
    <div class="hpbar"><div style="width:${hpPct}%"></div></div>
    <div class="pill">🪙 <b>${state.gold}</b> gold</div>
    <div class="pill">🃏 Deck <b>${state.deck.length}</b></div>
    <div class="pill">🏃 Run <b>#${state.ledger.runs + 1}</b>${state.ledger.wins ? ` · 👑 ${state.ledger.wins} wins` : ""}</div>
    <div class="spacer"></div>
    <button class="ghost" data-act="deck">View deck (V)</button>
    <button class="ghost" data-act="mute">${state.muted ? "🔇 Muted" : "🔊 Sound"} (M)</button>
  </div>`;
}

export function ledgerPanel(state) {
  const remembered = state.combat ? state.combat.remembered : rememberedSuit(state.ledger, state.relics);
  const grudge = mostPlayedCard(state.ledger);
  const threshold = learnThreshold(state.relics);
  const max = Math.max(threshold, ...Object.values(state.ledger.suits));
  const rows = Object.entries(SUITS).map(([id, s]) => {
    const n = state.ledger.suits[id] || 0;
    const hot = remembered === id;
    return `<div class="suitrow ${hot ? "hot" : ""}"><span>${s.glyph} ${s.name}</span>
      <div class="bar"><div style="width:${Math.round((n / max) * 100)}%;background:${s.color}"></div></div>
      <span>${n}${hot ? " 👁️" : ""}</span></div>`;
  }).join("");
  const relics = state.relics.length
    ? state.relics.map((id) => `<span class="relic" title="${esc(RELIC_BY_ID[id].text)}">${RELIC_BY_ID[id].glyph} ${esc(RELIC_BY_ID[id].name)}</span>`).join("")
    : `<span class="relic">No relics yet — elites & treasure carry them</span>`;
  const log = state.log.slice(0, 9).map((l) => `<div class="${l.cls || ""}">${esc(l.text)}</div>`).join("");
  return `<div class="panel ledger">
    <h3>📖 The Grudge Ledger</h3>
    <div class="grudge">${remembered
      ? `Foes have <b>adapted to your ${SUITS[remembered].name}</b> (−30%). Every other suit is <b>Unremembered (+25%)</b>.`
      : `Still learning you… a suit played <b>${threshold}×</b> becomes <b>Remembered</b> and foes adapt to it.`}
      ${grudge ? `<br>👁️ Grudge: <b>"${esc(grudge.name)}"</b> ×${grudge.count}` : ""}</div>
    ${rows}
    <h3 style="margin-top:4px">Relics (${state.relics.length}/12)</h3>
    <div class="relicrow">${relics}</div>
    <h3 style="margin-top:4px">Chronicle</h3>
    <div class="log">${log || "<div>The page is blank. For now.</div>"}</div>
  </div>`;
}

export function mapRail(state) {
  const reach = reachableIds(state.map, state.currentNodeId);
  const done = state.map.filter((n) => n.done).length;
  return `<div class="panel maprail">
    <h3>🗺️ The Road · ${done}/15 rooms</h3>
    ${mapSvg(state.map, state.currentNodeId, state.screen === "map" ? reach : [], false)}
    <div class="maplegend">⚔️ fight · 💀 elite · 🔥 rest<br>🪙 shop · ❓ event · 🎁 treasure<br>👁️ the Ledger-Keeper ends the run</div>
  </div>`;
}

function foeBadges(foe) {
  const b = [];
  if (foe.block > 0) b.push(`<span class="badge block">🛡️ ${foe.block} Block</span>`);
  if (foe.adaptedTo) b.push(`<span class="badge ward">👁️ Ward vs ${SUITS[foe.adaptedTo].name}</span>`);
  if (foe.poison > 0) b.push(`<span class="badge poison">☠️ ${foe.poison} Poison</span>`);
  if (foe.weak > 0) b.push(`<span class="badge weak">Weak ${foe.weak}</span>`);
  if (foe.vuln > 0) b.push(`<span class="badge vuln">Vulnerable ${foe.vuln}</span>`);
  if (foe.strength > 0) b.push(`<span class="badge str">💪 +${foe.strength} Str</span>`);
  return b.join("");
}

export function combatScreen(state) {
  const c = state.combat;
  const selectedCard = c.selected !== null ? CARD_BY_ID[c.hand[c.selected]] : null;
  const targeting = Boolean(selectedCard);
  const foes = c.foes.filter((f) => f.hp > 0).map((foe) => {
    const intent = intentOf(foe);
    const hpPct = Math.max(0, Math.round((foe.hp / foe.maxHp) * 100));
    const floats = state.floats.filter((f) => f.target === foe.uid)
      .map((f) => `<div class="floatnum ${f.cls}" style="left:${38 + Math.random() * 24}%;top:34%">${esc(f.text)}</div>`).join("");
    return `<div class="foe ${targeting ? "targetable" : ""}" data-foe="${foe.uid}">
      <div class="intent ${intent.cls}">${esc(intent.label)}</div>
      <div class="figure">${foeSvg(foe, foe.id === "ledger-keeper" ? 178 : 148)}</div>
      <div class="name">${esc(foe.name)}</div>
      <div class="hpbar foe-hp"><div style="width:${hpPct}%"></div><span>❤️ ${foe.hp}/${foe.maxHp}</span></div>
      <div class="badges">${foeBadges(foe)}</div>
      <div class="adapt">${foe.adaptedTo ? `Remembers your ${SUITS[foe.adaptedTo].name} — pivot suits!` : ""}</div>
      ${floats}
    </div>`;
  }).join("");
  const heroFloats = state.floats.filter((f) => f.target === "hero")
    .map((f) => `<div class="floatnum ${f.cls}" style="left:44%;top:30%">${esc(f.text)}</div>`).join("");
  const heroBadges = [
    c.block > 0 ? `<span class="badge block">🛡️ ${c.block} Block</span>` : "",
    c.strength > 0 ? `<span class="badge str">💪 +${c.strength} Str</span>` : "",
    c.thorns > 0 ? `<span class="badge poison">🌵 Thorns ${c.thorns}</span>` : "",
    state.heroPoison > 0 ? `<span class="badge poison">☠️ Poison ${state.heroPoison}</span>` : "",
    state.heroWeak > 0 ? `<span class="badge weak">Weak</span>` : "",
    state.heroVuln > 0 ? `<span class="badge vuln">Vulnerable</span>` : "",
  ].join("");
  const banner = targeting
    ? `<div class="banner">🎯 ${esc(selectedCard.name)} — click a foe (Esc to cancel)</div>`
    : `<div class="banner">⚔️ Turn ${c.turn} · ${esc(c.node.kind === "boss" ? "THE LEDGER-KEEPER" : c.node.kind === "elite" ? "Elite fight" : "Fight")} · room ${c.node.row + 1} of the road</div>`;
  const hand = c.hand.map((id, i) => cardHtml(state, id, {
    inHand: true, handIdx: i, selected: c.selected === i, key: String(i + 1),
  })).join("");
  return `<div class="stage">
    ${ledgerPanel(state)}
    <div class="field"><div class="floor"></div>${banner}
      <div class="combatants">
        <div class="hero" style="position:relative">
          <div class="figure">🧙</div>
          <div class="name">You, the Unwritten</div>
          <div class="badges">${heroBadges}</div>
          ${heroFloats}
        </div>
        <div class="foes">${foes}</div>
      </div>
    </div>
    ${mapRail(state)}
  </div>
  <div class="handbar">
    <div class="energy"><div class="big">${c.energy}/3</div><div class="lbl">⚡ Energy</div></div>
    <div class="pile"><div class="stack">🃏 ${c.drawPile.length}</div>Draw pile</div>
    <div class="hand">${hand || `<div style="align-self:center;font-size:17px;color:#bcd8ce">Hand empty — end the turn.</div>`}</div>
    <div class="pile"><div class="stack">♻️ ${c.discardPile.length}</div>Discard</div>
    <div class="endturn"><button data-act="end">End Turn ⏎</button>
      <div class="hint">Click card → click foe<br>Keys 1–9 play · E ends turn</div></div>
  </div>`;
}
