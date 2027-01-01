import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch (error) {
  if (!process.env.PLAYWRIGHT_PATH || error.code !== 'MODULE_NOT_FOUND') throw error;
  playwright = require(process.env.PLAYWRIGHT_PATH);
}
const url = new URL('../index.html', import.meta.url).href;
const store = 'https://apps.apple.com/us/app/twistys-tornado/id6838067563';

test('the game highlights go straight to Apple and the older browser demo', { timeout: 60_000 }, async () => {
  const browser = await playwright.chromium.launch(process.env.BROWSER_EXECUTABLE
    ? { executablePath: process.env.BROWSER_EXECUTABLE } : {});
  const game = 'https://bensl84.github.io/twistys-tornado/';
  const landing = game + 'app/';
  const root = readFileSync(new URL(url), 'utf8');
  const code = readFileSync(new URL('../app/store-code.png', import.meta.url));
  assert.ok(root.includes('data:image/png;base64,' + code.toString('base64')));
  assert.ok(readFileSync(new URL('../sitemap.xml', import.meta.url), 'utf8').includes('<loc>' + landing + '</loc>'));
  try {
    for (const javaScriptEnabled of [true, false]) {
      const page = await browser.newPage({
        viewport: { width: 320, height: 568 }, hasTouch: true, javaScriptEnabled, reducedMotion: 'reduce',
      });
      const unexpected = [];
      const external = [];
      const movies = [];
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', route => {
        const href = route.request().url();
        if (href === store || href === game) {
          external.push([href, route.request().headers().referer]);
          return route.fulfill({ contentType: 'text/plain', body: 'Destination' });
        }
        const file = href.slice(game.length);
        if (href.startsWith(game) && /^(app\/[a-z0-9.-]*|icon-[0-9]+\.png)$/.test(file)) {
          if (file.endsWith('.mp4')) movies.push(file);
          const asset = new URL('../' + (file === 'app/' ? 'app/index.html' : file), import.meta.url);
          return route.fulfill({ path: fileURLToPath(asset) });
        }
        unexpected.push(href);
        return route.abort();
      });
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', { value: undefined });
      });
      await page.goto(landing);
      assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), landing);
      const json = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
      assert.equal(json.downloadUrl, store);
      assert.equal(json.offers.price, '0');
      assert.equal(await page.locator('meta[name="apple-itunes-app"]').getAttribute('content'), 'app-id=6838067563');
      assert.deepEqual(await page.locator('.get, .movie-store').evaluateAll(as => as.map(a => a.href)), [store, store, store]);
      assert.equal(await page.locator('.demo').evaluate(a => a.href), game);
      assert.match(await page.locator('#rush .lead').textContent(), /Farm city, tap Rush and pick a color/);
      assert.deepEqual(await page.locator('.film').evaluateAll(as => as.map(a => a.href)), [landing + 'orbit.mp4', landing + 'rush.mp4']);
      for (const width of [320, 390, 768, 1280]) {
        await page.setViewportSize({ width, height: 740 });
        await page.evaluate(() => document.fonts.ready);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'page overflow at ' + width);
        const button = await page.locator('.hero .get').boundingBox();
        assert.ok(button.x >= 0 && button.x + button.width <= width + 0.1 && button.height >= 44);
      }
      assert.deepEqual(movies, []);
      assert.deepEqual(external, []);
      if (javaScriptEnabled) {
        await page.getByRole('button', { name: 'Copy challenge link' }).tap();
        assert.equal(await page.locator('#manual input').inputValue(), landing + 'rush/');
        await page.keyboard.press('Escape');
        await page.locator('#manual').waitFor({ state: 'hidden' });
      }
      await page.setViewportSize({ width: 320, height: 568 });
      await page.locator('.hero .get').tap();
      await page.waitForURL(store);
      await page.goBack();
      await page.locator('.demo').tap();
      await page.waitForURL(game);
      assert.deepEqual(external, [[store, undefined], [game, undefined]]);
      assert.deepEqual(unexpected, []);
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test('each shared clip has its own preview, a visible player and a direct free download', { timeout: 60_000 }, async () => {
  const site = 'https://bensl84.github.io/twistys-tornado/';
  const home = site + 'app/';
  const fromSite = path => new URL('../' + path, import.meta.url);
  const map = readFileSync(fromSite('sitemap.xml'), 'utf8');
  const links = readFileSync(fromSite('app/index.html'), 'utf8');
  const covers = new Set();
  const browser = await playwright.chromium.launch(process.env.BROWSER_EXECUTABLE
    ? { executablePath: process.env.BROWSER_EXECUTABLE } : {});
  try {
    for (const [slug, file, seconds] of [['earth', 'orbit.mp4', 12], ['rush', 'rush.mp4', 9]]) {
      const address = home + slug + '/';
      assert.ok(links.includes('href="' + slug + '/"'));
      const row = map.split('<url>').find(x => x.includes('<loc>' + address + '</loc>'));
      assert.ok(row?.includes('<video:content_loc>' + home + file + '</video:content_loc>'));
      const page = await browser.newPage({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
      const refused = [];
      await page.route('**/*', route => {
        const href = route.request().url();
        const key = href.slice(site.length);
        if (href.startsWith(site) && /^(app\/((earth|rush)\/|[a-z0-9-]+\.(css|js|jpg|woff2|png))|icon-[0-9]+\.png)$/.test(key)) {
          return route.fulfill({ path: fileURLToPath(fromSite(key.endsWith('/') ? key + 'index.html' : key)) });
        }
        refused.push(href);
        return route.abort();
      });
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', { value: { writeText: async s => { window.copied = s; } } });
      });
      await page.goto(address);
      await page.evaluate(() => document.fonts.ready);
      const video = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
      assert.equal(video['@type'], 'VideoObject');
      assert.equal(video.url, address);
      assert.equal(video.duration, 'PT' + seconds + 'S');
      assert.equal(video.contentUrl, home + file);
      assert.equal(await page.locator('link[rel="canonical"]').evaluate(n => n.href), address);
      assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), address);
      const cover = await page.locator('meta[property="og:image"]').getAttribute('content');
      assert.equal(cover, address + 'cover.jpg');
      covers.add(readFileSync(fromSite(cover.slice(site.length))).toString('base64'));
      const player = await page.locator('video').evaluate(n => [n.src, n.poster, n.paused, n.preload, n.playsInline]);
      assert.deepEqual(player, [video.contentUrl, video.thumbnailUrl, true, 'none', true]);
      assert.ok(await page.getByRole('button', { name: 'Play ' + seconds + 's' }).isVisible());
      assert.equal(await page.locator('.get').evaluate(n => n.href), store);
      assert.ok(await page.locator('.get').evaluate(n => n.getBoundingClientRect().bottom <= innerHeight));
      if (slug === 'rush') {
        assert.equal(await page.locator('.demo').evaluate(n => n.href), address + 'scorecards.pdf');
        assert.equal(readFileSync(fromSite('app/rush/scorecards.pdf')).subarray(0, 5).toString(), '%PDF-');
      }
      await page.getByRole('button', { name: 'Copy link' }).tap();
      assert.equal(await page.evaluate(() => window.copied), address);
      assert.deepEqual(refused, []);
      await page.close();
    }
    assert.equal(covers.size, 2);
  } finally {
    await browser.close();
  }
});

