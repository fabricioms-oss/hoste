// node ferramentas/escala.cjs [efetivo] [intervalos de 20 segundos]
const fs=require('node:fs'),path=require('node:path');
const src=['eras','sim'].map(n=>fs.readFileSync(path.join(__dirname,'../../js/'+n+'.js'),'utf8')).join('\n');
const criar=Function('setTimeout',src+'\nreturn createSim')(()=>0);
let dados;
const sim=criar(m=>{if(m.t==='test')dados=m;if(m.t==='init')console.log('Pessoas',m.N)});
sim.handle({t:'new',cfg:{epoca:'medieval',confronto:'cem_anos',lado:0,total:+process.argv[2]||20000,clima:'seco',seed:1415}});
sim.handle({t:'fear',v:true});
for(let k=0;k<(+process.argv[3]||20);k++){
 sim.handle({t:'test',steps:300,aiBoth:true});
 const amostra=dados.log[0];
 if(amostra)console.log(amostra.t+' s',dados.ms.toFixed(2)+' ms/passo','em contato',amostra.fi,'pressão > 0,4',amostra.pp[0]);
 if(dados.over)break;
}
