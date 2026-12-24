const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+teste.toString()+')(assert)')(assert);
function teste(assert){
 const m=novo(0,0,0,0,0),o=novo(1,0,1.6,Math.PI,0);
 m.tgt=o;m.nb=[o];m.alc=1.6;m.idx=0;
 assert.equal(regulaEspaco(m,0,1)[1],0);
 o.z=1;assert(regulaEspaco(m,0,1)[1]<0);
 m.nb.push(novo(0,0,-.8,0,1));
 const [x,z]=regulaEspaco(m,0,1);assert(Math.abs(x)>.1&&Math.abs(z)<.001);
 m.nb=[o];o.flee=true;o.z=2.1;assert(regulaEspaco(m,0,0)[1]>0);
 // A fila freia sem transmitir marcha à ré, mesmo com um aliado recuando.
 const aliado=novo(0,0,.85,0,1);
 aliado.vz=-.5;
 o.flee=false;o.z=4;m.nbw=[aliado];m.nb=[aliado,o];
 assert.equal(folgaColetiva(m,0,0)[1],0);
 assert(folgaColetiva(m,0,.4)[1]>=0);
 assert.deepEqual(folgaColetiva(m,.3,-.5),[.3,0]);
 m.nbw=[o];o.z=1;
 assert(folgaColetiva(m,0,0)[1]<0);
 o.z=2.15;
 assert.equal(folgaColetiva(m,0,-.5)[1],0);
 m.flee=true;assert.equal(folgaColetiva(m,0,-.5)[1],-.5);
 m.flee=false;
 ALT.set(hk(0,.36),.26);
 assert(Math.abs(evitaPilha(m,0,1)[0])>.1);
 for(const lado of [-1,1])ALT.set(hk(.8*.36*lado,.6*.36),.26);
 assert.deepEqual(evitaPilha(m,0,1),[0,0]);ALT.clear();
 for(let seed0 of [42,777,1415]){
  let seed=seed0;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  Object.assign(P,{porFileira:5,fileiras:2,espacoPessoal:true});
  resetCaixa();let perto=0,total=0,ativos=0;
  for(let i=0;i<300;i++){
   passoCaixa(1/30);
   for(const m of men){
    if(m.down||m.flee||!m.tgt||m.tgt.down)continue;
    const d=hyp(m.tgt.x-m.x,m.tgt.z-m.z);
    if(d>2.5)continue;
    total++;if(d<1)perto++;if(m.st==='golpe')ativos++;
   }
  }
  console.log({seed0,perto,total,ativos,recuos:stats.recuos,lado:stats.saiLado});
  assert(total>0&&ativos>0);
 }
}
