// node ferramentas/ordem.cjs [caso 0-7] — grupo mandado de A a B: chega, passa pelos próprios amigos, luta com quem está no caminho, recua do contato
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert','so',src+'\n('+test.toString()+')(assert,so)')(assert,process.argv[2]);
function test(assert,so){
 let nCaso=0;const vez=()=>so==null||+so===nCaso++;
 const semente=k=>{let s=k;Math.random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}};
 const monta=(k,dist)=>{semente(k);Object.assign(P,{distancia:dist,composicao:[[0,0,100,0],[0,100,0,0]],colT:[22,22],filT:[5,5],espaco:.75,forca:450,massa:1,coragem:0,pressao:1,empurra:1,disc:[.65,.65],lama:.25,arm:['nenhuma','nenhuma'],espacoPessoal:true});resetCaixa()};
 const anda=s=>{for(let i=0;i<s*30;i++)passoCaixa(1/30)};
 const cen=a=>{a=a.filter(m=>!m.down&&!m.flee);return[a.reduce((s,m)=>s+m.x,0)/a.length,a.reduce((s,m)=>s+m.z,0)/a.length,a.length]};
 const linha=(nome,g,x,z)=>{const c=cen(g),U=g[0].uni,d=Math.hypot(c[0]-x,c[1]-z);
  console.log(nome.padEnd(30),'a',d.toFixed(2),'m do destino · de pé',c[2]+'/'+g.length,'· soltos',g.filter(m=>m.solto&&!m.down).length,'· chegou',U.chegou,U.ordem,'· t',simT.toFixed(0),'s · colunas',U.nc,'x',U.nr);assert(men.every(m=>Number.isFinite(m.x+m.z+m.yaw)));return d};
 const ids=f=>men.map((m,i)=>f(m)?i:-1).filter(i=>i>=0);
 const caso=(nome,dist,f,x,z,s,antes=0)=>{monta(5,dist);anda(antes);const q=ids(f),g=q.map(i=>men[i]);assert(ordenar(q,x,z));const outro=1-g[0].team,vivos=()=>men.filter(m=>m.team===outro&&!m.down).length,v=vivos();anda(s);const d=linha(nome,g,x,z);console.log('   inimigos de pé',v,'→',vivos());return{d,g,v,w:vivos()}};
 P.marcha=.0001;   // os outros ficam parados: só o grupo anda
 if(vez())assert(caso('para a frente, 12 m',60,m=>m.team===0,0,-18,25).d<.8);
 if(vez())assert(caso('meia ala para o lado, 15 m',60,m=>m.team===0&&m.col<8,-20,-31,35).d<.8);
 if(vez())assert(caso('meia-volta, 12 m',60,m=>m.team===0&&m.col<8,-6,-43,30).d<.8);
 if(vez())assert(caso('passo curto para trás, 3 m',60,m=>m.team===0,0,-34.5,15).d<.8);
 if(vez())assert(caso('atravessa os amigos, 10 m',60,m=>m.team===0&&m.rank>2,0,-20,40).d<1.5);
 if(vez()){const r=caso('inimigo no caminho',14,m=>m.team===0,0,20,60);assert(r.w<r.v,'não lutou')}
 if(vez()){const r=caso('flanco do inimigo',14,m=>m.team===1&&m.col<8,-4,-8,40);assert(r.w<r.v,'não lutou')}
 P.marcha=.8;
 if(vez())caso('recua do contato, 12 m',6,m=>m.team===0,0,-16,20,8);
}
