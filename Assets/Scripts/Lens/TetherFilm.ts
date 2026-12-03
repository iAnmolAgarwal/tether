/**
 * TetherFilm: the one repeatable run that records the app footage for the demo
 * video (docs/video/STORYLINE.md). Plain class, driven by TetherMain, and only
 * when the debug preset is "film" or "film-outside" (scenes 4 and 7 seen from
 * outside, the wearer drawn); add "@<seconds>" to stage one moment of a run.
 * The saved scene never starts it.
 *
 * Owns: the takes, one after another: for each its opening (set up at a cut),
 * the head's path, the picks a pinch would make, what is targeted and, for the
 * fall's takes, when the figure drops and its measure builds. Every take has
 * three seconds of stillness before and after. It draws nothing of its own.
 * The preview's scenery follows the preview camera and not a scripted head, so
 * for a recording the preview camera is aimed up into the empty night sky
 * (docs/video/render/footage/TAKES.md), which is the whole backdrop.
 * Every pick goes through the same calls as the buttons, and every number and
 * word on screen comes from the core as it always does.
 * Must not: compute or alter a result.
 */
import { Connector, DemoAnchor } from "../Core/index";
import { TetherLifeFigure } from "./TetherLifeFigure";
import { easeInOut } from "./TetherTheme";

/** A camera standing apart from the wearer: deck x, y, height (m); heading, look-down (deg). */
export interface Outside {
  x: number;
  y: number;
  h: number;
  yaw: number;
  pitch: number;
}

/** What the film may do to the Lens: the same things a wearer does, and staging the fall. */
export interface FilmHost {
  stand(x: number, y: number, yaw: number, pitch: number): void;
  watchFrom(view: Outside | null): void;
  snap(): void;
  startOver(): void;
  pickAnchor(a: DemoAnchor): void;
  pickRope(r: Connector): void;
  openTray(row: "ANCHOR" | "ROPE" | "DROP"): void;
  closeTray(): void;
  /** One press of the "Drop below" minus (-1) or plus (1) button. */
  stepDrop(direction: number): void;
  target(choice: DemoAnchor | Connector | null): void;
  showInterface(on: boolean): void;
  figure: TetherLifeFigure;
  log(message: string): void;
}

/** A wearer's head: deck x, y (metres), heading and look-down (degrees). */
type Pose = [number, number, number, number];

interface Take {
  id: string;
  /** Seconds of the take itself, without the stillness round it. */
  length: number;
  /** Run at the cut, three seconds before the take. */
  open: () => void;
  /** Where the head is, seconds into the take; it eases between keys and holds the ends. */
  path: [number, Pose][];
  cues: [number, () => void][];
}

/** The stillness before and after each take, seconds; the first has a twelve second lead-in. */
const STILL = 3;
const LEAD_IN = 12;

/** Within the 1.83 m rope's reach of the post (further back the core refuses the pairing). */
const EDGE_VIEW: Pose = [-0.3, 1.65, 8, 54];
/** Well back: the beam, the column and the choices in one view. */
const OPENING: Pose = [0.35, 5.0, 0, -3];
/** Walked up to where the rope reaches the post. */
const UP_CLOSE: Pose = [-0.2, 1.4, 0, 8];
const RESULT_LEVEL: Pose = [-0.45, 0.8, -7, 12];
const LOOK_DOWN: Pose = [-0.45, 0.8, 22, 70];
const LOOK_UP: Pose = [-0.45, 0.8, 22, -52];
/** Steeply enough that the console stands down and the area on the roof has the view. */
const WALK_FROM: Pose = [-0.45, 0.8, 15, 55];
const WALK_TO: Pose = [0.75, 0.85, -32, 55];
const SWING_VIEW: Pose = [0.75, 0.85, 8, 66];
const NEARING_FROM: Pose = [0, 1.7, 0, 24];
const NEARING_TO: Pose = [0, 0.4, 0, 30];
/** Watching the figure at the edge, before the eyes follow it down. */
const EDGE_UP: Pose = [-0.3, 1.65, 8, 30];
/** Beside the fall and a little out from the roof: the edge, the whole drop and the level below. */
/** Behind the wearer and to one side: the post, the wearer, the edge and the level below. */
const BEHIND_PICK: Outside = { x: -2.8, y: 4.45, h: 3.25, yaw: 37, pitch: 39 };
/** Behind and further left, for the walk towards the column and the swing into it. */
const BEHIND_SWING: Outside = { x: -3.05, y: 3.95, h: 3.35, yaw: 44, pitch: 34 };
const PICKING: Pose = [0.25, 1.6, 0, 20];
const BESIDE_FALL: Outside = { x: -6.3, y: -4.8, h: 0.25, yaw: 126, pitch: 6 };

