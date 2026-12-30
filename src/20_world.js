// ───────────── بذرة / world: atmosphere, light directions, eroded terrain ─────────────

// ── Atmosphere: single scattering (Rayleigh + Mie + ozone) with a cheap multi-scatter lift ──
const ATM = (() => {
  const Rg = 6360, Rt = 6440, bR = [5.8e-3, 13.5e-3, 33.1e-3], bO = [0.65e-3, 1.881e-3, 0.085e-3], HR = 8, HM = 1.2, NH = 48, NM = 128;
  let lut = null, lutMie = -1;
  const dT = (h, mu, mie) => { // optical depth to space from altitude h (km) with zenith cosine mu
    const r = Rg + h, b = r * mu, disc = b * b - r * r + Rt * Rt, tmax = -b + Math.sqrt(Math.max(disc, 0)), g = b * b - r * r + Rg * Rg; if (mu < 0 && g > 0 && h > 0.001) { const q = -b - Math.sqrt(g); if (q > 0) return [60, 60, 60]; }
    let oR = 0, oM = 0, oO = 0; const N = 24, ds = tmax / N; for (let i = 0; i < N; i++) { const t = (i + .5) * ds, y = Math.sqrt(r * r + t * t + 2 * r * mu * t) - Rg; oR += Math.exp(-y / HR); oM += Math.exp(-y / HM); oO += Math.max(0, 1 - Math.abs(y - 25) / 15); }
    return [0, 1, 2].map(c => (oR * bR[c] + oM * mie * 1.1 + oO * bO[c]) * ds);
  };
  const build = mie => { if (lutMie === mie) return; lutMie = mie; lut = new Float32Array(NH * NM * 3); for (let i = 0; i < NH; i++) for (let j = 0; j < NM; j++) { const h = Math.pow(i / (NH - 1), 2) * 80, x = j / (NM - 1) * 2 - 1, mu = Math.sign(x) * x * x, o = dT(h, mu, mie); for (let c = 0; c < 3; c++) lut[(i * NM + j) * 3 + c] = Math.exp(-o[c]); } };
  const T = (h, mu, o) => { const a = Math.sqrt(clamp(h / 80)) * (NH - 1), b = (Math.sign(mu) * Math.sqrt(Math.abs(mu)) * .5 + .5) * (NM - 1), i = Math.min(a | 0, NH - 2), j = Math.min(b | 0, NM - 2), u = a - i, v = b - j; for (let c = 0; c < 3; c++) { const k = (i * NM + j) * 3 + c; o[c] = (lut[k] * (1 - v) + lut[k + 3] * v) * (1 - u) + (lut[k + NM * 3] * (1 - v) + lut[k + NM * 3 + 3] * v) * u; } return o; };
  const S = [0, 0, 0], Tv = [0, 0, 0];
  function radiance(dir, sun, mie, out) {
    const h0 = .05, r0 = Rg + h0, mu = Math.max(dir[1], .0005), tm = -r0 * mu + Math.sqrt(r0 * r0 * mu * mu - r0 * r0 + Rt * Rt), c = V.dot(dir, sun), pR = 3 / (16 * PI) * (1 + c * c), g = .78, pM = 3 / (8 * PI) * ((1 - g * g) * (1 + c * c)) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * c, 1.5));
    const N = 20; let R = 0, G = 0, B = 0, tp = 0; Tv[0] = Tv[1] = Tv[2] = 0; const ms = .055 * sstep(-.12, .35, sun[1]);
    for (let i = 0; i < N; i++) {
      const t1 = tm * Math.pow((i + 1) / N, 2), t = (tp + t1) / 2, ds = t1 - tp; tp = t1; const r = Math.sqrt(r0 * r0 + t * t + 2 * r0 * mu * t), y = r - Rg, dR = Math.exp(-y / HR), dM = Math.exp(-y / HM), dO = Math.max(0, 1 - Math.abs(y - 25) / 15);
      const ms_ = (r0 * sun[1] + t * c) / r; T(y, ms_, S);
      for (let k = 0; k < 3; k++) { const ex = (dR * bR[k] + dM * mie * 1.1 + dO * bO[k]) * ds, tv = Math.exp(-(Tv[k] + ex * .5)); Tv[k] += ex; const sc = (dR * bR[k] * pR + dM * mie * pM) * S[k] + (dR * bR[k] + dM * mie) * ms * (.35 + .65 * Math.sqrt(S[k])); const L = tv * sc * ds; if (k === 0) R += L; else if (k === 1) G += L; else B += L; }
    } out[0] = R; out[1] = G; out[2] = B; return out;
  }
  return { build, radiance, sunT: (h, mu) => T(h, mu, [0, 0, 0]) };
})();

