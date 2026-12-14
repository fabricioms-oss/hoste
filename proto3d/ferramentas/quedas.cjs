// node ferramentas/quedas.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 resetCaixa();
 for(const hz of [30,60,120]){
  const dt=1/hz;
  function cena(degrau,fadiga=false){
   const m=Object.assign(novo(0,0,0,0,0),{nbw:[],temp:1,diario:[],stam:fadiga?.18:1,fPerna:fadiga?.65:1,fBraco:fadiga?.8:1});
   for(let i=0;i<hz;i++){m.vz=1.95;m.z+=m.vz*dt;passoPes(m,dt)}
   m.equil=.18;tentarApoio(m,degrau);
   for(let i=0;i<hz&&m.recupera;i++){
    m.vz=Math.max(0,m.vz-5*dt);m.z+=m.vz*dt;passoPes(m,dt);
   }
   assert(!m.recupera);
   if(!m.down){assert(m.equil>.4);return 0}
   m.qT=1;m.qv=0;
   for(let i=0;i<hz*14&&m.down;i++){
    if(m.trans)m.trans.t+=dt;
    passoChao(m,dt);passoPes(m,dt);
    const M=bake(poseDe(m)).M;
    assert(M.every(a=>a.every(Number.isFinite)));
    if(!m.down)break;
    for(const b of [9,11,17,18])assert(M[b][13]>=.049,[hz,i,b,M[b][13]]);
    for(const b of [5,7])assert(M4.p(M[b],[0,-LB,0])[1]>=0,[hz,i,b,m.chao]);
   }
   assert(!m.down);return m.levDur;
  }
  assert.equal(cena(.12),0);
  const normal=cena(.5),fadiga=cena(.5,true);
  assert(normal>0&&fadiga>normal);
  console.log(hz,normal,fadiga);
 }
}
