// Real browser flows with isolated, in-memory room state. No hosted API calls.
import { createServer } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { change, view } from "../src/room.js";
import books from "../books.json" with { type: "json" };
const app = await createServer({
  server: { host: "127.0.0.1", port: 4273, hmr: false },
});
await app.listen();
const origin = app.resolvedUrls.local[0];
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
const code = "TABLE239",
  errors = [];
const scores = [],
  offline = new Set();
let room,
  hold,
  failAt,
  version = 0;
async function phone(width, url = origin, failFirst = false) {
  const p = await browser.newPage({
    viewport: { width, height: 830 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(6500);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  await p.route("**/*", async (r) => {
    const req = r.request();
    if (req.url().startsWith(origin)) return r.continue();
    if (!req.url().endsWith("/functions/v1/score")) return r.abort();
    const reply = (json, status = 200) =>
      r.fulfill({
        status,
        json,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "content-type",
        },
      });
    if (req.method() === "OPTIONS") return reply({});
    const { room: requested, key, action } = req.postDataJSON();
    if (failFirst) {
      failFirst = false;
      return r.abort("internetdisconnected");
    }
    if (offline.has(p)) return reply({ error: "Offline" }, 503);
    if (action.type === "score") {
      scores.push([action.i, action.id, action.delta]);
      if (hold) await hold.promise;
      if (scores.length === failAt)
        return reply({ error: "Busy room. Try again." }, 409);
    }
    if (action.type !== "start" && (!room || requested !== code))
      return reply({ error: "Room closed or code not found." }, 404);
    try {
      if (room && action.seen != null && action.seen !== version)
        return reply(
          { ...view(room, key), room: code, version, stale: true },
          409,
        );
      room = change(structuredClone(room), key, action);
      if (action.type !== "read") version++;
      return reply(
        room ? { ...view(room, key), room: code, version } : { closed: true },
      );
    } catch (e) {
      return reply({ error: e.message }, 400);
    }
  });
  await p.goto(url);
  return p;
}
const button = (p, name) =>
  p.getByRole("button", { name, exact: true }).first();
const click = (p, name) => button(p, name).click();
async function sync(p) {
  const next = p.waitForResponse(
    (r) =>
      r.request().method() === "POST" &&
      r.url().endsWith("/functions/v1/score") &&
      r.request().postDataJSON().action.type === "read",
  );
  await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await next;
}
async function claim(p, name) {
  await click(p, name);
  await click(p, "Claim seat");
  await p.locator("dialog").waitFor({ state: "hidden" });
  await p.locator(".rank.selected").filter({ hasText: "(you)" }).waitFor();
}
const privateValue = (p, n) =>
  p.waitForFunction(
    (v) =>
      document.querySelector(".private .step b")?.textContent === String(v),
    n,
  );
async function fit(p) {
  const overflow = await p.evaluate(() =>
    [
      ...document.querySelectorAll(
        "html,dialog,.sheet,.score,.rank,.result,.ruleDetail",
      ),
    ]
      .filter((e) => e.scrollWidth > e.clientWidth + 2)
      .map((e) => [e.className, e.clientWidth, e.scrollWidth]),
  );
  assert.deepEqual(overflow, []);
}
try {
  const h = await phone(390);
  await h.route("**/reference/*.pdf", (r) => r.abort());
  const setupLink = async (id, page) => {
    await click(h, "View setup");
    await h
      .locator("dialog summary")
      .filter({ hasText: "Illustrated rules" })
      .click();
    const link = h.locator("dialog .boardReference a");
    assert.equal(await link.getAttribute("href"), books[id] + "#page=" + page);
    await click(h, "Close");
  };
  await click(h, "Variants & scenarios");
  await h.locator(".exp").filter({ hasText: "The Fishermen of CATAN" }).click();
  await setupLink(21, 1);
  await click(h, "Rules");
  assert.match(await h.locator("dialog").innerText(), /Old Shoe/);
  assert.doesNotMatch(await h.locator("dialog").innerText(), /Old Boot/);
  await click(h, "Close");
  await h.reload();
  await h.locator(".exp").filter({ hasText: "Traders & Barbarians" }).click();
  await h.locator(".scenarioTrigger").click();
  await h.locator(".choice").filter({ hasText: "Fishing on Catan" }).click();
  await setupLink(6, 9);
  await h.getByRole("button", { name: /Large.*30 hexes/ }).click();
  await setupLink(7, 5);
  await click(h, "Rules");
  assert.match(await h.locator("dialog").innerText(), /Old Boot/);
  assert.doesNotMatch(await h.locator("dialog").innerText(), /Old Shoe/);
  await click(h, "Close");
  await h.reload();
  await click(h, "Variants & scenarios");
  await h.locator(".exp").filter({ hasText: "Oil Springs" }).click();
  const oilGuide = async (page) => {
    await setupLink(20, page);
    await click(h, "Rules");
    assert.match(
      await h.locator("dialog").innerText(),
      page === 1 ? /Printed setup/ : /Variable setup/,
    );
    await click(h, "Close");
  };
  await oilGuide(1);
  await click(h, "Whole map");
  await oilGuide(3);
  await click(h, "Restore printed setup");
  await oilGuide(1);
  await h.getByRole("button", { name: /Large.*30 hexes/ }).click();
  await oilGuide(4);
  await h.reload();
  await h.locator(".exp").filter({ hasText: "Cities & Knights" }).click();
  await click(h, "Rules");
  const headings = h.locator("article.guide h3");
  assert.deepEqual(await headings.allTextContents(), [
    "Base game",
    "Cities & Knights",
  ]);
  await click(h, "All expansions");
  assert((await headings.count()) > 10);
  await click(h, "Close");
  await click(h, "Variants & scenarios");
  await h
    .locator(".exp")
    .filter({ hasText: "Legend of the Conquerors" })
    .click();
  assert.match(await h.locator("#help-city").textContent(), /chapter/);
  assert.doesNotMatch(
    await h.locator("#help-base").textContent(),
    /Largest Army/,
  );
  await click(h, "Rules");
  const chapter = h.locator("dialog");
  assert.match(await chapter.innerText(), /2 settlements and 1 city/);
  assert.match(await chapter.innerText(), /Hero Track/);
  assert.doesNotMatch(await chapter.innerText(), /metropolis|Constitution/i);
  await click(h, "Close");
  await h.locator(".scenarioTrigger").click();
  await h.locator(".choice").nth(2).click();
  await click(h, "Rules");
  assert.match(await chapter.innerText(), /1 settlement and 1 city/);
  assert.match(await chapter.innerText(), /Constitution/);
  await click(h, "Close");
  await h.reload();
  await click(h, "Custom game");
  await h.locator(".exp").filter({ hasText: "Seafarers" }).click();
  await h.locator(".scenarioTrigger").click();
  await h.locator(".choice").nth(2).click();
  await h.getByRole("button", { name: /Large.*6 islands/ }).click();
  await h
    .locator(".scoreOptions label")
    .filter({ hasText: "New islands" })
    .click();
  await click(h, "Increase goal");
  await click(h, "Increase goal");
  assert.match(
    await h.locator(".scenarioTrigger").innerText(),
    /Six Islands.*Goal 15 VP/s,
  );
  await click(h, "Rules");
  const customGuide = await h.locator("dialog").innerText();
  assert.match(customGuide, /Your goal · 15 VP/);
  assert.match(customGuide, /Scoring is off for New islands/);
  assert.match(customGuide, /Printed scenario · The Six Islands/);
  assert.match(customGuide, /5–6 players/);
  await click(h, "Close");
  await h.reload();
  await click(h, "Custom game");
  const custom = "A".repeat(32);
  await h.getByLabel("Category name").fill(custom);
  await h.getByLabel("Points", { exact: true }).fill("-2");
  await h.getByLabel("Control type").selectOption("toggle");
  await click(h, "Add");
  await click(h, "Start game");
  await h.locator(".code").waitFor();
  await click(h, "Close");
  const link = origin + "#room=" + code;
  const recovered = await phone(320, link + "&recover=" + room.host, true);
  await button(recovered, "Try again").waitFor();
  assert.equal(recovered.url(), origin);
  await click(recovered, "Try again");
  await button(recovered, "Reset").waitFor();
  await recovered.close();
  const p = await phone(320, link);
  await claim(p, "Player 2");
  offline.add(p);
  await sync(p);
  await button(p, "Retry now").waitFor();
  offline.delete(p);
  await click(p, "Retry now");
  await button(p, "Retry now").waitFor({ state: "hidden" });
  // Fill the other seats. A spectator can still read rules and watch.
  const fillSeats = (type) =>
    room.config.players.forEach((_, i) => {
      if (i === 1) return;
      room = change(room, type === "claim" ? crypto.randomUUID() : room.host, {
        type,
        round: room.round,
        i,
        name: "",
      });
      version++;
    });
  fillSeats("claim");
  const viewer = await phone(320, link);
  await viewer.locator("dialog").waitFor();
  assert.match(
    await viewer.locator("dialog").innerText(),
    /Every seat is taken/,
  );
  await click(viewer, "View scoreboard");
  assert(await button(viewer, "Increase Cities").isDisabled());
  assert(await button(viewer, "Undo").isDisabled());
  assert.equal(await viewer.locator(".private").count(), 0);
  await click(viewer, "Rules");
  await fit(viewer);
  await viewer.close();
  fillSeats("release");
  await p.locator(".help").filter({ hasText: custom }).click();
  const text = await p.locator("dialog").innerText();
  assert.match(text, /House rule/);
  assert.match(text, /-2 VP/);
  assert.match(text, /Toggle/);
  assert.doesNotMatch(text, /Base game/);
  await fit(p);
  await click(p, "Close");
  await p.locator(".help").filter({ hasText: "Cities" }).click();
  assert.match(
    await p.locator(".ruleDetail").innerText(),
    /upgrade gains 1 VP/,
  );
  await click(p, "Close");
  await p.locator(".private summary").click();
  await click(p, "Increase hidden points");
  await privateValue(p, 1);
  await click(p, "Leave");
  assert.match(
    await p.locator("dialog").innerText(),
    /keeps your seat reserved/,
  );
  await click(p, "Leave game");
  await click(p, "Join game");
  await p.getByLabel("Room code").fill(code);
  await click(p.locator("dialog"), "Join game");
  await button(p, "My seat").waitFor();
  await p.reload();
  await p.locator(".private summary").click();
  await privateValue(p, 1);
  // Pause the server. Taps must update counters immediately but never
  // declare victory before the corresponding score changes are accepted.
  hold = Promise.withResolvers();
  for (let n = 0; n < 4; n++) await click(p, "Increase Cities");
  const cities = p.locator(".score").filter({ hasText: "Cities" });
  assert.equal(await cities.locator(".step b").innerText(), "4");
  assert.match(await cities.innerText(), /Saving/);
  assert(await button(p, "Reveal one VP").isDisabled());
  assert(await button(p, "My seat").isDisabled());
  assert.equal(await p.locator(".result").count(), 0);
  await click(p, "Increase Settlements");
  await click(p, "Decrease Cities");
  hold.resolve();
  hold = null;
  await p
    .getByText("Saving…", { exact: true })
    .first()
    .waitFor({ state: "hidden" });
  assert.deepEqual(scores, [
    ...Array.from({ length: 4 }, () => [1, "cities", 1]),
    [1, "settle", 1],
    [1, "cities", -1],
  ]);
  assert.equal(room.scores[1].cities, 3);
  await click(p, "Undo");
  await p.locator(".result").waitFor();
  assert.equal(room.scores[1].cities, 4);
  assert.equal(room.scores[1].settle, 3);
  // A conflict stops the queue at that precise tap.
  hold = Promise.withResolvers();
  failAt = scores.length + 2;
  for (let n = 0; n < 3; n++) await click(p, "Decrease Cities");
  hold.resolve();
  hold = null;
  const alert = p.getByRole("alert");
  await alert.waitFor();
  assert.match(await alert.innerText(), /Busy room.*1 later tap was not sent/);
  assert.equal(scores.length, failAt);
  assert.equal(room.scores[1].cities, 3);
  assert.equal(await cities.locator(".step b").innerText(), "3");
  await alert.click();
  hold = Promise.withResolvers();
  await click(p, "Reveal one VP");
  assert(await button(p, "Reveal one VP").isDisabled());
  assert(await button(p, "Increase Cities").isDisabled());
  hold.resolve();
  hold = null;
  await privateValue(p, 0);
  assert.equal(scores.filter(([, id]) => id === "card").length, 1);
  await click(p, "Undo");
  await privateValue(p, 1);
  assert.equal(room.scores[1].card, 0);
  await click(p, "Increase hidden points");
  await privateValue(p, 2);
  for (const n of [1, 0]) {
    await click(p, "Reveal one VP");
    await privateValue(p, n);
  }
  for (const n of [1, 2]) {
    await click(p, "Undo");
    await privateValue(p, n);
  }
  assert.equal(room.scores[1].card, 0);
  await click(p, "Increase Cities");
  await sync(h);
  await click(p, "Edit name");
  await p.getByLabel("Your name").fill("Draft");
  await click(h, "Seats");
  await click(h, "Free");
  await button(h, "Free").waitFor({ state: "hidden" });
  await click(h, "Close");
  await sync(p);
  await button(p, "Join").waitFor();
  await p.locator("dialog").waitFor({ state: "hidden" });
  assert.match(await alert.innerText(), /seat was released/);
  await alert.click();
  assert(await button(p, "Undo").isDisabled());
  await click(p, "Join");
  await claim(p, "Player 2");
  await privateValue(p, 0);
  await p.locator(".private summary").click();
  await click(p, "Increase hidden points");
  await click(p, "My seat");
  assert(await button(p, "Player 3").isDisabled());
  await click(p, "Release my seat");
  await claim(p, "Player 2");
  await privateValue(p, 0);
  await click(p, "Edit name");
  await p.getByLabel("Your name").fill("M".repeat(32));
  // A remote edit should refresh scores without overwriting a draft name.
  await click(h, "Increase Settlements");
  await h
    .getByText("Saving…", { exact: true })
    .first()
    .waitFor({ state: "hidden" });
  await sync(p);
  assert.equal(await p.getByLabel("Your name").inputValue(), "M".repeat(32));
  await click(p, "Save name");
  await p.locator("dialog").waitFor({ state: "hidden" });
  await sync(h);
  await click(h, "End game");
  await click(p, "Increase Cities");
  await button(p, "Undo").waitFor();
  await p
    .locator(".score")
    .filter({ hasText: "Cities" })
    .getByText("Saving…")
    .waitFor({ state: "hidden" });
  await click(h.locator("dialog"), "Confirm result");
  await h.getByRole("alert").filter({ hasText: "table changed" }).waitFor();
  assert.equal(room.winner, null);
  await h.getByRole("alert").click();
  await click(h, "End game");
  await h.locator("dialog .seat input").nth(1).check();
  await click(h.locator("dialog"), "Confirm result");
  await h.locator(".result").filter({ hasText: "wins!" }).waitFor();
  await sync(p);
  await p.locator(".result").filter({ hasText: "wins!" }).waitFor();
  await fit(p);
  await fit(h);
  // The host can reset the round while a guest is still scoring. Never
  // replay those taps against the new starting board.
  await click(h, "Reopen game");
  await button(h, "Reopen game").waitFor({ state: "hidden" });
  await sync(p);
  await button(p, "My seat").waitFor();
  const round = room.round;
  const previousTaps = scores.length;
  await sync(h);
  hold = Promise.withResolvers();
  for (let n = 0; n < 3; n++) await click(p, "Increase Cities");
  await click(h, "Reset");
  await click(h, "Keep players and rules");
  await h.locator("dialog").waitFor({ state: "hidden" });
  assert.notEqual(room.round, round);
  hold.resolve();
  hold = null;
  await alert.waitFor();
  assert.match(
    await alert.innerText(),
    /host reset.*2 later taps were not sent/i,
  );
  await sync(p);
  await p.waitForFunction(
    () => document.querySelector(".sheet > .bar > b")?.textContent === "2 VP",
  );
  assert.equal(scores.length, previousTaps + 1);
  assert.equal(room.scores[1].cities, 0);
  await p.close();
  await click(h, "Reset");
  await click(h, "New game");
  await click(h, "Custom game");
  await h.getByLabel("Category name").fill("Merchant");
  await h.getByLabel("Points", { exact: true }).fill("7");
  await click(h, "Add");
  await h.locator(".exp").filter({ hasText: "Cities & Knights" }).click();
  const override = "Merchant (house rule)";
  const categories = await h.locator(".scoreOptions").innerText();
  assert(categories.includes(override));
  await click(h, "Start game");
  await h.locator(".code").waitFor();
  await click(h, "Close");
  await click(h, "Increase " + override);
  await h.getByText("Saving…", { exact: true }).waitFor({ state: "hidden" });
  assert.equal(room.scores[0].custom0, 1);
  assert.equal(room.scores[0].merchant, 0);
  await click(h, "Merchant");
  await button(h, "Merchant").and(h.locator('[aria-pressed="true"]')).waitFor();
  assert.equal(room.scores[0].merchant, 1);
  assert.equal(room.scores[0].custom0, 1);
  assert.equal(await h.locator(".sheet > .bar > b").innerText(), "11 VP");
  await fit(h);
  await click(h, "Reset");
  await click(h, "New game");
  await click(h, "Custom game");
  await click(h, "Decrease players");
  await click(h, "Decrease players");
  await h.getByLabel("Points", { exact: true }).fill("20");
  for (let i = 1; i <= 20; i++) {
    await h.getByLabel("Category name").fill("Counter " + i);
    await click(h, "Add");
  }
  await h.getByLabel("Category name").fill("Counter 21");
  assert(await button(h, "Add").isDisabled());
  await click(h, "Start game");
  await h.locator(".code").waitFor();
  await click(h, "Close");
  assert.equal(room.config.players.length, 2);
  assert.equal(room.config.add.length, 20);
  hold = Promise.withResolvers();
  const plus = button(h, "Increase Counter 20");
  for (let n = 0; n < 99; n++) await plus.click();
  assert(await plus.isDisabled());
  hold.resolve();
  hold = null;
  await h
    .getByText("Saving…", { exact: true })
    .waitFor({ state: "hidden", timeout: 20000 });
  assert.equal(room.scores[0].custom19, 99);
  assert.equal(await h.locator(".sheet > .bar > b").innerText(), "1982 VP");
  await fit(h);
  assert.deepEqual(errors, []);
  console.log(
    "Fishermen and Oil guides, chapter tips, recovery, spectator, rejoin, queued taps, conflicts, stale round, private reveal, release, draft name, 320px winner, duplicate Merchant and two-player 20-counter limit passed.",
  );
} finally {
  hold?.resolve();
  await browser.close();
  await app.close();
}
