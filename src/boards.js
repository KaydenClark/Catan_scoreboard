import {
  pirateIslands,
  largeSeafarers,
  exploration,
  conquerors,
} from "./presets.js";
import {
  geometry,
  shuffled,
  spread,
  distribute,
  conflicts,
  numberScore,
  productive,
  pips,
  discs,
  frame,
  terrain,
} from "./world.js";
import { fishingSites, fishValues, oilSites } from "./placements.js";
import { sailingOnly } from "./model.js";

// Each row is centered. Uppercase letters name separate shuffle regions.
// Lowercase symbols and dots are fixed terrain and water. ? stays face down.
const fixed = {
  "-": 0,
  ".": 0,
  g: 1,
  h: 2,
  t: 3,
  p: 4,
  f: 5,
  m: 6,
  d: 7,
  s: 8,
  l: 9,
  w: 10,
  c: 11,
  q: 12,
  v: 13,
  "?": 14,
  "+": 16,
  "~": 17,
  "@": 18,
  x: 15,
};
const decode = (s) => [...s].map((c) => parseInt(c, 13));
const stock = (counts, values) =>
  counts.flatMap((n, i) => Array(n).fill(values[i]));
const land = (counts, nums) => ({
  tiles: stock(counts, [2, 3, 4, 5, 6, 1, 7]),
  pool: typeof nums === "string" ? decode(nums) : nums,
});
const printed = (rows, numbers, regions, note, extra = {}) => ({
  rows,
  numbers,
  regions,
  note,
  ...extra,
});
const baseTiles = [3, 4, 4, 4, 3, 0, 1],
  bigTiles = [5, 6, 6, 6, 5, 0, 2];
const standard = decode("52638a9cb48a94563b");
const extended = decode("2546398bba63848abca54959c326");
const spiralNote =
  "Use the lettered disc spiral. Pip balance can change the starting corner only.";
const standardRows = ["AAA", "AAAA", "AAAAA", "AAAA", "AAA"];
const bigRows = ["AAA", "AAAA", "AAAAA", "AAAAAA", "AAAAA", "AAAA", "AAA"];
function mainland(large, t, variant) {
  const rows = large ? bigRows : standardRows;
  const grid = rows.join("").split("");
  const tiles = (large ? bigTiles : baseTiles).slice();
  let rules = spiralNote,
    runs = [],
    extra = {};
  const pin = (i, char) => (grid[i] = char);
  if (variant === "oil" && !large)
    extra.seed = [
      [4, 11],
      [4, 12],
      [5, 9],
      [2, 4],
      [6, 6],
      [2, 5],
      [4, 10],
      [7, 0],
      [3, 3],
      [5, 11],
      [3, 4],
      [5, 8],
      [2, 8],
      [4, 10],
      [3, 9],
      [6, 3],
      [6, 5],
      [5, 2],
      [3, 6],
    ];
  if (variant === "crop")
    return printed(
      standardRows,
      "8a2b98395c96a36b454",
      { A: land([3, 4, 4, 5, 3]) },
      "Shuffle the terrain. Keep Crop Trust’s printed number positions.",
    );
  if (t === 1) {
    tiles[6] = 0;
    extra.lakes = large ? 2 : 1;
    rules = "Lakes stay inland. " + spiralNote;
  } else if (t === 2) {
    runs = large
      ? [
          [0, 8, 4, 1],
          [1, 13, 19, 24, 28],
          [2, 15, 16, 17],
        ]
      : [
          [1, 3, 8, 13, 17],
          [0, 5, 10, 15],
        ];
    for (const [r, ...path] of runs)
      path.forEach((i, j) => pin(i, ["mhs", "mhps", "mpp"][r][j]));
    tiles.splice(0, 7, ...(large ? [3, 6, 3, 6, 2] : [1, 4, 2, 4, 1]));
    rules =
      "The rivers and swamps stay in place. " +
      (!large ? "Stack 2 with 12. " : "") +
      spiralNote;
    extra.double = !large;
  } else if (t === 3) {
    tiles[6] = 0;
    for (const i of large ? [8, 21] : [9]) pin(i, "w");
    rules = "Keep the watering holes in place. " + spiralNote;
  } else if (t === 4) {
    const note =
      "Only shuffle within the coast or interior. Numbers, castles and deserts are fixed.";
    return large
      ? printed(
          ["BBB", "BAAB", "BAAAd", "cAAAAc", "dAAAB", "BAAB", "BBB"],
          "c9345a85b62008a460038b9649a25b",
          { A: land([2, 2, 3, 4, 3]), B: land([3, 3, 2, 2, 2]) },
          note,
        )
      : printed(
          ["BBd", "BAAB", "BAAAB", "BAAB", "cBB"],
          "380945ac6a8b4935062",
          { A: land([1, 1, 1, 2, 2]), B: land([2, 2, 3, 2, 1]) },
          note,
        );
  } else if (t === 5) {
    if (large)
      return printed(
        ["qAAv", "AdAAA", "AAAAAA", "vAAcAAq", "AAAAAA", "AAAdA", "qAAv"],
        "06a0403c835a59b08c0260b9495362b040a80",
        { A: land([5, 6, 6, 6, 5]) },
        "Shuffle the loose terrain. The commodity hexes, deserts and numbers are fixed.",
      );
    pin(2, "q");
    pin(7, "c");
    pin(18, "v");
    tiles.splice(0, 7, 3, 4, 3, 3, 3);
    extra.noEnds = true;
    rules = "Keep commodity hexes in place. Skip 2 and 12. " + spiralNote;
  } else if (variant === "soccer") {
    pin(9, "x");
    tiles[6] = 0;
    tiles[2]--;
    extra.soccer = true;
    extra.double = true;
    rules = "Keep the two pitches in position and stack 2 with 12.";
  }
  let pos = 0;
  return {
    rows: rows.map((row) =>
      grid
        .slice(pos, (pos += row.length))
        .join("")
        .toLowerCase()
        .replaceAll("a", "A"),
    ),
    regions: { A: land(tiles) },
    spiral: true,
    note: rules,
    runs,
    ...extra,
  };
}
const seaNote =
  "Water stays in place. The main island and outlying islands shuffle separately.";
