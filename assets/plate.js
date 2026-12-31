/* Contact: sand that answers to sound. A sound sends every grain to where nothing moves, and each sound has its own figure (Chladni, 1787). The grains are bodies in real units of force: each has a size, a mass and a spin. The sound pushes, a hit passes momentum on and sets both turning, friction with the ground stops them. Nothing is drawn along a path. What has stopped is still. */
(() => {
  "use strict";
  const { calm, place, seen, dims } = window.ROOM, cv = document.getElementById("plate"), gl = cv.getContext("webgl", { alpha: true, antialias: false, powerPreference: "high-performance" }), ctx = gl ? null : cv.getContext("2d"), list = [...document.querySelectorAll(".tell .three li")], head = document.querySelector(".tell h1"), mail = document.querySelector(".tell .mail"), TAU = Math.PI * 2;
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), so = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
  let W, H, dpr, phone, edge, foot, R, CX, CY, dirty = true;
  const fit = () => { [W, H] = dims(); phone = W < 760 && W <= H * 1.5; dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); /* where the words end: the sand never goes under them */ edge = mail.getBoundingClientRect().right + 46; foot = head.offsetTop - 22; dirty = true; };
  fit(); addEventListener("resize", fit); if (document.fonts) document.fonts.ready.then(fit); /* letters can arrive late and move the words: measure again */ if (window.ResizeObserver) { const o = new ResizeObserver(fit); document.querySelectorAll(".tell .in > *").forEach(e => o.observe(e)); }
  /* very near, cut by the screen, while the three things are told; then one step back, and it is whole */
  const view = p => { const z = so(cl(4 - p)); if (phone) { const w = Math.min(W * .43, (foot - 66) / 2); R = mix(w, Math.max(w, Math.min(W * .6, foot * .62)), z); CX = W * mix(.5, .6, z); CY = foot - R; } else { const w = Math.min(H * .435, W * .274, (W - 14 - edge) / 2); R = mix(w, Math.max(w, Math.min(H * .66, W * .44)), z); CX = edge + R + Math.max(0, W * .725 - edge - w) * (1 - z); CY = H * mix(.515, .56, z); } };

  /* how much every place moves, for one sound. A sound is a few tones. Round ones [m, k, how loud, turned]: m lines through the middle, k how fine. Straight ones ["x", k, how loud, k across]. Measured so that the number is about the distance to the nearest still line */
  const S = 321, HALF = 160, SOUND = [[[0, 12.6, .8], [8, 16.2, .9]], [[12, 17, 1]], [[3, 15, 1, .2], [4, 19, .9, .9], [1, 11, .6, 2]], [["x", 15.7, 1, 15.7]], [[6, 26, 1], [0, 20, .6], [12, 32, .6]]], F = [];
  const field = n => { if (F[n]) return F[n]; const tones = SOUND[n], A = new Float32Array(S * S), T = tones.map(([m, k]) => { const t = new Float32Array(480); if (m !== "x") for (let i = 0; i < 480; i++) { let v = 0; for (let j = 0; j < 48; j++) { const u = (j + .5) / 48 * Math.PI; v += Math.cos(m * u - k * i / 320 * Math.sin(u)); } t[i] = v / 48; } return t; });
    for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) { const x = (a - HALF) / HALF, y = (b - HALF) / HALF, e = Math.hypot(x, y) * 320, i = e | 0, w = Math.atan2(y, x) + Math.PI / 2; let v = 0; for (let q = 0; q < tones.length; q++) { const [m, k, l, z = 0] = tones[q]; v += m === "x" ? l * (Math.cos(k * x) * Math.cos(z * y) + Math.cos(z * x) * Math.cos(k * y)) : l * mix(T[q][i], T[q][i + 1], e - i) * (m ? Math.cos(m * (w - z)) : 1); } A[b * S + a] = v; }
    let s = 0, c = 0; for (let b = 1; b < S - 1; b += 3) for (let a = 1; a < S - 1; a += 3) if (Math.hypot(a - HALF, b - HALF) < HALF * .95) { const o = b * S + a; s += ((A[o + 1] - A[o - 1]) * HALF / 2) ** 2 + ((A[o + S] - A[o - S]) * HALF / 2) ** 2; c++; } s = Math.sqrt(s / c); for (let i = 0; i < A.length; i++) A[i] /= s; return F[n] = A; };

  /* the grains. The same sand on every visit */
  let sd = 11; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, N = phone ? 3600 : 8600, EDGE = .985, big = phone ? 1.35 : 1, arr = () => new Float32Array(N);
  const px = arr(), py = arr(), vx = arr(), vy = arr(), rad = arr(), inv = arr(), rot = arr(), spin = arr(), rest = new Uint8Array(N), still = new Uint16Array(N), deep = arr(), SIDES = 6, shape = new Float32Array(N * SIDES * 2), TONE = 6, tone = Array.from({ length: TONE }, () => []); let RMAX = 0;
  for (let i = 0; i < N; i++) { const e = Math.sqrt(rnd()) * .95, a = rnd() * TAU; px[i] = Math.cos(a) * e; py[i] = Math.sin(a) * e; const r = rad[i] = (.0018 + Math.pow(rnd(), 3.4) * .0037) * big; RMAX = Math.max(RMAX, r); inv[i] = (.003 * big / r) ** 3; rot[i] = rnd() * TAU; tone[Math.min(TONE - 1, Math.floor(rnd() * TONE))].push(i); for (let k = 0; k < SIDES; k++) { const b = (k + (rnd() - .5) * .5) / SIDES * TAU, q = .94 + rnd() * .16; shape[(i * SIDES + k) * 2] = Math.cos(b) * q; shape[(i * SIDES + k) * 2 + 1] = Math.sin(b) * q; } }
  const COLOR = Array.from({ length: TONE }, (_, i) => { const l = .5 + .5 * i / (TONE - 1); return `rgb(${Math.round(246 * l)},${Math.round(241 * l)},${Math.round(232 * l)})`; });

  /* a finger in the sand, and a knock */
  let pace = .016, since = 1, shown = -1, mx = 9, my = 9, fx = 9, fy = 9, fvx = 0, fvy = 0; const FR = .062;
  if (matchMedia("(hover: hover)").matches && !calm) { addEventListener("pointermove", e => { mx = e.clientX; my = e.clientY; }, { passive: true }); document.documentElement.addEventListener("pointerleave", () => { mx = my = -1e4; }); mx = my = -1e4; }
  addEventListener("pointerdown", e => { const x = (e.clientX - CX) / R, y = (e.clientY - CY) / R; if (calm || Math.hypot(x, y) > 1 || e.target.closest("a, button, summary, details")) return; for (let i = 0; i < N; i++) { const dx = px[i] - x, dy = py[i] - y, d = Math.hypot(dx, dy) || 1, k = 2.4 * Math.exp(-d * d / .03) * Math.min(1.6, .4 + inv[i] * .5); if (k > .03) { vx[i] += dx / d * k; vy[i] += dy / d * k; rest[i] = still[i] = 0; } } since = Math.min(since, 1.9); }, { passive: true });

  const CELL = RMAX * 2.02, GN = Math.ceil(2 / CELL) + 2, first = new Int32Array(GN * GN), next = new Int32Array(N), PAIRS = N * 10, pa = new Int32Array(PAIRS), pb = new Int32Array(PAIRS);
  const PUSH = 1.5, SPRING = 26, AIR = .9, GROUND = .3, BOUNCE = .55, GRIP = .3, PRESS = 1.1;
  /* one sound: a knock, it takes hold, the crowding eases, it dies away. After that friction alone holds the sand */
  const sound = t => [so(cl((t - .3) / 1)) * (1 - so(cl((t - 3.6) / .7))), PRESS * (1 - so(cl((t - .5) / 1.8)))];
  const wakeUp = i => { rest[i] = still[i] = 0; };
  /* where it is crowded the sand presses outward, so it spreads along a line and does not lie in heaps */
  const DN = 44, DH = DN / 2, D0 = new Float32Array(DN * DN), D1 = new Float32Array(DN * DN), OPEN = new Float32Array(DN * DN);
  /* at the rim part of the ground is missing: that is not free room */
  for (let b = 0; b < DN; b++) for (let a = 0; a < DN; a++) { let n = 0; for (let k = 0; k < 144; k++) { const x = (a + .5 + (k % 12 - 5.5) / 4) / DH - 1, y = (b + .5 + ((k / 12 | 0) - 5.5) / 4) / DH - 1, w = (1.6 - Math.abs(k % 12 - 5.5) / 4) * (1.6 - Math.abs((k / 12 | 0) - 5.5) / 4); if (x * x + y * y < EDGE * EDGE) n += w; OPEN[b * DN + a] += w; } OPEN[b * DN + a] = Math.max(.12, n / OPEN[b * DN + a]); }
  const crowd = () => { D0.fill(0); for (let i = 0; i < N; i++) { const a = cl(px[i] * DH + DH - .5, 0, DN - 1.01), b = cl(py[i] * DH + DH - .5, 0, DN - 1.01), ia = a | 0, ib = b | 0, u = a - ia, v = b - ib, o = ib * DN + ia; D0[o] += (1 - u) * (1 - v); D0[o + 1] += u * (1 - v); D0[o + DN] += (1 - u) * v; D0[o + DN + 1] += u * v; }
    const n = DN * DN / N; for (let b = 1; b < DN - 1; b++) for (let a = 1; a < DN - 1; a++) { const o = b * DN + a; D1[o] = n * (D0[o] * 4 + (D0[o - 1] + D0[o + 1] + D0[o - DN] + D0[o + DN]) * 2 + D0[o - DN - 1] + D0[o - DN + 1] + D0[o + DN - 1] + D0[o + DN + 1]) / 16 / OPEN[o]; } };
  const step = (h, A, loud = 1, press = 0) => {
    if (press) crowd();
    first.fill(-1);
    for (let i = 0; i < N; i++) {
      if (!rest[i]) {
        /* the sound: a force towards the nearest still line */
        const a = cl(px[i] * HALF + HALF, 1, S - 3), b = cl(py[i] * HALF + HALF, 1, S - 3), ia = a | 0, ib = b | 0, u = a - ia, v = b - ib, o = ib * S + ia, f0 = A[o], f1 = A[o + 1], f2 = A[o + S], f3 = A[o + S + 1], w = mix(mix(f0, f1, u), mix(f2, f3, u), v), gx = mix(f1 - f0, f3 - f2, v) * HALF, gy = mix(f2 - f0, f3 - f1, u) * HALF, k = -w / (gx * gx + gy * gy + .04); let ax = gx * k, ay = gy * k; const d = Math.hypot(ax, ay) || 1e-9, F = d < .0022 ? 0 : Math.min(PUSH, d * SPRING) * loud; ax *= F / d; ay *= F / d;
        if (press) { const c = cl(px[i] * DH + DH - .5, 1, DN - 3), e = cl(py[i] * DH + DH - .5, 1, DN - 3), ic = c | 0, ie = e | 0, s = c - ic, t = e - ie, z = ie * DN + ic, d0 = D1[z], d1 = D1[z + 1], d2 = D1[z + DN], d3 = D1[z + DN + 1]; ax -= press * mix(d1 - d0, d3 - d2, t); ay -= press * mix(d2 - d0, d3 - d1, s); }
        vx[i] += ax * h; vy[i] += ay * h; const v1 = Math.hypot(vx[i], vy[i]), slow = v1 > 1e-9 ? Math.max(0, v1 - (GROUND + AIR * v1) * h) / v1 : 0; vx[i] *= slow; vy[i] *= slow; spin[i] *= 1 - 3.2 * h; px[i] += vx[i] * h; py[i] += vy[i] * h; rot[i] += spin[i] * h;
        /* friction holds what is slow: it lies until something hits it or the sound changes */
        if (press > .2) still[i] = 0; else if (v1 < .03 && (deep[i] < .12 || loud < .02)) { if (++still[i] > 36) { rest[i] = 1; vx[i] = vy[i] = spin[i] = 0; } } else if (v1 > .07) still[i] = 0; else if (++still[i] > 300) { rest[i] = 1; vx[i] = vy[i] = spin[i] = 0; } }
      deep[i] = 0; const c = ((py[i] + 1) / CELL + 1 | 0) * GN + ((px[i] + 1) / CELL + 1 | 0); next[i] = first[c]; first[c] = i; }
    /* who is near whom */
    let n2 = 0; for (let i = 0; i < N; i++) { const cx = (px[i] + 1) / CELL + 1 | 0, cy = (py[i] + 1) / CELL + 1 | 0, x = px[i], y = py[i], ri = rad[i], ti = rest[i];
      for (let q = cy > 0 ? cy - 1 : 0; q <= cy + 1 && q < GN; q++) for (let k = cx > 0 ? cx - 1 : 0; k <= cx + 1 && k < GN; k++) for (let j = first[q * GN + k]; j >= 0; j = next[j]) { if (j <= i || (ti && rest[j])) continue; const dx = px[j] - x, dy = py[j] - y, s = (ri + rad[j]) * 1.12; if (dx * dx + dy * dy < s * s && n2 < PAIRS) { pa[n2] = i; pb[n2++] = j; } } }
    /* the hits */
    for (let q = 0; q < n2; q++) { const i = pa[q], j = pb[q], dx = px[j] - px[i], dy = py[j] - py[i], s = rad[i] + rad[j], d2 = dx * dx + dy * dy; if (d2 >= s * s || d2 < 1e-12) continue; const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, rx = vx[j] - vx[i], ry = vy[j] - vy[i], vn = rx * nx + ry * ny; if (vn >= 0) continue;
      if (vn < -.07) { wakeUp(i); wakeUp(j); } const wi = rest[i] ? 0 : inv[i], wj = rest[j] ? 0 : inv[j], w = wi + wj; if (!w) continue;
      /* along the line between them: bounce. Across it: grip, which turns both (solid balls) */
      const I = -(1 + (vn < -.06 ? BOUNCE : 0)) * vn / w; vx[i] -= nx * I * wi; vy[i] -= ny * I * wi; vx[j] += nx * I * wj; vy[j] += ny * I * wj; const tx = -ny, ty = nx, vt = rx * tx + ry * ty - spin[i] * rad[i] - spin[j] * rad[j], T = cl(-vt / (3.5 * w), -GRIP * I, GRIP * I); vx[i] -= tx * T * wi; vy[i] -= ty * T * wi; vx[j] += tx * T * wj; vy[j] += ty * T * wj; spin[i] -= 2.5 * T * wi / rad[i]; spin[j] -= 2.5 * T * wj / rad[j]; }
    /* they are hard: no two may be in the same place. Done over a few times, because moving one pushes the next */
    for (let n = 0; n < 6; n++) for (let q = 0; q < n2; q++) { const i = pa[q], j = pb[q], dx = px[j] - px[i], dy = py[j] - py[i], s = rad[i] + rad[j], d2 = dx * dx + dy * dy; if (d2 >= s * s || d2 < 1e-12) continue; const d = Math.sqrt(d2), o = s - d, u = o / Math.min(rad[i], rad[j]); if (u > .24 && loud > .02) { if (rest[i]) wakeUp(i); if (rest[j]) wakeUp(j); } if (n === 5) { if (u > deep[i]) deep[i] = u; if (u > deep[j]) deep[j] = u; } const wi = rest[i] ? 0 : inv[i], wj = rest[j] ? 0 : inv[j], w = wi + wj; if (!w) continue; const c = o * .8 / w / d; px[i] -= dx * c * wi; py[i] -= dy * c * wi; px[j] += dx * c * wj; py[j] += dy * c * wj; }
    for (let i = 0; i < N; i++) {
      /* the finger is a heavy ball */
      const hx = px[i] - fx, hy = py[i] - fy, hr = FR + rad[i], g = hx * hx + hy * hy; if (g < hr * hr) { const d = Math.sqrt(g) || 1e-4, nx = hx / d, ny = hy / d, vn = (vx[i] - fvx) * nx + (vy[i] - fvy) * ny; px[i] = fx + nx * hr; py[i] = fy + ny * hr; if (vn < 0) { vx[i] -= (1 + BOUNCE) * vn * nx; vy[i] -= (1 + BOUNCE) * vn * ny; } wakeUp(i); }
      if (rest[i]) continue; const e = Math.hypot(px[i], py[i]), lim = EDGE - rad[i]; if (e > lim) { const nx = px[i] / e, ny = py[i] / e, vn = vx[i] * nx + vy[i] * ny; px[i] = nx * lim; py[i] = ny * lim; if (vn > 0) { vx[i] -= (1 + BOUNCE) * vn * nx; vy[i] -= (1 + BOUNCE) * vn * ny; } } } };

  /* the graphics card draws them: a grain is one point, cut to a rough six-sided stone and turned as far as it has rolled */
  const BUF = new Float32Array(N * 6), LIGHT = arr(); for (let q = 0; q < TONE; q++) for (const i of tone[q]) LIGHT[i] = .5 + .5 * q / (TONE - 1); for (let i = 0; i < N; i++) { BUF[i * 6 + 4] = LIGHT[i]; BUF[i * 6 + 5] = i * 1.7 % 6.28; }
  let U = null; const paint = () => { if (!gl) return; const P = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, "attribute vec4 a;attribute vec2 b;uniform vec4 v;uniform vec2 c;varying vec4 q;void main(){vec2 p=c+a.xy*v.z;gl_Position=vec4(p.x/v.x*2.-1.,1.-p.y/v.y*2.,0.,1.);float r=a.z*v.z*v.w;gl_PointSize=r*2.2+2.;q=vec4(a.w,b,r);}"], [gl.FRAGMENT_SHADER, "precision mediump float;varying vec4 q;void main(){vec2 d=(gl_PointCoord-.5)*(q.w*2.2+2.);float l=length(d),t=atan(d.y,d.x)-q.x;float k=mod(t+q.z*.13*sin(t+q.z),1.0472)-.5236;float R=q.w*(1.02+.07*sin(t*2.+q.z))*.85/cos(k);float o=clamp(R-l+.5,0.,1.);gl_FragColor=vec4(vec3(.965,.945,.91)*q.y*o,o);}"]]) { const h = gl.createShader(t); gl.shaderSource(h, src); gl.compileShader(h); gl.attachShader(P, h); }
    gl.linkProgram(P); gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, BUF.byteLength, gl.DYNAMIC_DRAW); for (const [n, z, o] of [["a", 4, 0], ["b", 2, 16]]) { const l = gl.getAttribLocation(P, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, z, gl.FLOAT, false, 24, o); } gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); U = [gl.getUniformLocation(P, "v"), gl.getUniformLocation(P, "c")]; };
  paint(); if (gl) { cv.addEventListener("webglcontextlost", e => e.preventDefault()); cv.addEventListener("webglcontextrestored", () => { paint(); dirty = true; }); }
  const draw = () => { if (gl) { for (let i = 0, o = 0; i < N; i++, o += 6) { BUF[o] = px[i]; BUF[o + 1] = py[i]; BUF[o + 2] = rad[i]; BUF[o + 3] = rot[i] % TAU; } gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bufferSubData(gl.ARRAY_BUFFER, 0, BUF); gl.uniform4f(U[0], W, H, R, dpr); gl.uniform2f(U[1], CX, CY); gl.drawArrays(gl.POINTS, 0, N); return; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); for (let q = 0; q < TONE; q++) { ctx.fillStyle = COLOR[q]; ctx.beginPath(); for (const i of tone[q]) { const X = CX + px[i] * R, Y = CY + py[i] * R; if (X < -9 || Y < -9 || X > W + 9 || Y > H + 9) continue; const r = rad[i] * R, c = Math.cos(rot[i]) * r, s = Math.sin(rot[i]) * r; for (let k = 0, o = i * SIDES * 2; k < SIDES; k++, o += 2) { const x = X + shape[o] * c - shape[o + 1] * s, y = Y + shape[o] * s + shape[o + 1] * c; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath(); } ctx.fill(); } };

  const wake = () => { for (let i = 0; i < N; i++) rest[i] = still[i] = 0; };
  let p = null, last = 0, born = 0, was = -2, fig = -1, load = 1; field(0); const more = () => { if (load < SOUND.length) { field(load++); setTimeout(more, 90); } }; if (!calm) setTimeout(more, 500);
  if (calm) { const A = field(4); for (let i = 0; i < 900; i++) step(1 / 200, A); }

  /* a new sound begins with a knock: every grain is thrown, the light ones further, and they run into one another before the figure takes hold */
  const knock = () => { since = 0; for (let i = 0; i < N; i++) { const a = rnd() * TAU, k = (.5 + rnd() * .9) * Math.min(1.35, .55 + inv[i] * .22), e = Math.hypot(px[i], py[i]) || 1; vx[i] += (Math.cos(a) + px[i] / e * -.12) * k; vy[i] += (Math.sin(a) + py[i] / e * -.12) * k; } };
  const frame = now => { requestAnimationFrame(frame); const dt = Math.min(34, now - (last || now)) / 1000; last = now; if (!seen()) return; born ||= now; const t = (now - born) / 1000, n = (calm ? 1 : place()[2]) * 5;
    if (calm) { if (dirty) { view(4); draw(); dirty = false; } return; }
    /* 0 the opening, 1 2 3 the three things, 4 all of them. Each holds for a while before the next sound */
    const k = Math.min(4, Math.floor(n)), to = Math.min(load - 1, k + (k < 4 ? so(cl((n - k - .5) / .5)) : 0)); p = p === null ? to : p + (to - p) * (1 - Math.exp(-dt * 5)); if (Math.abs(to - p) < .0015) p = to;
    const on = list.length < 2 || n < .75 || n >= 3.75 ? -1 : Math.floor(n + .25) - 1; if (on !== was) { was = on; list.forEach((e, i) => e.classList.toggle("off", on >= 0 && i !== on)); }
    /* a new thing is told: the sound changes at once, and the sand has to run */
    const now5 = t < .5 ? -1 : Math.min(load - 1, Math.round(to)); if (now5 !== fig) { if (fig >= 0) knock(); else since = .3; fig = now5; wake(); } since += dt; if (p !== to || p !== shown) { shown = p; dirty = true; } view(p);
    const gx = (mx - CX) / R, gy = (my - CY) / R, far = Math.hypot(gx - fx, gy - fy) > .5; fvx = far ? 0 : cl((gx - fx) / Math.max(dt, .008), -2.2, 2.2); fvy = far ? 0 : cl((gy - fy) / Math.max(dt, .008), -2.2, 2.2);
    const sx = far ? gx : fx, sy = far ? gy : fy, finger = Math.abs(gx) < 1.1 && Math.abs(gy) < 1.1 && (gx !== fx || gy !== fy); if (finger && Math.hypot(gx, gy) < 1.05) since = Math.min(since, 2.4); let up = false; for (let i = 0; i < N && !up; i++) up = !rest[i];
    if (fig >= 0 && (up || finger)) { const A = field(fig); /* a slow computer takes two steps in place of three */ pace = mix(pace, dt, .05); const q = pace > .021 ? 2 : 3; for (let i = 1; i <= q; i++) { fx = mix(sx, gx, i / q); fy = mix(sy, gy, i / q); step(dt / q, A, ...sound(since)); } dirty = true; } fx = gx; fy = gy;
    cv.style.opacity = cl(t * 1.6); if (dirty) { draw(); dirty = false; } };
  requestAnimationFrame(frame);
})();
