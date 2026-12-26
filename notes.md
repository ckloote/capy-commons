# Capy Commons — The Gathering: dev notes

## 2026-08-25 — Session start

**Source chat unreachable.** The shared chat link
(claude.ai/share/eeb7179b-…) is behind a Cloudflare managed JS challenge from
this environment — tried WebFetch (got only the SPA shell), curl with browser
headers (challenge page), and headless Chromium through the session proxy
(connection reset). Since the task says to work independently, I reconstructed
the design from the strong signals available:

- Repo name: **capy-commons**
- Branch name: **3d-game-gemini-textures**
- Concept art: *"The Gathering"* — a golden capybara leading a parade of
  wetland friends (tapir + marmoset rider, heron, otters, agouti, squirrel
  monkey, ducks & ducklings, caimans, lizards, songbirds) along a river path
  at sunset, with a glowing portal-tree grove in the background.

## Design (locked in, per "no further design decisions" instruction)

**Capy Commons — The Gathering.** A cozy third-person 3D game (Three.js):

- You are a capybara in a wetland commons at golden hour.
- 8 animal friends are scattered around the island. Some just want your calm
  company; some want a small favor (a fruit, a flower, a fish found nearby).
- Befriended animals join a conga line behind you.
- Escort friends to the glowing **Grove Gate**; each delivered friend lights a
  rune. All 8 → the portal opens → surprise finale (nightfall, fireflies,
  celebration).
- Small joys: squeak + hop button, a hot spring with floating yuzu (speed
  boost), ambient ducks, day/night shift for the finale.
- Controls: WASD/arrows + pointer-drag camera on desktop; virtual joystick +
  action button on touch. Mobile-first HUD.
- Textures: generated with Gemini `gemini-3.1-flash-image` (key provided),
  saved as static assets in `assets/textures/`.

## Progress log

- **Commit 1**: `index.html` title screen — CSS-painted sunset wetland,
  animated sun/shimmer/fireflies, capybara silhouette, Begin button
  (placeholder until the game ships). Mobile viewport meta + touch-safe CSS
  in place from the start. Also this `notes.md`.

- **Commit 2**: Playable build.
  - 13 Gemini-generated tileable textures in `assets/textures/` (grass, path,
    water, bark, canopy, capy/tapir/otter fur, heron/duck feathers, caiman
    scales, stone, petals) — `gemini-3.1-flash-image`, downsized to 512px JPG,
    ~900 KB total. Generation script kept in session scratchpad.
  - `lib/three.module.min.js` vendored (r168) + import map, so the site is
    fully self-contained static files.
  - `js/world.js`: analytic island heightfield (dome + fbm noise + pond
    depressions + knolls for grove/spring/spawn), vertex-colored terrain with
    sandy shorelines, scrolling water plane, gradient sky shader (uniforms
    lerp to night at finale), ~50 procedural trees/palms, bushes, rocks,
    reeds, flowers, stepping-stone trail, Grove Gate (leaning trunk arch,
    portal ring, 8 rune stones), hot spring (stone ring, bobbing yuzu,
    steam sprites).
  - `js/creatures.js`: primitive-built capybara, tapir, heron, otter, mallard
    + ducklings, squirrel monkey, agouti, caiman, marmoset — all with the
    generated textures, generic leg-swing/bob animation rig.
  - `js/game.js`: 8 friends with personalities and wants (5 fetch items, a
    lost-ducklings quest, and Old Grim who just wants quiet company —
    proximity meter), conga-line following via breadcrumb trail sampling,
    grove delivery lights runes one by one, finale = portal opens, sky falls
    to night, 70 fireflies, petal burst, celebration. Emoji-sprite particles.
  - `js/input.js`: WASD/arrows + pointer-drag camera + wheel zoom on desktop;
    dynamic virtual joystick (appears where thumb lands, left 45% of screen),
    camera drag on right, two-finger pinch zoom, big 🐾 action + 🎵 squeak
    buttons on touch.
  - `js/audio.js`: WebAudio synth — capybara squeak, pickup pluck, per-friend
    rising pentatonic join chords, rune bells, splash, finale melody + pad,
    looping soft wind + random birdsong.
  - Extras: swimming (capys swim! slower, legs hidden, splash), hot-spring
    yuzu speed boost, squeak makes the whole parade answer-hop.
  - Headless Chromium test: no JS errors; title → game → walking all render.

- **Commit 3**: Art & polish pass (all verified with headless-Chromium
  screenshots at desktop 900×600 and iPhone-ish 375×667 w/ touch events).
  - Gemini-painted 16:9 title background (`assets/title-bg.jpg`) — painterly
    sunset wetland with a capybara leading tapir/heron/otter/ducks toward a
    glowing grove, remarkably close to the concept art. CSS-painted title
    scenery removed (fireflies kept); dark gradient overlay for text.
  - Regenerated `fur_capy` much finer — the old strand-y texture read as
    wood grain on the capsule body. Creature materials now clone their
    texture and tile it 2.5×, which fixed the "wooden barrel capybara".
  - Steam sprites got a soft radial puff texture (were rendering as white
    squares — SpriteMaterial with no map).
  - Distant-water moiré fixed: water repeat 34→11, anisotropy 16, fog pulled
    in (55→210). Sky softened toward the title art's peach/lavender palette
    (finale lerp start colors updated to match).
  - Bug: friends never "arrived" at their rune spot — arrival used 3D
    distance but homeSpot.y=0 while creatures stand at terrain height ~2.
    Now horizontal distance. (Found via scripted quest run: fish → heron →
    grove; headless GL runs ~5fps so everything looked stuck at first —
    real cause was the y-offset.)
  - Direction words in quest text corrected to match actual coordinates
    (north = toward the grove). Pip the agouti still *says* "North-ish?"
    about a nut that is far south — that one is a joke, the action-button
    hint tells the truth.
  - Favicon (🌿), dead CSS removed, debug hooks (`window.CAPY`) for
    scripted testing.
  - Verified: title art on portrait mobile crops beautifully; joystick
    appears under thumb and moves the capy; fish pickup → heron befriend →
    conga → rune walk all function; forced finale shows portal glow,
    nightfall, fireflies, banner.

- **Commit 4**: Full-loop verification + depth polish.
  - Scripted complete playthrough in headless Chromium: all 6 items → 3
    ducklings → all 8 friends (incl. caiman quiet-company timer) → grove →
    8 runes lit → finale triggered. Zero JS errors the whole run.
  - Soft blob shadows under every creature (shared radial canvas texture,
    per-species radius); hidden while swimming.
  - HUD counter reads "The Gathering is complete 🌙" at 8/8.
  - README.md with controls table and credits for the Gemini textures.

- **Commit 5**: Last delights — 10 butterflies drifting over the meadows
  (canvas-emoji sprites on sinusoidal wander paths), and expanding ripple
  rings while the capybara swims (pooled flat ring meshes, faster cadence
  while paddling). Verified in the pond: ripples + splash + bobbing fish
  item all read nicely together.

## 2026-08-25 — The real concept arrives; roadmap