const EW = 256, EH = 128; // environment panorama: u = azimuth (centre looks at -z), v = signed sqrt elevation
const envDir = (i, j) => { const a = ((i + .5) / EW - .5) * TAU, q = (j + .5) / EH * 2 - 1, e = Math.sign(q) * q * q * PI / 2; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; };

function buildSky(g) {
  const el = g.el * PI / 180, az = g.az * PI / 180, dir = [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)];
  const env = new Float32Array(EW * EH * 4), night = g.night || 0, I = night ? .012 : 20, tint = night ? [.62, .8, 1.25] : [1, 1, 1], o = [0, 0, 0];
  let sunC, sunHi;
  if (g.studio) { // soft-box photo studio
    const top = hex(g.bg || '#d9d4cc').map(x => Math.pow(x, 2.2)); const box = (d, c, w, h) => { const r = V.norm(V.cross([0, 1, 0], c)), u = V.cross(c, r), k = V.dot(d, c); if (k <= 0) return 0; const x = Math.abs(V.dot(d, r) / k) / w, y = Math.abs(V.dot(d, u) / k) / h; return (1 - sstep(.92, 1.04, x)) * (1 - sstep(.92, 1.04, y)); };
    const fl = g.flip || 1, A = V.norm([-.9 * fl, .75, .35]), B = V.norm([.95 * fl, .35, -.1]), C = V.norm([.1 * fl, 1, -.35]), D = V.norm([.62 * fl, .5, .9]), Bk = V.norm([-.8 * fl, .3, -.62]), Fr = V.norm([-.15 * fl, -.02, 1]);
    for (let j = 0; j < EH; j++) for (let i = 0; i < EW; i++) { const d = envDir(i, j), k = (j * EW + i) * 4, b = 15 * box(d, A, .46, .75) + 5.5 * box(d, B, .24, 1.15) + 6 * box(d, C, .9, .3) + 4.5 * box(d, D, .42, .8) + 3.5 * box(d, Bk, .13, 1.1) + 1.1 * box(d, Fr, 1.1, .5), a = d[1] < 0 ? .6 : mix(.6, .3, d[1]); for (let c = 0; c < 3; c++) env[k + c] = top[c] * a * .24 + b * [1, .97, .92][c]; env[k + 3] = 1; }
    sunC = [5.2, 5, 4.7]; sunHi = sunC; return { env, sun: V.norm([-.75 * fl, .9, .5]), sunC, sunHi, soft: .3, ground: V.mul(top, 1.2), avg: top };
  }
  if (g.space || g.under) { // no air at all, or nothing but water
    const mu = Math.max(dir[1], .05), S0 = g.under ? [5.2, 6.1, 5.0] : [20, 19.3, 18.2], ga = g.groundAlb || [.2, .2, .2], E = [0, 1, 2].map(c => ga[c] * S0[c] * mu / PI * (g.under ? 1.1 : .85)), avg = [0, 0, 0]; let w = 0;
    for (let j = 0; j < EH; j++) for (let i = 0; i < EW; i++) { const d = envDir(i, j), k = (j * EW + i) * 4, y = d[1]; let c; if (y < 0) c = E; else if (g.under) { const s = Math.pow(Math.max(V.dot(d, dir), 0), 18), t = Math.pow(y, .85); c = [mix(.014, .62, t) + s * 1.4, mix(.15, 1.25, t) + s * 2, mix(.33, 1.5, t) + s * 2]; } else { const t = .35 + .65 * Math.pow(Math.max(0, -V.dot(d, V.norm([dir[0], 0, dir[2]]))), 2); c = [.42 * t, .48 * t, .62 * t]; } env.set([c[0], c[1], c[2], 1], k); if (y >= 0) { const q = Math.abs((j + .5) / EH * 2 - 1) * Math.sqrt(1 - y * y); for (let e = 0; e < 3; e++) avg[e] += c[e] * q; w += q; } }
    return { env, sun: dir, sunC: S0, sunHi: S0, soft: g.under ? .03 : .006, ground: E, avg: V.mul(avg, 1 / w) };
  }
  const mie = 4e-3 * (1 + (g.haze || 0) * 6); ATM.build(mie); const cov = clamp(g.cloud || 0), grey = cov > .8 ? (cov - .8) / .2 : 0;
  const mu = Math.sin(Math.max(el, -.02)), t0 = ATM.sunT(.05, mu), t1 = ATM.sunT(2.5, Math.sin(el + .028));
  if (g.mars) { tint[1] = .84; tint[2] = .66; } sunC = t0.map((t, c) => t * I * tint[c] * (1 - grey * .93) * sstep(-.015, .02, el)); sunHi = t1.map((t, c) => t * I * tint[c]);
  const avg = [0, 0, 0]; let w = 0;
  for (let j = EH / 2; j < EH; j++) for (let i = 0; i < EW; i++) {
    const d = envDir(i, j), k = (j * EW + i) * 4; ATM.radiance(d, dir, mie, o); if (g.mars) { const l = (o[0] + o[1] + o[2]) / 3 * (1.35 - .5 * d[1]); o[0] = l * 1.5; o[1] = l * .92; o[2] = l * .56; } const lum = (o[0] + o[1] + o[2]) / 3;
    for (let c = 0; c < 3; c++) env[k + c] = mix(o[c], lum * [.95, 1, 1.06][c] * (1 + .5 * d[1]) * 1.1, grey * .9) * I * tint[c] + (night ? [.00016, .00024, .00048][c] : [.004, .006, .012][c] * sstep(-.25, 0, el));
    if (g.glow && night) { const h = Math.exp(-d[1] * 9) * g.glow; env[k] += h * .02; env[k + 1] += h * .0115; env[k + 2] += h * .006; }
    env[k + 3] = 1; const s = Math.sin(((j + .5) / EH * 2 - 1) ** 2 * PI / 2), ds = Math.abs((j + .5) / EH * 2 - 1) * Math.cos(Math.asin(s)); if (g.aurora) { const a = Math.pow(d[1], .7) * (.6 + .4 * Math.sin(d[0] * 5)); env[k] += a * .0009; env[k + 1] += a * .0032; env[k + 2] += a * .0024; } for (let c = 0; c < 3; c++) avg[c] += env[k + c] * ds; w += ds;
  } for (let c = 0; c < 3; c++) avg[c] /= w;
  const ga = g.groundAlb || [.25, .22, .18], E = [0, 1, 2].map(c => ga[c] * (avg[c] + sunC[c] * Math.max(mu, 0) / PI * .8)); // light bounced off the ground
  for (let j = 0; j < EH / 2; j++) for (let i = 0; i < EW; i++) { const k = (j * EW + i) * 4; for (let c = 0; c < 3; c++) env[k + c] = E[c]; env[k + 3] = 1; }
  return { env, sun: dir, sunC, sunHi, soft: night ? .012 : .011 + .02 * cov + grey * .3, ground: E, avg };
}

