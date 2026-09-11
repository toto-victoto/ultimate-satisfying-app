# The Ultimate Satisfying App — AI handoff summary

> **Purpose of this file:** give any AI/developer enough product, UX, technical, infrastructure, history, and roadmap context to resume work without the original conversation.
>
> **Repository:** `toto-victoto/ultimate-satisfying-app`
> **Branch:** `main`
> **Web POC:** `https://toto-victoto.github.io/ultimate-satisfying-app/`
> **Current product stage:** feasibility POC / visual-direction exploration. Not production-ready.
> **Important:** as of this handoff, `main` is at/after `b78b476` and the latest GitHub Pages build is **failing because Skia/CanvasKit is evaluated by Expo Router's Node static renderer**. See “Current blocker” below. The last known green deployment before the latest visual change was `996dbe2`.

---

## 1. Product concept

The working name is **The Ultimate Satisfying App**.

The core concept is deliberately simple: an **infinite vertical feed of tiny, endlessly playable satisfying/ASMR interactions**. Think TikTok/Instagram Reels navigation, except every feed item is an interactive micro-experience rather than a video.

There is intentionally **no finished state inside a game**. A game should keep responding forever. The user decides when they are done and swipes up to get the next experience.

The intended emotional loop is:

`open app → immediately touch/play → satisfying visual/audio/haptic feedback → curiosity → swipe → new interaction → repeat`

The product should feel more like a **feed of tactile digital objects** than a conventional mobile game.

### Product principles already decided

- Mobile-first: target **iPhone + Android**.
- Expo/React Native was chosen so the same codebase can later become native while retaining a browser POC.
- The browser POC is important for fast iteration and is deployed on GitHub Pages.
- No backend for the POC. Local persistence only.
- Experiences are infinite; the user swipes when they want the next one.
- The feed is generated progressively in batches, not materialized as a fixed full history.
- Feed order should be random and should not repeat the same game immediately.
- Refreshing the browser should start a fresh feed from the beginning. History persists, **feed position does not**.
- The first ad should not appear too early. Current rule: **7 games, then one mock ad**.
- History lives in a secondary view, not by reconstructing the previous feed.
- Favorites are a first-class secondary navigation destination.
- Audio and haptics are part of the experience, not decoration.
- UI should remain minimal and not look like a generic F2P game.

---

## 2. Retention / metagame direction

A conventional visible XP/gems/daily-reward system was discussed and intentionally **not chosen as the primary direction**.

The preferred retention strategy is **progression without polluting the feed**:

1. Immediate/session retention comes from sensory quality and “what will I get next?” discovery.
2. Users gradually **discover variants** of experiences/materials.
3. A collection can show discovered experiences/variants and favorites.
4. A very subtle profile level/XP may exist later, but should stay secondary and should not produce constant `+25 XP`, chest, gem, streak, or level-up overlays in the feed.
5. Possible later variants:
   - Pop: bubble / glass / foam / jelly / water
   - Wave: water / silk / sand / smoke
   - Stretch: jelly / rubber / fabric / liquid metal
6. Occasional soft discovery copy such as `new texture discovered ✦` is preferable to F2P reward popups.

The product should be **gamified through discovery and collection**, while the feed remains calm, tactile, and ASMR-like.

---

## 3. Visual direction

The selected direction is **soft tactile / premium ASMR**, with some toy-like physicality but **not** photorealistic and **not** aggressive neon/slime TikTok styling.

### Desired visual language

- Dark, slightly warm anthracite background.
- Very restrained chrome/UI; the objects should carry the visual richness.
- Pastel materials: misty lavender, glacier blue, powder pink, sage, cream.
- Soft translucent silicone/gel/glass feeling.
- Diffuse internal lighting, subtle contact shadows, soft glows.
- Objects should look touchable and have depth.
- Avoid obvious flat circles with `backgroundColor + border + white highlight`.
- Avoid excessive neon, hard white outlines, generic AI gradients, or “mobile F2P” chrome.
- Slight imperfection/asymmetry is desirable so objects feel like material rather than UI buttons.

### Current visual reference / process

**Pop Them** was chosen as the vertical slice for defining the visual system because it exposes repeated objects, touch feedback, animation, audio, haptics, and before/after states.

