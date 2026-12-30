// ───────────── بذرة / the garden: UI, background growing, choosing, teaching ─────────────
const $ = id => document.getElementById(id), view = $('view'), vx = view.getContext('2d');
const EX = ['قافلة جمال قدام الأهرامات وقت الغروب', 'مركب شراعي في النيل وقت الغروب', 'مسجد بالليل وهلال', 'قلعة على بحيرة', 'مناطيد فوق الجبال وقت الشروق', 'ماسة', 'معبد الكرنك بالليل', 'رائد فضاء على سطح القمر', 'مدينة بالليل بعد المطر', 'باندا', 'تعلب في الغابة', 'سلحفاة في قاع البحر', 'منارة في عاصفة', 'حقل لافندر وبيت صغير', 'قطة', 'فانوس رمضان', 'صندوق كنز على جزيرة', 'شفق قطبي فوق جبال تلج', 'حصان في مرج زهور', 'خيمة ونار تحت النجوم'];
const kb = n => n < 1024 ? n + ' بايت' : n < 1048576 ? (n / 1024).toFixed(0) + ' كيلوبايت' : (n / 1048576).toFixed(1) + ' ميجا';
const picks = n => n === 1 ? 'اختيار واحد' : n === 2 ? 'اختيارين' : n + (n < 11 ? ' اختيارات' : ' اختيار');
const st = { g: null, asp: 16 / 9, kin: [], run: 0, q: store.get('bithra.q', 1), busy: false, text: '' };

// growing happens in a worker so the page never freezes
let wk = null, wid = 0; const wait = new Map();
try {
  const code = document.getElementById('core').textContent + '\n;onmessage=e=>{const{id,g,asp,q,spp,mine}=e.data;try{const have=new Set(Object.keys(GENES));for(const d of mine)if(!have.has(d.id)||JSON.stringify(GENES[d.id].data)!==JSON.stringify(d))addDataGene(d,true);postMessage({id,S:develop(g,asp,q,spp)});}catch(x){postMessage({id,err:x.message+" "+(x.stack||"")});}}';
  wk = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))); wk.onmessage = e => { const w = wait.get(e.data.id); wait.delete(e.data.id); w && (e.data.err ? w[1](new Error(e.data.err)) : w[0](e.data.S)); }; wk.onerror = e => { e.preventDefault(); wk = null; for (const [, w] of wait) w[2](); wait.clear(); };
} catch { wk = null; }
const grow = (g, asp, q, spp) => { const here = () => new Promise((r, j) => setTimeout(() => { try { r(develop(g, asp, q, spp)); } catch (x) { j(x); } }, 20)); return wk ? new Promise((r, j) => { const id = ++wid; wait.set(id, [r, j, () => here().then(r, j)]); wk.postMessage({ id, g, asp, q, spp, mine: mineGenes() }); }) : here(); };

let E = null; const cv = document.createElement('canvas');
const frame = () => new Promise(r => { let d = 0; const f = () => { if (!d) { d = 1; r(); } }; requestAnimationFrame(f); setTimeout(f, 60); });
const say = t => { $('wait').textContent = t || ''; }, prog = x => { $('prog').style.width = (x * 100).toFixed(1) + '%'; };

