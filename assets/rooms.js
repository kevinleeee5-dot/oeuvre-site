/* Services: one big disc, always on the screen; scrolling rolls it, and each discipline opens out of its middle. Studio: one crowd of grains that does what the words say. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), so = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, wheel = $("#wheel"), cv = $("#grains"), stay = $(".stay"), stops = $$(".over > *");
  /* where we are, in stops: 0 the opening, 1 the first after it … and how far through the present one. A stop is reached when it fills the screen */
  let H = 0, W = 0, at = []; const measure = () => { W = innerWidth; H = stay.clientHeight; at = stops.map(e => { const r = e.getBoundingClientRect(); return [r.top + scrollY, r.height]; }); };
  const place = () => { const y = scrollY; let k = 0; while (k < at.length - 1 && y >= at[k + 1][0]) k++; const [a, h] = at[k], hold = Math.max(0, h - H), q = hold ? cl((y - a) / hold) : 1, over = k < at.length - 1 ? cl((y - a - hold) / Math.min(h, H)) : 0; return [k + over, k, q]; };
  measure(); addEventListener("resize", measure); addEventListener("load", measure); if (document.fonts) document.fonts.ready.then(measure);
  let seen = true; new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(stay);

  window.ROOM = { calm, place, seen: () => seen, dims: () => { measure(); return [W, H]; } };   // for a page with a picture of its own (hands.js)

  /* words go out before they reach the menu; on a phone, before they reach the picture */
  const lines = $$(".say1, .sv .in > *, .pr .in > *, .who p, .manifesto > *, .ai0 > *, .jobs > *");
  const dim = () => { const wide = W > 760, T = lines.map(e => e.getBoundingClientRect().top); lines.forEach((e, i) => { if (T[i] > -H * .3 && T[i] < H * 1.2) e.style.opacity = (wide ? cl((T[i] - 64) / 80) : cl((T[i] - H * .4) / (H * .11))).toFixed(3); }); };
  addEventListener("scroll", dim, { passive: true }); addEventListener("resize", dim); dim();

  if (wheel) {
    const F = $$(".f", wheel), film = $("video", wheel), n = F.length; let p = null, spin = 0, last = 0, was = "";
    /* a picture opens only once it is here; until then the one before it stays. A lost one is asked for again */
    const here = F.map(f => !$("img, video", f)), got = i => { here[i] = true; was = ""; };
    F.forEach((f, i) => { const e = $("img, video", f); if (!e) return; const src = e.poster || e.src, get = n => { const m = !n && !e.poster ? e : new Image(); if (m !== e) m.src = src + (n ? "?" + n : ""); m.decode().then(() => { if (n) { if (e.poster) e.poster = m.src; else e.src = m.src; } got(i); }).catch(() => { if (n < 3) setTimeout(get, 900 * (n + 1), n + 1); }); }; get(0); });
    const frame = t => { requestAnimationFrame(frame); const dt = Math.min(50, t - last); last = t; if (!seen) return;
      const to = place()[0]; p = p === null || calm ? to : p + (to - p) * (1 - Math.exp(-dt * .009)); if (Math.abs(to - p) < .0004) p = to; if (!calm) spin += dt * .012;
      const key = p.toFixed(4); if (key === was && !(p > n - 2 && p < n)) return; was = key;
      /* the opening is the first disc seen from very near; it draws back as the first discipline arrives */
      const near = so(cl(1 - p)) * (W > 760 ? 1 : .45); wheel.style.transform = `translate3d(${(near * W * .115).toFixed(1)}px,${(near * H * .08).toFixed(1)}px,0) scale(${(1 + near * .5).toFixed(4)})`;
      F.forEach((f, i) => { const k = Math.max(0, p - 1), o = !here[i] ? 0 : i ? cl((k - i + 1 - .12) / .76) : 1, gone = i < n - 1 && k - i >= .9 && here[i + 1]; f.style.visibility = o > 0 && !gone ? "visible" : "hidden"; if (o <= 0 || gone) return;
        f.style.clipPath = o < 1 ? `circle(${(so(o) * 50.2).toFixed(2)}% at 50% 50%)` : "none"; const c = f.firstElementChild; if (c) c.style.transform = `rotate(${((i - (i ? k : p - 1)) * 64 + (f.dataset.spin ? spin : 0)).toFixed(2)}deg)`; });
      if (film) { if (p > 2.4 && !film.src && !calm) { film.preload = "auto"; film.src = film.dataset.src; } const on = p > 4 - .9 && p < 4.95; if (on && film.paused && !calm) { if (!film.src) film.src = film.dataset.src; film.play().catch(() => {}); } else if (!on && !film.paused) film.pause(); } };
    requestAnimationFrame(frame);
  }

  if (cv) {
    const ctx = cv.getContext("2d"), N = W < 760 ? 1700 : 3400; let R = 0, dpr = 1, p = null, last = 0, born = 0, mx = -1e4, my = -1e4; const TAU = Math.PI * 2;
    /* a repeatable crowd: the same on every visit, no two alike in size, weight or speed */
    let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; const G = Array.from({ length: N }, (_, i) => ({ i, u: i / N, a: rnd(), b: rnd(), c: rnd(), w: 2.2 + rnd() * rnd() * 9, r: .75 + rnd() * rnd() * 1.45, x: 0, y: 0, z: 0, l: 0 }));
    const fit = () => { dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); R = W < 760 ? Math.min(W * .36, H * .2) : Math.min(H * .34, W * .24); }; fit(); addEventListener("resize", () => { measure(); fit(); });
    if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", e => { mx = e.clientX; my = e.clientY; }, { passive: true });
    const phone = () => W < 760, M = $(".manifesto") ? 1 : 0; let cols = 0, rows = 0, step = 0;
    /* what the crowd does at every stop. out: x, y, how bright, how big */
    const out = [0, 0, 0, 1], set = (x, y, l, z) => { out[0] = x; out[1] = y; out[2] = l; out[3] = z; };
    const cx = k => phone() ? W * .5 : k === 1 ? W * .27 : W * .735, cy = () => phone() ? H * .34 : H * .5;
    /* one piece, whole. The grains know where it is light and where it is dark, so they already draw it before the picture is there; both turn together */
    const PIE = new Image(), LUM = 128; let lum = null; PIE.src = "/assets/work/m/disc-stillora-silver-" + (W < 760 ? 960 : 1400) + ".webp"; PIE.decode().then(() => { const c = document.createElement("canvas"); c.width = c.height = LUM; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(PIE, 0, 0, LUM, LUM); const d = x.getImageData(0, 0, LUM, LUM).data; lum = Array.from({ length: LUM * LUM }, (_, i) => d[i * 4] / 255); PIE.ok = true; }).catch(() => {});
    const turn = t => t * .06, at = v => Math.min(LUM - 1, Math.max(0, Math.round((v * .5 + .5) * (LUM - 1)))), light = (a, e) => { if (!lum) return .5; return lum[at(Math.sin(a) * e) * LUM + at(Math.cos(a) * e)]; };
    const picture = (k, al, t) => { if (!PIE.ok || al <= 0) return; const r = R * 1.12; ctx.save(); ctx.globalAlpha = al; ctx.translate(cx(k), cy()); ctx.rotate(turn(t)); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip(); ctx.drawImage(PIE, -r, -r, r * 2, r * 2); ctx.restore(); };
    const DO = {
      /* one thing, and nothing round it. What it is made of waits inside */
      field(g) { const e = Math.sqrt((g.i + .5) / N) * R * .86, a = g.i * 2.39996323; set(cx(0) + Math.cos(a) * e, cy() * .84 + Math.sin(a) * e, 0, .8); },
      /* the one turns out to be made of many: two groups, in turns, each with a place of its own, going slowly round together */
      room(g, q, t) { const i = g.i, e = Math.sqrt((i + .5) / N) * R * 1.16, a = i * 2.39996323 + t * .035, wave = .5 + .5 * Math.sin(e / R * 7 - t * .9); const k = 1 - so(cl(q * 2.4 - .1 - g.c * .3)), full = R * 1.16 * 1.9 / Math.sqrt(N) * 1.25 / g.r; set(cx(1) + Math.cos(a) * e, cy() + Math.sin(a) * e, mix(i % 2 ? .28 + wave * .3 : .75 + wave * .25, 1, k), mix((i % 2 ? .8 : 1.05) + wave * .55, full, k)); },
      still(g, q, t) { DO.room(g, 1, t); },
      /* loose at first, then every grain comes in to its own place and the piece is there, complete */
      whole(g, q, t) { const e = Math.sqrt((g.i + .5) / N), a = g.i * 2.39996323, far = 1 - so(cl((q * 2.2 - g.c * .3) / .7)), r = R * 1.12 * e * (1 + far * (.04 + g.b * g.b * .5)), b = a + turn(t) + far * (.5 + g.a * .5), v = light(a, e), over = 1 - so(cl((q - .52) / .3)) * .92; set(cx(2) + Math.cos(b) * r, cy() + Math.sin(b) * r, mix(.05 + v * 1.15, .3 + g.c * .5, far) * over, mix(.6 + v * 1.1, .95, far)); },
      /* many rings at once; one after the other goes, until what is left is enough */
      quiet(g, q, t) { const n = 9, k = Math.floor(g.b * n), stay = k === 4, gone = stay ? 0 : so(cl((q * 1.35 - (stay ? 9 : [0, 5, 2, 7, 0, 6, 3, 1, 4][k]) * .1) / .22)), e = R * (.22 + k * .145), a = g.a * TAU + (k % 2 ? 1 : -1) * t * .05 * (1 + k * .1); set(cx(3) + Math.cos(a) * e * (1 + gone * .16), cy() + Math.sin(a) * e * (1 + gone * .16), (stay ? .95 : .7) * (1 - gone), stay ? .9 + q * .25 : .9); },
      /* the piece from before, whole, inside the one line that was left; it goes on turning */
      care(g, q, t) { const ring = g.b < .34, a = g.a * TAU + t * .05, e = ring ? R * (1.3 + (g.c - .5) * .012) : Math.sqrt(g.c) * R * 1.08; set(cx(4) + Math.cos(a) * e, cy() + Math.sin(a) * e, ring ? .95 : .3 * (1 - cl(q * 6)), ring ? .95 : .8); }
    };
    const ACT = ["field", "room", ...(M ? ["still"] : []), "whole", "quiet", "care"]; const near = [0, 0, 0, 1];
    const frame = t => { requestAnimationFrame(frame); const dt = Math.min(50, t - (last || t)) / 1000; last = t; if (!seen) return; born ||= t; const T = calm ? 6 : (t - born) / 1000 + 4;
      const [pp, k, q0] = place(); p = pp; const f = p - k, A = DO[ACT[k]], B = DO[ACT[Math.min(k + 1, ACT.length - 1)]], one = so(cl((T - 4.5) / 1.6)), q = calm ? 1 : q0;
      step = Math.sqrt(W * H / N) * 1.02; cols = Math.ceil(W / step); rows = Math.ceil(H / step);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#fff"; const first = t === born;
      for (const g of G) { A(g, q, T, one); if (f > 0) { const x = out[0], y = out[1], l = out[2], z = out[3], m = so(cl((f - g.c * .34) / .62)); B(g, 0, T, one); out[0] = mix(x, out[0], m); out[1] = mix(y, out[1], m); out[2] = mix(l, out[2], m); out[3] = mix(z, out[3], k ? m : Math.pow(m, 12)); }
        const e = first || calm ? 1 : 1 - Math.exp(-dt * g.w), dx = g.x - mx, dy = g.y - my, h = dx * dx + dy * dy < 16900 ? 1 - Math.hypot(dx, dy) / 130 : 0; g.x += (out[0] - g.x) * e; g.y += (out[1] - g.y) * e; g.l += (out[2] - g.l) * e; g.z += (out[3] * (1 + h * 1.1) - g.z) * (first ? 1 : .16);
        if (g.l < .02) continue; const r = (k + f < .5 ? mix(1.05, g.r, cl(f * 2)) : g.r) * g.z; ctx.globalAlpha = Math.min(1, g.l + h * .35); if (r < 1.1) ctx.fillRect(g.x - r, g.y - r, r * 2, r * 2); else { ctx.beginPath(); ctx.arc(g.x, g.y, r, 0, TAU); ctx.fill(); } }
      const w3 = ACT.indexOf("whole"), w5 = ACT.length - 1; if (k >= w3) picture(2, (k === w3 ? so(cl((q - .52) / .3)) : 1) * (1 - so(cl((p - w3 - .1) / .4))), T);
      picture(4, k === w5 ? so(cl(.35 + q * 5)) : so(cl((p - w5 + .3) / .3)) * .35, T);
      const left = 1 - so(cl(p * 1.15)), rr = R * .92 * one * mix(1.16 / .92, 1, left), la = p < 1 ? 1 : 0; /* once it is there, the grains under it are as large as the gaps between them; then they draw in */ if (one > 0 && la > .003) { ctx.globalAlpha = la; ctx.beginPath(); ctx.arc(mix(cx(1), cx(0), left), mix(cy(), cy() * .84, left), rr, 0, TAU); ctx.fill(); } };
    requestAnimationFrame(frame);
  }
})();
