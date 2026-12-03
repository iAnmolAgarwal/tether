// TETHER demo film, full cut. Scenes 1-3 are the approved gate 1 drawing (../gate1/film.js);
// scenes 4-8 are the app recordings framed for a 16:9 film; scene 9 is the closing type.
// Every time comes from timeline.json (scene starts are the running sum of durations).
(() => {
  "use strict";
  const W = 1920,
    H = 1080;
  const ICE = "#A8ECF7",
    AMBER = "#FFA826",
    WHITE = "#F4F7FA",
    PLATE = "#0B1016";
  const FONT = '"DM Sans", "Avenir Next", "Helvetica Neue", sans-serif';
  const SRC_W = 1594,
    SRC_H = 1834; // Lens Studio preview recording
  const FRAMES = "../render/work/frames";

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const eIO3 = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const eOut = (u) => 1 - (1 - u) * (1 - u);
  const eOut3 = (u) => 1 - Math.pow(1 - u, 3);

  let TL,
    SCENES,
    MAN = {},
    DURATION,
    ctx;
  const canvas = document.getElementById("view");
  ctx = canvas.getContext("2d");

  // ---------- frames ----------
  const cache = new Map();
  function img(src) {
    if (cache.has(src)) return cache.get(src);
    const p = new Promise((res) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => res(null);
      i.src = src;
    });
    cache.set(src, p);
    if (cache.size > 160) cache.delete(cache.keys().next().value);
    return p;
  }
  async function shotFrame(shot, local, which = "") {
    const m = MAN[shot.id + which];
    if (!m) return null;
    // timemap: [[shot time, source time], ...] piecewise linear (freezes and slow-downs); else constant speed
    let src = local * (shot.speed || 1);
    const tm = which ? null : shot.timemap;
    if (tm) {
      src = tm[tm.length - 1][1];
      if (local <= tm[0][0]) src = tm[0][1];
      else for (let j = 1; j < tm.length; j++) if (local <= tm[j][0]) { src = lerp(tm[j - 1][1], tm[j][1], (local - tm[j - 1][0]) / (tm[j][0] - tm[j - 1][0])); break; }
    }
    const i = clamp(Math.floor(src * TL.fps + 1e-6), 0, m.count - 1);
    return img(`${FRAMES}/${shot.id}${which}/f${String(i).padStart(5, "0")}.jpg`);
  }

  // ---------- type ----------
  function text(str, x, y, size, col, alpha, o = {}) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = col;
    ctx.font = `${o.weight || 500} ${size}px ${o.font || FONT}`;
    ctx.letterSpacing = (o.track || 0) + "px";
    ctx.textAlign = o.align || "left";
    ctx.textBaseline = o.base || "alphabetic";
    if (o.glow) {
      ctx.shadowColor = o.glowCol || col;
      ctx.shadowBlur = o.glow;
    }
    ctx.fillText(str, x, y);
    ctx.restore();
  }
  function wrap(str, size, weight, maxW) {
    ctx.save();
    ctx.font = `${weight} ${size}px ${FONT}`;
    const words = str.split(" "),
      lines = [];
    let cur = "";
    for (const w of words) {
      const t = cur ? cur + " " + w : w;
      if (ctx.measureText(t).width > maxW && cur) {
        lines.push(cur);
        cur = w;
      } else cur = t;
    }
    if (cur) lines.push(cur);
    ctx.restore();
    return lines;
  }
  // caption in the black side space, bottom left, with the ice bar used on scene 1's label
  let UNDER = null; // footage rect under the current frame's type
  function plateIfCovered(x, y, w, h, alpha) {
    if (!UNDER || UNDER.dx > x + w || UNDER.dx + UNDER.dw < x) return;
    ctx.save();
    ctx.globalAlpha = alpha * 0.82;
    ctx.fillStyle = PLATE;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill();
    ctx.restore();
  }
  function caption(str, alpha, small, side) {
    if (alpha <= 0) return;
    const side0 = UNDER ? (side === "right" ? W - (UNDER.dx + UNDER.dw) : UNDER.dx) : 480;
    const size = small ? 36 : 48,
      lh = Math.round(size * 1.2),
      maxW = clamp(side0 - 100, 230, 430);
    const lines = wrap(str, size, small ? 500 : 600, maxW);
    const bottom = H - 62;
    const top = bottom - (lines.length - 1) * lh - size * 0.74;
    ctx.save();
    ctx.font = `${small ? 500 : 600} ${size}px ${FONT}`;
    const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
    ctx.restore();
    const right = side === "right";
    const bx = right ? W - 68 : 64, tx = right ? W - 84 : 84;
    plateIfCovered(right ? W - 44 - (tw + 64) : 44, top - 22, tw + 64, bottom - top + 44, alpha);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = ICE;
    ctx.fillRect(bx, top - 2, 4, bottom - top + 10);
    ctx.restore();
    lines.forEach((l, i) =>
      text(l, tx, bottom - (lines.length - 1 - i) * lh, size, WHITE, alpha * (small ? 0.9 : 1), {
        weight: small ? 500 : 600,
        align: right ? "right" : "left",
      }),
    );
  }
  function stepCaption(str, alpha) {
    if (alpha <= 0) return;
    const side0 = UNDER ? UNDER.dx : 480, size = 46, lh = 56;
    const maxW = clamp(side0 - 96, 240, 460);
    const m = str.match(/^(\d+\.)\s*(.*)$/);
    const lines = wrap(m ? m[2] : str, size, 700, maxW);
    let y = 150;
    if (m) { text(m[1], 64, y, size, ICE, alpha, { weight: 700 }); y += lh; }
    lines.forEach((l) => { text(l, 64, y, size, "#FFFFFF", alpha, { weight: 700 }); y += lh; });
  }
  function tag(str, x, y, col, alpha) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.font = `700 26px ${FONT}`;
    ctx.letterSpacing = "1px";
    plateIfCovered(x - 10, y - 10, ctx.measureText(str).width + 60, 68, alpha);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 26px ${FONT}`;
    ctx.letterSpacing = "1px";
    const tw = ctx.measureText(str).width;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, tw + 40, 48, 24);
    ctx.stroke();
    ctx.restore();
    text(str, x + 20, y + 33, 26, col, alpha, { weight: 700, track: 1 });
  }

  // ---------- footage layouts ----------
  const FULL = {
    dx: (W - (H * SRC_W) / SRC_H) / 2,
    dy: 0,
    dw: (H * SRC_W) / SRC_H,
    dh: H,
    sx: 0,
    sy: 0,
    sw: SRC_W,
    sh: SRC_H,
  };
  function pushRect(cy) {
    // fill the width down to y = 940, leaving a strip for the caption
    const sh = (940 / W) * SRC_W;
    return {
      dx: 0,
      dy: 0,
      dw: W,
      dh: 940,
      sx: 0,
      sy: clamp(cy * SRC_H - sh / 2, 0, SRC_H - sh),
      sw: SRC_W,
      sh,
    };
  }
  const mixRect = (a, b, u) =>
    Object.fromEntries(Object.keys(a).map((k) => [k, lerp(a[k], b[k], u)]));
  // A view is [t, zoom, cx, cy]: zoom 1 shows the whole portrait frame at full height; about 2.05 fills
  // the width. (cx, cy) is the point of the recording (0-1) kept at the centre of the screen, within limits.
  function viewRect(zoom, cx, cy, clipX) {
    const k = (zoom * H) / SRC_H, dw = SRC_W * k, dh = SRC_H * k, PAD = 50;
    let dx = W / 2 - cx * dw, dy = H / 2 - cy * dh;
    dx = dw < W ? clamp(dx, 0, W - dw) : clamp(dx, W - dw, 0);
    dy = clamp(dy, H - dh - PAD, PAD);
    const r = { dx, dy, dw, dh, sx: 0, sy: 0, sw: SRC_W, sh: SRC_H };
    if (clipX) { // show only part of the recording: [x0, x1] or [x0, y0, x1, y1]; x is re-centred where it was
      const [x0, y0, x1, y1] = clipX.length === 2 ? [clipX[0], 0, clipX[1], 1] : clipX;
      r.sx = x0 * SRC_W; r.sw = (x1 - x0) * SRC_W; r.sy = y0 * SRC_H; r.sh = (y1 - y0) * SRC_H;
      r.dx = dx + x0 * dw + ((1 - x1) * dw - x0 * dw) / 2; r.dw = (x1 - x0) * dw;
      r.dy = dy + y0 * dh; r.dh = (y1 - y0) * dh;
    }
    return r;
  }
  function rectFor(shot, local) {
    const ks = shot.views || [[0, 1, 0.5, 0.5]];
    const CL = shot.clip || shot.clipX;
    if (local <= ks[0][0]) return viewRect(ks[0][1], ks[0][2], ks[0][3], CL);
    for (let i = 1; i < ks.length; i++) {
      if (local <= ks[i][0]) {
        const u = eIO3((local - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0]));
        const z = Math.exp(lerp(Math.log(ks[i - 1][1]), Math.log(ks[i][1]), u));
        return viewRect(z, lerp(ks[i - 1][2], ks[i][2], u), lerp(ks[i - 1][3], ks[i][3], u), CL);
      }
    }
    const k = ks[ks.length - 1];
    return viewRect(k[1], k[2], k[3], CL);
  }
  function placeholder(r, shot, which) {
    ctx.save();
    ctx.fillStyle = PLATE;
    ctx.fillRect(r.dx, r.dy, r.dw, r.dh);
    ctx.setLineDash([14, 10]);
    ctx.strokeStyle = ICE;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 2;
    ctx.strokeRect(r.dx + 10, r.dy + 10, r.dw - 20, r.dh - 20);
    ctx.restore();
    const cx = r.dx + r.dw / 2;
    let y = r.dy + r.dh * 0.38;
    text("PLACEHOLDER", cx, y, 34, AMBER, 1, { weight: 700, align: "center", track: 2 });
    y += 56;
    for (const l of wrap(shot.about || shot.id, 28, 500, Math.min(760, r.dw - 80))) {
      text(l, cx, y, 28, WHITE, 0.9, { align: "center" });
      y += 38;
    }
    y += 18;
    text((which ? shot.file2 : shot.file + "  /  " + (shot.clip || "")), cx, y, 22, ICE, 0.85, { align: "center" });
  }
  async function drawShot(shot, local, r, which = "") {
    const im = await shotFrame(shot, local + (which ? 0 : 0), which);
    if (!im) {
      placeholder(r, shot, which);
      return false;
    }
    ctx.drawImage(im, r.sx, r.sy, r.sw, r.sh, r.dx, r.dy, r.dw, r.dh);
    return true;
  }

  // ---------- scenes ----------
  function sceneAt(t) {
    for (const s of SCENES) if (t < s.start + s.dur) return s;
    return SCENES[SCENES.length - 1];
  }
  function shotAt(s, local) {
    let a = 0;
    for (const sh of s.shots || []) {
      if (local < a + sh.dur) return [sh, local - a];
      a += sh.dur;
    }
    const last = s.shots[s.shots.length - 1];
    return [last, local - (a - last.dur)];
  }

  async function sceneOne(s, local) {
    const shot = s.shots[0];
    if (!MAN[shot.id]) {
      window.GATE1.draw(local);
      return;
    } // approved stand-in until the real take exists
    const CONTACT = window.GATE1.CUE.s1Impact;
    const a =
      prog(local, 0, 0.3) * (1 - prog(local, window.GATE1.CUE.s1FadeOut, window.GATE1.CUE.s1Black));
    // weight on contact: a short push-in and a shake of the whole picture
    const c = local - CONTACT;
    const push = c > 0 ? 1 + 0.07 * eOut3(clamp(c / 0.25)) : 1;
    let sx = 0,
      sy = 0;
    if (c > 0 && c < 0.45) {
      const e = Math.exp(-c * 9);
      sx = Math.sin(c * 95) * 12 * e;
      sy = Math.cos(c * 77) * 16 * e;
    }
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(W / 2 + sx, H / 2 + sy);
    ctx.scale(push, push);
    ctx.translate(-W / 2, -H / 2);
    const r1 = rectFor(shot, local);
    await drawShot(shot, local, r1);
    ctx.restore();
    UNDER = r1;
    const la = a * prog(local, 0.25, 0.6);
    ctx.save();
    ctx.globalAlpha = la;
    ctx.fillStyle = ICE;
    ctx.fillRect(72, H - 160, 4, 112);
    ctx.restore();
    text("Simulated practice rooftop.", 92, H - 132, 28, WHITE, la * 0.95, { weight: 600 });
    text("Recorded in the", 92, H - 94, 28, WHITE, la * 0.92, { weight: 500 });
    text("Lens Studio preview", 92, H - 56, 28, WHITE, la * 0.92, { weight: 500 });
    if (shot.spectator) tag("Seen from outside", 64, 54, ICE, la);
  }

  const MONO = 'Menlo, "SF Mono", monospace';
  function monoWrap(str, size, maxW) {
    ctx.save(); ctx.font = `400 ${size}px ${MONO}`;
    const cw = ctx.measureText("0").width; ctx.restore();
    const n = Math.max(20, Math.floor(maxW / cw)), out = [];
    let r = str;
    while (r.length > n) { let k = r.lastIndexOf(" ", n); if (k < n * 0.5) k = n; out.push(r.slice(0, k)); r = "   " + r.slice(k).trimStart(); }
    out.push(r);
    return out;
  }
  // A typeset results card (not a screenshot): the real tail of `npm test` and the scenario run, verbatim.
  // v5: one large plain-English screen. The rows come from timeline.json (results.rows); the test-scenario
  // line is results.leaf: change its "line" and "sub" there, or set "leaf" to null to drop it.
  function proofScene(s, local) {
    const R = s.results, P = R.panel;
    const fo = 1 - prog(local, s.dur - 0.45, s.dur);
    const at = (t) => prog(local, t, t + 0.4) * fo;
    const rows = [...R.rows];
    if (R.leaf) rows.push({ at: R.leaf.at, head: R.leaf.line, sub: R.leaf.sub });
    const HS = 56, LH = 66, SS = 31, GAP = 70;
    const laid = rows.map((row) => {
      const lines = wrap(row.head, HS, 700, 800), subs = wrap(row.sub, SS, 400, 800);
      return { row, lines, subs, h: lines.length * LH + subs.length * 40 + 8 };
    });
    let y = (H - 80 - (laid.reduce((t, r) => t + r.h, 0) + GAP * (laid.length - 1))) / 2 + 62;
    laid.forEach(({ row, lines, subs, h }) => {
      const a = at(row.at), yy = y + 14 * (1 - eOut(prog(local, row.at, row.at + 0.6)));
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = ICE; ctx.fillRect(80, yy - HS * 0.8, 6, h - 6); ctx.restore();
      lines.forEach((l, k) => text(l, 112, yy + k * LH, HS, "#FFFFFF", a, { weight: 700 }));
      subs.forEach((l, k) => text(l, 112, yy + (lines.length - 1) * LH + 50 + k * 40, SS, WHITE, a * 0.8, { weight: 400 }));
      y += h + GAP;
    });
    const px = 990, py = 170, pw = 850, ph = 740, pa = at(P.at - 0.4);
    ctx.save(); ctx.globalAlpha = pa; ctx.fillStyle = "#0B1216"; ctx.strokeStyle = "#2C4650"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 22); ctx.fill(); ctx.stroke(); ctx.restore();
    text(P.title, px + 44, py + 70, 36, "#FFFFFF", pa, { weight: 700 });
    text(P.sub, px + 44, py + 114, 28, ICE, pa, { weight: 500 });
    P.runs.forEach(([name, time], i) => {
      const a = at(P.at + i * P.step), ry = py + 192 + i * 80;
      ctx.save(); ctx.globalAlpha = a; ctx.font = `700 26px ${MONO}`; ctx.fillStyle = "#6EE7A0"; ctx.fillText("\u2713", px + 44, ry);
      ctx.font = `400 25px ${MONO}`; ctx.fillStyle = "#E8F6FA"; ctx.fillText(name, px + 84, ry);
      ctx.fillStyle = "#7FA9B8"; ctx.font = `400 20px ${MONO}`; ctx.fillText("completed successfully  " + time, px + 84, ry + 30);
      ctx.restore();
    });
    text(R.note, W / 2, 1040, 30, WHITE, at(R.noteAt) * 0.9, { weight: 500, align: "center" });
  }
  function plainScene(s, local) {
    const R = s.results;
    const fo = 1 - prog(local, s.dur - 0.45, s.dur);
    const at = (t) => prog(local, t, t + 0.4) * fo;
    const rows = [...R.rows];
    if (R.leaf) rows.push({ at: R.leaf.at, head: R.leaf.line, sub: R.leaf.sub });
    const HS = 76, LH = 88, SS = 40, GAP = 64;
    const laid = rows.map((row) => { const lines = wrap(row.head, HS, 700, 1720); return { row, lines, h: lines.length * LH + SS + 14 }; });
    let y = (H - 80 - (laid.reduce((t, r) => t + r.h, 0) + GAP * (laid.length - 1))) / 2 + 78;
    laid.forEach(({ row, lines, h }) => {
      const a = at(row.at), rise = 14 * (1 - eOut(prog(local, row.at, row.at + 0.6)));
      const yy = y + rise;
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = ICE; ctx.fillRect(100, yy - HS * 0.8, 7, h - 6); ctx.restore();
      lines.forEach((l, k) => text(l, 140, yy + k * LH, HS, "#FFFFFF", a, { weight: 700 }));
      text(row.sub, 140, yy + (lines.length - 1) * LH + SS + 12, SS, WHITE, a * 0.8, { weight: 400 });
      y += h + GAP;
    });
    text(R.note, W / 2, 1040, 30, WHITE, at(R.noteAt) * 0.9, { weight: 500, align: "center" });
  }
  function resultsScene(s, local) {
    if (s.results.panel) return proofScene(s, local);
    if (s.results.plain) return plainScene(s, local);
    const R = s.results;
    const fo = 1 - prog(local, s.dur - 0.45, s.dur);
    const at = (t) => prog(local, t, t + 0.35) * fo;
    // title row and the tools, one plain line per real use
    text(R.title, 120, 96, 48, "#FFFFFF", at(R.titleAt), { weight: 700 });
    text(R.sik, W - 120, 96, 34, ICE, at(R.sikAt), { weight: 600, align: "right" });
    let y = 156;
    (R.workflow || []).forEach((ln, i) => {
      const a = at(R.workflowAt + i * 0.15);
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = ICE; ctx.fillRect(120, y - 11, 12, 4); ctx.restore();
      text(ln, 146, y, 30, WHITE, a, { weight: 500 });
      y += 42;
    });
    // what the Lens works out, live: inputs to outputs
    const C = R.compute, ca = at(C.at);
    y += 28;
    text(C.heading, 120, y, 32, WHITE, ca * 0.85, { weight: 600 });
    y += 62;
    const pill = (str, x, yy, col, a) => {
      ctx.save(); ctx.font = `500 28px ${FONT}`; const w = ctx.measureText(str).width + 36;
      ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, yy - 35, w, 52, 26); ctx.stroke(); ctx.restore();
      text(str, x + 18, yy, 28, col === ICE ? ICE : WHITE, a, { weight: 500 });
      return w;
    };
    let x = 120;
    C.inputs.forEach((t) => { x += pill(t, x, y, ICE, ca) + 10; });
    ctx.save(); ctx.globalAlpha = ca; ctx.strokeStyle = WHITE; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x + 6, y - 9); ctx.lineTo(x + 52, y - 9); ctx.moveTo(x + 42, y - 19); ctx.lineTo(x + 52, y - 9); ctx.lineTo(x + 42, y + 1); ctx.stroke(); ctx.restore();
    const ox = x + 70;
    x = ox;
    C.outputs.forEach((t) => {
      ctx.save(); ctx.font = `500 28px ${FONT}`; const w = ctx.measureText(t).width + 36; ctx.restore();
      if (x + w > W - 100) { x = ox; y += 64; }
      x += pill(t, x, y, WHITE, ca) + 10;
    });
    // two columns: unit tests (three telling lines, big) and the scenarios
    const TOP = y + 96, LX = 120, LW = 760, RX = 980, RW = 820;
    const la = at(R.leftAt);
    let yl = TOP;
    wrap(R.left.heading, 30, 600, LW).forEach((l) => { text(l, LX, yl, 30, "#FFFFFF", la, { weight: 600 }); yl += 40; });
    text(R.left.sub, LX, yl + 6, 26, WHITE, la * 0.75, { weight: 400 });
    yl += 76;
    R.left.lines.forEach((ln) => { text(ln, LX, yl, 46, ICE, la, { weight: 500, font: MONO }); yl += 62; });
    const ra = at(R.rightAt);
    let yr = TOP;
    text(R.right.heading, RX, yr, 30, "#FFFFFF", ra, { weight: 600 });
    yr += 40;
    text(R.right.sub, RX, yr + 6, 24, WHITE, ra * 0.75, { weight: 400 });
    yr += 66;
    R.right.rows.forEach((name) => {
      text(name, RX, yr, 30, WHITE, ra, { weight: 500 });
      ctx.save(); ctx.globalAlpha = ra; ctx.strokeStyle = ICE; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.lineJoin = "round";
      const x0 = RX + RW - 150, y0 = yr - 11;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + 9, y0 + 9); ctx.lineTo(x0 + 26, y0 - 13); ctx.stroke(); ctx.restore();
      text("passed", RX + RW - 114, yr, 28, ICE, ra, { weight: 600 });
      yr += 47;
    });
    text(R.note, W / 2, 1050, 30, WHITE, at(R.noteAt) * 0.9, { weight: 500, align: "center" });
  }

  async function appScene(s, local) {
    if (s.results) return resultsScene(s, local);
    const [shot, sl] = shotAt(s, local);
    if (shot.layout === "pair") return pairScene(s, local, shot, sl);
    const r = rectFor(shot, sl);
    await drawShot(shot, sl, r);
    UNDER = r;
    // a short fade from black at the very start of a scene that follows type (scene 4 after the name: hard cut)
    for (const c of s.captions || []) {
      const a = prog(local, c.at, c.at + 0.35) * (1 - prog(local, c.to, c.to + 0.35));
      caption(c.text, a, c.small, c.side);
    }
    for (const st of s.steps || []) stepCaption(st.text, prog(local, st.at, st.at + 0.3) * (1 - prog(local, st.to - 0.3, st.to)));
    if (shot.spectator) tag("Seen from outside", 64, 54, ICE, prog(sl, 0, 0.2));
  }

  async function pairScene(s, local, shot, sl) {
    const ph = 640,
      pw = (ph * SRC_W) / SRC_H,
      gap = 44;
    const x0 = (W - 2 * pw - gap) / 2,
      y0 = 84;
    const rA = { dx: x0, dy: y0, dw: pw, dh: ph, sx: 0, sy: 0, sw: SRC_W, sh: SRC_H };
    const rB = { ...rA, dx: x0 + pw + gap };
    await drawShot(shot, sl, rA);
    await drawShot(shot, sl, rB, "-b");
    tag("Seen from outside", rB.dx, y0 - 66, ICE, 1);
    // three lines arrive one at a time and stay
    let y = 820;
    for (const ln of s.lines || []) {
      const a = prog(local, ln.at, ln.at + 0.45);
      const rise = 12 * (1 - eOut(prog(local, ln.at, ln.at + 0.6)));
      text(ln.text, W / 2, y + rise, 40, WHITE, a, { weight: 500, align: "center" });
      y += 70;
    }
    // fade to black into the close
    const out = prog(local, s.dur - 0.45, s.dur);
    if (out > 0) {
      ctx.save();
      ctx.globalAlpha = out;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  function closeScene(s, local) {
    // VO (scene start + 0.3): "See" +0.40, "before" +1.12, "Tether." +2.50 (words.json)
    const t1 = 0.4,
      t2 = 1.12,
      tN = 2.5,
      tD = 3.3;
    const outA = 1 - prog(local, tN - 0.35, tN - 0.05);
    const a1 = prog(local, t1, t1 + 0.35) * outA,
      a2 = prog(local, t2, t2 + 0.35) * outA;
    text("See your fall", W / 2, 500 - 8 * (1 - eOut(prog(local, t1, t1 + 0.6))), 76, WHITE, a1, {
      weight: 500,
      align: "center",
    });
    text(
      "before you take it.",
      W / 2,
      600 - 8 * (1 - eOut(prog(local, t2, t2 + 0.6))),
      76,
      WHITE,
      a2,
      { weight: 500, align: "center" },
    );
    const end = 1 - prog(local, s.dur - 0.9, s.dur - 0.1);
    if (local >= tN) {
      const e = local - tN;
      const a = clamp(e / 0.4) * end;
      ctx.save();
      ctx.translate(W / 2, 600);
      const sc = 1 + 0.03 * (1 - eOut3(clamp(e / 1.2)));
      ctx.scale(sc, sc);
      ctx.font = `700 230px ${FONT}`;
      ctx.letterSpacing = "18px";
      ctx.textAlign = "center";
      const tw = ctx.measureText("TETHER").width;
      const g = ctx.createLinearGradient(-tw / 2, 0, tw / 2, 0);
      g.addColorStop(0, ICE);
      g.addColorStop(0.5, "#FFFFFF");
      g.addColorStop(1, AMBER);
      ctx.fillStyle = g;
      ctx.globalAlpha = a;
      ctx.fillText("TETHER", 9, 0);
      ctx.restore();
      // one small steady line under it
      const lw = 260 * eOut3(clamp((e - 0.2) / 0.8));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = ICE;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(W / 2 - lw / 2, 668);
      ctx.lineTo(W / 2 + lw / 2, 668);
      ctx.stroke();
      ctx.restore();
    }
    text(
      "Planning aid. Not a certified safety device.",
      W / 2,
      960,
      32,
      WHITE,
      prog(local, tD, tD + 0.5) * 0.78 * end,
      { weight: 400, align: "center" },
    );
  }

  async function frame(t) {
    UNDER = null;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    const s = sceneAt(t),
      local = t - s.start;
    if (s.id === "s1") return sceneOne(s, local);
    if (s.id === "s2" || s.id === "s3") return window.GATE1.draw(t - SCENES[0].dur + 4); // approved timing
    if (s.id === "s9") return closeScene(s, local);
    return appScene(s, local);
  }

  async function init() {
    await window.GATE1.ready;
    TL = await (await fetch("timeline.json", { cache: "no-store" })).json();
    MAN = await fetch(`${FRAMES}/manifest.json`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));
    let a = 0;
    SCENES = TL.scenes.map((s) => {
      const o = { ...s, start: a };
      a += s.dur;
      return o;
    });
    DURATION = a;
    await Promise.all([
      document.fonts.load(`700 230px ${FONT}`),
      document.fonts.load(`500 40px ${FONT}`),
      document.fonts.load(`700 26px ${FONT}`),
      document.fonts.load(`600 46px ${FONT}`),
      document.fonts.load(`400 32px ${FONT}`),
    ]);
    API.ready = true;
  }
  const out = document.createElement("canvas");
  const API = (window.FILM = {
    ready: false,
    info: () => ({
      fps: TL.fps,
      duration: DURATION,
      scenes: SCENES.map((s) => [s.id, s.start]),
      shotsWithFrames: Object.keys(MAN),
    }),
    frame: async (t, scale = 1) => {
      await frame(t);
      if (scale === 1) return canvas.toDataURL("image/png");
      out.width = Math.round(W * scale);
      out.height = Math.round(H * scale);
      out.getContext("2d").drawImage(canvas, 0, 0, out.width, out.height);
      return out.toDataURL("image/png");
    },
  });
  init();
})();
