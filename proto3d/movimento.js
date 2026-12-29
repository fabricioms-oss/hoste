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

// Esferas internas do corpo com margem para o raio do braço.
// O ponto mais próximo no segmento cobre também colisões entre as juntas.
function invasao(P,Q,C,r){
 const x=Q[0]-P[0],y=Q[1]-P[1],z=Q[2]-P[2];
 const a=C[0]-P[0],b=C[1]-P[1],c=C[2]-P[2];
 const t=clampR((a*x+b*y+c*z)/(x*x+y*y+z*z||1),0,1);
 const d2=(a-t*x)**2+(b-t*y)**2+(c-t*z)**2;
 return d2<r*r?(r-Math.sqrt(d2))**2:0;
}
function desvioCotovelos(S,E,H,axis,ang,limite,volumes,anterior,dt,junta){
 const base=clampR(ang,-limite,limite)-ang;
 function avaliar(e){
  let soma=0;
  for(const [c,r] of volumes)soma+=invasao(S,e,c,r)+invasao(e,H,c,r);
  // Penalizar mais a invasão profunda da couraça que um toque superficial.
  if(soma>.0001){
   const [peito,r]=volumes[1];
   soma+=8*(invasao(S,e,peito,r-.014)+invasao(e,H,peito,r-.014));
  }
  // A proximidade do corpo pesa mais que a preferência pelo polo anterior.
  soma*=4;
  if(anterior){
   const d=len(sub(e,anterior));
   soma+=.025*Math.max(0,d-3.6*dt)**2+.85*Math.max(0,d-4.6*dt)**2;
  }
  return soma;
 }
 if(!base&&avaliar(E)<1e-7)return 0;
 const meio=add(S,sc(axis,dot(sub(E,S),axis)));
 const u=sub(E,meio),v=crs(axis,u);
 let valor=9;
 function custo(a){
  const e=add(meio,add(sc(u,Math.cos(a)),sc(v,Math.sin(a))));
  let c=avaliar(e);
  // Sair de cima do corpo não vale torcer o ombro além do que ele gira: 30° a mais pesam como uns 3 cm de invasão.
  if(junta&&c<valor){const x=excessosBraco(girosBraco(junta[0],junta[1],nrm(sub(S,e)),nrm(sub(e,H)),junta[2]));c+=4e-6*(x.giro*x.giro+.5*x.pronacao*x.pronacao)}
  return c;
 }
 // Busca local limitada pela velocidade da dobra anterior.
 let melhor=base;valor=custo(base);
 if(valor<1e-7)return base;
 // Projeta a posição anterior no círculo alcançável do cotovelo.
 // Evita escolher o lado oposto quando o eixo do braço muda depressa.
 if(anterior){
  const alvo=sub(anterior,meio);
  const perto=Math.atan2(dot(alvo,v),dot(alvo,u));
  const delta=Math.atan2(Math.sin(ang+perto),Math.cos(ang+perto));
  const a=clampR(delta,-limite,limite)-ang;
  const custoAnterior=custo(a)+.00016*(1-Math.cos(a-base));
  if(custoAnterior<valor){valor=custoAnterior;melhor=a}
 }
 for(const passo of [.12,-.12,.27,-.27,.48,-.48,.72,-.72,1,-1]){
  const a=clampR(ang+passo,-limite,limite)-ang;
  if(a===base)continue;
  const penalidade=custo(a)+.00016*(1-Math.cos(a-base));
  if(penalidade<valor){valor=penalidade;melhor=a}
 }
 // Se a mão cruzou a linha do peito, procurar uma saída no círculo
 // do cotovelo. A haste fica presa às duas mãos durante a correção.
 if(valor>.00012&&dt>0&&anterior){
  for(const delta of [-1.2,-.9,-.65,.65,.9,1.2]){
   const a=clampR(delta,-34*dt,34*dt)-ang;
   const v=custo(a)+.00008*delta**2;
   if(v<valor){valor=v;melhor=a}
  }
 }
 // Se o próprio eixo ombro–mão mudou muito, limitar só a rotação
 // relativa pode arremessar o cotovelo. Compara a distância no espaço.
 if(anterior&&dt>0&&valor>.0001){
  const alvo=sub(anterior,meio);
  const perto=Math.atan2(dot(alvo,v),dot(alvo,u));
  const delta=Math.atan2(Math.sin(ang+perto),Math.cos(ang+perto));
  const a=clampR(delta,-34*dt,34*dt)-ang;
  const candidato=custo(a)+.00016*(1-Math.cos(a-base));
  if(candidato<valor){
   const e=add(meio,add(sc(u,Math.cos(a)),sc(v,Math.sin(a))));
   const [cabeca,raio]=volumes[0];
   if(!invasao(S,e,cabeca,raio)&&!invasao(e,H,cabeca,raio))return a;
  }
 }
 return melhor;
}