An initial mockup established the desired direction. The first implementation using ordinary React Native Views looked too much like flat candy. The project then moved Pop to **React Native Skia** to get richer material rendering.

The latest screenshot before `b78b476` was visibly better (round glossy 3D bubbles) but still too simplistic compared with the original mockup. The latest code change attempts to move closer to the original mockup by:

- making the tray/background carry a subtle ambient color field rather than being a plain black rectangle;
- making bubbles feel more translucent/membrane-like instead of opaque spheres;
- softening/desaturating the palette;
- using more diffuse internal lighting and glow;
- increasing premium spacing around the grid.

**Do not yet propagate this visual language to the other games. Pop is not considered finished.** Continue polishing Pop until it is genuinely close to the original soft-tactile ASMR mockup.

---

## 4. Current experiences

`lib/feed.ts` defines five `GameKind`s:

| ID | Label | Interaction / intent |
|---|---|---|
| 0 | `POP THEM` | Infinite bubble popping. Current visual R&D focus; Skia prototype. |
| 1 | `MAKE WAVES` | Every touch creates an independent ripple. Multiple simultaneous waves must coexist; a new touch must not cancel previous waves. |
| 2 | `STRETCH IT` | Elastic object. Earlier requirement: stretch primarily left/right; elastic resistance and return-to-center behavior. |
| 3 | `PRESSURE` | Hold to build pressure, release for satisfying response. |
| 4 | `SQUISH IT` | Press/release squish with spring-back. |

The non-Pop experiences currently live in `components/SatisfyingGame.tsx`. They are POC-quality and need significant polish later.

### Historical interaction requirements worth preserving

- **Wave:** early versions felt frame-by-frame. It should be continuous/fluid. Touch area should be the whole intended surface. Every new touch creates an additional wave; previous animations continue independently.
- **Stretch:** should feel elastic, not like dragging a rigid object. Earlier experimentation included return-to-center after inactivity and color response. Horizontal stretching was preferred over arbitrary movement in one iteration.
- **Scrub/Stretch gesture ownership:** interactions inside the game should not accidentally trigger feed navigation.
- **Haptics:** vibration was added because tactile feedback is central to the concept.
- **Audio:** sounds are synthesized in-app rather than relying on MP3 assets. See `lib/synth-audio.ts`.

---

## 5. Feed UX and gesture arbitration

The feed is intentionally **not normal free scrolling**. It behaves as discrete full-screen pages.

### Current navigation model

- Only **swipe up / next** is needed. Backward feed swipe was dropped because history provides access to previous experiences.
- Each swipe advances exactly one feed item.
- The game owns gestures over most of the screen.
- A dedicated bottom **NEXT deadzone** owns the swipe-up navigation gesture.
- The deadzone is visually indicated primarily by a top border and small drag pill/text; an earlier opaque gray band was rejected as ugly.
- The game content must stop above the NEXT zone; it must not render underneath it.
- The bottom tab bar is separate from the NEXT zone.

The feed uses a `FlatList`, but `scrollEnabled={false}` and navigation is performed programmatically with `scrollToOffset` to prevent multi-item jumps.

### Feed generation

`lib/feed.ts` currently uses:

- `GAMES_PER_BATCH = 7`
- `FEED_BATCH_SIZE = 8` (7 games + 1 mock ad)
- random games from IDs 0–4
- immediate duplicate prevention
- new batches appended as the user approaches the end

Do not restore feed-position persistence. An earlier implementation persisted/restored the current FlatList position and caused refreshes to reopen at the last game (often Make Waves) and produce bizarre jumps. That behavior was explicitly removed. A refresh should create a new random feed from the start while keeping history/favorites/stats.

---

## 6. Navigation / pages

The UX is inspired by Instagram/TikTok: a persistent bottom tab bar for primary destinations and real route transitions rather than popup overlays.

### Tabs

Current bottom navigation:

- **Left: Favorites**
- **Center: Feed**
- **Right: Profile**

The center feed icon was changed from a text glyph to a real fixed-size circle so it has the same visual weight/container sizing as the other tab icons.

Dark-mode contrast was explicitly fixed because the first tab icons were almost invisible on a dark phone theme.

