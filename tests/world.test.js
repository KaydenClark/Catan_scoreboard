import { test } from "node:test";
import assert from "node:assert/strict";
import {
  adjust,
  generate,
  validWorld,
  frame,
  shuffleWorld,
  shufflePips,
  inventory,
  limits,
  discLimit,
  canAdjust,
  discs,
  pips,
} from "../src/world.js";
import { defaults, names } from "../src/model.js";
import { change, view } from "../src/room.js";

// Imported old rooms can exceed current stock. They must still display and
// allow number-only shuffles, even on a board filled entirely with gold.
function goldFixture(large) {
  return {
    large,
    runs: [],
    cells: frame(large).points.map(([x, y]) => [
      1,
      [3, 4, 5, 9, 10, 11, 12][(x * 2 + y * 4) % 7],
    ]),
  };
}
for (const large of [false, true]) {
  const size = large ? 63 : 42;
  test(
    size + " hex pip shuffle keeps every tile, river and number disc",
    () => {
      const stock = (w) => w.cells.map(([, n]) => n).sort((a, b) => a - b);
      const types = (w) => w.cells.map(([t]) => t);
      const custom = adjust(
        adjust(adjust(generate(large), 7, 1), 1, 1, true),
        9,
        1,
      );
      for (const start of [generate(large), custom, goldFixture(large)]) {
        const original = structuredClone(start);
        let current = start;
        for (let i = 0; i < 8; i++) {
          const next = shufflePips(current);
          assert(validWorld(next));
          assert.notDeepEqual(next.cells, current.cells);
          assert.equal(next.large, large);
          assert.deepEqual(types(next), types(original));
          assert.deepEqual(next.runs, original.runs);
          assert.deepEqual(stock(next), stock(original));
          current = next;
        }
        assert.deepEqual(start, original);
      }
    },
  );
  test(
    size + " hex edition uses the correct frame, supply and legal numbers",
    () => {
      const g = frame(large);
      const widths = Array.from(
        { length: 7 },
        (_, r) => g.points.filter(([, y]) => r === y).length,
      );
      assert.deepEqual(
        widths,
        large ? [8, 9, 10, 9, 10, 9, 8] : [5, 6, 7, 6, 7, 6, 5],
      );
      for (let i = 0; i < 30; i++) {
        const w = generate(large);
        assert(validWorld(w));
        assert.deepEqual(
          inventory(w).counts.slice(0, 8),
          large ? [21, 4, 7, 7, 7, 7, 7, 3] : [19, 0, 4, 5, 5, 5, 4, 0],
        );
        assert.deepEqual(
          discs.map((n) => w.cells.filter((c) => c[1] === n).length),
          large
            ? [2, 3, 4, 5, 5, 5, 5, 4, 4, 2]
            : [1, 3, 3, 3, 2, 2, 3, 3, 2, 1],
        );
        for (const [i, j] of g.edges)
          assert(pips(w.cells[i][1]) + pips(w.cells[j][1]) < 10);
        for (const [t, n] of w.cells) {
          assert.equal(Boolean(n), t > 0 && t < 7);
          if (t === 1) assert(pips(n) < 5);
        }
      }
    },
  );
  test(
    size + " hex edits use water, preserve river shapes and round-trip counts",
    () => {
      const original = generate(large);
      let w = original;
      if (large) w = adjust(w, 3, -1);
      const pieces = large
        ? [7, 9, 9, 10, 10, 11, 11, 11, 12, 12, 13, 13]
        : [7, 7, 7, 9, 10, 11, 11, 12, 13];
      const strips = large ? [0, 1, 2] : [0, 1];
      for (const t of pieces) w = adjust(w, t, 1);
      for (const r of strips) w = adjust(w, r, 1, true);
      assert.equal(inventory(w).counts[0], large ? 0 : 3);
      assert(validWorld(w));
      if (!large) assert.equal(adjust(w, 1, 1), null);
      assert.equal(adjust(w, 0, 1, true), null);
      const mixed = shuffleWorld(w);
      assert.notDeepEqual(mixed.cells, w.cells);
      assert.deepEqual(inventory(mixed), inventory(w));
      assert(validWorld(mixed));
      w = mixed;
      for (const r of strips) w = adjust(w, r, -1, true);
      for (const t of pieces) w = adjust(w, t, -1);
      if (large) w = adjust(w, 3, 1);
      assert.deepEqual(inventory(w), inventory(original));
      assert(validWorld(w));
    },
  );
}
test("custom gold-only stock has no red numbers and last productive tile stays", () => {
  let w = generate(false, [41, 1]);
  assert.equal(adjust(w, 1, -1), null);
  w = shufflePips(goldFixture(false));
  assert(validWorld(w));
  assert(w.cells.every(([, n]) => pips(n) < 5));
});
test("discard invalid board data from a room", () => {
  for (const value of [
    undefined,
    null,
    {},
    { cells: [], large: true, runs: [] },
    "board",
  ])
    assert.equal(validWorld(value), false);
  const w = adjust(generate(false), 0, 1, true);
  w.runs[0][1] = 999;
  assert.equal(validWorld(w), false);
  const bad = generate(true);
  bad.cells[2] = [1, 6];
  assert.equal(validWorld(bad), false);
});
test("the shared map survives joining and keeping players and rules", () => {
  const host = crypto.randomUUID(),
    guest = crypto.randomUUID();
  const config = {
    ...defaults(),
    players: names.slice(0, 6).map((color) => ({ name: color, color })),
    active: ["base", "sea"],
    pick: { sea: 8 },
    map: adjust(generate(true), 1, 1, true),
  };
  const g = change(null, host, { type: "start", config });
  const saved = JSON.parse(JSON.stringify(g));
  const claimed = change(saved, guest, {
    type: "claim",
    i: 1,
    name: "Guest",
    round: g.round,
  });
  const reset = change(claimed, host, { type: "reset", round: g.round });
  for (const game of [claimed, reset])
    assert.deepEqual(view(game, guest).config.map, config.map);
});
test("pip shuffle leaves a lone disc in place", () => {
  const w = generate(false, [41, 1]);
  assert.deepEqual(shufflePips(w), w);
});
test("custom maps enforce printed inventory on both sides of edits", () => {
  for (const large of [false, true]) {
    const initial = generate(large);
    let w = initial;
    for (let i = 0; i < 100; i++) {
      const t = 1 + Math.floor(Math.random() * 13),
        delta = Math.random() < 0.55 ? 1 : -1;
      const next = adjust(w, t, delta);
      assert.equal(!!next, canAdjust(w, t, delta));
      w = next ?? w;
      const bag = inventory(w);
      assert(bag.counts.every((n, t) => n <= limits(large)[t]));
      assert(
        discs.every(
          (d, j) =>
            w.cells.filter((c) => c[1] === d).length <= discLimit(large)[j],
        ),
      );
      assert(
        frame(large).edges.every(
          ([a, b]) => !w.cells[a][1] || w.cells[a][1] !== w.cells[b][1],
        ),
      );
    }
    assert.equal(adjust(initial, 3, 1), null);
    assert.equal(adjust(initial, 14, 1), null);
    assert.equal(adjust(initial, 15, 1), null);
    if (!large) {
      assert.equal(adjust(initial, 3, -1), null);
      assert.equal(adjust(initial, 2, 1, true), null);
    } else assert.equal(adjust(initial, 1, 1), null);
  }
});