// ================= limites combinados do braço =================
// Ângulos da cadeia escápula–ombro–cotovelo–punho, em graus, cada um no referencial do segmento anterior.
// Direita é x negativo no corpo. O y de cada osso aponta da ponta para a raiz e o z do úmero, para a ponta do cotovelo.
//  elevacao, recuo   clavícula sobre o tórax. Recuo positivo leva o ombro para trás.
//  abertura, plano   úmero sobre o tórax. Abertura 0 = pendurado. Plano 0 = para o lado, 90 = à frente.
//  giro              úmero no próprio eixo, a partir do braço pendurado com o cotovelo para trás. Positivo = interno.
//  flexao, dobradica cotovelo. Dobradiça é quanto a dobra desenhada foge do único eixo que ele tem.
//  cabo              entre o antebraço (rumo à mão) e o cabo (rumo ao polegar). 90 = pegada de martelo.
//  pronacao          giro do antebraço que a direção do cabo exige. 0 = polegar na linha da dobra. Negativo = supinação.
//  frouxo            quanto a mão desenhada está girada em relação ao cabo.
const GRAU=180/Math.PI;
// Giro do úmero com o braço a 90°, amplitude passiva de McCully et al. 2005 (J Shoulder Elbow Surg), convertida para o
// zero acima (soma o plano). Linhas: plano, externo, interno. Com o braço pendurado: 72 externo (medido), 90 interno (estimado).
const GIRO_OMBRO=[[0,-118,90],[40,-77,115],[90,-30,139]];
// Antebraço 80/80 (AAOS). O punho ajuda quando o cabo passa inclinado na palma: 60° para cada lado, com o cabo de 35° a 115°.
const LIM_BRACO={elevacao:45,recuo:35,flexao:150,pronacao:80,punho:60,caboMin:35};
const anguloEm=(e,a,c)=>Math.atan2(dot(e,crs(a,c)),dot(a,c))*GRAU;
function limiteGiro(abertura,plano){
 const p=clampR(plano,0,90),k=p<40?0:1,A=GIRO_OMBRO[k],B=GIRO_OMBRO[k+1],u=(p-A[0])/(B[0]-A[0]),v=clampR(abertura/90,0,1);
 return[-72+(A[1]+(B[1]-A[1])*u+72)*v,90+(A[2]+(B[2]-A[2])*u-90)*v];
}
function limitePronacao(cabo){
 const c=Math.abs(Math.cos(cabo/GRAU)),s=Math.sqrt(Math.max(1e-9,1-c*c));
 const f=Math.min(LIM_BRACO.punho/GRAU,Math.acos(Math.min(1,c/Math.cos(LIM_BRACO.caboMin/GRAU))));
 return LIM_BRACO.pronacao+Math.asin(Math.min(1,c/s*Math.tan(f)))*GRAU;
}
const excede=(v,a,b)=>v<a?v-a:v>b?v-b:0;
// Giro do ombro e do antebraço que uma posição do cotovelo exige. y1, y2: eixos do braço e do antebraço; d: direção do cabo.
function girosBraco(tor,lado,y1,y2,d){
 const X=[tor[0],tor[1],tor[2]],Y=[tor[4],tor[5],tor[6]],Z=[tor[8],tor[9],tor[10]];
 const local=v=>[dot(X,v),dot(Y,v),dot(Z,v)],x1=nrm(crs(y1,y2)),z1=local(crs(x1,y1)),u=local(sc(y1,-1));
 // Caminho mais curto do braço pendurado até u; o que sobra em volta do próprio eixo é o giro.
 const v=[-u[2],0,u[0]],w=[0,0,-1],a=crs(v,w),k=1/Math.max(1e-6,1-u[1]),zero=add(add(w,a),sc(crs(v,a),k));
 const r={abertura:Math.acos(clampR(-u[1],-1,1))*GRAU,plano:Math.atan2(u[2],lado*u[0])*GRAU,giro:lado*anguloEm(u,zero,z1),pronacao:null,cabo:null};
 if(d){r.cabo=Math.acos(clampR(-dot(d,y2),-1,1))*GRAU;r.pronacao=-lado*anguloEm(y2,crs(y2,x1),d)}
 return r;
}
function excessosBraco(g){
 const[a,b]=limiteGiro(g.abertura,g.plano);
 let p=0;if(g.pronacao!==null){const l=limitePronacao(g.cabo);p=excede(g.pronacao,-l,l)}
 return{giro:excede(g.giro,a,b),pronacao:p};
}
// Menor giro do cotovelo em volta da linha ombro–mão que devolve ombro e antebraço aos limites. Se os dois puxam para lados
// opostos, fica no meio. A mão e os comprimentos não mudam.
function giroPermitido(tor,lado,S,E,H,axis,d){
 const meio=add(S,sc(axis,dot(sub(E,S),axis))),u=sub(E,meio),v=crs(axis,u);
 const mede=a=>{const e=add(meio,add(sc(u,Math.cos(a)),sc(v,Math.sin(a))));return excessosBraco(girosBraco(tor,lado,nrm(sub(S,e)),nrm(sub(e,H)),d))};
 let r=mede(0),custo=r.giro*r.giro+r.pronacao*r.pronacao,a=0;
 for(let i=0;i<3&&custo>.25;i++){
  const q=mede(a+.05),g=(q.giro-r.giro)/.05,p=(q.pronacao-r.pronacao)/.05,n=g*g+p*p;
  if(n<1)break;
  const b=clampR(a-clampR((g*r.giro+p*r.pronacao)/n,-.6,.6),-1.4,1.4),t=mede(b),c=t.giro*t.giro+t.pronacao*t.pronacao;
  if(c>=custo)break;
  a=b;r=t;custo=c;
 }
 return a;
}
// Reduz o desvio até ele não levar o braço mais para dentro do corpo do que já estava.
function desvioLivre(a,S,E,H,axis,volumes){
 if(!a||!volumes)return a;
 const meio=add(S,sc(axis,dot(sub(E,S),axis))),u=sub(E,meio),v=crs(axis,u);
 const toca=a=>{const e=add(meio,add(sc(u,Math.cos(a)),sc(v,Math.sin(a))));let s=0;for(const[c,r]of volumes)s+=invasao(S,e,c,r+.02)+invasao(e,H,c,r+.02);return s};
 const antes=toca(0)+6e-4;   // 6e-4 m²: ainda dentro da folga de 2 cm somada aos volumes, sem tocar o corpo
 for(const f of [1,.85,.7,.55,.4,.25])if(toca(a*f)<=antes)return a*f;
 return 0;
}
// Leitura completa das matrizes desenhadas, para o laboratório e os testes.
function angulosBraco(M,b,cabo){
 const lado=b===4?-1:1,T=M[13],y1=M[b].slice(4,7),z1=M[b].slice(8,11),y2=M[b+1].slice(4,7),z2=M[b+1].slice(8,11);
 const d=cabo?cabo.slice(4,7):null,c=M4.v(M4.inv(T),sc(M[b===4?15:16].slice(0,3),lado)),g=girosBraco(T,lado,y1,y2,d);
 const flexao=Math.acos(clampR(dot(y1,y2),-1,1))*GRAU,s=d&&sub(d,sc(y2,dot(d,y2)));
 return{elevacao:Math.asin(clampR(c[1],-1,1))*GRAU,recuo:Math.atan2(-c[2],lado*c[0])*GRAU,...g,flexao,
  // Com o braço quase reto o plano da dobra não existe; com o cabo na linha do antebraço, a mão gira livre.
  dobradica:flexao>12?Math.abs(anguloEm(y1,z1,sub(y2,sc(y1,dot(y1,y2))))):0,
  frouxo:s?(len(s)>.2?Math.abs(anguloEm(y2,s,z2)):0):null};
}

