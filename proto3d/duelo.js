// Cenário isolado do laboratório. Os dois agentes decidem e colidem a 30 Hz.
const dueloLab=(()=>{
 let estado;
 function simular(fn){
  const nativo=Math.random;
  Math.random=()=>((estado=(Math.imul(estado,1664525)+1013904223)>>>0)/4294967296);
  try{return fn()}finally{Math.random=nativo}
 }
 function iniciar(semente=1415){
  estado=semente;
  Object.assign(P,{porFileira:1,fileiras:1,espacoPessoal:true,arcos:false,
   composicao:[[100,0,0,0],[100,0,0,0]],distancia:3.6});
  simular(()=>{resetCaixa();sel=null;prepararFichas()});
  return poses();
 }
 function avancar(){
  simular(()=>{
   passoCaixa(1/30);
   for(const m of men)respirar(m,P.tempo/30);
   atualizarFeridas();
   drenaSangue();
  });
  return poses();
 }
 function poses(){
  return men.map(m=>{
   const cache=m.poseFisica?.t===simT?m.poseFisica:null;
   const base=cache?cache.p:poseDe(m),p=poseRespirada(m,base);
   const r=cache&&p===base?cache.r:bake(p);
   const M=poseVisual(m,p,{mdl:r.mdl.slice()},simT);
   const segura=!p.semAcha&&!p.hR&&!p.hL&&!p.hRb&&!p.hLb;
   return {m,M,bruta:segura?r.M:null};
  });
 }
 return {iniciar,avancar};
})();