function sizeFor(w) { const a = st.asp, W = a >= 1 ? w : Math.round(w * Math.sqrt(a) * .82), k = Math.round(W / a); return [W & ~1, k & ~1]; }
async function render(S, W, H, q, run, onShow) { // accumulate light until the picture is clean
  E.setScene(S, W, H, q); let last = 0, t0 = performance.now(), n = 0, per = 0; const px = new Uint8Array(4);
  while (true) {
    const t = performance.now(); let more = true, c = 0; do { more = E.sample(); c++; E.gl.readPixels(0, 0, 1, 1, E.gl.RGBA, E.gl.FLOAT, new Float32Array(4)); } while (more && performance.now() - t < 28); n += c; per = (performance.now() - t0) / n;
    if (!more || n < 3 || performance.now() - last > 130) { E.present(); onShow(n / S.spp, !more); last = performance.now(); } if (!more) return per; await frame(); if (run !== st.run) return -1;
  }
}
async function full(g, run) {
  st.g = g; showGenome(g); say('بتنمو…'); prog(.02); const t0 = performance.now(), q = st.q, w = q > .8 ? 1600 : q > .45 ? 1280 : 960, [W, H] = sizeFor(w), S = await grow(g, st.asp, q, q > .8 ? 144 : q > .45 ? 96 : 40); if (run !== st.run) return;
  view.width = W; view.height = H; say(''); const per = await render(S, W, H, q, run, x => { vx.drawImage(cv, 0, 0); prog(x); }); if (per < 0) return; prog(0); const ms = performance.now() - t0; $('fTime').textContent = (ms / 1000).toFixed(1) + ' ثانية';
  const nq = st.soft ? .2 : per > 330 ? .2 : per > 80 ? Math.min(q, .5) : g.b === 'studio' ? q : q < .3 && per < 60 ? .5 : q >= .3 && per < 20 ? 1 : q; if (nq !== q) { st.q = nq; store.set('bithra.q', nq); }
}
function critic(c) { // small, honest eye: contrast, colour, clipping, detail near the thirds
  const w = 64, h = 36, k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d'); x.drawImage(c, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, n = w * h; let m = 0, m2 = 0, rg = 0, yb = 0, rg2 = 0, yb2 = 0, clip = 0, ed = 0; const L = new Float32Array(n);
  for (let i = 0; i < n; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], l = r * .3 + g * .59 + b * .11, a = r - g, e = (r + g) / 2 - b; L[i] = l; m += l; m2 += l * l; rg += a; yb += e; rg2 += a * a; yb2 += e * e; if (l > 250 || l < 5) clip++; }
  for (let y = 1; y < h; y++) for (let q = 1; q < w; q++) { const cx = Math.abs(q / w - .5), cy = Math.abs(y / h - .5); ed += (Math.abs(L[y * w + q] - L[y * w + q - 1]) + Math.abs(L[y * w + q] - L[y * w - w + q])) * (cx < .33 && cy < .36 ? 1.5 : .6); }
  const sd = Math.sqrt(m2 / n - (m / n) ** 2), col = Math.sqrt(Math.max(0, rg2 / n - (rg / n) ** 2) + Math.max(0, yb2 / n - (yb / n) ** 2)) + .3 * Math.hypot(rg / n, yb / n); return Math.min(sd, 62) / 62 + Math.min(col, 60) / 90 + Math.min(ed / n, 16) / 20 - clip / n * 2.2 - Math.abs(m / n - 112) / 260;
}
function kinUI() { const K = $('kin'); K.replaceChildren(...st.kin.map((k, i) => { const b = document.createElement('button'); b.type = 'button'; b.title = 'نسخة ' + (i + 1); b.className = k.g === st.g ? 'on' : ''; b.append(k.c); b.onclick = () => pick(i); return b; })); }
async function thumb(g, run) { const a = st.asp, w = a >= 1 ? 384 : Math.round(216 * a) + 80, h = Math.round(w / a) & ~1, S = await grow(g, a, .12, 9); if (run !== st.run) return null; const c = document.createElement('canvas'); c.width = w; c.height = h; const p = await render(S, w, h, .12, run, (x, end) => end && c.getContext('2d').drawImage(cv, 0, 0)); return p < 0 ? null : { g, c, s: critic(c) + tasteScore(g) * .12 }; }
async function plant(text, seed) {
  const run = ++st.run; st.text = text; st.kin = []; kinUI(); $('note').hidden = true; const base = seed || (Math.random() * 1e9 | 0);
  try {
    say('بفهم الوصف وبنمّي أول النسخ…'); const G = Array.from({ length: 6 }, (_, k) => genomeFrom(text, (base + k * 7919) % 1e9, k)), miss = G[0].miss; if (miss.length) { $('noteT').textContent = 'لسه معرفش: ' + miss.join('، '); $('noteB').dataset.w = miss[0]; $('note').hidden = false; } prog(.04);
    const lite = st.q < .3, A = lite ? 1 : 3, N = lite ? 3 : 6; for (let k = 0; k < A; k++) { const t = await thumb(G[k], run); if (!t) return; st.kin.push(t); kinUI(); if (k === 0) { view.width = t.c.width; view.height = t.c.height; vx.drawImage(t.c, 0, 0); } prog(.05 + k * .05); }
    st.kin.sort((a, b) => b.s - a.s); await full(st.kin[0].g, run); if (run !== st.run) return; kinUI(); for (let k = A; k < N; k++) { const t = await thumb(G[k], run); if (!t) return; st.kin.push(t); kinUI(); }
  } catch (x) { if (run === st.run) { prog(0); say('حصلت مشكلة: ' + x.message.split('\n')[0].slice(0, 160)); console.error(x); } }
}
async function pick(i) { const k = st.kin[i]; if (!k) return; const P = learnTaste(k.g, st.kin.filter(x => x !== k).map(x => x.g)); $('tip').textContent = `اتعلمت من ${picks(P.n)}، والنسخ الجاية هتقرب من ذوقك.`; regrow(k.g); }
async function regrow(g) { const run = ++st.run; st.g = g; kinUI(); try { await full(g, run); } catch (x) { if (run === st.run) { prog(0); say('حصلت مشكلة: ' + x.message.split('\n')[0].slice(0, 160)); console.error(x); } } }

