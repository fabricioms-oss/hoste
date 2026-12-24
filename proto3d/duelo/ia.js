// Adversário: não tem golpe pronto nem animação. Decide só para onde a mão vai e para onde a arma aponta, e para onde
// os pés andam (o mesmo que o mouse e o teclado fazem para o jogador). O corpo, a força, a inércia e o choque são os
// mesmos de qualquer homem (fisica.js). Golpes do Liechtenauer/Fiore: de cima dos dois lados, de lado, de baixo, ponta.
import {V,Q,v3,q4} from './fisica.js?v=ml5';
const {add,sub,sc,dot,len,nrm}=V;

// preparo (onde a mão e a lâmina ficam antes) e golpe (por onde a mão passa e para onde a lâmina vai), no espaço do rumo
// x local + = esquerda do homem
export const GOLPES={
 cimaD:{nome:'de cima (direita)',prep:{m:[-.28,1.62,.12],a:[-.35,.75,-.55]},golpe:{m:[.18,1.0,.5],a:[.35,-.35,.85]},alvo:'cabeca'},
 cimaE:{nome:'de cima (esquerda)',prep:{m:[.22,1.62,.12],a:[.35,.75,-.55]},golpe:{m:[-.22,1.0,.5],a:[-.35,-.35,.85]},alvo:'cabeca'},
 ladoD:{nome:'de lado (direita)',prep:{m:[-.42,1.32,.1],a:[-.95,.25,-.2]},golpe:{m:[.32,1.3,.45],a:[.9,.1,.45]},alvo:'cabeca'},
 ladoE:{nome:'de lado (esquerda)',prep:{m:[.36,1.32,.1],a:[.95,.25,-.2]},golpe:{m:[-.34,1.3,.45],a:[-.9,.1,.45]},alvo:'peito'},
 baixoD:{nome:'de baixo',prep:{m:[-.32,.88,.12],a:[-.55,-.45,-.45]},golpe:{m:[.15,1.42,.5],a:[.3,.85,.55]},alvo:'peito'},
 ponta:{nome:'estocada',prep:{m:[-.05,1.18,.18],a:[0,.12,1]},golpe:{m:[-.04,1.3,.85],a:[0,.05,1]},alvo:'peito',passo:1},
};
export const GUARDA={m:[-.08,1.22,.4],a:[0,.6,.8]};
// armas pesadas na ponta (malho, acha): o peso só embala de longe. Armação com a cabeça atrás do ombro (às costas), as
// mãos puxam para a frente e para baixo e a cabeça vem atrás num arco largo, passa pelo alvo e segue (Le Jeu de la Hache;
// marreta). Mão de trás na ponta do cabo; a da frente guia. Cada golpe: prep = mãos e direção da arma armada.
export const PESADOS={
 cimaD:{nome:'de cima, pesado',via:[-.05,1,.08],prep:{m:[-.2,1.58,-.02],a:[-.15,.45,-.88]},golpe:{m:[0,1.02,.5],a:[0,-.6,.8]},alvo:'cabeca'},
 cimaE:{nome:'de cima pela esquerda, pesado',via:[.05,1,.08],prep:{m:[.18,1.55,-.02],a:[.2,.45,-.87]},golpe:{m:[-.05,1.02,.5],a:[-.1,-.6,.8]},alvo:'cabeca'},
 ladoD:{nome:'de lado, pesado',via:[-.25,.15,.96],prep:{m:[-.36,1.3,-.02],a:[-.8,.3,-.52]},golpe:{m:[.22,1.15,.48],a:[.9,-.1,.42]},alvo:'cabeca'},
 ladoE:{nome:'de lado pela esquerda, pesado',via:[.25,.15,.96],prep:{m:[.32,1.3,-.02],a:[.8,.3,-.52]},golpe:{m:[-.25,1.15,.48],a:[-.9,-.1,.42]},alvo:'peito'},
 baixoD:{nome:'de baixo, pesado',via:[-.1,-.85,.5],prep:{m:[-.3,.92,-.02],a:[-.35,-.55,-.76]},golpe:{m:[.08,1.38,.5],a:[.2,.85,.5]},alvo:'peito'},
 ponta:{nome:'estocada com a cabeça',prep:{m:[-.08,1.12,.12],a:[0,.1,1]},golpe:{m:[-.05,1.26,.72],a:[0,.05,1]},alvo:'peito',passo:1}};
