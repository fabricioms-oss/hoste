// node ferramentas/esforco.cjs
// Massa, inércia, torque e cansaço do conjunto corpo e arma (etapa 06).
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+teste.toString()+')(assert)')(assert);
function teste(assert){
 let semente=1415;Math.random=()=>((semente=(Math.imul(semente,1664525)+1013904223)>>>0)/4294967296);
 Object.assign(P,{porFileira:1,fileiras:1,arcos:false,distancia:30,composicao:[[100,0,0,0],[100,0,0,0]]});
 const perto=(a,b,e)=>assert(Math.abs(a-b)<=e,a+' != '+b);
 // Inércia e peso contra a soma direta de pedaços da haste mais a cabeça.
 for(const mao of [0,.3,.55]){
  let I=P.massa*(1.4-mao)**2,torque=P.massa*(1.4-mao);const n=2000;
  for(let i=0;i<n;i++){const r=-.1+1.8*(i+.5)/n-mao;I+=M_HASTE/n*r*r;torque+=M_HASTE/n*r}
  perto(inercia(mao),I,1e-4);perto(gTorq(mao)*inercia(mao),torque*9.8,1e-4);
 }
 assert(alavanca(.55)>alavanca(.3)&&alavanca(.3)>alavanca(.2));perto(alavanca(.3),1,1e-9);
 function homem(op={}){resetCaixa();const m=men[0];men=[m];Object.assign(m,{nb:[],nbw:[]},op);return m}
 // Arco livre de 2 rad para baixo, sem ninguém no caminho. Devolve rapidez, energia e o trabalho possível.
 function golpe(op){
  const m=homem({el:1.9,tEl:1.9,az:0,tAz:0,...op}),ini=m.el,fim=-.1;
  m.st='golpe';m.cadeia=1;m.h=humor(m);m.waz=m.wel=0;
  m.plan={nome:'lâmina de cima',fam:'cima',sg:0,linear:false,ini:[0,ini,0],fim:[0,fim,0]};
  nSub=4;frameN=1;let t=0,w=0,subida=0,W=0;
  while(m.st==='golpe'&&m.el>.3&&t<2){const a=m.el;subpasso(1/120,0);t+=1/120;w=Math.max(w,Math.abs(m.wel));
   W+=P.forca*alavanca(m.pgap)*m.h.forca*Math.abs(m.el-a)+(P.massa+M_HASTE)*9.8*centroAcha(m.mao)*(Math.sin(a)-Math.sin(m.el))}
  return{w,t,E:.5*inercia(m.mao)*w*w,W};
 }
 const novo_=golpe({pgap:.3}),cansado=golpe({pgap:.3,fadiga:{bracos:1,pernas:0}}),largo=golpe({pgap:.55});
 console.log({descansado:novo_,cansado,maosAfastadas:largo});
 assert(novo_.E>20&&novo_.E<=novo_.W*1.001,'A acha ganhou mais energia que o trabalho feito');
 assert(cansado.w<novo_.w*.95&&largo.w>novo_.w);
 const massa=P.massa;P.massa=5;const pesada=golpe({pgap:.3});P.massa=massa;assert(pesada.w<novo_.w&&pesada.t>novo_.t);
 // Segurar a acha: em pé quase não cansa, na horizontal cansa, e o passo do relógio não muda a conta.
 function segura(el,hz){
  const m=homem({el,tEl:el,az:0,tAz:0});m.st='guarda';m.h=humor(m);
  for(let i=0;i<20*hz;i++){m.tEl=el;m.tAz=0;frameN=i;nSub=4;for(let k=0;k<4;k++)subpasso(1/hz/4,k);respirar(m,1/hz)}
  return m.fadiga.bracos;
 }
 const emPe=segura(1.45,30),deitada=segura(0,30);
 console.log({fadigaEmPe:emPe,fadigaHorizontal:deitada,a60:segura(0,60)});
 assert(deitada>2*emPe);perto(segura(0,60),deitada,.02);
 // Giro do corpo: a arma longe pesa mais que perto.
 const giro=(el,ext=0)=>cargaCorporal(homem({el,ext})).inerciaGiro;
 const alto=giro(1.4),frente=giro(0),m=homem();m.larga=true;const vazio=cargaCorporal(m).inerciaGiro;
 console.log({inerciaGiro:{semArma:vazio,emPe:alto,horizontal:frente}});
 assert(vazio<alto&&alto<frente);
}
