// troca de aparência por segundo (o que a placa de vídeo vê): estado, luta, golpe, abaixar
// uso: node tests/flicker.js sim.js T total clima seed
const fs=require('fs'); const simPath=process.argv[2]; const dir=require('path').join(__dirname,'..','js')+'/';
const fn=__dirname+'/_fk_'+process.pid+'.js';
const hook=`for (let i = 0; i < N; i++) if (ALIVE[i]) { const c = __C; if (!c.on) break; const s = ST[i] === 6 ? 0 : ST[i] === 7 ? 1 : 2, f = BST[i] >= 0 && ST[i] < 3 ? 1 : 0, w = SWG[i] > 0 ? 1 : 0, d = WDK[i] > .01 ? 1 : 0, sn = STN[i] > 0 ? 1 : 0, st = ST[i];
  const o = c.prev[i]; if (o !== undefined && o !== -1) { const t = TEAM[i]; if ((o & 3) !== s) c.n[t][0]++; if (((o >> 2) & 1) !== f) c.n[t][1]++; if (((o >> 3) & 1) !== w) c.n[t][2]++; if (((o >> 4) & 1) !== d) c.n[t][3]++; if (((o >> 5) & 1) !== sn) c.n[t][4]++; if ((o >> 8) !== st) c.n[t][5]++; if (f) c.f[t]++; }
  c.prev[i] = s | f << 2 | w << 3 | d << 4 | sn << 5 | st << 8; }\n`;
let src=fs.readFileSync(simPath,'utf8').replace('for (let i = 0; i < N; i++) soldier(i);','for (let i = 0; i < N; i++) soldier(i);\n'+hook);
fs.writeFileSync(fn, 'const __C=globalThis.__C={on:false,prev:[],n:[[0,0,0,0,0,0],[0,0,0,0,0,0]],f:[0,0]};\n'+fs.readFileSync(dir+'eras.js','utf8')+'\n'+src+'\nmodule.exports={createSim};');
global.setTimeout=()=>0; const {createSim}=require(fn); fs.unlinkSync(fn);
const sim=createSim(()=>{}); const [T0,tot,cl,sd]=[+(process.argv[3]||300),+(process.argv[4]||20000),process.argv[5]||'seco',+(process.argv[6]||2)];
sim.handle({t:'new',cfg:{epoca:'medieval',confronto:'cem_anos',lado:0,total:tot,clima:cl,seed:sd}});
for(let t=0;t<T0*15;t+=150) sim.handle({t:'test',steps:150,aiBoth:true});
__C.on=true; sim.handle({t:'test',steps:300,aiBoth:true});
for(const t of [0,1]){ const sec=__C.f[t]/15; console.log('lado',t,'homem-segundos em luta',sec.toFixed(0),'trocas por homem-segundo: chão/em pé',(__C.n[t][0]/sec).toFixed(2),'luta',(__C.n[t][1]/sec).toFixed(2),'golpe',(__C.n[t][2]/sec).toFixed(2),'abaixar',(__C.n[t][3]/sec).toFixed(2),'atordoado',(__C.n[t][4]/sec).toFixed(2),'estado',(__C.n[t][5]/sec).toFixed(2)); }