export class TetherFilm {
  private t: number;
  private readonly cues: { t: number; run: () => void }[] = [];
  private readonly starts: { take: Take; start: number }[] = [];
  private next = 0;
  /** A pick makes the Lens re-read itself at once, which would run this again inside a cue. */
  private running = false;
  /** The id of the take on now. */
  private current = "";
  private cutawayHeld = false;
  /** Feet depth at the end of the post's fall, to lift from when the beam clears it. */
  private postFeet = 0;

  constructor(
    private readonly host: FilmHost,
    from: number,
    private readonly hold: number,
    outside: boolean,
  ) {
    let start = LEAD_IN;
    for (const take of outside ? this.outsideTakes() : [...this.takes(), ...this.outsideTakes()]) {
      const opens = start === LEAD_IN ? 0 : start - STILL;
      const at = start;
      this.starts.push({ take, start });
      this.at(opens, () => {
        take.open();
        host.snap();
        host.log("film: cut to " + take.id + ", which starts at " + at.toFixed(1) + " s");
      });
      for (const [dt, run] of take.cues) this.at(start + dt, run);
      start += take.length + 2 * STILL;
    }
    const end = start - STILL;
    this.at(end, () => host.log("film: end at " + end.toFixed(1) + " s"));
    this.cues.sort((a, b) => a.t - b.t);
    this.t = from;
    host.log("film: running from " + from.toFixed(1) + " s to " + end.toFixed(1) + " s");
  }

  /** True while a view from outside includes the wearer's own figure. */
  drawsWearer(): boolean {
    return this.current.indexOf("spectator") === 0;
  }

  /** True while the roof's window is held open without the fall being watched. */
  holdsCutaway(): boolean {
    return this.cutawayHeld;
  }

  update(dt: number): void {
    if (this.running) {
      return;
    }
    this.running = true;
    this.t = Math.min(this.hold, this.t + Math.min(0.2, dt));
    while (this.next < this.cues.length && this.cues[this.next].t <= this.t) {
      const cue = this.cues[this.next++];
      this.place(cue.t);
      cue.run();
    }
    this.place(this.t);
    this.running = false;
  }

  /** Stands the head where the take on at time `t` has it. */
  private place(t: number): void {
    let on = this.starts[0];
    for (const s of this.starts) {
      if (t >= s.start - STILL) on = s;
    }
    this.current = on.take.id;
    const p = poseAt(on.take.path, t - on.start);
    this.host.stand(p[0], p[1], p[2], p[3]);
  }

  private at(t: number, run: () => void): void {
    this.cues.push({ t, run });
  }

  /** Scenes 4 and 7 again from outside, the wearer standing where the core has them. */
  private outsideTakes(): Take[] {
    const h = this.host;
    const f = h.figure;
    const show = (): void => f.stage({ hidden: false, blocks: null, words: true });
    const away = (): void => f.stage({ hidden: true, blocks: null, words: true });
    return [
      {
        id: "spectator-scene4-pick",
        length: 12,
        open: () => {
          h.watchFrom(BEHIND_PICK);
          h.showInterface(false);
          show();
          h.startOver();
          this.cutawayHeld = false;
        },
        path: [[0, PICKING]],
        cues: [
          [2, () => h.target("POST")],
          [
            3.8,
            () => {
              h.target(null);
              h.pickAnchor("POST");
            },
          ],
          [
            5.5,
            () => {
              h.pickRope("LANYARD");
              this.cutawayHeld = true;
            },
          ],
        ],
      },
      {
        id: "spectator-scene7-swing",
        length: 13,
        open: () => {
          h.watchFrom(BEHIND_SWING);
          h.startOver();
          h.pickAnchor("BEAM");
          h.pickRope("LIFELINE");
          away();
          this.cutawayHeld = true;
        },
        path: [
          [0, WALK_FROM],
          [1.5, WALK_FROM],
          [6.5, WALK_TO],
        ],
        cues: [[5.4, show]],
      },
    ];
  }

  /** One telling of the opening fall: the figure up at the edge, the drop, the strike, a hold. */
  private fall(id: string, outside: Outside | null, path: [number, Pose][]): Take {
    const h = this.host;
    const f = h.figure;
    return {
      id,
      length: 7,
      open: () => {
        h.watchFrom(outside);
        h.showInterface(false);
        h.startOver();
        h.pickAnchor("POST");
        h.pickRope("LANYARD");
        f.stage({ hidden: false, blocks: 0, words: false });
        f.arm();
        this.cutawayHeld = outside === null;
      },
      path,
      cues: [[1.5, () => f.drop(2.7)]],
    };
  }

