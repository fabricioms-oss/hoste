// node ferramentas/autocolisao.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 let seed=Number(process.argv[2]||1415);
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 Object.assign(P,{porFileira:10,fileiras:5,espacoPessoal:process.argv.includes("--distancia")});
 resetCaixa();sel=null;
 const hits=[0,0,0,0],espada=[0,0,0,0];   // espada nas duas mãos: a guarda baixa cruza o braço de trás rente ao peito (raspa ~1 cm, já era assim)
 let saltos=0,total=0;
 for(let i=0;i<360;i++){
  passoCaixa(1/30);
  for(const m of men){
   if(m.idx%50>=10)continue;
   const p=poseDe(m),r=bake(p),M=poseVisual(m,p,r,simT);
   const volumes=[[13,.13,.19,.145,.155],[2,.11,.16,.12,.14],[1,0,.17,.105,.14],[3,.13,.12,.135,.125]];
   const antes=m.cotoveloTeste||[];
   for(const b of [4,6]){
    total++;
    assert(len(m.visual.cervical)<=.200001);
    const E=M[b+1].slice(12,15),S=M[b].slice(12,15),H=M4.p(M[b+1],[0,-LB,0]);
    assert(Math.abs(len(sub(S,E))-LA)<1e-5&&Math.abs(len(sub(E,H))-LB)<1e-5);
    if(respostaLocal(m,p,simT)===p)assert(len(sub(H,M4.p(r.M[b+1],[0,-LB,0])))<1e-5);
    if(antes[b]&&len(sub(E,antes[b]))>.2)saltos++;
    antes[b]=E;
    volumes.forEach(([osso,h,rx,ry,rz],k)=>{
     const inv=M4.inv(M[osso]);
     for(let j=2;j<=20;j++){
      const [x,y,z]=M4.p(inv,M4.p(M[b+(j>10?1:0)],[0,-LA*(j>10?j-10:j)/10,0]));
      if((x/rx)**2+((y-h)/ry)**2+(z/rz)**2<1){(m.sa?.tipo==='espada'?espada:hits)[k]++;break}
     }
    });
   }
   m.cotoveloTeste=antes;
  }
 }
 assert.equal(total,14400);
 const resultado={total,hits,espada,saltos};
 console.log(process.argv.includes('--json')?JSON.stringify(resultado):resultado);
 if(!process.argv[2]){
  assert(hits[0]<=10&&hits[1]<=2&&hits[2]===0&&hits[3]<=20);
  assert(espada[0]<=70&&espada[1]<=80&&espada[2]<=12&&espada[3]===0);
  assert(saltos<=44);
 }
}
