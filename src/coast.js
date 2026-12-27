// Numbered rows and columns are zero-based. The direction names the
// land hex's side, so all edge markers stay independent of its disc.
// Seafarers, pp. 4–19, and the 5–6 player supplement, pp. 4–11.
export const directions = ["E", "SE", "SW", "W", "NW", "NE"];
const offsets = [
  [1, 0],
  [0.5, 1],
  [-0.5, 1],
  [-1, 0],
  [-0.5, -1],
  [0.5, -1],
];
const ports = {
  "0-3": "21W 22E 40NW 43NE 40SW 60W 61SW 61E",
  "0-4": "21W 23NW 33NE 40NW 40SW 44SE 60W 61SW 62E",
  "0-5": "03NE 12NW 15NE 22W 26E 31SW 36SE 55E 52SW 63SW 64SE",
  "1-3": "20NW 11SE 14NE 24SW 40NE 40SW 51SE 53NW 45SE",
  "1-4": "10W 20SE 14SE 32NW 40SW 51NE 60W 44NE 45SE",
  "1-5": "01NW 11SE 21SW 03NE 06NE 16SW 50W 61NE 53SW 57E 65SW",
  "2-3": "03NE 04E 26NE 35E 30SW 41SW 52SE 61W",
  "2-4": "02NE 04NW 04E 26NE 46NE 30W 40SW 60W 60SE",
  "2-5": "10NW 05NE 21E 16SW 28NE 30W 37E 50W 48SE 57W 61NE",
  "3-3": "12NE 41NW 43NE 40SW 43SE 60W 60SE 61E",
  "3-4": "02E 24NE 24SE 31W 43SE 50W 50SE 61E 61SW",
  "3-5": "30NW 32NW 26E 40NW 36SE 42SE 44SW 46SW 50W 51SE 60SW",
  "4-4": "00NW 03NW 27NE 47SE 60SW 63SE",
  "4-5": "01NE 03NW 06NE 07NE 60SW 61SE 64SW 66SW",
  "5-4": "00NE 03NW 10W 15E 46E 50W 55SE 61SW 63SE",
  "5-5": "00NE 03NW 05NW 10W 17E 48E 50W 57SE 61SW 62SE 65SE",
  "6-4": "04NW 05NW 05E 16E 27E 36E 47SE 56SE 64SE",
  "6-5": "06NW 07NW 07E 18E 38E 58E 67E 66SW 65SW",
  "7-4": "21NW 23NW 24NE 31W 51W 54NE 54SE 62SE 32SW",
  "7-5": "21W 22NW 23NE 25NE 42W 34SW 52W 47SE 56SE 61SE 64SE",
};
const rewards = {
  "4-4": {
    vp: "00NE 03NE 05NE 27E 47E 60SE 63SW 65SE",
    card: "00W 05E 60W 65E",
  },
  "4-5": {
    vp: "00NW 01NW 03NE 04NW 06NW 60SE 61SW 63SE 66SE 67SW",
    card: "00W 04NE 07E 60W 63SW 67E",
  },
};
export function shoreEdges(g) {
  return g.ids.map((i) => {
    const [x, y] = g.points[i];
    return offsets.map(([dx, dy]) =>
      g.points.findIndex(([a, b]) => x + dx === a && y + dy === b),
    );
  });
}
export function printedEdges(plan) {
  const key = plan.id.slice(4);
  if (!plan.id.startsWith("sea-") || !ports[key]) return [];
  return Object.entries({ port: ports[key], ...rewards[key] }).flatMap(
    ([kind, marks]) =>
      marks.split(" ").map((code) => {
        const row = +code[0],
          col = +code[1],
          side = directions.indexOf(code.slice(2));
        const i = plan.g.rows.slice(0, row).reduce((a, b) => a + b, 0) + col;
        return { i, side, kind, code };
      }),
  );
}
export function onCoast(cells, neighbors, { i, side }) {
  const j = neighbors[i]?.[side];
  const t = cells[i]?.[0];
  return !!t && t <= 7 && (j === -1 || cells[j]?.[0] === 0);
}
// Edge ids stay tied to a position, never a resource or production value.
const coastCache = new WeakMap();
function coasts(g) {
  if (!coastCache.has(g)) coastCache.set(g, shoreEdges(g));
  return coastCache.get(g);
}
export function edgeId({ i, side }) {
  return i * 6 + side;
}
function fromId(id) {
  return { i: Math.floor(id / 6), side: id % 6, kind: "port" };
}
const corners = [
  [1, -1],
  [1, 1],
  [0, 2],
  [-1, 1],
  [-1, -1],
  [0, -2],
];
export function vertices(g, { i, side }) {
  const [x, y] = g.points[i];
  return [side, (side + 1) % 6].map((k) =>
    [x * 2 + corners[k][0], y * 3 + corners[k][1]].join("/"),
  );
}
export function coastState(g, world, plan, editing = false) {
  const enabled = !plan || plan.id.startsWith("sea-");
  if (!enabled) return null;
  const fixed = plan ? printedEdges(plan) : [];
  const slots = fixed.filter((m) => m.kind === "port");
  const limit = plan ? slots.length : world.large ? 11 : 10;
  const neighbors = coasts(g);
  const valid = (m) => onCoast(world.cells, neighbors, m);
  const rewards = fixed.filter((m) => m.kind !== "port" && valid(m));
  const manual = Array.isArray(world.ports) ? world.ports : null;
  const wanted = manual
    ? Array.from(
        new Set(
          manual.filter(
            (id) => Number.isInteger(id) && id >= 0 && id < 6 * g.ids.length,
          ),
        ),
      )
        .slice(0, limit)
        .map(fromId)
    : slots;
  const ports = wanted.filter(valid);
  const open = [];
  if (editing && ports.length < limit) {
    const used = new Set(ports.flatMap((m) => vertices(g, m)));
    const occupied = new Set(rewards.map(edgeId));
    for (const i of g.ids)
      for (let side = 0; side < 6; side++) {
        const m = { i, side, kind: "open" };
        if (
          valid(m) &&
          !occupied.has(edgeId(m)) &&
          vertices(g, m).every((v) => !used.has(v))
        )
          open.push(m);
      }
  }
  return { ports, limit, markers: [...ports, ...rewards, ...open], rewards };
}