  /** The takes: the storyline's scenes 1 and 4 to 7, then two spares. */
  private takes(): Take[] {
    const h = this.host;
    const f = h.figure;
    const show = (blocks: number | null, words: boolean): void =>
      f.stage({ hidden: false, blocks, words });
    const away = (): void => f.stage({ hidden: true, blocks: null, words: true });
    const anchor = (a: DemoAnchor, at: number): [number, () => void][] => [
      [at, () => h.target(a)],
      [
        at + 1.5,
        () => {
          h.target(null);
          h.pickAnchor(a);
        },
      ],
    ];
    const rope = (r: Connector, at: number, wait: number): [number, () => void][] => [
      [at, () => h.target(r)],
      [
        at + wait,
        () => {
          h.target(null);
          h.pickRope(r);
        },
      ],
    ];
    return [
      // The opening, twice: from outside (preferred) and in the wearer's own eyes. The figure
      // stands at the edge through the stillness, falls over the app's 2.7 s, strikes, holds.
      this.fall("scene1-fall-outside", BESIDE_FALL, [[0, EDGE_VIEW]]),
      this.fall("scene1-fall", null, [
        [0, EDGE_UP],
        [1.6, EDGE_UP],
        [4.2, EDGE_VIEW],
      ]),
      {
        id: "scene4-choose",
        length: 13,
        open: () => {
          this.cutawayHeld = false;
          show(null, true);
          h.startOver();
          h.watchFrom(null);
          h.showInterface(true);
        },
        path: [
          [0, OPENING],
          [6.2, OPENING],
          [9.6, UP_CLOSE],
        ],
        cues: [...anchor("POST", 4), ...rope("LANYARD", 9.9, 1.2)],
      },
      {
        id: "scene5-look-down",
        length: 16.5,
        // The result at level; the fall has ended below and its measure is not yet built.
        open: () => {
          show(0, false);
          f.land();
          this.postFeet = f.getShownFeetDepthM();
        },
        path: [
          [0, RESULT_LEVEL],
          [1, RESULT_LEVEL],
          [3.6, LOOK_DOWN],
        ],
        cues: [
          [4.6, () => show(1, false)],
          [6.1, () => show(2, false)],
          [7.6, () => show(3, false)],
          [9.1, () => show(4, false)],
          [10.6, () => show(null, true)],
        ],
      },
      {
        id: "scene6-beam",
        length: 19.5,
        open: () => show(null, true),
        // Each card is held long enough to read: the suggestion after the beam, then
        // "Checking the change" while the fix is applied, then "Clear".
        path: [
          [0, LOOK_UP],
          [13.2, LOOK_UP],
          [15.4, LOOK_DOWN],
        ],
        cues: [
          // Each list of choices stays open long enough to read.
          [0.5, () => h.openTray("ANCHOR")],
          ...anchor("BEAM", 1.5),
          [5.6, () => h.openTray("ROPE")],
          ...rope("LIFELINE", 6.3, 1.8),
          [8.1, () => f.lift(this.postFeet, 2.4)],
          [13, away],
          // Looking down again at the same view: the figure lifts clear, the measure is shorter.
          [
            15.7,
            () => {
              show(null, true);
              f.lift(this.postFeet, 1.6);
            },
          ],
        ],
      },
      {
        id: "scene7-walk-and-swing",
        length: 14.5,
        // Walking, the area on the roof has the view; the fall waits until it is looked for.
        open: away,
        path: [
          [0, WALK_FROM],
          [1, WALK_FROM],
          [6.5, WALK_TO],
          [7.5, WALK_TO],
          [9.5, SWING_VIEW],
        ],
        cues: [[7.5, () => show(null, true)]],
      },
      {
        id: "extra-rope",
        length: 8,
        // The second step: the post is chosen and the two ropes are offered.
        open: () => {
          show(null, true);
          h.startOver();
          h.pickAnchor("POST");
        },
        path: [[0, UP_CLOSE]],
        cues: [[1.5, () => h.target("LIFELINE")], ...rope("LANYARD", 3.5, 1.5)],
      },
      {
        id: "extra-edge",
        length: 8,
        open: () => h.startOver(),
        path: [
          [0, NEARING_FROM],
          [1, NEARING_FROM],
          [6, NEARING_TO],
        ],
        cues: [],
      },
      {
        id: "extra-drop",
        length: 11,
        // A changed input: the drop below is lowered with the minus button and the
        // clear set-up is worked out again, ending short.
        open: () => {
          show(null, true);
          h.startOver();
          h.pickAnchor("BEAM");
          h.pickRope("LIFELINE");
        },
        path: [[0, RESULT_LEVEL]],
        cues: [
          [1.2, () => h.openTray("DROP")],
          [3.2, () => h.stepDrop(-1)],
          [4.4, () => h.stepDrop(-1)],
          [5.6, () => h.stepDrop(-1)],
          [7.6, () => h.closeTray()],
        ],
      },
    ];
  }
}

function poseAt(path: [number, Pose][], t: number): Pose {
  let i = 0;
  while (i + 1 < path.length && path[i + 1][0] <= t) i++;
  const [t0, a] = path[i];
  if (i + 1 >= path.length || t <= t0) return a;
  const [t1, b] = path[i + 1];
  const k = easeInOut(Math.max(0, Math.min(1, (t - t0) / Math.max(1e-3, t1 - t0))));
  return [0, 1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * k) as Pose;
}
