const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['corpo','apoio-lab'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+teste.toString()+')(assert)')(assert);
function teste(assert){
 const {M}=bake(poseInspecao());
 const ponto=(i,y=0,z=0)=>M4.p(M[i],[0,y,z]);
 const perto=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
 const altura=ponto(3,.33)[1];
 for(const b of [4,6]){
  const pe=b===4?17:18;
  perto(len(sub(ponto(b),ponto(b+1))),LA);
  perto(len(sub(ponto(b+4),ponto(b+5))),LC);
  perto(len(sub(ponto(b+5),ponto(pe))),LS);
  perto(ponto(pe,-.084,-.06)[1],0);
  assert(ponto(pe,-.081,.19)[1]>=0);
  const joelho=ponto(b+5)[1]/altura,ombro=ponto(b)[1]/altura;
  assert(joelho>.25&&joelho<.30&&ombro>.72&&ombro<.80);
 }
 for(const b of [4,8,9,17]){
  const outro=b===17?18:b+2;
  perto(ponto(b)[0],-ponto(outro)[0]);perto(ponto(b)[1],ponto(outro)[1]);
 }
 perto(ponto(12,-.165)[1],0);
 perto(len(sub(ponto(5,-LB),ponto(12,1.015))),0);
 console.log('Inspeção em metros', {altura,ombro:ponto(4)[1],joelho:ponto(9)[1]});
}