function seafarers(i, n) {
  const three = n === 3;
  if (i === 6) return pirateIslands(n > 4);
  if (n > 4) {
    if (i !== 0) return largeSeafarers(i);
    return {
      rows: [
        "g.AAA.m",
        "m.AAAA..",
        "p.AAAAA.h",
        ".AAAAAA.",
        "h.AAAAA.f",
        "t.AAAA..",
        "g.AAA.g",
      ],
      regions: { A: land(bigTiles) },
      spiral: true,
      fixedNums: [9, 6, 11, 8, 12, 4, 3, 2, 5, 10],
      note: "Only the main island changes. Use the 5–6 player spiral and keep the outlying islands fixed.",
    };
  }
  if (i === 0)
    return three
      ? {
          rows: ["BB..", "...BB", ".AA.B.", "AAA.B", "AAAA..", "AAA.B", "AA.B"],
          regions: {
            A: land([2, 3, 4, 3, 2], "2345566889aabb"),
            B: land([2, 0, 1, 1, 2, 2], "344589ac"),
          },
          note: seaNote,
        }
      : {
          rows: [
            "BB.B.",
            "....BB",
            ".AAA.B.",
            "AAAA.B",
            "AAAAA..",
            "AAAA.B",
            "AAA.B",
          ],
          regions: {
            A: land(baseTiles, standard),
            B: land([2, 1, 1, 1, 2, 2], "2345689ab"),
          },
          note: seaNote,
        };
  if (i === 1)
    return {
      rows: three
        ? ["..AA", "AA.AA", "AA.AA.", ".....", "AAA.AA", "AA.AA", "A..."]
        : ["A.AA", "A.AAA", "AA.AA.", "..A..", "AA..AA", "AAA.A", "AA.A"],
      regions: {
        A: land(
          three ? [4, 4, 4, 4, 4] : [4, 5, 5, 5, 4],
          stock(
            three
              ? [1, 2, 2, 3, 2, 2, 3, 2, 2, 1]
              : [1, 2, 3, 3, 2, 2, 3, 3, 3, 1],
            discs,
          ),
        ),
      },
      restrict: (_, n, t) => ![3, 4].includes(t) || ![2, 3, 11, 12].includes(n),
      note: "Keep the four islands. Forests and pastures cannot receive 2, 3, 11 or 12.",
    };
  if (i === 2)
    return {
      rows: three
        ? ["??.AA", "???.AA", "...?.AA", "AA.?.A", ".AA.?..", ".AA.??", ".A.??"]
        : [
            "?.AAA",
            "??.AAA",
            "..?..AA",
            "A.??.A",
            "AA.??.A",
            "AA.??.",
            "AA.??",
          ],
      regions: {
        A: land(
          three ? [2, 4, 4, 2, 2] : [3, 4, 4, 3, 3],
          stock(
            three
              ? [0, 1, 1, 2, 2, 2, 2, 1, 2, 1]
              : [1, 2, 2, 2, 2, 2, 2, 2, 1, 1],
            discs,
          ),
        ),
      },
      note: "Only face-up land moves. Keep water fixed and prepare the fog stacks separately.",
    };
  if (i === 3)
    return three
      ? {
          rows: ["Bd.B", "BdA.B", "BdAA..", ".AA.B", "AAAA..", "AAA.B", "AA.B"],
          regions: {
            A: land([3, 4, 3, 2, 2], "4563ab629a9884"),
            B: land([0, 1, 1, 2, 2, 2], "438c9556"),
          },
          note: "Keep the desert and water fixed. Shuffle the mainland separately from the unexplored regions.",
        }
      : {
          rows: [
            "BdA.B",
            "BdAA.B",
            "BdAAA.B",
            ".AAA..",
            "AAAA.BB",
            "AAA...",
            ".A.BB",
          ],
          regions: {
            A: land([4, 5, 4, 2, 2], "5368a4ab9c6583b49"),
            B: land([1, 0, 1, 3, 3, 2], "a9b482536c"),
          },
          note: "Keep the desert and water fixed. Shuffle the mainland separately from the unexplored regions.",
        };
  if (i === 4)
    return {
      rows: [
        "gm.dmf",
        ".......",
        "AAAAAR.p",
        ".AAAAAR",
        "AAAAAR.t",
        ".......",
        "dh.hdg",
      ],
      regions: { A: land([3, 4, 4, 4, 3], standard) },
      restrict: (c, n) => c !== "R" || ![5, 6, 8, 9].includes(n),
      note: "Only the large island changes. Its three eastern edge hexes cannot take 5, 6, 8 or 9.",
    };
  if (i === 5)
    return {
      rows: [
        "AAAAA",
        "AA..AA",
        "A..g...",
        ".d..d.",
        "...g..A",
        "AA..AA",
        "AAAAA",
      ],
      regions: { A: land([3, 4, 4, 5, 4], "465b83c39c292b4a658a") },
      villages: { 14: [11, 8], 19: [10, 9], 22: [4, 5], 27: [6, 3] },
      note: "Keep the villages and cloth numbers on the four small islands as printed. Only the large islands change.",
    };
  if (i === 7)
    return {
      rows: [
        "gh.m..",
        "...t.d.",
        "AAAAARd.",
        ".AAAARd",
        "AA..A..g",
        ".A.AA.t",
        "m.AA.f",
      ],
      fixedNums: [8, 2, 10, 11, 6, 4, 5, 5],
      regions: { A: land([4, 3, 5, 4, 3], "c6ba393465489a389b2") },
      restrict: (c, n) => c !== "R" || pips(n) !== 5,
      note: "Shuffle the main island. Keep deserts and small islands fixed and red discs away from the desert wall.",
    };
  return null;
}
const hidden =
  "Keep the hidden stacks face down. Shuffle starting terrain using the printed numbers.";
