// Deck, Blackjack scoring, and 7-card Texas Hold'em hand evaluator

export const SUITS = ['♠', '♥', '♦', '♣'];
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

export function createDeck() {
  const deck = [];
  for (let s = 0; s < 4; s++) {
    for (let r = 0; r < 13; r++) {
      deck.push({ r, s, rank: RANKS[r], suit: SUITS[s], red: s === 1 || s === 2 });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// --- Blackjack ---
export function bjScore(cards) {
  let total = 0, aces = 0;
  for (const c of cards) {
    if (c.r === 12) { aces++; total += 11; }
    else if (c.r >= 8) total += 10;
    else total += c.r + 2;
  }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return total;
}

// --- Texas Hold'em 5-to-7 card evaluator ---
const HAND_NAMES = [
  '高牌', '一对', '两对', '三条', '顺子', '同花', '葫芦', '四条', '同花顺', '皇家同花顺'
];

function eval5(cards) {
  const ranks = cards.map(c => c.r).sort((a, b) => b - a);
  const flush = cards.every(c => c.s === cards[0].s);
  const counts = {};
  for (const r of ranks) counts[r] = (counts[r] || 0) + 1;
  const groups = Object.entries(counts)
    .map(([r, c]) => ({ r: +r, c }))
    .sort((a, b) => b.c - a.c || b.r - a.r);

  // Straight check
  let straight = false, straightHigh = 0;
  const uniq = [...new Set(ranks)];
  if (uniq.length === 5) {
    if (uniq[0] - uniq[4] === 4) { straight = true; straightHigh = uniq[0]; }
    else if (uniq[0] === 12 && uniq[1] === 3 && uniq[4] === 0) { straight = true; straightHigh = 3; } // A-2-3-4-5
  }

  let cat = 0, tie = [];
  if (straight && flush) {
    cat = straightHigh === 12 ? 9 : 8;
    tie = [straightHigh];
  } else if (groups[0].c === 4) {
    cat = 7; tie = [groups[0].r, groups[1].r];
  } else if (groups[0].c === 3 && groups[1].c === 2) {
    cat = 6; tie = [groups[0].r, groups[1].r];
  } else if (flush) {
    cat = 5; tie = ranks;
  } else if (straight) {
    cat = 4; tie = [straightHigh];
  } else if (groups[0].c === 3) {
    cat = 3; tie = [groups[0].r, groups[1].r, groups[2].r];
  } else if (groups[0].c === 2 && groups[1].c === 2) {
    cat = 2; tie = [groups[0].r, groups[1].r, groups[2].r];
  } else if (groups[0].c === 2) {
    cat = 1; tie = [groups[0].r, groups[1].r, groups[2].r, groups[3].r];
  } else {
    cat = 0; tie = ranks;
  }
  let score = cat;
  for (let i = 0; i < 5; i++) score = score * 15 + (tie[i] ?? 0);
  return { cat, name: HAND_NAMES[cat], score };
}

export function evalHoldem(cards) {
  if (cards.length < 5) {
    // Preflop heuristic for AI
    const [a, b] = cards;
    const pair = a.r === b.r;
    const suited = a.s === b.s;
    const hi = Math.max(a.r, b.r), lo = Math.min(a.r, b.r);
    const gap = hi - lo;
    let str = (hi + lo) / 24;
    if (pair) str = 0.55 + (hi / 12) * 0.45;
    else {
      if (suited) str += 0.08;
      if (gap <= 2) str += 0.06;
      if (hi >= 10 && lo >= 8) str += 0.14;
    }
    return { cat: pair ? 1 : 0, name: pair ? '口袋对' : '起手牌', score: 0, strength: Math.min(1, str) };
  }
  let best = null;
  const n = cards.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      for (let k = j + 1; k < n; k++)
        for (let l = k + 1; l < n; l++)
          for (let m = l + 1; m < n; m++) {
            const res = eval5([cards[i], cards[j], cards[k], cards[l], cards[m]]);
            if (!best || res.score > best.score) best = res;
          }
  best.strength = Math.min(1, 0.15 + best.cat * 0.14 + (best.cat === 0 ? 0.08 : 0));
  return best;
}