test('the browser tab uses a real icon inside the demo directory', () => {
  const page = readFileSync(new URL(url), 'utf8');
  const icon = page.match(/<link rel="icon"[^>]* href="([^"]+)"/)?.[1];
  assert.equal(icon, 'icon-192.png');
  const png = readFileSync(new URL(icon, url));
  assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [192, 192]);
});

test('a stale page cannot replace the working offline game during a rollout', async () => {
  const script = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const page = readFileSync(new URL(url), 'utf8');
  const version = page.match(/name="twisty-build" content="([^"]+)"/)[1];
  const location = new URL('https://example.org/twisty/sw.js');
  for (const stale of ['./', './index.html', null]) {
    let install, waiting = true, pending;
    const removed = [];
    const self = {
      location,
      addEventListener(type, listener) { if (type === 'install') install = listener; },
      skipWaiting() { waiting = false; },
    };
    const caches = {
      open: async () => ({
        async addAll(requests) {
          const urls = requests.map(r => r.url);
          assert.ok(urls.includes(new URL('./', location).href));
          assert.ok(urls.includes(new URL('./index.html', location).href));
          assert.ok(urls.includes(new URL('./icon-192.png', location).href));
        },
        match: async path => new Response(path === stale ? page.replace(version, 'stale') : page),
      }),
      async delete(name) { removed.push(name); },
    };
    runInNewContext(script, { self, caches, URL, Request });
    install({ waitUntil(task) { pending = task; } });
    if (stale) await assert.rejects(pending, /matching Twisty pages/);
    else await pending;
    assert.equal(waiting, true, 'an update must not interrupt a game on the previous worker');
    assert.deepEqual(removed, stale ? ['twisty-' + version] : []);
  }
});

