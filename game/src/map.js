// The road: 15 rooms in 6 rows, branching paths, one boss at the end.
// Rows: 3 fights / 3 mixed / 3 mixed / 2 hard / 3 mixed / 1 boss = 15.
export const NODE_KINDS = {
  fight: { glyph: "⚔️", label: "Fight", color: "#e0653a" },
  elite: { glyph: "💀", label: "Elite", color: "#c44a6a" },
  rest: { glyph: "🔥", label: "Rest", color: "#e0b34a" },
  shop: { glyph: "🪙", label: "Shop", color: "#d8c84a" },
  event: { glyph: "❓", label: "Event", color: "#8a6ac4" },
  treasure: { glyph: "🎁", label: "Treasure", color: "#4fae8d" },
  boss: { glyph: "👁️", label: "THE LEDGER-KEEPER", color: "#ffd98a" },
};

const ROW_SHAPES = [
  ["fight", "fight", "fight"],
  ["fight", "event", "fight"],
  ["elite", "rest", "shop"],
  ["fight", "treasure"],
  ["rest", "elite", "event"],
  ["boss"],
];

export function buildMap(rng) {
  const nodes = [];
  ROW_SHAPES.forEach((row, r) => {
    row.forEach((kind, i) => {
      nodes.push({
        id: `r${r}n${i}`, row: r, col: i, cols: row.length, kind,
        x: (i + 1) / (row.length + 1), y: 1 - r / (ROW_SHAPES.length - 1),
        next: [], done: false, visited: false,
      });
    });
  });
  for (const node of nodes) {
    if (node.row === ROW_SHAPES.length - 1) continue;
    const above = nodes.filter((n) => n.row === node.row + 1);
    const sorted = [...above].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
    node.next.push(sorted[0].id);
    if (sorted[1] && rng() < 0.65) node.next.push(sorted[1].id);
  }
  // Guarantee every room is reachable from below.
  for (const node of nodes) {
    if (node.row === 0) continue;
    const hasParent = nodes.some((n) => n.next.includes(node.id));
    if (!hasParent) {
      const below = nodes.filter((n) => n.row === node.row - 1)
        .sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x))[0];
      below.next.push(node.id);
    }
  }
  return nodes;
}

export function reachableIds(map, currentId) {
  if (!currentId) return map.filter((n) => n.row === 0).map((n) => n.id);
  const cur = map.find((n) => n.id === currentId);
  return cur ? cur.next : [];
}

export function mapSvg(map, currentId, reachable, big) {
  const W = big ? 760 : 176;
  const H = big ? 520 : 300;
  const px = (n) => 34 + n.x * (W - 68);
  const py = (n) => 38 + n.y * (H - 92);
  let out = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of 15 rooms ending at the Ledger-Keeper">`;
  for (const n of map) {
    for (const nid of n.next) {
      const m = map.find((x) => x.id === nid);
      const live = reachable.includes(nid) && (n.id === currentId || !currentId);
      out += `<line x1="${px(n)}" y1="${py(n)}" x2="${px(m)}" y2="${py(m)}" stroke="${live ? "#ffd98a" : "#4a6a66"}" stroke-width="${live ? 3.5 : 2}" stroke-dasharray="${n.done ? "0" : "6 5"}" opacity="${n.done || live ? 1 : 0.55}"/>`;
    }
  }
  for (const n of map) {
    const k = NODE_KINDS[n.kind];
    const isCur = n.id === currentId;
    const isReach = reachable.includes(n.id);
    const r = n.kind === "boss" ? (big ? 34 : 21) : big ? 25 : 15;
    out += `<g class="${big && isReach ? "node" : ""}" ${big && isReach ? `data-node="${n.id}"` : ""}>`;
    if (isCur) out += `<circle cx="${px(n)}" cy="${py(n)}" r="${r + 7}" fill="none" stroke="#ffd98a" stroke-width="3"><animate attributeName="r" values="${r + 4};${r + 10};${r + 4}" dur="1.6s" repeatCount="indefinite"/></circle>`;
    out += `<circle class="ring" cx="${px(n)}" cy="${py(n)}" r="${r}" fill="${n.done ? "#2c4a44" : "#12282b"}" stroke="${isReach ? "#ffd98a" : k.color}" stroke-width="${isReach ? 3.5 : 2.2}"/>`;
    out += `<text x="${px(n)}" y="${py(n) + r * 0.36}" text-anchor="middle" font-size="${r * 1.05}">${n.done ? "✓" : k.glyph}</text>`;
    if (big) out += `<text x="${px(n)}" y="${py(n) + r + 17}" text-anchor="middle" font-size="13.5" fill="${isReach ? "#ffe9b0" : "#bcd8ce"}" font-family="Georgia,serif" font-weight="${isReach ? "bold" : "normal"}">${k.label}</text>`;
    out += `</g>`;
  }
  out += `</svg>`;
  return out;
}
