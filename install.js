// Puts bithra.js in <home>/bithra, connects it to Claude Code, and draws one test picture.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const src = path.join(__dirname, 'bithra.js'), dir = path.join(os.homedir(), 'bithra'), dst = path.join(dir, 'bithra.js'), out = path.join(dir, 'out');
const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
if (+process.versions.node.split('.')[0] < 22) console.log(`NOTE: this is Node ${process.versions.node}. Bithra was tested on Node 24; update it if something fails.`);

// 1. the engine (an older copy is kept beside it)
fs.mkdirSync(out, { recursive: true });
if (fs.existsSync(dst) && !fs.readFileSync(dst).equals(fs.readFileSync(src))) { fs.copyFileSync(dst, dst + '.' + stamp + '.bak'); console.log('Older engine kept as', dst + '.' + stamp + '.bak'); }
if (path.resolve(src) !== path.resolve(dst)) fs.copyFileSync(src, dst);
console.log('1. Engine:', dst);

// 2. the connection to Claude Code (only the "bithra" entry is touched)
const cfg = path.join(os.homedir(), '.claude.json'), entry = { type: 'stdio', command: process.execPath, args: [dst], env: { BITHRA_OUT: out } };
try {
  let j = {}; if (fs.existsSync(cfg)) { j = JSON.parse(fs.readFileSync(cfg, 'utf8').replace(/^\uFEFF/, '')); fs.copyFileSync(cfg, cfg + '.' + stamp + '.bak'); }
  j.mcpServers = { ...j.mcpServers, bithra: entry }; fs.writeFileSync(cfg, JSON.stringify(j, null, 2)); console.log('2. Connected in:', cfg);
} catch (e) { console.log('2. NOT connected (' + e.message + ').\n   Run this instead: claude mcp add --scope user bithra -- node "' + dst + '"'); }
console.log('   For another MCP program: ' + JSON.stringify({ mcpServers: { bithra: { command: entry.command, args: entry.args } } }));

// 3. one real picture
console.log('3. Drawing a test picture (the first time can take a few minutes)...');
const sc = path.join(os.tmpdir(), 'bithra-test.txt'), pic = path.join(out, 'test.png'); fs.writeFileSync(sc, 'world day park\na: woman at=0,0 walk hair=long top=tshirt:#6b8f71 legs=jeans\n');
const r = spawnSync(process.execPath, [dst, sc, pic, '--size=720p', '--quality=normal'], { encoding: 'utf8', timeout: 900000 }), o = ((r.stdout || '') + (r.stderr || '')).trim(); console.log(o);
if (r.status || !fs.existsSync(pic)) { console.log('\nThe test picture FAILED. Show the text above to Claude.'); process.exit(1); }
console.log(/Vulkan/.test(o) ? '\nDONE. Full engine (Vulkan).' : '\nDONE, but without Vulkan: slower and poorer. Update the graphics driver.');
console.log('Now open a NEW Claude chat.');