// Transporta o plano do cotovelo anterior para o novo eixo ombro–mão.
// Uma rotação em torno desse eixo preserva as duas medidas e o ponto da mão.
// Referência anatômica no espaço do tórax. Quando a mão baixa,
// a dobra volta gradualmente para baixo e para o lado do próprio braço.
function poloNatural(tor,b,S,H,axis,polo){
 const lado=b===4?-1:1;
 const cima=tor.slice(4,7),fora=sc(tor.slice(0,3),lado);
 const v=sub(H,S),baixo=clampR((.09-dot(v,cima))/.24,0,1);
 if(!baixo)return polo;
 const guia=sub(sc(fora,.39),cima);
 const proj=sub(guia,sc(axis,dot(guia,axis)));
 const peso=.78*baixo*clampR((len(proj)-.18)/.5,0,1);
 return peso?nrm(add(sc(polo,1-peso),sc(nrm(proj),peso))):polo;
}
// Leva z de onde estava (ref) para o novo valor em volta de y, no máximo max radianos.
function giroLimitado(ref,y,z,max){
 const r=ortho(ref,y,z),a=clampR(Math.atan2(dot(y,crs(r,z)),dot(r,z)),-max,max);
 return add(sc(r,Math.cos(a)),sc(crs(y,r),Math.sin(a)));
}
function estabilizaBraco(M,b,ant,dt,volumes,natural=false,cabo=null){
 const A=M[b],B=M[b+1],S=A.slice(12,15),E=B.slice(12,15);
 const H=sub(E,sc(B.slice(4,7),LB)),axis=nrm(sub(H,S));
 const polo=ortho(sub(E,S),axis,A.slice(8,11));
 const continuo=ant&&dt>=0&&dt<.16;
 // No chão o rumo do homem e o lado da queda trocam de papel de um quadro para o outro: a memória do braço vale no referencial do tórax.
 if(continuo&&!natural&&ant.T){const D=M4.mulA(M[13],M4.inv(ant.T));ant={...ant,e:M4.p(D,ant.e),polo:M4.v(D,ant.polo),za:M4.v(D,ant.za),z:M4.v(D,ant.z)}}
 let alvo=natural?poloNatural(M[13],b,S,H,axis,polo):polo,a=0;
 if(natural){
  const meio=add(S,sc(axis,dot(sub(E,S),axis))),ideal=add(meio,sc(alvo,len(sub(E,meio))));
  a=giroPermitido(M[13],b===4?-1:1,S,ideal,H,axis,cabo);
  // O desvio entra e sai aos poucos: a velocidade do cotovelo continua sendo a do movimento original.
  if(continuo)a=ant.a+clampR(a-ant.a,-6*dt,6*dt);
  a=desvioLivre(a,S,ideal,H,axis,volumes);
  if(a)alvo=add(sc(alvo,Math.cos(a)),sc(crs(axis,alvo),Math.sin(a)));
 }
 const prev=continuo?ortho(ant.polo,axis,alvo):alvo;
 const ang=Math.atan2(dot(axis,crs(prev,alvo)),dot(prev,alvo));
 const limite=continuo?9*dt:1;
 const ajuste=Math.atan2(dot(axis,crs(polo,alvo)),dot(polo,alvo));
 let ideal=E;
 if(alvo!==polo){
  const meio=add(S,sc(axis,dot(sub(E,S),axis)));
  ideal=add(meio,sc(alvo,len(sub(E,meio))));
 }
 const cor=ajuste+(volumes?desvioCotovelos(S,ideal,H,axis,ang,limite,volumes,continuo&&ant.e,dt,natural&&[M[13],b===4?-1:1,cabo]):clampR(ang,-limite,limite)-ang);
 if(Math.abs(cor)>.0001){
  const c=Math.cos(cor),s=Math.sin(cor);
  const giro=v=>add(add(sc(v,c),sc(crs(axis,v),s)),sc(axis,dot(axis,v)*(1-c)));
  for(const mat of [A,B])for(let j=0;j<12;j+=4){
   const v=giro(mat.slice(j,j+3));for(let k=0;k<3;k++)mat[j+k]=v[k];
  }
  const e=add(S,giro(sub(E,S)));for(let k=0;k<3;k++)B[12+k]=e[k];
 }
 // O cotovelo é uma dobradiça: o úmero desenhado gira junto com o plano da dobra.
 // Quase reto (menos de 12°) o plano some e vale o giro limitado de antes.
 const y1=A.slice(4,7),y2=B.slice(4,7),dobra=sub(y2,sc(y1,dot(y1,y2))),dobrado=natural&&len(dobra)>.2;
 if(dobrado){let z=nrm(dobra);if(continuo)z=giroLimitado(ant.za,y1,z,14*dt);const x=crs(y1,z);for(let k=0;k<3;k++){A[k]=x[k];A[8+k]=z[k]}}
 // A mão fecha no cabo: o antebraço gira com ele, já na posição final do cotovelo.
 if(cabo){const z=ortho(cabo,y2,B.slice(8,11)),x=crs(y2,z);for(let k=0;k<3;k++){B[k]=x[k];B[8+k]=z[k]}}
 if(continuo){
  // Limita a rotação axial do braço e do antebraço inclusive quando os eixos se alinham.
  // Com a mão no cabo vale a velocidade de um antebraço de verdade em golpe (cerca de 1150°/s). Quando o cabo se alinha
  // com o antebraço, a direção dele em volta do eixo deixa de contar e volta o limite menor.
  for(const mat of [A,B]){
   if(mat===A&&dobrado)continue;
   const y=mat.slice(4,7),max=mat===B&&cabo?7+5*clampR((len(crs(y,cabo))-.2)/.3,0,1):7;
   const novo=giroLimitado(mat===A?ant.za:ant.z,y,mat.slice(8,11),max*dt),x=crs(y,novo);
   for(let k=0;k<3;k++){mat[k]=x[k];mat[8+k]=novo[k]}
  }
 }
 return {e:B.slice(12,15),za:A.slice(8,11),polo:ortho(sub(B.slice(12,15),S),axis,polo),z:B.slice(8,11),a,T:natural?null:M[13]};
}

