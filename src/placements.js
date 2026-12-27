import { pips, shuffled } from "./world.js";

// Oil Springs pp. 1 and 3–4. Oil numbers are on the overlays, not in the disc pool.
export function oilSites(plan, cells) {
  if (!plan?.id.startsWith("oil-")) return null;
  if (plan.seed?.every(([t, n], i) => t === cells[i][0] && n === cells[i][1]))
    return { numbers: { 7: 5, 6: 10, 14: 9 }, printed: true };
  const { ids, neighbors } = plan.g;
  const positions = (t) => ids.filter((i) => cells[i][0] === t);
  const roll = (i) => cells[i][1];
  const deserts = positions(7);
  if (
    positions(3).length < 2 ||
    positions(4).length < 2 ||
    deserts.length !== (plan.large ? 2 : 1)
  )
    return null;
  const ranked = (t, sign) => {
    const sorted = positions(t).sort(
      (a, b) => sign * (pips(roll(a)) - pips(roll(b))),
    );
    return sorted.filter((i) => pips(roll(i)) === pips(roll(sorted[1])));
  };
  let best = null;
  for (const forest of ranked(3, 1))
    for (const pasture of ranked(4, -1))
      for (const sequence of [
        [5, 9],
        [9, 5],
      ]) {
        const numbers = { [forest]: roll(forest), [pasture]: roll(pasture) };
        deserts.forEach((i, k) => (numbers[i] = sequence[k]));
        const sites = [...deserts, forest, pasture];
        const touching = sites.some((i) =>
          neighbors[i].some((j) => sites.includes(j)),
        );
        const repeated = deserts.some((i) =>
          neighbors[i].some((j) => roll(j) === numbers[i]),
        );
        const penalty = Number(touching) * 2 + Number(repeated);
        if (!best || penalty < best.penalty)
          best = { numbers, penalty, touching, repeated };
      }
  return best;
}
// Each fishing ground spans the bay between two adjacent coastal land hexes.
// The final entry in each tuple is the outward direction in SVG degrees.
const small = [
  [0, 1, -90],
  [2, 6, -30],
  [11, 15, 30],
  [16, 17, 90],
  [12, 16, 150],
  [0, 3, 210],
];
const big = [
  [1, 2, -90],
  [2, 6, -30],
  [11, 17, -30],
  [22, 26, 30],
  [27, 28, 90],
  [23, 27, 150],
  [12, 18, 150],
  [7, 12, 210],
];
export function fishingSites(plan) {
  if (!plan) return [];
  if (plan.id.startsWith("trade-1-")) return plan.large ? big : small;
  if (plan.id.startsWith("fish-"))
    return plan.large ? big.filter((_, i) => i !== 2 && i !== 6) : small;
  return [];
}
export function fishValues(plan, world) {
  const count = fishingSites(plan).length;
  const pool = count === 8 ? [4, 5, 5, 6, 8, 9, 9, 10] : [4, 5, 6, 8, 9, 10];
  if (!world) return shuffled(pool);
  const values = world.grounds;
  return Array.isArray(values) &&
    values.every(Number.isInteger) &&
    values
      .slice()
      .sort((a, b) => a - b)
      .join() === pool.join()
    ? values
    : pool;
}
