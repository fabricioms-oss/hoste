// node ferramentas/locomocao.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 resetCaixa();
 const contato={};
 assert.equal(segDist6(0,0,0,4,0,0,1,1,0,1,1,0,contato),1);
 assert.equal(contato.u,.25);
 assert.equal(segDist([1,0,0],[1,0,0],[0,0,0],[2,0,0]),0);
 assert.equal(segDist([0,0,0],[0,0,0],[0,0,3],[0,0,3]),3);
 for(const hz of [30,60,120])for(const alto of [false,true]){
  const m=Object.assign(novo(0,0,0,0,0),{nbw:[],nb:[],vz:1.4,equil:.25,stam:.7,fPerna:.7});
  iniciaPes(m);
  assert(tentarApoio(m,alto?.65:.04));
  assert(!tentarApoio(m,.1));
  for(let i=0;i<hz&&m.recupera;i++)passoPes(m,1/hz);
  assert(!m.recupera);
  assert.equal(!!m.down,alto);
  if(alto)assert.equal(m.velQueda,1.4);
  else assert(m.equil>.4);
 }
}
