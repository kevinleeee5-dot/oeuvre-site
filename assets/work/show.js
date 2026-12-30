/* Oeuvre, Work: a row of discs. One of them opens onto its project. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TITLE = document.title, phone = () => innerWidth <= 760;

  /* ---------- the projects ---------- */
  /* names and lines are in the page (tools/build.py writes them from content/*.json), so they can be read without this script */
  const box = $("#discs"), D = $$(".disc", box);
  const CASES = { beicare: { ground: "#000", ink: "#fff", on: () => BEICARE, body: () => BEICARE.body() }, stillora: { ground: "#000", away: true } }, SPIN = { ace: 18 };
  /* only a project with a page opens; the others are covers for now. away: it is a page of its own, the circle opens onto black and that page begins there */
  const P = D.map((e, i) => { const id = e.dataset.id; e.dataset.i = i; return { id, nm: $("b", e).textContent, ln: $("b + span", e).textContent, spin: SPIN[id], ...(e.matches("a") ? CASES[id] : {}) }; });
  /* a project has an address of its own, under the list: /work/beicare/. The older /work/#beicare still opens it */
  const BASE = location.pathname.replace(/(\/work)\b.*$/, "$1/"), HOME = BASE.replace("work/", ""), H1 = $("h1"), WAS = H1.textContent, LIST = $(".mini a").textContent;
  const asked = () => { const a = location.pathname.slice(BASE.length).replace(/\/.*$/, "") || location.hash.slice(1); return P.findIndex(p => p.body && p.id === a); };
  const opens = i => !!(P[i].body || P[i].away), KEPT = "oeuvre-disc", fetched = {}, fetchAhead = i => { if (fetched[i]) return; fetched[i] = true; const l = document.createElement("link"); l.rel = "prefetch"; l.href = BASE + P[i].id + "/"; document.head.append(l); };
  const N = P.length, mod = i => ((i % N) + N) % N;

  /* ---------- the row: discs roll past like coins on a table ---------- */
  const stage = $("#stage"), cap = $("#caption");
  let W, H, d, gap, cy;
  const size = () => {
    W = innerWidth; H = innerHeight;
    d = phone() ? Math.min(W * .8, H * .5) : Math.min(H * .74, W * .6);
    gap = phone() ? d * 1.05 : Math.max(W * .5, d * 1.04);
    cy = phone() ? H * .42 : H * .455;
    stage.style.setProperty("--d", d + "px"); dirty = true;
  };
  let pos = 0, aim = 0, dirty = true, drag = null, open = -1, busy = false, shown = -1, spin = 0, last = 0;

  function rest(i) {                                                     // a disc has come to rest: name it
    shown = i; stage.classList.toggle("can", opens(i)); if (P[i].away) fetchAhead(i); cap.classList.remove("off"); $(".nm", cap).textContent = P[i].nm; $(".ln", cap).textContent = P[i].ln;
    D.forEach((e, k) => { e.tabIndex = k === i ? 0 : -1; e.setAttribute("aria-disabled", String(k === i && !opens(k))); });
    if (box.contains(document.activeElement) && document.activeElement !== D[i]) D[i].focus({ preventScroll: true });          // the keyboard goes along with the row
  }
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min(50, t - last); last = t;
    if (busy === "case") { stepCase(dt); return; }
    if (!drag) pos += (aim - pos) * (1 - Math.pow(1 - .11, dt / 16.7));
    const near = Math.round(pos), off = Math.abs(pos - near);
    if (!drag && Math.abs(aim - pos) < .0005) pos = aim;
    const settled = !drag && Math.abs(aim - pos) < .04;
    if (off > .12 && shown >= 0 && !settled) { cap.classList.add("off"); shown = -1; }
    if (settled && shown < 0) rest(mod(near));
    if (!calm) spin += dt * .018;
    D.forEach((e, i) => {
      let o = i - pos; o -= Math.round(o / N) * N;                       // the row has no end
      const x = W / 2 + o * gap - d / 2, vis = x > -d && x < W;
      e.style.visibility = vis ? "visible" : "hidden"; if (!vis) return;
      e.style.transform = `translate3d(${x.toFixed(1)}px, ${(cy - d / 2).toFixed(1)}px, 0)`;
      const roll = o * gap / (Math.PI * d) * 360;                        // rolling without slipping
      e.firstElementChild.style.transform = `rotate(${(roll + (P[i].spin ? spin * P[i].spin / 18 : 0)).toFixed(2)}deg)`;
    });
  }
  const go = n => { aim = Math.round(aim) + n; };

  /* one swipe, one disc. What rolls on after a swipe only gets weaker and is ignored; a pause, a push that grows again, or the other direction is a new swipe */
  let wheelSum = 0, wheelT = 0, wheelV = 0, fired = 0;
  stage.addEventListener("wheel", e => {
    e.preventDefault(); const now = performance.now(), v = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 30 : 1), a = Math.abs(v);
    const fresh = now - wheelT > 140 || v * wheelSum < 0 || (fired && now - fired > 260 && (a > wheelV * 1.6 + 6 || now - fired > 600 && a > 60 && a >= wheelV * .98));
    wheelT = now; wheelV = fresh ? a : wheelV * .7 + a * .3; if (fresh) { wheelSum = 0; fired = 0; }
    wheelSum += v; if (fired || Math.abs(wheelSum) < 24) return;
    go(Math.sign(wheelSum)); fired = now;
  }, { passive: false });
  let moved = 0;
  stage.addEventListener("pointerdown", e => { if (e.button) return; drag = { x: e.clientX, p: pos, id: e.pointerId, vx: 0, lx: e.clientX, lt: e.timeStamp }; moved = 0; });
  addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x; moved = Math.max(moved, Math.abs(dx)); if (moved > 6) stage.classList.add("drag");
    pos = drag.p - dx / gap; const q = e.timeStamp - drag.lt; if (q > 8) { drag.vx = (e.clientX - drag.lx) / q; drag.lx = e.clientX; drag.lt = e.timeStamp; }
  });
  const up = () => { if (!drag) return; const fling = clamp(-drag.vx * 260 / gap, -.6, .6); const go1 = pos + fling - drag.p; aim = moved > 6 ? clamp(Math.round(drag.p) + (Math.abs(go1) > .16 ? Math.sign(go1) : 0), Math.round(drag.p) - 1, Math.round(drag.p) + 1) : aim; drag = null; stage.classList.remove("drag"); };
  addEventListener("pointerup", up); addEventListener("pointercancel", up);
  D.forEach((e, i) => e.addEventListener("click", ev => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); if (moved > 6 && ev.detail) return; let o = i - Math.round(aim); o -= Math.round(o / N) * N;
    if (o) go(o); else if (P[i].away) depart(i); else if (P[i].body) { came = true; history.pushState(null, "", BASE + P[i].id + "/" + location.search); route(); }
  }));
  addEventListener("keydown", e => {                                     // first in line: inside a project Escape closes it, it does not leave the page
    if (going) { if (e.key === "Escape") { e.stopImmediatePropagation(); stay(); } return; }
    if (open >= 0) { if (e.key === "Escape") { e.stopImmediatePropagation(); leave(); } return; }
    if (e.key === "ArrowRight" || e.key === "ArrowDown") go(1); if (e.key === "ArrowLeft" || e.key === "ArrowUp") go(-1);
  }, true);

  /* ---------- the circle opens onto the project ---------- */
  const cs = $("#case"), sc = $("#scroll"); let st = {}, came = false; const FIRST = location.pathname === BASE ? -1 : asked();
  const far = () => Math.hypot(W / 2, Math.max(cy, H - cy)) + 4;
  const iris = (a, b, ms) => new Promise(done => {
    if (calm) ms = 1; const t0 = performance.now();
    const f = t => { const p = clamp((t - t0) / ms); cs.style.clipPath = `circle(${mix(a, b, ease(p)).toFixed(1)}px at 50% ${cy.toFixed(1)}px)`; p < 1 ? requestAnimationFrame(f) : done(); };
    requestAnimationFrame(f);
  });
  function fill(i) {
    const p = P[i];
    cs.style.setProperty("--g", p.ground); cs.style.setProperty("--ink", p.ink);
    sc.innerHTML = p.body(); $$('a[href="/contact/"]', sc).forEach(a => { a.href = HOME + "contact/"; }); sc.scrollTop = 0; sc.classList.add("wait"); st = { i };
    P[i].on().mount(sc);
    const io = new IntersectionObserver(es => es.forEach(e => { e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause(); }), { root: sc, rootMargin: "20%" });
    $$("[data-v]", sc).forEach(v => io.observe(v)); st.io = io;
  }
  async function enter(i) {
    if (busy === true) return; const swap = open >= 0; busy = true;
    if (swap) { await sc.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "forwards" }).finished; }
    document.body.classList.add("in-case"); $(".shut").hidden = false; pos = aim = i; shown = i; rest(i); open = i; fill(i); cs.hidden = false; stage.inert = true;
    sc.getAnimations().forEach(a => a.cancel()); if (st.i === i) stepCase(0);
    document.title = i === FIRST ? TITLE : P[i].nm + " — Oeuvre"; H1.textContent = i === FIRST ? WAS : P[i].nm + ": " + P[i].ln;
    if (!swap) ghost(i);
    await iris(swap ? 0 : d / 2, far(), 1150);
    cs.style.clipPath = "none"; sc.classList.remove("wait"); sc.focus({ preventScroll: true }); busy = "case"; route();                          // what was asked for meanwhile
  }
  function ghost(i) {                                                     // the disc draws in and gives way to what is inside it
    if (calm) return; const g = D[i].cloneNode(true), r = D[i].getBoundingClientRect(); g.className = "disc ghost"; g.removeAttribute("data-i"); g.setAttribute("aria-hidden", "true"); g.tabIndex = -1; g.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:60;pointer-events:none;--d:${d}px`; document.body.append(g);
      g.animate([{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(.8)" }], { duration: 620, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" }).finished.finally(() => g.remove());
  }
  /* to a page of its own, and back from it: the browser may have kept this one as it was left */
  let going = null;
  async function depart(i) {
    if (busy === true) return; busy = true; try { sessionStorage.setItem(KEPT, P[i].id); } catch { }
    cs.style.setProperty("--g", P[i].ground); sc.innerHTML = ""; cs.hidden = false; stage.inert = true; ghost(i);
    const way = going = iris(d / 2, far(), 900); await way; if (going === way) location.href = BASE + P[i].id + "/";
  }
  async function stay() { const way = going; if (!way) return; going = null; await way; window.stop(); await home(); }   // thought better of it
  async function home() { try { sessionStorage.removeItem(KEPT); } catch { } await iris(far(), d / 2, 850); cs.hidden = true; stage.inert = false; busy = false; shown = -1; D[mod(Math.round(pos))].focus({ preventScroll: true }); }
  $$(".bar a").forEach(a => a.addEventListener("click", () => { if (going && !a.closest(".mini li:first-child")) going = null; }, true));
  addEventListener("pageshow", e => { if (e.persisted && open < 0 && !cs.hidden) { going = null; busy = true; home(); } });
  function leave() { history[came ? "pushState" : "replaceState"](null, "", BASE + location.search); route(); }
  async function shut() {
    if (open < 0 || busy === true) return; const i = open; busy = true; sc.classList.add("wait");
    if (sc.scrollTop > 4) { sc.style.transition = "opacity .25s"; sc.style.opacity = 0; await new Promise(r => setTimeout(r, 250)); sc.scrollTop = 0; stepCase(0); }
    await iris(far(), d / 2, 850); if (!calm) await cs.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "ease-out" }).finished;
    document.body.classList.remove("in-case", "bar-dark", "bar-diff", "bar-away"); $(".shut").hidden = true; P[i].on().off(); cs.hidden = true; sc.style.cssText = ""; st.io && st.io.disconnect(); sc.innerHTML = ""; open = -1; busy = false; stage.inert = false; shown = -1; document.title = FIRST < 0 ? TITLE : LIST + " — Oeuvre"; H1.textContent = LIST; D[i].focus({ preventScroll: true }); route();
  }
  const route = () => { const i = asked(); if (i >= 0 && i !== open) { enter(i); } else if (i < 0) shut(); };
  addEventListener("hashchange", route); addEventListener("popstate", route);
  $(".shut").addEventListener("click", leave);
  $(".mini a").addEventListener("click", e => { e.preventDefault(); if (going) stay(); else if (open >= 0) { history.pushState(null, "", BASE + location.search); route(); } });

  /* ---------- inside a project ---------- */
  const stepCase = dt => P[st.i].on().step(sc.scrollTop, dt, sc.clientWidth || W, H);      // the room beside the scrollbar, or every drawing is squeezed by its width

  addEventListener("resize", size); size(); try { const k = P.findIndex(p => p.id === sessionStorage.getItem(KEPT)); sessionStorage.removeItem(KEPT); if (k >= 0) { pos = aim = k; D[k].tabIndex = 0; D[k].style.visibility = "visible"; D[k].focus({ preventScroll: true }); } } catch { } requestAnimationFrame(frame);
  if (location.hash && asked() >= 0) history.replaceState(null, "", BASE + P[asked()].id + "/" + location.search); route();
})();