// Importance-sampled sky directions; every accumulated frame lights the scene from one of them.
function skySamples(sky, n, R, G = 0) {
  const W = 64, H = 24, cell = [], L = []; let tot = 0, sa = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const y = (j + .5) / H, q = Math.sqrt(Math.asin(y) / (PI / 2)), a = (i + .5) / W, x = Math.min(EW - 1, a * EW | 0), r = Math.min(EH - 1, (q * .5 + .5) * EH | 0), k = (r * EW + x) * 4, c = [sky.env[k], sky.env[k + 1], sky.env[k + 2]], l = c[0] * .3 + c[1] * .6 + c[2] * .1; cell.push([a, y, c]); L.push(l); tot += l; }
  const N = W * H, cdf = []; for (let i = 0; i < N; i++) { const p = .45 / N + .55 * L[i] / tot; sa += p; cdf.push(sa); L[i] = p; }
  const out = []; let k = 0; const off = R();
  for (let i = 0; i < n; i++) { const u = (i + off) / n * sa; while (cdf[k] < u && k < N - 1) k++; const [a, y, c] = cell[k], jy = clamp(y + (R() - .5) / H, .03, .999), ja = (a - .5 + (R() - .5) / W) * TAU, q = Math.sqrt(1 - jy * jy), wt = 1 / (L[k] / sa * N); out.push({ d: [Math.sin(ja) * q, jy, -Math.cos(ja) * q], c: V.mul(c, wt) }); }
  if (G) { const o = []; for (let f = 0; f < G; f++) for (let i = f; i < n; i += G) o.push(out[i]); return o; } // every handful covers the whole sky
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out;
}

