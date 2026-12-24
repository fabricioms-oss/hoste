const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+teste.toString()+')(assert)')(assert);
function teste(assert){
 let seed=42;
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const tipos=['acha','espada','adaga','malho','lanca'];
 Object.assign(P,{porFileira:7,fileiras:1,arqueiros:2,composicao:[[25,25,25,25],[0,30,70,0]]});
 resetCaixa();
 const contar=t=>tipos.map(tipo=>men.filter(m=>m.team===t&&m.equipamento===tipo).length);
 assert.deepEqual(contar(0),[2,2,2,1,0]);assert.deepEqual(contar(1),[0,2,5,0,0]);
 for(const i of [-1,0,1,2,3,4]){
  if(i>=0){const c=tipos.map((_,k)=>k===i?100:0);P.composicao=[c,c];resetCaixa()}
  assert.equal(men.length,14);
  for(let j=0;j<240;j++){
   passoCaixa(1/30);
   for(const m of men){
    if(i>=0&&!(i===4&&m.equipamento==='espada'))assert.equal(m.equipamento,tipos[i]);   // a lança dá lugar à espada com o inimigo colado
    if(m.sa)assert.equal(m.sa.tipo,m.equipamento);
    if(j%15===0){
     const M=bake(poseDe(m)).mdl;
     assert.ok(M.flat().every(Number.isFinite));
     [12,19,20,21,23].forEach((b,k)=>{if(tipos[k]!==m.equipamento&&!m.esc&&!m.lcChao&&!m.escChao)assert.equal(M[b],BAKE_Z0)});
    }
   }
  }
 }
 P.composicao=null;resetCaixa();assert.equal(men.length,18);
 console.log('Cotas, mistura, cinco tipos exclusivos e padrão verificados');
}
