// node t/mcp.js [path to bithra.js] : one film over MCP
const {spawn}=require('child_process'),fs=require('fs');const p=spawn('node',[process.argv[2]||'bithra.js']);let b='';const t0=Date.now();
const send=o=>p.stdin.write(JSON.stringify(o)+'\n');p.stdout.on('data',d=>{b+=d;let i;while((i=b.indexOf('\n'))>=0){const l=b.slice(0,i);b=b.slice(i+1);if(!l.trim())continue;let m;try{m=JSON.parse(l)}catch{continue}
 if(m.id===1){console.log('server',JSON.stringify(m.result.serverInfo));send({jsonrpc:'2.0',method:'notifications/initialized'});send({jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'make',arguments:{scene:'world day park\nlook real\nvideo 1s 1280x720\na: woman at=0,0 walk hair=long top=tshirt:#6b8f71 legs=jeans'}}});}
 if(m.id===2){console.log((Date.now()-t0)/1000,'s',JSON.stringify((m.result||m.error).content||m).replace(/"data":"[^"]{80,}"/g,'"data":"<picture>"').slice(0,700));p.kill();process.exit()}}});
send({jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'t',version:'1'}}});setTimeout(()=>{console.log('timeout');p.kill();process.exit(1)},150000);

