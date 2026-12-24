// Executa o worker com relógio controlado. Aceita o JSON do botão Relatório.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['../js/nomes','corpo','caixa','medir','movimento','fichas','diagnostico','quadro-worker','caixa-worker']
 .map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
function executar(r,hz,diag,reinicio=false){
 let ms=0,relatorio;
 const criar=Function('Math','performance','postMessage','importScripts','setTimeout','onmessage','clearTimeout',src+`
 return {tick,onmessage,passo:()=>passos,estado:()=>JSON.stringify(estadoComparavel())}`);
 const w=criar(Object.create(Math),{now:()=>ms},q=>{if(q.relatorio)relatorio=q.relatorio},()=>{},()=>{},null,()=>{});
 const enviar=data=>w.onmessage({data});
 enviar({P:r.inicial,semente:r.semente,diagnostico:diag,reset:true});
 if(reinicio){
  ms=1000/30;w.tick();
  enviar({reset:true});
 }
 const inicio=ms;
 let i=0;
 for(let frame=0;w.passo()<r.passo;frame++){
  assert(frame<=(r.passo+1)*hz,'Relógio parado');
  while(r.entradas[i]?.passo===w.passo()){
   const q=r.entradas[i++];
   if(q.P)enviar({P:q.P});
  }
  ms=inicio+(frame+1)*1000/hz;
  enviar({ack:!reinicio&&frame%2===0});w.tick();
 }
 if(diag){
  enviar({relatorio:true});
  assert.equal(relatorio.passo,r.passo);
  assert.equal(relatorio.ms.simulacao.total,r.passo);
  assert.equal(relatorio.ms.corpo.amostras,Math.min(240,r.passo));
  assert(relatorio.ms.preparoQuadro.total>0);
  assert.equal(JSON.stringify(relatorio.origem),w.estado());
 }
 return w.estado();
}
function verificar(r){
assert(!r.omitidas&&Number.isInteger(r.semente)&&Number.isInteger(r.passo)&&r.passo>0);
const base=executar(r,30,true);
if(r.origem){
 const atual=JSON.parse(base);
 let maximo=0;
 function comparar(a,b,caminho){
  if(a===b)return;
  if(typeof a==="number"&&typeof b==="number"&&(!Number.isInteger(a)||!Number.isInteger(b))&&Math.abs(a-b)<=1e-9){
   maximo=Math.max(maximo,Math.abs(a-b));return;
  }
  if(a&&b&&typeof a==='object'&&typeof b==='object'){
   for(const k of new Set([...Object.keys(a),...Object.keys(b)]))comparar(a[k],b[k],caminho+'.'+k);
   return;
  }
  assert.fail(caminho+' divergiu: origem '+a+', reprodução '+b);
 }
 comparar(r.origem,atual,'batalha');
 console.log('Maior diferença numérica em relação à origem',maximo);
}else if(process.argv[2])console.warn('Relatório antigo sem estado original');
for(const hz of [60,120])assert.ok(executar(r,hz,false)===base,'Divergência a '+hz+' Hz');
if(!process.argv[2])assert.equal(executar(r,60,false,true),base,'Reinício ou desenho bloqueado alterou a batalha');
console.log('Mesma batalha a 30, 60 e 120 Hz, passos',r.passo);

}
if(process.argv[2])verificar(JSON.parse(fs.readFileSync(process.argv[2],'utf8')));
else{
 verificar({semente:1415,inicial:{porFileira:4,fileiras:2},passo:270,entradas:[{passo:90,P:{tempo:.9}}]});
 verificar(require('./origem-chromium.json'));
}
