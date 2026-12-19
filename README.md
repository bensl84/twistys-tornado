# Twisty's Tornado

Twisty's Tornado is a one-finger 3D tornado game designed for a young child on an iPad. Pick one of five colors and drag toward the glowing scrap for your first pickup. Collect increasingly large objects to grow from a backyard tornado into a black hole. A complete run moves through the town, solar system, galaxy, and universe before looping back to a new Earth.

[Download free on the App Store](https://apps.apple.com/us/app/twistys-tornado/id6838067563) · [Play the current game](https://bensl84.github.io/twistys-tornado/)

![Smoothing reference view, captured in v9 before the timer HUD](docs/screenshot.png)

## Current state

The canonical game is the root `index.html`. It contains the game code and an inlined copy of three.js r158, so the game itself can open from `file://` without a build step or network connection. That file is built from `src/` (see [Edit and build](#edit-and-build)) and committed, so GitHub Pages serves it as-is. This v12 source refreshes the town with softer tree, vehicle and roof silhouettes, finer grass and less washed-out distance haze. The reference town scene draws about 2.20 million triangles, down from 2.36 million in v11; the game retains up to 2× display resolution. The v11 space visuals and v10 run statistics remain. GitHub Pages serves `main` from the repository root; [Pages deployment history](https://github.com/bensl84/twistys-tornado/deployments) identifies the deployed revision independently of this source document. Local test results alone are not proof of deployment or iPad readiness.

The [graphics exit gate](docs/graphics-exit-gate.md) defines measurable smoothness, frame-rate and regression requirements. Local checks are separate from final visual approval and actual-iPad performance proof.

The space stages now feature eight textured planets on animated solar orbits, Saturn/Uranus rings, an asteroid belt, the Kuiper Belt, and an Earth-orbiting Moon, satellite, shuttle and station. The Milky Way has a barred-spiral overview; the universe uses distinct galaxy forms, clusters, filaments and voids. Tap **◎** to see the whole space stage and tap again to return to play. This pauses gameplay while the solar orbits continue moving.

These are science-inspired illustrations, not a scale model or a current-position star chart. Distances, sizes and speeds are compressed; spacecraft and pickup density are fictionalized for the game. See [space graphics and verification](docs/space-visuals.md) for screenshots, references and precise boundaries.

The browser title is **Twisty's Tornado**. The Apple touch icon and web-app manifest use **Twisty** as the Home Screen label.

Current limitations are recorded rather than hidden:

- A fresh five-seed deterministic logic run passes every acceptance gate, but there is no current physical-iPad performance receipt.
- The root page registers the service worker when served over HTTP(S) and links `manifest.webmanifest` and `icon-180.png` as the Apple touch icon. Adding to the Home Screen on the real iPad is not yet verified.
- Most gameplay and pacing values are in the `TUNING` block in `src/game/00-tuning.js`; renderer geometry and presentation constants also exist in the other `src/game/` files.

See [the last full audit (v10)](docs/audit.md) for category ratings, evidence, risks, and the documentation ownership map.

## Timer and end-of-run results

A small live display shows time in the current form, total run time and consumed mass percentage. It counts foreground playing time, including slow-motion/hitstop and the short playable stage-win celebration, but excludes the color picker, space overview, background/context-loss time, world rebuilding, finale animation and results screen. It is a stopwatch for the whole run; the separate level clock below is the only countdown.

### Level clock

Each level has a maximum time so nobody gets bored. The start screen has three settings, remembered on the device:

| Setting | Town clock | Each space clock | Full run estimate |
|---|---|---|---|
| Short | 45 s | 30 s | Up to 3 min |
| Normal (default) | 90 s | 60 s | Up to 6 min |
| Long | 4:00 | 3:00 | Up to 14 min |

The start screen estimates the time from town to results, including the four clocks, celebrations and finale. Pauses, space overviews, backgrounding and graphics recovery suspend the run. Picking a pace keeps the color picker open. At 10 seconds left the player grows to the level's biggest size, everything becomes edible, a countdown ring appears, and an arrow points to the goal. At 0 the clock helps finish the stage. The countdown and transitions use foreground time independently of the rendering rate.

The last level's goal is a big black hole, drawn about one and a half times the player's own black hole. On Short and Normal the player swallows it. On **Long**, reaching it or running out of time gets the player pulled in, and the results say *Swallowed by the black hole!* The universe's galaxies are drawn in five different looks (arm count, winding, flattening and colour), so neighbours differ.

Best times are kept per setting and per level in local storage (`twisty-best-v1`). Steer during a level and finish before its clock runs out to earn a star and qualify for a best time. The results card shows each level's time, uses ⏱ when the clock finished it or the player left it unattended, and marks new bests with ★. Assisted runs still unlock the next world.

After the universe finale, the summary shows time and consumption for **Tornado**, **Black hole**, and **Total**. The next world and both actions stay visible while the statistics scroll. **Play again** starts the next town with the same color and pace. **Back to start** lets you pick a new color or pace while keeping unlocked worlds, best times and sound preferences. During a run, **Pause game** offers **Resume** and **End this run**. In a browser, Escape also opens or dismisses the pause menu.

- Farm-city mass: consumed collectible mass ÷ all generated town collectible mass.
- Game-universe mass: average of the consumed-mass fractions in solar, galaxy and universe stages, weighted equally. Unvisited stages contribute zero.
- Combined consumption score: average of farm-city and game-universe percentages, not a physical sum of town and cosmic mass.

Each object's mass proxy is its generated size cubed. Dust counts, but shaking or partially absorbed objects do not; each completed absorption counts once. Roads, terrain and decorative backgrounds are excluded. Percentages are clamped to 0–100, show one decimal, and show `<0.1%` for tiny positive amounts. Finishing a stage does not automatically set its consumption to 100%. These are game estimates, not kilograms or a measured fraction of the real universe.

## Worlds and collection book in 1.1

Open **Worlds & collection book** before choosing a color to see each town’s three optional challenges, completed discoveries, and remaining objects. Picking an unlocked town changes the next run. Selecting a town from the results book starts that town immediately with the same color and timer. Finish the newest unlocked town and its three space stages to open the next town. Replaying an earlier world keeps every unlock and advances to its neighbor.

Each town keeps its own finds. Space has a shared page with one challenge per space stage. A pickup counts when it finishes after steering in that stage, including small objects swept into dust. Unattended stages and goals pulled in by the timer do not earn collection credit. The clock still helps players reach the next world. Challenges carry over across runs and never block a new world.

Version 1.0 unlocks carry forward. The collection starts empty on upgrade because the older game stored no object history. Book progress stays on the device under `twisty-book-v1`; web and iOS saves are separate.

## Discovery worlds, sound and helpers

Every trip through the black hole lands in a town with one new kind of thing mixed in. The first visit is the plain farm city; then Animal Farm 🐄, Dino Valley 🦖, Candy Town 🍭, Snow Town ⛄ and Castle Town 🏰; from the sixth trip on, Everything Town 🌈 mixes them all at reduced density. Each world adds things at every tier (for example chicks up to giraffes, gumdrops up to a gingerbread house), snow and candy towns get their own ground colour, and a picture card names the world when she lands in it. The game display shows the current stage and its place in the four-stage run. On the web the trip count is kept in local storage (`twisty-loop-v1`). Clearing site data returns to the plain town.

- **Sound:** a quiet generated tune (bright in town, slow in space), an extra sound layer by material on every absorb (rustle, clank, knock, animal boop, dino growl, candy chime, snow crunch, stone thud, star shimmer), a low hum as a black hole, and a rate limit so a super-size feast never starts more than ten sounds in 0.2 s. The 🔊 button in the bottom-right corner mutes everything and is remembered on the device.
- **Goal beacon:** a soft column of light stands over each level's goal and brightens once the clock super-sizes her.
- **Adaptive quality:** if frames run longer than 25 ms for about two seconds, the backing resolution steps down (to 80, 66, then 55 % of the start value) and steps back up after about ten seconds of headroom. `?quality=fixed` pins full quality; the graphics gate uses it.
- **Start buttons:** the colour discs are real buttons, so they work with a keyboard and assistive tech as well as touch.

## Repository map

- `index.html` — the built, deployed game: renderer, touch controls, sound, stage logic, inlined three.js, and the `window.__sim` test harness. Do not edit it by hand; edit `src/` and rebuild.
- `src/page.html` — page shell (head, markup, script wrappers) with `#include` lines; `src/style.css`; `src/game/00-tuning.js` … `11-app.js` — the game in load order, sharing one scope; `src/vendor/three.r158.min.js` — three.js.
- `scripts/build.mjs` — rebuilds `index.html` from `src/`; `--check` fails if they differ.
- `package.json` / `package-lock.json` — pins Playwright 1.56.1 for the browser tests and `sim.mjs`.
- `.github/workflows/ci.yml` — on every pull request and push to `main`: build check, unit tests, truth audit, context-loss browser test and the logic gates.
- `sim.mjs` — Playwright runner for deterministic offline simulation and acceptance gates.
- `sw.js` — cache-first service worker. This branch's cache build is `2026-12-19-twisty-v28-analytics`.
- `manifest.webmanifest` and `icon-*.png` — install metadata and icons, linked from the page head.
- `docs/screenshot.png` — v9 smoothing reference screenshot, with a fixed close-view camera; unchanged geometry in v10, before the timer HUD.
- `docs/audit.md` — the last full repository and product audit (v10 baseline).
- `docs/space-visuals.md` — space-graphics behavior, screenshots, scientific boundaries and local verification.
- `scripts/space.test.mjs` — dependency-free regression tests for planet order, orbital motion, moving-body pickup lookup and stage isolation.
- `scripts/graphics.test.mjs` — dependency-free mesh-normal, rounded-edge and resolution regression tests.
- `scripts/run-stats.test.mjs` — mass denominators, exactly-once absorption, phase totals, reset and formatting tests.
- `scripts/level-timer.test.mjs` — level-clock presets, super size at 10 s left, the goal fly-in at 0 and the clock stopping at the win.
- `scripts/worlds.test.mjs` — trip order, themed generation, a finite mesh for every themed thing, and tiers that match sizes.
- `scripts/context-loss.test.mjs` — real-browser check that a lost WebGL context freezes the game and level clock and a restored one draws again.
- `scripts/web-journeys.test.mjs` — browser regression for pause, trapped input, timing through slow frames, and returning to the picker with preferences and progress saved.
- `scripts/graphics-gate.mjs` and `docs/graphics-exit-gate.md` — repeatable browser graphics checks and the acceptance contract.
- `scripts/truth_audit.rb` — documentation classification and local-link check, copied from truth-audit skill version 2.0.0.
- `metrics-client.js` and `metrics-config.js` — optional first-party web play milestones. The published-site endpoint is empty, so this branch does not send public play data.
- `metrics/` — SQL collector, private dashboard, synthetic demo generator and integration checks. The collector binds only to loopback and supports an optional native pilot behind a first-party HTTPS reverse proxy.

## Gameplay metrics backlog and local preview

The first metrics release measures participating **runs**, not unique children. It records a page load when an existing metrics preference is present, actual first gameplay input, first completed absorption, active playtime checkpoints every 15 seconds, stage and tier milestones, stage goals, challenge completions, results and actual replay starts. The finale rebuilds a new town before results; that rebuild does not count as a new run. Dashboard percentages use run starts for their denominator, group later milestones by the original run-start day/build and mark recent counts provisional while offline events may still arrive. A new player preference chosen during a visit does not retroactively create an eligible load. This cannot measure overall traffic, opt-in rate or return visits across days.

The public GitHub Pages endpoint in `metrics-config.js` is intentionally unset. To inspect the working local preview, use Node.js 24, two terminals and a locally generated admin password. Keep the password out of source files. The demo generator refuses to overwrite an existing demo database.

```powershell
node metrics/demo.mjs
$env:METRICS_LOCAL_ONLY='1'
$env:METRICS_DB_PATH="$PWD\metrics\demo.sqlite"
$env:METRICS_DATA_LABEL='SYNTHETIC DEMO — NOT REAL PLAYERS'
$env:METRICS_ADMIN_USER='ben'
$env:METRICS_ADMIN_PASSWORD='<choose-a-local-password>'
node metrics/server.mjs
```

In the second terminal, from the repository root:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8787/` for the private dashboard and `http://127.0.0.1:8000/` for the game. On the start screen, **Local test metrics** can opt into collection on this computer. Turning it off clears pending browser records. The game continues if the collector is unavailable. The dashboard uses Basic authentication on loopback for local preview; this client rejects non-loopback endpoints. The web collector remains a loopback preview. The native pilot configuration is documented below.

Tests: `node --test scripts/*.test.mjs metrics/server.test.mjs`. To run the actual browser test and existing simulation/graphics gates, set `PLAYWRIGHT_PATH` to an installed Playwright package. If its bundled browser is unavailable, set `BROWSER_EXECUTABLE` to a local Chrome executable. The browser test uses ports 8000 and 8787 and keeps its synthetic database temporary.

```powershell
node --test metrics/browser.test.mjs
node sim.mjs --seeds 1-5 --render 0 --gates
node scripts/graphics-gate.mjs --seconds 5
```

The local collector stores validated milestone records for 14 days and daily totals for 90 days. It accepts only the configured game origin, has a server-side collection stop control, and never places a database/admin secret in the public game. A live rollout additionally needs an exact hosting owner, logging and backup retention review, cost controls, privacy notice/collection basis, administrator access, and a target-iPad read-back before enabling real child play data. Do not reuse a shared project whose ownership or existing data is unclear. These implementation notes do not establish legal compliance or production readiness.

## Edit and build

Edit files under `src/`, then rebuild and commit both `src/` and `index.html`:

```sh
npm run build    # node scripts/build.mjs
npm run check    # fails if index.html is not exactly the src/ build
```

The build only concatenates files, so the output is byte-for-byte what the sources say; there is no minifier or bundler. CI rejects a pull request whose `index.html` was edited directly or not rebuilt. The build identifier lives in two places: the `twisty-build` meta tag in `src/page.html` and `BUILD` in `sw.js`.

## Run locally

For the game alone, open `index.html` directly in a WebGL-capable browser.

To exercise service-worker behavior, serve the repository over HTTP and open the printed localhost address:

```sh
python3 -m http.server 8000
```

Service workers do not register from `file://` pages.

## Run the deterministic test

Run the focused geometry and orbital regression tests with Node.js alone:

```sh
node --test scripts/*.test.mjs
```

The runner requires Node.js 22.5+ plus Playwright with Chromium. `npm ci` installs the pinned Playwright; `npx playwright install chromium` fetches its browser. An existing installation also works through `PLAYWRIGHT_PATH` (and `BROWSER_EXECUTABLE` for a specific Chromium).

```sh
npm ci && npx playwright install chromium
npm test               # unit tests
npm run test:browser   # browser journeys and WebGL recovery
```

```sh
node sim.mjs --seeds 1-5 --render 0 --gates
node sim.mjs --seeds 1 --seconds 60 --render 1
```

Timer settings, a slow child and discovery worlds each have their own run; these apply the safety and `levels` gates only, because the pacing gates assume the regular bot in the plain town on Normal:

```sh
node sim.mjs --seeds 1-5 --render 0 --gates --timer quick
node sim.mjs --seeds 1-5 --render 0 --gates --slow
node sim.mjs --seeds 1-5 --render 0 --gates --timer long --slow
node sim.mjs --seeds 1-5 --render 0 --gates --theme all
```

The first command is the fast logic and progression gate. The second is a rendered benchmark, but `sim.mjs` forces software rendering; its result is environment-specific and does not replace testing on the target iPad. Use `node scripts/graphics-gate.mjs --seconds 10` for the separate normal-browser graphics smoke gate and fixed reference screenshots.

## Release rule

Before publishing a change to any cached root asset, update `BUILD` in `sw.js`, run the deterministic and local graphics gates, and test the deployed URL. Track the remaining target-device and human signoff rows in the graphics exit gate; a local pass is not full graphics acceptance. A source change, a successful local test, a GitHub Pages deployment, and a physical-iPad result are separate evidence lanes; do not treat one as proof of the others.

The 2026-09-15 source checks do not establish physical-iPad readiness. A complete run on the target iPad remains the next device-validation step. Publishing requires the user's authorization and confirmation of the exact Pages build and live service-worker cache. To roll back, use a normal revert commit and a new cache BUILD identifier; never rewrite published history or reuse the old cache name.

## iPhone and iPad app

Open [the Xcode project](ios/Twisty.xcodeproj) and select the shared Twisty scheme. It targets iOS and iPadOS 17 or later. The resource build uses Node.js 22 or later. For a Node binary outside the normal system and Homebrew paths, pass an absolute `TWISTY_NODE` build setting.

The app packages the same game from `src/` as an offline resource. Its WebKit view opens only that bundled file. The app includes a native pause menu and keeps sound, timer, best times and unlocked worlds in local app preferences. The iOS build bundles the shared metrics client, excludes website-only install metadata and service worker, and keeps network collection disabled unless the native pilot endpoint is configured.

The iOS CI workflow runs the app’s startup, pause and persistence smoke test on iPhone and iPad simulators. The [graphics exit gate](docs/graphics-exit-gate.md) documents the separate physical iPad playthrough and performance evidence required to validate the game on device. Version 1.0 uses the app identifier `com.benleonard.twistystornado`. See the [support](#iphone-and-ipad-support) and [privacy policy](#privacy-policy-for-the-ios-app) for the iOS app.

## Native analytics pilot (next update)

The backlog branch includes the iOS-to-collector transport, local queue, privacy control and dashboard. The default build has an empty `TWISTY_METRICS_ENDPOINT` setting. The app still plays entirely offline; it never contacts the collector without both a configured HTTPS endpoint and an enabled participation setting.

To evaluate a pilot in a controlled environment, run Node 22 or later with:

- `METRICS_NATIVE_PILOT=1`
- `METRICS_DB_PATH` set to a persistent, access-restricted SQLite path
- `METRICS_ADMIN_USER` and a generated `METRICS_ADMIN_PASSWORD` of at least 24 characters kept outside the repository
- `node metrics/server.mjs`

The service listens on `127.0.0.1:8787`. Configure a trusted HTTPS reverse proxy for the first-party `/v1/events` route. Protect the dashboard and its API behind private access and the application's admin credentials; do not expose the raw HTTP listener. Avoid request-body and client-address logging and limit public intake at the proxy. The native app uses an ephemeral URL session, sends only to the configured HTTPS endpoint, declines redirects, and never transmits the collection book or a persistent player/device identifier. Public ingestion is rate limited and schema validated, but a client can submit fabricated events, so treat aggregate counts as approximate.

For a configured test build, supply `TWISTY_METRICS_ENDPOINT=https://<first-party-host>/v1/events` as an Xcode build setting. The Privacy screen exposes a participation confirmation in that build. It is an initial adult-facing control, and the appropriate parent participation/consent approach, privacy policy, App Store privacy disclosures, hosting and physical-device HTTPS delivery must be reviewed and verified before enabling it for real players. Increment the notice version if participation terms change.

The dashboard filters by build and date, labels native builds with `-ios`, and shows average and total observed active playtime, stage reach, completed runs, replays, and individual challenge completions. A missing final checkpoint may underestimate a run's duration. Time excludes paused play, background time and the space map. Counts are participating runs and measured challenges; they cannot provide unique players or true longitudinal retention.

Verification: `npm test`, `node --test metrics/native-browser.test.mjs metrics/browser.test.mjs`, and `node --test scripts/ios-game.test.mjs`. The packaged-browser test uses a mocked native bridge connected to a real local collector, while the simulator workflow verifies the default offline native build.

## iPhone and iPad support

Pick a color to start and drag one finger across the scene to move. Switch the level timer before you pick a color. During a run, tap the pause button to resume or return to the start screen. After finishing, **Play again** continues into the next world and **Back to start** takes you to the color and timer picker.

To report a problem, use the [Twisty’s Tornado support tracker](https://github.com/bensl84/twistys-tornado/issues). Reports are public. Include your device model, iOS or iPadOS version, and what happened. Leave out personal information.

## Privacy policy for the iOS app

Twisty’s Tornado works offline and has no accounts or ads. The analytics backlog build has optional first-party play metrics. Sharing is disabled in an ordinary build. In a configured pilot, participation is off until explicitly enabled through the native Privacy screen.

The app stores your sound setting, timer choice, best times, unlocked worlds and collection progress on your device. Delete the app to remove its saved data from the device. The collection book and best times are stored on device. Optional metrics record short-lived run and visit IDs, build version, milestones and observed playtime. Raw analytics events are retained for up to 14 days, daily aggregates for up to 90 days, and queued events for up to seven days. Turning sharing off clears pending device events and stops new collection. The pilot privacy notice and App Store privacy disclosures must be reviewed before enabling live collection.

For privacy questions about the app, use the support link above.
