'use strict';
// Corpo: matemática, esqueleto, poses, IK dos braços na acha e malha de caixas.
'use strict';
// ================= matemática (mat4 coluna-maior) =================
const M4={
 id(){const m=new Float32Array(16);m[0]=m[5]=m[10]=m[15]=1;return m},
 mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o},
 T(x,y,z){const m=M4.id();m[12]=x;m[13]=y;m[14]=z;return m},
 RX(a){const m=M4.id(),c=Math.cos(a),s=Math.sin(a);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m},
 RY(a){const m=M4.id(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m},
 RZ(a){const m=M4.id(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m},
 B(x,y,z,t){const m=M4.id();m.set(x,0);m.set(y,4);m.set(z,8);m[12]=t[0];m[13]=t[1];m[14]=t[2];return m},
 inv(m){const o=M4.id();for(let r=0;r<3;r++)for(let c=0;c<3;c++)o[c*4+r]=m[r*4+c];
  for(let r=0;r<3;r++)o[12+r]=-(o[r]*m[12]+o[4+r]*m[13]+o[8+r]*m[14]);return o},
 p(m,v){return[m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]]},
 v(m,v){return[m[0]*v[0]+m[4]*v[1]+m[8]*v[2],m[1]*v[0]+m[5]*v[1]+m[9]*v[2],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]]},
};
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],sc=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]),nrm=a=>sc(a,1/(len(a)||1));
const crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const ortho=(v,ax,fb)=>{let o=sub(v,sc(ax,dot(v,ax)));if(len(o)<1e-4)o=sub(fb,sc(ax,dot(fb,ax)));return nrm(o)};

// ================= esqueleto e poses =================
// ossos: 0 raiz 1 pelve 2 lombar/abdome 3 cabeça 4 braçoD 5 antebraçoD 6 braçoE 7 antebraçoE 8 coxaD 9 canelaD 10 coxaE 11 canelaE 12 acha
//        13 tórax 14 pescoço 15 clavícula D 16 clavícula E 17 pé D 18 pé E 19 espada 20 adaga rondel
const NB=23, LA=0.29, LB=0.29, GRIP2=0.55, LC=0.45, LS=0.45;
const BASE={px:0,fpR:null,fpL:null,fyR:0,fyL:0,gap:0,troca:0,pv:1,roll:0,rz:0,sw:null,dg:null,hRb:null,hLb:null,fa:null,fd:0,hR:null,hL:null,gb:null,db:null,eb:null,tr:0,mao:0,pz:0,nk:0,np:0,fR:null,fL:null,rp:0,ry:0,py:0,pyaw:0,pp:0,ty:0,tp:0,tr:0,hp:0,rs:0,rk:.1,ls:0,lk:.1,g:[-.1,.02,.28],d:nrm([.05,.75,.65]),e:[0,0,1]};
const GUARD={};
const PORT={g:[-.12,.1,.22],d:nrm([.15,.95,.25]),e:[0,0,1]};
function pose(o){const p={};for(const k in BASE)p[k]=Array.isArray(BASE[k])?BASE[k].slice():BASE[k];for(const k in o)p[k]=Array.isArray(o[k])?o[k].slice():o[k];p.d=nrm(p.d);return p}
function lerpPose(a,b,u){const o={};for(const k in a){o[k]=Array.isArray(a[k])?a[k].map((x,i)=>x+(b[k][i]-x)*u):a[k]+(b[k]-a[k])*u}o.d=nrm(o.d);return o}
function sample(keys,t){let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;const[t0,a]=keys[i],[t1,b]=keys[i+1];
 let u=Math.min(1,Math.max(0,(t-t0)/(t1-t0)));u=u*u*(3-2*u);return lerpPose(pose(a),pose(b),u)}
