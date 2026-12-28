# Product Requirements

Approved

A browser-based Mario-style side-scrolling platformer featuring **Sarah Connor** fighting chrome **Terminators** across 3 industrial sectors on desktop and mobile viewports (keyboard and multi-touch controls).

## Core Requirements

- Player controls Sarah Connor (`big` full strength at start).
- Terminators (`trooper`, `gunner`, `heavy`) patrol platforms and damage Sarah on contact or plasma hit.
- Sarah defeats Terminators with a fallback Pistol and three power-up weapons: **Shotgun** (3-pellet spread), **Rocket Launcher** (accelerating splash explosion), and **Laser** (piercing energy beam).
- Taking damage while `big` shrinks Sarah to `small` with brief invulnerability and knockback. Taking damage while `small` costs a life.
- **Mushrooms** restore `small` Sarah to `big` while keeping her feet grounded (or award `+500` bonus points if already `big`).
- Amber `?` supply crates bumped from below spawn Mushrooms and weapon power-ups.
- Reaching each sector's Extraction Gate advances across 3 sectors to Victory; losing all 3 lives triggers Game Over.

## Acceptance

- [x] All weapon types, shrink/mushroom recovery, damage/lives, and 3-sector progression implemented and unit-tested.
- [x] Desktop (`960x800`) and mobile (`390x844`) viewport fit verified via Playwright distribution tests.