### Favorites

Favorites are persisted locally. A heart is available directly from the feed. The full-screen game/replay view also allows favorite/unfavorite.

### Profile / History

Profile contains local stats/history. Clicking a history entry should **immediately open that game** using the same game view/implementation as the feed.

The replay is a true full-screen route (`/game/[id]`), not a modal-looking popup. The bottom tab bar is hidden on the replay screen. `Back` should return to the page from which the game was opened (history/profile or favorites).

Important current technical caveat: because of the Skia + static-rendering problem, Pop replay was temporarily reverted to the old non-Skia renderer while Pop in the feed uses the Skia wrapper. Long term, replay and feed should again share the exact same Pop renderer once Skia is made SSR-safe/client-only.

---

## 7. Audio and haptics

Audio is **synthesized programmatically**, not loaded from MP3 files. The implementation is in `lib/synth-audio.ts` and uses Expo Audio / Web Audio as appropriate.

Current sound functions include variants for pop, wave, stretch tick/return, pressure, squish/bounce, etc.

A global mute state is persisted locally. The feed has a sound/mute control near the top right; the setting is also available from Profile. The feed control should remain subtle and visually coherent with the favorite heart (outline icon, not emoji).

Haptics use `expo-haptics` and are intentionally synchronized with interaction events. Native testing is still required because browser behavior cannot validate the real haptic feel.

---

## 8. Local persistence and instrumentation

There is **no backend**.

`lib/storage.ts` uses `@react-native-async-storage/async-storage`.

Current key:

`ultimate-satisfying-state-v4`

Legacy migration exists from:

`ultimate-satisfying-state-v3`

Stored state contains:

```ts
{
  history: HistoryEntry[];
  favorites: GameKind[];
  muted: boolean;
  stats: {
    sessions: number;
    gamesViewed: number;
    adsReached: number;
    replays: number;
    totalSeconds: number;
  };
}
```

History is capped at the latest 150 entries.

This instrumentation is intentionally local POC instrumentation. No production analytics SDK has been selected yet.

---

## 9. Technical stack

Current `package.json` stack:

- Expo SDK `~57.0.0`
- React `19.2.3`
- React Native `0.86.0`
- React Native Web `0.21.0`
- Expo Router `~57.0.2`
- TypeScript `~5.9.2`
- AsyncStorage `2.2.0`
- Expo Haptics `~57.0.1`
- Expo Audio `~57.0.2`
- React Native Skia `2.6.2`
- `react-native-safe-area-context`
- `react-native-screens`

App configuration:

- portrait orientation
- dark UI style
- Expo Router typed routes
- Metro web bundler
- static web output
- GitHub Pages base path: `/ultimate-satisfying-app`

Useful commands:

```bash
npm install
npm run web
npm run android
npm run ios
npm run build:web
```

`npm install` runs `setup-skia-web` through `postinstall`, which copies `canvaskit.wasm` into `public/`.

---

## 10. Important source files

```text
app/
  _layout.tsx                 Root Expo Router stack
  (tabs)/
    _layout.tsx               Bottom navigation
    index.tsx                 Infinite feed, NEXT gesture zone, favorite + sound controls
    favorites.tsx             Favorites list
    profile.tsx               Profile/history/local stats
  game/
    [id].tsx                  Full-screen replay route

components/
  SatisfyingGame.tsx          Original/shared POC implementations of the five games
  PopGame.tsx                 Platform entry for Pop
  PopGame.web.tsx             Web-specific lazy/client wrapper for Skia
  PopGameSkia.tsx             Current Skia visual prototype for Pop

lib/
  feed.ts                     Game IDs, labels, random feed/batch/ad generation
  storage.ts                  AsyncStorage state, migration, favorites/history/stats
  synth-audio.ts              Synthesized interaction sounds

.github/workflows/
  deploy.yml                  GitHub Pages build/deploy pipeline

app.json                      Expo/static-web/base-path configuration
package.json                  Dependencies/scripts
README.md                     Older lightweight README; some details are stale
summary.md                    This handoff document
```

**Note:** `README.md` currently describes only 3 interactions and says feed position is persisted. That is stale. Treat this `summary.md` and the current source code as authoritative.

