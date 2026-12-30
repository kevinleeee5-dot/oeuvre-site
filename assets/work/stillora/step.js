/* One push, one piece of the story. The page is not dragged along by the wheel: a push only sets off the next piece, which then plays by itself, at its own pace, to where it comes to rest.
   Another push while it plays carries it further without a stop; a push the other way takes it back. The scroll position is moved along, so the bar, a reload and a link still work.
   With reduced motion nothing of this is used and the page scrolls as any other. */
const STEP = (() => { "use strict";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  const $ = s => document.querySelector(s), H = () => innerHeight, end = () => document.documentElement.scrollHeight - H();
  const at = (s, u) => () => { const e = $(s); return Math.min(end(), e.offsetTop + u * H()); };
  /* where it comes to rest, and how long the way there takes, in seconds */
  const stops = [...(window.DREAMSTOPS || [{ y: () => 0, s: 1.4 }]),
    { n: "time", y: at(".time", 4.85), s: 4.8 }, { n: "why", y: at(".why", 1.75), s: 2 },
    { n: "tree", y: at(".worlds", .9), s: 1.7 }, { n: "lupins", y: at(".worlds", 1.9), s: 1.7 }, { n: "stage", y: at(".worlds", 2.9), s: 1.7 },
    { n: "round", y: at(".type", 1.75), s: 3.6 }, { n: "name", y: at(".type", 4.91), s: 5.8 },
    { n: "coat", y: at(".site", 1.3), s: 2.6 }, { n: "film", y: at(".site", 2.5), s: 1.7 }, { n: "play", y: at(".site", 4), s: 2 }, { n: "shop", y: at(".site", 5.3), s: 1.8 },
    { n: "chair", y: at(".end", 1.3), s: 2 }, { n: "last", y: at(".end", 2.8), s: 2.2 }];
  let i = 0, run = null, set = -1, sinceGo = -1e9, moved = 0, raf = 0;
  const near = y => { let b = 0; stops.forEach((s, k) => { if (Math.abs(s.y() - y) < Math.abs(stops[b].y() - y)) b = k; }); return b; };
  const put = y => { set = y; scrollTo({ top: y, behavior: "instant" }); };
  /* off at once, long and soft at the end; whatever speed there was is taken over */
  const E = s => (s * s * s - 2 * s * s + s) * .7 + (-2 * s * s * s + 3 * s * s), D = s => (3 * s * s - 4 * s + 1) * .7 + (-6 * s * s + 6 * s);
  const where = now => { const s = Math.min(1, (now - run.t) / run.T), c = run.b - run.a, x = run.v * run.T - c * .7; return { s, y: run.a + c * E(s) + x * s * Math.pow(1 - s, 3), v: (c * D(s) + x * (Math.pow(1 - s, 3) - 3 * s * Math.pow(1 - s, 2))) / run.T }; };
  const tick = now => { raf = 0; if (!run) return; const w = where(now); if (w.s >= 1) { put(run.b); run = null; dispatchEvent(new CustomEvent("rest", { detail: i })); return; } put(w.y); raf = requestAnimationFrame(tick); };
  const go = (k, quick) => { k = Math.max(0, Math.min(stops.length - 1, k)); const now = performance.now(); if (k === i && !run && Math.abs(scrollY - stops[k].y()) < 2) return; const w = run ? where(now) : { y: scrollY, v: 0 }, from = i, b = stops[k].y(), on = k > from; let T = 0;
    if (quick) T = .7; else if (on) { for (let j = from + 1; j <= k; j++) T += stops[j].s; if (run) { const left = Math.max(0, 1 - (now - run.t) / run.T) * run.T / 1000; T = (left + T) * .72; } } else { for (let j = k + 1; j <= Math.max(from, k + 1); j++) T += Math.min(1.9, stops[j]?.s ?? 1.4) * .8; }
    i = k; run = { a: w.y, b, v: w.v, t: now, T: T * 1000 }; sinceGo = now; if (!raf) raf = requestAnimationFrame(tick); };
  const push = d => { const now = performance.now(); if (run && now - sinceGo < 420) return; const back = run && Math.sign(run.b - run.a) !== d; if (!back && run && stops[i + d] && Math.abs(i - pend) > 1) return; if (!run) pend = i; go(i + d); }; let pend = 0;

  /* a wheel or a trackpad: what is one push, and what is only its echo */
  let last = 0, lvl = 0, peak = 0, low = 1e9, falling = false, dir = 0, sum = 0;
  addEventListener("wheel", e => { if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); const k = e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? H() : 1, dy = e.deltaY * k, a = Math.abs(dy), now = performance.now(), gap = now - last, s = Math.sign(dy); if (!a) return; last = now; let fresh = false;
    if (gap > 150 || s !== dir) { fresh = true; dir = s; lvl = a; peak = a; low = 1e9; falling = false; sum = 0; } else { lvl += (a - lvl) * .35; if (lvl > peak) peak = lvl; if (lvl < peak * .7) falling = true; if (falling) { low = Math.min(low, lvl); if (lvl > low * 1.9 + 7) { fresh = true; peak = lvl; low = 1e9; falling = false; sum = 0; } } else if (!run && now - sinceGo > 700 && lvl > peak * .8 && sum < 0) { fresh = true; sum = 0; } }
    if (sum >= 0) { sum += a; if (sum >= 5) { sum = -1; push(s); } } }, { passive: false });
  /* a finger */
  let y0 = null, x0 = 0, done = false; addEventListener("touchstart", e => { y0 = e.touches.length === 1 ? e.touches[0].clientY : null; x0 = e.touches[0].clientX; done = false; }, { passive: true });
  addEventListener("touchmove", e => { if (y0 === null || e.touches.length > 1 || (window.visualViewport?.scale || 1) > 1.02) return; const dy = y0 - e.touches[0].clientY, dx = x0 - e.touches[0].clientX; if (e.cancelable) e.preventDefault(); if (STILLPAN.held) done = true; /* a finger that holds a note is playing, not leaving */ if (!done && Math.abs(dy) > 22 && Math.abs(dy) > Math.abs(dx)) { done = true; push(Math.sign(dy)); } }, { passive: false });
  /* the keys */
  addEventListener("keydown", e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const b = e.target.closest?.("button,a"), k = e.key, d = k === "ArrowDown" || k === "PageDown" || k === " " && !b && !e.shiftKey ? 1 : k === "ArrowUp" || k === "PageUp" || k === " " && !b && e.shiftKey ? -1 : 0; if (d) { e.preventDefault(); if (!e.repeat) push(d); } else if (k === "Home" || k === "End") { e.preventDefault(); run = null; i = k === "Home" ? 0 : stops.length - 1; put(stops[i].y()); } });
  /* the bar, a reload, a link to a place: let it go where it goes, then come to rest at the nearest */
  let idle = 0; addEventListener("scroll", () => { if (run || Math.abs(scrollY - set) < 2) return; clearTimeout(idle); idle = setTimeout(() => { if (run) return; const k = near(scrollY); i = k; go(k, true); }, 200); }, { passive: true });
  /* another window, another phone in the hand: the same piece of the story */
  addEventListener("resize", () => { run = null; put(stops[i].y()); requestAnimationFrame(() => put(stops[i].y())); });
  i = near(scrollY); put(stops[i].y()); return { stops, go, push, get i() { return i; }, get busy() { return !!run; } };
})();