function installFrameClock() {
  let now = 0;
  let id = 0;
  const frames = new Map();
  Object.defineProperty(performance, 'now', { value: () => now });
  window.requestAnimationFrame = callback => { frames.set(++id, callback); return id; };
  window.cancelAnimationFrame = frame => frames.delete(frame);
  window.advanceFrame = milliseconds => {
    now += milliseconds;
    const pending = [...frames.values()];
    frames.clear();
    for (const callback of pending) callback(now);
  };
}

test('web pause, interrupted drags, and returning to the start screen', { timeout: 120_000 }, async () => {
  const browser = await playwright.chromium.launch(process.env.BROWSER_EXECUTABLE
    ? { executablePath: process.env.BROWSER_EXECUTABLE }
    : { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({
      viewport: { width: 667, height: 375 }, deviceScaleFactor: 0.5, offline: true, reducedMotion: 'reduce',
    });
    await page.addInitScript(installFrameClock);
    await page.goto(url);
    const home = page.getByRole('heading', { name: 'Twisty’s Tornado' });
    const quick = page.getByRole('button', { name: /^Short:/ });
    const blue = page.getByRole('button', { name: 'Start with a blue tornado' });
    const paused = page.getByRole('dialog', { name: 'Game paused' });
    const showHome = async action => {
      await Promise.all([page.waitForEvent('domcontentloaded'), action()]);
      await home.waitFor();
      assert.equal(await quick.getAttribute('aria-pressed'), 'true');
      assert.equal(await page.getByRole('button', { name: 'Turn sound on' }).isVisible(), true);
    };
    await quick.click();
    assert.equal(await page.locator('#timer-summary').textContent(), 'Up to 3 min for the full run');
    await page.getByRole('button', { name: 'Turn sound off' }).click();
    await blue.click();

    const slow = await page.evaluate(() => {
      for (let i = 0; i < 8; i++) window.advanceFrame(125);
      return { level: window.__app.G.levelT, ticks: window.__app.G.tick };
    });
    assert.equal(slow.level, 1, 'the countdown follows a second of foreground time at eight FPS');
    assert.ok(slow.ticks < 60, 'the fixture exercises the capped physics loop');

    const input = await page.evaluate(() => {
      const canvas = document.getElementById('c');
      const game = window.__app.G;
      const mouse = (target, type, buttons) => target.dispatchEvent(new MouseEvent(type, {
        clientX: 500, clientY: 225, buttons, button: 0, bubbles: true,
      }));
      mouse(canvas, 'mousedown', 1);
      const mouseStarts = game.finger.down;
      window.dispatchEvent(new Event('blur'));
      mouse(window, 'mousemove', 0);
      const noStuckMouse = !game.finger.down;
      const first = new Touch({ identifier: 1, target: canvas, clientX: 500, clientY: 225 });
      const second = new Touch({ identifier: 2, target: canvas, clientX: 300, clientY: 245 });
      const touch = (type, touches, changedTouches) => canvas.dispatchEvent(new TouchEvent(type, {
        touches, changedTouches, bubbles: true, cancelable: true,
      }));
      touch('touchstart', [first], [first]);
      const touchStarts = game.finger.down;
      touch('touchstart', [first, second], [second]);
      touch('touchend', [second], [first]);
      touch('touchmove', [second], [second]);
      return { mouseStarts, noStuckMouse, touchStarts, noSecondFingerTakeover: !game.finger.down };
    });
    assert.deepEqual(input, { mouseStarts: true, noStuckMouse: true, touchStarts: true, noSecondFingerTakeover: true });

    await page.setViewportSize({ width: 375, height: 667 });
    await page.evaluate(() => window.advanceFrame(34000));
    const overlaps = await page.evaluate(() => {
      const hud = document.getElementById('run-hud').getBoundingClientRect();
      const countdown = document.getElementById('countdown').getBoundingClientRect();
      return !countdown.width || (countdown.left < hud.right && countdown.right > hud.left &&
        countdown.top < hud.bottom && countdown.bottom > hud.top);
    });
    assert.equal(overlaps, false, 'the portrait countdown is visible and clear of the stats');

    await page.keyboard.press('Escape');
    await paused.waitFor();
    const clock = () => page.evaluate(() => [window.__app.G.levelT, window.__app.run.seconds.tornado]);
    const before = await clock();
    await page.evaluate(() => window.advanceFrame(2000));
    assert.deepEqual(await clock(), before);
    await paused.getByRole('button', { name: 'Resume' }).click();
    await page.evaluate(() => window.advanceFrame(125));
    assert.equal((await clock())[0] - before[0], 0.125);
    await page.getByRole('button', { name: 'Pause game' }).click();
    await showHome(() => paused.getByRole('button', { name: 'End this run' }).click());

    await blue.click();
    await page.evaluate(() => window.__jumpStage('solar'));
    await page.getByRole('button', { name: 'Show space overview' }).click();
    assert.ok(await page.evaluate(() => {
      const note = document.getElementById('map-note').getBoundingClientRect();
      const pause = document.getElementById('web-pause').getBoundingClientRect();
      const mute = document.getElementById('mute').getBoundingClientRect();
      return note.height > 0 && note.bottom < Math.min(pause.top, mute.top);
    }), 'the portrait overview caption clears both corner controls');
    await page.getByRole('button', { name: 'Return to game' }).click();
    const best = await page.evaluate(() => {
      window.__finishStage();
      const unattended = window.__app.runLevels.solar.ranked;
      window.__jumpStage('galaxy');
      const canvas = document.getElementById('c');
      canvas.dispatchEvent(new MouseEvent('mousedown', { button: 0, buttons: 1, clientX: 520, clientY: 212, bubbles: true }));
      window.advanceFrame(100);
      canvas.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true }));
      window.__finishStage();
      const records = JSON.parse(localStorage.getItem('twisty-best-v1') || '{}').quick;
      return { unattended, solar: records?.solar, galaxy: records?.galaxy };
    });
    assert.deepEqual(best, { unattended: false, solar: undefined, galaxy: 0.1 });

    await page.evaluate(() => {
      // Run the real finale handoff without a burst of queued software-rendered frames.
      window.__TUNING.FINALE_ZOOM_S = 0.01;
      window.__TUNING.FINALE_DARK_S = 0.01;
      window.__TUNING.FINALE_FLASH_S = 0.01;
      window.__jumpStage('universe');
      window.__finishStage();
      window.__app.postWinSeconds = 3;
      for (let i = 0; i < 6; i++) window.advanceFrame(50);
    });
    const results = page.getByRole('dialog', { name: 'What a whirlwind!' });
    await results.waitFor();
    assert.equal(await results.getByText('Next world: 🐄 Animal Farm').isVisible(), true);
    await showHome(() => results.getByRole('button', { name: 'Back to start' }).click());
    assert.equal(await page.evaluate(() => localStorage.getItem('twisty-loop-v1')), '1');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('twisty-best-v1')).quick.galaxy), 0.1);
  } finally {
    await browser.close();
  }
});

