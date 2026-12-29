'use strict';
// Corpo: matemática, esqueleto, poses, IK dos braços na acha e malha de caixas.
'use strict';
// ================= matemática (mat4 coluna-maior) =================
const M4={
 id(){return[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]},   // vetor comum: criar Float32Array é caro no V8
 mul(a,b){const a0=a[0],a1=a[1],a2=a[2],a3=a[3],a4=a[4],a5=a[5],a6=a[6],a7=a[7],a8=a[8],a9=a[9],a10=a[10],a11=a[11],a12=a[12],a13=a[13],a14=a[14],a15=a[15];
  const b0=b[0],b1=b[1],b2=b[2],b3=b[3],b4=b[4],b5=b[5],b6=b[6],b7=b[7],b8=b[8],b9=b[9],b10=b[10],b11=b[11],b12=b[12],b13=b[13],b14=b[14],b15=b[15];
  return[a0*b0+a4*b1+a8*b2+a12*b3,a1*b0+a5*b1+a9*b2+a13*b3,a2*b0+a6*b1+a10*b2+a14*b3,a3*b0+a7*b1+a11*b2+a15*b3,
   a0*b4+a4*b5+a8*b6+a12*b7,a1*b4+a5*b5+a9*b6+a13*b7,a2*b4+a6*b5+a10*b6+a14*b7,a3*b4+a7*b5+a11*b6+a15*b7,
   a0*b8+a4*b9+a8*b10+a12*b11,a1*b8+a5*b9+a9*b10+a13*b11,a2*b8+a6*b9+a10*b10+a14*b11,a3*b8+a7*b9+a11*b10+a15*b11,
   a0*b12+a4*b13+a8*b14+a12*b15,a1*b12+a5*b13+a9*b14+a13*b15,a2*b12+a6*b13+a10*b14+a14*b15,a3*b12+a7*b13+a11*b14+a15*b15]},   // mesma conta, sem laços
 // osso × osso: a última linha é sempre 0 0 0 1, então esses termos saem da conta (mesmo resultado)
 mulA(a,b){const a0=a[0],a1=a[1],a2=a[2],a4=a[4],a5=a[5],a6=a[6],a8=a[8],a9=a[9],a10=a[10],b0=b[0],b1=b[1],b2=b[2],b4=b[4],b5=b[5],b6=b[6],b8=b[8],b9=b[9],b10=b[10],b12=b[12],b13=b[13],b14=b[14];
  return[a0*b0+a4*b1+a8*b2,a1*b0+a5*b1+a9*b2,a2*b0+a6*b1+a10*b2,0,a0*b4+a4*b5+a8*b6,a1*b4+a5*b5+a9*b6,a2*b4+a6*b5+a10*b6,0,
   a0*b8+a4*b9+a8*b10,a1*b8+a5*b9+a9*b10,a2*b8+a6*b9+a10*b10,0,a0*b12+a4*b13+a8*b14+a[12],a1*b12+a5*b13+a9*b14+a[13],a2*b12+a6*b13+a10*b14+a[14],1]},
 // deslocamento × giro (R acabou de ser criada e só gira): basta escrever o deslocamento nela
 TR(x,y,z,R){R[12]=x;R[13]=y;R[14]=z;return R},
 T(x,y,z){const m=M4.id();m[12]=x;m[13]=y;m[14]=z;return m},
 RX(a){const m=M4.id(),c=Math.cos(a),s=Math.sin(a);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m},
 RY(a){const m=M4.id(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m},
 RZ(a){const m=M4.id(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m},
 B(x,y,z,t){return[x[0],x[1],x[2],0,y[0],y[1],y[2],0,z[0],z[1],z[2],0,t[0],t[1],t[2],1]},
 inv(m){const o=M4.id();for(let r=0;r<3;r++)for(let c=0;c<3;c++)o[c*4+r]=m[r*4+c];
  for(let r=0;r<3;r++)o[12+r]=-(o[r]*m[12]+o[4+r]*m[13]+o[8+r]*m[14]);return o},
 p(m,v){return[m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]]},
 v(m,v){return[m[0]*v[0]+m[4]*v[1]+m[8]*v[2],m[1]*v[0]+m[5]*v[1]+m[9]*v[2],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]]},
};
// Math.hypot é lento no V8; a conta é a mesma
const hyp=(a,b,c=0)=>Math.sqrt(a*a+b*b+c*c);
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],sc=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]),nrm=a=>sc(a,1/(len(a)||1));
const crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const ortho=(v,ax,fb)=>{let o=sub(v,sc(ax,dot(v,ax)));if(len(o)<1e-4){
 o=sub(fb,sc(ax,dot(fb,ax)));
 if(len(o)<1e-4)o=crs(ax,Math.abs(ax[0])<.8?[1,0,0]:[0,0,1]);
}return nrm(o)};

// ================= esqueleto e poses =================
// ossos: 0 raiz 1 pelve 2 lombar/abdome 3 cabeça 4 braçoD 5 antebraçoD 6 braçoE 7 antebraçoE 8 coxaD 9 canelaD 10 coxaE 11 canelaE 12 acha
//        13 tórax 14 pescoço 15 clavícula D 16 clavícula E 17 pé D 18 pé E 19 espada 20 adaga rondel
const SGL=32;   // texels por homem na textura de feridas (6 feridas × 4 + 8 respingos)
const NB=25, LA=0.29, LB=0.29, GRIP2=0.55, LC=0.45, LS=0.45;
// lança de hoplita (osso 23, y do conto para a ponta) e áspide, o escudo redondo (osso 24: y para cima, z para fora). O escudo é preso ao
// antebraço esquerdo: o cotovelo passa pela braçadeira do centro (porpax) e a mão segura a alça da borda (antilabe). n = para onde ele deve olhar.
const ESC_R=.45,POLO_ESC=[.75,-.55,.55];
function escudoNoBraco(B,n){const e=[B[4],B[5],B[6]],z=ortho(n,e,[B[8],B[9],B[10]]),x=nrm(sub(e,sc(z,dot(e,z)))),y=crs(z,x);
 return M4.B(x,y,z,add(add([B[12],B[13],B[14]],sc(e,-.05)),sc(z,.085)))}
const BASE={daHaste:0,toca:null,obliquo:0,clavicula:0,cabecaLateral:0,px:0,fpR:null,fpL:null,fyR:0,fyL:0,gap:0,troca:0,pv:1,roll:0,rz:0,sw:null,dg:null,hRb:null,hLb:null,fa:null,fd:0,hR:null,hL:null,gb:null,db:null,eb:null,tr:0,mao:0,pz:0,nk:0,np:0,fR:null,fL:null,rp:0,ry:0,py:0,pyaw:0,pp:0,ty:0,tp:0,tr:0,hp:0,rs:0,rk:.1,ls:0,lk:.1,g:[-.1,.02,.28],d:nrm([.05,.75,.65]),e:[0,0,1]};
const GUARD={};
const PORT={g:[-.12,.1,.22],d:nrm([.15,.95,.25]),e:[0,0,1]};
// a pose nasce sempre com a mesma forma (mesmos campos de BASE, na mesma ordem): leitura direta, sem dicionário.
const G_D=BASE.d,U=undefined;
function poseNova(){return{toca:null,obliquo:0,clavicula:0,cabecaLateral:0,px:0,fpR:null,fpL:null,fyR:0,fyL:0,gap:0,troca:0,pv:1,roll:0,rz:0,sw:null,dg:null,hRb:null,hLb:null,fa:null,fd:0,hR:null,hL:null,gb:null,db:null,eb:null,tr:0,mao:0,pz:0,nk:0,np:0,fR:null,fL:null,rp:0,ry:0,py:0,pyaw:0,pp:0,ty:0,tp:0,hp:0,rs:0,rk:.1,ls:0,lk:.1,g:[-.1,.02,.28],d:G_D.slice(),e:[0,0,1],
 daHaste:0,semAcha:U,semEspada:U,semAdaga:U,temMalho:U,ombrosResp:U,naHaste:U,noChao:U,protegerTorax:U,ladoOmbro:U,reacaoOmbro:U,piso:U,ml:U,ced:U,arco:U,lc:U,es:U}}
