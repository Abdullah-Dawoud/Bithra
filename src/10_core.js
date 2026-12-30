// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Ø¨Ø°Ø±Ø© / core: math, noise, mesh growing primitives â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const TAU = Math.PI * 2, PI = Math.PI;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  mad: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mix: (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)],
};
const hashStr = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
function RNG(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f();
  f.i = (a, b) => Math.floor(f.r(a, b + 1));
  f.pick = a => a[Math.floor(f() * a.length)];
  f.g = () => (f() + f() + f() + f() - 2) * 0.86;          // ~gaussian
  f.dir = () => { const z = f.r(-1, 1), a = f() * TAU, q = Math.sqrt(1 - z * z); return [q * Math.cos(a), z, q * Math.sin(a)]; };
  return f;
}
const fork = (seed, tag) => RNG((seed ^ hashStr(tag)) >>> 0);

// 2D gradient noise, about -1..1
function Noise(seed) {
  const R = RNG(seed), P = new Uint8Array(512), p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  const gx = new Float32Array(256), gy = new Float32Array(256);
  for (let i = 0; i < 256; i++) { gx[i] = Math.cos(i / 256 * TAU); gy[i] = Math.sin(i / 256 * TAU); }
  const n = (x, y) => {
    const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, a = X & 255, b = Y & 255;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const A = P[a] + b, B = P[a + 1] + b, h0 = P[A], h1 = P[B], h2 = P[A + 1], h3 = P[B + 1];
    const n0 = gx[h0] * fx + gy[h0] * fy, n1 = gx[h1] * (fx - 1) + gy[h1] * fy;
    const n2 = gx[h2] * fx + gy[h2] * (fy - 1), n3 = gx[h3] * (fx - 1) + gy[h3] * (fy - 1);
    return 1.5 * (n0 + u * (n1 - n0) + v * (n2 + u * (n3 - n2) - n0 - u * (n1 - n0)));
  };
  n.fbm = (x, y, o = 5, g = 0.5) => { let s = 0, a = 1, t = 0; for (let i = 0; i < o; i++) { s += a * n(x, y); t += a; a *= g; const X = x * 1.6 + y * 1.2; y = -x * 1.2 + y * 1.6; x = X + 13.7; } return s / t; };
  n.ridge = (x, y, o = 5, g = 0.5) => { let s = 0, a = 1, t = 0, w = 1; for (let i = 0; i < o; i++) { let r = 1 - Math.abs(n(x, y)); r *= r; s += a * r * w; w = clamp(r * 1.6); t += a; a *= g; const X = x * 1.6 + y * 1.2; y = -x * 1.2 + y * 1.6; x = X + 7.3; } return s / t; };
  return n;
}

// â”€â”€ matrices (column major, WebGL) â”€â”€
const M4 = {
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  persp(fy, asp, n, f) { const t = 1 / Math.tan(fy / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); },
  ortho(r, n, f) { return new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]); },
  look(e, fwd, up) { const z = V.norm(V.mul(fwd, -1)), x = V.norm(V.cross(up, z)), y = V.cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]); },
};

// â”€â”€ colour helpers ("#rrggbb" â‡„ [0..1]) â”€â”€
const hex = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const shade = (c, k) => [clamp(c[0] * k), clamp(c[1] * k), clamp(c[2] * k)];

// surface patterns understood by the light engine
const PAT = { plain: 0, bark: 1, wood: 2, brick: 3, plaster: 4, tile: 5, cloth: 6, leaf: 7, metal: 8, windows: 9, fur: 10, rock: 11, air: 17, gem: 18, fall: 19, glass: 12, skin: 13, flame: 14, petal: 15, blocks: 16, water: 17, paint: 20, asphalt: 21, facade: 22, curtain: 23, shop: 24, worn: 25, tint: 26, paving: 27, puff: 28, pool: 32, blade: 33, liquid: 34, airskin: 35 };
//            [rough, translucency, pattern, extra, emission]
const MAT = {
  plain: [.6, 0, 0, 0, 0], matte: [.95, 0, 0, 0, 0], wood: [.65, 0, 2, 0, 0], bark: [.95, 0, 1, 0, 0], brick: [.9, 0, 3, 0, 0], stone: [.9, 0, 11, 0, 0], blocks: [.95, 0, 16, 0, 0],
  airskin: [.42, 0, 35, 0, 0], plaster: [.92, 0, 4, 0, 0], tile: [.75, 0, 5, 0, 0], cloth: [.95, .35, 6, 0, 0], leaf: [.5, .6, 7, 0, 0], needle: [.88, .5, 7, 0, 0], petal: [.55, .55, 15, 0, 0], metal: [.28, 0, 8, 1, 0], gold: [.2, 0, 8, 1, 0], paint: [.16, 0, 20, 0, 0], asphalt: [.85, 0, 21, 0, 0], facade: [.9, 0, 22, 0, 0], curtain: [.2, 0, 23, 0, 0], shop: [.5, 0, 24, 0, 0], worn: [.6, 0, 25, 0, 0], tint: [.03, 0, 26, 0, 0], puff: [1, .6, 28, 0, 0], paving: [.9, 0, 27, 0, 0], chrome: [.06, 0, 8, 1, 0],
  gloss: [.12, 0, 0, 0, 0], ceramic: [.1, 0, 0, 0, 0], glass: [.05, 0, 12, 0, 0], roundwin: [.35, 0, 9, 1, 0], fur: [.9, .1, 10, 0, 0], hide: [.93, .04, 13, 0, 0], crust: [.72, .08, 31, 0, 0], skin: [.42, .12, 13, 0, 0], fruit: [.28, .08, 13, 0, 0], glow: [.6, 0, 0, 0, .6], air: [1, 0, 17, 0, 0], fall: [.7, .5, 19, 0, 0], flame: [.9, 0, 14, 0, 1], windows: [.35, 0, 9, 0, 0], rubber: [.7, 0, 0, 0, 0], water: [.04, 0, 32, 0, 0], liquid: [.3, 0, 34, 0, 0], milky: [.1, 0, 0, 0, 0], blade: [.55, .55, 33, 0, 0], leather: [.42, .02, 13, 0, 0], shoe: [.46, 0, 0, 0, 0], wax: [.4, .5, 0, 0, 0], yarn: [.97, .25, 0, 0, 0], foliage: [.34, .3, 0, 0, 0],
};

