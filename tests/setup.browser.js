// Run after npm run build. This exercises setup only and creates no live rooms.
import assert from "node:assert/strict";
import { preview } from "vite";
import { chromium } from "playwright";
import { options, groups } from "../src/model.js";
const app = await preview({ preview: { host: "127.0.0.1", port: 4263 } });
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
try {
  for (const width of [1280, 390, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: 860 },
      isMobile: width < 600,
      hasTouch: width < 600,
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.route("**/reference/*.pdf", (r) => {
      errors.push("unexpected PDF");
      return r.abort();
    });
    const btn = (name, root = page) =>
      root.getByRole("button", { name, exact: true });
    const click = (name, root) => btn(name, root).click();
    const exp = (k) =>
      page.locator(".exp").filter({ hasText: groups[k] }).click();
    const choose = async (k, i) => {
      await page.locator(".scenarioTrigger").last().click();
      await page
        .locator(".choice")
        .nth(i + Number(k === "sea"))
        .click();
    };
    const snap = (root = page) =>
      root.locator("svg.world").evaluate((el) => ({
        tiles: [...el.querySelectorAll(":scope>path")].map((e) =>
          e.getAttribute("fill"),
        ),
        discs: [...el.querySelectorAll(":scope>g")].map(
          (e) => e.querySelector("text")?.textContent || "",
        ),
      }));
    const check = async () => {
      assert.deepEqual(errors, []);
      assert(
        await page.evaluate(
          (w) => document.documentElement.scrollWidth <= w,
          width,
        ),
        "overflow at " + width,
      );
      for (const name of [
        "Whole map",
        "Shuffle terrain",
        "Pip balance",
        "Edit map",
      ])
        assert(await btn(name).isVisible(), name);
    };
    const visit = async () => {
      await page.goto(app.resolvedUrls.local[0]);
      await btn("View setup").waitFor();
    };
    await visit();
    await exp("sea");
    await click("Decrease players");
    assert.equal(
      await page.locator("nav button").last().innerText(),
      width < 600 ? "Join" : "Join game",
    );
    await click("63 hexes");
    assert.doesNotMatch(
      await page.locator(".mapPanel").innerText(),
      /usual range/,
    );
    const frame = await snap();
    await click("Whole map");
    assert.notDeepEqual(await snap(), frame);
    await click("Undo map change");
    assert.deepEqual(await snap(), frame);
    assert.equal(frame.tiles.length, 63);
    await click("Increase players");
    assert.deepEqual(await snap(), frame);
    await choose("sea", 1);
    assert.equal((await snap()).tiles.length, 56);
    assert.match(await page.locator(".goal").innerText(), /Suggested/);
    const markers = page.locator(".coast .port");
    assert.equal(await markers.count(), 11);
    await click("Edit ports");
    await btn("Remove Port · hex 2 · NW").click();
    assert.equal(await markers.count(), 10);
    await click("Done with ports");
    await click("Pip balance");
    assert.equal(await markers.count(), 10);
    await click("Whole map");
    assert.equal(await markers.count(), 10);
    await click("Edit ports");
    await page.getByRole("button", { name: /^Hex 2 ·/ }).click();
    await click("Add NW");
    await click("Done with ports");
    assert.equal(await markers.count(), 11);
    await click("Match players");
    assert.equal(await markers.count(), 9);
    await choose("sea", 6);
    const start = await snap();
    assert.equal(start.tiles.length, 49);
    await check();
    await click("Zoom in");
    await check();
    await click("Fit map");
    await click("View setup");
    const dialog = page.getByRole("dialog");
    await click("Shuffle terrain", dialog);
    const mixed = await snap(dialog);
    assert.notDeepEqual(mixed.tiles, start.tiles);
    assert.deepEqual(mixed.discs, start.discs);
    const coast = (map) => map.tiles.map((t) => t === "#6ebed5");
    assert.deepEqual(coast(start), coast(mixed));
    await click("Undo map change", dialog);
    assert.deepEqual(await snap(dialog), start);
    await click("Shuffle terrain", dialog);
    const finalMix = await snap(dialog);
    await click("Close", dialog);
    assert.deepEqual(await snap(), finalMix);
    await click("Pip balance");
    assert.deepEqual((await snap()).tiles, finalMix.tiles);
    await click("Whole map");
    assert.deepEqual(coast(await snap()), coast(start));
    await click("Restore printed setup");
    assert.deepEqual(await snap(), start);
    await click("Unlock fixed positions");
    await click("Edit map");
    const cells = page.locator('svg.world>g[role="button"]');
    await cells.nth(0).click();
    await cells.nth(2).click();
    assert.equal((await snap()).tiles[0], "#6ebed5");
    await click("Restore printed setup");
    assert.deepEqual(await snap(), start);
    await click("Increase players");
    await check();
    assert.equal((await snap()).tiles.length, 63);
    await visit();
    await click("Custom game");
    for (const title of ["Scout", "Harbor tax", "Council"]) {
      await page.getByLabel("Category name").fill(title);
      await click("Add");
    }
    const checkboxes = page.locator(".scoreOptions input");
    await checkboxes.last().uncheck();
    await click("Remove Harbor tax");
    assert.equal(await checkboxes.last().isChecked(), false);
    assert.equal(await checkboxes.nth(-2).isChecked(), true);
    await page.getByLabel("Board layout").selectOption("world");
    await click("63 hexes");
    await click("Edit ports");
    const pickLand = page.locator('svg.world>g[role="button"]');
    for (let i = 0; i < 63; i++) {
      await pickLand.nth(i).click();
      if (await page.locator(".portChoices button").count()) break;
    }
    await page.locator(".portChoices button").first().click();
    await click("Done with ports");
    assert.equal(await markers.count(), 1);
    await click("Shuffle terrain");
    assert.equal(await markers.count(), 1);
    await click("Whole map");
    assert.equal(await markers.count(), 0);
    await click("Undo map change");
    assert.equal(await markers.count(), 1);
    await check();
    if (width === 1280) {
      for (const k of Object.keys(options)) {
        await visit();
        if (["conquer", "robbers", "dragon"].includes(k))
          await click("Variants & scenarios");
        await exp(k);
        for (const i of options[k].keys()) {
          await choose(k, i);
          await check();
          await click("Shuffle terrain");
        }
        if (k === "sea") {
          await click("Increase players");
          for (const i of options[k].keys()) {
            await choose(k, i);
            await check();
            await click("Shuffle terrain");
          }
        }
      }
    }
    assert.deepEqual(errors, []);
    console.log(width, "setup passed");
    await page.close();
  }
} finally {
  await browser.close();
  app.httpServer.close();
}