function adventures(i, three) {
  if (i === 0)
    return {
      rows: [
        "?.AAA.?",
        "?.AAAA.?",
        "..AAAAA..",
        "?.AAAA.?",
        "?..AAA..?",
        ".?....?.",
        "?.???.?",
      ],
      regions: { A: land(baseTiles) },
      spiral: true,
      note: "Use the base island spiral. Keep the treasure stacks hidden.",
    };
  if (i === 1)
    return three
      ? printed(
          [
            "dAAAAA",
            "A.....A",
            "A.????.A",
            "A.????.",
            "A.?????d",
            "A.????g",
            "A.?dg.",
          ],
          "a846a5842936b",
          { A: land([2, 3, 4, 2, 2]) },
          hidden,
          { fixedNums: [8, 6] },
        )
      : printed(
          [
            "AAAAAAAA",
            "A.......A",
            "A.??????.A",
            "A.??????.",
            "A.????????",
            "A.??????d",
            "A.?dg.?g",
          ],
          "6a846a824955936b",
          { A: land([3, 4, 4, 2, 3]) },
          hidden,
          { fixedNums: [6, 8] },
        );
  if (i === 2)
    return three
      ? printed(
          [
            "??????",
            "??...??",
            "??.AA.??",
            "..AAA..",
            "?.AAAA.?",
            "?.AAA.?",
            "?.AA.?",
          ],
          "69a3464b823a58",
          { A: land([2, 3, 3, 3, 3]) },
          hidden,
        )
      : {
          rows: [
            "??....??",
            "??.AAA.??",
            "??.AAAA.??",
            "?.AAAAA.?",
            "??.AAAA.??",
            "??.AAA.??",
            "??....??",
          ],
          regions: { A: land(baseTiles) },
          spiral: true,
          note: spiralNote,
        };
  if (i === 3)
    return printed(
      three
        ? [
            "dddAA..",
            ".AtAp..B",
            ".AAAAA.BB",
            "AApAt..B",
            ".......BB",
            ".BBBBBBB",
            "BBBBBB.",
          ]
        : [
            "dddAA.B",
            ".AtAp.BB",
            ".AAAAA.BB",
            "AApAt..B",
            ".......BB",
            "BBBBBBBB",
            "BBBBBB.",
          ],
      three
        ? "438663a2b5baa498945b9342546ac83"
        : "43686a53a2b294a45c835a394a9b46b584",
      {
        A: land([3, 1, 2, 3, 3]),
        B: land(three ? [3, 4, 4, 4, 3, 1] : [4, 4, 4, 4, 4, 2]),
      },
      "The two regions shuffle separately. Keep deserts, marked forests and pastures and all number discs fixed.",
      { fixedNums: three ? [5, 9, 8, 6] : [9, 5, 8, 6] },
    );
  if (i === 4)
    return {
      rows: [
        "fffAAA",
        "fdfmAmA",
        ".fAAAmA.",
        "..AAm.A",
        ".d...mA.",
        ".g.....",
        "...dgd",
      ],
      regions: { A: land([4, 4, 5, 0, 0], "23344556688999aabb") },
      canal: true,
      fixedNums: [6, 5, 3, 10, 12, 0, 0, 4, 0, 0, 0, 8, 8],
      note: "Keep the canal fields and mountains in place. Turn the field numbers face down until flooded.",
    };
  return printed(
    [
      "AAAAAA.",
      "AAAA....",
      "dAA......",
      "AA..BBg.",
      "AA..BddB.",
      "A..BdddB",
      "A..gBBB",
    ],
    "c3894654ab26ba83539583ab536",
    { A: land([3, 4, 4, 4, 3]), B: land([2, 2, 1, 2, 2]) },
    "Keep the deserts, gold and all numbers fixed. Shuffle each region separately.",
    { fixedNums: [4, 10] },
  );
}
const plans = new Map();
export function boardChoices(c) {
  return [
    "dragon",
    "robbers",
    "conquer",
    "explore",
    "sea",
    "trade",
    "soccer",
    "crop",
    "oil",
    "fish",
    "base",
  ].filter(
    (k) =>
      c.active.includes(k) &&
      (k !== "trade" || c.pick.trade > 0) &&
      (k !== "sea" ||
        !c.active.some((key) => ["dragon", "robbers"].includes(key))),
  );
}
export function boardKey(c) {
  const choices = boardChoices(c);
  if (c.custom && (c.mapKey === "world" || choices.includes(c.mapKey)))
    return c.mapKey;
  return (
    choices.find(
      (k) => k !== "sea" || !sailingOnly(c) || !choices.includes("trade"),
    ) ?? "base"
  );
}
export const freeBoard = (c) =>
  boardKey(c) === "world" ||
  (boardKey(c) === "sea" && (sailingOnly(c) || c.pick.sea === 8));
