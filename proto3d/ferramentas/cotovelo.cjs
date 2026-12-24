const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+teste.toString()+')(assert)')(assert);
function teste(assert){
 for(const lado of [-1,1])for(const ty of [-.5,0,.5]){
  const b=lado<0?4:6;
  const p=pose({ty,g:[lado*.12,.04,.26],d:[-lado*.8,-.3,.3],troca:lado>0?1:0});
  const r=bake(p),M=poseVisual({},p,r,0),inv=M4.inv(M[13]);
  const S=M[b].slice(12,15),E=M[b+1].slice(12,15);
  const H=M4.p(M[b+1],[0,-LB,0]);
  const [x,y]=M4.p(inv,E);
  assert.ok(lado*x>.22&&lado*x<.35&&y<0,JSON.stringify({lado,ty,x,y}));
  assert.ok(Math.abs(len(sub(S,E))-LA)<1e-6);
  assert.ok(Math.abs(len(sub(E,H))-LB)<1e-6);
  assert.ok(len(sub(H,M4.p(r.M[b+1],[0,-LB,0])))<1e-6);
 }
 console.log('Dobra baixa nos dois lados em três rotações do tronco');
}
