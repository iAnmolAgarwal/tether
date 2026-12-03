// TETHER demo film, gate 1 (0:00 to 0:22). Deterministic: every frame is a pure function of t.
// Scene 1: stand-in still from the Lens Studio preview. Scene 2: one unbroken line drawing of the fall.
// Scene 3: the drawing thins to the rope line, "Introducing", one light sweep, the name.
// All event times live in CUE. Word times come from the speech-to-text pass (words.json).
(() => {
  "use strict";
  const W = 1920,
    H = 1080,
    FPS = 30,
    DURATION = 22;
  const ICE = "#A8ECF7",
    AMBER = "#FFA826",
    WHITE = "#F4F7FA";
  const FONT = '"DM Sans", "Avenir Next", "Helvetica Neue", sans-serif';

  // ---------- cue sheet (seconds). Anchors are spoken words (film time). ----------
  const CUE = {
    s1: 0,
    s1Tilt: 2.12,
    s1Impact: 2.3,
    s1FadeOut: 3.55,
    s1Black: 3.85,
    s2: 4.0, // drawing starts drawing itself
    reach: 4.3, // "You're"
    clip: 4.84, // "in" (4.78-4.94): hook closes on the ring, tick
    labelOut: 5.62, // after "straight away"
    step: 5.4,
    slip: 5.86, // "but" 5.82
    free: 6.4, // falling
    taut: 9.4, // "out" 9.34-9.52: rope runs out
    slowEnd: 11.0, // "down" ends 11.00: absorber fully open
    mark: 11.95, // the starting mark appears
    needGrow: 12.16,
    needHit: 12.8, // "need" 12.34, "3.81" 12.84
    haveGrow: 14.98,
    haveHit: 15.5, // "have" 15.36, "3" 15.58
    sink: 15.84,
    floorCross: 16.0,
    freeze: 16.3,
    s3: 17.0,
    thinEnd: 17.7,
    turnStart: 17.55,
    turnEnd: 18.55,
    intro: 18.4, // "Introducing" (VO: "to see it first" 18.60-19.92)
    sweep: 19.22,
    drop: 20.0,
    end: 22.0,
    beat: 0.5, // 120 BPM after the drop
  };

  // ---------- maths ----------
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const eIO = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
  const eIO3 = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const eOut = (u) => 1 - (1 - u) * (1 - u);
  const eOut3 = (u) => 1 - Math.pow(1 - u, 3);
  const eIn = (u) => u * u;
  const D2R = Math.PI / 180;
  // piecewise keys [[t, v], ...] with ease in-out between keys
  function keys(t, ks, ease = eIO) {
    if (t <= ks[0][0]) return ks[0][1];
    for (let i = 1; i < ks.length; i++)
      if (t <= ks[i][0]) {
        const u = ease((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0]));
        return lerp(ks[i - 1][1], ks[i][1], u);
      }
    return ks[ks.length - 1][1];
  }
  // smooth spline through keys (Catmull-Rom tangents, zero at the ends): no stops at inner keys
  function spline(t, ks) {
    const n = ks.length;
    if (t <= ks[0][0]) return ks[0][1];
    if (t >= ks[n - 1][0]) return ks[n - 1][1];
    let i = 1;
    while (t > ks[i][0]) i++;
    const [t0, p0] = ks[i - 1],
      [t1, p1] = ks[i];
    const tan = (j) =>
      j <= 0 || j >= n - 1 ? 0 : (ks[j + 1][1] - ks[j - 1][1]) / (ks[j + 1][0] - ks[j - 1][0]);
    const h = t1 - t0,
      u = (t - t0) / h,
      u2 = u * u,
      u3 = u2 * u;
    const m0 = tan(i - 1) * h,
      m1 = tan(i) * h;
    return (
      (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1
    );
  }
  function hash(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  // ---------- world (metres; x right, y up; deck top y = 0, edge x = 0, floor y = -3.00) ----------
  const DROP = 3.0,
    NEED = 3.81,
    FF = 1.83,
    DECEL = 1.07,
    STRETCH = 0.3; // docs/domain.md, criterion 2
  const RING = { x: 0.44, y: 1.46 }; // anchor ring on the post's arm, level with the D-ring
  const POST_X = -0.06,
    POST_TOP = 1.53;
  const LANYARD = FF; // 6 ft lanyard, pack included

  // fall: metres the boots have dropped below the deck
  function drop(t) {
    if (t < CUE.slip) return 0;
    if (t < CUE.free) return 0.12 * eIn(prog(t, CUE.slip, CUE.free));
    if (t < CUE.taut) return 0.12 + (FF - 0.12) * eIn(prog(t, CUE.free, CUE.taut));
    if (t < CUE.slowEnd) return FF + (2.9 - FF) * eOut(prog(t, CUE.taut, CUE.slowEnd));
    if (t < CUE.sink) return 2.9 + 0.03 * prog(t, CUE.slowEnd, CUE.sink);
    // the last 0.27 m (harness stretch): the boots go past the floor line
    return 2.93 + (FF + DECEL + STRETCH - 2.93) * eIO(prog(t, CUE.sink, CUE.freeze));
  }

  // ---------- the figure: parametric profile rig, facing right ----------
  const BODY = {
    torso: 0.56,
    neck: 0.1,
    head: 0.112,
    upper: 0.3,
    fore: 0.27,
    thigh: 0.45,
    shin: 0.43,
    dring: 0.52,
    back: 0.135,
  };
  function pose(t) {
    const flail = Math.sin(t * 5.1) * 7,
      flail2 = Math.sin(t * 4.3 + 1) * 6;
    const P = {};
    P.r = keys(t, [
      [4, 2],
      [CUE.reach, 2],
      [4.75, 9],
      [5.15, 9],
      [5.45, 4],
      [CUE.slip, 6],
      [6.5, 26],
      [8.0, 12],
      [CUE.taut, 10],
      [9.75, 32],
      [10.6, 20],
      [CUE.slowEnd, 22],
      [CUE.freeze, 23],
    ]);
    P.n = keys(t, [
      [4, 0],
      [CUE.reach, -4],
      [5.2, -4],
      [CUE.slip, -14],
      [6.6, -24],
      [9.4, -18],
      [10.3, -6],
      [CUE.freeze, -8],
    ]);
    const fallW = prog(t, 6.6, 7.2) * (1 - prog(t, CUE.taut, CUE.taut + 0.6));
    P.aN =
      keys(t, [
        [4, 6],
        [CUE.reach, 6],
        [4.78, 84],
        [4.98, 84],
        [5.4, 10],
        [CUE.slip, 14],
        [6.5, 150],
        [CUE.taut, 150],
        [10.2, 42],
        [CUE.freeze, 26],
      ]) +
      flail * fallW;
    P.eN = keys(t, [
      [4, 14],
      [CUE.reach, 14],
      [4.78, 12],
      [4.98, 12],
      [5.4, 22],
      [6.5, 26],
      [CUE.taut, 30],
      [10.2, 34],
      [CUE.freeze, 36],
    ]);
    P.aF =
      keys(t, [
        [4, -6],
        [5.4, -4],
        [CUE.slip, -2],
        [6.6, 126],
        [CUE.taut, 132],
        [10.3, 30],
        [CUE.freeze, 16],
      ]) +
      flail2 * fallW;
    P.eF = keys(t, [
      [4, 16],
      [6.6, 30],
      [CUE.taut, 34],
      [10.3, 30],
      [CUE.freeze, 32],
    ]);
    P.hN = keys(t, [[4, 2], [5.2, 2], [5.62, 22], [CUE.slip, 24], [6.4, 30], [7.4, 18], [CUE.taut, 20], [10.4, 16], [CUE.freeze, 14]]);
    P.kN = keys(t, [[4, 2], [5.2, 2], [5.62, 12], [CUE.slip, 6], [6.4, 26], [7.4, 22], [CUE.taut, 16], [10.4, 8], [CUE.freeze, 6]]);
    P.hF = keys(t, [[4, -3], [5.2, -3], [5.62, -12], [CUE.slip, -14], [6.4, -18], [7.4, 2], [CUE.taut, 6], [10.4, 8], [CUE.freeze, 8]]);
    P.kF = keys(t, [[4, 2], [5.2, 2], [5.62, 8], [CUE.slip, 22], [6.4, 44], [7.4, 30], [CUE.taut, 22], [10.4, 14], [CUE.freeze, 12]]);
    return P;
  }
  const dir = (a) => [Math.sin(a * D2R), -Math.cos(a * D2R)]; // limb angle from straight down, + forward
  function rig(P, px, py, dRingLift) {
    const r = P.r * D2R;
    const up = [Math.sin(r), Math.cos(r)],
      fw = [Math.cos(r), -Math.sin(r)];
    const add = (p, v, s) => [p[0] + v[0] * s, p[1] + v[1] * s];
    const pel = [px, py];
    const sh = add(pel, up, BODY.torso);
    const ha = P.r + P.n;
    const hu = [Math.sin(ha * D2R), Math.cos(ha * D2R)];
    const neckTop = add(sh, hu, BODY.neck);
    const head = add(neckTop, hu, BODY.head * 0.95);
    const limb = (o, a1, l1, a2, l2) => {
      const j = add(o, dir(a1), l1);
      return [o, j, add(j, dir(a2), l2)];
    };
    const armN = limb(add(sh, fw, -0.02), P.aN, BODY.upper, P.aN + P.eN, BODY.fore);
    const armF = limb(add(sh, fw, -0.05), P.aF, BODY.upper, P.aF + P.eF, BODY.fore);
    const legN = limb(add(pel, fw, 0.02), P.hN, BODY.thigh, P.hN - P.kN, BODY.shin);
    const legF = limb(add(pel, fw, -0.02), P.hF, BODY.thigh, P.hF - P.kF, BODY.shin);
    const dring = add(add(pel, up, BODY.dring + (dRingLift || 0)), fw, -BODY.back - 0.015);
    return { pel, sh, neckTop, head, ha, up, fw, armN, armF, legN, legF, dring, r: P.r };
  }
  // boot outline for an ankle, given the shin direction: sole roughly perpendicular to the shin
  function bootPts(ankle, shinA, extra) {
    const a = (shinA + 90 + (extra || 0)) * D2R; // foot points forward
    const f = [Math.sin(a), -Math.cos(a)]; // forward along the sole
    const d = [Math.sin(shinA * D2R), -Math.cos(shinA * D2R)]; // down the shin
    const p = (s, q) => [ankle[0] + f[0] * s + d[0] * q, ankle[1] + f[1] * s + d[1] * q];
    return [
      p(-0.075, -0.03),
      p(-0.085, 0.07),
      p(0.17, 0.075),
      p(0.215, 0.05),
      p(0.2, 0.0),
      p(0.07, -0.025),
      p(0.03, -0.06),
    ];
  }
  function lowestY(R, P) {
    let m = Infinity;
    for (const [leg, h, k] of [
      [R.legN, P.hN, P.kN],
      [R.legF, P.hF, P.kF],
    ])
      for (const q of bootPts(leg[2], h - k)) m = Math.min(m, q[1]);
    return m;
  }
  function body(t) {
    const P = pose(t);
    const d = drop(t);
    // horizontal path: stand, step to the edge, go over it and hang under the ring
    const tmp = rig(P, 0, 0, 0);
    const hangX = RING.x - (tmp.dring[0] - tmp.pel[0]);
    const px = keys(t, [
      [4, -0.4],
      [CUE.step, -0.4],
      [CUE.slip, -0.22],
      [7.1, hangX + 0.05],
      [CUE.taut + 0.5, hangX - 0.03],
      [CUE.slowEnd, hangX],
      [CUE.freeze, hangX],
    ]);
    const lift = Math.max(0, d - 2.9) * 0.9; // harness stretch: the D-ring rides up the back
    const R0 = rig(P, px, 0, lift);
    const py = -d - lowestY(R0, P);
    const R = rig(P, px, py, lift);
    R.P = P;
    R.drop = d;
    return R;
  }

  // ---------- camera ----------
  function camera(t) {
    const ks = [
      [4.0, [-0.05, 0.8, 345]],
      [5.8, [0.0, 0.78, 352]],
    ];
    const ch = (i) => spline(t, ks.map((k) => [k[0], k[1][i]]));
    const base = { cx: ch(0), cy: ch(1), s: ch(2) };
    if (t <= 5.8) return base;
    // ride down with the worker (a slight lag, so the body leads the frame downward)
    const tr = {
      cx: lerp(0.0, 0.42, eIO(prog(t, 5.8, 7.6))),
      cy: -drop(t - 0.1) + 0.92,
      s: lerp(352, 305, eIO(prog(t, 5.8, 10.8))),
    };
    const wIn = eIO(prog(t, 5.8, 6.7));
    let cam = { cx: lerp(base.cx, tr.cx, wIn), cy: lerp(base.cy, tr.cy, wIn), s: lerp(base.s, tr.s, wIn) };
    // weight at the catch: the frame overshoots down and springs back
    const c = t - CUE.taut;
    if (c > 0) {
      cam.cy -= 0.2 * Math.sin(Math.min(Math.PI, (c * Math.PI) / 0.32)) * Math.exp(-c * 2.5);
      if (c < 0.6) cam.cy += 0.035 * Math.exp(-c * 6) * Math.sin(c * 70);
    }
    // then settle on the worker with both measures readable
    const FIN = { cx: 1.15, cy: -1.85, s: 225 };
    const u = eIO3(prog(t, 10.85, 12.0));
    const v = prog(t, 12.0, CUE.freeze);
    return { cx: lerp(cam.cx, FIN.cx, u), cy: lerp(cam.cy, FIN.cy, u), s: lerp(cam.s, FIN.s, u) + 4 * v };
  }
  // fall speed (m/s), for the air streaks
  function speed(t) {
    return (drop(t + 0.01) - drop(t - 0.01)) / 0.02;
  }

  // ---------- drawing helpers ----------
  let ctx, cam;
  const SX = (x) => W / 2 + (x - cam.cx) * cam.s;
  const SY = (y) => H / 2 - (y - cam.cy) * cam.s;
  const S = (p) => [SX(p[0]), SY(p[1])];
  function line(a, b, col, w, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(...S(a));
    ctx.lineTo(...S(b));
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function poly(pts, col, w, alpha = 1, close = false) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(...S(p)) : ctx.moveTo(...S(p))));
    if (close) ctx.closePath();
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // partial line for the draw-on reveal
  function lineP(a, b, u, col, w, alpha = 1) {
    if (u <= 0) return;
    line(a, [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], col, w, alpha);
  }
  function capsulePath(a, b, ra, rb) {
    const A = S(a),
      B = S(b),
      s = cam.s;
    const ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
    ctx.moveTo(
      A[0] + Math.cos(ang + Math.PI / 2) * ra * s,
      A[1] + Math.sin(ang + Math.PI / 2) * ra * s,
    );
    ctx.arc(A[0], A[1], ra * s, ang + Math.PI / 2, ang + Math.PI * 1.5);
    ctx.arc(B[0], B[1], rb * s, ang - Math.PI / 2, ang + Math.PI / 2);
    ctx.closePath();
  }
  // draw a group of shapes as one silhouette: outline of the union, black inside
  function group(shapes, col, w, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    shapes.forEach((f) => f());
    ctx.strokeStyle = col;
    ctx.lineWidth = w * 2;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    shapes.forEach((f) => f());
    ctx.fillStyle = "#000";
    ctx.fill("nonzero");
    ctx.restore();
  }
  function polyPath(pts) {
    pts.forEach((p, i) => {
      const q = S(p);
      i ? ctx.lineTo(...q) : ctx.moveTo(...q);
    });
    ctx.closePath();
  }
  function circlePath(c, r) {
    const q = S(c);
    ctx.moveTo(q[0] + r * cam.s, q[1]);
    ctx.arc(q[0], q[1], r * cam.s, 0, Math.PI * 2);
  }

  // ---------- lanyard ----------
  function quadPts(a, b, sag, n = 40) {
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag];
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      pts.push([
        (1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * mid[0] + u * u * b[0],
        (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * mid[1] + u * u * b[1],
      ]);
    }
    return pts;
  }
  function pathLen(p) {
    let L = 0;
    for (let i = 1; i < p.length; i++)
      L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    return L;
  }
  function pointAt(p, s) {
    for (let i = 1; i < p.length; i++) {
      const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      if (s <= l) {
        const u = s / (l || 1);
        return [
          lerp(p[i - 1][0], p[i][0], u),
          lerp(p[i - 1][1], p[i][1], u),
          Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]),
        ];
      }
      s -= l;
    }
    const a = p[p.length - 2],
      b = p[p.length - 1];
    return [b[0], b[1], Math.atan2(b[1] - a[1], b[0] - a[0])];
  }
  function lanyard(t, R, k) {
    // k: {w, alpha, packAlpha}
    const handEnd = R.armN[2];
    const clipped = t >= CUE.clip;
    const top = clipped ? [RING.x, RING.y - 0.035] : [handEnd[0] + 0.03, handEnd[1] - 0.01];
    const D = R.dring;
    const chord = Math.hypot(top[0] - D[0], top[1] - D[1]);
    const deployed = clamp(chord - LANYARD, 0, DECEL);
    let pts;
    if (chord >= LANYARD) pts = [D, top];
    else {
      // slack: parabola whose length is the lanyard length
      let lo = 0,
        hi = 1.2;
      for (let i = 0; i < 24; i++) {
        const m = (lo + hi) / 2;
        pathLen(quadPts(D, top, m, 24)) < LANYARD ? (lo = m) : (hi = m);
      }
      pts = quadPts(D, top, lo);
    }
    const L = pathLen(pts);
    const packA = 0.1,
      packB = 0.36;
    const col = ICE;
    // rope beyond the pack and the torn-out zigzag
    const z0 = packB,
      z1 = packB + deployed;
    const rest = [];
    for (let s = z1; s <= L + 1e-6; s += Math.min(0.02, L - z1 + 1e-6)) {
      rest.push(pointAt(pts, s));
      if (L - s < 1e-4) break;
    }
    rest.push(pointAt(pts, L));
    poly(
      rest.map((p) => [p[0], p[1]]),
      col,
      2.6 * k.w,
      k.rope,
    );
    poly(
      [pointAt(pts, 0), pointAt(pts, packA)].map((p) => [p[0], p[1]]),
      col,
      2.6 * k.w,
      k.rope,
    );
    if (deployed > 0.005) {
      // energy absorber webbing pulled out of the pack
      const zz = [];
      const n = Math.max(2, Math.round(deployed / 0.055));
      for (let i = 0; i <= n; i++) {
        const s = z0 + ((z1 - z0) * i) / n,
          p = pointAt(pts, s);
        const amp = i === 0 || i === n ? 0 : 0.05 * (1 - (0.3 * i) / n) * (i % 2 ? 1 : -1);
        zz.push([
          p[0] + Math.cos(p[2] + Math.PI / 2) * amp,
          p[1] + Math.sin(p[2] + Math.PI / 2) * amp,
        ]);
      }
      poly(zz, col, 2.2 * k.w, k.pack);
    }
    // the folded pack: a small pouch with fold lines; once torn it opens into two flaps
    const pa = pointAt(pts, packA),
      pb = pointAt(pts, packB);
    const ang = Math.atan2(pb[1] - pa[1], pb[0] - pa[0]);
    const nx = Math.cos(ang + Math.PI / 2),
      ny = Math.sin(ang + Math.PI / 2),
      hw = 0.055;
    const open = clamp(deployed / 0.12);
    const corner = (p, s) => [p[0] + nx * hw * s, p[1] + ny * hw * s];
    ctx.save();
    ctx.beginPath();
    polyPath([
      corner(pa, 1),
      corner(pb, 1 + open * 0.6),
      corner(pb, -1 - open * 0.6),
      corner(pa, -1),
    ]);
    ctx.fillStyle = "#000";
    ctx.globalAlpha = k.pack;
    ctx.fill();
    ctx.restore();
    if (open < 0.02) {
      poly(
        [corner(pa, 1), corner(pb, 1), corner(pb, -1), corner(pa, -1)],
        col,
        2.2 * k.w,
        k.pack,
        true,
      );
      for (let i = 1; i <= 3; i++) {
        const q = pointAt(pts, packA + ((packB - packA) * i) / 4);
        line(corner(q, 0.75), corner(q, -0.75), col, 1.3 * k.w, k.pack * 0.8);
      }
    } else {
      poly(
        [corner(pb, 1 + open * 0.6), corner(pa, 1), corner(pa, -1), corner(pb, -1 - open * 0.6)],
        col,
        2.2 * k.w,
        k.pack,
      );
    }
    // snap hook at the top end
    const tp = S(top);
    ctx.save();
    ctx.globalAlpha = k.rope;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2 * k.w;
    ctx.beginPath();
    ctx.ellipse(tp[0], tp[1] + 0.03 * cam.s, 0.022 * cam.s, 0.04 * cam.s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return { top, D, deployed, pts };
  }

  // ---------- figure drawing ----------
  function figure(t, R, k) {
    const P = R.P;
    const crossed = prog(t, CUE.floorCross, CUE.floorCross + 0.12);
    const lineCol = crossed > 0 ? mix(WHITE, AMBER, crossed) : WHITE;
    const w = 2.4 * k.w;
    const cap = (a, b, ra, rb) => () => capsulePath(a, b, ra, rb);
    const boot = (leg, h, kk) => () => polyPath(bootPts(leg[2], h - kk));
    // far limbs
    group(
      [
        cap(R.armF[0], R.armF[1], 0.052, 0.045),
        cap(R.armF[1], R.armF[2], 0.044, 0.036),
        () => circlePath(R.armF[2], 0.045),
        cap(R.legF[0], R.legF[1], 0.082, 0.062),
        cap(R.legF[1], R.legF[2], 0.06, 0.047),
        boot(R.legF, P.hF, P.kF),
      ],
      lineCol,
      w * 0.8,
      0.62 * k.a,
    );
    // torso, head, near leg
    const r = R.r * D2R;
    const off = (p, s, q) => [p[0] + R.fw[0] * s + R.up[0] * q, p[1] + R.fw[1] * s + R.up[1] * q];
    const torso = () =>
      polyPath([
        off(R.pel, -0.125, -0.06),
        off(R.pel, 0.1, -0.06),
        off(R.pel, 0.115, 0.22),
        off(R.pel, 0.13, 0.42),
        off(R.sh, 0.09, -0.02),
        off(R.sh, 0.03, 0.06),
        off(R.sh, -0.09, 0.05),
        off(R.sh, -0.135, -0.04),
        off(R.pel, -0.14, 0.3),
        off(R.pel, -0.135, 0.06),
      ]);
    group(
      [
        torso,
        cap(R.sh, R.neckTop, 0.052, 0.048),
        () => circlePath(R.head, BODY.head),
        cap(R.legN[0], R.legN[1], 0.085, 0.064),
        cap(R.legN[1], R.legN[2], 0.062, 0.048),
        boot(R.legN, P.hN, P.kN),
      ],
      lineCol,
      w,
      k.a,
    );
    // face hint: nose and ear
    const hu = [Math.sin(R.ha * D2R), Math.cos(R.ha * D2R)],
      hf = [Math.cos(R.ha * D2R), -Math.sin(R.ha * D2R)];
    const hp = (s, q) => [R.head[0] + hf[0] * s + hu[0] * q, R.head[1] + hf[1] * s + hu[1] * q];
    poly([hp(0.108, 0.0), hp(0.128, -0.022), hp(0.104, -0.035)], lineCol, w * 0.7, k.a);
    // harness (ice): shoulder strap, chest strap, waist, leg loop, D-ring
    const hcol = ICE,
      hw = 2.4 * k.w;
    const Dl = R.dring;
    poly(
      [
        Dl,
        off(R.sh, -0.06, 0.035),
        off(R.sh, 0.05, 0.02),
        off(R.pel, 0.115, 0.36),
        off(R.pel, 0.105, 0.12),
        off(R.pel, 0.06, -0.06),
      ],
      hcol,
      hw,
      k.a,
    );
    poly([off(R.pel, -0.13, 0.36), off(R.pel, 0.125, 0.36)], hcol, hw, k.a);
    poly([Dl, off(R.pel, -0.13, 0.1), off(R.pel, -0.05, -0.08)], hcol, hw, k.a);
    // leg loop around the near thigh
    const th = R.legN,
      tu = 0.3,
      tp = [lerp(th[0][0], th[1][0], tu), lerp(th[0][1], th[1][1], tu)];
    const ta = Math.atan2(th[1][1] - th[0][1], th[1][0] - th[0][0]);
    const tn = [Math.cos(ta + Math.PI / 2), Math.sin(ta + Math.PI / 2)],
      tt = [Math.cos(ta), Math.sin(ta)];
    poly(
      [
        [tp[0] + tn[0] * 0.08 - tt[0] * 0.03, tp[1] + tn[1] * 0.08 - tt[1] * 0.03],
        [tp[0] - tn[0] * 0.08 + tt[0] * 0.03, tp[1] - tn[1] * 0.08 + tt[1] * 0.03],
      ],
      hcol,
      hw,
      k.a,
    );
    poly(
      [
        off(R.pel, 0.06, -0.06),
        [tp[0] - tn[0] * 0.08 + tt[0] * 0.03, tp[1] - tn[1] * 0.08 + tt[1] * 0.03],
      ],
      hcol,
      hw,
      k.a,
    );
    const dq = S(Dl);
    ctx.save();
    ctx.globalAlpha = k.a;
    ctx.strokeStyle = hcol;
    ctx.lineWidth = hw;
    ctx.beginPath();
    ctx.arc(dq[0], dq[1], 0.028 * cam.s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    // near arm in front of the body
    group(
      [
        cap(R.armN[0], R.armN[1], 0.055, 0.047),
        cap(R.armN[1], R.armN[2], 0.046, 0.038),
        () => circlePath(R.armN[2], 0.048),
      ],
      lineCol,
      w,
      k.a,
    );
    // hard hat: dome, brim with a front peak, ridge
    const hat = [];
    for (let i = 0; i <= 16; i++) {
      const a = (Math.PI * i) / 16;
      hat.push(hp(Math.cos(a) * 0.128 - 0.004, 0.035 + Math.sin(a) * 0.118));
    }
    const brim = [
      hp(-0.15, 0.03),
      hp(-0.15, 0.045),
      hp(0.124, 0.045),
      hp(0.205, 0.028),
      hp(0.2, 0.014),
      hp(0.124, 0.024),
      hp(-0.14, 0.018),
    ];
    group([() => polyPath(hat), () => polyPath(brim)], lineCol, w, k.a);
    poly([hp(-0.02, 0.153), hp(0.035, 0.153)], lineCol, w * 0.8, k.a);
    poly([hp(-0.105, 0.075), hp(0.11, 0.075)], lineCol, w * 0.55, k.a * 0.7);
  }
  function mix(a, b, u) {
    const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)),
      pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
    return "rgb(" + pa.map((v, i) => Math.round(lerp(v, pb[i], u))).join(",") + ")";
  }

  // ---------- scenery ----------
  function scenery(t, k) {
    const rv = eOut3(prog(t, CUE.s2, CUE.s2 + 0.7));
    const w = 2.0 * k.w,
      a = k.a;
    // deck top, slab underside and section hatch
    lineP([0, 0], [-8, 0], rv, WHITE, w, a);
    lineP([-0.24, -0.24], [-8, -0.24], rv, WHITE, w * 0.7, a * 0.6);
    // wall section, edge down to the floor
    lineP([0, 0], [0, -DROP], eOut3(prog(t, CUE.s2 + 0.1, CUE.s2 + 0.8)), WHITE, w, a);
    lineP(
      [-0.24, -0.24],
      [-0.24, -DROP],
      eOut3(prog(t, CUE.s2 + 0.1, CUE.s2 + 0.8)),
      WHITE,
      w * 0.7,
      a * 0.6,
    );
    const ha = prog(t, CUE.s2 + 0.3, CUE.s2 + 1.0) * a * 0.32;
    if (ha > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(SX(-8), SY(0), SX(0) - SX(-8), SY(-0.24) - SY(0));
      ctx.rect(SX(-0.24), SY(-0.24), SX(0) - SX(-0.24), SY(-DROP) - SY(-0.24));
      ctx.clip();
      for (let x = -8; x < 0.5; x += 0.11) line([x, 0.0], [x + 3.2, -3.2], WHITE, 1.1 * k.w, ha);
      ctx.restore();
    }
    // post with its arm and ring (shoulder height)
    const pr = eOut3(prog(t, CUE.s2 + 0.05, CUE.s2 + 0.45));
    lineP([POST_X - 0.03, 0], [POST_X - 0.03, POST_TOP], pr, WHITE, w, a);
    lineP([POST_X + 0.03, 0], [POST_X + 0.03, POST_TOP - 0.06], pr, WHITE, w, a);
    lineP([POST_X - 0.12, 0], [POST_X + 0.12, 0], pr, WHITE, w, a);
    lineP([POST_X - 0.03, POST_TOP], [RING.x + 0.03, POST_TOP], pr, WHITE, w, a);
    lineP([POST_X + 0.03, POST_TOP - 0.06], [RING.x + 0.03, POST_TOP - 0.06], pr, WHITE, w, a);
    if (pr > 0.95) {
      const q = S([RING.x, RING.y - 0.005]);
      const lit = clamp(1 - Math.abs(t - CUE.clip) / 0.5);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = lit > 0 ? mix(WHITE, ICE, lit) : WHITE;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.arc(q[0], q[1] + 0.0, 0.04 * cam.s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  function floorLine(t, k) {
    const rv = eOut3(prog(t, CUE.s2 + 0.15, CUE.s2 + 0.9));
    const crossed = prog(t, CUE.floorCross, CUE.floorCross + 0.12);
    lineP([-8, -DROP], [8, -DROP], rv, WHITE, 2.0 * k.w, k.a);
    // ground sign: short diagonal ticks under the floor line outside the building
    for (let x = 0.15; x < 8; x += 0.28) {
      const u = prog(rv, x / 9, x / 9 + 0.1);
      lineP([x, -DROP], [x - 0.12, -DROP - 0.12], u, WHITE, 1.2 * k.w, k.a * 0.45);
    }
    return crossed;
  }

  // ---------- text ----------
  function text(str, x, y, size, col, alpha, opts = {}) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = col;
    ctx.font = `${opts.weight || 500} ${size}px ${FONT}`;
    ctx.letterSpacing = (opts.track || 0) + "px";
    ctx.textAlign = opts.align || "left";
    ctx.textBaseline = opts.base || "middle";
    if (opts.glow) {
      ctx.shadowColor = opts.glowCol || col;
      ctx.shadowBlur = opts.glow;
    }
    ctx.fillText(str, x, y);
    ctx.restore();
  }
  function check(x, y, size, u, col, alpha) {
    if (u <= 0) return;
    const pts = [
      [x, y],
      [x + size * 0.36, y + size * 0.36],
      [x + size, y - size * 0.5],
    ];
    const l1 = Math.hypot(size * 0.36, size * 0.36),
      l2 = Math.hypot(size * 0.64, size * 0.86),
      tot = (l1 + l2) * u;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = col;
    ctx.lineWidth = 6.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(...pts[0]);
    if (tot <= l1) ctx.lineTo(x + (size * 0.36 * tot) / l1, y + (size * 0.36 * tot) / l1);
    else {
      ctx.lineTo(...pts[1]);
      const v = (tot - l1) / l2;
      ctx.lineTo(pts[1][0] + size * 0.64 * v, pts[1][1] - size * 0.86 * v);
    }
    ctx.stroke();
    ctx.restore();
  }

  // ---------- measures ----------
  function measure(t, x, to, t0, t1, col, k) {
    if (t < t0) return 0;
    const u = eIO3(prog(t, t0, t1));
    const y1 = -to * u;
    line([x, 0], [x, y1], col, 3.0 * k.w, k.a);
    line([x - 0.09, 0], [x + 0.09, 0], col, 3.0 * k.w, k.a);
    if (u > 0.999) line([x - 0.09, -to], [x + 0.09, -to], col, 3.0 * k.w, k.a);
    // a short bright head while growing
    if (u < 1) {
      const q = S([x, y1]);
      ctx.save();
      ctx.globalAlpha = k.a;
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(q[0], q[1], 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return u;
  }

  // ---------- scene 1: stand-in from the Lens Studio preview ----------
  let IMG1;
  function scene1(t) {
    const fin = prog(t, 0, 0.35),
      fout = 1 - prog(t, CUE.s1FadeOut, CUE.s1Black);
    const a = fin * fout;
    if (a <= 0 || !IMG1) return;
    const iw = IMG1.width,
      ih = IMG1.height;
    const tilt = eIO3(prog(t, CUE.s1Tilt, CUE.s1Impact + 0.04));
    const sc = keys(
      t,
      [
        [0, 1.52],
        [CUE.s1Tilt, 1.58],
        [CUE.s1Impact + 0.05, 1.5],
        [CUE.s1Black, 1.3],
      ],
      (u) => eOut(u),
    );
    const dw = iw * sc,
      dh = ih * sc;
    const top = lerp(0, H - dh, tilt);
    let sx = 0,
      sy = 0;
    const imp = t - CUE.s1Impact;
    if (imp > 0 && imp < 0.45) {
      const e = Math.exp(-imp * 9);
      sx = Math.sin(imp * 95) * 12 * e;
      sy = Math.cos(imp * 77) * 16 * e;
    }
    ctx.save();
    ctx.globalAlpha = a;
    ctx.drawImage(IMG1, W / 2 - dw / 2 + sx, top + sy, dw, dh);
    // soft black edges so the panel sits on the stage
    const gl = ctx.createLinearGradient(W / 2 - dw / 2, 0, W / 2 - dw / 2 + 60, 0);
    gl.addColorStop(0, "#000");
    gl.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gl;
    ctx.fillRect(W / 2 - dw / 2 + sx - 1, 0, 61, H);
    const gr = ctx.createLinearGradient(W / 2 + dw / 2, 0, W / 2 + dw / 2 - 60, 0);
    gr.addColorStop(0, "#000");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gr;
    ctx.fillRect(W / 2 + dw / 2 + sx - 60, 0, 61, H);
    ctx.restore();
    // corner label (designed) and the stand-in tag
    const la = a * prog(t, 0.25, 0.6);
    ctx.save();
    ctx.globalAlpha = la;
    ctx.fillStyle = ICE;
    ctx.fillRect(72, H - 86, 4, 34);
    ctx.restore();
    text("Recorded in the Lens Studio preview", 92, H - 69, 30, WHITE, la * 0.92, { weight: 500 });
    ctx.save();
    ctx.globalAlpha = la;
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 2;
    ctx.font = `700 24px ${FONT}`;
    ctx.letterSpacing = "1px";
    const tw = ctx.measureText("STAND-IN: app recording to come").width;
    ctx.beginPath();
    ctx.roundRect(72, 54, tw + 36, 46, 23);
    ctx.stroke();
    ctx.restore();
    text("STAND-IN: app recording to come", 90, 78, 24, AMBER, la, { weight: 700, track: 1 });
  }

  // ---------- scene 2 and 3: the drawing ----------
  function drawing(t) {
    const tt = Math.min(t, CUE.freeze); // the freeze holds every pose
    cam = camera(tt);
    const thin = eIO(prog(t, CUE.s3, CUE.thinEnd)); // the drawing thins away (scene 3)
    const k = { w: lerp(1, 0.12, thin), a: 1 - thin };
    const R = body(tt);
    scenery(tt, k);
    // starting mark and datum
    const ma = prog(tt, CUE.mark, CUE.mark + 0.4) * k.a;
    if (ma > 0) {
      const q = S([0, 0]);
      ctx.save();
      ctx.globalAlpha = ma;
      ctx.fillStyle = WHITE;
      ctx.beginPath();
      ctx.arc(q[0], q[1], 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.setLineDash([8, 9]);
      line([0.12, 0], [1.75, 0], WHITE, 1.6 * k.w, ma * 0.75);
      ctx.restore();
    }
    // rope behind the body, then the body, then the floor line over the boots
    const rk = { w: 1, rope: 1, pack: k.a };
    const turning = t >= CUE.turnStart;
    let L = null;
    const ropeOver = tt > 7.7;
    if (!turning && !ropeOver) L = lanyard(tt, R, rk);
    figure(tt, R, k);
    if (!turning && ropeOver) L = lanyard(tt, R, rk);
    // air streaks: fixed in the world, so they rush up past the falling camera
    const sp = speed(tt);
    const sa = clamp(sp / 1.3) * clamp((CUE.slowEnd + 0.4 - tt) / 0.8) * k.a;
    if (sa > 0.01) {
      for (let i = 0; i < 46; i++) {
        const x = 0.9 + hash(i) * 3.4 + (hash(i + 50) > 0.7 ? -4.6 * hash(i + 90) : 0);
        const y = 1.2 - hash(i + 7) * 4.2;
        if (x > -0.3 && x < 0.05) continue;
        line([x, y], [x, y + 0.06 + sp * 0.16], WHITE, 1.4, sa * (0.25 + 0.35 * hash(i + 3)));
      }
    }
    const crossed = floorLine(tt, k);
    if (crossed > 0) {
      // strike marks where the boots pass the floor
      const bx = (R.legN[2][0] + R.legF[2][0]) / 2 + 0.06;
      for (let i = 0; i < 5; i++) {
        const ang = (-160 + i * 35) * D2R,
          r0 = 0.1 + 0.04 * crossed,
          r1 = r0 + 0.13 * crossed;
        line(
          [bx + Math.cos(ang) * r0 * 1.6, -DROP + Math.sin(ang) * r0 * 0.6 + 0.02],
          [bx + Math.cos(ang) * r1 * 1.6, -DROP + Math.sin(ang) * r1 * 0.6 + 0.02],
          AMBER,
          2.6 * k.w,
          k.a * crossed,
        );
      }
    }
    // measures, side by side from the one mark
    const NX = 1.12,
      HX = 1.5;
    const un = measure(tt, NX, NEED, CUE.needGrow, CUE.needHit, AMBER, k);
    const uh = measure(tt, HX, DROP, CUE.haveGrow, CUE.haveHit, ICE, k);
    const lx = SX(1.8);
    const na = prog(tt, CUE.needHit, CUE.needHit + 0.18) * k.a;
    text("You need 3.81 m", lx, SY(-NEED), 54, AMBER, na, { weight: 600 });
    const hb = prog(tt, CUE.haveHit, CUE.haveHit + 0.18) * k.a;
    text("You have 3.00 m", lx, SY(-DROP) - 48, 54, ICE, hb, { weight: 600 });
    // "Clipped in" with a tick, beside the ring
    const ca =
      prog(tt, CUE.clip + 0.02, CUE.clip + 0.12) *
      (1 - prog(tt, CUE.labelOut, CUE.labelOut + 0.28)) *
      k.a;
    if (ca > 0) {
      const q = S([RING.x, RING.y]);
      check(q[0] + 66, q[1] + 6, 46, eOut(prog(tt, CUE.clip, CUE.clip + 0.18)), ICE, ca);
      text("Clipped in", q[0] + 134, q[1] - 2, 60, "#FFFFFF", ca, { weight: 700, glow: 14, glowCol: "rgba(168,236,247,0.55)" });
    }
    return { R, L };
  }

  // rope geometry at the freeze, in screen space (for scene 3)
  let FROZEN = null;
  function frozenRope() {
    if (FROZEN) return FROZEN;
    cam = camera(CUE.freeze);
    const R = body(CUE.freeze);
    const top = [RING.x, RING.y - 0.035];
    FROZEN = { a: S(top), b: S(R.dring) };
    return FROZEN;
  }

  function scene3(t) {
    if (t < CUE.turnStart) return;
    const F = frozenRope();
    const LX0 = 300,
      LX1 = 1620,
      LY = 690;
    const u = eIO3(prog(t, CUE.turnStart, CUE.turnEnd));
    // rotate the rope about its moving centre into the title line
    const c0 = [(F.a[0] + F.b[0]) / 2, (F.a[1] + F.b[1]) / 2],
      c1 = [(LX0 + LX1) / 2, LY];
    const a0 = Math.atan2(F.b[1] - F.a[1], F.b[0] - F.a[0]) - Math.PI,
      a1 = 0; // from anchor-up to left-right
    const l0 = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]),
      l1 = LX1 - LX0;
    const ang = lerp(a0, a1, u),
      len = lerp(l0, l1, u),
      c = [lerp(c0[0], c1[0], u), lerp(c0[1], c1[1], u)];
    const p0 = [c[0] - (Math.cos(ang) * len) / 2, c[1] - (Math.sin(ang) * len) / 2],
      p1 = [c[0] + (Math.cos(ang) * len) / 2, c[1] + (Math.sin(ang) * len) / 2];
    // brightness: ice line, lit by the sweep, flashes on the drop, pulses on the beat
    const sw = prog(t, CUE.sweep, CUE.drop);
    const swE = eIn(sw);
    let pulse = 0;
    if (t >= CUE.drop) {
      const b = (t - CUE.drop) % CUE.beat;
      pulse = Math.exp(-b * 9) * 0.5;
    }
    const flash = t >= CUE.drop ? Math.exp(-(t - CUE.drop) * 3.2) : 0;
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = ICE;
    ctx.lineWidth = 2.6;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(...p0);
    ctx.lineTo(...p1);
    ctx.stroke();
    if (t >= CUE.sweep) {
      const hx = lerp(LX0, LX1, swE);
      // lit trail behind the head: ice to white, with an amber tail
      const g = ctx.createLinearGradient(LX0, 0, hx, 0);
      if (sw < 1) {
        g.addColorStop(0, "rgba(168,236,247,0.75)");
        g.addColorStop(Math.max(0.001, 1 - 220 / Math.max(220, hx - LX0)), "rgba(168,236,247,0.95)");
        g.addColorStop(1, "rgba(255,255,255,1)");
      } else {
        g.addColorStop(0, ICE);
        g.addColorStop(0.5, "#FFFFFF");
        g.addColorStop(1, AMBER);
      }
      ctx.strokeStyle = g;
      ctx.lineWidth = 3.2 + flash * 2 + pulse * 1.5;
      ctx.globalAlpha = 1;
      ctx.shadowColor = ICE;
      ctx.shadowBlur = 14 + flash * 30 + pulse * 18;
      ctx.beginPath();
      ctx.moveTo(LX0, LY);
      ctx.lineTo(hx, LY);
      ctx.stroke();
      ctx.shadowBlur = 0;
      if (sw < 1) {
        // the travelling light
        const rg = ctx.createRadialGradient(hx, LY, 0, hx, LY, 90);
        rg.addColorStop(0, "rgba(255,255,255,0.95)");
        rg.addColorStop(0.12, "rgba(168,236,247,0.55)");
        rg.addColorStop(1, "rgba(168,236,247,0)");
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = rg;
        ctx.fillRect(hx - 90, LY - 90, 180, 180);
        ctx.globalCompositeOperation = "source-over";
      }
    }
    ctx.restore();
    // "Introducing"
    const ia = prog(t, CUE.intro, CUE.intro + 0.45) * (1 - prog(t, CUE.drop - 0.16, CUE.drop));
    text(
      "Introducing",
      W / 2,
      LY - 84 - 14 * (1 - eOut(prog(t, CUE.intro, CUE.intro + 0.6))),
      66,
      WHITE,
      ia,
      { weight: 500, align: "center", track: 7 },
    );
    // the name, on the drop
    if (t >= CUE.drop) {
      const e = t - CUE.drop;
      const sc = 1 + 0.07 * Math.exp(-e * 7) + 0.018 * prog(t, CUE.drop, CUE.end);
      ctx.save();
      ctx.translate(W / 2, LY - 52);
      ctx.scale(sc, sc);
      ctx.font = `700 300px ${FONT}`;
      ctx.letterSpacing = "22px";
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      const tw = ctx.measureText("TETHER").width;
      const g = ctx.createLinearGradient(-tw / 2, 0, tw / 2, 0);
      g.addColorStop(0, ICE);
      g.addColorStop(0.5, "#FFFFFF");
      g.addColorStop(1, AMBER);
      ctx.fillStyle = g;
      ctx.shadowColor = "rgba(168,236,247,0.85)";
      ctx.shadowBlur = 50 * Math.exp(-e * 4) + 6;
      ctx.globalAlpha = clamp(e / 0.05);
      ctx.fillText("TETHER", 11, 0); // half the tracking, so the letters sit centred
      ctx.restore();
    }
  }

  function frame(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    if (t < CUE.s2) scene1(t);
    else {
      drawing(t);
      scene3(t);
    }
  }

  const canvas = document.getElementById("view");
  ctx = canvas.getContext("2d");
  const out = document.createElement("canvas");
  async function init() {
    await Promise.all([
      document.fonts.load(`700 300px ${FONT}`),
      document.fonts.load(`500 54px ${FONT}`),
      document.fonts.load(`600 54px ${FONT}`),
      document.fonts.load(`400 44px ${FONT}`),
    ]);
    IMG1 = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = "../../progress/v13/12-c2-clearance-short-looking-down.jpg";
    });
    API.ready = true;
  }
  const API = (window.FILM = {
    ready: false,
    CUE,
    info: () => ({
      fps: FPS,
      duration: DURATION,
      fontOk: document.fonts.check(`700 100px "DM Sans"`),
    }),
    frame: (t, scale = 1) => {
      frame(t);
      if (scale === 1) return canvas.toDataURL("image/png");
      out.width = Math.round(W * scale);
      out.height = Math.round(H * scale);
      const o = out.getContext("2d");
      o.drawImage(canvas, 0, 0, out.width, out.height);
      return out.toDataURL("image/png");
    },
  });
  const params = new URLSearchParams(location.search);
  const initDone = init();
  // the full film (docs/video/film) draws scenes 1-3 through this
  window.GATE1 = { draw: frame, CUE, ready: initDone };
  initDone.then(() => {
    if (!params.has("render")) frame(+(params.get("t") || 10));
  });
})();