// O pescoço cede um pouco quando a mão não pode sair do caminho.
// A cabeça gira junto com a base cervical, preservando o encaixe.
function recuoCervical(M,ant,dt,toca){
 const C=M4.p(M[3],[0,.13,0]),N=M[14].slice(12,15);
 let fuga=[0,0,0];
 for(const b of [4,5,6,7]){
  if(toca&&toca.some(t=>(t.b===3||t.b===14)&&(t.lado<0?b<6:b>5)))continue;   // a mão na cabeça encosta: a cabeça não foge dela
  const A=M[b],d=sub(C,A.slice(12,15)),e=A.slice(4,7);
  const v=sub(d,sc(e,clampR(dot(d,e),b%2?-LB:-LA,0))),l=len(v);
  if(l<.18)fuga=add(fuga,sc(v,(.18-l)/Math.max(.001,l)));
 }
 let w=sc(crs(nrm(sub(C,N)),fuga),6);
 const limite=.20;
 if(len(w)>limite)w=sc(w,limite/len(w));
 if(ant&&dt>=0&&dt<.16){
  const dif=sub(w,ant),max=dt*3.6;
  if(len(dif)>max)w=add(ant,sc(dif,max/len(dif)));
 }
 const a=len(w);
 if(a<.0001)return w;
 const eixo=sc(w,1/a),s=Math.sin(a),c=Math.cos(a);
 const gira=v=>add(add(sc(v,c),sc(crs(eixo,v),s)),sc(eixo,dot(eixo,v)*(1-c)));
 for(const b of [14,3]){
  const mat=M[b].slice();M[b]=mat;
  for(let j=0;j<12;j+=4){
   const v=gira(mat.slice(j,j+3));
   for(let k=0;k<3;k++)mat[j+k]=v[k];
  }
  const pos=add(N,gira(sub(mat.slice(12,15),N)));
  for(let k=0;k<3;k++)mat[12+k]=pos[k];
 }
 return w;
}