---

## 11. Web hosting / infrastructure

There is no server infrastructure and no cloud backend.

### GitHub Pages

The browser POC is statically exported and hosted on GitHub Pages:

`https://toto-victoto.github.io/ultimate-satisfying-app/`

Every push to `main` triggers `.github/workflows/deploy.yml`:

1. checkout
2. Node `22.13.1`
3. `npm install`
4. `npm run build:web`
5. `touch dist/.nojekyll`
6. upload Pages artifact from `dist`
7. deploy with `actions/deploy-pages@v4`

`EXPO_PUBLIC_COMMIT_SHA=${{ github.sha }}` is injected at build time. The feed displays a temporary `POC <short-sha>` badge so it is immediately obvious which version is loaded on a phone. Keep this during POC iteration; remove it before production.

The workflow has `contents: read`, `pages: write`, and `id-token: write` permissions.

### No secrets/backend currently required

There are no API credentials, database, authentication system, ad SDK, analytics service, or backend deployment in the current POC.

The “ad” is only a placeholder feed item proving insertion cadence.

---

## 12. Current blocker: Skia + Expo Router static rendering

This is the first thing the next developer/AI should investigate.

### What happened

Pop was moved to `@shopify/react-native-skia` to improve the visual material quality. Web support uses CanvasKit. `setup-skia-web` successfully copies `canvaskit.wasm` to `public/canvaskit.wasm` during `npm install`.

However, Expo Router is configured with **static rendering** (`web.output = static`). During `expo export --platform web`, Expo's Node static renderer evaluates code that ultimately imports Skia. CanvasKit then tries to load WASM from the Node renderer directory instead of the public browser path.

Latest failing error on `b78b476`:

```text
failed to asynchronously prepare wasm: Error: ENOENT: no such file or directory, open '.../node_modules/expo/node_modules/@expo/cli/node_modules/@expo/router-server/node/canvaskit.wasm'
RuntimeError: Aborted(... canvaskit.wasm ...)
Process completed with exit code 7.
```

The failure is in `npm run build:web`; therefore the deploy job is skipped.

### Relevant history

- Skia was initially added and used in both feed and replay.
- CI failed when Skia was evaluated during static prerender.
- Commit `996dbe2` (“Avoid Skia during static replay prerender”) temporarily removed Skia from the replay route and **CI became green**.
- Later visual work in `PopGameSkia.tsx` led to `b78b476`; static rendering is again evaluating Skia and the Pages build fails with the CanvasKit path error.

### Desired fix

Do **not** simply abandon Skia unless necessary. It materially improved Pop and is likely the right rendering engine for organic experiences.

Preferred direction: make the Skia implementation **strictly client-only on Web**, so no Skia/CanvasKit module is evaluated by Expo Router's Node static renderer. Native iOS/Android should continue importing Skia normally.

There is already a `PopGame.web.tsx` wrapper intended to help isolate Web loading. Inspect the actual import graph carefully; a dynamic import may still be statically bundled/evaluated by Expo's router-server. Validate with `npm run build:web` before pushing further visual work.

If Expo Router static export and Skia cannot be made compatible cleanly, evaluate alternatives in this order:

1. a robust client-only boundary / browser-only dynamic import;
2. separate Web renderer/fallback for Pop while native uses Skia;
3. change Web rendering strategy only if GitHub Pages compatibility remains intact;
4. only then reconsider Skia.

The Web POC matters, but native visual/haptic quality is the long-term product target.

---

## 13. Development history / major decisions

This is the condensed chronology rather than every commit.

### Phase A — feasibility / market concept

- Defined product as a “stupid, very visual and audio” satisfying app composed of many tiny infinite interactions.
- Chose infinite-scroll/feed discovery and eventual ad monetization.
- Decided ads should be interlaced in the feed but not too early; current POC cadence is after 7 games.
- Chose Expo + React Native + React Native Web to validate in browser first and retain an iOS/Android path.
- Chose no backend initially; local storage only.

### Phase B — feed and gestures

