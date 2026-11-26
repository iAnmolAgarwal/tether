/**
 * TetherSelection: what the wearer has picked. Plain TypeScript, no scene.
 *
 * Owns: the anchor, the rope (connector), the deck height in use and whether
 * the sources card is open. Builds the core Setup and Settings from them.
 * Must not: compute any fall-arrest quantity (Core/ does that).
 */
import { Connector, DemoAnchor, Settings, Setup, createDemoSetup, defaultSettings } from "../Core/index";

export class TetherSelection {
    anchor: DemoAnchor | null = null;
    connector: Connector | null = null;
    /** Deck height above the lower level in use, metres (measured or set by hand). */
    deckHeightM: number = defaultSettings().deckHeight;
    sourcesOpen = false;

    /** True once both an anchor and a rope are picked. */
    isComplete(): boolean {
        return this.anchor !== null && this.connector !== null;
    }

    /** The core Setup for the staged site, or null until both picks are made. */
    toSetup(): Setup | null {
        if (this.anchor === null || this.connector === null) {
            return null;
        }
        return createDemoSetup(this.connector, this.anchor);
    }

    /** Overrides passed to the core: only the deck height is set from the Lens. */
    toSettings(): Partial<Settings> {
        return { deckHeight: this.deckHeightM };
    }

    /** A key that changes whenever the setup or settings change. */
    key(): string {
        return [this.anchor, this.connector, this.deckHeightM.toFixed(2)].join("|");
    }

    /**
     * Steps the deck height by `stepM`, snapping to the step grid so repeated
     * presses do not drift (2.5 m stays 2.5 m). Clamped to [minM, maxM].
     */
    stepDeckHeight(stepM: number, minM: number, maxM: number): void {
        const grid = Math.abs(stepM) > 0 ? Math.abs(stepM) : 0.1;
        const next = Math.round((this.deckHeightM + stepM) / grid) * grid;
        this.deckHeightM = Math.min(maxM, Math.max(minM, Number(next.toFixed(4))));
    }
}
