'use strict';
// Corpo físico em vários núcleos. A física de 15 segmentos (duelo/ponte.js + Rapier) roda em processos separados
// (corpo-worker.js), um por núcleo livre; a caixa escolhe quem vira corpo físico, reparte os homens e junta os resultados.
//  - cada processo cuida de um punhado de homens próximos entre si; quem está perto deles e é de outro processo (ou da caixa)
//    entra lá como "sombra": corpo de 76 kg com as caixas do desenho e a haste da arma, que empurra, é atingido e apara;
//  - os núcleos trabalham enquanto a caixa já dá o passo seguinte: o que cada homem quer é anotado no fim do passo da caixa e
//    segue assim que as respostas do passo anterior chegam. Nesse meio tempo a caixa supõe que o corpo físico continuou na
//    mesma velocidade; o desenho usa sempre o lugar exato da física (m.fisU). A caixa só espera se um núcleo atrasar;
//  - ferimentos voltam como pedidos e passam pelo ferir() da caixa, como os das outras armas.
// Usado só pelo caixa-worker.js: usa as funções e variáveis globais dele e de caixa.js.
function criarCorpos(url,quantos,opc){
 const OSSOS=[1,2,3,4,5,6,7,8,9,10,11,13,14,15,16,17,18],F16=NB*16,R_VIZ=5.2,R_CAIXAS=2.2;
 const fis=new Map(),W_=[];let era=0,faltam=0,seq=0,quer=null,querDt=0;
 function mudo(e){if(!api.morto){api.morto=true;for(const w of W_)w.w.terminate();limpar();opc.aoFalhar(e)}}
 for(let k=0;k<quantos;k++){const w={w:new Worker(url),k,n:0,teto:4,carga:0,desde:0,pronto:false,ocupado:false,suja:false};W_.push(w);
  w.w.onerror=e=>{e.preventDefault&&e.preventDefault();mudo(e.message||'processo não abriu')};
  w.w.onmessage=e=>{const q=e.data;if(q.falha)return mudo(q.falha);if(q.pronto){w.pronto=true;return}
   if(w.ocupado){w.ocupado=false;faltam--}if(q.era===era)recebe(w,q);if(!faltam&&quer)envia()}}
 const inimigo=(m,r)=>{for(const o of men)if(o.team!==m.team&&!o.down&&hyp(o.x-m.x,o.z-m.z)<r)return true;return false};
 const ocupado=m=>!m.jog&&!!(m.resgata||m.mata||m.ajoelha);   // arrastar ferido e acabar com caído só a caixa sabe fazer
 function entrar(m,w){m.fis={k:w.k,caido:0,ia:{st:'guarda'},t0:simT,novo:true};m.fisU=null;w.n++;fis.set(m,w)}
 function sair(m){const w=fis.get(m);if(!w)return;w.n--;w.suja=true;fis.delete(m);m.fis=null;
  if(m.fisU){const u=m.fisU;m.x=u.x;m.z=u.z;m.vx=u.vx;m.vz=u.vz;m.yaw=u.yaw}   // fica onde a física o deixou: o passo da caixa já tinha empurrado este homem, e ele saía arremessado
  m.fisU=null;saiDaFisica(m);m.fisM=null;m._cbF=null;m.seg=null}
 function limpar(){era++;quer=null;for(const m of[...fis.keys()])sair(m)}
 // processo com lugar: o que já cuida de quem está mais perto (quem luta junto fica no mesmo mundo); senão o mais vazio
 function lugar(m){let b=null,bd=1e9;for(const w of W_){if(!w.pronto||w.n>=w.teto)continue;let d=2.5+w.n*.01;
   for(const[o,v]of fis)if(v===w){const e=hyp(o.x-m.x,o.z-m.z)-(o.team!==m.team?.5:0);if(e<d)d=e}if(d<bd){bd=d;b=w}}return b}
 function escolhe(){const ve=opc.visao(),j=jogador&&!jogador.down?jogador:sel&&!sel.down?sel:null,vivos=new Set(men);
  for(const m of[...fis.keys()])if(!vivos.has(m)||ocupado(m)||!(ve&&ve(m,1.5))&&(!j||hyp(m.x-j.x,m.z-j.z)>5||!m.jog&&!m.down&&(m.flee||!inimigo(m,4.5))))sair(m);
  const pr=m=>m.jog?-1e3:m.down?1e3:(ve?ve.dist(m):hyp(m.x-j.x,m.z-j.z))+(m.flee||!inimigo(m,3)?100:0);
  for(const w of W_)if(w.n>w.teto){const L=[...fis].filter(e=>e[1]===w).map(([m])=>[pr(m),m]).sort((a,b)=>b[0]-a[0]);for(const[,m]of L){if(w.n<=w.teto||m.jog)break;sair(m)}}
  if(!ve&&!j)return;
  let C=men.filter(m=>!m.fis&&!m.down&&!ocupado(m)&&!(simT-m.tErgueu<.7)&&!(m.trans&&m.trans.t<m.trans.dur)&&(ve?ve(m,.4):hyp(m.x-j.x,m.z-j.z)<3.5&&(m.jog||!m.flee&&inimigo(m,3))));if(!C.length)return;
  C=C.map(m=>[pr(m),m]).sort((a,b)=>a[0]-b[0]);if(!ve)C=C.slice(0,Math.max(0,6-fis.size));
  // sem lugar: quem caiu há 3 s, ou saiu da tela sem luta, cede a vez a quem está lutando
  const ruins=[...fis.keys()].map(m=>[pr(m),m]).filter(([p,m])=>p>=100&&(m.down?simT-(m.fis.tQueda??=simT)>3:!ve||!ve(m,0))).sort((a,b)=>b[0]-a[0]);
  for(const[p,m]of C){let w=lugar(m);if(!w&&(p<100||m.jog)&&ruins.length){sair(ruins.shift()[1]);w=lugar(m)}if(!w)break;entrar(m,w)}}
 function ficha(m,i){const o={i,x:m.x,z:m.z,yaw:m.yaw,vx:m.vx||0,vz:m.vz||0,team:m.team,down:!!m.down,flee:!!m.flee,morto:m.chao==='morto',seg:m.seg||null,st:m.st,armadura:armDe(m),esc:m.esc?1:0};return o}
 function fichaFis(m,i){const o=ficha(m,i),u=m.fisU,f=m.fis;o.eu=1;o.vivo=!(m.chao==='morto'||m.chao==='ko'||m.chao==='cai'&&m.depois!=='consciente');o.arma=m.sa?m.sa.tipo:null;o.sacada=!!m.sa?.sacada;o.larga=!!m.larga;
  o.stun=m.stun||0;o.ko=m.ko||0;o.stam=m.stam;o.fadiga=m.fadiga?{...m.fadiga}:null;o.ff={...m.ff};o.sofre=m.sofre||0;o.colado=m.colado||0;o.encolhe=m.encolhe||0;o.viraCab=m.viraCab||0;o.qdx=m.qdx;o.qdz=m.qdz;o.dg=m.dg?[...m.dg]:null;o.armadura=armDe(m);o.press=m.press||0;o.fear=m.fear||0;o.experiencia=m.experiencia;o.furia=furiaDe(m);o.riste=emRiste(m);o.posto=posto(m);o.recua=m.recua||0;o.giraV=m.giraV||0;o.an=andarDe(m);o.corre=!!(m.caca||m.flanco&&!inimigoFirme(m,m.alc+.6));
  o.dor=m.maosDor&&m.maosDor.length?m.maosDor.map(t=>({lado:t.lado,sai:!!t.sai,u:t.u,b:t.b,p:t.p,n:t.n})):null;
  if(m.jog){o.jog=1;o.J={...m.J};o.vj=vontadeJog(m);o.jr=jogRumo(m)}
  if(u){m.x=u.x+u.vx*querDt;m.z=u.z+u.vz*querDt;m.vx=u.vx;m.vz=u.vz;m.yaw=u.yaw}   // o corpo está onde a física o levou, não onde a caixa o levaria
  return o}
 function coleta(dt){querDt=dt;escolhe();const idx=new Map(men.map((m,i)=>[m,i]));quer=new Map();for(const m of fis.keys())quer.set(m,fichaFis(m,idx.get(m)));if(!faltam)envia()}
 function envia(){const dt=querDt,idx=new Map(men.map((m,i)=>[m,i]));const por=W_.map(()=>[]);for(const[m,w]of fis)por[w.k].push(m);
  for(const w of W_){const L=por[w.k];if(!L.length&&!w.suja||!w.pronto)continue;w.suja=false;const R=[],B=[];
   for(const m of L){const r=quer.get(m);if(m.fisU){r.x=m.fisU.x;r.z=m.fisU.z}R.push(r);if(m.fis.novo){m.fis.novo=false;r.gol=golpeAtual(m);R[R.length-1].b=B.length;B.push(bake(poseDe(m)).M)}}
   if(L.length)for(const o of men){if(fis.get(o)===w)continue;let d=1e9;for(const m of L){const a=o.x-m.x,b=o.z-m.z,e=a*a+b*b;if(e<d)d=e}if(d>R_VIZ*R_VIZ)continue;
    const r=ficha(o,idx.get(o));if(!o.down&&d<R_CAIXAS*R_CAIXAS){r.b=B.length;B.push(o.fisM||ossosDe(o))}R.push(r)}
   const ossos=new Float32Array(B.length*F16);B.forEach((M,i)=>{for(let b=0;b<NB;b++)if(M[b])for(let k=0;k<16;k++)ossos[i*F16+b*16+k]=M[b][k]});
   w.ocupado=true;faltam++;w.w.postMessage({era,seq:++seq,dt,R,ossos},[ossos.buffer])}
  quer=null}
 function recebe(w,q){
  // quantos homens este núcleo aguenta sem passar do tempo de um passo (33 ms). Quem está na tela trocar de corpo aparece:
  // perto do limite só para de entrar gente; alguém só sai se o passo estourar
  w.carga+=(q.ms-w.carga)*.2;if(++w.desde>=10&&w.n){if(w.carga>33){w.teto=Math.max(1,Math.min(w.teto,w.n)-1);w.desde=-10}else if(w.carga>28)w.teto=Math.min(w.teto,w.n)
   else if(w.carga<22&&w.n>=w.teto){w.teto++;w.desde=0}}
  q.H.forEach((r,i)=>{const m=men[r.i];if(!m||fis.get(m)!==w)return;if(r.fora){m.fisM=null;sair(m);return}
   m.x=r.x;m.z=r.z;m.vx=r.vx;m.vz=r.vz;m.yaw=r.yaw;m.fisU={x:r.x,z:r.z,vx:r.vx,vz:r.vz,yaw:r.yaw};m.fis.caido=r.caido;m.fis.ia.st=r.st;m.seg=r.seg;
   const M=bake(poseDe(m)).mdl.slice(),o=i*F16,pega=b=>Array.from(q.ossos.subarray(o+b*16,o+b*16+16));for(const b of OSSOS)M[b]=pega(b);if(r.bArma)M[r.bArma]=pega(r.bArma);if(r.esc&&m.esc)M[24]=pega(24);acertaFisico(m,M);m.fisM=M;
   if(r.caido>0&&!m.down)cair(m,'tomba','consciente',null);   // a física derrubou: para a caixa também é queda
   if(r.pousou&&m.down&&(m.chao==='consciente'||m.chao==='arrasta'||m.chao==='levanta'))sair(m)});   // parado no chão: a caixa faz gemer, arrastar e levantar
  for(const f of q.feridas){const o=men[f.o],m=men[f.m];if(!o||!m||o.chao==='morto')continue;
   const res=ferir(o,m,{p:f.p,b:f.b},f.tipo,f.E,f.costas);if(o.team===m.team)stats.amigos++;else stats.acertos++;stats.golpes1=(stats.golpes1||0)+1;stats.fisAcertos=(stats.fisAcertos||0)+1;
   if(f.E>=15)evento(f.p,`${f.nome} (${f.tipo==='furo'?'ponta':f.tipo==='corte'?'gume':'pancada'}): ${f.E|0} J → ${res}`,'#fd6')}}
 const api={fis,W_,limpar,sair,morto:false,get esperando(){return!!quer},get ms(){return W_.reduce((a,w)=>Math.max(a,w.n?w.carga:0),0)},
  get nucleos(){return W_.filter(w=>w.n).length},passo(dt){if(!api.morto)coleta(dt)}};
 return api}
