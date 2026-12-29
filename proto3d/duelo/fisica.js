// Duelo com ragdoll ativo (proto3d/duelo). Cada homem é um corpo de 15 segmentos rígidos ligados por juntas
// (Rapier). Nada é animado: os músculos aplicam torques limitados entre segmentos vizinhos para chegar a uma
// pose desejada, as pernas empurram o chão, a mão é puxada para onde o mouse (ou a IA) manda e a arma é um
// objeto solto preso às mãos. Inércia, atraso, embalo, choque, desequilíbrio e queda saem da física.
// Funciona no navegador e no node (testes sem tela). Unidades SI; Y para cima; o homem olha para +Z local.

// ---------- vetores e quatérnios em arrays ----------
export const V={
 add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],sc:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
 dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 len:a=>Math.hypot(a[0],a[1],a[2]),nrm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},
 lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],
 clampLen:(a,m)=>{const l=Math.hypot(a[0],a[1],a[2]);return l>m?[a[0]*m/l,a[1]*m/l,a[2]*m/l]:a},
};
const {add,sub,sc,dot,cross,len,nrm,lerp,clampLen}=V;
export const Q={
 mul:(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],
 conj:q=>[-q[0],-q[1],-q[2],q[3]],
 rot:(q,v)=>{const[x,y,z,w]=q,ix=w*v[0]+y*v[2]-z*v[1],iy=w*v[1]+z*v[0]-x*v[2],iz=w*v[2]+x*v[1]-y*v[0],iw=-x*v[0]-y*v[1]-z*v[2];
  return[ix*w+iw*-x+iy*-z-iz*-y,iy*w+iw*-y+iz*-x-ix*-z,iz*w+iw*-z+ix*-y-iy*-x]},
 axis:(ax,a)=>{const s=Math.sin(a/2);return[ax[0]*s,ax[1]*s,ax[2]*s,Math.cos(a/2)]},
 // vetor de rotação (eixo × ângulo) do menor caminho
 log:q=>{let[x,y,z,w]=q;if(w<0){x=-x;y=-y;z=-z;w=-w}const s=Math.hypot(x,y,z);if(s<1e-9)return[2*x,2*y,2*z];const a=2*Math.atan2(s,w);return[x/s*a,y/s*a,z/s*a]},
 // base ortonormal (colunas x,y,z) → quatérnio
 base:(x,y,z)=>{const m00=x[0],m11=y[1],m22=z[2],t=m00+m11+m22;let q;
  if(t>0){const s=Math.sqrt(t+1)*2;q=[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,.25*s]}
  else if(m00>m11&&m00>m22){const s=Math.sqrt(1+m00-m11-m22)*2;q=[.25*s,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}
  else if(m11>m22){const s=Math.sqrt(1+m11-m00-m22)*2;q=[(y[0]+x[1])/s,.25*s,(z[1]+y[2])/s,(z[0]-x[2])/s]}
  else{const s=Math.sqrt(1+m22-m00-m11)*2;q=[(z[0]+x[2])/s,(z[1]+y[2])/s,.25*s,(x[1]-y[0])/s]}
  const l=Math.hypot(...q);return q.map(v=>v/l)},
 yaw:a=>[0,Math.sin(a/2),0,Math.cos(a/2)],
};
const v3=o=>[o.x,o.y,o.z],q4=o=>[o.x,o.y,o.z,o.w],o3=a=>({x:a[0],y:a[1],z:a[2]}),o4=a=>({x:a[0],y:a[1],z:a[2],w:a[3]});
// quatérnio de um osso: o eixo -Y local aponta de a para b (do proximal ao distal); +Z local vai para o lado do polo
function osso(dir,polo){const y=sc(nrm(dir),-1);let z=sub(polo,sc(y,dot(polo,y)));if(len(z)<1e-4)z=Math.abs(y[1])<.9?[0,1,0]:[0,0,1];z=nrm(z);const x=cross(y,z);return Q.base(x,y,z)}

// ---------- o corpo (medidas de um homem de 1,75 m e 75 kg; massas por segmento de Winter) ----------
// tipo: b = caixa (meias medidas), c = cápsula (meia altura, raio) no eixo Y, s = esfera
export const SEG={
 // pernas de 0,45 + 0,45 m, iguais às do desenho (corpo.js LC, LS): com as mesmas pernas a base aberta da luta cabe nos dois corpos
 pelve:{p:[0,1.05,0],f:['b',.15,.08,.10],m:11.2},
 ventre:{p:[0,1.18,0],f:['b',.14,.08,.09],m:10.3,pai:'pelve',j:[0,1.10,0]},
 peito:{p:[0,1.40,0],f:['b',.18,.12,.11],m:16.5,pai:'ventre',j:[0,1.27,0]},
 cabeca:{p:[0,1.68,0],f:['s',.105],m:6.1,pai:'peito',j:[0,1.54,0]},
 bracoD:{p:[-.21,1.335,0],f:['c',.095,.05],m:2.1,pai:'peito',j:[-.21,1.48,0]},
 anteD:{p:[-.21,1.07,0],f:['c',.08,.042],m:1.3,pai:'bracoD',j:[-.21,1.19,0],dob:[1,0,0]},
 maoD:{p:[-.21,.90,0],f:['s',.045],m:.5,pai:'anteD',j:[-.21,.94,0]},
 bracoE:{p:[.21,1.335,0],f:['c',.095,.05],m:2.1,pai:'peito',j:[.21,1.48,0]},
 anteE:{p:[.21,1.07,0],f:['c',.08,.042],m:1.3,pai:'bracoE',j:[.21,1.19,0],dob:[1,0,0]},
 maoE:{p:[.21,.90,0],f:['s',.045],m:.5,pai:'anteE',j:[.21,.94,0]},
 coxaD:{p:[-.105,.765,0],f:['c',.155,.065],m:7.5,pai:'pelve',j:[-.105,.99,0]},
 pernaD:{p:[-.105,.315,0],f:['c',.17,.05],m:3.5,pai:'coxaD',j:[-.105,.54,0],dob:[1,0,0]},
 peD:{p:[-.105,.045,.05],f:['b',.05,.025,.13],m:1.1,pai:'pernaD',j:[-.105,.09,0]},
 coxaE:{p:[.105,.765,0],f:['c',.155,.065],m:7.5,pai:'pelve',j:[.105,.99,0]},
 pernaE:{p:[.105,.315,0],f:['c',.17,.05],m:3.5,pai:'coxaE',j:[.105,.54,0],dob:[1,0,0]},
 peE:{p:[.105,.045,.05],f:['b',.05,.025,.13],m:1.1,pai:'pernaE',j:[.105,.09,0]},
};
export const NOMES=Object.keys(SEG);
// músculos: torque máximo (N·m, força de um homem treinado), frequência ω (rad/s) e amortecimento ζ. Ganho I·ω² e
// I·2ζω com I = inércia do próprio segmento (a junta esférica não passa rotação: cada segmento segue o seu alvo).
// Com passo de 1/600 s, ω·dt ≤ 0,2: estável. O que dá o peso do golpe é o torque máximo, não o ganho.
const MUSC={ventre:[260,40,1],peito:[220,40,1],cabeca:[40,30,1],bracoD:[90,40,1],anteD:[70,40,1],maoD:[45,60,1],
 bracoE:[90,40,1],anteE:[70,40,1],maoE:[30,50,1],coxaD:[300,45,1],pernaD:[260,45,1],peD:[110,40,1],coxaE:[300,45,1],pernaE:[260,45,1],peE:[110,40,1]};
// inércia que cada junta move (repouso): Σ m·d² de tudo que fica depois dela, mais a arma nos braços direito e esquerdo
const ISUB={};{const filhos={};for(const n of Object.keys(SEG)){const p=SEG[n].pai;if(p)(filhos[p]=filhos[p]||[]).push(n)}
 const desc=n=>[n,...(filhos[n]||[]).flatMap(desc)];
 for(const n of Object.keys(SEG)){if(!SEG[n].pai)continue;let I=0;for(const d of desc(n)){const s=SEG[d],r=len(sub(s.p,SEG[n].j));I+=s.m*(r*r+.01)}ISUB[n]=I}}
// Aproximação transversal em kg m² pelo eixo paralelo. A massa de cada
// peça é a mesma atribuída aos colisores na criação da arma.
export function distribuicao(A,pesos,total){
 let centro=0,I=0;
 for(let i=0;i<A.col.length;i++)centro+=pesos[i]*A.col[i].y/total;
 for(let i=0;i<A.col.length;i++){
  const c=A.col[i],meia=c.f[0]==='b'?c.f[2]:c.f[1];
  I+=A.m*pesos[i]/total*((c.y-centro)**2+meia**2/3);
 }
 return {centro,I};
}
export function inerciaJunta(h,n){
 let I=ISUB[n];const a=h.arma;
 if(a&&/^(braco|ante|mao)/.test(n)){
  const junta=a.juntas.find(j=>j.lado===n.slice(-1));
  if(junta){
   const d=n.startsWith('braco')?.56:n.startsWith('ante')?.28:0;
   const ig=a.distrib.I+a.A.m*(a.distrib.centro-junta.y)**2;
   I+=(a.A.m*d*d+ig)/a.juntas.length;
  }
 }
 if(h.escudo&&(n==='bracoE'||n==='anteE'))I+=ESCUDO_KG*(n==='bracoE'?.16:.04)+.3;
 return I;
}
const DOB={anteD:[0,2.5],anteE:[0,2.5],pernaD:[0,2.4],pernaE:[0,2.4]};   // +Z local do osso aponta para o cotovelo/joelho: dobrar é girar + em X   // cotovelo e joelho só dobram para um lado

// armas (massa, comprimento, pontos de pegada a partir do pomo/conto, colisores)
export const ARMAS={
 // medidas iguais às armas desenhadas no Hoste (corpo.js): osso = ponto da arma (do pomo/conto) onde fica a origem do osso
 // do desenho; alc = distância de luta; uma = só a mão direita segura
 espada:{nome:'espada longa',guarda:{m:[-.04,1.12,.36],d:[0,.75,.66]},m:1.42,L:1.085,peg:[.06,.2],cm:.3,col:[{f:['b',.012,.1,.012],y:.125},{f:['b',.1,.012,.015],y:.285,guarda:1},{f:['b',.022,.39,.004],y:.695,gume:1}],ponta:1.085,osso:.225,alc:1.5,Emax:160},
 acha:{nome:'acha de armas',guarda:{m:[-.04,1.12,.42],d:[-.26,.5,.83]},m:2.5,L:1.75,peg:[.55,1.05],cm:1.15,col:[{f:['c',.7,.018],y:.85},{f:['b',.02,.1,.06],y:1.63,gume:1,cabeca:1},{f:['b',.012,.06,.02],y:1.72,ponta:1}],ponta:1.75,osso:.13,alc:1.5,Emax:260},
 adaga:{nome:'adaga rondel',guarda:{m:[-.12,1.15,.36],d:[0,.25,.97]},m:.35,L:.44,peg:[0,.09],uma:1,cm:.16,col:[{f:['b',.012,.05,.012],y:.06},{f:['b',.035,.008,.035],y:.13,guarda:1},{f:['b',.011,.15,.004],y:.29,ponta:1}],ponta:.44,osso:.09,alc:.95,Emax:110},
 // lança de hoplita: uma mão no equilíbrio; o conto de bronze pesa mais que a ponta. peso = parte da massa em cada colisor
 lanca:{nome:'lança',guarda:{m:[-.26,1.56,.14],d:[0,-.05,1]},m:1.6,L:2.3,peg:[0,.66],uma:1,cm:1.02,col:[{f:['c',.97,.013],y:1.05,peso:1},{f:['b',.02,.12,.006],y:2.17,ponta:1,peso:.2},{f:['b',.013,.08,.013],y:.08,peso:.36}],ponta:2.3,osso:0,alc:2.15,Emax:120},
 malho:{nome:'malho',guarda:{m:[-.1,1.12,.38],d:[-.2,.7,.6]},m:2.2,L:1.06,peg:[.05,.35],cm:.85,col:[{f:['c',.45,.018],y:.47},{f:['b',.05,.08,.065],y:.98,cabeca:1}],ponta:1.06,osso:0,alc:1.4,Emax:240},
};

export async function criarMundo(RAPIER,{tam=30}={}){
 const world=new RAPIER.World({x:0,y:-9.81,z:0});world.timestep=1/240;world.numSolverIterations=8;
 const chao=world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
 const chaoC=world.createCollider(RAPIER.ColliderDesc.cuboid(tam,.1,tam).setTranslation(0,-.1,0).setFriction(.9),chao);
 const M={chaoC,RAPIER,world,homens:[],fila:new RAPIER.EventQueue(true),t:0,eventos:[],porColisor:new Map(),chaoH:chao.handle};
 // acha e malho não batem nos próprios antebraços e mãos: a haste passa colada a eles na pegada (as cápsulas do antebraço
 // ocupam o lugar dos dedos); sem isso a acha armada às costas ficava presa no antebraço e não vinha. Tronco, cabeça e
 // pernas continuam batendo: a arma não atravessa o próprio corpo.
 const PEGA={anteD:1,anteE:1,maoD:1,maoE:1};
 M.encaixados=new Map();M.hooks={filterContactPair:(c1,c2)=>{const A=M.porColisor.get(c1),B=M.porColisor.get(c2);if(M.encaixados.size&&M.encaixados.has(c1<c2?c1+'|'+c2:c2+'|'+c1))return 0;if(A&&B&&A.h===B.h&&(A.arma&&PEGA[B.seg]||B.arma&&PEGA[A.seg]||A.escudo&&!B.arma||B.escudo&&!A.arma))return 0;return 1},filterIntersectionPair:()=>true};
 return M;
}

// grupos de colisão (membro << 16 | com quem colide): o corpo não colide com o grupo 4 (haste de quem é da caixa, que só
// existe para aparar arma contra arma); a arma colide com tudo
export const G_CORPO=(0x0001<<16)|0xFFFB,G_ARMA=(0x0009<<16)|0xFFFF,G_HASTE=(0x0004<<16)|0x0008,G_CAIXA=(0x0010<<16)|0x0008,G_ARMA_LIVRE=(0x0008<<16)|0x0004;
function colisorDe(R,f){return f[0]==='b'?R.ColliderDesc.cuboid(f[1],f[2],f[3]):f[0]==='c'?R.ColliderDesc.capsule(f[1],f[2]):R.ColliderDesc.ball(f[1])}

// cria um homem em (x,z) olhando para o rumo yaw
export function criarHomem(M,{x=0,z=0,yaw=0,time=0,arma='espada',forca=1}={}){
 const R=M.RAPIER,w=M.world,rq=Q.yaw(yaw),h={time,yaw,forca,b:{},j:{},col:{},M,
  vida:{cabeca:0,tronco:0,bracoD:0,bracoE:0,pernaD:0,pernaE:0},consc:1,folego:1,equil:1,caido:0,
  transferencia:0,olharV:0,I:{},anc:{},alvoMao:[-.1,1.25,.45],quer:{vx:0,vz:0,yaw},pes:null,arma:null,mostra:{}};
 const grupo=time?0x0002:0x0001;
 for(const n of NOMES){const s=SEG[n],p=add([x,0,z],Q.rot(rq,s.p));
  const b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...p).setRotation(o4(rq)).setLinearDamping(.05).setAngularDamping(.8).setCanSleep(false));
  const c=w.createCollider(colisorDe(R,s.f).setMass(s.m).setCollisionGroups(G_CORPO).setFriction(n.startsWith('pe')?1.2:.6).setRestitution(0).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),b);
  h.b[n]=b;h.col[n]=c;M.porColisor.set(c.handle,{h,seg:n});const pi=b.principalInertia();h.I[n]=[pi.x,pi.y,pi.z]}   // eixos principais = eixos locais (formas alinhadas)
 for(const n of NOMES){const s=SEG[n];if(!s.pai)continue;const pb=h.b[s.pai],cb=h.b[n],pa=SEG[s.pai].p;
  const a1=sub(s.j,pa),a2=sub(s.j,s.p);h.anc[n]=o3(a2);
  const d=s.dob?R.JointData.revolute(o3(a1),o3(a2),o3(s.dob)):R.JointData.spherical(o3(a1),o3(a2));
  const jt=w.createImpulseJoint(d,pb,cb,true);jt.setContactsEnabled(false);if(s.dob&&DOB[n])jt.setLimits(DOB[n][0],DOB[n][1]);
  const raw=w.impulseJoints.raw;const mod=PESO.test(n)?1:0;for(const a of s.dob?[3]:EIXOS)raw.jointConfigureMotorModel(jt.handle,a,mod);h.j[n]=jt}   // 1 = por força (braços e coluna: sabem do peso que levam), 0 = por aceleração
 // braço contra coxa e mão contra coxa do mesmo homem: contato desligado (são vizinhos no corpo parado)
 h.pes={D:{p:v3(h.b.peD.translation()),planta:true,t:0,de:null,para:null},E:{p:v3(h.b.peE.translation()),planta:true,t:0,de:null,para:null}};
 if(arma)darArma(M,h,arma);
 M.homens.push(h);return h}

