/**
 * The one name each thing has everywhere it is shown: the console, the rail,
 * the card, the model, the world labels and the reading pages. Presentation
 * only; no check reads these.
 */
import { Connector } from "./Types";
import { DemoAnchor } from "./DemoSite";

/** The one name each anchor has everywhere: console, rail, card, model, world labels, reading pages. */
export const ANCHOR_NAMES: { readonly [K in DemoAnchor]: string } = {
  FOOT: "At your feet",
  POST: "Shoulder-height post",
  BEAM: "Overhead beam",
};

/** The one name each rope has everywhere (metric first, the trade size alongside). */
export const CONNECTOR_NAMES: { readonly [K in Connector]: string } = {
  LANYARD: "1.8 m rope (6 ft)",
  LIFELINE: "Retractable lifeline",
};

/** What the tool checks, in plain words (first reading page). */
export const PURPOSE_STATEMENT =
  "Checks one tie-off: whether a fall on the chosen anchor and rope would reach the level below, or swing into an obstacle.";
