/* =========================================================
   Mug textures — drawn on canvas (no photo unwrap → no seams / blur)
   Look follows Figma "cup 3": cream glaze, crisp cobalt speckles & star dots,
   yellow / blue drips from the rim, a cobalt band with drips, pale blue cloud.
   Coffee: dark espresso, soft crema marbling, bubble ring along the wall.
   Soft shapes use the shadow-blur trick (works in Safari too, unlike ctx.filter).
   ========================================================= */
/* 일반 스크립트(모듈 아님) : 파일로 내려받아 더블클릭(file://)으로 열어도 동작하도록 window.CupTex 로 노출 */
window.CupTex = (function () {
'use strict';


function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647, (s - 1) / 2147483646); }

// draw fn's shapes only as their blurred shadow (soft edge)
function soft(g, blur, fn) {
  const OFF = 20000;
  g.save();
  g.shadowColor = g.fillStyle; g.shadowBlur = blur; g.shadowOffsetX = OFF; g.shadowOffsetY = 0;
  g.translate(-OFF, 0); fn(); g.restore();
}

/* ---------- glaze (outer wall) ----------
   U wraps the mug (radius 1 → 6.283 units), V = height (2.32 units, rim at the top of the canvas) */
function glazeCanvas(opt = {}) {
  const W = opt.w || 2048, H = opt.h || 1024, CU = 6.283, CV = opt.cv || 2.32;
  const sx = W / CU, sy = H / CV;                    // px per unit
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), r = rng(opt.seed || 11);
  const wrap = (x, fn) => { fn(x); if (x < W * .2) fn(x + W); if (x > W * .8) fn(x - W); };
  const ell = (x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };

  // base cream + slow mottling
  g.fillStyle = '#f3e3d0'; g.fillRect(0, 0, W, H);   // 사진 몸통 크림(웜 베이지)
  for (let i = 0; i < 60; i++) {
    const x = r() * W, y = r() * H, rad = (.25 + r() * .5) * sx;
    const warm = r() < .5;
    g.fillStyle = warm ? `rgba(226,204,176,${.14 + r() * .14})` : `rgba(252,242,230,${.16 + r() * .14})`;
    soft(g, rad * .6, () => wrap(x, X => ell(X, y, rad, rad * .7)));
  }

  const ex = opt.drips !== false;
  if (ex) {
    // pale blue cloud (lower half, one side) + soft yellow cloud (other side)
    g.fillStyle = 'rgba(120,180,232,.7)';
    soft(g, .25 * sx, () => wrap(W * .04, X => ell(X, H * .74, .55 * sx, .4 * sy)));
    g.fillStyle = 'rgba(150,200,236,.45)';
    soft(g, .2 * sx, () => wrap(W * .1, X => ell(X, H * .9, .5 * sx, .22 * sy)));
    g.fillStyle = 'rgba(238,204,84,.6)';
    soft(g, .3 * sx, () => wrap(W * .86, X => ell(X, H * .36, .7 * sx, .4 * sy)));

    // drips from the rim : yellow (wide, soft) and blue (narrow, saturated)
    const drip = (u, len, wid, col, blur) => {
      g.fillStyle = col;
      soft(g, blur, () => wrap(u * W, X => {
        g.beginPath();
        const w = wid * sx, l = len * sy;
        g.moveTo(X - w * .7, -4); g.lineTo(X + w * .7, -4);
        g.bezierCurveTo(X + w * .3, l * .35, X + w * .55, l * .7, X + w * .32, l * .92);
        g.arc(X, l * .92, w * .32, 0, Math.PI);
        g.bezierCurveTo(X - w * .5, l * .75, X - w * .25, l * .4, X - w * .7, -4);
        g.fill();
      }));
    };
    [[.05, .48, .14], [.2, .32, .1], [.34, .62, .16], [.47, .26, .09], [.83, .44, .13], [.93, .3, .1]]
      .forEach(d => drip(d[0], d[1] * 1.15, d[2], 'rgba(232,192,64,.85)', 12));
    [[.11, .34, .07], [.27, .52, .08], [.58, .3, .06], [.76, .4, .07]]
      .forEach(d => drip(d[0], d[1] * 1.1, d[2], 'rgba(40,108,222,.88)', 6));
    // rim tint
    g.fillStyle = 'rgba(230,205,120,.35)'; soft(g, 10, () => g.fillRect(0, -6, W, .05 * sy));

    // cobalt band across the left-front with short drips (photo)
    const bandY = H * .5;
    g.fillStyle = 'rgba(90,150,226,.45)';   // 띠 아래 넓게 번진 블루 워시
    soft(g, .12 * sx, () => wrap(.95 * W, X => ell(X, bandY + .02 * sy, .2 * sx, .09 * sy)));
    for (let i = 0; i < 420; i++) {
      const u = .76 + r() * .38, y = bandY + (r() - .5) * .2 * sy;
      g.fillStyle = `rgba(${35 + r() * 30},${100 + r() * 40},${210 + r() * 30},${.35 + r() * .35})`;
      const rad = (.02 + r() * .04) * sx;
      soft(g, rad * .8, () => wrap(u * W, X => ell(X, y, rad, rad * .6)));
    }
    [[.86, .32], [.97, .2], [1.06, .26]].forEach(d => {
      g.fillStyle = 'rgba(70,135,220,.6)';
      soft(g, 4, () => wrap(d[0] * W, X => { g.fillRect(X - .025 * sx, bandY, .05 * sx, d[1] * sy); ell(X, bandY + d[1] * sy, .025 * sx, .03 * sy); }));
    });
  }

  // fine speckle (tiny, grey-blue)
  const n1 = opt.fine || 3200;
  for (let i = 0; i < n1; i++) {
    const x = r() * W, y = r() * H, rad = (.004 + Math.pow(r(), 2) * .008);
    g.fillStyle = r() < .8 ? `rgba(${15 + r() * 35},${35 + r() * 45},${150 + r() * 70},${.55 + r() * .4})` : `rgba(110,95,80,${.3 + r() * .3})`;
    ell(x, y, rad * sx, rad * sy);
  }
  // medium cobalt dots
  for (let i = 0; i < (opt.mid || 150); i++) {
    const x = r() * W, y = r() * H, rad = .012 + Math.pow(r(), 2) * .016;
    g.fillStyle = `rgba(${18 + r() * 25},${45 + r() * 40},${185 + r() * 45},${.75 + r() * .25})`;
    wrap(x, X => ell(X, y, rad * sx, rad * sy));
  }
  // star speckles (cobalt "x" shapes in the photo)
  for (let i = 0; i < (opt.stars || 60); i++) {
    const x = r() * W, y = r() * H, s = .022 + r() * .018, a = r() * Math.PI;
    g.fillStyle = `rgba(${15 + r() * 20},${40 + r() * 30},${180 + r() * 40},.95)`;
    wrap(x, X => {
      g.save(); g.translate(X, y); g.scale(sx, sy); g.rotate(a);
      g.beginPath(); g.arc(0, 0, s * .55, 0, Math.PI * 2); g.fill();
      for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(s * .75, 0, s * .42, s * .2, 0, 0, Math.PI * 2); g.fill(); }
      g.restore();
    });
  }
  return c;
}