// Quem vira corpo físico no meio da fileira nasce com o escudo ou a haste já sobrepostos aos do vizinho (parede de escudos). Separar isso
// de uma vez arremessava os dois. Esses pares passam um pelo outro até se soltarem sozinhos; daí em diante batem como tudo.
export function encaixa(M,h){const w=M.world,meu=[],pe=h.b.pelve.translation(),perto=new Set(M.homens.filter(o=>{if(o===h)return false;const q=o.b.pelve.translation();return Math.hypot(q.x-pe.x,q.z-pe.z)<3}));
 const longo=e=>e.escudo||e.arma&&e.h.arma&&e.h.arma.tipo==='lanca',vz=[];
 for(const[c,e]of M.porColisor){if(e.h===h)meu.push([c,e]);else if(perto.has(e.h))vz.push([c,e])}
 for(const[c,e]of meu){const C=w.getCollider(c);if(!C)continue;for(const[d,f]of vz){if(!longo(e)&&!longo(f))continue;const D=w.getCollider(d);if(D&&C.intersectsShape(D.shape,D.translation(),D.rotation()))M.encaixados.set(c<d?c+'|'+d:d+'|'+c,[C,D])}}}
export function desencaixa(M){for(const[k,[C,D]]of M.encaixados)if(!M.porColisor.has(C.handle)||!M.porColisor.has(D.handle)||!C.intersectsShape(D.shape,D.translation(),D.rotation()))M.encaixados.delete(k)}

// escudo preso ao antebraço esquerdo: caixas (as mesmas do desenho) com 6,5 kg. q, p = giro e lugar em relação ao antebraço. Bate em tudo,
// menos no próprio corpo: para arma, empurra gente e encosta no escudo dos outros
const ESCUDO_KG=6.5;
export function darEscudo(M,h,caixas,q,p){const R=M.RAPIER;h.escudo={q,p,cols:caixas.map(k=>{const c=M.world.createCollider(R.ColliderDesc.cuboid(k.h[0],k.h[1],k.h[2]).setTranslation(...add(p,Q.rot(q,k.c))).setRotation(o4(q)).setMass(ESCUDO_KG/caixas.length)
  .setCollisionGroups(G_CORPO).setFriction(.4).setRestitution(0).setActiveHooks(R.ActiveHooks.FILTER_CONTACT_PAIRS),h.b.anteE);M.porColisor.set(c.handle,{h,seg:'escudo',escudo:true});return c})};h._m=0}
