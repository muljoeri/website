// Het "geheugen" van de app: leert van eerdere bestellingen.
// - Hoe vaak koop je een product (gemiddelde tijd tussen aankopen)?
// - Hoeveel koop je meestal?
// - Welke producten zijn "weer aan de beurt"?
// - Welke producten koop je zo vaak dat ze bij de vaste boodschappen horen?

const DAY = 24 * 60 * 60 * 1000;

function median(nums) {
  if (!nums.length) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function itemStats(history) {
  const byItem = {};
  const orders = [...history].sort((a, b) => a.date - b.date);
  for (const order of orders) {
    for (const [id, qty] of Object.entries(order.items)) {
      if (qty <= 0) continue;
      (byItem[id] ||= { dates: [], qtys: [] });
      byItem[id].dates.push(order.date);
      byItem[id].qtys.push(qty);
    }
  }
  const stats = {};
  for (const [id, d] of Object.entries(byItem)) {
    const intervals = [];
    for (let i = 1; i < d.dates.length; i++) intervals.push((d.dates[i] - d.dates[i - 1]) / DAY);
    stats[id] = {
      count: d.dates.length,
      lastDate: d.dates[d.dates.length - 1],
      intervalDays: intervals.length ? median(intervals) : null,
      typicalQty: Math.max(1, Math.round(median(d.qtys))),
      share: d.dates.length / orders.length, // in welk deel van de bestellingen zat het?
    };
  }
  return stats;
}

// Producten die volgens het aankoopritme weer nodig zijn.
export function dueItems(history, now = Date.now()) {
  const stats = itemStats(history);
  const out = [];
  for (const [id, s] of Object.entries(stats)) {
    if (s.count < 2 || !s.intervalDays) continue;
    const since = (now - s.lastDate) / DAY;
    const score = since / Math.max(1, s.intervalDays);
    if (score >= 0.85) {
      out.push({
        id,
        qty: s.typicalQty,
        score,
        reason: `Koop je meestal elke ${Math.round(s.intervalDays)} dagen, laatst ${Math.round(since)} dagen geleden`,
      });
    }
  }
  return out.sort((a, b) => b.score - a.score);
}

// Producten die in minstens 3 van de laatste 4 bestellingen zaten maar niet vast op de lijst staan.
export function suggestForUsual(history, usual) {
  const recent = [...history].sort((a, b) => b.date - a.date).slice(0, 4);
  if (recent.length < 3) return [];
  const counts = {};
  for (const o of recent) for (const [id, q] of Object.entries(o.items)) if (q > 0) counts[id] = (counts[id] || 0) + 1;
  return Object.entries(counts)
    .filter(([id, c]) => c >= 3 && !(id in usual))
    .map(([id]) => id);
}

// Na een bestelling: hoeveelheden van vaste boodschappen langzaam meebewegen met wat je echt koopt.
export function adaptUsual(usual, boughtItems) {
  const next = { ...usual };
  for (const [id, qty] of Object.entries(boughtItems)) {
    if (id in next && qty > 0) {
      next[id] = Math.max(1, Math.round(next[id] * 0.7 + qty * 0.3));
    }
  }
  return next;
}

// Vaste boodschappen die je niet meer koopt: in geen van de laatste 4 bestellingen gezeten.
export function suggestRemoveFromUsual(history, usual) {
  const recent = [...history].sort((a, b) => b.date - a.date).slice(0, 4);
  if (recent.length < 4) return [];
  return Object.keys(usual).filter((id) => !recent.some((o) => (o.items[id] || 0) > 0));
}

// "Wat bestellen we meestal?": producten die in minstens de helft van de laatste 6 bestellingen
// zaten, met de gebruikelijke hoeveelheid. Gebruikt bij opnieuw beginnen.
export function learnedUsual(history, lastN = 6, minShare = 0.5) {
  const recent = [...history].sort((a, b) => b.date - a.date).slice(0, lastN);
  if (!recent.length) return {};
  const stats = itemStats(recent);
  const out = {};
  for (const [id, s] of Object.entries(stats)) {
    if (s.count / recent.length >= minShare) out[id] = s.typicalQty;
  }
  return out;
}