function pose(o){const p=poseNova();for(const k in o)p[k]=Array.isArray(o[k])?o[k].slice():o[k];p.d=nrm(p.d);return p}
function lerpPose(a,b,u){const o={};for(const k in a){o[k]=Array.isArray(a[k])?a[k].map((x,i)=>x+(b[k][i]-x)*u):a[k]===undefined?b[k]:a[k]+(b[k]-a[k])*u}o.d=nrm(o.d);return o}
function sample(keys,t){let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;const[t0,a]=keys[i],[t1,b]=keys[i+1];
 let u=Math.min(1,Math.max(0,(t-t0)/(t1-t0)));u=u*u*(3-2*u);return lerpPose(pose(a),pose(b),u)}
// A mão de trás conduz junto ao flanco. O giro do tronco leva a cabeça
// da acha além da linha do alvo sem esticar os dois braços em paralelo.
const GUARDA_ACHA={g:[-.12,0,.3],gap:.38};
const CLIPS={
 over:[[0,GUARDA_ACHA],[.3,{tp:-.15,ty:.1,gap:.32,g:[-.1,.5,.15],d:[0,.55,-.83],e:[0,1,.3]}],[.5,{tp:.15,gap:.32,g:[-.2,.37,.24],d:[0,.75,.65],e:[0,.3,1]}],
  [.6,{tp:.35,gap:.32,g:[-.21,.12,.24],d:[0,.12,1],e:[0,-1,0]}],[.75,{tp:.26,gap:.32,g:[-.19,.09,.22],d:[0,-.23,.97],e:[0,-1,-.3]}],[1,GUARDA_ACHA]],
 side:[[0,GUARDA_ACHA],[.3,{ty:-.6,gap:.32,g:[-.23,.26,.19],d:[-.52,.7,-.18],e:[.3,0,1]}],[.52,{ty:-.15,gap:.32,g:[-.18,.2,.28],d:[-.18,.4,.88],e:[1,0,.3]}],
  [.62,{ty:.25,gap:.32,g:[-.19,.08,.24],d:[0,.12,1],e:[1,0,0]}],[.8,{ty:.8,gap:.32,g:[-.2,.13,.24],d:[.35,.32,.82],e:[.4,0,-1]}],[1,GUARDA_ACHA]],
 rise:[[0,GUARDA_ACHA],[.3,{tp:.17,gap:.32,g:[-.18,-.03,.21],d:[0,-.28,.96],e:[0,1,0]}],[.52,{tp:.08,gap:.32,g:[-.22,.02,.23],d:[0,.1,1],e:[0,1,0]}],
  [.62,{tp:0,gap:.32,g:[-.21,.16,.23],d:[0,.2,1],e:[0,1,0]}],[.78,{tp:-.1,gap:.32,g:[-.18,.34,.26],d:[0,.7,.7],e:[0,1,-.3]}],[1,GUARDA_ACHA]],
 fall:[[0,GUARD],[.22,{tp:-.3,hp:-.35,py:-.1,rs:.3,rk:.5,ls:-.1,lk:.35,g:[-.1,.3,.2],d:[.2,.9,.1]}],
  [.5,{rp:-.55,py:-.35,rs:.6,rk:1.2,ls:.5,lk:1.0,tp:-.2,hp:-.2,g:[-.15,.2,.1],d:[.3,.9,-.1]}],
  [.78,{rp:-1.3,ry:.08,py:-.2,rs:.4,rk:.6,ls:.2,lk:.6,tp:-.1,g:[-.22,.12,.03],d:[.1,1,0],e:[-1,0,0]}],
  [1,{rp:-1.5708,ry:.13,py:0,rs:.15,rk:.2,ls:-.1,lk:.35,tp:0,hp:.25,g:[-.26,.1,0],d:[0,1,0],e:[-1,0,0]}]],
};
// Ensaios da acha com base escalonada. O quadril carrega o apoio de
// trás, começa a girar antes das mãos e freia sobre a perna da frente.
for(const nome of ['over','side','rise']){
 const carga=[0,-1,.25,1,.65,0];
 CLIPS[nome]=CLIPS[nome].map(([t,p],i)=>{
  const u=carga[i],giro=nome==='side'?.23:.1;
  return [t,{...p,fR:[-.17,.07,-.24],fL:[.17,.07,.24],py:-.043-.03*Math.abs(u),
   px:u*.043,pz:u*.085,pyaw:giro*u,ty:(p.ty||0)-giro*u*.6,np:-(p.tp||0)*.65}];
 });
}
function ik(S,T,pole){let dv=sub(T,S),d=len(dv);const n=sc(dv,1/(d||1));d=Math.min(LA+LB-1e-3,Math.max(.05,d));
 const ca=(LA*LA+d*d-LB*LB)/(2*LA*d),sa=Math.sqrt(Math.max(0,1-ca*ca));const p=ortho(pole,n,[0,-1,0]);
 const E=add(S,add(sc(n,LA*ca),sc(p,LA*sa)));const H=add(E,sc(nrm(sub(T,E)),LB));return[E,H]}
// Limites de movimento (amplitude articular normal, AAOS/Greene & Heckman 1994; coluna toracolombar e pescoço idem):
//  coluna: flexão 80°, extensão 25°, rotação 45°, inclinação lateral 35° (lombar ~30% da rotação, ~55% da flexão; o resto no tórax)
//  pescoço: flexão 45°, extensão 55°, rotação 70°; ombro: flexão 180° com elevação da escápula (ritmo escápulo-umeral ~2:1)
//  cotovelo: flexão 150°, sem hiperextensão; quadril: flexão 120°, extensão 30°; joelho: flexão 135°; tornozelo: dorsiflexão 20°, plantar 50°
const ROM={twist:.79,flex:1.4,ext:-.44,side:.61,nYaw:1.22,nFlex:.79,nExt:-.96,elbowMin:.17,kneeMax:2.36,hipMin:-.52,hipMax:2.094,
 ankleUp:-.349,ankleCarga:.7,ankleDown:.87,footYaw:.78,nSide:.65};