export function tirarEscudo(M,h){if(!h.escudo)return;for(const c of h.escudo.cols){M.porColisor.delete(c.handle);M.world.removeCollider(c,true)}h.escudo=null;h._m=0}
// com o escudo no braço, toda arma é de uma mão
const armaDe=(h,tipo)=>h.esc?{...ARMAS[tipo],uma:1}:ARMAS[tipo];
export function darArma(M,h,tipo){const R=M.RAPIER,w=M.world,A=armaDe(h,tipo);
 if(h.arma){w.removeRigidBody(h.arma.b);h.arma=null}
 // a arma nasce em guarda: mãos à frente do peito, ponta para a frente e para cima; os braços são postos lá antes
 const qy=Q.yaw(h.yaw),dir=nrm(Q.rot(qy,A.guarda.d)),qa=osso(sc(dir,-1),Q.rot(qy,[1,0,0]));   // +Y local da arma = do pomo para a ponta
 const pel=v3(h.b.pelve.translation()),R0=add([pel[0],0,pel[2]],Q.rot(qy,A.guarda.m)),base=sub(R0,sc(dir,A.peg[1])),L0=add(base,sc(dir,A.peg[0]));
 for(const l of h.esc?['D']:['D','E']){const s=l==='D'?-1:1,ombro=add([pel[0],0,pel[2]],Q.rot(qy,[s*.21,1.45,0])),alvo=l==='D'?R0:L0,polo=Q.rot(qy,[s*.6,-1,-.3]);
  const r=ik2(ombro,sub(alvo,sc(nrm(sub(alvo,ombro)),.04)),.29,.25,polo),giro=[[0,osso(sub(r.m,ombro),polo)],[0,osso(sub(r.fim,r.m),polo)]];endireita(giro[0],giro[1]);const q1=giro[0][1],q2=giro[1][1];
  const put=(n,p,q)=>{h.b[n].setTranslation(o3(p),true);h.b[n].setRotation(o4(q),true)};
  put('braco'+l,lerp(ombro,r.m,.5),q1);put('ante'+l,add(r.m,Q.rot(q2,[0,-.12,0])),q2);put('mao'+l,add(r.fim,Q.rot(q2,[0,-.04,0])),q2)}
 corpoArma(M,h,A,tipo,base,qa)}
// cria o corpo da arma em (base = pomo, qa) e prende as mãos nas pegadas
function corpoArma(M,h,A,tipo,base,qa,solta){const R=M.RAPIER,w=M.world;
 const b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...base).setRotation(o4(qa)).setCcdEnabled(true).setAngularDamping(.2).setLinearDamping(.02).setCanSleep(false));
 const massaCol=A.col.map(c=>c.peso||(c.gume||c.cabeca?3:1)),tot=massaCol.reduce((a,b)=>a+b,0);
 const cols=A.col.map((c,i)=>{const d=colisorDe(R,c.f).setTranslation(0,c.y,0).setMass(A.m*massaCol[i]/tot).setCollisionGroups(h.gArma||G_ARMA).setActiveHooks(tipo==='acha'||tipo==='malho'||tipo==='lanca'?R.ActiveHooks.FILTER_CONTACT_PAIRS:0).setFriction(.35).setRestitution(.05).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS);
  const cc=w.createCollider(d,b);M.porColisor.set(cc.handle,{h,arma:true,parte:c});return cc});
 h.arma={tipo,A,b,cols,reforco:0,juntas:[],distrib:distribuicao(A,massaCol,tot)};h._m=0;
 // pegada: mão direita na pegada da frente (fixa), mão esquerda na de trás (esférica: o punho gira)
 pegar(M,h,'D',A.peg[1]);if(!A.uma&&!solta)pegar(M,h,'E',A.peg[0]);h.pegE=A.peg[0];h.pegY=null;h.curta=false}
// arma que já está numa pose (vinda do desenho): as mãos vão até as pegadas e prendem
// peg: onde cada mão já segura (metros do pomo; null = essa mão está solta e vai ao cabo depois)
export function darArmaEm(M,h,tipo,base,qa,peg){let A=armaDe(h,tipo);const solta=peg&&peg[0]==null&&!A.uma;if(peg)A={...A,peg:[peg[0]??A.peg[0],peg[1]]};if(h.arma){M.world.removeRigidBody(h.arma.b);h.arma=null}
 for(const[l,y]of[['D',A.peg[1]],['E',A.peg[0]]]){if(l==='E'&&(A.uma||solta))continue;h.b['mao'+l].setTranslation(o3(add(base,Q.rot(qa,[0,y,0]))),true)}
 corpoArma(M,h,A,tipo,base,qa,solta);if(solta)h.volta=true}
// homem que nasce na pose em que já está (pose: segmento → [posição, quatérnio] no mundo), andando a v
// cotovelo e joelho são dobradiças: os dois ossos têm de nascer com o mesmo eixo. No desenho o braço de quem está sem arma pode vir
// torcido até 155° em relação ao antebraço; preso assim na dobradiça, o homem inteiro era arremessado. Mantém a direção dos ossos e
// acerta só a torção em volta deles.
function endireita(a,b){const r=Q.log(Q.mul(Q.conj(a[1]),b[1]));if(Math.hypot(r[1],r[2])<.12&&r[0]>-.05)return;
 const u=Q.rot(a[1],[0,-1,0]),f=Q.rot(b[1],[0,-1,0]);let x=cross(u,f);if(len(x)<.12){x=Q.rot(a[1],[1,0,0]);x=sub(x,sc(f,dot(x,f)))}x=nrm(x);
 const base=d=>{const y=sc(d,-1),e=nrm(sub(x,sc(y,dot(x,y))));return Q.base(e,y,cross(e,y))};a[1]=base(u);b[1]=base(f)}
export function criarHomemPose(M,o,pose,v=[0,0,0]){const h=criarHomem(M,{...o,arma:null});h.esc=!!o.esc;
 // as juntas nascem fechadas: cada segmento é encostado no pai mantendo o giro que tinha. Numa pose de passagem (quem acaba de
 // se levantar) os segmentos vinham soltos, e a junta, ao fechar de uma vez, arremessava o homem a mais de 15 m/s
 for(const[f,p]of[['anteD','bracoD'],['anteE','bracoE'],['pernaD','coxaD'],['pernaE','coxaE']])if(pose[f]&&pose[p])endireita(pose[p],pose[f]);
 {const mao0=pose.maoD&&pose.maoD[0];for(const n of NOMES){const s=SEG[n],a=pose[n],b=s.pai&&pose[s.pai];if(!a||!b)continue;
   const J=add(b[0],Q.rot(b[1],sub(s.j,SEG[s.pai].p))),K=add(a[0],Q.rot(a[1],sub(s.j,s.p))),e=sub(J,K);if(len(e)>(n.startsWith('braco')?.06:.004))a[0]=add(a[0],e);h.abriu=Math.max(h.abriu||0,len(e))}
  if(pose.arma&&mao0)pose.arma[0]=add(pose.arma[0],sub(pose.maoD[0],mao0))}
 for(const n of NOMES){const s=pose[n];if(s){h.b[n].setTranslation(o3(s[0]),true);h.b[n].setRotation(o4(s[1]),true)}h.b[n].setLinvel(o3(v),true)}
 for(const l of['D','E'])Object.assign(h.pes[l],{p:v3(h.b['pe'+l].translation()),planta:true,t:0,de:null,para:null});
 h.yawC=o.yaw;
 if(o.arma){if(pose.arma)darArmaEm(M,h,o.arma,pose.arma[0],pose.arma[1],pose.peg);else darArma(M,h,o.arma)}
 return h}
export function remover(M,h){if(h.arma)M.world.removeRigidBody(h.arma.b);for(const n of NOMES)M.world.removeRigidBody(h.b[n]);
 for(const[k,e]of M.porColisor)if(e.h===h)M.porColisor.delete(k);M.homens=M.homens.filter(x=>x!==h)}

export function pegar(M,h,lado,y){const R=M.RAPIER,w=M.world,a=h.arma;if(!a)return;const mao=h.b['mao'+lado];
 // leva a mão até o ponto da pegada antes de prender (a junta não pode nascer esticada)
 const q=q4(a.b.rotation());
 const qm=q4(mao.rotation()),rel=Q.mul(Q.conj(qm),q);if(lado==='D')a.relD=rel;   // mão → arma (para o punho saber girar a mão)
 const d=lado==='D'?R.JointData.fixed({x:0,y:0,z:0},o4([0,0,0,1]),{x:0,y:y,z:0},o4(Q.conj(rel))):R.JointData.spherical({x:0,y:0,z:0},{x:0,y:y,z:0});
 const jt=w.createImpulseJoint(d,mao,a.b,true);jt.setContactsEnabled(false);a.juntas.push({lado,jt,y})}
export function soltarMao(M,h,lado){const a=h.arma;if(!a)return;for(const j of a.juntas.filter(j=>j.lado===lado))M.world.removeImpulseJoint(j.jt,true);a.juntas=a.juntas.filter(j=>j.lado!==lado)}
export function temMao(h,lado){return!!(h.arma&&h.arma.juntas.some(j=>j.lado===lado))}

// ---------- músculos ----------
// PD entre o segmento e o pai, para uma orientação desejada no mundo. Torque interno: o pai recebe o oposto
// (o momento do corpo se conserva; girar o braço gira o tronco ao contrário). Força limitada × saúde × fôlego.
// Músculo = motor da junta do Rapier (resolvido junto com as juntas, implícito: pode ser firme sem explodir).
// Alvo: a rotação relativa pai→filho que deixa o filho na orientação desejada no mundo, com o pai onde está.
// Rigidez I·ω² e amortecimento I·2ζω (N·m), com I = tudo que a junta move, arma incluída; teto = torque máximo.
const EIXOS=[3,4,5],PESO=/^(braco|ante|mao|ventre|peito|cabeca)/;   // juntas que carregam outros segmentos: motor por força, com a inércia de tudo que levam
// (por aceleração o Rapier só enxerga os dois corpos da junta: o ventre não aguentava peito, cabeça e braços, e a coluna dobrava)
function musculo(h,n,qDes,dt,k=1,ang=null){const s=SEG[n],j=h.j[n],p=h.b[s.pai],[tmax,w,z]=MUSC[n];
 const pedido=Q.mul(Q.conj(q4(p.rotation())),qDes);
 const rel=n.startsWith('braco')||n.startsWith('mao')?limiteJunta(n,pedido)||pedido:pedido,e=Q.log(rel),f=forcaDe(h,n)*k,ww=w*Math.sqrt(f),I=PESO.test(n)?inerciaJunta(h,n):1,kp=I*ww*ww,kd=I*2*z*ww;let T=tmax*f;
 // punho: força × velocidade (Hill). Girando a mão para o alvo, o torque cai com a velocidade do giro (≈ 70 rad/s é o
 // máximo de um punho); freando, vale o torque todo. Sem isso a adaga leve gira a mais de 100 rad/s.
 if(n[0]==='m'){const wr=sub(v3(h.b[n].angvel()),v3(p.angvel())),ew=Q.rot(q4(p.rotation()),e);if(dot(wr,ew)>0)T*=Math.max(.3,1-len(wr)/70)}
 if(s.dob){
  const [min,max]=DOB[n];
  motor(h,n,[Math.max(min,Math.min(max,ang??dot(e,s.dob)))],kp,kd,T);return
 }
 // esférica: o motor do Rapier mede o erro por eixo de um jeito que erra com ângulos grandes. Então o quadro da junta no
 // filho é girado para que "erro zero" seja a pose desejada, e o alvo dos três eixos é sempre 0 (exato em qualquer ângulo)
 h.j[n].setLocalFrame2(h.anc[n],o4(Q.conj(rel)));motor(h,n,[0,0,0],kp,kd,T)}
