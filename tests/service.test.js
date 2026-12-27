import assert from "node:assert/strict";
import { test } from "node:test";
import { defaults } from "../src/model.js";

// Capture the real Edge Function without opening a socket. Each test supplies
// its own in-memory PostgREST row and uses the same HTTP handler as a phone.
let handler;
const previousDeno = globalThis.Deno;
try {
  globalThis.Deno = {
    env: {
      get: (key) =>
        ({
          SUPABASE_URL: "https://local.invalid",
          SUPABASE_SERVICE_ROLE_KEY: "test",
        })[key],
    },
    serve: (fn) => {
      handler = fn;
    },
  };
  await import("../src/index.js");
} finally {
  if (previousDeno === undefined) delete globalThis.Deno;
  else globalThis.Deno = previousDeno;
}

async function table(t) {
  let row,
    beforeWrite,
    conflicts = 0;
  t.mock.method(globalThis, "fetch", async (url, { method, body }) => {
    const { origin, pathname, searchParams } = new URL(url);
    assert.equal(origin + pathname, "https://local.invalid/rest/v1/rooms");
    if (method === "POST") {
      row = { ...JSON.parse(body), version: 1 };
      return Response.json([row]);
    }
    assert.equal(searchParams.get("code"), "eq." + row.code);
    if (method === "GET") return Response.json([row]);
    assert.equal(method, "PATCH");
    // Another phone can commit between the initial GET and the versioned
    // PATCH. Make that race deterministic without timers or network traffic.
    if (beforeWrite) {
      const commit = beforeWrite;
      beforeWrite = undefined;
      await commit();
    }
    if (searchParams.get("version") !== "eq." + row.version) {
      conflicts++;
      return Response.json([]);
    }
    Object.assign(row, JSON.parse(body));
    return Response.json([row]);
  });

  const host = crypto.randomUUID(),
    guest = crypto.randomUUID();
  async function send(key, action, expected = 200) {
    const response = await handler(
      new Request("https://local.invalid/score", {
        method: "POST",
        body: JSON.stringify({
          room: row?.code,
          key,
          action: { round: row?.state.round, ...action },
        }),
      }),
    );
    const data = await response.json();
    assert.equal(response.status, expected, data.error);
    return data;
  }
  await send(host, { type: "start", config: defaults() });
  const claim = await send(guest, { type: "claim", i: 1, name: "Alice" });
  return {
    host,
    guest,
    send,
    claim,
    intercept: (commit) => {
      beforeWrite = commit;
    },
    conflicts: () => conflicts,
  };
}

const city = { type: "score", i: 1, id: "cities", delta: 1 };
const settlement = { type: "score", i: 0, id: "settle", delta: 1 };

test("stale host Undo returns the current board and preserves the unseen guest score", async (t) => {
  const { host, guest, send } = await table(t);
  const seen = (await send(host, settlement)).version;
  const latest = await send(guest, city);
  const stale = await send(host, { type: "undo", seen }, 409);
  assert.equal(stale.stale, true);
  assert.equal(stale.version, latest.version);
  assert.equal(stale.host, true);
  assert.deepEqual(stale.scores, latest.scores);
  assert.equal(stale.scores[1].cities, 1);
  const undone = await send(host, { type: "undo", seen: stale.version });
  assert.equal(undone.scores[1].cities, 0);
  assert.equal(undone.scores[0].settle, 3);
});

test("a delayed Free action cannot evict the new owner of a seat", async (t) => {
  const { host, guest, send, claim } = await table(t);
  const replacement = crypto.randomUUID();
  await send(guest, { type: "release", i: 1, seen: claim.version });
  await send(replacement, { type: "claim", i: 1, name: "Bob" });
  const stale = await send(
    host,
    { type: "release", i: 1, seen: claim.version },
    409,
  );
  assert.equal(stale.stale, true);
  assert.equal(stale.config.players[1].name, "Bob");
  assert.deepEqual(stale.taken, [1]);
  assert.equal((await send(replacement, city)).mine, 1);
});

test("Finish requires the version the host reviewed before confirming winners", async (t) => {
  const { host, guest, send, claim } = await table(t);
  await send(guest, city);
  const finish = { type: "finish", winner: [0], seen: claim.version };
  const stale = await send(host, finish, 409);
  assert.equal(stale.stale, true);
  assert.equal(stale.winner, null);
  const confirmed = await send(host, {
    ...finish,
    winner: [1],
    seen: stale.version,
  });
  assert.deepEqual(confirmed.winner, [1]);
});

test("a lost PATCH race rechecks seen before attempting Undo again", async (t) => {
  const { host, guest, send, intercept, conflicts } = await table(t);
  const seen = (await send(host, settlement)).version;
  intercept(() => send(guest, city));
  const stale = await send(host, { type: "undo", seen }, 409);
  assert.equal(conflicts(), 1);
  assert.equal(stale.stale, true);
  assert.equal(stale.version, seen + 1);
  const latest = await send(host, { type: "read" });
  assert.deepEqual(latest.scores, stale.scores);
  assert.equal(latest.scores[0].settle, 3);
  assert.equal(latest.scores[1].cities, 1);
});

test("simultaneous Assign taps require a fresh decision before transferring an award", async (t) => {
  const { host, guest, send, claim, intercept } = await table(t);
  const assign = { type: "score", id: "route", delta: 1, seen: claim.version };
  intercept(() => send(host, { ...assign, i: 0 }));
  const stale = await send(guest, { ...assign, i: 1 }, 409);
  assert.equal(stale.stale, true);
  assert.equal(stale.host, false);
  assert.equal(stale.mine, 1);
  assert.equal(stale.canUndo, false);
  assert.equal(stale.scores[0].route, 1);
  assert.equal(stale.scores[1].route, 0);
  const transfer = await send(guest, { ...assign, i: 1, seen: stale.version });
  assert.equal(transfer.scores[0].route, 0);
  assert.equal(transfer.scores[1].route, 1);
});

test("concurrent counter edits retry against the latest scores and apply each tap once", async (t) => {
  const { host, guest, send, claim, intercept, conflicts } = await table(t);
  intercept(() => send(guest, city));
  const both = await send(host, settlement);
  assert.equal(conflicts(), 1);
  assert.equal(both.version, claim.version + 2);
  assert.equal(both.scores[0].settle, 3);
  assert.equal(both.scores[1].cities, 1);
  // A host correction and the player may also touch the same counter.
  intercept(() => send(host, city));
  const same = await send(guest, city);
  assert.equal(conflicts(), 2);
  assert.equal(same.version, both.version + 2);
  assert.equal(same.scores[1].cities, 3);
});
