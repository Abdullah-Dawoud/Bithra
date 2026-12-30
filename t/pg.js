const fs=require('fs');const L=fs.readFileSync('bithra.js','utf8').split('\n');const c=L.find(x=>x.startsWith('const CORE = '));const CORE=eval(c.slice(13).replace(/;\s*$/,''));
const vm=require('vm');const w={console,performance,TextEncoder,TextDecoder,setTimeout,MessageChannel,navigator:{hardwareConcurrency:8}};w.window=w;w.self=w;vm.createContext(w);try{vm.runInContext(CORE,w,{filename:'core.js'});console.log('ran')}catch(e){console.log(String(e.stack).slice(0,500))}
console.log((CORE.match(/<!--/g)||[]).length,(CORE.match(/<\/?script/gi)||[]).length, CORE.slice(0,80));