// a API do Rapier para JS não expõe motor na junta esférica: vai direto no conjunto de juntas
function motor(h,n,alvos,kp,kd,T){const raw=h.M.world.impulseJoints.raw,hd=h.j[n].handle;
 for(let i=0;i<alvos.length;i++){raw.jointConfigureMotorPosition(hd,EIXOS[i],alvos[i],kp,kd);raw.jointSetMotorMaxForce(hd,EIXOS[i],T)}}
function forcaDe(h,n){const v=h.vida,fol=.45+.55*h.folego,c=h.consc;let f=h.forca*fol*c;
 // cansaço local, o mesmo da caixa: braços até -32%, pernas até -28%
 if(/^(braco|ante|mao)/.test(n))f*=1-.32*(h.cansaBraco||0);else if(/^(coxa|perna|pe[DE])/.test(n))f*=1-.28*(h.cansaPerna||0);
 if(n.endsWith('D')&&(n.startsWith('braco')||n.startsWith('ante')||n.startsWith('mao')))f*=1-v.bracoD*.85;
 else if(n.endsWith('E')&&(n.startsWith('braco')||n.startsWith('ante')||n.startsWith('mao')))f*=1-v.bracoE*.85;
 else if(n==='coxaD'||n==='pernaD'||n==='peD')f*=1-v.pernaD*.8;else if(n==='coxaE'||n==='pernaE'||n==='peE')f*=1-v.pernaE*.8;
 else f*=1-v.tronco*.5;return Math.max(.02,f)}

// IK de dois ossos: devolve o ponto do cotovelo/joelho
function ik2(a,alvo,l1,l2,polo){let d=sub(alvo,a),L=len(d);const Lm=Math.min(L,l1+l2-1e-3);d=nrm(d);
 const ca=(l1*l1+Lm*Lm-l2*l2)/(2*l1*Lm),sa=Math.sqrt(Math.max(0,1-ca*ca));let pp=sub(polo,sc(d,dot(polo,d)));pp=len(pp)<1e-4?[0,0,1]:nrm(pp);
 return{m:add(a,add(sc(d,l1*ca),sc(pp,l1*sa))),fim:add(a,sc(d,Math.min(L,Lm)))}}

