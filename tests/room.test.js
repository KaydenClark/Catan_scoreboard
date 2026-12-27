import { test } from "node:test";
import assert from "node:assert/strict";
import {
  defaults,
  roomSettings,
  profile,
  totals,
  options,
  groups,
  names,
} from "../src/model.js";
import { change, view } from "../src/room.js";
const host = crypto.randomUUID(),
  guest = crypto.randomUUID();
function start(key = "base", index = 0, config = {}) {
  const c = {
    ...defaults(),
    active: [...new Set(["base", key])],
    pick: { [key]: index },
    ...config,
  };
  return change(null, host, { type: "start", config: c });
}
const apply = (g, action, key = host) =>
  change(g, key, { round: g.round, ...action });
const add = (g, id, i = 0, delta = 1, key) =>
  apply(g, { type: "score", id, i, delta }, key);
const scores = (g) => totals(g.config, g.scores);
test("setup and all scenario target values", () => {
  const goals = {
    base: [10],
    sea: [14, 13, 12, 14, 13, 14, 10, 10, 12],
    city: [13],
    trade: [10, 10, 10, 12, 12, 13],
    explore: [17, 8, 12, 15, 15],
    soccer: [11],
    dragon: [14, 12, 18, 13, 18, 18],
    crop: [10],
    robbers: [11, 12, 13, 14],
    conquer: [13, 14, 18],
    helpers: [10],
    friends: [11],
    oil: [12],
    fish: [10],
  };
  assert.deepEqual(Object.keys(groups), Object.keys(goals));
  for (let [k, list] of Object.entries(goals)) {
    assert.equal(list.length, options[k]?.length || 1);
    list.forEach((goal, i) => {
      const active = [...new Set(["base", k])];
      if (["robbers", "dragon"].includes(k)) active.push("sea");
      if (k === "conquer" || (k === "dragon" && i >= 4)) active.push("city");
      const g = start(k, i, { active });
      assert.equal(scores(g)[0].target, goal);
      assert.equal(
        profile(g.config).rows.length,
        Object.keys(g.scores[0]).length,
      );
    });
  }
});
test("exclusive and tied awards, transfer undo and no gold", () => {
  const g = start("trade", 2);
  add(g, "rich");
  add(g, "rich", 1);
  add(g, "poor", 0);
  add(g, "poor", 2);
  assert.deepEqual(
    scores(g).map((p) => p.total),
    [0, 3, 0, 2],
  );
  add(g, "rich", 2);
  assert.equal(g.scores[2].poor, 0);
  apply(g, { type: "undo" });
  assert.equal(g.scores[2].poor, 1);
  assert.equal(g.scores[1].rich, 1);
  add(g, "rich", 1, -1);
  assert.ok(g.scores.every((v) => !v.rich));
  assert.throws(() => add(g, "boot"));
});
test("profiles filter and apply extra goals", () => {
  const g = start("city", 0, {
    active: ["base", "sea", "city", "trade"],
    extra: ["ports"],
  });
  assert.equal(scores(g)[0].target, 17);
  assert.equal(g.scores[0].army, undefined);
  assert.equal(g.scores[0].card, undefined);
  add(g, "merchant");
  add(g, "science");
  add(g, "defend");
  assert.equal(scores(g)[0].total, 7);
  const f = start("trade", 1, { goal: 14 });
  add(f, "boot");
  assert.equal(scores(f)[0].target, 15);
  add(f, "boot", 2);
  assert.equal(scores(f)[0].target, 14);
  const e = start("explore", 4);
  for (const hidden of ["cities", "army", "card", "route", "pirate"])
    assert.equal(e.scores[0][hidden], undefined);
  add(e, "fishBest");
  add(e, "spice");
});
test("special victories, half points and replacement", () => {
  const g = start("sea", 6, { goal: 3 });
  assert.equal(scores(g)[0].eligible, false);
  add(g, "fort");
  assert.ok(scores(g)[0].eligible);
  const w = start("sea", 7);
  for (let i = 0; i < 4; i++) add(w, "wonder");
  assert.ok(scores(w)[0].eligible);
  const f = start("sea", 5);
  add(f, "cloth");
  assert.equal(scores(f)[0].total, 3);
  add(f, "cloth");
  assert.equal(scores(f)[0].total, 4);
  const b = start();
  add(b, "settle", 0, -1);
  add(b, "cities");
  assert.equal(scores(b)[0].total, 3);
});
test("two, six, custom scoring", () => {
  assert.throws(() =>
    start("base", 0, { players: defaults().players.slice(0, 2) }),
  );
  assert.equal(
    start("trade", 0, {
      players: defaults().players.slice(0, 2),
      extra: ["two"],
    }).scores.length,
    2,
  );
  const g = start("base", 0, {
    players: names.slice(0, 6).map((color) => ({ color, name: "" })),
    custom: true,
    add: [{ label: "Table bonus", points: 3, mode: "count" }],
    omit: ["army"],
  });
  add(g, "custom0", 5);
  assert.equal(scores(g)[5].total, 5);
  assert.throws(() => add(g, "army"));
});
test("seat permissions, reset, stale edits and host recovery", () => {
  const g = start();
  apply(g, { type: "claim", i: 1, name: "River" }, guest);
  assert.throws(() => add(g, "settle", 0, 1, guest));
  add(g, "settle", 1, 1, guest);
  assert.throws(() => apply(g, { type: "reset" }, guest));
  assert.ok(!JSON.stringify(view(g, guest)).includes(host));
  assert.throws(() =>
    apply(g, { type: "claim", i: 1, name: "B" }, crypto.randomUUID()),
  );
  apply(g, { type: "finish", winner: [1] });
  assert.throws(() => add(g, "settle"));
  const next = apply(g, { type: "reset" });
  assert.equal(view(next, guest).mine, 1);
  assert.equal(view(next, host).host, true);
  assert.equal(next.config.players[1].name, "River");
  assert.equal(next.scores[1].settle, 2);
  assert.throws(() =>
    change(next, guest, {
      round: g.round,
      type: "score",
      i: 1,
      id: "card",
      delta: 1,
    }),
  );
  apply(next, { type: "release", i: 1 });
  assert.throws(() => add(next, "card", 1, 1, guest));
  assert.equal(apply(next, { type: "close" }), null);
});
test("four boxes without scenarios use only standard Cities & Knights scoring", () => {
  const config = { ...defaults(), active: ["base", "sea", "city", "trade"] };
  const g = change(null, host, { type: "start", config: roomSettings(config) });
  assert.equal(scores(g)[0].target, 13);
  assert.deepEqual(g.scores[0], start("city").scores[0]);
  assert.deepEqual(profile(config).issues, []);
  assert.throws(() => add(g, "island"));
  assert.throws(() => add(g, "poor"));
  const ports = start("trade", 0, { ...config, extra: ["ports"] });
  assert.equal(scores(ports)[0].target, 14);
  add(ports, "ports");
  assert.equal(scores(ports)[0].total, 5);
  assert.equal(profile({ ...config, goal: 15 }).goal, 15);
  const preset = start("sea", 0, { active: config.active, extra: ["ports"] });
  assert.equal(scores(preset)[0].target, 17);
  assert.equal(preset.scores[0].island, 0);
});
test("rules-only rooms retain the new scoring on a legacy server and after a reset", () => {
  const c = {
    ...defaults(),
    active: ["base", "sea"],
    add: [{ label: "Unused", points: 1, mode: "count" }],
    omit: ["army"],
  };
  const wire = roomSettings(c);
  assert.equal(wire.goal, 10);
  assert.equal(wire.pick.sea, null);
  const legacy = { ...wire, pick: {} };
  const g = change(null, host, { type: "start", config: legacy });
  assert.deepEqual(g.scores[0], start().scores[0]);
  assert.equal(scores(g)[0].target, 10);
  assert.deepEqual(apply(g, { type: "reset" }).scores[0], start().scores[0]);
  const old = start("base", 0, { active: ["base", "sea"], pick: {} });
  assert.equal(scores(old)[0].target, 14);
  assert.equal(old.scores[0].island, 0);
});
test("releasing a seat removes all guest undo rights even after reclaiming", () => {
  const g = start();
  apply(g, { type: "claim", i: 0, name: "A" }, guest);
  add(g, "cities", 0, 1, guest);
  add(g, "cities", 0, 1, guest);
  assert.equal(view(g, guest).canUndo, true);
  apply(g, { type: "release", i: 0 });
  assert.equal(view(g, guest).canUndo, false);
  assert.throws(() => apply(g, { type: "undo" }, guest), /last scorer/);
  apply(g, { type: "claim", i: 0, name: "A" }, guest);
  assert.throws(() => apply(g, { type: "undo" }, guest), /last scorer/);
  assert(view(g, host).canUndo);
  apply(g, { type: "undo" });
  assert.throws(() => apply(g, { type: "undo" }, guest), /last scorer/);
  add(g, "cities", 0, 1, guest);
  apply(g, { type: "undo" }, guest);
  assert.equal(g.scores[0].cities, 1);
});
test("campaign scoring follows each chapter and preserves active legacy scores until reset", () => {
  for (let i = 0; i < 3; i++) {
    const game = start("conquer", i, { active: ["base", "conquer", "city"] });
    for (const key of ["tradeMetro", "science", "politics", "constitution"])
      assert.equal(key in game.scores[0], i === 2);
    const initial = scores(game)[0].total;
    for (let n = 0; n < 6 + i; n++) add(game, "hero");
    assert.equal(scores(game)[0].total, initial + 6 + i);
    assert.throws(() => add(game, "hero"));
  }
  const old = start("conquer", 1, { active: ["base", "conquer", "city"] });
  delete old.config.chapterRules;
  for (const row of old.scores) {
    delete row.hero;
    row.science = 0;
  }
  add(old, "science");
  const visible = view(old, host);
  assert.equal(scores(visible)[0].total, scores(visible)[1].total + 2);
  const reset = apply(old, { type: "reset" });
  assert.equal(reset.scores[0].hero, 0);
  assert.equal("science" in reset.scores[0], false);
});
test("variants and limited chits follow selected editions", () => {
  assert.equal(
    start("city", 0, { active: ["base", "city", "trade"], extra: ["events"] })
      .scores.length,
    4,
  );
  assert.throws(() =>
    start("sea", 6, {
      active: ["base", "sea", "trade"],
      extra: ["two"],
      players: defaults().players.slice(0, 2),
    }),
  );
  const label = (c) =>
    profile(c.config).rows.find((x) => x.id === "boot").label;
  assert.equal(label(start("fish")), "Old Shoe");
  assert.equal(label(start("trade", 1)), "Old Boot");
  for (const [k, i, id, cap] of [
    ["dragon", 1, "cache", 2],
    ["robbers", 0, "chit", 2],
    ["robbers", 2, "chit", 1],
  ]) {
    const game = start(k, i, { active: ["base", "sea", k] });
    for (let n = 0; n < cap; n++) add(game, id);
    assert.throws(() => add(game, id));
  }
});