const CLIPS={
 over:[[0,GUARD],[.3,{tp:-.15,ty:.1,g:[-.05,.5,.05],d:[0,.55,-.83],e:[0,1,.3]}],[.5,{tp:.15,g:[-.05,.45,.25],d:[0,.75,.65],e:[0,.3,1]}],
  [.6,{tp:.35,g:[-.05,.25,.45],d:[0,.12,1],e:[0,-1,0]}],[.75,{tp:.4,g:[-.05,0,.4],d:[0,-.5,.86],e:[0,-1,-.3]}],[1,GUARD]],
 side:[[0,GUARD],[.3,{ty:-.6,g:[-.25,.3,.05],d:[-.8,.35,-.3],e:[.3,0,1]}],[.52,{ty:-.15,g:[-.12,.3,.35],d:[-.45,.15,.88],e:[1,0,.3]}],
  [.62,{ty:.25,g:[-.05,.3,.4],d:[0,.12,1],e:[1,0,0]}],[.8,{ty:.6,g:[.1,.25,.3],d:[.85,.05,.4],e:[.4,0,-1]}],[1,GUARD]],
 rise:[[0,GUARD],[.3,{tp:.25,g:[-.15,-.2,.15],d:[0,-.55,.84],e:[0,1,0]}],[.52,{tp:.08,g:[-.08,.1,.35],d:[0,.1,1],e:[0,1,0]}],
  [.62,{tp:0,g:[-.05,.25,.4],d:[0,.2,1],e:[0,1,0]}],[.78,{tp:-.1,g:[-.05,.4,.3],d:[0,.7,.7],e:[0,1,-.3]}],[1,GUARD]],
 fall:[[0,GUARD],[.22,{tp:-.3,hp:-.35,py:-.1,rs:.3,rk:.5,ls:-.1,lk:.35,g:[-.1,.3,.2],d:[.2,.9,.1]}],
  [.5,{rp:-.55,py:-.35,rs:.6,rk:1.2,ls:.5,lk:1.0,tp:-.2,hp:-.2,g:[-.15,.2,.1],d:[.3,.9,-.1]}],
  [.78,{rp:-1.3,ry:.08,py:-.2,rs:.4,rk:.6,ls:.2,lk:.6,tp:-.1,g:[-.22,.12,.03],d:[.1,1,0],e:[-1,0,0]}],
  [1,{rp:-1.5708,ry:.13,py:0,rs:.15,rk:.2,ls:-.1,lk:.35,tp:0,hp:.25,g:[-.26,.1,0],d:[0,1,0],e:[-1,0,0]}]],
};
function ik(S,T,pole){let dv=sub(T,S),d=len(dv);const n=sc(dv,1/(d||1));d=Math.min(LA+LB-1e-3,Math.max(.05,d));
 const ca=(LA*LA+d*d-LB*LB)/(2*LA*d),sa=Math.sqrt(Math.max(0,1-ca*ca));const p=ortho(pole,n,[0,-1,0]);
 const E=add(S,add(sc(n,LA*ca),sc(p,LA*sa)));const H=add(E,sc(nrm(sub(T,E)),LB));return[E,H]}
// Limites de movimento (amplitude articular normal, AAOS/Greene & Heckman 1994; coluna toracolombar e pescoço idem):
//  coluna: flexão 80°, extensão 25°, rotação 45°, inclinação lateral 35° (lombar ~30% da rotação, ~55% da flexão; o resto no tórax)
//  pescoço: flexão 45°, extensão 55°, rotação 70°; ombro: flexão 180° com elevação da escápula (ritmo escápulo-umeral ~2:1)
//  cotovelo: flexão 150°, sem hiperextensão; quadril: flexão 120°, extensão 30°; joelho: flexão 135°; tornozelo: dorsiflexão 20°, plantar 50°
const ROM={twist:.79,flex:1.4,ext:-.44,side:.61,nYaw:1.22,nFlex:.79,nExt:-.96,elbowMin:.17,kneeMax:2.36};
const clampR=(v,a,b)=>Math.max(a,Math.min(b,v));
// IK de dois ossos com comprimentos próprios (a = osso de cima, b = de baixo); dobra para o lado do polo
function ik2(S,T,pole,a,b,dmin){let dv=sub(T,S),d=len(dv);const n=sc(dv,1/(d||1));d=Math.min(a+b-1e-3,Math.max(dmin||.05,d));
 const ca=(a*a+d*d-b*b)/(2*a*d),sa=Math.sqrt(Math.max(0,1-ca*ca));const p=ortho(pole,n,[0,-1,0]);
 const E=add(S,add(sc(n,a*ca),sc(p,a*sa)));const H=add(E,sc(nrm(sub(T,E)),b));return[E,H]}
