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
          () => document.documentElement.scrollWidth <= window.innerWidth,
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
    await click("63 hexes");
    assert.doesNotMatch(
      await page.locator(".mapPanel").innerText(),
      /usual range/,
    );
    const frame = await snap();
    assert.equal(frame.tiles.length, 63);
    await click("Increase players");
    assert.deepEqual(await snap(), frame);
    await choose("sea", 6);
    const start = await snap();
    assert.equal(start.tiles.length, 49);
    await check();
    await click("View setup");
    const dialog = page.getByRole("dialog");
    await click("Shuffle terrain", dialog);
    const mixed = await snap(dialog);
    assert.notDeepEqual(mixed.tiles, start.tiles);
    assert.deepEqual(mixed.discs, start.discs);
    const coast = (map) => map.tiles.map((t) => t === "#6ebed5");
    assert.deepEqual(coast(start), coast(mixed));
    await click("Close", dialog);
    assert.deepEqual(await snap(), mixed);
    await click("Pip balance");
    assert.deepEqual((await snap()).tiles, mixed.tiles);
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
