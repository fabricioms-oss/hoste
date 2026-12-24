const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['corpo','caixa'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+teste.toString()+')(assert)')(assert);
function teste(assert){
 Object.assign(P,{porFileira:100,fileiras:12,arqueiros:12});
 resetCaixa();
 const t=performance.now();
 ligar();
 console.log(men.length,'pessoas, vínculos em ms:',(performance.now()-t).toFixed(2));
 for(const m of men){
  const lado=men.filter(o=>o.team===m.team);
  const frente=lado.find(o=>o.rank===m.rank-1&&o.col===m.col);
  let par=lado.find(o=>o.rank===m.rank&&Math.abs(o.col-m.col)===1);
  if(m.papel==='protetor'){
   const dist=o=>hyp(o.x-m.x,o.z-m.z);
   const l=lado.filter(o=>o.papel==='lider').sort((a,b)=>dist(a)-dist(b))[0];
   if(l&&dist(l)<4)par=l;
  }
  assert.ok(m.frente===(frente||null)&&m.par===(par||null));
 }
}
