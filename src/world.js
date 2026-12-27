// New World, Seafarers p.20 and the 5–6 player supplement p.12.
// Tile IDs double as the wire format of a shared map.
export const terrain = [
  ["Water", "#6ebed5", "Waves"],
  ["Gold fields", "#f1ad29", "Gem"],
  ["Hills", "#c86846", "BrickWall"],
  ["Forests", "#247052", "Trees"],
  ["Pastures", "#90b952", "Leaf"],
  ["Fields", "#edce69", "Wheat"],
  ["Mountains", "#7b8798", "MountainSnow"],
  ["Deserts", "#e5be8c", "Sun"],
  ["Swamp", "#82774a", "Sprout"],
  ["Lake", "#2684a2", "Fish"],
  ["Watering hole", "#d5a461", "Droplets"],
  ["Castle", "#a291b4", "Castle"],
  ["Quarry", "#bfbab1", "Pickaxe"],
  ["Glassworks", "#62aba0", "FlaskConical"],
  ["Fog", "#c1d6e2", "CloudFog"],
  ["Other", "#dcc9bc", "Star"],
  ["Parrot", "#91c79c", "CloudFog"],
  ["Goose", "#efb689", "CloudFog"],
  ["Council", "#58b3cd", "Castle"],
];
export const rivers = [
  ["Short river", 6, 2, 8],
  ["Long river", 6, 2, 4, 8],
  ["5–6 river", 6, 4, 4],
];
export const discs = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12];
export const pips = (n) => (n ? 6 - Math.abs(7 - n) : 0);
export const productive = (t) => t >= 1 && t <= 6;
export const initial = (large) =>
  large ? [21, 4, 7, 7, 7, 7, 7, 3] : [19, 0, 4, 5, 5, 5, 4, 0];
const supply = (large) =>
  large ? [2, 3, 4, 5, 5, 5, 5, 4, 4, 2] : [1, 3, 3, 3, 2, 2, 3, 3, 2, 1];