function bake(P){
 // queda: o corpo gira em volta dos pés na direção do empurrão (fd = direção no corpo, fa = quanto já tombou)
 // roll: giro do corpo em volta do próprio eixo (rolar de costas para de bruços); rz: desloca a raiz (o quadril fica onde está)
 const ph=P.pv?.95+P.py:0;   // pv: gira em volta do quadril (quedas e levantar), senão em volta dos pés
 const root=P.fa!=null?M4.mul(M4.T(0,P.ry+ph,P.rz||0),M4.mul(M4.RY(P.fd-Math.PI),M4.mul(M4.RX(-P.fa),M4.mul(M4.RY(Math.PI-P.fd),M4.mul(M4.RY(P.roll||0),M4.T(0,-ph,0)))))):M4.mul(M4.T(0,P.ry,0),M4.RX(P.rp));
 const pel=M4.mul(root,M4.mul(M4.T(P.px||0,.95+P.py,P.pz||0),M4.mul(M4.RY(P.pyaw),M4.RX(P.pp))));
 // coluna em duas partes, dentro dos limites
 const tw=clampR(P.ty,-ROM.twist,ROM.twist),fx=clampR(P.tp,ROM.ext,ROM.flex),sd=clampR(P.tr,-ROM.side,ROM.side);
 const abd=M4.mul(pel,M4.mul(M4.T(0,.05,0),M4.mul(M4.RY(tw*.3),M4.mul(M4.RX(fx*.55),M4.RZ(sd*.5)))));
 const tor=M4.mul(abd,M4.mul(M4.T(0,.2,0),M4.mul(M4.RY(tw*.7),M4.mul(M4.RX(fx*.45),M4.RZ(sd*.5)))));
 const neck=M4.mul(tor,M4.mul(M4.T(0,.28,0),M4.mul(M4.RY(clampR(P.nk||0,-ROM.nYaw,ROM.nYaw)),M4.RX(clampR((P.np||0),ROM.nExt,ROM.nFlex)*.5))));
 const head=M4.mul(neck,M4.mul(M4.T(0,.04,0),M4.RX(clampR((P.np||0),ROM.nExt,ROM.nFlex)*.5+P.hp)));
 const M=new Array(NB);M[0]=M4.id();M[1]=pel;M[2]=abd;M[13]=tor;M[14]=neck;M[3]=head;
 // pernas: com pés dados, IK (joelho para a frente, pé chato no chão); sem, ângulos (passada e quedas)
 const pyw=P.pyaw,fwd=[Math.sin(pyw)*.3,0,Math.cos(pyw)];
 const pe=(sx,f,s,k)=>{const Hp=M4.p(pel,[sx,-.02,0]);if(f){const[K,A]=ik2(Hp,f,fwd,LC,LS,.3);
   const y1=nrm(sub(Hp,K)),z1=ortho(fwd,y1,[0,0,1]),y2=nrm(sub(K,A)),z2=ortho(fwd,y2,[0,0,1]);
   return[M4.B(crs(y1,z1),y1,z1,Hp),M4.B(crs(y2,z2),y2,z2,K),A]}
  const th=M4.mul(pel,M4.mul(M4.T(sx,-.02,0),M4.RX(-s))),sh=M4.mul(th,M4.mul(M4.T(0,-.45,0),M4.RX(k)));return[th,sh,M4.p(sh,[0,-.45,0])]};
 // pés plantados sobem junto quando o homem está em cima de corpos (ry)
 const fRy=P.fR&&P.ry?[P.fR[0],P.fR[1]+P.ry,P.fR[2]]:P.fR,fLy=P.fL&&P.ry?[P.fL[0],P.fL[1]+P.ry,P.fL[2]]:P.fL;
 let aR,aL;[M[8],M[9],aR]=pe(-.1,fRy,P.rs,P.rk);[M[10],M[11],aL]=pe(.1,fLy,P.ls,P.lk);
 // pés: chatos no chão (só o giro do corpo); de calcanhar levantado quando o tornozelo sobe
 const ft=(A,hl)=>M4.mul(M4.T(A[0],A[1],A[2]),M4.mul(M4.RY(pyw*.6),M4.RX(-clampR(hl,0,.87))));
 // pé com inclinação e rumo próprios (marcha): fp > 0 = ponta para baixo (calcanhar sobe), < 0 = ponta para cima (calcanhar toca)
 const ft2=(A,fp,fy)=>M4.mul(M4.T(A[0],A[1],A[2]),M4.mul(M4.RY(fy),M4.RX(fp)));
 M[17]=P.fpR!=null?ft2(aR,P.fpR,P.fyR||0):ft(aR,P.fR?Math.max(0,aR[1]-.07)*4:0);M[18]=P.fpL!=null?ft2(aL,P.fpL,P.fyL||0):ft(aL,P.fL?Math.max(0,aL[1]-.07)*4:0);
 // acha: no corpo (gb/db/eb, vindo da física) ou relativa ao tórax (poses antigas)
 let G=P.gb||M4.p(tor,P.g);const D=P.db?nrm(P.db):nrm(M4.v(tor,P.d)),Z=ortho(P.eb||M4.v(tor,P.e),D,M4.v(tor,[0,0,1]));
 // as duas mãos ficam na haste: a de trás alcança o punho (senão a acha vem até ela); a da frente desliza pela haste
 // até um ponto que o braço alcança (como se faz com a acha); se nenhum ponto serve, a acha chega mais perto do corpo
 let g2=P.gap||GRIP2;const g2p=g2;
 if(!P.hRb&&!P.hR&&!P.hLb&&!P.hL){
  // ombro: com a mão acima dos ombros ela não passa para trás da cabeça (só com rotação externa impossível e o cotovelo
  // para trás); quem vai para trás é a acha, pelo ângulo do pulso e da haste, não a mão
  {const ti=M4.inv(tor),Gl=M4.p(ti,G);let mud=false;
   if(Gl[1]>.15){const zmin=-.04*clampR((Gl[1]-.15)/.2,0,1)+(Gl[1]>.35?.06:0)*clampR((Gl[1]-.35)/.2,0,1);if(Gl[2]<zmin){Gl[2]=zmin;mud=true}}
   if(Gl[1]>.78){Gl[1]=.78;mud=true}{const sx=(P.troca||0)>.5?-1:1;if(Gl[0]*sx>.25){Gl[0]=.25*sx;mud=true}}
   if(mud)G=M4.p(tor,Gl)}
  const RCH=.565,tr2=(P.troca||0)>.5,SR=M4.p(tor,[tr2?.22:-.22,.24,0]),SL=M4.p(tor,[tr2?-.22:.22,.24,0]);   // SR = ombro da mão de trás
  let v=sub(G,SR),dl=len(v);if(dl>RCH)G=add(SR,sc(v,RCH/dl));
  const w=sub(G,SL),b2=dot(w,D),c2=dot(w,w)-RCH*RCH,disc=b2*b2-c2;
  if(disc>=0){const t0=-b2-Math.sqrt(disc),t1=-b2+Math.sqrt(disc),lo=Math.max(.3,t0),hi=Math.min(.9,t1);
   if(lo<=hi)g2=Math.max(lo,Math.min(hi,g2p));else g2=Math.max(.3,Math.min(.9,-b2))}else g2=Math.max(.3,Math.min(.9,-b2));
  const H2=add(G,sc(D,g2)),u=sub(H2,SL),du=len(u);if(du>RCH){const mv=sc(u,-(du-RCH)/du);G=add(G,mv)}}
 M[12]=M4.B(crs(D,Z),D,Z,sub(G,sc(D,P.mao||0)));
 const fw=M4.v(tor,[0,0,1]),up=M4.v(tor,[0,1,0]);
 // braço: a clavícula sobe e recua quando a mão vai alto ou para trás (mão atrás da orelha), e o ombro vai junto
 const haste=!P.hRb&&!P.hR&&!P.hLb&&!P.hL;
 const arm=(side,T,pole,cb)=>{const C=M4.p(tor,[side*.04,.2,0]);const S0=M4.p(tor,[side*.22,.22,0]);
  const hi=clampR((dot(sub(T,S0),up)+.05)/.45,0,1),back=clampR(-dot(sub(T,S0),fw)/.35,0,1);
  const el=.42*hi,rt=.35*back;
  const cl=M4.mul(tor,M4.mul(M4.T(side*.04,.2,0),M4.mul(M4.RY(side*rt),M4.RZ(side*el))));M[cb]=cl;
  // cotovelo: com a mão baixa aponta para baixo e para trás; com a mão acima do ombro abre para o lado e sobe (como no golpe de cima real)
  // o cotovelo nunca aponta para dentro do corpo (abdução/adução horizontal do ombro): componente para fora mínima
  // mão que cruza para o outro lado do corpo (mão da frente na haste sobre o ombro oposto): o cotovelo vai para a frente
  // e para baixo, o antebraço sobe em pé diante do peito — não atravessa o rosto na horizontal
  const Tl=M4.p(M4.inv(tor),T),cruza=clampR((.12-Tl[0]*side)/.22,0,1)*clampR((Tl[1]+.1)/.3,0,1);
  let pl=add(sc(pole,1-hi),sc([side*.85,.3,-.12],hi));pl=add(sc(pl,1-cruza),sc([side*.15,-.55,.8],cruza));if(pl[0]*side<.1)pl=[side*.1,pl[1],pl[2]];pl=nrm(pl);
  const plW=M4.v(tor,pl),S=M4.p(cl,[side*.18,.02,0]),[E,H]=ik2(S,T,plW,LA,LB,ROM.elbowMin);
  // orientação das caixas do braço pelo plano do cotovelo (antes era pela frente do tórax: com o braço apontado
  // para a frente a referência sumia e a caixa girava de repente — o "braço enrolando")
  // antebraço: a mão segura a haste, então o giro do antebraço (pronação/supinação) segue a haste
  const y1=nrm(sub(S,E)),y2=nrm(sub(E,H)),z1=ortho(plW,y1,fw),z2=haste?ortho(D,y2,plW):ortho(plW,y2,fw);
  return[M4.B(crs(y1,z1),y1,z1,S),M4.B(crs(y2,z2),y2,z2,E)]};
 // mãos livres (largou a acha, rendido, arrastando): alvo no referencial do tórax
 // armas de uma mão: na mão (sw/dg = g,d,e no corpo) ou na bainha
 const um=(A,b,bain)=>{if(A){const Dd=nrm(A.d),Zz=ortho(A.e||[0,1,0],Dd,[0,0,1]);M[b]=M4.B(crs(Dd,Zz),Dd,Zz,A.g)}else M[b]=M4.mul(pel,M4.mul(M4.T(bain[0],bain[1],bain[2]),M4.RX(Math.PI)))};
 um(P.sw,19,[.24,.1,-.04]);um(P.dg,20,[-.22,.07,.02]);um(P.ml,21,[.05,-.3,-.2]);um(P.arco,22,[0,0,-.18]);
 const tq=P.troca||0;   // troca: 0 = mão direita atrás, 1 = esquerda atrás (deslizam uma pela outra)
 [M[4],M[5]]=arm(-1,P.hRb||(P.hR?M4.p(tor,P.hR):add(G,sc(D,g2*tq))),[-.35,-.85,-.25],15);[M[6],M[7]]=arm(1,P.hLb||(P.hL?M4.p(tor,P.hL):add(G,sc(D,g2*(1-tq)))),[.35,-.85,-.25],16);
 const pi=M4.inv(pel),rel=M.map((m,b)=>b===1?pel:M4.mul(pi,m));
 // arma que o homem não carrega: some do desenho (escala zero); a física continua sem ela
 const Z0=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1];if(P.semAcha)rel[12]=Z0;if(!P.ml&&!P.temMalho)rel[21]=Z0;if(P.semEspada)rel[19]=Z0;if(!P.arco)rel[22]=Z0;
 return{rel,M,g2,head:M4.p(M[12],[0,1.4,.1]),mid:M4.p(M[12],[0,.75,0])};
}
// linhas da textura de ossos
const ROW={idle:0,walk:1,over:17,side:37,rise:57,fall:77},NF=20,NROWS=97;
const boneData=new Float32Array(NB*3*4*NROWS),headTab=new Float32Array(NROWS*6);
function store(row,P){const r=bake(P);for(let b=0;b<NB;b++){const m=r.rel[b];for(let k=0;k<3;k++){const o=((row*NB+b)*3+k)*4;
 boneData[o]=m[k];boneData[o+1]=m[4+k];boneData[o+2]=m[8+k];boneData[o+3]=m[12+k]}}headTab.set(r.head,row*6);headTab.set(r.mid,row*6+3)}
