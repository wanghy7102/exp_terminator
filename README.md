# Sarah vs. Terminators (`exp-terminator`)

A side-scrolling vertical action platformer built with Phaser, TypeScript, and an event-driven 60 Hz simulation loop.

Play as **Sarah Connor** fighting across 3 redesigned vertical industrial sectors against melee **Terminators** (`T-800 Trooper`, `T-1000 Heavy`) and hovering downward-firing **Drones**:

- **Single-Size Sarah & 1-Hit Energy Shield**: Sarah keeps a single full-size silhouette with 3 lives and an active 1-hit Energy Shield at sector start and respawn. Taking enemy, Drone, or bolt damage breaks the Shield with knockback and brief invulnerability; pits bypass the Shield and cost a life.
- **Floating Icon Pickups**:
  - **Shield** (cyan): Restores the Energy Shield (or awards `+500` bonus points if already active).
  - **Pistol** (default): Reliable horizontal single shot so Sarah is never unarmed.
  - **Shotgun** (amber): Fires a 3-pellet spread blast.
  - **Rocket Launcher** (red): Fires an accelerating rocket that explodes with 80 px splash damage on enemies or solid walls.
  - **Laser** (cyan): Fires a high-speed energy beam that pierces through multiple lined-up enemies.
- **Stomp Combat & Hovering Drones**: Terminators are strictly melee-only—defeat them with gunfire or by stomping from above (`1` stomp `Trooper`, `2` stomps `Heavy`). Hovering **Drones** patrol strictly over solid ground spans and fire downward bolts stopped by solid decks and lift platforms.
- **Climbable Ladders & Clickable Lift Widgets**: Climb multi-level decks with non-solid ladders (one-way top lip, horizontal firing while clinging) and click or tap visible paired `Up`/`Down` console buttons directly on the canvas to raise or lower steel lift platforms.

## Controls

Touch screens have a 7-button pad (`Up`, `Down`, `Left`, `Right`, `Jump`, `Fire`, `Pause`) below the playfield plus direct canvas tapping on visible lift buttons. Hold movement/fire on the pad while tapping a canvas button simultaneously.

- **Start or resume** with Enter when the primary button is focused.
- **Move**: `A`/`D` or `←`/`→`
- **Climb Up / Jump (context-sensitive)**: `W` or `↑` (climbs on ladders; jumps elsewhere)
- **Climb Down**: `S` or `↓` (descends ladders, including one-way top lips)
- **Jump (always)**: `Space` (always jumps, detaching cleanly off ladders)
- **Fire** (horizontal, hold for repeat shots): `F`, `J`, `Z`, `X`, `Enter`, or `Shift`
- **Lift Widgets**: Click (mouse) or tap (touch) visible `Up`/`Down` console buttons in the playfield
- **Pause**: `Esc` or `P` (window blur also pauses cleanly without auto-resuming). Toggle sound in the pause menu.

## Artwork

Edit the PNGs in [assets/shared](assets/shared/) or [assets/sectors](assets/sectors/). See the [visual spec](specs/002-visual-design.md) for frame order, dimensions and naming.

## Development (Node 24)

```bash
npm ci
npx playwright install chromium
npm run dev
```

Open the local URL printed by Vite. Run the full validation suite:

```bash
npm run check
```

`npm run check` runs Prettier formatting, ESLint architectural checks, TypeScript typecheck, Vitest unit & integration tests, Vite production build, ZIP packaging (`distribution/exp-terminator-v0.3.0.zip`), and Playwright Chromium tests (preview `:4173`, fixture `:4174`, extracted ZIP previews `:4190`).

## Docs

- [Working agreements](AGENTS.md)
- [Architecture & module map](docs/architecture.md)
- [Roadmap](docs/roadmap.md)
- [Product requirements](specs/000-product-requirements.md)
- [Gameplay specification](specs/001-gameplay.md)

## Cross-browser playtest

Install the matching browsers once with `npx playwright install chromium firefox webkit`. Run `npm run playtest` to exercise desktop keyboards, touch emulation, focus loss and retry in each engine. See the [live play record](docs/playtest.md).
