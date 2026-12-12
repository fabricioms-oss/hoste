// pipoca: inversões do deslocamento passo a passo (vai e volta) por homem-segundo, com a velocidade aparente que a GPU recebe
// uso: node tests/pop.js sim.js T [total clima seed]
const fs=require('fs'); const simPath=process.argv[2]; const dir=require('path').join(__dirname,'..','js')+'/';
const fn=__dirname+'/_pp_'+process.pid+'.js';
const src=fs.readFileSync(simPath,'utf8').replace('  function step() {','  globalThis.__dbg = () => ({ X, Y, ALIVE, ST, TEAM, N, PRESS, BST, AVX, AVY });\n  function step() {');
fs.writeFileSync(fn, fs.readFileSync(dir+'eras.js','utf8')+'\n'+src+'\nmodule.exports={createSim};');
global.setTimeout=()=>0; const {createSim}=require(fn); fs.unlinkSync(fn);
const sim=createSim(()=>{}); const [T0,tot,cl,sd]=[+(process.argv[3]||330),+(process.argv[4]||20000),process.argv[5]||'seco',+(process.argv[6]||2)];
sim.handle({t:'new',cfg:{epoca:'medieval',confronto:'cem_anos',lado:0,total:tot,clima:cl,seed:sd}});
for(let t=0;t<T0*15;t+=150) sim.handle({t:'test',steps:150,aiBoth:true});
const D=globalThis.__dbg(), n=D.N, px=new Float64Array(n), py=new Float64Array(n), vx=new Float64Array(n), vy=new Float64Array(n);
const R={}; const add=(k,a,b)=>{R[k]=R[k]||[0,0];R[k][0]+=a;R[k][1]+=b;};
for(let i=0;i<n;i++){px[i]=D.X[i];py[i]=D.Y[i];}
for(let k=0;k<60;k++){ sim.handle({t:'test',steps:1,aiBoth:true});
  for(let i=0;i<n;i++){ if(!D.ALIVE[i]||D.ST[i]>=6) { px[i]=D.X[i];py[i]=D.Y[i]; continue; }
    const dx=D.X[i]-px[i], dy=D.Y[i]-py[i]; px[i]=D.X[i]; py[i]=D.Y[i];
    const grp=(D.PRESS[i]>.3?'aperto':D.BST[i]>=0?'luta':'livre')+(D.TEAM[i]?'FR':'EN');
    if(k>1){ const rev = dx*vx[i]+dy*vy[i] < 0 && Math.hypot(dx,dy)>.008 && Math.hypot(vx[i],vy[i])>.008 ? 1 : 0; add(grp,rev,1/15); }
    vx[i]=dx; vy[i]=dy; } }
console.log(Object.entries(R).map(([k,v])=>k+' '+(v[0]/v[1]).toFixed(2)+'/s ('+(v[1]|0)+' h·s)').join(' | '));