// arco num plano: da armação, pela direção de passagem (via: por cima, pelo lado, por baixo) e até o fim; a mira vai
// sempre um pouco à frente da arma nesse plano, para o peso não cortar caminho pelo lado
function rotEixo(v,n,a){const c=Math.cos(a),s=Math.sin(a);return add(add(sc(v,c),sc(V.cross(n,v),s)),sc(n,dot(n,v)*(1-c)))}
const angulo=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(nrm(a),nrm(b)))));
function miraArco(h,g,al,mF,t){
 // plano: contém a passagem (via) e a direção do alvo vista de onde as mãos vão bater; a cabeça passa pelo alvo e segue .7 rad
 const dT=nrm(sub(al,mF));let n=V.cross(g.via,dT);if(len(n)<.1)n=V.cross(g.prep.a,dT);n=nrm(n);
 let p=sub(g.prep.a,sc(n,dot(g.prep.a,n)));p=len(p)<.1?g.via:nrm(p);
 const ang=(a,b)=>Math.atan2(dot(V.cross(a,b),n),dot(a,b)),a1=ang(p,g.via),a2=ang(g.via,dT),tot=Math.abs(a1+a2)>.2?a1+a2+(h.arma.tipo==='acha'?.35:.7)*Math.sign(a1+a2):a1+a2;
 const q=q4(h.arma.b.rotation()),y=Q.rot(Q.yaw(-h.yawC),Q.rot(q,[0,1,0])),yp=sub(y,sc(n,dot(y,n))),sg=Math.sign(tot)||1;
 const sw=Math.max(-1.5,ang(p,yp)*sg),u0=Math.min(1,t/.36),u=Math.max(Math.min(1,Math.max(0,sw)/Math.abs(tot)),u0*u0*(3-2*u0));   // sw < 0: a arma ficou mais atrás que a armação pedida; a mira parte de onde ela está   // as mãos levam a cabeça: vão no tempo delas
 // as mãos acompanham o arco: sobem/abrem até a passagem (braços longos = raio grande) e só então puxam para baixo
 const mv=add(sc(add(g.prep.m,mF),.5),sc(nrm(g.via),.28)),m=u<.45?add(sc(g.prep.m,1-u/.45),sc(mv,u/.45)):add(sc(mv,1-(u-.45)/.55),sc(mF,(u-.45)/.55));
 // fora do plano (o braço torce a arma para o lado): a mira corrige a mais, como o punho que endireita o golpe
 const c=rotEixo(p,n,sg*Math.min(Math.abs(tot),sw+(h.arma.tipo==='acha'?1.6:.9)));
 return{mira:nrm(sub(c,sc(n,dot(y,n)))),m}}
// acha: haste longa (mãos no meio, ~1,2 kg na ponta a 0,7 m da mão da frente): armação menos às costas, cabeça mais alta
const ACHA={};function paraAcha(g){if(!g.via)return g;if(ACHA[g.nome])return ACHA[g.nome];const k=.5;
 return ACHA[g.nome]={...g,prep:{m:g.prep.m,a:nrm(add(sc(nrm(g.prep.a),1-k),sc(g.via,k)))}}}
const guardaDe=h=>pesada(h)?{m:h.arma.A.guarda.m,a:h.arma.A.guarda.d}:GUARDA;
export {paraAcha};
const pesada=h=>h.arma&&(h.arma.tipo==='malho'||h.arma.tipo==='acha');

export function novaIA(h,o,{nivel=.6}={}){return{h,o,st:'guarda',t:0,esp:.5+Math.random(),golpe:null,nivel,lado:Math.random()<.5?1:-1,reac:0}}

function local(h,p){const pc=v3(h.b.peito.translation()),q=Q.yaw(-h.yawC);return Q.rot(q,[p[0]-pc[0],p[1],p[2]-pc[2]])}
function pontaDe(h){const a=h.arma;if(!a)return null;const p=v3(a.b.translation()),q=q4(a.b.rotation());return add(p,Q.rot(q,[0,a.A.ponta,0]))}
function velPonta(h){const a=h.arma;if(!a)return 0;const w=v3(a.b.angvel()),v=v3(a.b.linvel()),q=q4(a.b.rotation());return len(add(v,V.cross(w,Q.rot(q,[0,a.A.ponta-.4,0]))))}

// ameaça: ponta do outro rápida e perto da minha cabeça/peito → aparo (pôr a lâmina no caminho)
export function ameaca(h,o){if(!o||!o.arma||o.caido>0)return null;const pt=pontaDe(o),vp=velPonta(o),cab=v3(h.b.cabeca.translation());
 const d=len(sub(pt,cab));if(vp>5&&d<1.5)return{pt,vp,d};return null}
export function aparo(h,o,am){const pl=local(h,am.pt),x=Math.max(-.35,Math.min(.35,pl[0]*.6)),y=Math.max(1.05,Math.min(1.65,pl[1]));
 // lâmina atravessada entre a ponta dele e a minha cabeça, inclinada para cima do lado de onde vem
 return{m:[x*.6,y-.05,.38],a:nrm([x>0?-.7:.7,.65,.35])}}