/* ---------- bead (sphere UV, 2:1) : cream + speckles + one drip streak ---------- */
function beadCanvas() {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), r = rng(29);
  g.fillStyle = '#f3e3d0'; g.fillRect(0, 0, W, H);
  const ell = (x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
  // streaks running pole to pole (yellow / blue), different per side
  [[.12, 'rgba(232,192,64,.8)', 46], [.38, 'rgba(50,120,222,.8)', 30], [.63, 'rgba(232,192,64,.7)', 38], [.86, 'rgba(40,108,222,.75)', 26]]
    .forEach(s => { g.fillStyle = s[1]; soft(g, 14, () => { ell(s[0] * W, H * .5, s[2], H * .42); }); });
  for (let i = 0; i < 1400; i++) {
    const x = r() * W, y = H * (.08 + r() * .84), rad = 1.5 + r() * 2.5;
    g.fillStyle = `rgba(${15 + r() * 35},${35 + r() * 45},${150 + r() * 70},${.6 + r() * .4})`;
    ell(x, y, rad, rad);
  }
  for (let i = 0; i < 60; i++) {
    const x = r() * W, y = H * (.15 + r() * .7), rad = 4 + r() * 4;
    g.fillStyle = `rgba(20,50,200,.9)`; ell(x, y, rad, rad);
  }
  return c;
}

/* ---------- coffee surface (square, disc fills the canvas) ----------
   Follows the Figma photo : near-black espresso with caramel "tiger" marbling,
   a golden crema ring hugging the wall (thicker at the back-right), packed bubbles
   that are big at the wall and shrink inward, a dark meniscus at the very edge.
   Canvas top = back of the cup, right = handle side. */
