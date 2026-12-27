import { boardKey, boardSize, freeBoard, planFor, rollPlan } from "./boards.js";
import { generate } from "./world.js";

// Only the current board goes to the room. Keep earlier edits in this setup session.
export function configure(current, patch, history) {
  const next = { ...current, ...patch };
  // Add the two-player rules automatically, but leave deliberate variant choices intact.
  const two = next.players.length === 2 && !next.active.includes("explore");
  const wasTwo =
    current.players.length === 2 && !current.active.includes("explore");
  if (
    two &&
    (!wasTwo ||
      (!current.active.includes("trade") && next.active.includes("trade")))
  ) {
    if (!next.active.includes("trade")) {
      next.active = [...next.active, "trade"];
      next.pick = { ...next.pick, trade: 0 };
      next.autoTrade = true;
    }
    next.extra = [...new Set([...next.extra, "two"])];
  } else if (!two && wasTwo) {
    next.extra = next.extra.filter((x) => x !== "two");
    if (next.autoTrade && next.pick.trade === 0 && !next.extra.length)
      next.active = next.active.filter((k) => k !== "trade");
    delete next.autoTrade;
  }
  if (!next.active.includes("trade")) {
    next.extra = [];
    delete next.autoTrade;
  }
  if (current.layout) history.set(current.layout.id, current.layout);
  if (current.map) history.set("free-" + current.map.large, current.map);
  if (next.mapKey && (!next.custom || boardKey(next) !== next.mapKey))
    delete next.mapKey;
  next.map = null;
  next.layout = null;
  if (freeBoard(next)) {
    const large = boardSize(next) > 4;
    next.map = history.get("free-" + large) ?? generate(large);
  } else {
    const plan = planFor(next);
    if (plan) next.layout = history.get(plan.id) ?? rollPlan(plan);
  }
  return next;
}
