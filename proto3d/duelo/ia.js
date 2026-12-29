// Adversário: não tem golpe pronto nem animação. Decide só para onde a mão vai e para onde a arma aponta, e para onde
// os pés andam (o mesmo que o mouse e o teclado fazem para o jogador). O corpo, a força, a inércia e o choque são os
// mesmos de qualquer homem (fisica.js). Golpes do Liechtenauer/Fiore: de cima dos dois lados, de lado, de baixo, ponta.
import {V,Q,v3,q4} from './fisica.js?v=manobra1';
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
// lança com escudo (Matthew 2012; vasos áticos): por cima da borda, no rosto e no peito; por baixo, pela direita do escudo. alt = quanto acima do segmento mirado
export const LANCEIRO={
 cimaRosto:{nome:'por cima, no rosto',lanca:1,prep:{m:[-.29,1.66,-.12],a:[.05,-.05,1]},golpe:{m:[-.2,1.56,.5],a:[.05,-.05,1]},alvo:'cabeca',alt:0,passo:1},
 cimaPeito:{nome:'por cima da borda, no peito',lanca:1,prep:{m:[-.28,1.68,-.1],a:[.05,-.2,1]},golpe:{m:[-.2,1.55,.5],a:[.05,-.2,1]},alvo:'peito',alt:.05,passo:1},
 cimaPerna:{nome:'de cima para baixo, na coxa',lanca:1,prep:{m:[-.29,1.64,-.06],a:[.05,-.5,.85]},golpe:{m:[-.2,1.45,.5],a:[.05,-.5,.85]},alvo:'pelve',alt:-.3,passo:1},
 baixo:{nome:'por baixo, no ventre',lanca:1,prep:{m:[-.32,1,-.14],a:[.1,.05,1]},golpe:{m:[-.22,1.08,.45],a:[.1,.05,1]},alvo:'pelve',alt:.05,passo:1}};
export const ESCUDADA={nome:'escudada',lanca:1,escudada:1,prep:{m:[-.27,1.58,.05],a:[0,0,1]},golpe:{m:[-.27,1.58,.1],a:[0,0,1]},alvo:'peito',alt:0,passo:1};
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
// canhoto: guarda e golpes espelhados (x → −x); a mão que guia continua a do lado da guarda da arma
const ESP=new Map(),mx=v=>v&&[-v[0],v[1],v[2]];
function espelha(g){if(!g)return g;let e=ESP.get(g);if(!e){e={...g,nome:g.nome+' (canhoto)',via:mx(g.via),prep:{m:mx(g.prep.m),a:mx(g.prep.a)},golpe:{m:mx(g.golpe.m),a:mx(g.golpe.a)}};if(g.base)e.base=g.base;ESP.set(g,e)}return e}
const guardaDe=h=>{if(h.gd&&h.gd.tipo===(h.arma&&h.arma.tipo))return h.gd;   // a guarda do próprio homem: nasce da pose em que ele estava (ponte.js)
 const g=pesada(h)?{m:h.arma.A.guarda.m,a:h.arma.A.guarda.d}:GUARDA;return h.canhoto?{m:mx(g.m),a:mx(g.a)}:g};
// o mesmo golpe do outro lado (finta: arma de um lado e corta do outro)
const LADO={cimaD:'cimaE',cimaE:'cimaD',ladoD:'ladoE',ladoE:'ladoD'};
export {paraAcha,espelha};
const pesada=h=>h.arma&&(h.arma.tipo==='malho'||h.arma.tipo==='acha');
// jeito de cada golpe: quanto arma (carga: mais caminho para acelerar, mais energia, mais tempo à mostra), quanto do corpo
// põe atrás (peso: braço estendido, passo, punho travado; lento para voltar), se chicoteia (força tarde, pico no fim do arco)
// ou conduz (força constante, curto), e se puxa o gume (corte de arrasto, bom contra pano e carne, inútil contra malha).
// Sai do espaço (aperto da multidão), da distância, da armadura dele, do fôlego e do medo de cada homem.
function jeito(h,o,dist,al,ponta){
 const ap=h.aperto||0,med=h.medo||0,fol=h.folego??1,arm=o.armadura||'nenhuma',perto=Math.max(0,Math.min(1,(al*.85-dist)/(al*.4)));
 let carga=(.3+.7*Math.random())*(1-.75*ap)*(1-.6*perto)*(.45+.55*fol)*(1-.5*med);
 let peso=Math.max(0,Math.min(1,(arm==='placa'?.85:arm==='malha'?.7:.45)+.35*(Math.random()-.5)))*(1-.5*ap)*(.5+.5*fol)*(1-.3*med);
 const puxa=ponta?0:arm==='nenhuma'?(Math.random()<.6?.5+.5*Math.random():0):arm==='malha'?0:.25*Math.random();
 return{carga,peso,chicote:!ponta&&carga>.45,puxa,trava:peso>.65||arm==='placa'&&!puxa}}
