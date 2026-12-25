// node ferramentas/locomocao.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 resetCaixa();
 const p=poseNova();
 for(const reg of ['cabeca','bD','bE','pD','pE','tronco']){
  const m={ultHit:{reg,t:0,E:100,yaw:0,dx:.5,dz:1}};
  assert.equal(respostaLocal(m,p,0),p);
  const q=respostaLocal(m,p,.055);
  assert.notEqual(q,p);
  if(reg==='cabeca')assert(q.np>p.np);
  if(reg[0]==='b')assert.equal(q.ladoOmbro,reg==='bD'?-1:1);
  if(reg[0]==='p')assert(q.py<p.py);
  if(reg==='tronco')assert(q.tp>p.tp);
  for(let i=1;i<=30;i++)assert(bake(respostaLocal(m,p,i/60)).M.flat().every(Number.isFinite));
  assert.equal(respostaLocal(m,p,.49),p);
 }
}