export function boardSizes(c) {
  const k = boardKey(c),
    i = c.pick[k] ?? 0;
  if (
    k === "conquer" ||
    k === "robbers" ||
    (k === "dragon" && [1, 2, 3].includes(i))
  )
    return [3, 4];
  if (["crop", "soccer", "dragon"].includes(k) || (k === "explore" && i === 1))
    return [4];
  if (k === "sea" && i < 4 && !freeBoard(c)) return [3, 4, 5];
  return [4, 5];
}
export function boardSize(c) {
  if (!c) return 4;
  const sizes = boardSizes(c);
  const want =
    c.boardSize ??
    (c.map?.large
      ? 5
      : c.players.length > 4
        ? 5
        : c.players.length === 3
          ? 3
          : 4);
  if (sizes.includes(want)) return want;
  return 4;
}
export function planFor(c) {
  const k = boardKey(c);
  const n = boardSize(c),
    i = c.pick[k] ?? 0,
    large = n > 4;
  if (freeBoard(c)) return null;
  const id = k + "-" + i + "-" + (large ? 5 : n === 3 ? 3 : 4);
  if (plans.has(id)) return plans.get(id);
  let spec;
  if (k === "sea") spec = seafarers(i, n);
  else if (k === "explore") spec = exploration(i, large);
  else if (k === "conquer") spec = conquerors(i, n === 3);
  else if (k === "dragon") spec = adventures(i, n === 3);
  else if (k === "robbers") spec = robbers(i, n === 3);
  else if (!["conquer", "dragon", "robbers"].includes(k))
    spec = mainland(large, k === "trade" ? i : 0, k);
  if (!spec) return null;
  const g = geometry(spec.rows.map((s) => s.length));
  const marks = spec.rows.join("");
  const region = Array.from(marks, (m) => (m === "R" ? "A" : m));
  const groups = Object.entries(spec.regions).map(([key, stock]) => ({
    ...stock,
    ids: g.ids.filter((j) => region[j] === key),
  }));
  const fixedTypes = Array.from(marks, (m) => fixed[m] ?? 0);
  const fixedNumbers = g.ids.map(() => 0);
  const moving = groups.flatMap((group) => group.ids).sort((a, b) => a - b);
  if (spec.numbers)
    decode(spec.numbers).forEach(
      (v, j) =>
        (fixedNumbers[spec.numbers.length === g.ids.length ? j : moving[j]] =
          v),
    );
  let index = 0;
  if (spec.fixedNums)
    g.ids.forEach((j) => {
      if (productive(fixedTypes[j]))
        fixedNumbers[j] = spec.fixedNums[index++] ?? 0;
    });
  const plan = {
    ...spec,
    legacySmall: !boardSizes(c).includes(3),
    g,
    id,
    large,
    marks,
    groups,
    moving,
    fixedTypes,
    fixedNumbers,
    allowed: (j, v, t) => !spec.restrict || spec.restrict(marks[j], v, t),
  };
  plans.set(id, plan);
  return plan;
}