// O braço ferido pode ter mudado de lugar na autocolisão: a mão que o segura vai junto.
function seguraBraco(M,t){
 const b=t.lado<0?4:6,A=M[b],B=M[b+1],S=A.slice(12,15),E=B.slice(12,15);
 const H=sub(E,sc(B.slice(4,7),LB));
 const alvo=add(M4.p(M[t.b],t.p),sc(M4.v(M[t.b],t.n),.035));
 const T=add(H,sc(sub(alvo,H),2*t.u-1));
 if(len(sub(T,H))<.002)return;
 const [E2,H2]=ik2(S,T,sub(E,S),LA,LB,ROM.elbowMin);
 const y=nrm(sub(S,E2)),w=nrm(sub(E2,H2));
 const z=ortho(A.slice(8,11),y,A.slice(0,3)),v=ortho(B.slice(8,11),w,B.slice(0,3));
 M[b]=M4.B(crs(y,z),y,z,S);M[b+1]=M4.B(crs(w,v),w,v,E2);
}
// Corpo físico: a mão e a arma ficam onde a física as pôs; o cotovelo roda em volta da linha ombro–mão até ombro e antebraço
// caberem nos limites, e as dobradiças valem no desenho. Continua de quadro a quadro (m.cotFis).
function acertaFisico(m,M,dt=1/30){
 const deitado=!!m.down,c=deitado?[0,0]:cabosDaMao(m.sa),g=m.cotFis||(m.cotFis=[0,0]);
 if(!deitado){
  const volumes=[[M4.p(M[3],[0,.13,0]),.176],[M4.p(M[13],[0,.13,0]),.178],[M4.p(M[2],[0,.11,0]),.16],[M[1].slice(12,15),.184]];
  for(const [i,b] of [[0,4],[1,6]]){
   if(b===6&&m.esc)continue;   // o escudo está preso ao antebraço
   const S=M[b].slice(12,15),E=M[b+1].slice(12,15),H=M4.p(M[b+1],[0,-LB,0]),axis=nrm(sub(H,S)),cabo=eixoCabo(M,c[i]);
   let a=giroPermitido(M[13],b===4?-1:1,S,E,H,axis,cabo);
   a=desvioLivre(g[i]+clampR(a-g[i],-7*dt,7*dt),S,E,H,axis,volumes);g[i]=a;
   if(Math.abs(a)<.01)continue;
   const gira=v=>add(add(sc(v,Math.cos(a)),sc(crs(axis,v),Math.sin(a))),sc(axis,dot(axis,v)*(1-Math.cos(a)))),e=add(S,gira(sub(E,S)));
   for(const k of [b,b+1]){const A=M[k],n=[0,4,8].map(j=>gira(A.slice(j,j+3)));M[k]=M4.B(n[0],n[1],n[2],k===b?S:e)}
  }
 }else g[0]=g[1]=0;
 dobraBraco(M,4,eixoCabo(M,c[0]));dobraBraco(M,6,eixoCabo(M,c[1]));
 // Braço quase esticado, ou cabo na linha do antebraço: o plano deixa de existir e o giro do segmento físico é solto. Fica o de antes.
 const z=m.zFis||(m.zFis=[]),dy=wrap((m.yaw||0)-(m.zFisY??m.yaw??0)),R=M4.RY(-dy);m.zFisY=m.yaw||0;
 for(const b of [4,5,6,7])if(!(m.esc&&b>5)){
  const A=M[b],y=A.slice(4,7);let n=A.slice(8,11);
  if(z[b]&&simT-m.zFisT<.1){n=giroLimitado(M4.v(R,z[b]),y,n,22*dt);M[b]=M4.B(crs(y,n),y,n,A.slice(12,15))}
  z[b]=n}
 m.zFisT=simT;
 for(const [k,p] of [[9,17],[11,18]])if(M[p])M[p]=pePreso(M[k],M[p],deitado?-ROM.ankleUp:ROM.ankleCarga);
 return M;
}
function poseVisual(m,p,r,t){
 const q=respostaLocal(m,p,t),M=q===p?r.mdl:bake(q).mdl;
 const ant=m.visual,dt=ant?t-ant.t:0;
 // mdl compartilha as matrizes físicas até a primeira correção.
 if(q===p)for(let b=4;b<=7;b++)M[b]=M[b].slice();
 const volumes=[[M4.p(M[3],[0,.13,0]),.196],[M4.p(M[13],[0,.13,0]),.198],
  [M4.p(M[2],[0,.11,0]),m.down?.196:.16],[M[1].slice(12,15),.184]];
 const cabo=!m.down&&seguraHaste(q)?M[12].slice(4,7):null;
 // armas de uma mão: a mão fecha no cabo do mesmo jeito
 const mao=!m.down&&!cabo&&q.hRb&&!q.toca?cabosDaMao(m.sa):[0,0];
 const cD=cabo||eixoCabo(M,mao[0]),cE=cabo||eixoCabo(M,mao[1]);
 m.visual={t,d:estabilizaBraco(M,4,ant&&ant.d,dt,volumes,!m.down,cD),e:estabilizaBraco(M,6,ant&&ant.e,dt,volumes,!m.down,cE)};
 if(q.toca)for(const t of q.toca)if(t.u>.5&&t.b>3&&t.b<8){
  seguraBraco(M,t);
  // O novo alvo da mão também precisa respeitar o plano de flexão.
  const b=t.lado<0?4:6,k=b===4?'d':'e';
  m.visual[k]=estabilizaBraco(M,b,ant&&ant[k],dt,volumes,!m.down,null);
 }
 ajustarHaste(M,q);
 m.visual.cervical=recuoCervical(M,ant&&ant.cervical,dt,q.toca);
 return M;
}

