import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";

// Runs on macOS as well as the original sandbox; no /workspace dependency.
const base = process.argv[2] ?? "http://127.0.0.1:8080";
const tag = process.argv[3] ?? "portfolio";
const output = resolve("screenshots");
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const report = [];

async function settle(page) {
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await page.waitForTimeout(150);
}

async function audit(page, label) {
  const result = await page.evaluate(() => ({
    viewport: innerWidth,
    document: document.documentElement.scrollWidth,
    brokenImages: [...document.images]
      .filter((image) => image.complete && !image.naturalWidth)
      .map((image) => image.src),
  }));
  assert.ok(
    result.document <= result.viewport + 1,
    `${label}: horizontal overflow ${JSON.stringify(result)}`,
  );
  assert.deepEqual(result.brokenImages, [], `${label}: broken images`);
  report.push({ label, ...result });
}

async function capture(page, name) {
  await page.screenshot({ path: resolve(output, `${tag}-${name}.png`) });
}

function errorsFor(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const errors = errorsFor(page);
  await page.goto(base, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-intro]", { state: "visible" });
  assert.equal(await page.locator("[data-hero-ready]").getAttribute("data-hero-ready"), "false");
  await capture(page, "intro");
  await page.waitForSelector("[data-intro]", { state: "detached", timeout: 8000 });
  await page.waitForSelector('[data-hero-ready="true"]');
  await page.waitForTimeout(4200);
  await capture(page, "hero");

  const work = await page.locator("#work").evaluate((section) => ({
    top: section.getBoundingClientRect().top + scrollY,
    travel: section.offsetHeight - innerHeight,
  }));
  for (const fraction of [0, 0.5, 1]) {
    await page.evaluate(
      ({ top, travel, fraction }) =>
        window.scrollTo({ top: top + travel * fraction, behavior: "instant" }),
      { ...work, fraction },
    );
    await settle(page);
    const cards = await page.locator(".reel-item").evaluateAll((items) =>
      items.map((item) => {
        const image = item.querySelector(".reel-image").getBoundingClientRect();
        const title = item.querySelector("h3");
        const caption = item.querySelector(".reel-caption").getBoundingClientRect();
        const titleRect = title.getBoundingClientRect();
        return {
          left: image.left,
          right: image.right,
          width: image.width,
          height: image.height,
          title: title.textContent,
          titleFits:
            title.scrollHeight <= title.clientHeight + 1 && titleRect.bottom <= caption.bottom + 1,
        };
      }),
    );
    assert.equal(cards.length, 6);
    for (let index = 0; index < cards.length; index++) {
      const card = cards[index];
      assert.ok(Math.abs(card.width - card.height) < 1, "Card must be square");
      assert.ok(card.titleFits, `Clipped title: ${card.title}`);
      if (index) {
        const gap = card.left - cards[index - 1].right;
        assert.ok(gap >= 0, "Cards must not overlap");
        assert.ok(Math.abs(gap - 28) < 1.5, `Card spacing must stay a consistent 1.75rem, got ${gap}`);
      }
    }
    if (fraction === 1)
      assert.ok(cards.at(-1).right <= 1441, "Last project must be fully reachable");
    await audit(page, `reel-${fraction}`);
    await capture(page, `reel-${fraction}`);
  }

  await page.evaluate(
    ({ top, travel }) => scrollTo({ top: top + travel * 0.45, behavior: "instant" }),
    work,
  );
  await settle(page);
  const before = await page.evaluate(() => scrollY);
  const visibleIndex = await page.locator(".reel-card").evaluateAll((links) =>
    links.findIndex((link) => {
      const r = link.getBoundingClientRect();
      return r.left > 50 && r.right < innerWidth;
    }),
  );
  assert.ok(visibleIndex >= 0, "Expected a fully visible project");
  await page.locator(".reel-card").nth(visibleIndex).click();
  await page.waitForURL(/\/work\/[^/]+$/);
  await page.waitForTimeout(900);
  await audit(page, "case-navigation");
  await page.goBack();
  await page.waitForURL((url) => url.pathname === "/");
  await page.waitForTimeout(1100);
  const restored = await page.evaluate(() => scrollY);
  assert.ok(Math.abs(before - restored) < 5, `Back lost reel position: ${before} → ${restored}`);

  await page
    .locator(".reel-card")
    .first()
    .evaluate((el) => el.focus({ preventScroll: true }));
  await page.keyboard.press("End");
  await settle(page);
  const last = await page
    .locator(".reel-card")
    .last()
    .evaluate((el) => ({
      focused: el === document.activeElement,
      left: el.getBoundingClientRect().left,
      right: el.getBoundingClientRect().right,
    }));
  assert.ok(
    last.focused && last.left >= 0 && last.right <= 1441,
    `Keyboard cannot reach last card: ${JSON.stringify(last)}`,
  );
  await page.keyboard.press("Home");
  await settle(page);

  for (const section of ["about", "practice", "contact"]) {
    await page.locator(`#${section}`).evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
    await settle(page);
    await audit(page, `desktop-${section}`);
    await capture(page, `desktop-${section}`);
  }
  for (const index of [1, 2]) {
    await page
      .locator(".practice-sheet")
      .nth(index)
      .evaluate((el) => el.scrollIntoView({ behavior: "instant", block: "start" }));
    await settle(page);
    await capture(page, `practice-sheet-${index}`);
  }
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  await settle(page);
  await capture(page, "desktop-footer");
  // A keyboard user can return to a sheet that a later sticky sheet covers.
  await page.locator(".practice-evidence a").nth(1).focus();
  await settle(page);
  assert.ok(
    await page.locator(".practice-evidence a").nth(1).evaluate((link) => {
      const rect = link.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
      return link === hit || link.contains(hit);
    }),
    "A stacked sheet hid its focused link",
  );
  assert.deepEqual(errors, [], "Desktop runtime errors");
  await context.close();

  for (const [width, height] of [
    [320, 740],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 620],
  ]) {
    const ctx = await browser.newContext({ viewport: { width, height } });
    await ctx.addInitScript(() => sessionStorage.setItem("ep-intro", "1"));
    const p = await ctx.newPage();
    const runtime = errorsFor(p);
    await p.goto(base, { waitUntil: "networkidle" });
    await p.waitForTimeout(4000);
    for (const id of ["top", "work", "about", "practice", "contact"]) {
      // Scroll twice: the first pass can land short while smooth-scrolling or
      // while a section above finishes reflowing.
      await p.locator(`#${id}`).evaluate((el) => {
        scrollTo({ top: scrollY + el.getBoundingClientRect().top, behavior: "instant" });
      });
      await p.waitForTimeout(450);
      await p.locator(`#${id}`).evaluate((el) => {
        scrollTo({ top: scrollY + el.getBoundingClientRect().top, behavior: "instant" });
      });
      await settle(p);
      await audit(p, `${width}-${height}-${id}`);
      if (width === 390 || width === 768) await capture(p, `${width}-${id}`);
      if (id === "work" && width >= 768) {
        const navHeight = await p
          .getByRole("navigation", { name: "Primary", exact: true })
          .evaluate((nav) => nav.getBoundingClientRect().height);
        assert.ok(navHeight <= 60, "Desktop navigation wrapped onto a second line");
        const captionBottom = await p
          .locator(".reel-caption")
          .first()
          .evaluate((el) => el.getBoundingClientRect().bottom);
        assert.ok(captionBottom <= height, "Pinned carousel clipped the caption on a short screen");
      }
    }
    if (width < 768) {
      await p.getByRole("button", { name: "Open menu" }).click();
      assert.equal(
        await p.getByRole("button", { name: "Close menu" }).getAttribute("aria-expanded"),
        "true",
      );
      await p.keyboard.press("Escape");
      assert.equal(
        await p.getByRole("button", { name: "Open menu" }).getAttribute("aria-expanded"),
        "false",
      );
      assert.notEqual(await p.evaluate(() => document.body.style.overflow), "hidden");

      await p.locator("#work").evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
      await p.getByRole("button", { name: "Next projects" }).click();
      await p.waitForTimeout(750);
      assert.ok(
        await p.locator(".reel-viewport").evaluate((el) => el.scrollLeft > 100),
        "Mobile next button did not move the reel",
      );
      await p
        .locator(".reel-viewport")
        .evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: "instant" }));
      await settle(p);
      const rect = await p.locator(".reel-image").last().boundingBox();
      assert.ok(rect.x >= 0 && rect.x + rect.width <= width + 1, "Mobile last card clipped");
      await capture(p, `${width}-reel-end`);

      await p.locator("#contact").evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
      await p.getByRole("button", { name: "Pick a time" }).click();
      assert.equal(await p.locator(".wizard-error").count(), 2);
      assert.equal(
        await p.locator("#wizard-call-name").evaluate((el) => el === document.activeElement),
        true,
      );
      await p
        .locator("#wizard-call-name")
        .fill("A name long enough to test the field without growing the layout");
      await p.locator("#wizard-call-email").fill("a.long.email.address.for.testing@example.com");
      const message = "A product design role with room to own the whole experience. ".repeat(24);
      await p.locator("#wizard-call-topic").fill(message);
      await audit(p, `${width}-long-form`);
      await p.getByRole("button", { name: "Pick a time" }).click();
      await p.getByRole("heading", { name: "When works for your 30-min call?" }).waitFor();
      await p.getByRole("button", { name: "Back", exact: true }).click();
      assert.equal(await p.locator("#wizard-call-topic").inputValue(), message);
      await p.goto(`${base}/work/chatsimpli`, { waitUntil: "networkidle" });
      await audit(p, `${width}-case`);
      await p.getByRole("link", { name: "All work" }).first().click();
      await p.waitForURL((url) => url.pathname === "/work");
    }
    assert.deepEqual(runtime, [], `${width}: runtime errors`);
    await ctx.close();
  }

  const rmContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const rm = await rmContext.newPage();
  const rmErrors = errorsFor(rm);
  await rm.goto(base, { waitUntil: "networkidle" });
  assert.equal(await rm.locator("[data-intro]").count(), 0);
  assert.equal(
    await rm.locator(".reel-stage").evaluate((el) => getComputedStyle(el).position),
    "static",
  );
  assert.equal(
    await rm
      .locator(".practice-sheet")
      .first()
      .evaluate((el) => getComputedStyle(el).position),
    "relative",
  );
  await audit(rm, "reduced-motion");
  await capture(rm, "reduced-motion");
  for (const slug of [
    "pdf-editor",
    "chatsimpli",
    "quickwerx",
    "zitebuilder",
    "legalsimpli",
    "win-collective",
  ]) {
    const response = await rm.goto(`${base}/work/${slug}`, { waitUntil: "networkidle" });
    assert.equal(response.status(), 200);
    await rm.locator("h1").waitFor();
    await audit(rm, `case-${slug}`);
  }
  const v2Response = await rm.goto(`${base}/v2`, { waitUntil: "networkidle" });
  assert.equal(v2Response.status(), 200);
  assert.equal(new URL(rm.url()).pathname, "/v2");
  await rm.locator("h1").waitFor();
  const v3Response = await rm.goto(`${base}/v3`, { waitUntil: "networkidle" });
  assert.equal(v3Response.status(), 200);
  assert.equal(new URL(rm.url()).pathname, "/v3");
  await rm.locator("h1").waitFor();
  const workResponse = await rm.goto(`${base}/work`, { waitUntil: "networkidle" });
  assert.equal(workResponse.status(), 200);
  assert.equal(new URL(rm.url()).pathname, "/work");
  await rm.locator("h1").waitFor();
  assert.deepEqual(rmErrors, [], "Reduced motion/case errors");
  await rmContext.close();
  await writeFile(
    resolve(output, `${tag}-verdict.json`),
    JSON.stringify({ ok: true, base, report }, null, 2),
  );
  console.log(JSON.stringify({ ok: true, base, checks: report.length, report }, null, 2));
} finally {
  await browser.close();
}
