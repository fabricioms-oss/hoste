// Simula a troca de aba com relógio controlado e o worker real.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
let agora=0,proximo=null,quadro;
const ctx=vm.createContext({
 onmessage:null,performance:{now:()=>agora},
 setTimeout(fn){assert.equal(proximo,null);proximo=fn;return fn},
 clearTimeout(fn){assert.equal(fn,proximo);proximo=null},
 postMessage(m){quadro=m},
 importScripts(...files){for(const f of files)vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),ctx,{filename:f})}
});
ctx.importScripts('caixa-worker.js');
function executar(fn){return vm.runInContext('('+fn+')()',ctx)}
executar(()=>{
 Object.assign(P,{porFileira:50,fileiras:5});
 reiniciar();
 cam={e:[0,0,0],r:[1,0,0],u:[0,0,1],hw:100,hh:80,altura:800};
});
const desenhar=new vm.Script('simT+=1/30; enviar()');
const tempos=[];
for(let i=0;i<25;i++){
 const inicio=performance.now();
 desenhar.runInContext(ctx);
 if(i>=5)tempos.push(performance.now()-inicio);
 assert.equal(quadro.visN,500);
}
console.log('500 visíveis, mediana de envio em ms',tempos.sort((a,b)=>a-b)[10].toFixed(2));
executar(()=>{sel=men[0];men[1].x=3.25});
desenhar.runInContext(ctx);
assert.equal(quadro.inst[8],3.25);
assert.equal(quadro.selIdx,0);
assert.ok(executar(()=>sel.visual.t===simT));
const renovadas=()=>executar(()=>men.filter(m=>m.visual.t===simT).length);
assert.ok(renovadas()>=166&&renovadas()<=168);
executar(()=>{cam.altura=1600});
desenhar.runInContext(ctx);
assert.ok(renovadas()>=250&&renovadas()<=251);
executar(()=>{cam.altura=2400});
desenhar.runInContext(ctx);
assert.equal(renovadas(),500);
assert.ok(quadro.bones.every(Number.isFinite));
console.log('OK: três níveis de zoom, posição e seleção');