- Implemented first interactive games and full-screen feed.
- Encountered conflicts between game gestures and feed swipes.
- Iterated toward a dedicated bottom NEXT deadzone so the rest of the screen belongs to the game.
- Removed continuous free scrolling; each NEXT gesture advances one item.
- Dropped backward feed navigation in favor of history.
- Changed feed generation to progressive random batches.
- Removed current-position restoration after refresh because it caused the feed to reopen at the last played game and produce large FlatList jumps.

### Phase C — audio/haptics

- Added synthesized sounds rather than MP3 assets.
- Added haptic feedback.
- Iterated Wave so touches should create independent concurrent waves.
- Iterated Stretch/Scrub toward elastic physical behavior.

### Phase D — app navigation

- Added Instagram/TikTok-like bottom navigation: Favorites / Feed / Profile.
- Used Expo Router so secondary views feel like real pages, not popup overlays.
- Added history and favorites.
- History/favorite entries can open the corresponding game in a full-screen replay route.
- Added favorite control directly in feed.
- Added sound/mute control directly in feed.
- Fixed dark-mode tab icon visibility and central tab icon sizing.
- Added visible short commit SHA for POC deployment verification.

### Phase E — visual direction

- Selected **soft tactile / premium ASMR** direction.
- Selected Pop as the visual vertical slice.
- First View/Animated version used pastel glossy circles but looked too flat/candy-like.
- Added depth, cavities, highlights, randomization, etc., but still insufficient.
- Chose React Native Skia for richer 2D material rendering.
- Skia version improved depth significantly but still did not match the original mockup closely enough.
- Latest visual task: make the tray/background itself softly colored/ambient and make bubbles more translucent/gel-like, closer to the **original mockup**, not the later more-neon mockup.
- This latest work is currently blocked from deployment by the Skia/static-render CI issue described above.

---

## 14. Visual validation workflow

A useful autonomous validation loop was established conceptually and partially exercised:

`commit → GitHub Actions → download Pages artifact → serve/render build → Chromium/Playwright mobile viewport → screenshot → inspect → adjust`

A headless screenshot was successfully produced from a Pages artifact using a mobile-sized viewport. This is useful for layout, clipping, contrast, spacing, and static visual comparisons.

Caveat: headless Web is **not** authoritative for gesture feel, haptics, audio latency, browser chrome/safe-area behavior, or native rendering. Also, FlatList virtualization can look odd in a headless screenshot. For isolated game visual checks, prefer a dedicated/full-screen game route when possible.

Phone testing remains the final reference for interaction quality.

---

## 15. Immediate next steps — priority order

### P0 — restore green CI

1. Reproduce `npm run build:web` failure on current `main`.
2. Trace why `PopGameSkia` is still entering the Node static-render graph despite the Web wrapper.
3. Make Skia truly browser/client-only for static Web export.
4. Confirm GitHub Actions build + Pages deploy are green.
5. Keep the short commit SHA badge so the phone can verify the deployed version.

### P1 — finish Pop visual vertical slice

Do **not** move on to other games yet.

Bring Pop much closer to the original soft-tactile mockup:

- richer ambient tray/background color field;
- translucent gel/silicone membrane rather than opaque spheres;
- soft internal depth and edge light;
- less perfect geometry / subtle asymmetry;
- local touch deformation if feasible;
- multi-phase pop: pressure → tension → rupture → membrane retract/cavity;
- organic individual respawn: small mass → inflate → slight overshoot → settle;
- moving/dynamic highlight with deformation rather than static white dot;
- very subtle ripple/particles at rupture;
- sound variants by size/pressure;
- haptic exactly synchronized with rupture.

The Pop interaction should remain infinite. Individual bubbles should reform without requiring the whole board to be cleared.

### P2 — establish a small design system

Once Pop is visually accepted, extract the common visual language:

- app background/surface colors;
- pastel material palette;
- typography;
- radii;
- border/outline treatment;
- glow/blur ranges;
- active/inactive icon colors;
- top controls;
- bottom tab bar;
- NEXT deadzone;
- animation timing/spring conventions;
- audio/haptic intensity conventions.

Then apply the shell to Favorites/Profile before or alongside the other games so the app does not feel like polished gameplay inside POC chrome.

### P3 — polish the other four experiences

Give each a distinct material while retaining the same visual grammar. Do not merely recolor the current POC implementations.

### P4 — collection / discovery metagame

