// Janela circular. O custo de ordenar fica restrito à solicitação do relatório.
function janelaMs(){
 const valores=new Float64Array(240);
 let n=0;
 return {
  incluir(ms){valores[n++%valores.length]=ms},
  resumo(){
   const a=valores.slice(0,Math.min(n,valores.length)).sort();
   const percentil=p=>a.length?+a[Math.ceil(a.length*p)-1].toFixed(3):null;
   return {amostras:a.length,total:n,p50:percentil(.5),p95:percentil(.95),max:percentil(1)};
  }
 };
}
function iniciarDiagnostico(semente,config){
 const tempos={simulacao:janelaMs(),corpo:janelaMs(),preparoQuadro:janelaMs()};
 const inicial=JSON.parse(JSON.stringify(config)),entradas=[];
 let omitidas=0;
 return {tempos,
  registrar(passo,q){
   if(q.ordem||q.jog&&q.jog.i>=0){omitidas++;return}   // ordem de grupo e controle do soldado: a reprodução ainda não repete, o relatório fica incompleto
   if(!q.P&&q.pausa===undefined&&q.oculta===undefined)return;
   if(entradas.length>=1000){omitidas++;return}
   entradas.push({passo,P:q.P,pausa:q.pausa,oculta:q.oculta});
  },
  relatorio(passo){
   const ms={};
   for(const [k,v] of Object.entries(tempos))ms[k]=v.resumo();
   return {origem:estadoComparavel(),semente,inicial,entradas,omitidas,passo,hz:30,ms};
  }
 };
}

// Só ao exportar. Evita referências circulares entre soldados e seus alvos.
function estadoComparavel(){
 return JSON.parse(JSON.stringify({
  tempo:simT,stats,
  soldados:men.map(m=>({
   id:m.idx,equipe:m.team,arma:m.equipamento,alvo:m.tgt?.idx,
   x:m.x,z:m.z,yaw:m.yaw,vx:m.vx,vz:m.vz,estado:m.st,
   caido:m.down,chao:m.chao,fuga:m.flee,sangue:m.sangue,
   medo:m.fear,energia:m.stam,fadiga:m.fadiga,diario:m.diario
  }))
 }));
}
