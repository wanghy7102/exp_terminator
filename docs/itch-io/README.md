# Browser listing

After the candidate passes, edit listing.json with game-specific copy. Use a short hook, accurate description, controls, supported devices, tags, credits and a truthful AI disclosure. Choose a tested embed width and height. Supply approved cover.png at the current store ratio (for example 630 × 500). Record rights in docs/art-direction.md.

Provide five distinct named scenes. Each starts from a page load of the production build. An action holds a key for the specified milliseconds. Omit the key to wait. For example:

```json
{
  "name": "Opening flight",
  "actions": [
    { "key": "Enter", "ms": 50 },
    { "key": "Space", "ms": 1500 },
    { "ms": 250 }
  ]
}
```

Run `npm run listing` and inspect distribution/itch. For pointer games adapt the actions to actual controls. Time-based captures may vary. Review every screenshot for real gameplay, legibility and variety. The calibration-only `npm run listing:demo` writes to distribution/preview and needs no cover.

- [ ] Review the current creator form, project URL, classification, pricing, tags, disclosure and credits.
- [ ] Upload only the verified game ZIP as HTML browser play. Add the cover and screenshots separately.
- [ ] Check draft launch, keyboard focus, fullscreen, reload and declared devices.
- [ ] Confirm approved visibility before publishing and verify the final URL.
