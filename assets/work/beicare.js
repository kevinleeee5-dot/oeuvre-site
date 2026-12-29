/* BeiCare, opened. One sign carries the whole page: a solid dot is the AI, an open ring is you. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => t * t * (3 - 2 * t), ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const seg = (u, a, b) => clamp((u - a) / (b - a)), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* the panels are cut from the real screen: x, y, w, h on it, and how far out each one hangs. From one place only they are a whole screen */
  const SW = 1600, SH = 1162, CUT = [
    { n: "head", b: [0, 0, 1600, 125], z: -3.3 }, { n: "prep", b: [19, 145, 904, 782], z: 0.1, at: [.5, .36], ph: [.64, .222, 1.38, -.2] }, { n: "materials", b: [933, 145, 646, 391], z: 0.05, at: [.835, .255], ph: [.36, .52, 1.75, .25] },
    { n: "shelf", b: [933, 536, 646, 391], z: 0.72, at: [.72, .66], ph: [.62, .83, 1.36, .75] }, { n: "stock", b: [19, 937, 909, 207], z: -2.2 }, { n: "month", b: [928, 937, 651, 207], z: -1.5 } ];
  /* one receipt. Every step and the confirmation exist in the app; the data is made up */
  const ROWS = [["Rosehip", "1,000 ml"], ["Olibanum", "50 ml"], ["Amber Pump", "100"]];

  const body = () => `
  <div class="bc">
    <section class="net"><div class="pin">
      <div class="flood"></div>${BC_FIRST.html()}
      <div class="space"><div class="app"><img class="whole" src="/assets/work/m/bc-land.webp" alt="The BeiCare app, with demo data">${CUT.map(c => `<canvas class="cut" aria-hidden="true" style="width:${c.b[2]}px;height:${c.b[3]}px"></canvas>`).join("")}</div></div>
      <div class="you"><span>Human</span></div><div class="dot"><b>AI</b><canvas></canvas></div><canvas class="weave" aria-hidden="true"></canvas>
      <div class="hand"><div class="rows">${ROWS.map(r => `<p><span>${r[0]}</span><span>${r[1]}</span><i></i></p>`).join("")}<p class="tell" aria-live="polite"></p></div><button class="ring"><span>Stock in</span></button></div>
      <div class="cp c1 say"><h2 class="big"><i class="nb">AI joins</i> <i class="nb">the business.</i></h2><p class="bt">We brought the daily operations of a skincare brand into one app, giving AI the knowledge and tools to take part in real work.</p></div>
      <div class="cp cb"><h2 class="big"><i class="nb">From receipt</i> <i class="nb">to stock.</i></h2><p class="bt">Photograph a supplier receipt. AI reads it and fills in the stock entry. You check it, then tap Stock in.</p></div>
      <p class="bt fine note">The real steps in the app, drawn with <span class="mu">made-up</span> data.</p>
      <div class="cp c2"><h2 class="big"><span><b>One business.</b></span> <span>Shared intelligence.</span></h2><div class="sw"><p class="bt">See <i class="w">what is ready</i>, <i class="w">what is running low</i> and <i class="w">what is getting old</i>. AI can read the products, recipes, materials and current batch.</p></div></div>
    </div></section>

    <section class="real">
      <div class="rt"><div><h2 class="big"><i class='nb'>Help while</i> <i class='nb'>you make it.</i></h2><p class="bt">The app shows what to weigh next. Ask AI to check the batch: OK, Watch or Problem.</p></div>
        <dl class="facts"><div><dt>Client</dt><dd>BeiCare, a New&nbsp;Zealand skincare brand</dd></div>
        <div><dt>Work</dt><dd>Product design, software development, AI integration, business systems</dd></div>
        <div><dt>Now</dt><dd><a href="https://apps.apple.com/nz/app/beicare/id6841932445">On the App Store for iPad</a></dd></div></dl></div>
      <div class="stage"><div class="show"><div class="beat"><ol>${["Start a batch", "Weigh ingredients", "Complete production", "Prepare the label"].map(x => `<li>${x}</li>`).join("")}</ol>
        <p class="bt fine">The real app with its demo data. The brand and numbers are made up.</p></div>
      <div class="cam"><video src="/assets/work/m/bc-batch.mp4" poster="/assets/work/m/bc-weigh.jpg" muted loop playsinline preload="metadata" data-v aria-label="Making one batch in the app, from start to label"></video></div></div></div>
    </section>

    <section class="yours" style="height:150vh"><div class="pin"><div class="burst"></div><div class="hole"><h2 class="big"><i class='nb'>Your business.</i> <i class='nb'>Your own AI.</i></h2>
      <div class="end"><p class="bt">We design and build digital systems around the way your business works, with AI taking part in everyday operations.</p><a class="cta-link" href="/contact/"><span>Let’s talk about your business</span><span class="arr" aria-hidden="true">→</span></a></div></div><canvas class="dust" aria-hidden="true"></canvas></div></section>
  </div>`;

  /* ---------- grains: the marks of the site's own wordmark. They appear only where information changes hands ---------- */
  const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const sheet = (c, w, h) => { const d = Math.min(2, devicePixelRatio || 1, Math.max(1, Math.sqrt(5e6 / (w * h)))), W = Math.round(w * d), H = Math.round(h * d); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.lineWidth = 1.1; g.lineCap = "round"; return g; };
  const ink = (g, list) => { for (const hi of [0, 1]) { g.strokeStyle = hi ? "#fff" : "rgba(255,255,255,.62)"; g.beginPath(); for (let i = 0; i < list.length; i++) { if ((i % 5 === 0) !== !!hi) continue; const m = list[i]; g.moveTo(m[0], m[1]); g.lineTo(m[2], m[3]); } g.stroke(); } };

  /* the end: the ring lets its grains go, and as you scroll on they draw together into the question */
  let T = null; const redo = () => { T = null; }; if (document.fonts) { document.fonts.ready.then(redo); document.fonts.addEventListener("loadingdone", redo); }
  function letters(W, H) {
    const small = W <= 760, N = small ? 1500 : 3000, o = S.hole.getBoundingClientRect(), h = $("h2", S.hole), f = getComputedStyle(h), z = parseFloat(f.fontSize), c = document.createElement("canvas"); c.width = Math.ceil(W); c.height = Math.ceil(H); const g = c.getContext("2d", { willReadFrequently: true }), r = document.createRange(); g.font = `${f.fontWeight} ${z}px ${f.fontFamily}`; g.textBaseline = "alphabetic"; const mt = g.measureText("x"), up = mt.fontBoundingBoxAscent, dn = mt.fontBoundingBoxDescent;
    const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const t = w.currentNode; for (let i = 0; i < t.length; i++) { if (!t.data[i].trim()) continue; r.setStart(t, i); r.setEnd(t, i + 1); const b = r.getBoundingClientRect(); g.fillText(t.data[i], b.left - o.left, b.top - o.top + (b.height - up - dn) / 2 + up); } }
    const d = g.getImageData(0, 0, c.width, c.height).data, P = []; for (let y = 1; y < c.height; y += 2) for (let x = 1; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 140) P.push([x, y]);
    T = { W, H, z, p: P.length ? Array.from({ length: N }, (_, i) => P[Math.floor(rnd(i + .37) * P.length)]) : [] };
  }
  function gather(q, z, o, w, W, H) {
    const c = S.shed, f = seg(q, .3, .5); if (f <= 0 || z >= 1.18) { if (c.width && !S.bare) { c.getContext("2d").clearRect(0, 0, c.width, c.height); S.bare = true; } return; } S.bare = false; if (!T || T.W !== W || T.H !== H) letters(W, H);
    const g = sheet(c, W, H), out = [], M = Math.min(W, H), L = M * .2 * seg(q, .3, .6), inr = o - w, cx = W / 2, cy = H / 2, R = Math.hypot(W, H) / 2, l = clamp(T.z * .03, 1.6, 4.4); g.lineWidth = clamp(T.z * .011, 1, 2);
    T.p.forEach((p, i) => { if (rnd(i + .7) > f * (i < 620 ? 1.15 : seg(q, .45, .8))) return; const s = Math.pow(rnd(i + .1), 2.6), a = rnd(i) * 6.283 + s * (q - .3) * 1.1, r0 = Math.min(inr - s * L, R * (.12 + .82 * Math.sqrt(rnd(i + .55)))); if (r0 < 2) return;
      const d = p[0] / W * .5 + rnd(i + .23) * .22, at = v => { const e = soft(clamp((v - d * .55) / .56)), t = a + v * .9, k = Math.sin(e * 3.1416) * (rnd(i + .61) - .3) * M * .16, X = cx + Math.cos(t) * r0, Y = cy + Math.sin(t) * r0, dx = p[0] - X, dy = p[1] - Y, n = Math.hypot(dx, dy) || 1; return [mix(X, p[0], e) - dy / n * k, mix(Y, p[1], e) + dx / n * k, e]; };
      const hold = P => { if (q >= .9) return P; const X = P[0] - cx, Y = P[1] - cy, n = Math.hypot(X, Y), m = inr - 4; return n > m && m > 0 ? [cx + X / n * m, cy + Y / n * m, P[2]] : P; }, A = hold(at(z)); /* a grain that has arrived draws in, while the letter under it fills */ if (A[2] >= 1) { const m = l * .6 * (1 - seg(z - d * .55 - .56, .02, .2)); if (m > .15) out.push([A[0] - m, A[1] + m, A[0] + m, A[1] - m]); return; }
      if (z <= .02) { const m = 2 + rnd(i + .4) * 5, C = Math.cos(a), N = Math.sin(a); out.push([A[0], A[1], A[0] - C * m, A[1] - N * m]); return; }
      const B = hold(at(z - .012)), dx = A[0] - B[0], dy = A[1] - B[1], n = Math.hypot(dx, dy) || 1, m = clamp(n, 2, l * 3), h = soft(seg(A[2], .7, 1)), sg = dx - dy < 0 ? -1 : 1, X = mix(dx / n * m / 2, sg * l * .6, h), Y = mix(dy / n * m / 2, -sg * l * .6, h); out.push([A[0] - X, A[1] - Y, A[0] + X, A[1] + Y]); });
    ink(g, out);
  }

  let S = null;
  /* Scrolling does not drag the picture along; it starts it. Each part has a stretch of the page. Entering one sends the scene there, and it runs
     to its end by itself, forwards or back, from wherever it is and at the speed it already has */
  /* where each picture starts, in screens of scroll: one ordinary swipe from one to the next */
  const ZONE = [0, .06, .7, 1.34], LAST = 2.05;
  const glide = (o, to, dt, w) => { w *= 1 + .55 * Math.max(0, Math.abs(to - o.x) - 1); for (let n = Math.max(1, Math.ceil(dt / 8)), h = dt / 1000 / n; n--;) { o.v += (w * w * (to - o.x) - 2 * w * o.v) * h; o.x += o.v * h; } if (Math.abs(to - o.x) < .0004 && Math.abs(o.v) < .0004) { o.x = to; o.v = 0; } return o.x; };
  function mount(sc) {
    const q = s => $(s, sc), pin = q(".net .pin");
    S = { sc, pin, net: q(".net"), space: q(".space"), app: q(".app"), weave: q(".weave"), whole: q(".whole"), cuts: $$(".cut", sc), you: q(".you"), dot: q(".dot"), c1: q(".c1"), cb: q(".cb"), c2: q(".c2"), note: q(".note"), hand: q(".hand"), rows: $$(".rows p:not(.tell)", sc), bars: $$(".rows i", sc), tell: q(".tell"), ring: q(".hand .ring"), flood: q(".flood"), yours: q(".yours"), py: 0, away: false, hole: q(".hole"), ask: q(".hole h2"), stage: q(".stage"), film: q(".show .cam"), end: q(".end"), burst: q(".burst"), shed: q(".yours .dust"), fig: q(".fig"), t: 0, s: { x: 0, v: 0 }, f: { x: 0, v: 0 }, e: 0, p: 0, l: 0, yes: false };
    S.c2a = [$("h2 b", S.c2), $("h2 > span + span", S.c2)]; S.c2p = $(".sw p", S.c2); S.words = $$(".w", S.c2); S.n = { x: 0, v: 0 }; S.net.style.height = (LAST + 1) * 100 + "vh";
    /* each piece is painted once and then only moved */
    { const im = S.whole, cs = S.cuts; (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => cs.forEach((c, i) => { const b = CUT[i].b, r = im.naturalWidth / SW, w = Math.round(b[2] * r), h = Math.round(b[3] * r), g = c.getContext("2d"); c.width = w; c.height = h; g.beginPath(); g.roundRect ? g.roundRect(0, 0, w, h, 14 * r) : g.rect(0, 0, w, h); g.clip(); g.drawImage(im, -b[0] * r, -b[1] * r); })); }
    pointer(true); T = null; say(false);
    S.ring.addEventListener("click", () => { if (!S.yes) say(true); }); for (const k of ["pointerenter", "pointerleave"]) S.ring.addEventListener(k, e => { S.hot = k === "pointerenter" && e.pointerType === "mouse"; });
    /* scrolling to a part starts it, once: its lines rise, its rows are drawn, and the recording opens on its first step */
    const v = q(".show video"), see = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting && e.boundingClientRect.top > 0) return; see.unobserve(e.target); if (e.target.classList.contains("cam")) v.currentTime = 0; e.target.classList.add("seen"); }), { root: sc, rootMargin: "0px 0px -22% 0px" });
    if (!calm) for (const e of $$(".rt .big, .facts, .beat ol, .cam", sc)) { e.classList.add("cue"); see.observe(e); }
    const li = $$(".beat li", sc), AT = [0, 1.3, 7.2, 9.2], CAM = [[0, 1.52, .171, .07], [1.3, 1.72, 0, .22], [3.5, 2.2, .545, .403], [5.7, 1.72, 0, .22], [7.3, 1.98, .2475, .17], [9.4, 3.4, .706, .13]]; const mark = (_, m) => { const now = m && m.mediaTime !== undefined ? m.mediaTime : v.currentTime; /* on a phone the picture is cut to what the step is about */ const c = CAM.filter(c => now >= c[0]).pop() || CAM[0]; v.classList.toggle("ask", now >= 3.5 && now < 5.7); v.style.setProperty("--z", c[1]); v.style.setProperty("--x", c[2]); v.style.setProperty("--y", c[3]); const n = AT.filter(x => now >= x).length - 1; li.forEach((e, i) => e.classList.toggle("on", i === n)); }; mark(); if (v.requestVideoFrameCallback) { const next = (t, m) => { mark(t, m); if (v.isConnected) v.requestVideoFrameCallback(next); }; v.requestVideoFrameCallback(next); } else v.addEventListener("timeupdate", mark);
  }
  /* confirmed by a person, or not yet. Only what was confirmed turns lime: the three entries, the key, and what it let into the stock */
  const TELL = ["Nothing is in stock until you say so.", "In stock. You can still undo it."];
  function say(yes) {
    S.yes = yes; S.tell.textContent = TELL[+yes]; S.ring.disabled = yes;
  }
  const op = (e, v) => { e.style.opacity = v.toFixed(3); e.style.visibility = v < .005 ? "hidden" : ""; };
  /* a title comes up out of its own line and leaves upwards */
  const rise = (e, v, gone) => { e.style.visibility = v <= 0 || gone >= 1 ? "hidden" : ""; $$(".nb", e).forEach((n, i) => { const a = ease(clamp(v * 1.25 - i * .25)), b = ease(clamp(gone * 1.25 - i * .25)); n.style.transform = `translateY(${((1 - a) * 105 - b * 105).toFixed(2)}%)`; n.style.clipPath = `inset(${(b * 105 - 20 * (1 - b)).toFixed(1)}% -6% ${((1 - a) * 105 - 20 * a).toFixed(1)}% -6%)`; /* the last sliver of a line (the foot of a p) does not hang on alone */ n.style.visibility = a < .03 || b > .97 ? "hidden" : ""; }); const p = $(".bt", e); p.style.opacity = (seg(v, .45, 1) * (1 - seg(gone, 0, .5))).toFixed(3); };

  function step(y, dt, W, H) {
    if (!S) return; dt = Math.min(dt || 0, 60); const small = W <= 760 || (W <= 1100 && H > W), low = !small && H < 500, wait = S.sc.classList.contains("wait"), end = S.net.offsetHeight - H, yo = S.yours;
    /* the screen is turned or the window resized: the page stays in the scene it was in (a bar of the browser that comes and goes is not a turn) */
    if (S.H0 && (Math.abs(S.H0 - H) > 120 || S.W0 !== W && S.H0 !== H)) { const was = S.yl ?? y; y = was > S.end0 ? end + (was - S.end0) : was / S.H0 * H; S.sc.scrollTop = y; S.py = y; S.H0 = H; } S.H0 = S.H0 || H; S.W0 = W; S.end0 = end; S.yl = y;
    const on = Math.max(0, y) / H;
    let to = 0; ZONE.forEach((z, i) => { if (on >= z) to = i; }); S.aim = to; const s = calm ? S.s.x = to : glide(S.s, to, dt, 3.5);
    S.t = wait ? 0 : S.t + dt / 1000; const t = calm ? 99 : S.t;
    const lime = false, open = y < end + 4 || y > yo.offsetTop - 4; if (Math.abs(y - S.py) > 3) { S.away = y > S.py; S.py = y; } document.body.classList.toggle("bar-diff", !lime); document.body.classList.toggle("bar-dark", lime); document.body.classList.toggle("bar-away", !open && S.away);

    /* the end: it starts when the ring is in view, and runs to the question */
    { const near = y > yo.offsetTop - H * 1.1, go = y > yo.offsetTop - H * .3; S.e = calm ? +go : clamp(S.e + (go ? dt / 3400 : -dt / 2400)); if (near) { const k = -.6 + 2.2 * S.e, q = seg(k, -.6, .75), R = Math.hypot(W, H) / 2 + 6, r0 = small ? 26 : clamp(H * .042, 24, 64), o = mix(r0, R, Math.pow(seg(q, 0, .9), 2.2)), w = mix(o, 2, 1 - Math.pow(1 - seg(q, .02, .36), 3)), c = r => `circle(${Math.max(0, r).toFixed(1)}px at 50% 50%)`; S.burst.style.clipPath = c(o); S.hole.style.clipPath = q >= .9 ? "none" : c(o - w); op(S.burst, q >= .9 ? 0 : 1); const z = calm ? 2 : (k - .08) / .88; if (!calm) gather(q, z, o, w, W, H);
      { const a = (z - .7) / .275, b = (z - .56) / .275, x0 = S.ask.offsetLeft, m = b <= 0 ? "h" : a >= 1 ? "" : `linear-gradient(90deg,#000 ${(a * W - x0).toFixed(0)}px,transparent ${(b * W - x0).toFixed(0)}px)`; if (S.mask !== m) { S.mask = m; S.ask.style.visibility = m === "h" ? "hidden" : ""; S.ask.style.opacity = 1; S.ask.style.webkitMaskImage = S.ask.style.maskImage = m === "h" ? "" : m; } } const s1 = ease(seg(k, .84, 1.12)); S.end.style.setProperty("--a", s1); S.end.style.setProperty("--b", ease(seg(k, .92, 1.3))); S.end.style.setProperty("--c", ease(seg(k, 1, 1.42))); S.end.style.visibility = s1 > 0 ? "" : "hidden"; } }
    /* the film comes up to its place */
    { const st = S.stage.offsetTop + S.stage.offsetParent.offsetTop * (S.stage.offsetParent !== S.sc), k = calm || small ? 1 : glide(S.f, y > st - H * .72 ? 1 : 0, dt, 3.4); S.film.style.transform = k < 1 ? `translateY(${((1 - k) * H * .06).toFixed(1)}px) scale(${mix(.86, 1, k).toFixed(4)})` : ""; }
    /* the places of the letters are worked out ahead, in a quiet moment */
    if (!calm && !S.idle && (!T || T.W !== W || T.H !== H)) { S.idle = true; const own = S; (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => { own.idle = false; if (S === own && S.hole.isConnected) letters(W, H); }, { timeout: 1500 }); }
    if (y > S.net.offsetHeight) return;

    /* a little of the scroll is always felt, also where nothing is started */
    const g = clamp(W * .04, 16, 56), b = seg(s, 0, 1), d = soft(seg(s, 1, 1.62)), out = seg(s, 1.3, 2), join = seg(s, 2, 3), drift = on - ZONE[Math.min(3, to)];
    /* 2: the receipt is read once the picture stands, at its own pace; going back to the first picture it is unread again, faster, and going on it stays as it is. The tap runs the same way */
    const here = to === 1 && s > .82 && s < 1.2; S.p = calm ? BC_FIRST.DONE : clamp(S.p + (here ? 1.6 : to < 1 && s < 1.2 ? -7 : 0) * dt / 1000, 0, BC_FIRST.DONE); if (S.yes && (s < .62 || s > 1.62)) say(false); S.l = calm ? +S.yes : clamp(S.l + (S.yes ? dt / 1500 : -dt / 420)); /* once read, the lines keep going at the pace they were read at */ S.run = calm || S.p <= 0 ? 0 : S.p >= BC_FIRST.DONE ? (S.run || 0) + 1.6 * dt / 1000 : S.run || 0;
    const dot1 = small ? [W * .5, H * .36] : [W * .62, H * .46];
    let F = null; if (s < 1.66) F = BC_FIRST.draw(S.fig, t, W, H, small, low, g, calm, { b, d, p: S.p, run: S.run, lime: S.l, to: dot1, big: small ? W * .33 : H * .264, tell: TELL, hot: S.hot, held: s > 1.5 });
    /* the key is drawn in the picture; over it lies the one real button */
    const key = F && F.knob, show = key ? key[3] : 0; op(S.hand, show); if (show) { S.hand.style.transform = `translate(${key[0].toFixed(1)}px,${key[1].toFixed(1)}px)`; S.hand.style.setProperty("--kd", (key[2] * 2).toFixed(1) + "px"); }
    rise(S.c1, 1, calm ? b : seg(s, .04, .5)); rise(S.cb, seg(s, .5, .97), seg(s, 1.03, 1.42)); op(S.note, seg(s, .85, 1) * (1 - seg(s, 1, 1.12)));

    /* 3: the real app, hung in pieces at different distances. Only the place you look from changes */
    const vis = seg(s, 1.42, 1.72); op(S.space, vis); op(S.c2, seg(s, 1.6, 1.95)); if (s < 1.05) { op(S.dot, 0); op(S.you, 0); op(S.weave, 0); return; }
    const short = small && H < 720, yR = short ? 21 : small ? clamp(W * .066, 23, 46) : clamp(H * .041, 24, 58), room = low ? 10 : 24, t2 = low ? 62 : clamp(H * .098, 70, 120), sw = small ? W - g * 2 : Math.min(W * .63, (H - t2 - room - 14) * SW / SH), sh = sw * SH / SW, k = sw / SW, cx = small ? W / 2 : W - g - sw / 2, cy = small ? H * .13 + sh / 2 : Math.max(t2, (H - sh - room) / 2) + sh / 2;
    const J = ease(join), I = ease(out), far = 1 - soft(seg(s, 2.72, 3)), D = sw * 1.9, lean = calm ? 0 : Math.sin(t * .4) * .035, ry = mix(mix(-1.5, -.56, I) + lean - drift * .1, 0, J), rx = mix(mix(.5, .2, I), 0, J), zz = mix(mix(-3.4, small ? .16 : .3, I), 0, J) * sw, gx = mix(small ? W * .74 : W * .865, cx, J), gy = mix(small ? H * .36 : H * .5, cy, J);
    const cX = Math.cos(rx), sX = Math.sin(rx), cY = Math.cos(ry), sY = Math.sin(ry);
    S.space.style.perspective = D + "px"; S.space.style.perspectiveOrigin = `${gx}px ${gy}px`; S.app.style.transform = `translate3d(${gx.toFixed(2)}px,${gy.toFixed(2)}px,${zz.toFixed(2)}px) rotateX(${rx.toFixed(5)}rad) rotateY(${ry.toFixed(5)}rad)`;
    /* hung so that each piece covers its own place on the screen when seen from the front */
    const hang = (px, py, z) => { const zd = z * sw * far, m = (D - zd) / D; return [(px - SW / 2) * k * m, (py - SH / 2) * k * m, zd, m]; }, seen = q => { const x = q[0] * cY + q[2] * sY, z0 = q[2] * cY - q[0] * sY, y0 = q[1] * cX - z0 * sX, z1 = q[1] * sX + z0 * cX + zz, p = D / Math.max(60, D - z1); return [gx + x * p, gy + y0 * p, p]; };
    /* before that, three of them have a place of their own in the picture */
    const RY = -.56, RX = .2, ZZ = (small ? .16 : .3) * sw, GX = small ? W * .74 : W * .865, GY = small ? H * .36 : H * .5, place = (tx, ty, z) => { const Z = z * sw, c = Math.cos(RY), n = Math.sin(RY), C = Math.cos(RX), N = Math.sin(RX); let p = 1, X = 0, Y = 0; for (let i = 0; i < 6; i++) { X = ((tx - GX) / p - Z * n) / c; const z0 = Z * c - X * n; Y = ((ty - GY) / p + z0 * N) / C; p = D / Math.max(60, D - (Y * N + z0 * C + ZZ)); } return [X, Y]; };
    /* on a phone the title stands alone at the foot until its second line and its words come: until then the picture has their room, and nothing is left empty under the title */
    const line1 = S.c2a[0].parentNode, spare = small ? Math.max(0, S.c2.offsetHeight - line1.offsetTop - line1.offsetHeight) : 0, w2 = seg(s, 2.45, 2.85), down = spare * (1 - soft(seg(s, 2.3, 2.6))) * (1 - soft(clamp(S.n.x * 3))), tf = down > .05 ? `translateY(${down.toFixed(1)}px)` : ""; if (S.tf !== tf) S.c2.style.transform = S.tf = tf;
    const roof = 64, floor = S.c2.offsetTop + spare - 34, tallness = small ? clamp((floor - roof) / (W * 1.62), .68, .96) : 1, spot = c => small ? [c.ph[0] * W, mix(roof, floor, c.ph[1] + (W > 760 && c.ph[1] < .3 ? .035 : 0))] : low && c.n === "materials" ? [W * .8, H * .345] : [c.at[0] * W, c.at[1] * H];
    const hung = [], corner = (i, u, v) => { const q = hung[i]; return seen([q[0] + q[4] * u, q[1] + q[5] * v, q[2]]); };
    const mids = CUT.map((c, i) => { const cz = small && c.ph ? c.ph[3] : c.z, big = small && c.ph ? mix(c.ph[2] * tallness, 1, J) : 1, q = hang(c.b[0] + c.b[2] / 2, c.b[1] + c.b[3] / 2, cz), e = S.cuts[i]; if (!c.at) e.style.opacity = seg(J, .02, .3); if (c.at && J < 1) { const f = spot(c), o = place(f[0], f[1], cz); q[0] = mix(o[0], q[0], J); q[1] = mix(o[1], q[1], J); } e.style.transform = `translate(-50%,-50%) translate3d(${q[0].toFixed(2)}px,${q[1].toFixed(2)}px,${q[2].toFixed(2)}px) scale(${(k * q[3] * big).toFixed(5)})`; q[4] = c.b[2] / 2 * k * q[3] * big; q[5] = c.b[3] / 2 * k * q[3] * big; hung[i] = q; return seen(q); });
    S.whole.style.transform = `translate(-50%,-50%) scale(${k.toFixed(5)})`; op(S.whole, seg(s, 2.93, 2.995));
    /* the whole screen is there: what is ready, what is low and what is old step forward one after the other, with their words. On a phone the page goes up to them instead */
    const full = s > 2.996; S.look = full ? (S.look || 0) + dt / 1000 : 0; const phone = small && W <= 760, turn = calm || phone || !full ? 0 : S.look, lit = [1, 2, 3].map((_, n) => soft(seg(turn, .5 + n * 1.5, .95 + n * 1.5)) * (1 - soft(seg(turn, 1.8 + n * 1.5, 2.25 + n * 1.5)))), dim = Math.max(...lit, soft(seg(turn, .5, .95)) * (1 - soft(seg(turn, 4.8, 5.25))));
    if (full && !phone) { S.whole.style.opacity = (1 - .62 * dim).toFixed(3); S.cuts.forEach((e, i) => { const v = lit[i - 1] || 0, q = hung[i]; e.style.opacity = v ? "1" : "0"; if (v) e.style.transform = `translate(-50%,-50%) translate3d(${q[0].toFixed(2)}px,${q[1].toFixed(2)}px,1px) scale(${(k * (1 + .07 * v)).toFixed(5)})`; }); } else if (s > 1.4) S.cuts.forEach((e, i) => { if (CUT[i].at) e.style.opacity = ""; });
    S.words.forEach((e, n) => { e.style.color = lit[n] > .5 ? "#fff" : ""; });
    const near = calm ? +(phone && full) : phone ? glide(S.n, full && S.look > .5 ? 1 : 0, dt, 3.2) : 0, wide = (W - g * 2) / (646 * k), high = (S.c2.offsetTop - 72 - 22) / (937 * k), roomy = high > wide * .84, zoom = mix(1, roomy ? Math.min(wide, high) : wide, near), zx = cx + (1256 - SW / 2) * k, zy = cy - sh / 2, nx = mix(zx, W / 2, near), ny = mix(zy, 72, near), foot = roomy ? 937 : 541;
    S.space.style.transformOrigin = "0 0"; S.space.style.transform = near > 0 ? `translate(${(nx - zx * zoom).toFixed(2)}px,${(ny - zy * zoom).toFixed(2)}px) scale(${zoom.toFixed(5)})` : ""; S.whole.style.clipPath = near > 0 ? `inset(0 0 ${((SH - foot) * near).toFixed(1)}px 0 round 22px)` : ""; if (phone && full) S.cuts.forEach(e => { e.style.opacity = "0"; });
    const put = p => [nx + (p[0] - zx) * zoom, ny + (p[1] - zy) * zoom];
    /* the AI: what we flew up to. First it is on its own, then it has its place in the app */
    const tab = put([cx + (951 - SW / 2) * k, cy + (33 - SH / 2) * k]), a1 = F ? F.ai : [dot1[0], dot1[1], 0], r1 = short ? 13 : small ? 17 : clamp(H * .032, 18, 46), aim = small ? [g + r1 * 2.7, roof + r1 * 3.5] : [g + r1 * 2.6, H * .3], aiZ = small ? .1 : .16, aiW = [...place(aim[0], aim[1], aiZ), aiZ * sw], held = seen(aiW), stay = soft(seg(J, 0, .12)), alone = [mix(held[0], aim[0], stay), mix(held[1], aim[1], stay)], r2 = Math.max(small ? 7 : 10, 24 * k) * mix(1, .9, near) * zoom, hop = ease(seg(s, 1.5, 2)), A = s < 1.6 && F ? F.ai : [...dot1, S.big || 200]; if (F) S.big = F.ai[2]; const lane = Math.max(r2 + 6, cy - sh / 2 - r2 * 2.2), ax = mix(A[0], alone[0], hop), ay = mix(A[1], alone[1], hop), over = soft(seg(J, .04, .8)), da = small ? (J < .5 ? [ax, ay] : tab) : [mix(ax, tab[0], over), J < 1 ? mix(mix(ay, lane, soft(seg(J, 0, .3))), tab[1], soft(seg(J, .84, 1))) : tab[1]], dr = small && J >= .5 ? r2 : mix(mix(A[2], r1, hop), r2, small ? 0 : soft(seg(J, 0, .55)));
    op(S.dot, s > 1.5 ? small ? 1 - seg(J, .06, .3) + seg(J, .8, .98) : 1 : 0); S.dot.style.transform = `translate(${da[0].toFixed(1)}px,${da[1].toFixed(1)}px) scale(${(dr / 50).toFixed(4)})`; S.dot.firstChild.style.opacity = 1; { const c = Math.round(255 * (1 - seg(J, .5, .72))); S.dot.style.background = `rgb(${c},${c},${c})`; S.dot.firstChild.style.color = c > 128 ? "#000" : "#fff"; /* here the AI is a flat white disc and nothing round it: the grains it sits in belong to the first picture */ S.dot.lastChild.hidden = true; }
    /* you, in the middle of it. Once the app is whole there is nothing left to join, and the ring is the reader's own cursor */
    const youZ = small ? .2 : .26, mid = small ? [g + r1 * 2.7, roof + r1 * 7.2 + yR + clamp(H * .02, 8, 30)] : [W * .275, H * .3], youW = [...place(mid[0], mid[1], youZ), youZ * sw], yp = seen(youW); op(S.you, seg(s, 1.75, 2) * (1 - seg(J, .03, .22))); S.you.style.width = S.you.style.height = yR * 2 + "px"; S.you.style.transform = `translate(${(yp[0] - yR).toFixed(1)}px,${(yp[1] - yR).toFixed(1)}px)`;
    /* what makes it one business: every line ties one piece of data on a panel to another, in the same space as the panels */
    { const a = seg(s, 1.8, 2) * (1 - seg(s, 2.02, 2.2)); op(S.weave, a); if (s >= 1.66) { const c = S.fig.firstChild, x = c.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); /* and its words go with it, also when the page jumps here past the second picture (reduced motion) */ for (const e of S.fig.lastChild.children) if (e.style.opacity !== "0") e.style.opacity = "0"; } S.tie = a > 0 ? (S.tie || 0) + dt / 1000 : 0; if (a > 0) {
      const P = (i, x, y) => { const q = hung[i], b = CUT[i].b; return [q[0] + q[4] * (x - b[0] - b[2] / 2) / (b[2] / 2), q[1] + q[5] * (y - b[1] - b[3] / 2) / (b[3] / 2), q[2] + .003 * sw]; }, dd = D - zz, eye = [-sY * cX * dd, sX * dd, cY * cX * dd], free = (p, n) => { const q = [...p]; q.free = n; return q; }, AI = free(aiW, 1), YOU = free(youW, 2);
      /* materials go into what is prepared, what is prepared onto the shelf, and what is on the shelf back to what has to be bought; the AI reads them and tells you. They leave and land at the row they belong to, and travel where nothing is written */
      const L = 920, R0 = 1592, PL = 4, PR = 938, all = small ? [[P(2, R0, 379), P(1, PR, 669), W > 600 ? [.2, .12, .02] : [.28, .16, .02], W > 600 ? null : [.12, .2, .02]], [P(1, PL, 387), AI, [-.02, -.1, 0]], [P(2, L, 371), P(3, L, 746), [-.14, .02, .04]], [AI, YOU, [.12, 0, 0]], [P(3, R0, 746), P(2, R0, 440), [.1, -.1, 0]], [P(1, PL, 457), AI, [-.05, -.03, 0]]]
        : [[P(2, L, 301), P(1, PR, 457), [0, -.09, .02]], [P(1, PL, 387), AI, [0, -.17, .02]], [P(1, PL, 669), P(3, L, 746), [-.17, .07, .03]], [AI, YOU, [0, .08, 0]], [P(3, R0, 746), P(2, R0, 440), low ? [.12, -.02, 0] : [.05, -.01, 0]], [P(1, PL, 457), AI, [0, -.11, .02]], [P(2, L, 418), P(1, PR, 598), [0, -.03, .02]], [P(3, L, 836), AI, [-.04, .2, 0], [-.08, .16, 0]]];
      BC_FIRST.links(S.weave, S.tie, W, H, all.map((l, n) => ({ a: l[0], b: l[1], v: l[2], v2: l[3], wait: n * .4 })), seen, eye, [1, 2, 3].map(i => hung[i]), [[da[0], da[1], dr + 2], [yp[0], yp[1], yR]], sw, calm); } }
    S.c2a[0].style.opacity = mix(1, .3, w2); S.c2a[1].style.opacity = w2; op(S.c2p, w2);
  }
  /* the site's ring cursor is the reader: over the confirmation it takes the size of the button */
  let cur = null;
  function pointer(on) {
    if (!on) { if (cur) { cur.stop(); cur = null; } return; }
    if (cur || calm || document.querySelector(".dot-cursor") || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const mk = c => { const e = document.createElement("div"); e.className = c; e.setAttribute("aria-hidden", "true"); document.body.appendChild(e); return e; }, d = mk("dot-cursor"), dot = mk("cursor-dot"), ac = new AbortController(); let px = 0, py = 0, cx = 0, cy = 0, hot = null, seen = false, raf = 0;
    document.documentElement.classList.add("has-o");
    const tick = () => { let x = px, y = py; if (hot && hot.isConnected) { const a = hot.getBoundingClientRect(); x = a.left + a.width / 2; y = a.top + a.height / 2; } cx += (x - cx) * .3; cy += (y - cy) * .3; d.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`; raf = Math.abs(x - cx) + Math.abs(y - cy) > .2 || hot ? requestAnimationFrame(tick) : 0; };
    addEventListener("pointermove", e => { px = e.clientX; py = e.clientY; if (!seen) { cx = px; cy = py; seen = true; } const h = e.target.closest && e.target.closest("a,button"), ring = h && h.classList.contains("ring") && !h.disabled ? h : null; hot = ring;
      const z = ring ? ring.offsetWidth - 16 : 0; d.style.cssText += `;width:${z ? z + "px" : ""};height:${z ? z + "px" : ""};margin:${z ? -z / 2 + "px 0 0 " + -z / 2 + "px" : ""}`; d.classList.toggle("big", !!h && !ring); dot.classList.toggle("big", !!h && !ring); d.classList.add("on"); dot.classList.add("on"); dot.style.transform = `translate3d(${px}px,${py}px,0)`; if (!raf) raf = requestAnimationFrame(tick); }, { passive: true, signal: ac.signal });
    document.documentElement.addEventListener("pointerleave", () => { d.classList.remove("on"); dot.classList.remove("on"); }, { signal: ac.signal });
    cur = { stop() { ac.abort(); cancelAnimationFrame(raf); d.remove(); dot.remove(); document.documentElement.classList.remove("has-o"); } };
  }
  window.BEICARE = { body, mount, step, off() { S = null; BC_FIRST.off(); pointer(false); } };
})();
