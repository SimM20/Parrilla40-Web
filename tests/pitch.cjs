// Pitch (a drive up Route 40): walks every stop, photographs it, and checks navigation, language, layout and console.
// Usage: TEST_URL=http://127.0.0.1:8740 node tests/pitch.cjs   (SHOTS=0 skips the per-stop screenshots)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '../test-artifacts/qa/node_modules/playwright');
const base = (process.env.TEST_URL || 'http://127.0.0.1:8740') + '/pitch/';
const output = process.env.SCREENSHOT_DIR || 'test-artifacts/pitch';
fs.mkdirSync(output, { recursive: true });
const ARRIVE = 3800; // the camera needs a moment to drive from one stop to the next

(async () => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
  const errors = [];
  const watch = (page) => {
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('requestfailed', (r) => errors.push(`failed ${r.url()}`));
    page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  };
  const state = (page) => page.evaluate(() => window.__pitch.state());
  try {
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await ctx.newPage();
    watch(page);
    await page.goto(`${base}#1`, { waitUntil: 'networkidle' });
    const total = await page.evaluate(() => window.__pitch.stops);

    // Arrow keys drive stop to stop; every stop shows its own copy and photographs cleanly.
    for (const lang of ['es', 'en']) {
      await page.goto(`${base}?lang=${lang}#1`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1500);
      for (let i = 0; i < total; i += 1) {
        const s = await state(page);
        assert.equal(s.stop, i, `${lang}: arrow ${i} lands on stop ${i}`);
        const shown = await page.evaluate(() => [...document.querySelectorAll('.stop')].filter((p) => p.getAttribute('aria-hidden') === 'false').length);
        assert.equal(shown, 1, 'exactly one stop is current');
        if (process.env.SHOTS !== '0') await page.screenshot({ path: `${output}/${lang}-${i + 1}.png` });
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(ARRIVE);
      }
    }

    // The hash restores the place; Home / End / number keys jump; left goes back one stop.
    await page.goto(`${base}?lang=es#4`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    assert.equal((await state(page)).stop, 3);
    await page.keyboard.press('End');
    await page.waitForTimeout(ARRIVE + 2500);
    assert.equal((await state(page)).stop, total - 1);
    await page.keyboard.press('2');
    await page.waitForTimeout(ARRIVE + 2500);
    assert.equal((await state(page)).stop, 1);
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(ARRIVE);
    assert.equal((await state(page)).stop, 0);
    assert.match(page.url(), /#1$/);

    // Wheel drives forward and then settles on a stop.
    for (let i = 0; i < 8; i += 1) { await page.mouse.wheel(0, 120); await page.waitForTimeout(30); }
    await page.waitForTimeout(ARRIVE);
    const afterWheel = await state(page);
    assert.ok(afterWheel.stop >= 1 && Math.abs(afterWheel.cam - afterWheel.target) < 1, 'wheel moves on and snaps to a stop');

    // Stop buttons in the route bar, keyboard reachable.
    await page.getByRole('button', { name: /6:/ }).click();
    await page.waitForTimeout(ARRIVE + 1000);
    assert.equal((await state(page)).stop, 5);
    await page.keyboard.press('Tab');
    assert.ok(await page.evaluate(() => !!document.activeElement.closest('.hud, .route')), 'Tab lands on a control');

    // Penultimate stop: LATAM-only simulator, and input does not move the camera.
    await page.keyboard.press('End');
    await page.waitForTimeout(ARRIVE + 2500);
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(ARRIVE);
    const finance = page.locator('.stop--finance');
    assert.match(await finance.locator('[data-finance-be]').innerText(), /12[.,]104/);
    await finance.locator('[data-finance-copies]').fill('50000');
    assert.match(await finance.locator('[data-finance-profit]').innerText(), /113[.,]804[.,]12/);
    assert.equal((await state(page)).stop, total - 2);
    await finance.locator('[data-finance-copies]').blur();
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(ARRIVE);
    assert.ok(await page.locator('.stop--end.on .contact').isVisible());
    await page.getByRole('button', { name: /6:/ }).click();
    await page.waitForTimeout(ARRIVE + 2500);

    // Language: button and L key switch copy, html lang and the URL.
    await page.locator('#langBtn').click();
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
    assert.match(page.url(), /lang=en/);
    assert.match(await page.locator('.stop[aria-hidden="false"]').innerText(), /PRESSURE|pressure/i);
    await page.keyboard.press('l');
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'es');

    // The copy of every stop stays inside the window, in both sizes.
    const inside = async (p, w, h) => p.evaluate(([w, h]) => {
      const bad = [];
      document.querySelectorAll('.stop').forEach((panel, i) => {
        panel.querySelectorAll('.stop__sky, .stop__ground, .stop__aside').forEach((box) => {
          const prev = panel.style.transform;
          panel.style.transform = 'none';
          const r = box.getBoundingClientRect();
          panel.style.transform = prev;
          if (r.left < 0 || r.right > w + 1 || r.bottom > h - 40) bad.push(`${i + 1}:${box.className} ${Math.round(r.left)},${Math.round(r.bottom)},${Math.round(r.right)}`);
        });
      });
      return bad;
    }, [w, h]);
    assert.deepEqual(await inside(page, 1920, 1080), [], 'desktop copy inside the window');

    // A phone with reduced motion: jumps instead of driving, copy still fits.
    const rm = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const p2 = await rm.newPage();
    watch(p2);
    await p2.goto(`${base}#3`, { waitUntil: 'networkidle' });
    await p2.waitForTimeout(400);
    await p2.screenshot({ path: `${output}/phone-reduced.png` });
    await p2.keyboard.press('ArrowRight');
    await p2.waitForTimeout(400);
    assert.equal((await state(p2)).stop, 3);
    assert.deepEqual(await inside(p2, 390, 844), [], 'phone copy inside the window');

    assert.deepEqual(errors, [], errors.join('\n'));
    console.log(`pitch: ${total} stops, all checks passed`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