export function passoIA(ia,dt){const h=ia.h,o=ia.o;ia.t+=dt;h.olhar=(ia.st==='prep'||ia.st==='golpe')&&ia.golpe&&o&&o.b?v3(o.b[ia.golpe.alvo].translation()):null;h.fio=ia.st==='prep'&&ia.golpe&&!ia.golpe.passo?sub(ia.golpe.golpe.a,ia.golpe.prep.a):null;   // já arma com o fio virado para o lado do golpe
 if(h.caido>0){h.quer.vx=h.quer.vz=0;return}
 if(!o||o.caido>0&&o.consc<.25){h.alvoMao=GUARDA.m;h.mira=GUARDA.a;h.quer.vx=h.quer.vz=0;return}
 const po=v3(o.b.pelve.translation()),ph=v3(h.b.pelve.translation()),d=sub(po,ph);d[1]=0;const dist=len(d),dir=nrm(d);
 h.quer.yaw=Math.atan2(dir[0],dir[2]);h.alvo=o;
 // pés: fica na distância da arma, de lado de vez em quando; avança no golpe, recua depois
 const al=(h.arma&&h.arma.A.alc)||1.55,ideal=ia.st==='golpe'?al*.7:ia.st==='prep'?al*.85:al,lado=[dir[2],0,-dir[0]];
 let v=sc(dir,Math.max(-1,Math.min(1,(dist-ideal)*1.6)));
 if(ia.st==='guarda'&&dist<al+.65)v=add(v,sc(lado,.35*ia.lado*Math.sin(ia.t*.7)));
 if(ia.golpe&&ia.st==='golpe')v=add(v,sc(dir,ia.golpe.passo?.8:.5));   // todo golpe entra com o passo
 h.quer.vx=v[0];h.quer.vz=v[2];
 // defesa primeiro (com o tempo de reação)
 const am=ia.st!=='golpe'?ameaca(h,o):null;
 if(am){ia.reac+=dt;if(ia.reac>.18-.08*ia.nivel){const p=aparo(h,o,am);h.alvoMao=p.m;h.mira=p.a;ia.st='apara';ia.t=0}return}else ia.reac=0;
 if(ia.st==='apara'&&ia.t>.35){ia.st='guarda';ia.t=0;ia.esp=.2+Math.random()*.5}
 if(ia.st==='guarda'){const Gd=guardaDe(h);h.alvoMao=Gd.m;h.mira=Gd.a;
  if(ia.t>ia.esp&&dist<al+.35){const G_=pesada(h)?PESADOS:GOLPES,ks=Object.keys(G_),k=ks[Math.random()*ks.length|0];ia.golpe=G_===PESADOS&&h.arma.tipo==='acha'?paraAcha(G_[k]):G_[k];ia.st='prep';ia.t=0}}
 else if(ia.st==='prep'){h.alvoMao=ia.golpe.prep.m;h.mira=ia.golpe.prep.a;if(pesada(h)){// só solta quando a cabeça já está atrás (ou cansou de esperar)
   const q=q4(h.arma.b.rotation()),y=Q.rot(Q.yaw(-h.yawC),Q.rot(q,[0,1,0]));if(ia.t>.3&&dot(y,nrm(ia.golpe.prep.a))>.8||ia.t>.75){ia.st='golpe';ia.t=0}}
  else if(ia.t>.32){ia.st='golpe';ia.t=0}}
 else if(ia.st==='golpe'){// a mão passa pelo alvo (cabeça ou peito dele, no espaço do meu rumo) e segue além
  const g=ia.golpe,alvoW=v3(o.b[g.alvo].translation()),al=local(h,alvoW),m=g.golpe.m.slice();
  m[0]+=Math.max(-.2,Math.min(.2,al[0]*.3));m[1]+=Math.max(-.2,Math.min(.2,(al[1]-1.4)*.4));m[2]=Math.max(m[2],.6);   // braços estendidos para ele
  // primeira metade: a lâmina aponta para o alvo (a mão vai até lá); depois segue a direção do golpe (passa através)
  const P_=pesada(h),tu=P_?.3:.2,u=Math.min(1,ia.t/tu),ab=nrm(sub(al,m)),mi=nrm(add(sc(ab,1-u),sc(g.golpe.a,u+.2)));
  if(P_&&g.via){const r=miraArco(h,g,al,m,ia.t);h.alvoMao=r.m;h.mira=r.mira}else{h.alvoMao=m;h.mira=mi}if(ia.t>(P_?.55:.38)){ia.st='volta';ia.t=0}}
 else if(ia.st==='volta'){// recuperação: a arma passou do alvo e segue no embalo; mão e lâmina voltam à guarda por um caminho
  // suave a partir de onde estão (não um salto de mola), mais devagar com arma pesada
  const Gd=guardaDe(h),T_=pesada(h)?.4:.35;if(ia.t<=dt*1.5||!ia.vde){const md=h.b.maoD.translation(),q=q4(h.arma?h.arma.b.rotation():h.b.maoD.rotation());
   ia.vde={m:local(h,[md.x,md.y,md.z]),a:h.arma?Q.rot(Q.yaw(-h.yawC),Q.rot(q,[0,1,0])):Gd.a}}
  const u=Math.min(1,ia.t/T_),w=u*u*(3-2*u);h.alvoMao=add(sc(ia.vde.m,1-w),sc(Gd.m,w));h.mira=nrm(add(sc(ia.vde.a,1-w),sc(Gd.a,w)));
  if(ia.t>T_+.05){ia.vde=null;ia.st='guarda';ia.t=0;ia.esp=.4+Math.random()*(1.4-ia.nivel)}}
}
export {pontaDe,velPonta,local};
