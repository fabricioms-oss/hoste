const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+teste.toString()+')(assert)')(assert);
function teste(assert){
 for(const hz of [30,60,120]){
  P.apoios=true;resetCaixa();
  const m=novo(0,0,0,0,1),c=novo(0,0,.4,0,0);
  Object.assign(c,{down:true,fall:1,fd:Math.PI/2,tq:1});
  men=[m,c];m.nbw=[];
  montaPilhas(1/hz);passoPes(m,1/hz);
  const M=bake(poseBase(m)).M;
  assert.ok(Math.abs(M[17][13]-.07)<.001);
  assert.ok(Math.abs(M[18][13]-.07-ESP)<.001);
  assert.ok(dot(M[10].slice(4,7),M[11].slice(4,7))<dot(M[8].slice(4,7),M[9].slice(4,7)));
  // A raiz elevada não deve somar a mesma altura novamente ao pé.
  m.hPe=.12;
  const elevado=bake(poseBase(m)).M;
  assert.ok(Math.abs(elevado[18][13]-.07-ESP)<.001);
  m.hPe=0;
  const f=m.pes[1];m.vz=2;f.ar=true;f.t=.15;f.dur=.3;f.saida=0;
  apoioPes(m,1/hz);f.ar=false;apoioPes(m,1/hz);
  const eq=m.equil;assert.ok(eq<1);apoioPes(m,1/hz);assert.equal(m.equil,eq);
  const outro={...c,tq:2};men.push(outro);montaPilhas(1/hz);
  assert.ok(outro.hBase>=ESP);
  m.frente=novo(0,0,.9,0,0);m.frente.st='golpe';
  for(let i=0;i<hz;i++)respirar(m,1/hz);
  const p=poseDePe(m),q=poseRespirada(m,p);
  assert.ok(q.gb[1]>p.gb[1]+.14);
  m.frente.down=true;
  for(let i=0;i<hz;i++)respirar(m,1/hz);
  assert.ok(m.respiracao.fila<.01);
 }
 console.log('Apoios assimétricos, carga, empilhamento e reação da fila verificados');
}
