// node ferramentas/respiracao.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 for(const hz of [30,60,120]){
  const m=novo(0,0,0,0,0),p=pose({});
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
