# Browser listing

Use the [unpublished candidate](../release-candidate.md). Keep all drafts in ignored distribution folders. Never put the listing or screenshots in the game ZIP.

1. Run `npm run listing:demo`. It verifies the adjacent SHA-256, extracts the ZIP and uses Chromium to play through both gates. Inspect distribution/preview. The 630 × 500 cover uses title-only styling on a separate page. The five 960 × 624 gameplay frames use the normal interface.
2. Prepare a private `distribution/listing.json` with nonempty strings for title, summary, description, controls, devices, credits and disclosure, plus a tags array. Keep pricing, account and visibility decisions separate.
3. Run `npm run listing` to generate distribution/itch/Listing.txt, cover.png and 01.png through 05.png. Compare its digest to the candidate record. Review each frame after every capture. Animation phases may differ.
4. To retime shots, edit the tracked listing.json here. Jump and screenshot times are milliseconds from each sector start while moving right and firing. The script waits for the actual transitions. Review the opening pistol volley, airborne crossing, rocket blast, foundry laser and eclipse encounter for visible HUD, unobstructed action and distinct settings.

## Before submission

- [ ] Confirm account, creator byline, title and character rights, URL, pricing, classification, tags, credits and visibility. Review [art provenance](../art-direction.md) and [AI disclosure guidance](https://itch.io/docs/creators/quality-guidelines).
- [ ] With authorization, upload the verified ZIP as [HTML browser play](https://itch.io/docs/creators/html5). Upload images separately.
- [ ] Verify the hosted draft at 960 × 624, including keyboard focus, pause, sound, fullscreen and reload. Verify physical phones before declaring mobile support.
- [ ] Obtain publication approval and verify the final page and embedded game after publishing.
