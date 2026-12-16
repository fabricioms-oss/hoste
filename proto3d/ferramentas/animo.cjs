const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 for(const hz of [30,60,120]){
  function modelo(treino){
   return Object.assign(novo(0,0,0,0,0),{experiencia:treino,disc:treino,agr:1,temp:1,idx:2,fear:.9});
  }
  const novato=modelo(0),veterano=modelo(1),p=pose({});
  for(const m of [novato,veterano]){
   for(let i=0;i<hz;i++)respirar(m,1/hz);
   const q=poseRespirada(m,p);
   assert(q.py<p.py&&q.ombrosResp>0);
   assert(bake(q).M.every(mat=>mat.every(Number.isFinite)));
   assert.equal(m.fear,.9);
  }
  assert(poseRespirada(novato,p).py<poseRespirada(veterano,p).py);
  novato.encurr=true;
  for(let i=0;i<hz;i++)respirar(novato,1/hz);
  assert(novato.animo.furia>.9);
  novato.posBatalha=true;
  respirar(novato,1/hz);assert(novato.animo.raiva>.8);
  for(let i=0;i<15*hz;i++)respirar(novato,1/hz);
  assert(novato.animo.raiva<.01&&novato.animo.medo<.01);
  novato.down=true;assert.equal(poseRespirada(novato,p),p);
 }
 console.log('Postura, controle, fúria e recuperação OK');
}