function rotations(plan, types) {
  const big = plan.moving.length === 30 || plan.g.ids.length === 30;
  const rings = big
    ? [
        [2, 1, 0, 3, 7, 12, 18, 23, 27, 28, 29, 26, 22, 17, 11, 6],
        [5, 4, 8, 13, 19, 24, 25, 21, 16, 10],
        [9, 14, 20, 15],
      ]
    : [[2, 1, 0, 3, 7, 12, 16, 17, 18, 15, 11, 6], [5, 4, 8, 13, 14, 10], [9]];
  const indices =
    plan.g.ids.length === 19 || plan.g.ids.length === 30
      ? plan.g.ids
      : plan.moving;
  const all = [];
  const sequence = (big ? extended : standard).filter(
    (n) => !(plan.double && n === 2) && !(plan.noEnds && (n === 2 || n === 12)),
  );
  for (let corner = 0; corner < 6; corner++) {
    const ordered = rings
      .flatMap((ring, r) => {
        const offset = big
          ? [
              [0, 2, 5, 8, 10, 13],
              [0, 1, 3, 5, 6, 8],
              [0, 0, 1, 2, 2, 3],
            ][r][corner]
          : [corner * 2, corner, 0][r];
        return [...ring.slice(offset), ...ring.slice(0, offset)];
      })
      .map((j) => indices[j])
      .filter((j) => productive(types[j]));
    const nums = plan.fixedNumbers.slice();
    ordered.forEach((j, k) => (nums[j] = sequence[k]));
    if (ordered.length !== sequence.length) continue;
    // In the 5–6 spiral H and I are both 11. Keep the printed order and
    // show letter sides if the scenario forces those spaces together.
    if (plan.g.edges.every(([a, b]) => !conflicts(nums[a], nums[b])))
      all.push(nums);
  }
  return all;
}
function pipGroups(plan, types) {
  return plan.groups.map((g) => ({
    pool: g.pool,
    ids: [
      ...g.ids.filter((i) => productive(types[i])),
      ...(plan.canal ? plan.g.ids.filter((j) => plan.marks[j] === "m") : []),
    ],
  }));
}
function generateTerrain(plan) {
  const { g, groups, lakes, soccer } = plan,
    types = plan.fixedTypes.slice(),
    zones = [];
  const inside = shuffled(
    g.ids.filter((i) => g.neighbors[i].length === 6),
  ).slice(0, lakes || 0);
  for (const i of inside) types[i] = 9;
  if (soccer) types[shuffled([1, 3, 6, 12, 15, 17])[0]] = 15;
  for (const group of groups) {
    const ids = group.ids.filter((i) => !types[i]),
      bag = shuffled(group.tiles);
    if (ids.length !== bag.length)
      throw Error(
        plan.id + " region needs " + ids.length + " tiles, found " + bag.length,
      );
    ids.forEach((i, j) => (types[i] = bag[j]));
    zones.push(ids);
  }
  spread(g, types, zones);
  // A printed red disc can never move to accommodate randomly drawn gold.
  for (const ids of zones) {
    const red = (i) => pips(plan.fixedNumbers[i]) === 5;
    for (const i of ids) {
      if (types[i] !== 1 || !red(i)) continue;
      const j = shuffled(ids).find((j) => types[j] !== 1 && !red(j));
      if (j !== undefined) [types[i], types[j]] = [types[j], types[i]];
    }
  }
  return types;
}
// Preserve the footprint, rivers, discs and special pieces. Shuffle only
// interchangeable productive terrain, including within a hand-edited layout.
export function shuffleTerrain(world, plan) {
  const { cells, runs, large, unlocked } = world;
  const g = plan?.g ?? frame(large);
  const locked = new Set(runs.flatMap((r) => r.slice(1)));
  const zones =
    plan && !unlocked ? plan.groups.map((group) => group.ids) : [g.ids];
  const groups = zones.map((ids) =>
    ids.filter(
      (i) =>
        !locked.has(i) &&
        productive(cells[i][0]) &&
        (cells[i][1] || world.letters?.[i]),
    ),
  );
  const allowed = (i, t) =>
    !(t === 1 && pips(cells[i][1]) === 5) &&
    (!plan || unlocked || plan.allowed(i, cells[i][1], t));
  const oil = plan?.id.startsWith("oil-");
  let alternative;
  for (let attempt = 0; attempt < (oil ? 24 : 6); attempt++) {
    const types = cells.map((c) => c[0]);
    for (const ids of groups) {
      for (const i of shuffled(ids)) {
        const j = shuffled(ids).find(
          (j) =>
            types[i] !== types[j] &&
            allowed(i, types[j]) &&
            allowed(j, types[i]),
        );
        if (j !== undefined) [types[i], types[j]] = [types[j], types[i]];
      }
    }
    spread(g, types, groups, allowed);
    if (types.some((t, i) => t !== cells[i][0])) {
      const next = { ...world, cells: cells.map(([, n], i) => [types[i], n]) };
      if (!oil || !oilSites(plan, next.cells)?.touching) return next;
      alternative ??= next;
    }
  }
  return alternative ?? world;
}
// Once the host opts out of the printed spiral the lettered discs can
// be dealt face up. Fixed special numbers stay put for this first deal.
export function unlockPlan(plan, layout) {
  if (!layout.letters) return { ...layout, unlocked: true };
  const { letters, ...world } = layout;
  const ids = plan.g.ids.filter((i) => letters[i]);
  const pool = extended.filter(
    (n) => !(plan.double && n === 2) && !(plan.noEnds && (n === 2 || n === 12)),
  );
  if (pool.length !== ids.length) return layout;
  const values = distribute(
    plan.g,
    world.cells.map((c) => c[0]),
    [{ ids, pool }],
    { fixed: plan.fixedNumbers },
  );
  if (!values) return layout;
  return {
    ...world,
    unlocked: true,
    cells: world.cells.map(([t], i) => [t, values[i]]),
  };
}
function freeRoll(plan, previous, onlyNumbers) {
  const world = onlyNumbers ? previous : shuffleTerrain(previous, plan);
  if (world.letters) return world;
  const ids = plan.g.ids.filter((i) => world.cells[i][1]);
  const pool = ids.map((i) => world.cells[i][1]);
  const values = distribute(
    plan.g,
    world.cells.map((c) => c[0]),
    [{ ids, pool }],
    { previous: world.cells.map((c) => c[1]) },
  );
  return values
    ? { ...world, cells: world.cells.map(([t], i) => [t, values[i]]) }
    : world;
}
export function rollPlan(plan, previous, onlyNumbers = false) {
  const { g, large, id, runs = [], fixedNumbers, spiral, numbers } = plan;
  if (previous?.unlocked) return freeRoll(plan, previous, onlyNumbers);
  if (plan.seed && !previous)
    return { id, large, runs, cells: plan.seed.map((c) => c.slice()) };
  const old = previous?.cells.map((c) => c[1]);
  if (onlyNumbers && numbers) return previous;
  const grounds = fishingSites(plan).length
    ? { grounds: fishValues(plan, onlyNumbers ? previous : null) }
    : {};
  let fallback;
  for (
    let attempt = 0;
    attempt <
    (onlyNumbers || (plan.lakes && large) || plan.id === "trade-3-5" ? 1 : 45);
    attempt++
  ) {
    const types = onlyNumbers
      ? previous.cells.map((c) => c[0])
      : generateTerrain(plan);
    let nums;
    if (numbers) nums = fixedNumbers;
    else if (spiral) {
      const choices = shuffled(rotations(plan, types)).filter(
        (a) => !onlyNumbers || a.some((x, j) => x !== old[j]),
      );
      const cost = (values) =>
        numberScore(g, types, values) +
        (id.startsWith("oil-")
          ? (oilSites(
              plan,
              types.map((t, j) => [t, values[j]]),
            )?.penalty ?? 0) * 10000
          : 0);
      nums = choices.sort((a, b) => cost(a) - cost(b))[0];
    } else
      nums = distribute(g, types, pipGroups(plan, types), {
        fixed: fixedNumbers,
        previous: onlyNumbers ? old : null,
        allowed: (j, n) => plan.allowed(j, n, types[j]),
      });
    if (nums) {
      const next = {
        id,
        large,
        runs,
        ...grounds,
        ...(previous?.ports ? { ports: previous.ports } : {}),
        cells: types.map((t, j) => [t, nums[j]]),
      };
      if (!onlyNumbers && oilSites(plan, next.cells)?.penalty) {
        fallback ??= next;
        continue;
      }
      return next;
    }
  }
  if (fallback) return fallback;
  if (plan.spiral && plan.large && !onlyNumbers) {
    const types = generateTerrain(plan);
    const letters = types.map(() => null);
    const positions = g.ids.length === 30 ? g.ids : plan.moving;
    let k = 0;
    for (const i of [
      2, 1, 0, 3, 7, 12, 18, 23, 27, 28, 29, 26, 22, 17, 11, 6, 5, 4, 8, 13, 19,
      24, 25, 21, 16, 10, 9, 14, 20, 15,
    ]) {
      const j = positions[i];
      if (productive(types[j]))
        letters[j] =
          k < 25 ? String.fromCharCode(65 + k++) : ["Za", "Zb", "Zc"][k++ - 25];
    }
    return {
      id,
      large,
      runs,
      cells: types.map((t, j) => [t, plan.fixedNumbers[j]]),
      ...grounds,
      letters,
    };
  }
  return previous ?? null;
}
export function mayShufflePips(plan, world) {
  if (!plan || world.unlocked)
    return (
      !world.letters &&
      new Set(world.cells.map((c) => c[1]).filter(Boolean)).size > 1
    );
  if (plan.numbers) return false;
  return (
    !plan.spiral ||
    rotations(
      plan,
      world.cells.map((c) => c[0]),
    ).some((a) => a.some((n, j) => n !== world.cells[j][1]))
  );
}
export function validPlan(plan, w) {
  if (
    !plan ||
    (w?.id !== plan.id &&
      !(
        plan.id.endsWith("-4") &&
        w?.id === plan.id.slice(0, -1) + "3" &&
        plan.legacySmall
      )) ||
    !Array.isArray(w.cells) ||
    w.cells.length !== plan.g.ids.length ||
    w.large !== plan.large ||
    (w.villageOrigins != null &&
      (!plan.villages ||
        !Array.isArray(w.villageOrigins) ||
        w.villageOrigins.length !== w.cells.length ||
        !w.villageOrigins.every(
          (i) => Number.isInteger(i) && i >= 0 && i < w.cells.length,
        ))) ||
    (w.letters != null &&
      (!plan.large ||
        !plan.spiral ||
        !Array.isArray(w.letters) ||
        w.letters.length !== w.cells.length ||
        !w.letters.every(
          (v) =>
            v === null || (typeof v === "string" && /^([A-Y]|Z[abc])$/.test(v)),
        ))) ||
    JSON.stringify(w.runs) !== JSON.stringify(plan.runs ?? [])
  )
    return false;
  return w.cells.every(
    (c) =>
      Array.isArray(c) &&
      c.length === 2 &&
      Number.isInteger(c[0]) &&
      terrain[c[0]] &&
      (c[1] === 0 || discs.includes(c[1])),
  );
}