// Expressão corporal contínua. Só lê a simulação e não consome seus sorteios.
function estadoCorporal(m,dt){
 const s=m.animo||(m.animo={medo:0,raiva:0,alerta:0,olhar:0,tempo:0});
 const treino=m.experiencia??.5,disc=m.disc??.5;
 const controle=.55*treino+.45*disc;
 const ativo=!m.posBatalha&&!m.down;
 const o=ativo&&m.tgt&&!m.tgt.down?m.tgt:null;
 const perto=o?clampR((4.5-Math.hypot(o.x-m.x,o.z-m.z))/2.8,0,1):0;
 const medo=ativo?Math.max(m.fear||0,m.flee?.88:0,m.congela>0?.95:0):0;
 const pressao=Math.min(1,m.press||0);
 const irritacao=ativo&&!m.flee?Math.max(m.encurr?1:0,
  (m.flash>0?.85:0)+perto*(.18+.38*(m.wounds||0))+.36*pressao+.95*(m.irado||0)):0;   // irado: viu um amigo ser ferido ou cair
 const raiva=clampR(irritacao*(m.agr??1)*(1-.34*controle),0,1);
 const alerta=ativo?clampR((m.papel==='cauteloso'?.3:.04)+.35*medo+
  .28*pressao+.36*perto+.16*(1-treino),0,1):0;
 // Um susto chega antes de a pessoa conseguir se recompor.
 const segue=(a,b,subir,baixar)=>a+(b-a)*(1-Math.exp(-dt/(b>a?subir:baixar)));
 s.medo=segue(s.medo,medo,.19,1.8);
 s.raiva=segue(s.raiva,raiva,.24,2.6);
 s.alerta=segue(s.alerta,alerta,.4,1.4);
 s.controle=controle;
 s.furia=clampR((s.raiva-.52)/.38,0,1);
 s.tempo+=dt;
 // Olhares breves com pausas. Cada pessoa tem fase e intervalo próprios.
 const id=m.idx||0;
 const fase=s.tempo*(1.1+.35*(m.temp||1))+id*2.4;
 const olhar=Math.sin(fase)*Math.max(0,Math.cos(fase*1.63+id))**3;
 s.olhar=segue(s.olhar,olhar*s.alerta*(1-.8*perto)*(1-.45*disc),.13,.13);
 return s;
}
function expressaoCorporal(m,q,r){
 const s=m.animo;
 if(!s||m.recupera||m.stun>0||m.resgata||m.mata)return;
 const medo=s.medo*(1-.4*s.controle);
 const impulso=(s.raiva+.45*s.furia)*(1-.65*medo)*(1-.55*r.esforco);
 const tensao=medo+.32*s.alerta;
 const passo=m.ciclo?.carga||0;
 // O peso assenta nos joelhos. Preserva os alvos dos pés e das mãos.
 q.py-=.038*tensao+.013*impulso;
 const inclina=.084*impulso+.036*medo;
 q.tp+=inclina;
 q.np+=.088*medo-.63*inclina;
 q.nk+=.42*s.olhar*(m.flee?0:1)+.8*(m.viraCab||0);   // na fuga: olhada rápida por cima do ombro (olhaTras em caixa.js)
 q.ombrosResp+=.023*tensao+.009*impulso;
 q.clavicula+=.04*impulso*passo;
 q.tr+=.036*(1-s.controle)*passo*(.45+tensao);
 q.ty+=.065*s.olhar+.25*(m.viraCab||0);
}

