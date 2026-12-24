// node ferramentas/movimento.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 let seed=32;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b);
 for(const y of [0,.01,.23,1]){
  const [E,H]=ik2([0,0,0],[0,-y,0],[0,-1,0],LA,LB,.17);
  close(len(E),LA);close(len(sub(E,H)),LB);close(len(H),clampR(y,.17,LA+LB-.001));
 }
 const p=pose({}),r=bake(p),m={};
 for(const reg of ['cabeca','tronco','bD','bE','pD','pE']){
  m.ultHit={t:0,reg,E:100,yaw:0,dx:0,dz:-1};
  const q=respostaLocal(m,p,.055);
  assert.notDeepEqual(q,p);assert.equal(respostaLocal(m,p,.49),p);
  assert(bake(q).mdl.flat().every(Number.isFinite));
 }
 // Uma inversão abrupta de orientação não deve girar o punho em um quadro.
 const bones=r.mdl.map(v=>v.slice()),prior=estabilizaBraco(bones,4,null,0);
 for(const k of [0,1,2,8,9,10])bones[5][k]*=-1;
 const next=estabilizaBraco(bones,4,prior,1/30);
 assert(dot(next.z,prior.z)>=Math.cos(7/30)-1e-6);
 resetCaixa();
 let count=0,steps=0;
 for(let i=0;i<180;i++){
  passoCaixa(1/30);
  for(const o of men.slice(0,8)){
   const p=poseDe(o),r=bake(p),original=r.M.map(v=>v.slice()),V=poseVisual(o,p,r,simT);
   assert.deepEqual(r.M,original);assert(V.flat().every(Number.isFinite));
   for(const b of [4,6]){
    const hand=M=>M4.p(M[b+1],[0,-LB,0]);
    if(respostaLocal(o,p,simT)===p)close(len(sub(hand(V),hand(r.M))),0);
    close(len(sub(V[b].slice(12,15),V[b+1].slice(12,15))),LA);
   }
   for(const f of o.pes||[]){assert(f.h+1e-6>=alturaApoio(f.fp));if(f.ar)steps++}
   count++;
  }
 }
 assert(steps>0);console.log(count,'poses,',steps,'amostras em balanço');
}
