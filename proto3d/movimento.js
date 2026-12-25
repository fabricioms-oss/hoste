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
function desvioCotovelos(S,E,H,axis,ang,limite,volumes,anterior,dt){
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
 function custo(a){
  const e=add(meio,add(sc(u,Math.cos(a)),sc(v,Math.sin(a))));
  return avaliar(e);
 }
 // Busca local limitada pela velocidade da dobra anterior.
 let melhor=base,valor=custo(base);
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
function estabilizaBraco(M,b,ant,dt,volumes,natural=false){
 const A=M[b],B=M[b+1],S=A.slice(12,15),E=B.slice(12,15);
 const H=sub(E,sc(B.slice(4,7),LB)),axis=nrm(sub(H,S));
 const polo=ortho(sub(E,S),axis,A.slice(8,11));
 const continuo=ant&&dt>=0&&dt<.16;
 const alvo=natural?poloNatural(M[13],b,S,H,axis,polo):polo;
 const prev=continuo?ortho(ant.polo,axis,alvo):alvo;
 const ang=Math.atan2(dot(axis,crs(prev,alvo)),dot(prev,alvo));
 const limite=continuo?9*dt:1;
 const ajuste=Math.atan2(dot(axis,crs(polo,alvo)),dot(polo,alvo));
 let ideal=E;
 if(alvo!==polo){
  const meio=add(S,sc(axis,dot(sub(E,S),axis)));
  ideal=add(meio,sc(alvo,len(sub(E,meio))));
 }
 const cor=ajuste+(volumes?desvioCotovelos(S,ideal,H,axis,ang,limite,volumes,continuo&&ant.e,dt):clampR(ang,-limite,limite)-ang);
 if(Math.abs(cor)>.0001){
  const c=Math.cos(cor),s=Math.sin(cor);
  const giro=v=>add(add(sc(v,c),sc(crs(axis,v),s)),sc(axis,dot(axis,v)*(1-c)));
  for(const mat of [A,B])for(let j=0;j<12;j+=4){
   const v=giro(mat.slice(j,j+3));for(let k=0;k<3;k++)mat[j+k]=v[k];
  }
  const e=add(S,giro(sub(E,S)));for(let k=0;k<3;k++)B[12+k]=e[k];
 }
 if(continuo){
  // Limita a rotação axial do braço e do antebraço inclusive quando os eixos se alinham.
  for(const mat of [A,B]){
   const y=mat.slice(4,7),z=mat.slice(8,11),ref=ortho(mat===A?ant.za:ant.z,y,z);
   const roll=clampR(Math.atan2(dot(y,crs(ref,z)),dot(ref,z)),-7*dt,7*dt);
   const novo=add(sc(ref,Math.cos(roll)),sc(crs(y,ref),Math.sin(roll))),x=crs(y,novo);
   for(let k=0;k<3;k++){mat[k]=x[k];mat[8+k]=novo[k]}
  }
 }
 return {e:B.slice(12,15),za:A.slice(8,11),polo:ortho(sub(B.slice(12,15),S),axis,polo),z:B.slice(8,11)};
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
function poseVisual(m,p,r,t){
 const q=respostaLocal(m,p,t),M=q===p?r.mdl:bake(q).mdl;
 const ant=m.visual,dt=ant?t-ant.t:0;
 // mdl compartilha as matrizes físicas até a primeira correção.
 if(q===p)for(let b=4;b<=7;b++)M[b]=M[b].slice();
 const volumes=[[M4.p(M[3],[0,.13,0]),.196],[M4.p(M[13],[0,.13,0]),.198],
  [M4.p(M[2],[0,.11,0]),.16],[M[1].slice(12,15),.184]];
 m.visual={t,d:estabilizaBraco(M,4,ant&&ant.d,dt,volumes,!m.down),e:estabilizaBraco(M,6,ant&&ant.e,dt,volumes,!m.down)};
 if(q.toca)for(const t of q.toca)if(t.u>.5&&t.b>3&&t.b<8)seguraBraco(M,t);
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
  (m.flash>0?.85:0)+perto*(.18+.38*(m.wounds||0))+.36*pressao):0;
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
 const cargaB=m.down?(arrasta?.9:levanta?.65:0):m.resgata?.95:Math.min(1,Math.abs(m.waz||0)*.12+Math.abs(m.wel||0)*.1+.08*ritmo);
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
