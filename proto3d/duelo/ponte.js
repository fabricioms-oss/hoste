// Ponte entre a caixa de areia (caixa.js: um homem = posição, rumo, arma por ângulos) e o corpo físico (fisica.js:
// 15 segmentos rígidos com juntas e músculos, arma solta presa às mãos). Quem está perto do soldado controlado (ou do
// escolhido) vira corpo físico: nasce na pose em que estava, é movido só por músculos e pés, e a pose desenhada passa a
// ser a dos segmentos. Os outros continuam na simulação da caixa. Entre os dois mundos:
//  - quem é da caixa e está perto entra no mundo físico como um corpo cinemático (tronco, cabeça e a haste da arma):
//    empurra os corpos físicos e é atingido por eles;
//  - quem é físico aparece para a caixa com as caixas de colisão dos segmentos (as armas da caixa batem no corpo real)
//    e com a arma física como haste (aparo);
//  - todo ferimento passa pelo ferir() da caixa (feridas, sangue, queda e morte são os mesmos).
import * as F from './fisica.js?v=passo15';
import * as IA from './ia.js?v=passo15';
const {V,Q,v3,q4}=F;const {add,sub,sc,len,nrm}=V;

const R_ENTRA=3.5,R_SAI=5,MAX=6,R_SOMBRA=2.6,R_SOMBRA_SAI=3.2,SUB=10;   // sombra: só quem um corpo físico alcança (braço + arma mais longa ≈ 2,4 m)   // SUB: subpassos por passo de 1/30 s (passo físico de 1/360 s)
// segmento → osso do desenho (corpo.js), ponto do segmento onde fica a origem do osso, escala ao longo do osso
// (comprimento do segmento ÷ comprimento do osso desenhado, para a malha cobrir o segmento)
const MAPA=[['pelve',1,[0,-.04,0],1],['ventre',2,[0,-.12,0],1],['peito',13,[0,-.14,0],1],['cabeca',3,[0,-.10,0],1],
 ['bracoD',4,[0,.145,0],1],['anteD',5,[0,.12,0],1],['bracoE',6,[0,.145,0],1],['anteE',7,[0,.12,0],1],
 ['coxaD',8,[0,.225,0],1],['pernaD',9,[0,.225,0],1],['peD',17,[0,.045,-.05],1],
 ['coxaE',10,[0,.225,0],1],['pernaE',11,[0,.225,0],1],['peE',18,[0,.045,-.05],1]];
const OSSO_ARMA={acha:12,espada:19,adaga:20,malho:21,lanca:23};
const OSSO_SEG={maoD:5,maoE:7,escudo:24};for(const[n,b]of MAPA)OSSO_SEG[n]=b;
const SEG_OSSO={};for(const[n,b]of MAPA)SEG_OSSO[b]=n;SEG_OSSO[24]='escudo';

const SEGS_V=[...MAPA.map(e=>e[0]),'escudo'];
function quatDe(B){const x=nrm([B[0],B[1],B[2]]),y=nrm([B[4],B[5],B[6]]);let z=V.cross(x,y);z=nrm(z);return Q.base(V.cross(y,z),y,z)}
function nlerp(a,b,t){const d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],s=d<0?-1:1,q=[0,1,2,3].map(i=>a[i]*(1-t)+b[i]*s*t),l=Math.hypot(...q);return q.map(v=>v/l)}
// matriz do osso no espaço do homem (x, z, rumo do homem): rotação q e origem p no mundo, escala ky ao longo do osso
function matriz(m,q,p,ky=1){const qi=Q.yaw(-m.yaw),ql=Q.mul(qi,q),pl=Q.rot(qi,[p[0]-m.x,p[1],p[2]-m.z]);
 const x=Q.rot(ql,[1,0,0]),y=Q.rot(ql,[0,ky,0]),z=Q.rot(ql,[0,0,1]);return[x[0],x[1],x[2],0,y[0],y[1],y[2],0,z[0],z[1],z[2],0,pl[0],pl[1],pl[2],1]}
function tipoArma(m){if(m.sa)return OSSO_ARMA[m.sa.tipo]?m.sa.tipo:null;return m.larga?null:'acha'}