class Mesh {
  constructor(cap = 2048) { this.f = new Float32Array(cap * 6); this.u = new Uint32Array(this.f.buffer); this.nv = 0; this.ix = new Uint32Array(cap * 4); this.ni = 0; this.st = []; this.M = null; this.C = null; this.lo = [1e9, 1e9, 1e9]; this.hi = [-1e9, -1e9, -1e9]; this.color([.6, .6, .6]).mat('plain'); }
  color(c, k = 1) { if (typeof c === 'string') c = hex(c); this.c = [clamp(c[0] * k), clamp(c[1] * k), clamp(c[2] * k)]; this._c(); return this; }
  _c() { const c = this.c, e = this.e || 0; this.cp = ((c[0] * 255 + .5) | 0) | ((c[1] * 255 + .5) | 0) << 8 | ((c[2] * 255 + .5) | 0) << 16 | ((clamp(e) * 255) | 0) << 24; }
  mat(name, emi) { const m = MAT[name] || MAT.plain; if (m[2] === 12 || m[2] === 34 || m[2] === 14 || m[2] === 17) this.fx |= 1; if (m[2] === 26) this.fx |= 4; this.e = emi === undefined ? m[4] : emi; this.mp = ((m[0] * 255) | 0) | ((m[1] * 255) | 0) << 8 | m[2] << 16 | ((m[3] * 255) | 0) << 24; this._c(); return this; }
  use(c, m, e) { this.mat(m, e); return this.color(c); }
  // transforms: 3x4 row-major affine
  push(m) { this.st.push([this.M, this.C]); const a = this.M; if (a) { const o = new Array(12); for (let r = 0; r < 3; r++) { for (let c = 0; c < 4; c++) o[r * 4 + c] = a[r * 4] * m[c] + a[r * 4 + 1] * m[4 + c] + a[r * 4 + 2] * m[8 + c] + (c === 3 ? a[r * 4 + 3] : 0); } m = o; } this.M = m; this.C = [m[5] * m[10] - m[6] * m[9], m[6] * m[8] - m[4] * m[10], m[4] * m[9] - m[5] * m[8], m[2] * m[9] - m[1] * m[10], m[0] * m[10] - m[2] * m[8], m[1] * m[8] - m[0] * m[9], m[1] * m[6] - m[2] * m[5], m[2] * m[4] - m[0] * m[6], m[0] * m[5] - m[1] * m[4]]; if (m[0] * this.C[0] + m[1] * this.C[1] + m[2] * this.C[2] < 0) this.C = this.C.map(x => -x); return this; }
  pop() { [this.M, this.C] = this.st.pop(); return this; }
  at(x, y, z, ry = 0, s = 1) { const c = Math.cos(ry) * s, n = Math.sin(ry) * s; return this.push([c, 0, n, x, 0, s, 0, y, -n, 0, c, z]); }
  rotX(a) { const c = Math.cos(a), s = Math.sin(a); return this.push([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]); }
  rotZ(a) { const c = Math.cos(a), s = Math.sin(a); return this.push([c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]); }
  scale(x, y, z) { return this.push([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0]); }
  v(x, y, z, a, b, c) {
    this._room(); const M = this.M;
    if (M) { const C = this.C, X = M[0] * x + M[1] * y + M[2] * z + M[3], Y = M[4] * x + M[5] * y + M[6] * z + M[7]; z = M[8] * x + M[9] * y + M[10] * z + M[11]; x = X; y = Y; const A = C[0] * a + C[1] * b + C[2] * c, B = C[3] * a + C[4] * b + C[5] * c; c = C[6] * a + C[7] * b + C[8] * c; a = A; b = B; }
    const l = 127 / (Math.sqrt(a * a + b * b + c * c) || 1), i = this.nv * 6, f = this.f, u = this.u;
    f[i] = x; f[i + 1] = y; f[i + 2] = z;
    u[i + 3] = (Math.round(a * l) & 255) | (Math.round(b * l) & 255) << 8 | (Math.round(c * l) & 255) << 16; u[i + 4] = this.cp; u[i + 5] = this.mp;
    const lo = this.lo, hi = this.hi; if (x < lo[0]) lo[0] = x; if (y < lo[1]) lo[1] = y; if (z < lo[2]) lo[2] = z; if (x > hi[0]) hi[0] = x; if (y > hi[1]) hi[1] = y; if (z > hi[2]) hi[2] = z;
    if (this.xn && this.nv * 3 < this.xn.length) this.xn[this.nv * 3] = this.xn[this.nv * 3 + 1] = this.xn[this.nv * 3 + 2] = 0;
    return this.nv++;
  }
  vx(x, y, z, a, b, c) { const i = this.v(x, y, z, a, b, c), l = Math.hypot(a, b, c) || 1, M = this.M; if (M) { const C = this.C, A = C[0] * a + C[1] * b + C[2] * c, B = C[3] * a + C[4] * b + C[5] * c; c = C[6] * a + C[7] * b + C[8] * c; a = A; b = B; } const k = M ? Math.hypot(a, b, c) || 1 : l; if (!this.xn || i * 3 + 3 > this.xn.length) { const n = new Float32Array(Math.max(i * 6 + 6, this.f.length / 2 + 6)); if (this.xn) n.set(this.xn); this.xn = n; } this.xn[i * 3] = a / k; this.xn[i * 3 + 1] = b / k; this.xn[i * 3 + 2] = c / k; return i; }
  dup(k, np) { this._room(); this.f.copyWithin(this.nv * 6, k * 6, k * 6 + 6); this.u[this.nv * 6 + 3] = np; if (this.xn && this.nv * 3 < this.xn.length) this.xn[this.nv * 3] = this.xn[this.nv * 3 + 1] = this.xn[this.nv * 3 + 2] = 0; return this.nv++; }
  _room() { if (this.nv * 6 + 6 > this.f.length) { const n = new Float32Array(this.f.length * 2); n.set(this.f); this.f = n; this.u = new Uint32Array(n.buffer); } }
  t(a, b, c) { if (this.ni + 3 > this.ix.length) { const n = new Uint32Array(this.ix.length * 2); n.set(this.ix); this.ix = n; } this.ix[this.ni++] = a; this.ix[this.ni++] = b; this.ix[this.ni++] = c; }
  q(a, b, c, d) { this.t(a, b, c); this.t(a, c, d); }
  // flat polygon (convex)
  poly(pts, n) { if (!n) n = V.cross(V.sub(pts[1], pts[0]), V.sub(pts[2], pts[0])); const s = this.nv; for (const p of pts) this.v(p[0], p[1], p[2], n[0], n[1], n[2]); for (let i = 2; i < pts.length; i++) this.t(s, s + i - 1, s + i); return this; }
  tri3(a, b, c, n) { const s = this.nv; n = n || V.cross(V.sub(b, a), V.sub(c, a)); this.v(a[0], a[1], a[2], n[0], n[1], n[2]); this.v(b[0], b[1], b[2], n[0], n[1], n[2]); this.v(c[0], c[1], c[2], n[0], n[1], n[2]); this.t(s, s + 1, s + 2); }
  // bevelled box centred at x,y,z
  box(x, y, z, w, h, d, b) {
    w /= 2; h /= 2; d /= 2; if (b === undefined) b = Math.min(w, h, d) * .12; b = Math.min(b, w, h, d);
    const H = [w, h, d], ax = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
    for (const [i, j, k] of ax) for (const s of [-1, 1]) {
      const st = this.nv, U = [-H[i], -H[i] + b, H[i] - b, H[i]], W = [-H[j], -H[j] + b, H[j] - b, H[j]];
      for (let a = 0; a < 4; a++) for (let c = 0; c < 4; c++) {
        const p = [0, 0, 0]; p[i] = U[a]; p[j] = W[c]; p[k] = s * H[k]; const q = [0, 0, 0], n = [0, 0, 0]; let l = 0;
        for (let e = 0; e < 3; e++) { q[e] = clamp(p[e], -H[e] + b, H[e] - b); n[e] = p[e] - q[e]; l += n[e] * n[e]; } l = Math.sqrt(l);
        if (l < 1e-9) { n[k] = s; l = 1; } for (let e = 0; e < 3; e++) n[e] /= l;
        this.v(x + q[0] + n[0] * b, y + q[1] + n[1] * b, z + q[2] + n[2] * b, n[0], n[1], n[2]);
      }
      for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) { const o = st + a * 4 + c; this.q(o, o + 4, o + 5, o + 1); }
    } return this;
  }
  // something stuffed and sewn: swells between its seams, creases near its corners, piping where two panels meet
  cushion(x, y, z, w, h, d, puff = 1, det = 1) {
    const H = [w / 2, h / 2, d / 2], mn = Math.min(...H), b = Math.min(mn * .55, .012 + mn * .3), n = Math.round(clamp(30 * det, 8, 44)), sd = Math.abs(Math.sin(x * 12.9 + y * 78.2 + z * 37.7 + w * 5)) * 43, nz = noise3(17), th = H.indexOf(mn), P = (s, k, u, v) => {
      const i = (k + 1) % 3, j = (k + 2) % 3, p = [0, 0, 0], q = [0, 0, 0], e = [0, 0, 0]; const S = t => Math.sign(t) * (1 - Math.pow(1 - Math.abs(t), 1.35)); p[i] = S(u) * H[i]; p[j] = S(v) * H[j]; p[k] = s * H[k]; let l = 0; for (let a = 0; a < 3; a++) { q[a] = clamp(p[a], -H[a] + b, H[a] - b); e[a] = p[a] - q[a]; l += e[a] * e[a]; } l = Math.sqrt(l) || 1;
      for (let a = 0; a < 3; a++) q[a] += e[a] / l * b; const c = t => Math.max(0, 1 - t * t), big = k === th ? 1 : .32, up = puff * big * Math.min(mn * .34, .05) * Math.pow(c(u) * c(v), .62), g = Math.min(1, Math.abs(q[i] / H[i]) ** 3 + Math.abs(q[j] / H[j]) ** 3), t = [q[0] + x * 3.1 + sd, q[1] + y * 2.7, q[2] + z * 3.3 + sd], f = 5.5 / Math.max(.2, Math.min(H[i], H[j]) * 2 + .1), fe = Math.min(1, (1 - Math.max(Math.abs(u), Math.abs(v))) * 7), wr = fe * (Math.pow(1 - Math.abs(nz.fbm(t[0] * f * .8, t[1] * f * .8, t[2] * f * .8, 3)), 5) - .35) * (.35 + g) + nz.fbm(t[0] * f * .35, t[1] * f * .35, t[2] * f * .35 + 9, 2) * .45 * fe; q[k] += s * (up + wr * Math.min(mn * .085, .0095) * puff * (k === th ? 1 : .6)); q.e = V.norm([e[0], e[1], e[2]]); if (!(V.len(e) > 1e-9)) { q.e = [0, 0, 0]; q.e[k] = s; } return q; };
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const st = this.nv, E = .012; for (let a = 0; a <= n; a++) for (let c = 0; c <= n; c++) { const u = a / n * 2 - 1, v = c / n * 2 - 1, p = P(s, k, u, v), du = V.sub(P(s, k, Math.min(1, u + E), v), P(s, k, Math.max(-1, u - E), v)), dv = V.sub(P(s, k, u, Math.min(1, v + E)), P(s, k, u, Math.max(-1, v - E))); let N = V.cross(du, dv); if (V.dot(N, p.e) < 0) N = V.mul(N, -1); if (V.len(N) < 1e-14) N = p.e; const i = (k + 1) % 3, j = (k + 2) % 3, ed = Math.max(Math.abs(u), Math.abs(v)); if (ed > .9) { N = V.mix(V.norm(N), p.e, clamp((ed - .9) / .1) * .85); } if (0) { const o = [0, 0, 0]; let l = 0; for (let e = 0; e < 3; e++) { const pp = e === k ? s * H[k] : p[e], cc = clamp(pp, -H[e] + b, H[e] - b); o[e] = pp - cc; if (Math.abs(p[e]) > H[e] - b * .02 && e !== k) o[e] = Math.sign(p[e]) * b * .75, o[k] = s * b * .75; l += o[e] * o[e]; } N = V.mix(V.norm(N), V.norm(o), clamp((ed - .93) / .07) * .7); } this.v(x + p[0], y + p[1], z + p[2], N[0], N[1], N[2]); } for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) { const o = st + a * (n + 1) + c; this.q(o, o + n + 1, o + n + 2, o + 1); } }
    { const i = (th + 1) % 3, j = (th + 2) % 3, r = clamp(mn * .045, .0022, .0065), a = H[i] - b * .28, c = H[j] - b * .28, rc = Math.min(b * 1.5, a * .5, c * .5), sg = det > .6 ? 7 : 4; for (const s of [-1, 1]) { const L = []; for (const [cx, cy, a0] of [[a - rc, c - rc, 0], [-a + rc, c - rc, 1], [-a + rc, -c + rc, 2], [a - rc, -c + rc, 3]]) for (let e = 0; e <= 4; e++) { const t = (a0 + e / 4) * PI / 2, p = [0, 0, 0]; p[i] = cx + Math.cos(t) * rc; p[j] = cy + Math.sin(t) * rc; p[th] = s * (H[th] - b * .28); L.push([x + p[0], y + p[1], z + p[2]]); } L.push(L[0], L[1]); this.tube(L, r, sg, false); } } return this;
  }
  // a ruffled round edge: lettuce, petals, a skirt hem, torn paper
  frill(x, y, z, r0, r1, amp, wv, R) { const nu = 9, nv = Math.round(Math.min(420, wv * 22)), nz = noise3(R() * 1e4 | 0), P = (u, v) => { const a = v * TAU, q = [Math.cos(a) * 3, u * 1.5, Math.sin(a) * 3], j = nz.fbm(q[0], q[1], q[2], 3), k = u * u, r = mix(r0, r1 * (1 + .1 * j), u) , ph = a * wv + j * 3.2; return [x + Math.cos(a) * r, y + amp * k * (Math.sin(ph) + .45 * Math.sin(ph * 2.3 + u * 2)) - amp * .7 * k * u + nz.fbm(q[0] * 5, q[1] * 5, q[2] * 5, 2) * amp * .13 * u, z + Math.sin(a) * r]; }; const st = this.nv, c = this.c; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = P(u, v % 1), a = V.sub(P(Math.min(1, u + .02), v % 1), P(Math.max(0, u - .02), v % 1)), b = V.sub(P(u, (v + .002) % 1), P(u, (v + .998) % 1)), n = V.cross(b, a), k = .8 + .42 * u + .2 * nz(v * 60, u * 7, 3); this.color([c[0] * k, c[1] * k, c[2] * k]); this.v(...p, ...(n[1] < 0 ? V.mul(n, -1) : n)); } this.color(c); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const o = st + i * (nv + 1) + j; this.q(o, o + 1, o + nv + 2, o + nv + 1); } return this; }
  // cloth that hangs: folds gather at the top, open and wander on the way down
  drape(x, y, z, w, h, col, folds, R) { const nu = Math.round(Math.min(110, h * 40)), nv = Math.round(Math.min(900, folds * 26)), nz = noise3(R() * 1e4 | 0), dp = w / folds * .42, sd = R() * 90; return this.sheet(nu, nv, (u, v) => { const j = nz.fbm(v * folds * .35 + sd, u * .8, 1, 2), ph = v * folds * TAU + j * 2.6 + Math.sin(u * 2.2 + v * 9) * .35, s = Math.sin(ph), k = dp * (.55 + .5 * u) * (.75 + .6 * nz.fbm(v * folds * .5, 3, sd, 2)); return [x + (v - .5) * w * (1 + .03 * u) + Math.cos(ph) * k * .32, y - u * h, z + (Math.sign(s) * Math.pow(Math.abs(s), .8)) * k + nz.fbm(v * w * 14, u * h * 7, sd, 3) * .006 + (u > .97 ? (u - .97) * .25 : 0)]; }); }
  // carpet pile: thousands of short yarns, each leaning its own way
  shag(x, y, z, w, d, h, R) { const n = Math.min(330000, Math.round(w * d * 42000 * Math.pow(.012 / Math.max(.006, h), .8))), k = Math.max(1, Math.sqrt(w * d * 42000 / n) * .8), c = this.c, nz = noise3(8); for (let i = 0; i < n; i++) { const px = x + (R() - .5) * w, pz = z + (R() - .5) * d, m = nz.fbm(px * 2.2, 2, pz * 2.2, 3), a = R() * TAU, hh = h * R.r(.7, 1.15), wd = .0011 * k * Math.max(1, h / .014), lx = (nz.fbm(px * 3, 7, pz * 3, 2) * 1.1 + (R() - .5) * .9) * hh, lz = (nz.fbm(px * 3, 17, pz * 3, 2) * 1.1 + (R() - .5) * .9) * hh, t = R.r(.8, 1.1) + m * .2; const ca = Math.cos(a) * wd, sa = Math.sin(a) * wd, s = this.nv, N = [lx / hh * .5, 1, lz / hh * .5]; this.color([c[0] * t * .55, c[1] * t * .55, c[2] * t * .55]); this.v(px - ca, y, pz - sa, ...N); this.v(px + ca, y, pz + sa, ...N); this.color([c[0] * t, c[1] * t, c[2] * t]); this.v(px + lx + ca * .8, y + hh, pz + lz + sa * .8, ...N); this.v(px + lx - ca * .8, y + hh, pz + lz - sa * .8, ...N); this.q(s, s + 1, s + 2, s + 3); } this.color(c); return this; }
  // long arching leaves from one heart: lily, dracaena, palm, grass in a pot
  leaves(x, y, z, n, len, wd, R, lift = 1) { const c = this.c; for (let i = 0; i < n; i++) { const a = i * 2.39996 + R.r(-.3, .3), t = i / n, L = len * R.r(.75, 1.1) * (1 - .3 * t), W = wd * R.r(.8, 1.15), up = (.35 + .95 * t) * lift + R.r(-.1, .1), dr = R.r(.8, 1.5) * (1.25 - .6 * t), ca = Math.cos(a), sa = Math.sin(a), tw = R.r(-.5, .5), g = R.r(.8, 1.18), wv = R.r(0, 6); this.sheet(18, 8, (u, v) => { const e = v * 2 - 1, th = up - dr * u, r = L * (u * Math.cos(up * .8) + u * u * .12), hh = L * (Math.sin(up) * u - dr * .42 * u * u), w = W * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(u, .62) * .97 + .03)), .8), cp = -Math.abs(e) * w * -.38, rp = Math.sin(u * 13 + wv + e * 2) * w * .05 * Math.abs(e), sx = e * w, tt = tw * u, ox = sx * Math.cos(tt), oy = sx * Math.sin(tt) + cp + rp; return [x + ca * r - sa * ox, y + hh + oy, z + sa * r + ca * ox]; }, (u, v) => { const e = Math.abs(v * 2 - 1), k = g * (.72 + .4 * u) * (e < .14 ? 1.35 : .92 + .1 * Math.sin(v * 60)); return [c[0] * k, c[1] * k, c[2] * k * .95]; }); } this.color(c); return this; }
  // a mown lawn: real blades, thicker where the eye can tell
  grass(x, z, w, d, y, h, R) { const n = Math.min(210000, Math.round(w * d * 2600)), k = Math.sqrt(w * d / n) / .02, c = this.c, nz = noise3(5); for (let i = 0; i < n; i++) { const px = x + (R() - .5) * w, pz = z + (R() - .5) * d, m = nz.fbm(px * .5, 1, pz * .5, 3), a = R() * TAU, hh = h * R.r(.55, 1.15) * (1 + m * .35), wd = R.r(.0022, .0042) * Math.min(4, k), ln = R.r(.1, .75) * hh, b = R() * TAU, t = R(); this.color([c[0] * (.62 + .55 * t + m * .35 + (t > .93 ? .55 : 0)), c[1] * (.66 + .5 * t + m * .25 + (t > .93 ? .1 : 0)), c[2] * (.55 + .5 * t)]); const ca = Math.cos(a) * wd, sa = Math.sin(a) * wd, lx = Math.cos(b) * ln, lz = Math.sin(b) * ln, N = [lx * -.4 / hh, 1, lz * -.4 / hh], s = this.nv; this.v(px - ca, y, pz - sa, ...N); this.v(px + ca, y, pz + sa, ...N); this.v(px + lx * .4 + ca * .8, y + hh * .62, pz + lz * .4 + sa * .8, ...N); this.v(px + lx * .4 - ca * .8, y + hh * .62, pz + lz * .4 - sa * .8, ...N); this.v(px + lx, y + hh, pz + lz, ...N); this.q(s, s + 1, s + 2, s + 3); this.t(s + 3, s + 2, s + 4); } return this; }
  tube(path, rad, seg = 8, cap = true, wob = null) {
    const n = path.length; let up = null, base = this.nv;
    for (let i = 0; i < n; i++) {
      const d = V.norm(V.sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)]));
      if (!up) up = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; up = V.norm(V.mad(up, d, -V.dot(up, d))); const s = V.cross(d, up), r = Array.isArray(rad) ? rad[i] : rad;
      const r2 = Array.isArray(rad) ? (rad[Math.max(0, i - 1)] - rad[Math.min(n - 1, i + 1)]) / (V.len(V.sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)])) || 1) : 0;
      for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, c = Math.cos(a), t = Math.sin(a), k = wob ? wob(i / (n - 1), a) : 1; const e = [up[0] * c + s[0] * t, up[1] * c + s[1] * t, up[2] * c + s[2] * t]; this.v(path[i][0] + e[0] * r * k, path[i][1] + e[1] * r * k, path[i][2] + e[2] * r * k, e[0] + d[0] * r2, e[1] + d[1] * r2, e[2] + d[2] * r2); }
      if (i) for (let j = 0; j < seg; j++) { const o = base + (i - 1) * (seg + 1) + j; this.q(o, o + 1, o + seg + 2, o + seg + 1); }
    }
    if (cap) for (const e of [0, n - 1]) {
      const d = V.norm(V.sub(path[e], path[e ? n - 2 : 1])), o = base + e * (seg + 1), c = this.v(path[e][0], path[e][1], path[e][2], d[0], d[1], d[2]), s = this.nv, np = this.u[c * 6 + 3];
      for (let j = 0; j <= seg; j++) this.dup(o + j, np);
      for (let j = 0; j < seg; j++) this.t(c, s + j, s + j + 1);
    }
    return this;
  }
  cyl(a, b, r0, r1 = r0, seg = 16) { return this.tube([a, b], [r0, r1], seg); }
  // profile [[r,y],...] spun around y, smooth unless crease > 40Â°
  lathe(x, y, z, pr, seg = 32, fl = null) {
    for (let i = 0; i < pr.length - 1; i++) {
      const a = pr[i], b = pr[i + 1], nr = q => { const dx = q[1][0] - q[0][0], dy = q[1][1] - q[0][1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; };
      const n = nr([a, b]); let n0 = n, n1 = n;
      if (i > 0) { const p = nr([pr[i - 1], a]); if (p[0] * n[0] + p[1] * n[1] > .75) n0 = [p[0] + n[0], p[1] + n[1]]; }
      if (i < pr.length - 2) { const p = nr([b, pr[i + 2]]); if (p[0] * n[0] + p[1] * n[1] > .75) n1 = [p[0] + n[0], p[1] + n[1]]; }
      const s = this.nv;
      for (let j = 0; j <= seg; j++) { const t = j / seg * TAU, c = Math.cos(t), q = Math.sin(t), k = fl ? fl(t) : 1; if (this.lc) this.lc(j, seg, i); this.v(x + a[0] * c * k, y + a[1], z + a[0] * q * k, c * n0[0], n0[1], q * n0[0]); this.v(x + b[0] * c * k, y + b[1], z + b[0] * q * k, c * n1[0], n1[1], q * n1[0]); }
      for (let j = 0; j < seg; j++) this.q(s + j * 2, s + j * 2 + 1, s + j * 2 + 3, s + j * 2 + 2);
    } return this;
  }
  ball(x, y, z, a, b = a, c = a, seg = 24) {
    const s = this.nv, R = seg >> 1; for (let i = 0; i <= R; i++) for (let j = 0; j <= seg; j++) { const p = i / R * PI, t = j / seg * TAU, n = [Math.sin(p) * Math.cos(t), Math.cos(p), Math.sin(p) * Math.sin(t)]; this.v(x + n[0] * a, y + n[1] * b, z + n[2] * c, n[0] / a, n[1] / b, n[2] / c); }
    for (let i = 0; i < R; i++) for (let j = 0; j < seg; j++) { const o = s + i * (seg + 1) + j; this.q(o, o + 1, o + seg + 2, o + seg + 1); } return this;
  }
  // parametric sheet f(u,v)->[x,y,z], smooth normals; col(u,v) optional
  sheet(nu, nv, f, col) {
    const s = this.nv, P = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P.push(f(i / nu, j / nv));
    const g = (i, j) => P[clamp(i, 0, nu) * (nv + 1) + clamp(j, 0, nv)];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const n = V.cross(V.sub(g(i, j + 1), g(i, j - 1)), V.sub(g(i + 1, j), g(i - 1, j))), p = g(i, j); if (col) this.color(col(i / nu, j / nv)); this.v(p[0], p[1], p[2], n[0], n[1], n[2]); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const o = s + i * (nv + 1) + j; this.q(o, o + 1, o + nv + 2, o + nv + 1); } return this;
  }
  // a box whose walls are windows with rooms behind them: every cell knows its size, its place and its own number
  facade(x, y, z, w, h, d, kind, cw = 3.1, ch = 3.4, seed = 1) {
    const R = RNG((seed * 7919 + x * 31 + z * 17 + 5) | 0), c0 = this.c.slice(), pat = PAT[kind] || 22, y0 = y - h / 2; for (const [nx, nz, W, D] of [[0, 1, w, d], [0, -1, w, d], [1, 0, d, w], [-1, 0, d, w]]) { const n = Math.max(1, Math.round(W / cw)), m = Math.max(1, Math.round(h / ch)), a = W / n, b = h / m, tx = nz, tz = -nx; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const id = R() * 255 | 0, s = this.nv; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const e = -W / 2 + (i + u) * a; this.cp = (this.cp & 0xffffff) | (clamp(b / 8) * 255 | 0) << 24; this.mp = id | (v * 255) << 8 | pat << 16 | (clamp(a / 8) * 255 | 0) << 24; const k = this.v(x + nx * D / 2 + tx * e, y0 + (j + v) * b, z + nz * D / 2 + tz * e, nx, 0, nz); this.u[k * 6 + 3] = this.u[k * 6 + 3] & 0xffffff | ((u ? 127 : -127) & 255) << 24; } this.q(s, s + 1, s + 2, s + 3); } }
    this.use(c0, 'plaster'); return this.poly([[x - w / 2, y + h / 2, z - d / 2], [x + w / 2, y + h / 2, z - d / 2], [x + w / 2, y + h / 2, z + d / 2], [x - w / 2, y + h / 2, z + d / 2]], [0, 1, 0]);
  }
  // gabled prism roof: ridge along x
  gable(x, y, z, w, h, d) { const a = [x - w / 2, y, z - d / 2], b = [x + w / 2, y, z - d / 2], c = [x + w / 2, y, z + d / 2], e = [x - w / 2, y, z + d / 2], p = [x - w / 2, y + h, z], q = [x + w / 2, y + h, z]; this.poly([e, c, q, p], [0, d / 2, h]); this.poly([b, a, p, q], [0, d / 2, -h]); this.poly([a, e, p], [-1, 0, 0]); this.poly([c, b, q], [1, 0, 0]); return this; }

  // â”€â”€ "Ù†Ø³ÙŠØ¬ Ø­ÙŠ": smooth organic body from a handful of bones â”€â”€
  // prims: [x,y,z,r, x2,y2,z2,r2] capsule Â· ['b',x,y,z,hx,hy,hz,round] Â· ['e',x,y,z,rx,ry,rz] Â· '-' prefix subtracts Â· trailing "#hex" colours it
  blob(k, prims, N = 60) {
    const base = this.c, L = [], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let p of prims) {
      p = p.slice(); let c = null, ty = 'c', neg = false; if (typeof p[p.length - 1] === 'string' && p.length > 2) c = hex(p.pop());
      if (p[0] === 'f') { L.push({ ty: 'f', fn: p[1], p: [], c: c || base }); for (let e = 0; e < 3; e++) { lo[e] = Math.min(lo[e], p[2][e]); hi[e] = Math.max(hi[e], p[3][e]); } continue; } if (typeof p[0] === 'string') { ty = p.shift(); if (ty[0] === '-') { neg = true; ty = ty.slice(1) || 'c'; } }
      if (ty === 'c' && p.length < 8) p = [p[0], p[1], p[2], p[3], p[0], p[1], p[2], p[3]];
      if (ty === 'p') { L.push({ ty: 'e', p, c: c || base, paint: 1 }); continue; } if (ty === 'pc') { L.push({ ty: 'c', p, c: c || base, paint: 1 }); continue; } L.push({ ty, p, c: c || base, neg }); if (neg) continue;
      const pts = ty === 'c' ? [[p[0], p[1], p[2], p[3], p[3], p[3]], [p[4], p[5], p[6], p[7], p[7], p[7]]] : [[p[0], p[1], p[2], p[3], p[4], p[5]]];
      for (const q of pts) for (let e = 0; e < 3; e++) { lo[e] = Math.min(lo[e], q[e] - q[3 + e]); hi[e] = Math.max(hi[e], q[e] + q[3 + e]); }
    }
    const FA = v => v === undefined ? 0 : +v; for (const o of L) { const s = o.p, p = o.p = new Float64Array(12); for (let i = 0; i < s.length && i < 8; i++) p[i] = FA(s[i]); o.t = o.ty === 'f' ? 3 : o.ty === 'c' ? 0 : o.ty === 'b' ? 1 : 2; if (!o.t) { p[8] = p[4] - p[0]; p[9] = p[5] - p[1]; p[10] = p[6] - p[2]; const l = p[8] * p[8] + p[9] * p[9] + p[10] * p[10]; p[11] = l > 1e-9 ? 1 / l : 0; } o.neg = !!o.neg; o.paint = o.paint | 0; }
    const one = (o, x, y, z) => {
      if (o.t === 3) return o.fn(x, y, z); const p = o.p;
      if (o.t === 0) { const bx = p[8], by = p[9], bz = p[10], ax = x - p[0], ay = y - p[1], az = z - p[2]; let h = (ax * bx + ay * by + az * bz) * p[11]; h = h < 0 ? 0 : h > 1 ? 1 : h; const u = ax - bx * h, v = ay - by * h, w = az - bz * h; return Math.sqrt(u * u + v * v + w * w) - p[3] - (p[7] - p[3]) * h; }
      if (o.t === 1) { const r = p[6] || 0, a = Math.abs(x - p[0]) - p[3] + r, b = Math.abs(y - p[1]) - p[4] + r, c = Math.abs(z - p[2]) - p[5] + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; }
      const a = (x - p[0]) / p[3], b = (y - p[1]) / p[4], c = (z - p[2]) / p[5], k0 = Math.sqrt(a * a + b * b + c * c), u = a / p[3], v = b / p[4], w = c / p[5], k1 = Math.sqrt(u * u + v * v + w * w); return k1 < 1e-9 ? -Math.min(p[3], p[4], p[5]) : k0 * (k0 - 1) / k1;
    };
    const cut = this.cut; this.cut = null; const B = L.filter(o => !o.paint); let A = B, CA = L; const f = (x, y, z) => { let d = 1e9; const Q = A, n = Q.length; for (let i = 0; i < n; i++) { const o = Q[i], e = one(o, x, y, z); if (o.neg) { let h = .5 - .5 * (d + e) / (k * .5 + 1e-6); if (h <= 0) continue; if (h > 1) h = 1; d = d + (-e - d) * h + k * .5 * h * (1 - h); } else { const h = .5 + .5 * (d - e) / k; if (h <= 0) continue; if (h >= 1) { d = e; continue; } d = d + (e - d) * h - k * h * (1 - h); } } if (cut) { const c = cut(x, y, z); if (c > d) d = c; } return d; };
    this.fld = f; this.fz = hi[2]; const s = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / N, D = [0, 1, 2].map(e => { lo[e] -= s * 2 + k * .3; return Math.ceil((hi[e] + s * 2 + k * .3 - lo[e]) / s) + 1; }), [nx, ny, nz] = D;
    const G = new Float32Array(nx * ny * nz), I = new Int32Array(nx * ny * nz).fill(-1), id = (i, j, l) => (l * ny + j) * nx + i;
    // most of space is empty: ask each 4x4x4 block once, and only look closer where skin passes through it
    const BK = 4, hb = s * 2 * 1.7321, live = []; for (let l0 = 0; l0 < nz; l0 += BK) for (let j0 = 0; j0 < ny; j0 += BK) for (let i0 = 0; i0 < nx; i0 += BK) {
      const cx = lo[0] + (i0 + 2) * s, cy = lo[1] + (j0 + 2) * s, cz = lo[2] + (l0 + 2) * s, D = L.map(o => one(o, cx, cy, cz)); let m = 1e9; L.forEach((o, i) => { if (!o.neg && !o.paint && D[i] < m) m = D[i]; });
      A = L.filter((o, i) => !o.paint && (o.neg ? D[i] < k * 1.5 - m + hb * 4 : D[i] < m + k + hb * 4)); const v = f(cx, cy, cz), i1 = Math.min(nx, i0 + BK), j1 = Math.min(ny, j0 + BK), l1 = Math.min(nz, l0 + BK), on = Math.abs(v) < hb * 2;
      if (on) live.push([i0, j0, l0, i1, j1, l1, A, L.filter((o, i) => !o.neg && (o.paint ? D[i] < s * 8 + hb * 2 : D[i] < m + k * 2.4 + s * 4 + hb * 4))]);
      for (let l = l0; l < l1; l++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) G[id(i, j, l)] = on ? f(lo[0] + i * s, lo[1] + j * s, lo[2] + l * s) : v;
    }
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], keep = this.c;
    for (const b of live) { A = b[6]; CA = b[7]; for (let l = b[2]; l < Math.min(b[5], nz - 1); l++) for (let j = b[1]; j < Math.min(b[4], ny - 1); j++) for (let i = b[0]; i < Math.min(b[3], nx - 1); i++) {
      const c = [], o = id(i, j, l); let m = 0; for (let e = 0; e < 8; e++) { const g = G[o + (e & 1) + (e >> 1 & 1) * nx + (e >> 2) * nx * ny]; c.push(g); if (g < 0) m |= 1 << e; }
      if (m === 0 || m === 255) continue; let x = 0, y = 0, z = 0, n = 0;
      for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); n++; }
      x = lo[0] + (i + x / n) * s; y = lo[1] + (j + y / n) * s; z = lo[2] + (l + z / n) * s; const h = s * .5, F = this.dfn, fd = F ? (a, b, c) => f(a, b, c) - F(a, b, c) : f, d = fd(x, y, z);
      const gx = fd(x + h, y, z) - fd(x - h, y, z), gy = fd(x, y + h, z) - fd(x, y - h, z), gz = fd(x, y, z + h) - fd(x, y, z - h), gl = Math.hypot(gx, gy, gz) || 1; x -= gx / gl * d; y -= gy / gl * d; z -= gz / gl * d;
      let w = 0, col = [0, 0, 0]; for (const q of CA) { const e = q.paint ? 14 * Math.exp(-Math.max(one(q, x, y, z), 0) / (s * .55)) : Math.exp(-Math.max(one(q, x, y, z), 0) / (k * .22 + s * .4)); w += e; col[0] += q.c[0] * e; col[1] += q.c[1] * e; col[2] += q.c[2] * e; }
      if (w > 0) col = V.mul(col, 1 / w); else col = base; this.color(this.cfn ? this.cfn(x, y, z, col) || col : col); I[o] = this.v(x, y, z, gx, gy, gz);
    } } A = B;
    const sx = 1, sy = nx, sz = nx * ny;
    for (const b of live) for (let l = Math.max(1, b[2]); l < Math.min(b[5], nz - 1); l++) for (let j = Math.max(1, b[1]); j < Math.min(b[4], ny - 1); j++) for (let i = Math.max(1, b[0]); i < Math.min(b[3], nx - 1); i++) { const o = id(i, j, l), g = G[o] < 0; if (g !== G[o + sx] < 0) this._qq(I[o], I[o - sy], I[o - sy - sz], I[o - sz]); if (g !== G[o + sy] < 0) this._qq(I[o], I[o - sx], I[o - sx - sz], I[o - sz]); if (g !== G[o + sz] < 0) this._qq(I[o], I[o - sx], I[o - sx - sy], I[o - sy]); }
    this.color(keep); if (this.sew) { const w = this.sew, F = this.dfn; this.sew = this.dfn = null; A = B; w(this, F ? (x, y, z) => f(x, y, z) - F(x, y, z) : f); } return this;
  }
  _qq(a, b, c, d) { if (a < 0 || b < 0 || c < 0 || d < 0) return; this.q(a, b, c, d); }
  done() { return { xn: this.xn && this.xn.slice(0, this.nv * 3), f: this.f.slice(0, this.nv * 6), ix: this.ix.slice(0, this.ni), lo: this.lo, hi: this.hi, nv: this.nv, nt: this.ni / 3, fx: this.fx | 0 }; }
}