// ---------- passo de controle de um homem ----------
// h.quer: vx, vz (m/s no mundo), yaw (rumo), corre. h.alvoMao: ponto da mão direita no espaço do tronco (x direita
// do homem é -x local, como no resto do Hoste: x local + = esquerda). h.mira: direção desejada da arma (local).
export function controlar(M,h,dt){
 const b=h.b,pel=b.pelve,pp=v3(pel.translation()),pv=v3(pel.linvel()),qp=q4(pel.rotation());
 const up=Q.rot(qp,[0,1,0]),incl=Math.acos(Math.max(-1,Math.min(1,up[1])));
 const peit=b.peito,qpe=q4(peit.rotation()),upPe=Q.rot(qpe,[0,1,0]);
 // de pé ou caído: inclinado demais, sem consciência ou sem equilíbrio, as pernas não seguram mais
 const apoio=['D','E'].filter(l=>h.pes[l].planta&&(noChao(M,h.col['pe'+l])||b['pe'+l].translation().y<.16));   // pé plantado quase no chão ainda apoia (sola e tornozelo cedem)
 // levantando, a inclinação ainda é grande: não conta como nova queda (só a falta de consciência derruba de novo)
 if(h.caido<=0&&((incl>.95&&!(h.levanta>0))||h.consc<.25||h.equil<0)){h.caido=2.5+Math.random()*2;h.levanta=0;h.tMole=0;h.ladoQ=null;evento(M,h,'caiu')}
 if(h.caido>0){h.caido-=dt;if(!(M.desliga||{}).mole)mole(h,dt);
  if(h.caido<=0){if(h.consc<.25)h.caido=1;else{h.equil=.7;h.levanta=1.6;for(const l of['D','E']){const p=v3(b['pe'+l].translation());Object.assign(h.pes[l],{planta:true,p:[p[0],0,p[2]]})}}}return}
 // as pernas não aguentam (quadril baixo por 0,4 s sem estar se levantando): caiu, não fica agachado flutuando
 h.baixo=pp[1]<.62&&!(h.levanta>0)?(h.baixo||0)+dt:0;if(h.baixo>.4)h.equil=-.01;
 h.equil=Math.min(1,h.equil+dt*.5);// Sustentar a arma na horizontal exige torque mesmo em guarda.
 const a=h.arma;
 let custo=0;
 if(a&&a.juntas.length){
  const eixo=Q.rot(q4(a.b.rotation()),[0,1,0]);
  const apoio=a.juntas.reduce((s,j)=>s+j.y,0)/a.juntas.length;
  const torque=a.A.m*9.81*Math.abs(a.distrib.centro-apoio)*Math.hypot(eixo[0],eixo[2]);
  custo=Math.min(.05,.004*torque/a.juntas.length);
 }
 h.folego=Math.max(0,Math.min(1,h.folego+dt*(.04-custo)));
 // o rumo muda no ritmo dos pés (≈ 3 rad/s andando, mais devagar com pressa de golpe); girar de uma vez torce as pernas
 if(h.yawC==null)h.yawC=h.yaw;{const d=Math.atan2(Math.sin(h.quer.yaw-h.yawC),Math.cos(h.quer.yaw-h.yawC)),vm=3.2*dt;h.yawC+=Math.max(-vm,Math.min(vm,d))}
 const yaw=h.yawC,qy=Q.yaw(yaw),fw=Q.rot(qy,[0,0,1]),lado=Q.rot(qy,[1,0,0]);
 const lev=h.levanta>0?(h.levanta-=dt,Math.min(1,.25+.75*(1-h.levanta/1.6))):1;
 // 1) tronco. Intenção do golpe: para onde a mão vai (alvoMao, no espaço do rumo) e com que pressa (vAlvo, filtrada em
 //    ~40 ms). Cadeia de baixo para cima (chicote): a pelve gira primeiro (adianta-se pela pressa), o ventre depois e o peito
 //    por último; quem leva o braço é o peito, e a arma vem atrás pela inércia. No fim do golpe a pelve freia antes.
 const mao=h.alvoMao;if(!h._m0)h._m0=mao.slice();const k=Math.min(1,dt*25);h.vAlvo=h.vAlvo||[0,0,0];
 for(let i=0;i<3;i++){h.vAlvo[i]+=((mao[i]-h._m0[i])/dt-h.vAlvo[i])*k}h._m0=mao.slice();
 const va=h.vAlvo,G=mao[0]*1.1+(h.giroExtra||0)+.2*(h.viraCab||0),Gd=va[0]*1.1,cl=x=>Math.max(-1,Math.min(1,x));
 const pressa=Math.min(1,Math.max(0,(len(va)-1.2)/3));h.pressa=pressa;   // 0 parado … 1 golpe com tudo
 // Transferência rápida no ataque, retorno mais lento à base de guarda.
 const alvoCarga=Math.max(-.45,Math.min(.9,.22*va[2]+.35*pressa*(va[2]>-.5?1:0)));
 h.transferencia+=(alvoCarga-h.transferencia)*(1-Math.exp(-dt*(Math.abs(alvoCarga)>Math.abs(h.transferencia)?24:11)));
 let inc=Math.max(-.25,Math.min(.4,(mao[2]-.4)*.5+(1.25-mao[1])*.25+.09*pressa+.05*h.transferencia))+(h.curva||0)*(1-.6*pressa);   // curva: dor e medo dobram o tronco   // no golpe o peso vai à frente
 // andando: a pelve acompanha a perna da frente, o peito gira ao contrário e o tronco tem a postura de cada um
 const an=h.an||ANDAR,mc=(h.marcha||0)*(1-pressa),pD=h.pes.D.ar&&!h.pes.D.planta?h.pes.D.ar:h.pes.D.p,pE=h.pes.E.ar&&!h.pes.E.planta?h.pes.E.ar:h.pes.E.p;
 h.balanco=mc*(an.braco??.55)*Math.max(-.6,Math.min(.6,dot(sub(pD,pE),fw)));   // o braço livre vai à frente com a perna do outro lado
 const giraP=-mc*Math.max(-.16,Math.min(.16,dot(sub(pE,pD),fw)*.17*an.quadril)),giraT=-giraP*.7*an.ombro;
 inc+=mc*(.03+.13*(h.corrida||0)+an.tronco+.07*(h.cansaPerna||0));
 const qPel=Q.mul(qy,Q.axis([0,1,0],cl(G+Gd*.10)*.55+giraP));
 const qVen=Q.mul(qy,Q.mul(Q.axis([0,1,0],cl(G+Gd*.05)*.78),Q.axis([1,0,0],inc*.5)));
 // contrapeso: nos cortes fortes o tronco se inclina contra o lado para onde a mão vai (o peso do corpo equilibra o da
 // arma que sai); o quadril, que já se adiantou, freia antes e fica girado ao contrário do ombro no fim do golpe
 const lean=Math.max(-.12,Math.min(.12,-va[0]*.035*pressa));
 const qPei=Q.mul(qy,Q.mul(Q.axis([0,1,0],cl(G)+giraT),Q.mul(Q.axis([1,0,0],inc),Q.axis([0,0,1],lean))));
 // expiração no impacto: o golpe sai com o ar soltando e o abdome travado. Tronco mais firme com a pressa e logo depois
 // de acertar (h.tensao, 0,3 s), e um leve fechar do tronco (o "kiai" encolhe as costelas)
 h.tensao=Math.max(0,(h.tensao||0)-dt/.3);const ten=Math.max(pressa*.6,h.tensao),kT=1+.5*ten;
 const X=M.desliga||{};if(!X.tronco){musculo(h,'ventre',Q.mul(qVen,Q.axis([1,0,0],.05*ten)),dt,kT);musculo(h,'peito',qPei,dt,kT)}
 // a cabeça olha para o alvo
 // olhos e cabeça antecipam: armando e golpeando, olham para onde o golpe vai entrar (h.olhar, posto pela IA), antes de o
 // tronco virar, e viram mais depressa (sacada)
 const alvoV=h.olhar?sub(h.olhar,v3(b.cabeca.translation())):h.alvo?sub(v3(h.alvo.b.cabeca.translation()),v3(b.cabeca.translation())):fw;
 // a cabeça gira até ~65° para cada lado do tronco. Alvo mais para trás do que isso não prende o olhar: quem foge olha para
 // onde corre, com olhadas rápidas por cima do ombro (h.viraCab)
 const yT=Math.atan2(fw[0],fw[2]),aC=Math.atan2(alvoV[0],alvoV[2])-yT,rC=Math.atan2(Math.sin(aC),Math.cos(aC)),alC=h.foge||!h.olhar&&Math.abs(h.viraCab||0)>.15?(h.viraCab||0):Math.abs(rC)>2?0:Math.max(-1.15,Math.min(1.15,rC));
 h.cabY=(h.cabY||0)+Math.max(-7*dt,Math.min(7*dt,(alC-(h.cabY||0))*Math.min(1,dt*14)));const yc=yT+h.cabY,arf=h.foge||Math.abs(rC)>2?.05:-Math.atan2(alvoV[1],Math.hypot(alvoV[0],alvoV[2]));
 h.olharV+=(Math.max(-.4,Math.min(.5,arf))-h.olharV)*(1-Math.exp(-dt*(h.olhar?23:12)));
 if(!X.cabeca)musculo(h,'cabeca',Q.mul(Q.yaw(yc),Q.axis([1,0,0],h.olharV+mc*an.cabeca*(h.alvo?.3:1))),dt,h.olhar?1.6:1);
 // 2) a pelve é segurada pelas pernas no chão: força vertical (altura), horizontal (andar) e torque (ficar em pé),
 //    com a reação aplicada nos pés de apoio. Sem pé no chão, nada disso existe e o corpo cai.
 const mT=massaTotal(h),fPer=sustenta(h)*lev;
 if(apoio.length&&!X.apoio){
  const mm=h.marcha||0;let hAnda=1.005;   // andando o joelho de apoio fica quase reto: o quadril sobe no meio do apoio e desce com as pernas abertas
  if(mm>.01)for(const l of apoio){const p=h.pes[l].p,d=Math.hypot(p[0]-pp[0],p[2]-pp[2]);hAnda=Math.min(hAnda,Math.sqrt(Math.max(.3,.783-d*d))+.13+calcanhar(h.pes[l].fp||0))}
  const h0=h.base?.94:.95,hAlvo=h0+(Math.max(.9,hAnda)-h0)*mm-(h.agacha||0)-(h.carrega||0)-.05*(h.pressa||0)-(1-lev)*.4,ePos=hAlvo-pp[1];
  let Fy=mT*9.81*.92+ePos*mT*90-pv[1]*mT*14;Fy=Math.max(0,Math.min(mT*9.81*1.6*fPer,Fy));
  // troca de peso e passo: no golpe o quadril vai junto com a mão (à frente quando ela vai à frente, um pouco atrás quando
  // arma para trás); os pés acompanham pelo planejador de passos, e o corpo desce um pouco (joelhos cedem para dar a base)
  const ida=h.transferencia;
  const corre=h.quer.corre&&Math.min(forcaDe(h,'coxaD'),forcaDe(h,'coxaE'))>.55?1:0,   // com uma perna ruim não corre: manca
   vmax=(corre?3.2:1.4+ida)*fPer,vq=clampLen([h.quer.vx+fw[0]*ida,0,h.quer.vz+fw[2]*ida],vmax);
  // centro de massa acima do meio dos pés: o corpo inclina para frear ou acelerar, como de verdade
  const gV=5+5*mm;let F=[(vq[0]-pv[0])*mT*gV,0,(vq[2]-pv[2])*mT*gV];F=clampLen(F,mT*9.81*.5*fPer);
  const Ft=[F[0],Fy,F[2]];pel.applyImpulse(o3(sc(Ft,dt)),true);
  // Projeta o peso entre os contatos. As duas reações somam a força da pelve.
  let direita=1;
  if(apoio.length===2){
   const d=h.pes.D.p,e=h.pes.E.p,dx=d[0]-e[0],dz=d[2]-e[2];
   const x=pp[0]+fw[0]*ida*.09,z=pp[2]+fw[2]*ida*.09;
   direita=Math.max(.15,Math.min(.85,((x-e[0])*dx+(z-e[2])*dz)/(dx*dx+dz*dz||1)));
  }
  for(const l of apoio){
   const carga=apoio.length===1?1:l==='D'?direita:1-direita;
   b['pe'+l].applyImpulse(o3(sc(Ft,-dt*carga)),true);
  }
  // equilíbrio: torque que põe a pelve em pé e no rumo. Não vai para os pés (a sola de 26 cm não segura esse torque e o pé
  // viraria); no corpo de verdade é tornozelo + quadril + passo. Aqui é a "capacidade de equilíbrio", que golpe e tropeço
  // tiram. Sem pé no chão, zero.
  const e=Q.log(Q.mul(qPel,Q.conj(qp))),wv=v3(pel.angvel()),Ip=Math.min(...h.I.pelve)*3,wP=80*Math.sqrt(fPer);
  let T=sub(sc(e,Ip*wP*wP*h.equil),sc(wv,Ip*2*wP));T=clampLen(T,520*fPer*Math.max(.2,h.equil));pel.applyTorqueImpulse(o3(sc(T,dt)),true);
 }
 // 3) pernas: passo quando o pé fica longe de onde deveria estar; IK leva coxa e perna; o pé vai pelo ar em arco
 passos(h,dt,pp,pv,qy,fw,lado);
 if(!X.pernas)for(const l of['D','E']){const s=l==='D'?-1:1,P=h.pes[l],hip=add(pp,Q.rot(qp,[s*.105,-.06,0]));
  const alvo=P.planta?add(P.p,[0,calcanhar(P.fp||0),0]):P.ar;const r=ik2(hip,add(alvo,[0,.07,0]),.45,.45,add(fw,[0,.2,0]));
  musculo(h,'coxa'+l,osso(sub(r.m,hip),fw),dt);musculo(h,'perna'+l,osso(sub(r.fim,r.m),fw),dt);
  musculo(h,'pe'+l,Q.mul(Q.yaw(yaw+s*(h.an?h.an.abre:.12)),Q.axis([1,0,0],P.fp||0)),dt);
  if(!P.planta){const pe=b['pe'+l],d=sub(add(P.ar,Q.rot(qy,[0,.025,.05])),v3(pe.translation())),c=(h.marcha||0)*(h.corrida||0);   // correndo, a perna é lançada à frente com mais força
   pe.applyImpulse(o3(clampLen(sc(sub(sc(d,400+900*c),sc(sub(v3(pe.linvel()),P.vAr||[0,0,0]),25+35*c)),dt*1.1),(40+90*(h.marcha||0)+260*c)*dt)),true)}}
 // 4) braços e arma
 if(!X.bracos)bracos(M,h,dt,qpe);
}
// quanto as pernas seguram o corpo. A perna boa leva a maior parte do peso da ferida, e cansaço dobra um pouco os joelhos mas não
// impede de ficar em pé: a pior perna mandava nas duas, e um homem ferido na coxa ou sem fôlego ficava agachado, balançando
function sustenta(h){const f=(.45+.55*Math.max(.75,h.folego))/(.45+.55*h.folego),a=forcaDe(h,'coxaD')*f,b=forcaDe(h,'coxaE')*f;return Math.min(1,.78*Math.max(a,b)+.22*Math.min(a,b))}
function noChao(M,c){let toca=false;M.world.contactPair(c,M.chaoC,(man)=>{if(man.numContacts()>0)toca=true});return toca}
function massaTotal(h){if(h._m)return h._m;let m=0;for(const n of NOMES)m+=SEG[n].m;return h._m=m+(h.arma?h.arma.A.m:0)+(h.escudo?ESCUDO_KG:0)}
// limites das juntas esféricas (rad), em torno de x (+ = dobra para a frente na coluna e no pé; na coxa, − = joelho sobe), y (giro) e
// z (abre para o lado; o lado direito é espelhado). Sem isto o pescoço de quem caía dobrava 166° e a coxa 160°.
// Punho no referencial do antebraço. O eixo Y inclui a rotação do rádio
// porque o modelo usa um único segmento para os dois ossos.
const ROM={mao:[[-1.05,1.12],[-1.42,1.42],[-.48,.62]],cabeca:[[-.85,.75],[-1.15,1.15],[-.6,.6]],peito:[[-.25,.55],[-.45,.45],[-.35,.35]],ventre:[[-.25,.55],[-.4,.4],[-.3,.3]],
 coxa:[[-2.05,.3],[-.6,.6],[-.3,.75]],pe:[[-.45,.8],[-.3,.3],[-.35,.35]]};
export function limiteJunta(n,rel){   // rel: rotação pai→filho. Devolve null se está dentro do que o corpo deixa, senão a rotação mais próxima permitida
 const l=n.slice(-1);
 if(n.startsWith('braco')){
  // Limitar a direção sobre a esfera unitária. Normalizar depois de
  // cortar um eixo deixava o braço voltar para trás no limite.
  const s=l==='D'?-1:1,d=Q.rot(rel,[0,-1,0]);
  if(d[2]>=-.6&&s*d[0]>=-.65)return null;
  const x=s*Math.max(-.65,s*d[0]),z=Math.max(-.6,d[2]);
  const f=[x,(d[1]>0?1:-1)*Math.sqrt(Math.max(0,1-x*x-z*z)),z];
  const ax=cross(d,f),sn=len(ax);
  return sn<1e-6?null:Q.mul(Q.axis(sc(ax,1/sn),Math.atan2(sn,dot(d,f))),rel);
 }
 const L=ROM[n]||ROM[n.slice(0,-1)];if(!L)return null;const e=Q.log(rel),z=l==='D'?-1:1,c=[Math.max(L[0][0],Math.min(L[0][1],e[0])),Math.max(L[1][0],Math.min(L[1][1],e[1])),ROM[n]?Math.max(L[2][0],Math.min(L[2][1],e[2])):z*Math.max(L[2][0],Math.min(L[2][1],e[2]*z))];
 const a=len(c);return len(sub(c,e))<.02?null:a<1e-5?[0,0,0,1]:Q.axis(sc(c,1/a),a)}
