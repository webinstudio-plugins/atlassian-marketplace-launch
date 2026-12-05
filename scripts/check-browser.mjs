import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const url = name => new URL(name, root);
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const name of ["index", "pricing", "privacy", "terms", "security", "support"]) {
      await page.goto(url("docs/" + name + ".html").href);
      assert.equal(await page.locator("h1").count(), 1);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + " overflow at " + width);
      assert.ok(await page.locator("img").evaluateAll(imgs => imgs.every(img => img.complete && img.naturalWidth > 0)));
    }
  }
  await page.goto(url("docs/index.html").href);
  const seat = page.locator('[name="seats"]');
  const result = page.locator("#estimate strong");
  for (const [count, expected] of [[0,"$0.00"],[10,"$0.00"],[11,"$22.00"],[100,"$200.00"],[101,"$201.60"],[250,"$440.00"],[251,"$441.30"],[500,"$765.00"],[501,"$766.00"],[1000,"$1,265.00"],[1001,"$1,265.80"]]) {
    await seat.fill(String(count));
    assert.equal(await result.innerText(), expected);
  }
  await seat.fill("120");
  await page.locator('[name="cycle"]').selectOption("annual");
  assert.equal(await result.innerText(), "$2,320.00");
  assert.match(await page.locator(".breakdown").innerText(), /\$4,880.00 net value/);
  await page.locator('[name="minutes"]').fill("0");
  assert.match(await page.locator(".breakdown").innerText(), /ROI -100%/);
  for (const [id, price] of [["dealdesk","$3,480.00"],["medcapa","$4,640.00"]]) {
    await page.locator('[name="app"]').selectOption(id);
    assert.equal(await result.innerText(), price);
  }
  for (const invalid of ["", "-1", "2.5"]) {
    await seat.fill(invalid);
    assert.equal(await result.innerText(), "—");
  }
  await seat.fill("10");
  assert.match(await page.locator(".breakdown").innerText(), /no subscription cost/);
  assert.deepEqual(errors, []);
  console.log("Browser checks passed: six pages at four widths, rate boundaries, three apps, annual estimate, ROI and invalid input.");
  if (process.argv.includes("--render-assets")) {
    for (const app of ["shipguard", "dealdesk", "medcapa"]) {
      for (const [kind, width, height] of [["icon",144,144],["banner",1120,548]]) {
        await page.setViewportSize({ width, height });
        const base = "marketplace-assets/" + app + "-" + kind;
        await page.goto(url(base + ".svg").href);
        await page.screenshot({ path: fileURLToPath(url(base + ".png")), omitBackground:true });
      }
    }
    console.log("Rendered six Marketplace PNGs at their native dimensions.");
  }
} finally {
  await browser.close();
}
