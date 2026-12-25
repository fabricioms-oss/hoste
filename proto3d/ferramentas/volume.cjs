// node ferramentas/locomocao.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 resetCaixa();
 for(const hz of [30,60,120])for(const massa of [.8,1,1.2]){
  const m=Object.assign(novo(0,0,0,0,0),{massa,ultHit:{dx:1,dz:0}});
  const litros=capacidadeSangue(m);
  assert.equal(litros,5*massa);
  GOTAS.length=0;
  respinga(m,{p:[0,1,0]},'corte',.01,true);
  const jato=GOTAS.reduce((s,g)=>s+g.l,0);
  assert(jato>0&&Math.abs((1-m.sangue)*litros-jato)<1e-10);
  m.feridas=[{reg:'tronco',ext:.06,int:0,tc:900,art:true}];
  for(let i=0;i<hz*12;i++)sangrarF(m,1/hz);
  const pano=m.embebe.reduce((a,b)=>a+b,0);
  assert(Math.abs((1-m.sangue-m.sgExt-pano)*litros-jato)<1e-9);
  assert(m.sangue<.6&&m.fPerna<1);
  m.chao='morto';
  for(let i=0;i<hz*120;i++)sangrarF(m,1/hz);
  assert(m.sangue>=0&&Math.abs((1-m.sangue-m.sgExt-pano)*litros-jato)<1e-9);
  curar(m);assert.equal(m.sangue,1);assert.equal(m.sgExt,0);
  m.feridas=[{reg:'tronco',ext:0,int:.01,tc:100}];
  sangrarF(m,1);
  assert(m.reservaBoca>0&&m.reservaBoca<=(1-m.sangue)*litros&&m.sgExt===0);
  m.sangue=.000001;GOTAS.length=0;
  respinga(m,{p:[0,1,0]},'corte',.01,true);
  assert(GOTAS.reduce((s,g)=>s+g.l,0)<=litros*.000001+1e-12);
 }
 for(const sangue of [.59,.49]){
  resetCaixa();
  const m=men[0];m.sangue=sangue;
  passoCaixa(1/30);
  assert(m.down);assert.equal(m.depois,sangue<.5?'morto':'ko');
 }
}