// caindo e no chão. Quem está consciente se protege: queixo recolhido, mãos para o chão do lado em que cai, joelhos dobrando.
// Quem desmaia ou morre perde a força em ~0,2 s, não de uma vez. Nos dois, as juntas param onde as de uma pessoa param.
function mole(h,dt){const b=h.b,vivo=h.vivo!==false;h.tMole=(h.tMole||0)+dt;
 const ton=vivo?Math.min(1,.25+h.tMole/.18):Math.exp(-h.tMole/.12)*.6,qT=q4(b.peito.rotation()),up=Q.rot(qT,[0,1,0]),fr=Q.rot(qT,[0,0,1]);
 // para que lado cai: inclinação do tronco vista por ele (+1 de cara, −1 de costas). Guardada enquanto ainda está caindo
 if(h.ladoQ==null||up[1]>.35){const f=[fr[0],0,fr[2]],l=len(f),i=Math.hypot(up[0],up[2]);if(l>.2&&i>.1)h.ladoQ=(up[0]*f[0]+up[2]*f[2])/(l*i)}
 const fq=h.ladoQ??0,frente=Math.max(0,fq),tras=Math.max(0,-fq),chao=b.peito.translation().y<.45,X=(x)=>Q.axis([1,0,0],x);
 const alvo=vivo?{cabeca:X(.55*tras-.45*frente+.1),peito:X(.2*tras+.08),ventre:X(.2*tras+.08),coxaD:X(-.45-.5*tras),coxaE:X(-.3-.4*tras),pernaD:.7+.3*tras,pernaE:.5+.3*tras,peD:X(.2),peE:X(.2)}:{};
 if(vivo)for(const l of['D','E']){const s=l==='D'?-1:1;   // mãos: à frente do peito quando cai de cara, ao lado do quadril quando cai de costas, recolhidas depois de cair
  const m=chao?[s*.24,-.12,.3]:[s*(.27+.12*tras),.02-.3*tras,.42*frente+.12-.22*tras],o=[s*.21,.08,0],r=ik2(o,m,.29,.29,[s*.6,-1,-.3]);
  const qa=osso(sub(r.m,o),[s*.6,-1,-.3]),qb=osso(sub(r.fim,r.m),[s*.6,-1,-.3]);alvo['braco'+l]=qa;alvo['ante'+l]=Math.max(0,Q.log(Q.mul(Q.conj(qa),qb))[0])}
 for(const n of NOMES){const s=SEG[n];if(!s.pai)continue;const pes=PESO.test(n),I=pes?ISUB[n]:1,T=MUSC[n][0],a=alvo[n];
  if(s.dob){const at=dot(Q.log(Q.mul(Q.conj(q4(b[s.pai].rotation())),q4(b[n].rotation()))),s.dob),w=7*Math.sqrt(ton);motor(h,n,[a??at],a==null&&vivo?0:I*w*w*ton,I*12,T*(.12+.25*ton));continue}
  const rel=Q.mul(Q.conj(q4(b[s.pai].rotation())),q4(b[n].rotation())),lim=limiteJunta(n,rel);
  if(lim){h.j[n].setLocalFrame2(h.anc[n],o4(Q.conj(lim)));motor(h,n,[0,0,0],I*400,I*30,T*1.3);continue}   // ligamento: segura no fim do curso, com ou sem consciência
  const w=8*ton;h.j[n].setLocalFrame2(h.anc[n],o4(Q.conj(a||rel)));motor(h,n,[0,0,0],a?I*w*w:0,I*12,T*(.12+.25*ton))}}
const ANDAR={tempo:1,largura:1,pe:1,quadril:1,ombro:1,tronco:0,cabeca:0,braco:.55,coxo:0,abre:.12};
function passos(h,dt,pp,pv,qy,fw,lado){const P=h.pes,base=[pp[0],0,pp[2]],an=h.an||ANDAR;
 // a passada é planejada pela velocidade média (~0,25 s), não pelo vaivém de cada apoio
 {const v=h.vPasso||(h.vPasso=[pv[0],0,pv[2]]),k=Math.min(1,dt*6);   // quem arranca já põe o pé adiante: conta também a velocidade que quer
  const lim=1.4/Math.max(1.4,Math.hypot(h.quer.vx,h.quer.vz)*(h.quer.corre?.45:1));v[0]+=(pv[0]*.65+h.quer.vx*lim*.35-v[0])*k;v[2]+=(pv[2]*.65+h.quer.vz*lim*.35-v[2])*k;pv=v}
 const velocidade=Math.hypot(h.quer.vx,h.quer.vz),sp=Math.hypot(pv[0],pv[2]);
 const anda=Math.min(1,Math.max(0,(velocidade-.25)/.35));
 // marcha: quem se desloca (também correndo e fugindo); golpeando ou aparando, um pouco da base da luta fica.
 const marcha=(h.quer.corre||h.foge||!h.ia||h.ia.st==='guarda'?1:.75)*anda*Math.min(1,Math.max(0,(sp-.15)/.25));
 const cautela=Math.min(1,(h.medo||0)+.6*(h.aperto||0)),cansa=h.cansaPerna||0;
 const u=sp>.05?[pv[0]/sp,0,pv[2]/sp]:fw,rf=dot(u,fw),rl=dot(u,lado),corre=Math.min(1,Math.max(0,(sp-1.6)/1));
 // O pé pousa à frente do quadril tanto quanto vai ficar para trás ao sair: meia = v·(tempo de apoio)/2. Sem isso as pernas
 // ficavam arrastadas atrás do corpo. T = tempo entre dois contatos (Murray 1964: ~0,5 s a 1,4 m/s; correndo ~0,33 s).
 const T=Math.max(.3,Math.min(.72,(.74-.16*sp)*(1+.9*(an.tempo-1))*(1-.08*cautela-.06*cansa)*(1-.35*rl*rl)*(1-.1*Math.max(0,-rf))));
 const duplo=T*(.2+.08*cansa)*(1-corre),voo=T-duplo,meia=Math.min(.4+.08*corre,sp*(T+duplo)*.5);
 h.marcha=(h.marcha||0)+(marcha*(h.quer.corre||h.foge||!h.ia||h.ia.st==='guarda'?1:.2)-(h.marcha||0))*Math.min(1,dt*10);h.corrida=corre;
 for(const l of['D','E']){const s=l==='D'?-1:1,F=P[l],O=P[l==='D'?'E':'D'];
  // parado ou lutando: base aberta, um pé à frente (h.base, a mesma da caixa); andando, os pés vêm para baixo do corpo
  const b=h.base?h.base[l]:[s*.16,l==='E'?.08:-.06],k=h.base?anda:0,larg=s*(.12+(.1*an.largura-.12)*marcha),bx=b[0]+(larg-b[0])*k,bz=b[1]*(1-k);
  const resta=F.planta?voo:Math.max(0,F.dur-F.t),ganho=Math.min(.16,.72/Math.max(.1,sp)),dist=sp*ganho*(1-marcha)+marcha*(sp*resta+meia);
  const des=add(add(base,sc(lado,bx)),add(sc(fw,bz),sc(u,sp>.05?dist:0)));des[1]=0;
  // de lado as pernas não se cruzam
  if(marcha>0){const falta=.12-s*dot(sub(des,O.planta?O.p:O.para||O.p),lado);if(falta>0){const c=sc(lado,s*falta);des[0]+=c[0];des[2]+=c[2]}}
  F.des=des;F.atras=-dot(sub(F.p,add(base,sc(lado,bx))),u);
  if(!F.planta){F.t+=dt;const t=Math.min(1,F.t/F.dur);// Corrigir a trajetória no começo e firmar o destino antes de tocar.
   if(t<.72)F.para=lerp(F.para,des,1-Math.exp(-dt*22));
   const q=lerp(F.de,F.para,t*t*(3-2*t)),dl=len(sub(F.para,F.de)),amp=Math.min(1,dl/.7),rumo=dl>.02?dot(sub(F.para,F.de),fw)/dl:0;
   // a ponta aponta para baixo ao sair e para cima ao chegar: o calcanhar toca primeiro
   const pico=marcha*(.35+.15*corre)*amp*(.4+.6*Math.max(0,rumo)),toque=-marcha*.24*amp*Math.max(0,rumo)*(1-.6*corre),f=t<.2?t/.2:(t-.2)/.8,e=f*f*(3-2*f);
   F.fp=t<.2?(F.fp0||0)+(pico-(F.fp0||0))*e:pico+(toque-pico)*e;
   q[1]=(.045+Math.min(.055,dl*.12)+marcha*(.03+.06*corre)*amp*an.pe*(1-.35*cansa))*16*t*t*(1-t)*(1-t)+calcanhar(F.fp);F.vAr=F.ar&&F.t>dt*1.5?sc(sub(q,F.ar),marcha/dt):[0,0,0];F.ar=q;
   if(t>=1){F.planta=true;F.tc=0;F.p=[F.para[0],0,F.para[2]];F.atras=-dot(sub(F.p,add(base,sc(lado,bx))),u)}}
  else{F.tc=(F.tc||0)+dt;   // apoio: assenta depois do calcanhar; quando fica para trás, o calcanhar sobe e o pé empurra pela ponta
   const sai=marcha*Math.max(0,rf)*Math.max(0,Math.min(.6,(F.atras-.13)*2.6));F.fp=(F.fp||0)<0?Math.min(0,F.fp+dt*3):(F.fp||0)+(sai-(F.fp||0))*Math.min(1,dt*14)}}
 // um pé de cada vez, se o outro estiver plantado
 if(P.D.planta&&P.E.planta){const dD=len(sub(P.D.p,P.D.des)),dE=len(sub(P.E.p,P.E.des));let l,vai;
  if(marcha>.5){l=P.D.atras>P.E.atras?'D':'E';vai=P[l].atras>meia*.8&&(P[l==='D'?'E':'D'].tc||0)>=duplo||P[l].atras>meia+.12
   ||P[l==='D'?'E':'D'].atras>-.04&&P[l].atras>.06}   // andando: sai o que ficou atrás, no tempo da passada
  else{l=dD>dE?'D':'E';vai=Math.max(dD,dE)>(h.base?.21-.1*anda:.11)}   // base aberta aguenta o corpo balançar sem dar passinho
  if(vai){const F=P[l];F.planta=false;F.t=0;F.de=F.p.slice();F.para=F.des.slice();F.fp0=F.fp||0;F.dur=((1-marcha)*Math.max(.2,.3-len(pv)*.04)+marcha*voo)*(1+(l==='D'?-1:1)*an.coxo);F.ar=F.de}}}