store(0,pose({ls:.08,rs:-.08}));
for(let f=0;f<16;f++){const a=f/16*Math.PI*2,s=Math.sin(a),c=Math.cos(a);
 store(1+f,pose(Object.assign({},PORT,{rs:.45*s,ls:-.45*s,rk:.12+.75*Math.max(0,c),lk:.12+.75*Math.max(0,-c),py:-.045*Math.abs(s),pyaw:.12*s,ty:-.1*s})))}
for(const k of['over','side','rise','fall'])for(let f=0;f<NF;f++)store(ROW[k]+f,sample(CLIPS[k],k==='fall'?f/(NF-1):(f+.5)/NF));

'use strict';
// ================= malha (caixas presas a ossos) =================
// [osso, material, cx,cy,cz, sx,sy,sz]  materiais: 0 aço 1 ferro escuro 2 tabardo 3 madeira 4 preto 5 cor 2ª do lado
const ESS=[[2,2,0,.11,0,.34,.24,.22],[13,2,0,.13,0,.40,.30,.24],[1,2,0,0,0,.36,.2,.22],[3,0,0,.13,0,.21,.25,.23],[4,0,0,-.145,0,.11,.3,.11],[6,0,0,-.145,0,.11,.3,.11],
 [5,0,0,-.13,0,.1,.26,.1],[7,0,0,-.13,0,.1,.26,.1],[8,0,0,-.22,0,.15,.46,.16],[10,0,0,-.22,0,.15,.46,.16],[9,0,0,-.21,0,.12,.44,.13],[11,0,0,-.21,0,.12,.44,.13],
 [12,3,0,.71,0,.045,1.62,.045],[12,0,0,1.38,.09,.025,.28,.17]];
