const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+teste.toString()+')(assert)')(assert);
function teste(assert){
 Object.assign(P,{porFileira:5,fileiras:2,espacoPessoal:true});
 for(const time of [0,1]){
  resetCaixa();
  const grupo=men.filter(m=>m.team===time),outros=men.filter(m=>m.team!==time);
  for(const m of outros)m.flee=true;
  verificarResultado(2);outros[0].flee=false;verificarResultado(1);
  assert(!stats.resultado);
  outros[0].flee=true;
  const fraco=grupo[0];fraco.wounds=.7;
  grupo[1].stam=.05;
  verificarResultado(4.1);organizarReuniao();
  assert.equal(stats.resultado.time,time);
  assert(!fraco.destino&&!grupo[1].destino);
  const c=grupo[2],a=c.destino;
  ALT.set(hk(a.x,a.z),.26);organizarReuniao();assert.notEqual(a,c.destino);
  assert.equal(new Set(grupo.slice(2).map(m=>m.destino.i)).size,8);
  for(let i=0;i<600;i++)passoCaixa(1/30);
  const r=stats.resultado;
  console.log(time,r.reunidos,r.aptos);
  assert(r.reunidos>=r.aptos-1);
  assert(!fraco.destino);
  resetCaixa();assert(!stats.resultado);
 }
}
Function('assert',src+'\n('+repouso.toString()+')(assert)')(assert);
function repouso(assert){
 resetCaixa();
 const m=men[0];m.posBatalha=true;m.g=[-.15,1.15,.2];
 let anterior;
 for(let i=0;i<90;i++){
  respirar(m,1/30);
  const p=poseRespirada(m,poseDePe(m)),M=poseVisual(m,p,bake(p),i/30);
  const mao=M4.p(M4.inv(M[13]),M4.p(M[7],[0,-LB,0]));
  if(anterior)assert(len(sub(mao,anterior))<.12);
  anterior=mao;
 }
 assert(anterior[0]>0&&anterior[1]<.25);
 console.log('Mão abaixo do ombro, sem cruzar o rosto em repouso');
}
Function('assert',src+'\n('+campo.toString()+')(assert)')(assert);
function campo(assert){
 Object.assign(P,{porFileira:5,fileiras:1});
 resetCaixa();
 for(const m of men.filter(o=>o.team)){
  m.z=men[m.col].z;
  Object.assign(m,{down:true,chao:'morto',fall:1,tq:0,fd:0,tc:0});
 }
 for(let i=0;i<750;i++)passoCaixa(1/30);
 const livres=men.filter(m=>!m.team&&clareira(m.x,m.z));
 console.log('Em área livre',livres.length,'reunidos',stats.resultado?.reunidos);
 assert.equal(livres.length,5);
 assert.equal(stats.resultado.reunidos,5);
}
Function('assert',src+'\n('+desvio.toString()+')(assert)')(assert);
function desvio(assert){
 ALT.clear();
 for(let i=-8;i<=8;i++)ALT.set(hk(i*.2,2),.52);
 const m={x:0,z:0},alvo={x:0,z:4};
 const pontos=rotaReuniao(m,alvo);
 assert(pontos.length);
 assert(pontos.every(p=>clareira(...p)));
 assert(pontos.some(([x])=>Math.abs(x)>2));
 assert(hyp(pontos[0][0],pontos[0][1]-4)<.3);
 console.log('Caminho livre contorna a barreira');
}
