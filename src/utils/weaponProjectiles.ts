import { weapons } from "../config";
import type { Events, Facing, WeaponType } from "../events/types";

export const weaponPickupStyle: Record<
  Exclude<WeaponType, "pistol">,
  { readonly label: string; readonly color: number }
> = {
  shotgun: { label: "SHOTGUN", color: 0xfbbf24 },
  rocket: { label: "ROCKET LAUNCHER", color: 0xf87171 },
  laser: { label: "LASER", color: 0x22d3ee },
};

/** Build a muzzle-flash FX event aligned with the active weapon barrel. */
export function buildMuzzleFx(
  weapon: WeaponType,
  muzzleX: number,
  muzzleY: number,
  facing: Facing,
): Events["fx:spawn"] {
  const spec = weapons[weapon];
  return {
    type: "fx:spawn",
    kind: "muzzle",
    x: facing > 0 ? muzzleX + 4 : muzzleX + spec.width - 4,
    y: muzzleY + spec.height / 2,
    radius: weapon === "laser" ? 12 : 8,
    color: weapon === "laser" ? 0x22d3ee : 0xfde047,
  };
}

/** Build ordered projectile spawn payloads for Sarah's active weapon and facing. */
export function buildWeaponProjectiles(
  weapon: WeaponType,
  x: number,
  y: number,
  facing: Facing,
): Events["projectile:spawn"][] {
  const spec = weapons[weapon];
  const middle = (spec.pellets - 1) / 2;
  const list: Events["projectile:spawn"][] = [];
  for (let i = 0; i < spec.pellets; i++) {
    list.push({
      type: "projectile:spawn",
      owner: "player",
      weapon,
      x,
      y,
      vx: spec.speed * facing,
      vy: (i - middle) * spec.spreadVy,
      width: spec.width,
      height: spec.height,
      damage: spec.damage,
      maxDistance: spec.maxDistance,
      accel: spec.accel,
      maxSpeed: spec.maxSpeed,
      splashRadius: spec.splashRadius,
      pierce: spec.pierce,
    });
  }
  return list;
}