const DET=[[13,2,-.23,.25,0,.16,.13,.22],[13,2,.23,.25,0,.16,.13,.22],[3,4,0,.14,.116,.15,.035,.01],[3,5,0,.28,-.02,.04,.07,.18],
 [5,1,0,-.28,0,.11,.08,.11],[7,1,0,-.28,0,.11,.08,.11],[17,1,0,-.04,.05,.11,.06,.25],[18,1,0,-.04,.05,.11,.06,.25],
 [12,1,0,1.38,-.06,.05,.06,.08],[12,0,0,1.6,0,.03,.2,.03],[12,1,0,-.13,0,.03,.07,.03],
 // espada de armar (lâmina ~0,78 m) e adaga rondel (lâmina ~0,3 m); bainhas na pelve: espada à esquerda, adaga à direita
 [19,0,0,.47,0,.045,.78,.012],[19,1,0,.06,0,.2,.025,.03],[19,4,0,-.08,0,.03,.2,.03],[19,1,0,-.2,0,.05,.045,.05],
 [22,3,0,0,0,.035,1.75,.05],[22,4,0,0,-.07,.006,1.7,.006],
 [21,3,0,.5,0,.035,1.0,.035],[21,1,0,.98,0,.1,.16,.13],[21,1,0,.02,0,.045,.04,.045],
 [20,0,0,.2,0,.022,.3,.022],[20,1,0,.04,0,.07,.015,.07],[20,3,0,-.03,0,.025,.1,.025],[20,1,0,-.09,0,.06,.015,.06],
 [1,4,.24,-.33,-.04,.055,.8,.04],[1,4,-.22,-.12,.02,.04,.34,.04],[13,5,0,.05,.121,.12,.4,.006],[1,5,0,-.02,.111,.12,.16,.006]];
const FACES=[[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]];
const vtx=[],idx=[];
for(const bx of ESS.concat(DET)){const[b,m,cx,cy,cz,sx,sy,sz]=bx,h=[sx/2,sy/2,sz/2];
 for(const[n,u,v]of FACES){const base=vtx.length/8;
  for(const[a,c]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const o=[0,1,2].map(i=>(n[i]+u[i]*a+v[i]*c)*h[i]);
   // membros afinam para a ponta (punho, tornozelo) e o tronco para a cintura: menos cara de bloco
   const tp=(b>=4&&b<=11&&bx[5]<.2)?(o[1]<0?.68:1.08):((b===2||b===13)&&bx[5]>.3&&o[1]<0)?(b===2?.85:.9):1;if(tp!==1){o[0]*=tp;o[2]*=tp}
   for(let i=0;i<3;i++)vtx.push([cx,cy,cz][i]+o[i]);vtx.push(n[0],n[1],n[2],b,m)}
  idx.push(base,base+1,base+2,base,base+2,base+3)}}
const IDX_LOD=ESS.length*36,IDX_ALL=idx.length;

