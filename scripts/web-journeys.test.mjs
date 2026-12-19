import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch (error) {
  if (!process.env.PLAYWRIGHT_PATH || error.code !== 'MODULE_NOT_FOUND') throw error;
  playwright = require(process.env.PLAYWRIGHT_PATH);
}
const url = new URL('../index.html', import.meta.url).href;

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
      console.info(`${mode}: ${run.elapsed} seconds from start through results at one frame per second near each deadline`);
      await results.getByRole('button', { name: 'Back to start' }).click();
    }
    assert.deepEqual(errors, []);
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

test('F5 collapses before solar arrival and steering restores the gameplay camera', {timeout: 150_000}, async () => {
  const browser = await playwright.chromium.launch(process.env.BROWSER_EXECUTABLE
    ? {executablePath:process.env.BROWSER_EXECUTABLE}
    : {args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try {
    const page = await browser.newPage({viewport:{width:740,height:420},deviceScaleFactor:.5,offline:true});
    await page.addInitScript(installFrameClock);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    for (const reduced of [false,true]) {
      await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
      await page.goto(url);
      await page.locator('[data-color="blue"]').click({force:true});
      const phases = await page.evaluate(() => {
        const {R} = __app, hole = R.scene.getObjectByName('Player black hole');
        const infall = R.scene.getObjectByName('Infall');
        function sample(ms) {
          advanceFrame(ms);
          const G = __app.G;
          const cameraOffset = R.camera.position.distanceTo(G.camPos) / G.camDist;
          return [G.stage,hole.visible,infall.visible,cameraOffset > .1];
        }
        __finishStage();
        const lead = sample(3000);
        const collapse = sample(2200);
        advanceFrame(810);
        const arrival = sample(700);
        return [lead,collapse,arrival];
      });
      assert.deepEqual(phases,[
        ['town',false,false,false],
        ['town',true,!reduced,!reduced],
        ['solar',true,!reduced,!reduced]
      ]);
      await page.mouse.move(370,240);
      await page.mouse.down();
      const resumed = await page.evaluate(() => {
        advanceFrame(20);
        const {G,R} = __app;
        return [G.finger.down,R.scene.getObjectByName('Infall').visible,R.camera.position.distanceTo(G.camPos)<.001];
      });
      await page.mouse.up();
      assert.deepEqual(resumed,[true,false,true]);
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
});
