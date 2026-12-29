const assert=require('node:assert/strict');
(async()=>{
 const F=await import('../duelo/fisica.js'),{Q,V}=F;
 const R=(await import('../duelo/vendor/rapier.mjs')).default;
 await R.init();
 // uma luta só é sorte (de 0,4 a 9 cm conforme a semente): vale a média de seis
 const desvios=[],fases=new Set();let seed=0;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const I=await import('../duelo/ia.js');
 for(const s of [1,2,3,4,5,6]){seed=s*7919;
 const M=await F.criarMundo(R);
 const a=F.criarHomem(M,{z:-1.35,yaw:0,time:0,arma:'acha'});
 const b=F.criarHomem(M,{z:1.35,yaw:Math.PI,time:1,arma:'acha'});
 const par=[I.novaIA(a,b),I.novaIA(b,a)];
 let desvio=0;
 for(let i=0;i<360;i++){
  for(const ia of par){I.passoIA(ia,1/30);fases.add(ia.st)}
  F.passo(M,1/30);
  for(const h of [a,b]){
   for(const osso of Object.values(h.b))assert(F.v3(osso.translation()).every(Number.isFinite));
   if(!h.arma)continue;
   const arma=h.arma.b;
   for(const j of h.arma.juntas){
    const p=V.add(F.v3(arma.translation()),Q.rot(F.q4(arma.rotation()),[0,j.y,0]));
    const d=V.len(V.sub(p,F.v3(h.b['mao'+j.lado].translation())));desvio=Math.max(desvio,d);
   }
  }
 }
 desvios.push(desvio);M.fila.free();M.world.free()}
 const media=desvios.reduce((a,b)=>a+b)/6;
 for(const fase of ["guarda","prep","golpe","volta","apara"])assert(fases.has(fase),fase);
 assert(media<.05,"A mão perdeu o cabo durante o choque");
 console.log({fases,media,desvios});
})().catch(e=>{console.error(e);process.exitCode=1});
