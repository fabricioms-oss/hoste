const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 const pessoa={idx:3,x:0,z:0,yaw:0,down:true,feridas:[{b:0,pl:[0,0,0],ext:1}]};
 const ossos=[M4.T(0,0,0)];
 function depositar(x){
  pessoa.x=x;pessoa.sgExt=.001;pessoa.sgT=1/30;
  emiteSangue(pessoa,ossos,3);
 }
 depositar(0);depositar(0);
 assert.equal(pessoa.poca.vol,.01);
 drenaSangue();depositar(.1);
 assert.equal(pessoa.poca.vol,.01);
 assert.deepEqual(drenaSangue().map(e=>e[0]),['r']);
 for(const hz of [30,60,120]){
  const dt=1/hz;
  for(const team of [0,1]){
   const m={team,fd:0,yaw:0,qv:1};
   for(let i=0;i<hz*16;i++){
    m.tc=i*dt;
    const antes=m.fd;
    orientaArrasto(m,i<hz*2?1:0,0,dt);
    assert(Math.abs(m.fd-antes)<=.421*dt);
   }
   assert((team?1:-1)*Math.cos(m.fd)>.95);
  }
  const m={x:0,z:0,idx:1,feridas:[{ext:.01}],sangue:.1};
  const marcas=[];
  drenaSangue();
  for(let i=0;i<hz*100;i++){
   m.x+=.3*dt;
   sangraMorto(m,dt);
   depositaArrasto(m,[m.x,0,0],m.sgExt*capacidadeSangue(m),dt);
   m.sgExt=0;
   marcas.push(...drenaSangue());
  }
  assert(marcas.length>10);
  // contínuo só no começo e curto; depois, borrões separados e cada vez mais longe um do outro
  const r=marcas.filter(e=>e[0]==='r'),v=marcas.filter(e=>e[0]==='v');
  assert(r[0][5]>r.at(-1)[5]*2);
  assert(r.at(-1)[1]-r[0][1]<=ARR_MAX);
  for(let i=1;i<v.length;i++)assert(v[i][1]-v[i-1][1]>.4);
  assert(m.sangue>=0&&m.sangue<.05);
  m.sangue=.00001;m.feridas=[{ext:1}];sangraMorto(m,1);
  assert.equal(m.sangue,0);assert.equal(m.sgExt,.00001);
  sangraMorto(m,1);assert.equal(m.sgExt,.00001);
  console.log(hz,'contínuo',r.length,(r.at(-1)[1]-r[0][1]).toFixed(2)+' m','separados',v.length);
 }
}
