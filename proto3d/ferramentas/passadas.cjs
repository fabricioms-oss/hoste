// node ferramentas/locomocao.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 resetCaixa();
 for(const hz of [30,60,120])for(const v of [1.25,2.8]){
  const m=Object.assign(novo(0,0,0,0,0),{nbw:[]});
  let soma=0,n=0,max=0;
  const ant=[];
  for(let i=0;i<hz*6;i++){
   m.yaw=1.2*Math.sin(i/hz*1.4);
   m.vx=v*Math.sin(m.yaw);m.vz=v*Math.cos(m.yaw);
   m.x+=m.vx/hz;m.z+=m.vz/hz;
   passoPes(m,1/hz);
   const M=bake(poseDe(m)).M;
   m.pes.forEach((f,j)=>{
    if(f.ar){ant[j]=null;return}
    const p=toW(m,M4.p(M[9+2*j],[0,-LS,0]));
    if(ant[j]){
     const d=Math.hypot(p[0]-ant[j][0],p[2]-ant[j][2]);
     soma+=d;n++;max=Math.max(max,d);
    }
    ant[j]=p;
   });
  }
  assert(n>hz*3&&max<.001,"Apoio instável na curva");
  console.log({hz,v,n,media:soma/n,max});
 }
}
