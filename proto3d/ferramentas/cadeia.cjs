const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['../js/nomes','corpo','caixa','movimento','fichas','duelo']
 .map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+teste.toString()+')(assert)')(assert);
function teste(assert){
 const rad=180/Math.PI;
 function conferir(nome,n,obter){
  let ant=[],max=0,pico={},inversoes=0;
  for(let i=0;i<n;i++)for(const [id,M] of obter(i).entries()){
   const atual=[];
   for(const b of [4,6]){
    const c=b===4?15:16;
    for(const [filho,pai] of [[c,13],[b,c],[b+1,b]]){
     const rel=M4.mul(M4.inv(M[pai]),M[filho]);atual[filho]=rel;
     const prev=ant[id]?.[filho];if(!prev)continue;
     let tr=0;for(let j=0;j<12;j++)if(j%4!==3)tr+=prev[j]*rel[j];
     const giro=rad*Math.acos(clampR((tr-1)/2,-1,1));
     assert(Number.isFinite(giro));
     if(giro>max){max=giro;pico={id,quadro:i,lado:b===4?'D':'E',osso:filho}}
     if(giro>120)inversoes++;
    }
    const flex=rad*Math.acos(clampR(dot(M[b].slice(4,7),M[b+1].slice(4,7)),-1,1));
    assert(flex<=147);
   }
   ant[id]=atual;
  }
  console.log(nome,Math.round(max),pico,inversoes);
  assert.equal(inversoes,0,JSON.stringify(pico));
 }
 for(const nome of ['over','side','rise']){
  const m={};
  conferir(nome,121,i=>{const p=sample(CLIPS[nome],i/120);return [poseVisual(m,p,bake(p),i/60)]});
 }
 dueloLab.iniciar();conferir('duelo',360,()=>dueloLab.avancar().map(q=>q.M));
}
