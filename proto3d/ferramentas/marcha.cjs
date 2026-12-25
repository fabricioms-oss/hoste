// node ferramentas/marcha.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 resetCaixa();
 function medir(hz,v,guarda=false,estado={}){
  const m=Object.assign(novo(0,0,0,0,0),{idx:5,nbw:[],st:guarda?'guarda':'marcha',stam:1,fPerna:1,vz:v,vx:0,yaw:0},estado);
  let n=0,dist=0,repetidos=0,ant=-1,torax=0;
  for(let i=0;i<hz*10;i++){
   m.z+=v/hz;m.vz=v;
   if(guarda)m.tgt={x:0,z:m.z+2};
   estadoCorporal(m,1/hz);
   passoPes(m,1/hz);
   if(i<hz*2)continue;
   torax=Math.max(torax,Math.abs(m.ciclo.torax));
   m.pes.forEach((f,j)=>{
    if(!f.ar&&f.tc===0){n++;dist+=Math.abs(f.p[1]-m.pes[1-j].p[1]);if(ant===j)repetidos++;ant=j}
   });
  }
  return {hz,v,guarda,passos:n*7.5,cm:Math.round(100*dist/n),repetidos,torax:+torax.toFixed(2)}
 }
 for(const hz of [30,60,120]){
  const marcha=medir(hz,1.3),guarda=medir(hz,1.3,true),lento=medir(hz,.65);
  assert(marcha.cm>=60&&marcha.cm<=76&&marcha.passos>=95&&marcha.passos<=125);
  assert(guarda.cm<marcha.cm&&guarda.cm>=48&&guarda.torax<marcha.torax);
  assert(lento.passos<marcha.passos&&lento.cm>=35);
  for(const m of [marcha,guarda,lento])assert.equal(m.repetidos,0);
  const tenso=medir(hz,1.3,false,{fear:.8,disc:.1,experiencia:.1,stam:.4});
  assert(tenso.cm<marcha.cm);
  console.log(hz,'Hz, passo em cm, marcha / guarda / lento / tenso',marcha.cm,guarda.cm,lento.cm,tenso.cm);
 }
}