// SwiftShader can take over two wall-clock minutes on hosted CPUs. The
// in-game deadlines below use the independently controlled frame clock.
test('Short and Long finish all four stages and the finale within 15 minutes even with slow frames', { timeout: 300_000 }, async () => {
  const browser = await playwright.chromium.launch({
    ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {}),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 375, height: 667 }, deviceScaleFactor: 0.5, offline: true, reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(installFrameClock);
    await page.goto(url);
    await page.evaluate(() => localStorage.setItem('twisty-timer-v1', 'adult'));
    await page.reload();
    const long = page.getByRole('button', { name: /^Long:/ });
    assert.equal(await long.getAttribute('aria-pressed'), 'true', 'the former 5-minute preference becomes Long');

    for (const [mode, minutes, title] of [
      ['Short', 3, 'What a whirlwind!'],
      ['Long', 14, 'Swallowed by the black hole!'],
    ]) {
      await page.getByRole('button', { name: new RegExp('^' + mode + ':') }).click();
      assert.equal(await page.locator('#timer-summary').textContent(), `Up to ${minutes} min for the full run`);
      await page.getByRole('button', { name: 'Start with a blue tornado' }).click();
      const run = await page.evaluate(() => {
        const app = window.__app;
        const startingTime = performance.now();
        const stages = [];
        // Keep the production clocks, physics, and stage transitions. Skip idle time before
        // each deadline, then advance at one frame per second through the ending animations.
        while (!app.resultsOpen && !app.finale && stages.length < 4) {
          const level = app.G;
          stages.push(level.stage);
          window.advanceFrame(level.levelLimit * 1000);
          for (let i = 0; i < 12 && app.G === level && !app.finale; i++) window.advanceFrame(1000);
          if (app.G === level && !app.finale) throw new Error('Level did not progress: ' + level.stage);
        }
        for (let i = 0; i < 7 && !app.resultsOpen; i++) window.advanceFrame(1000);
        return { stages, elapsed: (performance.now() - startingTime) / 1000 };
      });
      assert.deepEqual(run.stages, ['town', 'solar', 'galaxy', 'universe']);
      assert.ok(run.elapsed <= minutes * 60, `${mode} took ${run.elapsed}s including the finale`);
      const results = page.getByRole('dialog', { name: title });
      await results.waitFor({ state: 'visible' });
      assert.equal(await results.getByText('Level times · ' + mode).isVisible(), true);
      const download = results.getByRole('link', { name: /App Store/ });
      assert.equal(await download.getAttribute('href'), store);
      assert.equal(await download.getAttribute('target'), null);
      console.info(`${mode}: ${run.elapsed} seconds from start through results at one frame per second near each deadline`);
      await results.getByRole('button', { name: 'Back to start' }).click();
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});

test('the App Store link works by touch without starting a run or displacing play', { timeout: 90_000 }, async () => {
  const browser = await playwright.chromium.launch(process.env.BROWSER_EXECUTABLE
    ? { executablePath: process.env.BROWSER_EXECUTABLE }
    : { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const context = await browser.newContext({ hasTouch: true, isMobile: true, reducedMotion: 'reduce', deviceScaleFactor: 1 });
    const visits = [];
    // Catch all outbound traffic, including a link activated with a real touch.
    await context.route(/^https?:/, async route => {
      visits.push([route.request().url(), route.request().headers().referer]);
      await route.fulfill({ contentType: 'text/plain', body: 'App Store test destination' });
    });
    const page = await context.newPage();
    await page.goto(url);
    const link = page.getByRole('link', { name: /App Store/ });
    assert.equal(await link.getAttribute('href'), store);
    assert.equal(await link.getAttribute('target'), null);
    assert.equal(await link.getAttribute('rel'), 'noopener noreferrer');
    assert.equal(await page.locator('.phone-code').isVisible(), false);
    for (const [width, height] of [[320, 568], [568, 320], [320, 391], [375, 667], [585, 586]]) {
      const before = await page.evaluate(() => window.__app.R.renderer.info.render.frame);
      await page.setViewportSize({ width, height });
      await page.waitForFunction(([w, h]) => window.__app.R.width === w && window.__app.R.height === h, [width, height]);
      assert.ok(await page.evaluate(() => window.__app.R.renderer.info.render.frame) > before,
        'the demo repaints the game behind the menu after rotation');
      const controls = page.locator('#start .disc, #world-book, #timer-pick button, #start .ios-download, #mute');
      assert.equal(await controls.count(), 11);
      assert.deepEqual(await controls.evaluateAll(elements => elements.filter(el => {
        const box = el.getBoundingClientRect();
        return box.width < 44 || box.height < 44 || box.left < 0 || box.right > innerWidth ||
          box.top < 0 || box.bottom > innerHeight || !el.contains(document.elementFromPoint(
            box.x + box.width / 2, box.y + box.height / 2));
      }).map(el => el.id || el.textContent)), [], width + '×' + height);
      const collisions = await page.locator('#start button:not([hidden]), #start .ios-download, #mute, #timer-summary, #rotate, .game-title')
        .evaluateAll(elements => {
          const boxes = elements.filter(el => el.getClientRects().length).map(el => el.getBoundingClientRect());
          return boxes.some((a, i) => boxes.slice(i + 1).some(b =>
            a.right > b.left && a.left < b.right && a.top < b.bottom && a.bottom > b.top));
        });
      assert.equal(collisions, false, 'no overlapping start controls at ' + width + '×' + height);
    }
    assert.deepEqual(visits, []);
    // If navigation is cancelled, the tap must leave the player on the menu.
    await link.evaluate(el => el.addEventListener('click', event => event.preventDefault(), { once: true }));
    await link.locator('small').tap();
    assert.deepEqual(visits, []);
    assert.equal(await page.evaluate(() => window.__app.running), false);
    // Some embedded browsers ignore requests to open a second window.
    await page.locator('button[data-timer=quick]').tap();
    await page.locator('#mute').tap();
    assert.equal(await page.evaluate(() => window.__app.running), false);
    const saved = await page.evaluate(() => Object.entries(localStorage).sort());
    await Promise.all([page.waitForURL(store, { timeout: 10_000 }), link.locator('img').tap()]);
    assert.equal(context.pages().length, 1);
    assert.deepEqual(visits, [[store, undefined]]);
    await page.goBack();
    await link.waitFor();
    assert.equal(page.url(), url);
    assert.deepEqual(await page.evaluate(() => Object.entries(localStorage).sort()), saved);
    assert.equal(await page.locator('button[data-timer=quick]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#mute').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.evaluate(() => window.__app.running), false);
    await page.locator('button[data-color=teal]').tap();
    await page.getByRole('button', { name: 'Pause game' }).waitFor();
    assert.equal(await link.isVisible(), false);
  } finally {
    await browser.close();
  }
});

test('graphics and script failures still leave a direct App Store link', { timeout: 60_000 }, async () => {
  const browser = await playwright.chromium.launch({
    ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {}),
    args: ['--disable-webgl'],
  });
  try {
    for (const javaScriptEnabled of [true, false]) {
      const page = await browser.newPage({ javaScriptEnabled, viewport: { width: 320, height: 568 }, offline: true });
      await page.goto(url);
      const link = page.getByRole('link', { name: /App Store/ });
      await link.waitFor({ timeout: 10_000 });
      assert.equal(await link.getAttribute('href'), store);
      assert.equal(await link.getAttribute('target'), null);
      assert.equal(await page.locator('#start').isVisible(), false);
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test('collection book keeps pickups and replays an earlier world without losing or skipping unlocks', { timeout: 120_000 }, async () => {
  const browser = await playwright.chromium.launch({
    ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {}),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true,
      isMobile: true, deviceScaleFactor: 0.5, offline: true, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(installFrameClock);
    await page.goto(url);
    await page.evaluate(() => localStorage.setItem('twisty-loop-v1', '2'));
    await page.reload();
    const picker = page.locator('#world-book');
    assert.match(await picker.innerText(), /Dino Valley/);
    await picker.tap();
    const book = page.getByRole('dialog', { name: 'Collection book' });
    await book.getByRole('button', { name: 'Candy Town, locked' }).tap();
    assert.equal(await book.locator('.book-choose').count(), 0);
    await book.getByRole('button', { name: 'Animal Farm', exact: true }).tap();
    await book.getByRole('button', { name: 'Choose Animal Farm' }).tap();
    await page.locator('dialog.discovery-book').waitFor({ state: 'detached' });
    await page.getByRole('button', { name: 'Start with a blue tornado' }).tap();
    assert.equal(await page.evaluate(() => __app.G.theme), 'animals');
    const snapshot = await page.evaluate(() => {
      const game = __app.G;
      const chicks = game.objs.filter(o => o.type.id === 'chick');
      TornadoGame.finishAbsorb(game, chicks[0]);
      const untouched = localStorage.getItem('twisty-book-v1');
      document.querySelector('#c').dispatchEvent(new MouseEvent('mousedown', { button: 0, buttons: 1, clientX: 100, clientY: 128 }));
      game.emit('pull', { id: chicks[1].id });
      const partial = localStorage.getItem('twisty-book-v1');
      TornadoGame.finishAbsorb(game, chicks[1]);
      TornadoGame.finishAbsorb(game, chicks[1]);
      const first = JSON.parse(localStorage.getItem('twisty-book-v1'))[1].chick;
      for (const chick of chicks.slice(2, 5)) TornadoGame.finishAbsorb(game, chick);
      const count = JSON.parse(localStorage.getItem('twisty-book-v1'))[1].chick;
      __TUNING.FINALE_ZOOM_S = __TUNING.FINALE_DARK_S = __TUNING.FINALE_FLASH_S = 0.01;
      __jumpStage('universe');
      __finishStage();
      __app.postWinSeconds = 3;
      for (let i = 0; i < 6; i++) advanceFrame(50);
      return { untouched, partial, first, count, unlocked: localStorage.getItem('twisty-loop-v1') };
    });
    assert.deepEqual(snapshot, { untouched: null, partial: null, first: 1, count: 4, unlocked: '2' });
    await page.locator('#results-book').tap();
    assert.match(await book.locator('.book-goal-done').innerText(), /4 chicks/);
    await book.getByRole('button', { name: 'Choose Animal Farm' }).tap();
    await page.locator('dialog.discovery-book').waitFor({ state: 'detached' });
    assert.deepEqual(await page.evaluate(() => [__app.G.theme, __app.resultsOpen, __app.G.tick]), ['animals', false, 0]);
    await page.reload();
    await picker.tap();
    await book.getByRole('button', { name: 'Animal Farm', exact: true }).tap();
    assert.match(await book.locator('.book-discovered').first().innerText(), /Chick/);
    await page.keyboard.press('Escape');
    await page.locator('dialog.discovery-book').waitFor({ state: 'detached' });
    assert.match(await picker.innerText(), /Dino Valley/);
    await page.getByRole('button', { name: 'Start with a blue tornado' }).tap();
    const spaceGoal = await page.evaluate(() => {
      __jumpStage('solar');
      const game = __app.G;
      document.querySelector('#c').dispatchEvent(new MouseEvent('mousedown', { button: 0, buttons: 1, clientX: 150, clientY: 280 }));
      for (const rock of game.objs.filter(o => o.type.id === 'rock_s').slice(0, 4)) TornadoGame.finishAbsorb(game, rock);
      const solar = document.getElementById('hud-quest').textContent;
      __jumpStage('galaxy');
      return [solar, document.getElementById('hud-quest').textContent];
    });
    assert.deepEqual(spaceGoal, ['✓ Level challenge complete', 'Catch 2 red dwarfs · 0/2']);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