// quanto o tornozelo sobe quando o pé roda sobre a ponta (fp > 0) ou sobre o calcanhar (fp < 0)
function calcanhar(fp){return fp>0?.15*Math.sin(fp):.05*Math.sin(-fp)}

// braços: a mão direita é puxada para o alvo (força limitada do braço), o ombro recebe a reação.
// Com duas mãos, a esquerda vai junto pela arma. Os músculos do braço só dão forma (cotovelo para baixo e para fora).
function bracos(M,h,dt,qpe){const b=h.b,pc=v3(b.peito.translation()),qy=Q.yaw(h.yawC);
 const alvoW=add(add([pc[0],0,pc[2]],[0,0,0]),Q.rot(Q.mul(qy,Q.axis([0,1,0],0)),h.alvoMao));
 h.mostra.alvo=alvoW;
 for(const l of['D','E']){const s=l==='D'?-1:1,mao=b['mao'+l],pm=v3(mao.translation());let ombro=add(pc,Q.rot(qpe,[s*.21,.08,0]));
  let alvo=l==='D'?alvoW:temMao(h,'E')&&h.arma?add(v3(h.arma.b.translation()),Q.rot(q4(h.arma.b.rotation()),[0,h.pegE??h.arma.A.peg[0],0])):add(ombro,Q.rot(qpe,[s*.05,-.45,.18-(h.marcha||0)*.1+(h.balanco||0)*(.6+.5*(h.corrida||0))]));
  const esc=l==='E'&&h.escudo&&h.escAlvo;if(esc)alvo=add([pc[0],0,pc[2]],Q.rot(qy,h.escAlvo));
  if(l==='E'&&h.agarra)alvo=h.agarra.pt();
  // a mão livre vai à ferida (ou volta ao cabo) pela frente do corpo: atrás do peito ela ficaria presa contra as costas
  const livre=l==='E'&&h.segura&&!temMao(h,'E'),seg=livre&&!h.segura.cabo?h.segura:null;if(livre)alvo=h.segura.pt();
  if(seg){const loc=Q.rot(Q.conj(qpe),sub(pm,pc)),fim=Q.rot(Q.conj(qpe),sub(alvo,pc));
   if(loc[2]>.12||len(sub(alvo,pm))<.14)h._frente=true;else if(loc[2]<.02&&len(sub(alvo,pm))>.2)h._frente=false;
   if(!h._frente)alvo=add(pc,Q.rot(qpe,[.27,Math.min(0,fim[1]),.32]))}
  // cintura escapular (clavícula e escápula): o ombro não é fixo no peito. Mão acima do ombro → ele sobe (elevação, até
  // 4,5 cm); mão à frente longe → vai à frente e para dentro (protração, até 5 cm, a escápula desliza nas costelas: é o que
  // dá os últimos centímetros de alcance do golpe e da estocada); mão para trás → recua (retração, 3 cm). Só com pressa (golpe,
  // estocada): em guarda o ombro fica assentado, senão o balanço do peito mexia o ombro e o ombro a arma. O encaixe do braço
  // no peito anda junto (âncora da junta), então o braço inteiro é levado pela clavícula, com o peso dele.
  {const loc=Q.rot(Q.conj(qpe),sub(alvo,pc)),ps=Math.min(1,(h.pressa||0)*1.5),el=ps*Math.min(1,Math.max(0,(loc[1]-.1)/.4))*.045,pr=ps*Math.min(1,Math.max(-1,(loc[2]-.3)/.3)),
    des=[s*(.21-.02*Math.max(0,pr)),.08+el,pr>0?.05*pr:.03*pr],o=(h.omb||(h.omb={}))[l]||(h.omb[l]=[s*.21,.08,0]),k=Math.min(1,dt*30);
   for(let i=0;i<3;i++)o[i]+=(des[i]-o[i])*k;const u=(h.ombU||(h.ombU={}))[l];
   if(!u||Math.abs(u[0]-o[0])+Math.abs(u[1]-o[1])+Math.abs(u[2]-o[2])>.0015){h.j['braco'+l].setAnchor1(o3(o));h.ombU[l]=o.slice()}ombro=add(pc,Q.rot(qpe,h.ombU[l]))}   // âncora só muda quando andou 4 mm (mexer nela a cada passo desfaz o aquecimento do solver)
  const polo=Q.rot(qpe,esc?[.75,-.55,.55]:seg?[s*.8,-.7,.35]:[s*.6,-1,-.3]),r=ik2(ombro,alvo,.29,.29,polo);
  musculo(h,'braco'+l,osso(sub(r.m,ombro),polo),dt);// levando a mão ao próprio corpo o cotovelo dobra muito: o ângulo vem direto da IK, sem depender de o braço já ter girado
  // (vale para os dois braços: medido pela rotação atual, um braço torcido no próprio eixo travava o cotovelo esticado)
  const dbr=Math.acos(Math.max(-1,Math.min(1,dot(nrm(sub(r.m,ombro)),nrm(sub(r.fim,r.m))))));
  musculo(h,'ante'+l,osso(sub(r.fim,r.m),polo),dt,1,dbr);
  // duas mãos com papéis diferentes: a da frente (direita, junto à guarda) leva a arma para onde a mira manda e é o pivô; a
  // de trás (esquerda, no pomo/conto) é puxada para o ponto atrás da da frente ao longo da direção desejada da arma: as duas
  // forças fazem um binário (alavanca) e é a de trás que dá a potência do giro. O punho só acerta o fio.
  if(l==='E'&&temMao(h,'E')&&h.arma&&!h.agarra){const A=h.arma.A,dW=nrm(Q.rot(qy,h.mira||[0,.7,.7])),atras=sub(v3(b.maoD.translation()),sc(dW,A.peg[1]-(h.pegE??A.peg[0])));   // atrás de onde a mão da frente ESTÁ: binário puro, não briga com a posição
   const fB=forcaDe(h,'bracoE'),Fm=220*fB*(h.empenho??1);let F=sub(sc(sub(atras,pm),3000*fB),sc(sub(v3(mao.linvel()),v3(b.maoD.linvel())),120*Math.sqrt(fB)));
   const vr=sub(v3(mao.linvel()),v3(b.peito.linvel()));if(dot(F,vr)>0)F=sc(F,Math.max(0,1-len(vr)/14));
   F=clampLen(F,Fm);mao.applyImpulse(o3(sc(F,dt)),true);b.peito.applyImpulseAtPoint(o3(sc(F,-dt)),o3(ombro),true);h.folego=Math.max(0,h.folego-len(F)*dt*.00004)}
  if(l==='D'||!temMao(h,'E')){// puxão da mão: mola com força máxima do braço (≈ 260 N com duas mãos), reação no peito
   const fB=forcaDe(h,'braco'+l),Fm=(l==='D'||esc?240:seg?45:140)*fB*(h.empenho??1);let F=sub(sc(sub(alvo,pm),5000*fB),sc(sub(v3(mao.linvel()),v3(b.peito.linvel())),190*Math.sqrt(fB)));   // empenho: golpe leve põe menos força
   // força × velocidade (Hill): quanto mais rápido a mão já vai, menos o músculo consegue acelerar; a ≈ 14 m/s não acelera mais
   const vMao=len(sub(v3(mao.linvel()),v3(b.peito.linvel())));if(dot(F,sub(v3(mao.linvel()),v3(b.peito.linvel())))>0)F=sc(F,Math.max(0,1-vMao/14));
   F=clampLen(F,seg?Fm*Math.max(0,1-len(sub(alvo,pm))/.3):Fm);mao.applyImpulse(o3(sc(F,dt)),true);b.peito.applyImpulseAtPoint(o3(sc(F,-dt)),o3(ombro),true);
   h.folego=Math.max(0,h.folego-len(F)*dt*.00004)}}
 // punho: músculo do punho (motor) leva a mão à orientação que deixa a arma apontada para h.mira, com o fio para h.fio
 // (ou mantém o fio onde está). Força do punho limitada: quem embala a arma é o braço e o corpo.
 if(h.arma&&temMao(h,'D')&&h.arma.relD){const a=h.arma,qa=q4(a.b.rotation());let y=nrm(Q.rot(qy,h.mira||[0,.7,.7]));
  // fio: aponta para onde a lâmina vai (o arco até a mira, ou o próprio giro); parada, para a frente. Espada: gumes em ±X;
  // acha e malho: a lâmina/face fica em Z (na acha só o lado +Z corta)
  const ya=Q.rot(qa,[0,1,0]),z0=a.tipo==='acha'||a.tipo==='malho',atual=Q.rot(qa,z0?[0,0,1]:[1,0,0]),w=v3(a.b.angvel());
  // pronação/supinação: com a lâmina embalada, o fio vira para onde o ponto de percussão (≈ 2/3 da lâmina) está indo de
  // verdade (velocidade do ponto, menos o que é ao longo da lâmina): é assim que o golpe chega de gume e não de chapa
  const rP=sc(ya,a.A.ponta*.7-a.A.cm),vP=add(v3(a.b.linvel()),cross(w,rP)),vPp=sub(vP,sc(ya,dot(vP,ya)));
  // embalada, o punho não briga com o arco (quem aponta a lâmina são os braços e a alavanca das mãos): o alvo do punho fica
  // quase na direção em que a lâmina já está, e o que ele faz é girar a lâmina em torno dela mesma para o fio
  // (só no golpe: em guarda o punho freia a lâmina. Sem isso, com uma mão só, um tranco deixava a espada girando sem volta)
  const emb=Math.min(1,Math.max(0,(len(vPp)-3)/5))*Math.min(1,(h.pressa||0)*3);if(emb>0)y=nrm(add(sc(ya,emb*.8),sc(y,1-emb*.8)));
  // parada (sem pressa e sem giro), o fio fica onde está: virar o fio "para o arco" com a lâmina quieta faz o punho caçar
  // um alvo que muda a cada passo e a ponta tremer (era o balanço de 60 cm parado)
  // acha e malho (massa da cabeça fora do eixo): só viram o fio quando embaladas ou armando; fora disso ele fica onde está,
  // senão cada empurrão da multidão mudava o alvo e a haste rolava sem parar na mão
  const quieta=z0?!(len(vPp)>3)&&!h.fio:!h.fio&&(h.pressa||0)<.1&&len(sub(w,sc(ya,dot(w,ya))))<2.5;
  // (onde está = onde estava quando parou, guardado no rumo do corpo: seguir o "atual" deixava o giro em torno da haste
  // solto, sem músculo, e a acha rolava 300 °/s parada na mão)
  if(quieta){if(!h.fioQ)h.fioQ=Q.rot(Q.conj(qy),atual)}else h.fioQ=null;
  let e=len(vPp)>3?vPp:h.fio?Q.rot(qy,h.fio):quieta?(h.fioQ?Q.rot(qy,h.fioQ):atual):dot(ya,y)<.95?sub(sc(y,dot(ya,y)),ya):len(w)>4?cross(w,ya):Q.rot(qy,[0,-.5,1]);
  e=sub(e,sc(y,dot(e,y)));if(len(e)<.05)e=sub(atual,sc(y,dot(atual,y)));e=nrm(e);if((a.tipo!=='acha'||(h.pressa||0)<.5)&&dot(e,atual)<0)e=sc(e,-1);   // a acha só vira a lâmina (180°) para golpear; fora do golpe lidera o lado que já está na frente (o martelo/esporão de trás também bate)
  const x=z0?cross(y,e):e;
  const qW=Q.base(x,y,cross(x,y));musculo(h,'maoD',Q.mul(qW,Q.conj(a.relD)),dt,h.punho||1);   // punho travado (golpe pesado) ou solto (chicote)
  if(!temMao(h,'E'))return}
 musculo(h,'maoE',q4(b.anteE.rotation()),dt,.5)}

