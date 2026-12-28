# Sarah vs. Terminators (`exp-terminator`)

A Mario-inspired side-scrolling action platformer built with Phaser, TypeScript, and an event-driven 60 Hz simulation loop.

Play as **Sarah Connor** fighting across 3 industrial sectors against chrome **Terminators** (`T-800 Trooper`, `T-800 Gunner`, and `T-1000 Heavy`):

- **Shrink & Mushroom Strength**: Getting hit by a Terminator or plasma bolt shrinks full-strength Sarah to small size with brief invulnerability. Getting hit while small costs a life. Bump amber `?` supply crates (or pick up placed **Mushrooms**) to restore Sarah to full strength!
- **Weapon Power-Ups**:
  - **Pistol** (default): Reliable single shot so Sarah is never unarmed.
  - **Shotgun** (amber): Fires a 3-pellet spread blast.
  - **Rocket Launcher** (red): Fires an accelerating rocket that explodes with 80 px splash damage on enemies or solid walls.
  - **Laser** (cyan): Fires a high-speed energy beam that pierces through multiple lined-up Terminators.

## Controls

Touch screens have separate movement, jump, fire and pause buttons below the playfield. Hold multiple buttons together to run and shoot.

- **Start or resume** with Enter when the primary button is focused.
- **Move**: `A`/`D` or `←`/`→`
- **Jump**: `W`, `↑`, or `Space` (hold longer for higher jumps)
- **Fire** (hold for repeat shots): `F`, `J`, `Z`, `X`, `Enter`, or `Shift`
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

`npm run check` runs Prettier formatting, ESLint architectural checks, TypeScript typecheck, Vitest unit & integration tests, Vite production build, ZIP packaging (`distribution/exp-terminator-v0.1.0.zip`), and Playwright Chromium tests (preview `:4173`, fixture `:4174`, extracted ZIP previews `:4190`).

## Docs

- [Working agreements](AGENTS.md)
- [Architecture & module map](docs/architecture.md)
- [Roadmap](docs/roadmap.md)
- [Product requirements](specs/000-product-requirements.md)
- [Gameplay specification](specs/001-gameplay.md)

## Cross-browser playtest

Install the matching browsers once with `npx playwright install chromium firefox webkit`. Run `npm run playtest` to exercise desktop keyboards, touch emulation, focus loss and retry in each engine. See the [live play record](docs/playtest.md).