// ── genome panel ──
const SL = [['ارتفاع الشمس', g => g.el, (g, v) => { g.el = v; if (g.t !== 'night') g.t = v < -.5 ? 'dusk' : v < 7 ? 'sunset' : v < 40 ? 'afternoon' : 'noon'; }, -5, 70, .5], ['اتجاه الشمس', g => g.az, (g, v) => { g.az = v; }, -180, 180, 1], ['السحاب', g => g.cloud || 0, (g, v) => { g.cloud = v; }, 0, 1, .01], ['الضباب', g => g.mist || 0, (g, v) => { g.mist = v; }, 0, 1.5, .01], ['زاوية العدسة', g => g.cam.fov, (g, v) => { g.cam.fov = v; }, 18, 80, 1], ['عمق الصورة', g => g.cam.lens, (g, v) => { g.cam.lens = v; }, 0, 3, .05], ['دفا الألوان', g => g.tone.warm, (g, v) => { g.tone.warm = v; }, -1, 1, .02], ['قوة الألوان', g => g.tone.sat, (g, v) => { g.tone.sat = v; }, 0, 1.8, .02]];
SL.forEach(([n, , set, a, b, s], i) => { const l = document.createElement('label'), r = document.createElement('input'); r.type = 'range'; r.min = a; r.max = b; r.step = s; r.id = 'sl' + i; l.htmlFor = r.id; l.textContent = n; r.onchange = () => { if (!st.g) return; const g = JSON.parse(JSON.stringify(st.g)); set(g, +r.value); regrow(g); }; $('sl').append(l, r); });
function showGenome(g) { const s = packGenome(g); $('dna').value = s; $('gB').textContent = new TextEncoder().encode(s).length; SL.forEach(([, get], i) => { $('sl' + i).value = get(g); }); }
function cleanGenome(s) { // a pasted genome is data: keep only known fields with sane numbers
  const a = JSON.parse(s), n = (v, lo, hi, d) => isFinite(+v) && v !== null && v !== '' ? clamp(+v, lo, hi) : d; if (!AR.b[a.b] || !AR.t[a.t]) throw new Error('الجينوم ده مش مظبوط'); const c = a.cam || {}, t = a.tone || {};
  const g = { v: 1, seed: n(a.seed, 0, 2e9, 1) | 0, b: a.b, t: a.t, el: n(a.el, -8, 90, 20), az: n(a.az, -180, 180, 40), cloud: n(a.cloud, 0, 1, .3), items: (Array.isArray(a.items) ? a.items : []).slice(0, 12).filter(i => i && GENES[i.g]).map(i => { const o = { g: i.g, n: n(i.n, 0, 220, 1) | 0 }; if (/^#[0-9a-f]{6}$/i.test(i.col || '')) o.col = i.col; if (i.size) o.size = n(i.size, .1, 5, 1); if (i.side === 'left' || i.side === 'right') o.side = i.side; if (Array.isArray(i.rel) && ['front', 'behind', 'beside', 'on'].includes(i.rel[0])) o.rel = [i.rel[0], n(i.rel[1], 0, 11, 0) | 0]; return o; }) };
  for (const k of ['mist', 'rain', 'wet', 'fall', 'snow', 'stars', 'aurora', 'bow', 'drama', 'warm', 'cool', 'bw', 'calm', 'spooky', 'wide', 'close', 'river', 'mount', 'oasis', 'plain']) if (a[k]) g[k] = n(a[k], 0, 3, 1); if (['full', 'crescent'].includes(a.moon)) g.moon = a.moon; if (['city', 'village'].includes(a.skyline)) g.skyline = a.skyline;
  g.cam = { fov: n(c.fov, 12, 95, 45), low: n(c.low, 0, 1, .5), hor: n(c.hor, 0, 1, .5), side: c.side < 0 ? -1 : 1, lens: n(c.lens, 0, 4, .5) }; g.tone = { warm: n(t.warm, -1.5, 1.5, 0), sat: n(t.sat, 0, 2, 1.1) }; return g;
}
const copy = async (t, b) => { const o = b.textContent; try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; (b.closest('dialog') || document.body).append(a); a.select(); document.execCommand('copy'); a.remove(); } b.textContent = 'اتنسخ'; setTimeout(() => { b.textContent = o; }, 1300); };
$('dCopy').onclick = e => copy($('dna').value, e.target); $('dGo').onclick = () => { try { regrow(cleanGenome($('dna').value)); } catch { say('الجينوم ده مش مظبوط. اتأكد إنك نسخته كامل.'); } };
// ── library + teaching ──
function libUI() { const L = Object.values(GENES).filter(g => g.w.length); $('lN').textContent = L.length; $('lib').replaceChildren(...L.sort((a, b) => (b.mine ? 1 : 0) - (a.mine ? 1 : 0)).map(g => { const b = document.createElement('button'); b.type = 'button'; b.textContent = g.ar; if (g.mine) b.className = 'mine'; b.title = g.bytes ? g.bytes + ' بايت' : 'جين مدمج'; b.onclick = () => { $('q').value = ($('q').value.trim() + ' ' + g.ar).trim(); $('q').focus(); }; return b; })); }
const openTeach = w => { $('tw').value = w || ''; $('tj').value = ''; $('te').textContent = ''; $('dlg').showModal(); }; $('teach').onclick = () => openTeach(); $('noteB').onclick = e => openTeach(e.target.dataset.w); $('tx').onclick = () => $('dlg').close();
$('tc').onclick = e => { const w = $('tw').value.trim(); if (!w) { $('te').textContent = 'اكتب اسم الحاجة الأول.'; $('tw').focus(); return; } copy(TEACH_PROMPT(w), e.target); };
$('ts').onclick = () => { try { const g = teach($('tj').value); libUI(); $('dlg').close(); $('q').value = g.ar; plant(g.ar); } catch (x) { $('te').textContent = x.message; } };
// ── actions ──
$('ask').onsubmit = e => { e.preventDefault(); const t = $('q').value.trim() || EX[0]; $('q').value = t; plant(t); }; $('more').onclick = () => plant(st.text || $('q').value || EX[0]); $('ar').onchange = e => { st.asp = +e.target.value; st.text && plant(st.text, st.g && st.g.seed); };
$('save').onclick = async () => { if (!st.g) return; const run = ++st.run, b = $('save'), a = st.asp, w = +$('sz').value, mx = E.gl.getParameter(E.gl.MAX_TEXTURE_SIZE); let W = a >= 1 ? w : Math.round(w * a), H = Math.round(W / a); const k = Math.min(1, mx / Math.max(W, H)); W = Math.round(W * k) & ~1; H = Math.round(H * k) & ~1; b.disabled = true; try { say('بجهّز ' + W + '×' + H + '…'); const S = await grow(st.g, a, Math.max(st.q, .5), st.q > .8 ? 200 : 96); const p = await render(S, W, H, Math.max(st.q, .5), run, x => prog(x)); if (p < 0) return; const o = document.createElement('canvas'); o.width = W; o.height = H; o.getContext('2d').drawImage(cv, 0, 0); const bl = await new Promise(r => o.toBlob(r, 'image/png')), l = document.createElement('a'); l.href = URL.createObjectURL(bl); l.download = 'بذرة-' + (st.text || 'صورة').slice(0, 40).replace(/[^\p{L}\p{N} ]/gu, '').replace(/ /g, '-') + '.png'; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 9e3); view.width = Math.min(W, 1920); view.height = Math.round(view.width / a); vx.drawImage(o, 0, 0, view.width, view.height); say('اتحفظت'); setTimeout(() => say(''), 1800); } catch (x) { say('الدقة دي كبيرة على الجهاز. جرّب دقة أقل.'); console.error(x); } finally { b.disabled = false; prog(0); } };
$('ex').replaceChildren(...EX.map(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { $('q').value = t; plant(t); }; return b; }));
mineGenes().forEach(d => { try { addDataGene(d, true); } catch { } }); buildLexicon(); libUI(); $('fSize').textContent = kb(new Blob([document.documentElement.outerHTML]).size); showSizeExact();
function showSizeExact() { const n = +document.documentElement.dataset.size; if (n) $('fSize').textContent = kb(n); }
const T = taste(); if (T.n) $('tip').textContent = `اتعلمت من ${picks(T.n)}. اختار أحلى نسخة عشان أقرب من ذوقك أكتر.`;
setTimeout(() => { try { E = new LightEngine(cv); st.soft = /swiftshader|llvmpipe|basic render|software/i.test(E.gpu); if (st.soft) st.q = .2; else if (/intel|mali|adreno|powervr|apple gpu|radeon\(tm\) graphics/i.test(E.gpu) && !store.get('bithra.q', 0)) st.q = .5; const h = decodeURIComponent(location.hash.slice(1)); $('q').value = h || EX[0]; plant(h || EX[0], h ? 0 : 4); } catch (x) { say(x.message); console.error(x); } }, 30);
