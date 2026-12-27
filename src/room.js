import { profile, groups, options, variants, names } from "./model.js";
function check(ok, message = "Invalid game settings") {
  if (!ok) throw new Error(message);
}
function clean(s) {
  check(typeof s === "string" && s.length <= 32);
  return s.trim();
}
function validate(c) {
  check(
    c.players.length >= 2 &&
      c.players.length <= 6 &&
      new Set(c.players.map((p) => p.color)).size === c.players.length,
  );
  c.players.forEach((p, i) => {
    check(names.includes(p.color));
    p.name = clean(p.name) || "Player " + (i + 1);
  });
  check(
    c.active.includes("base") &&
      c.active.every((x) => Object.hasOwn(groups, x)) &&
      c.extra.every((x) => Object.hasOwn(variants, x)),
  );
  for (const key of Object.keys(options)) {
    const k = c.pick[key] ?? 0;
    check(Number.isInteger(k) && options[key][k]);
  }
  check(
    Number.isInteger(c.goal) &&
      c.goal >= 0 &&
      c.goal <= 99 &&
      c.add.length <= 20,
  );
  c.add.forEach((x) =>
    check(
      clean(x.label) &&
        Number.isInteger(x.points) &&
        Math.abs(x.points) <= 20 &&
        ["count", "award", "toggle"].includes(x.mode),
    ),
  );
  const p = profile(c);
  check((c.custom || !p.issues.length) && p.rows.length > 0);
}
function fresh(config, host, claims = {}) {
  if (config.active.includes("conquer")) {
    config = { ...config, chapterRules: 2 };
    delete config.legacyChapter;
  }
  const rows = profile(config).rows;
  return {
    config,
    host,
    claims,
    round: crypto.randomUUID(),
    scores: config.players.map(() =>
      Object.fromEntries(rows.map((x) => [x.id, x.initial])),
    ),
    undo: [],
    winner: null,
  };
}
function canUndo({ undo, host, claims }, key) {
  const last = undo.at(-1);
  if (!last) return false;
  if (key === host) return true;
  // Legacy entries did not record the seat. Only the host may undo those.
  return (
    last.key === key && Number.isInteger(last.seat) && claims[last.seat] === key
  );
}
// Keep the original award list through the end of an ongoing campaign round.
function roundConfig(config) {
  return config.active.includes("conquer") && !config.chapterRules
    ? { ...config, legacyChapter: true }
    : config;
}
export function view(game, key) {
  const { host, claims, undo, ...visible } = game;
  const mine = Object.keys(claims).find((i) => claims[i] === key);
  return {
    ...visible,
    config: roundConfig(game.config),
    host: host === key,
    mine: mine === undefined ? -1 : Number(mine),
    taken: Object.keys(claims).map(Number),
    canUndo: canUndo(game, key),
    // A local reveal can be matched to its own Undo without ever sharing hidden totals.
    undoId: undo.at(-1)?.key === key ? undo.at(-1).id : undefined,
  };
}
export function change(game, key, a) {
  check(
    typeof key === "string" && /^[a-f0-9-]{36}$/.test(key),
    "Invalid access key",
  );
  if (!game) {
    check(a.type === "start");
    validate(a.config);
    return fresh(a.config, key);
  }
  const { claims, config, scores, undo } = game,
    { type, i, id } = a,
    host = game.host === key;
  if (type === "read") return game;
  check(
    a.round === game.round,
    "The host reset this game. Refresh your board.",
  );
  if (type === "reset" || type === "close") {
    check(host, "Host only");
    return type === "reset" ? fresh(config, key, claims) : null;
  }
  if (type === "reopen") {
    check(host);
    game.winner = null;
    return game;
  }
  check(game.winner === null, "This game is over.");
  if (type === "finish") {
    check(
      host &&
        Array.isArray(a.winner) &&
        a.winner.length <= scores.length &&
        a.winner.every((j) => Number.isInteger(j) && scores[j]),
    );
    game.winner = a.winner;
    game.undo = [];
    return game;
  }
  if (type === "undo") {
    check(canUndo(game, key), "Only the host or last scorer can undo.");
    game.scores = undo.pop().scores;
    return game;
  }
  check(Number.isInteger(i) && scores[i], "Choose a seat");
  if (type === "claim") {
    check(
      !Object.values(claims).includes(key) && !claims[i],
      "That seat is taken. Choose another.",
    );
    claims[i] = key;
    config.players[i].name = clean(a.name) || config.players[i].name;
    return game;
  }
  if (type === "release") {
    check(host || claims[i] === key, "Host only");
    // A handoff ends this guest's authority even if they reclaim the same seat.
    for (const entry of undo) if (entry.key === claims[i]) delete entry.key;
    delete claims[i];
    return game;
  }
  check(host || claims[i] === key, "You can only edit your seat.");
  if (type === "name") {
    config.players[i].name = clean(a.name) || config.players[i].name;
    return game;
  }
  const row = profile(roundConfig(config)).rows.find((x) => x.id === id);
  check(type === "score" && row && [1, -1].includes(a.delta), "Invalid score");
  const before = scores[i][id] ?? row.initial;
  const next = before + a.delta;
  check(
    next >= 0 && (next <= row.limit || next < before),
    "Score already changed. Please check the board.",
  );
  undo.push({
    id: crypto.randomUUID(),
    key,
    seat: i,
    scores: structuredClone(scores),
  });
  if (undo.length > 25) undo.shift();
  if (next && row.mode === "award") scores.forEach((v) => (v[id] = 0));
  scores[i][id] = next;
  if (next && id === "poor" && "rich" in scores[i]) scores[i].rich = 0;
  if (next && id === "rich" && "poor" in scores[i]) scores[i].poor = 0;
  return game;
}
