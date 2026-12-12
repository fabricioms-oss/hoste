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
// ossos: 0 raiz 1 pelve 2 tronco 3 cabeça 4 braçoD 5 antebraçoD 6 braçoE 7 antebraçoE 8 coxaD 9 canelaD 10 coxaE 11 canelaE 12 acha
const NB=13, LA=0.29, LB=0.29, GRIP2=0.55;
const BASE={mao:0,rp:0,ry:0,py:0,pyaw:0,pp:0,ty:0,tp:0,tr:0,hp:0,rs:0,rk:.1,ls:0,lk:.1,g:[-.1,.02,.28],d:nrm([.05,.75,.65]),e:[0,0,1]};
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
function bake(P){
 const root=M4.mul(M4.T(0,P.ry,0),M4.RX(P.rp));
 const pel=M4.mul(root,M4.mul(M4.T(0,.95+P.py,0),M4.mul(M4.RY(P.pyaw),M4.RX(P.pp))));
 const tor=M4.mul(pel,M4.mul(M4.T(0,.05,0),M4.mul(M4.RY(P.ty),M4.mul(M4.RX(P.tp),M4.RZ(P.tr)))));
 const head=M4.mul(tor,M4.mul(M4.T(0,.52,0),M4.RX(P.hp)));
 const M=new Array(NB);M[0]=M4.id();M[1]=pel;M[2]=tor;M[3]=head;
 const leg=(sx,s,k)=>{const th=M4.mul(pel,M4.mul(M4.T(sx,-.02,0),M4.RX(-s)));return[th,M4.mul(th,M4.mul(M4.T(0,-.45,0),M4.RX(k)))]};
 [M[8],M[9]]=leg(-.1,P.rs,P.rk);[M[10],M[11]]=leg(.1,P.ls,P.lk);
 const G=M4.p(tor,P.g),D=nrm(M4.v(tor,P.d)),Z=ortho(M4.v(tor,P.e),D,M4.v(tor,[0,0,1]));
 M[12]=M4.B(crs(D,Z),D,Z,sub(G,sc(D,P.mao||0)));
 const fw=M4.v(tor,[0,0,1]);
 const arm=(sh,T,pole)=>{const S=M4.p(tor,sh),[E,H]=ik(S,T,M4.v(tor,pole));
  const y1=nrm(sub(S,E)),z1=ortho(fw,y1,[0,1,0]),y2=nrm(sub(E,H)),z2=ortho(fw,y2,[0,1,0]);
  return[M4.B(crs(y1,z1),y1,z1,S),M4.B(crs(y2,z2),y2,z2,E)]};
 [M[4],M[5]]=arm([-.22,.42,0],G,[-.35,-.85,-.25]);[M[6],M[7]]=arm([.22,.42,0],add(G,sc(D,GRIP2)),[.35,-.85,-.25]);
 const pi=M4.inv(pel),rel=M.map((m,b)=>b===1?pel:M4.mul(pi,m));
 return{rel,M,head:M4.p(M[12],[0,1.4,.1]),mid:M4.p(M[12],[0,.75,0])};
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
const ESS=[[2,2,0,.25,0,.40,.48,.24],[1,2,0,0,0,.36,.2,.22],[3,0,0,.13,0,.21,.25,.23],[4,0,0,-.145,0,.11,.3,.11],[6,0,0,-.145,0,.11,.3,.11],
 [5,0,0,-.13,0,.1,.26,.1],[7,0,0,-.13,0,.1,.26,.1],[8,0,0,-.22,0,.15,.46,.16],[10,0,0,-.22,0,.15,.46,.16],[9,0,0,-.21,0,.12,.44,.13],[11,0,0,-.21,0,.12,.44,.13],
 [12,3,0,.6,0,.045,1.84,.045],[12,0,0,1.38,.09,.025,.28,.17]];
const DET=[[2,2,-.23,.45,0,.16,.13,.22],[2,2,.23,.45,0,.16,.13,.22],[3,4,0,.14,.116,.15,.035,.01],[3,5,0,.28,-.02,.04,.07,.18],
 [5,1,0,-.28,0,.11,.08,.11],[7,1,0,-.28,0,.11,.08,.11],[9,1,0,-.455,.05,.11,.06,.25],[11,1,0,-.455,.05,.11,.06,.25],
 [12,1,0,1.38,-.06,.05,.06,.08],[12,0,0,1.6,0,.03,.2,.03],[12,1,0,-.36,0,.03,.08,.03],[2,5,0,.25,.121,.12,.4,.006],[1,5,0,-.02,.111,.12,.16,.006]];
const FACES=[[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]];
const vtx=[],idx=[];
for(const bx of ESS.concat(DET)){const[b,m,cx,cy,cz,sx,sy,sz]=bx,h=[sx/2,sy/2,sz/2];
 for(const[n,u,v]of FACES){const base=vtx.length/8;
  for(const[a,c]of[[-1,-1],[1,-1],[1,1],[-1,1]]){for(let i=0;i<3;i++)vtx.push([cx,cy,cz][i]+(n[i]+u[i]*a+v[i]*c)*h[i]);vtx.push(n[0],n[1],n[2],b,m)}
  idx.push(base,base+1,base+2,base,base+2,base+3)}}
const IDX_LOD=ESS.length*36,IDX_ALL=idx.length;

