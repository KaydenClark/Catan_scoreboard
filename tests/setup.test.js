import { test } from "node:test";
import assert from "node:assert/strict";
import { fishingSites, fishValues, oilSites } from "../src/placements.js";
import { configure } from "../src/setup.js";
import { defaults, profile } from "../src/model.js";
import {
  planFor,
  rollPlan,
  unlockPlan,
  swapTiles,
  primaryLake,
  mayShufflePips,
  shuffleTerrain,
  validPlan,
} from "../src/boards.js";
import {
  adjust,
  generate,
  shuffleWorld,
  shufflePips,
  frame,
} from "../src/world.js";
import { coastState, vertices, printedEdges, edgeId } from "../src/coast.js";

const players = (n) =>
  Array.from({ length: n }, (_, i) => ({ name: "Player " + (i + 1) }));
const sea = (i, n) =>
  planFor({
    ...defaults(),
    players: players(n),
    active: ["base", "sea"],
    pick: { sea: i },
  });
const discs = (w) =>
  w.cells
    .map((c) => c[1])
    .filter(Boolean)
    .sort((a, b) => a - b);
test("every printed anchor is on an actual coastline, with a gap between ports", () => {
  const expected = [
    [8, 9, 11],
    [9, 9, 11],
    [8, 9, 11],
    [8, 9, 11],
    [6, 6, 8],
    [9, 9, 11],
    [9, 9, 9],
    [9, 9, 11],
  ];
  for (let i = 0; i < 8; i++)
    for (let n = 3; n <= 5; n++) {
      const p = sea(i, n),
        w = rollPlan(p),
        c = coastState(p.g, w, p);
      assert.equal(c.ports.length, expected[i][n - 3], p.id);
      assert.equal(c.markers.length, printedEdges(p).length, p.id);
      const points = c.ports.flatMap((m) => vertices(p.g, m));
      assert.equal(new Set(points).size, points.length, p.id);
      if (i === 4) assert.equal(c.rewards.length, n > 4 ? 16 : 12);
      const modified = { ...w, ports: c.ports.slice(1).map(edgeId) };
      const open = coastState(p.g, modified, p, true)
        .markers.filter((m) => m.kind === "open")
        .map(edgeId);
      assert(
        open.includes(edgeId(c.ports[0])),
        p.id + " cannot restore a port",
      );
      assert(c.rewards.every((m) => !open.includes(edgeId(m))));
      for (const updated of [
        rollPlan(p, modified),
        rollPlan(p, modified, true),
        shuffleTerrain(modified, p),
      ]) {
        assert.deepEqual(
          coastState(p.g, updated, p).ports.map(edgeId),
          modified.ports,
          p.id,
        );
      }
    }
});
test("custom ports avoid other ports, even when attached to another hex", () => {
  const w = generate(false),
    g = frame(false);
  const choice = coastState(g, w, null, true).markers[0];
  w.ports = [edgeId(choice)];
  const { markers } = coastState(g, w, null, true);
  const used = vertices(g, choice);
  for (const m of markers.slice(1))
    assert(vertices(g, m).every((v) => !used.includes(v)));
  assert.deepEqual(shufflePips(w).ports, w.ports);
  assert.equal(shuffleWorld(w).ports, undefined);
});
test("custom disc stock survives every shuffle", () => {
  for (const large of [true, false]) {
    const w = adjust(generate(large), 2, large ? -1 : 1);
    for (let i = 0; i < 8; i++)
      assert.deepEqual(discs(shuffleWorld(w)), discs(w));
  }
});
test("unlocking a lettered extension board reveals a playable disc layout", () => {
  for (const key of [1, 3]) {
    const p = planFor({
      ...defaults(),
      players: players(5),
      active: ["base", "trade"],
      pick: { trade: key },
    });
    const w = rollPlan(p),
      free = unlockPlan(p, w);
    assert(free.unlocked && !free.letters && validPlan(p, free));
    assert.equal(discs(free).length, 28);
    assert(mayShufflePips(p, free));
    assert.deepEqual(discs(rollPlan(p, free, true)), discs(free));
    assert.deepEqual(
      w.cells.map((c) => c[0]),
      free.cells.map((c) => c[0]),
    );
  }
});
test("switching sizes and scenarios restores edited boards and keeps a chosen goal", () => {
  const history = new Map();
  let c = defaults();
  const pick = (patch) => (c = configure(c, patch, history));
  pick({ players: players(3), goal: 19, boardSize: 5 });
  assert.equal(c.layout.cells.length, 30);
  const base = c.layout;
  pick({ active: ["base", "sea"], pick: { sea: 1 } });
  const large = c.layout;
  assert.equal(large.id, "sea-1-5");
  pick({ boardSize: 3 });
  assert.equal(c.layout.id, "sea-1-3");
  pick({ boardSize: 5, players: players(4) });
  assert.deepEqual(c.layout, large);
  pick({ custom: true, mapKey: "world" });
  assert.equal(c.map.cells.length, 63);
  pick({ mapKey: "base" });
  assert.deepEqual(c.layout, base);
  assert.equal(profile(c).goal, 19);
  assert.equal(c.map, null);
  pick({ custom: false });
  assert.deepEqual(c.layout, large);
});
test("auto-selected two-player rules yield to Explorers without removing manual variants", () => {
  const history = new Map();
  let c = defaults();
  const pick = (patch) => (c = configure(c, patch, history));
  pick({ players: players(2) });
  assert(c.extra.includes("two"));
  pick({ active: [...c.active, "explore"] });
  assert.deepEqual(c.active, ["base", "explore"]);
  assert.deepEqual(profile(c).issues, []);
  pick({ active: ["base"] });
  assert(c.extra.includes("two"));
  pick({ players: players(4) });
  assert.deepEqual(c.active, ["base"]);
  pick({ active: ["base", "trade"], extra: ["events"] });
  pick({ players: players(2) });
  pick({ players: players(3) });
  assert.deepEqual(c.extra, ["events"]);
  assert(c.active.includes("trade"));
});
test("unambiguous names after adding an expansion to a house rule", () => {
  const c = {
    ...defaults(),
    custom: true,
    active: ["base", "city"],
    add: [{ label: "merchant", points: 7, mode: "count" }],
  };
  const rows = profile(c).rows;
  assert.equal(
    rows.find((x) => x.id === "custom0").label,
    "merchant (house rule)",
  );
  assert.equal(rows.find((x) => x.id === "merchant").label, "Merchant");
  assert.equal(
    profile({ ...c, active: ["base"] }).rows.at(-1).label,
    "merchant",
  );
});

