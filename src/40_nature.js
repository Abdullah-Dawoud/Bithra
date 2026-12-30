// ───────────── بذرة / genes: living things that grow ─────────────
// A gene = { ar, w:[words], h: real height in metres, r: footprint, grow(o)->Mesh, ... }   o = {R, q, col, night, v}
const GENES = {};
const gene = (id, g) => { g.id = id; GENES[id] = g; return g; };

function leafAt(m, p, d, n, len, wid, fold = .25) { // one folded leaf: 4 vertices, 2 triangles
  const s = V.norm(V.cross(d, n)), a = V.mad(p, d, len * .45), e = V.mad(p, d, len), l = V.mad(V.mad(a, s, wid), n, fold * wid), r = V.mad(V.mad(a, s, -wid), n, fold * wid), k = m.nv;
  const nl = V.norm(V.mad(n, s, -fold)), nr = V.norm(V.mad(n, s, fold)); m.v(p[0], p[1], p[2], n[0], n[1], n[2]); m.v(l[0], l[1], l[2], nl[0], nl[1], nl[2]); m.v(e[0], e[1], e[2], n[0], n[1], n[2]); m.v(r[0], r[1], r[2], nr[0], nr[1], nr[2]); m.t(k, k + 1, k + 2); m.t(k, k + 2, k + 3);
}
function growTree(R, o) {
  const m = new Mesh(40000), tips = [], H = o.h, LV = o.lv || 3; m.use(o.bark || '#5b4838', 'bark');
  const perp = d => { const a = V.norm(V.cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])); return [a, V.cross(d, a)]; };
  const br = (p, d, len, r, lv) => {
    const n = lv === 0 ? 8 : lv === 1 ? 6 : 4, path = [p], rad = [r], dirs = [d]; let q = p, e = d; const r1 = r * (lv >= LV ? .3 : .55), w = lv === 0 ? (o.twist || .07) : .17;
    for (let i = 1; i <= n; i++) { e = V.norm([e[0] + R.g() * w, e[1] + R.g() * w * .7 + (lv ? (o.up || .06) : .04) - (lv >= 2 ? (o.droop || 0) : 0), e[2] + R.g() * w]); q = V.mad(q, e, len / n); path.push(q); dirs.push(e); rad.push(mix(r, r1, i / n)); }
    if (lv === 0) { path.unshift([p[0], p[1] - .5, p[2]]); rad.unshift(r * 1.45); rad[1] = r * 1.22; dirs.unshift(d); }
    if (r > .006 * H / 8) m.tube(path, rad, lv === 0 ? 14 : lv === 1 ? 8 : lv === 2 ? 5 : 3, false, lv === 0 ? (t, a) => 1 + .1 * Math.sin(a * 5 + t * 3) * (1 - t) : null);
    if (lv >= LV - 1) for (let i = 2; i < path.length; i++) tips.push([path[i], dirs[i], lv]);
    if (lv < LV) {
      const k = lv === 0 ? (o.k0 || 8) : lv === 1 ? (o.k1 || 6) : 4; let az = R() * TAU;
      for (let j = 0; j < k; j++) { const t = lv === 0 ? mix(o.clear || .38, 1, Math.pow((j + .5) / k, .9)) : mix(.28, 1, (j + .6) / k), f = t * (path.length - 1), i = Math.min(path.length - 2, f | 0), c = V.mix(path[i], path[i + 1], f - i), e0 = dirs[i], [a, b] = perp(e0); az += 2.399 + R.r(-.4, .4); const an = (o.ang || .95) * mix(1.15, .55, t) * R.r(.8, 1.2), cd = V.norm([0, 1, 2].map(x => e0[x] * Math.cos(an) + (a[x] * Math.cos(az) + b[x] * Math.sin(az)) * Math.sin(an))); br(c, cd, len * R.r(.55, .78) * (lv === 0 ? (o.spread || 1) * mix(1.05, .62, t) : .82), mix(rad[i], rad[i + 1], f - i) * (lv === 0 ? .55 : .6), lv + 1); }
    }
  };
  br([0, 0, 0], V.norm([R.r(-.08, .08), 1, R.r(-.08, .08)]), H * (o.trunk || .55), H * (o.thick || .032), 0);
  if (o.leaves) {
    let lo = 1e9, hi = -1e9; const c = [0, 0, 0]; for (const t of tips) { lo = Math.min(lo, t[0][1]); hi = Math.max(hi, t[0][1]); c[0] += t[0][0]; c[2] += t[0][2]; } c[0] /= tips.length; c[2] /= tips.length; c[1] = mix(lo, hi, .32); const A = (o.cols || ['#4d6b22', '#6f8f2d', '#3b5a1e']).map(hex), n = o.leaves, s = o.leaf * H / 8, sp = (o.puff || .42) * H / 8;
    m.mat(o.lmat || 'leaf'); for (let i = 0; i < n; i++) { const t = tips[(R() * tips.length) | 0], j = R.dir(), rr = Math.cbrt(R()) * sp, p = V.mad(t[0], j, rr), out = V.norm(V.sub(p, c)), nn = V.norm(V.add(V.mul(R.dir(), .75), V.add(out, [0, .45, 0]))), d = V.norm(V.add(V.add(t[1], V.mul(R.dir(), .9)), [0, -(o.hang || .1), 0])); const q = clamp((p[1] - lo) / (hi - lo + .01)); m.color(V.mix(A[(R() * A.length) | 0], A[(R() * A.length) | 0], R()), mix(o.deep || .82, o.deep ? .95 : 1.12, q) * R.r(.85, 1.15)); leafAt(m, p, d, V.norm(V.mad(nn, d, -V.dot(nn, d))), s * R.r(.7, 1.3), s * (o.lw || .3)); }
  } return m;
}
const TREE = {
  oak: { h: 9, leaves: 26000, leaf: .27, k0: 9, k1: 6, spread: .95, cols: ['#4f6f22', '#6d8c2c', '#3d5c1d', '#7f9a38'] },
  olive: { h: 5.5, leaves: 20000, leaf: .24, lw: .17, trunk: .42, thick: .062, twist: .16, clear: .5, spread: 1.05, cols: ['#75825a', '#5f6f46', '#93a077'] },
  autumn: { h: 9, leaves: 24000, leaf: .29, k0: 9, cols: ['#c8621b', '#d98a1f', '#a83a16', '#e0a92e'] },
  sakura: { h: 7, leaves: 34000, leaf: .2, lw: .42, lmat: 'petal', trunk: .4, thick: .038, spread: 1.25, ang: 1.1, clear: .5, twist: .15, droop: .04, bark: '#43332f', cols: ['#f6c9d6', '#f3b0c6', '#fbe3ea', '#ee9dba'] },
  birch: { h: 10, leaves: 15000, leaf: .21, thick: .018, trunk: .8, spread: .5, droop: .06, bark: '#d9d6cc', cols: ['#87a03a', '#a5b84a', '#6d8c2f'] },
  dead: { h: 7, leaves: 0, twist: .18, ang: 1.05, thick: .04, bark: '#5d5148' },
  acacia: { h: 7, leaves: 22000, leaf: .19, trunk: .55, clear: .72, spread: 1.25, ang: 1.25, up: .02, puff: .3, thick: .03, bark: '#6d5a48', cols: ['#6b7a35', '#838f45', '#566729'] },
};
const treeGene = (id, ar, w, kind, r) => gene(id, { ar, w, h: TREE[kind].h, r, scatter: 1, variants: 3, grow: o => { const t = { ...TREE[kind] }; if (o.col && t.leaves) t.cols = [.82, 1, 1.2].map(k => '#' + shade(hex(o.col), k).map(x => ((x * 255) | 0).toString(16).padStart(2, '0')).join('')); if (o.far === 2) { t.leaves = t.leaves ? 230 : 0; t.leaf *= 5.6; t.lw = .5; t.deep = .3; t.puff = .5; t.k0 = 4; t.k1 = 3; t.lv = 1; } else if (o.far) { t.leaves = t.leaves ? 900 : 0; t.leaf *= 3; t.lw = .42; t.deep = .3; t.puff = .5; t.k0 = 7; t.k1 = 3; t.lv = 1; } else if (o.many) { t.leaves *= .34; t.leaf *= 1.36; t.puff = .46; t.k0 = 7; t.k1 = 5; } else if (t.leaves) { t.leaves *= mix(.5, 2.4, o.q); t.leaf *= mix(1, .66, o.q); } return growTree(o.R, t); } });
TREE.wood = { h: 17, leaves: 26000, leaf: .17, k0: 10, k1: 6, trunk: .74, clear: .5, thick: .021, spread: .66, puff: .34, ang: 1.05, twist: .05, cols: ['#4f6f22', '#6d8c2c', '#3d5c1d', '#86a03c'] };
treeGene('wood', 'شجر غابة', [], 'wood', 3);
treeGene('tree', 'شجرة', ['شجره', 'شجر', 'اشجار', 'شجرات', 'tree', 'trees', 'oak'], 'oak', 4);
treeGene('olive', 'زيتون', ['زيتون', 'زيتونه', 'olive'], 'olive', 3);
treeGene('autumn', 'شجر خريف', ['خريف', 'خريفي', 'خريفيه', 'autumn', 'maple'], 'autumn', 4);
treeGene('sakura', 'ساكورا', ['ساكورا', 'كرز', 'لوز', 'sakura', 'cherry', 'blossom'], 'sakura', 4);
treeGene('birch', 'بتولا', ['بتولا', 'birch'], 'birch', 2.6);
treeGene('deadtree', 'شجرة ناشفة', ['ناشفه', 'يابسه', 'ميته', 'dead'], 'dead', 3);
treeGene('acacia', 'سنط', ['سنط', 'اكاسيا', 'سافانا', 'acacia', 'savanna'], 'acacia', 4);

