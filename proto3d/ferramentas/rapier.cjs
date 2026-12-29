const assert=require('node:assert/strict');
(async()=>{
 const F=await import('../duelo/fisica.js'),{Q,V}=F;
 const R=(await import('../duelo/vendor/rapier.mjs')).default;
 await R.init();
 let seed=1415;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(const lado of ['D','E']){
  const q=F.limiteJunta('mao'+lado,Q.axis([1,0,0],2));
  assert(q&&Math.abs(Q.log(q)[0])<=1.121);
  const ombro=F.limiteJunta('braco'+lado,Q.axis([1,0,0],1.4));
  assert(ombro&&Q.rot(ombro,[0,-1,0])[2]>=-.6001);
 }
 const M=await F.criarMundo(R);
 const h=F.criarHomem(M,{arma:'acha'});
 const dupla=F.inerciaJunta(h,'bracoD');assert(h.arma.distrib.I>0);
 const pos=b=>F.v3(b.translation());
 let saltos=0,pico=0,ant={},erro=0,erroQueda=0,deslize=0,apoios=0;
 for(let i=0;i<180;i++){
  h.quer.vz=i<45?.8:0;
  h.quer.yaw=i<45?.3:0;
  if(i===50){F.soltarMao(M,h,'E');assert(F.inerciaJunta(h,'bracoD')>dupla)}
  if(i===65){h.alvoMao=[.1,1.5,.35];h.mira=[0,.9,.4]}
  if(i===80){h.alvoMao=[-.1,1.12,.48];h.mira=[0,.1,1]}
  if(i===95)h.b.peito.applyImpulse({x:3,y:0,z:-4},true);
  if(i===120)h.equil=-.1;
  F.passo(M,1/30,10);
  for(const [nome,b] of Object.entries(h.b)){
   const p=pos(b);assert(p.every(Number.isFinite));
   if(ant[nome]){
    const d=V.len(V.sub(p,ant[nome]));
    if(d>.2)saltos++;
    pico=Math.max(pico,d);
    if(i<45&&nome.startsWith('pe')&&nome.length===3&&h.pes[nome[2]].planta&&p[1]<.1){
     deslize+=Math.hypot(p[0]-ant[nome][0],p[2]-ant[nome][2]);apoios++;
    }
   }
   ant[nome]=p;
  }
  if(i>10&&h.arma)for(const j of h.arma.juntas){
   const eixo=Q.rot(F.q4(h.arma.b.rotation()),[0,j.y,0]);
   const e=V.len(V.sub(pos(h.b['mao'+j.lado]),V.add(pos(h.arma.b),eixo)));
   if(i<120)erro=Math.max(erro,e);else erroQueda=Math.max(erroQueda,e);   // batendo no chão a mão cede um instante, conforme a sorte da queda
  }
 }
 console.log({saltos,pico,erro,erroQueda,apoios,deslizeMedio:deslize/apoios});
 assert(h.caido>0&&apoios>0);
 assert(pico<.2,"Salto de 20 cm no ensaio físico");
 assert(erro<.005,"Desvio de pegada acima de 5 mm");
 assert(erroQueda<.06,"A mão perdeu o cabo na queda");
 assert(deslize/apoios<.008,"Deslize médio acima de 8 mm por quadro");
 M.fila.free();M.world.free();
})().catch(e=>{console.error(e);process.exitCode=1});
