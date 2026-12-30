// every plank knows which way its grain runs, and no two planks are the same piece of tree
Mesh.prototype.box = (B => function (x, y, z, w, h, d, b) {
  if ((this.mp >>> 16 & 255) !== 2) return B.call(this, x, y, z, w, h, d, b); const mp = this.mp, a = [w, h, d]; let k = a.indexOf(Math.max(...a)); const M = this.M; if (M) { const c = [M[k], M[4 + k], M[8 + k]].map(Math.abs); k = c.indexOf(Math.max(...c)); }
  this.mp = mp & 0xffffff | (k + 1) * 60 << 24; const n = this.nv, s = (Math.abs(Math.sin(x * 12.99 + y * 78.23 + z * 37.7 + w * 9.1) * 43758.5) % 1 * 254 | 0) - 127 & 255; const r = B.call(this, x, y, z, w, h, d, b); for (let i = n; i < this.nv; i++) this.u[i * 6 + 3] = this.u[i * 6 + 3] & 0xffffff | s << 24; this.mp = mp; return r;
})(Mesh.prototype.box);