Implement a minimal local version of:

- discovered experiences/variants;
- collection completion;
- favorites;
- optional subtle profile level;
- no intrusive XP popups in the feed.

Keep it local for the POC.

### P5 — native feasibility

- Create/install a real Android build.
- Test haptics, audio latency, touch arbitration, safe areas, performance, Skia behavior.
- Then test iOS/TestFlight.
- Only after native validation decide whether the architecture needs changes.

### P6 — user testing / product metrics

Before adding lots of games or production monetization, test the five-game POC with real users. Measure at least:

- session duration;
- games viewed/session;
- replay rate;
- favorite rate;
- time spent per experience;
- D1/D7 retention once real analytics/backend exist.

Then decide whether discovery/collection materially improves retention versus a purely minimal feed.

---

## 16. Things intentionally NOT built yet

- Backend/API
- User accounts/authentication
- Cloud sync
- Real ad network/SDK
- Production analytics
- Push notifications
- Payments/IAP
- Production XP/economy
- Social features
- Moderation
- App Store / Play Store release pipeline
- Production privacy/consent flows

Do not add these just because they are common mobile-app features. The current goal is to validate **sensory quality + feed UX + native feasibility + retention direction** first.

---

## 17. Known rough edges / technical debt

- `README.md` is stale compared with current behavior.
- Pop has both legacy and Skia implementations during migration.
- Feed and replay do not currently use the exact same Pop renderer because of the SSR workaround.
- The latest `main` Web build is broken by CanvasKit/Expo static rendering.
- Other four games are functional POCs, not visually polished.
- No automated unit/e2e test suite exists yet.
- Visual regression is manual/headless-screenshot based, not checked into CI.
- Current local instrumentation can have race conditions if several independent async state updates happen simultaneously; revisit before production analytics.
- `npm install` in CI currently reports moderate dependency vulnerabilities; review before production, but do not blindly `npm audit fix --force` during the POC.
- Layout constants in the feed use viewport height and a fixed-ish tab-height model; native safe-area testing is still required.

---

## 18. Guidance for the next AI/developer

1. **Read this file first, then inspect current `main`.** Source code wins if this document and code differ.
2. Do not assume the latest GitHub Pages page reflects `main`; CI may be red. Use the visible `POC <sha>` badge to identify the deployed build.
3. Fix CI before stacking more visual commits on the broken Skia export.
4. Do not redesign the product into a conventional mobile game. The minimal sensory feed is the core differentiator.
5. Do not restore persisted feed position.
6. Do not make the feed freely scroll through multiple games.
7. Preserve the dedicated NEXT gesture zone so games own the main interaction area.
8. Keep Pop as the visual testbed until it genuinely reaches the chosen ASMR premium direction.
9. Prefer richer rendering/animation quality over adding more mini-games at this stage.
10. Validate Web visually, but judge haptics/audio/gestures on real native devices.
11. Once the POC is stable, update this `summary.md` after any major architectural/product decision so the handoff remains useful.

---

## 19. Key commits to know

These are useful landmarks, not a complete history:

- `4b3c3be` — navigation/history/favorites/profile architecture milestone.
- `fc275ce` — favorite from feed + layout/deadzone/tab sizing fixes.
- `b678f62` — first soft tactile ASMR visual pass on Pop using RN Views.
- `d221e60` — feed sound control and related UI polish.
- `6f4a9ce` / following commits — began using Skia Pop in feed.
- `04db72b` — attempted Skia Pop in replay view; exposed static-rendering problem.
- `996dbe2` — avoided Skia during static replay prerender; known green GitHub Pages deployment.
- `b78b476` — latest attempt to match Pop Skia closer to original ASMR mockup; **currently fails Web export because CanvasKit is evaluated by Expo Router's Node static renderer**.

---

## 20. Definition of the next meaningful milestone

The next milestone is **not “add more games.”** It is:

> A green GitHub Pages build where Pop renders close to the original soft-tactile ASMR mockup, feels materially responsive rather than like a collection of circles, remains infinite, has synchronized synthesized audio/haptics, and can be opened both from the feed and replay/history without divergent implementations.

Once that is achieved, use Pop as the reference to define the design system and polish the rest of the app.
