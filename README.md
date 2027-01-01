# Twisty's Tornado

Twisty's Tornado is a one-finger 3D tornado game designed for a young child on an iPad. Pick one of five colors and drag toward the glowing scrap for your first pickup. Collect increasingly large objects to grow from a backyard tornado into a black hole. A complete run moves through the town, solar system, galaxy, and universe before looping back to a new Earth.

[Download on the App Store](https://apps.apple.com/us/app/twistys-tornado/id6838067563) · [Play the free web demo](https://bensl84.github.io/twistys-tornado/)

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

## 1.3 release candidate

After a turn in Destruction Rush, tap **Pass & play** to challenge someone on the same device. Hand it over at the score to beat. The next 60 seconds start on **Ready**. Each player can earn 8 extra seconds. Pass again to challenge the latest score, or retry solo. The target stays in memory and expires when the daily layout changes. Town records and unlocks are shared as usual.

In Classic Farm city, sweep up small scraps to fill the F1 meter. After a stretch of steering without a pickup, the dust devil can reach a little farther. A successful lift resets that reach. Growth still comes from collecting things. At F1, follow the arrow to chairs and other objects you can lift. When a nearby car is small enough, the arrow points to it. The collection book keeps the same goals. Between F1 and car size, a sustained sweep without a catch can reach one nearby object that helps you grow. Lifting your finger resets that reach. These changes apply only to the original Farm city in Classic.

Tap **Beach City** to jump straight into the water adventure. To use a specific starting color, choose **Worlds & collection book → Beach City**, then tap that color. Use **Pause → Start over** for another run in the same town and mode. Drag up into the waves, stay in the water briefly, and sweep back onto the sand. The flood can catch up to eight eligible objects over 1.6 seconds. Head left along the shore for the pier. Grow big enough to tear apart the Ferris wheel, then take the cruise ship into space. The beach has its own book page, three goals, best times and Rush record. A complete trip returns to Beach City. Original town progression and the seven-town Gold requirement stay independent.

In Classic towns, every fifth combo pickup can trigger a 1.5-second power with a four-second cooldown. Fire leaves a collecting trail, Electric strikes nearby objects, Ice freezes and shatters them, Galaxy pulls objects inward, and Gold gives 50 flat points. Each collecting power can pull at most three eligible objects. F5 splits once into three smaller funnels, collects up to nine extra objects and rejoins over 4.5 seconds. Rush uses the same gust, multiplier and scoring rules for all skins. The skin and F5 effects in Rush are visual only.

From the isolated worktree, run `node scripts/beach-preview.mjs` to rebuild the two offline previews in the sibling `Preview-Beach` folder. Open `index.html` for ordinary unlocks or `Powers.html` to try all five skins immediately. Each preview keeps a separate tab session. The generated game uses the ordinary save keys and never pre-unlocks the skins.

Use `npm test` for simulation and save checks, `npm run test:browser` for touch journeys and `node scripts/beach-performance.mjs` after preview generation to measure both layouts in local Chrome. Set `BROWSER_EXECUTABLE` to the Chrome binary if needed. The browser measurements cover desktop rendering at phone and tablet dimensions. Physical-device testing is separate.

## 1.2 playtest

Select **Rush**, then a tornado color. Each town has a daily layout and a separate local best score. Sweep up the daily target for eight extra seconds on the 60-second clock. The tower scores like any other pickup. Only the regular game advances worlds.

Chain pickups less than three seconds apart. In Rush, score 10 points per object tier, increasing the multiplier every five pickups up to 5×. Every fifth consecutive pickup while steering pulls up to three nearby eligible objects into the storm. Pausing freezes the combo. Both modes contribute to the collection and skins.

Open **Skins** to equip Fire (100 buildings), Electric (25 in a row), Ice (finish Snow Town), Gold (finish all seven towns) or Galaxy (100 planets). A skin mixes its pattern with your starting color. Returning players get credit for towns their existing unlocks prove they finished.

Run `npm run playtest` for the local game and private dashboard. Use the session password printed in the terminal. Opt in from the start screen for local testing. The dashboard separates regular runs from Rush starts, first pickups, active time, completions, retries and 5, 10 and 25 pickup chains. Scores and skin choices stay on the device. The public website and App Store build do not send these events.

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
- `sw.js` — cache-first service worker. This branch's cache build is `2026-12-19-twisty-v29-hosting`.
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
- `metrics/` — SQL collector, private dashboard, synthetic demo generator and integration checks. The collector has separate private admin and native pilot intake listeners, with a portable HTTPS hosting setup in metrics/hosting.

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

This backlog branch includes iOS play milestones, a local offline queue, a native participation control, and a private dashboard. The normal build has empty endpoint and pilot key settings. The adult pilot requires both settings and explicit opt-in.

See the [hosting and pilot runbook](#twisty-analytics-hosting) for a portable HTTPS deployment, local pilot, restricted intake, and operational checks. The [next-update privacy disclosure worksheet](#next-update-privacy-disclosure-worksheet) records the proposed App Store answers and release conditions. Those artifacts are for the analytics backlog, independently of the submitted 1.1 build.

The dashboard filters by build and date, labels native builds with `-ios`, and shows average and total observed active playtime, stage reach, completed runs, replays, and individual challenge completions. A missing final checkpoint may underestimate a run's duration. Time excludes paused play, background time and the space map. Counts are participating runs and measured challenges; they cannot provide unique players or longitudinal retention.

Verification: `npm test`, `node --test --test-concurrency=1 metrics/native-browser.test.mjs metrics/browser.test.mjs`, and `node --test scripts/ios-game.test.mjs`. The packaged-browser test uses a mocked native bridge connected to a real local collector. The simulator workflow verifies the default offline native build.

## iPhone and iPad support

Pick a color to start and drag one finger across the scene to move. Switch the level timer before you pick a color. During a run, tap the pause button to resume or return to the start screen. After finishing, **Play again** continues into the next world and **Back to start** takes you to the color and timer picker.

To report a problem, use the [Twisty’s Tornado support tracker](https://github.com/bensl84/twistys-tornado/issues). Reports are public. Include your device model, iOS or iPadOS version, and what happened. Leave out personal information.

## Privacy policy for the iOS app

Twisty’s Tornado is developed by Ben Leonard. The game works offline, has no accounts or advertising, and does not require an internet connection. Sound choices, timers, best times, unlocked worlds, and the collection book are stored on your device. Deleting the app removes its local app data.

### Optional play metrics

This section is the proposed policy for a future analytics-enabled update. The current public release sends no gameplay metrics. A private adult test build can optionally share gameplay statistics with the developer.

When enabled, play metrics include the game build, day, observed active playtime, levels and growth tiers reached, first pickup, challenge completions, run completion, and replays. Random event, visit and run identifiers prevent duplicate counts and connect events within a play session. A new visit receives a new random visit ID; old queued events keep their temporary IDs until delivery or expiration. A limited, shared pilot access key restricts test traffic. The app does not request a name, contact details, advertising or permanent device identifiers, precise location, photos, microphone input, or contacts. It does not transmit the collection book or best-time records.

The developer uses metrics solely to improve how the game plays and identify levels where players stop. Metrics are not sold, used for targeted advertising, or combined with other information to identify or profile a player. The network host necessarily handles connection information, including an IP address, in order to deliver a request securely. The configured collector is designed not to record connection addresses or request headers in its analytics database.

Data is transmitted over HTTPS to a first-party collector managed by the developer. The hosting provider processes traffic and stores data as needed to operate the service. The provider and its retention practices will be identified before metrics become publicly available.

Pending events expire after seven days. The collector removes raw event and session records on a 14-day retention schedule, and keeps daily aggregate totals for 90 days. Aggregates omit the individual event and session identifiers. Access to the dashboard is restricted to the developer. Turning sharing off in Privacy removes unsent events and stops new collection. Previously received data ages out on the schedule above. Because we avoid persistent identifiers, we cannot reliably associate individual submitted records with a person or device.

### Children and privacy choices

The game is available to play without sharing metrics. The private pilot is for adult testing only. Public analytics involving children will remain disabled until the appropriate consent or other privacy basis, parent notice, provider controls and privacy disclosures have been reviewed.

For general privacy questions, use the [Twisty’s Tornado GitHub support tracker](https://github.com/bensl84/twistys-tornado/issues). It is public. Do not post a child’s name, contact details, account information, or any other private information. A private support route will be provided before public analytics is enabled for requests that require confidential handling.

## Twisty analytics hosting

The native analytics collector is for a private adult pilot. It has two separate listeners and stores events in SQLite:

| Listener | Exposure |
| --- | --- |
| 8787 | Private dashboard and admin API, authenticated |
| 8788 | Only health and token-restricted event intake; safe to place behind TLS |

The standard app bundle has no intake URL or pilot key and remains offline. The pilot uses a distinct bundle identifier so installation on the iPhone preserves the App Store copy. Only an explicitly configured private test build can enable sharing. The access key is a shared test admission key and may be extractable from a test app. Do not use it as user authentication or publish it in a public build.

### Prepare the private deployment

Use a personal host with persistent storage. Do not reuse any BlueHat account, host, credentials, or project. No paid infrastructure is provisioned by this branch. The included Compose setup runs Node 22 and Caddy on a host with Docker Compose, a public DNS name pointing to that host, and ports 80/443 available for certificates. Caddy directs only the intake and health endpoints to port 8788. The admin port is bound to loopback. The collector stores no client addresses, user-agent strings, request headers or bodies beyond the validated event schema. The Caddy access log is disabled, runtime logs discarded, and forwarding address headers removed.

Create a private `.env` in this directory from `.env.example` and fill in the host, admin password, and random key. Use a password manager or local secure generator and at least 32 random bytes for both secrets:

```sh
openssl rand -hex 32
```

Set restrictive permissions on the file. Collection starts disabled until `METRICS_COLLECTION_ENABLED=1` is deliberately supplied. Do not commit the private file.

```sh
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

A trusted certificate must be verified before the iPhone build is configured. Confirm the public health endpoint responds and public `/`, `/api/summary` and `/api/collection` return 404. A tokenless event request must return 403. Use the private dashboard over an SSH tunnel to the host’s loopback port, with its separate admin username/password. Never publish port 8787 on a public interface.

```sh
ssh -N -L 8787:127.0.0.1:8787 your-personal-host
```

Open http://127.0.0.1:8787 in a private browser. The password is kept outside the app. SQLite data resides on a named persistent volume, independent of the game repository and App Store release. Any storage backup must be encrypted and honor the data retention periods, including removal of old copies; do not configure indefinite raw-data backups.

### Local Mac or named tunnel

A personal host may instead run `node metrics/server.mjs` directly with the following environment variables set from a private file or secret manager:

- `METRICS_NATIVE_PILOT=1`
- `METRICS_DB_PATH` (private, persistent path)
- `METRICS_ADMIN_USER`, `METRICS_ADMIN_PASSWORD` (at least 24 characters)
- `METRICS_PILOT_TOKEN` (43–128 URL-safe ASCII characters)
- `METRICS_COLLECTION_ENABLED=1` (adult pilot only)
- `METRICS_DATA_LABEL=Private adult pilot`

Both listeners bind to loopback by default. Point a personal HTTPS tunnel only to port 8788. A Cloudflare Quick Tunnel can be used for a bounded developer test with the random test key; it is temporary, publicly reachable, and cannot be used for real player traffic. A stable personal tunnel or the Compose deployment requires a verified personal owner and approved provider. Never use a BlueHat tunnel.

For any chosen provider, confirm its account ownership, HTTPS endpoint, traffic/logging policy, disk persistence, deletion and backup settings, and free allocation or authorized budget before public use.

### iPhone test

Use a separate native debug build installed only on the developer’s personal iPhone. Supply the HTTPS event URL and private pilot key via an ignored local xcconfig or build environment:

```text
PRODUCT_BUNDLE_IDENTIFIER = com.benleonard.twistystornado.analytics-pilot
TWISTY_DISPLAY_NAME = Twisty Pilot
TWISTY_METRICS_ENDPOINT = https:/$()/your-private-host.example/v1/events
TWISTY_METRICS_PILOT_TOKEN = <random pilot key>
```

The empty expansion avoids xcconfig treating `//` as a comment. The package script rejects a configured pilot unless the Debug configuration, dedicated pilot bundle identifier, and both private settings are present. The native Release configuration also refuses pilot keys. No key or actual host belongs in source, GitHub Actions logs, an archive intended for the store, or the 1.1 submission. Keep the configured debug build separate from the submission worktree.

Verify the dashboard starts empty or clearly marked as synthetic. Start the test build with sharing off and verify no events arrive. Opt in in Privacy, play a short run, reach a later stage, and check the displayed playtime/levels. Disable internet briefly, play to a checkpoint, reconnect, and verify queued events arrive once. Opt out, verify no new events, and verify the pending queue is cleared. Test app restart and ensure the app still works offline.

The device does not contain admin credentials. Changing the endpoint or pilot key clears the previous device consent and pending data. This is a private test of a future feature, independent from the public release.

### Pause / restart

Pause the service using the authenticated private admin API (POST `/api/collection` with `X-Twisty-Admin: pause`) or use the control CLI:

```sh
docker compose exec collector node metrics/manage.mjs status
docker compose exec collector node metrics/manage.mjs pause
docker compose exec collector node metrics/manage.mjs resume
```

The database pause survives restart. A resume has no effect while `METRICS_COLLECTION_ENABLED=0`. Stop the named tunnel or the edge service to remove external access. Rotate the pilot key and retire test builds after the pilot. Raw events and daily totals are removed by the 14-day/90-day retention schedule, enforced at startup and hourly. At shutdown, the local pilot can be stopped without touching the game or the App Store.

References: [Caddy HTTPS](https://caddyserver.com/docs/automatic-https), [Docker Compose secrets](https://docs.docker.com/compose/how-tos/use-secrets/), [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/).

## Next-update privacy disclosure worksheet

Draft for the analytics backlog. The published privacy policy and App Store Connect record for 1.1 remain unchanged.

### App Store Connect privacy answers

For a later release that enables the gameplay metrics described here, after confirming the deployed host and data practices:

| Question | Proposed answer |
| --- | --- |
| Does this app collect data? | Yes, for optional participating runs |
| Usage Data → Product Interaction | Collected for Analytics; not tracked; proposed not linked to the user's identity |
| User Content → Gameplay Content | Collected for Analytics; not tracked; proposed not linked to the user's identity |
| Tracking | No |
| Third-party advertising, marketing or personalization | None |
| Accounts, advertising/device IDs, precise location, contact information | None collected by the game |
| Privacy policy URL | Existing README policy anchor on main when the next release policy is published |
| Privacy choices | Native Privacy setting to opt out, plus the published policy |
| Support | Existing GitHub support tracker; avoid private information in public issues |

The 1.3 App Store manifest declares no collection. Only for a separate private pilot, replace the bundled privacy manifest with `metrics/hosting/PilotPrivacyInfo.xcprivacy` in an isolated checkout before configuring analytics. Verify the resulting pilot archive. The pilot manifest discloses Product Interaction and Gameplay Content for Analytics with linkage/tracking flags false. Temporary event/visit/run IDs prevent duplicate counts and group events within a session, then expire. The shared adult pilot key authenticates the test build, not an individual. Confirm the hosting provider does not persist or join network identifiers with game events. If it does, revisit the categories and linkage answers. Data is collected even if the feature is optional; do not hide disclosures based on opt-in. Apple-defined optional disclosure may apply in some circumstances, but this draft chooses to disclose.

[Apple App Privacy details](https://developer.apple.com/app-store/app-privacy-details/) and [privacy manifest data types](https://developer.apple.com/documentation/bundleresources/app-privacy-configuration/nsprivacycollecteddatatypes/nsprivacycollecteddatatype).

### Parent and child privacy

The recorded 1.0 category was Games/Casual with a 9+ age rating. This is a family-accessible game. The private test build is limited to adult testers; its consent button is not verifiable parental consent.

Before any public analytics collection involving children, determine and document which privacy laws and collection basis apply. The FTC describes a limited internal-operations exception for analytics and persistent identifiers under COPPA. It does not authorize arbitrary tracking, profiling, or collection of other personal information. The developer must confirm the service provider practices, purpose limitation, legally sufficient notice and contact information, and consent requirements under applicable law. Keep the public build disabled until this is resolved. The current event schema has no stable device or account identifier, and no advertising SDK.

Use the existing GitHub support tracker for general questions with explicit instructions against posting private details. Establish a confidential route and any legally required operator contact details before enabling public collection. Verify deletion, opt-out and retention practices against the actual deployed host. The app can stop new collection and delete unsent events; previously submitted ephemeral records cannot be reliably attributed to an individual without additional information.

References: [FTC COPPA FAQ, internal operations](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions), [Apple App Review privacy guidelines](https://developer.apple.com/app-store/review/guidelines/).

### Future App Review notes (draft)

Twisty’s Tornado works offline without accounts or ads. Optional first-party gameplay metrics are used to understand active playtime, progression, challenge completion and replay. The game is fully functional without sharing. Please see Privacy on the start screen for the participation notice and opt-out. There is no advertising identifier, cross-app tracking, name or account collection. The server retains raw milestones on a 14-day schedule and non-identifying daily totals for 90 days. A private collector is selected by the native bundle configuration and network requests use HTTPS.

Update these notes to reflect the final approved host, privacy basis, user-facing opt-in flow, contact route and physical-device validation. Do not submit this draft or change the 1.1 record.

### Release gate

- Adult pilot ingestion succeeds on a personal iPhone, including outage, restart and opt-out.
- Verify the production host owner, contractual terms, TLS, no retained client IP/request logs, storage/backup deletion and no unapproved costs.
- Finalize policy, legally sufficient collection basis/parent notice and confidential privacy contact. Reflect actual data flows in privacy labels and manifest.
- Remove the private pilot admission secret from public archives and implement the approved production enrollment/ingress configuration.
- Publish policy and update App Store Connect only as part of the next authorized release. The analytics PR remains draft until then.