// ── Hydraulic erosion: thousands of raindrops carve real gullies into raw noise ──
function erode(H, N, drops, R, cell) {
  const g = (x, z) => H[z * N + x];
  for (let d = 0; d < drops; d++) {
    let x = R() * (N - 3) + 1, z = R() * (N - 3) + 1, dx = 0, dz = 0, sp = 1, w = 1, s = 0;
    for (let i = 0; i < 46; i++) {
      const X = x | 0, Z = z | 0, u = x - X, v = z - Z, a = g(X, Z), b = g(X + 1, Z), c = g(X, Z + 1), e = g(X + 1, Z + 1), gx = (b - a) * (1 - v) + (e - c) * v, gz = (c - a) * (1 - u) + (e - b) * u, h = (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + e * u) * v;
      dx = dx * .25 - gx * .75; dz = dz * .25 - gz * .75; const l = Math.hypot(dx, dz); if (l < 1e-6) break; dx /= l; dz /= l; const x2 = x + dx, z2 = z + dz; if (x2 < 1 || z2 < 1 || x2 > N - 2 || z2 > N - 2) break;
      const X2 = x2 | 0, Z2 = z2 | 0, u2 = x2 - X2, v2 = z2 - Z2, h2 = (g(X2, Z2) * (1 - u2) + g(X2 + 1, Z2) * u2) * (1 - v2) + (g(X2, Z2 + 1) * (1 - u2) + g(X2 + 1, Z2 + 1) * u2) * v2, dh = h2 - h, cap = Math.max(-dh / cell, .012) * sp * w * 5 * cell / 12;
      if (s > cap || dh > 0) { const q = dh > 0 ? Math.min(dh, s) : (s - cap) * .3; s -= q; H[Z * N + X] += q * (1 - u) * (1 - v); H[Z * N + X + 1] += q * u * (1 - v); H[Z * N + N + X] += q * (1 - u) * v; H[Z * N + N + X + 1] += q * u * v; }
      else { const q = Math.min((cap - s) * .32, -dh); s += q; for (let oz = -1; oz <= 2; oz++) for (let ox = -1; ox <= 2; ox++) { const k = Math.max(0, 1.9 - Math.hypot(ox - u, oz - v)) * .118; const p = (Z + oz) * N + X + ox; if (p >= 0 && p < N * N) H[p] -= q * k; } }
      sp = Math.sqrt(Math.max(0, sp * sp - dh * .5 / cell * 12 / 4)); sp = Math.min(sp, 4); w *= .985; x = x2; z = z2;
    }
  }
}