export async function criarPonte(RAPIER,api){
 if(RAPIER.init)await RAPIER.init();
 const M=await F.criarMundo(RAPIER,{tam:400});
 const fis=new Map(),sombras=new Map();   // homem da caixa → corpo físico; homem da caixa → corpo cinemático
 // ferimento por contato da arma física: vai para o ferir() da caixa, com a região pelo osso tocado
 M.aoFerir=(hb,seg,tipo,E,p,ha)=>{const o=hb.m,m=ha.m;if(!o||!m||o.chao==='morto')return;
  if(M.t-ha.t0<.4||!hb.sombra&&M.t-hb.t0<.4||E<8)return;   // acabou de virar corpo físico (o encaixe da pose não é golpe), ou só encostou
  const st=api.stats(),c={p,b:OSSO_SEG[seg]},costas=Math.cos(Math.atan2(m.x-o.x,m.z-o.z)-o.yaw)<-.3;
  const res=api.ferir(o,m,c,tipo,E,costas);if(o.team===m.team)st.amigos++;else st.acertos++;st.golpes1=(st.golpes1||0)+1;st.fisAcertos=(st.fisAcertos||0)+1;
  if(E>=15)api.evento(p,`${ha.arma.A.nome} (${tipo==='furo'?'ponta':tipo==='corte'?'gume':'pancada'}): ${E|0} J → ${res}`,'#fd6')};

 // pose atual do homem da caixa (ossos do desenho) → segmentos no mundo
 function poseSegmentos(m){const B=api.bake(api.poseDe(m)).M,pose={},qy=Q.yaw(m.yaw),W=p=>api.toW(m,p);
  for(const[n,b,o]of MAPA){const q=Q.mul(qy,quatDe(B[b])),org=W([B[b][12],B[b][13],B[b][14]]);pose[n]=[sub(org,Q.rot(q,o)),q]}
  for(const l of['D','E']){const b=l==='D'?5:7,q=Q.mul(qy,quatDe(B[b])),org=W([B[b][12],B[b][13],B[b][14]]);pose['mao'+l]=[add(org,Q.rot(q,[0,-.29,0])),q]}
  const t=tipoArma(m);if(t){const A=F.ARMAS[t],b=OSSO_ARMA[t],q=Q.mul(qy,quatDe(B[b])),org=W([B[b][12],B[b][13],B[b][14]]);
   const base=sub(org,Q.rot(q,[0,A.osso,0])),desliza=t==='lanca'||((t==='espada'||t==='malho')&&m.sa?.sacada);
   const ym=desliza?Math.max(.1,Math.min(A.L*.8,V.dot(sub(pose.maoD[0],base),Q.rot(q,[0,1,0])))):A.peg[1],pm=add(base,Q.rot(q,[0,ym,0]));   // a mão corre pela haste da lança
   if(len(sub(pm,pose.maoD[0]))<.25){pose.arma=[base,q];
    // onde as mãos desenhadas já seguram, medido ao longo do cabo: a física prende ali, sem levar a mão a outro ponto
    const ei=Q.rot(q,[0,1,0]),no=l=>{const d=sub(pose['mao'+l][0],base),y=V.dot(d,ei);return[y,len(sub(d,sc(ei,y)))]},[yD,fD]=no('D'),[yE,fE]=no('E');
    if(fD<.12&&yD>0&&yD<A.L*.8)pose.peg=[fE<.12&&yE>=0&&yE<A.L*.8&&Math.abs(yE-yD)>.07?yE:null,yD]}}   // arma na bainha ou no chão: nasce em guarda
  // osso degenerado (escala zero, pose de queda no meio): esse segmento nasce na pose de pé
  for(const k of Object.keys(pose))if(k!=='peg'&&!pose[k].every(v=>v.every(Number.isFinite))){if(!poseSegmentos.aviso){poseSegmentos.aviso=1;console.warn('pose inválida em',k,m.chao,m.st)}delete pose[k]}
  return pose}

 // a arma dos outros bate no corpo como ele é desenhado (as caixas da malha, presas aos segmentos e sem massa), não só nas
 // formas da física, mais estreitas: sem isso a lâmina entrava na carne antes de tocar em algo. Cada homem físico tem um
 // bit próprio para a arma dele não travar nas próprias caixas.
 const BITS=[5,6,7,8,9,10,11,12,13,14].map(b=>1<<b),TODOS=BITS.reduce((a,b)=>a|b,0);
 // mais homens que bits (grupo grande): repete o bit de quem está mais longe; só entre dois homens com o mesmo bit a arma
 // deixa de tocar as caixas do desenho (continua batendo nas formas da física)
 function bitLonge(h){const p=h.b.pelve.translation(),d=new Map(BITS.map(b=>[b,1e9]));
  for(const o of fis.values())if(o.bit&&o!==h){const q=o.b.pelve.translation();d.set(o.bit,Math.min(d.get(o.bit),Math.hypot(q.x-p.x,q.z-p.z)))}
  return[...d].sort((a,b)=>b[1]-a[1])[0][0]}
 function caixasNoCorpo(h){const uso=new Set([...fis.values()].map(o=>o.bit)),bit=h.bit=BITS.find(b=>!uso.has(b))||bitLonge(h);h.gArma=((0x0009|bit)<<16)|0xFFFF;
  if(h.arma)for(const c of h.arma.cols)c.setCollisionGroups(h.gArma);
  for(const k of api.CBOX){const e=MAPA.find(e=>e[1]===k.b);if(!e)continue;const[n,,o,ky]=e;
   const c=M.world.createCollider(RAPIER.ColliderDesc.cuboid(k.h[0],k.h[1]*ky,k.h[2]).setTranslation(o[0]+k.c[0],o[1]+k.c[1]*ky,o[2]+k.c[2]).setDensity(0).setFriction(.5).setCollisionGroups((0x0010<<16)|(TODOS&~bit)),h.b[n]);
   M.porColisor.set(c.handle,{h,seg:n});(h.caixas=h.caixas||[]).push(c.handle)}}
 // golpe da caixa em curso (r.gol: técnica, fase e tempo) → o golpe do corpo físico mais parecido, na mesma fase
 function golpeDe(q){if(q.tipo==='lanca')return IA.LANCEIRO[q.h[1]<1.2?'baixo':q.v[1]<-.4?'cimaPerna':q.v[1]<-.1?'cimaPeito':'cimaRosto'];const G=q.tipo==='malho'?IA.PESADOS:IA.GOLPES,k=q.tg==='furo'?'ponta':q.h[1]<1.05?'baixoD':Math.abs(q.v[0])>.7?(q.h[0]<0?'ladoD':'ladoE'):q.h[0]<=.02?'cimaD':'cimaE';return G[k]}
 // guardas de espada da luta (as da caixa): cada homem escolhe a sua quando o inimigo chega; longe, fica como estava
 const LUTA=[{m:[-.2,1.42,.14],a:nrm([-.12,.92,-.3])},{m:[-.14,1.04,.3],a:nrm([.1,.5,.86])},{m:[-.06,1.22,.42],a:nrm([0,.6,.8])},{m:[-.16,1.4,.26],a:nrm([.15,.25,.95])},{m:[-.1,1.12,.36],a:nrm([.05,.75,.66])}];
 // base (onde os pés ficam em volta da pelve), guarda (mão e direção da arma) e golpe em curso: tudo o que o homem já fazia
 function herda(m,h,pose){const c=Math.cos(m.yaw),s=Math.sin(m.yaw),loc=p=>{const a=p[0]-m.x,b=p[2]-m.z;return[a*c-b*s,p[1],a*s+b*c]},pl=loc(v3(h.b.pelve.translation())),B={};
  for(const l of['D','E']){const f=h.b['pe'+l],tz=add(v3(f.translation()),Q.rot(q4(f.rotation()),[0,.045,-.05]));h.pes[l].p=tz;const p=loc(tz),sg=l==='D'?-1:1;B[l]=[Math.max(.07,Math.min(.27,sg*(p[0]-pl[0])))*sg,Math.max(-.44,Math.min(.46,p[2]-pl[2]))];h.pes[l].p[1]=0}
  if(Math.abs(B.D[1]-B.E[1])<.3){const f=B.D[1]>B.E[1]?-1:1;B.D[1]=-.3*f;B.E[1]=.3*f}h.base=B;
  // encaixe do ombro onde ele está nesta pose (a clavícula já pode estar girada); fisica.js leva ao lugar aos poucos
  {const pp=v3(h.b.peito.translation()),qi=Q.conj(q4(h.b.peito.rotation()));for(const l of['D','E']){const b=h.b['braco'+l],o=Q.rot(qi,sub(add(v3(b.translation()),Q.rot(q4(b.rotation()),[0,.145,0])),pp));
   if(len(sub(o,[l==='D'?-.21:.21,.08,0]))<.06){(h.omb||(h.omb={}))[l]=o;(h.ombU||(h.ombU={}))[l]=o.slice();h.j['braco'+l].setAnchor1({x:o[0],y:o[1],z:o[2]})}}}
  if(h.arma&&pose.arma){const q=q4(h.arma.b.rotation()),a=Q.rot(Q.yaw(-m.yaw),Q.rot(q,[0,1,0])),p=loc(v3(h.b.maoD.translation())),pc=loc(v3(h.b.peito.translation()));
   h.gd={tipo:h.arma.tipo,m:[p[0]-pc[0],p[1],p[2]-pc[2]],a};h.alvoMao=h.gd.m.slice();h.mira=a.slice();{const g=LUTA[Math.random()*LUTA.length|0],e=h.canhoto?-1:1;h.gdL={m:[g.m[0]*e,g.m[1],g.m[2]],a:[g.a[0]*e,g.a[1],g.a[2]]}}}
  const g=api.golpeAtual?api.golpeAtual(m):m.gol;if(g&&h.gd&&h.ia){const ia=h.ia;ia.golpe=h.canhoto?IA.espelha(golpeDe(g)):golpeDe(g);ia.J={carga:.6,peso:.6,chicote:false,puxa:0,trava:false};ia.st=g.st;ia.t=g.st==='golpe'?Math.min(.12,g.t):Math.min(.15,g.t);
   ia.pr={g:ia.golpe,m:h.gd.m.slice(),a:h.gd.a.slice()};const L=ia.golpe.prep;for(let i=0;i<3;i++)ia.pr.m[i]+=(L.m[i]-ia.pr.m[i])*.5;h.gd.m=h.gdL.m.slice();h.gd.a=h.gdL.a.slice()}}
 // inimigo perto: a guarda herdada passa, em cerca de meio segundo, para a guarda de luta deste homem
 // sem inimigo em pé a 4,5 m há 1 s: descansa a arma. Espada de ponta baixa, mãos junto ao corpo; com companheiro à frente, em pé junto ao ombro
 const DESCE={espada:{m:[-.08,1,.33],a:nrm([.05,-.5,.86])},adaga:{m:[-.22,1,.2],a:nrm([0,-.1,.99])}},EMPE={m:[-.16,1.12,.24],a:nrm([-.05,.98,.15])};
 function descansa(m,h,dt){const g=h.gd;if(!g||!h.arma||!DESCE[h.arma.tipo]||g.tipo!==h.arma.tipo)return;h.calmo=inimigoPerto(m,4.5)?0:(h.calmo||0)+dt;if(h.calmo<1)return;
  const s=Math.sin(m.yaw),c=Math.cos(m.yaw),cheio=h.arma.tipo==='espada'&&api.men().some(o=>{if(o===m||o.down)return false;const x=o.x-m.x,z=o.z-m.z,f=x*s+z*c;return f>0&&f<1.7&&Math.abs(x*c-z*s)<.6}),
   A=cheio?EMPE:DESCE[h.arma.tipo],e=h.canhoto?-1:1,k=Math.min(1,dt*2);for(let i=0;i<3;i++){const u=i?1:e;g.m[i]+=(A.m[i]*u-g.m[i])*k;g.a[i]+=(A.a[i]*u-g.a[i])*k}g.a=nrm(g.a)}
 function mudaGuarda(h,perto,dt){const g=h.gd;if(!g||!h.gdL||h.arma&&h.arma.tipo!=='espada')return;const k=perto?Math.min(1,dt*3.5):0;if(!k)return;for(let i=0;i<3;i++){g.m[i]+=(h.gdL.m[i]-g.m[i])*k;g.a[i]+=(h.gdL.a[i]-g.a[i])*k}g.a=nrm(g.a)}
 // escudo: nasce onde está desenhado e fica preso ao antebraço
 function poeEscudo(m,h){const B=api.bake(api.poseDe(m)).M[24];if(!B||!Number.isFinite(B[0])||len([B[0],B[1],B[2]])<.5)return;const q=Q.mul(Q.yaw(m.yaw),quatDe(B)),p=api.toW(m,[B[12],B[13],B[14]]),qa=Q.conj(q4(h.b.anteE.rotation()));
  F.darEscudo(M,h,api.CESC,Q.mul(qa,q),Q.rot(qa,sub(p,v3(h.b.anteE.translation()))))}
 // para onde vai a mão do escudo: cobre o corpo, interpõe-se à arma que vem, empurra na escudada
 function maoEscudo(m,h){let t=[-.06,1.17,.32];const v=h.vem;if(v)t=[Math.max(-.22,Math.min(.14,v[0]*.4-.06)),Math.max(1,Math.min(1.42,v[1]-.12)),.34];if(h.escudada>0)t=[-.02,1.24,.55];else if(h.escudada<0)t[2]=.24;
  const a=h.escAlvo||(h.escAlvo=t.slice());for(let i=0;i<3;i++)a[i]+=(t[i]-a[i])*(h.escudada>0?.6:.3)}
 function entrar(m){const pose=poseSegmentos(m),h=F.criarHomemPose(M,{x:m.x,z:m.z,yaw:m.yaw,time:m.team,arma:tipoArma(m),esc:!!m.esc},pose,[m.vx||0,0,m.vz||0]);
  m.qvx=m.vx||0;m.qvz=m.vz||0;m.qyaw=m.yaw;   // quem entra já fugindo precisa do rumo neste mesmo passo (sem isto: NaN)
  h.m=m;h.t0=M.t;h.armaTipo=tipoArma(m);caixasNoCorpo(h);if(m.esc)poeEscudo(m,h);h.ia=IA.novaIA(h,null,{nivel:.6});h.canhoto=m.esc?false:m.canhoto??((((m.i??m.idx??0)+1)*2654435761>>>0)%10===0);herda(m,h,pose);h.armadura=api.armDe(m);fis.set(m,h);m.fis=h;F.encaixa(M,h)}
 function sair(m){const h=fis.get(m);if(!h)return;
  {const p=v3(h.b.pelve.translation()),v=v3(h.b.pelve.linvel());if(p.every(Number.isFinite)&&v.every(Number.isFinite)){m.x=p[0];m.z=p[2];m.vx=v[0];m.vz=v[2]}}   // fica onde a física o deixou, sem o empurrão que a caixa deu neste passo
  for(const c of h.caixas||[])M.porColisor.delete(c);F.remover(M,h);fis.delete(m);m.fis=null;if(api.saiDaFisica)api.saiDaFisica(m);m.fisM=null;m._cbF=null;m.seg=null}
 function poeCaixas(s,m){const B=api.bake(api.poseDe(m)).M;s.lista.forEach((k,i)=>{const b=B[k.b],c=k.c,p=[0,1,2].map(j=>b[j]*c[0]+b[4+j]*c[1]+b[8+j]*c[2]+b[12+j]),q=quatDe(b);
  if(!p.every(Number.isFinite)||!q.every(Number.isFinite))return;s.cols[i].setTranslationWrtParent({x:p[0],y:p[1],z:p[2]});s.cols[i].setRotationWrtParent({x:q[0],y:q[1],z:q[2],w:q[3]})})}
 // arma entalada entre corpos esticaria a pegada (a espada "voa" e volta para a mão): se a mão começa a se separar do punho,
 // a arma deixa de tocar os homens da caixa até a pegada fechar
 function soltaPresa(h,dt){const a=h.arma;if(!a)return;const q=q4(a.b.rotation()),p=v3(a.b.translation()),d=len(sub(v3(h.b.maoD.translation()),add(p,Q.rot(q,[0,a.A.peg[1],0]))));
  if(d>.03)a.livre=.12;else if(a.livre>0)a.livre-=dt;const l=a.livre>0;if(l!==!!a.semCaixa){a.semCaixa=l;for(const c of a.cols)c.setCollisionGroups(l?F.G_ARMA_LIVRE:h.gArma)}}
 // sombra: corpo dinâmico de 76 kg sem giro e sem gravidade, levado para onde a caixa põe o homem pela velocidade (não por
 // teletransporte: corpo cinemático empurra com massa infinita e arremessa braço e arma que estejam encostados nele)
 function sombra(m){let s=sombras.get(m);if(s)return s;const R=RAPIER,b=M.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(m.x,0,m.z).lockRotations().setGravityScale(0).enabledTranslations(true,false,true).setLinearDamping(0).setCanSleep(false));
  s={m,sombra:true,b,vAntes:new Map(),cols:[]};
  const add_=(d,e,massa,g=F.G_CORPO)=>{const c=M.world.createCollider(d.setFriction(.5).setMass(massa).setCollisionGroups(g),b);M.porColisor.set(c.handle,{h:s,...e});return c};
  // corpo contra corpo: três formas simples; arma contra corpo: as mesmas caixas que são desenhadas (para onde o corpo é visto)
  s.massa=[add_(R.ColliderDesc.capsule(.3,.17).setTranslation(0,1.12,0),{seg:'peito'},50),add_(R.ColliderDesc.ball(.11).setTranslation(0,1.65,0),{seg:'cabeca'},6),
   add_(R.ColliderDesc.capsule(.3,.09).setTranslation(0,.5,0),{seg:'coxaD'},20)];
  // as caixas do desenho (para a arma física bater onde o corpo é visto) só nascem quando um corpo físico chega a 1,9 m:
  // são 18 colisores por homem, e com a multidão inteira em volta eram um quarto do passo da física
  s.criaCaixas=()=>{if(s.cols.length)return;s.esc=!!m.esc;s.lista=m.esc?api.CBOX.concat(api.CESC):api.CBOX;for(const k of s.lista)s.cols.push(add_(R.ColliderDesc.cuboid(k.h[0],k.h[1],k.h[2]),{seg:SEG_OSSO[k.b]},.01,F.G_CAIXA));poeCaixas(s,m)};
  const hb=M.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());s.hb=hb;   // haste da arma da caixa (só apara arma contra arma)
  const hc=M.world.createCollider(R.ColliderDesc.capsule(.5,.02).setCollisionGroups(F.G_HASTE),hb);M.porColisor.set(hc.handle,{h:s,ignora:true});s.hc=hc;
  sombras.set(m,s);return s}
 function tiraSombra(m){const s=sombras.get(m);if(!s)return;for(const c of[...s.cols,...s.massa])M.porColisor.delete(c.handle);M.porColisor.delete(s.hc.handle);
  M.world.removeRigidBody(s.b);M.world.removeRigidBody(s.hb);sombras.delete(m)}

 // quem manda no corpo: o jogador (mouse e teclado, os mesmos campos J da caixa) ou a IA do duelo contra o inimigo mais perto
 function inimigoPerto(m,r){let best=null,bd=r;for(const o of api.men()){if(o.team===m.team||o.down)continue;const d=Math.hypot(o.x-m.x,o.z-m.z);if(d<bd){bd=d;best=o}}return best}
 const alvoDe=o=>o?(fis.get(o)||sombraAlvo(o)):null;
 function sombraAlvo(o){const T=(y)=>({translation:()=>({x:o.x,y,z:o.z})});return{b:{pelve:T(.98),peito:T(1.37),cabeca:T(1.65)},arma:null,caido:o.down?1:0,consc:1,armadura:o.armadura||(api.armDe?api.armDe(o):null),ia:{get st(){return o.st==='apara'?'apara':''}}}}   // st: se ele já foi aparar (para a finta)
 // mão esquerda na ferida: o ponto da pele (m.maosDor, escolhido na caixa) acompanha o segmento físico. Quem segura a arma
 // com as duas mãos solta a de trás; passada a dor, a mão volta ao cabo e só prende quando chega nele.
 function pontoFisico(h,t){let e=MAPA.find(k=>k[1]===t.b),o=e&&e[2],ky=e?e[3]:1,n=e&&e[0];if(!e){n='peito';o=t.b===14?[0,.14,0]:[t.b===15?-.04:.04,.06,0]}
  const q=q4(h.b[n].rotation()),pl=[0,1,2].map(i=>t.p[i]+t.n[i]*.035);return add(v3(h.b[n].translation()),Q.rot(q,add(o,[pl[0],pl[1]*ky,pl[2]])))}
 // o braço físico leva a mão até perto; o que falta para a palma assentar na pele fecha pela mesma conta de braço da caixa
 function fechaMao(m,B,t){const alvo=api.toque(B,t),S=B[6].slice(12,15),E=B[7].slice(12,15),H=[0,1,2].map(i=>E[i]-B[7][4+i]*.29),u=t.u;
  const T=H.map((x,i)=>x+(alvo[i]-x)*u),b=api.braco(B,S,E,T,u);if(b){B[6]=b[0];B[7]=b[1]}}
 function maoNaDor(m,h){if(h.escudo)return;const t=!m.jog&&!h.agarra&&h.caido<=0&&(m.maosDor||[]).find(t=>t.lado>0&&!t.sai),a=h.arma,duas=a&&!a.A.uma;
  if(t){if(F.temMao(h,'E'))F.soltarMao(M,h,'E');h.segura={pt:()=>pontoFisico(h,t)};h.volta=duas;return}
  if(!h.volta||!duas||F.temMao(h,'E')){h.segura=null;h.volta=false;return}
  const yP=h.pegY??a.A.peg[0],pega=()=>add(v3(a.b.translation()),Q.rot(q4(a.b.rotation()),[0,yP,0]));h.segura={pt:pega,cabo:true};
  if(len(sub(v3(h.b.maoE.translation()),pega()))<.05){F.pegar(M,h,'E',yP);h.pegE=yP;h.segura=null;h.volta=false}}
 // pegada curta no aperto ou colado nele: a mão de trás solta, corre pela arma e prende de novo mais à frente (meia-espada: no
 // meio da lâmina; meia-haste: junto da da frente). A mão faz o caminho de verdade, é a pose intermediária. Volta com espaço
 const PEGC={espada:.62,acha:.85,malho:.22};
 function pegada(m,h){const a=h.arma;if(!a||a.A.uma||m.jog||h.caido>0||h.segura)return;const yc=PEGC[a.tipo];if(yc==null||!F.temMao(h,'E'))return;
  const o=h.alvo,dd=o&&o.b?len(sub(v3(o.b.pelve.translation()),v3(h.b.pelve.translation()))):9,al=a.A.alc||1.5,ap=h.aperto||0;
  const quer=h.curta?ap>.3||dd<al*.62:ap>.55||dd<al*.5;if(quer===!!h.curta||!h.ia||h.ia.st!=='guarda')return;
  h.curta=quer;h.pegY=quer?yc:a.A.peg[0];F.soltarMao(M,h,'E');h.volta=true;M.trocas=(M.trocas||0)+1}
 const vivoNoChao=m=>!(m.chao==='morto'||m.chao==='ko'||m.chao==='cai'&&m.depois!=='consciente');
 // caído e já parado no chão (0,3 s): hora de voltar para a caixa, que sabe gemer, se arrastar e levantar apoiando mãos e joelhos
 function assenta(m,h,dt){if(h.caido<=0){h.quieto=0;h.tChao=0;return}h.tChao=(h.tChao||0)+dt;const v=h.b.pelve.linvel(),c=h.b.cabeca.linvel(),q=h.b.pelve.translation().y<.6&&Math.hypot(v.x,v.y,v.z)<.3&&Math.hypot(c.x,c.y,c.z)<.4;
  h.quieto=q?(h.quieto||0)+dt:0;h.pousou=h.quieto>.3&&h.tChao>.9||h.tChao>3.5}
 function controle(m,h,dt){const J=m.J;if(!m.esc&&h.esc){h.esc=false;F.tirarEscudo(M,h);h.escAlvo=null}if(h.escudo)maoEscudo(m,h);h.riste=!!(api.emRiste?api.emRiste(m):m.riste);h.naFila=!!(api.posto?api.posto(m):m.posto);maoNaDor(m,h);
  {const G=m.dg||[0,0,0,0,0,0],cb=1-.85*(m.colado||0),s=m.jog?0:1;h.curva=s*Math.min(.6,(.3*(m.encolhe||0)*cb+(.4*G[1]+.18*G[0]+.12*Math.max(G[2],G[3],G[4],G[5]))*(.45+.55*cb)));h.agacha=s*(.07*(m.encolhe||0)+.04*Math.max(G[1],G[4],G[5]))}
  h.vivo=m.vivo??vivoNoChao(m);h.foge=!m.jog&&m.flee;h.gira=m.giraV||0;h.an=m.an||null;h.viraCab=m.viraCab||0;h.consc=m.down?0:Math.max(.3,1-(m.stun>0?.35:0)-(m.ko>0?1:0));h.folego=Math.max(0,Math.min(1,m.stam??1));h.cansaBraco=m.fadiga?.bracos||0;h.cansaPerna=m.fadiga?.pernas||0;h.aperto=Math.min(1,m.press||0);h.medo=Math.min(1,m.fear||0);h.furia=m.furia??api.furia?.(m)??0;if(h.ia)h.ia.nivel=.3+.6*(m.experiencia??.5);
  const f=m.ff||{};h.vida={cabeca:Math.min(.9,(f.cab||0)/1.8),tronco:Math.min(.9,f.tro||0),bracoD:Math.min(.9,f.bD||0),bracoE:Math.min(.9,f.bE||0),pernaD:Math.min(.9,f.pD||0),pernaE:Math.min(.9,f.pE||0)};
  const t=tipoArma(m);if(t!==h.armaTipo){h.armaTipo=t;if(t)F.darArma(M,h,t);else if(h.arma){M.world.removeRigidBody(h.arma.b);h.arma=null;h._m=0}}
  const o=inimigoPerto(m,m.jog?5:3);h.alvo=alvoDe(o);pegada(m,h);
  if(m.jog&&J){const[vx,vz]=api.vontadeJog(m);h.quer.vx=vx;h.quer.vz=vz;h.quer.corre=!!J.corre;h.quer.yaw=api.jogRumo(m);
   const cx=J.cx||0,cy=J.cy||0;
   if(J.def){const am=h.alvo?IA.ameaca(h,h.alvo):null;if(am){const p=IA.aparo(h,h.alvo,am);h.alvoMao=p.m;h.mira=p.a}else{h.alvoMao=[-cx*.3,1.42+cy*.15,.38];h.mira=nrm([cx>0?-.8:.8,.6,.3])}}
   else if(J.est){const e=Math.max(0,Math.min(1,((J.ext??.45)+.12)/.57));h.alvoMao=[-cx*.28,1.24+cy*.3,.18+.7*e];h.mira=nrm([-cx*.25,.06+cy*.25,1])}
   else{h.alvoMao=[-cx*.52,1.24+cy*.46,.42-.1*Math.abs(cx)];h.mira=nrm([-cx*1.1,.55+cy*1.0,.5-.2*Math.abs(cy)])}
   return}
  // IA: perto de um inimigo, luta (o duelo); senão segue o que a caixa quer (formação, avanço, fuga) com a arma em guarda
  mudaGuarda(h,!!o,dt);descansa(m,h,dt);h.ia.o=h.alvo;if(h.ia.st==='guarda')h.ia.t-=dt*.5*(m.sofre||0);   // com dor, demora mais a atacar
  if(m.recua>0&&h.ia.st==='guarda')h.ia.t=Math.min(h.ia.t,0);   // recuando para respirar: não começa golpe
  IA.passoIA(h.ia,dt);
  if(!m.flee){if(h.ia.st==='guarda'&&(api.emRiste?api.emRiste(m):m.riste)){if(h.armaTipo==='lanca'){h.alvoMao=[-.26,1.58,.14];h.mira=o&&h.alvo?IA.miraLanca(h,h.alvo,IA.LANCEIRO.cimaPeito):[.02,-.05,.998]}else{if(!(h.arma&&h.arma.A.guarda&&h.armaTipo==='acha'))h.alvoMao=[-.04,1.24,.5];h.mira=[0,.09,.996]}}   // falange: ponta para a frente
   // segura o posto: a mais de meio passo do lugar, volta em vez de seguir o adversário
   const p=o&&(api.posto?api.posto(m):m.posto);if(p){const dx=p[0]-m.x,dz=p[1]-m.z,d=Math.hypot(dx,dz);if(d>.45){const fora=h.quer.vx*dx+h.quer.vz*dz<0?0:1,k=Math.min(1,(d-.45)*2);h.quer.vx=h.quer.vx*fora+dx/d*k;h.quer.vz=h.quer.vz*fora+dz/d*k}}}
  if(!o||m.flee||(m.corre||m.caca||m.flanco)&&h.ia.st==='guarda'){h.quer.vx=m.qdx??m.qvx??m.vx;h.quer.vz=m.qdz??m.qvz??m.vz;h.quer.yaw=m.qyaw??m.yaw;h.quer.corre=Math.hypot(h.quer.vx,h.quer.vz)>1.45}else h.quer.corre=false}

 function centro(){const j=api.jogador(),s=api.sel();const c=j&&!j.down?j:s&&!s.down?s:null;return c}
 // arrastar um ferido e acabar com um caído são movimentos que só a caixa sabe fazer: nesse tempo o homem volta para ela
 const ocupado=m=>!m.jog&&!!(m.resgata||m.mata||m.ajoelha);
 const seErgue=m=>api.simT&&(api.simT()-m.tErgueu<.7||!!(m.trans&&m.trans.t<m.trans.dur));   // no meio de uma mudança de postura (levantar, ajoelhar, trocar de arma): termina de se aprumar antes de trocar de corpo
 let ms=0;
 return{M,fis,get ms(){return ms},
  passo(dt){const t0=performance.now(),men=api.men(),G=api.grupo?api.grupo():0,c=centro(),ve=api.visao?api.visao():null,MD=api.mandados?api.mandados():null,T=G||ve||MD;   // MD: a escolha vem pronta de fora (corpo-worker.js)
   // ve: com a câmera perto, todo homem de pé que aparece na tela é corpo físico, sem clique (com folga na borda para sair), até o
   // teto de quantos cabem em tempo real (api.teto): primeiro quem luta, do centro da tela para fora. G: teste com um grupo fixo de G homens. Sem nenhum dos dois, só quem está em volta do escolhido.
   for(const m of fis.keys()){m.qvx=m.vx;m.qvz=m.vz;m.qyaw=m.yaw}   // o que a caixa quer deste homem (formação, avanço, fuga)
   // quem entra e quem sai (com folga para ninguém ficar entrando e saindo)
   for(const m of[...fis.keys()])if(MD?!MD.has(m):!men.includes(m)||!G&&ocupado(m)||!G&&!(ve&&ve(m,1.5))&&(!c||Math.hypot(m.x-c.x,m.z-c.z)>R_SAI||!m.jog&&!m.down&&(m.flee||!inimigoPerto(m,4.5))))sair(m);   // sem inimigo por perto não há luta: volta para a caixa
   if(MD){for(const m of MD)if(!m.fis)entrar(m)}
   else if(G){if(fis.size<G){const L=men.filter(m=>!m.fis&&!m.down&&!m.flee).map(m=>{let d=1e9;for(const o of men)if(o.team!==m.team&&!o.down)d=Math.min(d,Math.hypot(o.x-m.x,o.z-m.z));return[d,m]}).sort((a,b)=>a[0]-b[0]);
     for(const[,m]of L){if(fis.size>=G)break;entrar(m)}}}
   else if(ve){const teto=api.teto(),pr=m=>m.jog?-1e3:m.down?1e3:ve.dist(m)+(m.flee||!inimigoPerto(m,3)?100:0);
    let cand=men.filter(m=>!m.fis&&!m.down&&!ocupado(m)&&!seErgue(m)&&ve(m,.4));if(cand.length){cand=cand.map(m=>[pr(m),m]).sort((a,b)=>a[0]-b[0]);
     const ruins=[...fis.keys()].map(m=>[pr(m),m]).sort((a,b)=>b[0]-a[0]);
     // cheio: quem já caiu há 3 s, ou ficou sem luta, cede o lugar a quem está lutando (margem grande para não ficar trocando)
     for(const[p,m]of cand){if(fis.size<teto){entrar(m);continue}
      const r=ruins[0];if(p<100&&r&&r[0]>=100&&(!r[1].down||M.t-(r[1].fis.tQueda??=M.t)>3)){ruins.shift();sair(r[1]);entrar(m)}else if(!m.jog)break;else entrar(m)}}
    if(fis.size>teto){const L=[...fis.keys()].map(m=>[pr(m),m]).sort((a,b)=>b[0]-a[0]);for(const[,m]of L){if(fis.size<=teto||m.jog)break;sair(m)}}}
   else if(c){const cand=men.filter(m=>!m.fis&&!m.down&&!ocupado(m)&&!seErgue(m)&&Math.hypot(m.x-c.x,m.z-c.z)<R_ENTRA&&(m.jog||!m.flee&&inimigoPerto(m,3))).sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z));
    if(c===api.jogador()&&!c.fis&&cand.includes(c)){cand.splice(cand.indexOf(c),1);cand.unshift(c)}
    for(const m of cand){if(fis.size>=(api.teto?Math.min(MAX,Math.max(1,api.teto())):MAX))break;entrar(m)}}
   // sombras dos homens da caixa por perto (corpo cinemático que anda com eles)
   // distância até o corpo físico mais perto: longe disso nenhuma arma física chega, e a sombra só custaria passo de física
   const fl=[...fis.keys()],perto=m=>{let d=1e9;for(const f of fl){const e=Math.hypot(m.x-f.x,m.z-f.z);if(e<d)d=e}return d};
   for(const m of[...sombras.keys()])if(m.fis||!men.includes(m)||m.down||!c&&!T||perto(m)>R_SOMBRA_SAI||(sombras.get(m).cols.length&&sombras.get(m).esc!==!!m.esc))tiraSombra(m);
   if((c||T)&&fl.length)for(const m of men)if(!m.fis&&!m.down&&(T||Math.abs(m.x-c.x)<R_SAI+R_SOMBRA&&Math.abs(m.z-c.z)<R_SAI+R_SOMBRA)&&(sombras.has(m)||perto(m)<R_SOMBRA)){const s=sombra(m);
    {const p=s.b.translation(),ex=m.x-p.x,ez=m.z-p.z;if(ex*ex+ez*ez>.25)s.b.setTranslation({x:m.x,y:0,z:m.z},true);   // longe demais (a caixa empurrou forte): pula
     s.b.setRotation({x:0,y:Math.sin(m.yaw/2),z:0,w:Math.cos(m.yaw/2)},true);s.b.setLinvel({x:(m.vx||0)+ex/dt*.5,y:0,z:(m.vz||0)+ez/dt*.5},true)}
    if(!s.cols.length&&perto(m)<1.9)s.criaCaixas();else if(s.cols.length)poeCaixas(s,m);
    for(const k of SEGS_V)s.vAntes.set(k,[[m.vx||0,0,m.vz||0],[0,0,0],[m.x,1,m.z]]);
    if(m.seg){const a=m.seg[0],b=m.seg[1],d=sub(b,a),L=len(d);if(L>.05){const y=sc(d,1/L),q=F.osso(sc(y,-1),[0,0,1]);
     s.hb.setNextKinematicTranslation({x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,z:(a[2]+b[2])/2});s.hb.setNextKinematicRotation({x:q[0],y:q[1],z:q[2],w:q[3]});s.hc.setHalfHeight(Math.max(.01,L/2-.02))}}}
   for(const[m,h]of fis)controle(m,h,dt);
   if(M.encaixados.size)F.desencaixa(M);
   M.world.numSolverIterations=T?4:8;   // com dezenas de homens, metade das voltas do solver (pegada e juntas seguram igual) tira ~1/4 do custo
   if(fis.size)F.passo(M,dt,SUB);
   for(const h of fis.values())soltaPresa(h,dt);
   // de volta para a caixa: lugar, velocidade e rumo pela pelve; ossos do desenho e caixas de colisão pelos segmentos
   for(const[m,h]of[...fis]){const p=v3(h.b.pelve.translation()),v=v3(h.b.pelve.linvel());
    if(!p.every(Number.isFinite)||!v.every(Number.isFinite)){m.fisM=null;sair(m);continue}   // física estourou: volta para a caixa onde estava
    m.x=p[0];m.z=p[2];m.vx=v[0];m.vz=v[2];if(h.caido<=0)m.yaw=h.yawC??m.yaw;
    const base=api.bake(api.poseDe(m)).mdl.slice(),qs={};
    for(const[n,b,o,ky]of MAPA){const q=q4(h.b[n].rotation()),pc=v3(h.b[n].translation());qs[n]=q;base[b]=matriz(m,q,add(pc,Q.rot(q,o)),ky)}
    const pP=v3(h.b.peito.translation()),qP=qs.peito;
    base[14]=matriz(m,nlerp(qP,qs.cabeca,.5),add(pP,Q.rot(qP,[0,.14,0])));
    base[15]=matriz(m,qP,add(pP,Q.rot(qP,[-.04,.06,0])));base[16]=matriz(m,qP,add(pP,Q.rot(qP,[.04,.06,0])));
    if(h.escudo){const q=qs.anteE;base[24]=matriz(m,Q.mul(q,h.escudo.q),add(v3(h.b.anteE.translation()),Q.rot(q,h.escudo.p)))}
    if(h.arma){const qa=q4(h.arma.b.rotation()),pa=v3(h.arma.b.translation()),b=OSSO_ARMA[h.arma.tipo];base[b]=matriz(m,qa,add(pa,Q.rot(qa,[0,h.arma.A.osso,0])));
     // O desenho junta mão e antebraço num osso. O Rapier os separa.
     // Usar só as juntas ativas, inclusive em meia-espada, sem puxar a
     // mão livre para a haste durante a troca ou ao comprimir uma ferida.
     for(const j of h.arma.juntas){
      const i=j.lado==='D'?4:6;
      const alvo=Q.rot(Q.yaw(-m.yaw),sub(add(pa,Q.rot(qa,[0,j.y,0])),[m.x,0,m.z]));
      const S=base[i].slice(12,15),E=base[i+1].slice(12,15);
      const braco=api.braco(base,S,E,alvo,0,i);
      if(braco){base[i]=braco[0];base[i+1]=braco[1]}
     }
     m.seg=[pa,add(pa,Q.rot(qa,[0,h.arma.A.ponta,0]))]}else m.seg=null;
    if(!m.down&&m.maosDor)for(const t of m.maosDor)if(t.lado>0&&!F.temMao(h,'E'))fechaMao(m,base,t);
    if(api.acerta)api.acerta(m,base,dt);
    m.fisM=base;assenta(m,h,dt);
    if(api.cair){if(h.caido>0&&!m.down)api.cair(m,'tomba','consciente',null);if(h.pousou&&m.down&&m.chao!=='cai'&&vivoNoChao(m))sair(m)}}   // com processos próprios, quem faz isto é corpos.js
   ms+=(performance.now()-t0-ms)*.1},
  limpar(){for(const m of[...fis.keys()])sair(m);for(const m of[...sombras.keys()])tiraSombra(m)}}
}
