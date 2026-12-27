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
function shuffled(items) {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function geometry(w) {
  const rows = [w - 2, w - 1, w, w - 1, w, w - 1, w - 2];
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
  return { w, points, ids, neighbors, edges, corners, lines };
}
const frames = [geometry(7), geometry(10)];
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
function discPool(large, n) {
  const stock = supply(large),
    total = sum(stock);
  const exact = stock.map((x) => (x * n) / total);
  const counts = exact.map(Math.floor);
  const order = shuffled(discs.map((_, i) => i)).sort(
    (a, b) => (exact[b] % 1) - (exact[a] % 1),
  );
  for (let i = n - sum(counts); i > 0; i--) counts[order[i - 1]]++;
  return counts.flatMap((x, i) => Array(x).fill(discs[i]));
}
function numberTiles(large, types, previous) {
  const g = frame(large),
    land = g.ids.filter((i) => productive(types[i]));
  const freq = Array(7).fill(0);
  land.forEach((i) => freq[types[i]]++);
  const pool = previous
    ? land.map((i) => previous[i])
    : discPool(large, land.length);
  const red = pool.filter((n) => pips(n) === 5),
    black = pool.filter((n) => pips(n) !== 5);
  const eligible = land.filter((i) => types[i] !== 1);
  const mean = sum(pool.map(pips)) / land.length;
  let best,
    lowest = Infinity;
  for (let trial = 0; trial < 250; trial++) {
    const values = types.map(() => 0),
      tokens = shuffled(red);
    for (const i of shuffled(eligible)) {
      if (!tokens.length) break;
      if (g.neighbors[i].every((j) => !values[j])) values[i] = tokens.pop();
    }
    // A pip shuffle has a fixed supply. Discard incomplete placements instead of changing a disc.
    if (previous && tokens.length) continue;
    // Only very dense or gold-heavy custom inventories may run out of legal red sites.
    const rest = shuffled(black.concat(tokens.map((n) => (n === 6 ? 5 : 9))));
    for (const i of land) if (!values[i]) values[i] = rest.pop();
    const cost = imbalance(values) + tokens.length * 10000;
    if (cost < lowest) {
      lowest = cost;
      best = values;
    }
  }
  // Improve the best candidate with legal disc swaps. Keep the token pool fixed.
  // The original layout is always legal, even for a constrained custom board.
  best ??= previous.slice();
  lowest = imbalance(best);
  for (const i of shuffled(land)) {
    for (const j of shuffled(land)) {
      const a = best[i],
        b = best[j];
      if (a === b) continue;
      if (
        pips(a) === 5 &&
        (types[j] === 1 ||
          g.neighbors[j].some((k) => k !== i && pips(best[k]) === 5))
      )
        continue;
      if (
        pips(b) === 5 &&
        (types[i] === 1 ||
          g.neighbors[i].some((k) => k !== j && pips(best[k]) === 5))
      )
        continue;
      best[i] = b;
      best[j] = a;
      const cost = imbalance(best);
      if (cost < lowest) lowest = cost;
      else {
        best[i] = a;
        best[j] = b;
      }
    }
  }
  return types.map((t, i) => [t, best[i]]);
  function imbalance(values) {
    if (previous && land.every((i) => values[i] === previous[i]))
      return Infinity;
    const totals = Array(7).fill(0);
    for (const i of land) {
      totals[types[i]] += pips(values[i]);
    }
    let cost = 0;
    for (let t = 1; t <= 6; t++)
      if (freq[t]) cost += (5 * (totals[t] - freq[t] * mean) ** 2) / freq[t];
    for (const [i, j] of g.edges) {
      if (!values[i] || !values[j]) continue;
      if (values[i] === values[j]) cost += 12;
      if (pips(values[i]) + pips(values[j]) <= 3) cost += 2;
    }
    for (const [i, j, k] of g.corners) {
      if (values[i] && values[j] && values[k]) {
        const power = pips(values[i]) + pips(values[j]) + pips(values[k]);
        cost += 2 * Math.max(0, power - 11, 7 - power) ** 2;
      }
    }
    return cost;
  }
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
  return best;
}
export function generate(large, counts = initial(large), strips = [0, 0, 0]) {
  const { types, runs } = layout(large, counts, strips);
  return { large, cells: numberTiles(large, types), runs };
}
export function shuffleWorld(world) {
  const { counts, strips } = inventory(world);
  return generate(world.large, counts, strips);
}
export function shufflePips(world) {
  const types = world.cells.map(([t]) => t);
  const previous = world.cells.map(([, n]) => n);
  if (new Set(previous.filter(Boolean)).size < 2) return world;
  return { ...world, cells: numberTiles(world.large, types, previous) };
}
export function adjust(world, t, delta, river = false) {
  const { large, runs, cells } = world,
    { counts, strips } = inventory(world);
  const size = river ? rivers[t].length - 1 : 1;
  const stock = river ? strips : counts;
  if (
    (!river && (!t || t === 8)) ||
    counts[0] < delta * size ||
    stock[t] + delta < 0 ||
    (river && stock[t] + delta > 1)
  )
    return null;
  stock[t] += delta;
  counts[0] -= size * delta;
  if (!counts.some((n, i) => n && productive(i)) && !strips.some(Boolean))
    return null;
  const types = cells.map(([kind]) => kind);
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
      large,
      runs: [...runs, [t, ...line]],
      cells: numberTiles(large, types),
    };
  }
  if (river) {
    runs
      .find(([r]) => r === t)
      .slice(1)
      .forEach((i) => (types[i] = 0));
  } else {
    const fixed = new Set(runs.flatMap((run) => run.slice(1)));
    const i = shuffled(frame(large).ids).find(
      (i) => !fixed.has(i) && types[i] === (delta > 0 ? 0 : t),
    );
    types[i] = delta > 0 ? t : 0;
  }
  return {
    large,
    runs: river ? runs.filter(([r]) => r !== t) : runs,
    cells: numberTiles(large, types),
  };
}
export function validWorld(world) {
  if (!world || typeof world.large !== "boolean") return false;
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