const sum = (a) => a.reduce((x, y) => x + y, 0);
export function shuffled(items) {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function geometry(rows) {
  const w = Math.max(...rows);
  const points = rows.flatMap((n, y) =>
    Array.from({ length: n }, (_, i) => [i + (w - n) / 2, y]),
  );
  const ids = points.map((_, i) => i);
  const neighbors = points.map(([x, y]) =>
    ids.filter((j) => {
      const [a, b] = points[j];
      return (
        (y === b && Math.abs(x - a) === 1) ||
        (Math.abs(y - b) === 1 && Math.abs(x - a) === 0.5)
      );
    }),
  );
  const edges = ids.flatMap((i) =>
    neighbors[i].filter((j) => j > i).map((j) => [i, j]),
  );
  const corners = edges.flatMap(([i, j]) =>
    neighbors[j]
      .filter((k) => k > j && neighbors[i].includes(k))
      .map((k) => [i, j, k]),
  );
  const lines = rivers.map((r) =>
    ids.flatMap((i) =>
      neighbors[i]
        .map((j) => {
          const [x, y] = points[i],
            [a, b] = points[j];
          return r
            .slice(1)
            .map((_, n) =>
              points.findIndex(
                ([u, v]) => u === x + n * (a - x) && v === y + n * (b - y),
              ),
            );
        })
        .filter((line) => !line.includes(-1)),
    ),
  );
  return { w, rows, points, ids, neighbors, edges, corners, lines };
}
const frames = [
  geometry([5, 6, 7, 6, 7, 6, 5]),
  geometry([8, 9, 10, 9, 10, 9, 8]),
];
export const frame = (large) => frames[Number(large)];
export function inventory({ cells, runs }) {
  const counts = terrain.map(() => 0),
    strips = rivers.map(() => 0);
  cells.forEach(([t]) => counts[t]++);
  for (const [r, ...line] of runs) {
    strips[r]++;
    line.forEach((i) => counts[cells[i][0]]--);
  }
  return { counts, strips };
}
export function islandCount(types, g) {
  const land = new Set(g.ids.filter((i) => types[i]));
  let count = 0;
  function visit(i) {
    if (land.delete(i)) g.neighbors[i].forEach(visit);
  }
  while (land.size) {
    count++;
    visit(land.values().next().value);
  }
  return count;
}
// Maintain the printed distribution exactly at 23/39 producing tiles.
// Apportion a different total by largest remainder for custom inventories.
// One copy each of CATAN, Seafarers and Traders & Barbarians. River
// terrain is printed on its strip, so it never consumes loose terrain.
export function limits(large) {
  return large
    ? [26, 4, 7, 7, 7, 7, 7, 5, 0, 2, 2, 4, 3, 3, 0, 0, 0, 0, 0]
    : [19, 2, 5, 5, 5, 5, 5, 3, 0, 1, 1, 2, 1, 1, 0, 0, 0, 0, 0];
}
export const discLimit = (large) =>
  large ? [3, 5, 5, 5, 5, 5, 5, 5, 5, 3] : [2, 3, 3, 3, 3, 3, 3, 3, 3, 2];
function discPool(large, n) {
  const stock = supply(large),
    total = sum(stock);
  const exact = stock.map((x) => (x * n) / total);
  const available = discLimit(large);
  const counts = exact.map((v, i) => Math.min(Math.floor(v), available[i]));
  const order = shuffled(discs.map((_, i) => i)).sort(
    (a, b) => (exact[b] % 1) - (exact[a] % 1),
  );
  for (let left = n - sum(counts); left > 0; left--) {
    const i = order.find((i) => counts[i] < available[i]);
    if (i === undefined) throw Error("Not enough number discs");
    counts[i]++;
    order.push(order.splice(order.indexOf(i), 1)[0]);
  }
  return counts.flatMap((x, i) => Array(x).fill(discs[i]));
}
export function terrainCost(g, types) {
  let cost = 0;
  for (const i of g.ids) {
    const t = types[i];
    if (!t || t > 7) continue;
    let same = 0;
    for (const j of g.neighbors[i]) if (types[j] === t) same++;
    cost += same * same;
    if (same === g.neighbors[i].length) cost += 60;
  }
  return cost;
}
// Only exchange pieces inside a permitted group. Penalize clusters more
// heavily than isolated matching pairs, including at the edge of the board.
export function spread(g, types, groups, allowed = () => true) {
  let cost = terrainCost(g, types);
  for (const group of groups) {
    for (const i of shuffled(group)) {
      for (const j of shuffled(group)) {
        if (
          types[i] === types[j] ||
          !allowed(i, types[j]) ||
          !allowed(j, types[i])
        )
          continue;
        [types[i], types[j]] = [types[j], types[i]];
        const next = terrainCost(g, types);
        if (next < cost) cost = next;
        else [types[i], types[j]] = [types[j], types[i]];
      }
    }
  }
  return types;
}
export function conflicts(a, b) {
  return !!a && (a === b || (pips(a) === 5 && pips(b) === 5));
}
export function numberScore(g, types, values) {
  const totals = Array(7).fill(0),
    freq = Array(7).fill(0);
  let total = 0,
    count = 0,
    cost = 0;
  for (const i of g.ids)
    if (values[i] && productive(types[i])) {
      totals[types[i]] += pips(values[i]);
      freq[types[i]]++;
      total += pips(values[i]);
      count++;
    }
  for (let t = 1; t <= 6; t++)
    if (freq[t])
      cost += (5 * (totals[t] - (freq[t] * total) / count) ** 2) / freq[t];
  for (const [i, j] of g.edges) {
    if (values[i] && values[j] && pips(values[i]) + pips(values[j]) <= 3)
      cost += 2;
  }
  for (const [i, j, k] of g.corners)
    if (values[i] && values[j] && values[k]) {
      const power = pips(values[i]) + pips(values[j]) + pips(values[k]);
      cost += 2 * Math.max(0, power - 11, 7 - power) ** 2;
    }
  return cost;
}
// Assign the most restricted positions first, then improve production by
// swapping within each region. Never relax a rule to improve the score.
export function distribute(
  g,
  types,
  groups,
  { fixed = types.map(() => 0), allowed = () => true, previous } = {},
) {
  const slots = groups.flatMap((group) => group.ids);
  const legal = (values, i, n, skip = -1) =>
    !(types[i] === 1 && pips(n) === 5) &&
    allowed(i, n) &&
    g.neighbors[i].every((j) => j === skip || !conflicts(n, values[j]));
  const score = (values) =>
    previous && slots.every((i) => values[i] === previous[i])
      ? Infinity
      : numberScore(g, types, values);
  let best,
    lowest = Infinity;
  for (let trial = 0; trial < 90; trial++) {
    const values = fixed.slice();
    let ok = true;
    for (const { ids, pool } of shuffled(groups)) {
      const left = shuffled(ids);
      const stock = Array(13).fill(0);
      for (const n of pool) stock[n]++;
      if (pool.length !== ids.length)
        throw Error("Check the number disc supply for this region");
      // Pick restricted positions first. Place reds early so the last
      // few positions do not end up needing touching 6s or 8s.
      left.sort(
        (a, b) =>
          Number(allowed(a, 6) && types[a] !== 1) -
          Number(allowed(b, 6) && types[b] !== 1),
      );
      for (const i of left) {
        const choices = discs.filter((n) => stock[n] && legal(values, i, n));
        if (!choices.length) {
          ok = false;
          break;
        }
        let chosen,
          priority = -1;
        for (const n of choices) {
          const weight =
            Math.random() + stock[n] * 0.35 + (pips(n) === 5 ? 0.45 : 0);
          if (weight > priority) {
            priority = weight;
            chosen = n;
          }
        }
        values[i] = chosen;
        stock[chosen]--;
      }
      if (!ok) break;
    }
    if (!ok) continue;
    const cost = score(values);
    if (cost < lowest) {
      lowest = cost;
      best = values;
    }
  }
  if (!best && previous) best = previous.slice();
  if (!best) return null;
  for (const { ids } of groups)
    for (const i of shuffled(ids)) {
      for (const j of shuffled(ids)) {
        const a = best[i],
          b = best[j];
        if (a === b || !legal(best, i, b, j) || !legal(best, j, a, i)) continue;
        best[i] = b;
        best[j] = a;
        const cost = score(best);
        if (cost < lowest) lowest = cost;
        else {
          best[i] = a;
          best[j] = b;
        }
      }
    }
  return best;
}
function numberTiles(large, types, previous, inventory) {
  const g = frame(large),
    ids = g.ids.filter((i) => productive(types[i]));
  const pool = previous
    ? ids.map((i) => previous[i])
    : inventory?.length === ids.length
      ? inventory
      : discPool(large, ids.length);
  const values = distribute(g, types, [{ ids, pool }], { previous });
  if (!values) throw Error("No legal number layout");
  return types.map((t, i) => [t, values[i]]);
}
function layout(large, counts, strips) {
  const g = frame(large);
  const loose = counts.flatMap((n, t) => Array(n).fill(t));
  let best,
    lowest = Infinity;
  for (let attempt = 0; attempt < 90; attempt++) {
    const types = g.ids.map(() => null),
      runs = [];
    for (const r of [1, 0, 2]) {
      if (!strips[r]) continue;
      const line = shuffled(g.lines[r]).find((path) =>
        path.every((i) => types[i] === null),
      );
      if (!line) break;
      line.forEach((i, j) => (types[i] = rivers[r][j + 1]));
      runs.push([r, ...line]);
    }
    if (runs.length !== sum(strips)) continue;
    const pool = shuffled(loose);
    for (const i of g.ids) if (types[i] === null) types[i] = pool.pop();
    const islands = islandCount(types, g);
    let cost = Math.max(0, 3 - islands, islands - 6) * 12;
    for (const [i, j] of g.edges)
      if (types[i] && types[i] === types[j]) cost += 2;
    for (const i of g.ids) {
      const near = g.neighbors[i];
      if (types[i] && near.every((j) => !types[j])) cost += 3;
      if (!types[i] && near.length === 6 && near.every((j) => types[j]))
        cost += 4;
    }
    if (cost < lowest) {
      lowest = cost;
      best = { types, runs };
    }
  }
  const fixed = new Set(best.runs.flatMap((r) => r.slice(1)));
  spread(g, best.types, [g.ids.filter((i) => !fixed.has(i) && best.types[i])]);
  return best;
}
export function generate(large, counts = initial(large), strips = [0, 0, 0]) {
  const { types, runs } = layout(large, counts, strips);
  return { large, cells: numberTiles(large, types), runs };
}
export function shuffleWorld(world) {
  const { counts, strips } = inventory(world);
  const { types, runs } = layout(world.large, counts, strips);
  const pool = world.cells.map((c) => c[1]).filter(Boolean);
  return {
    large: world.large,
    cells: numberTiles(world.large, types, null, pool),
    runs,
  };
}
export function shufflePips(world) {
  const types = world.cells.map(([t]) => t);
  const previous = world.cells.map(([, n]) => n);
  if (new Set(previous.filter(Boolean)).size < 2) return world;
  return { ...world, cells: numberTiles(world.large, types, previous) };
}
export function canAdjust(world, t, delta, river = false) {
  if (![1, -1].includes(delta) || !Number.isInteger(t)) return false;
  const { counts, strips } = inventory(world);
  const size = river ? rivers[t]?.length - 1 : 1;
  const cap = limits(world.large);
  const max = river ? (t === 2 && !world.large ? 0 : 1) : cap[t];
  const stock = river ? strips[t] : counts[t];
  if (
    !max ||
    (!river && !t) ||
    stock == null ||
    stock + delta < 0 ||
    stock + delta > max
  )
    return false;
  const sea = counts[0] - delta * size;
  const num =
    world.cells.filter(([, n]) => n).length +
    delta *
      (river
        ? rivers[t].slice(1).filter(productive).length
        : Number(productive(t)));
  return (
    sea >= 0 && sea <= cap[0] && num >= 1 && num <= sum(discLimit(world.large))
  );
}
export function adjust(world, t, delta, river = false) {
  if (!canAdjust(world, t, delta, river)) return null;
  const { large, runs, cells } = world,
    { counts, strips } = inventory(world);
  const size = river ? rivers[t].length - 1 : 1;
  const stock = river ? strips : counts;
  stock[t] += delta;
  counts[0] -= size * delta;
  if (!counts.some((n, i) => n && productive(i)) && !strips.some(Boolean))
    return null;
  const types = cells.map(([kind]) => kind);
  const pool = cells.map((c) => c[1]).filter(Boolean);
  if (river && delta > 0) {
    // Prefer open water. Relocate only the loose tiles the strip actually displaces.
    const fixed = new Set(runs.flatMap((run) => run.slice(1)));
    const g = frame(large);
    const occupied = (line) => line.filter((i) => types[i] !== 0).length;
    const line = shuffled(g.lines[t])
      .filter((path) => path.every((i) => !fixed.has(i)))
      .sort((a, b) => occupied(a) - occupied(b))[0];
    if (!line) return generate(large, counts, strips);
    const water = shuffled(
      g.ids.filter((i) => types[i] === 0 && !line.includes(i)),
    );
    line.forEach((i, j) => {
      if (types[i]) types[water.pop()] = types[i];
      types[i] = rivers[t][j + 1];
    });
    return {
      ...world,
      runs: [...runs, [t, ...line]],
      cells: numberTiles(large, types, null, pool),
    };
  }
  if (river) {
    runs
      .find(([r]) => r === t)
      .slice(1)
      .forEach((i) => (types[i] = 0));
  } else {
    const fixed = new Set(runs.flatMap((run) => run.slice(1)));
    const g = frame(large);
    const candidates = shuffled(g.ids).filter(
      (i) => !fixed.has(i) && types[i] === (delta > 0 ? 0 : t),
    );
    const next = delta > 0 ? t : 0;
    const cost = (i) => terrainCost(g, types.with(i, next));
    const best = candidates.reduce((a, b) => (cost(a) <= cost(b) ? a : b));
    types[best] = next;
  }
  return {
    ...world,
    runs: river ? runs.filter(([r]) => r !== t) : runs,
    cells: numberTiles(large, types, null, pool),
  };
}
export function validWorld(world) {
  if (!world || world.letters != null || typeof world.large !== "boolean")
    return false;
  const { large, cells, runs } = world,
    g = frame(large);
  if (
    !Array.isArray(cells) ||
    cells.length !== g.ids.length ||
    !Array.isArray(runs) ||
    runs.length > 3
  )
    return false;
  const used = new Set(),
    ids = new Set();
  for (const strip of runs) {
    if (!Array.isArray(strip)) return false;
    const [r, ...path] = strip;
    if (
      !Number.isInteger(r) ||
      !rivers[r] ||
      ids.has(r) ||
      strip.length !== rivers[r].length ||
      !g.lines[r].some((line) => line.every((i, j) => path[j] === i))
    )
      return false;
    ids.add(r);
    for (const [j, i] of path.entries()) {
      if (used.has(i) || cells[i]?.[0] !== rivers[r][j + 1]) return false;
      used.add(i);
    }
  }
  return (
    cells.some((c) => c?.[1]) &&
    cells.every((c, i) => {
      if (!Array.isArray(c) || c.length !== 2) return false;
      const [t, n] = c;
      return (
        Number.isInteger(t) &&
        !!terrain[t] &&
        (t !== 8 || used.has(i)) &&
        (productive(t) ? discs.includes(n) : n === 0) &&
        !(t === 1 && pips(n) === 5)
      );
    }) &&
    g.edges.every(([i, j]) => pips(cells[i][1]) + pips(cells[j][1]) < 10)
  );
}
