// tremor de quem está em contato: variação de velocidade passo a passo e velocidade aparente (como a GPU recebe), por lado
// uso: node jitmelee.js sim.js T total clima seed
const fs=require('fs'); const simPath=process.argv[2]; const dir=require('path').join(__dirname,'..','js')+'/';
const fn=__dirname+'/_jm_'+process.pid+'.js';
fs.writeFileSync(fn, fs.readFileSync(dir+'eras.js','utf8')+'\n'+fs.readFileSync(simPath,'utf8')+'\nmodule.exports={createSim};');
global.setTimeout=()=>0; const {createSim}=require(fn); fs.unlinkSync(fn);
let last=null; const sim=createSim(m=>{last=m;});
sim.handle({t:'new',cfg:{epoca:'medieval',confronto:'cem_anos',lado:0,total:+(process.argv[4]||20000),clima:process.argv[5]||'seco',seed:+(process.argv[6]||2)}});
const T0=+(process.argv[3]||300);
for(let t=0;t<T0*15;t+=150) sim.handle({t:'test',steps:150,aiBoth:true});
const F=[]; for(let k=0;k<40;k++){ sim.handle({t:'test',steps:1,aiBoth:true}); sim.handle({t:'snap',x:0,y:0,r:5000}); F.push(last.o); }
const q=(a,f)=>{a=a.slice().sort((x,y)=>x-y); return a.length? a[Math.floor(a.length*f)].toFixed(2):'-';};
const res=[[],[]], av=[[],[]]; const n=F[0].length; const ok=F.every(f=>f.length===n);
if(!ok) console.log('aviso: mortes no meio, índices podem deslizar');
const ax=new Float64Array(n), ay=new Float64Array(n);
for(let k=1;k<F.length;k++){ const b=F[k-1],c=F[k]; if(b.length!==c.length) continue;
  for(let j=0;j<c.length;j++){ const vx=(c[j][0]-b[j][0])*15, vy=(c[j][1]-b[j][1])*15; ax[j]+=(vx-ax[j])*.25; ay[j]+=(vy-ay[j])*.25;
    if(k<10||c[j][3]===6||!c[j][6]) continue; const tm=c[j][2]; av[tm].push(Math.hypot(ax[j],ay[j]));
    if(k>=2){const a=F[k-2]; if(a.length===c.length){ res[tm].push(Math.hypot(vx-(b[j][0]-a[j][0])*15,vy-(b[j][1]-a[j][1])*15)); }} } }
for(const tm of [0,1]){ const fr=av[tm].filter(v=>v>1.9).length/Math.max(1,av[tm].length), fw=av[tm].filter(v=>v>.45).length/Math.max(1,av[tm].length);
  console.log('lado',tm,'n',res[tm].length,'jerk med',q(res[tm],.5),'p90',q(res[tm],.9),'| vel aparente med',q(av[tm],.5),'p90',q(av[tm],.9),'%andando',(fw*100).toFixed(0),'%correndo',(fr*100).toFixed(0)); }
const c=F[F.length-1].filter(p=>p[6]&&p[3]!==6); for(const tm of [0,1]){const a=c.filter(p=>p[2]===tm); console.log('lado',tm,'em contato',a.length,'press med',q(a.map(p=>p[4]),.5),'p90',q(a.map(p=>p[4]),.9));}
// sobreposição: pares em pé mais próximos que 0,40 m (corpos um dentro do outro), amigos e inimigos
{ const o=F[F.length-1].filter(p=>p[3]<6); const G=new Map(), key=(x,y)=>((x/1)|0)+','+((y/1)|0);
  o.forEach((p,j)=>{const k=key(p[0],p[1]); if(!G.has(k))G.set(k,[]); G.get(k).push(j);});
  let fr=[0,0,0],en=[0,0,0]; for(let j=0;j<o.length;j++){const p=o[j],gx=(p[0]/1)|0,gy=(p[1]/1)|0; for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const L=G.get((gx+a)+','+(gy+b)); if(!L)continue; for(const m of L){ if(m<=j)continue; const d=Math.hypot(o[m][0]-p[0],o[m][1]-p[1]); if(o[m][2]===p[2]){ if(d<.5)fr[0]++; if(d<.4)fr[1]++; if(d<.3)fr[2]++; } else { if(d<1)en[0]++; if(d<.8)en[1]++; if(d<.6)en[2]++; } }}}
  console.log('pares <0,5/<0,4/<0,3 m  amigos',fr.join('/'),' inimigos <1/<0,8/<0,6 m',en.join('/'),' em pé',o.length); }
{ const o=F[F.length-1].filter(p=>p[3]<6); const H={}; const G=new Map(), key=(x,y)=>((x/1)|0)+','+((y/1)|0);
  o.forEach((p,j)=>{const k=key(p[0],p[1]); if(!G.has(k))G.set(k,[]); G.get(k).push(j);});
  for(let j=0;j<o.length;j++){const p=o[j],gx=(p[0]/1)|0,gy=(p[1]/1)|0; for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const L=G.get((gx+a)+','+(gy+b)); if(!L)continue; for(const m of L){ if(m<=j||o[m][2]!==p[2])continue; const d=Math.hypot(o[m][0]-p[0],o[m][1]-p[1]); if(d<.4){ const k=(Math.abs(o[m][1]-p[1])>Math.abs(o[m][0]-p[0])?'frente-costas ':'lado-a-lado ')+'st'+Math.min(p[3],o[m][3])+'-'+Math.max(p[3],o[m][3])+' tipo'+p[5]+'-'+o[m][5]+(p[7]===o[m][7]?' mesma':' outra')+' P'+(Math.max(p[4],o[m][4])>.4?'alta':'baixa'); H[k]=(H[k]||0)+1; } }}}
  console.log(JSON.stringify(Object.entries(H).sort((a,b)=>b[1]-a[1]).slice(0,10))); }
