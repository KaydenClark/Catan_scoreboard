import { test } from "node:test";
import assert from "node:assert/strict";
import { defaults, groups, options, profile } from "../src/model.js";
import {
  conflicts,
  generate,
  frame,
  terrainCost,
  spread,
  adjust,
  pips,
} from "../src/world.js";
import {
  planFor,
  rollPlan,
  swapTiles,
  mayShufflePips,
  shuffleTerrain,
  validPlan,
  freeBoard,
} from "../src/boards.js";
import { scoreHelp, scoreValue, methods } from "../src/scoreHelp.js";
import { change, view } from "../src/room.js";

function game(k, i, count = 4) {
  const c = defaults();
  c.custom = true;
  if (k !== "base") c.active.push(k);
  c.pick[k] = i;
  c.players = Array(count);
  return c;
}
const types = (w) => w.cells.map((c) => c[0]);
const numbers = (w) => w.cells.map((c) => c[1]);
function checkLayout(p, w) {
  assert(validPlan(p, w), p.id);
  for (const [a, b] of p.g.edges)
    assert(
      !conflicts(w.cells[a][1], w.cells[b][1]),
      p.id + " conflicting numbers at " + a + "," + b,
    );
  for (const [i, [t, n]] of w.cells.entries()) {
    if (!p.moving.includes(i)) assert.equal(t, p.fixedTypes[i], p.id);
    if (p.numbers) assert.equal(n, p.fixedNumbers[i], p.id);
    if (p.moving.includes(i) && t === 1) assert(pips(n) < 5, p.id);
    assert(p.allowed(i, n, t), p.id);
  }
  for (const g of p.groups) {
    const bag = g.tiles.slice();
    if (p.lakes) bag.push(...Array(p.lakes).fill(9));
    if (p.soccer) bag.push(15);
    assert.deepEqual(g.ids.map((i) => w.cells[i][0]).sort(), bag.sort(), p.id);
    if (g.pool && !p.canal)
      assert.deepEqual(
        g.ids
          .map((i) => w.cells[i][1])
          .filter(Boolean)
          .sort(),
        g.pool.slice().sort(),
        p.id,
      );
  }
}
test("variable setups preserve zones, fixed water, disc restrictions and face-down pieces", () => {
  for (const k of [
    "base",
    "trade",
    "sea",
    "dragon",
    "robbers",
    "explore",
    "conquer",
    "soccer",
    "crop",
    "oil",
  ]) {
    for (const i of (options[k] ?? [0]).keys()) {
      for (const count of [3, 4, 5, 6]) {
        if (count > 4 && ["soccer", "crop", "dragon", "robbers"].includes(k))
          continue;
        const c = game(k, i, count),
          p = planFor(c);
        if (k === "sea" && i === 8) {
          assert.equal(p, null);
          continue;
        }
        assert(p, k + " " + i);
        const w = rollPlan(p);
        checkLayout(p, w);
        const mixed = shuffleTerrain(w, p);
        assert.deepEqual(numbers(mixed), numbers(w));
        assert.notDeepEqual(types(mixed), types(w), p.id);
        checkLayout(p, mixed);
        const tiles = rollPlan(p, w);
        checkLayout(p, tiles);
        const discs = rollPlan(p, tiles, true);
        checkLayout(p, discs);
        assert.deepEqual(types(tiles), types(discs));
        assert.deepEqual(numbers(tiles).sort(), numbers(discs).sort());
        if (!mayShufflePips(p, tiles)) assert.deepEqual(discs, tiles);
      }
    }
  }
});
test("a selected scenario controls the map even if Seafarers has no scenario", () => {
  const c = game("sea", null);
  assert(freeBoard(c));
  c.active.push("trade");
  c.pick.trade = 2;
  assert(!freeBoard(c));
  assert.equal(planFor(c).runs.length, 2);
  c.pick.sea = 1;
  assert.equal(planFor(c).id, "sea-1-4");
  assert(planFor(game("conquer", 1)).seed);
});
test("manual swaps protect coasts, printed numbers, regions, river strips and matching neighbors", () => {
  const p = planFor(game("trade", 4)),
    w = rollPlan(p);
  const group = p.groups[0].ids;
  const i = group[0],
    j = group.find((k) => w.cells[k][0] !== w.cells[i][0]);
  assert.equal(swapTiles(w, p, i, p.groups[1].ids[0]), null);
  assert.equal(swapTiles(w, p, i, j, "numbers"), null);
  const next = swapTiles(w, p, i, j);
  assert.deepEqual(numbers(next), numbers(w));
  assert.equal(next.cells[i][0], w.cells[j][0]);
  assert.equal(next.cells[j][0], w.cells[i][0]);
  const four = planFor(game("sea", 1)),
    sea = rollPlan(four);
  assert.equal(swapTiles(sea, four, 0, 1), null);
  const map = adjust(generate(false), 1, 1, true);
  assert.equal(
    swapTiles(
      map,
      null,
      map.runs[0][1],
      map.cells.findIndex((c) => !c[0]),
    ),
    null,
  );
  const fixture = {
    large: false,
    runs: [],
    cells: frame(false).ids.map(() => [0, 0]),
  };
  fixture.cells[0] = [2, 3];
  fixture.cells[1] = [3, 4];
  fixture.cells[9] = [4, 3];
  assert.equal(swapTiles(fixture, null, 1, 9), null);
  assert.equal(swapTiles(fixture, null, 1, 9, "numbers"), null);
  const moved = swapTiles(fixture, null, 0, 1, "numbers");
  assert.deepEqual(types(moved), types(fixture));
  assert.deepEqual(moved.cells.slice(0, 2), [
    [2, 4],
    [3, 3],
  ]);
  const water = swapTiles(fixture, null, 0, 10);
  assert.deepEqual(water, null);
  assert.deepEqual(swapTiles(fixture, null, 0, 22).cells[22], [2, 3]);
});
test("reduce clumps without shuffling land into water", () => {
  const g = frame(false),
    types = g.ids.map((i) => (i < 6 ? 3 : i < 12 ? 4 : i < 18 ? 5 : 0));
  const before = terrainCost(g, types);
  spread(g, types, [g.ids.slice(0, 18)]);
  assert(terrainCost(g, types) < before);
  assert(types.slice(18).every((t) => t === 0));
});
test("scenario edits persist on the shared board and malformed letter markers are ignored", () => {
  const c = defaults(),
    p = planFor(c),
    key = crypto.randomUUID();
  const board = rollPlan(p);
  c.layout = swapTiles(
    board,
    p,
    board.cells.findIndex((c) => c[0] === 2),
    board.cells.findIndex((c) => c[0] === 3),
  );
  const room = change(null, key, { type: "start", config: c });
  assert.deepEqual(
    view(JSON.parse(JSON.stringify(room)), crypto.randomUUID()).config.layout,
    c.layout,
  );
  assert(validPlan(p, c.layout));
  assert(!validPlan(p, { ...c.layout, letters: [{}] }));
  assert(!validPlan(planFor(game("sea", 1)), c.layout));
});
test("custom scoring explains every suggested category and tracks the selected rules", () => {
  for (const k of Object.keys(groups))
    for (const i of (options[k] ?? [0]).keys()) {
      const c = game(k, i);
      c.extra = ["ports"];
      for (const row of profile(c).all) {
        assert(scoreValue(row));
        assert(scoreHelp(row, c)?.length > 20, row.id);
        assert(!Object.values(methods).includes(scoreHelp(row, c)), row.id);
      }
    }
  const c = game("sea", null);
  const ids = () => profile(c).all.map((r) => r.id);
  assert(!ids().includes("island"));
  assert.match(scoreHelp({ id: "route" }, c), /ships/);
  c.active.push("city", "trade");
  c.extra.push("ports");
  assert(
    ids().includes("printer") &&
      ids().includes("ports") &&
      !ids().includes("army"),
  );
  c.pick.trade = 2;
  assert(ids().includes("rich") && ids().includes("poor"));
  c.active = ["base"];
  assert(
    !ids().includes("rich") &&
      !ids().includes("ports") &&
      ids().includes("army"),
  );
  assert.doesNotMatch(scoreHelp({ id: "route" }, c), /ships/);
  c.add = [{ label: "Table rule", points: -2, mode: "toggle" }];
  const row = profile(c).all.at(-1);
  assert.equal(scoreHelp(row, c), methods.toggle);
  assert.equal(scoreValue(row), "-2 VP");
});
test("Seafarers setup inventories match the player-count tables, with fog counted separately", () => {
  // Columns: sea, gold, hills, forests, pastures, fields, mountains, desert, hidden.
  const cases = [
    [0, 3, [13, 2, 4, 3, 5, 4, 4, 0, 0]],
    [0, 4, [14, 2, 5, 5, 5, 5, 5, 1, 0]],
    [0, 5, [16, 3, 7, 7, 7, 7, 7, 2, 0]],
    [1, 3, [15, 0, 4, 4, 4, 4, 4, 0, 0]],
    [1, 4, [12, 0, 4, 5, 5, 5, 4, 0, 0]],
    [2, 3, [16, 0, 2, 4, 4, 2, 2, 0, 12]],
    [2, 4, [13, 0, 3, 4, 4, 3, 3, 0, 12]],
    [3, 3, [10, 2, 3, 5, 4, 4, 4, 3, 0]],
    [3, 4, [12, 2, 5, 5, 5, 5, 5, 3, 0]],
    [4, 4, [19, 2, 5, 5, 5, 5, 5, 3, 0]],
    [5, 4, [18, 2, 3, 4, 4, 5, 4, 2, 0]],
    [7, 4, [19, 2, 5, 5, 5, 5, 5, 3, 0]],
  ];
  for (const [scenario, count, expected] of cases) {
    const plan = planFor(game("sea", scenario, count));
    const w = rollPlan(plan);
    assert.deepEqual(
      [0, 1, 2, 3, 4, 5, 6, 7, 14].map(
        (t) => w.cells.filter((c) => c[0] === t).length,
      ),
      expected,
      plan.id,
    );
  }
});
test("Printed Pirate Islands begins with its illustrated terrain and allows custom changes", () => {
  for (const n of [3, 4, 5, 6]) {
    const plan = planFor(game("sea", 6, n)),
      start = rollPlan(plan);
    assert.deepEqual(start.cells[0], [1, n > 4 ? 3 : 11]);
    assert.equal(start.cells.length, n > 4 ? 63 : 49);
    assert.equal(start.cells.filter(([t]) => !t).length, n > 4 ? 26 : 19);
    assert.equal(start.cells.filter(([, v]) => v).length, n > 4 ? 32 : 24);
    const water = start.cells.findIndex(([t]) => !t);
    assert.equal(swapTiles(start, plan, 0, water), null);
    const edited = swapTiles({ ...start, unlocked: true }, plan, 0, water);
    assert(edited);
    for (const w of [
      shuffleTerrain(edited, plan),
      rollPlan(plan, edited),
      rollPlan(plan, edited, true),
    ]) {
      assert.deepEqual(w.cells[0], [0, 0]);
      assert.deepEqual(types(w).sort(), types(start).sort());
      assert.deepEqual(numbers(w).sort(), numbers(start).sort());
    }
    assert.deepEqual(rollPlan(plan), start);
  }
});
test("New World terrain shuffle preserves all disc positions, water, landmarks and rivers", () => {
  for (const large of [true, false]) {
    const original = adjust(adjust(generate(large), 1, 1, true), 9, 1);
    const next = shuffleTerrain(original);
    assert.notDeepEqual(types(next), types(original));
    assert.deepEqual(types(next).sort(), types(original).sort());
    assert.deepEqual(numbers(next), numbers(original));
    assert.deepEqual(next.runs, original.runs);
    for (const [i, [t, n]] of next.cells.entries()) {
      if (!n || original.runs.some((r) => r.slice(1).includes(i)))
        assert.equal(t, original.cells[i][0]);
      if (t === 1) assert(pips(n) < 5);
    }
  }
});
test("All preset charts load without a document and reset to the exact setup", () => {
  for (const [key, i, n, size] of [
    ["sea", 1, 5, 56],
    ["sea", 2, 5, 56],
    ["sea", 3, 5, 63],
    ["sea", 4, 5, 63],
    ["sea", 5, 6, 56],
    ["sea", 7, 6, 63],
    ["explore", 1, 4, 49],
    ...[0, 1, 2].flatMap((i) => [
      ["conquer", i, 3, 30],
      ["conquer", i, 4, 43],
    ]),
  ]) {
    const p = planFor(game(key, i, n)),
      initial = rollPlan(p);
    assert.equal(initial.cells.length, size);
    assert.deepEqual(initial.cells, p.seed);
    assert.deepEqual(rollPlan(p), initial);
  }
});
test("cloth village pairs stay on their small islands through custom swaps", () => {
  for (const n of [4, 6]) {
    const plan = planFor(game("sea", 5, n));
    const start = rollPlan(plan);
    const island = +Object.keys(plan.villages)[0],
      water = start.cells.findIndex((c) => !c[0]);
    assert.equal(swapTiles(start, plan, island, water), null);
    const moved = swapTiles({ ...start, unlocked: true }, plan, island, water);
    assert(validPlan(plan, moved));
    assert.equal(moved.villageOrigins[water], island);
    assert.equal(moved.cells[water][0], start.cells[island][0]);
  }
});
