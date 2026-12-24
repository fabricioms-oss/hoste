// node ferramentas/respiracao.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 for(const hz of [30,60,120]){
  const m=novo(0,0,0,0,0),p=pose({});
  const corredor=novo(0,0,0,0,0),rasteja=novo(0,0,0,0,0);
  corredor.vz=3;rasteja.down=true;rasteja.chao='arrasta';
  for(let i=0;i<20*hz;i++){respirar(corredor,1/hz);respirar(rasteja,1/hz)}
  const carga=corredor.fadiga.pernas;
  assert(carga>.5&&carga>corredor.fadiga.bracos);
  assert(rasteja.fadiga.bracos>rasteja.fadiga.pernas);
  assert(poseRespirada(corredor,p).py<p.py);
  corredor.vz=0;
  for(let i=0;i<30*hz;i++)respirar(corredor,1/hz);
  assert(corredor.fadiga.pernas<carga*.5);
  m.stam=.05;
  for(let i=0;i<4*hz;i++)respirar(m,1/hz);
  const q=poseRespirada(m,p),M=bake(q).M;
  assert(q.tp>.05&&p.tp===0&&M.every(a=>a.every(Number.isFinite)));
  m.down=true;assert.equal(poseRespirada(m,p),p);
  m.down=false;m.stam=1;
  for(let i=0;i<15*hz;i++)respirar(m,1/hz);
  assert(m.respiracao.esforco<.01);
 }
 console.log('Respiração e descanso verificados');
}
