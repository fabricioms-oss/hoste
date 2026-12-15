const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+teste.toString()+')(assert)')(assert);
function teste(assert){
 let seed=42;
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const c=[0,0,0,0];c[Number(process.argv[2]||1)]=100;
 Object.assign(P,{porFileira:10,fileiras:5,espacoPessoal:true,composicao:[c,c]});
 resetCaixa();
 for(let i=0;i<450;i++){
  passoCaixa(1/30);
 }
 const tipo=men[0].equipamento;
 assert(men.length===100&&men.every(m=>m.equipamento===tipo));
 const acoes=(stats.golpes1||0)+stats.golpes;
 console.log({tipo,acoes,contatos:stats.acertos});
 assert(acoes>0&&stats.acertos>0,'Formações paradas sem contato');
}
