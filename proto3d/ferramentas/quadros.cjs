// Compara a saída do worker para as duas telas com o mesmo relógio e sorteios.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['eras','sim'].map(n=>fs.readFileSync(path.join(__dirname,'../../js/'+n+'.js'),'utf8')).join('\n');
function testar(exercitos3D){
 let tick,ms=0,seed=1415,info;
 const math=Object.create(Math),quadros=[];
 math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const criar=Function('Math','performance','setTimeout',src+'\nreturn createSim')(math,{now:()=>ms},fn=>{tick=fn;return 1});
 const sim=criar(m=>{if(m.t==='frame')quadros.push(m);if(m.t==='who')info=m.info});
 sim.handle({t:'new',cfg:{exercitos3D,epoca:'medieval',confronto:'cem_anos',lado:0,total:20000,clima:'seco',seed:1415}});
 sim.handle({t:'fear',v:true});sim.handle({t:'start'});
 for(let i=0;i<12;i++){ms+=33;tick()}
 sim.handle({t:'pause',v:true});
 const n=quadros.length;
 for(let i=0;i<4;i++){ms+=33;tick()}
 if(exercitos3D)assert.equal(quadros.length,n);
 sim.handle({t:'who',i:32});assert.equal(info.i,32);
 sim.handle({t:'pause',v:false});ms+=80;tick();
 assert.ok(quadros.at(-1).time>quadros[n-1].time);
 return quadros;
}
const completo=testar(false),leve=testar(true);
assert.ok(completo[0].units.length&&!leve[0].units);
assert.ok(leve.some(q=>q.fear));
assert.ok(leve.length<completo.length);
for(const q of leve){
 const ref=completo.find(r=>r.time===q.time);
 for(const k of ['pos','ani','fear'])assert.deepEqual(q[k],ref[k]);
}
console.log(leve[0].pos.length/2,'pessoas, quadros completos e leves:',completo.length,leve.length);
