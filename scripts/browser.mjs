import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch();
try {
  for (const width of [390, 1440, 768, 320]) {
    for (const port of [8182, 8181]) {
      const base = "http://127.0.0.1:" + port;
      const metrics = [];
      for (let run = 0; run < 3; run++) {
        const page = await browser.newPage({
          viewport: { width, height: 900 },
          reducedMotion: "reduce",
        });
        page.setDefaultTimeout(5000);
        const errors = [],
          requests = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("request", (r) => requests.push(r.url()));
        await page.route("https://formspree.io/**", (route) =>
          route.fulfill({
            json: { ok: true },
            headers: { "access-control-allow-origin": "*" },
          }),
        );
        await page.goto(base);
        await page.evaluate(() => document.fonts.ready);
        metrics.push(
          await page.evaluate(() => [
            performance.getEntriesByType("navigation")[0].loadEventEnd,
            performance
              .getEntriesByType("resource")
              .reduce((n, r) => n + r.transferSize, 0),
          ]),
        );
        if (run === 2) {
          const path = "screenshots/" + port + "-" + width;
          await page.screenshot({ path: path + "-intro.png" });
          for (const img of await page.locator("img[loading=lazy]").all()) {
            if (await img.isVisible()) await img.scrollIntoViewIfNeeded();
          }
          await page.evaluate(async () => {
            await Promise.all(
              [...document.images].map((i) => i.decode().catch(() => {})),
            );
            window.scrollTo(0, 0);
          });
          await page.screenshot({ path: path + ".png", fullPage: true });
          console.log("load ms / bytes", port, width, metrics);
          if (port === 8181) {
            assert.deepEqual(errors, []);
            assert(
              !requests.some((url) => /steps.json|lab\/cloudpulse/.test(url)),
            );
            assert.equal(
              await page.locator(".feature,.portfolio-item").count(),
              8,
            );
            const fits = async () =>
              assert(
                await page.evaluate(
                  () => document.documentElement.scrollWidth <= innerWidth,
                ),
                page.url() + " overflow at " + width,
              );
            await fits();
            for (const button of await page.locator("[data-lab]").all()) {
              await button.click();
              const choices = page.locator(".experiment:visible button");
              await choices.last().click();
              if (
                (await button.getAttribute("data-lab")) ===
                "platform-control-room"
              ) {
                assert.equal(
                  await page.locator(".experiment:visible meter").count(),
                  5,
                );
                await page
                  .locator(".experiment:visible")
                  .screenshot({ path: path + "-recovery.png" });
              }
              assert.equal(
                await choices.last().getAttribute("aria-pressed"),
                "true",
              );
              await fits();
              await page.keyboard.press("Escape");
              assert.equal(await button.getAttribute("aria-expanded"), "false");
              assert(
                await button.evaluate((b) => document.activeElement === b),
              );
            }
            await page.route("**/steps.json", (route) => route.abort());
            await page.locator("[data-lab]").first().click();
            await page.getByText(/Preview unavailable/).waitFor();
            await page.locator("[data-lab]").first().click();
            await page.click("[data-filter=web]");
            assert.equal(
              await page.locator(".portfolio-item:visible").count(),
              3,
            );
            await page.click('a[href="/projects/cardwise/"].preview');
            await page.goBack();
            assert.equal(
              await page.locator(".portfolio-item:visible").count(),
              3,
            );
            await page.click("[data-filter=all]");
            for (const name of ["name", "email", "subject", "message"])
              await page.fill(
                "#contact-form [name=" + name + "]",
                name === "email" ? "test@example.org" : "Example",
              );
            await page.click("#contact-form [type=submit]");
            await page.locator("#msg.is-success").waitFor();
            for (const slug of [
              "platform-control-room",
              "inferenceops",
              "cloudpulse",
            ]) {
              await page.goto(base + "/projects/" + slug + "/");
              await fits();
              await page.locator("ol li").first().waitFor();
            }
            await page.goto(base + "/lab/cloudpulse/");
            await page.locator("#root > *").first().waitFor();
            await page.goto(base);
            await page.emulateMedia({ reducedMotion: "no-preference" });
            await page.locator(".motion-toggle").click();
            await page.locator(".hero.paused").waitFor();
            await page.keyboard.press("/");
            await page.locator("#agent-panel").waitFor();
            await page.keyboard.press("Escape");
            await page.locator("#agent-panel").waitFor({ state: "hidden" });
            assert.deepEqual(errors, []);
          }
        }
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
