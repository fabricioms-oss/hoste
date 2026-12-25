// node ferramentas/locomocao.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 resetCaixa();
 for(const tipo of ['espada','malho']){
  const tabela=WEAP[tipo].PEG;
  for(const peg of Object.keys(tabela))for(const pegNova of Object.keys(tabela)){
   if(peg===pegNova)continue;
   const sa={tipo,peg,pegNova,st:'troca',v:[0,1,0],g:[-.12,1.2,.36]};
   let ant;
   for(let i=0;i<=42;i++){
    sa.t=.35*i/42;
    const q=espadaPose({sa}),[,ponta]=trechoArma(sa,sa.g,sa.v);
    assert(len(sub(ponta,add(q.og,sc(q.d,WEAP[tipo].D.L))))<1e-8);
    assert(len(sub(sa.g,add(q.og,sc(q.d,apoioDireito(sa)))))<1e-8);
    if(ant){
     assert(len(sub(q.og,ant.og))<.024,'salto do cabo');
     assert(len(sub(q.hL,ant.hL))<.045,'salto da mão livre');
    }
    ant=q;
   }
   sa.st='arma';sa.peg=pegNova;
   const fim=espadaPose({sa});
   assert(len(sub(fim.og,ant.og))<1e-8&&len(sub(fim.hL,ant.hL))<1e-8);
  }
 }
 for(const girar of [M4.RX,M4.RY,M4.RZ]){
  let ant=M4.id();
  for(let i=1;i<=30;i++){
   const m=giroEntre(M4.id(),girar(Math.PI),i/30);
   for(const j of [0,4,8]){
    const v=m.slice(j,j+3);
    assert(Math.abs(len(v)-1)<1e-8);
    assert(len(sub(v,ant.slice(j,j+3)))<.106);
   }
   ant=m;
  }
 }
 for(const hz of [30,60,120]){
  const sa={tipo:'adaga',st:'guarda',peg:'baixo',v:[0,1,0],g:[0,1,0]};
  const m={sa,team:0,nb:[]};
  m.nb.push({team:1,st:'preparo',tgt:m,x:0,z:1});m.x=m.z=0;
  for(let i=0;i<hz;i++){
   if(i===Math.floor(hz/2))m.nb.length=0;
   const antiga=maoEsqAdaga(m);
   preparaMaoLivre(m,1/hz);
   assert(len(sub(maoEsqAdaga(m),antiga))<=3.2/hz+1e-9);
   if(i===Math.floor(hz/2)-1)assert(maoEsqAdaga(m)[1]>1.44);
  }
  assert(maoEsqAdaga(m)[1]<1.13);
 }
 const m=men[0],antes=bake(poseDe(m)).M;
 largar(m);
 const inicio=bake(poseDe(m)).M;
 for(const b of [5,7,12]){
  const pt=b===12?[0,1.38,0]:[0,-LB,0];
  assert(len(sub(M4.p(inicio[b],pt),M4.p(antes[b],pt)))<.01,'soltura '+b);
 }
 simT+=.8;
 const fim=armaNoChao(m);
 assert(Math.abs(fim.gb[1]-.05)<1e-6&&Math.abs(fim.db[1])<1e-6);
}