// ── Terrain: one height function per biome. Camera sits near the origin and looks down -z ──
function gullies(H, N, cell, seed) { // water cuts valleys down the slope, smaller ones into the bigger ones: drawn straight from the slope, no drops to follow
  const h1 = (i, j, k) => { let q = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k + seed, 1274126177); q = Math.imul(q ^ q >>> 13, 1103515245); return ((q ^ q >>> 16) >>> 0) / 4294967296; }, O = Float32Array.from(H), OC = [340, 170, 85];
  for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) { const k = j * N + i; if (H[k] < 25) continue; let gx = (H[k + 2] - H[k - 2]) / (4 * cell), gz = (H[k + 2 * N] - H[k - 2 * N]) / (4 * cell), add = 0; const s0 = Math.min(1, Math.hypot(gx, gz) * 1.7), e = s0 * (2 - s0) * Math.min(1, (H[k] - 25) / 160);
    for (let o = 0; o < OC.length; o++) { const L = OC[o], l = Math.hypot(gx, gz) || 1e-6, px = -gz / l, pz = gx / l, x = i * cell / L, z = j * cell / L, X = Math.floor(x), Z = Math.floor(z); let c = 0, s = 0, w = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const rx = x - X - a - .5 - (h1(X + a, Z + b, o) - .5) * .8, rz = z - Z - b - .5 - (h1(X + a, Z + b, o + 40) - .5) * .8, q = Math.exp(-(rx * rx + rz * rz) * 2.4), f = (rx * px + rz * pz) * 6.2832; c += Math.cos(f) * q; s += Math.sin(f) * q; w += q; }
      c /= w; s /= w; const m = Math.hypot(c, s), n = 1 / Math.max(m, .5); c *= n; s *= n; const A = L * .05 * e; add += A * c; const D = -A * 6.2832 / L * s; gx += px * D; gz += pz * D; } O[k] = H[k] + add; }
  H.set(O);
}
function growTerrain(g, seed, q) {
  const n = Noise(seed ^ 0x51ed), R = fork(seed, 'terrain'), b = g.biome, flats = [], T = { flats };
  const mtn = { mountains: 1, lake: 1, snow: 1, meadow: 0, forest: 0, desert: 0, sea: 0, island: 0, city: 0, village: 0 }[b]; T.mt = g.mountains !== undefined ? g.mountains : (mtn || 0);
  const N = q > .6 ? 560 : 300, S = 7600, cell = S / N; let H = null, blur = null;
  if (T.mt > 0) {
    H = new Float32Array(N * N); const ox = R() * 99, oz = R() * 99, peakX = R.r(-.55, .55), px2 = -Math.sign(peakX) * R.r(.5, 1.1);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i / N - .5) * S, z = -(j / N) * S, d = Math.hypot(x, z), a = x / (d + 1); let u = x / 2300 + ox, v = z / 2300 + oz; const wx = n.fbm(u * 1.3, v * 1.3, 3), wz = n.fbm(u * 1.3 + 9, v * 1.3 + 4, 3); u += wx * .28; v += wz * .28;
      const env = sstep(620, 2700, d) * (.42 + .8 * Math.exp(-Math.pow((a - peakX) / .3, 2)) + .5 * Math.exp(-Math.pow((a - px2) / .3, 2))) * (1 - .55 * Math.exp(-Math.pow((a - (peakX + px2) / 2) / .13, 2)));
      H[j * N + i] = Math.max(0, Math.pow(n.ridge(u, v, 7, .5), 1.12) * 1850 * env) + n.fbm(x / 700, z / 700, 3) * 26 * sstep(300, 900, d);
    }
    erode(H, N, q > .6 ? 150000 : 34000, R, cell); if (g.deck || g.road) gullies(H, N, cell, seed); blur = Float32Array.from(H);
    for (let p = 0; p < 3; p++) for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; blur[k] = (blur[k - 1] + blur[k + 1] + blur[k - N] + blur[k + N] + blur[k] * 2) / 6; }
  }
  const samp = (F, x, z) => { z = -Math.abs(z); let a = (x / S + .5) * N, c = -z / S * N; if (a < 1 || c < 0 || a > N - 3 || c > N - 3) return 0; const i = a | 0, j = Math.max(c | 0, 1); let u = a - i, v = clamp(c - j); const w = (t) => [((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, (t - 1) * t * t / 2], U = w(u), W = w(v); let s = 0; for (let r = 0; r < 4; r++) { const o = (j + r - 1) * N + i; s += W[r] * (U[0] * F[o - 1] + U[1] * F[o] + U[2] * F[o + 1] + U[3] * F[o + 2]); } return s; };
  T.water = ['sea', 'lake', 'island'].includes(b) || g.water ? 0 : null; const shore = g.shore || { sea: R.r(9, 15), island: R.r(7, 11), lake: R.r(13, 20) }[b] || 16, sx = R.r(-.35, .35), wob = R() * 50;
  const isl = b === 'island' ? { x: R.r(-14, 14), z: -R.r(95, 125), r: R.r(26, 36) } : null; T.isl = isl;
  const rid = v => { const r = 1 - Math.abs(v); return r; }, wd = R.r(-.5, .5), cw = Math.cos(wd), sw = Math.sin(wd), k0 = R() * 60;
  const h2 = (i, j, k) => { let q = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k * 7 + seed, 1274126177); q = Math.imul(q ^ q >>> 13, 1103515245); return ((q ^ q >>> 16) >>> 0) / 4294967296; };
  const craters = (x, z) => { let h = 0; for (const [s, k] of [[2.4, 1], [8.5, 2], [33, 3], [160, 4]]) { const X = Math.floor(x / s), Z = Math.floor(z / s); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = X + i, c = Z + j; if (h2(a, c, k) > .6) continue; const r = s * (.13 + .3 * Math.pow(h2(a, c, k + 9), 2)), t = Math.hypot(x / s - a - .3 - .4 * h2(a, c, k + 19), z / s - c - .3 - .4 * h2(a, c, k + 29)) * s / r; if (t < 2.2) h += r * (t < 1 ? .3 * t * t - .24 : .06 * Math.exp(-(t - 1) * 3.4)) * (s > 100 ? .5 : 1); } } return h; };
  const raw = (x, z) => {
    const d = Math.hypot(x, z); let h = 0;
    if (b === 'desert') {
      const u = (x * cw + z * sw), v = (-x * sw + z * cw), w = n.fbm(u / 420 + k0, v / 420, 2) * 130; const A = rid(n((u + w) / 330 + k0, v / 210 + 3)), B = rid(n((u + w * .6) / 92 + 7, v / 60 + k0)), C = rid(n(u / 27 + 17, v / 19 + k0));
      h = Math.pow(A, 2.6) * 62 * sstep(70, 420, d) + Math.pow(B, 2.2) * mix(2.6, 11, sstep(40, 260, d)) + Math.pow(C, 2) * mix(.42, 1.3, sstep(15, 90, d)) + n.fbm(x / 9, z / 9, 2) * .1; h *= (T.sandAmp || 1);
    } else if (b === 'sea' || b === 'island' || b === 'lake' || T.water === 0) {
      const s = -z - shore - x * sx - n.fbm(x / 26 + wob, z / 40, 3) * 7; const far = b === 'lake' ? sstep(560, 800, d + n.fbm(x / 260, z / 260, 3) * 190 - Math.abs(x) * .32) : 0;
      h = s < 0 ? 1.55 * Math.pow(clamp(-s / 16), .75) + n.fbm(x / 7, z / 7, 3) * .13 * sstep(0, 6, -s) + (s < -16 ? Math.min(7, (-s - 16) * .05) + n.fbm(x / 70, z / 70, 3) * 3 * sstep(16, 90, -s) : 0) : -Math.pow(s, .8) * .19; if (h < 0) h = Math.max(h, -14);
      if (b === 'lake') h = Math.max(h, mix(-14, 3 + n.fbm(x / 130, z / 130, 4) * 14 + (d - 650) * .02, far));
      if (isl) { const e = Math.hypot(x - isl.x, (z - isl.z) * 1.35) / isl.r + n.fbm(x / 17 + 5, z / 17, 3) * .3; h = Math.max(h, (1 - e * e) * 4.6 - .15); }
    } else if (b === 'moon') { h = n.fbm(x / 70 + k0, z / 70, 4) * 3.4 * sstep(10, 90, d) + n.fbm(x / 5, z / 5 + k0, 3) * .07 + Math.pow(clamp(n.fbm(x / 1100 + 3, z / 1100, 5) * .6 + .5), 2) * 720 * sstep(500, 2800, d) + craters(x, z); }
    else if (b === 'reef') { h = n.fbm(x / 9 + k0, z / 9, 3) * .22 + Math.pow(clamp(n.fbm(x / 26 + k0, z / 26 + 4, 4) * 1.5 + .1), 1.6) * 5.5 * sstep(5, 26, d) + n.fbm(x / 60, z / 60 + k0, 3) * 6 * sstep(20, 90, d); }
    else if (b === 'city') { h = .0; }
    else { const k = { mountains: 1, snow: .8, meadow: 1.25, forest: .7, village: .9 }[b] || 1; h = (n.fbm(x / 85 + k0, z / 85, 4) * 4.2 * sstep(8, 90, d) + n.fbm(x / 15, z / 15 + k0, 3) * .34 + n.fbm(x / 330, z / 330 + k0, 3) * 24 * sstep(80, 500, d)) * k; }
    if (H) { const f = b === 'lake' ? sstep(620, 900, d) : sstep(200, 800, d); if (f > 0) { const m = samp(H, x, z) * T.mt * f; h += m; const rough = clamp(m / 260); h += (n.ridge(x / 260, z / 260, 5, .52) - .4) * 74 * rough + n.fbm(x / 30, z / 30, 2) * 6 * rough; } }
    return h;
  };
  T.raw = raw;
  T.height = (x, z) => { let h = T.raw(x, z); for (const f of flats) { const e = Math.hypot(x - f.x, z - f.z); if (e < f.r * 1.9) h = mix(f.h, h, sstep(f.r, f.r * 1.9, e)); } return h; };
  T.occ = (x, z) => H ? clamp(1 - (samp(blur, x, z) - samp(H, x, z)) / 60, .35, 1) : 1;
  T.n = n; T.shore = shore; T.shoreAt = x => shore + x * sx; T.seed = seed; T.b = b; return T;
}