// Distância mínima quadril–tornozelo derivada do limite da dobradiça.
const minPerna=Math.sqrt(LC*LC+LS*LS+2*LC*LS*Math.cos(ROM.kneeMax));
const clampR=(v,a,b)=>Math.max(a,Math.min(b,v));
// IK de dois ossos com comprimentos próprios (a = osso de cima, b = de baixo); dobra para o lado do polo
function ik2(S,T,pole,a,b,dmin){let dv=sub(T,S),d=len(dv);const n=d>1e-6?sc(dv,1/d):[0,-1,0];d=Math.min(a+b-1e-3,Math.max(dmin||.05,d));
 const ca=(a*a+d*d-b*b)/(2*a*d),sa=Math.sqrt(Math.max(0,1-ca*ca));const p=ortho(pole,n,[0,-1,0]);
 const E=add(S,add(sc(n,a*ca),sc(p,a*sa)));const H=add(S,sc(n,d));return[E,H]}
const BAKE_Z0=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1];
// Encaixes de repouso só para o desenho. A simulação continua usando M.
const bainhaVisual=[
 M4.TR(.207,.074,-.038,M4.mulA(M4.RZ(.12),M4.RX(Math.PI+.42))),
 M4.TR(-.201,.035,.036,M4.mulA(M4.RZ(-.13),M4.RX(Math.PI+.18)))
];
function colunaPose(P){
 // queda: o corpo gira em volta dos pés na direção do empurrão (fd = direção no corpo, fa = quanto já tombou)
 // roll: giro do corpo em volta do próprio eixo (rolar de costas para de bruços); rz: desloca a raiz (o quadril fica onde está)
 const ph=P.pv?.95+P.py:0;   // pv: gira em volta do quadril (quedas e levantar), senão em volta dos pés
 const root=P.fa!=null?M4.mulA(M4.T(0,P.ry+ph,P.rz||0),M4.mulA(M4.RY(P.fd-Math.PI),M4.mulA(M4.RX(-P.fa),M4.mulA(M4.RY(Math.PI-P.fd),M4.mulA(M4.RY(P.roll||0),M4.T(0,-ph,0)))))):M4.TR(0,P.ry,0,M4.RX(P.rp));
 let pel=M4.mulA(root,M4.TR(P.px||0,.95+P.py,P.pz||0,M4.mulA(M4.RY(P.pyaw),M4.RX(P.pp))));
 if(P.obliquo)pel=M4.mulA(pel,M4.RZ(P.obliquo));
 // Corrige a altura da pelve antes de montar a coluna. O centro do
 // joelho guarda a espessura da articulação sobre o apoio local.
 if(P.piso!=null&&!P.fR&&!P.fL){
  const joelho=(lado,a)=>pel[13]+lado*.1*pel[1]-(.02+LC*Math.cos(a))*pel[5]+LC*Math.sin(a)*pel[9];
  pel[13]+=Math.max(0,P.piso+.054-Math.min(joelho(-1,P.rs),joelho(1,P.ls)));
 }
 // coluna em duas partes, dentro dos limites
 const tw=clampR(P.ty,-ROM.twist,ROM.twist),fx=clampR(P.tp,ROM.ext,ROM.flex),sd=clampR(P.tr,-ROM.side,ROM.side);
 const abd=M4.mulA(pel,M4.TR(0,.05,0,M4.mulA(M4.RY(tw*.3),M4.mulA(M4.RX(fx*.55),M4.RZ(sd*.5)))));
 const tor=M4.mulA(abd,M4.TR(0,.2,0,M4.mulA(M4.RY(tw*.7),M4.mulA(M4.RX(fx*.45),M4.RZ(sd*.5)))));
 return {pel,abd,tor};
}
function ajustarHaste(M,p){
 if(!seguraHaste(p))return;
 const A=M[12],d=A.slice(4,7),o=A.slice(12,15);
 const a=M4.p(M[5],[0,-LB,0]),b=M4.p(M[7],[0,-LB,0]);
 const v=sub(b,a),dist=len(v);
 if(dist<.001)return;
 // Ao trocar as mãos, a direção entre elas deixa de determinar o eixo.
 const separacao=dot(v,d),peso=clampR((Math.abs(1-2*(p.troca||0))*.3-.03)/.12,0,1);
 const eixo=sc(v,(separacao<0?-1:1)/dist);
 const y=nrm(add(sc(d,1-peso),sc(eixo,peso)));
 const z=ortho(A.slice(8,11),y,A.slice(0,3));
 const centro=sc(add(a,b),.5),offset=clampR(dot(sub(centro,o),d),-.1+dist/2,1.52-dist/2);
 M[12]=M4.B(crs(y,z),y,z,sub(centro,sc(y,offset)));
}
// Corpo no chão cedendo nas juntas. ced = quanto cada ponto sobe ou desce em relação à pose: 0 quadril, 1 base do pescoço,
// 2 topo da cabeça, 3/4 cotovelo e mão direitos, 5/6 esquerdos, 7/8 joelho e tornozelo direitos, 9/10 esquerdos,
// 11 giro do tronco. Cada segmento gira na junta de cima até a ponta chegar à altura pedida; nenhum osso muda de comprimento.
function cedeOssos(M,ced,P){
 const pos=b=>[M[b][12],M[b][13],M[b][14]];
 const alt=[0,pos(14)[1],M4.p(M[3],[0,.2,0])[1],pos(5)[1],M4.p(M[5],[0,-LB,0])[1],pos(7)[1],M4.p(M[7],[0,-LB,0])[1],pos(9)[1],M4.p(M[9],[0,-LS,0])[1],pos(11)[1],M4.p(M[11],[0,-LS,0])[1]];
 // 11 = quanto o tronco rola no próprio eixo; as pontas dos membros voltam à altura delas logo abaixo
 if(ced[11]){const O=pos(1),e=nrm(sub(pos(14),O)),co=Math.cos(ced[11]),si=Math.sin(ced[11]),R=w=>add(add(sc(w,co),sc(crs(e,w),si)),sc(e,dot(e,w)*(1-co)));
  for(let b=1;b<NB;b++){if(b===12||b>=23||b===19&&P.sw||b===20&&P.dg||b===21&&P.ml||!M[b])continue;const B=M[b].slice(),q=add(O,R(sub(pos(b),O)));
   for(const j of[0,4,8]){const w=R([B[j],B[j+1],B[j+2]]);B[j]=w[0];B[j+1]=w[1];B[j+2]=w[2]}B[12]=q[0];B[13]=q[1];B[14]=q[2];M[b]=B}}
 const pel=pos(1),abd=pos(2),tor=pos(13),nuca=pos(14),cab=pos(3),topo=M4.p(M[3],[0,.2,0]);
 // leva os ossos bs junto: o ponto O vai para N e a direção u vira v (mesmo comprimento). Devolve o mapa de pontos.
 const vira=(bs,O,N,u,v)=>{const L2=dot(u,u);let R=null;
  if(v&&len(sub(u,v))>1e-4){const x=crs(u,v),lx=len(x);if(lx>1e-9){const e=sc(x,1/lx),co=clampR(dot(u,v)/L2,-1,1),si=Math.sqrt(1-co*co);R=w=>add(add(sc(w,co),sc(crs(e,w),si)),sc(e,dot(e,w)*(1-co)))}}
  const mapa=p=>add(N,R?R(sub(p,O)):sub(p,O));
  for(const b of bs){const A=M[b],q=mapa([A[12],A[13],A[14]]),B=A.slice();
   if(R)for(const j of[0,4,8]){const w=R([A[j],A[j+1],A[j+2]]);B[j]=w[0];B[j+1]=w[1];B[j+2]=w[2]}
   B[12]=q[0];B[13]=q[1];B[14]=q[2];M[b]=B}
  return mapa};
 // inclina o segmento O→F até a ponta ficar na altura y
 const inclina=(bs,O,N,F,y)=>{const u=sub(F,O),L=len(u),h=hyp(u[0],u[2]),vy=clampR(y-N[1],-.97*L,.97*L),k=h>1e-3?Math.sqrt(L*L-vy*vy)/h:0;
  return vira(bs,O,N,u,k?[u[0]*k,vy,u[2]*k]:null)};
 const velho=P.toca?M.slice():null;
 const braco=[[4,5,3,4],[6,7,5,6]].map(([a,b,i,j])=>({a,b,i,j,S:pos(a),E:pos(b),H:M4.p(M[b],[0,-LB,0])}));
 const perna=[[8,9,17,7,8],[10,11,18,9,10]].map(([a,b,p,i,j])=>({a,b,p,i,j,Q:pos(a),K:pos(b),A:M4.p(M[b],[0,-LS,0])}));
 const cima=[0,ced[0],0],bain=[1];if(!P.sw)bain.push(19);if(!P.dg)bain.push(20);if(!P.ml)bain.push(21);
 const mP=inclina(bain,pel,add(pel,cima),pel,pel[1]);
 const mA=inclina([2],abd,mP(abd),tor,tor[1]+ced[0]*.55+ced[1]*.45);
 const mT=inclina([13,14,15,16],tor,mA(tor),nuca,nuca[1]+ced[1]);
 inclina([3],cab,mT(cab),topo,alt[2]+ced[2]);
 for(const r of perna){const m1=inclina([r.a],r.Q,mP(r.Q),r.K,alt[r.i]+ced[r.i]),m2=inclina([r.b],r.K,m1(r.K),r.A,alt[r.j]+ced[r.j]);
  const p=M[r.p].slice(),q=m2([p[12],p[13],p[14]]);p[12]=q[0];p[13]=q[1];p[14]=q[2];M[r.p]=p}
 const dobra=r=>{const m1=inclina([r.a],r.S,mT(r.S),r.E,alt[r.i]+ced[r.i]);inclina([r.b],r.E,m1(r.E),r.H,alt[r.j]+ced[r.j])};
 for(const r of braco){const t=velho&&P.toca.find(t=>(t.lado<0?4:6)===r.a);r.t=t;if(!t)dobra(r)}
 // mão na ferida: vai com o osso ferido, e o cotovelo acompanha
 for(const r of braco){const t=r.t;if(!t)continue;dobra(r);const S=pos(r.a),E=pos(r.b),H=M4.p(M[r.b],[0,-LB,0]);
  const Hv=M4.p(velho[r.b],[0,-LB,0]),q=M4.p(M[t.b],M4.p(M4.inv(velho[t.b]),Hv)),T=add(H,sc(sub(q,H),t.u));
  const[e,h]=ik2(S,T,sub(E,sc(add(S,H),.5)),LA,LB,ROM.elbowMin);
  vira([r.a],S,S,sub(E,S),sub(e,S));vira([r.b],E,e,sub(H,E),sub(h,e))}
}
// Duas mãos numa haste rígida, no referencial do tórax. a = mão de trás, b = mão da frente, d = direção simulada da haste.
// Cada mão respeita o corpo e o alcance do próprio braço; depois a haste volta para a direção pedida, com a mesma distância
// entre as mãos. Antes cada mão se desviava sozinha e a linha entre elas chegava a apontar para o lado oposto ao do golpe.
const PEITO_X=.31,PEITO_Z=.24,ALCANCE=.565;
function limitaMaoHaste(p,lado,elmo){
 // Tronco: a mão que cairia dentro ou atrás dele passa pela frente. A superfície é contínua (meia elipse no peito, que desce
 // para trás ao lado do corpo), então a mão nunca troca de saída de repente. Some acima dos ombros.
 const k=clampR((.52-p[1])/.18,0,1);
 if(k>0){
  // Do lado oposto a frente é reta: a mão que cruza leva o braço junto, e ele precisa passar por cima do peito.
  const x=lado*p[0]/PEITO_X,z=x<-1?PEITO_Z+3*PEITO_X*(x+1):x<0?PEITO_Z:x<1?PEITO_Z*Math.sqrt(1-x*x):-5*PEITO_X*(x-1);
  if(p[2]<z)p[2]+=(z-p[2])*k;
 }
 // Mão alta não passa para trás da cabeça: quem vai para trás é a acha.
 const z=-.4+.36*clampR((p[1]-.05)/.3,0,1)+.06*clampR((p[1]-.35)/.2,0,1);
 if(p[2]<z)p[2]=z;
 if(p[1]>.78)p[1]=.78;
 // Elmo: a mão fica a 14 cm do centro, e o braço quase esticado não passa pela viseira.
 let v=sub(p,elmo),l=len(v);
 if(l<.14){v=l>.001?sc(v,.14/l):[lado*.14,0,0];for(let k=0;k<3;k++)p[k]=elmo[k]+v[k]}
 v=[p[0]-lado*.22,p[1]-.24,p[2]];
 const l2=dot(v,v);
 if(l2>.24){
  const c=[elmo[0]-lado*.22,elmo[1]-.24,elmo[2]],u=clampR(dot(v,c)/l2,0,1),r=sub(sc(v,u),c),d=len(r);
  if(d<.14&&u>.08){const e=nrm([r[0],r[1],r[2]+.06]),q=clampR((l2-.24)/.085,0,1)*clampR((u-.08)/.3,0,1)*Math.min(.1,(.14-d)/u);for(let k=0;k<3;k++)p[k]+=e[k]*q}
 }
 v=[p[0]-lado*.22,p[1]-.24,p[2]];l=len(v);
 if(l>ALCANCE){const e=ALCANCE/l;p[0]=lado*.22+v[0]*e;p[1]=.24+v[1]*e;p[2]=v[2]*e}
}
function maosNaHaste(a,b,d,ladoA,elmo){
 const g=dot(sub(b,a),d);a=a.slice();b=b.slice();
 for(let i=0;;i++){
  limitaMaoHaste(a,ladoA,elmo);limitaMaoHaste(b,-ladoA,elmo);
  if(i===8)break;
  const m=sc(add(a,b),.5),e=sc(d,g/2);a=sub(m,e);b=add(m,e);
 }
 return[a,b];
}
// As duas mãos na haste da acha.
const seguraHaste=p=>!(p.toca||p.semAcha||p.hR||p.hL||p.hRb||p.hLb);
// Joelho é dobradiça: coxa e canela dividem o mesmo eixo, tirado do plano em que a perna dobra. Tirar a frente de cada osso em
// separado virava a coxa 180° quando ela passava da horizontal (joelho alto, agachado, ajoelhado).
function ossosPerna(Q,K,A,fwd,pel){
 const y1=nrm(sub(Q,K)),y2=nrm(sub(K,A)),n=crs(sub(K,Q),sub(A,K)),dir=pel.slice(0,3);
 // quase esticada o plano da dobra some: vale o eixo do quadril
 const u=clampR((len(n)/(LC*LS)-.05)/.15,0,1),ref=ortho(dir,y1,crs(y1,fwd)),x=u?nrm(add(sc(nrm(n),u),sc(ref,1-u))):ref,x1=ortho(x,y1,ref),x2=ortho(x,y2,ref);
 return[M4.B(x1,y1,crs(x1,y1),Q),M4.B(x2,y2,crs(x2,y2),K)];
}
// O pé acompanha a canela dentro do que o tornozelo deixa. carga = limite para cima (com peso em cima dobra mais).
// Quem está deitado ficava com o pé chato no chão imaginário, quebrado em até 180°.
function pePreso(C,F,carga){
 const L=M4.mulA(M4.inv(C),F),z=[L[8],L[9],L[10]],p=Math.atan2(-z[1],Math.sqrt(z[0]*z[0]+z[2]*z[2])),g=Math.atan2(z[0],z[2]),up=[L[4],L[5],L[6]];
 // inclinação da sola em volta do próprio comprimento do pé
 const cp=Math.cos(p),sp=Math.sin(p),cg=Math.cos(g),sg=Math.sin(g),r=Math.atan2(-(up[0]*cg-up[2]*sg),up[0]*sg*sp+up[1]*cp+up[2]*cg*sp);
 const vira=Math.abs(g)>1.6,p2=clampR(vira?Math.PI-p:p,-carga,ROM.ankleDown),g2=vira?0:clampR(g,-ROM.footYaw,ROM.footYaw),r2=vira?0:clampR(r,-.5,.5);
 if(!vira&&Math.abs(p2-p)+Math.abs(g2-g)+Math.abs(r2-r)<1e-3)return F;
 const R=M4.mulA(C,M4.mulA(M4.RY(g2),M4.mulA(M4.RX(p2),M4.RZ(r2))));R[12]=F[12];R[13]=F[13];R[14]=F[14];return R;
}
// Cotovelo é dobradiça: o osso do braço gira com o plano da dobra. O antebraço gira com o cabo que a mão segura.
function dobraBraco(M,b,cabo){
 const A=M[b],B=M[b+1],y1=[A[4],A[5],A[6]],y2=[B[4],B[5],B[6]],d=sub(y2,sc(y1,dot(y1,y2)));
 if(len(d)>.2){const z=nrm(d);M[b]=M4.B(crs(y1,z),y1,z,A.slice(12,15))}
 const y=cabo&&len(crs(y2,cabo))>.2?ortho(cabo,y2,B.slice(8,11)):null;if(y)M[b+1]=M4.B(crs(y2,y),y2,y,B.slice(12,15));
}
// direção do cabo do lado do polegar de cada mão (null: mão livre, ou pegada em que os dois sentidos valem)
function cabosDaMao(sa){
 if(!sa||!sa.sacada||sa.inv)return[0,0];
 const b=sa.tipo==='adaga'?20:sa.tipo==='malho'?21:sa.tipo==='lanca'?23:19;
 return[sa.tipo==='adaga'&&sa.peg==='baixo'?-b:sa.peg==='mord'?0:b,sa.peg==='duas'&&sa.st!=='troca'?b:0];
}
const eixoCabo=(M,k)=>k&&M[Math.abs(k)]?sc(M[Math.abs(k)].slice(4,7),Math.sign(k)):null;
function bake(P){
 const {pel,abd,tor}=colunaPose(P);
 const neck=M4.mulA(tor,M4.TR(0,.28,0,M4.mulA(M4.RY(clampR(P.nk||0,-ROM.nYaw,ROM.nYaw)),M4.RX(clampR((P.np||0),ROM.nExt,ROM.nFlex)*.5))));
 const flexCab=clampR((P.np||0)+(P.hp||0),ROM.nExt,ROM.nFlex);
 let head=M4.mulA(neck,M4.TR(0,.04,0,M4.RX(flexCab-clampR(P.np||0,ROM.nExt,ROM.nFlex)*.5)));
 if(P.cabecaLateral)head=M4.mulA(head,M4.RZ(clampR(P.cabecaLateral,-ROM.nSide,ROM.nSide)));
 const M=new Array(NB);M[0]=M4.id();M[1]=pel;M[2]=abd;M[13]=tor;M[14]=neck;M[3]=head;
 // pernas: com pés dados, IK (joelho para a frente, pé chato no chão); sem, ângulos (passada e quedas)
 const pyw=P.pyaw,fwd=[Math.sin(pyw)*.3,0,Math.cos(pyw)];
 const calcanhar=[0,0];
 const pe=(sx,f,s,k)=>{const Hp=M4.p(pel,[sx,-.02,0]);if(f){let[K,A]=ik2(Hp,f,fwd,LC,LS,minPerna);
   // o tornozelo com peso dobra até 40°: daí em diante é o calcanhar que sai do chão
   // (a planta gira na bola do pé, 16 cm à frente do tornozelo)
   const p0=Math.max(0,(sx<0?P.fpR:P.fpL)||0),y0=A[1];let sobe=0;for(let i=0;i<3;i++){const e=Math.atan2(dot(sub(K,A),fwd)/.3,K[1]-A[1])-ROM.ankleCarga-p0-sobe;if(e<=.01)break;sobe=Math.min(.87-p0,sobe+e);if(sobe<=0)break;[K,A]=ik2(Hp,[A[0],y0+.16*(Math.sin(p0+sobe)-Math.sin(p0))-.07*(Math.cos(p0)-Math.cos(p0+sobe)),A[2]],fwd,LC,LS,minPerna)}
   if(sobe>0)calcanhar[sx<0?0:1]=p0+sobe;
   return[...ossosPerna(Hp,K,A,fwd,pel),A]}
  s=clampR(s,ROM.hipMin,ROM.hipMax);k=clampR(k,0,ROM.kneeMax);
  const th=M4.mulA(pel,M4.TR(sx,-.02,0,M4.RX(-s))),sh=M4.mulA(th,M4.TR(0,-LC,0,M4.RX(k)));const A=M4.p(sh,[0,-LS,0]);
  if(P.piso!=null&&A[1]<P.piso+.07){
   A[1]=P.piso+.07;
   const [K,H]=ik2(Hp,A,fwd,LC,LS,minPerna);
   if(K[1]>=P.piso+.054){
    return [...ossosPerna(Hp,K,H,fwd,pel),H];
   }
   // Em genuflexão mantém o joelho no lugar e acomoda a canela.
   const J=sh.slice(12,15),dy=A[1]-J[1],d=Math.sqrt(Math.max(0,LS*LS-dy*dy));
   const dir=nrm([A[0]-J[0],0,A[2]-J[2]]);
   const B=[J[0]+dir[0]*d,A[1],J[2]+dir[2]*d],e=nrm(sub(J,B)),z=ortho(sh.slice(8,11),e,fwd);
   return [th,M4.B(crs(e,z),e,z,J),B];
  }
  return[th,sh,A]};
 // pés plantados sobem junto quando o homem está em cima de corpos (ry)
 const fRy=P.fR&&P.ry?[P.fR[0],P.fR[1]+P.ry,P.fR[2]]:P.fR,fLy=P.fL&&P.ry?[P.fL[0],P.fL[1]+P.ry,P.fL[2]]:P.fL;
 let aR,aL;[M[8],M[9],aR]=pe(-.1,fRy,P.rs,P.rk);[M[10],M[11],aL]=pe(.1,fLy,P.ls,P.lk);
 // pés: chatos no chão (só o giro do corpo); de calcanhar levantado quando o tornozelo sobe
 const ft=(A,hl)=>M4.TR(A[0],A[1],A[2],M4.mulA(M4.RY(pyw*.6),M4.RX(-clampR(hl,0,.87))));
 // pé com inclinação e rumo próprios (marcha): fp > 0 = ponta para baixo (calcanhar sobe), < 0 = ponta para cima (calcanhar toca)
 const ft2=(A,fp,fy)=>M4.TR(A[0],A[1],A[2],M4.mulA(M4.RY(pyw+clampR(fy-pyw,-ROM.footYaw,ROM.footYaw)),M4.RX(clampR(fp,ROM.ankleUp,ROM.ankleDown))));
 M[17]=P.fpR!=null?ft2(aR,Math.max(P.fpR,calcanhar[0]),P.fyR||0):ft(aR,calcanhar[0]||(P.fR?Math.max(0,aR[1]-.07)*4:0));M[18]=P.fpL!=null?ft2(aL,Math.max(P.fpL,calcanhar[1]),P.fyL||0):ft(aL,calcanhar[1]||(P.fL?Math.max(0,aL[1]-.07)*4:0));
 {const c=P.fa||P.rp||P.roll?-ROM.ankleUp:ROM.ankleCarga;M[17]=pePreso(M[9],M[17],c);M[18]=pePreso(M[11],M[18],c)}
 // acha: no corpo (gb/db/eb, vindo da física) ou relativa ao tórax (poses antigas)
 let G=P.gb||M4.p(tor,P.g);const D=P.db?nrm(P.db):nrm(M4.v(tor,P.d)),Z=ortho(P.eb||M4.v(tor,P.e),D,M4.v(tor,[0,0,1]));
 // as duas mãos ficam na haste: a de trás alcança o punho (senão a acha vem até ela); a da frente desliza pela haste
 // até um ponto que o braço alcança (como se faz com a acha); se nenhum ponto serve, a acha chega mais perto do corpo
 let g2=P.gap||GRIP2;const g2p=g2;
 const tq=P.troca||0;   // troca: 0 = mão direita atrás, 1 = esquerda atrás (deslizam uma pela outra)
 let maoD=null,maoE=null;   // de pé com a acha: os dois punhos já resolvidos sobre a haste
 if(!P.hRb&&!P.hR&&!P.hLb&&!P.hL){
  // ombro: com a mão acima dos ombros ela não passa para trás da cabeça (só com rotação externa impossível e o cotovelo
  // para trás); quem vai para trás é a acha, pelo ângulo do pulso e da haste, não a mão
  const rigida=!P.semAcha&&!P.noChao&&P.piso==null;   // também com uma das mãos indo para uma ferida: a haste não muda de regra no meio
  if(!rigida){const ti=M4.inv(tor),Gl=M4.p(ti,G);let mud=false;
   if(Gl[1]>.15){const zmin=-.04*clampR((Gl[1]-.15)/.2,0,1)+(Gl[1]>.35?.06:0)*clampR((Gl[1]-.35)/.2,0,1);if(Gl[2]<zmin){Gl[2]=zmin;mud=true}}
   if(Gl[1]>.78){Gl[1]=.78;mud=true}{const sx=(P.troca||0)>.5?-1:1;if(Gl[0]*sx>.25){Gl[0]=.25*sx;mud=true}}
   if(mud)G=M4.p(tor,Gl)}
  const RCH=.565,tr2=(P.troca||0)>.5,SR=M4.p(tor,[tr2?.22:-.22,.24,0]),SL=M4.p(tor,[tr2?-.22:.22,.24,0]);   // SR = ombro da mão de trás
  let v=sub(G,SR),dl=len(v);if(dl>RCH)G=add(SR,sc(v,RCH/dl));
  const w=sub(G,SL),b2=dot(w,D),c2=dot(w,w)-RCH*RCH,disc=b2*b2-c2;
  if(disc>=0){const t0=-b2-Math.sqrt(disc),t1=-b2+Math.sqrt(disc),lo=Math.max(.3,t0),hi=Math.min(.9,t1);
   if(lo<=hi)g2=Math.max(lo,Math.min(hi,g2p));else g2=Math.max(.3,Math.min(.9,-b2))}else g2=Math.max(.3,Math.min(.9,-b2));
  const H2=add(G,sc(D,g2)),u=sub(H2,SL),du=len(u);if(du>RCH){const mv=sc(u,-(du-RCH)/du);G=add(G,mv)}
  if(rigida){
   const ti=M4.inv(tor),d=M4.v(ti,D),r=M4.p(ti,add(G,sc(D,g2*tq))),l=M4.p(ti,add(G,sc(D,g2*(1-tq)))),q=tq>.5;
   const elmo=M4.p(ti,M4.p(head,[0,.13,0])),[a,b]=q?maosNaHaste(l,r,d,1,elmo):maosNaHaste(r,l,d,-1,elmo);
   maoD=M4.p(tor,q?b:a);maoE=M4.p(tor,q?a:b);
   G=sub(M4.p(tor,a),sc(D,g2*Math.min(tq,1-tq)));   // a haste vem com a mão de trás
  }}
 M[12]=M4.B(crs(D,Z),D,Z,sub(G,sc(D,P.mao||0)));
 const fw=M4.v(tor,[0,0,1]),up=M4.v(tor,[0,1,0]);
 // braço: a clavícula sobe e recua quando a mão vai alto ou para trás (mão atrás da orelha), e o ombro vai junto
 const haste=!P.hRb&&!P.hR&&!P.hLb&&!P.hL;
 const invTor=M4.inv(tor);
 const arm=(side,T,pole,cb)=>{const C=M4.p(tor,[side*.04,.2,0]);const S0=M4.p(tor,[side*.22,.22,0]);
  // Contorna a quina do peito no referencial do tórax. Um alvo atrás
  // do corpo deve passar pelo lado do próprio ombro.
  const Tl=M4.p(invTor,T),x=side*Tl[0],z=Tl[2],T0=T,solta=maoD?1:P.daHaste||0;
  if(maoD){}   // já resolvida com a haste
  else if(P.naHaste){if(Math.abs(Tl[0])<.23&&Tl[1]<.36&&z<.165){Tl[2]=.165;T=M4.p(tor,Tl)}}
  else if(x<.31&&z<.24&&Tl[1]<.52){
   const apoio=clampR(((P.fa||0)-1.1)/.3,0,1)*clampR((.25-T[1])/.09,0,1);
   const peso=(1-apoio)*clampR((.52-Tl[1])/.2,0,1);
   const canto=clampR((x-z+.23)/.5,0,1);
   const dx=(.31-x)/Math.max(.001,canto),dz=(.24-z)/Math.max(.001,1-canto);
   const d=dx*dz/Math.sqrt(dx*dx+dz*dz);
   Tl[0]+=side*d*canto*peso;
   Tl[2]+=d*(1-canto)*peso;
   T=M4.p(tor,Tl);
  }
  const limite=Math.min(.105,-Tl[1]*.55-.025)-Math.max(0,Tl[2]-.26)*2;
  if(!P.naHaste&&!maoD&&side*Tl[0]<limite){Tl[0]=side*limite;T=M4.p(tor,Tl)}
  // Mão que acabou de largar a haste: sai de onde estava e só aos poucos obedece às regras da mão livre.
  if(!maoD&&solta>0){T=add(sc(T,1-solta),sc(T0,solta));const q=M4.p(invTor,T);Tl[0]=q[0];Tl[1]=q[1];Tl[2]=q[2]}
  // Na transição para o chão, as mãos passam pelos lados do abdômen.
  if(P.noChao){
   const local=M4.p(invTor,T);
   const minimo=.235*clampR((.27-Math.abs(local[2]))/.14,0,1)*clampR((.4-local[1])/.18,0,1);
   if(side*local[0]<minimo){local[0]=side*minimo;T=M4.p(tor,local)}
  }
  if(P.piso!=null&&(side<0?P.hR||P.hRb:P.hL||P.hLb)&&T[1]<P.piso+.055)
   T=[T[0],P.piso+.055,T[2]];
  // mão que segura uma ferida: vai até a pele do osso atingido, já na pose deste quadro. Substitui os desvios acima,
  // porque aqui encostar no próprio corpo é o que se quer. No meio do caminho passa por fora, sem cruzar o corpo.
  const tq=P.toca&&P.toca.find(t=>t.lado===side&&M[t.b]);
  if(tq){const B=M[tq.b],n=M4.v(B,tq.n),u=tq.u;
   T=add(add(sc(T,1-u),sc(M4.p(B,tq.p),u)),sc(n,.035+.1*Math.sin(Math.PI*u)));
   if(P.piso!=null&&T[1]<P.piso+.04)T=[T[0],P.piso+.04,T[2]];
   const q=M4.p(invTor,T);Tl[0]=q[0];Tl[1]=q[1];Tl[2]=q[2]}
  const hi=clampR((dot(sub(T,S0),up)+.05)/.45,0,1),back=clampR(-dot(sub(T,S0),fw)/.35,0,1);
  const recuo=side===P.ladoOmbro?(P.reacaoOmbro||0):0;
  // Ao cruzar o peito, a escápula avança até 23° com a haste e 30° para amparar o outro braço.
  const avanco=Math.max(.4*solta,tq&&tq.b>=4&&tq.b<=7?.52*tq.u:0)*clampR((.04-side*Tl[0])/.22,0,1)*clampR(Tl[2]/.15,0,1);
  const el=.42*hi+Math.abs(recuo)*.35,rt=clampR(.35*back+recuo-avanco+side*(P.clavicula||0),-.60,.60);
  const cl=M4.mulA(tor,M4.TR(side*.04,.2+(P.ombrosResp||0),0,M4.mulA(M4.RY(side*rt),M4.RZ(side*el))));M[cb]=cl;
  // cotovelo: com a mão baixa aponta para baixo e para trás; com a mão acima do ombro abre para o lado e sobe (como no golpe de cima real)
  // o cotovelo nunca aponta para dentro do corpo (abdução/adução horizontal do ombro): componente para fora mínima
  // mão que cruza para o outro lado do corpo (mão da frente na haste sobre o ombro oposto): o cotovelo vai para a frente
  // e para baixo, o antebraço sobe em pé diante do peito — não atravessa o rosto na horizontal
  const cruza=clampR((.12-Tl[0]*side)/.22,0,1)*clampR((Tl[1]+.1)/.3,0,1);
  let pl=add(sc(pole,1-hi),sc([side*.85,.3,-.12],hi));pl=add(sc(pl,1-cruza),sc([side*.15,-.55,.8],cruza));if(pl[0]*side<.1)pl=[side*.1,pl[1],pl[2]];pl=nrm(pl);
  const S=M4.p(cl,[side*.18,.02,0]);
  if(P.piso!=null&&T[1]<S[1]&&len(sub(T,S))<ROM.elbowMin){
   // O limite de flexão não pode alongar a mão para dentro do solo.
   const dx=T[0]-S[0],dz=T[2]-S[2],dy=T[1]-S[1],r=Math.hypot(dx,dz);
   const d=Math.sqrt(Math.max(0,ROM.elbowMin**2-dy*dy));
   T=[S[0]+d*(r>.001?dx/r:side),T[1],S[2]+d*(r>.001?dz/r:0)];
  }
  // No chão o piso pode devolver a mão para dentro do tórax.
  // Corrige no plano horizontal para preservar a altura do apoio.
  if(P.noChao&&!(tq&&tq.u>.5)){
   const centro=M4.p(tor,[0,.13,0]),v=sub(T,centro);
   const raio=.214,livre=raio*raio-v[1]*v[1];
   if(livre>0&&v[0]*v[0]+v[2]*v[2]<livre){
    const fora=M4.v(tor,[side,0,0]);
    const x=v[0]+.06*fora[0],z=v[2]+.06*fora[2];
    const k=Math.sqrt(livre)/(Math.hypot(x,z)||1);
    T=[centro[0]+k*x,T[1],centro[2]+k*z];
   }
  }
  // Ao cair, a rotação do tronco pode pôr a mão sobre o quadril.
  // Contornar a bacia no plano do chão sem baixar a mão nem soltar a ferida.
  if(P.noChao&&!tq){
   const local=M4.p(M4.inv(pel),T);
   const margem=.235*clampR((.32-Math.abs(local[2]))/.12,0,1)*clampR((.42-local[1])/.2,0,1);
   if(margem>0&&local[0]*side<margem){
    // A subida também afasta da bacia: sem contá-la, quem caía de lado ficava com o braço esticado para o alto.
    const sobe=side*pel[1]>0?pel[1]**2:0;
    const k=(margem-local[0]*side)*side/Math.max(.25,pel[0]**2+pel[2]**2+sobe);
    T=[T[0]+k*pel[0],T[1]+Math.max(0,k*pel[1]),T[2]+k*pel[2]];
   }
  }
  // Desviar a mão do elmo antes de resolver o braço e alinhar a haste.
  const centroElmo=M4.p(head,[0,.13,0]),radial=sub(T,centroElmo);
  if(dot(radial,radial)<.14**2&&!tq&&!maoD){
   const livre=len(radial)>.001?radial:M4.v(tor,[side,0,.6]);
   T=add(centroElmo,sc(nrm(livre),.14));
   if(P.piso!=null)T[1]=Math.max(P.piso+.055,T[1]);
  }
  // Com o braço quase estendido, rodar só o cotovelo já não basta.
  // Desviar a linha ombro–punho ao elevar a arma perto da viseira.
  if(!tq&&!maoD){
   const delta=sub(T,S),l2=dot(delta,delta);
   if(l2>.24){
    const centro=sub(centroElmo,S);
    const u=clampR(dot(delta,centro)/l2,0,1);
    const v=sub(sc(delta,u),centro),r=len(v);
    if(r<.17&&u>.08){
     const peso=clampR((l2-.24)/.085,0,1);
     const sentido=nrm(add(v,sc(fw,.025)));
     T=add(T,sc(sentido,peso*Math.min(.14,(.17-r)/u)));
    }
   }
  }
  const axis=nrm(sub(T,S));
  // Oriente a dobra pelo lado externo quando a direção da mão coincide
  // com o polo. A projeção pura troca de sinal nessa singularidade.
  const frente=clampR((.24-side*Tl[0])/.19,0,1);
  const fora=M4.v(tor,[side,0,0]),base=M4.v(tor,add(pl,[side*.42,0,1.65*frente]));
  const lateral=ortho(fora,axis,fw),proj=sub(base,sc(axis,dot(base,axis)));
  const plW=nrm(add(proj,sc(lateral,Math.max(0,.32-dot(proj,lateral))*clampR(2*(1-Math.abs(dot(axis,fora))),0,1))));
  let [E,H]=ik2(S,T,plW,LA,LB,ROM.elbowMin);
  // Deitado sobre um lado, empurrar o punho para fora pode apontar
  // para o piso. Contornar o abdômen pela frente, respeitando o alcance.
  if(P.noChao&&!tq){
   for(const B of [abd,pel]){
    const local=M4.p(M4.inv(B),H),centro=B===pel?0:.11;
    const r2=(local[0]/.21)**2+((local[1]-centro)/.15)**2;
    if(r2>=1)continue;
    const limite=.19*Math.sqrt(1-r2);
    if(Math.abs(local[2])>=limite)continue;
    const z=local[2]<0?-limite:limite;
    const alvo=add(H,sc(B.slice(8,11),z-local[2]));
    alvo[1]=Math.max(alvo[1],P.piso==null?.05:P.piso+.055);
    [E,H]=ik2(S,alvo,plW,LA,LB,ROM.elbowMin);
   }
  }
  // De lado, a restrição do piso pode anular o desvio anterior.
  // Corrigir o ponto alcançado, na horizontal, antes de orientar o antebraço.
  if(P.noChao&&!tq&&!P.naHaste)for(const osso of [abd,pel]){
   const c=osso===pel?pel.slice(12,15):M4.p(abd,[0,.11,0]),v=sub(H,c),r2=.183**2-v[1]**2;
   if(r2>0&&dot(v,v)<.183**2){
    const x=v[0]+.025*side*osso[0],z=v[2]+.025*side*osso[2];
    const k=Math.sqrt(r2)/(Math.hypot(x,z)||1);
    [E,H]=ik2(S,[c[0]+x*k,H[1],c[2]+z*k],plW,LA,LB,ROM.elbowMin);
   }
  }
  // orientação das caixas do braço pelo plano do cotovelo (antes era pela frente do tórax: com o braço apontado
  // para a frente a referência sumia e a caixa girava de repente — o "braço enrolando")
  // antebraço: a mão segura a haste, então o giro do antebraço (pronação/supinação) segue a haste
  const y1=nrm(sub(S,E)),y2=nrm(sub(E,H)),z1=ortho(plW,y1,fw),z2=haste?ortho(D,y2,plW):ortho(plW,y2,fw);
  return[M4.B(crs(y1,z1),y1,z1,S),M4.B(crs(y2,z2),y2,z2,E)]};
 // mãos livres (largou a acha, rendido, arrastando): alvo no referencial do tórax
 // armas de uma mão: na mão (sw/dg = g,d,e no corpo) ou na bainha
 const um=(A,b,bain)=>{if(A){const Dd=nrm(A.d),Zz=ortho(A.e||[0,1,0],Dd,[0,0,1]);M[b]=M4.B(crs(Dd,Zz),Dd,Zz,A.g)}else M[b]=M4.mulA(pel,M4.TR(bain[0],bain[1],bain[2],M4.RX(Math.PI)))};
 // a arma vai com a mão direita: se o braço não chega ao ponto pedido, é a arma que fica na mão, nunca solta no ar
 const mD=al=>{[M[4],M[5]]=arm(-1,al,[-.35,-.85,-.25],15)},mE=al=>{[M[6],M[7]]=arm(1,al,P.es&&P.es.n?POLO_ESC:[.35,-.85,-.25],16)};
 mD(P.hRb||(P.hR?M4.p(tor,P.hR):maoD||add(G,sc(D,g2*tq))));
 let naMao=null;if(P.hRb&&(P.sw||P.dg||P.ml||P.lc))naMao=sub(M4.p(M[5],[0,-LB,0]),P.hRb);
 mE(P.hLb?(naMao&&P.naHaste?add(P.hLb,naMao):P.hLb):(P.hL?M4.p(tor,P.hL):maoE||add(G,sc(D,g2*(1-tq)))));
 // a esquerda não alcançou o cabo: a arma e a direita vêm até ela
 if(naMao&&P.naHaste){let falta=sub(M4.p(M[7],[0,-LB,0]),add(P.hLb,naMao));const lf=len(falta);if(lf>.015){if(lf>.15)falta=sc(falta,.15/lf);mD(add(add(P.hRb,naMao),falta));naMao=sub(M4.p(M[5],[0,-LB,0]),P.hRb);mE(add(P.hLb,naMao))}}
 // a direita que segura o braço esquerdo precisa dele já no lugar
 if(P.toca&&P.toca.some(t=>t.lado<0&&(t.b===6||t.b===7)))mD(P.hRb||(P.hR?M4.p(tor,P.hR):add(G,sc(D,g2*tq))));
 const vai=A=>A&&naMao?{g:add(A.g,naMao),d:A.d,e:A.e}:A;
 // a lâmina da espada é larga em X: o fio (e) vai no X do osso, não no Z
 const sw=vai(P.sw);um(sw&&{g:sw.g,d:sw.d,e:crs(sw.e||[0,1,0],sw.d)},19,[.24,.1,-.04]);um(vai(P.dg),20,[-.22,.07,.02]);um(vai(P.ml),21,[.05,-.3,-.2]);um(P.arco,22,[0,0,-.18]);um(vai(P.lc),23,[0,0,-.18]);
 M[24]=P.es?P.es.m||escudoNoBraco(M[7],P.es.n):M[7];
 if(P.ced)cedeOssos(M,P.ced,P);
 if(haste&&!P.semAcha)ajustarHaste(M,P);
 // arma que o homem não carrega: some do desenho (escala zero); a física continua sem ela
 const Z0=BAKE_Z0,esc=[];if(P.semAcha)esc[12]=1;if(!P.ml&&!P.temMalho)esc[21]=1;if(P.semEspada)esc[19]=1;if(P.semAdaga)esc[20]=1;if(!P.arco)esc[22]=1;if(!P.lc)esc[23]=1;if(!P.es)esc[24]=1;
 const mdl=M.map((m,b)=>esc[b]?Z0:m);   // matrizes no espaço do homem, prontas para a GPU (sem multiplicar pela pelve lá)
 if(!P.sw&&!esc[19])mdl[19]=M4.mulA(M[1],bainhaVisual[0]);
 if(!P.dg&&!esc[20])mdl[20]=M4.mulA(M[1],bainhaVisual[1]);
 // relativas à pelve: só calculadas se alguém pedir (o desenho usa mdl)
 let rel=null;
 return{naMao,get rel(){if(!rel){const pi=M4.inv(M[1]);rel=M.map((m,b)=>esc[b]?Z0:b===1?M[1]:M4.mulA(pi,m))}return rel},mdl,M,g2,head:M4.p(M[12],[0,1.4,.1]),mid:M4.p(M[12],[0,.75,0])};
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
 [23,3,0,1.09,0,.027,1.88,.027],[23,0,0,2.16,0,.044,.28,.014],[23,1,0,.08,0,.022,.16,.022],[23,1,0,2.02,0,.034,.07,.034],[24,2,0,0,0,.8,.8,.07],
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

