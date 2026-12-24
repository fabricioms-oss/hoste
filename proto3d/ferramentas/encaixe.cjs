const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+teste.toString()+')(assert)')(assert);
function teste(assert){
 let erroFisico=0,erro=0;
 for(const clip of [CLIPS.side,CLIPS.over,CLIPS.rise]){
  const m={};let anterior;
  for(let i=0;i<=120;i++){
   const p=sample(clip,i/120),r=bake(p),original=r.M[12].slice();
   const eixo=original.slice(4,7);
   if(anterior)assert.ok(dot(eixo,anterior)>Math.cos(Math.PI/12),"Giro da haste acima de 15 graus por quadro");
   anterior=eixo;
   for(const b of [5,7]){
    const [x,y,z]=M4.p(M4.inv(original),M4.p(r.M[b],[0,-LB,0]));
    erroFisico=Math.max(erroFisico,Math.hypot(x,z));
    assert.ok(y>=-.101&&y<=1.521);
   }
   const M=poseVisual(m,p,r,i/60),inv=M4.inv(M[12]);
   assert.deepEqual(r.M[12],original);
   for(const b of [5,7]){
    const [x,y,z]=M4.p(inv,M4.p(M[b],[0,-LB,0]));
    erro=Math.max(erro,Math.hypot(x,z));
   }
  }
 }
 console.log('Desvio máximo visual (cm)',erro*100);
 console.log("Desvio máximo físico (cm)",erroFisico*100);
 assert.ok(erroFisico<1e-5);
 assert.ok(erro<1e-5);
}