// placa: gume não entra, procura a ponta; de perto não há braço para armar; de longe só a ponta alcança
function escolhe(h,o,dist,al){if(h.arma&&h.arma.tipo==='lanca'){if(dist<1.35)return ESCUDADA;const r=Math.random();return h.riste||h.naFila?LANCEIRO[r<.45?'cimaRosto':r<.85?'cimaPeito':'cimaPerna']:LANCEIRO[r<.33?'cimaRosto':r<.6?'cimaPeito':r<.72?'cimaPerna':'baixo']}
 if(h.esc&&dist<.95&&Math.random()<.35)return ESCUDADA;
 const G_=pesada(h)?PESADOS:GOLPES,ks=Object.keys(G_),arm=o.armadura||'nenhuma';
 // pegada curta (meia-espada, meia-haste): golpe curto e de ponta, sem braço para armar
 const pP=h.curta?.7:arm==='placa'?.5:dist>al*1.05?.45:arm==='malha'?.25:.12;const k=Math.random()<pP?'ponta':ks.filter(x=>x!=='ponta')[Math.random()*(ks.length-1)|0];
 let g=G_===PESADOS&&h.arma.tipo==='acha'?paraAcha(G_[k]):G_[k];g=h.canhoto?espelha(g):g;g.chave=g.chave||k;return g}
const alcanceDe=(al,J,h)=>al*(.78+.22*J.peso+.12*J.carga)*(h&&h.curta?.62:1);
// a armação na medida da carga: entre a guarda e a armação inteira (e um pouco além quando carrega tudo)
function armacao(h,g,J){if(g.lanca)return{g,m:g.prep.m,a:g.prep.a};const Gd=guardaDe(h),K=pesada(h)?.85+.35*J.carga:.45+.75*J.carga;return{g,m:add(Gd.m,sc(sub(g.prep.m,Gd.m),K)),a:nrm(add(Gd.a,sc(sub(g.prep.a,Gd.a),K)))}}   // arma pesada na ponta só embala armada às costas: a carga muda pouco a armação

export function novaIA(h,o,{nivel=.6}={}){return{h,o,st:'guarda',t:0,esp:.5+Math.random(),golpe:null,nivel,lado:Math.random()<.5?1:-1,reac:0}}

function local(h,p){const pc=v3(h.b.peito.translation()),q=Q.yaw(-h.yawC);return Q.rot(q,[p[0]-pc[0],p[1],p[2]-pc[2]])}
const alvoLanca=(o,g,h)=>{const p=local(h,v3(o.b[g.alvo].translation()));p[1]+=g.alt;return p};
const miraLanca=(h,o,g)=>{const p=h.b.maoD.translation(),d=sub(alvoLanca(o,g,h),local(h,[p.x,p.y,p.z]));return d[2]>.5?nrm(d):g.prep.a};
export{miraLanca};
function pontaDe(h){const a=h.arma;if(!a)return null;const p=v3(a.b.translation()),q=q4(a.b.rotation());return add(p,Q.rot(q,[0,a.A.ponta,0]))}
// Rapier dá a velocidade do centro de massa, que pode estar fora da origem do cabo.
function velocidade(b,p){return add(v3(b.linvel()),V.cross(v3(b.angvel()),sub(p,v3(b.worldCom()))))}
function velPonta(h){return h.arma?len(velocidade(h.arma.b,pontaDe(h))):0}

