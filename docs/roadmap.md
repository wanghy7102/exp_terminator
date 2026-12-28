# Roadmap · `exp-terminator`

Approved implementation scope covers M0–M6 (complete playable platformer with tests and local preview). M7–M12 remain proposed future milestones.

- [x] M0 Foundation. Scaffold TypeScript/Phaser workspace, Node 24 toolchain, ESLint architecture guards, and Playwright setup. [Review #5](https://github.com/wanghy7102/exp_terminator/issues/5)
- [x] M1 Core loop. Fixed 60 Hz event-driven movement, jumping, crate bumping, and default pistol firing. [Review #7](https://github.com/wanghy7102/exp_terminator/issues/7)
- [x] M2 Systems. Three weapons (Shotgun spread, Rocket Launcher splash, piercing Laser), Terminator variants (Trooper/Gunner/Heavy), shrink/mushroom recovery, and centralized collision resolution. [Review #9](https://github.com/wanghy7102/exp_terminator/issues/9)
- [x] M3 Usability. Keyboard aliases, buffered jump/fire, pause/resume (blur pauses without auto-resume), mute persistence, and accessible overlay panels. [Review #11](https://github.com/wanghy7102/exp_terminator/issues/11)
- [x] M4 Visuals. Original pixel-style Phaser Canvas sprites for Sarah Connor, Terminators, `?` crates, Mushrooms, weapon icons, parallax skyline, and HUD bar. [Review #13](https://github.com/wanghy7102/exp_terminator/issues/13)
- [x] M5 Audio. Procedural Web Audio cues with user-gesture unlock, mute toggle, blur suspend, and shutdown teardown. [Review #15](https://github.com/wanghy7102/exp_terminator/issues/15)
- [x] M6 Complete game. Three playable sectors leading to Victory, life loss / Game Over, Restart/Retry, and automated unit/integration/browser/archive checks. [Review #17](https://github.com/wanghy7102/exp_terminator/issues/17)
- [ ] M7 Automated play (proposed). Expand seeded `pilot.ts` bots to benchmark completion across all 3 sectors.
- [ ] M8 Balance (proposed). Compare Shotgun vs. Rocket vs. Laser strategies and Terminator density against target win times.
- [ ] M9 Polish (proposed). Mobile touch controls, sprite animations, and visual baseline snapshots under reduced motion.
- [ ] M10 Live play (proposed). Playtest on additional browsers and mobile viewports.
- [ ] M11 Distribution (proposed). Finalize release candidate checklist and versioned archive.
- [ ] M12 Store (proposed). Capture listing screenshots (`listing:demo`) and review before any authorized publication.