The user relayed the original chat. The reconstruction was close ("pretty
consistent, a good starting point") but the true spine is different:
**attraction and calm as the core system**, not fetch quests. Key elements
from the chat: Zen meter instead of health (stress drains it; hot springs,
naps, animal piles refill it; "death" = wander off and respawn, no
punishment); passive recruitment (animals relax around you — ducks nest on
your head, turtles ride your back; a growing "friendship radius" unlocks
areas); environmental puzzles via capybara diplomacy (bird scouts from your
head, weight on switches, capy herds trampling reeds); biomes (marsh, hot
springs, rice paddies, riverbank); narrative hook: the annual pilgrimage to
"the Gathering", with you as the accidental pilgrim-guide.

### Roadmap (agreed with user)

1. **Zen meter core** ✅ (commits 6, 9). Zen resource + HUD ring; regen from
   idling, hot spring, nearby friends (pile bonus), napping (new 💤 action:
   curl up, zzz, fast refill, calms nearby animals faster); drain from a
   prowling ocelot stressor on the east bank (never catches you; slinks off
   if your procession is big enough); zen=0 → soft vignette, capy wanders
   off to a calm spot, half refill — no punishment.
2. **Passive recruitment + friendship radius + stacking.** Generalize the
   caiman proximity-trust mechanic to every animal (trust fills from
   proximity × zen; gifts become optional accelerators, ducklings quest
   stays). Growing calm aura gates skittish species/areas. Attachment
   slots on capy (head/back/rump) for small critters with spring-sway;
   new stackables: turtle, frog, songbird, wild capy cousins. ✅
   Split into three commits: **2a** trust meters + calming costs zen ✅
   (commit 14); **2b** friendship aura ✅ (commit 15) — radius grows with
   the parade, skittish species flee a small one (species gating only; map
   gates stay Phase 4); **2c** attachment slots + stacking riders (turtle, frog,
   songbird) and wild capy cousins as ground followers ✅ (commit 16).
   **Phase 2 complete.** Stackables and
   cousins are bonus: the 8 named friends still complete the Gathering;
   they count for the pile bonus and the ocelot, cousins also push the
   dolphin.

   **Flower necklaces (issue #4).** The capy picks the flowers already
   scattered around the island (`world.flowers`: stem + petal head, placed
   today but not yet interactive); 3 flowers make 1 necklace; give it to any
   animal. Species-specific gifts stay the instant-join shortcut; the
   necklace is the *universal* gift, a big zero-zen trust boost (not an
   instant join, so it doesn't make calming pointless). The necklace
   shows up on the animal (a ring of petal blobs at the neck) and stays on
   through the parade and finale. Needs the inventory to count items
   (currently one yes/no flag per item). The pick → craft → give → wear
   part doesn't depend on trust and can ship early as a small win.
   ✅ Early part shipped in commit 12; the trust boost (+0.35, zero zen)
   shipped with Phase 2a in commit 14.

   **Zen economy decisions (agreed with user, to be built into this phase):**
   - *Calming costs zen — calm is transferred, not radiated.* While an
     animal's trust fills near you, zen drains by skittishness tier:
     mellow (tapir, agouti, caiman) ≈ 3/s for ~8s ≈ 25 zen; shy (otter,
     duck, monkey, marmoset) ≈ 4.5/s ≈ 35; skittish (heron, wild critters)
     ≈ 6/s ≈ 50. Full 8-friend run ≈ 250 zen → 4–6 recovery beats/session.
   - *Skittishness thresholds:* shy species refuse to start a calming
     session below a zen floor (heron: 65+) — prepare calm before the shy
     ones. Combined with the 60 set point (landed below), "walk up and
     wait" only works on mellow tutorial-tier animals.
   - *Casual-guard rails:* interrupted calming PAUSES trust (never resets);
     recruitment spending floors at 15 zen (being friendly can never cause
     a stress-out — only real stressors reach 0); gifts remain the
     zero-zen instant-join shortcut (fetch route vs. calm route, both
     gentle); recovery rates are never nerfed — difficulty lives entirely
     on the demand side.
3. **Biomes as an archipelago (issue #2: "MORE ISLANDS").** Biomes become
   their own islands instead of region masks on one island: the home
   island keeps the marsh + Gathering grove (N); hot-spring terraces, rice
   paddies, and riverbank + current become small neighbour islands across
   the water. New textures: rice seedlings, mineral terrace, mud, lily pads.
   Travel is swimming (commits 10–11 made the whole parade swim) or the
   dolphin ferry (Phase 4). Engineering: `heightAt` gets one dome per
   island (today it's a single dome sized by `ISLAND_R`); terrain becomes
   one mesh per island (today a single 170×170 plane); the player clamp
   (`ISLAND_R + 4` in `main.js`) becomes an outer-sea bound; fog far
   (210) and water plane (500) re-checked so neighbours read on the
   horizon. Watch swim length: the ocean is ~6 deep and featureless.
   Split into four commits: **3a** archipelago engine ✅ (commit 18);
   **3b** terraces (pools, mineral texture) ✅ (commit 19); **3c** paddies (rice, mud,
   lily pads, critters) ✅ (commit 20); **3d** riverbank + current ✅ (commit 21). **Phase 3 complete.** Agreed for this phase:
   the new islands hold *optional* content (the 8 friends and the Gathering
   don't change); the home spring stays; new textures come from Gemini's
   `gemini-nano-banana-2.1` (needs `GEMINI_API_KEY` in the environment).
4. **Diplomacy puzzles**, one per gate: bird-on-head clears mist path;
   weight switch lowers a log bridge (procession piles on); capy herd
   tramples the reed wall to the riverbank.

   **Stranded dolphin (issue #3), the first puzzle.** A dolphin is stuck
   on the sand. Too heavy for one capybara, so bring a big enough parade
   (≈4) and push together to slide it back into the sea. It can't join the
   parade (sea-only), so it fits as a puzzle where parade size matters, like
   the weight switch. Reward: it waits offshore, and swimming out to it
   ferries you (parade swimming behind) to the next island, which is the
   travel link for Phase 3's archipelago. Fallback if wanted sooner: a
   standalone rescue + thank-you scene could ship in Phase 2 with no
   ferry dependency.
   ✅ Fallback shipped early in commit 13: the rescue, plus a dolphin that
   swims beside you and tows you faster (a taste of the ferry).
   ✅ The ferry ride to the other islands shipped in commit 28. The log
   bridge ✅ shipped in commit 29 and the misty path ✅ in commit 30. The
   reed wall ✅ in commit 31, at its own islet off the SW shore (the
   riverbank is an island now). That completes Phase 4.
5. **Narrative framing.** Opening vignette of the Gathering legend ✅
   (commit 32), elder capybara NPC as tutorial, finale reworked so *every*
   creature settles in.
6. **Persistence & polish.** localStorage save/continue, instancing perf
   pass, per-biome audio layers, reduce-motion/button-size options.

- **Commit 6 (Phase 1): Zen meter core.**
  - `zen` (0–100) lives in `game.js`; HUD is a stroke-dashoffset ring around
    a mood face (😌/🙂/😟/😴) under the friend panel. Color shifts
    green→amber→coral as it drains.
  - Regen: idle 1.1/s (0.35 walking), nap 8/s, hot spring +6/s, pile bonus
    +0.6/s per follower within 7m (cap +4). Finale locks regen high —
    "a perfect calm settles".
  - **Nap** (Z / 💤): capybara drops into a legless loaf, chin down, 💤
    particles float up, soft synth snores, camera dollies out ~3m. Any
    movement/action/swimming wakes you. Napping beside Old Grim fills his
    company meter 2.5× — first taste of Phase 2's "napping calms animals".
  - **Ocelot stressor** (new `fur_ocelot` Gemini texture + builder): prowls
    a circle on the east bank; within 12m it freezes and stalks (slow creep,
    never closes past 5m), draining zen with distance falloff. If your
    procession is ≥3, it retreats instead — attraction as power. One-time
    toasts teach both rules. Goes 'calmed' at the finale.
  - **Stress-out**: zen 0 → full vignette, input locked, capy autopilots to
    the nearest calm spot (spawn meadow or spring), then zen=55, relief
    chime, "The wetland is still here." No other consequence, per the pitch.
  - Low-zen vignette creeps in below 35 so danger is felt before it lands.
  - Headless test run: nap 79.8→99.5 in ~4s ✓, move-to-wake ✓, ocelot
    stalk drains 45→35.5 ✓, wander-off engages and recovers to 55 ✓,
    3-friend parade forces retreat ✓, zero JS errors.

- **Commit 7: Obstacle collision** (user-reported: capy walked through
  trees). Static circular colliders recorded at world-build time — tree
  trunks (radius scaled per tree, palms thinner), rocks above pebble size,
  the grove's two trunk bases (computed at ±1.16 from the lean, not the
  ±3.4 mesh-center x), and the 8 rune stones. 64 colliders total.
  `world.collide(x, z, r)` does a 2-pass circle push-out (naturally slides
  along surfaces); applied to the player, all `_moveToward` movement
  (followers, homing, ocelot prowl/retreat), and the ocelot's stalk creep.
  Deliberately passable: bushes, reeds, low spring stones, flat slabs —
  a capybara shoves through soft things. Verified: walking into a tree
  holds at exactly treeR + playerR (0.91) with no jitter; full playthrough
  regression still green, followers path around obstacles via push-out.

- **Commit 8: Collision bug round** (user-reported from a real phone
  playthrough at ckloote.github.io — 7/8 with a tapir wedged in the grove).
  1. *Walking through the ocelot*: new `game.separate()` pushes the player
     out of dynamic bodies (ocelot + all 8 friends, radii from shadowR),
     run every frame and re-resolved against static colliders after. Exact
     zero-distance overlap picks an arbitrary push direction instead of
     dividing by zero. Verified: held at combined radii (1.05) both when
     teleported onto the ocelot and when walking into it.
  2. *Ocelot strolling on the ocean*: `landOnly` flag — it refuses any step
     onto terrain below 0.08 (prowl, stalk creep, and retreat all clamped),
     patrol recentered to (41,2) r=5.5 which is fully on land (min height
     on circle 1.18). Forced ocean-ward retreat never dipped below 0.23.
  3. *Tapir wedged between trees = unwinnable*: three-layer fix.
     (a) Generation now skips a tree/rock **collider** (mesh still placed)
     when another collider is within 2.2 — no more pinch-pairs.
     (b) The grove's V-base pocket (0.62 gap between trunk colliders — the
     exact trap in the screenshot) is plugged with a center collider.
     (c) Stuck watchdog in `_moveToward`: a follower with intent to move
     that makes <20% expected progress for 2s gets `_noClipT = 1.3s` of
     ghost-walking toward its target plus a 💨 puff — reads as wriggling
     free, and guarantees the win condition can't dead-lock. Verified by
     trapping the tapir between two injected colliders: escaped to 12.4
     units away. Full playthrough regression green.

- **Commit 9: Zen economy groundwork** (challenge-level decisions #2 and
  #4, landed ahead of Phase 2; #1/#3/#5 documented in the roadmap above).
  User's concern: zen sat pegged near 100 (only the ocelot drained it), so
  Phase 2's proximity×zen recruitment would be trivial. Direction agreed:
  raise *demand* for zen, never nerf recovery — casual, not trivial.
  - *Equilibrium at 60:* ambient regen is now 1.2/s idle / 0.3 walking
    below 60, but only 0.15 idle / 0 walking above it. Naps (+8), the
    spring (+6), and friend piles (+0.6 ea) still push to 100 — full calm
    is something you prepare, not the default. Starting zen 78→62.
  - *Two chaos zones,* each parked next to a fetch item so they're route
    decisions: the monkey troupe's shaking tree (4 indignant bouncing
    monkeys, right by the mango) and a midge cloud of 18 swirling sprites
    over the south mudflat (right by the nut). −2.5 zen/s inside, one-time
    warning toast + stress sting, occasional 💢/〰️ puffs while you linger.

- **Commit 10: Followers swim & wade** (issue #1 — "animals walk on the
  surface of the water"). `_moveToward` clamped any creature in water to
  y=−0.1 with the walk cycle running, so in the ocean ring (up to 6.3 deep)
  the whole parade strolled across the top. Measured depths: big pond ≤0.23,
  NW pond ≤0.75, ocean to 6.3.
  - Each species now has a `swimSink` (group y below the surface when
    afloat). Rule: `y = max(h, −swimSink)` — continuous, so no pop at the
    switch. Shallower than `swimSink` → *wading*: feet on the pond floor,
    legs walking, water plane covers the shins. Deeper → *swimming*: float
    at −swimSink, legs hidden (same trick as the player), slow float bob
    instead of the walk bounce, 💧 splash on entry (particles only — a
    whole parade's splash sounds would be a wall of noise).
  - Values put the waterline near each body's centre: tapir 0.8, heron 0.95
    (stilt legs: wades the entire NW pond, only floats in the ocean), otter
    0.4, duck 0.22 (floats high), duckling 0.1, monkey 0.5, agouti 0.4,
    caiman 0.38 (just eyes and back ridge — Old Grim finally *floats*),
    marmoset 0.32. Ocelot stays `landOnly`.
  - Ripple rings moved from `main.js` into `Game.spawnRipple(x, z, size)`
    (the unused `this.ripples` was waiting for it). Followers ripple while
    wading or swimming, sized by species; the player's cadence is unchanged.
  - Verified headless (900×600 and 375×667): per-species settle at big pond /
    NW pond deepest / ocean matches the table; scripted conga walk spawn →
    big pond → ocean → NW pond had zero followers above water, every
    follower in deep ocean swimming, ripples peaked at 15 and cleaned up,
    player ripples still fire. Grove regression: 8/8 homed, 8 runes, finale.
    Zero JS errors. Not changed: the player still uses its old fixed −0.25
    swim (never wades) — could adopt the same rule later.

- **Commit 11: The capybara wades too.** Player now uses the parade's
  rule with `swimSink` 0.45 (head and back above water — a bit lower than
  the old −0.25, matching the friends). Shallow water = wade: legs visible,
  feet on the floor, 5 speed (between land 6 and swim 4.2), smaller ripple
  rings. Napping in the shallows is allowed now — a capybara soaking in a
  pond is the most capybara thing there is; swimming still wakes you. Splash
  sound only on entering swim depth. Verified headless: big pond wades
  (y = h = −0.18, legs on), NW pond deep + ocean float at −0.45 legs off,
  nap holds while wading and breaks while swimming, zero JS errors.

- **Commit 12: Flower necklaces, early part** (issue #4, from the user's
  nine-year-old). Pick → craft → give → wear, ahead of Phase 2's trust system.
  - *Flowers:* the existing decorative flowers are now pickable, plus 9 new
    5-flower patches (own `mulberry(4)` rng so the main layout is untouched;
    pink/white/yellow/lilac tints), one at (3,−9) in view from spawn. 65
    flowers total. Walk within 1.3 to pick — walking through a patch picks
    it all. Picked flowers regrow after 75s with a little overshoot pop.
  - *Crafting:* automatic — every 3 flowers become a 📿. HUD chips show
    `🌼n/3` and `📿`. One-time teaching toasts for the first pick and the
    first necklace (key label adapts: E on desktop, 🐾 on touch).
  - *Giving:* E / 🐾 near any of the 8 friends (waiting, following, or home)
    without one. Species gifts still take priority (have the fish → Hana is
    befriended, necklace kept). The prompt card offers it. Effect: the
    friend wears it, 🌸💛 burst, a high join-chord, +10 zen ("giving feels
    good"), followers hop, and each friend has their own line. **Not** a
    befriend — until Phase 2's trust meters exist, its one gameplay hook
    is Old Grim: +2s on his 4s company meter.
  - *Wearing:* `makeNecklace(r)` in `creatures.js` — a ring of
    flattened icosahedron beads in 5 lei colours; per-species `neck`
    anchor `{ y, z, r, tilt, squash }` on the Creature (caiman's ring stands
    vertical and is squashed to his flat body). Tuned from close-up front
    and side renders of all 8; the tapir's and otter's first guesses were
    buried inside their bodies and were moved out to where head meets body.
  - Verified headless (900×600, 375×667): 19 scripted checks covering
    flower count, the spawn-view patch, pick/hide, the 3→1 craft rule, the
    HUD chips, the prompt card for waiting and following friends, wear +
    zen, species-gift priority, Old Grim's boost, the normal hint once
    necklaces run out, and regrowth. Zero JS errors.
  - Not yet: ducklings and the ocelot can't receive one (ideas: a tiny
    duckling lei; a necklaced ocelot that stays calm for a while).

- **Commit 13: The stranded dolphin** (issue #3, from the user's nine-year-old;
  the roadmap's early fallback — the island ferry waits for Phase 3).
  - *Model:* `makeDolphin()` — capsule body with a pale belly, melon,
    beak with a lighter "grin", flippers, swept dorsal, and flukes on a
    pivot that beats up and down.
  - *Where:* west beach (−53.4, 9.4), lying along the shoreline, ~1.5
    units up from the waterline. Picked by scanning the SW–W shore for a
    sandy spot with nothing solid within 7.6 units on the land side, so
    the parade has room to gather (the first spot, on the SW, had a tree
    right on its land side). Miko is ~20 away. 🌊 want-icon, dry 💦 puffs,
    sad tail flops; one-time toast when you come within 12.
  - *Push:* solid body (two circles in `separate()`). Pushing = moving, in
    contact on the land side, facing seaward. It slides 0.45/s only with
    ≥3 *friends* in the parade (ducklings don't count); otherwise it
    wobbles and a throttled toast gives the count (0/3, 2/3). A prompt card
    explains + counts. Full push ≈ 6s.
  - *Freed* at depth 0.7: splash, a high join-chord, 💦💙 burst, +15 zen,
    the parade hops, thank-you toast.
  - *After:* circles + leaps for joy (1.2s arcs, nose up → nose down,
    splash + ripple) in home water 5.5 units offshore. That was 9 at first,
    which put its circle past the player's swim limit (ISLAND_R + 4 = 64),
    so it was often unreachable — caught by a test. When you swim within
    14 it comes alongside, keeping to whichever side has deep water (it
    won't enter the shallows — another test catch: on the shore side it
    stalled and fell behind), and within 3.2 it tows you: swim speed ×1.8.
    The "zooming" toast waits 6s so it can't clobber the thank-you.
  - Verified headless (900×600, 375×667): alone and with 2 friends it won't
    budge (with the right counts), with 3 it slides and frees in ~6s,
    thank-you + zen, tow engages, leaps, stays in deep water. Tow speed
    measured with a fixed 1/60 s game clock (swiftshader frame rates make
    wall-clock speeds meaningless): 7.56 vs 4.20 u/s = 1.80×. Necklace and
    full-finale regressions green; zero JS errors.
  - Found, not fixed: on phones the 💤 button overlaps the right edge of
    the prompt card (any long card text; existed since the nap button).

- **Commit 14 (Phase 2a): Trust meters — calm is transferred.**
  - Old Grim's `companyTime` became `f.trust` (0→1) on every friend. Stand
    still within `CALM_R` (4.5) of the nearest waiting friend → a calming
    session: trust fills over `FILL_TIME` 8s (×2 while napping — the
    generalized Grim nap bonus), with a 💗 trickle and the zen ring
    breathing pink (`#zen-wrap.giving`).
  - Each friend has a `tier` → `TIERS` table: mellow (tapir, agouti,
    caiman) 3 zen/s, no floor; shy (otter, duck, monkey, marmoset) 4.5/s,
    floor 50; skittish (heron) 6/s, floor 65. The floor gates only
    *starting* (trust 0) — a friend who has begun to trust you resumes at
    any zen. The shy floor of 50 is my pick; the roadmap only fixed the
    heron's 65.
  - Calm is given, not radiated: during a session your own resting regen
    (ambient + the nap's +8) is suspended; the spring and friend piles still
    apply. Otherwise napping beside a mellow friend would net +5/s and make
    calming free.
  - Casual rails: moving pauses (never decays — Grim's old 2/s decay is
    gone); spending never takes zen below `SPEND_FLOOR` 15, with hysteresis
    (pause at 15, resume at 20) because the pile bonus nudged zen over 15
    every frame and the session flickered — caught by a test. Only real
    stressors can reach 0.
  - Gifts unchanged: species items and the ducklings quest still befriend
    instantly. Necklace: +0.35 trust, zero zen (plus its +10 zen); if that
    completes trust they join, with their necklace line first and the join
    line 3.6s later. New per-friend `calmed` join lines for the trust route.
  - Prompt card: trust bar for every waiting friend (dimmed while paused);
    status lines for wary / low / paused / relaxing; one-time toasts for
    the first session, the first floor refusal and the first 15-zen pause.
    The E-hint for a gift now adds "(Or just sit with them a while.)"
  - Fixed the commit-13 phone overlap: under 640px wide the prompt card
    sits at bottom 186px, above the 💤 button.
  - Test hooks: `CAPY.freeze()` stops the rAF step, `CAPY.tick(dt, t)`
    drives a fixed clock, `CAPY.napping` get/set.
  - Verified headless (900×600, 375×667 touch), 20 checks: tapir joins in
    8.02s for 24 zen; heron refused at 60 (trust stays 0, card says
    "zen 65+") and calmed at 70 for ≈44 (the tapir's pile bonus offsets a
    little); walking away holds trust exactly, resuming below the floor
    works; zen 20 → bottoms at 15.00, no stress-out, no flicker; necklace
    completes 0.7 → join, and gives a fresh friend exactly 0.35; mango gift
    instant; napping Grim joins in 4.02s; phone card clear of 💤; ducklings
    quest → Mabel; full run 8/8 homed, 8 runes, finale. Zero JS errors.
  - Not changed: the heron sits ~11 from the ocelot's patrol, so its
    stalking can drain you mid-calm; the 15 floor doesn't block real
    stressors. Worth watching in 2b playtests.

- **Commit 15 (Phase 2b): The friendship aura.**
  - `this.aura = 4.5 + 0.6 × named friends in the parade` (cap 9), computed
    each frame; it replaces 2a's fixed `CALM_R` as the calming radius (and
    so the prompt-card range). Necklace giving stays at arm's length
    (`AURA_BASE`) — handing one over from 9 units away looked silly.
  - Ring visual: 56 additive soft motes (`THREE.Points`) on a circle around
    the player, each set to terrain height every frame so it hugs slopes
    and floats on water; slow spin, gentle shimmer. Fades in only when a
    waiting friend is within aura+4 (brighter while calming), eases its
    radius up when the parade grows, hidden at the finale and during a
    stress-out. One-time toast after your first friend: "Your circle of
    calm widens…".
  - Species gate: `auraNeed` in the friend config (heron: 2). `_startles(f)`
    = needs more named friends than you have *and* you aren't carrying her
    gift — the fetch route always stays open (a fish holds Hana still).
    While startled, calming never starts (`calmState 'startled'`), even if
    you corner her.
  - Flee: within `FLEE_R` 7 she bolts 6 units in the most "away" of seven
    directions that stays inside `FLEE_LEASH` 12 of home and shallower than
    80% of her `swimSink` (new `cr.noSwim` check in `_moveToward`: wade yes,
    swim off no; cleared on befriend so she swims with the parade). Cornered
    → she stands ruffled. 💨 puff + one-time toast with the count. She
    drifts home after 6s once you're past 9 units (or the parade is big
    enough).
  - Prompt card: a startled friend within 9 gets a card even outside the
    aura: "(0/2 friends) Or bring a silver fish 🐟…". The shared lines are
    species-neutral so 2c's songbirds and cousins can reuse them.
  - Verified headless (900×600, 375×667 touch), 23 checks over two fresh
    page loads: the full 2a regression (with the mango gift first so the
    heron has her 2 friends — she then holds still and is calmed at 70);
    aura 4.5 → 5.1 → 5.7; ring hidden in the open, shown near a friend,
    hidden at finale; solo heron flees 5.8 units, never deeper than 0,
    leashed; startled card at the moment she flees; chasing her for 6s
    gives 0 trust; she's back home in 15s; a fish holds her still and the
    gift befriends solo; with 2 friends the tapir calms from 5.3 (outside
    the base radius); necklace still arm's length. Full run to finale.
    Zero JS errors.

- **Commit 16 (Phase 2c): Riders and wild cousins.**
  - New builders in `creatures.js`: `makeTurtle` (scale-textured dome
    shell + rim, stubby legs), `makeFrog` (squat, eye bumps, folded
    haunches), `makeSongbird(variant)` (yellow/blue/red, flapping wing
    pivots in `cr.wings`), and `makeCousin` = `makeCapybara(T, 0.72)` with a
    russet tint. Each rider has `cr.top`, the height the next rider sits at.
    `makeCapybara` now exposes `cr.slots.head` (on the head group, so it
    nods with naps) and `cr.slots.back`, and scales `swimSink` with size.
  - `KINDS` + `CRITTERS` in `game.js`: 2 turtles (mellow, 3s fill ≈ 9 zen)
    — one basking beside the hot spring, one on the NW pond rim; 2 frogs at
    the NW pond edge (shy, 3s); 3 songbirds in the meadow north of spawn
    (skittish, `auraNeed` 3); a herd of 3 cousins in the southwest marsh
    (shy, 5s, `auraNeed` 1). Spots found by scanning in the live world for
    land, no collider within 1.2–1.5, and ≥5 from friends, items and
    chaos zones. The first turtle was on the big pond's east rim, but that
    is ~10 from Hana, so standing near her put the turtle inside your aura
    and its card replaced her startled card. Moved to the spring.
  - Recruitment reuses the 2a/2b code: `_waitingAll()` (friends + critters)
    feeds `nearestActionable`, the trust session (with per-kind `fill`), and
    the startled card; `_updateSkittish` runs unchanged for songbirds and
    cousins. Critters can't take necklaces and E near one just squeaks.
  - Riding: `_mountRider` pushes onto a stack (`riders.head` / `.back`, cap
    4 each, overflow to the other stack) and hops the critter in a 0.55s arc
    to its spot. Pivots nest: each rider's pivot is a child of the one below,
    at `below.cr.top`, so a tall stack whips. Sway: player acceleration from
    the position delta, low-passed (0.12s), teleports ignored, projected
    into the capy's frame; each pivot springs (k 55, damping 6) toward
    `−aFwd·0.012` pitch and `aSide·0.012` roll, clamped ±0.45. Riders hop
    on a squeak, 💤 rises off the stack when you nap, and they bounce through
    the finale.
  - Counting (decisions from the plan): cousins are followers with a `cfg`,
    so `_paradeFriends` (aura, startle gates) and `_friendsInParade` (dolphin
    pushers) count them with no further change. Riders are added to the
    ocelot's `procession` and the pile bonus, but not to the aura gate. At
    the finale, following cousins settle in a ring 12 below the grove.
    `separate()` treats cousins as solid.
  - HUD: friend line gains "· N cousins"; riders are one grouped chip
    (`🐦3 🐢2 🐸2`). On phones (≤640px) the chip row now sits under the zen
    ring — at the top right it overlapped the friend panel, and below that
    the toasts covered it.
  - Verified headless (900×600, 375×667 touch), 37 checks over three fresh
    page loads: the full 2a/2b suites, plus all 10 critters on land; turtle
    calmed solo for 9.0 zen → back stack, chip; frog nests on the turtle's
    pivot at its `top`; songbird startles with 0 parade friends even with
    riders aboard; cousin flees solo, calmed with 1 friend, joins the parade,
    aura 5.7, counts for the dolphin, HUD "1 cousin"; songbird calmed with 3
    → head; all 7 aboard (3 head, 4 back); walking leans the top rider 0.18,
    stopping wobbles both ways, settles to <1e-6 in 3s; squeak hop; riders
    alone send the ocelot packing; riders survive a swim, a nap (💤), and a
    stress-out; finale with 8 homed, a cousin gathered, 7 riders aboard.
    Zero JS errors.
  - Test-harness notes: a stress-out triggered *at spawn* resolves the same
    frame (spawn is its own nearest calm spot), so the test triggers it away
    from spawn. Instant `_befriend` in tests leaves 💛 icons up until their
    real-time 2.5s timer, so screenshots show big hearts the game never does.

- **Commit 17: PR #5 review fixes** (three P2 findings from the user's
  review; each reproduced with a new fixed-clock check *before* fixing).
  1. *Ducklings when Mabel joins through trust or a necklace.* `_befriend`
     pushed all three ducklings into the parade whatever their state; only
     the gift path set `withDuck`. Calm-recruiting Mabel with one duckling
     found gave a 5-long parade with two lost ducklings in it (they counted
     for the ocelot), and the found one was moved twice a frame (toward
     you *and* to its conga slot). Now `_befriend` takes only found
     ducklings (→ `withDuck`); a duckling found later runs to Mabel and
     slots in behind her and her siblings, or — if she's already at the
     grove — walks there on its own and settles beside her. The grove
     handoff sends only `withDuck` ducklings home. (`_mabel()`,
     `_ducklingSpot()`.)
  2. *Necklace range.* `_necklaceTarget` returned the "talking" friend with
     no distance check, and since 2b "talking" reaches the whole aura: with
     4 friends, E spent the necklace on Luna 6.5 away instead of Tobi 1
     away. The talking target now has to be within `AURA_BASE` too.
  3. *Ring near critters.* `_updateAuraRing` only looked at named friends,
     so calming a cousin or frog with no named friend nearby showed no ring.
     It now uses `_waitingAll()` like the calm system.
  - New Scenario D (5 checks): ring while calming a cousin; trust-recruited
    Mabel brings only the found duckling (`withDuck,lost,lost`, never
    double-moved); a later-found duckling rejoins right after Mabel; at the
    grove the lost one stays lost, and found afterwards walks to Mabel's
    spot and settles; the necklace goes to the close follower, not the far
    waiting friend. All 5 failed on the old code. Full suite now 42 checks
    at 900×600 and 375×667 touch, zero JS errors.

- **Commit 18 (Phase 3a): The archipelago engine.**
  - `ISLANDS` in `world.js`: home (the original island, R 60), plus the
    Steaming Terraces (NE, ~85,−55), the Rice Paddies (S, ~20,100), the
    Riverbank (W, ~−100,30, long N–S, past the dolphin's beach so the Phase 4
    ferry has somewhere to go), and two tiny palm islets as landmarks
    (SE 50,70; W −74,−16). Neighbours are rotated ellipses; open water
    between home and each is ~15–20 units, a 4–5 s swim.
  - *Home is bit-identical.* The old `heightAt` is now `homeHeight`,
    untouched; `heightAt = max(home, neighbours)`. Each neighbour term is
    `-Infinity` outside its footprint and sinks an extra 4 below the sea
    floor before the cutoff, so `max` never puts a step in the ocean floor.
    Neighbour props use their own `mulberry` seeds and are built *after*
    everything that draws from the home rng; `makeTree` takes an rng
    argument for that.
  - Biome shapers (heightfield only; content comes in 3b–3d): terraces are
    stepped treads (0.8 rise) with risers tinted pale travertine by slope,
    on a finer 0.6-unit mesh (the risers vanished at 1.3); paddies are a
    7.5-unit grid of flooded fields at −0.09 (wading depth for every species,
    ducklings included) between walkable bunds, with a dry rim; the riverbank
    has a meandering channel at −1.3 open to the sea at both ends.
  - Terrain: one mesh per island. Home keeps its exact 170×130 plane. Each
    mesh keeps only triangles touching its own ground (`ownerAt`), so
    overlapping meshes don't z-fight; a textured sea-floor plane at −6.6
    fills the open ocean. Water plane 500 → 700 (texture repeat scaled to keep
    the same density).
  - Gameplay plumbing: the swim limit `ISLAND_R + 4` became `SEA_R` 150;
    stress-out wanders to the nearest of `world.calmSpots` (spawn, spring,
    and the open dry ground nearest each neighbour's middle);
    `world.springs` + `world.springDist()` replace the single `SPRING`
    check (only the home spring for now); a one-time arrival toast per
    island; finale fireflies drift over each neighbour too.
  - Verified headless (900×600 and 375×667 touch), 19 checks per size plus an
    invariance diff: home `heightAt` identical on a 0.5 grid for r < 62
    (the only diffs are 9 deep-water samples at r 62–70 under the islet's
    footprint), the original 61 colliders an exact prefix, all 65 flowers
    unchanged, dolphin unmoved; a 3-friend parade swims spawn → terraces →
    paddies → riverbank with zero follower-above-water frames and arrives
    within 9 units; arrival recorded; sea bound holds at 150.0; stress-out
    on the paddies wanders to its calm spot; home spring 30 → 44 zen in 2 s
    with the boost; full run to finale (8 homed, 8 runes); fireflies over
    every island; zero JS errors. The old 42-check Phase 2 suite lived in a
    lost scratchpad, so it wasn't rerun as such; the invariance diff is the
    stand-in for it.
  - Test note: the basking turtle is 5.5 from the spring, inside a 3-friend
    aura, so standing at the spring's centre with a parade starts a calming
    session (−3/s). That's correct; the test stands on the far side.
  - Not yet: the terrace steps read only faintly under the grass texture
    (fixed by the 3b mineral tile and pools). The sandy home shallows show a
    hard triangle edge through the water at grazing angles; this predates
    Phase 3.

- **Commit 19 (Phase 3b): The Steaming Terraces.**
  - Textures: five new tiles from `gemini-nano-banana-2.1` (all of 3b–3d's,
    generated in one batch): `travertine`, `mud`, `rice`, `riverstones`
    (512 px JPG like the others) and `lilypad.png` (a 256 px cut-out with
    alpha keyed off the white background). Travertine came back with a
    visible tile seam, so it got a half-tile roll-and-blend per axis; the
    other three tiled cleanly as delivered. The loader takes `name.png` for
    cut-outs; plain names are still `.jpg`.
  - Terrain splat: `splatMaterial()` is a MeshLambertMaterial with a second
    map mixed in by a per-vertex `splat` attribute (`onBeforeCompile`
    replaces `map_fragment`; both maps share the base UVs, `altScale` sets
    the alt tile size). Per-biome `SPLAT` functions decide the weight; the
    vertex tint fades to white under the alt texture except on steep faces.
    Home has no splat function, so its mesh and material are what they were.
  - Terraces: travertine over the treads and all risers, with fbm grass
    patches on the treads. Risers keep a soft apricot tint (a stronger
    one made the whole slope orange).
  - Mineral pools: scanned outward from the island's middle on a 1-unit
    grid; a pool (r 2.4 / 1.9 / 1.5 / 1.2, first that fits) goes where the
    tread is level within 0.035 at half radius and just past the rim, and
    ≥3 from other pools. 6 pools: a big one on the summit tread and five
    small ones on the tier below. Each is a milky turquoise disc, a squashed
    travertine torus rim and 3 steam puffs. Trees, rocks and bushes skip
    the pools.
  - Pools are springs: `world.springs` gains one entry per pool (`r` + 0.3),
    so zen +6/s and zoomies work unchanged. Each spring has its own `line`;
    `world.springAt()` picks the toast, and moving to a different spring
    re-toasts after 4 s instead of 16.
  - Verified headless (900×600, 375×667 touch): 6 pools, every one level
    across its disc, no collider inside; soaking 2 s takes zen 30 → 44 with
    zoomies and the mineral toast; the home spring still does the same with
    the yuzu toast; full run (8 befriended, walked to the grove, 8 homed,
    8 runes, finale); zero JS errors.

- **Commit 20 (Phase 3c): The Rice Paddies.**
  - `PADDY` (exported from `world.js`, pure geometry + its own `mulberry`):
    the fields are the 7.5-unit cells of the paddies' local grid whose centre
    is in the flooded middle (`whole` if all four corners are). ~62% are
    planted; the three whole fields nearest the north shore (the side you
    swim in from) are always lily fields. It also holds the critter spots,
    so `game.js` can place them without a world reference.
  - Splat: mud on the flooded field floors only (`q` mask × "below 0.22");
    the bunds and the dry rim stay grassy, so the grid reads as green paths
    between brown water. The mud tile was lightened (gamma 0.75, contrast
    ×0.7). A first try with muddy bunds read as a dark smear.
  - Rice: one `InstancedMesh` of 5-blade cone tufts in 0.62-unit rows (556
    tufts, one draw call), only where there is water; plus a painted decal
    of seedlings floating at 0.035 on each whole planted field.
    `rice.png` is the Gemini tile with alpha keyed on green-over-red/blue,
    so only the blades are left; the opaque `rice.jpg` was dropped.
  - Lily pads: one `InstancedMesh` of `lilypad.png` quads (alphaTest), up
    to 9 per lily field, non-overlapping, only in water; 7 pink lotus blobs
    on the bigger pads. Both PNG cut-outs were palette-quantized (600 → 44 KB
    for the rice).
  - Critters (added to `CRITTERS`): 2 frogs on perch pads (each perch gets
    its own large pad), a turtle on the bund east of the first lily field,
    and a herd of 3 cousins on the north rim. The dry rim is only a ring at
    q ≈ 0.72–0.78 (measured: fields end at 0.7, the shore drop starts by
    0.8); the first herd spots at q ≈ 0.9 were in the sea. Island props
    keep 1.2 clear of the turtle and herd.
  - `RIDE_CAP` 4 → 5 per stack: there are now 10 riders (3 songbirds,
    4 frogs, 3 turtles), and at 4 the last two would have walked in the
    parade instead.
  - Verified headless (900×600, 375×667 touch): 556 tufts, 50 pads, 6 paddy
    critters all on the paddies and clear of colliders; frogs in the water,
    turtle and herd on dry ground; field depth is wading depth for a
    duckling; all 10 riders aboard (5 + 5); a paddy cousin calmed with one
    friend in the parade joins it; full regression run to the finale; zero
    JS errors.

- **Commit 21 (Phase 3d): The Riverbank and its current.**
  - Channel reshaped: 3a's V (`1 − dist/5`) only dipped below sea level in a
    ~2-unit strip, so it read as a ditch. Now `smooth((7.5 − dist)/3.5)`: a
    flat bed at −1.3 for ±4 of the meandering centre line, sloping banks out
    to 7.5. Water is ~9 wide.
  - Splat: `riverstones` (tile ×2.4) within 7.5 of the centre line, fading
    to grass by 9.5. At ×1.4 the pebbles read as boulders.
  - River surface: a ribbon mesh (4 verts across × 90 segments) following
    `riverCentre` from mouth to mouth at y 0.03, `water` texture scrolled
    downstream at the current's speed, RGBA vertex colours fade it out at
    the sides and both mouths (the banks hide its edges anyway). Tinted like
    the sea, alpha 0.6.
  - `currentAt(x, z)` (exported, also `world.currentAt`): zero unless in
    water on the Riverbank; flows along the centre line's tangent toward
    +lz (south, out to sea), `CURRENT_MAX` 2.4 mid-channel, fading to 0 at
    5.2 from the centre and over the last 6 units past each mouth. Swimming
    is 4.2, so upstream nets ~1.8 and you can always get out.
  - The player (main.js, after input movement and before the collide /
    separate pass) and every follower (game.js, after its trail step, with
    a collide) are moved by it. Without the follower half a floating
    capybara left the parade behind. One-time toast the first time it
    carries you at > 1.2.
  - 3 mid-stream boulders (colliders r 1.15): the current carries you onto
    one and you slide around it (a round collider can't pin you).
  - 16 leaves (every 4th a petal) ride the river mouth to mouth, spinning,
    hidden past the faded mouths.
  - Verified headless (900×600, 375×667 touch): current 2.4 mid-channel
    heading south, 0 on the bank, 0 everywhere on home (1.5 grid); idle in
    the river drifts 7 units in 3 s and toasts; holding W upstream still
    gains 3.4 in 2 s; drifting onto a boulder keeps ≥ r + 0.55 and slides
    past; a 3-friend parade floating 6 s (11 units of drift) stays within
    7.6; the 3b and 3c suites and the full regression run to the finale
    still pass; zero JS errors.
  - Test-harness note: teleporting the player 90 units from the parade and
    checking distances a few seconds later measures the parade's swim over,
    not the current; the test now puts the friends on the bank first.

- **Commit 22: PR #6 review fix: the terrain mesh now matches `heightAt`.**
  - Finding (P2): the paddies' mesh was ~1.28 units per cell while their
    bund edges are 0.55 wide, so the rendered ground and `heightAt` (which
    places characters, water and pads) disagreed. Reproduced first with a
    downward raycast against `world.terrains`: at (24.682, 90.378) the
    ground was 0.339 while `heightAt` gave −0.09; worst error 0.41 on the
    paddies, with 4 lily-pad centres under the rendered ground and 15 pads
    lapping onto a bund. The same sweep found 0.43 on the terraces and 0.54
    on the riverbank's banks.
  - Fix: mesh spacing per biome, terraces 0.6 → 0.45, paddies 1.3 → 0.35,
    riverbank 1.3 → 0.8. A rotated grid can't line up with an axis-aligned
    plane, so finer tessellation it is. Lily pads now need their whole disc
    over water (6 rim samples), not just the centre.
  - After: the probe point renders at −0.085; worst error is 0.17 on the
    paddies (3 of 12k samples above 0.12, on bund crests), 0.23 on the
    riverbank, 0.37 on terrace riser edges (was 0.43; resolving those fully
    needs ~0.3 spacing). 0 pads under ground or over a bund (36 pads).
    Terrain vertices 66k → 142k; headless boot 3.1 → 3.7 s. 3b/3c/3d
    suites and the full regression all still pass.

- **Commit 23: the otter's front legs no longer float off its body.**
  - Bug: walking otters' front legs looked detached. Side renders showed a
    gap under the belly mid-stride, and the front legs barely touched it
    even standing. The body pitches nose-up (`rotation.x = -0.35`), so the
    belly at the front hips sits at y ≈ 0.275, while all four legs pivoted
    at 0.22. Walking lifts only the body (bob up to 0.05) and the leg swing
    drops the top cap's edge ~0.03, so the gap reached ~0.1.
  - Fix: front legs pivot at 0.38 with length 0.38 (about 0.1 inside the
    belly); rear legs unchanged. No shared animation code touched.
  - Verified with side renders at standing, 8 stride phases and swimming:
    all legs stay joined. Agouti (also tilted) checked and was already fine.
    Headless boot: zero JS errors.

- **Commit 24: every creature's legs stay on while walking; the caiman is flat.**
  - Swept all 15 legged builders: 32 frames over a stride, testing whether
    each leg's top sits inside the body, plus side/front renders. Big
    animals were fine; songbird, frog, duckling and duck lifted off their
    legs, and the caiman's legs floated beside him even standing.
  - Cause (small critters): the walk bob lifted every body a fixed 0.05,
    nearly a songbird's whole leg. Now a per-creature `walkBob` (default
    0.05): duck 0.025, duckling 0.015, frog/songbird 0.012, caiman 0.02.
    Frog front hips 0.08 → 0.11 and songbird hips 0.07 → 0.085, legs
    lengthened to match.
  - Cause (caiman): his body/snout squash was on the axis that becomes
    world x, so he was tall and narrow (0.68 × 0.42) with his belly below
    ground. Squash moved to the vertical axis (now 0.42 tall × 0.68 wide),
    tail segments flattened to match, legs moved in 0.34 → 0.26. His lei
    (tuned as a squashed vertical ring) now hugs the neck; eyes on top.
  - After: every leg's top centre stays inside the body all stride.
    Headless boot: zero JS errors.

- **Commit 25: capsule bodies no longer smear their textures into streaks.**
  - Bug: Old Grim's scales (and the otter's, tapir's, ocelot's fur) were
    stretched into lengthwise stripes; he read as a log. three.js
    `CapsuleGeometry` is a lathe whose V advances one step per profile
    point: each cap gets 12 points, the straight middle gets 1, so the
    middle of every body held 1/25 of the texture (caiman: ~0.1 tiles along
    1.1 units vs 2.5 tiles around).
  - Fix: `capsule()` in `creatures.js` builds the geometry and re-spaces V
    by arc length in units of the circumference, so tiles are as long as
    they are wide. Used for all 9 textured capsules (capybara, tapir, otter,
    monkey, agouti, caiman body + snout, marmoset, ocelot); the untextured
    dolphin is left alone. No material/repeat changes.
  - Verified: every capsule's vertex layout matches the assumed lathe order,
    V is monotonic, the middle span gets exactly length/2πr (caiman 0.04 →
    0.515). In-game before/after shots of all 8 creatures: streaks gone, no
    seams at the caps. Leg sweep unchanged; zero JS errors.

- **Commit 26: cone tails tile like their bodies.**
  - `ConeGeometry`'s side maps V 0..1 over the height whatever the girth,
    so textured cone tails had their texture squashed lengthwise and looked
    coarser than the bodies after Commit 25 (caiman segments ~2.7× denser
    along than around).
  - Fix: `cone()` re-spaces the side's V along the slant in units of the base
    circumference (base cap untouched). Used for the textured cone tails:
    caiman's 4 segments, otter, duck. Plain-colour cones (beaks, crests,
    dolphin parts) are left alone.
  - Verified: side vertex layout as assumed, ΔV = slant/2πr for each cone;
    in-game before/after close-ups of all three tails; zero JS errors.

- **Commit 27: the turtle's shell shows scales, not growth rings.**
  - The shell is a hemisphere, and `SphereGeometry` fits the texture's
    full V into the short top-to-rim arc (~4× denser than around), with
    every U column meeting at the top: concentric rings around a pinch.
  - Fix: the shell's UVs are projected straight down (x, z over the
    circumference, the same density as the capsule bodies). No pole, no
    rings; only a mild stretch at the steep rim.
  - Verified in-game from above and from the side; zero JS errors.

- **Commit 28 (Phase 4): The dolphin ferry** (finishes issue #3).
  - *Use:* swim beside the freed dolphin (the same 3.2 range as the tow) and
    the prompt offers the island nearest to where the camera looks; E / 🐾
    rides there. No menu, and it works the same on touch. The island you're
    already beside is left out, and so are the two palm islets. The offer
    beats giving a necklace: parade friends are always in reach out there.
  - *Ride:* 12 u/s (swim 4.2, tow 7.6), easing in and out, ~3–18 s. Input
    is off except E (hop off) and looking; the camera drifts round behind
    you after 1.2 s without a drag. The card hides after 4 s so you can see
    the dolphin. Calming, the current and body collisions are off aboard.
  - *Parade:* followers get a 15 u/s cap (was 8.2) during a ride and for 5 s
    after, so they stay strung out right behind.
  - *Routes* (`js/ferry.js`, built when the dolphin is freed, ~50 ms): a
    2-unit grid over the sea, blocked where shallower than 0.9 or near a
    collider, and 4× the cost where shallower than 3 to keep routes off the
    beaches. One Dijkstra field per island from its 17–20 landing spots, so
    a ride ends at whichever is the shortest swim. String-pulled, then
    rounded, less so where rounding would cross a river bank.
  - *Never stuck:* the dolphin plays wherever you leave it (it used to swim
    straight back to the west beach, into any island in the way). A squeak
    within 10 units of the sea calls it from anywhere.
  - Verified headless with a fixed clock: rides between all four islands,
    ending on foot on the right one; 500+ random sea starts × 4 islands,
    every one with a route, never shallower than 0.6, and at most a few
    points in 2,000+ routes brushing a collider's edge; hop-off, call,
    necklace in paw, 900×600 and 375×667 touch; ride out, ride home and
    finale; zero JS errors.
  - Known: a ride that *starts* inside the river can skim shallow water for
    a moment by the bank.

- **Commit 29 (Phase 4): The log bridge to Lookout Rock.**
  - *Why a sea stack:* everyone can swim, so a bridge over plain water gates
    nothing. Lookout Rock (34.5, −59.8) has sheer cliffs; the log is the only
    way up. Optional, like the other islands: the Gathering doesn't need it.
  - *Plate:* radius 3, on the NE shore. Stand still on it
    and the parade climbs on (`gathering`: followers take spots in two rings
    instead of the trail, and stop being solid so they can't pen you in).
    6 animals counting you, riders and found ducklings (`PLATE_NEED`), held
    0.8 s. After the finale you alone are enough, so it can't be missed.
  - *Log:* solid while it stands; falls in 1.5 s, bounces, stays down.
  - *Up top:* a blossom tree, 6 flowers (two necklaces), +5 zen/s sitting
    still (`LOOKOUT_CALM`).
  - *Two levels:* `heightAt` stays one height per spot. `world.groundAt(x, z,
    y)` adds the plate and the log's deck, and `collide` takes a feet height
    `y`: near deck height you walk on the log, well below it you swim under.
    Soft rails keep everyone on the log and on the rock.
  - The dolphin's routes avoid the rock and the log (`world.seaBlocks`).
  - Verified headless: 4 animals too few, 9 lower it; no way up from the
    water from 24 sides or from under the log; 72 walks across the top with
    no falls; a parade of 14 over and back three times, none lost or
    swimming; ferry playthrough and finale; zero JS errors.
    `tests/bridge.test.mjs` covers the rules.

- **Commit 30 (Phase 4): The misty path to Mistsong Isle.**
  - *Where:* a winding path (texture `path`) from the NW shore to an isle at
    (−55.4, −70.9), inside a bank of mist 22 in radius. Optional, like the
    other islands. The home layout is unchanged (positions compared).
  - *Gate:* everyone can swim, so the mist turns you round instead of
    blocking you. Unguided, the screen whitens, and 5 in from the edge
    main.js walks you back out (`game.lost`). `MistBank.constrain` is a
    backstop at 13 from the middle, whatever your speed.
  - *Key:* a songbird riding on you (`mist.guided`). The mist draws aside
    around you while it sings. Setting foot on the isle lifts the mist for
    good; so does the finale, since nobody can be recruited after that.
  - *Isle:* a level top, a warm pool (a spring) with a mossy stone capybara
    in it, 9 flowers (three necklaces).
  - *Mist:* 90 soft sprites, `renderOrder` 5, because the water plane would
    otherwise be painted over them. Puffs near the lens thin out.
  - *Dolphin:* routes avoid the bank but can cross it (`slow` sea blocks),
    so a ride can still start at its edge. No turning round while riding.
  - Verified headless, 900×600 and 375×667 touch: barging in from 24 sides
    at 20 fps with zoomies and squeak, E and nap spam never got nearer than
    16.8 and always came back out; guided walk there and back with a parade,
    nobody swimming; zen running out in the mist; ferry from the mist's edge
    and hopping off inside it; finale; zero JS errors. `tests/mist.test.mjs`.

- **Commit 31 (Phase 4): The reed wall round Moorhen Hollow.**
  - *Where:* an islet at (−37.5, 65), off the SW shore beside the home herd
    of cousins. Optional, like the others. The home layout is unchanged
    (positions compared).
  - *Gate:* reeds on a wading shelf, a full ring from 8 to 12 from the
    middle, so there's no way round. They give 0.8 and spring you back
    (`ReedWall.constrain` in `js/reeds.js`).
  - *Key:* push in with 3 wild cousins following (`HERD_NEED`; the paddies
    herd counts too). They line up beside you and charge: `game.herd`
    overrides the trail for them, and they ignore obstacles meanwhile. It
    runs on a clock, so a lost cousin can't stall it.
  - *Lane:* cut wherever you pushed, and stays open; the reeds either side
    stay solid. In the lane and inside, the parade steps aside for you
    (`tight`). The finale opens it too, facing home.
  - *Inside:* a pool (counts as a spring), a moorhen on her nest, lily pads,
    6 flowers, fireflies that show over the reeds.
  - Verified headless, 900×600 and 375×667 touch: a parade of 10 with two
    cousins barging in from 16 sides at 20 fps with zoomies and squeak, E
    and nap spam never got in; 14 in, across, turned round in the lane and
    out again six times, nobody left behind; dolphin calls from 8 sides,
    204 ferry routes; the other puzzles and the finale; zero JS errors.
    `tests/reeds.test.mjs`.

- **Commit 32 (Phase 5): The opening legend.**
  - Five scenes over the real world (`SCENES` in `js/legend.js`: seconds,
    camera from/to, look from/to, words), about 25 s. The words were agreed
    with the user first. The last shot is the great guide: you, asleep.
  - `Legend` only keeps time and aims the camera; main.js owns the page
    (`startLegend`, `legendStep`, `endLegend`). While it plays, `step` does
    nothing else: no zen, no ocelot, no HUD.
  - Tap or any key turns the page; Skip or Escape ends it. Presses in the
    first 0.4 s are ignored, so a double click on Begin costs nothing, and
    presses never leak into the game.
  - Remembered in localStorage (`capy-legend-seen`); if storage is blocked
    it just plays again. Then Begin goes straight in, and "Watch the legend"
    replaces the tagline. `prefers-reduced-motion` holds the camera still.
  - Scene 3's camera spot was searched for: most animals in view with no
    tree in the way, at both screen shapes. Recheck it if the home layout
    ever changes.
  - Tests that go through Begin set the "seen" flag first.
    `tests/legend.test.mjs` covers the rest.

- **Commit 33: The dolphin is called Bill.** Named by the user. Every toast,
  card and the README say Bill (or Bill the Dolphin); code still says
  `dolphin`. Bill is a he. Also fixed: the one-time "squeak and he'll come"
  hint after the first ride was overwritten at once by a new island's
  greeting; the greeting now waits 5.5 s (`greetAt`).

- **Commit 35: Granny Yuzu, the elder.** Words agreed with the user before
  building. `js/elder.js` holds her lines and picks them (no three.js, so it
  tests in Node); game.js holds what she can see (`_elderView`), her head and
  her 💤. Mist and reed hints wait until you've found those places. Her first
  two "well done"s arrive as toasts if you're elsewhere. Friend directions
  are worked out from where she sits; the spring, Bill, Tobi and plate ones
  are written into the text, so check them if she ever moves.

### Status: feature-complete (as the v1 fetch-quest game)
Remaining niceties if time allows: idle capybara ear wiggles, more ambient
critters. The emoji want-icons depend on the device's emoji font (headless
Chromium renders a few as outlines; real phones/desktops are fine).
