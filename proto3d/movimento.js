'use strict';
// Animação secundária. Os contatos e as caixas continuam usando as matrizes M.
function respostaLocal(m,p,t){
 const h=m.ultHit;
 if(!h||m.down||m.ajoelha||m.senta)return p;
 const idade=t-h.t;
 if(idade<=0||idade>=.48)return p;
 const u=idade/.48,onda=9*u*(1-u)**8*2.56;
 const a=onda*Math.min(1,Math.sqrt(Math.max(0,h.E||0)/100));
 if(a<.001)return p;
 const c=Math.cos(h.yaw),s=Math.sin(h.yaw),d=Math.hypot(h.dx,h.dz);
 const x=d?(c*h.dx-s*h.dz)/d:0,z=d?(s*h.dx+c*h.dz)/d:-1;
 const q={...p},lado=h.reg.endsWith('D')?-1:1;
 if(h.reg==='cabeca'){
  q.np+=.22*z*a;q.nk+=.18*x*a;q.tp+=.045*z*a;
 }else if(h.reg==='bD'||h.reg==='bE'){
  q.ladoOmbro=lado;q.reacaoOmbro=-.31*z*a;
  q.ty-=lado*z*.12*a;q.tr-=x*.11*a;
 }else if(h.reg==='pD'||h.reg==='pE'){
  q.py-=.048*a;q.px-=lado*.032*a;q.pz+=.024*z*a;
  q.tr+=lado*.065*a;
 }else{
  q.tp+=.17*z*a;q.tr-=.15*x*a;q.pz+=.023*z*a;
 }
 return q;
}

// Transporta o plano do cotovelo anterior para o novo eixo ombro–mão.
// Uma rotação em torno desse eixo preserva as duas medidas e o ponto da mão.
function estabilizaBraco(M,b,ant,dt){
 const A=M[b],B=M[b+1],S=A.slice(12,15),E=B.slice(12,15);
 const H=sub(E,sc(B.slice(4,7),LB)),axis=nrm(sub(H,S));
 const polo=ortho(sub(E,S),axis,A.slice(8,11));
 if(ant&&dt>=0&&dt<.16){
  const prev=ortho(ant.polo,axis,polo);
  const ang=Math.atan2(dot(axis,crs(prev,polo)),dot(prev,polo));
  const cor=clampR(ang,-9*dt,9*dt)-ang;
  if(Math.abs(cor)>.0001){
   const c=Math.cos(cor),s=Math.sin(cor);
   const giro=v=>add(add(sc(v,c),sc(crs(axis,v),s)),sc(axis,dot(axis,v)*(1-c)));
   for(const mat of [A,B])for(let j=0;j<12;j+=4){
    const v=giro(mat.slice(j,j+3));for(let k=0;k<3;k++)mat[j+k]=v[k];
   }
   const e=add(S,giro(sub(E,S)));for(let k=0;k<3;k++)B[12+k]=e[k];
  }
  // Limita a rotação axial do braço e do antebraço inclusive quando os eixos se alinham.
  for(const mat of [A,B]){
   const y=mat.slice(4,7),z=mat.slice(8,11),ref=ortho(mat===A?ant.za:ant.z,y,z);
   const roll=clampR(Math.atan2(dot(y,crs(ref,z)),dot(ref,z)),-7*dt,7*dt);
   const novo=add(sc(ref,Math.cos(roll)),sc(crs(y,ref),Math.sin(roll))),x=crs(y,novo);
   for(let k=0;k<3;k++){mat[k]=x[k];mat[8+k]=novo[k]}
  }
 }
 return {za:A.slice(8,11),polo:ortho(sub(B.slice(12,15),S),axis,polo),z:B.slice(8,11)};
}

function poseVisual(m,p,r,t){
 const q=respostaLocal(m,p,t),M=q===p?r.mdl:bake(q).mdl;
 const ant=m.visual,dt=ant?t-ant.t:0;
 // mdl compartilha as matrizes físicas até a primeira correção.
 if(q===p&&ant&&dt>=0&&dt<.16)for(let b=4;b<=7;b++)M[b]=M[b].slice();
 m.visual={t,d:estabilizaBraco(M,4,ant&&ant.d,dt),e:estabilizaBraco(M,6,ant&&ant.e,dt)};
 return M;
}
