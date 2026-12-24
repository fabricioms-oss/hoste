// Mão na ferida: distância entre a mão desenhada, a pele que ela procura e a ferida, numa batalha de 45 s.
// Uso: node ferramentas/dor.cjs [semente=1]
const fs=require('node:fs'),R=require('node:path').join(__dirname,'..'),SD=+(process.argv[2]||1);
const src=fs.readFileSync(R+'/../js/nomes.js','utf8')+'\n'+['corpo','caixa','movimento','fichas'].map(n=>fs.readFileSync(R+'/'+n+'.js','utf8')).join('\n');
Function('SD',src+'\n('+t.toString()+')(SD)')(SD);
function t(SD){let seed=SD*7919;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 Object.assign(P,{porFileira:22,fileiras:5,colT:[22,22],filT:[5,5],espaco:.75,forca:450,massa:1,coragem:0,pressao:1,arm:['nenhuma','nenhuma'],arcos:false,disc:[.65,.65],empurra:1,lama:.25,flechas:0,arqueiros:0,espacoPessoal:true,composicao:[[0,0,100,0],[0,100,0,0]]});
 resetCaixa();prepararFichas();const A={},F={},C={fer:0,seg:0};let ms=0,n=0,salto=0,nq=0;const ant=new Map();
 for(let i=0;i<1350;i++){const t0=performance.now();passoCaixa(1/30);for(const m of men)respirar(m,1/30);atualizarFeridas();ms+=performance.now()-t0;n++;
  for(const m of men){if(m.chao==='morto'||!(m.maosDor&&m.maosDor.length)&&!m.aperta){ant.delete(m);continue}
   const p=poseRespirada(m,poseDe(m)),r=bake(p),V=poseVisual(m,p,{mdl:r.mdl.slice()},simT);
   const L=m.maosDor||[];
   for(const t of L){const h=M4.p(V[t.lado<0?5:7],[0,-LB,0]),k0=(m.down?'chao ':'pe ')+t.dor.reg;
    const a=ant.get(m);if(a&&a[t.lado]){nq++;if(len(sub(h,a[t.lado]))>.25)salto++}ant.set(m,{...a,[t.lado]:h});
    if(i%6||t.u<.99)continue;(A[k0]??=[]).push(len(sub(h,M4.p(V[t.dor.b],t.dor.p))));(F[k0]??=[]).push(len(sub(h,M4.p(V[t.b],add(t.p,sc(t.n,.035))))))}}
  if(i%15==0)for(const m of men)if(!m.down&&m.ff&&Object.values(m.ff).some(x=>x>.1)){C.fer++;if(m.aperta||m.maosDor&&m.maosDor.length)C.seg++}}
 const vivos=[0,1].map(t=>men.filter(m=>m.team===t&&!m.down).length),q=(a,u)=>(a[a.length*u|0]*100).toFixed(1);
 console.log('de pé',vivos,'mortos',stats.mortos,'golpes',stats.golpes1,'hesitou',stats.hesitou,'ms',(ms/n).toFixed(1),'feridos de pé segurando',(100*C.seg/C.fer).toFixed(0)+'%','saltos',salto+'/'+nq);
 for(const k in A){const a=A[k].sort((x,y)=>x-y),f=(F[k]||[]).sort((x,y)=>x-y);console.log(k.padEnd(12),a.length,'mão-ferida p50/p90',q(a,.5),q(a,.9),'<=9cm',(100*a.filter(x=>x<=.09).length/a.length).toFixed(0)+'%',f.length?'mão-pele(alvo) p50/p90 '+q(f,.5)+' '+q(f,.9):'')}}
