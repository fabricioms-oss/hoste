// node ferramentas/manobras.cjs [semente=1] [segundos=30]
// Passo lateral, defesa com a própria arma (espada e adaga), flanco e olhadas para o lado.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const DIR=process.env.DIR||path.join(__dirname,'..'),src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(DIR,n+'.js'),'utf8')).join('\n');
Function('assert','S','T',src+'\n('+test.toString()+')(assert,S,T)')(assert,+process.argv[2]||1,+process.argv[3]||30);
function test(assert,S,T){
 const cena=(seed,extra={})=>{seed*=7919;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  Object.assign(P,{colT:[14,14],filT:[4,4],espaco:.75,forca:450,massa:1,coragem:0,empurra:1,pressao:1,disc:[.65,.65],lama:.25,arm:['nenhuma','nenhuma'],espacoPessoal:true,trecho:0,composicao:process.env.COMP?JSON.parse(process.env.COMP):[[0,0,100,0,0],[0,100,0,0,0]]},extra);resetCaixa();sel=null};
 cena(S);let n=0,lado=0,luta=0,vira=0,maxV=0,flanco=0,costas=0,g=0;const ap=[0,0];
 for(let i=0;i<T*30;i++){passoCaixa(1/30);for(const m of men){respirar(m,1/30);if(m.down||m.flee)continue;n++;
   assert(Math.abs(m.viraCab)<=1.2501);if(Math.abs(m.viraCab)>.35)vira++;maxV=Math.max(maxV,Math.abs(m.viraCab));if(m.flanco)flanco++;
   if(m.sa?.st==='apara')ap[m.sa.tipo==='adaga'?0:1]++;
   const o=m.tgt;if(o&&!o.down){const dx=o.x-m.x,dz=o.z-m.z,d=hyp(dx,dz);if(d<m.alc+.5){luta++;if(Math.abs(m.vx*dz/d-m.vz*dx/d)>.25)lado++;g++;if(Math.cos(wrap(Math.atan2(-dx,-dz)-o.yaw))<0)costas++}}}}
 const pc=(a,b)=>+(100*a/b).toFixed(1);
 const res={'andando de lado, % de quem luta':pc(lado,luta),'fora da vista do alvo %':pc(costas,g),'olhando para o lado %':pc(vira,n),'virada máxima (graus)':Math.round(maxV*57.3),flancos:stats.flancos||0,chegaram:stats.flancoChega||0,rodeios:stats.rodeios||0,'defesas tentadas':stats.tentaAparar||0,'armas que se bateram':stats.aparos,'adaga/espada aparando (quadros)':ap.join('/'),golpes:stats.golpes1,caidos:men.filter(m=>m.down).map(m=>m.team).reduce((a,t)=>(a[t]++,a),[0,0]).join('×')};
 console.log(JSON.stringify(res));
 if(DIR_ANTIGA())return;
 assert(stats.flancos>0&&stats.tentaAparar>0&&(process.env.COMP||ap[0]>0)&&stats.olhadas>20&&stats.laterais>5);
 // com ordem de segurar a linha ninguém sai para dar a volta
 cena(S);for(const t of [0,1])ordenar(men.map((m,i)=>i).filter(i=>men[i].team===t),null,null,'parede');for(let i=0;i<300;i++)passoCaixa(1/30);assert(!stats.flancos);
 function DIR_ANTIGA(){return typeof decideFlanco==='undefined'}
}