gene('pine', {
  ar: 'صنوبر', w: ['صنوبر', 'صنوبره', 'سرو', 'ارز', 'pine', 'fir', 'spruce'], h: 13, r: 2.6, scatter: 1, variants: 3, grow({ R, q, many, far }) {
    const m = new Mesh(30000), H = 13, W = far === 2 ? 15 : far ? 24 : many ? 25 : 48, w0 = R.r(2.2, 2.8); m.use('#4c3a2c', 'bark').tube([[0, -.5, 0], [0, H * .5, 0], [R.r(-.1, .1), H * .98, 0]], [.24, .14, .015], far ? 4 : 9, false); const C = (far === 2 ? ['#37552b', '#466633', '#2e4a22', '#56743a'] : ['#2c4a28', '#3b5c30', '#24401f', '#4a6b38']).map(hex);
    for (let i = 0; i < W; i++) {
      const t = i / (W - 1), y0 = mix(H * .1, H * .97, Math.pow(t, .92)), L = w0 * Math.pow(1 - t, .82) * R.r(.85, 1.12) + .12, nb = far === 2 ? 5 : many ? 7 : 7, a0 = R() * TAU;
      for (let b = 0; b < nb; b++) {
        const a = a0 + b / nb * TAU + R.r(-.25, .25), c = Math.cos(a), s = Math.sin(a), l = L * R.r(.78, 1.1), dr = mix(.5, -.25, t) * l; m.mat('needle'); const col = R.pick(C), seg = far ? 2 : many ? 5 : 9, side = [-s, 0, c];
        const y = y0 + (far ? 0 : R.r(-.5, .5) * H * .87 / W * 1.6); const pt = u => [c * l * u, y - dr * u * u + .1 * l * Math.sin(u * 3), s * l * u];
        if (far === 1) { for (let k = 0; k < 4; k++) { const u = k / 4, p = pt(u), g = l * .46 * (1.15 - u) * R.r(.8, 1.2) + .1; for (const sg of [-1, 1]) { m.color(col, R.r(.6, 1.2) * mix(.62, 1.15, u)); const e = V.add(V.mad(V.mad(p, side, g * sg), [c, 0, s], g * .8), [0, -.18 * g + R.r(-.1, .1), 0]); m.tri3(V.add(p, [0, .06, 0]), sg > 0 ? pt(Math.min(1, u + .3)) : e, sg > 0 ? e : pt(Math.min(1, u + .3)), V.norm([c * .5 + side[0] * sg * .3, 1, s * .5 + side[2] * sg * .3])); } } continue; } if (far) { m.color(col, R.r(.65, 1.15)); const e = pt(1), n = V.norm([c * .5, 1, s * .5]), w = l * .42; m.tri3([0, y + .35, 0], V.mad(pt(.75), side, w), e, n); m.tri3([0, y + .35, 0], e, V.mad(pt(.75), side, -w), n); continue; }
        for (let k = 1; k <= seg; k++) { const u = k / seg, p = pt(u), wl = l * .42 * (1.12 - u) + .09; for (const sg of [-1, 1]) { const d = V.norm([c * .75 + side[0] * sg, -.18 + R.r(-.12, .12), s * .75 + side[2] * sg]), n = V.norm([c * .25, 1, s * .25]); m.color(col, R.r(.72, 1.2) * mix(.75, 1.15, u)); const Q = many ? 2 : 4; for (let z = 0; z < Q; z++) leafAt(m, V.mad(p, d, wl * z / Q * .8), V.norm(V.add(d, V.mul(R.dir(), .35))), n, wl * (many ? .85 : .55), wl * (many ? .24 : .125), .4); } }
      }
    } return m;
  }
});

