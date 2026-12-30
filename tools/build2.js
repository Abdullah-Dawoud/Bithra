// joins the engine + the AI-facing server into one file: bithra.js
const fs = require('fs'), path = require('path'), zlib = require('zlib'), R = path.join(__dirname, '..'), S = path.join(R, 'src'), rd = f => fs.readFileSync(path.join(S, f), 'utf8');
const core = fs.readdirSync(S).filter(f => /^[1-8]\d_.*\.js$/.test(f)).sort().map(rd).join('\n'); if (/<\/script/i.test(core)) throw new Error('script close tag inside code');
try { new Function(core); } catch (e) { console.log('!! SYNTAX', e.message); }
const js = s => JSON.stringify(s).replace(/\u2028|\u2029/g, ' '), g = f => fs.existsSync(path.join(S, f)) ? rd(f).trim() : '';
const out = rd('server.js').replace("/*CORE*/''", () => js(core)).replace("/*GUIDE*/''", () => js(g('guide.txt'))).replace("/*BRIEF*/''", () => js(g('brief.txt')));
fs.writeFileSync(path.join(R, 'bithra.js'), out); console.log('bithra.js', Buffer.byteLength(out), 'bytes, gz', zlib.gzipSync(out).length, '| brief', g('brief.txt').length, 'chars, guide', g('guide.txt').length, 'chars');