// Previsão curta para decidir a guarda. Só o contato físico decide se acertou.
export function ameaca(h,o){
 if(!o||!o.arma||o.caido>0)return null;
 const b=o.arma.b,p=pontaDe(o),eixo=Q.rot(q4(b.rotation()),[0,1,0]);
 let melhor=null;
 for(const recuo of [0,Math.min(.36,Math.abs(o.arma.A.ponta)*.45)]){
  const ponto=sub(p,sc(eixo,recuo)),v=velocidade(b,ponto);
  for(const alvo of [h.b.cabeca,h.b.peito]){
   const r=sub(v3(alvo.translation()),ponto),vr=sub(v,v3(alvo.linvel())),v2=dot(vr,vr),aproxima=dot(r,vr);
   if(v2<9||aproxima<=0||dot(r,r)>3.24)continue;
   const t=Math.min(.22,aproxima/v2),erro=len(sub(r,sc(vr,t)));
   if(erro>(alvo===h.b.peito?.47:.37)||melhor&&melhor.t<=t)continue;
   melhor={pt:add(ponto,sc(vr,t*.55)),vp:Math.sqrt(v2),d:len(r),t};
  }
 }
 return melhor
}
export function aparo(h,o,am){const pl=local(h,am.pt),x=Math.max(-.35,Math.min(.35,pl[0]*.6)),y=Math.max(1.05,Math.min(1.65,pl[1]));
 // lâmina atravessada entre a ponta dele e a minha cabeça, inclinada para cima do lado de onde vem
 return{m:[x*.6,y-.05,.38],a:nrm([x>0?-.7:.7,.65,.35])}}

// o corpo inteiro no golpe: armando, a cintura e as costas torcem para trás e os joelhos dobram (o peso vai para a perna de
// trás); golpeando, as pernas estendem e a cintura abre primeiro. Quem move são os músculos de fisica.js (pelve, ventre, peito)
function corpoTodo(ia,dt){const h=ia.h,g=ia.golpe,J=ia.J,f=ia.st==='prep'?-1:ia.st==='golpe'?1:0;let gx=0,ag=0;
 if(f&&g){const lado=g.passo?1:Math.sign(g.golpe.m[0]-g.prep.m[0])||1,q=.6+.4*(J?J.peso:.5);gx=f*lado*(f<0?.3:.34)*q*(1-.5*(h.aperto||0));ag=f<0?.085*q:Math.max(0,.03-ia.t*.1)}
 h.giroExtra=(h.giroExtra||0)+(gx-(h.giroExtra||0))*Math.min(1,dt*(f>0?16:f<0?9:5));h.carrega=(h.carrega||0)+(ag-(h.carrega||0))*Math.min(1,dt*(f>0?14:8))}
// finta (Zwerchhau, Krumphau): o golpe armado de um lado vira para o outro quando ele já foi aparar; só uma vez por golpe,
// só no começo (depois o embalo não deixa) e mais em quem tem mais treino. A arma faz a curva de verdade: o que muda é o alvo
function finta(ia,o,dt){const g=ia.golpe,k=g&&g.chave;if(!k||!LADO[k]||ia.finta)return;
 // planejada: o golpe começa de verdade e no começo vira (provoca o aparo); reativa: ele já foi aparar
 const apara=o.ia&&o.ia.st==='apara';if(ia.st==='golpe'&&ia.t>.14)return;
 if(apara){if(Math.random()>(.35+.5*ia.nivel)*dt*12)return}else if(!(ia.fintaPlano&&ia.st==='golpe'&&ia.t>.06))return;
 const G_=pesada(ia.h)?PESADOS:GOLPES;let n=G_[LADO[k]];if(G_===PESADOS&&ia.h.arma.tipo==='acha')n=paraAcha(n);if(ia.h.canhoto)n=espelha(n);n.chave=LADO[k];
 ia.golpe=n;ia.finta=1;ia.pr=armacao(ia.h,n,ia.J);if(ia.st==='golpe'){ia.st='prep';ia.t=.12}CONT.fintas++}