export function primaryLake(world) {
  return Number.isInteger(world.primaryLake) &&
    world.cells[world.primaryLake]?.[0] === 9
    ? world.primaryLake
    : world.cells.findIndex((c) => c[0] === 9);
}
export function swapTiles(world, plan, a, b, mode = "tiles") {
  const { cells, runs, large } = world;
  if (
    a === b ||
    !cells[a] ||
    !cells[b] ||
    plan?.marks[a] === "-" ||
    plan?.marks[b] === "-"
  )
    return null;
  const locked = plan && !world.unlocked ? plan : null;
  if (runs.some((r) => r.slice(1).includes(a) || r.slice(1).includes(b)))
    return null;
  if (
    locked &&
    !locked.groups.some(
      (group) => group.ids.includes(a) && group.ids.includes(b),
    )
  )
    return null;
  const g = plan?.g ?? frame(large);
  const [t, n] = cells[a],
    [u, m] = cells[b];
  const result = cells.slice();
  if (mode === "numbers") {
    if (!m || !n || m === n || locked?.numbers || locked?.spiral) return null;
    result[a] = [t, m];
    result[b] = [u, n];
  } else {
    if (t === u && !(world.unlocked && plan?.lakes === 2 && t === 9))
      return null;
    if (
      mode === "terrain" ||
      locked?.numbers ||
      locked?.spiral ||
      world.letters
    ) {
      if (productive(t) !== productive(u) || !!m !== !!n) return null;
      result[a] = [u, n];
      result[b] = [t, m];
    } else {
      result[a] = cells[b];
      result[b] = cells[a];
    }
  }
  for (const i of [a, b]) {
    const [kind, value] = result[i];
    if (
      (kind === 1 && pips(value) === 5) ||
      (locked && !locked.allowed(i, value, kind)) ||
      g.neighbors[i].some((j) => conflicts(value, result[j][1]))
    )
      return null;
  }
  if (
    plan?.lakes === 2 &&
    world.unlocked &&
    mode !== "numbers" &&
    (t === 9 || u === 9)
  ) {
    const first = primaryLake(world);
    return {
      ...world,
      cells: result,
      primaryLake: first === a ? b : first === b ? a : first,
    };
  }
  if (plan?.villages && world.unlocked && mode !== "numbers") {
    const villageOrigins = (world.villageOrigins ?? g.ids).slice();
    [villageOrigins[a], villageOrigins[b]] = [
      villageOrigins[b],
      villageOrigins[a],
    ];
    return { ...world, cells: result, villageOrigins };
  }
  return { ...world, cells: result };
}
function robbers(i, three) {
  const note =
    "Only the main land area shuffles. Keep the printed numbers, sea, islands and chapter markers as shown.";
  if (i === 0)
    return printed(
      [
        ".AAAd",
        "..AAAA",
        "m..AAAA",
        "-m..AAAA",
        "dm..AAA",
        three ? "dm..A." : "dm..AA",
        three ? "dm..." : "dm..A",
      ],
      three ? "89a3569b42a6b8c43b5" : "89a3563b45a6a8cb29485",
      { A: land(three ? [4, 5, 5, 5, 0] : [5, 6, 5, 5, 0]) },
      note,
    );
  if (i === 1)
    return printed(
      [
        "dmggmd",
        three ? "dgttgth" : "dgttgtd",
        "........",
        ".......",
        three ? ".AAAAAA." : "AAAAAAAA",
        "AAAAAAA",
        three ? "dAAAAA" : "AAAAAA",
      ],
      three ? "656598a3438a2b9b4c" : "4569589a893b3564a82bc",
      { A: land(three ? [4, 2, 4, 4, 4] : [5, 3, 5, 5, 3]) },
      note,
    );
  if (i === 2)
    return printed(
      [
        "AA..g",
        three ? "AA...." : "AAA...",
        "AAA..g.",
        three ? "AAA....-" : "AAAA...-",
        "AAA..g.",
        three ? "AA...." : "AAA...",
        "AA..g",
      ],
      three ? "a85b93a64928c4356" : "2556483a3b694ca985b4",
      { A: land(three ? [3, 4, 4, 3, 3] : [4, 4, 4, 4, 4]) },
      note,
      { fixedNums: [6, 5, 9, 8] },
    );
  return printed(
    [
      "AA..??",
      three ? "AA..???" : "AAA.???",
      "AAA..???",
      three ? "AAA.....-" : "AAAA....-",
      "AAA..???",
      three ? "AA..???" : "AAA.???",
      "AA..??",
    ],
    three ? "386ba9546a39b5842" : "486b953526aba496c835",
    { A: land(three ? [4, 4, 4, 2, 3] : [4, 5, 4, 4, 3]) },
    note,
    { double: three },
  );
}
