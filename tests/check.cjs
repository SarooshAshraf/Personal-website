// Run against an HTTP server hosting site/. Requires Playwright and axe-core.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.argv[2] || "http://127.0.0.1:4137/";
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--disable-dev-shm-usage"],
  });
  try {
    const errors = [];
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url() + " " + r.status());
    });
    await page.goto(base, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(require("axe-core").source);
    for (const [width, height] of [
      [320, 568],
      [360, 740],
      [390, 844],
      [430, 932],
      [667, 375],
      [760, 1024],
      [768, 1024],
      [820, 1180],
      [980, 1770],
      [1024, 768],
      [1280, 720],
      [1440, 900],
      [1920, 1080],
      [2560, 1440],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(
        () =>
          document.querySelector("nav").hidden ===
          matchMedia("(max-width:760px)").matches,
      );
      const checks = await page.evaluate(() => {
        const box = (sel) =>
          document.querySelector(sel).getBoundingClientRect();
        return [
          document.documentElement.scrollWidth <= innerWidth,
          !document.querySelector(".intro p"),
          box("h1").bottom <= box(".actions").top + 1 ||
            box(".actions").left >= box("h1").right - 1,
          !!document.querySelector(".photo img").naturalWidth,
          box(".art").left >= 0,
          box(".art").right <= innerWidth + 1,
          document.querySelector("h1").scrollWidth <=
            document.querySelector("h1").clientWidth + 1,
        ];
      });
      if (checks.includes(false)) errors.push([width, checks]);
      if (width === 390 || width === 1440) {
        const violations = await page.evaluate(async () =>
          (
            await axe.run(document, {
              runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
            })
          ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        );
        errors.push(...violations);
      }
      if (width === 390) {
        await page.click("#menu");
        await page.keyboard.press("Escape");
        assert.equal(await page.locator("#links").isVisible(), false);
        await page.click("#menu");
        await page.click("nav a[href='#about']");
        await page.waitForURL("**/#about");
        await page.click('.bottom a[href="#top"]');
      }
    }
    await page.click("#ascii");
    assert(await page.locator(".photo canvas").isVisible());
    await page.click("#ascii");
    for (const [index, answer] of [
      [0, "9 / shift at 21"],
      [2, "24"],
      [1, "22"],
    ]) {
      await page.locator(".choices button").nth(index).click();
      assert((await page.textContent("#change .readout")).includes(answer));
    }
    await page.click("#swarm button");
    assert.match(await page.textContent("#swarm .readout"), /Best value/);
    assert.equal(await page.locator("details").count(), 10);
    await page.locator("#masters summary").focus();
    await page.keyboard.press("Enter");
    assert(await page.locator("#masters p").isVisible());
    await page.goto(base + "experience/");
    await page.waitForURL("**/#experience", { timeout: 7000 });
    const fallback = await browser.newPage({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    await fallback.goto(base);
    assert(await fallback.locator("nav").isVisible());
    await fallback.click("#masters summary");
    assert(await fallback.locator("#masters p").isVisible());
    assert(await fallback.locator(".still").isVisible());
    console.log(
      "Checked responsive layout, axe, menu, keyboard, demos, route and no-JS fallback.",
    );
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
