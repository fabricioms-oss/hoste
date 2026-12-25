'use strict';
// Um núcleo do corpo físico: roda duelo/ponte.js para os homens que a caixa mandar (corpos.js). Aqui os homens são cópias
// com só o que a física usa; quem decide, fere e desenha é a caixa.
try{importScripts('../js/nomes.js')}catch(e){importScripts('nomes.js')}
importScripts('fichas.js?v=marcha12a','corpo.js?v=marcha12a','caixa.js?v=marcha12a');   // daqui só se usam contas puras: caixas da malha, braço, mão na ferida
const copias=new Map(),F16=NB*16;let lista=[],mand=new Set(),feridas=[],minhaEra=-1,ponte=null,fila=Promise.resolve();
const osso=m=>({M:m.B,mdl:m.B});
const api={men:()=>lista,mandados:()=>mand,stats:()=>({}),jogador:()=>null,sel:()=>null,simT:()=>0,CBOX,CESC,poseDe:m=>m,bake:osso,toW,armDe:m=>m.armadura,
 vontadeJog:m=>m.vj,jogRumo:m=>m.jr,emRiste:m=>m.riste,posto:m=>m.posto,toque:toqueDe,braco:bracoAte,evento(){},
 ferir(o,m,c,tipo,E,costas){feridas.push({o:o.i,m:m.i,p:c.p,b:c.b,tipo,E,costas,nome:m.fis.arma.A.nome});return''}};
const pronta=import('./duelo/vendor/rapier.mjs').then(R=>import('./duelo/ponte.js?v=marcha12a').then(P=>P.criarPonte(R.default,api))).then(p=>{ponte=p;postMessage({pronto:true})}).catch(e=>postMessage({falha:String(e&&e.message||e)}));
const ARMA_OSSO={acha:12,espada:19,adaga:20,malho:21,lanca:23};
onmessage=e=>{const q=e.data,t0=performance.now();if(!ponte)return;
 if(q.era!==minhaEra){ponte.limpar();copias.clear();minhaEra=q.era}
 lista=[];mand=new Set();feridas=[];const vistos=new Set();
 for(const r of q.R){let m=copias.get(r.i);if(!m)copias.set(r.i,m={});const{b,arma,morto,dor,...resto}=r,yaw=m.yaw;Object.assign(m,resto);
  if(r.eu){if(!m.fis)m.seg=r.seg;m.sa=arma?{tipo:arma,sacada:r.sacada}:null;m.maosDor=dor;mand.add(m)}
  m.chao=morto?'morto':null;if(b!=null){const M=[];for(let k=0;k<NB;k++)M.push(q.ossos.subarray(b*F16+k*16,b*F16+k*16+16));m.B=M}
  vistos.add(r.i);lista.push(m)}
 ponte.passo(q.dt);
 for(const i of copias.keys())if(!vistos.has(i))copias.delete(i);
 const M_=[...mand],ossos=new Float32Array(M_.length*F16),H=M_.map((m,i)=>{const h=m.fis;if(!h||!m.fisM)return{i:m.i,fora:true};
  m.fisM.forEach((B,b)=>{if(B)ossos.set(B,i*F16+b*16)});
  return{i:m.i,x:m.x,z:m.z,vx:m.vx,vz:m.vz,yaw:m.yaw,caido:h.caido,pousou:!!h.pousou,st:h.ia.st,seg:m.seg,esc:h.escudo?1:0,bArma:h.arma?ARMA_OSSO[h.arma.tipo]:0}});
 postMessage({era:q.era,seq:q.seq,ms:performance.now()-t0,H,ossos,feridas},[ossos.buffer])};