test("Fishermen keeps lake numbers with the tile and fishing grounds on the frame", () => {
  const p = planFor({
    ...defaults(),
    players: players(5),
    active: ["base", "trade"],
    pick: { trade: 1 },
  });
  // A fixed legal deal where the first lake can move past the second
  // without putting an equal or red number next to another.
  const w = {
    ...unlockPlan(p, rollPlan(p)),
    cells: [
      [3, 10],
      [2, 9],
      [5, 3],
      [4, 5],
      [5, 11],
      [3, 8],
      [4, 11],
      [5, 11],
      [6, 6],
      [9, 0],
      [5, 5],
      [2, 3],
      [2, 8],
      [3, 3],
      [2, 12],
      [4, 6],
      [3, 2],
      [6, 8],
      [6, 10],
      [9, 0],
      [3, 4],
      [5, 9],
      [4, 10],
      [4, 4],
      [5, 9],
      [6, 12],
      [2, 5],
      [6, 2],
      [3, 6],
      [4, 4],
    ],
  };
  const first = primaryLake(w),
    second = w.cells.findIndex((c, i) => c[0] === 9 && i !== first);
  assert.equal(primaryLake(swapTiles(w, p, first, second)), second);
  const moved = swapTiles(w, p, first, 29);
  assert.equal(primaryLake(moved), 29);
  assert.equal(moved.cells[second][0], 9);
  assert.equal(fishingSites(p).length, 8);
  assert.deepEqual(
    fishValues(p, moved)
      .slice()
      .sort((a, b) => a - b),
    [4, 5, 5, 6, 8, 9, 9, 10],
  );
  assert.deepEqual(moved.grounds, rollPlan(p, moved, true).grounds);
});
test("Oil Springs starts with printed overlays, then ranks variable pasture and forest sites", () => {
  for (const n of [4, 5]) {
    const plan = planFor({
      ...defaults(),
      active: ["base", "oil"],
      players: players(n),
    });
    let world = rollPlan(plan);
    if (n === 4)
      assert.deepEqual(oilSites(plan, world.cells).numbers, {
        7: 5,
        6: 10,
        14: 9,
      });
    for (let k = 0; k < 8; k++) {
      world = rollPlan(plan, world);
      const sites = oilSites(plan, world.cells);
      const types = Object.keys(sites.numbers)
        .map((i) => world.cells[i][0])
        .sort();
      assert.deepEqual(types, n === 4 ? [3, 4, 7] : [3, 4, 7, 7]);
      for (const i of Object.keys(sites.numbers))
        if (world.cells[i][0] !== 7)
          assert.equal(sites.numbers[i], world.cells[i][1]);
    }
  }
});
