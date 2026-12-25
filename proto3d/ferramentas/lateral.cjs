// node ferramentas/lateral.cjs
// Passo lateral, recuo e recuo empurrado: as pernas não se cruzam, os pés se alternam e o pé plantado não desliza.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 resetCaixa();
 function medir(hz,dx,dz,v,estado={}){
  const m=Object.assign(novo(0,0,0,0,0),{idx:5,nbw:[],st:'guarda',stam:1,fPerna:1},estado);
  let n=0,passos=0,cm=0,sep=9,rep=0,ant=-1,desliza=0,ponta=0,longe=0;
  for(let i=0;i<hz*10;i++){
   const antes=m.pes?.map(f=>f.ar?null:f.p.slice());
   // Empurrão: a velocidade vem em ondas, como quando a fileira cede.
   const w=estado.press?v*(1+.6*Math.sin(i/hz*5)):v;
   m.vx=dx*w;m.vz=dz*w;m.x+=m.vx/hz;m.z+=m.vz/hz;m.tgt={x:m.x,z:m.z+2};m.press=estado.press||0;
   estadoCorporal(m,1/hz);passoPes(m,1/hz);
   assert(bake(poseDe(m)).M.every(M=>M.every(Number.isFinite)));
   if(i<hz*2)continue;
   const q=pesCorpo(m);n++;sep=Math.min(sep,q[1][0]-q[0][0]);
   m.pes.forEach((f,j)=>{
    longe=Math.max(longe,hyp(f.p[0]-m.x,f.p[1]-m.z));
    if(!f.ar&&antes[j])desliza=Math.max(desliza,hyp(f.p[0]-antes[j][0],f.p[1]-antes[j][1]));
    if(!f.ar&&f.tc===0){const o=m.pes[1-j].p;passos++;cm+=hyp(f.p[0]-o[0],f.p[1]-o[1]);if(ant===j)rep++;ant=j;if(f.fp>=0)ponta++}
   });
  }
  return {sep:+sep.toFixed(3),passos:+(passos*7.5).toFixed(0),cm:Math.round(100*cm/passos),rep,desliza,ponta:ponta/passos,longe:+longe.toFixed(2)}
 }
 for(const hz of [30,60,120]){
  const frente=medir(hz,0,1,.8),casos={frente,'de costas':medir(hz,0,-1,.8),esquerda:medir(hz,1,0,.6),direita:medir(hz,-1,0,.6),
   'costas e lado':medir(hz,.6,-.8,.6),empurrado:medir(hz,0,-1,.6,{press:.8,fear:.5}),'empurrado de lado':medir(hz,.8,-.6,.45,{press:.8,fear:.5})};
  for(const [k,r] of Object.entries(casos)){
   assert(r.sep>=.1,k+' cruza as pernas: '+r.sep);
   // Em velocidade constante os pés se alternam. No empurrão a velocidade cai no meio da passada: o pé que
   // pousou ainda atrás do outro sai de novo para ajustar, em menos de um terço dos passos.
   if(k.startsWith('empurrado'))assert(r.rep<r.passos/7.5/3,hz+' '+k+' repete o pé '+r.rep);
   else assert.equal(r.rep,0,hz+' '+k+' repete o pé');
   assert(r.desliza<1e-9,k+' desliza');
   assert(r.longe<=PE_R+.03,k+' passa do alcance da perna');
   assert(r.passos<=215,k+' com passos demais: '+r.passos);
  }
  assert.equal(frente.ponta,0);
  assert(casos['de costas'].ponta===1&&casos.empurrado.ponta===1);
  assert(casos['de costas'].cm<frente.cm&&casos.esquerda.cm<frente.cm);
  console.log(hz,'Hz',Object.entries(casos).map(([k,r])=>k+' '+r.cm+' cm '+r.passos+'/min').join(', '));
 }
}
