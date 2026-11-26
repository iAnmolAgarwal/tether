/**
 * TetherSiteMap: the one place where the core's deck plane (metres) meets
 * Lens Studio's scene (centimetres).
 *
 * Owns: the mapping between core deck coordinates and SiteRoot-local
 * centimetres. Uses the core's Units module for every conversion.
 * Must not: compute any fall-arrest quantity (that lives in Core/).
 *
 * SiteRoot local frame (cm):
 *   origin  = the work spot, on the deck edge, at deck level
 *   +X      = core +x (along the edge, towards the column)
 *   +Y      = up (height above the deck)
 *   +Z      = core +y (onto the deck, towards the wearer's start)
 *   -Z      = over the edge, towards the drop
 */
import { Vec2, vec2, metresToCentimetres, centimetresToMetres } from "../Core/index";

/** Core deck point (metres) plus a height above the deck (metres) to SiteRoot-local cm. */
export function deckToLocal(p: Vec2, heightAboveDeckM: number = 0): vec3 {
  return new vec3(
    metresToCentimetres(p.x),
    metresToCentimetres(heightAboveDeckM),
    metresToCentimetres(p.y),
  );
}

/** SiteRoot-local cm to the core deck plane (metres). Height is dropped. */
export function localToDeck(local: vec3): Vec2 {
  return vec2(centimetresToMetres(local.x), centimetresToMetres(local.z));
}

/** SiteRoot-local cm to height above the deck (metres). */
export function localToHeight(local: vec3): number {
  return centimetresToMetres(local.y);
}

/** World cm to SiteRoot-local cm. */
export function worldToLocal(siteRoot: SceneObject, world: vec3): vec3 {
  return siteRoot.getTransform().getInvertedWorldTransform().multiplyPoint(world);
}

/** SiteRoot-local cm to world cm. */
export function localToWorld(siteRoot: SceneObject, local: vec3): vec3 {
  return siteRoot.getTransform().getWorldTransform().multiplyPoint(local);
}

/** World position to the core deck plane (metres). */
export function worldToDeck(siteRoot: SceneObject, world: vec3): Vec2 {
  return localToDeck(worldToLocal(siteRoot, world));
}

/** Core deck point + height (metres) to world cm. */
export function deckToWorld(siteRoot: SceneObject, p: Vec2, heightAboveDeckM: number = 0): vec3 {
  return localToWorld(siteRoot, deckToLocal(p, heightAboveDeckM));
}
