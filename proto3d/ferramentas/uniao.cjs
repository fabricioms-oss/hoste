// node ferramentas/uniao.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['../js/nomes','corpo','caixa','medir','movimento','fichas','diagnostico','quadro-worker','caixa-worker']
 .map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
function simular(perto){
 let seed=1415,ms=0,quadro;
 const math=Object.create(Math);
 math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const run=Function('Math','performance','postMessage','importScripts','setTimeout','onmessage',src+`
 return {tick,onmessage,NB,estado:()=>men.map(m=>[m.x,m.z,m.st,m.chao,m.sangue,m.fear,m.stam,m.fadiga,m.diario])}`);
 const sim=run(math,{now:()=>ms},q=>quadro=q,()=>{},()=>{});
 assert.equal(quadro.n,100);
 for(let k=0;k<360;k++){
  ms+=1000/30;
  sim.onmessage({data:{ack:true,sel:perto?k%100:-1,cam:perto?{e:[0,0,0],r:[1,0,0],u:[0,0,1],hw:1,hh:1}:null}});
  sim.tick();
  assert.equal(quadro.bones.length,Math.max(1,quadro.visN)*sim.NB*12);
  for(let j=0;j<quadro.visN;j++){
   assert.equal(quadro.inst[j*8+4],j);
   assert(quadro.inst[j*8+5]<quadro.n);
  }
  assert(quadro.bones.every(Number.isFinite));
  if(perto)assert(quadro.ficha.nome);
 }
 const estado=sim.estado();
 console.log(quadro.tempo.toFixed(2),'s',quadro.visN,'visíveis',estado.reduce((n,m)=>n+m.at(-1).length,0),'registros');
 return estado;
}
assert.deepEqual(simular(true),simular(false));
