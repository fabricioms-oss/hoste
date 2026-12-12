// quedas repetidas no aperto (pula-pula): node tests/falls.js sim.js T0 T1 total clima seed
const fs=require('fs'); const simPath=process.argv[2]; const dir=require('path').join(__dirname,'..','js')+'/';
const fn=__dirname+'/_fl_'+process.pid+'.js';
let src=fs.readFileSync(simPath,'utf8').replace('DBG.push[tm]++;','DBG.push[tm]++; __F.push([time,i,tm,0]);').replace('DBG.trip[tm]++; if (horse)','DBG.trip[tm]++; __F.push([time,i,tm,1]); if (horse)');
fs.writeFileSync(fn, 'const __F=globalThis.__F=[];\n'+fs.readFileSync(dir+'eras.js','utf8')+'\n'+src+'\nmodule.exports={createSim};');
global.setTimeout=()=>0; const {createSim}=require(fn); fs.unlinkSync(fn);
const sim=createSim(()=>{}); const [T0,T1,tot,cl,sd]=[+(process.argv[3]||250),+(process.argv[4]||400),+(process.argv[5]||20000),process.argv[6]||'seco',+(process.argv[7]||2)];
sim.handle({t:'new',cfg:{epoca:'medieval',confronto:'cem_anos',lado:0,total:tot,clima:cl,seed:sd}});
const t0=Date.now(); for(let t=0;t<T1*15;t+=150) sim.handle({t:'test',steps:150,aiBoth:true});
const F=globalThis.__F.filter(f=>f[0]>=T0);
for(const tm of [0,1]){ const m=new Map(); let gaps=[]; const last=new Map();
  for(const f of F) if(f[2]===tm){ m.set(f[1],(m.get(f[1])||0)+1); if(last.has(f[1])) gaps.push(f[0]-last.get(f[1])); last.set(f[1],f[0]); }
  const c=[...m.values()]; gaps.sort((a,b)=>a-b);
  console.log('lado',tm,'quedas',F.filter(f=>f[2]===tm).length,'empurrão',F.filter(f=>f[2]===tm&&f[3]===0).length,'homens',c.length,'caíram 3+ vezes',c.filter(v=>v>=3).length,'5+',c.filter(v=>v>=5).length,'máx',Math.max(0,...c),'intervalo mediano entre quedas (s)',gaps.length?gaps[gaps.length>>1].toFixed(1):'-');}
console.log('ms/passo',((Date.now()-t0)/(T1*15)).toFixed(1));