// ---------- passo do mundo: controle, física, contatos que ferem ----------
export function passo(M,dtQuadro,sub=6){const dt=dtQuadro/sub;M.world.timestep=dt;
 for(let i=0;i<sub;i++){
  for(const h of M.homens)controlar(M,h,dt);
  // velocidades antes do passo: o golpe é medido pelo que vinha, não pelo que sobrou depois do choque
  // (só da arma: o segmento atingido é lido depois do passo, quando houver contato; num passo de 1/360 s ele quase não muda
  // de velocidade, e ler os 16 segmentos de cada homem a cada subpasso custava um terço da física)
  for(const h of M.homens){if(!h.vAntes)h.vAntes=new Map();if(h.arma)h.vAntes.set('arma',[v3(h.arma.b.linvel()),v3(h.arma.b.angvel()),v3(h.arma.b.worldCom())])}
  M.world.step(M.fila,M.hooks);M.t+=dt;
  // Reforço local quando a junta da mão cede sob carga. Tirar o reforço
  // somente depois de fechar a pegada evita alternância no contato.
  for(const h of M.homens){
   const a=h.arma;if(!a||!a.juntas.length)continue;
   const p=v3(a.b.translation()),q=q4(a.b.rotation());
   let erro=0;
   for(const j of a.juntas){
    const alvo=add(p,Q.rot(q,[0,j.y,0]));
    erro=Math.max(erro,len(V.sub(v3(h.b['mao'+j.lado].translation()),alvo)));
   }
   // Com as mãos próximas o mesmo erro linear produz um giro maior.
   const curta=a.A.peg[1]-a.A.peg[0]<.2;
   const reforco=erro>(curta?.006:.008)?(curta?4:3):erro<.002?0:a.reforco;
   if(reforco!==(a.reforco||0)){a.reforco=reforco;a.b.setAdditionalSolverIterations(reforco)}
  }
  M.fila.drainCollisionEvents((h1,h2,comecou)=>{if(!comecou)return;contato(M,h1,h2)});
 }}
function velPonto(vs,p){return add(vs[0],cross(vs[1],sub(p,vs[2])))}
// dano pelo contato: energia relativa no ponto, massa efetiva, gume (lâmina de lado) × ponta (ao longo) × contusão
function contato(M,c1,c2){let A=M.porColisor.get(c1),B=M.porColisor.get(c2);if(!A||!B||A.ignora||B.ignora)return;if(B.arma&&!A.arma)[A,B,c1,c2]=[B,A,c2,c1];
 if(!A.arma||B.arma||A.h===B.h)return;   // só arma contra corpo de outro homem (arma contra arma = aparo, a física resolve)
 const ha=A.h,hb=B.h,col1=M.world.getCollider(c1),col2=M.world.getCollider(c2);let p=null,nrmL=null;
 M.world.contactPair(col1,col2,(man,flip)=>{if(man.numSolverContacts()>0){p=v3(man.solverContactPoint(0))}nrmL=man.normal?v3(man.normal()):null});
 if(!p)p=v3(col2.translation());
 const bs=hb.b&&hb.b[B.escudo?'anteE':B.seg],va=velPonto(ha.vAntes.get('arma'),p),vb=velPonto(hb.sombra||!bs?hb.vAntes.get(B.seg):[v3(bs.linvel()),v3(bs.angvel()),v3(bs.worldCom())],p),vr=sub(va,vb),v=len(vr);if(v<1.5||v>35)return;   // > 35 m/s não é golpe, é encaixe
 const a=ha.arma,qa=q4(a.b.rotation()),eixo=Q.rot(qa,[0,1,0]),fio=Q.rot(qa,a.tipo==='acha'?[0,0,1]:[1,0,0]),dv=nrm(vr);
 const aoLongo=Math.abs(dot(dv,eixo)),deFio=Math.abs(dot(dv,fio));
 const rel=dot(sub(p,v3(a.b.translation())),eixo);   // onde na arma bateu (do pomo)
 let tipo='impacto';if(A.parte.ponta||(rel>a.A.ponta-.1&&aoLongo>.75))tipo='furo';else if(A.parte.gume&&deFio>.55)tipo='corte';
 // massa efetiva no ponto: m/(1+m·r²/I) (longe do centro de massa a arma gira em vez de empurrar) + um pouco dos braços
 const com=v3(a.b.worldCom()),r=a.tipo==='lanca'?len(cross(sub(p,com),dv)):len(sub(p,com)),   // estocada de lança: a massa toda vem na linha da haste
  pi=a.b.principalInertia(),Ia=Math.max(pi.x,pi.z),me=a.A.m/(1+a.A.m*r*r/Ia)+(ha.trava?1.4:.6);   // punho e braços travados: o corpo vai junto atrás da arma
 // energia do choque com a massa reduzida dos dois (arma × segmento atingido: um braço leve que vem contra a lâmina
 // absorve menos que um tronco); arma de quem está caído se debatendo bate com pouca intenção e pouca força. Teto: o que um
 // homem consegue pôr nessa arma (a arma presa entre dois corpos dá picos falsos no solver)
 // quanto entra: de frente (normal do contato) entra mais que de raspão; corte que corre ao longo do gume (arrasto, serra)
 // abre mais que o que só bate; ponta e pancada perdem muito de raspão
 const inc=nrmL&&len(nrmL)>.5?Math.abs(dot(dv,nrm(nrmL))):.8,fat=tipo==='corte'?(.75+.25*inc)*(1+.6*aoLongo):(.35+.65*inc);
 const mb=hb.sombra?30:(SEG[B.seg]?SEG[B.seg].m:5)+2,mu=me*mb/(me+mb),E=Math.min(a.A.Emax||1e9,.5*mu*v*v*(ha.caido>0?.3:1))*fat,parte=B.seg;ha.tensao=1;if(M.aoFerir)M.aoFerir(hb,parte,tipo,E,p,ha,{v,deFio,aoLongo});else ferir(M,hb,parte,tipo,E,p,ha)}
export const ARMADURA={nenhuma:{corte:1,furo:1,impacto:1},malha:{corte:.15,furo:.5,impacto:.7},placa:{corte:.02,furo:.12,impacto:.45}};
function regiao(seg){return seg==='cabeca'?'cabeca':seg==='pelve'||seg==='ventre'||seg==='peito'?'tronco':seg.startsWith('coxa')||seg.startsWith('perna')||seg.startsWith('pe')?(seg.endsWith('D')?'pernaD':'pernaE'):(seg.endsWith('D')?'bracoD':'bracoE')}
function ferir(M,h,seg,tipo,E,p,quem){const r=regiao(seg),arm=ARMADURA[h.armadura||'nenhuma'][tipo],Ee=E*arm;
 const lim={cabeca:70,tronco:110,bracoD:60,bracoE:60,pernaD:80,pernaE:80}[r],d=Math.min(1,Ee/lim*(tipo==='furo'?1.4:tipo==='corte'?1.2:1)*.5);
 if(r==='cabeca'){h.consc-=E*(tipo==='impacto'?.012:.006)*(h.armadura==='placa'?.6:1);if(d>.6)h.consc=0}
 h.vida[r]=Math.min(1,h.vida[r]+d);if(r==='tronco'&&h.vida.tronco>.9)h.consc=0;
 h.equil-=E*.004;
 evento(M,h,`${tipo} ${E|0} J em ${seg} (${h.armadura||'sem armadura'}) → ${r} ${Math.round(h.vida[r]*100)}%`,p,quem)}
function evento(M,h,txt,p,quem){M.eventos.push({t:M.t,txt,h:h.time,p:p||v3(h.b.cabeca.translation())});if(M.eventos.length>60)M.eventos.shift()}

// leitura para o desenho: posição e orientação de cada segmento e da arma
export function retrato(h){const o={};for(const n of NOMES){o[n]=[v3(h.b[n].translation()),q4(h.b[n].rotation())]}if(h.arma)o.arma=[v3(h.arma.b.translation()),q4(h.arma.b.rotation())];return o}
export {osso,ik2,v3,q4};
