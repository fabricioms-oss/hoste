'use strict';
// Registro por pessoa. Os nomes usam o mesmo gerador determinístico da vista ampla.
function prepararFichas(){
 men.forEach((m,i)=>{
  m.idx=i;
  m.identidade=HosteNomes.make(i,m.team?'franceses':'ingleses',0,2,0,1415);
  m.diario=[];m.quedasFeitas=0;m.mortesFeitas=0;
 });
}
function fichaAtual(m){
 if(!m)return null;
 const coragem=Math.max(0,Math.min(1,P.coragem+m.cdev));
 return {movimento:m.down?null:m.obj,experiencia:m.experiencia,equipamento:m.equipamento,fadiga:m.fadiga,nome:m.identidade.nome,lugar:m.identidade.lugar,team:m.team,papel:PAPEIS[m.papel],
  estado:m.down?m.chao:m.flee?'em fuga':m.congela>0?'paralisado':m.stun>0?'atordoado':m.st,
  animo:m.down?null:m.animo,medo:m.fear,folego:m.stam,sangue:m.sangue,litrosIniciais:capacidadeSangue(m),sangrando:m.chao!=='morto'&&m.sangra>.0005,
  coragem,disciplina:m.disc,equilibrio:m.equil,pressao:m.press,feridas:m.ff,
  amigos:m.amigos.map(f=>f.identidade.nome+' ('+(f.chao==='morto'?'morto':f.down?'caído':f.flee?'fugindo':hyp(f.x-m.x,f.z-m.z)<1.5?'ao lado':'longe')+')'),
  quedas:m.quedasFeitas,mortes:m.mortesFeitas,diario:m.diario.slice(-12).reverse()};
}
// A poça e o referencial das feridas participam da simulação mesmo fora da câmera.
function atualizarFeridas(){
 for(const m of men)if(m.feridas.length||m.dores&&m.dores.length){
  const p=poseDe(m),r=bake(p);
  m.poseFisica={p,r,t:simT};if(!m.fis)m._desv=r.naMao;
  m._M=r.M;if(!m.down)caixasDeM(m,m._M);
  if(m.feridas.length)emiteSangue(m,m._M,m.idx);
 }
}