function vnoise(seed) {
  const P = new Uint8Array(512), r = rng(seed);
  const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  const V = new Float32Array(256); for (let i = 0; i < 256; i++) V[i] = r();
  const f = t => t * t * (3 - 2 * t);
  const n = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
    const a = V[P[P[X] + Y]], b = V[P[P[X + 1] + Y]], c = V[P[P[X] + Y + 1]], d = V[P[P[X + 1] + Y + 1]];
    const u = f(xf), v = f(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  return (x, y, oct = 4) => { let s = 0, amp = .5, fr = 1; for (let o = 0; o < oct; o++) { s += amp * n(x * fr, y * fr); fr *= 2.03; amp *= .5; } return s / (1 - Math.pow(.5, oct)); };
}
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

function coffeeCanvas() {
  const S = 1024, R = S / 2, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), r = rng(7), nz = vnoise(19), nz2 = vnoise(53);
  const A0 = -Math.PI * .3;                     // thickest crema : back-right (photo)

  // crema inner edge per angle (irregular, thick at A0, thin at the front-left)
  const NA = 720, ringIn = new Float32Array(NA);
  for (let i = 0; i < NA; i++) {
    const a = i / NA * Math.PI * 2, k = .5 + .5 * Math.cos(a - A0);
    const wob = nz(Math.cos(a) * 2.2 + 7, Math.sin(a) * 2.2 + 3, 3) - .5;
    ringIn[i] = 1 - (.035 + .23 * Math.pow(k, 1.7) + wob * .08);
  }
  const ringAt = a => ringIn[((Math.round((a + Math.PI * 2) / (Math.PI * 2) * NA) % NA) + NA) % NA];

  // 1) espresso + marbling + crema base, per pixel
  const img = g.createImageData(S, S), D = img.data;
  const M = 3;                                   // marbling sampled every 3px, interpolated (speed)
  const mw = Math.ceil(S / M) + 2, mf = new Float32Array(mw * mw);
  for (let j = 0; j < mw; j++) for (let i = 0; i < mw; i++) {
    const u = (i * M) / R - 1, v = (j * M) / R - 1;
    const q1 = nz(u * 1.4 + 1.7, v * 1.4 + 9.2, 3), q2 = nz(u * 1.4 + 5.1, v * 1.4 + 2.8, 3);
    const w = nz(u * 1.9 + 3.1 * q1, v * 1.9 + 3.1 * q2, 4);
    const band = .5 + .5 * Math.sin(w * 19 + q1 * 5);          // flowing tiger stripes
    const patch = sstep(.42, .7, nz2(u * 1.3 + 4, v * 1.3 + 1, 3));   // some areas stay dark
    mf[j * mw + i] = sstep(.66, .97, band) * (.15 + .85 * patch) * (.55 + .45 * sstep(.35, .7, w));
  }
  const mAt = (x, y) => {
    const fx = x / M, fy = y / M, i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j;
    const a = mf[j * mw + i], b = mf[j * mw + i + 1], cc = mf[(j + 1) * mw + i], d = mf[(j + 1) * mw + i + 1];
    return mix(mix(a, b, tx), mix(cc, d, tx), ty);
  };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / R - 1, v = y / R - 1, d = Math.hypot(u, v), a = Math.atan2(v, u), k = (y * S + x) * 4;
    // espresso : #1e0c04 centre → #2c1406 toward the wall
    let cr = mix(30, 46, sstep(.2, .9, d)), cg = mix(12, 21, sstep(.2, .9, d)), cb = mix(4, 7, d);
    const m = Math.min(1, mAt(x, y));
    // marbling : mid brown #6e3d18 → caramel #a8703a → light tan #c08850 at the crests
    const m1 = sstep(0, .55, m), m2 = sstep(.55, 1, m);
    cr = mix(cr, mix(96, 150, m2), m1); cg = mix(cg, mix(52, 96, m2), m1); cb = mix(cb, mix(20, 46, m2), m1);
    if (m2 > .75) { const t = (m2 - .75) / .25 * .4; cr = mix(cr, 178, t); cg = mix(cg, 122, t); cb = mix(cb, 66, t); }
    // crema ring : golden foam #b27a3e → #c8955a near the wall, soft speckled inner edge
    const ri = ringAt(a), grain = nz2(x * .09, y * .09, 2);
    const cm = sstep(ri - .035, ri + .02, d + (grain - .5) * .03);
    if (cm > 0) {
      const t = sstep(ri, 1, d), mott = nz(x * .03, y * .03, 3) - .5;
      const fr = mix(150, 200, t) + mott * 44, fg = mix(96, 146, t) + mott * 34, fb = mix(42, 78, t) + mott * 24;
      cr = mix(cr, fr, cm); cg = mix(cg, fg, cm); cb = mix(cb, fb, cm);
    }
    D[k] = cr; D[k + 1] = cg; D[k + 2] = cb; D[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);

  // 2) bubbles : packed (grid rejection), big at the wall, small inward + a sprinkle of micro-bubbles
  const cell = 8, gw = S / cell, occ = new Float32Array(gw * gw);
  const free = (x, y, b) => {
    const x0 = Math.max(0, Math.floor((x - b - 14) / cell)), x1 = Math.min(gw - 1, Math.floor((x + b + 14) / cell));
    const y0 = Math.max(0, Math.floor((y - b - 14) / cell)), y1 = Math.min(gw - 1, Math.floor((y + b + 14) / cell));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const o = occ[j * gw + i]; if (!o) continue;
      const ox = (i + .5) * cell, oy = (j + .5) * cell;
      if (Math.hypot(ox - x, oy - y) < o + b + 1.2) return false;
    }
    return true;
  };
  const bubble = (x, y, b) => {
    // shadowed pit : dark centre, warm rim, bright lip on the lower-right, specular dot upper-left
    let gr = g.createRadialGradient(x + b * .12, y + b * .12, 0, x, y, b);
    gr.addColorStop(0, 'rgba(40,18,6,.95)'); gr.addColorStop(.55, 'rgba(62,30,10,.92)');
    gr.addColorStop(.8, 'rgba(120,70,30,.85)'); gr.addColorStop(1, 'rgba(214,166,104,.0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, b * 1.08, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(236,196,140,.55)'; g.lineWidth = Math.max(.8, b * .16);
    g.beginPath(); g.arc(x, y, b * .92, Math.PI * .05, Math.PI * .75); g.stroke();
    g.fillStyle = 'rgba(255,240,215,.75)';
    g.beginPath(); g.ellipse(x - b * .38, y - b * .4, Math.max(.7, b * .2), Math.max(.5, b * .13), -.7, 0, Math.PI * 2); g.fill();
    const ci = Math.floor(y / cell) * gw + Math.floor(x / cell); occ[ci] = Math.max(occ[ci], b);
  };
  for (let n = 0; n < 40000; n++) {
    const a = r() * Math.PI * 2, ri = ringAt(a), depth = Math.pow(r(), .8);        // 0 = wall, 1 = inner edge
    const d = 1 - .018 - depth * (1 - ri - .01);
    const big = 1 - depth;
    const th = 1 - ri;                                                              // local crema thickness
    let b = R * (.006 + (.012 + .22 * th) * Math.pow(big, 1.8) * (.35 + Math.pow(r(), 1.5) * 1.1));
    const x = R + Math.cos(a) * d * R, y = R + Math.sin(a) * d * R;
    if (Math.hypot(x - R, y - R) + b > R * .985) b = R * .985 - Math.hypot(x - R, y - R);
    if (b < 2.2 || !free(x, y, b)) continue;
    bubble(x, y, b);
  }
  // micro-bubbles leaking past the crema edge
  for (let n = 0; n < 900; n++) {
    const a = r() * Math.PI * 2, ri = ringAt(a), d = ri - r() * .09, b = 1.2 + r() * 2.2;
    const x = R + Math.cos(a) * d * R, y = R + Math.sin(a) * d * R;
    g.fillStyle = `rgba(${150 + r() * 50},${100 + r() * 40},${50 + r() * 30},${.35 + r() * .35})`;
    g.beginPath(); g.arc(x, y, b, 0, Math.PI * 2); g.fill();
  }

  // 3) meniscus : thin dark line where the liquid meets the wall, faint warm lift just inside
  let rg = g.createRadialGradient(R, R, R * .955, R, R, R);
  rg.addColorStop(0, 'rgba(70,36,12,0)'); rg.addColorStop(.6, 'rgba(70,36,12,.25)'); rg.addColorStop(1, 'rgba(40,18,6,.85)');
  g.fillStyle = rg; g.fillRect(0, 0, S, S);
  return c;
}

return { glazeCanvas: glazeCanvas, beadCanvas: beadCanvas, coffeeCanvas: coffeeCanvas };
})();