// A fase acompanha o relógio da batalha inclusive fora da câmera.
// Ganhos visuais de esforço, sem alterar contatos ou decisões.
// Esforço dos braços desde o último passo, de 0 a 1: torque aplicado na arma sobre o máximo (somado nos subpassos).
// No corpo físico a arma é dele: estima pela rapidez com que ela gira.
function esforcoArma(m,dt){
 if(m.fis&&m.fisM){
  const o=m.sa?{espada:19,adaga:20,malho:21,lanca:23}[m.sa.tipo]:12,A=m.fisM[o],e=A&&nrm(A.slice(4,7)),v=m.eixoArma;
  m.eixoArma=e||null;m.esfArma=0;
  return e&&v?Math.min(1,Math.acos(clampR(dot(e,v),-1,1))/dt*.05):0;
 }
 const u=(m.esfArma||0)/dt;m.esfArma=0;m.eixoArma=null;
 return Math.min(1,u);
}
function respirar(m,dt){
 if(m.chao==='morto'||m.chao==='ko')return;
 const animo=estadoCorporal(m,dt);
 const r=m.respiracao||(m.respiracao={fase:((m.idx||0)*2.4)%6.283185,esforco:0});
 // A reação percorre a fileira com atraso e desaparece quando abre espaço.
 const repouso=!m.down&&!m.larga&&!m.sa&&!m.arq&&!m.resgata&&!m.mata&&
  (m.posBatalha||m.calmo&&m.st==='marcha');
 r.repouso=(r.repouso||0)+((repouso?1:0)-(r.repouso||0))*(1-Math.exp(-dt*(repouso?4:12)));
 const frente=m.frente;
 let alvoFila=0;
 if(frente&&!frente.down&&!m.down&&!m.flee&&!m.larga&&(m.st==='guarda'||m.st==='marcha')){
  const d=Math.hypot(m.x-frente.x,m.z-frente.z);
  const ativo=frente.st==='preparo'||frente.st==='golpe'||frente.st==='volta';
  alvoFila=clampR((1.55-d)/.65,0,1)*Math.max(ativo?1:0,(frente.respiracao?.fila||0)*.68);
 }
 r.fila=(r.fila||0)+(alvoFila-(r.fila||0))*(1-Math.exp(-dt*5));
 const falta=clampR(1-m.stam,0,1);
 const ritmo=Math.min(1,Math.hypot(m.vx,m.vz)/3);
 // Dois grupos independentes. A taxa de recuperação é menor que a de esforço.
 const f=m.fadiga||(m.fadiga={pernas:0,bracos:0});
 const arrasta=m.down&&m.chao==='arrasta',levanta=m.down&&m.chao==='levanta';
 const cargaP=m.down?(levanta?.85:arrasta?.25:0):Math.min(1,ritmo+.35*(m.tropeco>0));
 const cargaB=m.down?(arrasta?.9:levanta?.65:0):m.resgata?.95:Math.min(1,esforcoArma(m,dt)+.08*ritmo);
 const taxa=1+.6*falta;
 function acumular(valor,carga){
  const subir=carga*taxa/24,descer=(1-carga)/36,k=subir+descer;
  return valor+(subir/k-valor)*(1-Math.exp(-dt*k));
 }
 f.pernas=acumular(f.pernas,cargaP);
 f.bracos=acumular(f.bracos,cargaB);
 const alvo=Math.min(1,falta+.32*ritmo+.15*Math.max(f.pernas,f.bracos));
 r.esforco+=(alvo-r.esforco)*(1-Math.exp(-dt/(alvo>r.esforco?.8:3)));
 r.fase=(r.fase+dt*2*Math.PI*(.24+.44*r.esforco+.15*animo.medo+.1*animo.raiva))%(2*Math.PI);
}
function poseRespirada(m,p){
 // No modo padrão, desloca só os alvos visuais, sem alterar a trajetória física.
 if(!P.apoios&&m.pes&&!m.down&&p.fR&&p.fL){
  const [a,b]=m.pes;
  const base=m.hPe||0;
  if(a.solo||b.solo||base)p={...p,fR:[p.fR[0],p.fR[1]+(a.solo||0)-base,p.fR[2]],
    fL:[p.fL[0],p.fL[1]+(b.solo||0)-base,p.fL[2]]};
 }
 const r=m.respiracao;
 if(!r||m.down||m.ajoelha||m.senta||m.tropeco>0||m.trans&&m.trans.t<m.trans.dur)return p;
 const e=r.esforco,onda=Math.sin(r.fase);
 const pernas=m.fadiga?.pernas||0,bracos=m.fadiga?.bracos||0;
 const curva=.045*pernas+.12*e*e-(.009+.035*e)*onda;
 const q={...p,tp:p.tp+curva,np:p.np-.64*curva};
 // Flexão e tremor discretos, com fase individual e sem sorteios da simulação.
 q.py-=.025*pernas*pernas;
 q.clavicula+=.014*bracos*bracos*Math.sin(9*r.fase);
 q.ombrosResp=-.022*bracos+(.002+.009*e)*onda-.012*e*e;
 expressaoCorporal(m,q,r);
 if(r.fila>.001&&p.gb&&!m.larga&&!m.sa&&!m.arq&&!m.resgata&&!p.hRb&&!p.hLb){
  const lado=(m.col||0)%2?1:-1,apoio=r.fila*(.9+.1*onda);
  q.py-=.035*apoio;
  q.tr+=lado*.085*apoio;
  q.nk+=lado*.16*apoio;
  q.ombrosResp+=.035*apoio;
  q.gb=add(p.gb,[lado*.055*apoio,.22*apoio,0]);
 }
 // A postura de repouso acompanha o tórax, inclusive quando o corpo vira.
 if(r.repouso>.001&&q.gb&&q.db&&!m.larga&&!m.sa&&!q.hRb&&!q.hLb&&!q.hR&&!q.hL){
  const {tor}=colunaPose(q),u=r.repouso;
  const mistura=(a,b)=>add(sc(a,1-u),sc(b,u));
  q.gb=mistura(q.gb,M4.p(tor,[-.15,-.12,.27]));
  q.db=nrm(mistura(q.db,M4.v(tor,nrm([.58,.77,.29]))));
  q.eb=mistura(q.eb||[0,0,1],M4.v(tor,[0,0,1]));
  q.gap=(q.gap||GRIP2)*(1-u)+.43*u;
  q.troca=(q.troca||0)*(1-u);
 }
 return q;
}
