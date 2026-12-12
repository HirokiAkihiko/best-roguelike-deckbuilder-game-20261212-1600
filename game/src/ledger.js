// THE GRUDGE LEDGER — the persistent mechanic.
// Every card you play is written down, by suit and by name, across the whole
// run AND across runs (localStorage). Once a suit crosses the learning
// threshold, every foe opens the fight adapted to it: Ward against that
// suit, and a grudge against your single most-played card. Suits the ledger
// has NOT learned hit harder ("Unremembered"). Pivot your deck, plant false
// memories, or drown the page — or be read like a book.
const KEY = "deck-that-remembers-ledger-v1";

export function freshLedger() {
  return { suits: { ember: 0, tide: 0, thorn: 0, star: 0 }, cards: {}, runs: 0, wins: 0, lastSuit: null };
}

export function loadLedger() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshLedger();
    const parsed = JSON.parse(raw);
    return { ...freshLedger(), ...parsed, suits: { ...freshLedger().suits, ...(parsed.suits || {}) } };
  } catch {
    return freshLedger();
  }
}

export function saveLedger(ledger) {
  try { localStorage.setItem(KEY, JSON.stringify(ledger)); } catch { /* private mode */ }
}

export function recordPlay(ledger, card) {
  ledger.suits[card.suit] = (ledger.suits[card.suit] || 0) + 1;
  ledger.cards[card.name] = (ledger.cards[card.name] || 0) + 1;
  ledger.lastSuit = card.suit;
  saveLedger(ledger);
}

export function learnThreshold(relics) {
  return relics.includes("torn-page") ? 8 : 6;
}

// The suit foes have adapted to, or null while the ledger is still learning.
// False Ink flips adaptation to your least-played suit.
export function rememberedSuit(ledger, relics) {
  const entries = Object.entries(ledger.suits);
  const top = entries.reduce((a, b) => (b[1] > a[1] ? b : a));
  if (top[1] < learnThreshold(relics)) return null;
  if (relics.includes("false-ink")) {
    return entries.reduce((a, b) => (b[1] < a[1] ? b : a))[0];
  }
  return top[0];
}

export function mostPlayedCard(ledger) {
  const entries = Object.entries(ledger.cards);
  if (!entries.length) return null;
  const [name, count] = entries.reduce((a, b) => (b[1] > a[1] ? b : a));
  return count >= 4 ? { name, count } : null;
}

export function learnedSuitCount(ledger, relics) {
  const t = learnThreshold(relics);
  return Object.values(ledger.suits).filter((n) => n >= t).length;
}

// Damage multiplier a card's suit gets against an adapted foe.
export function suitMultiplier(cardSuit, remembered) {
  if (!remembered) return 1;
  return cardSuit === remembered ? 0.7 : 1.25;
}

export function forgetSuit(ledger, suit) {
  if (suit) ledger.suits[suit] = 0;
  saveLedger(ledger);
}

export function plantFalseMemory(ledger, relics) {
  // Inflate the least-played suit so it becomes the "remembered" one.
  const entries = Object.entries(ledger.suits);
  const least = entries.reduce((a, b) => (b[1] < a[1] ? b : a))[0];
  const top = Math.max(...Object.values(ledger.suits));
  ledger.suits[least] = Math.max(top + 2, learnThreshold(relics) + 2);
  saveLedger(ledger);
  return least;
}
