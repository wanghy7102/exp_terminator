# Roadmap · `exp-terminator`

## v0.2.0 · Completed Foundation (Approved)

M0–M12 are completed and approved. Release tags, deployment, and store publication remain subject to owner approval.

- [x] M0 Foundation. Scaffold TypeScript/Phaser workspace, Node 24 toolchain, ESLint architecture guards, and Playwright setup. [Review #5](https://github.com/wanghy7102/exp_terminator/issues/5)
- [x] M1 Core loop. Fixed 60 Hz event-driven movement, jumping, crate bumping, and default pistol firing. [Review #7](https://github.com/wanghy7102/exp_terminator/issues/7)
- [x] M2 Systems. Three weapons (Shotgun spread, Rocket Launcher splash, piercing Laser), Terminator variants (Trooper/Gunner/Heavy), shrink/mushroom recovery, and centralized collision resolution. [Review #9](https://github.com/wanghy7102/exp_terminator/issues/9)
- [x] M3 Usability. Keyboard aliases, buffered jump/fire, pause/resume (blur pauses without auto-resume), mute persistence, and accessible overlay panels. [Review #11](https://github.com/wanghy7102/exp_terminator/issues/11)
- [x] M4 Visuals. Original pixel-style Phaser Canvas sprites for Sarah Connor, Terminators, `?` crates, Mushrooms, weapon icons, parallax skyline, and HUD bar. [Review #13](https://github.com/wanghy7102/exp_terminator/issues/13)
- [x] M5 Audio. Procedural Web Audio cues with user-gesture unlock, mute toggle, blur suspend, and shutdown teardown. [Review #15](https://github.com/wanghy7102/exp_terminator/issues/15)
- [x] M6 Complete game. Three playable sectors leading to Victory, life loss / Game Over, Restart/Retry, and automated unit/integration/browser/archive checks. [Review #17](https://github.com/wanghy7102/exp_terminator/issues/17)
- [x] M7 Automated play. Expand seeded `pilot.ts` bots to benchmark completion across all 3 sectors. [Review #21](https://github.com/wanghy7102/exp_terminator/issues/21)
- [x] M8 Balance. Compare Shotgun vs. Rocket vs. Laser strategies and Terminator density against target win times. [Review #23](https://github.com/wanghy7102/exp_terminator/issues/23)
- [x] M9 Polish. Mobile touch controls, sprite animations, and visual baseline snapshots under reduced motion. [Review #25](https://github.com/wanghy7102/exp_terminator/issues/25)
- [x] M10 Live play. Playtest on additional browsers and mobile viewports. [Review #27](https://github.com/wanghy7102/exp_terminator/issues/27)
- [x] M11 Distribution. Finalize release candidate checklist and versioned archive. [Review #29](https://github.com/wanghy7102/exp_terminator/issues/29)
- [x] M12 Store. Capture listing screenshots (`listing:demo`) and review before any authorized publication. [Review #31](https://github.com/wanghy7102/exp_terminator/issues/31)

## v0.3.0 · Vertical Combat & Interactive Widgets Overhaul

Approval status: **Approved by owner (PR #34).**
Progress: **7 / 7 milestones (candidate ready; release tags & publication owner-gated).**

Milestones are ordered as dependency-first vertical slices. Release tags, deployment, and store publication remain owner-gated.

- [x] **M13 Core cleanup, Shield & icon pickups.** Remove `?` crates, Mushrooms, breakable brick shattering, and `big`/`small` shrinking. Keep single-size Sarah, add 1-hit Energy Shield + 3 lives, floating icon pickups (`shield`, `shotgun`, `rocket`, `laser`), HUD Shield badge, and audio/score updates. [Review #35](https://github.com/wanghy7102/exp_terminator/issues/35)
  - Specs: [000](../specs/000-product-requirements.md), [001](../specs/001-gameplay.md), [003](../specs/003-audio.md), [006](../specs/006-scoring.md)
  - Verification: Unit tests for shield absorb/break/bonus/pit-bypass and removal of Mario systems; existing architecture lint guards green.
  - Key risk: Existing v0.2.0 stage blueprints rely on `?` crates—place direct icon pickups temporarily until M17 redesigns all 3 sectors.
- [x] **M14 Stomp combat & hovering Drones.** Retire `gunner`, remove Terminator firing, implement stomp damage/bounce (`1` stomp `trooper`, `2` stomps `heavy`, same-tick kill precedence), and add hovering `drone` enemies strictly over solid ground spans firing downward bolts stopped by solid tiles/platforms. [Review #37](https://github.com/wanghy7102/exp_terminator/issues/37)
  - Specs: [001](../specs/001-gameplay.md), [003](../specs/003-audio.md), [006](../specs/006-scoring.md)
  - Verification: Unit tests for stomp zone/grace, zero Terminator projectiles, Drone ground-only patrol, and downward bolt cover.
  - Key risk: Stomp hitbox tuning can feel unfair if `vy` grace or lateral bounds conflict with melee patrol speed.
- [x] **M15 Climbable ladders & vertical/touch controls.** Add non-solid ladder tiles with one-way top lips, context-sensitive `W`/`↑` climb vs. jump, `S`/`↓` descent, `Space` jump-off, horizontal firing from ladders, damage detach, and touch pad `Up`/`Down` buttons. [Review #39](https://github.com/wanghy7102/exp_terminator/issues/39)
  - Specs: [001](../specs/001-gameplay.md), [004](../specs/004-input-controls.md)
  - Verification: Unit tests for climb/descent/top-lip/fire/detach and browser input tests for keyboard aliases + mobile touch `Up`/`Down`.
  - Key risk: Overlapping ladder grab and jump on `W`/`↑` near ledges must feel predictable on both keyboard and touch.
- [x] **M16 Direct-click interactive widgets & lift platforms.** Add `widget:activate` input queueing via `Viewport` hit-testing, paired `lift-up`/`lift-down` buttons, moving platform vertical carry, anti-crush ceiling/floor halting, pointer cursor hover, expanded coarse-pointer hit slop, and overlay pointer gating. [Review #41](https://github.com/wanghy7102/exp_terminator/issues/41)
  - Specs: [001](../specs/001-gameplay.md), [004](../specs/004-input-controls.md), [005](../specs/005-ui-navigation.md)
  - Verification: Unit tests for carry/stops/anti-crush/gating; browser tests for mouse click, touch tap, simultaneous hold + widget tap, and paused-overlay blocking.
  - Key risk: Multi-touch coordinate mapping under `FIT` scaling and preventing platform/player jitter on direction reversals.
- [x] **M17 Original v0.3 sprite art & 3 redesigned vertical sectors.** Author original PNG sprites (ladder poses, Drone, icon pickups, Shield visual, lift platform, Up/Down buttons), update HUD/title/control guide, update `docs/art-direction.md` provenance, and redesign all 3 multi-level vertical sector blueprints with ladders, Drones, and lift widgets. [Review #43](https://github.com/wanghy7102/exp_terminator/issues/43)
  - Specs: [002](../specs/002-visual-design.md), [005](../specs/005-ui-navigation.md), [art-direction.md](art-direction.md)
  - Verification: Asset sheet integrity & archive parity checks (`distribution.spec.ts`), soft-lock review ensuring every sector is traversable and readable at actual scale.
  - Key risk: Vertical level density on `800×480` can clutter silhouettes against parallax backgrounds without strict contrast review.
- [x] **M18 Normal-play verification, balance benchmarks & presentation review.** Update `tests/helpers/pilot.ts` for ladders and deterministic widget activations, re-run `npm run benchmark` (seeds 1–3) and `npm run playtest` (Chromium/Firefox/WebKit), conduct live presentation/audio/reduced-motion review at gameplay scale, and refresh `tests/visual/` baselines.
  - Specs: [001](../specs/001-gameplay.md), [008](../specs/008-testing.md)
  - Verification: Full `npm run check`, repeatable unassisted campaign completion, idle-input zero progress, deliberate-fall recovery, and documented presentation/audio findings.
  - Key risk: Drone fire cadence and lift travel timing may require tuning to keep normal play brisk without cheap hits.
- [x] **M19 Release candidate archive & store refresh (owner-gated).** Version bump, release candidate archive, updated listing screenshots (`listing:demo`), and owner review before any tag or external publication. [Review #47](https://github.com/wanghy7102/exp_terminator/issues/47)
  - Specs: [008](../specs/008-testing.md), [009](../specs/009-ci-cd.md)
  - Verification: Extracted ZIP checks at root and subpath plus owner sign-off.
  - Key risk: External publication remains blocked until explicit owner authorization.
