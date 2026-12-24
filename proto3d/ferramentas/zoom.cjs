// Exercita o worker real em três escalas, inclusive com um soldado selecionado.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
let agora=0,proximo=null,quadro;
const ctx=vm.createContext({
 navigator:{hardwareConcurrency:4},console:{log(){},warn(){},error(){}},onmessage:null,performance:{now:()=>agora},
 setTimeout(fn){assert.equal(proximo,null);proximo=fn;return fn},
 clearTimeout(fn){assert.equal(fn,proximo);proximo=null},
 postMessage(m){quadro=m},
 importScripts(...files){for(const f of files)vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f.split('?')[0]),'utf8'),ctx,{filename:f})}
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
for(const altura of [800,1600,2400]){
 ctx.alturaTeste=altura;
 executar(()=>{cam.altura=alturaTeste});
 desenhar.runInContext(ctx);
 assert.equal(quadro.visN,500);
 assert.equal(renovadas(),quadro.visN,'Toda pose visível deve ser atualizada em cada quadro');
 assert.equal(quadro.selIdx,0);
 assert.ok(quadro.bones.every(Number.isFinite));
}
// A câmera pode descartar poses, mas não pode apagar pessoas da simulação.
executar(()=>{cam.hw=2});
desenhar.runInContext(ctx);
assert.ok(quadro.visN>0&&quadro.visN<500);
assert.equal(quadro.n,500);
assert.equal(renovadas(),quadro.visN);
console.log('OK: três níveis de zoom, seleção e recorte da câmera');
