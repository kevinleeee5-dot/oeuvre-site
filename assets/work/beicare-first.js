/* BeiCare, the opening picture, in space. Four levels turn on one upright axis: a receipt, the AI, you, the stock.
   Everything is made of the grains of the site's own wordmark. From straight above it is a set of circles; the camera
   tips and it stands up. The solid ball is the AI, the open ring is you, a dashed line is a draft, lime is confirmed. */
(() => {
  "use strict";
  const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, seg = (t, a, b) => clamp((t - a) / (b - a));
  const soft = t => t * t * (3 - 2 * t), ease = t => t * t * t * (t * (6 * t - 15) + 10), out = t => 1 - Math.pow(1 - t, 3), rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  /* one line of the receipt goes through at a time: as the supplier wrote it, as the AI drafts it, as it lands. Made-up data, the same receipt as below */
  const LINES = [["ROSEHIP OIL CP 1L", "1,000 ml Rosehip", "+1,000 ml", "48.00"], ["OLIBANUM EO 50ML", "50 ml Olibanum", "+50 ml", "62.00"], ["AMBER PUMP PK100", "100 Amber Pump", "+100", "39.00"]];
  /* who acts is written in the picture, what they do beside it */
  const ROWS = [["", "Supplier receipt", LINES[0][0]], ["AI ", "Drafts stock entry", LINES[0][1]], ["Human ", "Confirm it"], ["", "Stock updates", LINES[0][2]]];
  const html = () => `<div class="fig"><canvas aria-hidden="true"></canvas><ol aria-label="How one receipt becomes stock">${ROWS.map(r => `<li><b>${r[0] ? `<i class="vh">${r[0]}</i>` : ""}${r[1]}</b>${r[2] ? `<span>${r[2]}</span>` : ""}</li>`).join("")}</ol></div>`;

  /* seconds. A cycle opens from above, sends three lines down, and closes to the view from above. Nothing passes you by itself: that is the pause before YES */
  const OPEN = 3.3, ROUND = 8.4, SHUT = 2, CYCLE = OPEN + ROUND * 3 + SHUT, A0 = .3, B0 = 2.4, YES = 4.9, C0 = 5.15, TILT = 26 * PI / 180, TOP = PI / 2, D = 4.6;
  /* sizes, in radii of the stock */
  const LV = [0, .32, .595, 1], PW = .46, PH = .5, DISC = .155, RING = .4, THRU = .3, HALO = [.27, .52], BAND = [[.05, .56], [.6, .7], [.74, .98]], MANY = [300, 80, 220], TIER = [.58, .72, 1.02], TURN = 2.5;
  const third = m => m * PI * 2 / 3;

  /* the grains, once: where each belongs. Field and halo lie in three arms, so that a turn can be seen */
  const GOLD = PI * (3 - Math.sqrt(5)), arm = (r, a) => .5 + .5 * Math.cos(3 * (a + r * 2.3)), STOCK = n => Array.from({ length: n }, (_, i) => { const r = Math.sqrt((i + .5) / n), a = i * GOLD; return { r, a, s: rnd(i + .3), w: mix(.3, 1.25, Math.pow(arm(r, a), 1.6)) }; });
  const FIELD = [STOCK(1300), STOCK(480)], HALOS = Array.from({ length: 330 }, (_, i) => { const r = mix(HALO[0], HALO[1], Math.pow(rnd(i + .2), .8)), a = rnd(i + .7) * PI * 2; return { r, a, s: rnd(i + .4), y: (rnd(i + .9) - .5) * .05, w: mix(.25, 1.2, arm(r * 2, a)) }; });
  const ZR = m => -PH * .3 + m * PH * .4, FLOW = MANY.map((n, m) => Array.from({ length: n }, (_, i) => { const b = BAND[m], x = rnd(i + m * 7 + .5); return { x: -PW * .82 + PW * (x < .78 ? x / .78 * 1.12 : 1.36 + (x - .78) / .22 * .28), z: ZR(m) + (rnd(i + .8) - .5) * .05, a: (i + rnd(i + .45)) / n * PI * 2, r: Math.sqrt(mix(b[0] * b[0], b[1] * b[1], rnd(i + .6))), o: rnd(i + .25), j: rnd(i + .15) - .5, k: rnd(i + .95) - .5 }; }));
  const VEIL = [1150, 480].map(n => Array.from({ length: n }, (_, i) => { const a = rnd(i + .37) * PI * 2; return { a, s: (i + rnd(i + .2)) / n, j: rnd(i + .5) - .5, w: mix(.16, 1.15, Math.pow(.5 + .5 * Math.cos(3 * a), 2.2)) }; }));

  const PZ = m => PH * (-.3 + m * .165);
  let G = null, N = null, root0 = null, V = null; const again = () => { G = N = null; };
  if (document.fonts) { document.fonts.ready.then(again); document.fonts.addEventListener("loadingdone", again); }

  function layout(root, W, H, small, low, g) {
    const li = [...root.querySelectorAll("li")], c1 = root.parentNode.querySelector(".c1"), wide = Math.max(...li.map(e => e.offsetWidth)), lx = W - g - wide, words = Math.max(...[...c1.querySelectorAll(".nb")].map(e => e.offsetLeft + e.offsetWidth));
    const x0 = small ? g : c1.offsetLeft + Math.max(words, Math.min(c1.offsetWidth, W * .4)) + W * .03, x1 = lx - (small ? 16 : W * .02), top = small ? (W > 600 ? 116 : 84) : low ? 54 : H * .085, end = small ? c1.offsetTop - (H < 720 ? 26 : 40) : H - (low ? 14 : 56);
    const R = Math.min((x1 - x0) / 2 * (small ? .96 : .88), (end - top) * .31), cx = small ? x0 + R : (x0 + x1) / 2, st = Math.sin(TILT), ct = Math.cos(TILT), at = (h, z) => { const p = D / (D - z * ct - h * st); return (z * st - h * ct) * p; };
    let a = .5, b = small ? 3.3 : 6; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; (at(-m / 2, 1.04) - at(m / 2, -.64)) * R > end - top ? b = m : a = m; }
    const hi = at(a / 2, -.64) * R, lo = at(-a / 2, 1.04) * R; return { W, H, R, cx, cy: (top + end) / 2 - (hi + lo) / 2, span: a, li, lx, small, font: getComputedStyle(root).fontFamily, field: FIELD[small ? 1 : 0] };
  }

  /* the hand: drag to turn it, let go and it runs on. The pointer alone leans it a little */
  function hand(root) {
    const ac = new AbortController(), o = { signal: ac.signal }; V = { yaw: 0, sheet: 0, vy: 0, tip: 0, lx: 0, ly: 0, x: 0, y: 0, down: null, last: 0, off: () => ac.abort() };
    root.addEventListener("pointerdown", e => { if (e.button) return; V.down = [e.clientX, e.clientY]; V.vy = 0; root.setPointerCapture(e.pointerId); }, o);
    root.addEventListener("pointermove", e => { if (e.pointerType === "mouse") { V.x = e.clientX / innerWidth * 2 - 1; V.y = e.clientY / innerHeight * 2 - 1; } if (!V.down) return; const dx = e.clientX - V.down[0], dy = e.clientY - V.down[1]; V.down = [e.clientX, e.clientY]; V.yaw += dx * .0065; V.sheet += dx * .0065; V.vy = mix(V.vy, dx * .0065 * 60, .5); if (e.pointerType === "mouse") V.tip = clamp(V.tip + dy * .005, -.36, 1.17); }, o);
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) root.addEventListener(n, () => { V.down = null; }, o);
  }

  /* the business in one piece: grains travel between the panels, each stream from one piece of data to another. They lift off a row, cross the space the panels hang in and land; seen from the same eye as the panels, dark in front of one, hidden behind one. A stream is loose: single grains in a few handfuls, each with its own place, length, lean and brightness */
  let WV = null; const STEP = [.46, .62, .62, .82, .82, 1], STEP2 = [.34, .46, .62, .62, .82, 1], frac = v => v - Math.floor(v);
  /* loose: a short stream. Its grains lie wider apart, at any place along it, lean more and differ more in length and brightness, or it reads as one dashed arc */
  /* each stream is its own: how fast its grains travel (px a second, 50 to 125), how wide it is, how far apart and how long its grains are, how much they gather and lean, how heavy the stroke is. The fuller ones are what the business turns on (1 what is prepared to the AI, 3 the AI to you); beside each a thin one runs at another pace. dim: more of its grains are faint */
  const KIND = [{ v: 100, w: 6.4, sp: 12, L: [6, 12], in: .42, lean: .42, lk: 1 }, { v: 74, w: 12, sp: 7.8, L: [6.5, 13], in: .45, lean: .5, lk: 1.3 }, { v: 62, w: 8, sp: 10.8, L: [8, 15], in: .38, lean: .36, lk: 1.02 }, { v: 90, w: 10, sp: 9.6, L: [5, 12], in: .3, lean: .8, lk: 1.26 }, { v: 116, w: 3.6, sp: 15.5, L: [10, 17], in: .2, any: 2.2, lean: .26, lk: .8 }, { v: 125, w: 3, sp: 20, L: [9, 16], in: .16, any: 2.6, lean: .3, lk: .74, dim: 1 }, { v: 56, w: 3.4, sp: 19, L: [4, 11], in: .25, any: 2.4, lean: .7, lk: .74, dim: 1 }, { v: 50, w: 4.2, sp: 13.5, L: [4, 8.5], in: .34, any: 2, lean: .7, lk: .88 }];
  const grainsOf = (m, n, k, loose, K) => Array.from({ length: n }, (_, i) => { const e = m * 61 + i, in1 = rnd(e + .11) < (loose ? Math.min(.3, K.in) : K.in), j = i % k, c = (j + .5 + (rnd(m * 7 + j + .4) - .5) * .5) / k, lean = (rnd(e + .91) + rnd(e + .13) - 1) * (loose ? Math.max(.8, K.lean) : K.lean); return { o: in1 ? c + (rnd(e + .21) + rnd(e + .31) - 1) * .42 / k : loose ? rnd(e + .41) : (i + .5 + (rnd(e + .41) - .5) * (K.any || 1)) / n, r: loose ? mix(.3, 1, rnd(e + .51)) : Math.sqrt(rnd(e + .51)), ch: Math.cos(rnd(e + .61) * PI * 2), sh: Math.sin(rnd(e + .61) * PI * 2), L: mix(K.L[0], K.L[1], rnd(e + .81)), cj: Math.cos(lean), sj: Math.sin(lean), a: (loose || K.dim ? STEP2 : STEP)[Math.floor(rnd(e + .23) * 6)], f: rnd(e + .33) * PI * 2 }; });
  function links(c, t, W, H, list, seen, eye, walls, rings, unit, still) {
    const dp = Math.min(2, devicePixelRatio || 1), cw = Math.round(W * dp), ch = Math.round(H * dp); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } const x = c.getContext("2d"); x.setTransform(dp, 0, 0, dp, 0, 0); x.clearRect(0, 0, W, H); x.lineJoin = "round"; x.lineCap = "butt"; const sc = clamp(W / 1440, .62, 1.7), lw = clamp(W / 1300, .85, 1.6), big = clamp(W * .0027, 3.4, 6.5);
    /* 0 free, 1 in front of a panel, 2 behind one. near: how far a grain that passes behind a panel still is from its edge, 0 to 1 over about 12 px, so that it goes out before the edge and not at it */
    const fade = walls.map(w => 12 / seen(w)[2]); let near = 1;
    const over = q => { let on = 0; near = 1; for (let i = 0; i < walls.length; i++) { const w = walls[i], f = (w[2] - eye[2]) / (q[2] - eye[2]); if (!(f > 0)) continue; const ox = Math.abs(eye[0] + (q[0] - eye[0]) * f - w[0]) - w[4], oy = Math.abs(eye[1] + (q[1] - eye[1]) * f - w[1]) - w[5]; if (ox > 0 || oy > 0) { if (f < .9999) { const d = Math.max(ox, oy) / fade[i]; if (d < near) near = d; } continue; } if (f < .9999) return 2; on = 1; } return on; }, tone = (v, a) => v === 1 ? `rgba(8,12,16,${a})` : `rgba(255,255,255,${a})`;
    if (!WV || WV.n !== list.length || WV.W !== W || WV.H !== H || t < WV.t) WV = { n: list.length, W, H, t: 0, s: [], B: Array.from({ length: 48 }, () => []) };
    const B = WV.B; WV.t = t; for (const b of B) b.length = 0;
    list.forEach((l, m) => { const f = l.v.map(q => q * unit), f2 = l.v2 ? l.v2.map(q => q * unit) : f, P = [l.a, l.a.map((q, i) => q + (l.b[i] - q) * .14 + f[i]), l.b.map((q, i) => q + (l.a[i] - q) * .1 + f2[i]), l.b];
      let s = WV.s[m]; if (!s) { let len = 0, e = l.a; for (let i = 1; i <= 12; i++) { const p = bez(...P, i / 12); len += Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]); e = p; } const K = KIND[m % KIND.length], k = len > 430 * sc ? 3 : 2, loose = len < 250 * sc, n = Math.round(clamp(len / Math.max(sc, .82) / (K.sp * (loose ? Math.min(1, 12 / K.sp) : 1)), loose ? 10 : 7, 110)), C = Math.max(2.2, len / (K.v * sc)); s = WV.s[m] = { C, G: Math.min(C, clamp(len / (105 * sc), 1.4, 3.4)), ph: 0, k, loose, lk: K.lk, g: grainsOf(m, n, k, loose, K), w: (loose ? Math.max(K.w * 1.5, 9) : K.w) * sc, cl: Array.from({ length: k }, (_, j) => (j + .5 + (rnd(m * 7 + j + .4) - .5) * .5) / k) }; }
      s.ph = still ? 9 + rnd(m + .9) : Math.max(0, t - l.wait) / s.C; /* it grows from its row, the long ones faster so that none hangs unfinished in the air, then each runs at its own pace */ const hd = still ? 9 : Math.max(0, t - l.wait) / s.G;
      for (const e of [l.a, l.b]) { if (e.free) continue; const v = over(e); if (v === 2) continue; const p = seen(e), z = big * clamp(p[2], .7, 1.5); x.fillStyle = tone(v, 1); x.fillRect(p[0] - z / 2, p[1] - z / 2, z, z); }
      const [A, Bq, Cq, Dq] = P, at = (u, i) => { const w = 1 - u; return A[i] * w * w * w + 3 * Bq[i] * w * w * u + 3 * Cq[i] * w * u * u + Dq[i] * u * u * u; }, mid = [0, 0, 0], tip = [0, 0, 0], edge = 9 * sc;
      for (const g of s.g) { const ub = frac(g.o + s.ph), born = (hd - ub) * s.G / .7; if (born <= 0) continue; const u = ub + .022 * Math.sin(ub * PI * 4 + g.f) * Math.sin(ub * PI), u1 = u + .012, q0 = at(u, 0), q1 = at(u, 1), q2 = at(u, 2); let t0 = at(u1, 0) - q0, t1 = at(u1, 1) - q1, t2 = at(u1, 2) - q2; const tl = Math.sqrt(t0 * t0 + t1 * t1 + t2 * t2) || 1; t0 /= tl; t1 /= tl; t2 /= tl;
        let n0 = t1, n1 = -t0, n2 = 0; if (Math.abs(t2) > .92) { n0 = t2; n1 = 0; n2 = -t0; } const nl = Math.sqrt(n0 * n0 + n1 * n1 + n2 * n2) || 1; n0 /= nl; n1 /= nl; n2 /= nl; const m0 = t1 * n2 - t2 * n1, m1 = t2 * n0 - t0 * n2, m2 = t0 * n1 - t1 * n0;
        const wd = s.w * g.r * soft(seg(u, 0, .16)) * (1 - (s.loose ? .4 : .55) * soft(seg(u, .55, 1))), o1 = g.ch * wd, o2 = g.sh * wd; mid[0] = q0 + n0 * o1 + m0 * o2; mid[1] = q1 + n1 * o1 + m1 * o2; mid[2] = q2 + n2 * o1 + m2 * o2; const v = over(mid); if (v === 2) continue;
        tip[0] = mid[0] + t0 * 6; tip[1] = mid[1] + t1 * 6; tip[2] = mid[2] + t2 * 6; const hid = near, pm = seen(mid), pt = seen(tip), px = pm[0], py = pm[1], z = pm[2], ex = pt[0] - px, ey = pt[1] - py, el = Math.sqrt(ex * ex + ey * ey), flat = clamp(el / (4.5 * z)), half = g.L * sc / 2 * clamp(z, .82, 1.16) * mix(.4, 1, flat) / (el || 1), dx = (ex * g.cj - ey * g.sj) * half, dy = (ex * g.sj + ey * g.cj) * half; let a = g.a * Math.min(1, born) * soft(seg(u, 0, .07)) * (1 - soft(seg(u, .9, 1))) * clamp(.8 + (z - .9) * .9, .72, 1.15) * mix(.5, 1, flat) * hid;
        for (const o of rings) { const rx = px - o[0], ry = py - o[1], lim = o[2] + edge; if (rx * rx + ry * ry < lim * lim) a *= seg(Math.sqrt(rx * rx + ry * ry) - o[2], 0, edge); } if (v) a *= 1.25; const al = Math.round(Math.min(1, a) * 8); if (al < 1) continue; B[(v ? 24 : 0) + (z * s.lk < .93 ? 0 : z * s.lk < 1.1 ? 8 : 16) + al - 1].push(px - dx, py - dy, px + dx, py + dy); }
      /* where a handful lands: one fine ring, on the face of the panel or round you */
      if (!still) { const cj = s.cl[0], g = frac(cj + s.ph - .95) * s.C / 1.8; if (g < 1 && cj + s.ph >= .95) { const a = (soft(seg(g, 0, .1)) * Math.pow(1 - g, 1.6) * .92).toFixed(3); x.lineWidth = lw * .9; if (l.b.free === 1) { /* nothing is drawn round the AI */ } else if (l.b.free) { const o = rings[l.b.free - 1]; x.strokeStyle = `rgba(255,255,255,${a})`; x.beginPath(); x.arc(o[0], o[1], o[2] * (1.04 + out(g) * .36), 0, PI * 2); x.stroke(); } else { const v = over(l.b); if (v !== 2) { x.strokeStyle = tone(v, a); x.beginPath(); const rr = unit * .019 * out1(g); for (let i = 0; i <= 40; i++) { const h = i / 40 * PI * 2, p = seen([l.b[0] + Math.cos(h) * rr, l.b[1] + Math.sin(h) * rr, l.b[2]]); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } x.stroke(); } } } } });
    /* all grains of one brightness in one stroke */
    B.forEach((b, n) => { if (!b.length) return; x.strokeStyle = tone(n >= 24 ? 1 : 0, ((n & 7) + 1) / 8); x.lineWidth = lw * [.72, 1, 1.5][(n >> 3) % 3]; x.beginPath(); for (let i = 0; i < b.length; i += 4) { x.moveTo(b[i], b[i + 1]); x.lineTo(b[i + 2], b[i + 3]); } x.stroke(); });
  }
  const out1 = g => .25 + .75 * out(g);

  const bez = (a, b, c, d, u) => { const v = 1 - u, p = v * v * v, q = 3 * v * v * u, r = 3 * v * u * u, s = u * u * u; return a.map((k, i) => k * p + b[i] * q + c[i] * r + d[i] * s); };

  /* ---------- From receipt to stock: the same four, stood up and seen from the front. The paper is on top, the AI under it, the person is
     the ring the AI stands in, and the stock is the line at the foot. One ratio (the golden one) sets every radius. The paper lets its lines
     fall into the AI; the AI lets each one fall on to its own draft on the wall of the ring; under the ring is the one key that lets
     anything into the stock. v.p says how far the reading is, v.lime how far the tap ---------- */
  const TAU = PI * 2, PHI = (1 + Math.sqrt(5)) / 2, RAD = PI / 180, LIM = "212,254,117", sc = u => soft(clamp(u));
  const ENT = [["Rosehip", "1,000 ml"], ["Olibanum", "50 ml"], ["Amber Pump", "100"]];
  /* a line is as full as what it carries. a: seconds from the paper to the AI, b: from the AI to its draft, w: how wide, n: how many grains, k: how heavy the stroke, L: how long a grain */
  const WAY = [{ a: 1.5, b: 2.2, w: 12.5, n: 1.5, k: 1.16, L: [5, 9] }, { a: 1.15, b: 1.6, w: 4.4, n: .6, k: .9, L: [6.5, 12] }, { a: 1.8, b: 2.5, w: 8.2, n: .95, k: 1, L: [4.5, 9.5] }];
  const T0 = [.5, 1.8, 3.1], FILL = 2.2, GO = WAY.map((w, i) => T0[i] + w.a + .2), F0 = WAY.map((w, i) => GO[i] + w.b * .85), F1 = F0.map(f => f + FILL), READY = Math.max(...F1), DONE = READY + .7;
  /* brightness steps: on the way, at rest in the stock */
  const MS = [.38, .58, .8, 1], BS = [.2, .34, .54, .82];
  const cub = (P, u) => { const k = 1 - u, a = k * k * k, b = 3 * k * k * u, d = 3 * k * u * u, e = u * u * u; return [P[0][0] * a + P[1][0] * b + P[2][0] * d + P[3][0] * e, P[0][1] * a + P[1][1] * b + P[2][1] * d + P[3][1] * e]; };
  const cubD = (P, u) => { const k = 1 - u, a = k * k, b = 2 * k * u, d = u * u; return [(P[1][0] - P[0][0]) * a + (P[2][0] - P[1][0]) * b + (P[3][0] - P[2][0]) * d, (P[1][1] - P[0][1]) * a + (P[2][1] - P[1][1]) * b + (P[3][1] - P[2][1]) * d]; };
  /* the sizes of the study, for a wide window and for an upright one. Everything is one of these times one scale; words never go under 11.5 px */
  const WIDE = { R: 240, rd: 240 / Math.pow(PHI, 4), kn: 240 / Math.pow(PHI, 4) * Math.sqrt(PHI), r0: 11, air: 10, deep: 92, cap: 30, gap: 7, th: 24, span: 7.5, out: 20, row: 12, title: 15, amt: 22, name: 13, lab: 16, sub: 13, knob: 14, pw: 246, ph: 176, cut: 123, pad: 18, ty: 31, ry: 43, r0y: 48, lh: 21, iw: 25, r2: 10, tot: 19, o: 9, bk: 11, z: 4, sq: 2, m8: 8 };
  const TALL = { R: 140, rd: 25, kn: 29 * Math.sqrt(PHI), r0: 7, air: 7, deep: 72, cap: 24, gap: 5, th: 15, span: 10, out: 13, row: 12, title: 14, amt: 16, name: 11.5, lab: 12, sub: 12, knob: 12, pw: 206, ph: 146, cut: 102, pad: 14, ty: 25, ry: 34, r0y: 38, lh: 18, iw: 21, r2: 8, tot: 16, o: 7, bk: 9, z: 3, sq: 1.6, m8: 6 };

  /* a low window: the same picture with a shorter receipt, or its words would be too small to read */
  const SLIM = Object.assign({}, WIDE, { pw: 184, ph: 88, cut: 88, pad: 11, ty: 22, ry: 31, r0y: 34, lh: 15, iw: 0 });
  function plan(root, W, H, small, low, g) {
    const pin = root.parentNode, cb = pin.querySelector(".cb"), note = pin.querySelector(".note"), x = root.firstChild.getContext("2d"), font = getComputedStyle(root).fontFamily, wide = (s, w, z) => { x.font = `${w} ${z}px ${font}`; return x.measureText(s).width; };
    /* where the words of the page are: the picture keeps clear of them */
    const rg = document.createRange(); rg.selectNodeContents(cb.querySelector(".bt")); const words = cb.offsetLeft + Math.max(rg.getBoundingClientRect().width, ...[...cb.querySelectorAll(".nb")].map(e => e.offsetLeft + e.offsetWidth)), ct = cb.offsetTop, tight = small && H < 720, U = small ? TALL : low ? SLIM : WIDE;
    const at = k => {
      const f = n => Math.max(11.5, n * k), fs = { row: f(U.row), title: f(U.title), amt: f(U.amt), name: f(U.name), lab: f(U.lab), sub: f(U.sub), knob: f(U.knob) }, pk = fs.row / U.row;
      const R = U.R * k, rd = Math.max(U.rd * k, 14), kn = Math.max(U.kn * k, wide("Stock in", 500, fs.knob) / 2 + 7), air = U.air * k, deep = U.deep * k, o = U.o * k, cap = Math.max(U.cap * k, fs.sub + 9), pw = U.pw * pk, ph = (low ? U.cut : U.ph) * pk, half = small ? W / 2 - g : 298 * k;
      const labW = small ? Math.max(wide("AI drafts", 400, fs.sub), wide("the entry", 400, fs.sub)) : low ? Math.max(wide("AI drafts", 500, fs.lab), wide("the entry", 500, fs.lab)) : wide("AI drafts the entry", 500, fs.lab);
      let top, cy, pb, cx = W / 2, lx = 0, ok = true;
      if (small) {
        /* upright: the paper stands over the ring, and only leans into it where the page is short */
        const t0 = W > 600 ? 104 : tight ? 58 : 76, room = ct - (tight ? 10 : 18) - t0, rest = o + ph + R * 2 + air + kn + deep + cap + 5, lap = R - rd - Math.max(30, 50 * k), gap = Math.max(-lap, Math.min(20 * k, room - rest));
        ok = rest + gap <= room + .5; top = t0 + Math.max(0, room - rest - gap) * .4; pb = top + o + ph; cy = pb + gap + R;
      } else {
        const off = low ? R + 14 : 312 * k, xl = words + Math.max(26, 44 * k), xr = W - g; ok = xr - xl >= half + off + labW; cx = clamp(W * .6, xl + half, Math.max(xl + half, xr - off - labW)); lx = cx + off;
        /* from the paper down to the AI; the foot keeps clear of the note in the corner */
        const inn = low ? Math.max(30, 62 * k) : Math.max(R - 106 * k - rd, 30), tall = o + ph + inn + rd + R + air + kn + deep + cap + 5, t0 = low ? 8 : Math.max(44, H * .06), hit = note.offsetWidth && cx + wide("Nothing is in stock until you say so.", 400, fs.sub) / 2 + 16 > note.offsetLeft, b0 = hit ? note.offsetTop - 8 : H - (low ? 6 : 24);
        top = low ? t0 + Math.max(0, b0 - t0 - tall) / 2 : Math.max(t0, H * .5 + 262 * k - kn - air - R - rd - inn - ph - o); ok = ok && top + tall <= b0 + .5; pb = top + o + ph; cy = pb + inn + rd;
      }
      return { ok, k, fs, pk, R, rd, kn, air, deep, o, cap, pw, ph, half, labW, top, cy, pb, cx, lx };
    };
    const k0 = small ? clamp((W - 2 * g) / 372, .6, 1.9) : low ? Math.min(W / 1100, H / 740) : Math.min(W / 1440, H / 900); let n = at(k0); if (!n.ok) { let a = .25, b = k0; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; at(m).ok ? a = m : b = m; } n = at(a); }
    const { k, fs, pk, R, rd, kn, cx, cy, pb, pw, ph, half } = n, ky = cy + R + n.air + kn, ro = R - U.gap * k, th = U.th * k, ri = ro - th, rb = (ro + ri) / 2, span = U.span * RAD, ang = (small ? [218, 180, 142] : [216, 180, 144]).map(v => v * RAD), gr = small ? clamp(.8 * k, .72, 1.5) : Math.max(.85, k), pol = (r, a) => [cx + Math.sin(a) * r, cy - Math.cos(a) * r];
    Object.assign(n, { W, H, small, low, font, ky, ro, ri, rb, th, span, ang, gr, z: U.z * pk, bk: U.bk * k, sq: U.sq * k, capY: ky + n.deep + n.cap, lh: Math.max((small ? 15 : 19) * k, fs.name + 4.5) });
    /* the paper, on whole pixels */
    const snap = v => Math.round(v) + .5, P = n.paper = { l: snap(cx - pw / 2), r: snap(cx + pw / 2), t: snap(pb - ph), b: snap(pb) }, hw = (P.r - P.l) / 2, hh = (P.b - P.t) / 2, fx = px => px * pk / hw - 1, fy = (yb, z) => (yb * pk - .36 * z) / hh - 1, pad = U.pad, it = n.items = [], rule = n.rules = [fy(U.ry, 0)];
    it.push({ s: "Kestrel Supplies", w: 500, z: fs.title, f: [fx(pad), fy(U.ty, fs.title)], t: [-.82, -.68, .07], a: 1 });
    LINES.forEach((l, i) => { const y = fy(U.r0y + U.lh * (i + 1), fs.row); if (U.iw) it.push({ s: "0" + (i + 1), z: fs.row, f: [fx(pad), y], a: .45 }); it.push({ s: l[0], z: fs.row, f: [fx(pad + U.iw), y], t: [-.82, -.3 + .4 * i, .07], row: i, a: 1 }, { s: l[3], z: fs.row, f: [fx(U.pw - pad), y], right: 1, row: i, a: 1 }); });
    if (!low) { const y0 = U.r0y + U.lh * 4, y = fy(y0, fs.row), y2 = fy(y0 + U.r2 + U.tot, fs.row); rule.push(fy(y0 + U.r2, 0)); it.push({ s: "FREIGHT", z: fs.row, f: [fx(pad + U.iw), y], a: .36 }, { s: "8.50", z: fs.row, f: [fx(U.pw - pad), y], right: 1, a: .36 }, { s: "TOTAL", z: fs.row, f: [fx(pad + U.iw), y2], a: .72 }, { s: "157.50", w: 500, z: fs.row, f: [fx(U.pw - pad), y2], right: 1, a: .72 }); }
    n.rx = [fx(pad), fx(U.pw - pad)];
    /* the two legs of each line. In: straight down from the paper into the top of the AI. Out: close together under it, straight down at first, then each one turns to meet its own draft square on */
    const y0 = pb + n.o;
    n.A = [-1, 0, 1].map(i => { const ox = cx + i * pw * .2, e = pol(rd + 1.5 * k, i * 21 * RAD), L = e[1] - y0; return [[ox, y0], [ox, y0 + L * .5], [e[0] + (ox - e[0]) * .12, e[1] - L * .3], e]; });
    n.B = [-1, 0, 1].map((i, m) => { const st = pol(rd + 1.5 * k, PI - i * 24 * RAD), e = pol(rb, ang[m]), L = Math.hypot(e[0] - st[0], e[1] - st[1]), a = PI - i * 6 * RAD, b = ang[m]; return [st, [st[0] + Math.sin(a) * L * .45, st[1] - Math.cos(a) * L * .45], [e[0] - Math.sin(b) * L * .32, e[1] + Math.cos(b) * L * .32], e]; });
    /* what each draft holds: all three outside the ring. The outer two beside their own draft, the middle one in the corner between the ring and the stock line, left of the key */
    n.lab = [0, 2].map(m => { const p = pol(R + Math.max(U.out * k, 11), ang[m]); return [p[0], p[1] + (small ? -3 * k * clamp((k - .7) / .3) : 3 * k)]; }); n.mid = [cx - kn - Math.max((small ? 9 : 13) * k, 8), ky - n.lh - Math.max((small ? 10 : 12) * k, 7)]; /* where the picture is small the middle amount would run into the name beside it: then the outer two stand a little further up the ring, still outside it */ { const left = n.mid[0] - Math.max(wide(ENT[1][1], 500, fs.amt), wide(ENT[1][0], 400, fs.name)), hi = n.mid[1] - fs.amt * .8 - 5 - n.lh; for (let d = 1; d <= 18 && left < n.lab[0][0] + 10 && n.lab[0][1] > hi; d++) n.lab = [0, 2].map(m => { const p = pol(R + Math.max(U.out * k, 11), ang[m] + (m ? -d : d) * RAD); return [p[0], p[1] + (small ? -3 * k * clamp((k - .7) / .3) : 3 * k)]; }); }
    n.lineEnd = small ? cx + half - wide("Human", 500, fs.lab) - 10 * k : n.lx - Math.max(9, 14 * k); n.hx = Math.min(half, n.lineEnd - cx);
    if (small) { const w = n.labW, inside = R * .8 - w > pw * .2 + 22 * k, y = Math.max(cy - R * .4, P.b + n.z + n.o + 9 + fs.sub); n.aiLab = inside && y + fs.sub * 1.3 < cy - rd - 8 ? [cx - R * .8, y, "left"] : [Math.max(g + w, cx - R - 9 * k), cy - fs.sub * .3, "right"]; }
    build(n, U, pol); return n;
  }
  function build(n, U, pol) {
    const { k, gr: g, cx, ky, small, kn, half, deep } = n;
    /* stock at rest under the line: thrown loosely, most of it straight under the key, thinning out sideways and downwards */
    const base = n.grains = [], m8 = U.m8 * k, kr = kn + m8, free = (bx, by, len) => !base.some(o => Math.abs(o.x - bx) < (o.len + len) / 2 + 3 * g && Math.abs(o.y - by) < 5.5 * g);
    for (let j = 0, N = small ? 4600 : 9000; j < N; j++) {
      const dx = (rnd(j * 1.93 + 61) * 2 - 1) * half, e = Math.exp(-Math.pow(dx / (half * .46), 2)), dep = deep * (.3 + .7 * e), v = rnd(j * 2.77 + 67), dy = m8 + v * (dep - m8), len = mix(8, 14, rnd(j * 4.1 + 71)) * (small ? .8 : 1) * k;
      if (rnd(j * 3.31 + 73) > (.14 + .86 * e) * (1 - Math.pow(v, 1.6) * .6)) continue; const bx = cx + dx, by = ky + dy, tilt = (rnd(j * 5.9 + 79) - .5) * mix(.6, .9, 1 - e);
      if (Math.abs(dx) + len / 2 > half || Math.hypot(Math.abs(dx) - Math.min(Math.abs(dx), len / 2), dy) < kr || !free(bx, by, len)) continue;
      base.push({ x: bx, y: by, len, c: Math.cos(tilt), s: Math.sin(tilt), al: Math.min(3, Math.floor(e * 2.1 * (1 - v * .35) + rnd(j * 6.7 + 83) * 2.1)), lime: rnd(j * 7.3 + 89) < .75 * e * e });
    }
    n.base = [0, 1, 2, 3].map(a => new Float32Array(base.filter(b => b.al === a && !b.lime).flatMap(b => [b.x - b.c * b.len / 2, b.y - b.s * b.len / 2, b.x + b.c * b.len / 2, b.y + b.s * b.len / 2])));
    n.baseL = [0, 1, 2, 3].map(a => new Float32Array(base.filter(b => b.al === a && b.lime).flatMap(b => [b.x - b.c * b.len / 2, b.y - b.s * b.len / 2, b.x + b.c * b.len / 2, b.y + b.s * b.len / 2])));
    /* what the tap lets in: a few grains leave the key and settle into the stock under it */
    const set = n.settle = [];
    for (let j = 0; j < 400 && set.length < 13; j++) { const dx = (rnd(j * 1.3 + 211) * 2 - 1) * kn * 1.9, dy = m8 + rnd(j * 2.9 + 223) * (deep * .8 - m8), len = mix(8, 13, rnd(j * 4.7 + 227)) * (small ? .8 : 1) * k, bx = cx + dx, by = ky + dy;
      if (Math.hypot(Math.abs(dx) - Math.min(Math.abs(dx), len / 2), dy) < kr + 2 * k || !free(bx, by, len) || set.some(o => Math.abs(o.x - bx) < (o.len + len) / 2 + 3 * g && Math.abs(o.y - by) < 5.5 * g)) continue;
      const a = clamp(Math.atan2(dx, dy), -1.25, 1.25); set.push({ x: bx, y: by, len, tilt: (rnd(j * 5.1 + 229) - .5) * .6, fx: cx + Math.sin(a) * kn * .8, fy: ky + Math.cos(a) * kn * .8, d: .18 + .5 * set.length / 13 }); }
  }

  /* ---------- the grains have weight. Each one is let go under the paper, falls at a pace of its own, runs into the slower ones before it, is knocked aside and
     finds its way back. It strikes the AI and is taken in at once; a few of the fast ones spring off first; under the AI the same again, down to the wall of its own entry. Nothing is on rails:
     the way of a line only pulls at it. Steps of 1/120 s ---------- */
  const DT = 1 / 120, PULL = 340, READ = 1.6;
  function flow(n, pt, ft, halt, still) {
    const g = n.gr, now = performance.now(); let F = n.flow;
    if (!F) { F = n.flow = { a: [], last: now, rest: 0, due: [0, 0, 0, 0, 0, 0], id: 0, show: 0, was: pt, kick: [0, 0, 0], kv: [0, 0, 0], way: [0, 1].map(lg => WAY.map((w, i) => { const P = (lg ? n.B : n.A)[i]; let L = 0, q = P[0]; for (let j = 1; j <= 16; j++) { const e = cub(P, j / 16); L += Math.hypot(e[0] - q[0], e[1] - q[1]); q = e; } return { P, L, v: L / ((lg ? w.b : w.a) / READ) }; })) };
      /* it was already running (the window was resized), or nothing is to move at all: it starts in full flow */
      if (still || pt > READY) { F.show = 1; for (let j = 0; j < 420; j++) tick(n, F, 99, false); } }
    if (!still) { const dt = Math.min(.05, (now - F.last) / 1000); F.last = now; const back = pt < F.was - 1e-4; F.was = pt; F.show = clamp(F.show + (back || halt ? -dt * (halt ? 1.5 : 5) : dt * 6)); if (pt <= T0[0] && (back || F.show < .02 || pt <= 0)) { F.a.length = 0; F.due.fill(0); }
      F.rest += dt; for (let q = 0; F.rest >= DT && q < 7; q++) { F.rest -= DT; tick(n, F, back ? -1 : ft, halt); } if (F.rest > DT) F.rest = 0; }
    for (const m of F.a) { const sp = Math.hypot(m.x1, m.y1), h = m.L * mix(m.hit ? .7 : .42, 2.1, clamp((sp / n.flow.way[m.lg][m.i].v - .35) / 2.1)) * .5 * g * m.in, q = Math.round(m.al * m.in * 8); if (q < 1) continue; const dx = Math.cos(m.t) * h, dy = Math.sin(m.t) * h; BK[m.wc * 8 + q - 1].push(m.x - dx, m.y - dy, m.x + dx, m.y + dy); }
    return F.show;
  }
  function tick(n, F, ft, halt) {
    const { cx, cy, rd, ri, gr: g, small } = n, a = F.a;
    /* let go: unevenly, a handful and then a gap */
    if (!halt) for (let lg = 0; lg < 2; lg++) for (let i = 0; i < 3; i++) { if (ft < (lg ? GO : T0)[i]) continue; const w = WAY[i], y = F.way[lg][i], c = lg * 3 + i; F.clock = (F.clock || 0) + DT / 6; F.due[c] += DT * w.n * (lg ? 185 : 150) * (small ? .72 : 1) * (1 + .5 * Math.sin(F.clock * (2.1 + i * .7) + c * 1.9) * Math.sin(F.clock * (3.7 - i * .6) + c));
      while (F.due[c] >= 1) { F.due[c]--; const e = ++F.id * 1.7 + c * 311, P = y.P, D = cubD(P, 0), l = Math.hypot(D[0], D[1]) || 1, tx = D[0] / l, ty = D[1] / l, big = Math.pow(rnd(e + .2), 1.5), o = (rnd(e + .1) + rnd(e + .15) - 1) * w.w * g * (lg ? .55 : 1), L = mix(w.L[0] * .62, w.L[1], big) * .86, r = Math.max(1.15, L * .18) * g, x = P[0][0] - ty * o, yy = P[0][1] + tx * o; if (a.some(m => (m.x - x) * (m.x - x) + (m.y - yy) * (m.y - yy) < (m.r + r) * (m.r + r) * .7)) continue;
        /* the pace: most near the middle, a few much slower, a few much faster. Big ones are heavy and keep their way */
        const f = rnd(e + .3), v = y.v * (f < .24 ? mix(.42, .66, f / .24) : f > .8 ? mix(1.6, 2.4, (f - .8) / .2) : mix(.8, 1.25, (f - .2) / .62)), th = Math.atan2(ty, tx);
        a.push({ x, y: yy, x1: tx * v * .45, y1: ty * v * .45, t: th + (rnd(e + .4) - .5) * .9, w: (rnd(e + .5) - .5) * 5, r, m: r * r, L, v, lg, i, u: 0, hit: 0, age: 0, in: 0, bed: (rnd(e + .6) - .5) * 1.1, room: rnd(e + .7) < .16 ? 2.1 : 1, al: MS[Math.min(3, Math.floor(rnd(e + .8) * 2.4 + (f > .82 ? 1.5 : f < .2 ? 0 : .7)))], wc: i * 2 + (big > .55 ? 1 : 0), hop: rnd(e + .9) }); } }
    for (let j = 0; j < a.length; j++) { const m = a[j], w = WAY[m.i], y = F.way[m.lg][m.i], P = y.P; m.age += DT; m.in = Math.min(1, m.age / .14); let ax = 0, ay = 0;
      if (!m.hit) { const q = cub(P, m.u), D = cubD(P, m.u), dl = Math.hypot(D[0], D[1]) || 1, tx = D[0] / dl, ty = D[1] / dl; m.u = clamp(m.u + ((m.x - q[0]) * tx + (m.y - q[1]) * ty) / (dl * 3)); const e = -(m.x - q[0]) * ty + (m.y - q[1]) * tx, half = Math.max(m.lg ? mix(4.4, w.w * 1.25, soft(m.u)) : mix(w.w * 1.1, 6, soft(m.u)), 3.6) * g * m.room, off = e - m.bed * half * .8, out = Math.abs(e) > half ? 3 : 1;
        /* it gathers way as it falls */ const v = m.v * (m.lg ? mix(.62, 1.3, soft(seg(m.u, 0, .75))) : mix(.55, 1.45, m.u)), k = 5.2; ax = (tx * v - m.x1) * k + ty * off * 34 * out; ay = (ty * v - m.y1) * k - tx * off * 34 * out;
        const da = Math.atan2(Math.sin(Math.atan2(m.y1, m.x1) - m.t), Math.cos(Math.atan2(m.y1, m.x1) - m.t)), dh = da > PI / 2 ? da - PI : da < -PI / 2 ? da + PI : da; m.w += (dh * 190 - m.w * 15) * DT; }
      else if (m.hit === 9) { /* taken in: it goes on with the speed it came with */ const dx = (cx - m.x) * (m.lg ? -1 : 1), dy = (cy - m.y) * (m.lg ? -1 : 1), l = Math.hypot(dx, dy) || 1, v = Math.max(Math.hypot(m.x1, m.y1), m.v * 1.5); m.x1 = dx / l * v; m.y1 = dy / l * v; }
      else { const dx = cx - m.x, dy = cy - m.y, l = Math.hypot(dx, dy) || 1, s = (m.lg ? -1 : 1) * PULL * g; ax = dx / l * s - m.x1 * 1.2; ay = dy / l * s - m.y1 * 1.2; if (!m.lg && dy < rd * .55) m.hit = 9; /* it is taken in on top, and does not run round the AI */ if (m.lg) { /* what springs off stays before its own entry */ const c = -Math.sin(n.ang[m.i]), d = Math.cos(n.ang[m.i]), side = dx * d - dy * c, lim = ri * Math.sin(n.span) * .8, o = side - clamp(side, -lim, lim); ax += d * o * 260; ay -= c * o * 260; } m.w *= 1 - DT * 2; }
      m.x1 += ax * DT; m.y1 += ay * DT; m.x += m.x1 * DT; m.y += m.y1 * DT; m.t += m.w * DT; }
    /* they meet: two that touch push each other off, the heavier less, and the one that is struck off its middle turns */
    a.sort((p, q) => p.y - q.y); for (let i = 0; i < a.length; i++) { const p = a[i]; if (p.hit === 9) continue; for (let j = i + 1; j < a.length; j++) { const q = a[j]; if (q.hit === 9) continue; const dy = q.y - p.y; if (dy > 9 * g) break; const dx = q.x - p.x, R = p.r + q.r, d2 = dx * dx + dy * dy; if (d2 >= R * R || d2 < 1e-6) continue; const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ip = 1 / p.m, iq = 1 / q.m, s = ip + iq, lap = (R - d) * .45 / s; p.x -= nx * lap * ip; p.y -= ny * lap * ip; q.x += nx * lap * iq; q.y += ny * lap * iq;
      const rx = q.x1 - p.x1, ry = q.y1 - p.y1, vn = rx * nx + ry * ny; if (vn >= 0) continue; const J = -1.55 * vn / s, vt = -rx * ny + ry * nx; p.x1 -= nx * J * ip; p.y1 -= ny * J * ip; q.x1 += nx * J * iq; q.y1 += ny * J * iq; const spin = clamp(vt / (R * 2.4), -7, 7); p.w += spin * iq / s; q.w += spin * ip / s; } }
    /* the two walls: the round of the AI, and the inner side of the entry */
    let k = 0; for (let j = 0; j < a.length; j++) { const m = a[j], dx = m.x - cx, dy = m.y - cy, l = Math.hypot(dx, dy) || 1, nx = dx / l, ny = dy / l, vr = m.x1 * nx + m.y1 * ny; let gone = m.age > 9;
      if (!m.lg ? l < rd + m.r && vr < 0 : l > ri - m.r && vr > 0) { const hard = Math.min(Math.abs(vr), 105 * g); if (m.lg && !m.hit) F.kv[m.i] += hard * m.m / (g * g) * .012;
        if (m.hit < 1 && m.hop < (m.lg ? .34 : .2) && hard > 60 * g) { m.hit++; const e = mix(.42, .74, rnd(m.hop * 97 + m.hit)), s = (rnd(m.hop * 53 + m.hit) - .5) * hard * (m.lg ? 1.05 : .5); const back = vr < 0 ? 1 : -1; m.x1 += (-vr + back * e * hard) * nx - ny * s; m.y1 += (-vr + back * e * hard) * ny + nx * s; m.w += s / m.r * .5; } else m.hit = 9; }
      if (m.hit === 9 && (!m.lg ? l < rd - m.L * .5 * g : l > ri + m.L * .55 * g)) gone = true; if (!gone) a[k++] = m; } a.length = k;
    for (let i = 0; i < 3; i++) { F.kv[i] += (-F.kick[i] * 520 - F.kv[i] * 26) * DT; F.kick[i] = clamp(F.kick[i] + F.kv[i] * DT, -.6, 2.4); }
  }

  const TW = { F: new Float32Array(1300 * 7), nF: 0 }, BK = Array.from({ length: 48 }, () => []);
  const ink8 = (x, list, n, col, w) => { for (let q = 0; q < n; q++) { const b = list[q]; if (!b.length) continue; x.strokeStyle = col((q % 8 + 1) / 8); if (w) x.lineWidth = w(q >> 3); x.beginPath(); for (let i = 0; i < b.length; i += 4) { x.moveTo(b[i], b[i + 1]); x.lineTo(b[i + 2], b[i + 3]); } x.stroke(); b.length = 0; } };
  const segs = (x, b) => { if (!b.length) return; x.beginPath(); for (let i = 0; i < b.length; i += 4) { x.moveTo(b[i], b[i + 1]); x.lineTo(b[i + 2], b[i + 3]); } x.stroke(); };

  /* the paper. On the way from the first picture it is the same sheet: its corners travel, its lines move to their rows, and the rest of a receipt is written in */
  function sheet(x, n, tw, e, pt, HAIR, LINE, W1, late) {
    const P = n.paper, mx = (P.l + P.r) / 2, my = (P.t + P.b) / 2, hw = (P.r - P.l) / 2, hh = (P.b - P.t) / 2, fin = (fx, fy) => [mx + fx * hw, my + fy * hh], at = tw ? (fx, fy) => { const a = tw.Q(fx * PW, fy * PH), b = fin(fx, fy); return [mix(a[0], b[0], e), mix(a[1], b[1], e)]; } : fin;
    const o = n.o, zz = n.z, own = sc(seg(e, .55, 1)), path = pts => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); };
    /* nothing shows through the photograph */
    if (late > 0) { const a = 1 + (o + 1) / hw * late, b = 1 + (o + 1) / hh * late, b2 = 1 + (o + zz + 1) / hh * late; x.fillStyle = "#000"; path([at(-a, -b), at(a, -b), at(a, b2), at(-a, b2)]); x.fill(); }
    { const E = [at(-1, -1), at(1, -1), at(1, 1)], tooth = mix(.09, zz / hh, e); for (let i = 1; i < 24; i++) E.push(at(1 - i / 12, 1 + (i % 2 ? tooth : 0))); E.push(at(-1, 1)); path(E); const c = Math.round(18 * (1 - e)); x.fillStyle = `rgb(${c},${c},${c})`; x.fill(); x.strokeStyle = W1(.95); x.lineWidth = tw ? mix(tw.LW * 1.2, LINE, e) : LINE; x.stroke(); }
    /* photographed: the corners of the frame close in on it */
    const shot = sc(seg(pt, .05, .5)) * late; if (shot > 0) { const d = o * mix(2.4, 1, shot), b = n.bk * mix(.5, 1, shot); x.strokeStyle = W1(.5 * shot); x.lineWidth = HAIR; x.beginPath(); for (const [cx, cy, sx, sy] of [[P.l - d, P.t - d, 1, 1], [P.r + d, P.t - d, -1, 1], [P.l - d, P.b + zz + d, 1, -1], [P.r + d, P.b + zz + d, -1, -1]]) { x.moveTo(cx + sx * b, cy); x.lineTo(cx, cy); x.lineTo(cx, cy + sy * b); } x.stroke(); }
    const lit = i => mix(.6, 1, clamp((pt - T0[i]) / .4));
    for (const it of n.items) { const a1 = it.a * (it.row === undefined ? 1 : lit(it.row)), z = tw && it.t ? mix(it.t[2] * tw.unit, it.z, e) : it.z, a = !tw ? a1 : it.t ? mix(it.row === undefined ? tw.title : tw.rowA[it.row], a1, e) : a1 * own; if (a <= .01) continue;
      x.fillStyle = W1(a); x.textAlign = it.right ? "right" : "left";
      if (!tw) { x.font = `${it.w || 400} ${z.toFixed(2)}px ${n.font}`; const q = fin(it.f[0], it.f[1]); x.fillText(it.s, q[0], q[1] + .36 * z); continue; }
      const f0 = it.t ? mix(it.t[0], it.f[0], e) : it.f[0], f1 = it.t ? mix(it.t[1], it.f[1], e) : it.f[1], q = at(f0, f1), u = at(f0 + .1, f1), w = at(f0, f1 + .1), ku = 10 / mix(PW * tw.unit, hw, e), kw = 10 / mix(PH * tw.unit, hh, e);
      x.save(); x.transform((u[0] - q[0]) * ku, (u[1] - q[1]) * ku, (w[0] - q[0]) * kw, (w[1] - q[1]) * kw, q[0], q[1]); x.font = `${it.w || (it.t ? Math.round(mix(500, 400, e) / 10) * 10 : 400)} ${z.toFixed(2)}px ${n.font}`; x.fillText(it.s, 0, .36 * z); x.restore(); }
    if (own > 0) { x.strokeStyle = W1(.3 * own); x.lineWidth = HAIR; x.beginPath(); for (const y of n.rules) { const a = at(n.rx[0], y), b = at(n.rx[1], y); if (!tw) a[1] = b[1] = Math.round(a[1]) + .5; x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); } x.stroke(); }
  }

  /* M: how far the first picture has become this one (tw: where its own AI, ring, paper and stock are just now). v.d: on, through the ring, up to the AI */
  function scene(x, v, M, tw) {
    const n = N, { k, fs, gr, cx, cy, R, rd, kn, ky, small, half } = n, pt = v.p || 0, tap = v.lime || 0, lime = sc(tap / .28), dive = v.d || 0, e = tw ? M : 1, grow = tw ? sc(seg(M, .5, 1)) : 1, late = tw ? sc(seg(M, .72, 1)) : 1;
    const HAIR = Math.max(.75, (small ? .75 : .8) * k), LINE = Math.max(1, k * (small ? .9 : 1)), BOLD = Math.max(1.7, (small ? 2 : 2.25) * k), W1 = a => `rgba(255,255,255,${clamp(a).toFixed(3)})`, LI = a => `rgba(${LIM},${clamp(a).toFixed(3)})`;
    const fill = F0.map(f => clamp((pt - f) / FILL)), ready = sc((pt - READY) / .5);
    const tx = (s, px, py, z, a, al, w, col) => { if (a <= .01) return; x.font = `${w || 400} ${z.toFixed(2)}px ${n.font}`; x.textAlign = al || "left"; x.fillStyle = col ? `rgba(${col},${clamp(a).toFixed(3)})` : W1(a); x.fillText(s, px, py); };
    /* leaving: the eye goes through the ring, up to the AI. Everything grows from the AI outwards and thins out; the AI itself stays */
    const Z = 1 / (1 - dive * (1 - rd / (v.big || rd * 6))), ax = mix(cx, v.to ? v.to[0] : cx, dive), ay = mix(cy, v.to ? v.to[1] : cy, dive), A = 1 - sc(small ? seg(dive, .02, .14) : seg(dive, .06, .52));      /* gone before it has grown as far as the top bar */
    x.save(); x.lineCap = "butt"; x.lineJoin = "miter"; if (dive > 0) { x.translate(ax, ay); x.scale(Z, Z); x.translate(-cx, -cy); }
    const g = tw ? [mix(tw.ring[0], cx, e), mix(tw.ring[1], cy, e), mix(tw.ring[2], R, e), mix(tw.ring[3], R, e)] : [cx, cy, R, R];
    if (A > .004) { x.globalAlpha = A;
      /* the stock line, and the stock at rest under it */
      x.strokeStyle = W1(.45); x.lineWidth = 1; const yl = Math.round(ky) + .5; x.beginPath(); if (!tw) { x.moveTo(cx - half, yl); x.lineTo(n.lineEnd, yl); } else if (late > 0) { x.moveTo(cx + n.hx, yl); x.lineTo(mix(cx + n.hx, n.lineEnd, late), yl); x.moveTo(cx - n.hx, yl); x.lineTo(mix(cx - n.hx, cx - half, late), yl); } x.stroke();
      const bw = 1.25 * Math.max(1, k * .9);
      if (!tw) { x.lineWidth = bw; for (let a = 0; a < 4; a++) { x.strokeStyle = W1(BS[a]); segs(x, n.base[a]); x.strokeStyle = lime > 0 ? LI(mix(BS[a], .95, lime)) : W1(BS[a]); segs(x, n.baseL[a]); } }
      else { /* the stock of the first picture is laid down: every grain goes to a place of its own under the line, and what is too much goes into the line */
        const F = tw.F, B = n.grains; for (let i = 0; i < tw.nF; i++) { const o = i * 7, s = F[o + 6], u = sc((M - .04 - .4 * (s - Math.floor(s))) / .56), b = B[i]; let X, Y, c, d, L, al; if (b) { X = b.x; Y = b.y; c = b.c; d = b.s; L = b.len / 2; al = BS[b.al]; } else { X = cx + (rnd(i + .77) * 2 - 1) * half; Y = ky + 2 * k; c = 1; d = 0; L = 2; al = 0; }
          const a = mix(F[o + 5], al, u), q = Math.round(a * 8); if (q < 1) continue; let dx = mix(F[o + 2], c, u), dy = mix(F[o + 3], d, u); const l = Math.hypot(dx, dy) || 1, h = mix(F[o + 4], L, u) / l; dx *= h; dy *= h; const px = mix(F[o], X, u), py = mix(F[o + 1], Y, u); BK[(s >= 1 ? 8 : 0) + Math.min(8, q) - 1].push(px - dx, py - dy, px + dx, py + dy); }
        ink8(x, BK, 16, W1, c => mix(tw.LW * (c ? 1.3 : .8), bw, M)); }
      if (tap > .15) { x.lineWidth = bw; for (const s of n.settle) { const u = sc((tap - s.d) / .32); if (u <= 0) continue; const an = mix(PI / 2, s.tilt, u), c = Math.cos(an) * s.len / 2 * mix(.6, 1, u), d = Math.sin(an) * s.len / 2 * mix(.6, 1, u), px = mix(s.fx, s.x, u), py = mix(s.fy, s.y, 1 - (1 - u) * (1 - u)); x.strokeStyle = LI(Math.min(1, u * 5) * .95); x.beginPath(); x.moveTo(px - c, py - d); x.lineTo(px + c, py + d); x.stroke(); } }

      /* the person: one true circle. A hairline all round, heavy only at the lower part, where the person confirms. In the first picture it is the ring that everything goes through, and its near half is the heavy one */
      { const wide = tw ? mix(tw.LW * 2.3, BOLD, e) : BOLD, hot = tw && tw.lit > .5 ? 1 - clamp(M * 3) : 0, out = [], inn = [];
        x.strokeStyle = W1(mix(.42, .4, e)); x.lineWidth = tw ? mix(tw.LW * 1.5, HAIR, e) : HAIR; x.beginPath(); x.ellipse(g[0], g[1], g[2], g[3], 0, 0, TAU); x.stroke();
        for (let d = 52; d <= 308; d += 2) { const a = d * RAD, h = wide * mix(d >= 90 && d <= 270 ? 1 : 0, sc(1 - (Math.abs(d - 180) - 72) / 56), e) / 2, s = Math.sin(a), c = Math.cos(a); out.push(g[0] + s * (g[2] + h), g[1] - c * (g[3] + h)); inn.push(g[0] + s * (g[2] - h), g[1] - c * (g[3] - h)); }
        x.fillStyle = hot ? `rgb(${Math.round(mix(255, 212, hot))},${Math.round(mix(255, 254, hot))},${Math.round(mix(255, 117, hot))})` : "#fff"; x.beginPath(); for (let i = 0; i < out.length; i += 2) i ? x.lineTo(out[i], out[i + 1]) : x.moveTo(out[i], out[i + 1]); for (let i = inn.length - 2; i >= 0; i -= 2) x.lineTo(inn[i], inn[i + 1]); x.closePath(); x.fill(); }

      /* the lines travel, for as long as the entry is a draft, and stop when the person has said yes */
      x.globalAlpha = A * late; { const a = flow(n, pt, pt + (v.run || 0), tap > 0, v.still); if (a > .01) { x.globalAlpha = A * late * a; x.lineCap = "round"; ink8(x, BK, 48, W1, c => WAY[c >> 1].k * (c & 1 ? 1.2 : .86) * Math.max(1, gr)); x.lineCap = "butt"; } }
    }

    /* the AI: the one solid thing */
    x.globalAlpha = 1; const here = tw ? [mix(tw.ai[0], cx, e), mix(tw.ai[1], cy, e), mix(tw.ai[2], rd, e), mix(tw.ai[3], rd, e)] : [cx, cy, rd, rd];
    if (!v.held) { x.fillStyle = "#fff"; x.beginPath(); x.ellipse(here[0], here[1], here[2], here[3], tw ? tw.ai[4] * (1 - e) : 0, 0, TAU); x.fill();
      if (tw) { const z = mix(tw.aiT[2], rd * .84, e); x.save(); x.translate(here[0], here[1]); x.scale(mix(tw.aiT[0], 1, e), mix(tw.aiT[1], 1, e)); x.font = `500 ${z.toFixed(1)}px ${n.font}`; x.textAlign = "center"; x.fillStyle = "#000"; x.fillText("AI", 0, z * .36); x.restore(); } else tx("AI", cx, cy + rd * .3, rd * .84, 1, "center", 500, "0,0,0"); }

    if (A > .004) { x.globalAlpha = A;
      /* the three entries lie against the ring: an empty place, hatched while a draft, solid lime once the person says so */
      /* on the way in they come with the ring, wherever it is */
      if (tw) { x.save(); x.translate(g[0], g[1]); x.scale(g[2] / R, g[3] / R); x.translate(-cx, -cy); }
      if (grow > 0) for (let i = 0; i < 3; i++) {
        const f = fill[i], a = n.ang[i], on = clamp(f * 3), ri = n.ro - n.th * grow, give = n.flow && lime < 1 ? n.flow.kick[i] * k * (1 - lime) : 0, sector = () => { const a0 = a - n.span - PI / 2, a1 = a0 + n.span * 2; x.beginPath(); x.arc(cx, cy, n.ro, a0, a1); x.arc(cx, cy, ri, a1, a0, true); x.closePath(); };
        x.save(); x.translate(Math.sin(a) * give, -Math.cos(a) * give); sector(); x.fillStyle = "#000"; x.fill(); if (lime > 0) { x.fillStyle = LI(lime); x.fill(); }
        if (f > 0 && lime < 1) { /* strokes of the hatch: every one leans the same way against its own radius */
          const pitch = Math.max(3.6, (small ? 4.2 : 5) * k) / n.rb, nn = Math.floor(n.span * 2 / pitch), lean = n.th * .9 / n.rb; x.save(); x.clip(); x.strokeStyle = W1(.92 * (1 - lime)); x.lineWidth = LINE; x.beginPath();
          for (let j = -4; j < (nn + 1) * f; j++) { const b = a - n.span + j * pitch; x.moveTo(cx + Math.sin(b) * ri, cy - Math.cos(b) * ri); x.lineTo(cx + Math.sin(b + lean) * n.ro, cy - Math.cos(b + lean) * n.ro); } x.stroke(); x.restore(); }
        sector(); x.strokeStyle = lime > 0 ? LI(Math.max(lime, .3)) : W1(mix(.34, .85, on) * grow); x.lineWidth = HAIR; if (!on) x.setLineDash([2, 3]); x.stroke(); x.setLineDash([]); x.restore();
        const ta = sc((f - .12) * 4) * late, col = lime > .5 ? LIM : null; if (ta <= 0) continue;
        if (i === 1) { tx(ENT[1][1], n.mid[0], n.mid[1], fs.amt, ta, "right", 500, col); tx(ENT[1][0], n.mid[0], n.mid[1] + n.lh, fs.name, .72 * ta, "right"); }
        else { const p = n.lab[i >> 1], al = i ? "left" : "right"; tx(ENT[i][1], p[0], p[1], fs.amt, ta, al, 500, col); tx(ENT[i][0], p[0], p[1] + n.lh, fs.name, .72 * ta, al); } }
      if (tw) x.restore();
      /* Stock in: under the ring, in the stock line. Its line turns heavy when the three drafts are ready */
      { const r = kn * (tw ? sc(seg(M, .68, 1)) : 1); if (r > .5) { x.beginPath(); x.arc(cx, ky, r, 0, TAU); x.fillStyle = "#000"; x.fill(); if (lime > 0) { x.fillStyle = LI(lime); x.fill(); } x.strokeStyle = lime > 0 ? `rgb(${LIM})` : W1(mix(.6, 1, ready)); x.lineWidth = mix(LINE, BOLD, ready); x.stroke();
          const rp = tap / .55; if (rp > 0 && rp < 1) { x.strokeStyle = LI((1 - rp) * .7); x.lineWidth = HAIR; x.beginPath(); x.arc(cx, ky, r + sc(rp) * 16 * k, 0, TAU); x.stroke(); }
          tx("Stock in", cx, ky + fs.knob * .34, fs.knob, mix(.7, 1, Math.max(ready, lime)) * grow * clamp((r / kn - .75) / .25), "center", 500, lime > .5 ? "0,0,0" : v.hot && ready > .5 ? LIM : null); } }
      sheet(x, n, tw, e, pt, HAIR, LINE, W1, late);
      if (late > 0) { const cz = small ? fs.lab : fs.sub; tx(v.tell ? v.tell[0] : "", cx, n.capY, cz, .72 * late * (1 - lime), "center"); if (lime > 0) tx(v.tell[1], cx, n.capY, cz, .72 * late * lime, "center");
        if (small) { const p = n.aiLab; tx("AI drafts", p[0], p[1], fs.sub, .72 * late, p[2]); tx("the entry", p[0], p[1] + fs.sub * 1.3, fs.sub, .72 * late, p[2]); tx("Human", cx + half, ky + 4 * k, fs.lab, .95 * late, "right", 500); }
        else { const lx = n.lx, y = Math.round(cy) + .5; x.strokeStyle = W1(.3); x.lineWidth = HAIR; x.beginPath(); x.moveTo(cx + rd + 12 * k, y); x.lineTo(mix(cx + rd + 12 * k, lx - 14 * k, late), y); x.stroke();
          if (n.low) { tx("AI drafts", lx, cy - fs.lab * .22, fs.lab, .95 * late, "left", 500); tx("the entry", lx, cy + fs.lab * 1.02, fs.lab, .95 * late, "left", 500); } else tx("AI drafts the entry", lx, cy + 5 * k, fs.lab, .95 * late, "left", 500);
          tx("Human", lx, ky + 5 * k, fs.lab, .95 * late, "left", 500); } }
    }
    x.restore(); x.globalAlpha = 1;
    return { ai: [mix(here[0], ax, dive ? 1 : 0), mix(here[1], ay, dive ? 1 : 0), Math.max(here[2], here[3]) * Z], knob: [ax, ay + (ky - cy) * Z, kn * Z, ready * grow * A] };
  }

  /* the first picture. With M it gives way to the second: what both have (the AI, the ring, the paper, the stock) is handed over in tw and drawn there; the rest of it runs out or closes */
  function tower(x, t, small, still, gone, M, tw) {
    const { span, li, R, cx, cy } = G, LW = clamp(R * .0055, 1.1, 2.6), W1 = a => `rgba(255,255,255,${clamp(a).toFixed(3)})`, LIME = a => `rgba(212,254,117,${clamp(a).toFixed(3)})`; x.lineWidth = LW; x.lineCap = "round"; x.lineJoin = "round";
    const nowMs = performance.now(), dt = Math.min(.05, V.last ? (nowMs - V.last) / 1000 : 0); V.last = nowMs;
    if (!V.down) { V.yaw += V.vy * dt; V.sheet += V.vy * dt; V.sheet -= (V.sheet - Math.round(V.sheet / (PI * 2)) * PI * 2) * (1 - Math.exp(-dt * .9)); V.vy *= Math.exp(-dt * 1.7); V.tip *= Math.exp(-dt * .9); } V.lx += (V.x - V.lx) * (1 - Math.exp(-dt * 3)); V.ly += (V.y - V.ly) * (1 - Math.exp(-dt * 3));

    /* time */
    const n = Math.floor(t / CYCLE), k = still ? OPEN + 7.4 : t - n * CYCLE, first = !still && !n, T = k - OPEN, now = clamp(Math.floor(T / ROUND), 0, 2), q = T - now * ROUND, bye = soft(seg(k, CYCLE - SHUT, CYCLE - SHUT * .3)), born = first ? t : 99;
    /* camera */
    const flat = still ? 0 : 1 - ease(seg(k, 1.3, OPEN + .3)) + ease(seg(k, CYCLE - SHUT, CYCLE)), tip = clamp(mix(TILT + (still ? 0 : Math.sin(t * .23) * .07) + V.ly * .1 + V.tip, TOP, clamp(flat)), .02, TOP), yaw = (still ? .5 : t * .24 + n * 1.8 - flat * .9 * (k < CYCLE / 2 ? 1 : -1)) + V.yaw + V.lx * .35;
    /* the paper turns with the hand, but by itself it only sways, so that it can be read */
    const sway = (still ? .34 : mix(.32 + .24 * Math.sin(k * .5), .09, clamp(flat))) + V.sheet + V.lx * .3, cs = Math.cos(sway), ss = Math.sin(sway);
    const ca = Math.cos(yaw), sa = Math.sin(yaw), ct = Math.cos(tip), st = Math.sin(tip), Y = LV.map(q => (.5 - q) * span), RG = RING, TH = THRU;
    /* p[2]: how near, 0 to 1. p[3]: how much larger for it. The level turns on the axis, and the eye looks down on it */
    const view = (X, h, Z) => { const a = X * ca + Z * sa, b = Z * ca - X * sa; return [a, h * ct - b * st, b * ct + h * st]; }, proj = (q, n) => { const p = D / (D - q[2]); return [cx + q[0] * p * R, cy - q[1] * p * R, n, p]; };
    const P = (X, h, Z) => proj(view(X, h, Z), clamp(.5 + (Z * ca - X * sa) * .62));
    /* the paper keeps its face to the reader while everything else turns */
    const rest = 1 - soft(seg(M, 0, .45)), pc = view(0, Y[0], 0), pa = view(0, Y[0] + 1, 0).map((q, i) => q - pc[i]), sA = Math.sin(tip), cA = Math.cos(tip), pu = [cs, ss * sA, -ss * cA], pv = [ss, -cs * sA, cs * cA];
    const Q = (X, h, Z) => proj([0, 1, 2].map(i => pc[i] + pu[i] * X + pv[i] * Z + (h - Y[0]) * pa[i]), .8);
    x.globalAlpha = rest;
    const C = (r, a, h) => P(r * Math.cos(a), h, r * Math.sin(a));

    /* grains are gathered first and inked in a few strengths: near ones long and bright, far ones small and faint */
    let fine = 1; /* what travels is finer than what stays */ const B = Array.from({ length: 24 }, () => []), gl = clamp(R * .0105, 1.5, 3.8);
    const grain = (p, q, i, a, lime) => { const s = a * mix(.2, 1.15, p[2]) * (i % 5 ? .66 : 1); if (s < .03 || !q[3]) return; const L = B[(lime ? 12 : 0) + (p[2] > .55 ? 6 : 0) + Math.min(5, Math.floor(s * 6))]; const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, m = clamp(l, gl * mix(.45, 1.25, p[2]) * fine, gl * 3.6 * fine); L.push(p[0], p[1], p[0] + dx / l * m, p[1] + dy / l * m); };
    const pour = (own, keep) => { B.forEach((L, i) => { if (!L.length) return; x.strokeStyle = (own || (i > 11 ? LIME : W1))((i % 6 + 1) / 6); x.lineWidth = Math.max(.7, LW * (i % 12 > 5 ? 1.3 : .8) * fine); x.beginPath(); for (let j = 0; j < L.length; j += 4) { x.moveTo(L[j], L[j + 1]); x.lineTo(L[j + 2], L[j + 3]); } x.stroke(); if (!keep) L.length = 0; }); x.lineWidth = LW; };
    /* at the very start every grain comes in from around, as the wordmark gathers */
    const come = (i, s) => first ? ease(seg(born, s * .55, s * .55 + 1.25)) : 1, far = (p, i, u) => { if (u >= 1) return p; const a = rnd(i + .11) * 6.283, d = R * (1.1 + rnd(i + .31) * 1.5) * (1 - u); return [p[0] + Math.cos(a + u * 1.4) * d, p[1] + Math.sin(a + u * 1.4) * d, p[2], p[3]]; };
    const circle = (r, h, a, col = W1, dash, w = 1) => { const N = 96; for (const near of [0, 1]) { x.strokeStyle = col(a * (near ? 1 : .42)); x.lineWidth = LW * w * (near ? 1.15 : .75); x.setLineDash(dash || []); x.beginPath(); let pen = 0; for (let i = 0; i <= N; i++) { const p = C(r, i / N * PI * 2 + yaw, h), on = p[3] > 0 && ((i / N % 1 < .5) === !!near || i === N / 2); if (on || pen) { pen ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } pen = on; } x.stroke(); } x.setLineDash([]); x.lineWidth = LW; };
    /* where a level lies on the screen: the middle and the two half widths of its circle */
    const oval = (r, h) => { const a = C(r, yaw, h), b = C(r, yaw + PI, h), c = C(r, yaw + PI / 2, h), d = C(r, yaw - PI / 2, h); return [(a[0] + b[0]) / 2, (c[1] + d[1]) / 2, Math.abs(a[0] - b[0]) / 2, Math.abs(c[1] - d[1]) / 2]; };
    /* a word lying on its level, turned to the reader: it is as flat as the level is */
    const lay = (w, h, z, col) => { const p = P(0, h, 0); x.save(); x.translate(p[0], p[1]); x.scale(p[3] * .96, p[3] * Math.max(.66, st)); x.font = `500 ${z.toFixed(1)}px ${G.font}`; x.textAlign = "center"; if (w === "Human") { x.strokeStyle = `rgba(0,0,0,${1 - flat})`; x.lineWidth = z * .5; x.strokeText(w, 0, z * .36); } x.fillStyle = col; x.fillText(w, 0, z * .36); x.restore(); };

    /* the way down: one veil of grains wound round the axis. It narrows into the AI, goes through the ring, never past it, and spreads out as the stock */
    const hold = Y[2] + .15, drop = Y[1] - Y[2], fallen = Y[2] - Y[3], arcs = first ? soft(seg(born, 1.9, 3.2)) : 1, sheer = arcs * (1 - .8 * flat);
    const upper = (s, a, j) => C(mix(.05, .4, Math.pow(1 - s, 2.4)) * (1 + j * .12), a + s * 1.5, mix(Y[0], Y[1], Math.pow(s, 1.25)));
    const lower = (s, a, j) => { const h = s < .5 ? s * 2 : s * 2 - 1; return C((s < .5 ? mix(.09, TH, soft(h)) : mix(TH, .97, Math.pow(h, 2.1))) * (1 + j * .1), a + 1.5 + s * 2.6, s < .5 ? Y[1] - drop * h : Y[2] - fallen * (1 - Math.pow(1 - h, 1.9))); };
    /* giving way: the veil is drawn out into the three lines of the second picture, and runs dry from above. leg 0: the paper to the AI, 1: the AI to a draft */
    const way = M > 0 ? soft(seg(M, 0, .8)) : 0, dry = [seg(M, .1, .62) * 1.2, seg(M, .28, .88) * 1.2], to3 = (p, i, s, leg, j) => { if (!way) return p; const o = cub((leg ? N.B : N.A)[i % 3], clamp(s)); return [mix(p[0], o[0] + j * N.gr * 9, way), mix(p[1], o[1], way), p[2], p[3]]; };
    /* below the ring nothing moves until you have said yes */
    const let1 = still ? 1 : T < 0 ? 0 : seg(q, C0, C0 + 2.8), gone1 = (n * 3 + (T < 0 ? 0 : now) + soft(let1)) * .62, flow = still ? 1 : mix(.3, 1, Math.sin(Math.PI * let1));
    const thread = (f, half) => { if (sheer <= .01) return; const up = f === upper; VEIL[small ? 1 : 0].forEach((e, i) => { if (up ? i % 3 : i % 2 !== half) return; const v = (e.s + (still ? 0 : !up && half ? gone1 : t * .06)) % 1, s = up ? v : (v + half) / 2, w = (up ? Math.min(1, v * 10, (1 - v) * 8) : half ? Math.min(1, v * 12, (1 - v) * 3) * flow : Math.min(1, v * 8, (1 - v) * 8)) * sheer * e.w * (up ? .85 : 1.1) * (!M ? 1 : half ? rest : clamp((v - dry[up ? 0 : 1]) * 6 + 1)); if (w < .02) return;
      const a = f(s, e.a, e.j), b = f(s + .012, e.a, e.j); if (M && !half) { const m = Math.floor(i / (up ? 3 : 2)); grain(to3(a, m, v, up ? 0 : 1, e.j), to3(b, m, v + .012, up ? 0 : 1, e.j), i, w); } else grain(a, b, i, w); }); pour(); };
    const axis = (a, b) => { const p = P(0, a, 0), q = P(0, b, 0); x.strokeStyle = W1(.26 * arcs); x.lineWidth = LW * .8; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); x.lineWidth = LW; };

    /* 4. the stock: a field in good order */
    const yes = still ? 1 : seg(q, YES, YES + .35) * (T >= 0 ? 1 : 0), landed = still ? 1 : soft(seg(q, C0 + 1.3, C0 + 2.2));
    if (!M) TIER.forEach((r, i) => circle(r, Y[3], [.2, .24, .55][i] * (first ? soft(seg(born, .2 + i * .12, 1)) : 1)));
    else { /* giving way: the stock is laid down. Its rims close into one line, the stock line */ const u = soft(seg(M, 0, .86)); x.globalAlpha = 1; TIER.forEach((r, i) => { const o = oval(r, Y[3]), a = i < 2 ? [.2, .24][i] * rest : mix(.55, .45, M), X = mix(o[0], N.cx, u), Yl = mix(o[1], N.ky, u), rx = mix(o[2], N.hx * (i < 2 ? r / 1.02 : 1), u), ry = o[3] * (1 - u); if (a < .01) return;
        if (ry < .35) { x.strokeStyle = W1(a); x.lineWidth = mix(LW, 1, u); x.beginPath(); x.moveTo(X - rx, Yl); x.lineTo(X + rx, Yl); x.stroke(); } else for (const near of [0, 1]) { x.strokeStyle = W1(a * (near ? 1 : mix(.42, 1, u))); x.lineWidth = mix(LW * (near ? 1.15 : .75), 1, u); x.beginPath(); x.ellipse(X, Yl, rx, ry, 0, near ? 0 : PI, near ? PI : TAU); x.stroke(); } }); x.lineWidth = LW; x.globalAlpha = rest; }
    if (!M) G.field.forEach((m, i) => { const u = come(i, m.s); if (u <= 0) return; grain(far(C(m.r, m.a, Y[3]), i, u), far(C(m.r, m.a + .04, Y[3]), i, u), i, .72 * m.w * u); });
    else { /* its grains are handed over, each as it is drawn here */ const F = tw.F; tw.nF = G.field.length; G.field.forEach((m, i) => { const u = come(i, m.s), p = far(C(m.r, m.a, Y[3]), i, u), e = far(C(m.r, m.a + .04, Y[3]), i, u), s = .72 * m.w * u * mix(.2, 1.15, p[2]) * (i % 5 ? .66 : 1), dx = e[0] - p[0], dy = e[1] - p[1], l = Math.hypot(dx, dy) || 1, h = clamp(l, gl * mix(.45, 1.25, p[2]), gl * 3.6) / 2, o = i * 7;
        F[o] = p[0] + dx / l * h; F[o + 1] = p[1] + dy / l * h; F[o + 2] = dx / l; F[o + 3] = dy / l; F[o + 4] = h; F[o + 5] = s < .03 ? 0 : (Math.min(5, Math.floor(s * 6)) + 1) / 6; F[o + 6] = (p[2] > .55 ? 1 : 0) + Math.min(.999, m.s); }); }
    if (rest > .01) FLOW.forEach((L, m) => { const a = still ? m === now : T >= 0 && m < now; if (!a) return; const lime = still || (m === now - 1 && q < .8); L.forEach((e, i) => grain(C(e.r, e.a, Y[3]), C(e.r, e.a + .05, Y[3]), i, (lime ? mix(1.4, .8, still ? 0 : soft(seg(q, 0, .8))) : .8) * (1 - bye), lime)); });
    if (T >= 0 && rest > .01) { const b = BAND[now], a = landed * (1 - (still ? 0 : soft(seg(q, ROUND - .7, ROUND)))); if (a > 0) { if (b[0] > .1) circle(b[0], Y[3], .85 * a, LIME, null, 1.1); circle(b[1], Y[3], .85 * a, LIME, null, 1.1); } }
    if (!still && T >= 0 && rest > .01) { const s = seg(q, C0 + 1.35, C0 + 2.6); if (s > 0 && s < 1) circle(mix(BAND[now][1], 1.1, out(s)), Y[3], .55 * (1 - s) * (1 - s), LIME); }
    pour(); if (rest > .01) { axis(Y[2], Y[3]); thread(lower, 1); }

    /* the line that is on its way. It drops out of the underside of the paper, comes out of the AI in order, waits above you, and falls through when you say so */
    const mine = [], dash = still || T < 0 ? 0 : soft(seg(q, B0 + 1.35, B0 + 1.95)) * (1 - soft(seg(q, C0, C0 + .35))); if (T >= 0 && !still && rest > .01) FLOW[now].forEach((e, i) => {
      const at = tt => { const a = (tt - A0 - (1 - e.x / PW) * .14 - e.o * .5) / 1.25, b = (tt - B0 - e.o * .75) / 1.15, d = (tt - C0 - e.o * .6) / 1.35;
        if (d > 0) { const s = clamp(d), v = soft(s), h = s * s * .55 + s * .45, z = hold - (hold - Y[3]) * h, g1 = seg(z, hold, Y[2]), g2 = seg(z, Y[2], Y[3]); return [2, C(z > Y[2] ? mix(RING, THRU + e.j * .1, soft(g1)) : mix(THRU + e.j * .1, e.r, g2 * g2 * (1.5 - .5 * g2)), e.a - (1 - v) * 1.7, z), d]; }
        if (b > 0) { const s = clamp(b), v = s * s * .4 + s * .6; return [1, C(mix(.05, RING, Math.sin(s * PI / 2)) + e.j * .05 * (1 - s), mix(third(now) + s * 2.4 + e.k * 2.2, e.a - 1.7, soft(seg(s, .45, 1))), mix(Y[1], hold, v)), b]; }
        if (a >= 1) return null; const u = clamp(a), c = u * u * (3 - 2 * u), k = 1 - c, w = c * c * .8, bo = Math.sin(u * PI), X = e.x * .88 * Math.pow(k, 1.25) + e.k * .09 * bo, Z = (e.z + .05 * bo) * k + e.j * .08 * bo, cw = Math.cos(w), sw = Math.sin(w); return [0, Q(X * cw - Z * sw, mix(Y[0] - .012, Y[1], u * (.4 + .6 * u)), X * sw + Z * cw), a]; };
      const p = at(q); if (!p || (!p[0] && p[2] <= 0)) return; const w = at(q - .04) || p, put = p[0] > 0 && p[2] >= 1; let b = put ? (p[0] === 1 ? C(RING, e.a - 1.65, hold) : C(e.r, e.a + .05, Y[3])) : w[1], a = p[1];
      /* giving way: it goes with its own line of the second picture */ if (way && p[0] < 2) { const m = to3(a, now, p[2], p[0], e.j); b = [b[0] + m[0] - a[0], b[1] + m[1] - a[1], b[2], b[3]]; a = m; }
      mine.push([p[0], a, b, i, p[0] === 2 || (p[0] === 1 && yes > .5), put]);
    });
    const ringAt = P(0, Y[2], 0)[1], send = (s, under = null) => { fine = .56; mine.forEach(m => { if (m[0] !== s || (under !== null && under !== m[1][1] > ringAt)) return; grain(m[1], m[2], m[3] % 2 ? m[3] : 0, 1.35 * (s === 1 && m[5] ? 1 - dash : 1), m[4]); }); pour(); fine = 1; };
    send(2, true);

    /* 3. you: an open ring everything has to go through */
    { const on = first ? soft(seg(born, .35, 1.1)) : 1, lit = (still ? 1 : yes * (1 - soft(seg(q, C0 + 2, C0 + 2.8)))) * rest, col = lit > .5 ? LIME : W1, a = on * (1 - .85 * flat) * (1 - soft(clamp(gone * 3)));
      x.globalAlpha = 1; if (!M) circle(RG, Y[2], on, col, null, 2 + lit); else { tw.ring = oval(RG, Y[2]); tw.lit = lit; } x.globalAlpha = rest; if (!still && T >= 0) { const s = seg(q, YES, YES + 1.2); if (s > 0 && s < 1 && rest > .01) circle(RING * (1 + out(s) * .6), Y[2], .8 * (1 - s) * (1 - s), LIME); }
      x.globalAlpha = 1; thread(lower, 0); x.globalAlpha = rest; send(2, false); if (dash > 0) circle(RING, hold, dash, yes > .5 ? LIME : W1, [R * .055, R * .05], 1.4); send(1); lay("Human", Y[2], R * .125, W1(a)); x.globalAlpha = 1; }

    /* 2. the AI: the one solid thing, lying on its level. What it knows circles round it */
    { const on = first ? out(seg(born, .15, .9)) : 1, z = q - A0 - 1, hit = !still && T >= 0 && z > 0 ? Math.min(1, z * 2) * Math.exp(-Math.max(0, z - 1) * 3.2) : 0, r = DISC * on * (1 + hit * .14 * rest), o = P(0, Y[1], 0), in1 = soft(seg(M, 0, .5)) * .9, gx = M ? mix(o[0], N.cx, M) : 0, gy = M ? mix(o[1], N.cy, M) : 0;
      /* giving way: what circles round it is drawn into it. In the second picture nothing circles the AI */
      const hs = near => { HALOS.forEach((m, i) => { const u = come(i + 3000, m.s), a = m.a + (still ? 0 : t * .34), e = C(m.r, a, Y[1] + m.y); if (u <= 0 || (e[2] >= .5) !== near) return; let p = far(e, i + 3000, u), p2 = far(C(m.r, a - .1, Y[1] + m.y), i + 3000, u); if (M) { p2 = [p2[0] + (gx - p[0]) * in1, p2[1] + (gy - p[1]) * in1, p2[2], p2[3]]; p = [mix(p[0], gx, in1), mix(p[1], gy, in1), p[2], p[3]]; } grain(p, p2, i, .95 * m.w * u * (1 - soft(seg(M, .08, .46)))); }); pour(); };
      hs(false); circle(HALO[1] + .03, Y[1], .2 * on * rest); const e0 = C(r, 0, Y[1]), e1 = C(r, PI / 2, Y[1]), e2 = C(r, PI, Y[1]), e3 = C(r, PI * 1.5, Y[1]), ux = (e0[0] - e2[0]) / 2, uy = (e0[1] - e2[1]) / 2, vx = (e1[0] - e3[0]) / 2, vy = (e1[1] - e3[1]) / 2, aa = ux * ux + vx * vx, bb = uy * uy + vy * vy, ab = ux * uy + vx * vy, md = (aa + bb) / 2, df = Math.hypot((aa - bb) / 2, ab), oval1 = [o[0], o[1], Math.sqrt(md + df), Math.sqrt(Math.max(0, md - df)), Math.atan2(2 * ab, aa - bb) / 2];
      if (!M) { x.fillStyle = "#fff"; x.beginPath(); x.ellipse(...oval1, 0, PI * 2); x.fill(); } else { tw.ai = oval1; tw.aiT = [o[3] * .96, o[3] * Math.max(.66, st), R * .13 * on]; }
      hs(true); if (M < .1) { x.globalAlpha = 1 - M * 10; axis(Y[0], Y[1]); x.globalAlpha = 1; } thread(upper, 0); x.globalAlpha = rest; send(0); x.globalAlpha = 1; if (!M) lay("AI", Y[1], R * .13 * on, "#000"); }

    /* 1. the receipt: a sheet of paper with its lines on it. A line that has left stays as a trace */
    const on1 = first ? soft(seg(born, .3, 1.1)) : 1, ink = on1 * (first ? soft(seg(born, .9, 1.7)) : 1), rowA = LINES.map((l, m) => { const left = still ? (m === now ? .4 : 1) : T < 0 ? 1 : m < now ? .3 : m === now ? mix(1, .3, soft(seg(q, A0, A0 + 1))) : 1; return ink * mix(left, 1, bye); });
    if (M) { tw.Q = (X, Z) => Q(X, Y[0], (Z + PH) * on1 - PH); tw.rowA = rowA; tw.title = ink * .95; tw.unit = R; tw.LW = LW; }
    else if (on1 > .004) { const E = [[-PW, -PH], [PW, -PH], [PW, PH]]; for (let i = 1; i < 24; i++) E.push([PW - PW * 2 * i / 24, PH + (i % 2 ? .045 : 0)]); E.push([-PW, PH]);
      x.beginPath(); E.forEach((e, i) => { const p = Q(e[0], Y[0], (e[1] + PH) * on1 - PH); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }); x.closePath(); x.fillStyle = "rgb(18,18,18)"; x.fill(); x.strokeStyle = W1(.95); x.lineWidth = LW * 1.2; x.stroke(); x.lineWidth = LW;
      const print = (w, X, Z, z, a) => { if (a <= .02) return; const o = Q(X, Y[0], Z), u = Q(X + .1, Y[0], Z), w1 = Q(X, Y[0], Z + .1), k = 1 / (.1 * R); if (!o[3]) return; x.save(); x.transform((u[0] - o[0]) * k, (u[1] - o[1]) * k, (w1[0] - o[0]) * k, (w1[1] - o[1]) * k, o[0], o[1]); if ("letterSpacing" in x) x.letterSpacing = "0px"; x.font = `500 ${(z * R).toFixed(2)}px ${G.font}`; x.textAlign = "left"; x.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`; x.fillText(w, 0, z * R * .36); x.restore(); };
      print("Kestrel Supplies", -PW * .82, -PH * .68, .07, ink * .95); LINES.forEach((l, m) => print(l[0], -PW * .82, ZR(m), .07, rowA[m])); }

    /* each level is tied to its words */
    const show = (first ? soft(seg(born, 2.6, 3.5)) : 1) * (1 - soft(seg(tip, .8, 1.08))) * (1 - soft(clamp(gone * 5)));
    if (show > .01) [PW * 1.1, HALO[1] + .03, RING, 1.02].forEach((r, i) => { const p = P(0, Y[i], 0), a = p[0] + r * p[3] * R + R * .06, b = G.lx - (small ? 7 : 14); if (b - a < 6) return; x.strokeStyle = W1(.3 * show); x.lineWidth = Math.max(1, LW * .7); x.beginPath(); x.moveTo(a, p[1]); x.lineTo(b, p[1]); x.stroke(); });

    x.globalAlpha = 1;
    /* words: they stand still beside their level and step back when it is seen from above */
    const L = LINES[now], qq = T < 0 ? -1 : q, bow = still ? 0 : soft(seg(q, ROUND - .5, ROUND)), say = (i, s, o) => { const e = li[i].children[1]; if (e.textContent !== s) e.textContent = s; e.style.opacity = o.toFixed(3); };
    li.forEach((e, i) => { const p = P(0, Y[i], 0); e.style.transform = `translate(${G.lx.toFixed(1)}px,${(p[1] - e.firstChild.offsetHeight / 2).toFixed(1)}px)`; e.style.opacity = show.toFixed(3); }); G.words = 1;
    const half = Math.round(clamp((qq - A0 - 1.1) / .9) * Math.max(L[0].length, L[1].length)); say(0, L[0], still || T < 0 ? 1 : (now ? soft(seg(q, 0, .4)) : 1) * (1 - bow)); say(1, still ? L[1] : L[1].slice(0, half) + L[0].slice(half) || L[1], still ? 1 : soft(seg(qq, A0 + .9, A0 + 1.2)) * (1 - bow)); say(3, L[2], still ? 1 : landed * (T < 0 ? 0 : 1) * (1 - bow));
    const a1 = P(0, Y[1], 0), y1 = P(0, Y[2], 0); return { ai: [a1[0], a1[1], DISC * a1[3] * R], you: [y1[0], y1[1], RG * y1[3] * R] };
  }

  /* v.b: from the first picture to the second. v.p: how far the reading of the receipt is, in seconds of its own. v.lime: how far the tap. v.d: on through the ring, up to the AI */
  let wish = 0;
  function draw(root, t, W, H, small, low, g, still, v = {}) {
    const gone = v.b || 0, M = soft(clamp(gone / .985));      /* it stands a little before the scene has quite come to rest: from there on it is drawn on whole pixels */
    if (!G || root0 !== root || G.W !== W || G.H !== H) { if (root0 !== root) { if (V) V.off(); hand(root); } root0 = root; G = layout(root, W, H, small, low, g); N = null; }
    /* the second picture is worked out ahead, in a quiet moment */
    if (!N) { if (gone > 0) N = plan(root, W, H, small, low, g); else if (!wish) { wish = 1; (window.requestIdleCallback || (f => setTimeout(f, 400)))(() => { wish = 0; if (!N && G && root0 === root && root.isConnected && G.W === W && G.H === H) N = plan(root, W, H, small, low, g); }, { timeout: 2500 }); } }
    const c = root.firstChild, dp = Math.min(2, devicePixelRatio || 1), cw = Math.round(W * dp), ch = Math.round(H * dp); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
    const x = c.getContext("2d"); x.setTransform(dp, 0, 0, dp, 0, 0); x.clearRect(0, 0, W, H);
    let first = null; if (M < 1) first = tower(x, t, small, still, gone, M, TW); else if (G.words) { G.words = 0; G.li.forEach(e => { e.style.opacity = "0"; }); }
    v.still = still; return M > 0 ? scene(x, v, M, M < 1 ? TW : null) : first;
  }
  window.BC_FIRST = { html, draw, links, DONE, off() { if (V) V.off(); V = G = N = root0 = WV = null; } };
})();
