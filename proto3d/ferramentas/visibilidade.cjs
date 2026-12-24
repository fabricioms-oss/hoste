// Simula a troca de aba com relógio controlado e o worker real.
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
function mensagem(data){ctx.onmessage({data})}
function passo(){
 mensagem({ack:1});agora+=35;
 const fn=proximo;proximo=null;fn();
}
passo();
const antes=quadro.tempo;
assert.ok(antes>0);
for(const pausa of [true,false]){
 mensagem({pausa,ack:1});
 mensagem({oculta:true});
 assert.equal(proximo,null);
 agora+=60000;
 mensagem({oculta:false});
 mensagem({oculta:false});
 assert.equal(quadro.tempo,antes);
 passo();
 if(pausa)assert.equal(quadro.tempo,antes);
 else assert.ok(quadro.tempo>antes && quadro.tempo-antes<.04);
}
console.log('OK: pausa manual e retomada sem salto de tempo');
