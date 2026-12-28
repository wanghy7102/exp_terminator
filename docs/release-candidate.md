# Unpublished candidate v0.3.0

Reviewed 28 December 2026. [M19 issue](https://github.com/wanghy7102/exp_terminator/issues/47) tracks the candidate and [branch checks](https://github.com/wanghy7102/exp_terminator/actions?query=branch%3Acodex%2F47-m19-release-candidate). Game content comes from `090a72b` (M13–M18 merged on `main`).

Use Node 24 on a clean checkout. Run `npm ci` then `npm run check`. Keep `distribution/exp-terminator-v0.3.0.zip` with its adjacent `.sha256` file. Verify with `cd distribution && shasum -a 256 -c exp-terminator-v0.3.0.zip.sha256`. Record the exact tested commit and digest with the local archive.

- Local archive digest (`exp-terminator-v0.3.0.zip`): `a5524132c595a6a63d840e386463d436aedbc2ee0aadeffdf15408004092abdc` (verified `OK` with `shasum -a 256 -c`).

## Evidence

- Archive checks exercise `/` and `/games/exp-terminator/`, compare loaded PNGs to source, launch, pause, mute, restart, and reload at `390 × 844`. Only preferences persist; reload returns to the title screen.
- [Live play](playtest.md) passed all 12 cases across Chromium `161.0.8219.4`, Firefox `162.0.1`, and WebKit `27.2` (desktop keyboard + mouse lift click + blur/restart, 7-button touch pad in portrait `390 × 844` and landscape `844 × 390`, production Game Over/Retry).
- Reduced-motion visual baselines (`player.png`, `pickup.png`, `widget.png`) passed `3 / 3` across Chromium, Firefox, and WebKit (`threshold: 0, maxDiffPixels: 0`).
- [Balance trials](balance-review.md) separate normal runs (including `vertical-expert` ladder climbing and visible lift-widget activation) from assisted weapon rehearsal trials.
- Listing preview (`npm run listing:demo`) verified the v0.3.0 ZIP checksum, traversed both gates across all 3 redesigned vertical sectors, and produced 6 visually reviewed frames (`cover.png`, `01.png`–`05.png`) in gitignored `distribution/preview/` showing single-size Sarah, cyan Energy Shield, icon pickups, melee Terminators, hovering Drones, tall ladders, and clickable lift consoles.
- Physical phone hardware, audible speaker mix, human difficulty playtest, and visible `chrome_devtools` MCP browser inspection remain unverified in this environment; multi-touch CDP canvas-tap tests remain Chromium-only.
- [Art provenance](art-direction.md) documents original v0.3 sprites and AI assistance. Clear character and title rights and confirm attribution before distribution.

## Release hold

No `v0.3.0` git tag, GitHub release, Pages deployment, or itch.io upload has been executed or authorized. After separate owner approval, verify the downloaded draft ZIP and checksum, repeat extracted playback, and record release links and owner decision before publishing.
