const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 const pessoa=(x,massa)=>Object.assign(novo(0,x,0,0,0),{massa,arm:'nenhuma',larga:true,press:0});
 for(const x of [0,.4]){
  const a=pessoa(0,1),b=pessoa(x,1.4);
  const ma=cargaCorporal(a).total,mb=cargaCorporal(b).total;
  separarContato(a,b);
  assert(Math.abs(b.x-a.x-2*BODY_R)<1e-8);
  assert(Math.abs(ma*a.x+mb*b.x-mb*x)<1e-8);
  assert(Math.abs(a.x)>Math.abs(b.x-x));
 }
 const m=pessoa(0,1);
 assert.equal(cargaCorporal(m).objeto,0);
 m.larga=false;m.g=[0,1,.1];
 const perto=cargaCorporal(m).inercia;
 m.g[2]=.6;assert(cargaCorporal(m).inercia>perto);
 const resposta=m.respostaMuscular;
 m.fadiga={pernas:1,bracos:1};m.stam=.2;
 cargaCorporal(m);assert(m.respostaMuscular<resposta);
 function trajeto(hz){
  m.lean=m.vl=0;
  for(let i=0;i<hz/5;i++)mola(m,'lean','vl',.5,140,1/hz);
  return m.lean;
 }
 assert(Math.abs(trajeto(30)-trajeto(120))<1e-8);
 for(const p of [pose({rk:4,lk:-2}),pose({fR:[-.1,.88,.01],fL:[.1,.88,.01]})]){
  const M=bake(p).M;
  for(const i of [8,10]){
   const ang=Math.acos(clampR(dot(M[i].slice(4,7),M[i+1].slice(4,7)),-1,1));
   assert(ang<=ROM.kneeMax+1e-6);
  }
 }
 console.log('Contatos, inércia, fadiga, resposta temporal e joelhos OK');
}
