/* Services: one big disc, always on the screen; scrolling rolls it, and each discipline opens out of its middle. Studio: one crowd of grains that does what the words say. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), so = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, wheel = $("#wheel"), cv = document.getElementById("grains"), stay = $(".stay"), stops = $$(".over > *");
  /* where we are, in stops: 0 the opening, 1 the first after it … and how far through the present one. A stop is reached when it fills the screen */
  let H = 0, W = 0, at = []; const side = () => W > 760 && W > H * .85 || W > H * 1.5;   // words and picture side by side: also on a phone on its side, not on a tablet held upright
  const measure = () => { W = innerWidth; H = stay.clientHeight; at = stops.map(e => { const r = e.getBoundingClientRect(); return [r.top + scrollY, r.height]; }); };
  const place = (y = scrollY) => { let k = 0; while (k < at.length - 1 && y >= at[k + 1][0]) k++; const [a, h] = at[k], hold = Math.max(0, h - H), q = hold ? cl((y - a) / hold) : 1, over = k < at.length - 1 ? cl((y - a - hold) / Math.min(h, H)) : 0; return [k + over, k, q]; };
  window.SIZED = innerWidth;   // the width the first measuring went by (site.js)
  measure(); addEventListener("resize", measure); addEventListener("load", measure); if (document.fonts) document.fonts.ready.then(measure);
  let seen = true; new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(stay);

  window.ROOM = { side, calm, place, seen: () => seen, dims: () => { measure(); return [W, H]; } };   // for a page with a picture of its own (hands.js)

  /* words go out before they reach the menu; on a phone, before they reach the picture */
  const lines = $$(".say1, .sv .in > *, .pr .in > *, .who p, .manifesto > *, .ai0 > *, .jobs > *");
  const shade = lines.map(() => ""); const dim = () => { const wide = side(), low = H <= 500, T = lines.map(e => e.getBoundingClientRect().top); lines.forEach((e, i) => { /* all of them, also those out of sight: a quick stroke can bring them back before anyone looks again */ const o = (wide ? cl(low ? (T[i] - 38) / 22 : (T[i] - 64) / 80) : cl((T[i] - H * (H < 600 ? .36 : .4)) / (H * (H < 600 ? .08 : .11)))).toFixed(3); if (o !== shade[i]) e.style.opacity = shade[i] = o; }); };
  addEventListener("scroll", dim, { passive: true }); addEventListener("resize", dim); dim();

  if (wheel) {
    const F = $$(".f", wheel), film = $("video", wheel), shore = $(".shore", wheel), n = F.length; let p = null, spin = 0, last = 0, was = "";
    /* a picture opens only once it is here; until then the one before it stays. A lost one is asked for again */
    const here = F.map(f => !$("img, video", f)), got = i => { here[i] = true; was = ""; };
    F.forEach((f, i) => { const e = $("img:not(.round), video", f); if (!e) return; const src = e.poster || e.src, get = n => { const m = !n && !e.poster ? e : new Image(); if (m !== e) m.src = src + (n ? "?" + n : ""); m.decode().then(() => { if (n) { if (e.poster) e.poster = m.src; else e.src = m.src; } got(i); }).catch(() => { if (n < 3) setTimeout(get, 900 * (n + 1), n + 1); }); }; get(0); });
    /* the sea. The picture is 1920 x 1080, the handpan in it at 1320, 264 round; it stands just inside the right edge of the screen, with room for the butterflies beside it */
    let flies = null, told = null, asked = false, ox = 0, oy = 0, unit = 1; const kv = { tall: false, moving: false, listen(f) { told = f; }, cam: () => ({ s: unit, x: ox, y: oy }) };
    /* on a wide screen the disc is cut by the screen above and below: there the picture may be smaller, with more air for the butterflies */
    const lay = () => { if (!shore) return; const d = wheel.offsetWidth, k = side() ? .86 : 1; unit = d / 1080 * k; oy = d * (1 - k) * .54; ox = Math.min(0, W - wheel.offsetLeft - (1320 + (k < 1 ? 372 : 304)) * unit); for (const [n, v] of [["--ox", ox], ["--oy", oy], ["--u", unit]]) shore.style.setProperty(n, v.toFixed(4)); if (told) told("size"); }; lay(); addEventListener("resize", lay);
    const bring = () => { if (asked || calm || !shore) return; asked = true; const sea = new Image(), s = document.createElement("script"); sea.src = film.dataset.poster;
      s.onload = async () => { try { flies = window.Flies(shore, kv); await Promise.all([sea.decode(), flies.ready]); film.poster = sea.src; lay(); shore.classList.add("live"); was = ""; } catch { flies = null; /* the still picture has them too */ } }; s.src = shore.dataset.fly; document.head.append(s); };
    const live = on => { if (flies && shore.classList.contains("live") && flies.on !== on) { flies.on = on; on ? flies.play() : flies.pause(); } };
    for (const n of ["touchstart", "touchmove"]) addEventListener(n, e => { if (flies && flies.on) flies.at(e.touches[0].clientX, e.touches[0].clientY, n === "touchstart"); }, { passive: true }); for (const n of ["touchend", "touchcancel"]) addEventListener(n, () => { if (flies) setTimeout(flies.off, 420); }, { passive: true });
    document.addEventListener("visibilitychange", () => { if (document.hidden) live(false); else was = ""; });
    const frame = t => { requestAnimationFrame(frame); const dt = Math.min(50, t - last); last = t; if (!seen) return live(false);
      const to = place()[0]; p = p === null || calm ? to : p + (to - p) * (1 - Math.exp(-dt * .009)); if (Math.abs(to - p) < .0004) p = to; if (!calm) spin += dt * .012;
      const key = p.toFixed(4); if (key === was && !(p > n - 2 && p < n)) return; was = key;
      /* the opening is the first disc seen from very near; it draws back as the first discipline arrives */
      const near = so(cl(1 - p)) * (side() ? 1 : .45); wheel.style.transform = `translate3d(${(near * W * .115).toFixed(1)}px,${(near * H * .08).toFixed(1)}px,0) scale(${(1 + near * .5).toFixed(4)})`;
      F.forEach((f, i) => { const k = Math.max(0, p - 1), o = !here[i] ? 0 : i ? cl((k - i + 1 - .12) / .76) : 1, gone = i < n - 1 && k - i >= .9 && here[i + 1]; f.style.visibility = o > 0 && !gone ? "visible" : "hidden"; if (o <= 0 || gone) return;
        f.style.clipPath = o < 1 ? `circle(${(so(o) * 50.2).toFixed(2)}% at 50% 50%)` : "none"; const c = f.firstElementChild; if (c) c.style.transform = `rotate(${((i - (i ? k : p - 1)) * 64 + (f.dataset.spin ? spin : 0)).toFixed(2)}deg)`; });
      if (film) { if (p > 2.2) bring(); live(p > 3.15 && p < 4.95); if (p > 2.4 && !film.src && !calm) { film.preload = "auto"; film.src = film.dataset.src; } const on = p > 4 - .9 && p < 4.95; if (on && film.paused && !calm) { if (!film.src) film.src = film.dataset.src; film.play().catch(() => {}); } else if (!on && !film.paused) film.pause(); } };
    requestAnimationFrame(frame);
  }

  if (cv && !cv.dataset.deep) {   // the flat crowd, where there is no WebGL 2 (else deep.js)
    const ctx = cv.getContext("2d"), N = W < 760 ? 1700 : 3400; let R = 0, dpr = 1, p = null, last = 0, born = 0, mx = -1e4, my = -1e4; const TAU = Math.PI * 2;
    /* a repeatable crowd: the same on every visit, no two alike in size, weight or speed */
    let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; const G = Array.from({ length: N }, (_, i) => ({ i, u: i / N, a: rnd(), b: rnd(), c: rnd(), w: 2.2 + rnd() * rnd() * 9, r: .75 + rnd() * rnd() * 1.45, x: 0, y: 0, z: 0, l: 0 }));
    const fit = () => { dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); R = !side() ? Math.min(W * .36, H * .2) : Math.min(H * .34, W * .24); }; fit(); addEventListener("resize", () => { measure(); fit(); });
    if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", e => { mx = e.clientX; my = e.clientY; }, { passive: true });
    const phone = () => !side(), M = $(".manifesto") ? 1 : 0; let cols = 0, rows = 0, step = 0;
    /* what the crowd does at every stop. out: x, y, how bright, how big */
    const out = [0, 0, 0, 1], set = (x, y, l, z) => { out[0] = x; out[1] = y; out[2] = l; out[3] = z; };
    const cx = k => phone() ? W * .5 : k === 1 ? W * .27 : W * .735, cy = () => phone() ? H * .34 : H * .5;
    /* lines at even distances round one point, or two, or four, as they would lie on a map. There are always four; at first they stand on one spot. Worked out when needed, once */
    const NEED = [[[0, 0], [0, 0], [0, 0], [0, 0]], [[-.36, -.3], [-.36, -.3], [.34, .34], [.34, .34]], [[-.56, .17], [-.09, -.48], [.48, -.11], [.13, .47]]], WIDE = [1.02, .68, .56], SAME = [.125, .062, 0], LINES = 8, BIT = 40, STEP = 14, SOFT = .09, at = [0, 0], MAPS = [];
    const where = v => { v = Math.min(1.9999, Math.max(.03, v)); const c = Math.floor(v), f = Math.max(.02, v - c); return [NEED[c].map((a, h) => [mix(a[0], NEED[c + 1][h][0], f), mix(a[1], NEED[c + 1][h][1], f)]), mix(WIDE[c], WIDE[c + 1], f), mix(SAME[c], SAME[c + 1], f)]; };
    const map = n => MAPS[n] ||= (() => { const [P, wide, same] = where(n / STEP), RAYS = 180, T = new Float32Array(4 * LINES * (BIT + 1) * 2);
      P.forEach(([ox, oy], h) => { const line = Array.from({ length: LINES }, () => []);
        for (let r = 0; r < RAYS; r++) { const a = r / RAYS * TAU, ux = Math.cos(a), uy = Math.sin(a); let k = 0, was = 0; for (let e = .02; e < 1.4 && k < LINES; e += .02) { const X = ox + ux * e, Y = oy + uy * e; let v = 0, own = true; for (let j = 0; j < 4; j++) { const d = Math.hypot(X - P[j][0], Y - P[j][1]); if (d < e - 1e-6) own = false; v += Math.exp(-d / SOFT); } if (!own) break; /* from here on it is nearer to another point, which draws it */ const d = same - SOFT * Math.log(v); for (; k < LINES; k++) { const at = wide * (k + 1.4) / (LINES + .4); if (d < at) break; const x = e - .02 * cl((d - at) / Math.max(1e-6, d - was)); line[k].push([r, ox + ux * x, oy + uy * x]); } was = d; } }
        line.forEach((L, k) => { if (!L.length) return; /* start after the gap, then the same number of steps along it, all as long */ let g = 0, big = 0; for (let i = 0; i < L.length; i++) { const d = (L[i][0] - L[(i || L.length) - 1][0] + RAYS) % RAYS || RAYS; if (d > big) { big = d; g = i; } } L = L.slice(g).concat(L.slice(0, g)); if (big < 3) L.push(L[0]); const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][1] - L[i - 1][1], L[i][2] - L[i - 1][2])); const all = S[S.length - 1]; let i = 1;
          for (let b = 0; b <= BIT; b++) { const w = all * b / BIT; while (i < L.length - 1 && S[i] < w) i++; const o = L[i - 1] || L[0], z = L[i] || o, f = S[i] > S[i - 1] ? cl((w - S[i - 1]) / (S[i] - S[i - 1])) : 0, q = ((h * LINES + k) * (BIT + 1) + b) * 2; T[q] = mix(o[1], z[1], f); T[q + 1] = mix(o[2], z[2], f); } }); }); return T; })();
    /* every line gets as many grains as it is long */
    const LONG = Array.from({ length: LINES }, (_, k) => k === LINES - 1 ? LINES * 1.7 : k + 2), ALL = LONG.reduce((a, b) => a + b); G.forEach(g => { let v = g.u * ALL, k = 0; while (k < LINES - 1 && v >= LONG[k]) v -= LONG[k++]; g.k = k; g.f = cl(v / LONG[k]); });
    const spot = (g, need, v) => { const h = g.i & 3; if (need) { const p = where(v)[0][h], e = Math.sqrt(g.b) * .056, a = g.a * TAU; at[0] = p[0] + Math.cos(a) * e; at[1] = p[1] + Math.sin(a) * e; return; }
      const n = Math.min(2 * STEP - .001, v * STEP), m = Math.floor(n), f = n - m, A = map(m), B = map(m + 1), b = Math.min(BIT - .001, g.f * BIT), c = Math.floor(b), w = b - c, q = ((h * LINES + g.k) * (BIT + 1) + c) * 2; at[0] = mix(mix(A[q], A[q + 2], w), mix(B[q], B[q + 2], w), f); at[1] = mix(mix(A[q + 1], A[q + 3], w), mix(B[q + 1], B[q + 3], w), f); };
    const DO = {
      /* one thing, and nothing round it. What it is made of waits inside */
      field(g) { const e = Math.sqrt((g.i + .5) / N) * R * .86, a = g.i * 2.39996323; set(cx(0) + Math.cos(a) * e, cy() * .84 + Math.sin(a) * e, 0, .8); },
      /* the one turns out to be made of many: two groups, in turns, each with a place of its own, going slowly round together */
      room(g, q, t) { const i = g.i, e = Math.sqrt((i + .5) / N) * R * 1.16, a = i * 2.39996323 + t * .035, wave = .5 + .5 * Math.sin(e / R * 7 - t * .9); const k = 1 - so(cl(q * 2.4 - .1 - g.c * .3)), full = R * 1.16 * 1.9 / Math.sqrt(N) * 1.25 / g.r; set(cx(1) + Math.cos(a) * e, cy() + Math.sin(a) * e, mix(i % 2 ? .28 + wave * .3 : .75 + wave * .25, 1, k), mix((i % 2 ? .8 : 1.05) + wave * .55, full, k)); },
      still(g, q, t) { DO.room(g, 1, t); },
      /* what is needed stands there first: one point, then two, then four. The form is whatever lies round them, and follows when they change */
      whole(g, q, t) { const need = g.i % 9 === 0, last = g.k === LINES - 1, far = need ? 0 : 1 - so(cl((q - .04 - g.c * .09) / .2)); spot(g, need, so(cl((q - .3) / .2)) + so(cl((q - .6) / .24)));
        const w = 1 + far * ((g.b - .5) * .5 + g.c * g.c * .35), tw = far * (.4 + g.a * .5), c = Math.cos(tw), n = Math.sin(tw), x = at[0], y = at[1]; set(cx(2) + (x * c - y * n) * w * R, cy() + (x * n + y * c) * w * R, need ? 1 : mix(last ? .95 : .34 + g.k * .035 + g.b * .2, .12 + g.c * .3, far), need ? 1.05 : mix(last ? 1.3 / g.r : .72 + g.c * .35, .8, far)); },
      /* many rings at once; one after the other goes into the one that is right, until there is a single clear line */
      quiet(g, q, t) { const n = 9, k = Math.floor(g.b * n), stay = k === 4, gone = stay ? 1 : so(cl((q * 1.5 - [0, 5, 2, 7, 0, 6, 3, 1, 4][k] * .1 - g.c * .05) / .24)), e = R * mix(.22 + k * .145, .8 + (g.c - .5) * .008, gone), a = g.i * 2.39996323 + (1 - gone) * (k % 2 ? 1 : -1) * t * .05 * (1 + k * .1); set(cx(3) + Math.cos(a) * e, cy() + Math.sin(a) * e, mix(.62, .95, gone), mix(.9, 1.25 / g.r, gone)); },
      /* that line, and more inside it. Something presses on them from outside, goes round and lets go; they give way together, none breaks, and they are round again */
      care(g, q, t) { const n = 11, k = Math.min(n - 1, Math.floor((Math.sqrt(1 + 4 * g.u * n * (n + 1)) - 1) / 2)), d = (k + 1) / n, cnt = N * 2 * (k + 1) / (n * (n + 1)), a = (g.i - N * k * (k + 1) / (n * (n + 1)) + (g.a - .5) * .5) / cnt * TAU, h = so(cl(q / .28)) * (1 - so(cl((q - .62) / .32)));
        const from = -.85 + so(cl((q - .1) / .7)) * 1.25, w = Math.atan2(Math.sin(a - from), Math.cos(a - from)), e = R * (.1 + d + (g.c - .5) * .01) * (1 + h * d * (.1 * (1 - Math.exp(-w * w * .5)) - .36 * Math.exp(-w * w / .55)) + .004 * Math.sin(a * 3 + t * .4) * d); set(cx(4) + Math.cos(a) * e, cy() + Math.sin(a) * e, k === n - 1 ? .95 : .4 + d * .3 + g.b * .15, k === n - 1 ? 1.3 / g.r : .7 + g.c * .3); }
    };
    const ACT = ["field", "room", ...(M ? ["still"] : []), "whole", "quiet", "care"]; const near = [0, 0, 0, 1];
    const frame = t => { requestAnimationFrame(frame); const dt = Math.min(50, t - (last || t)) / 1000; last = t; if (!seen) return; born ||= t; const T = calm ? 6 : (t - born) / 1000 + 4;
      const [pp, k, q0] = place(); p = pp; const f = p - k, A = DO[ACT[k]], B = DO[ACT[Math.min(k + 1, ACT.length - 1)]], one = so(cl((T - 4.5) / 1.6)), q = calm ? 1 : q0;
      step = Math.sqrt(W * H / N) * 1.02; cols = Math.ceil(W / step); rows = Math.ceil(H / step);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#fff"; const first = t === born;
      for (const g of G) { A(g, q, T, one); if (f > 0) { const x = out[0], y = out[1], l = out[2], z = out[3], m = so(cl((f - g.c * .34) / .62)); B(g, 0, T, one); out[0] = mix(x, out[0], m); out[1] = mix(y, out[1], m); out[2] = mix(l, out[2], m); out[3] = mix(z, out[3], k ? m : Math.pow(m, 12)); }
        const e = first || calm ? 1 : 1 - Math.exp(-dt * g.w), dx = g.x - mx, dy = g.y - my, h = dx * dx + dy * dy < 16900 ? 1 - Math.hypot(dx, dy) / 130 : 0; g.x += (out[0] - g.x) * e; g.y += (out[1] - g.y) * e; g.l += (out[2] - g.l) * e; g.z += (out[3] * (1 + h * 1.1) - g.z) * (first ? 1 : .16);
        if (g.l < .02) continue; const r = (k + f < .5 ? mix(1.05, g.r, cl(f * 2)) : g.r) * g.z; ctx.globalAlpha = Math.min(1, g.l + h * .35); if (r < 1.1) ctx.fillRect(g.x - r, g.y - r, r * 2, r * 2); else { ctx.beginPath(); ctx.arc(g.x, g.y, r, 0, TAU); ctx.fill(); } }
      const left = 1 - so(cl(p * 1.15)), rr = R * .92 * one * mix(1.16 / .92, 1, left), la = p < 1 ? 1 : 0; /* once it is there, the grains under it are as large as the gaps between them; then they draw in */ if (one > 0 && la > .003) { ctx.globalAlpha = la; ctx.beginPath(); ctx.arc(mix(cx(1), cx(0), left), mix(cy(), cy() * .84, left), rr, 0, TAU); ctx.fill(); } };
    requestAnimationFrame(frame);
  }
})();
