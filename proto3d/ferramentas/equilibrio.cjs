// node ferramentas/equilibrio.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 resetCaixa();
 for(const hz of [30,60,120]){
  function trajeto(lado){
   const m=Object.assign(novo(0,0,0,0,0),{nbw:[]});
   let inclina=0,freia=0,amostras=0,repouso=0;
   for(let i=0;i<5*hz;i++){
    const t=i/hz,v=2.5*clampR((3.4-t)/.5,0,1);
    m.yaw=lado*clampR(t-1,0,1)*1.4;
    m.vx=v*Math.sin(m.yaw);m.vz=v*Math.cos(m.yaw);
    m.x+=m.vx/hz;m.z+=m.vz/hz;
    passoPes(m,1/hz);
    const p=poseDe(m),M=bake(p).M;
    assert(M.every(a=>a.every(Number.isFinite)));
    if(t>=1.4&&t<2){inclina+=M[13][4];amostras++}
    if(t>=3.15&&t<3.4)freia=Math.min(freia,p.tp);
    if(t>=4.8)repouso=Math.max(repouso,Math.abs(p.tr),Math.abs(p.tp));
   }
   return {curva:inclina/amostras,freia,repouso};
  }
  const d=trajeto(1),e=trajeto(-1);
  assert(d.curva>.07&&e.curva<-.07);
  assert(Math.abs(d.curva+e.curva)<.02);
  for(const r of [d,e]){
   assert(r.freia<-.07&&r.freia>-.2);
   assert(r.repouso<.001);
  }
  console.log(hz,'Hz',d,e);
 }
}