gene('palm', {
  ar: 'نخلة', w: ['نخله', 'نخل', 'نخيل', 'نخلات', 'palm', 'palms'], h: 9, r: 2.8, scatter: 1, variants: 3, grow({ R, q, many }) {
    const m = new Mesh(40000), H = R.r(7, 9.5), lx = R.r(-1.1, 1.1), lz = R.r(-.6, .6), P = [], rd = [], N = 44; for (let i = 0; i <= N; i++) { const t = i / N; P.push([lx * t * t, -.4 + (H + .4) * t, lz * t * t]); rd.push((.25 - .09 * t + .13 * Math.exp(-t * 14)) * (1 + .1 * ((i % 2) ? 1 : -.4))); } m.use('#7b6550', 'bark').tube(P, rd, 12, false);
    const top = P[N], nf = many ? 24 : 38; for (let f = 0; f < nf; f++) {
      const u = f / nf, a = f * 2.39996 + R.r(-.15, .15), el = mix(1.32, -.62, Math.pow(u, .85)) + R.r(-.1, .1), L = mix(2.5, 3.5, Math.sin(u * PI)) * R.r(.9, 1.08), dry = u > .9; let p = V.add(top, [0, .1, 0]), e = el; const pts = [p], S = 14; for (let i = 0; i < S; i++) { e -= (.062 + .075 * (i / S)) * R.r(.85, 1.15); p = V.add(p, [Math.cos(a) * Math.cos(e) * L / S, Math.sin(e) * L / S, Math.sin(a) * Math.cos(e) * L / S]); pts.push(p); }
      const g = dry ? hex('#a98c4e') : V.mix(hex('#5f8030'), hex('#3d6124'), u); m.use(shade(g, 1.15), 'leaf').tube(pts, pts.map((_, i) => .034 * (1 - i / S) + .006), 4, false); const sd = [-Math.sin(a), 0, Math.cos(a)], K = many ? 26 : 58;
      for (let k = 2; k < K; k++) { const t = k / K, x = t * S, i = Math.min(S - 1, x | 0), c = V.mix(pts[i], pts[i + 1], x - i), d = V.norm(V.sub(pts[i + 1], pts[i])), un = V.cross(sd, d), up = un[1] < 0 ? V.mul(un, -1) : un, ll = .78 * Math.pow(Math.sin(PI * mix(.12, .97, t)), .7) * R.r(.88, 1.1); for (const s of [-1, 1]) { const q = V.norm([0, 1, 2].map(z => sd[z] * s + d[z] * .75 + up[z] * (.28 - .5 * t) - (z === 1 ? .22 : 0))), n = V.norm(V.add(up, V.mul(sd, -s * .5))); m.color(g, R.r(.8, 1.25)); leafAt(m, c, q, n, ll, many ? .045 : .026, .5); } }
    }
    if (R() > .4) for (let b = 0; b < 4; b++) { const a = b * 1.57 + R(), c = V.add(top, [Math.cos(a) * .42, -.45, Math.sin(a) * .42]); m.use('#b5651d', 'fruit'); for (let i = 0; i < (many ? 24 : 90); i++) { const d = R.dir(); m.color(R.pick(['#b5651d', '#8a3f14', '#cf8a2a'])); m.ball(c[0] + d[0] * .17, c[1] + d[1] * .3 - .1, c[2] + d[2] * .17, .04, .055, .04, 6); } } return m;
  }
});

