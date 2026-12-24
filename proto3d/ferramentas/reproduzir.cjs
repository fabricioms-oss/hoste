// Executa o worker com relógio controlado. Aceita o JSON do botão Relatório.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['../js/nomes','corpo','caixa','medir','movimento','fichas','diagnostico','caixa-worker']
 .map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
function executar(r,hz,diag){
 let ms=0,relatorio;
 const criar=Function('Math','performance','postMessage','importScripts','setTimeout','onmessage','clearTimeout',src+`
 return {tick,onmessage,passo:()=>passos,estado:()=>JSON.stringify([stats,men.map(m=>[m.x,m.z,m.yaw,m.st,m.sangue,m.fear,m.stam,m.fadiga,m.diario])])}`);
 const w=criar(Object.create(Math),{now:()=>ms},q=>{if(q.relatorio)relatorio=q.relatorio},()=>{},()=>{},null,()=>{});
 const enviar=data=>w.onmessage({data});
 enviar({P:r.inicial,semente:r.semente,diagnostico:diag,reset:true});
 let i=0;
 for(let frame=0;w.passo()<r.passo;frame++){
  assert(frame<=(r.passo+1)*hz,'Relógio parado');
  while(r.entradas[i]?.passo===w.passo()){
   const q=r.entradas[i++];
   if(q.P)enviar({P:q.P});
  }
  ms=(frame+1)*1000/hz;
  enviar({ack:frame%2===0});w.tick();
 }
 if(diag){
  enviar({relatorio:true});
  assert.equal(relatorio.passo,r.passo);
  assert.equal(relatorio.ms.simulacao.total,r.passo);
  assert.equal(relatorio.ms.corpo.amostras,Math.min(240,r.passo));
  assert(relatorio.ms.preparoQuadro.total>0);
 }
 return w.estado();
}
const r=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2],'utf8')):
 {semente:1415,inicial:{porFileira:4,fileiras:2},passo:270,entradas:[{passo:90,P:{tempo:.9}}]};
assert(!r.omitidas&&Number.isInteger(r.semente)&&Number.isInteger(r.passo)&&r.passo>0);
const base=executar(r,30,true);
for(const hz of [60,120])assert.ok(executar(r,hz,false)===base,'Divergência a '+hz+' Hz');
console.log('Mesma batalha a 30, 60 e 120 Hz, passos',r.passo);
