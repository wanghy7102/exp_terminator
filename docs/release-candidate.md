# Unpublished candidate v0.2.0

Codex review, 28 December 2026. [M11 issue](https://github.com/wanghy7102/exp_terminator/issues/29) tracks the commit and [branch checks](https://github.com/wanghy7102/exp_terminator/actions?query=branch%3Acodex%2F29-release-candidate). Game content comes from d819a75.

Use Node 24 on a clean checkout. Run `npm ci` then `npm run check`. Keep `distribution/exp-terminator-v0.2.0.zip` with its adjacent .sha256 file. Verify with `cd distribution && shasum -a 256 -c exp-terminator-v0.2.0.zip.sha256`. Record the exact tested commit and digest with the local archive.

## Evidence

- Archive checks exercise root and /games/exp-terminator/, compare loaded PNGs to source, launch, pause, mute, restart and reload at 390 × 844. Only preferences persist. A reload starts at the title.
- [Live play](playtest.md) covers desktop keyboard and emulated touch. [Balance trials](balance-review.md) separate ordinary runs from assisted weapon trials. Beginners still lost all three trials.
- Reduced motion baselines and audio lifecycle tests cover rendering and cue shutdown. Physical phones, audible mix, human difficulty and hosted embeds need review.
- [Art provenance](art-direction.md) records AI assistance. Clear character and title rights and confirm attribution before distribution.

## Release hold

No tag, deployment or upload approved. After separate approval verify the downloaded draft ZIP and checksum, repeat extracted playback, and record release links and owner decision before publishing.