function growRock(R, o = {}) { // a boulder: random planes cut a sphere, then noise weathers it
  const m = new Mesh(4000), n = Noise(R() * 1e9), S = o.seg || 40, T = S >> 1, pl = [], P = []; for (let i = 0; i < 17; i++) pl.push([R.dir(), R.r(.62, 1)]); const sq = o.sq || [1, R.r(.6, .85), R.r(.8, 1.1)];
  for (let i = 0; i <= T; i++) for (let j = 0; j <= S; j++) { const a = i / T * PI, b = (j % S) / S * TAU, d = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; let r = 1.05; for (const [q, k] of pl) { const c = V.dot(q, d); if (c > .05) r = Math.min(r, k / c); } r += n.fbm(d[0] * 2 + d[1], d[2] * 2 - d[1] * 1.3, 4) * .13; P.push([d[0] * r * sq[0], d[1] * r * sq[1], d[2] * r * sq[2]]); }
  const g = (i, j) => P[clamp(i, 0, T) * (S + 1) + ((j + S) % S)]; m.use(o.col || '#8b8378', 'stone'); for (let i = 0; i <= T; i++) for (let j = 0; j <= S; j++) { const p = P[i * (S + 1) + j]; let q = V.cross(V.sub(g(i, j + 1), g(i, j - 1)), V.sub(g(i + 1, j), g(i - 1, j))); if (V.dot(q, p) < 0) q = V.mul(q, -1); if (V.len(q) < 1e-6) q = p; m.v(p[0], p[1], p[2], q[0], q[1], q[2]); } for (let i = 0; i < T; i++) for (let j = 0; j < S; j++) { const k = i * (S + 1) + j; m.q(k, k + 1, k + S + 2, k + S + 1); } return m;
}
gene('rock', { ar: 'صخرة', w: ['صخره', 'صخور', 'صخر', 'حجر', 'حجاره', 'rock', 'rocks', 'stone'], h: 0.8, r: 1.05, scatter: 1, variants: 3, sink: .35, grow: o => growRock(o.R, { col: o.col || '#6b6359' }) });