const lin = h => hex(h);
function terrainMesh(T, g, q, land, D0, B = 0) { // fan of rows that get exponentially wider: detail exactly where the eye is
  const patch = land && B, rows = patch ? land.nz - 1 : land ? Math.round(mix(150, 420, q)) : g.paved ? 130 : Math.round(mix(230, 760, q)), half = g.half || 1.16, cols = patch ? land.nx - 1 : land ? Math.round(mix(360, 900, q)) : g.paved ? 400 : Math.round(mix(200, 560, q) * half / 1.16), near = .5, far = 7400, n = T.n, b = g.biome, m = new Mesh((rows + 1) * (cols + 1));
  const P = { sand: hex(b === 'desert' ? (g.sand || '#d9a566') : (g.sand || '#dcc59a')), wet: hex('#8d7350'), grass: hex(g.grass || '#4f5535'), grass2: hex(g.grass2 || '#79734d'), rock: hex('#7d766c'), rock2: hex('#57524c'), snow: hex('#f3f6fb'), soil: hex('#6b5236'), wood: hex('#2f4a22'), road: hex('#4a4a4d') };
  const snowy = b === 'snow' ? 1 : (g.snow || 0), hgt = new Float32Array((rows + 1) * (cols + 1)), X = new Float32Array(hgt.length), Z = new Float32Array(hgt.length);
  const RD = i => { const t = i / rows; if (g.deck) return t < .08 ? near * Math.pow(60 / near, t / .08) : 60 * Math.pow(far / 60, Math.pow((t - .08) / .92, .95)); const s = T.mt > 0 ? .4 : .66; return t < s ? near * Math.pow(260 / near, t / s) : 260 * Math.pow(far / 260, Math.pow((t - s) / (1 - s), .93)); };
  for (let i = 0; i <= rows; i++) { const r = i || half < 3 ? RD(i) : .01; for (let j = 0; j <= cols; j++) { const a = (j / cols * 2 - 1) * half, k = i * (cols + 1) + j; if (patch) { X[k] = land.b[0] + j * land.c; Z[k] = land.b[1] + i * land.c - D0; } else { X[k] = Math.sin(a) * r; Z[k] = 4 - Math.cos(a) * r; } hgt[k] = T.height(X[k], Z[k]); } }
  const snowLine = snowy ? -99 : mix(1150, 780, clamp(T.mt)) * (g.warm ? 1.6 : 1);
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    const k = i * (cols + 1) + j, x = X[k], z = Z[k], h = hgt[k], k1 = i < rows ? k + cols + 1 : k, k0 = i ? k - cols - 1 : k, l = j ? k - 1 : k, r = j < cols ? k + 1 : k;
    let N = V.norm(V.cross([X[r] - X[l], hgt[r] - hgt[l], Z[r] - Z[l]], [X[k1] - X[k0], hgt[k1] - hgt[k0], Z[k1] - Z[k0]])); if (N[1] < 0) N = V.mul(N, -1);
    const sl = 1 - N[1], d = Math.hypot(x, z), v = n.fbm(x / 34, z / 34, 3); let c, ripple = 0, rock = 0, gr = 0, rough = .95;
    if (b === 'desert') { c = V.mix(P.sand, shade(P.sand, .86), clamp(v * .8 + .4)); ripple = 1 - sstep(.05, .22, sl) * .6; }
    else if (b === 'moon') { c = shade(P.sand, .8 + .34 * clamp(v * .8 + .5) + .1 * n.fbm(x / 3, z / 3, 3)); rock = .3; rough = .98; }
    else if (b === 'reef') { const r = sstep(.12, .34, sl + v * .05); c = V.mix(P.sand, V.mix(hex('#6b6f4e'), hex('#8a5f6e'), clamp(v + .5)), r); rock = r * .8; ripple = (1 - r) * .75; }
    else if (T.water === 0 && d < 520 && b !== 'lake') { const wet = 1 - sstep(.02, .38, h + v * .1); c = V.mix(P.sand, P.wet, wet * .8); rough = mix(.95, .28, wet); ripple = .3 * (1 - wet); if (T.isl) { const e = sstep(1.5, 2.6, h + v * .6) * sstep(40, 60, d); c = V.mix(c, P.grass, e); gr = e; } }
    else if (b === 'city') { c = P.road; rough = .8; }
    else {
      const m = clamp(v * .9 + .5); c = V.mix(P.grass, P.grass2, m * sstep(0, 1, m)); gr = 1; if (g.deck) c = V.mix(c, P.grass, .5); if (patch) { const e = sstep(.12, .42, n.fbm(x / 13 + 40, z / 13, 4)) * .8 + sstep(1.8, .4, land.off(x, z + D0)) * .6; c = V.mix(c, V.mix(P.soil, P.grass2, .5), clamp(e) * .8); gr = 1 - clamp(e) * .6; const kd = land.dirt(x, z + D0); if (kd > 0) { c = V.mix(c, V.mix(hex('#6e5a45'), hex('#9a866b'), clamp(v + .5)), Math.min(1, kd * 1.15)); gr *= 1 - Math.min(1, kd * 1.4); } } const wood = sstep(140, 420, d) * sstep(-.25, .2, n.fbm(x / 210, z / 210, 3)) * (1 - sstep(520, 820, h)); c = V.mix(c, P.wood, wood * .75);
      if (T.water === 0) { const s = 1 - sstep(.08, .7, h + v * .25); c = V.mix(c, V.mix(P.soil, P.rock, .6), s); gr *= 1 - s; }
      rock = clamp((patch ? sstep(.13, .3, sl + v * .035) : sstep(.2, .42, sl + v * .06) * sstep(60, 300, d)) + sstep(430, 900, h + v * 160) * .8); c = V.mix(c, V.mul(V.mix(P.rock, P.rock2, clamp(n.fbm(x / 60, (z + h) / 60, 3) + .5)), patch ? 1.3 : 1), rock); gr *= 1 - rock;
      const sn = sstep(snowLine - 130, snowLine + 190, h + v * 240) * (1 - sstep(.3, .56, sl - (snowy ? .1 : 0))); if (sn > 0) { c = V.mix(c, P.snow, sn); gr *= 1 - sn; rock *= 1 - sn * .85; rough = mix(rough, .7, sn); ripple = -sn; }
    }
    const occ = clamp(T.occ(x, z)); if (g.drawn) { gr *= .1; rock *= .35; if (b !== 'desert') ripple = 0; } m.c = c; m.cp = ((clamp(c[0]) * 255) | 0) | ((clamp(c[1]) * 255) | 0) << 8 | ((clamp(c[2]) * 255) | 0) << 16 | ((occ * 255) | 0) << 24; m.mp = ((rough * 255) | 0) | ((clamp(ripple * .5 + .5) * 255) | 0) << 8 | ((clamp(rock) * 255) | 0) << 16 | ((clamp(gr) * 255) | 0) << 24;
    m.v(x, h, z, N[0], N[1], N[2]);
  }
  if (land && !patch) { const t = terrainMesh(T, g, q, land, D0, 1), e = land.b, ins = k => X[k] > e[0] && X[k] < e[2] && Z[k] + D0 > e[1] && Z[k] + D0 < e[3], v0 = m.nv; addMesh(m, t); const n = m.ni; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const o = i * (cols + 1) + j; if (!(ins(o) && ins(o + 1) && ins(o + cols + 2) && ins(o + cols + 1))) m.q(o, o + 1, o + cols + 2, o + cols + 1); } const M = m.done(); M.rowIx = n; M.rows = 1; M.rowR = [0, 1e9]; M.all = 1; return M; }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const o = i * (cols + 1) + j; m.q(o, o + 1, o + cols + 2, o + cols + 1); } if (patch) { const G = [P.grass, P.grass2, P.rock]; rockFaces(land, m, T, D0, gr => { const c = V.mix(G[2], G[1], gr); m.c = c; m.cp = ((clamp(c[0]) * 255) | 0) | ((clamp(c[1]) * 255) | 0) << 8 | ((clamp(c[2]) * 255) | 0) << 16 | 255 << 24; m.mp = 242 | 128 << 8 | (((1 - gr) * 255) | 0) << 16 | ((gr * 255) | 0) << 24; }); return m; }
  const M = m.done(); M.rowIx = cols * 6; M.rowR = Float32Array.from({ length: rows + 1 }, (_, i) => RD(i)); M.rows = rows; return M;
}
function waterMesh(q, half = 1.16) { const rows = Math.round(mix(200, 520, q)), cols = Math.round(mix(160, 420, q) * half / 1.16), m = new Mesh((rows + 1) * (cols + 1)); m.use([0, 0, 0], 'plain'); for (let i = 0; i <= rows; i++) { const r = .8 * Math.pow(9000 / .8, i / rows); for (let j = 0; j <= cols; j++) { const a = (j / cols * 2 - 1) * half; m.v(Math.sin(a) * r, 0, 4 - Math.cos(a) * r, 0, 1, 0); } } for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const o = i * (cols + 1) + j; m.q(o, o + 1, o + cols + 2, o + cols + 1); } return m.done(); }

