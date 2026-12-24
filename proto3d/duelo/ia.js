// Adversário: não tem golpe pronto nem animação. Decide só para onde a mão vai e para onde a arma aponta, e para onde
// os pés andam (o mesmo que o mouse e o teclado fazem para o jogador). O corpo, a força, a inércia e o choque são os
// mesmos de qualquer homem (fisica.js). Golpes do Liechtenauer/Fiore: de cima dos dois lados, de lado, de baixo, ponta.
import {V,Q,v3,q4} from './fisica.js?v=dor2';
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

export function passoIA(ia,dt){const h=ia.h,o=ia.o;ia.t+=dt;h.fio=ia.st==='prep'&&ia.golpe&&!ia.golpe.passo?sub(ia.golpe.golpe.a,ia.golpe.prep.a):null;   // já arma com o fio virado para o lado do golpe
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
 if(ia.st==='guarda'){h.alvoMao=GUARDA.m;h.mira=GUARDA.a;
  if(ia.t>ia.esp&&dist<al+.35){const ks=Object.keys(GOLPES),k=ks[Math.random()*ks.length|0];ia.golpe=GOLPES[k];ia.st='prep';ia.t=0}}
 else if(ia.st==='prep'){h.alvoMao=ia.golpe.prep.m;h.mira=ia.golpe.prep.a;if(ia.t>.32){ia.st='golpe';ia.t=0}}
 else if(ia.st==='golpe'){// a mão passa pelo alvo (cabeça ou peito dele, no espaço do meu rumo) e segue além
  const g=ia.golpe,alvoW=v3(o.b[g.alvo].translation()),al=local(h,alvoW),m=g.golpe.m.slice();
  m[0]+=Math.max(-.2,Math.min(.2,al[0]*.3));m[1]+=Math.max(-.2,Math.min(.2,(al[1]-1.4)*.4));m[2]=Math.max(m[2],.6);   // braços estendidos para ele
  // primeira metade: a lâmina aponta para o alvo (a mão vai até lá); depois segue a direção do golpe (passa através)
  const u=Math.min(1,ia.t/.2),ab=nrm(sub(al,m)),mi=nrm(add(sc(ab,1-u),sc(g.golpe.a,u+.2)));
  h.alvoMao=m;h.mira=mi;if(ia.t>.38){ia.st='volta';ia.t=0}}
 else if(ia.st==='volta'){h.alvoMao=GUARDA.m;h.mira=GUARDA.a;if(ia.t>.35){ia.st='guarda';ia.t=0;ia.esp=.4+Math.random()*(1.4-ia.nivel)}}
}
export {pontaDe,velPonta,local};