// ground cover -----------------------------------------------------------
function growTuft(R, o = {}) { const m = new Mesh(400), C = (o.cols || ['#7f8f48', '#96a052', '#6c7e3c', '#b0a566']).map(hex), n = o.n || 13; m.mat('leaf'); for (let i = 0; i < n; i++) { const a = R() * TAU, r = Math.sqrt(R()) * (o.w || .16), x = Math.cos(a) * r, z = Math.sin(a) * r, h = o.w ? R.r(.1, .3) * (1 - .4 * r / o.w) : R.r(.16, .4), b = R() * TAU, ln = R.r(.05, .22), w = R.r(.0045, .009), c = R.pick(C), dx = Math.cos(b), dz = Math.sin(b), s = m.nv; for (let k = 0; k <= 3; k++) { const t = k / 3, W = w * (1 - t * t), px = x + dx * ln * t * t, pz = z + dz * ln * t * t, y = h * t - .02; m.color(c, mix(.62, 1.25, t)); m.v(px - dz * W, y, pz + dx * W, dx * .3, 1, dz * .3); m.v(px + dz * W, y, pz - dx * W, dx * .3, 1, dz * .3); } for (let k = 0; k < 3; k++) { const o2 = s + k * 2; m.t(o2, o2 + 1, o2 + 3); m.t(o2, o2 + 3, o2 + 2); } } return m; }
const FLOWERS = {
  mix: { cols: ['#d8342c', '#f0c12f', '#f4f1ea', '#8a57c9', '#e8739e'], h: [.22, .42] }, rose: { cols: ['#c01f33', '#d8405a', '#a3142a'], h: [.35, .55], k: 'rose' }, tulip: { cols: ['#d92b3a', '#f0b429', '#e86aa0', '#f3efe6', '#7c3aa0'], h: [.32, .46], k: 'tulip' }, lavender: { cols: ['#7a5cc0', '#8f73d6', '#6447a8'], h: [.42, .62], k: 'spike' }, sunflower: { cols: ['#f2b61c'], h: [1.2, 1.7], k: 'sun' }, poppy: { cols: ['#d62a1c', '#e2432d'], h: [.3, .5] },
};
function growFlower(R, kind, col) {
  const F = FLOWERS[kind], m = new Mesh(600), h = R.r(F.h[0], F.h[1]), lx = R.r(-.05, .05), lz = R.r(-.05, .05), c = col ? hex(col) : hex(R.pick(F.cols)), top = [lx, h, lz], n = V.norm(F.k === 'sun' ? [R.r(-.3, .3), .5, 1] : [lx * 2 + R.r(-.2, .2), 1, .35 + R.r(-.2, .3)]); m.use('#4f6f28', 'leaf').tube([[0, -.03, 0], [lx * .3, h * .5, lz * .3], top], F.k === 'sun' ? .013 : .004, 4, false); for (let i = 0; i < 3; i++) { const a = R() * TAU; leafAt(m, [lx * .2, h * R.r(.1, .55), lz * .2], V.norm([Math.cos(a), .8, Math.sin(a)]), V.norm([-Math.cos(a) * .6, 1, -Math.sin(a) * .6]), F.k === 'sun' ? .24 : .12, F.k === 'sun' ? .085 : .014); }
  const u = V.norm(V.cross(n, [1, 0, .1])), w = V.cross(n, u), ring = (k, r, up, wd, cl, z = 0) => { for (let i = 0; i < k; i++) { const a = (i + z) / k * TAU + R.r(-.1, .1), d = V.norm([0, 1, 2].map(x => (u[x] * Math.cos(a) + w[x] * Math.sin(a)) + n[x] * up)); m.color(cl, R.r(.86, 1.12)); leafAt(m, V.mad(top, n, z * .004), d, V.norm(V.mad(n, d, -V.dot(n, d))), r, wd, .3); } };
  if (F.k === 'spike') { m.mat('petal'); for (let i = 0; i < 46; i++) { const t = i / 46, a = i * 2.4; m.color(c, R.r(.75, 1.25)); leafAt(m, [lx + Math.cos(a) * .006, h * (.62 + .42 * t), lz + Math.sin(a) * .006], V.norm([Math.cos(a), .7, Math.sin(a)]), V.norm([-Math.cos(a) * .7, 1, -Math.sin(a) * .7]), .024 * (1.25 - t), .009); } }
  else if (F.k === 'sun') { m.mat('petal'); ring(22, .15, .12, .026, c); ring(20, .13, .28, .024, shade(c, .95), .5); m.use('#3c2413', 'fur'); const q = V.mad(top, n, .012); m.ball(q[0], q[1], q[2], .072, .06, .072, 14); }
  else if (F.k === 'tulip') { m.mat('petal'); ring(3, .075, 2.1, .03, c); ring(3, .07, 2.6, .028, shade(c, .85), .5); }
  else if (F.k === 'rose') { m.mat('petal'); ring(7, .06, .5, .03, c); ring(6, .05, 1.1, .026, shade(c, .92), .5); ring(5, .042, 2.2, .02, shade(c, .8), .3); }
  else { m.mat('petal'); const k = R.i(5, 9); ring(k, .045, .35, k < 7 ? .024 : .012, c); m.use('#e3b52a', 'petal').ball(top[0], top[1] + .004, top[2], .011, .009, .011, 6); } return m;
}
gene('flowers', { ar: 'زهور', w: ['ورد', 'وردات', 'ورود', 'زهور', 'زهره', 'ازهار', 'flowers', 'flower'], h: .5, r: .3, cover: 'mix' });
gene('rose', { ar: 'ورد جوري', w: ['جوري', 'روز', 'roses'], h: .5, r: .3, cover: 'rose' });
gene('tulip', { ar: 'توليب', w: ['توليب', 'tulip', 'tulips'], h: .5, r: .3, cover: 'tulip' });
gene('lavender', { ar: 'لافندر', w: ['لافندر', 'خزامي', 'خزامى', 'lavender'], h: .5, r: .3, cover: 'lavender' });
gene('sunflower', { ar: 'عباد شمس', w: ['عباد', 'دوار', 'sunflower', 'sunflowers'], h: 1.6, r: .4, cover: 'sunflower' });
gene('poppy', { ar: 'شقائق النعمان', w: ['شقائق', 'خشخاش', 'poppy', 'poppies'], h: .5, r: .3, cover: 'poppy' });

