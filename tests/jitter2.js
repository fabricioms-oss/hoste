// mede o tremor: deslocamento quadro a quadro de soldados parados e andando
const fs=require('fs'); const simPath=process.argv[2]; const dir=require('path').join(__dirname,'..','js')+'/';
const fn=__dirname+'/_jit_'+process.pid+'.js';
fs.writeFileSync(fn, fs.readFileSync(dir+'eras.js','utf8')+'\n'+fs.readFileSync(simPath,'utf8')+'\nmodule.exports={createSim};');
global.setTimeout=()=>0; const {createSim}=require(fn); fs.unlinkSync(fn);
let last=null; const sim=createSim(m=>{last=m;});
sim.handle({t:'new',cfg:{epoca:'medieval',confronto:'cem_anos',lado:0,total:10000,clima:'chuva',seed:2}});
sim.handle({t:'test',steps:15*+(process.argv[3]||40),aiBoth:true});
// arqueiros ingleses parados e um regimento francês marchando
sim.handle({t:'snap',x:0,y:0,r:2000}); const s0=last;
const pick=(team,ty,n)=>s0.snap? []:[];
let prev=null; const acc={st:[],mv:[]};
for (let k=0;k<45;k++){ sim.handle({t:'test',steps:1,aiBoth:true}); sim.handle({t:'snap',x:0,y:0,r:2000}); const o=last.o;
  const m=new Map(o.map(p=>[p[7]+':'+p[0].toFixed(0)+':'+p[1].toFixed(0),p]));
  if(prev){ for(let j=0;j<Math.min(o.length,prev.length);j++){} }
  prev=o; acc.frames=(acc.frames||[]); acc.frames.push(o.map(p=>[p[0],p[1],p[2],p[3],p[5],p[8],p[9]])); }
// a ordem do snap é por índice de soldado (vivo), estável entre quadros enquanto ninguém morre
const F=acc.frames; let res={stand:[],walk:[]};
for(let k=2;k<F.length;k++){ const a=F[k-2],b=F[k-1],c=F[k]; if(a.length!==c.length) continue;
  for(let j=0;j<c.length;j++){ if(c[j][3]===6) continue; const v1x=b[j][0]-a[j][0],v1y=b[j][1]-a[j][1],v2x=c[j][0]-b[j][0],v2y=c[j][1]-b[j][1];
    const sp=Math.hypot(v2x,v2y)*15, jerk=Math.hypot(v2x-v1x,v2y-v1y)*15; (sp<.25?res.stand:res.walk).push(jerk); } }
const q=(a,f)=>{a=a.slice().sort((x,y)=>x-y); return a.length? a[Math.floor(a.length*f)].toFixed(3):'-';};
console.log('p99 parados',q(res.stand,.99),'max',q(res.stand,.9999),'p99 andando',q(res.walk,.99));console.log('parados: n',res.stand.length,'variação de velocidade quadro a quadro (m/s) mediana',q(res.stand,.5),'p90',q(res.stand,.9),'| andando: n',res.walk.length,'mediana',q(res.walk,.5),'p90',q(res.walk,.9));
