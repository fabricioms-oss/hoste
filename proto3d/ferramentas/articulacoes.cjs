// node ferramentas/articulacoes.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
resetCaixa();
let bad=0,jumps=0,worst=0;
for(const down of [true,false])for(const side of [-1,1])for(const h of [-.22,.03,.2,.38]){
 const m={down};let prev;
 for(let i=0;i<=180;i++){
  const t=i*Math.PI/90,hand=[side*(.2+.32*Math.cos(t)),h,.10+.28*Math.sin(t)];
  const p=pose({hR:side<0?hand:[-.3,-.2,.1],hL:side>0?hand:[.3,-.2,.1]});
  const M=poseVisual(m,p,bake(p),i/60),b=side<0?4:6,inv=M4.inv(M[13]);
  for(let j=0;j<=10;j++){
    const [x,y,z]=M4.p(inv,M4.p(M[b+1],[0,-LB*j/10,0]));
    if(y>-.29&&y<.24&&(x/.19)**2+(z/.14)**2<1){bad++;break}
  }
  const A=M[b];if(prev){const a=Math.acos(clampR((A.reduce((s,v,k)=>s+(k<12?v*prev[k]:0),0)-1)/2,-1,1))*180/Math.PI;if(a>40)jumps++;worst=Math.max(worst,a)}prev=A;
 }
}
console.log({bad,jumps,worst})
assert.equal(bad,0);assert.equal(jumps,0);assert(worst<25);
}