gene('fire', {
  ar: 'نار', w: ['نار', 'راكيه', 'مخيم', 'fire', 'campfire', 'bonfire'], h: 1.1, r: .9, grow({ R }) {
    const m = new Mesh(6000); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + R.r(-.1, .1), r = growRock(fork(i * 77 + 5, 'k'), { seg: 14, col: '#6f675d' }); m.at(Math.cos(a) * .62, .06, Math.sin(a) * .62, a, R.r(.13, .19)); addMesh(m, r); m.pop(); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; m.use('#2b1d15', 'bark').cyl([Math.cos(a) * .52, .04, Math.sin(a) * .52], [-Math.cos(a) * .06, .42, -Math.sin(a) * .06], .062, .045, 8); }
    m.use('#ff6a1a', 'glow', .55); for (let i = 0; i < 26; i++) { const a = R() * TAU, r = R() * .33; m.ball(Math.cos(a) * r, .07, Math.sin(a) * r, .045, .03, .045, 6); }
    m.mat('flame'); const n = Noise(R() * 1e6); for (let k = 0; k < 11; k++) { const a = R() * TAU, r0 = Math.sqrt(R()) * .26, H = R.r(.45, 1.15) * (1 - r0 * 1.3), w = R.r(.07, .14), ph = R() * 9; m.sheet(18, 8, (u, v) => { const t = v * TAU, r = w * Math.pow(Math.sin(PI * Math.pow(u, .55) * .985 + .02), .9) * (1 - u * .35), sx = n(u * 2.2 + ph, k) * .24 * u, sz = n(k + 7, u * 2.2 + ph) * .24 * u; return [Math.cos(a) * r0 * (1 - u * .7) + sx + Math.cos(t) * r, .08 + u * H, Math.sin(a) * r0 * (1 - u * .7) + sz + Math.sin(t) * r]; }, u => V.mix([1, .86, .42], [1, .2, .03], Math.pow(u, .8))); } return m;
  }, lights: [[0, .75, 0, 1.5, [26, 10.5, 2.6]]]
});
function addMesh(m, s) { // graft one mesh into another through the current transform
  const f = s.f, I = new Int8Array(f.buffer, f.byteOffset), b = m.nv, n = s.nv, M = m.M || [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], C = m.C || [1, 0, 0, 0, 1, 0, 0, 0, 1], lo = m.lo, hi = m.hi; if ((b + n) * 6 + 6 > m.f.length) { const g = new Float32Array(Math.max(m.f.length * 2, (b + n) * 6 + 64)); g.set(m.f.subarray(0, b * 6)); m.f = g; m.u = new Uint32Array(g.buffer); } const F = m.f, U = m.u, su = s.u; for (let i = 0; i < n; i++) { const o = i * 6, t = (b + i) * 6, x = f[o], y = f[o + 1], z = f[o + 2], p = i * 24, a = I[p + 12], c = I[p + 13], e = I[p + 14], X = M[0] * x + M[1] * y + M[2] * z + M[3], Y = M[4] * x + M[5] * y + M[6] * z + M[7], Z = M[8] * x + M[9] * y + M[10] * z + M[11], A = C[0] * a + C[1] * c + C[2] * e, B = C[3] * a + C[4] * c + C[5] * e, D = C[6] * a + C[7] * c + C[8] * e, l = 127 / (Math.sqrt(A * A + B * B + D * D) || 1); F[t] = X; F[t + 1] = Y; F[t + 2] = Z; U[t + 3] = (Math.round(A * l) & 255) | (Math.round(B * l) & 255) << 8 | (Math.round(D * l) & 255) << 16; U[t + 4] = su[o + 4]; U[t + 5] = su[o + 5]; if (X < lo[0]) lo[0] = X; if (Y < lo[1]) lo[1] = Y; if (Z < lo[2]) lo[2] = Z; if (X > hi[0]) hi[0] = X; if (Y > hi[1]) hi[1] = Y; if (Z > hi[2]) hi[2] = Z; } if (s.xn || m.xn) { const k = (b + n) * 3; if (!m.xn || m.xn.length < k) { const g = new Float32Array(Math.max(k, m.f.length / 2)); if (m.xn) g.set(m.xn.subarray(0, Math.min(m.xn.length, b * 3))); m.xn = g; } const X = s.xn; for (let i = 0; i < n; i++) { const o = i * 3, t = (b + i) * 3, a = X && o + 2 < X.length ? X[o] : 0, c = a || X && o + 2 < X.length ? X[o + 1] : 0, e = X && o + 2 < X.length ? X[o + 2] : 0; if (a || c || e) { const A = C[0] * a + C[1] * c + C[2] * e, B = C[3] * a + C[4] * c + C[5] * e, D = C[6] * a + C[7] * c + C[8] * e, l = Math.hypot(A, B, D) || 1; m.xn[t] = A / l; m.xn[t + 1] = B / l; m.xn[t + 2] = D / l; } else m.xn[t] = m.xn[t + 1] = m.xn[t + 2] = 0; } } m.nv += n; const L = s.ni, k = m.ni, S = s.ix; if (k + L > m.ix.length) { const g = new Uint32Array(Math.max(m.ix.length * 2, k + L + 64)); g.set(m.ix.subarray(0, k)); m.ix = g; } const J = m.ix; for (let i = 0; i < L; i++) J[k + i] = b + S[i]; m.ni += L; m.fx |= s.fx;
}
gene('birds', { ar: 'طيور', w: ['طيور', 'طير', 'عصافير', 'عصفور', 'نورس', 'نوارس', 'حمام', 'حمامه', 'نسر', 'نسور', 'صقر', 'صقور', 'birds', 'bird', 'seagulls', 'eagle'], h: .5, r: .5, sky: 1, flock: 1, grow({ R, col }) { const m = new Mesh(300), c = col || '#2c2d33'; m.use(c, 'matte'); const f = R.r(-.2, .75); for (const s of [-1, 1]) { const a = [s * .05, .02, -.09], b = [s * .05, .02, .1], p = [s * .34, .02 + f * .2, -.12], q = [s * .32, .02 + f * .2, .05], t = [s * .72, .02 + f * .1, .1]; m.tri3(a, p, q, [0, 1, 0]); m.tri3(a, q, b, [0, 1, 0]); m.tri3(p, t, q, [0, 1, 0]); } m.ball(0, 0, 0, .05, .045, .19, 8); m.ball(0, .02, -.2, .035, .035, .06, 6); m.tri3([0, 0, .12], [.07, .01, .33], [-.07, .01, .33], [0, 1, 0]); return m; } });
