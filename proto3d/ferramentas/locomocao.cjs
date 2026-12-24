// node ferramentas/locomocao.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 resetCaixa();
 for(const hz of [30,60,120])for(const tipo of ['andar','correr','quatro','brucos','costas','umBraco']){
  const down=!['andar','correr'].includes(tipo);
  const m=Object.assign(novo(0,0,0,0,0),{nbw:[],arrTipo:tipo,down,chao:down?'arrasta':null,queda:'frente',roll0:0});
  let min=Infinity,max=-Infinity,last,opostos=0;
  for(let i=0;i<4*hz;i++){
   const z=m.z,u=m.cph||0;
   if(down)avancarChao(m,.5/hz);
   else{m.vz=tipo==='andar'?1.25:2.8;m.z+=m.vz/hz;passoPes(m,1/hz)}
   const M=bake(poseDe(m)).M;
   assert(M.every(a=>a.every(Number.isFinite)),tipo);
   if(down){
    const mao=M4.p(M[5],[0,-LB,0])[2]+m.z;
    if(tipo!=='costas'&&u>=.5&&m.cph>u)assert(Math.abs(mao-last)<.001,tipo);
    if(tipo==='umBraco'&&m.cph<=.5&&m.cph>u)assert(Math.abs(m.z-z)<1e-6);
    last=mao;
   }else if(i>=hz){
    // A raiz não deve saltar no último quadro de apoio da corrida.
    if(tipo==='correr'&&hz===30&&last!==undefined)
     assert(Math.abs(M[1][13]-last)<.055,'salto vertical na corrida');
    last=M[1][13];
    min=Math.min(min,M[1][13]);max=Math.max(max,M[1][13]);
    if(M[1][8]*M[13][8]<0)opostos++;
   }
  }
  if(down)assert(Math.abs(m.z-(tipo==='umBraco'?.8:1.6))<1e-6,tipo);
  else{
   assert(max-min>.015&&max-min<(tipo==='andar'?.08:.15),tipo);
   assert(opostos>hz,tipo+' sem contrarrotação');
  }
 }
 console.log('Seis ciclos verificados a 30, 60 e 120 Hz');
}
