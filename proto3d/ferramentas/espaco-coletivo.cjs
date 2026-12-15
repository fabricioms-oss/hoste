const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+teste.toString()+')(assert)')(assert);
function teste(assert){
 let seed=Number(process.argv[2]||1415);
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 Object.assign(P,{porFileira:10,fileiras:5,espacoPessoal:true});
 resetCaixa();let n=0,colados=0,proximos=0,soma=0,lateral=0,recuo=0;
 const passos=30*Number(process.argv[3]||15);
 for(let i=0;i<passos;i++){
  passoCaixa(1/30);
  for(const m of men){
   if(m.down)continue;
   let d=Infinity;
   for(const o of men)if(o.team!==m.team&&!o.down)d=Math.min(d,hyp(o.x-m.x,o.z-m.z));
   if(d>2.5)continue;
   n++;soma+=d;if(d<1)colados++;if(d<1.4)proximos++;
   if(m.obj==='passo lateral')lateral++;if(m.obj==='recua')recuo++;
  }
 }
 console.log({n,colados,proximos,media:soma/n,lateral,recuo,acoes:stats.golpes,contatos:stats.acertos,caidos:stats.caidos});
 assert(n&&stats.golpes&&stats.acertos);
 assert(colados/n<.01);
}