export const CONT={fintas:0};
export function passoIA(ia,dt){const h=ia.h,o=ia.o;ia.t+=dt;corpoTodo(ia,dt);h.olhar=(ia.st==='prep'||ia.st==='golpe')&&ia.golpe&&o&&o.b?v3(o.b[ia.golpe.alvo].translation()):null;h.fio=ia.st==='prep'&&ia.golpe&&!ia.golpe.passo?sub(ia.golpe.golpe.a,ia.golpe.prep.a):null;if(ia.st!=='golpe'){h.empenho=1;h.punho=1;h.trava=false}   // já arma com o fio virado para o lado do golpe
 if(h.caido>0){h.quer.vx=h.quer.vz=0;return}
 if(!o||o.caido>0&&o.consc<.25){const Gd=guardaDe(h);h.alvoMao=Gd.m;h.mira=Gd.a;h.giroExtra=(h.giroExtra||0)*Math.exp(-dt*6);h.carrega=(h.carrega||0)*Math.exp(-dt*6);h.quer.vx=h.quer.vz=0;return}
 const po=v3(o.b.pelve.translation()),ph=v3(h.b.pelve.translation()),d=sub(po,ph);d[1]=0;const dist=len(d),dir=nrm(d);
 h.quer.yaw=Math.atan2(dir[0],dir[2]);h.alvo=o;h.escudada=ia.golpe&&ia.golpe.escudada?ia.st==='golpe'?1:ia.st==='prep'?-1:0:0;
 // pés: fica na distância da arma, de lado de vez em quando; entra só se faltar alcance
 const al=(h.arma&&h.arma.A.alc)||1.55,ideal=ia.J&&(ia.st==='golpe'||ia.st==='prep'||ia.plano)?alcanceDe(al,ia.J,h)*.92:al*(h.curta?.62:1),lado=[dir[2],0,-dir[0]];
 let v=sc(dir,Math.max(-1,Math.min(1,(dist-ideal)*1.6)));
 if(ia.st==='guarda'&&dist<al+.65)v=add(v,sc(lado,h.gira?-h.gira:h.gira===undefined?.35*ia.lado*Math.sin(ia.t*.7):0));   // h.gira: passo lateral decidido na caixa (giroLateral)
 if(ia.golpe&&ia.st==='golpe'){
  const falta=Math.max(0,dist-ideal),u=Math.min(1,ia.t/.24);
  v=add(v,sc(dir,Math.min(falta*3,ia.golpe.passo?.8:.2+.5*ia.J.peso)*Math.sin(Math.PI*u)));
 }
 h.quer.vx=v[0];h.quer.vz=v[2];
 // defesa primeiro (com o tempo de reação)
 const am=ia.st!=='golpe'||h.esc?ameaca(h,o):null;if(h.esc)h.vem=am?local(h,am.pt):null;   // com escudo, quem apara é ele
 if(am&&!h.esc){ia.reac+=dt;if(ia.reac>(ia.st==='guarda'?.10:.17)-.06*ia.nivel){const p=aparo(h,o,am);h.alvoMao=p.m;h.mira=p.a;ia.st='apara';ia.t=0;ia.plano=0}return}else ia.reac=0;
 if(ia.st==='apara'&&ia.t>.35){ia.st='guarda';ia.t=0;ia.esp=.2+Math.random()*.5}
 if(ia.st==='guarda'){const Gd=guardaDe(h);h.alvoMao=Gd.m;h.mira=Gd.a;
  // decide o golpe antes e entra na distância dele: golpe leve e curto só de perto; pesado e carregado alcança mais
  if(ia.t>ia.esp*(1+.6*(h.medo||0))/(1+.8*(h.furia||0))&&dist<al+.7){if(!ia.plano){ia.golpe=escolhe(h,o,dist,al);ia.J=jeito(h,o,dist,al,!ia.golpe.via&&ia.golpe.passo);ia.pr=armacao(h,ia.golpe,ia.J);ia.plano=1;ia.fintaPlano=!h.curta&&Math.random()<.1+.2*ia.nivel}
   if(dist<alcanceDe(al,ia.J,h)+.12||ia.t>ia.esp+1.5){ia.plano=0;ia.st='prep';ia.t=0}}}
 else if(ia.st==='prep'){finta(ia,o,dt);if(!ia.J||!ia.pr||ia.pr.g!==ia.golpe){ia.J=ia.J&&ia.J.fixo?ia.J:jeito(h,o,dist,al,!ia.golpe.via&&ia.golpe.passo);ia.pr=armacao(h,ia.golpe,ia.J)}if(!ia.pr)ia.pr=armacao(h,ia.golpe,ia.J);const pr=ia.pr,c=ia.J.carga;h.alvoMao=pr.m;h.mira=pr.a;if(ia.golpe.lanca&&!ia.golpe.escudada)h.mira=miraLanca(h,o,ia.golpe);if(pesada(h)){// só solta quando a cabeça já está atrás (ou cansou de esperar)
   const q=q4(h.arma.b.rotation()),y=Q.rot(Q.yaw(-h.yawC),Q.rot(q,[0,1,0]));if(ia.t>.2+.15*c&&dot(y,pr.a)>.8||ia.t>.5+.35*c){ia.st='golpe';ia.t=0}}
  else if(ia.t>.2+.22*c){ia.st='golpe';ia.t=0}}
 else if(ia.st==='golpe'&&ia.golpe.lanca){// estocada reta: a mão vai pela linha até o alvo, a ponta não sai dela
  const g=ia.golpe;if(g.escudada){h.alvoMao=g.golpe.m;h.mira=g.golpe.a}else{const d=miraLanca(h,o,g),al=alvoLanca(o,g,h),a=h.arma.A;h.mira=d;h.alvoMao=add(sub(al,sc(d,a.ponta-a.peg[1])),sc(d,.18));h.empenho=.75+.35*ia.J.peso;h.punho=1.3;h.trava=true}
  if(ia.t>(g.escudada?.34:.36)){ia.st='volta';ia.t=0}}
 else if(ia.st==='golpe'){finta(ia,o,dt);if(ia.st!=='golpe')return;// a mão passa pelo alvo (cabeça ou peito dele, no espaço do meu rumo) e segue além
  const g=ia.golpe,J=ia.J,alvoW=v3(o.b[g.alvo].translation()),al=local(h,alvoW),m=g.golpe.m.slice();
  m[0]+=Math.max(-.2,Math.min(.2,al[0]*.3));m[1]+=Math.max(-.2,Math.min(.2,(al[1]-1.4)*.4));m[2]=Math.max(m[2],.55+.1*J.peso);   // braços estendidos para ele
  // primeira metade: a lâmina aponta para o alvo (a mão vai até lá); depois segue a direção do golpe (passa através)
  const P_=pesada(h),tu=P_?.3:.2,u=Math.min(1,ia.t/tu),ab=nrm(sub(al,m)),mi=nrm(add(sc(ab,1-u),sc(g.golpe.a,u+.2)));
  const T=P_?.48+.12*J.peso:.3+.1*J.peso,uT=Math.min(1,ia.t/T);
  // corte de arrasto: na segunda metade as mãos recolhem para trás ao longo do gume (serra), em vez de só empurrar
  if(J.puxa&&!P_)m[2]-=.4*J.puxa*Math.max(0,uT-.35);
  if(P_&&g.via){const r=miraArco(h,g,al,m,ia.t);h.alvoMao=r.m;h.mira=r.mira}else if(!P_&&ia.pr){
   // A ponta permanece na linha. No corte, o punho ganha espaço à frente antes de cruzar.
   const u=Math.min(1,ia.t/(g.passo?.13:.16)),w=u*u*(3-2*u);
   h.alvoMao=add(sc(ia.pr.m,1-w),sc(m,w));
   if(!g.passo)h.alvoMao[2]+=.09*4*w*(1-w);
   const linha=sub(al,h.alvoMao);
   h.mira=g.passo?(linha[2]>.14?nrm(linha):nrm(g.golpe.a)):mi
  }else{h.alvoMao=m;h.mira=mi}
  // chicote: braço solto no começo (o corpo gira primeiro e leva), força toda no fim; conduzido: força igual do começo ao fim
  h.empenho=P_?(J.chicote&&uT<.25?.8:1):(.6+.4*J.peso)*(J.chicote?(uT<.35?.55:1):.85);h.punho=J.trava?1.5:J.chicote?.7:1;h.trava=J.trava;
  if(ia.t>T){ia.st='volta';ia.t=0}}
 else if(ia.st==='volta'){// recuperação: a arma passou do alvo e segue no embalo; mão e lâmina voltam à guarda por um caminho
  // suave a partir de onde estão (não um salto de mola), mais devagar com arma pesada
  const Gd=guardaDe(h),J=ia.J||{peso:.5,carga:.5},T_=(pesada(h)?.28:.22)+.2*J.peso+.1*J.carga;   // golpe pesado e carregado: mais tempo exposto depois
  if(ia.t<=dt*1.5||!ia.vde){const md=h.b.maoD.translation(),q=q4(h.arma?h.arma.b.rotation():h.b.maoD.rotation());
   ia.vde={m:local(h,[md.x,md.y,md.z]),a:h.arma?Q.rot(Q.yaw(-h.yawC),Q.rot(q,[0,1,0])):Gd.a}}
  const u=Math.min(1,ia.t/T_),w=u*u*(3-2*u);h.alvoMao=add(sc(ia.vde.m,1-w),sc(Gd.m,w));h.mira=nrm(add(sc(ia.vde.a,1-w),sc(Gd.a,w)));
  if(ia.t>T_+.05){ia.vde=null;ia.J=null;ia.finta=0;ia.fintaPlano=false;ia.st='guarda';ia.t=0;ia.esp=.4+Math.random()*(1.4-ia.nivel)}}
}
export {pontaDe,velPonta,local};
