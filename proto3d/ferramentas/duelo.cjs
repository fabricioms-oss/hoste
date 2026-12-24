const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['../js/nomes','corpo','caixa','movimento','fichas','apoio-lab','duelo']
 .map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+teste.toString()+')(assert)')(assert);
function teste(assert){
 const pes=[];pes[17]=M4.T(-.1,.08,0);pes[18]=M4.T(.1,.08,0);
 assert.equal(foraDaBase(pes,[0,1,0]),0);
 assert(Math.abs(foraDaBase(pes,[.245,1,0])-.1)<1e-6);
 pes[17]=pes[18]=M4.T(0,.3,0);assert.equal(foraDaBase(pes,[0,1,0]),null);
 function executar(){
  const original=Math.random;
  dueloLab.iniciar();
  let pico=0,amostras=0,semApoio=0,fora=0,maiorFlexao=0;
  for(let i=0;i<360;i++){
   for(const {m,M,bruta} of dueloLab.avancar()){
    assert(M.every(a=>a.every(Number.isFinite)));
    if(!m.down&&[17,18].every(b=>M4.p(M[b],[0,-.084,-.06])[1]>.02&&M4.p(M[b],[0,-.081,.19])[1]>.02))semApoio++;
    const margem=foraDaBase(M,centro(M));
    if(!m.down&&margem>.005)fora++;
    for(const b of [4,6,8,10]){
     const ang=Math.acos(clampR(dot(M[b].slice(4,7),M[b+1].slice(4,7)),-1,1));
     assert(Number.isFinite(ang));maiorFlexao=Math.max(maiorFlexao,ang*180/Math.PI);
    }
    if(!bruta)continue;
    for(const pose of [bruta,M])for(const b of [5,7]){
     const [x,y,z]=M4.p(M4.inv(pose[12]),M4.p(pose[b],[0,-LB,0]));
     pico=Math.max(pico,Math.hypot(x,y-clampR(y,-.1,1.52),z));amostras++;
    }
   }
  }
  assert.equal(Math.random,original);
  return {golpes:stats.golpes,contatos:stats.acertos,pico,amostras,semApoio,fora,maiorFlexao};
 }
 const a=executar();console.log(a);assert.deepEqual(executar(),a);
 assert(a.golpes&&a.contatos&&a.amostras);assert(a.pico<.001);assert.equal(a.semApoio,0);
}