// tiling 3D noise volume: R cloud body (perlin-worley), G/B worley detail, A smooth value noise
function noiseVolume() {
  const N = 64, D = new Float32Array(N * N * N * 4), R = RNG(777);
  const wor = f => { const P = new Float32Array(f * f * f * 3).map(() => R()); return (x, y, z) => { x *= f; y *= f; z *= f; const X = x | 0, Y = y | 0, Z = z | 0; let m = 9; for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const k = ((((Z + c + f) % f) * f + (Y + b + f) % f) * f + (X + a + f) % f) * 3, u = X + a + P[k] - x, v = Y + b + P[k + 1] - y, w = Z + c + P[k + 2] - z, d = u * u + v * v + w * w; if (d < m) m = d; } return 1 - Math.min(1, Math.sqrt(m)); }; };
  const val = f => { const P = new Float32Array(f * f * f).map(() => R()), s = t => t * t * (3 - 2 * t); return (x, y, z) => { x *= f; y *= f; z *= f; const X = x | 0, Y = y | 0, Z = z | 0, u = s(x - X), v = s(y - Y), w = s(z - Z), g = (a, b, c) => P[(((Z + c) % f) * f + (Y + b) % f) * f + (X + a) % f]; return mix(mix(mix(g(0, 0, 0), g(1, 0, 0), u), mix(g(0, 1, 0), g(1, 1, 0), u), v), mix(mix(g(0, 0, 1), g(1, 0, 1), u), mix(g(0, 1, 1), g(1, 1, 1), u), v), w); }; };
  const w4 = wor(4), w8 = wor(8), w14 = wor(14), v4 = val(4), v8 = val(8), v16 = val(16), v32 = val(32); let o = 0;
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / N, y = j / N, z = k / N, p = v4(x, y, z) * .5 + v8(x, y, z) * .28 + v16(x, y, z) * .15 + v32(x, y, z) * .07, a = w4(x, y, z), b = w8(x, y, z), c = w14(x, y, z); D[o++] = clamp(p * .62 + (a * .6 + b * .28 + c * .12) * .55); D[o++] = b * .65 + c * .35; D[o++] = c; D[o++] = v16(x, y, z) * .62 + v32(x, y, z) * .38; }
  return { N, D };
}
