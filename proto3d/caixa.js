'use strict';
// Caixa de areia: física primeiro. Nada de animação pronta para o golpe.
// A acha é um corpo rígido girando em volta das mãos (az = lado, el = altura) e deslizando nelas (ext = estocada).
// Antes de golpear, o soldado TESTA vários arcos em volta do corpo (como um pathfinding da arma) e escolhe
// o que tem caminho livre e mais distância para acelerar. Depois os braços só aplicam torque limitado.
// O impacto sai da física: energia no contato (½·I·ω² + ½·m·v²) contra a parte do corpo e a armadura.

const P={pressao:.25,porFileira:12,fileiras:3,espaco:.9,forca:300,massa:2.5,coragem:.5,folego:1,tempo:1,arm:['placa','malha'],arcos:true};
const BODY_R=.33,M_BODY=90,M_HASTE=1.5;
const GUARDA=.6,OMBRO=1.3,PIV=[-.1,1.2,.2];
// fração da energia que vira ferimento, por armadura e tipo de pancada; 'conc' = choque que atravessa (atordoa)
const ARM={placa:{corte:.08,impacto:.35,furo:.18,conc:.6},malha:{corte:.3,impacto:.6,furo:.45,conc:.8},
 gambeson:{corte:.5,impacto:.5,furo:.6,conc:.6},nenhuma:{corte:1,impacto:.9,furo:1,conc:1}};
const PARTE={cabeca:1.4,tronco:1,pernas:.6};
let men=[],stats,simT=0,eventos=[],sel=null;
// Acha em volta da mão de trás: cabeça a 1,4 m do ponto zero da haste e haste de 1,8 m com centro a 0,8 m.
// mao = quanto as mãos subiram pela haste (meia-haste). Encurtar a pegada diminui a inércia e o peso que puxa a ponta.
const R_CABECA=1.4,C_HASTE=.8,L_HASTE=1.8;
const inercia=(mao=0)=>P.massa*(R_CABECA-mao)**2+M_HASTE*(L_HASTE*L_HASTE/12+(C_HASTE-mao)**2);   // kg·m²
const centroAcha=(mao=0)=>(P.massa*R_CABECA+M_HASTE*C_HASTE)/(P.massa+M_HASTE)-mao;             // m, das mãos ao centro de massa
// massas dos segmentos (frações de Dempster/Winter, Winter 2009), homem de 75 kg + 25 kg de armadura distribuída
const SEG={cabeca:.081,tronco:.497,braco:.028,antebraco:.016,mao:.006,coxa:.1,perna:.0465,pe:.0145},M_TOT=100;
// inércia dos dois braços em torno do ombro (braço a 0,145 m, antebraço a 0,43 m, mão a 0,6 m) + parte do tronco que gira junto
const I_BRACOS=2*M_TOT*(SEG.braco*.145**2+SEG.antebraco*.43**2+SEG.mao*.6**2)+.9,W_MAX=20;                              // braços também têm massa; músculo perde força com a velocidade
// humor do momento → ritmo e amplitude. Medo: curto, apressado, tremido. Confiança: cheio. Cansaço: lento e menor. Fúria: rápido e largo.
function humor(m){const f=m.fear,fat=1-m.stam,cor=Math.max(0,Math.min(1,P.coragem+m.cdev)),fu=m.encurr?1:0;
 return{amp:(.55+.45*(1-f))*(1-.3*fat)*(.85+.3*cor)*(fu?1.2:1),
  forca:m.temp*(1-.25*f)*(fu?1.3:1),
  kp:m.temp*(1+1.2*f)*(fu?1.4:1),kd:Math.max(.35,1-.55*f-.3*fu),
  vel:m.temp*(1-.35*fat)*(1-.3*f)*(1-.25*(m.sofre||0))*(fu?1.15:1),
  giro:(3+3*f+2*fu)*(1-.4*fat)*m.temp}}
// Alavanca das mãos: a força é um par, cresce com a distância entre elas. 1 na pegada de golpe (0,3 m).
const alavanca=gap=>.75+.25*(gap??.3)/.3;
// Cansaço local dos braços, além do fôlego geral.
const forcaCansada=m=>1-.32*(m.fadiga?.bracos||0);
const gTorq=(mao=0)=>(P.massa+M_HASTE)*centroAcha(mao)*9.8/inercia(mao);  // aceleração angular da gravidade (rad/s²)
const _=undefined;
function novo(team,x,z,yaw,rank){return{team,x,z,vx:0,vz:0,yaw,rank,az:0,el:OMBRO,ext:0,waz:0,wel:0,vext:0,tAz:0,tEl:OMBRO,tExt:0,
 st:'marcha',t:0,plan:null,mao:0,g:[-.18,1.1,.2],vg:[0,0,0],tMao:0,face:'lamina',urg:0,hip:0,vh:0,torc:0,vt:0,lean:0,vl:0,peso:0,vp:0,passo:0,vs:0,joelho:.12,vj:0,equil:1,cadeia:1,pernas:1,tronco:1,tropeco:0,temp:.85+Math.random()*.3,yv:0,congela:0,trem:[0,0],aperto:0,cdev:(Math.random()-.5)*.5,duel:Math.random()<.2,encurr:false,apara:null,hitThis:false,cool:Math.random()*.8,wounds:0,ff:{cab:0,tro:0,bD:0,bE:0,pD:0,pE:0},sangue:1,sangra:0,feridas:[],mancha:[0,0,0,0,0,0],poca:null,sgT:0,aperta:null,elmo:true,ko:0,vento:0,chao:null,tc:0,armaChao:null,larga:false,fd:0,estilo:'tomba',depois:'consciente',trans:null,fBraco:1,fPerna:1,stun:0,fear:0,stam:1,down:false,fall:0,flash:0,wph:Math.random(),flee:false,tgt:null,press:0,nb:[],cands:[],
 // campos que a simulação preenche depois. O soldado já nasce com todos: objetos com a mesma forma são lidos muito mais
 // depressa pelo motor do navegador (antes havia 62 formas diferentes em 220 homens). Campo novo em m entra nesta lista.
 col:_,hx:_,papel:_,esp:_,alc:_,gap:_,reac:_,experiencia:_,agr:_,dec:_,equipamento:_,alc0:_,sa:_,frente:_,par:_,idx:_,identidade:_,diario:_,
 quedasFeitas:_,mortesFeitas:_,foe:_,quieto:_,hPe:_,uni:_,slot:_,disc:_,solto:_,recua:_,longe:_,cargaFisica:_,esfArma:_,eixoArma:_,respostaMuscular:_,ni:_,nw:_,nn:_,nbw:_,
 nbi:_,calmoT:_,calmo:_,folgado:_,sofre:_,colado:_,encolhe:_,maosDor:_,h:_,pgap:_,troca:_,faceAng:_,tPgap:_,tTroca:_,tFace:_,regrip:_,cmz:_,obj:_,
 ox:_,oz:_,pes:_,pyW:_,pxW:_,ciclo:_,hTot:_,vTot:_,aTot:_,animo:_,respiracao:_,fadiga:_,_ponta:_,_vPonta:_,qx:_,qz:_,visual:_,bandeira:_,_desv:_,
 _cb:_,_omD:_,_omE:_,_tor:_,_itor:_,_ab:_,_abT:_,_cf:_,seg:_,recuoDe:_,recuoAutor:_,recuoV:_,recuoT:_,pingos:_,ultHit:_,marcas:_,dores:_,susto:_,dor:_,
 poseFisica:_,_M:_,sgExt:_,_tx:_,_tz:_,dg:_,tToq:_,embebe:_,rastro:_,litrosIniciais:_,reservaArma:0,reservaBoca:0,gotaAc:_,pasD:_,ladoPasso:_,ladoAte:_,armaSg:_,pasAc:_,maoSg:_,
 autorQueda:_,senta:_,firme:_,ajoelha:_,recupera:_,velQueda:_,giroSolo:_,roll0:_,queda:_,ladoQ:_,qv:_,qT:_,giro:_,tq:_,vPe:_,npoca:_,pocaAc:_,rDist:_,
 hBase:_,desvioPiso:_,pasT:_,pasL:_,terra:_,obito:_,_ap:_,puxadoPor:_,resgata:_,f0:_,resT:_,res0:_,resIni:_,arrTipo:_,cph:_,peSujo:_,resCd:_,levDur:_,
 lx:_,lz:_,lyaw:_,viuGolpe:_,percebeu:_,posBatalha:_,destino:_,toque:_,ultimo:_,apC:_,_nu:_,semEsp:_,tAp:_,tLivre:_,chuva:_,hz:_,arq:_,arm:_,arqFase:_,tArco:_,semMalho:_,
 massa:_,mata:_,mataG:_,mataModo:_,matador:_,soltouAcha:_,fis:_,fisM:_,fisU:_,fisSai:_,saiuT:_,tErgueu:_,vis:_,qdx:_,qdz:_,viraCab:0,olhaT:0,olhaL:0,olhaA:0,cotFis:_,zFis:_,zFisY:_,zFisT:-9,_cbF:_,jog:_,J:_,jogAgN:_,jogRearma:_,pega:_,qvx:_,qvz:_,qyaw:_,
 esc:0,es:null,tOusa:0,_esM:_,lcChao:null,escChao:null,apoio:_,tEspeta:_,rumoX:_,rumoZ:_,
 amigos:[],irado:0,vinga:null,tenso:Math.random()*.4,recuaT:0,caca:null,cacaT:0,medroso:0,giraT:Math.random()*2,giraL:0,giraV:0,giraF:false,giraO:null,flancoY:0,flanco:null,flancoL:0,flancoT:0,flancoP:0}}
// Cotas inteiras pelo método dos maiores restos, sem viés de fileira.
function distribuirEquipamentos(grupo,percentuais){
 const tipos=['acha','espada','adaga','malho','lanca'];
 if(Array.isArray(percentuais)&&percentuais.length===4)percentuais=[...percentuais,0];   // composição antiga, sem lança
 if(!Array.isArray(percentuais)||percentuais.length!==tipos.length||
    !percentuais.every(v=>Number.isInteger(v)&&v>=0)||percentuais.reduce((a,b)=>a+b,0)!==100)return;
 const pesos=percentuais.map(v=>v*grupo.length);
 const cotas=pesos.map(v=>Math.floor(v/100));
 const ordem=tipos.map((_,i)=>i).sort((a,b)=>pesos[b]%100-pesos[a]%100);
 const resto=grupo.length-cotas.reduce((a,b)=>a+b,0);
 for(let i=0;i<resto;i++)cotas[ordem[i]]++;
 for(let i=grupo.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [grupo[i],grupo[j]]=[grupo[j],grupo[i]];
 }
 let n=0;
 tipos.forEach((tipo,i)=>{
  for(let j=0;j<cotas[i];j++){
   const m=grupo[n++];
   m.equipamento=tipo;
   if(tipo==='lanca')armaLanca(m,true);
   else if(tipo!=='acha'){m.larga=true;sacar(m,tipo)}
  }
 });
}
function resetCaixa(){frameN=0;SGQ=[];GOTAS.length=0;haLanca=false;men=[];eventos=[];stats={fx:{},golpes:0,acertos:0,amigos:0,corpo:0,arma:0,chao:0,caidos:0,fuga:0,costas:0,aparos:0,semEspaco:0,porTipo:{}};simT=0;
 for(let t=0;t<2;t++)for(let r=0;r<(P.filT?P.filT[t]:P.fileiras);r++)for(let c=0;c<(P.colT?P.colT[t]:P.porFileira);c++){const nc=P.colT?P.colT[t]:P.porFileira;
  const x=(c-(nc-1)/2)*P.espaco+(Math.random()-.5)*.1,z=(t?1:-1)*((P.distancia||6)/2+r*P.espaco),m=novo(t,x,z,t?Math.PI:0,r);m.col=c;m.hx=x;temperamento(m,r);men.push(m)}
 if(P.composicao){
  for(const t of [0,1])distribuirEquipamentos(men.filter(m=>m.team===t),P.composicao[t]);
 }else criaArqueiros();
 poeTrecho();ligar();UNI=[];haOrdem=false;CAMPO[0]=CAMPO[1]=null;
 sel=men[Math.floor(P.porFileira/2)]}

// geometria da acha no espaço do corpo (frente +z, direita -x)
// mãos (empunhadura de trás) no corpo: com o soldado, vêm do estado m.g, que persegue a pose da técnica; sem ele, da guarda
function wgeo(az,el,ext,m){const ce=Math.cos(el),d=[Math.sin(az)*ce,Math.sin(el),Math.cos(az)*ce];
 const g=m&&m.g?m.g:[-.22+.2*Math.sin(az),1.02+.42*Math.max(0,Math.sin(el)),.2+.28*Math.max(0,ce)*Math.max(0,Math.cos(az))];
 return[add(g,sc(d,ext||0)),d]}
// ---------- técnicas como sequência de poses do corpo inteiro (Meyer, alabarda; Le Jeu de la Hache) ----------
// g = mão de trás no corpo [x,y,z]; hip/torc = giro do quadril/tronco (+ = ombro direito para trás); lean = inclinação à frente;
// passo = avanço do pé da frente; joelho = flexão; peso = -1 atrás … 1 à frente. A física persegue isso e para no que bloquear.
// poses definidas para o golpe que vem do lado DIREITO (mão de trás à direita, x < 0); o do lado esquerdo é o espelho
const POSE={
 guarda:{g:[-.27,1.04,.26],hip:-.35,torc:-.1,lean:.2,passo:.15,joelho:.4,peso:0},
 // golpe de cima (Meyer Oberhau): acha atrás e acima da cabeça, costas arqueadas, peso atrás; desce com passo e o tronco inteiro
 cima:{prep:{g:[-.22,1.82,-.08],hip:.2,torc:.3,lean:-.3,passo:0,joelho:.3,peso:-1},
       golpe:{g:[-.3,1.0,.45],hip:-.3,torc:-.35,lean:.5,passo:1,joelho:.65,peso:1}},
 // diagonal: acha atrás do ombro, acima da cabeça; atravessa em diagonal até o quadril do outro lado
 diag:{prep:{g:[-.34,1.72,-.08],hip:.4,torc:.6,lean:-.2,passo:0,joelho:.3,peso:-1},
       golpe:{g:[.12,1.0,.45],hip:-.4,torc:-.5,lean:.45,passo:1,joelho:.6,peso:1}},
 // horizontal: acha atrás do ombro na altura do ombro, quadril e tronco torcidos; gira tudo atravessando
 lado:{prep:{g:[-.42,1.4,-.12],hip:.5,torc:.85,lean:-.05,passo:0,joelho:.35,peso:-1},
       golpe:{g:[.2,1.2,.42],hip:-.5,torc:-.65,lean:.25,passo:.8,joelho:.5,peso:1}},
 // de baixo (Meyer Unterhau): acha baixa atrás do quadril, joelhos dobrados; sobe estendendo pernas e tronco
 baixo:{prep:{g:[-.36,.8,-.12],hip:.45,torc:.7,lean:.3,passo:0,joelho:.65,peso:-.5},
       golpe:{g:[.05,1.4,.4],hip:-.3,torc:-.4,lean:-.08,passo:.7,joelho:.35,peso:1}},
 // estocada (Meyer Stoß): acha nivelada, recolhida para trás junto do quadril; a mão de trás empurra e a perna da frente avança
 estocada:{prep:{g:[-.34,1.15,-.05],hip:.25,torc:.2,lean:-.12,passo:0,joelho:.4,peso:-1},
       golpe:{g:[-.24,1.22,.45],hip:-.25,torc:-.1,lean:.35,passo:1.2,joelho:.65,peso:1}},
 meia:{prep:{g:[-.25,1.2,0],hip:.2,torc:.35,lean:-.05,passo:0,joelho:.35,peso:-.6},
       golpe:{g:[-.05,1.25,.35],hip:-.2,torc:-.2,lean:.3,passo:.7,joelho:.5,peso:1}},
 coice:{prep:{g:[-.1,1.15,.35],hip:-.2,torc:-.3,lean:.1,passo:.2,joelho:.35,peso:.3},
       golpe:{g:[-.27,1.05,-.02],hip:.25,torc:.4,lean:.2,passo:.5,joelho:.45,peso:.8}},
 gancho:{prep:{g:[-.3,1.45,.25],hip:.3,torc:.6,lean:.1,passo:.4,joelho:.35,peso:.3},
       golpe:{g:[-.25,1.12,.1],hip:-.2,torc:-.3,lean:-.2,passo:0,joelho:.45,peso:-1}},
 varrida:{prep:{g:[-.36,.9,-.06],hip:.45,torc:.85,lean:.2,passo:0,joelho:.6,peso:-.5},
       golpe:{g:[.2,.85,.4],hip:-.45,torc:-.85,lean:.45,passo:.9,joelho:.75,peso:1}}};
const espelho=q=>Object.assign({},q,{g:[-q.g[0],q.g[1],q.g[2]],hip:-q.hip,torc:-q.torc});
for(const k in POSE)if(POSE[k].prep){POSE[k].prepE=espelho(POSE[k].prep);POSE[k].golpeE=espelho(POSE[k].golpe)}
// pegada por técnica (Le Jeu de la Hache, Talhoffer, Fiore; vídeo de Meyer): distância da mão da frente à de trás (gap, m)
// no preparo e no golpe. Estocada: como lança, mãos afastadas, a de trás no fim do cabo. Golpes balançados: mãos médias
// no preparo e a da frente desliza para trás no golpe (alavanca maior). Meia-haste e coice: mãos no meio, perto.
// Golpe do lado esquerdo troca a mão de trás (canhoto na haste). Virar entre lâmina e martelo é girar a haste nas mãos.
const PEGA={guarda:[.55,.55],estocada:[.72,.72],meia:[.42,.42],coice:[.45,.4],gancho:[.55,.5],varrida:[.45,.35],cima:[.6,.28],diag:[.6,.3],lado:[.5,.32],baixo:[.45,.3]};
function familia(nome){return nome.includes('estocada')?'estocada':nome.includes('meia')?'meia':nome.includes('coice')?'coice':nome.includes('gancho')?'gancho':
 nome.includes('varrida')?'varrida':nome.includes('baixo')?'baixo':nome.includes('lado')?'lado':nome.includes('diagonal')?'diag':'cima'}
function poseAlvo(m){const p=m.plan;if(m.flee||m.st==='marcha')return null;if(!p||m.st==='guarda')return POSE.guarda;
 const f=POSE[p.fam||(p.fam=familia(p.nome))],e=p.sg>0;if(m.st==='preparo')return e?f.prepE:f.prep;if(m.st==='golpe')return e?f.golpeE:f.golpe;return POSE.guarda}
function toW(m,p){const c=Math.cos(m.yaw),s=Math.sin(m.yaw);return[m.x+c*p[0]+s*p[2],p[1],m.z-s*p[0]+c*p[2]]}
function toB(m,p){const c=Math.cos(m.yaw),s=Math.sin(m.yaw),x=p[0]-m.x,z=p[2]-m.z;return[c*x-s*z,p[1],s*x+c*z]}
function shaft(m,az,el,ext,mao=m.mao||0){const[g,d]=wgeo(az,el,ext,m);return[toW(m,add(g,sc(d,W0-mao))),toW(m,add(g,sc(d,1.7-mao)))]}
// distância entre segmentos (mesma conta de antes, sem criar vetores: é chamada milhões de vezes)
function segDist(p1,q1,p2,q2){return segDist6(p1[0],p1[1],p1[2],q1[0],q1[1],q1[2],p2[0],p2[1],p2[2],q2[0],q2[1],q2[2])}
function segDist6(p1x,p1y,p1z,q1x,q1y,q1z,p2x,p2y,p2z,q2x,q2y,q2z,contato){const d1x=q1x-p1x,d1y=q1y-p1y,d1z=q1z-p1z,d2x=q2x-p2x,d2y=q2y-p2y,d2z=q2z-p2z,rx=p1x-p2x,ry=p1y-p2y,rz=p1z-p2z;
 const a=d1x*d1x+d1y*d1y+d1z*d1z,e=d2x*d2x+d2y*d2y+d2z*d2z,f=d2x*rx+d2y*ry+d2z*rz,c=d1x*rx+d1y*ry+d1z*rz,b=d1x*d2x+d1y*d2y+d1z*d2z,den=a*e-b*b;
 // Uma ponta parada ou um ponto de contato também é um segmento válido.
 if(a===0||e===0){
  const s=a?clampR(-c/a,0,1):0,t=e?clampR(f/e,0,1):0;
  if(contato)contato.u=s;
  return hyp(rx+s*d1x-t*d2x,ry+s*d1y-t*d2y,rz+s*d1z-t*d2z)
 }
 let s=den>1e-9?Math.min(1,Math.max(0,(b*f-c*e)/den)):0,t=(b*s+f)/e;if(t<0){t=0;s=Math.min(1,Math.max(0,-c/a))}else if(t>1){t=1;s=Math.min(1,Math.max(0,(b-c)/a))}
 if(contato)contato.u=s;
 return hyp(p1x+d1x*s-(p2x+d2x*t),p1y+d1y*s-(p2y+d2y*t),p1z+d1z*s-(p2z+d2z*t))}
// segmento contra o eixo vertical de um homem (0 a 1,8 m)
function segEixo(a,b,o){return segDist6(a[0],a[1],a[2],b[0],b[1],b[2],o.x,0,o.z,o.x,1.8,o.z)}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// ---------- troca de momento: tudo empurra tudo ----------
function pontoW(m,az,el,ext,r){const[g,d]=wgeo(az,el,ext,m);return toW(m,add(g,sc(d,r-(m.mao||0))))}
function tangentes(m,r){const b=pontoW(m,m.az,m.el,m.ext,r),e=1e-3;
 return[b,sc(sub(pontoW(m,m.az+e,m.el,m.ext,r),b),1/e),sc(sub(pontoW(m,m.az,m.el+e,m.ext,r),b),1/e),sc(sub(pontoW(m,m.az,m.el,m.ext+e,r),b),1/e)]}
function velPonto(m,r){const[,ta,te,tx]=tangentes(m,r);return add(add(sc(ta,m.waz),sc(te,m.wel)),sc(tx,m.vext))}
// impulso J (N·s, vetor no mundo) aplicado na acha de m a r metros das mãos: gira a acha; metade passa pelos braços ao corpo
function impulsoArma(m,r,J){const I=inercia(m.mao),meff=I/(r*r),[,ta,te,tx]=tangentes(m,r),dv=sc(J,1/meff);
 m.waz+=dot(dv,ta)/(dot(ta,ta)||1);m.wel+=dot(dv,te)/(dot(te,te)||1);m.vext+=dot(sc(J,1/(P.massa+M_HASTE+6)),tx)*.5;
 m.vx+=J[0]*.5/M_BODY;m.vz+=J[2]*.5/M_BODY}
// choque arma contra arma: impulso pela velocidade relativa e pelas massas efetivas (e = .3)
function chocaArmas(m,o,ra){const rb=1.1,ma=inercia(m.mao)/(ra*ra),mb=inercia(o.mao)/(rb*rb),vr=sub(velPonto(m,ra),velPonto(o,rb));
 const J=sc(vr,(1.3)*ma*mb/(ma+mb));impulsoArma(o,rb,J);impulsoArma(m,ra,sc(J,-1));return .5*len(J)*len(J)/mb}

// caixas do corpo desenhado (espaço do corpo): tronco com ombreiras, cabeça, pelve. A colisão usa a mesma forma que se vê.
// corpo como está desenhado: caixas da malha (pelve, tronco, ombreiras, cabeça, pernas e, para os outros, braços) na pose atual
const CBOX=ESS.filter(b=>[1,2,3,13,8,9,10,11,4,5,6,7].includes(b[0])).concat(DET.slice(0,2),DET.filter(b=>b[0]===17||b[0]===18)).map(b=>({b:b[0],c:[b[2],b[3],b[4]],h:[b[5]/2,b[6]/2,b[7]/2],braco:b[0]>=4&&b[0]<=7}));
// escudo: disco feito de três caixas (raio ~0,46 m), presas ao osso 24
const CESC=[[.44,.17],[.33,.33],[.17,.44]].map(([x,y])=>({b:24,c:[0,0,.005],h:[x,y,.045],braco:false}));let CBOXE=null;
function caixasDe(o){if(o.fisM){if(o._cbF!==o.fisM){o._cbF=o.fisM;caixasDeM(o,o.fisM)}return o._cb}   // corpo físico: caixas pelos segmentos
 if(o._cb&&frameN-o._cf<(o.sa&&!o.folgado&&!o.down?1:2))return o._cb;const r=bake(poseDe(o));o._desv=r.naMao;return caixasDeM(o,r.M)}
// monta as caixas a partir das matrizes já assadas (o envio para a tela reaproveita o mesmo bake) e a caixa envolvente de todas,
// com e sem os braços, no espaço do corpo: ponto fora dela não precisa testar caixa por caixa (mesmo resultado, bem mais rápido)
function caixasDeM(o,M){const I=[],ab=[1e9,-1e9,1e9,-1e9,1e9,-1e9],abT=[1e9,-1e9,1e9,-1e9,1e9,-1e9];
 o._esM=o.esc&&!o.down&&M[24]||null;
 o._cb=(o._esM?CBOXE||(CBOXE=CBOX.concat(CESC)):CBOX).map(k=>{const B=M[k.b];for(let n=0;n<8;n++){const x=k.c[0]+(n&1?k.h[0]:-k.h[0]),y=k.c[1]+(n&2?k.h[1]:-k.h[1]),z=k.c[2]+(n&4?k.h[2]:-k.h[2]),
   w=[B[0]*x+B[4]*y+B[8]*z+B[12],B[1]*x+B[5]*y+B[9]*z+B[13],B[2]*x+B[6]*y+B[10]*z+B[14]];
   for(let i=0;i<3;i++){if(w[i]<abT[2*i])abT[2*i]=w[i];if(w[i]>abT[2*i+1])abT[2*i+1]=w[i];if(!k.braco){if(w[i]<ab[2*i])ab[2*i]=w[i];if(w[i]>ab[2*i+1])ab[2*i+1]=w[i]}}}
  return{I:I[k.b]||(I[k.b]=M4.inv(B)),c:k.c,h:k.h,braco:k.braco,b:k.b}});
 o._omD=M[4].slice(12,15);o._omE=M[6].slice(12,15);o._tor=M[13];o._itor=I[13];
 o._ab=ab;o._abT=abT;o._cf=frameN;return o._cb}
function dentroCorpo(o,p,f,bracos){const c=Math.cos(o.yaw),s=Math.sin(o.yaw),x=p[0]-o.x,z=p[2]-o.z,qx=c*x-s*z,qy=p[1],qz=s*x+c*z;if(qy>1.95||qy<-.05)return false;
 const cb=caixasDe(o),A=bracos?o._abT:o._ab,e=f>0?f*1.75:0;   // f folga em cada eixo da caixa girada: na envolvente cabe com √3 de sobra
 if(qx<A[0]-e||qx>A[1]+e||qy<A[2]-e||qy>A[3]+e||qz<A[4]-e||qz>A[5]+e)return false;
 for(const k of cb){if(k.braco&&!bracos)continue;const I=k.I,C=k.c,H=k.h;
  if(Math.abs(I[0]*qx+I[4]*qy+I[8]*qz+I[12]-C[0])<H[0]+f&&Math.abs(I[1]*qx+I[5]*qy+I[9]*qz+I[13]-C[1])<H[1]+f&&Math.abs(I[2]*qx+I[6]*qy+I[10]*qz+I[14]-C[2])<H[2]+f)return true}return false}
// segmento contra as caixas do corpo (teste de lajes, sem amostrar pontos): devolve a fração do segmento onde entra, ou -1
let ossoHit=-1;const _A=[0,0,0],_B=[0,0,0];
function segCorpo(o,a,b,f,bracos){const c=Math.cos(o.yaw),s=Math.sin(o.yaw);let x=a[0]-o.x,z=a[2]-o.z;const ax=c*x-s*z,ay=a[1],az=s*x+c*z;x=b[0]-o.x;z=b[2]-o.z;const bx=c*x-s*z,by=b[1],bz=s*x+c*z;let best=2;
 const cb=caixasDe(o),E=bracos?o._abT:o._ab,e=f>0?f*1.75:0;   // segmento todo de um lado da envolvente: não toca
 if((ax<E[0]-e&&bx<E[0]-e)||(ax>E[1]+e&&bx>E[1]+e)||(ay<E[2]-e&&by<E[2]-e)||(ay>E[3]+e&&by>E[3]+e)||(az<E[4]-e&&bz<E[4]-e)||(az>E[5]+e&&bz>E[5]+e))return -1;
 for(const k of cb){if(k.braco&&!bracos)continue;const I=k.I,A=_A,B=_B;
  A[0]=I[0]*ax+I[4]*ay+I[8]*az+I[12];A[1]=I[1]*ax+I[5]*ay+I[9]*az+I[13];A[2]=I[2]*ax+I[6]*ay+I[10]*az+I[14];
  B[0]=I[0]*bx+I[4]*by+I[8]*bz+I[12];B[1]=I[1]*bx+I[5]*by+I[9]*bz+I[13];B[2]=I[2]*bx+I[6]*by+I[10]*bz+I[14];let t0=0,t1=1,ok=true;
  for(let i=0;i<3&&ok;i++){const lo=k.c[i]-k.h[i]-f,hi=k.c[i]+k.h[i]+f,d=B[i]-A[i];
   if(Math.abs(d)<1e-9){if(A[i]<lo||A[i]>hi)ok=false}else{let u=(lo-A[i])/d,v=(hi-A[i])/d;if(u>v){const w=u;u=v;v=w}if(u>t0)t0=u;if(v<t1)t1=v;if(t0>t1)ok=false}}
  if(ok&&t0<best){best=t0;ossoHit=k.b}}return best<=1?best:-1}
function dentroCorpoVelho(o,p,f){const q=toB(o,p),x=Math.abs(q[0]),z=Math.abs(q[2]),y=q[1];
 return(y>1.0&&y<1.49&&x<.2+f&&z<.12+f)||(y>1.38&&y<1.52&&x<.31+f&&z<.11+f)||(y>=1.52&&y<1.78&&x<.105+f&&z<.115+f)||(y>.85&&y<=1.0&&x<.18+f&&z<.11+f)}
const W0=-.1,W1=1.7,PROP_R=[-.1,-.05,.7,.9,1.1,1.3,1.5,1.7];   // a mão de trás fica perto do fim do cabo (Meyer, JdlH)
function caidoSeg(c){const s=Math.sin(c.fd)*.85,k=Math.cos(c.fd)*.85,h=(c.hBase||0)+.12;return[[c.x-s,h,c.z-k],[c.x+s,h,c.z+k]]}
// testa a acha inteira (cabo, haste e cabeça) numa posição; devolve o primeiro obstáculo
function pertoAmigo(m,az,el,ext,mao=m.mao||0){let[g,d]=wgeo(az,el,ext,m);g=sub(g,sc(d,mao));for(const o of m.nbw){if(o.team!==m.team||o.down)continue;
 if(segEixo(toW(m,add(g,sc(d,.6))),toW(m,add(g,sc(d,1.7))),o)>.5)continue;
 for(let r=.6;r<=1.7;r+=.1)if(dentroCorpo(o,toW(m,add(g,sc(d,r))),.14))return true}return false}
function colide(m,az,el,ext,mao=m.mao||0,gx){const[g,d]=gx?wgeo(az,el,ext,{g:gx}):wgeo(az,el,ext,m),cy=Math.cos(m.yaw),sy=Math.sin(m.yaw),
  pt=r=>{const k=r-mao,x=g[0]+d[0]*k,z=g[2]+d[2]*k;return[m.x+cy*x+sy*z,g[1]+d[1]*k,m.z-sy*x+cy*z]},a=pt(W0),b=pt(W1);
 if(a[1]<.03||b[1]<.03)return{tipo:'chao',r:a[1]<b[1]?W0:W1,p:a[1]<b[1]?a:b};
 for(const r of PROP_R){if(r<0&&m.mataModo==='pe')continue;const p=pt(r);if(dentroCorpo(m,p,r<0?-.08:-.02,false))return{tipo:"proprio",r,p}}   // o pé do cabo passa colado à barriga/quadril com a mão de trás: só trava se entra fundo
 const mx=(a[0]+b[0])/2,mz=(a[2]+b[2])/2;
 for(const o of m.nbw){if(Math.abs(o.x-mx)>1.4||Math.abs(o.z-mz)>1.4)continue;if(o.down&&o.fall>=1){const[c0,c1]=caidoSeg(o);const contato={};
   if(segDist6(...a,...b,...c0,...c1,contato)<.23){
    const r=W0+(W1-W0)*contato.u;
    return{tipo:'caido',o,r,p:pt(r)}
   }continue}
  if(o.down&&o.fall>.5)continue;
  if(segEixo(a,b,o)>(o.esc?.95:.75))continue;
  const t=segCorpo(o,a,b,.035,true);if(t>=0){const r=W0+(W1-W0)*t;return{tipo:'corpo',o,r,p:pt(r),b:ossoHit}}}
 for(const o of m.nbw){if(o.down||!o.seg||Math.abs(o.x-mx)>3.2||Math.abs(o.z-mz)>3.2)continue;const[c,e]=o.seg||shaft(o,o.az,o.el,o.ext);
  if(Math.min(a[0],b[0])-Math.max(c[0],e[0])>=.05||Math.min(c[0],e[0])-Math.max(a[0],b[0])>=.05||Math.min(a[1],b[1])-Math.max(c[1],e[1])>=.05||Math.min(c[1],e[1])-Math.max(a[1],b[1])>=.05||Math.min(a[2],b[2])-Math.max(c[2],e[2])>=.05||Math.min(c[2],e[2])-Math.max(a[2],b[2])>=.05)continue;   // caixas dos segmentos longe: distância ≥ 5 cm
  if(segDist(a,b,c,e)<.05)return{tipo:'arma',o,r:1.2,p:b}}
 return null}
// tira a acha de dentro de algo depois que o corpo andou ou girou (o obstáculo empurra a arma)
function liberar(m){if(!colide(m,m.az,m.el,m.ext))return;
 for(const dd of[.06,.12,.2,.3,.45,.6,.8])for(const[da,de]of[[0,dd],[dd,0],[-dd,0],[0,-dd],[dd,dd],[-dd,dd]])
  if(!colide(m,m.az+da,Math.min(2.6,Math.max(-1.2,m.el+de)),m.ext)){m.az+=da;m.el=Math.min(2.6,Math.max(-1.2,m.el+de));m.waz=m.wel=0;m.seg=shaft(m,m.az,m.el,m.ext);return}}

// ---------- planejamento do golpe: "pathfinding" da arma ----------
// direções do golpe em volta da linha até o alvo: 0 = de cima, ±90 = dos lados, 180 = de baixo; mais a estocada.
// fator = quanto da força do braço entra naquela direção (golpe de revés e de baixo rendem menos)
const DIRS=[[0,'de cima',1],[45,'diagonal esq.',.85],[-45,'diagonal dir.',.95],[90,'lado esq.',.75],[-90,'lado dir.',.9],[135,'baixo esq.',.7],[-135,'baixo dir.',.8],[180,'de baixo',.8]];
// Técnicas da acha de armas, das fontes (Le Jeu de la Hache, c.1400; Fiore dei Liberi, 1409; Talhoffer, 1459):
//  golpe com a lâmina (corte) ou com o martelo (pancada que atravessa a placa), em qualquer direção do arco;
//  estocada com a ponta de cima; meia-haste (mãos no meio da haste, estocada curta, para perto);
//  coice com a ponta de baixo (a "queue"), de baixo para cima, de perto; gancho com o bico atrás do pescoço e puxão;
//  varrida baixa nas pernas. Cada uma é um caminho testado pela física; vence a de maior efeito esperado.
function planejar(m,o){
 const chao=o.down&&o.fall>=1,alvoQ=q=>{const tb=toB(m,q),bx=tb[0]-PIV[0],bz=tb[2]-PIV[2];return[Math.atan2(bx,bz),Math.atan2(tb[1]-PIV[1],hyp(bx,bz))]},alvoP=y=>alvoQ([o.x,y,o.z]);
 // caído: mira no tronco/cabeça no chão (de cima para baixo); de pé: altura do corpo
 const ho=o.hPe||0,alto=!chao&&o.el>1.0,uC=Math.random()<.5?.86:.7,[azT,elT]=chao?alvoQ(pontoCaido(o,uC)):alvoP(1.45+ho),[azF,elF]=chao?alvoQ(pontoCaido(o,uC)):alvoP(1.6+ho),[azL,elL]=chao?alvoQ(pontoCaido(o,.2)):alvoP(.45+ho),H=humor(m),A=1.7*H.amp,B=.7,arm=ARM[armDe(o)];
 const tau=P.forca*m.fBraco*forcaCansada(m)*forcaDor(m)*(.35+.65*m.stam)*(m.encurr?1.3:1)*cadeiaDe(m,true),cands=[];
 const caminho=(ini,fim,n)=>{const r=[];for(let i=1;i<=n;i++){const u=i/n;r.push([ini[0]+wrap(fim[0]-ini[0])*u,ini[1]+(fim[1]-ini[1])*u,ini[2]+(fim[2]-ini[2])*u,fim[3]])}return r};
 const testa=(ini,fim,fator,linear)=>{const cur=[m.az,m.el,m.ext,fim[3]];let pts=[],start=cur,acel=0,hit=null,bloq=null,armas=0;
  // 1) preparo: até onde dá para recuar a arma (arma no caminho não é parede: dá para bater nela; corpo e chão param)
  for(const q of caminho(cur,ini,5)){const c=colide(m,q[0],q[1],q[2],q[3]);pts.push(q);if(c&&c.tipo==='arma'&&armas<2){armas++;start=q;continue}if(c&&!(c.tipo==='corpo'&&c.o===o)){bloq=c;break}start=q}
  // 2) arco do golpe a partir de onde o preparo chegou: precisa chegar livre até o alvo, sem passar perto de amigo
  let prev=start;
  for(const q of caminho(start,fim,9)){let c=colide(m,q[0],q[1],q[2],q[3]);if(!c&&pertoAmigo(m,q[0],q[1],q[2],q[3]))c={tipo:'amigo'};pts.push(q);
   if(c&&c.tipo==='chao'&&chao&&chaoNoCaido(o,c.p))c={tipo:'caido',o,r:c.r,p:c.p};if(c&&c.tipo==='arma'&&armas<2){armas++}else if(c){if((c.tipo==='corpo'||c.tipo==='caido')&&c.o===o)hit=c;else bloq=c;break}
   acel+=linear?Math.abs(q[2]-prev[2]):hyp(wrap(q[0]-prev[0])*Math.cos(q[1]),q[1]-prev[1]);prev=q}
  // energia esperada = trabalho da força na distância de aceleração (+ queda a favor da gravidade)
  if(!linear&&acel<1.0)hit=null;if(armas>1)hit=null;
  let E=0;if(hit)E=(linear?P.forca*forcaCansada(m)*.93*acel:tau*fator*acel+Math.max(0,start[1]-prev[1])*gTorq(fim[3])*inercia(fim[3])*.5)*Math.pow(.7,armas);
  return{pts,hit,E,armas,bloq:bloq?bloq.tipo:null,ini:start,fim,linear}};
 // efeito esperado no alvo: energia × o quanto passa pela armadura dele naquela parte
 const add_=(nome,r,tipo,extra={})=>{const c=Object.assign({},r,{nome,tipo,mao:r.fim[3]},extra);
  if(c.hit){const y=c.hit.p[1];let parte=y>1.5?'cabeca':y>.95?'tronco':'pernas';
   if(c.hit.tipo==='caido')parte=uC>.8?'cabeca':'tronco';c.parte=parte;
   c.V=c.E*arm[tipo]*PARTE[parte]*(tipo==='furo'&&parte==='cabeca'?1.6:1);                  // estocada procura a viseira e as frestas
   if(c.efeito==='puxa')c.V=c.E>10?(20+35*(1-o.equil)+(o.st==='golpe'||o.st==='preparo'?15:0))*(parte!=='pernas'?1:.5):0;
   if(c.efeito==='varre')c.V=parte==='pernas'?c.E*arm.impacto*.6+25*(1-o.equil*.5):0}else c.V=0;
  // procura a abertura: guarda alta do outro protege em cima e abre lados e baixo; e ninguém repete o mesmo golpe à toa
  if(c.V>0){const n=c.nome;c.V*=/de cima/.test(n)?(alto?.7:1.1):/lado/.test(n)?(alto?1.35:1):/baixo/.test(n)?(alto?1.45:.9):1;if(m.ultimo===n)c.V*=.6}
  if(chao&&c.V>0)c.V*=c.linear?1.6:/de cima/.test(c.nome)?1.3:/diagonal/.test(c.nome)?.5:.25;   // no chão: ponta para baixo ou de cima; de lado o arco raspa as próprias pernas
  c.V*=.85+Math.random()*.3;cands.push(c)};
 for(const[deg,nome,f]of DIRS){const t=deg*Math.PI/180,Ad=A*(deg===0?1.45:Math.abs(deg)===45?1.35:Math.abs(deg)===90?1.2:1),sg=Math.abs(deg)%180?Math.sign(deg):0;
  const r=testa([azT+Ad*Math.sin(t),Math.max(-.5,Math.min(2.55,elT+Ad*Math.cos(t))),0,0],[azT-B*Math.sin(t),Math.max(-1,elT-B*Math.cos(t)),.35,0],f,false);r.sg=sg;
  add_('lâmina '+nome,r,'corte',{face:'lamina',sg});add_('martelo '+nome,r,'impacto',{face:'martelo',sg})}
 add_('estocada',testa([azF,elF,-.25,0],[azF,elF,.5,0],1,true),'furo',{face:'lamina'});
 add_('meia-haste',testa([azT,elT,-.15,.55],[azT,elT,.45,.55],.9,true),'furo',{face:'lamina'});
 {const r=testa([azT+Math.PI,-elT+.9,0,.45],[azT+Math.PI,-elT-.3,0,.45],.8,false);r.pts.forEach(q=>q.coice=true);add_('coice (ponta de baixo)',r,'furo',{face:'lamina',coice:true})}
 for(const s of[1,-1])add_('gancho '+(s>0?'esq.':'dir.'),testa([azT+1.3*s,elT+.3,0,0],[azT-.35*s,elT+.15,.3,0],.6,false),'impacto',{face:'martelo',efeito:'puxa',sg:s});
 for(const s of[1,-1])add_('varrida '+(s>0?'esq.':'dir.'),testa([azL+1.6*s,elL+.15,0,0],[azL-.6*s,elL,.3,0],.8,false),'impacto',{face:'lamina',efeito:'varre',sg:s});
 m.cands=cands;const pref=emRiste(m)?c=>c.V*(c.linear?3:1):c=>c.V;let best=null;for(const c of cands)if(c.hit&&c.V>0&&(!best||pref(c)>pref(best)))best=c;   // em riste prefere a estocada, se ela chega
 const minV=4*Math.max(.15,1-m.urg/3);if(best&&best.V>minV){best.escolhido=true;m.ultimo=best.nome;return best}
 // ninguém chega com efeito: com pressa, estoca assim mesmo (aceita bater em arma, desviar ou prender)
 if(m.urg>1.5){const e=cands.find(c=>c.nome==='estocada');e.escolhido=true;e.V=Math.max(e.V,1);return e}return null}

// ---------- comportamento: proteger-se, achar a brecha, flanquear; moral da massa ----------
// alvo: quem está de costas, ocupado com outro, atordoado ou fugindo vale mais; duelistas (≈20%) preferem quem os encara
function vulneravel(m,o){const dx=m.x-o.x,dz=m.z-o.z,olha=Math.cos(wrap(Math.atan2(dx,dz)-o.yaw));   // 1 = o olha para m
 return(1-olha)*.5+(o.tgt&&o.tgt!==m?.5:0)+(o.tropeco>0?.6:0)+(o.flee?m.caca===o?1.2:.3+1.2*(1-(m.disc??.5)):0)+(o.stun>0?.7:0)+(o===m.vinga?1.5*m.irado:0)}
function acharAlvo(m){let best=null,bs=-1e9;
 for(const o of (m.nbi||m.nb)){if(o.team===m.team||o.down)continue;const d=hyp(o.x-m.x,o.z-m.z);
  const s=-d*(m.duel?1.5:1)+vulneravel(m,o)*(m.duel?.3:1.4);if(s>bs){bs=s;best=o}}
 if(best)return best;
 // ninguém a 4 m: vai atrás do inimigo mais próximo até 14 m (as pontas da linha dobram sobre o flanco)
 let bd=m.arq?60:14;for(const o of men){if(o.team===m.team||o.down)continue;const d=hyp(o.x-m.x,o.z-m.z);if(d<bd){bd=d;best=o}}return best}
// rota de fuga: cone de 120° para longe do alvo sem gente a 1,2 m
function temSaida(m,o){if(!o)return true;const ax=m.x-o.x,az=m.z-o.z,an=hyp(ax,az)||1;
 for(const f of m.nb){if(f.down)continue;const dx=f.x-m.x,dz=f.z-m.z,d=hyp(dx,dz);if(d<1.2&&(dx*ax+dz*az)/(d*an)>.5)return false}return true}
// quem me ameaça agora: inimigo em preparo/golpe mirando em mim
// Só uma ação ainda comprometida com este alvo justifica sair da linha.
const idAcao=o=>o.sa?o.sa.golpeId:o.plan;
function riscoDe(m,o){
 if(!o||o.down||o.flee||o.team===m.team)return false;
 const sa=o.sa;
 if(sa?sa.o!==m||!(sa.st==='golpe'||sa.st==='arma'&&sa.t>.08):
    o.larga||o.tgt!==m||!(o.st==='preparo'||o.st==='golpe'))return false;
 const dx=o.x-m.x,dz=o.z-m.z,d=hyp(dx,dz);
 const alcance=sa?alcanceTecnica(sa):Math.min(2.8,(o.alc||2)+.35);
 if(d>alcance+.15)return false;
 const yaw=(m.yaw??0)+(m.viraCab||0);
 return dx*Math.sin(yaw)+dz*Math.cos(yaw)>=-.12*d;
}
function alcanceTecnica(sa){
 if(sa.tipo==='espada'){
  if(sa.tec==='pomo')return .89;
  if(sa.peg==='meia')return 1.22;
  if(sa.peg==='mord')return 1.36;
 }
 if(sa.tipo==='lanca'&&sa.peg==='curta')return PEG_L.curta.alc+.78;
 return limiteAnimacao(sa.tipo);
}
function ameaca(m){for(const o of (m.nbi||m.nb))if(!o.sa&&riscoDe(m,o))return o;return null}

// ---------- treino, disciplina e raiva nas decisões ----------
// Autocontrole: treino e disciplina juntos, o mesmo que a postura usa. 0,5 = homem comum.
const controleDe=m=>.55*(m.experiencia??.5)+.45*(m.disc??.5);
// Raiva que passa por cima do juízo. Encurralado ou ferido sem medo = 1; no resto, o que o autocontrole deixa passar.
function furiaDe(m){return m.encurr||m.wounds>.3&&m.fear<.15?1:(m.animo?.furia||0)*(1-.6*controleDe(m))}
// Com a acha: percebeu este golpe a tempo de pôr o cabo no caminho? Decide uma vez por golpe do outro.
function percebe(m,a){
 if(m.viuGolpe!==idAcao(a)){m.viuGolpe=idAcao(a);m.percebeu=Math.random()<clampR(.72+.36*((m.experiencia??.5)-.1)-.2*m.fear-.2*(1-m.stam)-.35*furiaDe(m),.2,1)}
 return m.percebeu;
}
function decide(m,dt){if(m.jog){decideJog(m,dt);return}if(m.arq&&decideArqueiro(m,dt))return;decideCaca(m,dt);decideFlanco(m,dt);if(m.uni&&m.uni.ataca&&!m.flee)m.foe=alvoAtaque(m);else if(m.caca)m.foe=m.caca;else if(m.flanco)m.foe=m.flanco;else if(m.uni&&!m.solto&&!m.flee)m.foe=alvoFormacao(m);else if(!(m.papel==='duelista'&&m.foe&&!m.foe.down&&!m.foe.flee&&hyp(m.foe.x-m.x,m.foe.z-m.z)<4))m.foe=acharAlvo(m);const o=m.tgt=m.foe;const dist=o?hyp(o.x-m.x,o.z-m.z):99;
 let amigos=0,caidos=0,fugindo=0,inim=0,costas=0;
 for(const f of m.nb){const d=hyp(f.x-m.x,f.z-m.z);if(d>3.5)continue;
  if(f.team===m.team){amigos++;if(f.down)caidos++;else if(f.flee)fugindo++}
  else if(!f.down){inim++;if(Math.cos(wrap(Math.atan2(f.x-m.x,f.z-m.z)-m.yaw))<-.3)costas++}}
 const cor=Math.max(0,Math.min(1,P.coragem+m.cdev));
 // medo: ferida, amigos caindo, amigos fugindo (contágio), inimigo pelas costas, desvantagem local, aperto, cansaço; coragem desconta
 let aura=0;for(const f of m.nb)if(f.papel==='lider'&&f.team===m.team&&!f.down&&!f.flee&&hyp(f.x-m.x,f.z-m.z)<4){aura=.25;break}
 const alvoMedo=-aura+m.wounds*.6+(amigos?caidos/amigos:0)*.7+(amigos?fugindo/amigos:0)*1.3+costas*.25+Math.max(0,inim/(amigos-caidos-fugindo+1)-1)*.25+m.press*.2+(1-m.stam)*.25+(m.chuva||0)*.5+(m.sofre||0)*.15-cor*.6-ALIVIO_AMIGO*amigosPerto(m)-.3*m.irado+.45*m.medroso;
 m.fear+=(Math.max(0,Math.min(1,alvoMedo))-m.fear)*Math.min(1,dt*.8);
 const saida=temSaida(m,o);m.encurr=!saida&&inim>0&&m.fear>.5;   // encurralado com medo: luta com mais força
 const foge=.67+.16*controleDe(m)-.3*m.medroso;
 if(!m.flee&&m.fear>foge&&saida){m.flee=true;stats.fuga++;m.st='marcha'}
 if(m.flee&&m.fear<.3&&!m.larga)m.flee=false;
 if(fimLuta(m,dt))return;
 if(m.resgata||procuraResgate(m,dt))return;
 if(!m.equipamento&&procuraCaido(m)){if(m.mataModo==='pe')golpeCaido(m,dt);return}
 if(m.larga&&!m.sa&&Math.min(m.ff.bD,m.ff.bE)<.6)sacar(m,'espada');
 if(!m.equipamento&&P.trocaArma!==false)trocaAperto(m,dt);
 if(m.sa){if(m.flee&&m.fear<(m.medroso?foge*.7:.85))m.flee=false;if(!m.flee&&m.stun<=0&&m.vento<=0&&m.congela<=0&&!(m.recua>0&&dist>1))decideArma1(m,o,dist);return}
 if(m.larga){m.flee=true;let perto=0;for(const f of (m.nbi||m.nb))if(f.team!==m.team&&!f.down&&hyp(f.x-m.x,f.z-m.z)<1.6)perto++;if(perto&&(!saida||perto>1)){renderSe(m,o);return}}                                    // reagrupa se o medo passa
 m.trem=[(Math.random()-.5)*.14*m.fear,(Math.random()-.5)*.14*m.fear];
 if(m.congela>0){m.congela-=dt}else if(m.fear>.6&&!m.flee&&!m.encurr&&Math.random()<dt*.4*(1.5-controleDe(m))){m.congela=.6+Math.random()*1.2}   // medo pode travar o corpo
 if(m.flee||m.stun>0||m.congela>0||m.tropeco>0||m.vento>0||m.larga||m.recua>0&&dist>1.2)return;
 if(m.st==='marcha'||m.st==='guarda'){m.st=o&&dist<4?'guarda':'marcha';
  if(m.st==='guarda'&&dist<2.6&&m.cool<=0){const pl=planejar(m,o);
   m.urg+=dt*(m.encurr?3:1);
   if(m.cool<=0&&dist>1.0&&m.stam>.15&&!(m.papel==='cauteloso'&&vulneravel(m,o)<.5&&furiaDe(m)<.5)&&!(ameaca(m)&&!m.encurr&&Math.random()<clampR(.6+.4*((m.experiencia??.5)-.5)-.5*furiaDe(m),0,1))){   // sob ameaça, prefere aparar a trocar golpe
    if(pl){m.urg=0;m.plan=pl;m.face=pl.face||'lamina';m.st='preparo';m.t=0;m.hitThis=false;stats.golpes++;{const k=m.slot&&!m.solto?m.slot[1]:'solto';(stats.golpeRank=stats.golpeRank||{})[k]=(stats.golpeRank[k]||0)+1}stats.porTipo[pl.nome]=(stats.porTipo[pl.nome]||0)+1;m.stam=Math.max(0,m.stam-.07/P.folego)}
    else{stats.semEspaco++;m.cool=.25;m.aperto=.8;m.semEsp=(m.semEsp||0)+.5}}}}}

// o golpe acabou quando a acha passou do fim do arco (ou da estocada)
function passou(m){const p=m.plan;if(!p)return true;if(p.linear)return m.ext>=p.fim[2]-.02;
 const da=wrap(p.fim[0]-p.ini[0]),de=p.fim[1]-p.ini[1];return wrap(m.az-p.fim[0])*da+(m.el-p.fim[1])*de>0}
function alvoAngulos(m){
 if(m.jog&&!m.sa){alvoJog(m);if(m.stun>0){m.tEl=-.3;m.tExt=0}return}
 if(m.flee||m.st==='marcha'){const g=m.ciclo,a=m.animo;
  // O cabo acompanha o apoio, amortecido pela inércia da própria arma.
  m.tAz=.055*(g?.torax||0);m.tEl=OMBRO-.22*(a?.alerta||0)-.13*(m.fadiga?.bracos||0)+.045*(g?.alto||0);m.tExt=0;if(emRiste(m)){m.tEl=.06+.05*m.slot[1];m.tExt=.12}}
 else if(m.st==='guarda'||m.st==='volta'||!m.plan){m.tAz=0;m.tEl=GUARDA-(1-m.stam)*.6;m.tExt=-.18;if(emRiste(m)){m.tEl=.06+.05*m.slot[1];m.tExt=.12}
  // aparo: põe a acha entre si e a cabeça da acha de quem ameaça
  let a=m.st==='guarda'?(ameaca(m)||ameacaMao(m)):null;
  if(a&&(!percebe(m,a)||a.sa&&!a.seg))a=null;
  if(a){const h=toB(m,a.sa?a.seg[1]:pontoW(a,a.az,a.el,a.ext,1.4)),bx=h[0]-PIV[0],bz=h[2]-PIV[2];
   m.tAz=Math.max(-1.3,Math.min(1.3,Math.atan2(bx,bz)));m.tEl=Math.max(.2,Math.min(1.6,Math.atan2(h[1]-PIV[1],hyp(bx,bz))+.2));m.apara=a}else m.apara=null}
 else{const q=m.st==='preparo'?m.plan.ini:m.plan.fim;m.tAz=q[0];m.tEl=q[1];m.tExt=q[2];
  // estocada: primeiro aponta, depois empurra (a ponta só avança quando a direção está certa)
  if(m.st==='golpe'&&m.plan.linear&&Math.abs(m.el-q[1])+Math.abs(wrap(m.az-q[0]))>.1)m.tExt=Math.min(m.tExt,m.ext+.02)}
 m.tMao=(m.st==='preparo'||m.st==='golpe')&&m.plan?m.plan.mao:0;
 {const at=(m.st==='preparo'||m.st==='golpe')&&m.plan,pg=at?PEGA[m.plan.fam||(m.plan.fam=familia(m.plan.nome))]||PEGA.guarda:PEGA.guarda;
  m.tPgap=at&&m.st==='golpe'?pg[1]:pg[0];if(at&&m.st==='preparo')m.tTroca=m.plan.sg>0?1:0;m.tFace=m.face==='martelo'?Math.PI:0}
 if(m.congela>0&&!m.flee){m.tAz=0;m.tEl=1.35;m.tExt=0}
 if(m.fear>.45){m.tAz+=m.trem[0];m.tEl+=m.trem[1]}
 if(m.stun>0){m.tEl=-.3;m.tExt=0}}

// embalo do corpo (Half Sword: passo para o lado do golpe e giro do tronco somam; passo atrás tira): a velocidade
// do ponto de contato no mundo = arma em relação ao corpo + corpo andando + corpo girando. Só o corpo de quem bate:
// o alvo vindo de encontro já entra pelo empurrão do contato. Ombro e braço cedem: chega ~60% do embalo do corpo,
// e só com o braço firme no golpe (arma a 3 m/s ou mais); arma quase parada encostando é empurrão, não golpe.
// dir = direção (mundo, unitária) do movimento da arma no contato; v = velocidade dela em relação ao corpo.
// Devolve o fator da energia ((v+.6·vc)/v)², limitado: o corpo não vira catapulta e passo atrás não zera de todo.
function embalo(m,o,p,dir,v){const dx=p[0]-m.x,dz=p[2]-m.z,yv=m.yv||0,bx=(m.vx||0)+yv*dz,bz=(m.vz||0)-yv*dx;
 const s=.6*Math.min(1,v/3)*(bx*dir[0]+bz*dir[2]),V=Math.max(v,2),f=(V+s)/V;return Math.max(.5,Math.min(1.8,f*f))}
function dirGolpe(m,sa,p){const vg=sa.vg||[0,0,0],l=len(vg);if(l>.4){const w=toW({x:0,z:0,yaw:m.yaw},vg);return sc(w,1/l)}
 const dx=p[0]-m.x,dz=p[2]-m.z,d=hyp(dx,dz)||1;return[dx/d,0,dz/d]}
function evento(p,txt,cor){eventos.push({p:[p[0],p[1],p[2]],txt,cor,t:0});if(eventos.length>40)eventos.shift()}
function bate(m,c){if(c.tipo==='chao'&&m.mata&&m.mataModo==='pe'&&chaoNoCaido(m.mata,c.p))c={tipo:'caido',o:m.mata,r:c.r,p:c.p};const I=inercia(m.mao),w=hyp(m.waz*Math.cos(m.el),m.wel),r=Math.max(.3,Math.abs((c.r??1.2)-(m.mao||0)));
 let E=.5*I*w*w+.5*(P.massa+M_HASTE)*m.vext*m.vext;
 if((c.tipo==='corpo'||c.tipo==='caido')&&c.o&&c.p){const[g,d]=wgeo(m.az,m.el,m.ext,m),[g2,d2]=wgeo(m.az+m.waz*.01,m.el+m.wel*.01,m.ext+m.vext*.01,m),dv=toW({x:0,z:0,yaw:m.yaw},sub(add(g2,sc(d2,r)),add(g,sc(d,r)))),vw=len(dv)*100;if(vw>.3)E*=embalo(m,c.o,c.p,sc(dv,100/vw),vw)}
 const conta=E>8&&!m.toque;m.toque=true;
 const empurra=!m.jog&&(m.plan||{}).tipo==='furo'&&m.mata===c.o&&m.plan.linear;   // ponta encostada no caído: o peso do corpo empurra mesmo sem embalo
 if(c.tipo==='caido'&&(m.st==='golpe'||m.jog)&&!m.hitThis&&(empurra||E>((m.plan||{}).tipo==='furo'?4:15))&&c.o.chao!=='morto'){m.hitThis=true;const pl=m.jog?jogPlano(m):m.plan||{},tp=pl.tipo==='furo'?'furo':pl.tipo==='corte'?'corte':'impacto';if(tp==='furo'&&m.mata===c.o)E+=25;   // ponta para baixo: o peso do corpo vai atrás
  const[c0,c1]=caidoSeg(c.o),ex=c1[0]-c0[0],ez=c1[2]-c0[2],u=((c.p[0]-c0[0])*ex+(c.p[2]-c0[2])*ez)/(ex*ex+ez*ez);evento(c.p,`${pl.nome||''} no caído: ${E|0} J → ${ferir(c.o,m,c,tp,E,false,u>.78?'cabeca':u>.45?'tronco':Math.random()<.5?'pD':'pE')}`,'#fd6')}
 else if(c.tipo!=='arma'&&c.tipo!=='corpo'){if(conta&&c.tipo==='chao'){stats.chao++;if(m===sel)evento(c.p,`chão ${E|0} J`,'#aa9')}}
 else if(c.tipo==='arma'){const Et=chocaArmas(m,c.o,1.2);if(m.st==='golpe'&&c.o.apara===m&&conta)stats.aparos++;if(conta&&Et>3){stats.arma++;if(sel&&hyp(c.p[0]-sel.x,c.p[2]-sel.z)<4)evento(c.p,`arma contra arma ${Et|0} J`,'#9cf')}
  // golpe aparado: se a acha perdeu o embalo na outra haste, ricocheteia e volta (não fica empurrando parada)
  if(m.st==="golpe"&&hyp(m.waz*Math.cos(m.el),m.wel)<1.2){m.waz*=-.3;m.wel*=-.3;m.st='volta';m.t=0;stats.ricochete=(stats.ricochete||0)+1}return}
 else{const o=c.o;if(conta)stats.corpo++;
  const[g,d]=wgeo(m.az,m.el,m.ext,m),[g2,d2]=wgeo(m.az+m.waz*.01,m.el+m.wel*.01,m.ext+m.vext*.01,m),tg=nrm(toW({x:0,z:0,yaw:m.yaw},sub(add(g2,sc(d2,r)),add(g,sc(d,r)))));
  const meff=I/(r*r),J=Math.sqrt(2*meff*E)/M_BODY;o.vx+=tg[0]*J;o.vz+=tg[2]*J;o.equil-=J*.8;m.vx-=tg[0]*J*.3;m.vz-=tg[2]*J*.3;   // momento: empurra o atingido, recua quem bate
  if((m.st==='golpe'||m.jog)&&!m.hitThis&&E>15){m.hitThis=true;
   const parte=c.p[1]>1.5?'cabeca':c.p[1]>.95?'tronco':'pernas',arm=armDe(o),A=ARM[arm];
   const pl=m.jog?jogPlano(m):m.plan||{},ponta=c.r>1.45||c.r<-.15,cabecaAcha=c.r>=1.15;
   let tipo=pl.tipo==='furo'?(ponta?'furo':'impacto'):pl.tipo==='corte'?(cabecaAcha?'corte':'impacto'):'impacto';
   if(tipo==='corte'&&Math.abs(wrap((m.faceAng||0)-(m.tFace||0)))>.8)tipo='impacto';   // haste ainda girando: bate de chapa
   // gancho: o bico prende atrás do pescoço/joelho e puxa; varrida: tira as pernas
   if(pl.efeito==='puxa'&&cabecaAcha){const dx=m.x-o.x,dz=m.z-o.z,dl=hyp(dx,dz)||1;o.vx+=dx/dl*1.6;o.vz+=dz/dl*1.6;o.equil-=.7;m.vx-=dx/dl*.5;m.vz-=dz/dl*.5;stats.ganchos=(stats.ganchos||0)+1}
   if(pl.efeito==='varre'&&c.p[1]<.95){o.equil-=.6}
   const pelasCostas=Math.cos(wrap(Math.atan2(m.x-o.x,m.z-o.z)-o.yaw))<-.3;if(pelasCostas)stats.costas++;
   const res=ferir(o,m,c,tipo,E,pelasCostas);
   if(o.team===m.team)stats.amigos++;else stats.acertos++;
   evento(c.p,`${pl.nome||''}: ${E|0} J ${m.cadeia>.95?'corpo inteiro, ':m.cadeia<.7?'só braços, ':''}${tipo} (${arm}) → ${res}${o.team===m.team?' [amigo]':''}`,o.team===m.team?'#f9a':/ferida \d/.test(res)?'#fd6':'#ccc')}}
 m.waz*=-.2;m.wel*=-.2;m.vext*=-.2;if(m.st==='golpe'){m.st='volta';m.t=0}}

// armas de mão: em guarda andam a 60 Hz; golpe, aparo e volta a 120 Hz
function subpasso(dt0,kk){
 for(const m of men){if(m.fis)continue;if(m.sa&&!m.down){if(m.folgado&&m.sa.st==='guarda'){if(!kk&&((m.idx+frameN)&1)){subK=0;passoArma1(m,dt0*nSub*2)}}else if(m.sa.st==='guarda'&&!m.jog&&!m.mata&&!(nSub&1)){if(!(kk&1)){subK=kk;passoArma1(m,dt0*2)}}else{subK=kk;passoArma1(m,dt0)}}if(m.down||m.larga){if(!m.sa||m.down)m.seg=null;continue}if(m.calmo&&kk)continue;m.seg=shaft(m,m.az,m.el,m.ext)}
 for(const m of men){if(m.down||m.larga||m.fis)continue;   // corpo físico: a arma é dele (duelo/ponte.js)
  if(m.calmo){if(kk)continue;const dt=dt0*Math.max(1,Math.ceil(1/120/dt0))*4,k=Math.min(1,dt*6);   // calmo: acha vai para a guarda/marcha, sem colisão fina
   m.az+=wrap(m.tAz-m.az)*k;m.el+=(m.tEl-m.el)*k;m.ext+=(m.tExt-m.ext)*k;m.waz=m.wel=m.vext=0;m.mao+=((m.tMao||0)-(m.mao||0))*k;m.esfArma=(m.esfArma||0)+gTorq(m.mao)*inercia(m.mao)*Math.cos(m.el)/P.forca*dt;
   const gT=[-.15,1.15,.2];if(m.g)for(let i=0;i<3;i++){m.g[i]+=(gT[i]-m.g[i])*k;m.vg[i]=0}m.seg=shaft(m,m.az,m.el,m.ext);continue}
  // mãos perseguem a pose da técnica (mola amortecida); se o novo lugar bate em algo, ficam
  {const A=poseAlvo(m);let gT=A?A.g:[-.15,1.15,.2];
   // no golpe as mãos andam junto com a acha: o alvo das mãos vai da pose de recuo à de golpe conforme o arco já percorrido
   if(m.st==='golpe'&&m.plan&&A){const p=m.plan,f=POSE[p.fam],g0=p.sg>0?f.prepE.g:f.prep.g;let u;
    if(p.linear)u=(m.ext-p.ini[2])/((p.fim[2]-p.ini[2])||1);
    else{const tot=hyp(wrap(p.fim[0]-p.ini[0])*Math.cos(p.ini[1]),p.fim[1]-p.ini[1])||1,rest=hyp(wrap(p.fim[0]-m.az)*Math.cos(m.el),p.fim[1]-m.el);u=1-rest/tot}
    u=Math.max(0,Math.min(1,u));gT=[g0[0]+(A.g[0]-g0[0])*u,g0[1]+(A.g[1]-g0[1])*u,g0[2]+(A.g[2]-g0[2])*u]}
   const K=m.st==='golpe'?400:140,c=2*Math.sqrt(K)*.8,g0=m.g;let mexe=false;const ng=[0,0,0];
   for(let i=0;i<3;i++){m.vg[i]+=(K*(gT[i]-g0[i])-c*m.vg[i])*dt0;ng[i]=g0[i]+m.vg[i]*dt0;if(Math.abs(ng[i]-g0[i])>4e-4)mexe=true}
   if(mexe){m.g=ng;if(colide(m,m.az,m.el,m.ext)){m.g=g0;m.vg=[0,0,0]}}}
  // acha quieta (guarda parada): integra em subpassos alternados com o dobro do passo
  const quieta=(m.st==='guarda'||m.st==='marcha')&&Math.abs(m.waz)+Math.abs(m.wel)<.3&&Math.abs(m.vext)<.1;if(quieta&&((kk+m.idx)&1))continue;const dt=quieta?dt0*2:dt0;
  const I=inercia(m.mao),gt=gTorq(m.mao);
  // controlador PD com torque limitado (força × fôlego ÷ inércia); gravidade puxa a acha para baixo
  const H=m.h||humor(m),fs=(.35+.65*m.stam)*(m.regrip?.5:1),It=I+I_BRACOS,kp=(m.jog?140:m.st==='golpe'?140:m.st==='preparo'?100:60)*H.kp,kd=(m.jog?9:m.st==='golpe'?8:15)*H.kd;
  let ax=kp*wrap(m.tAz-m.az)-kd*m.waz,ae=kp*(m.tEl-m.el)-kd*m.wel;
  // golpe é balístico: o corpo empurra com tudo na direção do arco e não freia no alvo (passa através)
  if(m.st==='golpe'&&m.plan&&!m.plan.linear){const p=m.plan,da=wrap(p.fim[0]-p.ini[0]),de=p.fim[1]-p.ini[1],dl=hyp(da,de)||1;
   const ra=wrap(p.fim[0]-m.az),re=p.fim[1]-m.el,lat=(ra*de-re*da)/dl;   // desvio lateral do arco: corrige um pouco
   ax=da/dl*1e4-de/dl*lat*400;ae=de/dl*1e4+da/dl*lat*400}
  // músculo: no arranque a força cai com a velocidade (curva de Hill); para frear, o músculo aguenta mais (excêntrico)
  const wv=hyp(m.waz*Math.cos(m.el),m.wel),acel=ax*m.waz+ae*m.wel>0,amax=P.forca*alavanca(m.pgap)*m.fBraco*forcaCansada(m)*forcaDor(m)*fs*H.forca*(m.st==='golpe'?m.cadeia:1)/It*(acel?Math.max(.15,1-wv/W_MAX):1.3);
  const am=hyp(ax,ae);if(am>amax){ax*=amax/am;ae*=amax/am}
  m.esfArma=(m.esfArma||0)+Math.min(am,amax)*It/P.forca*dt;   // esforço: torque usado sobre o de um homem descansado; segurar a acha também conta
  ae-=gt*I/It*Math.cos(m.el);m.waz+=ax*dt;m.wel+=ae*dt;if(m.jog)jogFolego(m,wv,dt,wv>2&&acel);
  const lmax=P.forca*m.fBraco*forcaCansada(m)*forcaDor(m)*.93*fs/(P.massa+M_HASTE+6);m.vext+=Math.max(-lmax,Math.min(lmax,m.st==='golpe'&&m.plan&&m.plan.linear?1e4:kp*(m.tExt-m.ext)-kd*m.vext))*dt;
  {const dm=m.tMao-m.mao,lim=1.5*dt;if(Math.abs(dm)>1e-3){const nm=m.mao+Math.max(-lim,Math.min(lim,dm));if(!colide(m,m.az,m.el,m.ext,nm))m.mao=nm}}
  const naz=m.az+m.waz*dt,nel=Math.min(2.6,Math.max(-1.2,m.el+m.wel*dt)),nex=Math.min(.5,Math.max(-.25,m.ext+m.vext*dt));
  // vê o amigo no caminho do golpe (0,06 s à frente): segura o golpe
  if(m.st==='golpe'&&!m.hitThis){const f=colide(m,naz+m.waz*.06,nel+m.wel*.06,nex);if(f&&f.tipo==='corpo'&&f.o.team===m.team){m.st='volta';m.t=0;stats.segurou=(stats.segurou||0)+1}}
  const ns=Math.max(1,Math.ceil(Math.max(Math.abs(wrap(naz-m.az))*Math.cos(m.el),Math.abs(nel-m.el))*W1/.03+Math.abs(nex-m.ext)/.03));let c=null;
  for(let q=1;q<=ns;q++){const u=q/ns,qa=m.az+wrap(naz-m.az)*u,qe=m.el+(nel-m.el)*u,qx=m.ext+(nex-m.ext)*u;c=colide(m,qa,qe,qx);if(c)break;if(q<ns){m.az=qa;m.el=qe;m.ext=qx}}
  if(!c){m.az=naz;m.el=nel;m.ext=nex;m.toque=false;m.seg=shaft(m,m.az,m.el,m.ext);continue}m.seg=shaft(m,m.az,m.el,m.ext)
  // desliza pelo obstáculo se der para seguir num eixo só; senão para e quica
  if(c.tipo==='arma'&&m.st==='golpe'&&hyp(m.waz*Math.cos(m.el),m.wel)>2){bate(m,c);continue}  // devagar: escorrega pela outra haste  // no golpe não desliza: bate na outra arma e troca momento
  const noCaido=m.mata&&m.mataModo==='pe'&&((c.tipo==='caido'&&c.o===m.mata)||(c.tipo==='chao'&&chaoNoCaido(m.mata,c.p)));   // golpe no caído não escorrega: entra
  if((c.tipo!=='corpo'&&!noCaido)||m.st!=='golpe'){const e2=m.el+(nel-m.el)*.5,a2=m.az+wrap(naz-m.az)*.5;if(!colide(m,m.az,e2,m.ext)){m.el=e2;m.waz*=.3;m.seg=shaft(m,m.az,m.el,m.ext);continue}if(!colide(m,a2,m.el,m.ext)){m.az=a2;m.wel*=.3;m.seg=shaft(m,m.az,m.el,m.ext);continue}}
  bate(m,c)}}

// ---------- cadeia do corpo: pés, joelhos, quadril, tronco, braços ----------
// espaço para pisar (ninguém à frente) e pernas descansadas dão força; girar o tronco precisa de espaço dos lados
function cadeiaDe(m,so){let frente=1,lados=1;const fx=Math.sin(m.yaw),fz=Math.cos(m.yaw);
 for(const o of m.nb){if(o.down&&o.fall>=1)continue;const dx=o.x-m.x,dz=o.z-m.z,d=hyp(dx,dz);if(d>1.1)continue;const fr=(dx*fx+dz*fz)/d;
  if(fr>.5&&d<.95)frente=.3;else if(Math.abs(fr)<.6&&d<.8&&o.team===m.team)lados=.4}
 const pernas=frente*(.4+.6*m.stam)*Math.max(.2,m.equil),tronco=lados,c=.5+.35*pernas+.3*tronco;
 if(!so){m.pernas=pernas;m.tronco=tronco;m.cadeia=c}return c}
// molas do corpo: o quadril é mais rápido que o tronco, que é mais rápido que a lança — a sequência sai daí
// Mola amortecida com resposta analítica, estável mesmo em quadros longos.
function mola(m,k,v,alvo,K,dt){
 const w=Math.sqrt(K*((k==='hip'||k==='torc'?m.cargaFisica?.giro:m.respostaMuscular)??1)),a=.8*w,b=.6*w;
 const x=m[k]-alvo,u=m[v],e=Math.exp(-a*dt),c=Math.cos(b*dt),s=Math.sin(b*dt)/b;
 m[k]=alvo+e*(x*c+(u+a*x)*s);
 m[v]=e*(u*c-(a*u+w*w*x)*s);
}
// Estimativas de jogo em kg. Roupa e carga externa não integram a massa corporal.
function cargaCorporal(m){
 const corpo=75*(m.massa||1),roupa=25*cargaVestida(m);
 const objeto=m.sa?(ARMA1[m.sa.tipo]?.m||0):m.larga||m.arq?0:P.massa+M_HASTE;
 const escudo=m.esc?ESCUDO.m:0;
 const b=m.cargaFisica||(m.cargaFisica={});
 b.corpo=corpo;b.roupa=roupa;b.objeto=objeto;b.total=corpo+roupa+objeto+escudo;
 const energia=.65+.35*clampR(m.stam??1,0,1);
 b.pernas=energia*(m.fPerna??1)*(1-.28*(m.fadiga?.pernas||0));
 b.bracos=energia*(m.fBraco??1)*(1-.32*(m.fadiga?.bracos||0));
 const g=m.sa?.g||m.g;
 b.dist=g?Math.min(1,Math.hypot(g[0],g[2])):.2;
 // A contribuição da carga à inércia cresce com o quadrado da distância.
 b.inercia=.12*corpo+.15*roupa+objeto*b.dist*b.dist+escudo*.1;
 m.respostaMuscular=clampR((.55*b.pernas+.45*b.bracos)*13/b.inercia,.25,1.2);
 // Giro de quadril e tronco: inércia em volta do eixo vertical, com a arma onde ela está agora. Corpo ~1,1 kg·m² e placa
 // ~0,8 (estimados pelos segmentos); o braço estendido e a acha na horizontal somam mais que o corpo inteiro.
 let hx=g?g[0]:0,hz=g?g[2]:.2,propria=0;
 if(objeto){
  let dx,dz,cm,I;
  if(m.sa){const v=m.sa.v;dx=v?v[0]:0;dz=v?v[2]:0;cm=m.sa.tipo==='lanca'?.2:.1;I=.08*objeto}
  else{const ce=Math.cos(m.el);dx=Math.sin(m.az)*ce;dz=Math.cos(m.az)*ce;cm=centroAcha(m.mao||0)+m.ext;I=inercia(m.mao||0)-objeto*centroAcha(m.mao||0)**2}
  hx+=dx*cm;hz+=dz*cm;propria=I*(dx*dx+dz*dz);
 }
 b.inerciaGiro=.015*corpo+.032*roupa+.05*corpo*b.dist*b.dist+objeto*(hx*hx+hz*hz)+propria+escudo*.12;
 b.giro=clampR((.55*b.pernas+.45*b.bracos)*GIRO_REF/b.inerciaGiro,.25,1.2);
 return b;
}
const GIRO_REF=5;   // homem de placa com a acha em guarda
// dois escudos de frente um para o outro se encostam antes dos corpos
function escudoContraEscudo(a,b,dx,dz,d2){if(d2>.81||d2<1e-6)return 0;const d=Math.sqrt(d2),x=dx/d,z=dz/d,fa=Math.sin(a.yaw)*x+Math.cos(a.yaw)*z,fb=-Math.sin(b.yaw)*x-Math.cos(b.yaw)*z;return fa>.8&&fb>.8?.17:0}
function separarContato(a,b){
 const dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz,L=2*BODY_R+(a.esc&&b.esc?escudoContraEscudo(a,b,dx,dz,d2):0);
 if(d2>=L*L)return;
 const d=Math.sqrt(d2),nx=d?dx/d:1,nz=d?dz/d:0;
 const ma=a.cargaFisica.total,mb=b.cargaFisica.total;
 let excesso=L-d;
 // acabou de voltar do corpo físico, que deixa os homens mais juntos: abre o espaço aos poucos (senão saíam arremessados a 4 m/s)
 if(simT-Math.max(a.saiuT??-9,b.saiuT??-9)<1.5)excesso=Math.min(excesso,.006);
 const da=excesso*mb/(ma+mb),db=excesso-da;
 a.x-=nx*da;a.z-=nz*da;b.x+=nx*db;b.z+=nz*db;
 a.press+=excesso*2;b.press+=excesso*2;
}
function cargaVestida(m){return ({placa:1,malha:.65,gambeson:.3})[armDe(m)]||0}
// Uma única tentativa por desequilíbrio. A decisão aguarda o pouso do pé.
function tentarApoio(m,degrau=0){
 if(m.down||m.recupera||m.senta||m.ajoelha)return false;
 const v=hyp(m.vx,m.vz),x=v>.12?m.vx/v:Math.sin(m.yaw),z=v>.12?m.vz/v:Math.cos(m.yaw);
 m.recupera={x,z,v,degrau,t:0,pe:-1};
 m.tropeco=Math.max(m.tropeco||0,.65);
 registrarPessoa(m,'Tropeçou');
 return true;
}
function passoRecuperacao(m,dt){
 const r=m.recupera;
 if(!r)return;
 r.t+=dt;
 if(r.pe<0){
  // Redireciona o pé em balanço ou solta o que ficou para trás.
  const [a,b]=m.pes;
  r.pe=a.ar?0:b.ar?1:((a.p[0]-b.p[0])*r.x+(a.p[1]-b.p[1])*r.z<0?0:1);
  const f=m.pes[r.pe],lado=r.pe?1:-1,d=.22+.12*Math.min(2.6,r.v);
  f.de=f.p.slice();f.t=0;f.ar=true;f.fp0=f.fp||0;
  f.dur=.19+.09*(1-m.stam)+.07*(1-m.fPerna);
  f.para=limPasso(m,[m.x+d*r.x+lado*.14*r.z,m.z+d*r.z-lado*.14*r.x],m.pes[1-r.pe].p);
  r.destino=f.para;
  return;
 }
 const f=m.pes[r.pe];
 if(f.ar&&r.t<.55)return;
 const solo=altura(f.p[0],f.p[1]),lama=lamaEm(m.x,m.z);
 const desnivel=Math.max(r.degrau,Math.abs(solo-(m.hPe||0)));
 const erro=hyp(f.p[0]-r.destino[0],f.p[1]-r.destino[1]);
 const margem=.52*m.fPerna+.28*m.stam+.24*m.equil-.14*r.v-.27*lama-1.1*desnivel-.75*erro-.07*cargaVestida(m);
 m.recupera=null;
 if(f.ar||margem<0||m.equil<-.35){
  // O tropeço segue o impulso inicial mesmo se o corpo já freou.
  cair(m,'tropeco','consciente',null);
  m.fd=Math.atan2(r.x,r.z);m.velQueda=r.v;
  return;
 }
 m.equil=Math.max(m.equil,.42+.2*Math.min(1,margem));
 m.tropeco=.18;
 registrarPessoa(m,'Recuperou o equilíbrio');
}

function corpoAtivo(m,dt){const A=poseAlvo(m),lut=!!A,tw=m.tronco;
 let hT=0,tT=0,lT=0,pT=0,sT=0,jT=.12;
 if(A){hT=A.hip;tT=A.torc*(.4+.6*tw);lT=A.lean;pT=A.peso;sT=A.passo*(m.st==='golpe'?m.pernas:1);jT=A.joelho}
 if(m.tropeco>0){lT=-.25;jT=.35;sT=.6}
 mola(m,'hip','vh',hT,260,dt);mola(m,'torc','vt',tT,180,dt);mola(m,'lean','vl',lT,140,dt);mola(m,'peso','vp',pT,90,dt);mola(m,'passo','vs',sT,90,dt);mola(m,'joelho','vj',jT,60,dt);
 // equilíbrio: volta devagar; abaixo de 0,35 tropeça (fica vulnerável); abaixo de zero vai ao chão por um instante
 // centro de massa (corpo + acha, com a cabeça da acha pesada) contra a base dos pés: fora dela, perde o equilíbrio
 {const pz=.1*m.peso,sl=Math.sin(m.lean),b=m.cargaFisica||cargaCorporal(m);
  const mw=b.objeto,gz=m.sa?.g?.[2]??((m.g?.[2]??.2)+Math.cos(m.el)*Math.cos(m.az)*(centroAcha(m.mao||0)+m.ext));
  // Distribuição aproximada da roupa entre cabeça/tronco, braços e pernas.
  const mb=b.corpo*(SEG.tronco+SEG.cabeca)+.6*b.roupa;
  const ma=b.corpo*2*(SEG.braco+SEG.antebraco+SEG.mao)+.16*b.roupa;
  const ml=b.corpo*2*(SEG.coxa+SEG.perna+SEG.pe)+.24*b.roupa;
  const frente=.3+.35*m.passo,tras=-.36-.08*Math.max(0,-m.peso);
  const cz=(mb*(pz+.32*sl)+b.corpo*SEG.cabeca*.3*sl+ma*(pz+(m.sa?.g?.[2]??m.g?.[2]??.2)*.7)+ml*(frente+tras)/2+mw*gz)/(mb+ma+ml+mw);m.cmz=cz;
  const fora=Math.max(0,cz-frente-.06,tras-.06-cz);if(fora>0)m.equil-=dt*fora*25}
 m.equil=Math.min(1,m.equil+dt*.3*(.4+.6*m.stam)*(1-.5*lamaEm(m.x,m.z)));if(m.tropeco>0)m.tropeco-=dt;
 else if(m.equil<.35){m.tropeco=.5+Math.random()*.5;stats.tropecos=(stats.tropecos||0)+1;if(m.st!=='marcha')m.st='guarda';if(m.equil<-.35){cair(m,'tomba','consciente',null);stats.derrubados=(stats.derrubados||0)+1}else tentarApoio(m)}}
// ---------- vontade própria: cada um tem um papel e um jeito, e escolhe para onde ir ----------
const PAPEIS={linha:'segura a linha',cauteloso:'cauteloso',cacador:'caçador de brecha',duelista:'duelista',protetor:'protetor',lider:'líder'};
function sorteia(t){let r=Math.random();for(const[k,p]of t){if(r<p)return k;r-=p}return t[0][0]}
function temperamento(m,r){m.papel=r===0?sorteia([['linha',.55],['duelista',.15],['cacador',.12],['protetor',.12],['lider',.06]])
 :sorteia([['linha',.5],['cauteloso',.25],['protetor',.12],['cacador',.08],['lider',.05]]);
 m.duel=m.papel==='duelista';m.esp=.7+Math.random()*.4;m.alc=1.8+Math.random()*.5;m.gap=1+Math.random()*.4;
 m.reac=.08+Math.random()*.25;m.experiencia=clampR((.33-m.reac)/.25,0,1);m.agr=m.papel==='cauteloso'?.5+Math.random()*.3:.7+Math.random()*.7;m.dec=Math.random()*m.reac;
 if(m.papel==='lider')m.cdev+=.3;if(m.papel==='cauteloso')m.cdev-=.15}
function ligar(){
 // Preserva o primeiro da lista nos empates e nas colunas repetidas.
 const filas=[new Map(),new Map()],lideres=[[],[]];
 for(let i=0;i<men.length;i++){
  const m=men[i],lado=filas[m.team];
  if(!lado.has(m.rank))lado.set(m.rank,new Map());
  const fila=lado.get(m.rank);
  if(!fila.has(m.col))fila.set(m.col,i);
  if(m.papel==='lider')lideres[m.team].push(m);
 }
 for(const m of men){
  const lado=filas[m.team],fila=lado.get(m.rank);
  m.frente=men[lado.get(m.rank-1)?.get(m.col)]||null;
  const vizinho=Math.min(fila.get(m.col-1)??Infinity,fila.get(m.col+1)??Infinity);
  m.par=men[vizinho]||null;
  if(m.papel==='protetor'){
   let limite=4;
   for(const l of lideres[m.team]){
    const d=hyp(l.x-m.x,l.z-m.z);
    if(d<limite){limite=d;m.par=l}
   }
  }
 }
 fazAmigos(filas);
}
// ---------- amigos: laços entre vizinhos de formação ----------
// Cada par de vizinhos (lado a lado ou na mesma coluna) é amigo com 60% de chance: até 4 por homem, sempre dos dois lados.
// O sorteio sai do lugar dos dois, não de Math.random: a mesma formação tem sempre os mesmos amigos. Regra vinda do Anabasis;
// lá o medo extra por amigo que cai ou foge foi testado e desfeito (as linhas quebravam cedo demais), por isso aqui também não há.
const CHANCE_AMIGO=.6,ALIVIO_AMIGO=.07,RAIVA_FERIDO=.2,RAIVA_CAIDO=.6,RAIVA_SOME=20;
function fazAmigos(filas){
 for(const m of men)m.amigos=[];
 filas.forEach((lado,t)=>{for(const [r,fila] of lado)for(const [c,i] of fila)for(const [dr,dc] of [[0,1],[1,0]]){
  const j=lado.get(r+dr)?.get(c+dc);if(j===undefined)continue;
  let h=Math.imul(r*7919+c*104729+dr*31+t*1299709+17,2654435761);h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;
  if((h>>>0)/4294967296>=CHANCE_AMIGO)continue;
  men[i].amigos.push(men[j]);men[j].amigos.push(men[i]);
 }});
}
// amigos de pé, firmes e ao lado (1,5 m): até três contam
function amigosPerto(m){let n=0;for(const f of m.amigos)if(!f.down&&!f.flee&&hyp(f.x-m.x,f.z-m.z)<1.5)n++;return Math.min(3,n)}
// o amigo foi ferido ou caiu: quem viu (até 8 m, à frente dos olhos, ou colado nele) fica com raiva de quem fez isso
function amigoAtingido(o,autor,quanto,texto){
 if(stats.resultado||autor&&autor.team===o.team)return;
 for(const f of o.amigos){if(f.down||f.jog)continue;
  const dx=o.x-f.x,dz=o.z-f.z,d=hyp(dx,dz);if(d>8||d>1.6&&Math.cos(wrap(Math.atan2(dx,dz)-f.yaw-(f.viraCab||0)))<-.1)continue;
  f.irado=Math.min(1,f.irado+quanto);if(autor)f.vinga=autor;
  if(texto)registrarPessoa(f,texto,o);stats.raivaAmigo=(stats.raivaAmigo||0)+1;
 }
}
function vontade(m,fw){if(m.jog)return vontadeJog(m);const o=m.tgt;let dvx=0,dvz=fw*.9;m.obj='avança';
 if(m.arq&&m.arqFase==='atira'){m.obj='atira com o arco';const dx=m.hx-m.x,dz=m.hz-m.z,d=hyp(dx,dz);return d<.1?[0,0]:[dx/d*Math.min(1,d*2),dz/d*Math.min(1,d*2)]}
 if(m.resgata)return vontadeResgate(m);
 if(m.senta){m.obj='sentado, sem fôlego';return[0,0]}
 if(m.firme){const dx=m.firme[0]-m.x,dz=m.firme[1]-m.z,d=hyp(dx,dz);if(d<.2||(m.quieto||0)<.5){m.firme=null}else{m.obj='sai de cima dos corpos';return[dx/d*.6,dz/d*.6]}}
 if(m.caca&&!m.flee&&!m.mata)return vontadeCaca(m);
 if(m.flanco&&!m.flee&&!m.mata&&!(m.recua>0)){const v=vontadeFlanco(m);if(v)return v}
 if(m.uni&&!m.solto&&!m.flee&&!m.mata)return vontadeFormacao(m,fw);
 if(m.recua>0&&!m.flee&&!m.mata&&!(m.congela>0))return vontadeRecua(m);
 if(m.mata){m.obj='acaba com o caído';if(m.ajoelha)return[0,0];const q=lugarMata(m,m.mata),dx=q[0]-m.x,dz=q[1]-m.z,d=hyp(dx,dz);
  if(m.mataModo==='pe'){if(m.st==='preparo'||m.st==='golpe'||(m.sa&&m.sa.st!=='guarda'))return[0,0];const o_=m.mata,c=pontoCaido(o_,.7),R=m.sa?m.sa.tipo==='lanca'?1.25:WEAP[m.sa.tipo].D.L*.75+.35:1.0,px=Math.cos(o_.fd),pz=-Math.sin(o_.fd),sd=(m.x-c[0])*px+(m.z-c[2])*pz>0?1:-1,gx=c[0]+px*sd*R-m.x,gz=c[2]+pz*sd*R-m.z,g=hyp(gx,gz);   // ao lado do tronco, não nos pés
   return g<.12?[0,0]:[gx/g*Math.min(1.1,g*2.5),gz/g*Math.min(1.1,g*2.5)]}
  if(d<.3){ajoelhar(m);return[0,0]}return[dx/d*Math.min(1.3,d*2),dz/d*Math.min(1.3,d*2)]}
 if(m.flee){m.obj='foge';let ex=0,ez=0;for(const f of (m.nbi||m.nb))if(f.team!==m.team&&!f.down){const dx=m.x-f.x,dz=m.z-f.z,d2=dx*dx+dz*dz+.1;ex+=dx/d2;ez+=dz/d2}
  const en=hyp(ex,ez),vf=2.2*(.85+.5*m.fear)*(1-.35*(1-m.stam));return en>1e-3?[ex/en*vf,ez/en*vf]:[0,-fw*vf]}
 if(m.congela>0){m.obj='congelado';return[0,0]}
 const ir=(tx,tz,v)=>{const dx=tx-m.x,dz=tz-m.z,d=hyp(dx,dz);if(d<.15)return[0,0];return[dx/d*v*Math.min(1,d),dz/d*v*Math.min(1,d)]};
 const dd=o?Math.max(.001,hyp(o.x-m.x,o.z-m.z)):99,alcance=dd<m.alc+.6;
 // distância de trabalho própria: chega até o seu alcance, recua se ficou perto demais ou sem espaço
 const trabalho=()=>{if(!o)return[0,fw*.9];let w=dd>m.alc+.9?1.2:dd>m.alc+.2?.6:dd<m.alc-.35?-.6:0;if(m.aperto>0&&dd<m.alc+.2)w=-.6;if(m.encurr)w=Math.max(w,0);
  if(m.stam<.3&&!m.encurr&&dd<2.2){w=-.5;m.obj='recua p/ respirar'}const dx=o.x-m.x,dz=o.z-m.z;return[dx/dd*w,dz/dd*w]};
 if(m.uni&&m.uni.ataca)return vontadeAtaque(m,o,dd,alcance,trabalho);
 const p=m.papel,par=m.par&&!m.par.flee?m.par:null;
 // protetor: amigo caído vira lugar a defender; amigo ameaçado vira alvo
 if(p==='protetor'&&par){if(par.down&&par.fall>=1&&simT-par.tq<10){m.obj='guarda o caído';if(!alcance)return ir(par.x+(m.x>par.x?.7:-.7),par.z,1)}
  else if(!par.down){const amz=par.nb.find(e=>e.team!==m.team&&!e.down&&e.tgt===par&&(e.st==='preparo'||e.st==='golpe'));if(amz){m.tgt=amz;m.obj='defende o companheiro';return trabalho()}
   if(hyp(par.x-m.x,par.z-m.z)>1.3&&!alcance){m.obj='fica junto do companheiro';return ir(par.x+(m.x>par.x?.9:-.9),par.z,1)}}}
 // linha: segue o da frente na fila, a uma distância própria; só sai da fila para lutar quem está no alcance
 if((p==='linha'||p==='protetor'||p==='cauteloso')&&m.frente&&!m.frente.down&&!m.frente.flee&&!alcance){m.obj='segue o da frente';
  const f=m.frente,g=p==='cauteloso'?m.gap+.6:m.gap;return ir(f.x-Math.sin(f.yaw)*g,f.z-Math.cos(f.yaw)*g,1.5)}
 if(!o)return[0,fw*.9];
 if(p==='cauteloso'){m.obj='espera atrás';if(dd<2.5)return[-(o.x-m.x)/dd*.6,-(o.z-m.z)/dd*.6];if(dd>3.3)return trabalho();return[0,0]}
 if(p==='linha'||p==='lider'){m.obj=p==='lider'?'puxa a linha':'segura a linha';
  // não se afasta mais de 1,5 m da sua coluna
  const v=trabalho();if(Math.abs(m.x-m.hx)>1.5)v[0]+=(m.hx-m.x)*.8;return v}
 if(p==='cacador'&&dd>1.9&&dd<4&&o.tgt&&o.tgt!==m){m.obj='caça brecha';
  const fx=Math.sin(o.yaw),fz=Math.cos(o.yaw),sx=m.x-o.x,sz=m.z-o.z,lado=Math.sign(sx*fz-sz*fx)||1;return ir(o.x-fx*.9+fz*lado*1.1,o.z-fz*.9-fx*lado*1.1,1.3)}
 m.obj=o===m.vinga&&m.irado>.3?'vinga o amigo':p==='duelista'?'duela':'luta';return trabalho()}

function limiteAnimacao(tipo){
 return tipo==='adaga'?ADG.L+.75:tipo==='lanca'?2.45:WEAP[tipo].D.L+.85;
}

// Corrige só a velocidade desejada. O contato coletivo é resolvido depois.
// Reserva espaço também para quem não é o alvo. A fileira seguinte
// cede quando a da frente desacelera. Contatos físicos vêm depois.
function folgaColetiva(m,vx,vz){
 if(m.down||m.senta||m.ajoelha||m.congela>0||m.stun>0||m.resgata||m.recupera)return [vx,vz];
 const fx=Math.sin(m.yaw),fz=Math.cos(m.yaw);
 let cede=0,pressionado=false;
 for(const f of m.nbw){
  if(f.down)continue;
  const dx=f.x-m.x,dz=f.z-m.z,d2=dx*dx+dz*dz;
  if(d2<1e-8||d2>4.84)continue;
  const d=Math.sqrt(d2),x=dx/d,z=dz/d;
  const radial=vx*x+vz*z;
  if(f.team===m.team){
   if(m.flee||x*fx+z*fz<.68||d>1.55||deOutroGrupo(m,f))continue;
   const segue=Math.max(-.48,Math.min(.5,x*f.vx+z*f.vz));
   const teto=(d-(mesmaLinha(m,f)?m.uni.prof:1.14))*1.9+.6*segue;
   cede=Math.max(cede,radial-teto);
  }else{
   const raio=m.esc?.8:m.sa?Math.max(.72,m.alc-.14):Math.min(1.78,Math.max(1.16,(m.alc||1.6)-.14));
   if(!f.flee&&d<raio+.24)pressionado=true;
   const teto=Math.max(-1.05,(d-raio)*2.5);
   const corrige=Math.max(0,radial-teto);
   vx-=corrige*x;vz-=corrige*z;
  }
 }
 if(cede>0){
  const passo=Math.min(cede,Math.max(0,vx*fx+vz*fz+(pressionado?.62:0)))*(1-.5*clampR(P.pressao,0,1));
  vx-=passo*fx;vz-=passo*fz;
  if(passo>.3)m.obj=pressionado?'abre espaço':'freia';
 }
 // Sem contato, o espaçamento e o seguimento da fila podem frear,
 // mas não inverter a marcha. Preserva deslocamentos com destino próprio.
 if(!pressionado&&!m.flee&&!m.mata&&!m.firme&&!m.arq&&!(m.uni&&!m.solto)&&
    !(m.tropeco>0)&&m.obj!=='guarda o caído'&&m.obj!=='fica junto do companheiro'){
  const frente=vx*fx+vz*fz;
  if(frente<0){
   vx-=frente*fx;vz-=frente*fz;
   if(frente<-.1)m.obj='mantém posição';
  }

 }
 return [vx,vz];
}
// ---------- passo lateral e flanco ----------
// Em guarda, na distância da arma, ninguém fica plantado: anda de lado alguns passos, para, e anda de novo, cada um no seu tempo.
// Contra quem olha para outro, segue girando até sair do campo de visão dele. Quem guarda fileira só se mexe perto do seu lugar.
// Devolve a velocidade lateral (m/s); positivo = sentido (−z, x), em que o ângulo visto pelo adversário cresce.
function giroLateral(m,o,x,z,d,alvo,firme){
 const st=m.sa?m.sa.st:m.st,dt=1/30;m.giraF=false;
 if(d>alvo+.7||o.flee||m.stam<.2||m.fPerna<.5||m.press>.35||m.jog||seguraPosto(m)&&m.uni.modo||!(st==='guarda'||st==='marcha'||st==='volta')||emRiste(m)){m.giraL=0;return 0}
 const a=wrap(Math.atan2(-x,-z)-o.yaw),exp=m.experiencia??.5,livre=!firme&&o.tgt!==m;
 if(livre&&Math.abs(a)<2.3){   // ele está ocupado com outro: rodeia
  const s=m.giraL&&Math.abs(a)<.25?Math.sign(m.giraL):a>=0?1:-1;m.giraL=s;m.giraT=.4;m.giraF=true;if(m.giraO!==o&&stats){m.giraO=o;stats.rodeios=(stats.rodeios||0)+1}
  return s*(.6+.45*exp)*(.6+.4*m.stam)}
 m.giraT-=dt;
 if(m.giraT<=0){
  if(m.giraL){m.giraL=0;m.giraT=(.5+1.5*Math.random())*(1.35-.6*exp)*(1+.6*m.fear)}
  else{
   let s=Math.abs(a)>.3&&Math.random()<.75?Math.sign(a):Math.random()<.5?1:-1;
   if(firme){const p=slotPos(m),l=(p[0]-m.x)*-z+(p[1]-m.z)*x;if(Math.abs(l)>.22)s=Math.sign(l)}   // volta para o lado do seu lugar
   m.giraL=s;m.giraT=(firme?.3:.4)+.45*Math.random();if(stats)stats.laterais=(stats.laterais||0)+1}
 }
 return m.giraL*(firme?.42:.5+.35*exp)*(.6+.4*m.stam);
}
function regulaEspaco(m,vx,vz){
 m.giraV=0;
 if(m.down||m.flee||m.senta||m.ajoelha||m.resgata||m.mata||m.recupera||m.firme||
    m.congela>0||m.stun>0||m.tropeco>0||m.recua>0||m.arq&&m.arqFase==='atira')return [vx,vz];   // quem recua para respirar já sabe para onde vai
 let o=m.tgt;
 let d=o&&!o.down?hyp(o.x-m.x,o.z-m.z):Infinity;
 // A pessoa mais próxima pode ser outra que não a selecionada pela IA.
 for(const f of m.nb){
  if(f.team===m.team||f.down)continue;
  const r=hyp(f.x-m.x,f.z-m.z);
  if(r<d){o=f;d=r}
 }
 if(!o||d<.001||d>3.4)return [vx,vz];
 const x=(o.x-m.x)/d,z=(o.z-m.z)/d;
 const experiencia=clampR(m.experiencia??.5,0,1);
 const alvo=m.sa?m.alc:Math.max(1.28,m.alc||1.6);
 const firme=m.uni&&!m.solto;   // quem guarda a fileira não corre atrás de quem foge, nem de quem recua em ordem
 const foge=!(m.recua>0)&&(o.flee?!firme:!(o.recua>0)&&((o.vx||0)*x+(o.vz||0)*z)>.65);
 const margem=foge?.04:.12+.06*experiencia;
 const erro=d-alvo;
 const radial=vx*x+vz*z;
 let andar=radial;
 if(foge&&erro>margem)andar=Math.max(andar,Math.min(1.1,erro));
 if(erro<=margem)andar=Math.min(0,andar);
 else andar=Math.min(andar,2.1*(erro-margem));
 if(erro<-.09&&!m.encurr&&!foge&&!(m.esc&&mesmaFrente(m)))andar=Math.min(andar,-Math.min(.95,(-erro-.09)*2.6));
 if(m.recuoT>0)andar=Math.min(andar,radial);
 let lateral=vz*x-vx*z;
 // Mantém a escolha por alguns quadros para não trocar de lado a cada passo.
 const desvia=m.recuoT>0||erro<-.12||m.apara||m.sa?.st==='apara';
 const gira=giroLateral(m,o,x,z,d,alvo,firme);
 if((desvia||andar<0||gira)&&andar<=0&&!m.encurr||gira&&andar<.5){
  let tras=true,esq=true,dir=true;
  for(const f of m.nb){
   if(f===m||f===o||f.down)continue;
   const dx=f.x-m.x,dz=f.z-m.z;
   if(dx*dx+dz*dz>1.12)continue;
   if(dx*x+dz*z<-.32)tras=false;
   const l=dz*x-dx*z;
   if(l>.32)dir=false;
   if(l<-.32)esq=false;
  }
  if(!tras&&andar<0)andar=0;
  if(gira){const s=gira>0?dir:esq;if(s)lateral=gira;else{m.giraL=0;m.giraT=.2+.4*Math.random()}m.giraV=s?gira:0}
  if(!dir&&lateral>0||!esq&&lateral<0)lateral=0;
  if((!tras||m.recuoT>0||m.apara)&&Math.abs(lateral)<.15&&(esq||dir)){
   if(!(m.ladoAte>simT)||!dir&&m.ladoPasso>0||!esq&&m.ladoPasso<0){
    m.ladoPasso=!dir?-1:!esq?1:(m.idx%2?1:-1);m.ladoAte=simT+.42;
   }
   lateral=m.ladoPasso*(.28+.37*experiencia);
  }
 }
 if(gira&&Math.abs(lateral)>.2)m.obj=m.giraF?'procura o flanco':'passo lateral';
 else if(andar<-.1)m.obj='recua';
 else if(desvia&&Math.abs(lateral)>.2)m.obj='passo lateral';
 else if(Math.abs(erro)<=margem&&Math.abs(andar)<.05)m.obj='mantém distância';
 return [andar*x-lateral*z,andar*z+lateral*x];
}

// Desvio de terreno por sondagem local. A pressão ainda pode deslocar o corpo.
function evitaPilha(m,vx,vz){
 const v=hyp(vx,vz);
 if(!temPilha()||v<.08||m.resgata||m.mata||m.recupera||m.ajoelha)return [vx,vz];
 const x=vx/v,z=vz/v,base=m.hPe||0;
 const bloqueio=(a,b)=>Math.max(altura(m.x+a*.36,m.z+b*.36),altura(m.x+a*.7,m.z+b*.7))>base+.12;
 if(!bloqueio(x,z))return [vx,vz];
 for(const lado of [m.desvioPiso||1,-(m.desvioPiso||1)]){
  const a=.6*x-.8*z*lado,b=.6*z+.8*x*lado;
  if(bloqueio(a,b)||m.nb.some(f=>!f.down&&f!==m&&hyp(f.x-m.x-a*.5,f.z-m.z-b*.5)<.6))continue;
  m.desvioPiso=lado;m.obj='contorna obstáculo';
  return [a*v*.65,b*v*.65];
 }
 m.obj='espera passagem';
 const k=m.flee||m.press>.3?.35:0;
 return [vx*k,vz*k];
}

// ninguém anda de peito aberto para uma ponta de lança: quem a tem à frente do corpo para antes dela. Entra quem a desviou (a ponta já
// não está no caminho), quem é empurrado por trás, quem está furioso e, de vez em quando, quem se atreve
let haLanca=false;
function temePonta(m,vx,vz,dt){if(m.flee||m.encurr||m.tOusa>simT||m.press>.5)return[vx,vz];
 for(const o of m.nbi){const sa=o.sa;if(o.down||!o.seg||!sa||sa.tipo!=='lanca')continue;const T=o.seg[1],A=o.seg[0];if(T[1]<.55||T[1]>1.85)continue;
  const dx=T[0]-m.x,dz=T[2]-m.z,r=hyp(dx,dz);if(r>1.1||r<.12)continue;const ux=T[0]-A[0],uz=T[2]-A[2],l=hyp(ux,uz);if(l<1.4||(ux*-dx+uz*-dz)/(l*r)<.8)continue;   // aponta para mim?
  const x=dx/r,z=dz/r,v=vx*x+vz*z,teto=Math.max(-.5,(r-.5+.12*(m.agr-1))*2.2);if(v<=teto)continue;
  if(Math.random()<dt*(.05+.14*Math.max(0,m.agr-.7)+.08*(m.experiencia||0))*(1-m.fear)){m.tOusa=simT+.9;stats.ousou=(stats.ousou||0)+1;return[vx,vz]}
  vx-=(v-teto)*x;vz-=(v-teto)*z;m.obj='parado diante das pontas'}
 return[vx,vz]}

function autopreserva(m,dvx,dvz,dt){if(m.recuoT>0){
  const o=m.recuoAutor;
  m.recuoT=riscoDe(m,o)&&m.recuoDe===idAcao(o)?m.recuoT-dt:0;
 }
 if(m.senta||m.resgata||m.flee||m.congela>0||m.mata||m.ajoelha||m.larga&&!m.sa||m.arq&&m.arqFase==='atira')return[dvx,dvz];
 const furia=m.encurr||(m.wounds>.3&&m.fear<.12);
 if(!furia&&!(m.recuoT>0)&&(m.st==='guarda'||m.st==='volta'||m.st==='marcha')&&!(m.sa&&m.sa.st!=='guarda'&&m.sa.st!=='volta')){
  const a=ameaca(m)||ameacaMao(m),chave=a&&idAcao(a);if(a&&chave!==m.recuoDe&&((a.sa||a).t||0)>=(m.reac||.2)*.5){m.recuoDe=chave;m.recuoAutor=a;
   // vale pelo medo, pelo cansaço e pela pancada esperada; o empurrão de trás tira o espaço
   if(Math.random()<(P.espacoPessoal?.55+.22*(m.experiencia||0):.45)+.35*m.fear+.2*(1-m.stam)-.6*Math.min(1,m.press||0)-(m.esc?.45:0)){
    let bx=m.x-a.x,bz=m.z-a.z;const bn=hyp(bx,bz)||1;bx/=bn;bz/=bn;let livre=true,lx=-bz,lz=bx,lado=0,mais=true,menos=true;
    for(const f of m.nb){if(f===m||f===a)continue;const dx=f.x-m.x,dz=f.z-m.z,d=hyp(dx,dz);if(d>.9)continue;const tr=(dx*bx+dz*bz)/(d||1);if(tr>.5)livre=false;const l=(dx*lx+dz*lz)/(d||1);if(l>.5)mais=false;if(l<-.5)menos=false;lado+=(dx*lx+dz*lz)/(d*d+.1)}
    if(livre&&(!(mais||menos)||a.sa?.tg!=='furo'||(m.experiencia||0)<.55)){m.recuoV=[bx*1.5,bz*1.5];m.recuoT=.35;stats.recuos=(stats.recuos||0)+1}
    else if(mais||menos){const s_=!mais?-1:!menos?1:lado>0?-1:1;m.recuoV=[lx*s_*1.1+bx*.3,lz*s_*1.1+bz*.3];m.recuoT=.3;stats.saiLado=(stats.saiLado||0)+1}}}}
 if(m.recuoT>0){m.obj='recua do golpe';return[m.recuoV[0],m.recuoV[1]]}
 return[dvx,dvz]}

const PAR=[];
const VZ={cel:new Int32Array(0),ini:new Int32Array(0),ord:new Int32Array(0)};
function vizinhos(){const n=men.length;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;
 for(let i=0;i<n;i++){const m=men[i];m.idx=i;m.nn=m.nw=m.ni=0;if(!m.nbw)m.nbw=[];if(!m.nbi)m.nbi=[];if(m.x<x0)x0=m.x;if(m.x>x1)x1=m.x;if(m.z<z0)z0=m.z;if(m.z>z1)z1=m.z}
 if(!n)return;const c0=Math.floor(x0/4),r0=Math.floor(z0/4),nc=Math.floor(x1/4)-c0+1,nr=Math.floor(z1/4)-r0+1,nC=nc*nr;
 if(VZ.cel.length<n){VZ.cel=new Int32Array(n*2);VZ.ord=new Int32Array(n*2)}if(VZ.ini.length<nC+1)VZ.ini=new Int32Array((nC+1)*2);
 const cel=VZ.cel,ini=VZ.ini,ord=VZ.ord;ini.fill(0,0,nC+1);
 for(let i=0;i<n;i++){const m=men[i],c=(Math.floor(m.x/4)-c0)*nr+Math.floor(m.z/4)-r0;cel[i]=c;ini[c+1]++}
 for(let c=0;c<nC;c++)ini[c+1]+=ini[c];const pos=ini.slice(0,nC);for(let i=0;i<n;i++)ord[pos[cel[i]]++]=i;
 for(let i=0;i<n;i++){const a=men[i],cx=Math.floor(a.x/4)-c0,cz=Math.floor(a.z/4)-r0;
  for(let gx=cx-1;gx<=cx+1;gx++){if(gx<0||gx>=nc)continue;for(let gz=cz-1;gz<=cz+1;gz++){if(gz<0||gz>=nr)continue;const c=gx*nr+gz;
   for(let q=ini[c],e=ini[c+1];q<e;q++){const j=ord[q];if(j<=i)continue;const b=men[j],dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz;if(d2<16){a.nb[a.nn++]=b;b.nb[b.nn++]=a;if(a.team!==b.team){a.nbi[a.ni++]=b;b.nbi[b.ni++]=a}if(d2<6.76||d2<9&&(a.esc||b.esc)||a.esc&&b.esc){a.nbw[a.nw++]=b;b.nbw[b.nw++]=a}}}}}}
 // as listas são as mesmas do passo anterior, só cortadas no tamanho novo (criar listas a cada passo enchia a memória de lixo)
 for(let i=0;i<n;i++){const m=men[i];if(m.nb.length!==m.nn)m.nb.length=m.nn;if(m.nbw.length!==m.nw)m.nbw.length=m.nw;if(m.nbi.length!==m.ni)m.nbi.length=m.ni}}
function passoCorpos(dt){
 for(const m of men)if(!m.down||m.fall<=.5)cargaCorporal(m);
 // vizinhos por grade de 4 m (antes era todo mundo contra todo mundo): nb até 4 m (decisões), nbw até 2,6 m (colisão da acha)
 // grade em vetores (ordenação por contagem, estável): mesma vizinhança e mesma ordem de antes, sem Map
 vizinhos();
 // física em níveis: quem não tem inimigo de pé a 3,5 m, não está golpeando nem se recuperando há 1 s fica "calmo":
 // o corpo continua com contato, empurrão e aperto normais; só a acha deixa de ser integrada a 120 Hz com colisão
 // (vai para a posição de marcha/guarda) — volta ao normal assim que alguém chega perto
 for(const m of men){if(m.down){m.calmo=false;m.calmoT=0;continue}let ag=!!m.jog||m.st==='preparo'||m.st==='golpe'||m.st==='volta'||!!m.sa||m.larga||(m.trans&&m.trans.t<m.trans.dur)||m.tropeco>0||m.stun>0||!!m.mata;
  if(!ag)for(const f of (m.nbi||m.nb)){if(f.team!==m.team&&!f.down){const dx=f.x-m.x,dz=f.z-m.z;if(dx*dx+dz*dz<12.25){ag=true;break}}}
  if(ag){m.calmoT=0;m.calmo=false}else{m.calmoT=(m.calmoT||0)+dt;m.calmo=P.niveis!==false&&m.calmoT>1}}
 for(const m of men)if(m.sa&&!m.down){m.folgado=!m.jog;if(m.folgado)for(const f of (m.nbi||m.nb))if(f.team!==m.team&&!f.down){const dx=f.x-m.x,dz=f.z-m.z;if(dx*dx+dz*dz<9){m.folgado=false;break}}}   // ninguém a 3 m: a arma em guarda anda um passo por quadro
 for(const m of men){if(m.flash>0)m.flash-=dt;
  if(m.trans)m.trans.t+=dt;olhaTras(m,dt);passoDor(m,dt);sangrar(m,dt);
  if(m.down){passoChao(m,dt);continue}
  if(m.vento>0)m.vento-=dt;if(m.sangue<.6){m.ko=999;cair(m,'desaba',m.sangue<.5?'morto':'ko',null);continue}
  m.h=humor(m);pegada(m,dt);m.t+=m.st==='preparo'&&m.regrip?0:dt;m.cool-=dt;if(m.stun>0){m.stun-=dt;if(m.st!=='marcha')m.st='guarda'}
  alvoAngulos(m);const err=hyp(wrap(m.tAz-m.az),m.tEl-m.el)+Math.abs(m.tExt-m.ext)*2;   // alvo do estado atual (antes usava o da guarda e o recuo era pulado)
  if(m.st==='preparo'&&(m.t>.75||err<.25)&&m.plan&&!m.plan.linear&&hyp(wrap(m.plan.fim[0]-m.az)*Math.cos(m.el),m.plan.fim[1]-m.el)<.9){m.st='volta';m.t=0;stats.semEspaco++;m.semEsp=(m.semEsp||0)+.5}   // não conseguiu recuar a acha: não dá golpe sem força
  else if(m.st==='preparo'&&!m.regrip&&(m.t>.75||err<.25)){m.st='golpe';m.t=0;cadeiaDe(m);const f=m.pernas*(m.plan&&m.plan.linear?1.3:1);if(f>.6&&!P.espacoPessoal){m.vx+=Math.sin(m.yaw)*1.1*f;m.vz+=Math.cos(m.yaw)*1.1*f}}
  else if(m.st==='golpe'&&(m.t>.6||passou(m))){m.st='volta';m.t=0;if(!m.hitThis&&!m.toque)m.equil-=.12+.4*(m.cadeia-.5)}
  else if(m.st==='volta'&&m.t>.45){m.st='guarda';m.cool=(.3+Math.random()*.8)*(1+.5*(1-m.stam)+.5*m.fear)/(m.agr*(1+.8*furiaDe(m)))}
  if(m.senta)m.stam=Math.min(1,m.stam+dt*.05*P.folego);
  if((m.st==='guarda'||m.st==='marcha')&&!(P.lamaCansa&&lamaEm(m.x,m.z)>0&&hyp(m.vx,m.vz)>.3))m.stam=Math.min(1,m.stam+dt*.05*P.folego);
  corpoAtivo(m,dt);if(m.down)continue;alvoAngulos(m);
  const fw=m.team?-1:1;if(m.resgata)arrastaAmigo(m,dt);let[dvx,dvz]=stats.resultado?depoisDaBatalha(m):vontade(m,fw);if(!stats.resultado&&P.autopreserva!==false&&!m.jog){const r=autopreserva(m,dvx,dvz,dt);dvx=r[0];dvz=r[1]}
  if(!m.flee){dvx*=m.h.vel;dvz*=m.h.vel}if(m.vMarcha==null&&!m.jog){const k=andarDe(m).vel;dvx*=k;dvz*=k}dvx*=m.fPerna;dvz*=m.fPerna;{const l=lamaEm(m.x,m.z);if(l>0){dvx*=1-.45*l;dvz*=1-.45*l;m.stam=Math.max(0,m.stam-dt*hyp(m.vx,m.vz)*.012*l/P.folego)}}
  {const hh=m.hPe||0;if(hh>.05){const k=Math.max(.3,1-hh*1.3);dvx*=k;dvz*=k}
  if(PILHA&&m.pes){const sobe=Math.max(m.pes[0].ar?m.pes[0].h1||0:m.pes[0].solo||0,m.pes[1].ar?m.pes[1].h1||0:m.pes[1].solo||0)-hh;if(sobe>.04){const k=Math.max(.45,1-sobe*2);dvx*=k;dvz*=k}}   // espera a perna erguer o corpo   // pisa em corpos: devagar, procurando apoio
   const sp=hyp(m.vx,m.vz);if(sp>.5){const sb=altura(m.x+m.vx*.35,m.z+m.vz*.35)-hh;if(!m.recupera&&!(m.tropeco>0)&&sb>.15&&Math.random()<dt*sp*sb*(m.flee?1.2:.5)){stats.tropecoCorpo=(stats.tropecoCorpo||0)+1;tentarApoio(m,sb)}}}if(m.congela>0){dvx*=.1;dvz*=.1}
  if(m.recupera){dvx*=.25;dvz*=.25}
  if(m.aperto>0)m.aperto-=dt;
  // amigo logo à frente no caminho: não empurra às cegas, só com a pressão ajustável (o esmagamento continua possível)
  // tempo de seguimento constante (Seyfried et al. 2005/2009: 1/ρ = a + b·v, a ≈ 0,36 m, b ≈ 1 s): a velocidade cai com a folga até
  // o da frente; com placa o corpo ocupa ~0,6 m. Além disso só empurra com a fração 'pressao' do que queria (urgência aumenta)
  const vd=hyp(dvx,dvz);if(vd>.3&&!m.flee&&!m.jog){let vmax=vd;for(const f of m.nb){if(f.team!==m.team||f.down)continue;const fx=f.x-m.x,fz=f.z-m.z,fd=hyp(fx,fz);
   if(fd<2.5&&(fx*dvx+fz*dvz)/(fd*vd)>.7){const fv=Math.max(0,(f.vx*dvx+f.vz*dvz)/vd);vmax=Math.min(vmax,Math.max(0,(fd-.62)/1.0)+fv*.5)}}
   if(vmax<vd){const k=(vmax+P.pressao*(m.urg>1?1.5:1)*(vd-vmax))/vd;dvx*=k;dvz*=k}}
  // espaço para o braço: afasta-se de amigos colados dos lados
  if(!m.flee&&!m.jog)for(const f of m.nb){if(f.team!==m.team||f.down)continue;const fx=m.x-f.x,fz=m.z-f.z,fd=hyp(fx,fz),br=mesmaLinha(m,f)?Math.min(.85,m.uni.esp):.85;if(fd<br&&fd>1e-3){dvx+=fx/fd*(br-fd)*2;dvz+=fz/fd*(br-fd)*2}}
  if(P.espacoPessoal&&!stats.resultado&&!m.jog){
   [dvx,dvz]=regulaEspaco(m,dvx,dvz);
   if(haLanca)[dvx,dvz]=temePonta(m,dvx,dvz,dt);
   [dvx,dvz]=folgaColetiva(m,dvx,dvz);
   if(temPilha())[dvx,dvz]=evitaPilha(m,dvx,dvz);
  }
  if(stats.resultado){
   if(!aptoReuniao(m)&&!m.resgata)dvx=dvz=0;
   else if(!m.destino&&temPilha()&&clareira(m.x,m.z)){
    const v=evitaPilha(m,dvx,dvz);
    if(v[0]||v[1]){dvx=v[0];dvz=v[1]}
   }
  }
  if(m.stun>0){dvx*=.2;dvz*=.2}
  // monte alto demais vira parede: não se sobe mais de ~45 cm de uma vez
  {const d=hyp(dvx,dvz);if(d>.05){const ux=dvx/d,uz=dvz/d;if(altura(m.x+ux*.3,m.z+uz*.3)-(m.hPe||0)>.45){dvx-=ux*d;dvz-=uz*d;if(hyp(m.vx,m.vz)>.1){const vn=m.vx*ux+m.vz*uz;if(vn>0){m.vx-=ux*vn;m.vz-=uz*vn}}}}}
  m.qdx=dvx;m.qdz=dvz;   // para onde ele quer ir (o corpo físico segue isto, não a velocidade que o empurrão lhe deu)
  let ax=dvx-m.vx,az=dvz-m.vz;const am=hyp(ax,az),lim=3*dt*(1-.5*lamaEm(m.x,m.z))*clampR(104*m.cargaFisica.pernas/m.cargaFisica.total,.3,1.2);if(am>lim){ax*=lim/am;az*=lim/am}m.vx+=ax;m.vz+=az;
  const o=m.tgt,sp=hyp(m.vx,m.vz),cM=m.resgata?pontoCaido(m.resgata,.8):m.mataModo==='pe'&&m.mata?pontoCaido(m.mata,.7):null,face=m.jog?jogRumo(m):cM?Math.atan2(cM[0]-m.x,cM[2]-m.z):m.flee&&sp>.3?Math.atan2(m.vx,m.vz):o&&hyp(o.x-m.x,o.z-m.z)<4?Math.atan2(o.x-m.x,o.z-m.z):m.uni&&!m.solto?m.uni.yaw:sp>.3?Math.atan2(m.vx,m.vz):m.yaw;
  const gmax=(m.st==='golpe'?1.2:m.h.giro),yt=Math.max(-gmax,Math.min(gmax,wrap(face-m.yaw)*6));m.yv+=Math.max(-14*dt,Math.min(14*dt,yt-m.yv));m.yaw+=m.yv*dt;
  m.ox=m.x;m.oz=m.z;m.x+=m.vx*dt;m.z+=m.vz*dt;m.press=0}
 // contato duro entre corpos (o aperto nasce daqui)
 {let np=0;for(const a of men){if(a.down&&a.fall>.5)continue;for(const b of a.nbw){if(b.idx<a.idx||b.down&&b.fall>.5)continue;
   const dx=b.x-a.x,dz=b.z-a.z;if(dx*dx+dz*dz<1.44){PAR[np++]=a;PAR[np++]=b}}}   // 1,2 m: mais que o dobro do alcance do contato; em 4 voltas ninguém anda tanto
  PAR.length=np;for(let it=0;it<4;it++){contatoCaidos();for(let i=0;i<np;i+=2)separarContato(PAR[i],PAR[i+1])}}
 contatoCaidos();for(const m of men){if(m.down)continue;const mv=Math.abs(m.x-(m.lx||0))+Math.abs(m.z-(m.lz||0))+Math.abs(wrap(m.yaw-(m.lyaw||0)));
  if(!stats.resultado&&!m.calmo&&!(m.larga&&m.sa)&&(mv>.01||((m.idx+frameN)&1))){liberar(m);m.lx=m.x;m.lz=m.z;m.lyaw=m.yaw}}   // parado: confere em quadros alternados
 // velocidade vem do deslocamento, mas empurrão de contato não vira arremesso: limite de corrida de homem armado (~4 m/s)
 for(const m of men){if(m.down)continue;m.vx=(m.x-m.ox)/dt;m.vz=(m.z-m.oz)/dt;{const v=hyp(m.vx,m.vz);if(v>4||!isFinite(v)){const k=isFinite(v)?4/v:0;m.vx*=k;m.vz*=k}}m.press=Math.min(1,m.press);m.stam=Math.max(0,m.stam-m.press*dt*.06/P.folego)}}

// caídos são obstáculos no chão: quem está de pé contorna; quem cai não cai dentro de outro caído
// corpo caindo bate em quem está de pé e escora nele (os dois se empurram um pouco); deitados não empurram: empilham (montaPilhas)
function contatoCaidos(){const R=.32;
 for(const c of men){if(!c.down||c.chao!=='cai'||c.fall<.3)continue;const[c0,c1]=caidoSeg(c),mid=[(c0[0]+c1[0])/2,0,(c0[2]+c1[2])/2];
  for(const m of c.nbw){if(m.down||m.mata===c)continue;const ex=c1[0]-mid[0],ez=c1[2]-mid[2],t=Math.max(0,Math.min(1,((m.x-mid[0])*ex+(m.z-mid[2])*ez)/(ex*ex+ez*ez))),dx=m.x-mid[0]-ex*t,dz=m.z-mid[2]-ez*t,d=hyp(dx,dz);
   if(d<R&&d>1e-6){const q=Math.min(R-d,.02);m.x+=dx/d*q*.6;m.z+=dz/d*q*.6;c.x-=dx/d*q*.4;c.z-=dz/d*q*.4;m.equil-=q*.5}}}}
let frameN=0;
// Vitória confirmada pelo campo inteiro, com tolerância a quedas e fugas breves.
function verificarResultado(dt){
 if(P.fimLuta===false||stats.resultado)return;
 let ativos=0,lados=0;
 for(const m of men){
  lados|=1<<m.team;
  if(!m.down&&!m.flee)ativos|=1<<m.team;
 }
 if(lados!==3||ativos===3){stats.fimT=0;return}
 if(stats.candidato!==ativos){stats.candidato=ativos;stats.fimT=0}
 stats.fimT+=dt;
 if(stats.fimT<4)return;
 const time=ativos-1;
 stats.resultado={time,reunidos:0,aptos:0};
 for(const m of men){
  m.posBatalha=true;m.caca=m.vinga=m.flanco=null;m.recua=0;
  if(m.mata)terminaMata(m);
  m.tgt=m.foe=m.apara=m.plan=null;m.recuoT=0;
  if(m.down)continue;
  m.st='marcha';m.solto=true;
  if(m.sa){m.sa.st='guarda';m.sa.o=null}
  if(m.arq)m.arqFase='luta';
 }
}
function aptoReuniao(m){
 return !m.down&&!m.senta&&!m.resgata&&!m.recupera&&!m.ajoelha&&m.stam>.28&&
  m.sangue>.72&&m.wounds<.55&&m.fPerna>.55&&!(m.stun>0||m.tropeco>0||m.vento>0);
}
function clareira(x,z){
 if(!temPilha())return true;
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)
  if(altura(x+i*.2,z+j*.2)>.04)return false;
 return true;
}
function organizarReuniao(){
 const r=stats.resultado;
 if(!r||r.time<0)return;
 const grupo=men.filter(m=>m.team===r.time&&aptoReuniao(m));
 r.aptos=grupo.length;r.reunidos=0;
 if(!grupo.length)return;
 const sentido=r.time?1:-1;
 if(!r.centro){
  const x=grupo.reduce((a,m)=>a+m.x,0)/grupo.length;
  const z=grupo.reduce((a,m)=>a+m.z,0)/grupo.length;
  r.centro=[x,z+sentido*4];r.colunas=Math.ceil(Math.sqrt(grupo.length*2));
  r.lugares=new Set();
 }
 // Um lugar por pessoa. Guarda a reserva enquanto a pessoa se recupera.
 const [cx,cz]=r.centro,n=r.colunas;
 let i=0;
 for(const m of grupo){
  if(m.destino&&!clareira(m.destino.x,m.destino.z)){
   r.lugares.delete(m.destino.i);m.destino=null;
  }
  if(!m.destino){
   for(;i<men.length*4+100;i++){
    if(r.lugares.has(i))continue;
    const x=cx+(i%n-(n-1)/2)*1.18,z=cz+sentido*Math.floor(i/n)*1.24;
    if(!clareira(x,z))continue;
    m.destino={x,z,i};r.lugares.add(i++);break;
   }
  }
  if(m.destino&&hyp(m.x-m.destino.x,m.z-m.destino.z)<.38)r.reunidos++;
 }
}
// Caminho local em torno de uma pilha. Calculado só quando o próximo
// trecho está bloqueado. Guarda os pontos até percorrê-los.
function rotaReuniao(m,destino){
 const passo=.4,largura=31,origem=480;
 const fila=[origem],pai=new Int16Array(largura*largura).fill(-1);
 pai[origem]=origem;
 const ponto=i=>[m.x+(i%largura-15)*passo,m.z+(Math.floor(i/largura)-15)*passo];
 let fim=origem,melhor=Infinity;
 for(let j=0;j<fila.length;j++){
  const i=fila[j],[x,z]=ponto(i);
  const d=hyp(x-destino.x,z-destino.z);
  if(d<melhor){melhor=d;fim=i}
  if(d<.3)break;
  for(const k of [i-1,i+1,i-largura,i+largura]){
   if(k<0||k>=pai.length||pai[k]!==-1||Math.abs(k%largura-i%largura)>1)continue;
   const [a,b]=ponto(k);
   pai[k]=i;
   if(clareira(a,b))fila.push(k);
  }
 }
 const rota=[];
 for(let i=fim;i!==origem;i=pai[i])rota.push(ponto(i));
 return rota;
}
function proximoTrecho(m,a){
 if(!temPilha()||!clareira(m.x,m.z))return null;
 const dx=a.x-m.x,dz=a.z-m.z,d=hyp(dx,dz);
 if(d<.38)return null;
 if(a.rota?.length){
  const p=a.rota.at(-1);
  if(hyp(p[0]-m.x,p[1]-m.z)<.23)a.rota.pop();
  else if(!clareira(...p))a.rota=null;
 }
 if(!a.rota?.length){
  const k=Math.min(1,.55/d);
  if(clareira(m.x+dx*k,m.z+dz*k))return null;
  if(!(simT<a.tentar)){
   a.rota=rotaReuniao(m,a);
   a.tentar=simT+.6;
  }
 }
 return a.rota?.at(-1)||[m.x,m.z];
}
function depoisDaBatalha(m){
 if(m.resgata)return vontadeResgate(m);
 if(!aptoReuniao(m)){m.obj='descansa';return [0,0]}
 if(m.team!==stats.resultado.time){m.obj='deixa o campo';return [0,m.team?.85:-.85]}
 const a=m.destino;
 if(!a)return [0,0];
 const ponto=proximoTrecho(m,a);
 const dx=(ponto?ponto[0]:a.x)-m.x,dz=(ponto?ponto[1]:a.z)-m.z,d=hyp(dx,dz);
 if(!ponto&&d<.22&&clareira(m.x,m.z)){m.obj='reunido';return [0,0]}
 m.obj=ponto?(d?'contorna obstáculo':'espera passagem'):'reagrupa';
 const v=(ponto?.87:Math.min(1.15,d*1.7))/(d||1);
 return [dx*v,dz*v];
}
// A ordem das fases e a ordem dos soldados determinam o consumo de sorteios.
function passoDecisoes(dt){
 verificarResultado(dt);
 if(!stats.resultado)for(const m of men){if(m.down)continue;m.dec+=dt;if(m.dec>=m.reac){decide(m,m.dec);m.dec=0}}
 for(const m of men)if(m.jog&&!m.down){jogAgarra(m,dt);jogPegada(m)}   // o jogador não espera o tempo de reação da IA
}
function passoFormacoes(dt){
 montaPilhas(dt);
 if(stats.resultado)organizarReuniao();
 else{passoUnidades(dt);passoAmbiente(dt)}
}
function passoFisico(dt){
 passoCorpos(dt);
 if(stats.resultado)return;
 const n=Math.max(1,Math.ceil(dt/(1/120)));
 frameN++;nSub=n;
 for(let k=0;k<n;k++)subpasso(dt/n,k);
 if(haOrdem)pontaFirme(dt);
}
function passoLocomocao(dt){
 for(const m of men){
  if(!m.fis)passoPes(m,dt);
  if(!m.down)m.wph=(m.wph+hyp(m.vx,m.vz)*dt/1.62)%1;
 }
}
function passoCaixa(dtReal){
 const dt=dtReal*P.tempo;
 if(dt<=0)return;
 simT+=dt;
 passoDecisoes(dt);
 passoFormacoes(dt);
 passoFisico(dt);
 for(const e of eventos)e.t+=dtReal;
 eventos=eventos.filter(e=>e.t<3);
 passoLocomocao(dt);
}

// pose desenhada a partir do estado físico
function poseDe(m){let p=m.down?poseChao(m):poseBase(m);if(m.down&&m.hBase&&m.chao!=='rendido'){
  p.ry=(p.ry||0)+m.hBase;
  if(m.chao==='arrasta')for(const h of [p.hRb,p.hLb])if(h)h[1]+=m.hBase;
 }
 if(m.trans&&m.trans.t<m.trans.dur){const u=m.trans.t/m.trans.dur;const a=m.trans.from;
  // Ao mudar de referencial, interpola as duas mãos no espaço do corpo.
  let ta,tb;
  for(const k of ['hR','hL']){
   const alvo=k+'b';
   if(a[k]&&!a[alvo]&&p[alvo])a[alvo]=M4.p(ta||(ta=bake(a).M[13]),a[k]);
   if(p[k]&&!p[alvo]&&a[alvo])p[alvo]=M4.p(tb||(tb=bake(p).M[13]),p[k]);
  }
  // Ao levantar, a pose de partida tem mãos livres e o destino só traz
  // a haste. Resolver os dois punhos antes de interpolar evita saltar à guarda.
  if(!m.down&&simT-m.tErgueu<m.trans.dur&&seguraHaste(p)&&a.hL&&a.hR){
   const M=bake(p).M;
   ta=ta||bake(a).M[13];
   for(const [k,b] of [['hR',5],['hL',7]]){
    a[k+'b']=M4.p(ta,a[k]);
    p[k+'b']=M4.p(M[b],[0,-LB,0]);
   }
  }
  const roll=a.roll+wrap(p.roll-a.roll);
  p=mistura(a,p,u*u*(3-2*u));
  if(Number.isFinite(roll))p.roll=a.roll+(roll-a.roll)*u*u*(3-2*u)}
 if(m.larga&&m.armaChao&&m.trans&&m.trans.t<m.trans.dur)Object.assign(p,armaNoChao(m));
 // perda de sangue: curva o tronco e cambaleia; a mão livre aperta a ferida que mais sangra
 if(!m.down&&m.sangue<.85){const fr=.85-m.sangue;p.tp=(p.tp||0)+fr*.9;p.ty=(p.ty||0)+Math.sin(simT*1.7+(m.idx||0))*fr*.6}
 poseToque(m,p);
 if(m.down){p.noChao=true;p.protegerTorax=P.espacoPessoal}
 if(m.down&&(m.chao==='levanta'||m.queda==='frente'&&(m.chao==='consciente'||m.chao==='cai'&&m.depois==='consciente')))p.piso=m.hBase||0;
 if(m.resgata&&m.pux&&!m.down)posePuxa(m,p);
 if(m.down&&P.apoios&&!m._nu&&m.apC?.D&&m.apC.tq===m.tq&&m.chao!=='rendido')p.ced=m.apC.D;
 if(m.down&&!m._nu&&m.puxadoPor&&m.puxadoPor.pux)ergueGola(m,p);
 if(m.equipamento){
  p.semAcha=m.equipamento!=='acha';p.semEspada=m.equipamento!=='espada';
  p.semAdaga=m.equipamento!=='adaga';p.temMalho=m.equipamento==='malho';
  if(m.esc||m.escChao||m.lcChao){poseEscudo(m,p);if(m.equipamento==='lanca')p.semEspada=false}
 }
 if(m.arq){p.semAcha=true;p.temMalho=!m.semMalho&&!(m.sa&&m.sa.tipo==='malho'&&m.sa.sacada);if(m.arqFase==='atira'&&!m.down)poseArco(m,p)}return p}
function poseBase(m){const p=poseFerido(m,poseDePe(m));if(m.hPe)p.ry=(p.ry||0)+m.hPe;return p}
// O ciclo vem dos contatos. O atraso do tórax é um filtro no tempo da
// simulação, não uma segunda fase independente calculada pelo renderizador.
function coordenaPasso(m,dt,sp,fc){
 const a=m.pes[0],b=m.pes[1],f=a.ar?a:b.ar?b:null;
 const livre=m.st==='marcha'||m.flee;
 const ganho=clampR((sp-.06)/.72,0,1)*(livre?1:m.st==='guarda'?.66:.34);
 const correr=livre?clampR((sp-1.5)/1.25,0,1):0;
 const apoio=f?(a.ar?1:-1)*Math.sin(Math.PI*f.t/f.dur):0;
 const frente=clampR((fc[1][2]-fc[0][2])/.53,-1,1);
 const g=m.ciclo||(m.ciclo={giro:0,torax:0,carga:0,alto:0,corrida:0,ritmo:0,rumo:1,
  vx:m.vx,vz:m.vz,lateral:0,longitudinal:0,flexao:0});
 // Aceleração no mundo antes de projetar no corpo. Girar parado não gera impulso.
 if(dt>0){
  const ax=(m.vx-g.vx)/dt,az=(m.vz-g.vz)/dt;
  const c=Math.cos(m.yaw),s=Math.sin(m.yaw);
  const ganhoCorpo=livre?Math.min(1,Math.max(sp,hyp(g.vx,g.vz))/.65):0;
  g.vx=m.vx;g.vz=m.vz;
  const lat=clampR((ax*c-az*s)/9.81,-.42,.42)*ganhoCorpo;
  const lon=clampR((ax*s+az*c)/9.81,-.55,.42)*ganhoCorpo;
  const resposta=1-Math.exp(-dt*10);
  g.lateral+=(lat-g.lateral)*resposta;
  g.longitudinal+=(lon-g.longitudinal)*resposta;
  const abaixar=.075*Math.max(0,-g.longitudinal)+.025*Math.abs(g.lateral);
  g.flexao+=(abaixar-g.flexao)*(1-Math.exp(-dt*14));
 }
 const k=1-Math.exp(-dt*18),l=1-Math.exp(-dt*12);
 g.giro+=(frente*ganho-g.giro)*k;
 g.torax+=(g.giro-g.torax)*l;
 g.carga+=(apoio*ganho-g.carga)*k;
 g.alto+=((apoio*apoio-.5)*ganho-g.alto)*k;
 g.corrida+=(correr-g.corrida)*l;
 g.ritmo+=(ganho-g.ritmo)*l;
 g.rumo+=((sp>.05?(m.vx*Math.sin(m.yaw)+m.vz*Math.cos(m.yaw))/sp:1)-g.rumo)*l;
}
function cadeiaPasso(m,p){
 const g=m.ciclo;
 if(!g||m.ajoelha||m.senta)return p;
 const r=g.corrida,c=g.carga,bal=g.torax;
 if(m.recupera){
  const a=m.recupera,u=clampR(a.t/.38,0,1),esforco=Math.sin(Math.PI*u);
  const lateral=a.x*Math.cos(m.yaw)-a.z*Math.sin(m.yaw);
  p.py-=.065*esforco;p.tp+=.24*esforco;p.np-=.15*esforco;p.tr-=.17*lateral*esforco;
 }
 const an=andarDe(m),anda=g.ritmo,cansa=an===ANDAR_IGUAL?0:clampR(1-m.stam,0,1);
 const giro=(.102+.04*r)*g.giro*(.5+.5*an.quadril),contra=(.09+.08*r)*bal*an.ombro*(1-.35*cansa);
 // Perna esquerda à frente (+x,+z) gira a pelve para a direita.
 p.pyaw-=giro;p.ty+=giro+contra;
 p.obliquo=-.057*c*an.quadril;p.tr+=.065*c*an.quadril-m.pxW*.6;
 p.clavicula=(.085+.075*r)*bal*an.ombro;
 // Inclinação para dentro da curva e compensação parcial do olhar.
 const lateral=.33*g.lateral;
 p.tr-=lateral;
 const lean=.052*g.ritmo*(g.rumo??1)+.15*r+.036*g.alto+.31*g.longitudinal;
 p.tp+=lean;p.np-=lean*.78;p.nk-=contra*.8;
 // postura própria enquanto anda; o cansado se curva e baixa a cabeça
 {const curva=(an.tronco+.07*cansa)*anda;p.tp+=curva;p.np+=(an.cabeca+.1*cansa)*anda-curva*.6}
 p.cabecaLateral=-(p.obliquo+.065*c-lateral)*.7;
 // Flexão na recepção e extensão no meio do apoio. A IK mantém o pé no chão.
 p.py-=Math.max(0,.5*g.ritmo-g.alto)*(.019+.038*r)*an.mola;
 // Distribui a elevação pela fase de apoio. Evita levantar o pé
 // plantado com uma translação da raiz no último instante da passada.
 p.py+=(.018*r+(an.mola-1)*.02)*Math.max(0,g.alto+.5*g.ritmo);
 if((m.st==='marcha'||m.flee)&&!m.sa&&!m.arq&&!m.resgata&&!(m.maosDor&&m.maosDor.length)){
  // As mãos ocupadas acompanham a cintura escapular como um único conjunto.
  p.gb=add(p.gb,[.024*c,.031*g.alto-.014*g.ritmo,(.043+.04*r)*bal]);
 }
 return p;
}
function poseDePe(m){
 const sp=hyp(m.vx,m.vz),luta=m.st==='preparo'||m.st==='golpe'||m.st==='volta'||m.tropeco>0,k=luta?0:Math.min(1,sp/.6);
 // quadril gira primeiro, o tronco vem depois e ainda acompanha a acha; o tronco inclina com o golpe e com o peso da acha
 const pyaw=m.hip,ty=m.torc-m.hip+.2*m.az+.03*m.waz;
 const tp=m.lean+(m.flee?.06:m.stun>0?.25:m.congela>0?-.12:0)-.03*m.wel;
 const[g,d]=wgeo(m.az,m.el,m.ext,m),d2=wgeo(m.az+m.waz*.02,m.el+m.wel*.02,m.ext,m)[1];let e=sub(d2,d);if(len(e)<.01)e=[0,0,1];
 {const a=m.faceAng||0;e=add(sc(e,Math.cos(a)),sc(crs(d,e),Math.sin(a)))}   // haste girada nas mãos: lâmina (0) ou martelo (π)
 const comum={gap:m.pgap||GRIP2,troca:m.troca||0,mao:m.mao,pyaw,ty,tp,tr:-.15*m.torc,hp:m.stun>0?.4:0,nk:-(pyaw+ty)*.85,np:-tp*.6,gb:g,db:d,eb:e};
 // andando: passada por ângulos; parado ou lutando: pés plantados (IK), base larga, agacha pelos joelhos, peso de trás para frente
 // pés vêm do chão (passoPes): o quadril baixa o bastante para a perna alcançar o pé mais afastado
 const ajuste=m.ajoelha||m.senta?null:m.ciclo;
 const px=m.pxW+(ajuste?.lateral||0)*.067;
 const pz=.1*m.peso*(1-k)+(ajuste?.longitudinal||0)*.058;let py=-(.02+.12*m.joelho)*(1-k)-.03*k;   // Meyer medido: joelho mediana ~39°, máx ~100°
 if(m.pes){const[fR,fL]=pesCorpo(m),[a,b]=m.pes;
  py=k>.5?m.pyW:Math.min(py*(1-2*k)+m.pyW*2*k,m.pyW);
  // pé apoiado nunca fica fora do alcance: se o corpo se afastou, o quadril baixa já neste quadro
  m.qx=px;m.qz=pz;
  if(!PILHA)for(const[q,f,hx]of[[fR,a,-.1],[fL,b,.1]]){if(f.ar)continue;const d=hyp(q[0]-hx-px,q[2]-pz),need=Math.sqrt(Math.max(.05,.895*.895-d*d))-.86+(q[1]-.07);if(need<py)py=need}
  // pelve gira com a perna da frente; tronco e cabeça compensam; inclina um pouco com a velocidade
  const r=Object.assign(pose({}),comum,{py:Math.max(PILHA?-.5:-.22,py-(ajuste?.flexao||0)),pz,px,fR,fL,fpR:a.fp,fpL:b.fp,fyR:wrap(a.yaw-m.yaw),fyL:wrap(b.yaw-m.yaw)});
  return cadeiaPasso(m,r)}
 const pf=.3+.35*m.passo;
 return Object.assign(pose({}),comum,{py,pz,fL:[.14,.07,pf],fR:[-.16,.07,-.36-.08*Math.max(0,-m.peso)]})}
// cabeça da acha no mundo para um conjunto de ângulos (para desenhar os arcos)
function cabecaW(m,q){const[g,d]=wgeo(q[0],q[1],q[2],m);const c=q.coice?W0:1.4;return toW(m,add(g,sc(d,c-(q[3]||0))))}

// ================= ferimentos =================
// Sem barra de vida: cada golpe fere uma parte (pela caixa da malha que a acha tocou), e o efeito vem da parte,
// do tipo (corte, pancada, ponta) e da energia que passa pela armadura. Referências de distribuição: valas de
// Towton 1461 (maioria na cabeça, vários golpes por crânio) e Visby 1361 (maioria dos cortes nas pernas, mais na esquerda).
// Sangue: 1 = volume normal (~5 L). Abaixo de ~0,75 enfraquece, abaixo de 0,6 desmaia (choque), abaixo de 0,45 morre.
const REG={3:'cabeca',14:'cabeca',13:'tronco',2:'tronco',1:'tronco',4:'bD',5:'bD',15:'bD',6:'bE',7:'bE',16:'bE',8:'pD',9:'pD',17:'pD',10:'pE',11:'pE',18:'pE'};
const NOME_REG={cabeca:'cabeça',tronco:'tronco',bD:'braço dir.',bE:'braço esq.',pD:'perna dir.',pE:'perna esq.'};
function regiaoDe(o,c){if(c.b!=null&&REG[c.b])return REG[c.b];const y=c.p[1];return y>1.5?'cabeca':y>.95?'tronco':(toB(o,c.p)[0]<0?'pD':'pE')}
// frestas da placa onde a ponta entra (Le Jeu de la Hache manda procurá-las): viseira, axila, virilha
function fresta(o,c,reg){const q=toB(o,c.p),ax=Math.abs(q[0]);
 if(reg==='cabeca'&&q[2]>.04&&q[1]>1.55&&q[1]<1.72)return'viseira';
 if(q[1]>1.2&&q[1]<1.42&&ax>.13&&ax<.3)return'axila';
 if(q[1]>.72&&q[1]<.92&&ax<.14&&q[2]>0)return'virilha';return null}
// quanto a arma entra (cm) e o que acha no caminho: partes moles até o osso (couro cabeludo, parede do peito, músculo do
// braço e da coxa); o gume para no osso se não sobrar energia para partir; a ponta passa entre as costelas ou bate nelas e,
// passando, chega aos órgãos. Gume ≈ 5 J por cm de carne, ponta ≈ 1,8 J por cm (a força num ponto só); pancada não entra:
// quebra o osso se sobrar energia. Osso: crânio ≈ 50 J, costela ≈ 35, úmero ≈ 60, fêmur ≈ 90 (cortes de carcaça e ensaios
// de fratura dão essa ordem de grandeza; aqui é escala, não medida)
const MOLE={cabeca:.6,tro:2.5,bD:3,bE:3,pD:5,pE:5},OSSO_J={cabeca:50,tro:35,bD:60,bE:60,pD:90,pE:90},FUNDO={cabeca:14,tro:24,bD:9,bE:9,pD:14,pE:14};
function profundidade(reg,tipo,Ee){const T=MOLE[reg]??3,Ob=OSSO_J[reg]??60,F_=FUNDO[reg]??12;
 if(tipo==='impacto')return{cm:0,osso:Ee>Ob*1.6?'partiu':null,orgao:false,fator:Ee>Ob*1.6?1.3:1};
 const k=tipo==='furo'?1.8:5,cm0=Ee/k;if(cm0<=T)return{cm:cm0,osso:null,orgao:false,fator:1};
 const entre=tipo==='furo'&&(reg!=='tro'||Math.random()<.55);   // a ponta escorrega entre as costelas (nos membros, ao lado do osso)
 if(entre){const cm=Math.min(F_,cm0);return{cm,osso:null,orgao:reg==='tro'&&cm>T+1,fator:reg==='tro'&&cm>T+1?1.2:1}}
 const Er=Ee-T*k;if(Er>Ob*(tipo==='furo'?.6:1)){const cm=Math.min(F_,T+1.5+(Er-Ob)/(k*1.6));return{cm,osso:'partiu',orgao:reg==='tro'&&cm>T+3,fator:1.15}}
 return{cm:T,osso:'parou',orgao:false,fator:.85}}
function ferir(o,m,c,tipo,E,costas,regForce,gapF){
 if(c&&c.b===24)return noEscudo(o,c,E);
 const reg=regForce||regiaoDe(o,c),f=o.ff,nF=o.feridas?o.feridas.length:0;agressor=m;
 if(o.diario)registrarPessoa(o,'Impacto em '+({cab:'cabeça',cabeca:'cabeça',tro:'tronco',bD:'braço direito',bE:'braço esquerdo',pD:'perna direita',pE:'perna esquerda'}[reg]||reg),m);
 o.ultHit={reg,yaw:o.yaw,y:c&&c.p?c.p[1]-(o.hPe||0):1.2,costas:!!costas,tipo,E,t:simT,dx:m?o.x-m.x:0,dz:m?o.z-m.z:0};let armN=armDe(o);if(reg==='cabeca'&&!o.elmo)armN='nenhuma';
 let A=ARM[armN],gap=null;const txt=[];
 if(gapF){gap=gapF;A=ARM.malha}else if(tipo==='furo'&&armN==='placa'&&!regForce){gap=fresta(o,c,reg);if(gap)A=ARM.malha}
 if(!A[tipo]||!isFinite(E))return'—';const rP=reg==='tronco'?'tro':reg,pr=profundidade(rP,tipo,Math.max(0,E*A[tipo]-8));
 const d=Math.max(0,E*A[tipo]-12)/80*(costas?1.3:1)*(reg==='cabeca'?1.2:reg==='tronco'?1:1.4)*pr.fator;
 if(pr.cm>=.5)txt.push((tipo==='furo'?'entrou ':'abriu ')+pr.cm.toFixed(pr.cm<3?1:0)+' cm');if(pr.osso==='parou')txt.push('parou no osso');else if(pr.osso==='partiu')txt.push(reg==='cabeca'?'osso do crânio partido':'osso partido');if(pr.orgao)txt.push('chegou aos órgãos');
 o.flash=.12;o.fear=Math.min(1,o.fear+d*.3+.04);let cai=null;
 if(reg==='cabeca'){const conc=(tipo==='furo'?.5:1)*E*A.conc/120;f.cab+=d;
  if(o.elmo&&tipo!=='furo'&&E>70&&Math.random()<.2){o.elmo=false;txt.push('o elmo voou')}
  novaFerida(o,c,reg,tipo,d,gap);
  if(gap){f.cab+=.4;txt.push('ponta na viseira')}
  if(f.cab>1.8){txt.push('crânio partido');cai={e:'desaba',p:'morto'}}
  else if(conc>.7){o.ko=4+Math.random()*10*Math.min(2,conc);txt.push('desmaiou');cai={e:'desaba',p:'ko'}}
  else if(conc>.25){o.stun=Math.max(o.stun,conc*1.6);txt.push('tonto')}}
 else if(reg==='tronco'){f.tro+=d;novaFerida(o,c,reg,tipo,d,gap);
  if(gap)txt.push('ponta na '+gap);
  if(tipo==='impacto'&&E>35){o.vento=Math.max(o.vento,Math.min(3,E/50));o.stam=Math.max(0,o.stam-E/500);txt.push('sem fôlego')}
  if(f.tro>1.3)cai={e:'desaba',p:'consciente'}}
 else if(reg[0]==='b'){f[reg]+=d;novaFerida(o,c,reg,tipo,d,gap);
  if(f[reg]>.6&&!o.larga){largar(o);txt.push('braço mole, largou a acha')}else if(d>.05)txt.push('braço ferido')}
 else{f[reg]+=d;novaFerida(o,c,reg,tipo,d,gap);
  if(f[reg]>.8){txt.push('a perna cedeu');cai={e:'tomba',p:'consciente',lado:reg==='pD'?-1:1}}else if(d>.05)txt.push('manca')}
 if(o.feridas&&o.feridas.length>nF){const fe=o.feridas[o.feridas.length-1];fe.prof=pr.cm;fe.osso=pr.osso;if(pr.orgao)fe.int=(fe.int||0)+.0015;if(tipo==='furo'&&m&&m.sa&&m.sa.tipo==='lanca'&&pr.cm>4){fe.ext=(fe.ext||0)*1.8;if(fe.int)fe.int*=1.8}if(pr.osso==='partiu'&&tipo!=='impacto'&&fe.ext!=null)fe.ext*=1.5}
 if(pr.osso==='partiu'){if(reg[0]==='b'&&!o.larga){f[reg]=Math.max(f[reg],.65);largar(o)}else if(reg[0]==='p')f[reg]=Math.max(f[reg],.85)}
 if(m&&m!==o&&o.feridas&&o.feridas.length&&o.feridas[o.feridas.length-1].ext>0&&o.feridas[o.feridas.length-1]._novo!==false){o.feridas[o.feridas.length-1]._novo=false;m.reservaArma=(m.reservaArma||0)+retiraLitros(o,.00025);m.armaSg=Math.min(7,(m.armaSg||0)+(tipo==='corte'?2:1));if(m.sa&&m.sa.tipo==='adaga'&&m.sa.sacada!==false)m.maoSg=Math.min(3,(m.maoSg||0)+1)}
 sentir(o,c,reg,d,E,nF);atualizaFerido(o);if(d>.05&&!o.down&&m&&m!==o)amigoAtingido(o,m,RAIVA_FERIDO);const fx=stats.fx;fx[reg]=(fx[reg]||0)+1;for(const w of txt)fx[w]=(fx[w]||0)+1;
 if(cai&&!o.down)cair(o,cai.e,cai.p,m,cai.lado);else if(cai&&cai.p==='morto'&&o.down&&o.chao!=='morto'){if(o.chao==='cai'){o.depois='morto';o.autorQueda=m}   // ainda caindo: termina a queda (a morte é contada quando chega ao chão)
  else{mudaChao(o,'morto',.6);registrarMorte(o,m);stats.mortos=(stats.mortos||0)+1}}
 return`${costas?'pelas costas, ':''}${NOME_REG[reg]}: ${d>.05?'ferida '+((d*100)|0)+'%':'sem ferida'}${txt.length?', '+txt.join(', '):''}`}
function atualizaFerido(o){const f=o.ff,sg=Math.max(.3,Math.min(1,(o.sangue-.55)/.25));
 o.wounds=Math.min(1.5,.5*f.cab+.4*f.tro+.25*(f.bD+f.bE+f.pD+f.pE)+(1-o.sangue)*2);
 o.fBraco=Math.max(.15,1-.45*(f.bD+f.bE))*sg;o.fPerna=Math.max(.15,(1-.6*Math.max(f.pD,f.pE))*(1-.3*Math.min(f.pD,f.pE)))*sg}
// ferida pequena coagula; artéria não
function sangrar(m,dt){return sangrarF(m,dt)}
// Soltar preserva a última posição da haste e das mãos. O corpo continua
// seu movimento enquanto a arma cai no referencial do campo.
function largar(o,poseAnterior){
 const p=poseAnterior||poseDe(o),M=o.fisM||bake(p).M,A=M[12];
 const base=toW(o,A.slice(12,15)),eixo=paraW(o,A.slice(4,7)),fio=paraW(o,A.slice(8,11));
 const l=hyp(eixo[0],eixo[2]),dx=l>.05?eixo[0]/l:Math.sin(o.yaw),dz=l>.05?eixo[2]/l:Math.cos(o.yaw);
 const centro=add(base,sc(eixo,.72));
 o.armaChao={x:centro[0]-.72*dx,z:centro[2]-.72*dz,dx,dz,t:simT,centro,eixo,fio};
 if(!poseAnterior&&!o.senta&&!o.ajoelha){
  const local=M4.inv(M[13]);
  o.trans={from:{...p,daHaste:1,hR:M4.p(local,M4.p(M[5],[0,-LB,0])),hL:M4.p(local,M4.p(M[7],[0,-LB,0])),
   hRb:null,hLb:null},t:0,dur:.28};
 }
 o.larga=true;o.seg=null;o.st='guarda';o.plan=null;
}
// queda: para onde o empurrão leva; quem desmaia desaba pelos joelhos, quem perde o apoio tomba duro
function registrarPessoa(m,texto,outro){
 if(!m||!m.diario)return;
 const ref=outro&&outro.identidade&&outro!==m?' · '+outro.identidade.nome+' #'+(outro.idx+1):'';
 m.diario.push(Math.floor(simT)+' s   '+texto+ref);
}
function registrarMorte(m,autor){
 if(!m.diario||m.obito)return;
 m.obito=true;registrarPessoa(m,'Morreu',autor);
 if(autor&&autor.diario&&autor!==m){autor.mortesFeitas++;registrarPessoa(autor,'Matou',m)}
}
function cair(o,estilo,depois,m,lado){if(o.down)return;
 registrarPessoa(o,'Caiu',m);
 if(m&&m.diario&&m!==o){m.quedasFeitas++;registrarPessoa(m,'Derrubou',o)}
 o.autorQueda=depois==='morto'?m:null;
 if(m&&m!==o||depois!=='consciente')amigoAtingido(o,m!==o?m:null,RAIVA_CAIDO,'Viu cair o amigo');   // tropeço sozinho não dá raiva
 // Guardar os pulsos antes de largar arma ou escudo. As poses de queda
 // usam o referencial do tórax, enquanto a guarda pode vir da haste.
 const antes=poseDe(o),ossos=bake(antes).M,local=M4.inv(ossos[13]);
 const tr={from:{...antes,daHaste:antes.semAcha?0:1,hR:M4.p(local,M4.p(ossos[5],[0,-LB,0])),
  hL:M4.p(local,M4.p(ossos[7],[0,-LB,0])),hRb:null,hLb:null},t:0,dur:.24};
 o.senta=false;o.firme=null;if(o.mata){o.mata.matador=null;o.mata=null}o.ajoelha=false;if(o.sa&&o.sa.tipo==='lanca')largaLanca(o);if(o.esc)largaEscudo(o);o.sa=null;if(!o.larga)largar(o,antes);
 const sp=hyp(o.vx,o.vz);o.fd=lado?o.yaw+lado*Math.PI/2:sp>.25?Math.atan2(o.vx,o.vz):m?Math.atan2(o.x-m.x,o.z-m.z):o.yaw+Math.PI;
 o.recupera=null;o.tropeco=0;o.velQueda=sp;
 if(P.apoios)o.hBase=o.hPe||0;   // cai da altura em que estava
 o.giroSolo=0;o.rastro=null;o.down=true;o.fall=0;o.chao='cai';o.roll0=0;o.estilo=estilo;o.depois=depois;o.queda=tipoQueda(o,estilo,lado);o.ladoQ=lado||(wrap(o.fd-o.yaw)>0?1:-1);
 {const q=o.queda;if(q==='nuca'||q==='arqueia')o.fd=o.yaw+(Math.random()-.5)*.6;else if(q==='rigido'||q==='peito')o.fd=o.yaw+Math.PI+(Math.random()-.5)*.6;else if(q==='barriga')o.fd=o.yaw+o.ladoQ*(Math.PI/2+(Math.random()-.5)*.8)}
 o.qv=Math.random()*1000;o.qT=.8+Math.random()*.5;   // cada queda é de um jeito: semente das variações e ritmo próprio
o.giro=o.queda==='lado'?o.ladoQ*(.6+Math.random()*.6):0;stats.quedas=stats.quedas||{};stats.quedas[o.queda]=(stats.quedas[o.queda]||0)+1;o.tc=0;o.tq=simT;o.trans=tr;o.flee=false;stats.caidos++}
function separaCorpos(m,dt){if(m.fall<.55||m.chao==='rendido'||m.puxadoPor)return;const[a0,a1]=caidoSeg(m),hb=m.hBase||0;
 for(const o of m.nb){if(o===m||!o.down||o.fall<.55||o.chao==='rendido')continue;if(Math.abs(hb-(o.hBase||0))>ESP*.55)continue;   // um está por cima do outro: é pilha, não atravessa
  const[b0,b1]=caidoSeg(o),d=segDist(a0,a1,b0,b1);if(d>=.3)continue;
  // empurra para fora pelo lado do eixo do outro em que já está; o mais recente cede mais
  const ex=b1[0]-b0[0],ez=b1[2]-b0[2],el=hyp(ex,ez)||1,nx=-ez/el,nz=ex/el,sd=((m.x-o.x)*nx+(m.z-o.z)*nz)>=0?1:-1,k=(.3-d)*Math.min(1,dt*(m.tq>o.tq?6:2));
  m.x+=nx*sd*k;m.z+=nz*sd*k}}
function mudaChao(m,novo,dur){m.trans={from:poseDe(m),t:0,dur:dur||.6};m.chao=novo;m.tc=0}
function renderSe(m,o){if(m.down)return;if(m.mata){m.mata.matador=null;m.mata=null}m.ajoelha=false;if(m.sa)guardar(m);m.trans={from:poseDe(m),t:0,dur:.7};m.down=true;m.chao='rendido';m.fall=.4;m.tc=0;m.flee=false;if(o)m.yaw=Math.atan2(o.x-m.x,o.z-m.z);stats.rendidos=(stats.rendidos||0)+1}
function passoChao(m,dt){m.tc+=dt;separaCorpos(m,dt);
 if(m.chao==='cai'){
  // Amortecimento integrado em segundos para não variar com os subpassos.
  const v=hyp(m.vx,m.vz),arrasto=(6+3*lamaEm(m.x,m.z))/(1+.12*cargaVestida(m)),k=Math.exp(-dt*arrasto);
  const escala=3/Math.max(3,v),dist=escala*(1-k)/arrasto;
  m.x+=m.vx*dist;m.z+=m.vz*dist;m.vx*=k*escala;m.vz*=k*escala;
  const dq=(QDUR[m.queda]||1)*(m.qT||1)/(1+.09*Math.min(3,m.velQueda||0));
  m.fall=Math.min(1,m.fall+dt/dq);
  if(m.giro){const g=m.giro*dt/dq;m.yaw+=g;m.fd+=g}   // pancada de lado: o corpo gira com ela
  if(m.fall>=1){m.vx=m.vz=0;mudaChao(m,m.depois,.5);if(m.chao==='morto'){registrarMorte(m,m.autorQueda);stats.mortos=(stats.mortos||0)+1;stats.fx.morte_golpe=(stats.fx.morte_golpe||0)+1}}return}
 if(m.chao==='morto')return;
 if(m.sangue<.5){mudaChao(m,'morto',.9);registrarMorte(m,null);stats.mortos=(stats.mortos||0)+1;stats.fx.morte_sangue=(stats.fx.morte_sangue||0)+1;return}
 // pisoteado: quem está de pé em cima do corpo machuca o tronco
 let pis=0,inim=0,amig=0,ex=0,ez=0,cola=0;const lying=m.fall>=1,[c0,c1]=caidoSeg(m);
 for(const o of m.nb){if(o.down)continue;const dx=o.x-m.x,dz=o.z-m.z,d=hyp(dx,dz);
  if(lying&&segDist([o.x,.12,o.z],[o.x,.13,o.z],c0,c1)<.3){pis++;m.ff.tro+=dt*.03*(1+3*o.press)}
  if(d<.7)cola++;if(o.team!==m.team&&d<2.5){inim++;ex-=dx/(d*d+.1);ez-=dz/(d*d+.1)}else if(o.team===m.team&&d<3)amig++}
 if(pis){stats.pisoteio=(stats.pisoteio||0)+dt;atualizaFerido(m)}
 if(m.chao==='ko'){m.ko-=dt;if(m.ko<=0&&m.sangue>.6)mudaChao(m,'consciente',.8);return}
 if(m.sangue<.6){m.ko=999;mudaChao(m,'ko',.8);return}
 if(m.chao==='rendido')return;
 const pernas=Math.max(m.ff.pD,m.ff.pE)<.8;
 if(m.chao==='levanta'){if(pis||inim&&m.tc<.3){mudaChao(m,'consciente',.5);return}
  if(m.tc>m.levDur){const k=poseLevanta(m,pose({}));k.rz=0;k.ry=(k.ry||0)+(m.hBase||0);m.x+=Math.sin(m.yaw)*LEV_RZ;m.z+=Math.cos(m.yaw)*LEV_RZ;m.trans={from:k,t:0,dur:.6};m.down=false;m.tErgueu=simT;m.hPe=m.hBase||0;m.chao=null;m.fall=0;m.ox=m.x;m.oz=m.z;m.vx=m.vz=0;m.st='guarda';m.equil=.6;m.stun=0;registrarPessoa(m,'Levantou-se');
   const a=m.armaChao;if(a&&m.fBraco>.45&&hyp(a.x-m.x,a.z-m.z)<1.8){m.larga=false;m.armaChao=null;m.az=0;m.el=OMBRO;m.ext=0;m.waz=m.wel=m.vext=0}}return}
 if(m.tc<1+m.temp)return;   // zonzo da queda
 if(inim&&!amig&&m.fear>.45){renderSe(m,null);let b=null,bd=9;for(const o of (m.nbi||m.nb))if(o.team!==m.team&&!o.down){const d=hyp(o.x-m.x,o.z-m.z);if(d<bd){bd=d;b=o}}if(b)m.yaw=Math.atan2(b.x-m.x,b.z-m.z);return}
 if(m.chao==='consciente'){if(pernas&&!pis&&!cola&&!inim&&m.sangue>.65){iniciaLevanta(m);return}
  if(m.tc>2&&(inim||!pernas)){m.arrTipo=tipoArrasta(m);m.cph=0;mudaChao(m,'arrasta',.65)}return}
 if(m.chao==='arrasta'&&m.matador&&(m.matador.ajoelha||hyp(m.matador.x-m.x,m.matador.z-m.z)<1.4))return;   // preso: quem acaba com ele ajoelha em cima ou pisa/segura   // preso por quem está ajoelhado em cima
 if(m.puxadoPor&&hyp(m.puxadoPor.x-m.x,m.puxadoPor.z-m.z)<1.8)return;   // a ajuda chegou: para de se arrastar e deixa que o segurem
 if(m.chao==='arrasta'){if(pernas&&!inim&&!pis&&!cola&&m.tc>3&&m.sangue>.65){iniciaLevanta(m);return}
  // gira o corpo devagar (pés como pivô) até a cabeça apontar para longe do inimigo / para trás da própria linha; vai de cabeça
  orientaArrasto(m,ex,ez,dt);
  // avança só quando uma mão (de bruços) ou um pé (de costas) está apoiado e puxando: o corpo anda o que a mão recua
  const vm=.22*m.fBraco*(m.ff.pD+m.ff.pE<1.2?1.3:1)*(m.arrTipo==='quatro'?1.7:m.arrTipo==='umBraco'?.6:1)/(m.qT||1),T=.8/Math.max(.05,vm);avancarChao(m,dt/T)}}
// jeito de se arrastar: de costas empurra com os pés; com braços e pernas inteiros às vezes vai de quatro; braço ferido → um braço só
function tipoArrasta(m){const L=wrap(m.fd-m.yaw),costas=Math.abs(wrap(L-(m.roll0||0)))>Math.PI/2;if(costas)return'costas';const f=m.ff;
 if(Math.max(f.bD,f.bE)>.6)return'umBraco';if(Math.max(f.pD,f.pE)<.5&&m.sangue>.7&&((m.qv||0)%3)<1.6)return'quatro';return'brucos'}
// A primeira metade recoloca o membro. A segunda é apoio. Integrar a curva
// também quando o intervalo cruza a troca de apoio evita deslize e saltos.
const AMP_ARR=.4;
function cicloArrasta(u){
 const ar=u<.5,x=ar?2*u:2*u-1,w=x*x*(3-2*x);
 return {f:AMP_ARR*((ar?w:1-w)-.5),alto:ar?16*x*x*(1-x)*(1-x):0,puxa:ar?0:4*x*(1-x)};
}
function percursoApoio(u){
 const volta=Math.floor(u),x=Math.max(0,2*(u-volta)-1);
 return AMP_ARR*(volta+x*x*(3-2*x));
}
function orientaArrasto(m,ex,ez,dt){
 // Frente da formação é Z. Filtra mudanças de rumo e limita a aceleração angular.
 const fw=m.team?-1:1;
 // Pequena assimetria persistente do apoio, sem sortear uma direção por quadro.
 const fase=m.qv||0;
 const desvio=.13*Math.sin(fase)+.08*Math.sin(fase+(m.tc||0)*.42);
 const alvo=Math.atan2(ex+.3*Math.sin(desvio),ez-fw*.3*Math.cos(desvio));
 const erro=wrap(alvo-m.fd);
 const taxa=clampR(erro*1.8,-.42,.42);
 const atual=m.giroSolo||0;
 m.giroSolo=atual+(taxa-atual)*(1-Math.exp(-dt*3));
 const giro=m.giroSolo*dt;
 m.fd+=giro;m.yaw+=giro;
}
function avancarChao(m,du){
 const u=m.cph||0,unico=m.arrTipo==='umBraco',direita=m.ff.bD<=m.ff.bE;
 const delta=d=>percursoApoio(u+du+d)-percursoApoio(u+d);
 const dist=(unico&&!direita?0:delta(0))+(unico&&direita?0:delta(.5));
 m.cph=(u+du)%1;
 m.x+=Math.sin(m.fd)*dist;m.z+=Math.cos(m.fd)*dist;
}
function locomocaoChao(m,p){
 const u=m.cph||0,R=cicloArrasta(u),L=cicloArrasta((u+.5)%1);
 const quatro=m.arrTipo==='quatro',um=m.arrTipo==='umBraco',sup=m.arrTipo==='costas';
 const direita=um&&m.ff.bD>m.ff.bE,esquerda=um&&!direita;
 const ang=wrap(m.fd-m.yaw),c=Math.cos(ang),s=Math.sin(ang);
 const giro=(R.f-L.f)/AMP_ARR,apoio=direita?-L.puxa:esquerda?R.puxa:R.puxa-L.puxa;
 const carga=Math.abs(apoio);
 Object.assign(p,{pv:1,fd:ang,fa:Math.PI/2,roll:ang+(sup?Math.PI:0),ry:0,rz:0,pz:0,
  pyaw:.06*apoio,ty:-.12*apoio,tr:.046*giro,clavicula:.105*giro,
  nk:.07*apoio,np:sup?.33:-.59+.055*carga,hp:0,pp:0,tp:0});
 if(sup){
  p.py=-.776+.032*carga;p.tp=.08+.05*carga;
  // Calcula a flexão a partir do calcanhar, em vez de oscilar a perna no ar.
  for(const q of [R,L]){
   const z=.654-q.f,y=.075+.115*q.alto-(.95+p.py-.02);
   const dobra=Math.acos(clampR(hyp(y,z)/(LC+LS),0,1)),coxa=Math.atan2(y,z)+dobra;
   if(q===R){p.rs=coxa;p.rk=2*dobra}else{p.ls=coxa;p.lk=2*dobra}
  }
  p.hR=[-.31,-.22,-.1];p.hL=[.31,-.22,-.1];
  return p;
 }
 const lateral=-.027*apoio;
 p.px=c*lateral;p.pz=-s*lateral;
 p.py=quatro?-.454+.017*carga:-.765+.014*carga;
 p.tp=quatro?.055:-.047-.035*carga;
 // Os alvos das mãos ficam no referencial do chão, independentes do tórax.
 function mao(lado,q){
  const x=lado*(quatro?.231:.275),z=(quatro?.50:.726)+q.f;
  return [c*x+s*z,.059+.085*q.alto,s*-x+c*z];
 }
 p.hR=direita?[-.21,-.23,.06]:null;p.hL=esquerda?[.21,-.23,.06]:null;
 p.hRb=direita?null:mao(-1,R);p.hLb=esquerda?null:mao(1,L);
 if(quatro){
  // O joelho oposto avança com a mão. A canela acompanha a coxa.
  p.rs=Math.acos(-L.f/LC);p.ls=Math.acos(-R.f/LC);
  p.rk=p.rs+.055+.24*L.alto;p.lk=p.ls+.055+.24*R.alto;
 }else{
  const a=direita?0:L.alto+.3*L.puxa,b=esquerda?0:R.alto+.3*R.puxa;
  p.rs=.10+.13*a;p.ls=.10+.13*b;p.rk=.16+.48*a;p.lk=.16+.48*b;
 }
 return p;
}
// pose no chão
const H_LADO=s=>[s*.33,-.28,.06];
function poseChao(m){return variaChao(m,poseChao0(m))}
// ninguém fica igual a outro no chão: ângulos e mãos mudam pela semente da queda (os mesmos para o mesmo homem, sem tremer)
function variaChao(m,p){if(m.chao==='rendido'||m.chao==='levanta'||m.chao==='arrasta')return p;const v=m.qv||(m.idx||0)*7.3,h=k=>{const x=Math.sin(v*12.9898+k*78.233)*43758.5453;return x-Math.floor(x)-.5};
 for(const[k,i,a]of[['rs',1,.5],['rk',2,.6],['ls',3,.5],['lk',4,.6],['tr',5,.35],['np',6,.4],['nk',7,.5],['tp',8,.25]])if(p[k]!=null||k==='tr'||k==='nk')p[k]=(p[k]||0)+a*h(i);
 for(const[k,i]of[['hR',9],['hL',13]])if(Array.isArray(p[k]))p[k]=[p[k][0]+.18*h(i),p[k][1]+.25*h(i+1),p[k][2]+.18*h(i+2)];return p}
function poseChao0(m){const p=pose({}),L=wrap(m.fd-m.yaw),costas=Math.abs(wrap(L-(m.roll0||0)))>Math.PI/2,t=m.tc,f=m.chao==='cai'?m.fall:1;p.fd=L;
 if(m.armaChao)Object.assign(p,armaNoChao(m));
 if(m.chao==='rendido')return Object.assign(p,{fa:0,py:-.5,rs:0,ls:0,rk:1.57,lk:1.57,tp:.1,np:.3,hR:[-.24,.55,.18],hL:[.24,.57,.18]});
 // corpo durante e depois da queda: etapas por tipo de queda (QUEDA); deitado = última etapa
 Object.assign(p,poseQueda(m,f));
 p.roll=m.roll0||0;
 if(m.chao==='levanta')return poseLevanta(m,p);
 if(m.chao==='cai')return p;
 if(m.chao==='ko'||m.chao==='morto'){const k=Math.floor((m.qv||0)%5),B=[[H_LADO(-1),H_LADO(1)],[[-.25,.55,.1],H_LADO(1)],[[-.1,.1,.2],[.45,.1,0]],[[-.5,.05,0],[.5,.05,0]],[[-.3,-.2,.1],[.1,.0,.22]]][k];   // braços: ao lado, um acima da cabeça, um sobre o peito, abertos, um dobrado
  return Object.assign(p,{hR:B[0],hL:B[1],nk:.6*Math.sign(Math.sin(m.qv||1)),np:.2})}
 if(m.chao==='consciente'){const w=Math.sin(t*1.7+m.cdev*9);   // geme e se mexe; quem segura a ferida é poseToque
  return Object.assign(p,{rk:p.rk+.35*Math.max(0,w),lk:p.lk+.3*Math.max(0,-w),hR:H_LADO(-1),hL:H_LADO(1),nk:.4*w})}
 if(m.chao==='arrasta')return locomocaoChao(m,p);
 return p}
function armaNoChao(m){
 const a=m.armaChao,t=Math.max(0,simT-a.t),plano=[a.dx,0,a.dz];
 if(!a.centro||t>=.75)return {gb:toB(m,[a.x,.05,a.z]),db:paraB(m,plano),eb:[0,1,0],mao:0};
 const u=Math.min(1,t/.58),q=u*u*(3-2*u);
 const d=nrm(add(sc(a.eixo,1-q),sc(plano,q))),centro=a.centro.slice();
 centro[1]=Math.max(.05+.82*Math.abs(d[1]),centro[1]-4.905*t*t);
 const z=ortho(a.fio,d,[0,1,0]),final=ortho([0,1,0],d,[1,0,0]);
 const giro=Math.atan2(dot(d,crs(z,final)),dot(z,final))*q;
 return {gb:toB(m,sub(centro,sc(d,.72))),db:paraB(m,d),eb:paraB(m,rotEixo(z,d,giro)),mao:0};
}
// de pé, ferido: manca, sem fôlego curva o corpo, tonto cambaleia, sem a acha ergue as mãos para se cobrir
function poseFerido(m,p){poseDor(m,p);
 if(m.vento>0)p.tp+=.45*Math.min(1,m.vento);
 if(m.stun>0){p.tr+=.18*Math.sin(simT*4+m.cdev*5);p.tp+=.1}
 if(m.larga&&m.armaChao){Object.assign(p,armaNoChao(m));p.hR=[-.18,.3,.32];p.hL=[.2,.35,.3]}
 if(m.senta)Object.assign(p,{fR:null,fL:null,py:-.74,pz:-.05,rs:1.45,rk:1.15,ls:1.3,lk:.85,tp:.42,np:.35,tr:0,hR:[-.2,.12,.3],hL:[.2,.12,.3]});   // sentado no chão, joelhos para cima, curvado
 if(m.ajoelha)Object.assign(p,{fR:null,fL:null,py:-.48,pz:0,rs:0,rk:1.57,ls:1.45,lk:1.5,tp:.5,np:.4});
 if(m.sa&&WEAP[m.sa.tipo]&&m.sa.v&&!m.ajoelha){const sa=m.sa,q=espadaPose(m);if(sa.sacada){if(sa.tipo==='lanca')p.lc={g:q.og,d:q.d,e:sa.e};else if(sa.tipo==='malho')p.ml={g:q.og,d:q.d,e:sa.e};else p.sw={g:q.og,d:q.d,e:sa.e}}p.hRb=sa.g;p.hLb=q.hL;p.naHaste=q.dupla;p.hR=p.hL=null;corpoGolpe(m,p,sa)}
 else if(m.sa&&m.sa.tipo==='adaga'&&m.sa.v&&!m.ajoelha&&!m.mata){const sa=m.sa;if(sa.sacada)p.dg={g:sa.g,d:sa.v,e:[0,1,0]};p.hRb=sa.g;p.hLb=maoEsqAdaga(m);p.hR=p.hL=null;corpoGolpe(m,p,sa)}
 else if(m.sa){const sa=m.sa,A={g:sa.g,d:sa.d,e:[0,1,0]};if(sa.sacada){if(sa.tipo==='espada')p.sw=A;else p.dg=A}p.hRb=sa.g;
  p.hLb=m.ajoelha&&sa.tipo==='adaga'&&(sa.st==='arma'||sa.st==='golpe')?add(sa.g,[.06,.04,-.03]):[.18,m.ajoelha?.8:1.12,.3];p.hR=p.hL=null}
 if(m.pega&&m.pega.mao&&m.sa&&p.hRb){p.hLb=m.pega.mao;p.hL=null}
 return p}
// ângulos e deslocamentos que valem 0 quando a pose não fala deles: sem isto, um valor que só existe numa das duas poses entrava inteiro
// de uma vez (o tronco e a cabeça de quem caía davam um tranco no meio da queda)
const SOMA=['np','nk','tp','ty','tr','rs','ls','rk','lk','py','px','pz','ry','rz','pyaw','pp','hp','roll','clavicula','obliquo','cabecaLateral'],SOMA_=new Set(SOMA);
function mistura(a,b,u){const r={};for(const k of SOMA)if(typeof a[k]==='number'&&b[k]==null)r[k]=a[k]*(1-u);
 for(const k in b){let x=a[k],y=b[k];if(x==null&&typeof y==='number'&&SOMA_.has(k))x=0;if(y==null&&r[k]!=null)continue;
  if(k==='fa'||k==='fd'){x=x==null?0:x;y=y==null?0:y;if(k==='fd'){const d=wrap(y-x);r[k]=x+d*u}else r[k]=x+(y-x)*u;continue}
  if(typeof y==='number'&&typeof x==='number')r[k]=x+(y-x)*u;
  else if(Array.isArray(y)&&Array.isArray(x)&&x.length===y.length)r[k]=y.map((v,i)=>x[i]+(v-x[i])*u);else r[k]=y}
 if(b.fa==null&&a.fa!=null)r.fa=a.fa*(1-u);return r}
function curar(m){if(m.mata)m.mata.matador=null;Object.assign(m,{sa:null,mata:null,ajoelha:false,soltouAcha:false,wounds:0,ff:{cab:0,tro:0,bD:0,bE:0,pD:0,pE:0},sangue:1,sangra:0,sgExt:0,sgT:0,reservaArma:0,reservaBoca:0,rDist:0,pasAc:0,pasD:0,pasT:0,gotaAc:0,pocaAc:0,rastro:null,poca:null,embebe:null,feridas:[],dores:[],maosDor:[],sofre:0,encolhe:0,dg:null,colado:0,elmo:true,ko:0,vento:0,chao:null,tc:0,armaChao:null,larga:false,trans:null,fBraco:1,fPerna:1,esc:0,es:null,lcChao:null,escChao:null})}

// ================= armas de uma mão: espada (2ª) e adaga rondel (3ª) =================
// Mão = mola com força limitada (braço ~260 N); lâmina segue a direção com giro limitado. A lâmina é um segmento testado
// contra as caixas dos corpos e contra as outras armas, como a acha: não atravessa nada. Energia = ½·massa efetiva·v².
// Contra placa a ponta procura as frestas (Fiore e o Codex Wallerstein: meia-espada e adaga na axila, viseira, virilha).
const ARMA1={lanca:{L:2.3,m:1.6,alc:2.1,saca:.4,vmax:7,w:12,corta:false},malho:{L:1.05,m:2.6,alc:1.25,saca:.7,vmax:7,w:16,corta:false},espada:{L:.86,m:1.3,alc:1.05,saca:.7,vmax:8,w:22,corta:true},adaga:{L:.34,m:.4,alc:.62,saca:.5,vmax:6,w:16,corta:false}};
const PUNHO={malho:[.15,1.15,-.2],espada:[.24,1.07,-.04],adaga:[-.22,1.03,.02]};
function sacar(m,tipo){
 if(m.equipamento==='acha')return;
 if(m.equipamento)tipo=m.equipamento;
 if(tipo==='lanca'){// a lança e o escudo que estão no chão só servem se ainda estiverem à mão
  const perto=O=>!O||hyp(O.p[0]-m.x,O.p[2]-m.z)<1.8;if(!perto(m.lcChao))tipo=m.equipamento='espada';
  else{if(perto(m.escChao)&&m.ff.bE<.6){m.esc=1;m.escChao=null}m.lcChao=null}}
 if(m.sa&&m.sa.tipo===tipo)return;if(m.alc0==null)m.alc0=m.alc;
 m.sa={tipo,st:'saca',t:0,g:m.sa?m.sa.g:[-.15,1.05,.25],vg:[0,0,0],d:[0,-1,0],sacada:false,lado:-1,golpes:0,
  livreE:null,recolheE:0,ampMax:_,R:_,v:_,om:_,w:_,peg:_,tw:_,tpp:_,rit:_,k:_,agarra:_,e:_,inv:_,guarda:_,tg0:_,preso:_,ptB:_,tec:_,ult:_,tg:_,o:_,acertou:_,amp:_,erro:_,golpeId:_,passoR:_,finta:_,pegNova:_,serie:_,w0:_,arc:_,vb:_,pausa:_,presoT:_,viu:_,apDe:_,apT:_,reg:_};m.alc=limiteAnimacao(tipo)-.32;stats.sacou=(stats.sacou||0)+1;
 if(tipo==='lanca'){haLanca=true;const sa=m.sa;sa.st='guarda';sa.sacada=true;sa.g=GUARD_L.porte.h.slice();sa.d=nrm(GUARD_L.porte.v);iniciaMao(m,sa)}}
// estado da mão com a arma já empunhada (a lança nasce assim: não sai da bainha)
function iniciaMao(m,sa){const livre=WEAP[sa.tipo].livre;sa.v=sa.d;sa.om=[0,0,0];sa.w=0;sa.peg=!livre&&duasMaos(m)?'duas':'uma';sa.tw=0;sa.tpp=0;sa.e=[1,0,0];sa.inv=false;sa.guarda=sa.peg==='duas'||livre?'porte':sa.peg;sa.tg0=0;sa.rit=1;sa.k=.8}
function guardar(m){m.sa=null;if(m.alc0!=null)m.alc=m.alc0;m.seg=null}
// onde mirar: de pé, pela armadura; no chão, viseira ou axila do corpo deitado
function pontoMira(m){const sa=m.sa,o=sa.o;if(!o)return null;
 if(o.down&&o.fall>=1){const B=bake(poseDe(o)).M;return toW(o,sa.reg==='cabeca'?M4.p(B[3],[0,.13,.14]):M4.p(B[13],[-.22,.12,.02]))}
 return sa.ptB?toW(o,sa.ptB):null}
function decideArma1(m,o,dist){const sa=m.sa;if(sa&&WEAP[sa.tipo])return decideEspada(m,o,dist);if(sa&&sa.tipo==='adaga'&&!m.mata&&!m.ajoelha)return decideAdaga(m,o,dist);if(!sa||sa.st!=='guarda'||m.cool>0||!o||o.down)return;
 if(dist>ARMA1[sa.tipo].alc+.3)return;const arm=armDe(o),r=Math.random();
 if(arm==='placa'||sa.tipo==='adaga'){sa.tg='furo';sa.ptB=r<.35?[0,1.62,.14]:r<.8?[(r<.6?-1:1)*.21,1.32,.07]:[0,.82,.12]}
 else if(r<.5){sa.tg='corte';sa.ptB=[(Math.random()-.5)*.2,1.62,.05]}else{sa.tg='furo';sa.ptB=[0,1.3,.13]}
 sa.o=o;sa.st='arma';sa.t=0;sa.acertou=false;stats.golpes1=(stats.golpes1||0)+1}
// A mão livre antecipa o golpe e só conta como apoio ao chegar ao alvo.
// Integrar no relógio físico evita que o zoom altere a duração do gesto.
function preparaMaoLivre(m,dt){
 const sa=m.sa;
 if(sa.tipo==='adaga'){
  if(!sa.v)return;
  const alvo=alvoEsqAdaga(m);
  const livre=sa.livreE||(sa.livreE=[.2,1.12,.28]);
  const d=sub(alvo,livre),l=len(d);
  if(l>1e-6){
   const k=Math.min(1-Math.exp(-dt*22),dt*3.2/l);
   for(let i=0;i<3;i++)livre[i]+=d[i]*k;
   if(l*(1-k)>.065)sa.agarra=false;
  }
 }else if(sa.tipo==='espada'||sa.tipo==='malho'){
  const alvo=sa.st==='golpe'?1:sa.st==='arma'?.4:0;
  sa.recolheE+=(alvo-sa.recolheE)*(1-Math.exp(-dt*14));
 }
}
function passoArma1(m,dt){if(!m.ajoelha&&!m.mata)preparaMaoLivre(m,dt);if(WEAP[m.sa.tipo]&&!m.ajoelha)return passoEspada(m,dt);if(m.sa.tipo==='adaga'&&!m.ajoelha&&!m.mata)return passoAdaga(m,dt);const sa=m.sa,k=ARMA1[sa.tipo];sa.t+=dt;
 const gG=[sa.lado*.12,m.ajoelha?.85:1.18,.36];let ht=gG,dT=null;
 if(sa.st==='saca'){if(sa.t<k.saca*.5){ht=PUNHO[sa.tipo];dT=[0,-1,0]}else{if(!sa.sacada){sa.sacada=true;sa.d=[0,1,0]}ht=gG;dT=nrm([0,.6,1])}if(sa.t>k.saca){sa.st='guarda';sa.t=0}}
 else if(sa.st==='guarda'||sa.st==='volta'){const o=m.mata||m.tgt;dT=o?nrm(sub(toB(m,[o.x,m.ajoelha?.3:1.3,o.z]),gG)):[0,.3,1];if(sa.st==='volta'&&sa.t>.35){sa.st='guarda';m.cool=m.mata?.15:.4+Math.random()*.6}}
 else{const P_=pontoMira(m);if(!P_||sa.o.chao==='morto'&&!m.mata){sa.st='volta';sa.t=0}else{const pb=toB(m,P_);
  if(sa.st==='arma'){ht=sa.tg==='corte'?[sa.lado*.2,1.55,.05]:m.ajoelha?[sa.lado*.08,1.05,.25]:[sa.lado*.15,1.1,.1];dT=sa.tg==='corte'?nrm([sa.lado*.3,.8,-.4]):nrm(sub(pb,ht));
   if(sa.t>(m.ajoelha?.3:.25)){sa.st='golpe';sa.t=0}}
  else{dT=nrm(sub(pb,sa.g));ht=sub(pb,sc(dT,k.L*(sa.tg==='corte'?.85:.75)));if(sa.t>.45){sa.st='volta';sa.t=0;if(m.mata)sa.golpes++}}}}
 // mão: mola com força limitada; no golpe a mão vai com tudo
 const gol=sa.st==='golpe',F=260*m.fBraco*(.4+.6*m.stam)*(m.ajoelha&&gol?1.8:1),amax=F/(k.m+2),kp=gol?500:120,kd=2*Math.sqrt(kp);
 let a=sub(sc(sub(ht,sa.g),kp),sc(sa.vg,kd));const al=len(a),lim=amax*(gol?1:.6);if(al>lim)a=sc(a,lim/al);
 sa.vg=add(sa.vg,sc(a,dt));const vl=len(sa.vg);if(vl>k.vmax)sa.vg=sc(sa.vg,k.vmax/vl);
 let d2=sa.d;if(dT){const c=Math.max(-1,Math.min(1,dot(sa.d,dT))),ang=Math.acos(c),mx=(gol?k.w:8)*dt;d2=ang<=mx?dT:nrm(add(sa.d,sc(sub(dT,sc(sa.d,c)),Math.tan(mx)/Math.max(1e-6,Math.sin(ang)))));}
 const wAng=Math.acos(Math.max(-1,Math.min(1,dot(sa.d,d2))))/dt,g2=add(sa.g,sc(sa.vg,dt));
 if(!sa.sacada){sa.g=g2;sa.d=d2;return}
 const A=toW(m,g2),B=toW(m,add(g2,sc(d2,k.L)));let hit=null,bloq=B[1]<.02||dentroCorpo(m,B,-.02,false);
 for(const o of m.nbw){if(bloq||hit)break;
  if(o.down&&o.fall>=1){if(m.mata===o&&gol&&hyp(B[0]-sa.mira_[0],B[1]-sa.mira_[1],B[2]-sa.mira_[2])<.14)hit={o,p:B,caido:true};
   else{const[c0,c1]=caidoSeg(o);if(segDist(A,B,c0,c1)<.1)bloq=true}continue}
  if(o.down&&o.fall>.5)continue;if(segEixo(A,B,o)>.75)continue;
  const t=segCorpo(o,A,B,.02,true);if(t>=0){hit={o,p:add(A,sc(sub(B,A),t)),b:ossoHit};break}
  if(o.seg&&segDist(A,B,o.seg[0],o.seg[1])<.04){hit={arma:o,p:B};break}}
 if(gol&&m.mata)sa.mira_=pontoMira(m)||B;
 if(!hit&&!bloq){sa.g=g2;sa.d=d2;m.seg=[A,B];return}
 // contato: a lâmina para; se era golpe, a energia vai para o ferimento
 const v=len(sa.vg)+(sa.tg==='corte'?wAng*k.L*.8:0);
 if(hit&&hit.o&&gol&&!sa.acertou&&v>1.2){sa.acertou=true;const o=hit.o,meff=sa.tg==='corte'?.7:m.ajoelha?9:2.5,E=.5*meff*v*v*embalo(m,o,hit.p,dirGolpe(m,sa,hit.p),v);
  const costas=Math.cos(wrap(Math.atan2(m.x-o.x,m.z-o.z)-o.yaw))<-.3;let res;
  if(hit.caido){const acha=Math.random()<(o.chao==='ko'?.55:.3);res=ferir(o,m,hit,'furo',E,false,sa.reg,acha?(sa.reg==='cabeca'?'viseira':'axila'):null);stats.punhaladas=(stats.punhaladas||0)+1}
  else res=ferir(o,m,hit,sa.tg,E,costas);
  if(o.team===m.team)stats.amigos++;else stats.acertos++;
  evento(hit.p,`${sa.tipo} ${hit.caido?'no caído':sa.tg==='corte'?'corte':'estocada'}: ${E|0} J → ${res}`,'#fd6')}
 else if(hit&&hit.arma&&gol)stats.aparos++;
 sa.vg=sc(sa.vg,-.15);if(gol){sa.st='volta';sa.t=0;if(m.mata)sa.golpes++}}
// acabar com o caído: quem não tem inimigo de pé por perto ajoelha ao lado de um inimigo caído e procura as frestas com a adaga
function procuraCaido(m){const o=m.mata;
 if(o){if(o.chao==='morto'||o.chao==='rendido'||!o.down||(m.sa&&m.sa.golpes>=8)){terminaMata(m);return false}
  for(const f of (m.nbi||m.nb))if(f.team!==m.team&&!f.down&&hyp(f.x-m.x,f.z-m.z)<2.2){terminaMata(m);return false}
  if(m.mataModo==='pe'&&(m.mataG||0)>=7){terminaMata(m);return false}
  m.tgt=o;if(m.ajoelha&&m.sa&&m.sa.tipo==='adaga'&&m.sa.st==='guarda'&&m.cool<=0){m.sa.o=o;m.sa.tg='furo';m.sa.reg=Math.random()<.6?'cabeca':'tronco';m.sa.st='arma';m.sa.t=0;m.sa.golpeId=++golpeN;m.sa.acertou=false;m.sa.mira_=pontoMira(m)}return true}
 if(m.flee||m.fBraco<.3)return false;let best=null,bd=4;
 for(const f of m.nb){if(f.team===m.team)continue;const d=hyp(f.x-m.x,f.z-m.z);if(!f.down&&d<3.2)return false;
  if(f.down&&f.fall>=1&&f.chao!=='morto'&&f.chao!=='rendido'&&!f.matador&&d<bd){bd=d;best=f}}
 if(!best)return false;m.mata=best;best.matador=m;m.tgt=best;m.mataG=0;
 // como acabar: contra placa e elmo, a ponta da adaga nas frestas (ajoelhado); senão, de pé, com a arma que já tem na mão
 const placa=armDe(best)==='placa'&&best.elmo,temArma=(!m.larga&&!m.sa)||(m.sa&&!!WEAP[m.sa.tipo]);
 m.mataModo=!temArma||(placa&&Math.random()<(m.sa&&m.sa.tipo==='malho'?.35:m.sa?.75:.6))?'adaga':'pe';
 if(m.esc)m.mataModo='pe';   // com o escudo no braço não se ajoelha
 if(m.mataModo==='pe'&&m.sa&&m.sa.tipo==='adaga')m.mataModo='adaga';return true}
// a lâmina que chega ao chão em cima do corpo deitado passou por ele (o corpo tem ~25 cm de altura)
function chaoNoCaido(o,p){const[c0,c1]=caidoSeg(o),ex=c1[0]-c0[0],ez=c1[2]-c0[2],t=Math.max(0,Math.min(1,((p[0]-c0[0])*ex+(p[2]-c0[2])*ez)/(ex*ex+ez*ez)));return hyp(p[0]-c0[0]-ex*t,p[2]-c0[2]-ez*t)<.32}
// fim da luta, homem a homem: há quanto tempo não tem inimigo de pé por perto. Calmaria → sai de cima dos corpos,
// tira os feridos, e quem está sem fôlego senta (levanta se o inimigo volta)
function fimLuta(m,dt){if(P.fimLuta===false)return false;let di=99;for(const f of (m.nbi||m.nb))if(f.team!==m.team&&!f.down){const d=hyp(f.x-m.x,f.z-m.z);if(d<di)di=d}
 m.quieto=di>5?(m.quieto||0)+dt:0;
 if(m.senta){if(di<4.5||m.flee||m.down){levantaSenta(m);return false}return true}
 if(m.mata||m.resgata||m.flee||m.ajoelha||m.arq&&m.arqFase==='atira')return false;
 if(m.quieto>1.5&&!m.firme&&(m.hPe||0)>.12){let b=null,bd=9;for(let k=0;k<12;k++){const a=k/12*6.283;for(const r of[1,1.6,2.3]){const x=m.x+Math.sin(a)*r,z=m.z+Math.cos(a)*r;if(altura(x,z)<.05&&r<bd){bd=r;b=[x,z]}}}if(b){m.firme=b;stats.saiPilha=(stats.saiPilha||0)+1}}
 if(m.uni&&(m.uni.ordenada&&!m.uni.chegou||m.uni.modo||m.uni.ataca&&m.stam>.25))return false;   // com ordem de marcha, de ataque ou de segurar a linha não senta
 if(m.quieto>3&&(m.stam<.7||m.wounds>.2||m.sangue<.85)&&!m.firme&&(m.hPe||0)<.05&&(m.st==='guarda'||m.st==='marcha')&&!m.sa&&Math.random()<dt*.12){m.senta=true;m.trans={from:poseDe(m),t:0,dur:.9};if(!m.larga){largar(m);m.soltouAcha=true}m.vx=m.vz=0;stats.sentou=(stats.sentou||0)+1;return true}
 return false}
function levantaSenta(m){m.senta=false;m.trans={from:poseDe(m),t:0,dur:.8};const a=m.armaChao;   // pega a acha de volta
 if(m.larga&&a&&m.soltouAcha&&hyp(a.x-m.x,a.z-m.z)<1.8){m.larga=false;m.armaChao=null;m.soltouAcha=false;m.st='guarda';m.az=0;m.el=OMBRO;m.ext=0;m.waz=m.wel=m.vext=0}}
// puxar o amigo ferido para trás: às vezes, quem não está em contato agarra pela gola e arrasta de costas para longe da linha
function procuraResgate(m,dt){if(P.resgate===false||m.fis&&!P.fisVisao||m.flee||m.mata||m.ajoelha||m.fear>.7||m.stam<.25||m.fBraco<.4||m.arq&&m.arqFase==='atira')return false;
 if(m.resCd>0){m.resCd-=dt;return false}const q=(m.quieto||0)>2;if(Math.random()>dt*(q?.6:.08))return false;let ini=null,di=99;
 for(const f of (m.nbi||m.nb))if(f.team!==m.team&&!f.down){const d=hyp(f.x-m.x,f.z-m.z);if(d<di){di=d;ini=f}}
 if(ini&&di<1.8)return false;
 // vale a pena: vivo, com sangue, sem ferida mortal na cabeça; na calmaria procura mais longe, inclusive em cima da pilha
 let best=null,bd=q?4:2.3;for(const f of m.nb){if(f.team!==m.team||!f.down||f.fall<1||f.puxadoPor||f.matador)continue;if(f.chao!=='consciente'&&f.chao!=='ko'&&f.chao!=='arrasta')continue;if(f.sangue<.4||f.ff.cab>1.2)continue;
  const d=hyp(f.x-m.x,f.z-m.z)-(f.hBase||0)*.5,df=ini?hyp(f.x-ini.x,f.z-ini.z):99;if(d<bd&&(!ini||df<di+.3)){bd=d;best=f}}
 if(!best)return false;m.resgata=best;best.puxadoPor=m;m.f0=[best.x,best.z];m.resT=0;m.res0=[m.x,m.z];m.resIni=ini;stats.resgates=(stats.resgates||0)+1;return true}
function soltaResgate(m){const f=m.resgata;soltaGola(m);if(f){f.puxadoPor=null;const d=hyp(f.x-m.f0[0],f.z-m.f0[1]);if(d>1.5)stats.resgatados=(stats.resgatados||0)+1}m.resgata=null;m.resCd=10+Math.random()*10}
function vontadeResgate(m){const f=m.resgata,ini=m.resIni;m.obj='puxa o amigo ferido para trás';
 if(m.down||m.fis&&!P.fisVisao||m.flee||f.chao==='morto'||f.chao==='levanta'||!f.down||f.matador||(m.pux?m.pux.t>7:m.resT>6)||hyp(m.x-m.res0[0],m.z-m.res0[1])>4.5){soltaResgate(m);return[0,0]}
 if(!m.pux){const h=pontoCaido(f,.8),dx=h[0]-m.x,dz=h[2]-m.z,dh=hyp(dx,dz)||1,k=Math.max(-.5,Math.min(1.2,(dh-.5)*3));return[dx/dh*k,dz/dh*k]}
 if(m.pux.u<1)return[0,0];                                                              // primeiro a mão fecha na roupa, depois puxa
 // já tem a gola: anda de costas, para longe do inimigo
 if(!ini||ini.down){const fw=m.team?-1:1;if(altura(m.x,m.z)<.05&&altura(f.x,f.z)<.05&&m.pux.t>2){soltaResgate(m);return[0,0]}return[0,-fw*.75]}
 let bx=m.x-ini.x,bz=m.z-ini.z;const bn=hyp(bx,bz)||1;return[bx/bn*.75,bz/bn*.75]}
// A mão segura um ponto da roupa do caído (m.pux: osso, ponto na pele, normal): ombro, gola ou manga, o que estiver mais à
// mão. O corpo só anda enquanto está seguro, e anda o que a mão puxa; se ela não alcança mais, solta e pega de novo.
// (os ossos guardados só valem se são deste passo: sem ferida ninguém os refaz)
function ossosDe(f){const q=f.poseFisica;if(q&&f._M===q.r.M&&simT-q.t<.05)return f._M;if(f._osT!==simT||!f._os){f._osT=simT;f._os=bake(poseDe(f)).M}return f._os}
function golaMundo(f,k,folga=.035){const M=ossosDe(f);return toW(f,add(M4.p(M[k.b],k.p),sc(M4.v(M[k.b],k.n),folga)))}
const PEGA_ROUPA=[[13,.2],[13,.25],[15,0],[16,0],[4,-.03],[4,-.1],[6,-.03],[6,-.1]];
function pegaGola(m,f){const M=ossosDe(f),S=[.2,.85,.32];let me=null,mv=.68;
 for(const[b,y]of PEGA_ROUPA)for(let i=0;i<12;i++){const q=pontoPele(b,i*Math.PI/6,y),T=toB(m,golaMundo(f,q));if(T[2]<.22||T[1]<.05)continue;
  const v=sub(S,T),l=len(v),N=sub(toB(m,golaMundo(f,q,1.035)),T);if(dot(N,v)/l<.1)continue;                          // a palma pega por cima, não por baixo do corpo
  if(l<mv){mv=l;me=q}}
 if(!me)return;const V=ossosDe(m);m.pux={f,b:me.b,p:me.p,n:me.n,u:0,t:0,longe:0,h0:M4.p(V[7],[0,-LB,0])}}
function soltaGola(m){if(!m.pux)return;if(!m.down&&!m.fis)m.trans={from:poseDe(m),t:0,dur:.45};m.pux=null}
// curva-se só o quanto falta para o ombro ficar a um braço da roupa: quadril para trás, tronco à frente, joelhos dobrados
function curvaPuxa(p,s){return Object.assign({},p,{tp:(p.tp||0)+.95*s,pp:(p.pp||0)+.55*s,py:Math.max(-.42,(p.py||0)-.36*s),pz:(p.pz||0)-.14*s,np:(p.np||0)-.45*s})}
function posePuxa(m,p){const k=m.pux,T=toB(m,golaMundo(k.f,k)),falta=s=>len(sub(M4.p(colunaPose(curvaPuxa(p,s)).tor,[.2,.23,0]),T))-(LA+LB-.05);
 let a=0,b=1;if(falta(0)>0){if(falta(1)>0)a=1;else for(let i=0;i<7;i++){const c=(a+b)/2;if(falta(c)>0)a=c;else b=c}}else a=0;
 const u=k.u*k.u*(3-2*k.u);k.falta=falta(a);Object.assign(p,curvaPuxa(p,a*u));
 p.hLb=add(sc(k.h0,1-u),sc(T,u));p.hL=null;p.naHaste=false}
// puxando o amigo: a arma fica ao lado do quadril com a ponta para trás, longe dele e do próprio rosto
const GUARDA_PUXA={h:[-.38,.92,-.1],v:[-.22,-.12,-.97]};
// o puxão ergue a base do pescoço e os ombros do chão; a cabeça pende
function ergueGola(f,p){const k=f.puxadoPor.pux,u=k.u*k.u,D=p.ced?p.ced.slice():Array(12).fill(0);D[1]+=.13*u;D[2]+=.07*u;p.ced=D}
function arrastaAmigo(m,dt){const f=m.resgata;if(!f)return;m.resT+=dt;
 if(!m.pux){const h=pontoCaido(f,.8);if(!(m.trans&&m.trans.t<m.trans.dur)&&f.fall>=1&&hyp(h[0]-m.x,h[2]-m.z)<.62)pegaGola(m,f);if(!m.pux)return}
 const k=m.pux;if(f.chao==='arrasta')mudaChao(f,'consciente',.4);
 k.u=Math.min(1,k.u+dt/.45);poseDe(m);   // mede k.falta neste passo: o resgate não pode depender dos quadros desenhados
 k.longe=k.falta>.045?k.longe+dt:0;if(k.longe>.3){soltaGola(m);return}
 if(k.u<1||k.longe>0)return;k.t+=dt;
 // o caído gira em volta da mão até ficar alinhado com o puxão, e vem junto com ela
 const G=golaMundo(f,k),v=hyp(m.vx,m.vz),fd=Math.atan2(m.x-f.x,m.z-f.z),lim=dt*Math.min(1.5,v*2.2),dv=Math.max(-lim,Math.min(lim,wrap(fd-f.fd)));f.fd+=dv;f.yaw+=dv;
 const c=Math.cos(dv),s=Math.sin(dv),gx=G[0]-f.x,gz=G[2]-f.z,q=toW(m,[.1,0,.54]),ex=q[0]-(f.x+c*gx+s*gz),ez=q[2]-(f.z-s*gx+c*gz),e=hyp(ex,ez)||1,a=Math.min(1,dt*10,1.1*dt/e);f.x+=ex*a;f.z+=ez*a}
// ponto do caído para mirar (pernas 0, tronco ~.55, cabeça ~.9 ao longo do corpo)
function pontoCaido(o,u){const[c0,c1]=caidoSeg(o);return[c0[0]+(c1[0]-c0[0])*u,c0[1]+.05,c0[2]+(c1[2]-c0[2])*u]}
// de pé sobre o caído: acha (planejador com o alvo no chão), espada ou malho (golpes de cima e ponta para baixo)
function golpeCaido(m,dt){const o=m.mata,P_=pontoCaido(o,.7),dist=hyp(P_[0]-m.x,P_[2]-m.z);
 if(m.stun>0||m.vento>0||m.congela>0||m.tropeco>0)return;
 if(m.sa){if(m.sa.st==='guarda'&&m.cool<=0&&dist<(m.sa.tipo==='lanca'?1.9:WEAP[m.sa.tipo].D.L+.9)){const sa=m.sa,W=WEAP[sa.tipo];
   const ks=sa.tipo==='lanca'?(dist<1.05?['caidoConto']:['caidoPonta','caidoPonta','caidoConto']):m.esc?['umaCima','umaPonta']:sa.tipo==='malho'?['cima','cimaE','curtaCima']:armDe(o)==='placa'?['estOchs','meia','estOchs']:['scheitelhau','zornhau','estOchs','oberhauE'];
   const k=ks.filter(x=>W.T[x])[Math.random()*ks.length|0]||ks[0],T=W.T[k];sa.tec=k;sa.ult=k;sa.tg=T.tg;sa.reg=Math.random()<.55?'cabeca':'tronco';sa.ptB=null;sa.o=o;sa.acertou=false;carater(m,sa,0);sa.finta=false;sa.serie=0;
   sa.st=sa.peg!==T.peg?'troca':'arma';sa.t=0;sa.pegNova=T.peg;m.mataG++;stats.caidoPe=(stats.caidoPe||0)+1}return}
 if(m.larga)return;
 if(m.st==='marcha')m.st='guarda';
 // só arma o golpe parado e já virado para o corpo: o plano é feito na posição em que vai ser executado
 if(hyp(m.vx,m.vz)>.45||Math.abs(wrap(Math.atan2(P_[0]-m.x,P_[2]-m.z)-m.yaw))>.3)return;
 if(m.st==='guarda'&&m.cool<=0&&dist<1.55&&dist>.6){const pl=planejar(m,o);
  if(pl){m.plan=pl;m.face=pl.face||'lamina';m.st='preparo';m.t=0;m.hitThis=false;m.mataG++;stats.golpes++;stats.caidoPe=(stats.caidoPe||0)+1;stats.porTipo[pl.nome]=(stats.porTipo[pl.nome]||0)+1;m.stam=Math.max(0,m.stam-.07/P.folego)}
  else{m.cool=.3;m.mataG+=.34}}}
function lugarMata(m,o){const hx=o.x+Math.sin(o.fd)*.35,hz=o.z+Math.cos(o.fd)*.35,px=Math.cos(o.fd),pz=-Math.sin(o.fd),s=(m.x-hx)*px+(m.z-hz)*pz>0?1:-1;return[hx+px*.5*s,hz+pz*.5*s]}
function ajoelhar(m){if(m.ajoelha)return;m.trans={from:poseDe(m),t:0,dur:.5};m.ajoelha=true;m.vx=m.vz=0;
 if(!m.larga){largar(m);m.soltouAcha=true}if(m.sa&&m.sa.tipo!=='adaga')guardar(m);sacar(m,'adaga');if(m.sa.sacada){m.sa.st='guarda';m.sa.t=0}}
function terminaMata(m){if(m.mata)m.mata.matador=null;m.mata=null;m.mataModo=null;if(m.ajoelha){m.trans={from:poseDe(m),t:0,dur:.5};m.ajoelha=false}
 if(m.sa&&m.sa.tipo==='adaga')guardar(m);
 const a=m.armaChao;if(m.larga&&a&&m.soltouAcha&&m.fBraco>.45&&hyp(a.x-m.x,a.z-m.z)<1.8){m.larga=false;m.armaChao=null;m.soltouAcha=false;m.st='guarda';m.az=0;m.el=OMBRO;m.ext=0;m.waz=m.wel=m.vext=0}
 else if(m.larga&&Math.min(m.ff.bD,m.ff.bE)<.6)sacar(m,'espada')}

// ================= levantar do chão =================
// Como um adulto se levanta (Ford-Smith & VanSant 1993; Schenkman 1996): de costas, rola para de bruços; empurra o chão
// até ficar de quatro (quadril recua sobre os joelhos); traz uma perna à frente (meio-ajoelhado); empurra a coxa da frente
// com as mãos e sobe. De bruços pula o rolamento; de lado rola só um quarto. Com armadura é igual, só mais lento.
// Na partida o corpo passa a ser descrito com o rumo na direção da cabeça (yaw = fd) e o giro no próprio eixo (roll):
// a mesma pose, sem salto. O quadril fica no mesmo lugar do chão do começo ao fim (rz), e no fim o homem é movido para lá.
const LEV_RZ=0;
// a mesma pose, descrita com o rumo do homem girado de L (as mãos presas ao chão giram junto)
function giraPose(p,L){const c=Math.cos(L),s=Math.sin(L);p.fd=wrap((p.fd||0)-L);p.roll=wrap((p.roll||0)-L);for(const k of['hRb','hLb','gb','db','eb'])if(p[k]){const[x,y,z]=p[k];p[k]=[c*x-s*z,y,s*x+c*z]}return p}
function iniciaLevanta(m){const L=wrap(m.fd-m.yaw),de4=giraPose(poseDe(m),L);m.yaw=m.fd;m.roll0=wrap(-L+(m.roll0||0));m.trans={from:de4,t:0,dur:.5};m.chao="levanta";m.tc=0;
 const rola=Math.abs(m.roll0)>.3;
 const esforco=1+.14*cargaVestida(m)+.28*(1-m.fBraco)+.22*lamaEm(m.x,m.z)+.12*Math.min(1,(m.hBase||0)/ESP);
 m.levDur=esforco*(rola?3.4:2.6)/Math.sqrt(Math.max(.3,m.fPerna))/(.7+.3*m.stam)*(m.qT||1)}
function poseLevanta(m,base){const u=Math.min(1,m.tc/(m.levDur||3)),rola=Math.abs(m.roll0||0)>.3,ss=x=>x*x*(3-2*x);
 const K1=Object.assign({},base,{roll:0,fd:0,fa:Math.PI/2,ry:0,rz:0,py:-.82,rs:0,ls:0,rk:.15,lk:.15,tp:0,hR:[-.26,.22,.28],hL:[.26,.22,.28],np:-.4,nk:0});
 const K2=Object.assign({},K1,{ry:0,py:-.45,rs:1.57,ls:1.57,rk:1.57,lk:1.57,hR:[-.2,.28,.52],hL:[.2,.28,.52],np:-.6});
 const K3=Object.assign({},K2,{fa:0,ry:0,rz:0,py:-.48,rs:0,rk:1.57,ls:1.45,lk:1.5,tp:.35,hR:[-.1,-.32,.42],hL:[.14,-.3,.42],np:-.2});
 const K4=Object.assign({},K3,{py:-.06,rs:.08,rk:.2,ls:.15,lk:.22,tp:.15,hR:[-.22,-.3,.15],hL:[.22,-.3,.15],np:0});
 // variantes pelo homem: qual joelho fica no chão, mão empurrando a coxa, perna ferida fica esticada, de lado senta primeiro
 const v=Math.floor((m.qv||0)%4),fe=m.ff.pD>.3?'D':m.ff.pE>.3?'E':null,troca=fe?fe==='D':v%2===1;
 if(troca)Object.assign(K3,{rs:K3.ls,ls:0,rk:K3.lk,lk:1.57,hR:[-.14,-.3,.42],hL:[.1,-.32,.42]});
 if(v===2||fe)Object.assign(K3,{tp:.5,hR:troca?[-.16,-.22,.3]:[-.1,-.32,.42],hL:troca?[.1,-.32,.42]:[.16,-.22,.3]});   // a mão empurra a coxa
 if(fe)Object.assign(K4,{tp:.25,[fe==='D'?'rk':'lk']:.05});
 const KS=Object.assign({},base,{fa:.4,py:-.74,rs:1.3,rk:1.1,ls:1.2,lk:.9,tp:.3,hR:[-.3,-.4,-.15],hL:[.3,-.4,-.15],np:.2});   // sentado, apoiado nas mãos
 const seq=rola?[[0,base],[.24,K1],[.48,K2],[.74,K3],[1,K4]]:v===3&&!fe?[[0,base],[.3,KS],[.6,K3],[1,K4]]:[[0,base],[.34,K2],[.68,K3],[1,K4]];
 for(let i=1;i<seq.length;i++)if(u<=seq[i][0]){const[a0,A]=seq[i-1],[a1,B]=seq[i];return mistura(A,B,ss((u-a0)/(a1-a0)))}
 return K4}

// ================= quedas =================
// Como as pessoas caem (estudos de queda em idosos e em artes marciais — ukemi; relatos de batalha):
//  para trás: recua, dobra os joelhos, senta e deita de costas, queixo encolhido e mãos atrás para aparar;
//  para a frente: os joelhos batem primeiro, as mãos vão à frente e aparam, depois o corpo se estende de bruços;
//  de lado (pancada lateral): o corpo gira com o golpe, cruza as pernas, cai sobre o quadril e deita de lado;
//  desmaio: sem reflexo de aparar — os joelhos cedem, o tronco desaba e tomba para onde pende, mãos soltas;
//  perna que cede: cai sobre o joelho do lado ferido e tomba para esse lado.
// Tudo gira em volta do quadril (pv), que desce até a altura do corpo deitado; o empurrão continua deslocando o corpo.
const QDUR={costas:1.15,frente:.95,lado:1.05,desmaio:1.2,joelho:1.25,rigido:.75,nuca:.85,barriga:1.6,peito:1.35,arqueia:1.0};
function tipoQueda(m,estilo,lado){if(estilo==='desaba')return Math.random()<.5?'desmaio':'barriga';if(lado)return'joelho';if(estilo==='tropeco')return'frente';
 const h=m.ultHit;if(h&&simT-h.t<.6){const morre=m.depois==='ko'||m.depois==='morto';
  if(h.reg==='cabeca')return h.costas?'nuca':morre?'rigido':Math.random()<.5?'costas':'lado';
  if(h.reg==='tronco')return h.costas?'arqueia':h.y<1.15?'barriga':morre?'peito':Math.random()<.6?'peito':'lado';}
 const L=Math.abs(wrap(m.fd-m.yaw));return L<.8?'frente':L>2.35?'costas':'lado'}
function poseQueda(m,f){const q=m.queda||'costas',HP=Math.PI/2,ss=x=>x*x*(3-2*x),sd=m.ladoQ||1;let K;
 if(q==='costas')K=[[0,{fa:0,py:-.06,rs:.1,rk:.25,ls:-.1,lk:.2,tp:.15,hR:[-.25,.05,.35],hL:[.25,.05,.35]}],
  [.38,{fa:0,py:-.5,rs:1.0,rk:1.6,ls:.85,lk:1.45,tp:.45,hR:[-.25,.05,.45],hL:[.25,.05,.45]}],
  [.66,{fa:.4,py:-.78,rs:1.3,rk:1.15,ls:1.2,lk:1.0,tp:.15,np:.5,hR:[-.3,-.38,-.15],hL:[.3,-.38,-.15]}],
  [1,{fa:HP,py:-.82,rs:.05,rk:.45,ls:-.05,lk:.3,tp:0,np:.35,hR:[-.38,.1,.05],hL:[.38,.12,.05]}]];
 else if(q==='frente'){const ap=m.depois!=='ko'&&m.depois!=='morto';K=[[0,{fa:0,py:-.05,tp:.2,hR:[-.2,.05,.4],hL:[.2,.05,.4]}],
  [.4,{fa:.2,py:-.5,rs:.2,rk:1.5,ls:.1,lk:1.6,tp:.45,hR:ap?[-.22,.15,.5]:[-.25,-.3,.15],hL:ap?[.22,.15,.5]:[.25,-.3,.15]}],
  [.68,{fa:1.0,py:-.5,rs:1.0,rk:1.57,ls:.95,lk:1.57,tp:.1,np:-.5,hR:ap?[-.22,.3,.5]:[-.3,-.2,.2],hL:ap?[.22,.3,.5]:[.3,-.2,.2]}],
  [1,{fa:HP,py:-.82,rs:0,rk:.3,ls:0,lk:.2,tp:0,np:-.6,hR:ap?[-.3,.3,.2]:H_LADO(-1),hL:ap?[.3,.32,.2]:H_LADO(1)}]]}
 else if(q==='lado')K=[[0,{fa:0,py:-.06,rs:.2,rk:.3,ls:-.1,lk:.2,tr:.3*sd}],
  [.4,{fa:.35,py:-.35,rs:.45,rk:.9,ls:.1,lk:.5,tr:.35*sd,hR:[-.3,0,.25],hL:[.3,0,.25]}],
  [.7,{fa:.85,py:-.72,rs:1.0,rk:1.0,ls:.6,lk:.8,tr:.2*sd,hR:[-.35,-.2,.1],hL:[.35,-.2,.1]}],
  [1,{fa:HP,py:-.82,rs:.4,rk:.8,ls:.1,lk:.4,tr:0,np:.2,hR:[-.3,.3,.15],hL:[.3,-.25,.1]}]];
 else if(q==='desmaio')K=[[0,{fa:0,py:-.05,np:.4}],
  [.38,{fa:0,py:-.48,rs:.9,rk:1.75,ls:.85,lk:1.7,tp:.55,np:.7,hR:[-.25,-.35,.15],hL:[.25,-.35,.15]}],
  [.6,{fa:.5,py:-.6,rs:1.1,rk:1.6,ls:1.0,lk:1.5,tp:.45,np:.7,hR:[-.28,-.33,.12],hL:[.28,-.33,.12]}],
  [1,{fa:HP,py:-.82,rs:.5,rk:1.0,ls:.4,lk:.9,tp:.2,np:.4,hR:H_LADO(-1),hL:H_LADO(1)}]];
 else if(q==='rigido')K=[[0,{fa:0,py:-.02,np:.3}],   // golpe na cabeça/rosto que apaga: cai duro de costas, sem amortecer, braços erguidos (postura de esgrima)
  [.5,{fa:.6,py:-.08,rs:-.05,rk:.05,ls:0,lk:.05,tp:-.1,np:.5,hR:[-.25,.45,.25],hL:[.3,.2,.2]}],
  [1,{fa:HP,py:-.82,rs:0,rk:.08,ls:.05,lk:.1,tp:0,np:.5,hR:[-.25,.55,.2],hL:[.32,.15,.15]}]];
 else if(q==='nuca')K=[[0,{fa:0,py:-.04,np:-.5}],   // na nuca: a cabeça cai para a frente, o corpo desaba de cara, mole
  [.45,{fa:.25,py:-.4,rs:.3,rk:1.1,ls:.25,lk:1.0,tp:.6,np:-.7,hR:[-.2,-.3,.2],hL:[.2,-.3,.2]}],
  [1,{fa:HP,py:-.82,rs:.05,rk:.2,ls:0,lk:.15,tp:0,np:-.7,hR:H_LADO(-1),hL:[.3,-.3,.0]}]];
 else if(q==='barriga')K=[[0,{fa:0,py:-.04,tp:.3,hR:[-.12,-.05,.25],hL:[.12,-.02,.25]}],   // na barriga: dobra-se, ajoelha, tomba de lado encolhido, mãos no ventre
  [.3,{fa:0,py:-.25,rs:.6,rk:.9,ls:.5,lk:.8,tp:.85,np:.4,hR:[-.1,-.08,.22],hL:[.1,-.05,.22]}],
  [.6,{fa:.15,py:-.5,rs:.9,rk:1.6,ls:.8,lk:1.55,tp:.9,np:.5,hR:[-.1,-.1,.22],hL:[.1,-.08,.22]}],
  [1,{fa:HP,py:-.82,rs:1.3,rk:1.7,ls:1.1,lk:1.6,tr:.4*sd,tp:.6,np:.5,hR:[-.1,-.12,.24],hL:[.1,-.1,.24]}]];
 else if(q==='peito')K=[[0,{fa:0,py:-.04,tp:-.15,hR:[-.15,.25,.2],hL:[.15,.25,.25]}],   // no peito: recua cambaleando, senta e deita de costas
  [.35,{fa:0,py:-.3,rs:.5,rk:.8,ls:.2,lk:.4,tp:-.3,np:.3,hR:[-.15,.25,.18],hL:[.3,-.2,-.2]}],
  [.65,{fa:.25,py:-.74,rs:1.4,rk:1.0,ls:1.2,lk:.7,tp:-.2,np:.4,hR:[-.3,-.42,-.2],hL:[.3,-.42,-.2]}],
  [1,{fa:HP,py:-.82,rs:.5,rk:.9,ls:.15,lk:.3,tp:0,np:.3,hR:[-.15,.25,.15],hL:[.4,.05,.0]}]];
 else if(q==='arqueia')K=[[0,{fa:0,py:-.03,tp:-.35,np:.5,hR:[-.3,0,-.05],hL:[.3,0,-.05]}],   // pelas costas: arqueia, joelhos cedem, cai de cara
  [.4,{fa:.15,py:-.35,rs:.1,rk:1.2,ls:.05,lk:1.3,tp:-.25,np:.4,hR:[-.35,-.1,-.1],hL:[.35,-.1,-.1]}],
  [1,{fa:HP,py:-.82,rs:0,rk:.35,ls:0,lk:.25,tp:0,np:-.5,hR:[-.35,.3,.15],hL:[.3,-.25,.05]}]];
 else{const dR=sd<0;K=[[0,{fa:0,py:-.06}],   // joelho: o lado ferido (sd -1 = direito) vai ao chão primeiro
  [.42,{fa:.1,py:-.45,rs:dR?0:.75,rk:dR?1.57:.95,ls:dR?.75:0,lk:dR?.95:1.57,tr:.25*sd,tp:.2,hR:[-.25,-.1,.35],hL:[.25,-.1,.35]}],
  [.72,{fa:.7,py:-.66,rs:dR?.3:.9,rk:1.3,ls:dR?.9:.3,lk:1.3,tr:.2*sd,hR:[-.32,-.25,.15],hL:[.32,-.25,.15]}],
  [1,{fa:HP,py:-.82,rs:.3,rk:.7,ls:.2,lk:.5,np:.2,hR:[-.3,.25,.15],hL:[.3,-.2,.1]}]]}
 const u=Math.min(1,f);for(let i=1;i<K.length;i++)if(u<=K[i][0]){const[a0,A]=K[i-1],[a1,B]=K[i];return mistura(A,B,ss((u-a0)/(a1-a0)))}
 return K[K.length-1][1]}
// ================= pilhas de corpos =================
// Cada corpo deitado ocupa volume: uma grade de 20 cm guarda a altura do topo dos corpos. Quem cai depois deita por cima
// (os montes de Azincourt). Quem está de pé pisa por cima, anda mais devagar e pode tropeçar.
const HC=.2,ESP=.26;let ALT=new Map();
const hk=(x,z)=>(Math.floor(x/HC)+50000)*100003+Math.floor(z/HC)+50000;
function altura(x,z){return PILHA?superficie(x,z):ALT.get(hk(x,z))||0}
const temPilha=()=>PILHA?PILHA.size>0:ALT.size>0;
// ---- peso por pé: a superfície é o próprio corpo deitado (cápsulas presas aos ossos da pose), sem degrau ----
// Pontos: os 11 que cedem (ver cedeOssos) e mais ombros e quadris, que acompanham o tronco.
const CEL_C=.3,NC=11,RP=[.11,.12,.1,.045,.04,.045,.04,.065,.05,.065,.05,.05,.05,.075,.075];
const SEG_C=[[0,1,.12],[1,2,.1],[11,3,.05],[3,4,.042],[12,5,.05],[5,6,.042],[13,7,.078],[7,8,.055],[14,9,.078],[9,10,.055]];
const DONO=[0,1,2,3,4,5,6,7,8,9,10,1,1,0,0],PAI_C=[-1,-1,1,1,3,1,5,0,7,0,9];
const PESO_C=[.27,.31,.08,.04,.02,.04,.02,.08,.03,.08,.03];   // parte do peso do corpo em cada ponto (Winter, SEG)
const K_C=[22e3,13e3,22e3,3e4,3e4,3e4,3e4,3e4,3e4,3e4,3e4],AFUNDA=[.045,.065,.03,.012,.01,.012,.01,.02,.012,.02,.012];   // N/m e limite: o tórax é o que mais cede
let PILHA=null,_cs=null,_ct=0;
const kc=(i,j)=>(i+50000)*100003+j+50000;
// altura do corpo mais alto sob o ponto; guarda qual cápsula (_cs) e onde nela (_ct), para receber a carga
function superficie(x,z){_cs=null;const L=PILHA.get(kc(Math.floor(x/CEL_C),Math.floor(z/CEL_C)));if(!L)return 0;let h=0;
 for(const c of L){const t=c.q>1e-6?clampR(((x-c.x)*c.dx+(z-c.z)*c.dz)/c.q,0,1):0,ex=x-c.x-c.dx*t,ez=z-c.z-c.dz*t,q=(ex*ex+ez*ez)/(c.R*c.R);if(q>=1)continue;
  const y=(c.y+c.dy*t)*(1-q*q);if(y>h){h=y;_cs=c;_ct=t}}
 return h}
function poeCarga(c,t,N,x,z){const S=c.m.apC,K=S.carga;K[c.a]+=N*(1-t);K[c.b]+=N*t;
 // peso fora do eixo do tronco também o faz rolar (momento em torno da linha quadril–pescoço)
 if(x!=null&&c.a===0){const A=S.p[0],B=S.p[1],ux=B[0]-A[0],uz=B[2]-A[2],l=hyp(ux,uz);if(l>.1)S.mom+=N*((z-c.m.z-A[2])*ux-(x-c.m.x-A[0])*uz)/l}}
function nosCorpo(m,S){m._nu=true;const M=bake(poseDe(m)).M;m._nu=false;
 const p=b=>[M[b][12],M[b][13],M[b][14]],c=Math.cos(m.yaw),s=Math.sin(m.yaw),hb=m.hBase||0;
 S.p=[p(1),p(14),M4.p(M[3],[0,.2,0]),p(5),M4.p(M[5],[0,-LB,0]),p(7),M4.p(M[7],[0,-LB,0]),p(9),M4.p(M[9],[0,-LS,0]),p(11),M4.p(M[11],[0,-LS,0]),p(4),p(6),p(8),p(10)]
  .map(q=>[c*q[0]+s*q[2],q[1]-hb,c*q[2]-s*q[0]])}
// Cada ponto do corpo caído é uma massa com mola: apoia no que houver embaixo dele, pende até onde a junta deixa
// e cede com a carga de quem pisa ou deita em cima. Morto e desmaiado não têm tônus; acordado resiste.
function montaCorpos(dt){PILHA=new Map();const L=[];for(const m of men)if(m.down&&m.fall>.55&&m.chao!=='rendido'&&!m.fis)L.push(m);L.sort((a,b)=>a.tq-b.tq);
 const alvo=new Array(NC);
 for(const m of L){let S=m.apC;
  if(!S||S.tq!==m.tq){const h=m.hBase||0;S=m.apC={tq:m.tq,L:new Array(NC).fill(h),V:new Array(NC).fill(0),carga:new Array(NC).fill(0),mom:0,rol:0,vr:0,p:null,n:0,D:null}}
  const mole=m.chao==='morto'||m.chao==='ko',parado=mole&&!(m.trans&&m.trans.t<m.trans.dur)&&!m.puxadoPor&&!m.aperta;
  if(!S.p||!parado||S.parado!==parado||++S.n>9){nosCorpo(m,S);S.n=0}S.parado=parado;
  const p=S.p,C=S.carga,kg=75*(m.massa||1)*9.81,pend=mole?.4:.12,kj=mole?1100:4200;
  const precisa=(x,y,z,r)=>superficie(m.x+x,m.z+z)+r*.85-y;
  for(let i=0;i<NC;i++){const q=p[i],n=precisa(q[0],q[1],q[2],RP[i]);alvo[i]=_cs?Math.max(0,n):0;
   if(_cs&&S.L[i]<n+.03)poeCarga(_cs,_ct,PESO_C[i]*kg+.9*C[i])}
  // o meio de cada osso também apoia
  for(const[a,b,r]of SEG_C){const A=p[a],B=p[b],n=precisa((A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2,r);if(!_cs||n<=0)continue;
   const i=DONO[a],j=DONO[b];alvo[i]=Math.max(alvo[i],n);alvo[j]=Math.max(alvo[j],n*.6)}
  alvo[0]=Math.max(alvo[0],alvo[1]-.28);alvo[1]=Math.max(alvo[1],alvo[0]-.28);
  // o que não tem apoio pende da junta de cima; braço em cima do próprio tronco vai com ele
  for(let i=2;i<NC;i++){const q=p[i],base=alvo[PAI_C[i]];let livre=0;
   if(i>6||hyp(q[0]-p[1][0]*.6-p[0][0]*.4,q[2]-p[1][2]*.6-p[0][2]*.4)>.26)livre=Math.min(pend,Math.max(0,q[1]+base-RP[i]-superficie(m.x+q[0],m.z+q[2])));
   alvo[i]=Math.max(alvo[i],base-livre)}
  // carga: a carne afunda e a junta sem apoio dobra até encostar
  const tronco=C[0]+C[1];
  for(let i=0;i<NC;i++){const N=C[i];C[i]=0;if(N<5)continue;const q=p[i],vao=Math.max(0,q[1]+alvo[i]-RP[i]-superficie(m.x+q[0],m.z+q[2]));
   alvo[i]-=Math.min(AFUNDA[i],N/K_C[i])+Math.min(vao,N/kj)}
  // acordado: encolhe-se sob o peso no tronco
  if(!mole&&m.chao==='consciente'&&tronco>150){const k=Math.min(1,tronco/800);alvo[2]+=.09*k;alvo[7]+=.13*k;alvo[9]+=.09*k}
  // para levantar o corpo volta à própria pose
  if(m.chao==='levanta'){const k=Math.min(1,m.tc/(.4*(m.levDur||2))),h=(alvo[0]+alvo[1])/2;for(let i=0;i<NC;i++)alvo[i]+=(h-alvo[i])*k}
  const w=mole?13:15,z=mole?.75:.95;
  for(let i=0;i<NC;i++){S.V[i]=clampR((S.V[i]+dt*w*w*(alvo[i]-S.L[i]))/(1+2*z*w*dt+w*w*dt*dt),-1.3,1.1);S.L[i]+=S.V[i]*dt}
  {const g=m.chao==='levanta'?0:clampR(S.mom/(mole?300:560),-.3,.3);S.mom=0;S.vr=(S.vr+dt*100*(g-S.rol))/(1+2*.7*10*dt+100*dt*dt);S.rol+=S.vr*dt}
  const h=m.hBase=Math.max(0,(S.L[0]+S.L[1])/2);let tem=Math.abs(S.rol)>.002;const D=S.L.map(v=>{const d=v-h;if(Math.abs(d)>.002)tem=true;return d});D.push(S.rol);S.D=tem?D:null;
  // entra na superfície para quem está por cima. Joelho ou braço erguido não vira degrau
  const teto=h+.3;
  for(const[a,b,r]of SEG_C){const A=p[a],B=p[b],i=DONO[a],j=DONO[b],x=m.x+A[0],zz=m.z+A[2],dx=B[0]-A[0],dz=B[2]-A[2],R=r+.085;
   const y=Math.max(0,Math.min(teto,A[1]+S.L[i]+r)),y1=Math.max(0,Math.min(teto,B[1]+S.L[j]+r));
   const c={m,a:i,b:j,x,z:zz,dx,dz,q:dx*dx+dz*dz,y,dy:y1-y,R};
   const i0=Math.floor((Math.min(x,x+dx)-R)/CEL_C),i1=Math.floor((Math.max(x,x+dx)+R)/CEL_C),j0=Math.floor((Math.min(zz,zz+dz)-R)/CEL_C),j1=Math.floor((Math.max(zz,zz+dz)+R)/CEL_C);
   for(let u=i0;u<=i1;u++)for(let v=j0;v<=j1;v++){const k=kc(u,v),l=PILHA.get(k);if(l)l.push(c);else PILHA.set(k,[c])}}}
 // altura do chão para o corpo de pé: a dos pés, na proporção do peso em cada um
 for(const m of men){if(m.down){if(m.chao==='rendido')m.hPe=0;continue}
  let h;if(m.pes){const[a,b]=m.pes,wa=a.w??.5,wb=b.w??.5,s=wa+wb;h=s>.02?((a.solo||0)*wa+(b.solo||0)*wb)/s:m.hPe||0}else h=altura(m.x,m.z);
  const w=9;m.vPe=clampR(((m.vPe||0)+dt*w*w*(h-(m.hPe||0)))/(1+2*w*dt+w*w*dt*dt),-1,.75);m.hPe=(m.hPe||0)+m.vPe*dt;if(Math.abs(m.hPe)<1e-4&&!h){m.hPe=0;m.vPe=0}}}
function montaPilhas(dt){if(P.apoios){montaCorpos(dt);return}PILHA=null;ALT=new Map();const L=[];for(const m of men)if(m.down&&m.fall>.55&&m.chao!=='rendido')L.push(m);L.sort((a,b)=>a.tq-b.tq);
 for(const m of L){const s=Math.sin(m.fd),c=Math.cos(m.fd),px=c,pz=-s;let h=0,soma=0;const pts=[];
  for(let i=-4;i<=4;i++){const t=i*.2;for(const w of[-.12,0,.12]){const x=m.x+s*t+px*w,z=m.z+c*t+pz*w;pts.push(x,z);const a=ALT.get(hk(x,z))||0;if(a>h)h=a;soma+=a}}
  const base=m.hBase||0;
  m.hBase=base+(.55*h+.45*soma/(pts.length/2)-base)*Math.min(1,dt*6);const top=m.hBase+ESP;
  for(let i=0;i<pts.length;i+=2){const k=hk(pts[i],pts[i+1]);if(!(ALT.get(k)>=top))ALT.set(k,top)}}
 for(const m of men)if(!m.down){const h=altura(m.x,m.z);m.hPe=(m.hPe||0)+(h-(m.hPe||0))*Math.min(1,dt*10)}else if(m.chao==='rendido'){m.hPe=0}}

// ================= troca de pegada =================
// As mãos deslizam pela haste (~1,2 m/s); trocar a mão de trás leva ~0,4 s; girar a haste de lâmina para martelo ~0,35 s.
// Enquanto troca, o preparo não avança e a força cai: é uma abertura para o outro.
function pegada(m,dt){if(m.pgap==null){m.pgap=GRIP2;m.troca=0;m.faceAng=0;m.tPgap=GRIP2;m.tTroca=0;m.tFace=0}
 const dg=m.tPgap-m.pgap;m.pgap+=Math.max(-1.2*dt,Math.min(1.2*dt,dg));
 const dtr=m.tTroca-m.troca;m.troca+=Math.max(-dt/.4,Math.min(dt/.4,dtr));
 const df=wrap(m.tFace-m.faceAng);m.faceAng+=Math.max(-9*dt,Math.min(9*dt,df));
 m.regrip=Math.abs(dtr)>.04||Math.abs(df)>.3;
 if(m.regrip){stats.trocasPega=(stats.trocasPega||0)+dt}}

// ================= espada (de mão e meia) com armadura =================
// Fontes: Fiore dei Liberi, Flos Duellatorum/Getty (1400–10), "spada en arme"; Ringeck/Liechtenauer, Kampffechten
// zu Fuß (c.1440); Talhoffer 1459/1467. Contra placa o corte não entra: meia-espada (mão esquerda no meio da lâmina)
// e estocada nas frestas (viseira, axila, virilha, palma da manopla); ou Mordschlag: segura pela lâmina e bate com
// o punho/cruz como martelo na cabeça. Contra malha, gibão ou sem armadura: cortes de cima (Oberhau/Zornhau),
// de baixo (Unterhau), na horizontal (Mittelhau), e estocada.
// Massa (espadas de mão e meia c.1400–1450, 1,2–1,5 kg): lâmina 0,95 kg com centro a 0,33 m da mão (afina para a
// ponta), cruz 0,12 kg, punho 0,1 kg, pomo 0,25 kg a 0,2 m atrás da mão → ponto de equilíbrio ~12 cm à frente
// da cruz; inércia em torno da mão ~0,15 kg·m². Girar a espada custa torque: com uma mão ~28 N·m, com duas ~50 N·m
// (as mãos afastadas fazem alavanca). Pegada pela lâmina (Mordschlag) leva o peso para longe das mãos: ~0,35 kg·m².
const ESPD={L:.86,m:1.42,I:.153,Im:.35,Ibr:.1,r:.65};
// pegadas: posição de cada mão ao longo da espada (0 = logo abaixo da cruz; + = para a ponta), torque
const PEG_E={uma:{R:0,L:null,tq:28},duas:{R:0,L:-.12,tq:50},meia:{R:0,L:.45,tq:45},mord:{R:.62,L:.42,tq:50}};
// guardas (Liechtenauer/Ringeck; Fiore): mão da direita no corpo e direção da ponta
const GUARDAS={
 vomTag:{h:[-.2,1.45,.06],v:[-.12,.92,-.36]},          // "do telhado": espada erguida sobre o ombro direito
 ochs:{h:[-.2,1.52,.2],v:[.22,-.22,.95]},              // "boi": punho junto à cabeça, ponta para o rosto do outro
 pflug:{h:[-.12,1.0,.26],v:[.1,.5,.86]},               // "arado": punho no quadril, ponta subindo para o rosto
 alber:{h:[-.05,.86,.3],v:[0,-.62,.78]},               // "tolo": ponta baixa à frente, convida o ataque
 langort:{h:[-.02,1.24,.52],v:[0,.1,1]},               // "ponta longa": braços estendidos
 meia:{h:[-.14,1.1,.15],v:[.1,.45,.88]},               // meia-espada (Fiore "posta breve" em armadura)
 uma:{h:[-.16,1.15,.2],v:[.05,.6,.8]},
 mord:{h:[-.14,1.25,.15],v:[-.05,.35,-.93]},
 porte:{h:[-.13,1.1,.26],v:[-.04,1,.06]}};                // em pé junto ao corpo: quem está no meio da fileira não espeta ninguém
const GUARDAS2=['vomTag','ochs','pflug','alber','langort'];
// técnicas: pegada, guarda de onde sai, mão e direção de ataque na armação (ponta; com cabo, o punho), giro do tronco
// [armação, golpe], inclinação, passo à frente (m/s), alvo no corpo do outro, tipo de ferimento
const TEC_E={
 // cortes de mestre de Liechtenauer
 zornhau:{nome:'Zornhau (corte da ira)',peg:'duas',g:'vomTag',h:[-.22,1.55,-.02],v:[-.3,.62,-.72],tw:[-.5,.4],tp:[-.1,.22],passo:1.4,alvo:[[.05,1.62,.05],[.15,1.42,.06]],tg:'corte'},
 krumphau:{nome:'Krumphau (corte torto, nas mãos)',peg:'duas',g:'vomTag',h:[-.18,1.5,0],v:[-.2,.75,-.6],tw:[-.3,.5],tp:[-.05,.25],passo:1.1,alvo:[[-.2,1.1,.3],[-.18,1.2,.2]],tg:'corte',cruza:1},
 zwerchhau:{nome:'Zwerchhau (corte de través, alto)',peg:'duas',g:'vomTag',h:[-.28,1.62,.05],v:[-.75,.18,-.62],tw:[-.55,.45],tp:[0,.1],passo:1.2,alvo:[[.05,1.65,.04]],tg:'corte'},
 schielhau:{nome:'Schielhau (corte vesgo, no ombro)',peg:'duas',g:'vomTag',h:[-.12,1.62,0],v:[.1,.8,-.55],tw:[-.25,.3],tp:[-.08,.22],passo:1.1,alvo:[[.2,1.45,.02],[.05,1.62,.05]],tg:'corte'},
 scheitelhau:{nome:'Scheitelhau (no alto da cabeça)',peg:'duas',g:'vomTag',h:[-.05,1.72,-.04],v:[-.05,.55,-.83],tw:[-.15,.1],tp:[-.15,.3],passo:1.2,alvo:[[0,1.76,.0]],tg:'corte'},
 // cortes simples dos dois lados
 oberhauE:{nome:'Oberhau pela esquerda',peg:'duas',g:'vomTag',h:[.2,1.52,-.02],v:[.32,.62,-.7],tw:[.45,-.35],tp:[-.1,.2],passo:1.2,alvo:[[-.05,1.62,.05],[-.15,1.42,.08]],tg:'corte'},
 unterhau:{nome:'Unterhau pela direita',peg:'duas',g:'alber',h:[-.28,.9,-.02],v:[-.45,-.55,-.7],tw:[-.45,.3],tp:[.08,-.05],passo:1.1,alvo:[[.12,1.1,.1],[-.1,.85,.1]],tg:'corte'},
 unterhauE:{nome:'Unterhau pela esquerda',peg:'duas',g:'alber',h:[.24,.9,-.02],v:[.45,-.55,-.7],tw:[.4,-.25],tp:[.08,-.05],passo:1.1,alvo:[[-.12,1.1,.1],[.1,.85,.1]],tg:'corte'},
 mittelhau:{nome:'Mittelhau pela direita',peg:'duas',g:'vomTag',h:[-.34,1.28,-.04],v:[-.85,.15,-.5],tw:[-.6,.45],tp:[0,.1],passo:1.1,alvo:[[-.05,1.3,.1],[-.05,1.55,.08]],tg:'corte'},
 mittelhauE:{nome:'Mittelhau pela esquerda',peg:'duas',g:'vomTag',h:[.3,1.28,-.04],v:[.85,.15,-.5],tw:[.5,-.4],tp:[0,.1],passo:1.1,alvo:[[.05,1.3,.1],[.05,1.55,.08]],tg:'corte'},
 // estocadas das guardas
 estOchs:{nome:'estocada de Ochs (de cima)',peg:'duas',g:'ochs',h:[-.18,1.5,.12],v:[.2,-.15,.96],tw:[-.25,.1],tp:[0,.2],passo:1.5,alvo:[[0,1.62,.14]],tg:'furo'},
 estPflug:{nome:'estocada de Pflug (de baixo)',peg:'duas',g:'pflug',h:[-.12,1.0,.15],v:[.08,.45,.89],tw:[-.25,.1],tp:[0,.25],passo:1.5,alvo:[[0,1.3,.13],[0,1.62,.14]],tg:'furo'},
 langort:{nome:'estocada em Langort (braços longos)',peg:'duas',g:'pflug',h:[-.1,1.15,.1],v:[0,.2,1],tw:[-.2,.05],tp:[0,.3],passo:1.7,alvo:[[0,1.3,.13]],tg:'furo'},
 // em armadura
 meia:{nome:'meia-espada nas frestas',peg:'meia',g:'meia',h:[-.14,1.12,.1],v:[.08,.3,1],tw:[-.25,.15],tp:[0,.3],passo:1.3,alvo:[[0,1.62,.14],[-.21,1.32,.07],[.21,1.32,.07],[0,.82,.12]],tg:'furo'},
 pomo:{nome:'golpe de pomo (meia-espada)',peg:'meia',g:'meia',cabo:1,h:[-.1,1.3,.02],v:[-.1,.4,.9],tw:[-.3,.3],tp:[0,.25],passo:1.2,alvo:[[0,1.64,.1]],tg:'impacto'},
 mord:{nome:'Mordschlag (punho como martelo)',peg:'mord',g:'mord',h:[-.16,1.55,.02],v:[-.35,.55,-.75],tw:[-.5,.4],tp:[-.15,.3],passo:1.2,alvo:[[0,1.66,.03]],tg:'impacto'},
 // uma mão (braço ferido)
 umaCima:{nome:'uma mão: de cima',peg:'uma',g:'uma',h:[-.25,1.55,-.05],v:[-.35,.6,-.7],tw:[-.45,.35],tp:[-.1,.15],passo:1,alvo:[[.05,1.62,.05],[-.15,1.4,.08]],tg:'corte'},
 umaLado:{nome:'uma mão: de lado',peg:'uma',g:'uma',h:[-.38,1.3,-.05],v:[-.85,.2,-.45],tw:[-.55,.4],tp:[0,.1],passo:1,alvo:[[-.05,1.45,.08]],tg:'corte'},
 umaRevés:{nome:'uma mão: revés',peg:'uma',g:'uma',h:[.25,1.45,.05],v:[.8,.35,-.45],tw:[.4,-.35],tp:[0,.1],passo:1,alvo:[[.08,1.5,.08]],tg:'corte'},
 umaPonta:{nome:'uma mão: estocada',peg:'uma',g:'uma',h:[-.15,1.15,.05],v:[0,.2,1],tw:[-.35,.15],tp:[0,.2],passo:1.4,alvo:[[0,1.62,.14],[0,1.3,.13]],tg:'furo'}};
function rodaPara(v,alvo,maxAng){const c=Math.max(-1,Math.min(1,dot(v,alvo))),ang=Math.acos(c);if(ang<=maxAng)return alvo.slice();
 let perp=sub(alvo,sc(v,c));if(len(perp)<1e-5)perp=ortho([0,1,0],v,[1,0,0]);perp=nrm(perp);return nrm(add(sc(v,Math.cos(maxAng)),sc(perp,Math.sin(maxAng))))}
function duasMaos(m){return !m.esc&&Math.max(m.ff.bD,m.ff.bE)<.6}
// escolha: pela armadura do outro, pela guarda dele (abertura) e sem repetir
function escolheTecE(m,o){if(m.sa.forca)return m.sa.forca;const arm=armDe(o);
 // A ponta é a primeira opção quando falta medida. De perto, encurtar
 // a alavanca. A trajetória ainda precisa passar pelo teste de aliados.
 const d=hyp(o.x-m.x,o.z-m.z);
 if(duasMaos(m)){
  if(d<.78)return Math.random()<.6?'pomo':'meia';
  if(d<1.06)return 'meia';
  if(d>ESPD.L+.48)return o.el>1?'estPflug':m.sa.ult==='langort'?'estOchs':'langort';
 }else if(d>ESPD.L+.48)return 'umaPonta';
 const tab=!duasMaos(m)?(arm==='placa'?{umaPonta:1,umaCima:.25}:{umaCima:.4,umaLado:.3,umaRevés:.25,umaPonta:.3})
  :arm==='placa'?{meia:.45,mord:.25,pomo:.12,zornhau:.06,scheitelhau:.06,estOchs:.06}
  :arm==='malha'?{zornhau:.14,krumphau:.08,zwerchhau:.1,schielhau:.06,scheitelhau:.06,oberhauE:.08,unterhau:.08,unterhauE:.05,mittelhau:.06,mittelhauE:.04,estOchs:.08,estPflug:.07,langort:.04,meia:.08,mord:.05}
  :{zornhau:.14,krumphau:.08,zwerchhau:.12,schielhau:.06,scheitelhau:.06,oberhauE:.1,unterhau:.1,unterhauE:.06,mittelhau:.08,mittelhauE:.06,estOchs:.07,estPflug:.06,langort:.05};
 const alto=o.el!=null&&o.el>1.0,riste=emRiste(m),w=(k)=>{let x=tab[k]*(k===m.sa.ult?.35:1)*(riste&&TEC_E[k].tg==='furo'?6:1);if(alto){if(/unter|mittel|krump/.test(k))x*=1.6;if(/scheitel|zorn/.test(k))x*=.7}return x};
 let s=0;for(const k in tab)s+=w(k);let x=Math.random()*s;for(const k in tab){x-=w(k);if(x<=0)return k}return Object.keys(tab)[0]}
// ================= malho de chumbo dos arqueiros (Azincourt: Monstrelet, Le Fèvre, Waurin — "maillets de plomb";
// o mesmo malho que cravava as estacas). Haste ~1 m, cabeça de chumbo ~2 kg: pesado na ponta, golpe lento e de muito
// impacto (concussão no elmo); de perto, mãos subindo pela haste (golpe curto) e coice com a ponta de trás. Mecânica de
// arma de duas mãos com massa na ponta, igual à do martelo de guerra (Le Jeu de la Hache, lado do martelo; Talhoffer).
// og = ponta de trás da haste; R/L = mão direita/esquerda medidas da ponta de trás; r = raio do golpe (mão → cabeça)
const MALHO={L:1.05,m:2.6,I:1.05,Im:1.05,Ibr:.1,r:.7,kg:110};
const PEG_M={duas:{R:.3,L:.04,tq:60,I:1.05,r:.7},curta:{R:.62,L:.42,tq:55,I:.34,r:.38},uma:{R:.1,L:null,tq:30,I:1.7,r:.9}};
const GUARD_M={alto:{h:[-.22,1.5,-.05],v:[-.1,.75,-.65],tw:-.3},meio:{h:[-.1,1.05,.25],v:[.15,.45,.88],tw:-.1},baixo:{h:[-.15,.9,.2],v:[.1,-.5,.86],tw:-.15},
 curta:{h:[-.1,1.2,.25],v:[0,.5,.86]},porte:{h:[-.13,1.05,.27],v:[-.04,1,.06]},uma:{h:[-.2,1.1,.15],v:[0,.7,.7]}};
const TEC_M={
 cima:{nome:'malho: de cima',peg:'duas',g:'alto',h:[-.15,1.7,-.1],v:[-.05,.6,-.8],tw:[-.35,.3],tp:[-.15,.35],passo:1.2,alvo:[[0,1.72,0],[0,1.66,.06]],tg:'impacto'},
 cimaE:{nome:'malho: de cima pela esquerda',peg:'duas',g:'alto',h:[.15,1.65,-.1],v:[.2,.6,-.75],tw:[.3,-.25],tp:[-.12,.3],passo:1.1,alvo:[[.06,1.68,.04]],tg:'impacto'},
 lado:{nome:'malho: de lado',peg:'duas',g:'alto',h:[-.4,1.4,-.1],v:[-.85,.2,-.45],tw:[-.6,.5],tp:[0,.1],passo:1.1,alvo:[[-.1,1.65,.05],[-.18,1.4,.05]],tg:'impacto'},
 ladoE:{nome:'malho: de lado pela esquerda',peg:'duas',g:'alto',h:[.36,1.4,-.1],v:[.85,.2,-.45],tw:[.5,-.4],tp:[0,.1],passo:1,alvo:[[.1,1.65,.05],[.18,1.4,.05]],tg:'impacto'},
 baixo:{nome:'malho: de baixo',peg:'duas',g:'baixo',h:[-.3,.75,-.05],v:[-.4,-.6,-.6],tw:[-.45,.3],tp:[.1,-.1],passo:1,alvo:[[0,1.55,.12],[0,.85,.12]],tg:'impacto'},
 pernas:{nome:'malho: nas pernas',peg:'duas',g:'baixo',h:[-.4,.9,-.05],v:[-.8,-.3,-.5],tw:[-.5,.4],tp:[.15,.25],passo:1,alvo:[[-.1,.5,.1],[.1,.5,.1]],tg:'impacto',efeito:'equil'},
 estocada:{nome:'malho: estocada com a cabeça',peg:'duas',g:'meio',reto:1,h:[-.1,1.2,.05],v:[0,.25,.97],tw:[-.2,.1],tp:[0,.3],passo:1.6,alvo:[[0,1.62,.14],[0,1.3,.13]],tg:'impacto'},
 coice:{nome:'malho: coice (ponta de trás)',peg:'duas',g:'meio',cabo:1,h:[-.08,1.35,.1],v:[-.1,.3,.95],tw:[-.3,.3],tp:[0,.25],passo:1.3,alvo:[[0,1.64,.1]],tg:'impacto'},
 curtaCima:{nome:'malho curto: de cima',peg:'curta',g:'curta',h:[-.12,1.6,.05],v:[-.05,.7,-.7],tw:[-.25,.2],tp:[-.05,.3],passo:.9,alvo:[[0,1.7,.02]],tg:'impacto'},
 curtaLado:{nome:'malho curto: de lado',peg:'curta',g:'curta',h:[-.3,1.4,.05],v:[-.8,.3,-.5],tw:[-.4,.35],tp:[0,.1],passo:.8,alvo:[[-.1,1.62,.05]],tg:'impacto'},
 umaCima:{nome:'malho com uma mão',peg:'uma',g:'uma',h:[-.25,1.6,-.05],v:[-.3,.6,-.7],tw:[-.4,.3],tp:[-.1,.2],passo:1,alvo:[[0,1.7,.02]],tg:'impacto'}};
function escolheTecM(m,o){if(m.sa.forca)return m.sa.forca;const{dE}=espaco(m);let fL=9;for(const f of m.nb)if(f.team===m.team&&!f.down&&f!==m)fL=Math.min(fL,hyp(f.x-m.x,f.z-m.z));
 const tab=!duasMaos(m)?{umaCima:1}:(dE<1.1||fL<.75)?{curtaCima:.35,curtaLado:.25,coice:.2,estocada:.2}
  :{cima:.2,cimaE:.1,lado:.15,ladoE:.1,baixo:.08,pernas:.12,estocada:.12,coice:.05,curtaCima:.04,curtaLado:.04};
 const w=k=>tab[k]*(k===m.sa.ult?.35:1);let s=0;for(const k in tab)s+=w(k);let x=Math.random()*s;for(const k in tab){x-=w(k);if(x<=0)return k}return Object.keys(tab)[0]}
const WEAP={espada:{D:ESPD,PEG:PEG_E,G:GUARDAS,G2:GUARDAS2,T:TEC_E,esc:(m,o)=>escolheTecE(m,o),stat:'tecE'},
 malho:{D:MALHO,PEG:PEG_M,G:GUARD_M,G2:['alto','meio','baixo'],T:TEC_M,esc:(m,o)=>escolheTecM(m,o),stat:'tecM'}};
// ================= lança de hoplita e escudo (áspide) =================
// Dóri: haste de freixo de ~2,3 m, ponta em folha à frente e conto de bronze (sauroter) atrás, ~1,6 kg; a mão segura a 0,66 m do conto,
// no equilíbrio (o conto pesa mais que a ponta), e sobra 1,64 m à frente. Áspide: ~0,9 m de diâmetro, ~7 kg, preso ao antebraço esquerdo. Dois usos (vasos
// coríntios e áticos; Matthew 2012; Hanson 1989): por cima, a mão acima do ombro e a lança passando sobre a borda dos escudos; por baixo,
// na altura do quadril, pela direita do escudo. Com os escudos encostados na fileira só sobra o caminho de cima.
// Nada disso é regra: a lança é testada contra os escudos dos vizinhos (arcoLivre, escolheGuarda) e só sai o golpe que tem passagem.
const LANCA={L:2.3,m:1.6,I:1.2,Im:1.2,Ibr:.1,r:1.45};
const PEG_L={uma:{R:.66,L:null,tq:27,alc:1.5},curta:{R:1.1,L:null,tq:27,alc:1.06}};   // curta: a mão corre para a frente quando o outro passou da ponta
// onde a mão está na haste agora (m do conto): escorrega entre as pegadas, não salta
function punhoL(sa){return sa.R??PEG_L.uma.R}
const GUARD_L={langort:{h:[-.26,1.6,.16],v:[.02,-.05,1],tw:-.15},fila2:{h:[-.38,1.8,.08],v:[.02,-.05,1],tw:-.2},rasa:{h:[-.3,1.02,.14],v:[.05,.1,1],tw:-.15},alta:{h:[-.26,1.62,.04],v:[.04,-.08,1],tw:-.25},
 baixa:{h:[-.3,1.0,.06],v:[.06,.16,1],tw:-.2},porte:{h:[-.3,1.02,.14],v:[-.03,1,.05]}};
const TEC_L={
 cimaRosto:{nome:'lança: por cima, no rosto',peg:'uma',g:'alta',h:[-.29,1.68,-.14],v:[.05,-.05,1],tw:[-.45,.35],tp:[-.06,.2],passo:1.3,alvo:[[0,1.62,.14],[0,1.5,.08]],tg:'furo'},
 cimaPeito:{nome:'lança: por cima da borda, no peito',peg:'uma',g:'alta',h:[-.28,1.7,-.12],v:[.05,-.2,1],tw:[-.45,.35],tp:[-.06,.26],passo:1.3,alvo:[[0,1.36,.13],[-.17,1.42,.07],[.17,1.42,.07]],tg:'furo'},
 cimaPerna:{nome:'lança: de cima para baixo, na perna',peg:'uma',g:'alta',h:[-.29,1.66,-.06],v:[.05,-.6,.8],tw:[-.4,.3],tp:[-.04,.32],passo:1,alvo:[[.1,.62,.09],[-.1,.62,.09],[.1,.32,.08]],tg:'furo'},
 baixoVentre:{nome:'lança: por baixo, no ventre',peg:'uma',g:'baixa',h:[-.32,.98,-.2],v:[.1,.05,1],tw:[-.45,.35],tp:[0,.22],passo:1.6,alvo:[[0,1.02,.12],[0,.84,.12]],tg:'furo'},
 baixoPeito:{nome:'lança: por baixo, subindo ao peito e à garganta',peg:'uma',g:'baixa',h:[-.32,.95,-.18],v:[.1,.3,.95],tw:[-.45,.35],tp:[.05,.16],passo:1.5,alvo:[[0,1.32,.13],[0,1.52,.08]],tg:'furo'},
 baixoCoxa:{nome:'lança: por baixo, na coxa',peg:'uma',g:'baixa',h:[-.32,1,-.16],v:[.1,-.2,1],tw:[-.4,.3],tp:[0,.28],passo:1.4,alvo:[[.1,.68,.09],[-.1,.68,.09]],tg:'furo'},
 curtaRosto:{nome:'lança curta: de cima, no rosto e no pescoço',peg:'curta',g:'alta',h:[-.29,1.72,-.1],v:[.05,-.3,1],tw:[-.45,.35],tp:[-.06,.24],passo:.8,alvo:[[0,1.62,.14],[0,1.5,.08],[.15,1.44,.05]],tg:'furo'},
 curtaVentre:{nome:'lança curta: por baixo, no ventre',peg:'curta',g:'baixa',h:[-.32,1,-.16],v:[.1,.1,1],tw:[-.45,.35],tp:[0,.2],passo:.9,alvo:[[0,1.02,.12],[0,1.3,.13]],tg:'furo'},
 haste:{nome:'lança: bate com a haste de lado',peg:'uma',g:'alta',h:[-.36,1.5,.02],v:[-.75,.25,.6],tw:[-.45,.4],tp:[0,.08],passo:.7,alvo:[[-.05,1.58,.05],[-.18,1.42,.05]],tg:'impacto'},
 caidoPonta:{nome:'lança: ponta para baixo',peg:'uma',g:'alta',h:[-.24,1.62,.02],v:[0,-.7,.7],tw:[-.2,.15],tp:[-.05,.35],passo:.3,alvo:[[0,.2,0]],tg:'furo'},
 caidoConto:{nome:'lança: conto (ponta de trás) para baixo',peg:'uma',g:'porte',cabo:1,h:[-.22,1.45,.24],v:[0,-.95,.3],tw:[-.15,.15],tp:[-.05,.4],passo:.2,alvo:[[0,.2,0]],tg:'furo'}};
function escolheTecL(m,o){if(m.sa.forca)return m.sa.forca;const fila=mesmaFrente(m);
 // Apoio por cima do ombro só se existir um corredor até o alvo.
 if(fila&&m.slot?.[1]===1&&hyp(o.x-m.x,o.z-m.z)>1.72)
  return m.sa.ult==='cimaRosto'?'cimaPeito':'cimaRosto';
 const tab=hyp(o.x-m.x,o.z-m.z)<1.72?{curtaRosto:.6,curtaVentre:fila?.15:.4}:o.esc?{cimaRosto:.4,cimaPeito:.2,cimaPerna:fila?.12:.2,baixoCoxa:fila?.04:.22,baixoVentre:.04,haste:fila?0:.05}
  :{cimaRosto:.3,cimaPeito:.4,cimaPerna:.1,baixoVentre:fila?.08:.28,baixoPeito:fila?.05:.2,baixoCoxa:fila?.05:.14,haste:fila?0:.05},
 w=k=>tab[k]*(k===m.sa.ult?.45:1);let s=0;for(const k in tab)s+=w(k);let x=Math.random()*s;for(const k in tab){x-=w(k);if(x<=0)return k}return Object.keys(tab)[0]}
// em guarda a ponta acompanha quem está mais perto à frente (o alvo), até onde o corpo gira sem sair da fileira
function apontaL(m,G){const o=m.tgt;if(o&&!o.down){const q=toB(m,[o.x,1.38,o.z]),d=sub(q,G.h);if(d[2]>.7&&Math.abs(d[0])<d[2]*.55){d[1]=clampR(d[1],-.22*d[2],.1*d[2]);return nrm(d)}}return nrm(G.v)}
function mesmaFrente(m){return!!m.uni&&!m.solto&&(m.uni.modo==='falange'||m.uni.modo==='parede')}
WEAP.lanca={D:LANCA,PEG:PEG_L,G:GUARD_L,G2:['alta','baixa'],T:TEC_L,esc:(m,o)=>escolheTecL(m,o),stat:'tecL',livre:true,alc:1.5};
// ---------- escudo: objeto na mão esquerda, movido com a força limitada do braço ----------
// m.es.h = mão esquerda (corpo). Sem ameaça cobre do queixo à coxa; com um golpe vindo, vai para a altura dele no tempo de reação do
// homem; cansado, desce. As caixas do escudo estão em caixasDeM: lâmina, haste e flecha param nele, seja de quem for.
const ESCUDO={m:7,h:[-.06,1.19,.32],n:[-.17,.03,1],alc:.55};
function passoEscudo(m,sa,dt){const E=m.es||(m.es={h:ESCUDO.h.slice(),v:[0,0,0],dx:0,dy:0,f:-1,id:null,ve:false,n:ESCUDO.n.slice(),q:null,t:0,bate:null});
 if(E.f!==frameN){E.f=frameN;const a=ameacaMao(m)||ameaca(m);const id=a?a.sa?a.sa.golpeId:a.plan:null;
  if(id!==E.id){E.id=id;E.t=0;E.ve=Math.random()<.8+.2*(m.experiencia||0)-.25*m.fear-.25*(1-m.stam)}E.t+=1/30;E.q=a&&E.ve&&E.t>(m.reac||.2)*.55?interpoe(m,a):null;desviaEscudo(m,sa,E)}
 let t=[ESCUDO.h[0]+E.dx,ESCUDO.h[1]+E.dy-.07*(1-m.stam),ESCUDO.h[2]];
 let n=ESCUDO.n;if(E.q){t=add(E.q.p,[E.dx*.5,E.dy*.5,0]);n=E.q.n}
 E.n=nrm(add(E.n,sc(sub(n,E.n),Math.min(1,dt*(E.q?11:5)))));
 let kp=130,fo=1;if(sa.st==='escudada'){kp=420;fo=1.6;t=sa.t<.15?[ESCUDO.h[0]+.02,1.2,.22]:[ESCUDO.h[0]+.04,1.27,.56]}
 if(m._omE){const d=sub(t,m._omE),l=len(d);if(l>ESCUDO.alc)t=add(m._omE,sc(d,ESCUDO.alc/l))}
 let a=sub(sc(sub(t,E.h),kp),sc(E.v,1.8*Math.sqrt(kp)));const mx=250*fo*forcaMao(m)/(ESCUDO.m+2.5),l=len(a);if(l>mx)a=sc(a,mx/l);
 E.v=add(E.v,sc(a,dt));E.h=add(E.h,sc(E.v,dt));
 if(m._omE){const d=sub(E.h,m._omE),l=len(d);if(l>.56)E.h=add(m._omE,sc(d,.56/l))}
 if(E.h[2]<.2)E.h[2]=.2}
// a própria lança não atravessa o próprio escudo: onde a haste cruza o plano dele, a borda sai do caminho
// põe o escudo na linha entre quem bate e o lugar em que o golpe vai cair; devolve onde a mão vai e para onde o disco olha
function interpoe(m,a){const al=a.sa&&a.sa.o===m&&a.sa.ptB?a.sa.ptB:a.seg?pontoSeg([0,1.1,.05],[0,1.65,.05],toB(m,a.seg[1])):[0,1.5,.05],S=toB(m,[a.x,a.sa&&a.sa.tg!=='furo'&&al[1]>1.35?1.95:1.5,a.z]),d=nrm(sub(S,al)),c=add(al,sc(d,.36));
 const yaw=clampR(Math.atan2(d[0],d[2]),-.75,.95),n=nrm([Math.sin(yaw),clampR(d[1],-.3,.3),Math.cos(yaw)]);
 return{n,p:[clampR(c[0]-.19,-.24,.16),clampR(c[1]+.03,.98,1.5),clampR(c[2]-.08,.24,.42)]}}
function desviaEscudo(m,sa,E){let dx=0,dy=0;const c=m._cb&&m._cb.find(k=>k.b===24);
 if(c&&sa.tipo==='lanca'&&sa.v&&sa.sacada){const M=m._esM;if(M){const C=[M[12],M[13],M[14]],[A,B]=trechoArma(sa,sa.g,sa.v),L=M4.p(c.I,A),K=M4.p(c.I,B),dz=K[2]-L[2];
   if(Math.abs(dz)>1e-3){const u=-L[2]/dz;if(u>-.02&&u<1.02){const x=L[0]+(K[0]-L[0])*u,y=L[1]+(K[1]-L[1])*u,r=hyp(x,y),f=ESC_R+.05-r;if(f>0){const n=r>.02?[-x/r,-y/r]:[1,0];dx=clampR(n[0]*f*M[0]+n[1]*f*M[4],-.05,.16);dy=clampR(n[0]*f*M[1]+n[1]*f*M[5],-.22,.05)}}}}}
 const k=dx||dy?.5:.12;E.dx+=((dx?E.dx+dx:0)-E.dx)*k;E.dy+=((dy?E.dy+dy:0)-E.dy)*k;E.dx=clampR(E.dx,-.05,.16);E.dy=clampR(E.dy,-.22,.05)}
// empurrão com o escudo (othismos de um homem só): recolhe, joga o escudo e o corpo para a frente. Quem está encostado leva o impulso
function escudada(m,dt){const sa=m.sa,E=m.es;if(sa.t>.15&&!sa.acertou){m.vx+=Math.sin(m.yaw)*dt*5;m.vz+=Math.cos(m.yaw)*dt*5;
  for(const o of (m.nbi||m.nb)){if(o.team===m.team||o.down)continue;const q=toB(m,[o.x,0,o.z]);if(q[2]<.2||q[2]>.92||Math.abs(q[0]-.12)>.5)continue;
   const v=Math.max(.4,E.v[2]+1),J=Math.min(80,(ESCUDO.m+14)*v),M=75*(o.massa||1),k=o.esc?.55:1,dx=Math.sin(m.yaw),dz=Math.cos(m.yaw);
   o.vx+=dx*J/M;o.vz+=dz*J/M;m.vx-=dx*J/M*.45;m.vz-=dz*J/M*.45;o.equil-=J*.009*k;sa.acertou=true;E.v=sc(E.v,.3);stats.escudadas=(stats.escudadas||0)+1;
   if(o.sa&&!o.jog&&(o.sa.st==='arma'||o.sa.st==='golpe')&&Math.random()<.7*k){o.sa.st='volta';o.sa.t=0;o.sa.serie=0}o.cool=Math.max(o.cool,.25*k+.3*Math.random()*k);
   evento([o.x,1.25,o.z],`escudada: ${J|0} N·s`,'#9cf');break}}
 if(sa.t>.42){sa.st='volta';sa.t=0;sa.pausa=.15+.4*Math.random()}}
// golpe que parou no escudo: não fere; o braço cede e o homem sente o tranco
function noEscudo(o,c,E){stats.noEscudo=(stats.noEscudo||0)+1;if(o.es)o.es.v[2]-=Math.min(1.6,Math.sqrt(Math.max(0,E))*.13);o.equil-=Math.min(.25,E*.0012);o.stam=Math.max(0,o.stam-E/6000);return'parou no escudo'}
// pega lança e escudo (ordem de falange ou composição); a espada fica na bainha para quando o inimigo passar da ponta
function armaLanca(m,ja){if(m.sa)guardar(m);m.equipamento='lanca';m.larga=true;m.armaChao=null;if(!ja)m.trans={from:poseDe(m),t:0,dur:.45};sacar(m,'lanca');m.st='guarda'}
// chão: a lança e o escudo caem de onde estavam (queda livre) e ficam deitados
function soltaObjeto(m,b,p,y,z){const f=v=>paraW(m,v);return{t:simT,b,p:toW(m,p),y:nrm(f(y)),z:nrm(f(z))}}
function largaLanca(m){const sa=m.sa;if(!sa||sa.tipo!=='lanca'||!sa.sacada||!sa.v)return;const og=sub(sa.g,sc(sa.inv?sc(sa.v,-1):sa.v,punhoL(sa)));m.lcChao=soltaObjeto(m,23,og,sa.inv?sc(sa.v,-1):sa.v,[0,1,0])}
function largaEscudo(m){if(!m.esc)return;const M=m._esM;m.esc=0;m.es=null;if(M)m.escChao=soltaObjeto(m,24,[M[12],M[13],M[14]],[M[4],M[5],M[6]],[M[8],M[9],M[10]])}
function matObjeto(m,O){const t=simT-O.t,k=Math.min(1,t/.55),q=k*k*(3-2*k);let y=O.y,z=O.z,p=O.p.slice();
 if(O.b===23){const l=hyp(y[0],y[2]),d=l>.05?[y[0]/l,0,y[2]/l]:[Math.sin(m.yaw),0,Math.cos(m.yaw)],me=add(p,sc(y,1.15)),n=nrm(add(sc(y,1-q),sc(d,q)));me[1]=Math.max(.025+1.15*Math.abs(n[1]),me[1]-4.9*t*t);y=n;p=sub(me,sc(n,1.15))}
 else{const c=[z[0],0,z[2]],n=nrm(add(sc(z,1-q),[0,q,0]));p[1]=Math.max(.05+.43*Math.sqrt(Math.max(0,1-n[1]*n[1])),p[1]-4.9*t*t);z=n}
 const Y=nrm(O.b===23?paraB(m,y):ortho(paraB(m,y),nrm(paraB(m,z)),[1,0,0])),Z=O.b===23?ortho([0,1,0],Y,[1,0,0]):nrm(paraB(m,z));return M4.B(crs(Y,Z),Y,Z,toB(m,p))}
// a lança não serve mais (inimigo colado há tempo): solta-a e puxa a espada, sem largar o escudo
function lancaParaEspada(m){largaLanca(m);guardar(m);m.equipamento='espada';sacar(m,'espada');stats.lancaParaEspada=(stats.lancaParaEspada||0)+1}
function poseEscudo(m,p){if(m.esc&&m.es&&!m.down&&!m.ajoelha){p.es={n:m.es.n};p.hLb=m.es.h.slice();p.hL=null;p.naHaste=false}
 else if(m.escChao)p.es={m:matObjeto(m,m.escChao)};
 if(m.lcChao&&!p.lc){const B=matObjeto(m,m.lcChao);p.lc={g:[B[12],B[13],B[14]],d:[B[4],B[5],B[6]],e:[B[8],B[9],B[10]],chao:true}}}
// mãos e espada no corpo: og = cruz; d = lâmina (cruz → ponta); com cabo (Mordschlag, pomo) o ataque é pelo punho
// A mesma coordenada longitudinal serve à pose e à varredura da lâmina.
// Na troca a mão de apoio sai do eixo para contornar a mão principal.
function progressoPegada(sa){
 const u=clampR(sa.t/.35,0,1);
 return u*u*(3-2*u);
}
function apoioDireito(sa){
 if(sa.tipo==='lanca')return punhoL(sa);
 const tabela=WEAP[sa.tipo].PEG,r=tabela[sa.peg].R;
 if(sa.st!=='troca'||!tabela[sa.pegNova])return r;
 return r+(tabela[sa.pegNova].R-r)*progressoPegada(sa);
}
function espadaPose(m){
 const sa=m.sa,tabela=WEAP[sa.tipo].PEG,pg=tabela[sa.peg],d=sa.inv?sc(sa.v,-1):sa.v;
 const og=sub(sa.g,sc(d,apoioDireito(sa)));
 const r=sa.recolheE||0;
 const destino=q=>q.L!=null?add(og,sc(d,q.L)):[.22+.02*r,1.12-.12*r,.28-.2*r];
 let hL=destino(pg);
 const troca=sa.st==='troca'&&sa.tipo!=='lanca'&&tabela[sa.pegNova];
 if(troca){
  const u=progressoPegada(sa),lado=ortho([1,0,0],d,[0,0,1]);
  hL=add(add(sc(hL,1-u),sc(destino(troca),u)),sc(lado,.15*4*u*(1-u)));
 }
 return {og,d,hL,dupla:!troca&&pg.L!=null};
}

// ================= pés no chão: o corpo anda pelos passos =================
// Cada pé tem posição no mundo. Pé plantado não desliza; quando fica longe de onde deveria estar (o corpo andou,
// girou ou foi empurrado), ele sobe e pisa no lugar novo, um pé de cada vez. O corpo só se afasta do pé de apoio
// até o alcance da perna: se o outro pé ainda está no ar, a perna segura o corpo e o empurrão vira desequilíbrio.
// Cadência e passada (Murray 1964; marcha com carga: Knapik 1996): ~1,8 passos/s e ~0,75 m a 1,4 m/s.
// Jeito de andar de cada homem: sai do seu número (a mesma semente que o desenho usa para a altura e a largura do corpo), então é
// sempre o mesmo homem e não consome sorteios da batalha. A cada passo o estado (fôlego, medo) encurta, arrasta e curva.
function sorteAndar(s,k){let h=(Math.imul(s,747796405)+Math.imul(k,2891336453|0)+12345)>>>0;h=(h^(h>>>16))>>>0;h=Math.imul(h,2246822519|0)>>>0;h=(h^(h>>>13))>>>0;h=Math.imul(h,3266489917|0)>>>0;h=(h^(h>>>16))>>>0;return(h&65535)/65535}
const ANDAR_IGUAL={porte:0,vel:1,tempo:1,largura:1,abre:0,pe:1,quadril:1,ombro:1,mola:1,tronco:0,cabeca:0,coxo:0,braco:.55,espelho:false,folga:.3,atraso:0};
function andarDe(m){if(m.andar)return m.andar;if(P.andarIgual||m.idx==null)return ANDAR_IGUAL;
 const s=m.idx%2048,u=k=>sorteAndar(s,k),n=k=>(u(k)+u(k+1)+u(k+2)-1.5)/1.5;   // n: -1..1, a maioria perto da média
 const alto=u(5)*2-1,porte=u(6)*2-1;   // os mesmos números do shader (alt e gx em render.js): baixo/alto, estreito/largo
 return m.andar={porte,
  vel:1+.2*n(40)-.03*porte+.03*alto,    // ritmo preferido
  tempo:1+.32*n(43)+.03*porte+.04*alto,  // duração do passo: na mesma velocidade, maior = passada longa e lenta; menor = curta e ligeira
  largura:1+.35*n(46)+.2*porte,          // distância lateral entre os pés
  abre:.1+.11*n(49)+.03*porte,           // ponta dos pés para fora (rad)
  pe:1+.4*n(52)-.12*porte,               // altura do pé no balanço
  quadril:1+.5*n(55)+.25*porte,          // balanço do quadril para o lado do apoio
  ombro:1+.55*n(58),                     // contrarrotação do tronco
  mola:1+.45*n(61),                      // sobe e desce
  tronco:.13*n(64),cabeca:.14*n(67),     // curvado ou ereto; cabeça baixa ou alta
  braco:.55+.45*n(76),                   // quanto o braço livre balança
  coxo:.06*n(70),                        // uma perna sempre um pouco mais lenta que a outra
  espelho:u(73)<.5,                      // pé que fica à frente e pé que sai primeiro
  folga:.16+.22*u(74),atraso:.5*u(75)}}  // quanto se deixa sair do lugar antes de corrigir (m); demora para arrancar (s)
// Na marcha em ordem cada um vai no seu ritmo até sair do lugar além da sua folga; então aperta ou segura o passo até voltar.
// Devolve a velocidade no rumo da unidade; 'atras' = quanto o lugar está à frente do homem.
function ritmoMarcha(m,atras,v){const a=andarDe(m);
 if(m.acerta){if(m.acerta*atras<.04)m.acerta=0}else if(Math.abs(atras)>a.folga)m.acerta=Math.sign(atras);
 const fora=Math.max(0,Math.abs(atras)-a.folga);
 if(m.acerta>0)return v*(1.18+.1*a.vel)+fora*.9;
 if(m.acerta<0)return Math.max(0,v*.78-fora*1.5);
 return v*a.vel}
const PE_R=.74,PASSO_R=.58;   // PASSO_R: pé plantado mais longe que isso do centro já pede passo (o quadril não desce para alcançá-lo)
// passada (calcanhar a calcanhar entre os dois pés) ~0,7 m andando; mais curta perto do inimigo
function limPasso(m,p,o){const perto=m.tgt&&!m.flee&&hyp(m.tgt.x-m.x,m.tgt.z-m.z)<3.2,L=(m.st==='marcha'||m.flee) ? .86 : perto ? (m.st==='guarda'?.61:.5) : .72,dx=p[0]-o[0],dz=p[1]-o[1],d=hyp(dx,dz);return d<=L?p:[o[0]+dx*L/d,o[1]+dz*L/d]}
// De lado as pernas não se cruzam: um pé abre e o outro só fecha até junto dele. Cada pé pisa do seu lado do pé de apoio.
const SEPARA=.12;
function passoSeguro(m,i,p,o){
 if(!m.ajoelha&&!m.recupera){const c=Math.cos(m.yaw),s=Math.sin(m.yaw),l=i?1:-1,falta=SEPARA-l*((p[0]-o[0])*c-(p[1]-o[1])*s);
  if(falta>0)p=[p[0]+l*falta*c,p[1]-l*falta*s]}
 return limPasso(m,p,o);
}
function pesAlvo(m,x,z,sp,fr){const luta=m.st==='preparo'||m.st==='golpe'||m.st==='volta',k=luta||m.ajoelha?0:Math.min(1,Math.max(0,(sp-.15)/.3));
 const a=andarDe(m),lp=.11*a.largura*(1-.15*clampR((sp-1.5)/1.25,0,1)*(a===ANDAR_IGUAL?0:1));
 const pf=.3+.35*m.passo,tr=-.36-.08*Math.max(0,-m.peso),R=[-.16+(.16-lp)*k,tr*(1-k)],L=[.14-(.14-lp)*k,pf*(1-k)];
 // longe do inimigo não há guarda: metade dos homens descansa com o outro pé à frente
 if(a.espelho&&m.st==='marcha'&&!m.arq){R[1]=pf*(1-k);L[1]=tr*(1-k)}
 const c=Math.cos(m.yaw),s=Math.sin(m.yaw),fx=m.vx*fr*k,fz=m.vz*fr*k;
 return[R,L].map(q=>[x+c*q[0]+s*q[1]+fx,z-s*q[0]+c*q[1]+fz])}
function iniciaPes(m){m.pes=pesAlvo(m,m.x,m.z,0,0).map(p=>({p,yaw:m.yaw,ar:false,t:0,tc:1,de:p,para:p,dur:.3,h:0,fp:0}));m.pyW=-.03;m.pxW=0}
// Ciclo da marcha (Perry 1992; Winter 1991): calcanhar toca com a ponta para cima, o pé rola e assenta (joelho ~15°);
// o corpo passa por cima do pé de apoio (o quadril sobe no meio do apoio e desce no apoio duplo, ~4–5 cm);
// o calcanhar de trás descola e o pé sai pela ponta; no balanço o joelho dobra (~60°) para o pé não raspar no chão.
// A pelve gira (~±6°) e desloca para o lado do pé de apoio (~3 cm); o tronco gira ao contrário.
function alturaApoio(a){return (a>0?.21:.085)*Math.sin(Math.abs(a))}
// A sola ocupa mais de uma célula. Calcanhar, centro e ponta podem
// tocar superfícies diferentes, mesmo com o centro da pelve no chão.
let _solaC=null,_solaT=0;
function pisoSola(p,yaw){
 _solaC=null;
 if(!temPilha())return 0;
 const s=Math.sin(yaw),c=Math.cos(yaw);
 let h=0;
 for(const d of [-.075,.055,.19])for(const l of [-.048,0,.048]){
  const a=altura(p[0]+s*d+c*l,p[1]+c*d-s*l);
  if(a>h){h=a;if(PILHA){_solaC=_cs;_solaT=_ct}}}
 return h;
}
// Peso por pé: o pé em balanço vai da altura de onde saiu à de onde vai pisar, passando por cima do que houver no meio.
// Subir pede passo mais demorado. Pisando, o pé acompanha o corpo de baixo, que cede com a carga.
function apoioCorpos(m,dt){
 const pes=m.pes,peso=(m.cargaFisica?.total||75)*9.81;
 for(const f of pes){
  if(f.solo==null)f.solo=pisoSola(f.p,f.yaw);
  let alvo;const piso=temPilha()?pisoSola(f.p,f.yaw):0;
  if(f.ar){
   const fim=temPilha()?pisoSola(f.para,f.yaw):0;
   if(!f.emVoo||f.h1==null){f.h0=f.solo;f.h1=fim;if(!m.recupera)f.dur+=.7*Math.abs(fim-f.h0)}
   f.h1+=(fim-f.h1)*Math.min(1,dt*12);
   const u=clampR(f.t/f.dur,0,1),x=clampR(f.h1>f.h0?u/.75:(u-.25)/.75,0,1),k=x*x*(3-2*x),reta=f.h0+(f.h1-f.h0)*k;
   const meio=temPilha()?pisoSola([(f.de[0]+f.para[0])/2,(f.de[1]+f.para[1])/2],f.yaw):0;
   alvo=Math.max(reta,piso,reta+Math.max(0,meio-Math.max(f.h0,f.h1))*4*u*(1-u));
  }else alvo=piso;
  const v=clampR((alvo-f.solo)*20,f.ar?-2:-1.2,f.ar?2.2:.9);f.vs=(f.vs||0)+clampR(v-(f.vs||0),-25*dt,25*dt);f.solo+=f.vs*dt;
  if(!f.solo&&!alvo)f.vs=0;else if(!alvo&&Math.abs(f.solo)<5e-4){f.solo=0;f.vs=0}
  if(!f.ar&&f.emVoo){const des=Math.abs(piso-(f.saida||0));if(des>.12){const g=(m.massa||1)*Math.min(1,hyp(m.vx,m.vz)/2);m.equil=Math.max(0,m.equil-Math.min(.22,(des-.12)*g))}}
  if(!f.ar)f.saida=piso;f.emVoo=f.ar;
  f.w=(f.w??.5)+((f.ar?0:1)-(f.w??.5))*(1-Math.exp(-dt*(f.ar?16:9)));
 }
 // o peso vai para quem está embaixo de cada pé
 const s=pes[0].w+pes[1].w;
 if(s>.02&&temPilha())for(const f of pes){if(f.ar)continue;const h=pisoSola(f.p,f.yaw);if(h>.02&&_solaC&&f.solo<h+.04)poeCarga(_solaC,_solaT,peso*f.w/s*(1+clampR((m.aTot||0)/9.81,-.5,.8)),f.p[0],f.p[1])}
}
// Altura máxima do quadril para a perna i alcançar um pé em p, com o piso na altura h.
function alcanceQuadril(m,i,p,h){const q=toB(m,[p[0],0,p[1]]),d=hyp(q[0]-(i?.1:-.1)-(m.qx||0),q[2]-(m.qz||0));return Math.sqrt(Math.max(.05,.895*.895-d*d))-.86+h}
// O quadril fica na altura que as duas pernas alcançam e só sobe com a força da perna que já pisou.
// Antes de pisar mais baixo, o joelho de apoio dobra e o quadril desce junto; o pé só assenta quando a perna alcança.
function quadrilCorpos(m,dt){
 let t=1e9;const base=m.hPe||0;
 m.pes.forEach((f,i)=>{if(!f.ar)t=Math.min(t,alcanceQuadril(m,i,f.p,(f.solo||0)+f.h))});
 if(t>1e8)t=base;t=Math.min(t,base+.04);
 m.pes.forEach((f,i)=>{if(f.ar&&f.h1!=null){const n=alcanceQuadril(m,i,f.para,f.h1)-.01;if(n<t)t+=(n-t)*clampR(f.t/f.dur*1.8-.4,0,1)}});
 if(m.hTot==null)m.hTot=base+m.pyW;
 const v=clampR((t-m.hTot)*(t<m.hTot?14:8),-1.2,.65),antes=m.vTot||0;m.vTot=antes+clampR(v-antes,-14*dt,9*dt);
 m.aTot=(m.vTot-antes)/dt;m.hTot+=m.vTot*dt;m.pyW=m.hTot-base;
}
function esperaPouso(m,i,f){return PILHA&&!m.recupera&&f.h1!=null&&m.hTot!=null&&f.t<f.dur+.35&&m.hTot>alcanceQuadril(m,i,f.para,f.h1)+.02}
function apoioPes(m,dt){
 // No passo em que o homem fica de pé, a pilha ainda conta o corpo dele deitado: sem isto os pés subiam 25 cm sobre ele mesmo.
 if(m.tErgueu===simT){for(const f of m.pes)f.solo=m.hBase||0;return}
 if(PILHA){apoioCorpos(m,dt);return}
 for(const f of m.pes){
  const piso=pisoSola(f.p,f.yaw);
  let alvo=piso;
  if(f.ar&&temPilha()){
   const u=clampR(f.t/f.dur,0,1);
   const origem=pisoSola(f.de,f.yaw),fim=pisoSola(f.para,f.yaw);
   const meio=pisoSola([(f.de[0]+f.para[0])/2,(f.de[1]+f.para[1])/2],f.yaw);
   const pico=Math.max(origem,meio,fim);
   const t=Math.min(1,2*Math.min(u,1-u)),k=t*t*(3-2*t);
   alvo=Math.max(piso,(u<.5?origem:fim)*(1-k)+pico*k);
  }
  // A subida respeita o volume imediatamente. A descida é amortecida.
  f.solo=Math.max(alvo,(f.solo||0)-dt*2.4);
  if(P.apoios&&!f.ar&&f.emVoo){
   const desnivel=Math.abs(piso-(f.saida||0));
   if(desnivel>.12){
    const carga=(m.massa||1)*Math.min(1,hyp(m.vx,m.vz)/2);
    m.equil=Math.max(0,m.equil-Math.min(.22,(desnivel-.12)*carga));
   }
  }
  if(!f.ar)f.saida=piso;
  f.emVoo=f.ar;
 }
}
function passoPes(m,dt){if(m.down){m.pes=null;m.ciclo=null;m.hTot=null;m.vTot=m.vPe=0;return}if(!m.pes)iniciaPes(m);
 if(m.recupera){passoRecuperacao(m,dt);if(m.down)return}
 const sp=hyp(m.vx,m.vz),fp=Math.max(.5,m.fPerna==null?1:m.fPerna),placa=armDe(m)==='placa'?1.08:1,an=andarDe(m);
 const corrida=clampR((sp-1.5)/1.25,0,1);
 // cansaço e medo encurtam o passo; o cansado fica mais tempo com os dois pés no chão. Correndo, as diferenças diminuem.
 const proprio=an!==ANDAR_IGUAL,cansa=proprio?clampR(1-m.stam,0,1):0,medo=proprio?clampR(m.fear||0,0,1):0;
 const rapido=Math.max(.15,Math.min(.4-.066*sp,.595/Math.max(sp,.1)))*placa/fp*(1+(an.tempo-1)*(1-.5*corrida))*(1-.08*cansa-.1*medo);
 // Período entre dois contatos alternados. Em marcha lenta cresce sobretudo
 // o tempo sobre os dois pés. A velocidade vem da simulação, não de um relógio de animação.
 const estado=m.animo,controle=estado?.controle??.5;
 const carga=clampR(Math.max(cansa,m.fadiga?.pernas||0,1-fp),0,1);
 const cautela=clampR(.55*(estado?.alerta||0)+medo*(1-.5*controle)+.4*(m.press||0),0,1);
 const guarda=m.st==='guarda'&&!m.flee,livre=m.st==='marcha'||m.flee;
 const marcha=(livre||guarda)&&!m.ajoelha&&!m.recupera?clampR((2.05-sp)/.55,0,1)*clampR((sp-.18)/.32,0,1):0;
 // Rumo do passo no corpo. De lado são precisos dois passos para andar um: passos curtos e rápidos. De costas, um pouco mais curtos.
 const rf=sp>.05?(m.vx*Math.sin(m.yaw)+m.vz*Math.cos(m.yaw))/sp:1,rl=sp>.05?(m.vx*Math.cos(m.yaw)-m.vz*Math.sin(m.yaw))/sp:0;
 const lado=Math.abs(rl),atras_=Math.max(0,-rf);
 const periodo=clampR((.715-.15*sp)*(1+.75*(an.tempo-1)+.35*(placa-1))*
  (1-(guarda?.12:0)-.09*cautela-.07*carga-.04*(estado?.raiva||0))*(1-.36*lado*lado-.1*atras_),.26,.76);
 const apoio=periodo*(.18+.14*clampR(1.35-sp,0,1)+.08*carga+.05*cautela);
 const pes=m.pes,duplo=marcha*apoio+(1-marcha)*.058*(1-corrida)*(1+.8*cansa+.25*an.porte);
 const tsw=rapido*(1-marcha)+marcha*Math.min(periodo-apoio-.48*dt,.59/Math.max(.1,sp));
 const fluido=sp>.45&&(livre||guarda)&&!m.ajoelha;
 // Estimar o tempo restante, não reiniciar a previsão a cada quadro.
 const voo=pes[0].ar?pes[0]:pes[1].ar?pes[1]:null;
 const falta=voo&&voo.t+dt<voo.dur?voo.dur-voo.t-dt:tsw;
 const frente=fluido?Math.min(guarda?.3:.41,sp*(tsw+1.7*duplo)*.5)/sp:.1;
 const alvo=pesAlvo(m,m.x+m.vx*falta,m.z+m.vz*falta,sp,frente);
 // O pé do lado para onde o corpo vai abre mais: carrega também o passo do que só fecha.
 if(fluido&&lado>.2){const a=alvo[rl>0?1:0],k=lado*lado*Math.min(.2,sp*(tsw+duplo)*.5)/sp;a[0]+=m.vx*k;a[1]+=m.vz*k}
 const agora=pesAlvo(m,m.x,m.z,sp,0);
 const c=Math.cos(m.yaw),s=Math.sin(m.yaw),fw=[s,c];
 for(let i=0;i<2;i++){const f=pes[i];
  if(f.ar){f.t+=dt;const u=Math.min(1,f.t/f.dur);
   if(u<.6&&!m.recupera)f.para=passoSeguro(m,i,[f.para[0]+(alvo[i][0]-f.para[0])*Math.min(1,dt*8),f.para[1]+(alvo[i][1]-f.para[1])*Math.min(1,dt*8)],pes[1-i].p);
   const w=u*u*(3-2*u)+marcha*.48*u*u*(1-u)*(1-u),dl=hyp(f.para[0]-f.de[0],f.para[1]-f.de[1]);f.p=[f.de[0]+(f.para[0]-f.de[0])*w,f.de[1]+(f.para[1]-f.de[1])*w];
   // O tornozelo não desce abaixo da altura exigida pela rotação do pé.
   const amplitude=Math.min(1,dl/.32);
   // Para a frente o calcanhar toca primeiro; de costas, a ponta; de lado, o pé inteiro.
   const rumo=dl>.02?((f.para[0]-f.de[0])*s+(f.para[1]-f.de[1])*c)/dl:0;
   const pico=(.31+.09*corrida)*amplitude*(.4+.6*Math.max(0,rumo)),toque=(rumo>0?-.23:-.16)*rumo*amplitude;
   const fase=u<.2?u/.2:(u-.2)/.8,ease=fase*fase*(3-2*fase);
   f.fp=u<.2?f.fp0+(pico-f.fp0)*ease:pico+(toque-pico)*ease;
   f.h=alturaApoio(f.fp)+(.012+(.054+.058*corrida)*amplitude*an.pe*(1-.35*cansa))*16*u*u*(1-u)*(1-u);
   f.yaw=f.yaw+wrap(m.yaw+(i?an.abre:-an.abre)-f.yaw)*Math.min(1,dt*10);
   if(u>=1&&!esperaPouso(m,i,f)){f.ar=false;f.p=f.para.slice();f.tc=0;stats.passos=(stats.passos||0)+1;
    // pisou numa poça: as próximas passadas deixam pegadas de sangue cada vez mais fracas
    for(const o of m.nbw){const q=o.poca;if(!o.down||!q||q.vol<.03)continue;const r=Math.sqrt(q.vol*.001/.003/Math.PI);if(hyp(q.x-f.p[0],q.z-f.p[1])<r+.08){m.peSujo=5;break}}
    if(m.peSujo>0&&dl>.08){SGQ.push(['f',f.p[0],f.p[1],m.yaw,Math.min(1,m.peSujo/5)*.8]);m.peSujo--}}}
  else{f.tc+=dt;// apoio: assenta o pé depois do calcanhar; o de trás descola o calcanhar antes de sair
   const tras=-((f.p[0]-m.x)*fw[0]+(f.p[1]-m.z)*fw[1]),outro=pes[1-i],sai=sp>.3?Math.max(0,Math.min(.55,(tras-.16)*3))*Math.max(0,rf):0;
   f.fp=f.fp<0?Math.min(0,f.fp+dt*2.5):f.fp+(sai-f.fp)*Math.min(1,dt*12);f.h=alturaApoio(f.fp)}}
 if(!m.recupera&&!pes[0].ar&&!pes[1].ar){const thr=.09+.2*Math.min(1,sp/1.4);let bi=-1,bv=0;
  for(let i=0;i<2;i++){const f=pes[i],e=hyp(f.p[0]-agora[i][0],f.p[1]-agora[i][1]),r=hyp(f.p[0]-m.x,f.p[1]-m.z)/PE_R,y=Math.abs(wrap(f.yaw-m.yaw-(i?an.abre:-an.abre)))/.7,atras=((agora[i][0]-f.p[0])*m.vx+(agora[i][1]-f.p[1])*m.vz)/(sp||1);
   // Só o pé que ficou atrás inicia a passada, mesmo quando o outro pousa longe.
   const v=Math.max(fluido?atras/Math.max(.075,Math.min(.285,sp*(tsw+duplo)*.46)):e/thr,r/.9,y,hyp(f.p[0]-m.x,f.p[1]-m.z)/PASSO_R);if(v>bv){bv=v;bi=i}}
  if(bv>1&&pes[1-bi].tc>=duplo){const f=pes[bi];f.ar=true;f.t=0;f.de=f.p.slice();f.para=passoSeguro(m,bi,alvo[bi],pes[1-bi].p);f.dur=tsw*(!fluido&&bv>1.6?.75:1)*manca(m,bi)*(1+(bi?an.coxo:-an.coxo));f.fp0=f.fp}}
 // a perna de apoio segura o corpo: não passa do alcance
 for(let i=0;i<2;i++){const f=pes[i];if(f.ar)continue;const dx=m.x-f.p[0],dz=m.z-f.p[1],d=hyp(dx,dz);if(d<=PE_R)continue;
  const ux=dx/d,uz=dz/d,over=d-PE_R;
  if(!pes[1-i].ar){f.ar=true;f.t=0;f.de=f.p.slice();f.para=alvo[i].slice();f.dur=tsw*.7;f.fp0=f.fp;stats.tropecos=(stats.tropecos||0)+1;continue}
  if(over>.25){const o=pes[1-i];o.ar=false;o.h=0;o.fp=0;o.tc=0;o.p=o.para.slice();f.ar=true;f.t=0;f.de=f.p.slice();f.para=alvo[i].slice();f.dur=tsw*.7;f.fp0=f.fp;stats.tropecos=(stats.tropecos||0)+1;continue}
  const cx=Math.min(.02,over*.6);m.x-=ux*cx;m.z-=uz*cx;const vo=m.vx*ux+m.vz*uz;if(vo>0){m.vx-=ux*vo*.7;m.vz-=uz*vo*.7}
  m.equil=Math.max(0,(m.equil==null?1:m.equil)-over*2);stats.seguro=(stats.seguro||0)+1}
 // quadril: altura pelo pé de apoio (joelho quase reto), desloca para o lado dele; suavizado
 apoioPes(m,dt);
 const fc=pesCorpo(m);coordenaPasso(m,dt,sp,fc);let pyT=.04,pxT=0,nA=0;
 // o quadril já vem descendo para a perna que vai pousar aberta, em vez de cair de uma vez no toque do calcanhar
 for(const f of pes)if(f.ar&&marcha>0){const u=clampR((f.t/f.dur-.25)/.5,0,1),r=Math.max(0,f.dur-f.t),d=hyp(f.para[0]-m.x-m.vx*r,f.para[1]-m.z-m.vz*r);pyT=Math.min(pyT,.04+(Math.sqrt(Math.max(.05,.893*.893-d*d))-.86-.04)*u*marcha)}
 for(let i=0;i<2;i++){const f=pes[i];if(f.ar)continue;nA++;const q=fc[i],hx=i?.1:-.1,d=hyp(q[0]-hx,q[2]);
  const tras=q[2]<-.1?Math.min(.06,(-q[2]-.1)*.25):0;pyT=Math.min(pyT,Math.sqrt(Math.max(.05,.893*.893-d*d))-.86+(q[1]-.07)+tras);pxT+=q[0]}
 // Transfere o peso ao pé que fica plantado e amortece a troca de apoio.
 pxT=nA===1?clampR(pxT*.32,-.045,.045):0;
 if(PILHA)quadrilCorpos(m,dt);
 else{const antes=m.pyW;m.pyW+=(pyT-m.pyW)*(1-Math.exp(-(pyT<m.pyW?18:10)*dt));m.hTot=m.pyW;m.vTot=(m.pyW-antes)/dt;m.aTot=0}
 m.pxW+=(pxT*an.quadril-m.pxW)*(1-Math.exp(-11*dt))}
// pés no referencial do corpo (para o desenho): [x, altura do tornozelo, z]
function pesCorpo(m){return m.pes.map(f=>{const q=toB(m,[f.p[0],0,f.p[1]]);return[q[0],.07+(f.h||0)+(P.apoios?(f.solo||0)-(m.hPe||0):0),q[2]]})}

// ================= disciplina: unidade, fileira, ondas, quebra =================
// Cada lado é uma retenção sob uma bandeira (em Azincourt a unidade real era a retenção de cada senhor). Cada homem tem
// um lugar (coluna, fileira) relativo à bandeira e o guarda enquanto a disciplina aguenta. Só ataca quem está à frente
// do seu trecho. A primeira fileira cansa, recua um passo e o de trás toma o lugar (ondas). Sem bandeira, com medo alto
// ou longe demais do lugar, ele se solta e volta a lutar cada um por si. Valores por lado em P.disc (0 milícia … 1 veterano).
if(!P.disc)P.disc=[.7,.6];if(P.empurra==null)P.empurra=.4;if(P.unidade==null)P.unidade=true;
function armDe(m){return m.arm||P.arm[m.team]}
let UNI=[];
function montaUnidades(){UNI=[];if(!P.unidade){for(const m of men)m.uni=null;return}
 for(let t=0;t<2;t++){const ms=men.filter(m=>m.team===t&&!m.arq);if(!ms.length)continue;
  const nc=Math.max(...ms.map(m=>m.col))+1,nr=Math.max(...ms.map(m=>m.rank))+1,esp=P.espaco;
  const cx=ms.reduce((s,m)=>s+m.x,0)/ms.length,front=ms.filter(m=>m.rank===0),fz=front.reduce((s,m)=>s+m.z,0)/front.length;
  const U={team:t,ms,nc,nr,esp,x:cx,z:fz,yaw:t?Math.PI:0,ordem:'marcha',quebrada:false,tBand:0};
  U.porta=ms.find(m=>m.rank===Math.min(1,nr-1)&&m.col===Math.floor(nc/2))||ms[0];U.porta.bandeira=true;
  for(const m of ms){m.uni=U;m.slot=[(m.col-(nc-1)/2)*(t?-1:1),m.rank];m.disc=Math.max(0,Math.min(1,P.disc[t]*(.8+.4*Math.random())))*(1-.9*m.medroso);m.solto=false;m.recua=0;m.longe=0}
  UNI.push(U)}}
function slotPos(m){const U=m.uni,s=Math.sin(U.yaw),c=Math.cos(U.yaw);
 // lateral: coluna à direita (-x local) ou esquerda; trás: fileira; quem recua fica ~0,9 m atrás; em luta os de trás chegam mais perto (empurra)
 const lat=m.slot[0]*U.esp*(U.latK||1),tras=m.slot[1]*(U.prof||U.esp)+(m.recua>0?RECUO:0)-(m.slot[1]>0&&U.ordem==='luta'?P.empurra*.6:0);
 return[U.x+c*lat-s*tras,U.z-s*lat-c*tras]}
function passoUnidades(dt){passoCampo(dt);if(!UNI.length&&P.unidade&&men.length){montaUnidades();if(P.aproxima)for(const m of men)if(m.team===1){const l=lamaEm(m.x,m.z);m.stam=Math.max(.05,m.stam-P.aproxima*(.0012+.004*l)/P.folego);if(P.flechas)m.chuva=Math.min(1,P.aproxima*P.flechas*.02)}}
 for(const U of UNI){const vivos=U.ms.filter(m=>!m.down);if(!vivos.length){U.quebrada=true;continue}
  if(U.ataca){U.x=vivos.reduce((q,m)=>q+m.x,0)/vivos.length;U.z=vivos.reduce((q,m)=>q+m.z,0)/vivos.length;U.v=0;for(const m of vivos)m.solto=true;continue}   // ataque: cada um por si, sem lugares
  // bandeira: se o porta-bandeira cai, o mais próximo da 2ª fileira a levanta (leva ~1,5 s; nesse tempo a coesão cai)
  if(U.porta.down||U.porta.flee){U.tBand+=dt;if(U.tBand>1.5){const n=vivos.filter(m=>!m.flee).sort((a,b)=>hyp(a.x-U.x,a.z-U.z)-hyp(b.x-U.x,b.z-U.z))[0];
    if(n){U.porta.bandeira=false;U.porta=n;n.bandeira=true;U.tBand=0;stats.bandeiraLevantada=(stats.bandeiraLevantada||0)+1}else U.quebrada=true}}
  const inim=men.filter(o=>o.team!==U.team&&!o.down&&!o.flee);if(!inim.length){U.ordem='alto';continue}
  const ex=inim.reduce((s,o)=>s+o.x,0)/inim.length,ez=inim.reduce((s,o)=>s+o.z,0)/inim.length;
  const ya=U.ordenada?rumoOrdem(U,vivos):Math.atan2(ex-U.x,ez-U.z);U.yaw+=Math.max(-.3*dt,Math.min(.3*dt,wrap(ya-U.yaw)));
  // erro médio dos homens em relação aos seus lugares (coesão) e distância da frente ao inimigo mais próximo
  let err=0,n=0,dmin=99;for(const m of vivos){if(m.solto)continue;const p=slotPos(m);err+=hyp(p[0]-m.x,p[1]-m.z);n++;
   if(U.ordenada||m.slot[1]===0)for(const o of (m.nbi||m.nb))if(o.team!==m.team&&!o.down&&(!U.ordenada||noCaminho(U,m,o)))dmin=Math.min(dmin,hyp(o.x-m.x,o.z-m.z))}
  err=n?err/n:9;U.err=err;U.ordem=dmin<DISTANCIA_FORMACAO?'luta':'marcha';
  const sx=Math.sin(U.yaw),cz=Math.cos(U.yaw);
  if(U.ordem==='marcha'&&U.ordenada)passoOrdem(U,err,dt);
  else if(U.ordem==='marcha'){const v=(P.parado&&P.parado[U.team]?0:P.marcha||.8)*Math.max(0,Math.min(1,1.6-err))*Math.max(0,1-1.6*recuados(vivos));U.x+=sx*v*dt;U.z+=cz*v*dt;U.v=v}
  else{ // em luta a âncora acompanha o bloco: a pressão e o recuo dos homens movem a unidade, não o contrário
   let mx=0,mz=0;for(const m of vivos){if(m.solto)continue;if(m.recua>0){n--;continue}const p=slotPos(m);mx+=m.x-p[0];mz+=m.z-p[1]}if(n>0){U.x+=mx/n*Math.min(1,dt*.8);U.z+=mz/n*Math.min(1,dt*.8)}}
  if(U.modo&&U.chegou)voltaAoPosto(U,dt);
  // cerrar fileiras: lugar vago na frente (caído ou solto) é ocupado pelo próximo da mesma coluna, que avança
  const cols={};for(const m of vivos){if(m.solto||m.flee)continue;(cols[m.slot[0]]=cols[m.slot[0]]||[]).push(m)}
  for(const k in cols){const col=cols[k].sort((a,b)=>a.slot[1]-b.slot[1]);col.forEach((m,i)=>{if(m.slot[1]>i){m.slot=[m.slot[0],i];stats.cerra=(stats.cerra||0)+1}
   if(i&&!U.modo)abreAtras(m,col[i-1],dt)})}
  // homem por homem: solta-se ou volta; ondas (cansado recua, o de trás toma o lugar)
  for(const m of vivos){const p=slotPos(m),d=hyp(p[0]-m.x,p[1]-m.z);m.longe=d>(U.ordenada?12:3)?m.longe+dt:0;
   const quebra=U.quebrada||U.tBand>3||m.fear>.45+.45*m.disc||m.longe>3||rompe(m)||!!m.caca||!!m.flanco;
   if(!m.solto&&quebra){m.solto=true;stats.soltos=(stats.soltos||0)+1}else if(m.solto&&!quebra&&m.fear<.3&&d<(U.ordenada?12:5)&&!m.flee){m.solto=false}
   if(!m.solto&&m.slot[1]===0&&U.ordem==='luta'&&m.recua<=0&&m.stam<.25+.2*(1-m.disc)){comecaRecuo(m);stats.recuos=(stats.recuos||0)+1;
    const tr=vivos.find(o=>!o.solto&&o.slot[0]===m.slot[0]&&o.slot[1]===1);
    if(tr&&tr.stam>.6&&Math.random()<.4+.6*m.disc){const s=m.slot;m.slot=tr.slot;tr.slot=s;m.recua=0;stats.trocaFileira=(stats.trocaFileira||0)+1}}}}
 for(const m of men)if(!m.down)passoPulso(m,dt)}
// ---------- pulsos de luta ----------
// Ninguém aguenta muito tempo ao alcance da arma do outro: a tensão (m.tenso) sobe com o inimigo ao alcance, mais depressa com medo,
// dor, cansaço e pouco autocontrole. Cheia, o homem dá um ou dois passos para trás, de frente para o inimigo, respira e volta. Os de trás abrem
// espaço, o vizinho que ficou sozinho à frente vai junto, e o adversário, vendo o outro sair, aproveita para respirar também. A linha inteira
// se afasta ou não conforme esses homens; nada manda nela. Fonte: Sabin 2000, Goldsworthy 1997 (regra do Anabasis). Tempos: estimativas.
const RECUO=1.3,TENSO_S=9,FOLGA_S=7,RECUO_MAX=10;
function comecaRecuo(m){m.recua=RECUO_MAX;m.recuaT=0;stats.pulsos=(stats.pulsos||0)+1}
function seguraPosto(m){return !!m.uni&&!!m.uni.ordenada&&!m.uni.ataca&&!m.solto}   // ordem do jogador (andar, defender, parede, falange): não cede por conta própria
function passoPulso(m,dt){
 if(m.irado>0)m.irado=Math.max(0,m.irado-dt/RAIVA_SOME);
 if(m.jog||m.flee||m.mata||m.resgata||m.arq&&m.arqFase==='atira'){m.recua=0;return}
 let d=99;for(const o of m.nbi||[])if(!o.down&&!o.flee){const e=hyp(o.x-m.x,o.z-m.z);if(e<d)d=e}
 const c=controleDe(m);
 if(d<m.alc+.7){let v=(1.25-.5*c)*(1+1.2*m.fear+(m.sofre||0)+1.5*(1-m.stam))/TENSO_S;
  for(const f of m.nbw)if(f.recua>0&&!f.down){const e=hyp(f.x-m.x,f.z-m.z);if(f.team===m.team?e<1.7:f===m.tgt)v+=f.team===m.team?.12:.1+.2*c}
  m.tenso=Math.min(1,m.tenso+dt*v*(1-.8*Math.max(m.irado,m.animo?.furia||0)))}
 else m.tenso=Math.max(0,m.tenso-dt/FOLGA_S);
 if(m.recua>0){m.recua-=dt;m.recuaT+=dt;if(m.recuaT>2&&m.tenso<.2&&m.stam>.5&&(m.solto||!m.slot||m.slot[1]===0))m.recua=0;if(!(m.recua>0)){m.recua=0;m.tenso=Math.min(m.tenso,.3)}}
 else if(m.tenso>=1&&!m.encurr&&!seguraPosto(m)&&(m.solto||m.slot&&m.slot[1]===0))comecaRecuo(m);
}
// o da frente vem para trás: quem está atrás dele percebe no seu tempo de reação e dá os mesmos passos; volta quando ele volta
function abreAtras(m,f,dt){
 if(f.recua>0){if(!(m.recua>0)&&Math.random()<dt/(m.reac+.15)){m.recua=f.recua;m.recuaT=f.recuaT}else if(m.recua>0)m.recua=Math.max(m.recua,f.recua)}
 else if(m.recua>0&&m.slot[1]>0)m.recua=0}
// parte da primeira fileira que está recuada: o bloco não avança por cima dela
function recuados(ms){let a=0,n=0;for(const m of ms)if(!m.solto&&m.slot[1]===0){n++;if(m.recua>0)a++}return n?a/n:0}
// fora da formação: passos para longe dos inimigos firmes até sair do alcance; depois para e encara
function vontadeRecua(m){m.obj='recua para respirar';let x=0,z=0,d=99;
 for(const o of m.nbi||[]){if(o.down||o.flee)continue;const dx=m.x-o.x,dz=m.z-o.z,e=hyp(dx,dz)||1;if(e<d)d=e;x+=dx/(e*e*e);z+=dz/(e*e*e)}
 const l=hyp(x,z);if(d>m.alc+1.1||l<1e-4)return[0,0];return[x/l*.9,z/l*.9]}
// ---------- perseguição: o indisciplinado sai atrás de quem foge, o disciplinado segura a fileira ----------
// Só sai quem está calmo, com fôlego e sem inimigo firme por perto. A disciplina decide a vontade de sair, a rapidez da corrida e quanto ela dura.
function inimigoFirme(m,r){for(const o of m.nbi||[])if(!o.down&&!o.flee&&hyp(o.x-m.x,o.z-m.z)<r)return true;return false}
function decideCaca(m,dt){
 const c=m.caca,d=m.disc??.5;
 if(c){m.cacaT+=dt;
  if(c.down||!c.flee||m.flee||m.mata||m.stam<.3||m.cacaT>3+12*(1-d)||hyp(c.x-m.x,c.z-m.z)>9||inimigoFirme(m,2)){
   m.caca=null;m.cacaT=0;m.longe=-8}   // volta para o seu lugar, se ainda houver formação
  return}
 if(m.flee||m.recua>0||m.mata||m.resgata||m.senta||m.larga&&!m.sa||m.fear>.35||m.stam<.45||m.wounds>.5||m.arq&&m.arqFase==='atira'||m.uni&&m.uni.modo)return;
 let b=null,bd=4;for(const o of m.nbi||[])if(o.flee&&!o.down){const e=hyp(o.x-m.x,o.z-m.z);if(e<bd){bd=e;b=o}}
 if(!b||inimigoFirme(m,2.6))return;
 if(Math.random()<dt*1.2*Math.pow(1-d,1.5)*(1+(m.animo?.raiva||0)+m.irado)*(m.papel==='cauteloso'?.5:m.papel==='cacador'?1.5:1)){
  m.caca=b;m.cacaT=0;if(m.uni)m.solto=true;stats.cacas=(stats.cacas||0)+1;registrarPessoa(m,'Saiu atrás de',b)}
}
function vontadeCaca(m){const c=m.caca,dx=c.x-m.x,dz=c.z-m.z,d=hyp(dx,dz)||1,v=d>m.alc?(1.5+1.1*(1-(m.disc??.5)))*(.6+.4*m.stam):0;m.obj='persegue quem foge';return[dx/d*v,dz/d*v]}
// ---------- flanco do grupo: quem sobra na ponta dá a volta ----------
// Quem está perto da ponta da própria linha, sem inimigo ao alcance, tenta dar a volta na ponta da linha inimiga: primeiro passa ao
// largo dela, depois entra de lado. Decide sozinho, de novo a cada um ou dois segundos; treino e raiva animam, medo e cansaço seguram.
function decideFlanco(m,dt){
 const c=m.flanco;
 if(c){m.flancoT+=dt;
  if(c.down||c.flee||m.flee||m.mata||m.resgata||m.caca||m.stam<.25||m.fear>.55||m.flancoT>16||seguraPosto(m)||hyp(c.x-m.x,c.z-m.z)>14){m.flanco=null;m.flancoP=0;m.flancoT=1.5+2*Math.random();m.longe=-8}
  return}
 if((m.flancoT-=dt)>0)return;
 m.flancoT=1+Math.random();
 if(stats.resultado||m.jog||m.flee||m.recua>0||m.mata||m.resgata||m.senta||m.larga&&!m.sa||m.arq||m.fear>.4||m.stam<.5||m.wounds>.45||m.bandeira||m.medroso||m.papel==='cauteloso'||m.uni&&m.uni.ordenada||inimigoFirme(m,2.3))return;
 // eixo de lado da própria frente
 const y=m.uni&&!m.solto?m.uni.yaw:m.team?Math.PI:0,lx=Math.cos(y),lz=-Math.sin(y),fx=Math.sin(y),fz=Math.cos(y),lat=o=>(o.x-m.x)*lx+(o.z-m.z)*lz;
 let e=0,d=0,perto=99,ja=0,n=0,oe=null,od=null,le=1e9,ld=-1e9;   // amigos além de mim de cada lado; inimigos das pontas
 for(const o of men){if(o.down||o.flee)continue;const l=lat(o);
  if(o.team===m.team){n++;if(o.flanco)ja++;if(o!==m){if(l<-.4)e++;else if(l>.4)d++}}
  else{const g=hyp(o.x-m.x,o.z-m.z);if(g>12||(o.x-m.x)*fx+(o.z-m.z)*fz<-2)continue;if(g<perto)perto=g;if(l<le){le=l;oe=o}if(l>ld){ld=l;od=o}}}
 if(!oe||perto>7||ja>=Math.max(1,.2*n))return;
 const lado=e<=d?-1:1,fora=Math.min(e,d);if(fora>.2*n)return;   // só quem está nas pontas acha caminho livre
 const p=(.25+.35*(m.experiencia??.5)+.3*(m.animo?.raiva||0)+(m.papel==='cacador'?.35:0))*(1-1.2*m.fear);
 if(Math.random()>p)return;
 m.flanco=lado<0?oe:od;m.flancoL=lado;m.flancoP=0;m.flancoT=0;m.flancoY=y;if(m.uni)m.solto=true;
 stats.flancos=(stats.flancos||0)+1;registrarPessoa(m,'Deu a volta para atacar de lado',m.flanco)}
function vontadeFlanco(m){const o=m.flanco,s=m.flancoL,y=m.flancoY,lx=Math.cos(y)*s,lz=-Math.sin(y)*s,fx=Math.sin(y),fz=Math.cos(y),dx=o.x-m.x,dz=o.z-m.z,d=hyp(dx,dz)||1,
  v=(1.2+.3*(m.experiencia??.5))*(.6+.4*m.stam);
 if(!m.flancoP){// ao largo da ponta, fora do alcance das armas, até ficar na altura dele
  const tx=o.x+lx*2.6+fx*.3-m.x,tz=o.z+lz*2.6+fz*.3-m.z,t=hyp(tx,tz)||1;m.obj='dá a volta pelo flanco';
  if(t<.8||dx*fx+dz*fz<.4&&-(dx*lx+dz*lz)>1.4){m.flancoP=1;stats.flancoChega=(stats.flancoChega||0)+1}
  else{let ax=tx/t,az=tz/t;   // primeiro sai de lado, depois avança: não corta por dentro da linha
   const falta=dx*lx+dz*lz+2;if(falta>.3){const k=clampR(falta/1.5,0,1);ax=ax*(1-k)+lx*k;az=az*(1-k)+lz*k}
   const l=hyp(ax,az)||1;return[ax/l*v,az/l*v]}}
 if(d<m.alc+.6)return null;m.obj='ataca pelo flanco';return[dx/d*v,dz/d*v]}
// ---------- trecho fraco: um grupo medroso no meio da linha ----------
// P.trecho: 0 nenhum, 1 vermelhos, 2 azuis. Os homens do quarto central das colunas têm pouca coragem, disciplina e treino. Se o pânico
// corre para os lados é pelo contágio de sempre (amigos fugindo e caindo por perto).
function poeTrecho(){const t=(P.trecho|0)-1;if(t<0)return;const nc=P.colT?P.colT[t]:P.porFileira;
 for(const m of men)if(m.team===t&&Math.abs(m.col-(nc-1)/2)<=Math.max(.5,nc/8)){m.medroso=1;m.cdev=-1;m.experiencia=0}}
// Raiva contra disciplina: o indisciplinado larga o lugar para ir atrás do inimigo que está ao alcance.
function rompe(m){const o=m.tgt;return !!o&&!o.down&&!m.flee&&(m.animo?.raiva||0)>.55+.55*m.disc&&hyp(o.x-m.x,o.z-m.z)<3.5}
// amigo no caminho entre m e o alvo (a arma bate nele): fileiras de trás só golpeiam por um vão aberto
function livreAte(m,o,dx,dz,d,raio=.5){const ux=dx/d,uz=dz/d;for(const f of m.nb){if(f.team!==m.team||f.down||f===m)continue;const fx=f.x-m.x,fz=f.z-m.z,a=fx*ux+fz*uz;
  if(a>.15&&a<d-.2&&Math.abs(fx*uz-fz*ux)<raio)return true}return false}
const DISTANCIA_FORMACAO=2.6;
// ---------- ordem do jogador: um grupo vai de onde está até um ponto ----------
// O grupo escolhido vira uma unidade própria, com bandeira e lugares: cada homem anda para o seu lugar com as próprias pernas, e as
// regras de sempre (medo, fuga, cansaço, contato) continuam valendo. Inimigo no caminho: para, luta e só segue quando o caminho abre.
const V_ORDEM=1.05;   // m/s: passo de marcha, abaixo do limite de quem precisa alcançar o lugar (1,3)
function ordenar(ids,x,z,modo){
 if(stats.resultado)return false;if(x!=null&&!(Number.isFinite(x)&&Number.isFinite(z)))return false;
 if(!UNI.length)montaUnidades();
 let ms=[...new Set(ids)].map(i=>men[i]).filter(m=>m&&!m.down&&!m.jog);if(!ms.length)return false;
 const t=ms[0].team;ms=ms.filter(m=>m.team===t);
 if(modo===undefined){const U=ms[0].uni;modo=U&&U.modo&&ms.every(m=>m.uni===U)?U.modo:null}   // mandar andar não desfaz a parede nem as armas em riste
 const aqui=x==null;
 // arqueiro que ainda atira muda de posto, sem entrar na formação
 const media=(a,f)=>a.reduce((s,m)=>s+f(m),0)/a.length;if(aqui){x=media(ms,m=>m.x);z=media(ms,m=>m.z)}const mx=media(ms,m=>m.x),mz=media(ms,m=>m.z);
 const atira=ms.filter(m=>m.arq&&m.arqFase==='atira');for(const m of atira){m.hx=m.x+x-mx;m.hz=m.z+z-mz}
 ms=ms.filter(m=>!atira.includes(m));if(!ms.length)return true;
 const cx=media(ms,m=>m.x),cz=media(ms,m=>m.z);if(aqui){x=cx;z=cz}const dist=hyp(x-cx,z-cz),M=MODOS[modo],esp=M?.esp||P.espaco,prof=M?.prof||esp;
 // passo curto: sem dar meia-volta, anda de frente para onde já olhava. Marcha: vira para o destino.
 const yaw=aqui?rumoInimigo(t,cx,cz)??media(ms,m=>m.yaw):dist<4?Math.atan2(media(ms,m=>Math.sin(m.yaw)),media(ms,m=>Math.cos(m.yaw))):Math.atan2(x-cx,z-cz),s=Math.sin(yaw),c=Math.cos(yaw);
 // frente e fundo saem da forma que o grupo já tem, vista do novo rumo: ninguém cruza o bloco para achar lugar
 const L=ms.map(m=>({m,a:(m.x-cx)*s+(m.z-cz)*c,l:(m.x-cx)*c-(m.z-cz)*s})),dp=k=>Math.sqrt(L.reduce((q,o)=>q+o[k]*o[k],0)/L.length)+esp*.29;
 const nc=Math.ceil(ms.length/Math.max(1,Math.min(ms.length,Math.round(Math.sqrt(ms.length*dp('a')/dp('l')))))),nr=Math.ceil(ms.length/nc);
 saiDasUnidades(ms);
 const meio=(nr-1)/2*prof,U={team:t,ms,nc,nr,esp,prof,modo:modo||null,ataca:false,x:cx+s*meio,z:cz+c*meio,yaw,ordem:'marcha',quebrada:false,tBand:0,v:0,ordenada:true,chegou:false,centro:[cx,cz],destino:[x,z],meio};if(aqui)U.chegou=true;
 // ordem dada em pleno contato, para longe do inimigo: é retirada, só quem barra a saída segura o grupo
 {let x_=0,z_=0,n=0;for(const m of ms)for(const o of (m.nbi||m.nb))if(o.team!==t&&!o.down&&!o.flee){x_+=o.x-m.x;z_+=o.z-m.z;n++}
  U.sai=n>0&&(x_*(x-cx)+z_*(z-cz))/((hyp(x_,z_)||1)*(dist||1))<.3}
 L.sort((p,q)=>q.a-p.a);
 for(let r=0;r<nr;r++){const f=L.slice(r*nc,r*nc+nc).sort((p,q)=>p.l-q.l);
  f.forEach(({m},i)=>{m.uni=U;m.slot=[i-Math.floor(f.length/2)+(nc%2?0:.5),r];
   if(m.disc==null)m.disc=Math.max(0,Math.min(1,P.disc[t]*(.8+.4*Math.random())));
   m.recua=0;m.longe=0;if(!m.flee&&m.fear<.45+.45*m.disc)m.solto=false;m.tMarcha=m.vMarcha=m.tRitmo=null;
   if(m.mata)terminaMata(m);m.firme=null;if(m.senta)levantaSenta(m)})}
 // falange: quem ainda não tem pega lança e escudo, menos quem já está com inimigo em cima
 if(modo==='falange')for(const m of ms)if(m.equipamento!=='lanca'&&!m.flee&&!m.ajoelha&&!m.arq&&Math.max(m.ff.bD,m.ff.bE)<.6&&!m.nbi?.some(o=>!o.down&&hyp(o.x-m.x,o.z-m.z)<2.6)){m.lcChao=m.escChao=null;armaLanca(m)}
 for(const m of ms)m.bandeira=false;U.porta=ms.find(m=>!m.flee&&m.slot[1]===Math.min(1,nr-1))||ms[0];U.porta.bandeira=true;
 UNI.push(U);haOrdem=true;return true}
// ---------- posturas de quem segura o lugar ----------
// esp/prof = distância entre vizinhos e entre fileiras (m); v = passo se mandado andar assim. O corpo tem 0,66 m: a parede é ombro a ombro.
const MODOS={defende:{esp:0,prof:0,v:1.05,obj:'defende o lugar'},parede:{esp:.68,prof:.8,v:.7,obj:'ombro a ombro na parede'},falange:{esp:.8,prof:1,v:.75,obj:'segura com a arma à frente'}};
function mesmaLinha(a,b){return a.uni===b.uni&&!!a.uni&&!!a.uni.modo&&a.uni.modo!=='defende'&&!a.solto&&!b.solto}
// arma em riste: espada e adaga nas duas primeiras fileiras; acha só na primeira (hastes da segunda por cima da primeira travavam os golpes dela)
function emRiste(m){const U=m.uni;return !!U&&U.modo==='falange'&&!m.solto&&!m.flee&&!m.jog&&m.slot[1]<=(m.larga?1:0)&&!passouDaPonta(m)}
// lugar a que o homem de uma linha parada deve voltar (o corpo físico persegue o adversário se ninguém o segurar)
// ou o ponto de quem recua para respirar, e a fileira de quem não persegue
function posto(m){if(m.flee||m.jog)return null;if(m.recua>0&&(m.solto||!m.uni)){const v=vontadeRecua(m);return[m.x+v[0],m.z+v[1]]}
 return m.uni&&!m.solto&&(m.uni.modo&&m.uni.chegou||m.recua>0||m.tgt&&m.tgt.flee)?slotPos(m):null}
// inimigo já passou da ponta: a arma estendida não serve mais, ele recolhe e luta de perto
function passouDaPonta(m){const R=m.sa?m.sa.tipo==='adaga'?.75:m.sa.tipo==='lanca'?1.3:1.15:1.65;for(const o of m.nbi||[])if(!o.down&&!o.flee){const dx=o.x-m.x,dz=o.z-m.z;if(dx*dx+dz*dz<R*R)return true}return false}
// ponta firme em riste: quem anda contra ela se fere com a própria velocidade. A massa que segura é a dos braços e do corpo atrás da arma
// (haste nas duas mãos > espada > adaga); parado diante da ponta não acontece nada.
function pontaFirme(dt){for(const m of men){if(m.down||m.fis||!m.seg||!emRiste(m)||!(m.sa?m.sa.st==='guarda':!m.larga&&(m.st==='guarda'||m.st==='marcha'))||simT<(m.tEspeta||0))continue;
 const A=m.seg[0],B=m.seg[1],d=nrm(sub(B,A));if(Math.abs(d[1])>.6)continue;const M=m.sa?m.sa.tipo==='adaga'?6:14:24;
 for(const o of m.nbi){if(o.down||o.fis)continue;const v=(m.vx-o.vx)*d[0]+(m.vz-o.vz)*d[2];if(v<.5)continue;
  const t=segCorpo(o,B,add(B,sc(d,.05+v*dt)),.02,true);if(!(t>=0))continue;
  const E=.5*M*v*v,p=add(B,sc(d,t*(.05+v*dt)));m.tEspeta=simT+.6;stats.espetados=(stats.espetados||0)+1;
  evento(p,`correu para a ponta: ${E|0} J → ${ferir(o,m,{tipo:'corpo',o,p,r:1.7,b:ossoHit},'furo',E,false)}`,'#fd6');
  const J=M*v;o.vx+=d[0]*J/75;o.vz+=d[2]*J/75;m.vx-=d[0]*J/90;m.vz-=d[2]*J/90;o.equil-=J*.009;break}}}
// direção do inimigo de pé, os mais perto pesando mais
function rumoInimigo(t,x,z){let a=0,b=0;for(const o of men){if(o.team===t||o.down||o.flee)continue;const dx=o.x-x,dz=o.z-z,q=(dx*dx+dz*dz+1)**-1.5;a+=dx*q;b+=dz*q}return a||b?Math.atan2(a,b):null}
// no posto a linha só gira com o inimigo longe e bem fora da frente; em contato quem é pego de lado vira-se sozinho (alvoFormacao)
function rumoPosto(U){if(U.ordem==='luta')return U.yaw;const y=rumoInimigo(U.team,U.x,U.z);if(y==null)return U.yaw;const d=Math.abs(wrap(y-U.yaw));U.gira=U.gira?d>.05:d>.45;return U.gira?y:U.yaw}
// a pressão tira a linha do lugar; aliviada, os homens voltam a passo curto
function voltaAoPosto(U,dt){const[x,z]=centroOrdem(U),dx=U.destino[0]-x,dz=U.destino[1]-z,d=hyp(dx,dz);if(d<.05)return;const k=Math.min(1,.35*dt/d);U.x+=dx*k;U.z+=dz*k}
function saiDasUnidades(ms){const S=new Set(ms);
 for(const V of UNI){V.ms=V.ms.filter(m=>!S.has(m));if(V.ms.length&&S.has(V.porta)){V.porta.bandeira=false;V.porta=V.ms.find(m=>!m.down&&!m.flee)||V.ms[0];V.porta.bandeira=true}}
 UNI=UNI.filter(V=>V.ms.length)}

// ---------- ordem de atacar: ninguém espera a vez se há por onde chegar ----------
// Cada homem larga o lugar e procura um inimigo que consiga alcançar. O caminho sai de um campo de tempo de chegada do seu lado: parte
// dos lugares livres em volta de cada inimigo e cresce mais onde há amigo parado ou corpo no chão. Inimigo já cercado por vários vale
// menos. Quem está atrás de uma frente cheia vê que dar a volta é mais rápido que esperar: o cerco nasce daí, sem regra de flanco.
const CAMPO=[null,null];
function atacar(ids){
 if(stats.resultado)return false;if(!UNI.length)montaUnidades();
 const todos=[...new Set(ids)].map(i=>men[i]).filter(m=>m&&!m.down&&!m.jog&&!(m.arq&&m.arqFase==='atira'));let ok=false;
 for(const t of[0,1]){const ms=todos.filter(m=>m.team===t);if(!ms.length)continue;ok=true;saiDasUnidades(ms);
  const U={team:t,ms,nc:1,nr:1,esp:P.espaco,prof:P.espaco,modo:null,ataca:true,x:0,z:0,yaw:ms[0].yaw,ordem:'ataque',quebrada:false,tBand:0,v:0,ordenada:true,chegou:true,centro:[0,0],destino:[0,0],meio:0,sai:false};
  for(const m of ms){m.uni=U;m.slot=m.slot||[0,0];if(m.disc==null)m.disc=P.disc[t];m.solto=true;m.recua=0;m.longe=0;m.tMarcha=m.vMarcha=m.tRitmo=null;m.rumoX=m.rumoZ=0;if(m.senta)levantaSenta(m);m.firme=null;m.bandeira=false}
  U.porta=ms.find(m=>!m.flee)||ms[0];U.porta.bandeira=true;UNI.push(U);CAMPO[t]=null}
 haOrdem=true;return ok}
function passoCampo(){for(const t of[0,1]){if(!UNI.some(U=>U.ataca&&U.team===t)){CAMPO[t]=null;continue}
 if(!CAMPO[t]||simT-CAMPO[t].t>.4)CAMPO[t]=campoAtaque(t,CAMPO[t])}}
function campoAtaque(t,velho){
 const alvo=men.filter(o=>o.team!==t&&!o.down&&!(o.flee&&o.larga&&!o.sa));let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;
 for(const m of men){if(m.down||m.team===t&&!(m.uni&&m.uni.ataca))continue;x0=Math.min(x0,m.x);x1=Math.max(x1,m.x);z0=Math.min(z0,m.z);z1=Math.max(z1,m.z)}
 x0-=6;z0-=6;x1+=6;z1+=6;const c=Math.max(.7,Math.sqrt((x1-x0)*(z1-z0)/6e4)),nx=Math.ceil((x1-x0)/c),nz=Math.ceil((z1-z0)/c),n=nx*nz;
 const novoC=!velho||velho.T.length<n,T=novoC?new Float32Array(n*1.3|0):velho.T,D=novoC?new Float32Array(n*1.3|0):velho.D;T.fill(1e9,0,n);D.fill(0,0,n);
 const cel=(x,z)=>{const i=Math.floor((x-x0)/c),j=Math.floor((z-z0)/c);return i<0||j<0||i>=nx||j>=nz?-1:j*nx+i};
 for(const m of men){const k=cel(m.x,m.z);if(k<0)continue;
  if(m.down){D[k]+=1.2;continue}
  if(m.team===t){D[k]+=hyp(m.vx,m.vz)<.4?6:1.5;continue}
  // o corpo do inimigo e a área que a arma dele cobre não são passagem
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const q=cel(m.x+a*c,m.z+b*c);if(q>=0)D[q]+=a||b?3:1e6}}
 // montículo binário: pares (custo, célula)
 const hc=[],hv=[];
 const poe=(v,q)=>{let i=hc.length;hc.push(v);hv.push(q);while(i){const p=i-1>>1;if(hc[p]<=v)break;hc[i]=hc[p];hv[i]=hv[p];i=p}hc[i]=v;hv[i]=q};
 const tira=()=>{const q=hv[0],v=hc.pop(),w=hv.pop(),L=hc.length;if(L){let i=0;for(;;){let f=2*i+1;if(f>=L)break;if(f+1<L&&hc[f+1]<hc[f])f++;if(hc[f]>=v)break;hc[i]=hc[f];hv[i]=hv[f];i=f}hc[i]=v;hv[i]=w}return q};
 for(const o of alvo){let em=0;for(const f of o.nbi||[])if(!f.down&&!f.flee&&f.tgt===o&&hyp(f.x-o.x,f.z-o.z)<2.3)em++;
  for(let k=0;k<12;k++){const a=k*Math.PI/6,q=cel(o.x+Math.sin(a)*1.6,o.z+Math.cos(a)*1.6);if(q<0||D[q]>1e5)continue;
   const v=2.2*em+D[q]+(1+Math.cos(a-o.yaw))*.6+(o.flee?5:0);if(v<T[q]){T[q]=v;poe(v,q)}}}
 while(hc.length){const v=hc[0],q=tira();if(v>T[q]+1e-4)continue;const i=q%nx,j=(q-i)/nx;
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b||i+a<0||i+a>=nx||j+b<0||j+b>=nz)continue;const p=q+a+b*nx;if(D[p]>1e5)continue;
   const w=v+c*(a&&b?1.414:1)*(1+D[p]);if(w<T[p]-1e-4){T[p]=w;poe(w,p)}}}
 return{t:simT,T,D,x0,z0,c,nx,nz}}
// para que lado o tempo de chegada cai, três células adiante
function rumoCampo(m){const F=CAMPO[m.team];if(!F)return null;let i=Math.floor((m.x-F.x0)/F.c),j=Math.floor((m.z-F.z0)/F.c);if(i<1||j<1||i>=F.nx-1||j>=F.nz-1)return null;
 const i0=i,j0=j;let v=1e9;
 for(let k=0;k<3;k++){let bi=i,bj=j,bv=v;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){if(!a&&!b)continue;const x=i+a,z=j+b;if(x<0||z<0||x>=F.nx||z>=F.nz)continue;const w=F.T[z*F.nx+x];if(w<bv-1e-4){bv=w;bi=x;bj=z}}
  if(bi===i&&bj===j)break;i=bi;j=bj;v=bv}
 if(i===i0&&j===j0||v>=1e9)return null;const dx=F.x0+(i+.5)*F.c-m.x,dz=F.z0+(j+.5)*F.c-m.z,d=hyp(dx,dz)||1;return[dx/d,dz/d,v]}
function alvoAtaque(m){let best=null,bs=-1e9;for(const o of (m.nbi||m.nb)){if(o.team===m.team||o.down)continue;const dx=o.x-m.x,dz=o.z-m.z,d=hyp(dx,dz);
  const s=-d*1.3+vulneravel(m,o)*.8+(o===m.foe?.5:0)-(livreAte(m,o,dx,dz,d)?2.5:0);if(s>bs){bs=s;best=o}}return best}
function vontadeAtaque(m,o,dd,alcance,trabalho){
 if(o&&alcance&&!livreAte(m,o,o.x-m.x,o.z-m.z,dd)){m.obj='ataca';m.rumoX=m.rumoZ=0;return trabalho()}
 const r=rumoCampo(m);if(!r){m.obj='procura uma brecha';return o?trabalho():[0,0]}
 // muda de rumo aos poucos, para não hesitar entre dois caminhos parecidos
 const q=.12;m.rumoX+=(r[0]-m.rumoX)*q;m.rumoZ+=(r[1]-m.rumoZ)*q;const n=hyp(m.rumoX,m.rumoZ)||1;
 m.obj=r[2]>9?'dá a volta para atacar':'avança para atacar';
 const v=(1.25+.35*clampR((m.agr||1)-.7,0,1))*(.6+.4*m.stam)*(1-.45*m.fear)*(m.papel==='cauteloso'?.88:1);
 return[m.rumoX/n*v,m.rumoZ/n*v]}
// centro do bloco (a âncora U.x,U.z fica na frente dele)
function centroOrdem(U){return[U.x-Math.sin(U.yaw)*U.meio,U.z-Math.cos(U.yaw)*U.meio]}
// em marcha só conta como 'no caminho' quem está adiante ou ao lado; quem ficou para trás não segura o grupo (a retaguarda se defende andando)
function noCaminho(U,m,o){if(U.chegou)return true;const[x,z]=centroOrdem(U),ux=U.destino[0]-x,uz=U.destino[1]-z,l=hyp(ux,uz)||1,dx=o.x-m.x,dz=o.z-m.z,d=hyp(dx,dz)||1;return(dx*ux+dz*uz)/(l*d)>(U.sai?.5:-.2)}
// para onde o bloco olha: em luta (ou parado no destino), para os inimigos perto dele; andando longe, para o destino
function rumoOrdem(U,vivos){
 if(U.modo&&U.chegou)return rumoPosto(U);
 if(U.ordem==='luta'||U.chegou){let x=0,z=0,n=0;for(const m of vivos)for(const o of (m.nbi||m.nb))if(o.team!==U.team&&!o.down&&!o.flee){x+=o.x-m.x;z+=o.z-m.z;n++}
  return n?Math.atan2(x,z):U.yaw}
 const[x,z]=centroOrdem(U),dx=U.destino[0]-x,dz=U.destino[1]-z;return hyp(dx,dz)>4?Math.atan2(dx,dz):U.yaw}
function passoOrdem(U,err,dt){const[x,z]=centroOrdem(U),dx=U.destino[0]-x,dz=U.destino[1]-z,d=hyp(dx,dz);
 if(U.chegou||d<.15){U.chegou=true;U.v=0;return}
 const v=Math.min(MODOS[U.modo]?.v||V_ORDEM,d*1.2+.1)*Math.max(0,Math.min(1,1.6-err)),k=Math.min(1,v*dt/d);U.x+=dx*k;U.z+=dz*k;
 U.v=(dx*Math.sin(U.yaw)+dz*Math.cos(U.yaw))/d>.95?v:0}   // de lado ou para trás cada um só segue o seu lugar
// alvo dentro da formação: só quem está à frente do seu trecho da linha
function alvoFormacao(m){const U=m.uni,sx=Math.sin(U.yaw),cz=Math.cos(U.yaw),p=slotPos(m);let best=null,bd=1e9;
 // Ao parar a marcha, a frente já precisa enxergar a outra formação.
 // Depois de um pulso as linhas ficam a 3 ou 4 m: quem já respirou enxerga o adversário e volta a ele.
 const limite=m.slot[1]===0?m.recuaT>0&&U.ordem==='luta'&&!U.ordenada&&!(m.recua>0)?4:Math.max(DISTANCIA_FORMACAO,m.alc+1.2):m.alc+1.2;
 for(const o of (m.nbi||m.nb)){if(o.team===m.team||o.down)continue;const dx=o.x-m.x,dz=o.z-m.z,d=hyp(dx,dz);if(d>limite)continue;
  const fr=dx*sx+dz*cz,lat=Math.abs((o.x-p[0])*cz-(o.z-p[1])*sx);if(fr<.2||lat>1.3)continue;
  if(m.slot[1]>0&&livreAte(m,o,dx,dz,d)){
   // Uma lança da segunda fila pode alcançar por uma fresta lateral.
   // Os cinco pontos da trajetória ainda serão verificados contra os aliados.
   if(m.slot[1]!==1||m.sa?.tipo!=='lanca'||!mesmaFrente(m)||d>limiteAnimacao('lanca')||
     d<=1.72||livreAte(m,o,dx,dz,d,.32))continue;
  }
  const s=d+lat;if(s<bd){bd=s;best=o}}
 // grupo mandado pelo jogador chega por qualquer lado: quem tem um inimigo ao alcance da arma no flanco ou nas costas vira-se para ele
 if(!best)for(const o of (m.nbi||m.nb)){if(o.team===m.team||o.down||!U.ordenada&&!(o.uni&&o.uni.ordenada)&&!o.flanco)continue;
  const dx=o.x-m.x,dz=o.z-m.z,d=hyp(dx,dz);if(d>m.alc+.6||d>=bd||livreAte(m,o,dx,dz,d))continue;bd=d;best=o}
 return best}
// um grupo com ordem atravessa outra tropa amiga pelos vãos: quem passa procura o vão, quem está parado abre a fileira de lado
function deOutroGrupo(a,b){const A=a.uni,B=b.uni;return A!==B&&a.team===b.team&&!!(A&&A.ordenada&&!A.chegou||B&&B.ordenada&&!B.chegou)}
function vontadeFormacao(m,fw){const v=vontadeLugar(m,fw);if(!haOrdem||m.obj==='luta no seu lugar')return v;
 const passa=m.uni.ordenada&&!m.uni.chegou;let ox=0,oz=0;
 for(const f of m.nbw){if(f.down||!deOutroGrupo(m,f)||!passa&&f.solto)continue;
  const g=passa?m:f,D=g.uni.destino,C=centroOrdem(g.uni);let ux=D[0]-C[0],uz=D[1]-C[1];const l=hyp(ux,uz)||1;ux/=l;uz/=l;   // rumo de quem passa
  const dx=f.x-m.x,dz=f.z-m.z,ad=(dx*ux+dz*uz)*(passa?1:-1),lat=dx*uz-dz*ux;if(ad<-.25||ad>1.5||Math.abs(lat)>.75)continue;
  const lado=Math.abs(lat)>.04?-Math.sign(lat):passa?1:-1,w=(.75-Math.abs(lat))*(1.5-Math.max(0,ad))*lado;ox+=uz*w;oz-=ux*w}
 const n=hyp(ox,oz);if(n<.02)return v;const k=Math.min(.7,n*1.6)/n;m.obj=passa?'passa entre os amigos':'abre passagem';
 return[v[0]+ox*k,v[1]+oz*k]}
let haOrdem=false;
function vontadeLugar(m,fw){const U=m.uni,p=slotPos(m),dx=p[0]-m.x,dz=p[1]-m.z,o=m.tgt;
 if(o&&(U.ordenada?U.ordem==='luta':m.slot[1]===0)&&m.recua<=0){m.obj='luta no seu lugar';const dd=hyp(o.x-m.x,o.z-m.z);
  let w=dd>m.alc+.2?.5:dd<m.alc-.35?-.5:0;if(m.stam<.3)w=Math.min(w,-.2);if(U.modo){const f=.45+dx*Math.sin(U.yaw)+dz*Math.cos(U.yaw);w=Math.min(w,1.5*f);if(m.esc&&U.modo!=='defende')w=Math.max(w,-Math.max(0,.6-f))}   // segura a linha: um passo à frente do lugar, não mais
  const sx=Math.sin(U.yaw),cz=Math.cos(U.yaw),lat=dx*cz-dz*sx;   // corrige só o lado; frente/trás pela distância de trabalho
  return[(o.x-m.x)/dd*w+cz*lat*1.5,(o.z-m.z)/dd*w-sx*lat*1.5]}
 m.obj=m.recua>0?m.slot[1]?'abre espaço atrás':'recua para respirar':m.bandeira?'leva a bandeira':U.ordem==='luta'?'segura a fileira':U.ordenada?U.chegou?MODOS[U.modo]?.obj||'espera ordens':'vai para onde você mandou':'marcha em ordem';
 if(U.ordem==='marcha'&&U.v>.2&&!(m.recua>0)&&!P.andarIgual){
  if(m.tMarcha==null)m.tMarcha=simT;
  if(simT-m.tMarcha>andarDe(m).atraso){
   const sx=Math.sin(U.yaw),cz=Math.cos(U.yaw),lat=dx*cz-dz*sx,quer=Math.min(1.3,ritmoMarcha(m,dx*sx+dz*cz,U.v)),l=clampR(lat*1.5,-.5,.5);
   // arranca e muda de ritmo ao longo de um ou dois passos, não no meio de um (.7 m/s²)
   const dv=.7*Math.min(.1,simT-(m.tRitmo??simT));m.tRitmo=simT;if(m.vMarcha==null)m.vMarcha=Math.max(0,m.vx*sx+m.vz*cz);
   const v=m.vMarcha+=clampR(quer-m.vMarcha,-dv,dv);
   return[sx*v+cz*l,cz*v-sx*l]}
 }else m.tMarcha=m.vMarcha=m.tRitmo=null;
 const d=hyp(dx,dz),v=Math.min(1.3,d*1.5);return d<.05?[0,0]:[dx/d*v,dz/d*v]}

// ---------- ambiente: lama e flechas (hipóteses H2 e H3 dos montes de Azincourt) ----------
// lama: P.lama 0..1 em todo o campo (campo arado e encharcado: Monstrelet, Le Fèvre); reduz passo e aceleração, cansa ao andar, equilíbrio volta devagar
function lamaEm(x,z){return P.lama||0}
// flechas: arqueiros nos flancos do lado 0 (Azincourt: alas de arqueiros). P.flechas = flechas que acertam por homem por segundo dentro do alcance.
// placa quase sempre desvia (Strickland & Hardy); acerto conta como susto (m.chuva) e, às vezes, ferida em fresta ou no cavalo do braço.
// funil: sob flechas dos flancos a unidade aperta as colunas para o centro (U.latK), hipótese do afunilamento.
const FURA={placa:.03,malha:.15,gambeson:.25,nenhuma:.6};
function passoAmbiente(dt){if(P.composicao)return;const FL=P.flechas||(P.arqueiros?.04:0);if(!FL)return;let kArq=1;if(P.arqueiros){const A=men.filter(m=>m.arq);kArq=A.filter(m=>!m.down&&m.arqFase==='atira').length/Math.max(1,A.length);if(kArq<=0)return}const ing=men.filter(m=>m.team===0&&!m.down);if(!ing.length)return;
 const fz=ing.reduce((s,m)=>s+m.z,0)/ing.length,xs=ing.map(m=>m.x),xl=Math.min(...xs)-2,xr=Math.max(...xs)+2;
 for(const U of UNI){if(U.team!==1)continue;let exp=0,n=0;
  for(const m of U.ms){if(m.down)continue;m.chuva=(m.chuva||0)*Math.exp(-dt/8);
   const dz=Math.abs(m.z-fz);if(dz>(P.alcance||200)||dz<2.5)continue;   // corpo a corpo: arqueiro não atira dentro da luta
   const dl=Math.min(hyp(m.x-xl,dz),hyp(m.x-xr,dz)),k=Math.min(1,25/Math.max(5,dl));exp+=k;n++;
   if(Math.random()<dt*FL*k*kArq){m.chuva+=.12;stats.flechas=(stats.flechas||0)+1;
    if(Math.random()<(FURA[armDe(m)]||.1)){stats.flechaFere=(stats.flechaFere||0)+1;const reg=Math.random()<.4?'cabeca':Math.random()<.4?'tronco':Math.random()<.5?'bD':'bE';
     try{ferir(m,null,{p:[0,1.4,0]},'furo',55+Math.random()*30,false,reg,'flecha')}catch(e){}}}}
  const alvo=n?Math.max(.6,1-.4*Math.min(1,exp/n)):1;U.latK=(U.latK||1)+(alvo-(U.latK||1))*Math.min(1,dt*.05)}}

// ================= adaga rondel: repertório completo (Fiore dei Liberi, Flos Duellatorum: "abrazare"/"daga";
// Talhoffer 1459/1467; Codex Wallerstein; Paulus Kal). Pegadas: 'baixo' = ponta saindo por baixo do punho (a mais usada
// em Fiore, golpe de cima, "fendente"/"sopramano"); 'cima' = ponta saindo por cima do polegar (de baixo, direta, de lado);
// 'meia' = meia-adaga: a mão esquerda no pomo empurra a ponta na fresta (luta em armadura, Talhoffer/Wallerstein).
// A mão esquerda nunca fica parada: agarra o braço ou o ombro do outro para controlar (Fiore: prese) ou cobre o golpe dele.
const ADG={L:.34,m:.4};
const RISTE_A={h:[-.12,1.24,.44],v:[0,.08,1]};
const GUARD_A={baixo:{h:[-.18,1.3,.2],v:[0,-.85,.5]},cima:{h:[-.16,1.1,.28],v:[0,.35,.94]},meia:{h:[-.1,1.18,.24],v:[.05,.25,.97]}};
// h/v = mão direita e direção da lâmina na armação; alvo = pontos no corpo do outro; tw/tp = giro e inclinação [armação, golpe];
// passo = avanço do corpo (m/s); meff = massa que vai atrás da ponta (braço ~2,5; com o corpo ~3,5; duas mãos ~6)
const TEC_A={
 sopramano:{nome:'adaga: de cima (sopramano)',peg:'baixo',h:[-.2,1.78,.02],v:[0,-.2,.98],tw:[-.4,.3],tp:[-.12,.3],passo:1.2,meff:3.5,alvo:[[0,1.6,.12],[-.12,1.45,.09],[.12,1.45,.09]],tg:'furo'},
 roverso:{nome:'adaga: de cima pela esquerda (roverso)',peg:'baixo',h:[.18,1.7,.02],v:[-.5,-.3,.8],tw:[.35,-.3],tp:[-.08,.25],passo:1,meff:3,alvo:[[-.1,1.55,.08],[-.21,1.32,.07]],tg:'furo'},
 sottomano:{nome:'adaga: de baixo (sottomano)',peg:'cima',h:[-.2,.86,-.04],v:[0,.65,.76],tw:[-.3,.2],tp:[.12,.22],passo:1,meff:2.8,alvo:[[0,.84,.12],[-.21,1.32,.07],[.21,1.32,.07]],tg:'furo'},
 punta:{nome:'adaga: estocada direta',peg:'cima',h:[-.16,1.2,-.02],v:[0,.12,1],tw:[-.35,.15],tp:[0,.25],passo:1.4,meff:2.5,alvo:[[0,1.62,.14],[0,1.3,.13]],tg:'furo'},
 traverso:{nome:'adaga: de lado (traverso)',peg:'cima',h:[-.38,1.28,0],v:[.7,.05,.7],tw:[-.55,.35],tp:[0,.12],passo:1,meff:2.5,alvo:[[.21,1.32,.07],[.18,1.1,.1]],tg:'furo'},
 meia:{nome:'meia-adaga nas frestas',peg:'meia',h:[-.1,1.22,.1],v:[.05,.2,.98],tw:[-.25,.15],tp:[0,.35],passo:1.3,meff:6,alvo:[[0,1.62,.14],[-.21,1.32,.07],[.21,1.32,.07],[0,.82,.12]],tg:'furo'},
 meiaBaixo:{nome:'meia-adaga de cima, nas duas mãos',peg:'meia',h:[-.08,1.62,.1],v:[0,-.35,.94],tw:[-.15,.1],tp:[-.05,.4],passo:1.1,meff:6.5,alvo:[[0,1.58,.12],[-.12,1.45,.09]],tg:'furo'},
 pomo:{nome:'adaga: golpe de pomo',peg:'baixo',cabo:1,h:[-.18,1.45,.05],v:[0,-.85,.5],tw:[-.35,.3],tp:[0,.25],passo:1.1,meff:3,alvo:[[0,1.64,.1]],tg:'impacto'}};
function escolheTecA(m,o){if(m.sa.forca)return m.sa.forca;const arm=armDe(o),dois=duasMaos(m);
 const tab=!dois?{sopramano:.35,sottomano:.25,punta:.25,traverso:.15}
  :arm==='placa'?{meia:.35,meiaBaixo:.15,sopramano:.15,sottomano:.12,punta:.08,roverso:.05,pomo:.1}
  :{sopramano:.25,roverso:.12,sottomano:.2,punta:.15,traverso:.15,meia:.08,pomo:.05};
 const riste=emRiste(m),w=k=>tab[k]*(k===m.sa.ult?.35:1)*(riste&&k==='punta'?6:1);let s=0;for(const k in tab)s+=w(k);let x=Math.random()*s;for(const k in tab){x-=w(k);if(x<=0)return k}return Object.keys(tab)[0]}
// mão esquerda: no pomo (meia), agarrando o outro (prese) ou cobrindo; no corpo de m
function maoEsqAdaga(m){
 const sa=m.sa;
 return sa.peg==='meia'&&sa.st!=='troca'?add(sa.g,sc(sa.v,-.11)):(sa.livreE||[.2,1.12,.28]).slice();
}
function alvoEsqAdaga(m){const sa=m.sa;sa.agarra=false;if(sa.peg==='meia'&&sa.st!=='troca')return add(sa.g,sc(sa.v,-.11));
 const o=sa.o||m.tgt;if(o&&!o.down&&(sa.st==='arma'||sa.st==='golpe')){const q=toB(m,[o.x-Math.cos(o.yaw)*.2,1.35,o.z+Math.sin(o.yaw)*.2]),sh=[.18,1.4,.05],d=sub(q,sh),l=len(d);
   if(l>1e-6&&l<.75){sa.agarra=true;return add(sh,sc(d,Math.min(1,.62/l)))}}
 sa.agarra=false;const am=ameaca(m);if(am&&sa.st==='guarda')return[.12,1.45,.3];const e=m.encolhe||0;return[.2-.08*e,1.12+.22*e,.28]}   // com medo, a mão livre sobe para cobrir o rosto e o pescoço
const OMB_R=[-.18,1.42,0],alcM=v=>{const d=sub(v,OMB_R),l=len(d);return l>.6?add(OMB_R,sc(d,.6/l)):v};

// ================= aperto: espaço livre e troca de arma =================
// No aperto ainda se luta, mas a arma precisa caber. Acha inteira pede ~1,5 m; meia-haste e coice, ~0,9 m (o planejador
// já escolhe essas); espada ~0,8 m (meia-espada, pomo, Mordschlag); adaga cabe em qualquer lugar. Quem não consegue armar
// a arma que tem (golpes que travam ou não cabem) larga a acha e saca a espada; se nem a espada cabe, a adaga.
// Fontes: Monstrelet e Le Fèvre (Azincourt: "tão apertados que mal podiam erguer as armas"); Fiore e Talhoffer (luta
// de adaga e meia-espada em armadura, de perto). Volta para a acha se o espaço abre e ela está no chão por perto.
function espaco(m){let dE=9,n=0;for(const o of m.nb){if(o.down)continue;const d=hyp(o.x-m.x,o.z-m.z);if(d<.68)n++;if(o.team!==m.team&&d<dE)dE=d}return{dE,n}}
function trocaAperto(m,dt){if(m.mata||m.flee||m.ajoelha)return;const{dE,n}=espaco(m);m.semEsp=Math.max(0,(m.semEsp||0)-dt*.3);
 if(m.esc){const sa=m.sa,p=dE<1.15;m.tAp=p?(m.tAp||0)+dt:Math.max(0,(m.tAp||0)-dt);   // lança: passaram da ponta e o escudo não os tirou de lá
  if(sa&&sa.tipo==='lanca'&&sa.st==='guarda'&&m.tAp>1.6+(m.idx%7)*.2){lancaParaEspada(m);m.tAp=0}return}
 const sa=m.sa,apertado=dE<.85;m.tAp=apertado?(m.tAp||0)+dt:0;m.tLivre=dE>1.8&&n<=1?(m.tLivre||0)+dt:0;
 let fL=9;for(const f of m.nb)if(f.team===m.team&&!f.down&&f!==m)fL=Math.min(fL,hyp(f.x-m.x,f.z-m.z));
 if(!sa&&!m.larga&&(m.st==='guarda'||m.st==='marcha')&&(m.semEsp>2.5&&(fL<.8||dE<1.1)||m.tAp>.8)){largar(m);m.soltouAcha=true;sacar(m,dE<.8||n>=3?'adaga':'espada');stats.trocaAperto=(stats.trocaAperto||0)+1;m.tAp=0;return}
 if(sa&&sa.tipo==='espada'&&sa.st==='guarda'&&m.tAp>1&&dE<.75){guardar(m);sacar(m,'adaga');stats.espParaAdg=(stats.espParaAdg||0)+1;m.tAp=0;return}
 if(sa&&m.soltouAcha&&m.tLivre>5&&(sa.st==='guarda')){const a=m.armaChao;if(a&&m.fBraco>.45&&duasMaos(m)&&hyp(a.x-m.x,a.z-m.z)<1.8){guardar(m);m.larga=false;m.armaChao=null;m.soltouAcha=false;m.st='guarda';m.az=0;m.el=OMBRO;m.ext=0;m.waz=m.wel=m.vext=0;stats.pegaAcha=(stats.pegaAcha||0)+1}}}

// ================= arqueiros (Azincourt: alas de arqueiros nos flancos dos homens de armas; Gesta Henrici Quinti,
// Monstrelet, Le Fèvre, Waurin). Atiram enquanto os franceses avançam (~10–12 flechas por minuto cada, Strickland & Hardy);
// quando a coluna francesa fica presa na linha, largam o arco e entram pelos flancos com malho, espada curta ou adaga.
// Sem placa: jaqueta acolchoada (gambeson) e chapéu de ferro; mais leves e mais rápidos que um homem de armas.
// P.arqueiros = arqueiros por flanco; P.arqEspera = segundos de luta francesa presa antes de entrarem.
function criaArqueiros(){const n=P.arqueiros|0;if(!n)return;const ing=men.filter(m=>m.team===0);if(!ing.length)return;
 const xs=ing.map(m=>m.x),z0=Math.max(...ing.map(m=>m.z)),nc=Math.ceil(n/3);
 for(const lado of[-1,1])for(let i=0;i<n;i++){const c=i%nc,r=Math.floor(i/nc),x=(lado<0?Math.min(...xs)-1.5-c*1.0:Math.max(...xs)+1.5+c*1.0)+(Math.random()-.5)*.2,z=z0+1.5+r*1.1-c*.3;
  const m=novo(0,x,z,0,r);m.col=-1;m.hx=x;m.hz=z;temperamento(m,1);m.papel='cacador';m.arq=true;m.arm='gambeson';m.arqFase='atira';m.solto=true;m.tArco=Math.random()*5;
  m.semMalho=Math.random()<.25;if(Math.random()<.3)m.elmo=false;m.massa=(m.massa||1)*.85;men.push(m)}}
function decideArqueiro(m,dt){if(m.down)return true;
 if(m.arqFase==='atira'){m.tgt=null;m.foe=null;m.st='marcha';m.tArco-=dt;if(m.tArco<0)m.tArco+=5+Math.random()*1.5;
  let perto=9;for(const o of (m.nbi||m.nb))if(o.team!==m.team&&!o.down)perto=Math.min(perto,hyp(o.x-m.x,o.z-m.z));
  const U=UNI.find(u=>u.team===1);if(U&&U.ordem==='luta')U.tLuta=(U.tLuta||0)+dt/Math.max(1,(P.arqueiros|0)*2);
  if(perto<4||U&&(U.tLuta||0)>(P.arqEspera==null?15:P.arqEspera)){m.arqFase='luta';sacar(m,m.semMalho?(Math.random()<.6?'espada':'adaga'):'malho');stats.arqEntram=(stats.arqEntram||0)+1}
  return true}
 return false}
// pose do arco: braço esquerdo estendido com o arco em pé, mão direita puxa a corda até o rosto e solta
function poseArco(m,p){const u=1-Math.max(0,m.tArco||0)%5.5/5.5,puxa=Math.min(1,u*1.6);
 p.arco={g:[.12,1.45,.6],d:[0,.98,.18],e:[1,0,0]};p.hLb=[.12,1.45,.6];p.hRb=[-.04+.12*(1-puxa),1.5,.55-.5*puxa];p.hR=p.hL=null;p.ty=(p.ty||0)+.35;return p}

// ================= sangue =================
// Cada ferida é um ponto no osso atingido, com vazão externa (sai do corpo: escorre, pinga, faz poça) e interna (não se vê).
// Volume de sangue ~5 L (sangue = 1). Perda de 15–30% enfraquece, 30–40% derruba e confunde, ~45–50% mata (ATLS, classes de
// choque hemorrágico). Vazões em fração do volume por segundo: artéria grande (carótida, axilar, femoral) 0,006–0,01/s
// (30–50 mL/s: morte em 1–2 min sem pressão); couro cabeludo e cortes fundos de membro 0,0006–0,002/s; estocada no tronco
// sangra sobretudo por dentro. Contusão quase não sangra para fora. Ferida pequena coagula em 1–3 min; artéria não coagula,
// só cede com pressão da mão (reduz ~60%) e espasmo lento do vaso.
const OSSO_REG={cabeca:3,tronco:13,bD:5,bE:7,pD:9,pE:11},REG_I={cabeca:0,tronco:1,bD:2,bE:3,pD:4,pE:5};
const ART_NOME={3:'carótida',14:'carótida',13:'axilar',2:'ilíaca',1:'femoral',4:'braquial',5:'radial',6:'braquial',7:'radial',8:'femoral',9:'poplítea',10:'femoral',11:'poplítea'};
function novaFerida(o,c,reg,tipo,d,gap){if(d<.02&&!gap)return;const k=Math.min(2.2,d/.3+(gap?.5:0));
 let b=c&&c.b!=null&&c.b>=0&&REG[c.b]===reg?c.b:OSSO_REG[reg]||13,ext=0,int=0,art=false;
 const r=Math.random();
 if(reg==='cabeca'){const pesc=b===14||(c&&c.p&&c.p[1]<1.55&&c.p[1]>1.35);if(pesc)b=14;
  if(tipo==='corte'){ext=.0007*k;if(pesc&&r<.35*k)art=true}
  else if(tipo==='furo'){ext=.0004*k;int=gap?.0012:.0004*k;if(pesc&&r<.4)art=true}
  else{ext=d>.35?.00025*k:0}}                              // pancada no elmo: às vezes abre o couro cabeludo por baixo
 else if(reg==='tronco'){
  if(tipo==='furo'){ext=.0003*k;int=.0018*k;if(gap==='axila'&&r<.5)art=true;else if(gap&&r<.25)art=true}
  else if(tipo==='corte'){ext=.0011*k;int=d>.5?.0006*k:0}
  else int=d>.6?.0012*k:d>.4?.0003*k:0}                 // pancada forte no tronco: costelas, baço, fígado (sangra por dentro)
 else if(reg[0]==='b'){if(tipo==='corte'){ext=.0009*k;if(r<.08*k)art=true}else if(tipo==='furo'){ext=.0005*k;if(r<.05*k)art=true}else if(d>.45)int=.00015*k}
 else{if(tipo==='corte'){ext=.0011*k;if(r<.1*k)art=true}else if(tipo==='furo'){ext=.0006*k;if(gap==='virilha'&&r<.5||r<.06*k)art=true}else if(d>.45)int=.0005*k}   // osso da coxa quebrado: hematoma de 1 L ou mais
 if(art){ext+=b===14||b===3?.009:reg==='tronco'?.006:reg[0]==='p'?.008:.004;stats.arterias=(stats.arterias||0)+1}
 if(ext<=0&&int<=0)return;
 // ponto da ferida no osso (do jeito que o corpo estava na hora do golpe) e direção para fora (jorro)
 let pl=[0,0,0],nl=[0,0,1];if(c&&c.p){try{const M=bake(poseDe(o)).M[b],I=M4.inv(M),pb=toB(o,c.p);pl=M4.p(I,pb);const h=hyp(pl[0],pl[2])||1;nl=[pl[0]/h,0,pl[2]/h]}catch(e){}}
 if(!o.feridas)o.feridas=[];o.feridas.push({b,pl,nl,reg,ext,int,ext0:ext,art,tc:art?900:60+Math.random()*120,tipo});
 if(ext>0)marcaFerida(o,o.feridas[o.feridas.length-1],c,d);
 // jato na hora do golpe: gotas saindo do ponto na direção do golpe
 // respingo na hora do golpe: jato forte só de artéria; corte comum solta poucas gotas lentas; sob a placa (sem achar vão) nada sai
 if(c&&c.p&&ext>0){const sob=!gap&&(reg==='cabeca'?o.elmo!==false:armDe(o)==='placa');
  if(art||!sob&&(tipo==='corte'||tipo==='furo'))respinga(o,c,tipo,ext,art)}
 o.sangra=o.feridas.reduce((a,w)=>a+w.ext+w.int,0)}
let SGQ=[];
// quanto o acolchoado de cada região segura antes de pingar (fração do volume de sangue; 1 = ~5 L):
// acolchoado já molhado de suor segura pouco: tronco ~0,18 L, mangas e coxas ~0,06 L, touca ~0,04 L
function capAcolch(m,arm,i){if(i===0)return m.elmo!==false&&arm!=='nenhuma'?.008:0;if(arm==='nenhuma')return 0;return i===1?.035:.012}
// A fração circulante pertence ao indivíduo. Cinco litros por adulto de
// referência, ajustados pela massa relativa quando definida pelo modelo.
// pressão que resta (1 cheio, .25 perto do fim): a mesma curva da vazão em sangrarF
const pressaoSangue=m=>clampR(((m.sangue??1)-.35)/.5,.25,1);
function capacidadeSangue(m){return m.litrosIniciais??=5*(m.massa||1)}
// Respingo imediato e transferência à arma saem da vítima uma única vez.
function retiraLitros(m,pedido){
 const capacidade=capacidadeSangue(m),v=Math.min(m.sangue*capacidade,pedido);
 m.sangue=Math.max(0,m.sangue-v/capacidade);
 return v;
}
function sangrarF(m,dt){const F=m.feridas;if(!F||!F.length||m.chao==='morto'){m.aperta=null;m.sangra=0;if(m.chao==='morto'&&F&&F.length)sangraMorto(m,dt);return}
 // só estanca quando a mão já encostou (passoDor)
 m.aperta=(m.maosDor||[]).find(t=>t.u>.9&&t.dor.w&&t.dor.w.ext>1e-4&&t.perto)?.dor.w||null;
 let ext=0,int=0;for(const w of F){w.ext*=Math.exp(-dt/w.tc);w.int*=Math.exp(-dt/400);
  const e=w.ext*(w===m.aperta?(w.art?.4:.3):1)*(m.down?.85:1);w.e=e;ext+=e;int+=w.int}
 for(let i=F.length-1;i>=0;i--)if(F[i].ext<1e-5&&F[i].int<1e-5)F.splice(i,1);
 // o coração bombeia menos com menos sangue: a vazão cai junto com a pressão
 const pr=Math.min(clampR((m.sangue-.35)/.5,.25,1),m.sangue/Math.max(1e-12,(ext+int)*dt));
 ext*=pr;int*=pr;
 // Reserva só parte da perda interna do tórax para as gotas na boca.
 for(const w of F)if(w.reg==='tronco'&&w.int>.0015)
  m.reservaBoca=Math.min(.0005,(m.reservaBoca||0)+w.int*pr*dt*capacidadeSangue(m)*.02);
 m.sangra=ext+int;m.sangue=Math.max(0,m.sangue-(ext+int)*dt);m.sgT=(m.sgT||0)+dt;
 // o acolchoado embebe primeiro: sob placa ou malha há gambeson (e touca sob o elmo); só depois de encharcado o sangue
 // escorre e pinga. Na placa a mancha de fora aparece pelas juntas; na malha e no gambeson ela se vê enquanto embebe.
 const arm=armDe(m),ab=m.embebe||(m.embebe=[0,0,0,0,0,0]),mc=m.mancha||(m.mancha=[0,0,0,0,0,0]);let sai=0;
 for(const w of F){if(!(w.e>0))continue;const i=REG_I[w.reg],vol=w.e*pr*dt,cap=capAcolch(m,arm,i),a=Math.max(0,Math.min(cap-ab[i],vol)),over=vol-a;ab[i]+=a;sai+=over;w.encharcado=ab[i]>=cap*.9;
  if(w.mk)w.mk.retido=(w.mk.retido||0)+a*capacidadeSangue(m);
  molhaMarca(w.mk,(arm==='placa'?over:vol)*capacidadeSangue(m))}
 m.sgExt=(m.sgExt||0)+sai;
 if(m.aperta)m.maoSg=Math.min(3,(m.maoSg||0)+dt*.6);   // a mão que aperta a ferida fica vermelha
 if(m.down&&m.poca&&m.poca.vol>.15){mc[1]=Math.min(1,mc[1]+dt*.01);mc[4]=Math.min(1,mc[4]+dt*.008);mc[5]=Math.min(1,mc[5]+dt*.008)}
 atualizaFerido(m)}
// morto: o coração parou; escorre só um pouco pela gravidade e para
function sangraMorto(m,dt){let ext=0;for(const w of m.feridas){w.ext*=Math.exp(-dt/20);ext+=w.ext}const sai=Math.min(m.sangue,ext*dt*.3);
 if(ext>0)for(const w of m.feridas)molhaMarca(w.mk,sai*capacidadeSangue(m)*w.ext/ext);
 m.sangue-=sai;m.sgExt=(m.sgExt||0)+sai;m.sgT=(m.sgT||0)+dt;if(ext<1e-5)m.feridas.length=0}
// gotas, jorros e poças para o desenho. M = matrizes dos ossos no corpo (do bake do quadro). Fila SGQ:
// ['c',x,z,raio,alongamento,rumo,litros] gota no chão; ['v',x,z,litros,raio] sangue de quem está caído; ['r',…] arrasto; ['f',…] pegada; ['m',…] mão
// Um único destino por parcela perdida. Acumula o volume ao longo do
// deslocamento real do corpo, sem transformar balanço de membros em trilha.
// Regra do rastro (Fabricio, 24/12): o sangue da pessoa limita qualquer rastro. Contínuo só para corpo arrastado, e curto: o pano
// e a pele que raspam se limpam em ARR_MAX metros. Quem se arrasta sozinho deixa borrões separados, onde apoia o corpo.
const ARR_MAX=3.5;
function depositaArrasto(m,p,litros,dt){
 let r=m.rastro;
 if(!r||hyp(m.x-r.x,m.z-r.z)>.6){
  m.rastro={x:m.x,z:m.z,cx:p[0],cz:p[2],dist:0,vol:0};
  return false;
 }
 const dx=m.x-r.x,dz=m.z-r.z,d=hyp(dx,dz);
 r.x=m.x;r.z=m.z;
 if(d<.002*dt)return false;
 // Segue a área de contato com atraso, sem saltar entre feridas.
 const k=1-Math.exp(-dt*3);
 r.cx+=dx+(p[0]-r.cx-dx)*k;r.cz+=dz+(p[2]-r.cz-dz)*k;
 r.dist+=d;r.vol+=litros;
 const resta=1-(m.rDist||0)/ARR_MAX,so=m.chao==='arrasta';
 if(so||resta<=0){ // separados: o intervalo cresce quando a pressão cai
  if(r.dist<.55*(1+(m.rDist||0)/2.5)/pressaoSangue(m))return true;const v=r.vol;m.rDist=(m.rDist||0)+r.dist;r.vol=r.dist=0;
  if(v>1e-4)SGQ.push(['v',r.cx+(Math.random()-.5)*.12,r.cz+(Math.random()-.5)*.12,Math.min(v,.012),.03+Math.random()*.03]);return true}
 if(r.dist<.085)return true;
 const vol=r.vol,dist=r.dist;r.vol=r.dist=0;
 if(vol<.00018){m.rDist=(m.rDist||0)+dist;return true}
 const ang=Math.atan2(dx,dz);
 const raio=Math.min(.135,Math.sqrt(vol/(Math.PI*.32)));
 const forca=Math.min(1,vol/(dist*.045))*resta;
 const fase=(m.idx||0)*1.7+(m.rDist=(m.rDist||0)+dist)*3.4;
 const lat=.024*Math.sin(fase);
 SGQ.push(['r',r.cx-dx/d*dist*.5+dz/d*lat,r.cz-dz/d*dist*.5-dx/d*lat,
  ang,forca,raio*(.88+.12*Math.cos(fase))*(.3+.7*resta),vol*resta]);
 return true;
}
// O sangue molhado sente a gravidade menos a aceleração do ponto do corpo onde está: no tombo e no rolar ele muda de rumo no pano,
// e num tranco forte (bater no chão, giro brusco) o que ainda está líquido se solta com a velocidade que tinha.
function inerciaFerida(m,w,M,t,hb){const k=w.mk,B=M[k.b],p=toW(m,M4.p(B,w.pl));p[1]+=hb;let ax=0,ay=0,az=0;
 if(k.pw&&t<.12){const v=sc(sub(p,k.pw),1/t),L=len(v);if(L>9){k.vw=null;k.ac=null}
  else{if(k.vw){const a=sc(sub(v,k.vw),1/t),ac=k.ac=k.ac?add(sc(k.ac,.6),sc(a,.4)):a,al=len(ac),f=al>25?25/al:1;ax=ac[0]*f;ay=ac[1]*f;az=ac[2]*f;
    const liq=Math.min(.003,(k.retido||0)*.08-(k.jog||0))*Math.exp(-(simT-k.t)/12);   // só o que está líquido, e uma vez só
    if(al>(m.down?45:95)&&liq>2.5e-4&&simT>(k.solta||0)){k.solta=simT+(m.down?.7:2);k.jog=(k.jog||0)+liq;const n=3+Math.min(9,al/12|0),u=k.vw;
     for(let i=0;i<n;i++){const q=.55+.6*Math.random(),d=.0014+.003*Math.random();lancaGota([p[0],Math.max(.04,p[1]),p[2]],[u[0]*q+(Math.random()-.5)*.9,Math.max(.2,Math.abs(u[1])*.35)+Math.random()*.8,u[2]*q+(Math.random()-.5)*.9],d,m,liq/n)}}}
   k.vw=v}}
 k.pw=p;const c=Math.cos(m.yaw),s=Math.sin(m.yaw),gx=-(c*ax-s*az),gy=-9.8-ay,gz=-(s*ax+c*az);
 const g=nrm(restDir(k.b,[B[0]*gx+B[1]*gy+B[2]*gz,B[4]*gx+B[5]*gy+B[6]*gz,B[8]*gx+B[9]*gy+B[10]*gz]));if(!isFinite(g[0]))return;
 k.g=g;if(!k.g0)k.g0=g;
 if(dot(g,k.g0)<.6){k.g0=g;k.solto=Math.min(.012,k.vol*.15)*Math.exp(-(simT-k.t)/15)}   // virou: o que está molhado corre para o novo "baixo"
 if(k.solto>1e-5){const q=k.solto*Math.min(1,t/1.5);k.solto-=q;escorreMarca(k,q)}}
function emiteSangue(m,M,id){const t=m.sgT||0,v=m.sgExt||0;m.sgT=0;m.sgExt=0;if(!m.feridas||!m.feridas.length||t<=0)return;
 const hb=m.hPe||0;
 for(const w of m.feridas)if(w.mk)inerciaFerida(m,w,M,t,hb);
 if(m.down){ // caído: poça embaixo da ferida que mais sangra; cresce com o volume (película de ~3 mm: 1 L ≈ 0,33 m²)
  let w=m.feridas[0];for(const q of m.feridas)if(q.ext>w.ext)w=q;const P_=toW(m,M4.p(M[w.b],w.pl));
  const litros=v*capacidadeSangue(m);
  if(depositaArrasto(m,P_,litros,t)||litros<=0)return;
  if(!m.poca||hyp(m.poca.x-P_[0],m.poca.z-P_[2])>.45){m.poca={x:P_[0],z:P_[2],y:altura(P_[0],P_[2]),vol:0,id:(m.idx||0)*64+((m.npoca=(m.npoca||0)+1)%64)}}
  m.poca.vol+=litros;m.pocaAc=(m.pocaAc||0)+litros;
  if(m.pocaAc>4e-4){SGQ.push(['v',P_[0],P_[2],m.pocaAc,.03+Math.random()*.02]);m.pocaAc=0}return}   // o volume vai para o mapa do chão, que escoa e junta
 m.poca=null;m.rastro=null;
 // cada gota leva a sua parte do volume que saiu; ferida forte pinga mais grosso, não mais que 14 gotas por segundo
 const lt=v*capacidadeSangue(m),par=Math.max(8e-5,lt/t/14);m.gotaAc=(m.gotaAc||0)+lt;const n=Math.floor(m.gotaAc/par);m.gotaAc-=n*par;
 const anda=hyp(m.vx,m.vz)>.25;
 for(let i=0;i<n;i++){let tot=0;for(const w of m.feridas)tot+=w.ext;let x=Math.random()*tot,w=m.feridas[0];for(const q of m.feridas){x-=q.ext;if(x<=0){w=q;break}}
  if(w.encharcado===false&&w!==m.aperta)continue;   // ainda embebendo o acolchoado: nada sai
  const Mb=M[w.b],pb=M4.p(Mb,w.pl),P_=toW(m,pb);P_[1]+=hb;
  if(anda&&!(w.art&&Math.sin(simT*2*Math.PI*1.3+i)>.2)){m.pasAc=(m.pasAc||0)+par;continue}   // andando: junta e pinga na passada
  if(w===m.aperta){P_[1]-=.05;lancaGota(P_,[(Math.random()-.5)*.1,0,(Math.random()-.5)*.1],.0045,m,par);continue}
  if(w.art&&Math.sin(simT*2*Math.PI*1.3+i)>.2){ // jorro arterial pulsando com o coração
   const nb=M4.p(Mb,add(w.pl,w.nl)),N=sub(toW(m,nb),toW(m,pb)),sp=(1.2+Math.random()*1.4)*Math.max(.3,(m.sangue-.4)/.6);
   // jato: o volume do pulso vai em várias gotas quase na mesma direção; quem estiver na frente é atingido
   for(let k=0;k<4;k++)lancaGota(P_,[N[0]*sp*(.85+.3*Math.random())+m.vx+(Math.random()-.5)*.25,.4+Math.random()*.4,N[2]*sp*(.85+.3*Math.random())+m.vz+(Math.random()-.5)*.25],.002+.0035*Math.random(),m,par/4);
   continue}
  // escorre por dentro e por fora da armadura e pinga mais abaixo
  // do furo sai um fio só, que pinga sempre do mesmo ponto; do corte, da borda toda
  const lg=w.tipo==='furo'?.012:.1,desce=(w.tipo==='furo'?.5:Math.random())*Math.min(.45,P_[1]-.15);lancaGota([P_[0]+(Math.random()-.5)*lg,P_[1]-desce,P_[2]+(Math.random()-.5)*lg],[m.vx*.9,0,m.vz*.9],.0035+.0015*Math.random(),m,par)}
 // pingos separados, um grupinho a cada passada; menos pressão, mais longe um do outro. O que passa disso fica na roupa
 if(anda){m.pasD=(m.pasD||0)+hyp(m.vx,m.vz)*t;if(m.pasD>(m.pasL||.6)&&m.pasAc>8e-5){
   const w=m.feridas.reduce((a,b)=>b.ext>a.ext?b:a),P_=toW(m,M4.p(M[w.b],w.pl)),k=1+(Math.random()*2.4|0),l=Math.min(m.pasAc,.002)/k;
   for(let i=0;i<k;i++)lancaGota([P_[0]+(Math.random()-.5)*.1,Math.max(.1,P_[1]+hb-Math.random()*.4),P_[2]+(Math.random()-.5)*.1],[m.vx*.9,0,m.vz*.9],.0035+.0018*Math.random(),m,l);
   m.pasT=(m.pasT||0)+m.pasD;m.pasD=m.pasAc=0;m.pasL=(.45+.35*Math.random())*(1+m.pasT/5)/pressaoSangue(m)}}
 // pulmão perfurado: sangue pela boca
 if(m.feridas.some(w=>w.reg==='tronco'&&w.int>.0015)&&Math.random()<t*.8&&m.reservaBoca>=6e-5){m.reservaBoca-=6e-5;const h=toW(m,M4.p(M[3],[0,.08,.12]));lancaGota([h[0],h[1]+hb,h[2]],[m.vx+(Math.random()-.5)*.2,.2,m.vz+(Math.random()-.5)*.2],.004,m,6e-5)}}
function drenaSangue(){const q=SGQ;SGQ=[];return q}
// ---- gotas no ar ----
// Gota = lugar, velocidade, diâmetro (m), de quem saiu e volume que ela representa (L). Cai com gravidade e arrasto do ar
// (velocidade terminal pelo diâmetro: 1 mm ~4 m/s, 5 mm ~9 m/s) e para no primeiro corpo ou no chão.
let GOTAS=[];
function lancaGota(p,v,d,dono,litros){if(litros>0&&GOTAS.length<3000)GOTAS.push({x:p[0],y:p[1],z:p[2],vx:v[0],vy:v[1],vz:v[2],d,dono,l:litros||0})}
// respingo do golpe: leque estreito no rumo da ponta da arma; estocada devolve parte para trás, quando a lâmina sai
function respinga(o,c,tipo,ext,art){const m=agressor;let v=m&&m._vPonta,L=v?len(v):0;
 if(L<1.5){const h=o.ultHit,l=hyp(h.dx,h.dz)||1;v=h.dx||h.dz?[h.dx/l,.1,h.dz/l]:[Math.random()-.5,.2,Math.random()-.5];L=len(v)}
 const u=sc(v,1/L);
 if(tipo!=='corte'){ // estocada: quase nada espirra; umas gotas grossas voltam pela lâmina quando ela sai. O resto pinga do furo
  const n=2+(Math.random()*3|0)+(art?6:0);for(let i=0;i<n;i++){const a=-(.35+.7*Math.random())*(art?2.2:1),d=.002+.0028*Math.random();
   lancaGota(c.p,[u[0]*a+(Math.random()-.5)*.25,.1+Math.random()*.4,u[2]*a+(Math.random()-.5)*.25],d,o,retiraLitros(o,d*d*d*523))}return}
 // corte: leque aberto no plano em que a lâmina varre, fino para fora dele
 const s=m&&m.seg,fio=s?sub(s[1],s[0]):[0,1,0];let e=crs(crs(u,fio),u);e=len(e)>1e-3?nrm(e):[0,1,0];
 const V=Math.min(5.5,1.4+Math.min(L,14)*.28)*(art?1.25:1),n=Math.min(26,8+ext*8000|0)+(art?8:0);
 for(let i=0;i<n;i++){const volta=Math.random()<.1?-.5:1,q=Math.random(),ab=(Math.random()+Math.random()-1)*.75,d=q<.75?.0006+.0014*q:.0025+.0025*Math.random(),a=V*(.35+.8*Math.random())*volta,b=V*.09,w=a*ab;
  lancaGota(c.p,[u[0]*a+e[0]*w+(Math.random()-.5)*b,u[1]*a*.6+e[1]*w+.5+(Math.random()-.3)*b,u[2]*a+e[2]*w+(Math.random()-.5)*b],d,o,retiraLitros(o,d*d*d*523))}}
function passoGotas(dt){if(!(dt>0))return;
 // o pano puxa por capilaridade: a mancha avança depressa no começo e segue crescendo alguns segundos depois. No chão, pega terra
 for(const m of men)if(m.marcas){for(const k of m.marcas)if(k.Rf>k.R)k.R+=(k.Rf-k.R)*Math.min(1,dt/3.5);
  if(m.down&&m.fall>=1){const v=hyp(m.x-(m._tx??m.x),m.z-(m._tz??m.z));m.terra=Math.min(1,(m.terra||0)+dt*.006+v*.35)}m._tx=m.x;m._tz=m.z}
 // arma suja: a ponta rápida solta gotas na tangente do arco e vai se limpando
 for(const m of men){const s=m.down||m.fis?null:m.seg;if(!s){m._ponta=null;m._vPonta=null;continue}
  const b=s[1],a=m._ponta;m._ponta=b.slice();if(!a){m._vPonta=null;continue}const v=sc(sub(b,a),1/dt),L=len(v);m._vPonta=L<30?v:null;
  if(L>6&&L<30&&m.reservaArma>0&&m.armaSg>.5&&Math.random()<m.armaSg*.07*dt*30){const k=1+(Math.random()*2|0);
   for(let i=0;i<k;i++){const r=Math.random()*.35,d=.0012+.0022*Math.random(),l=Math.min(m.reservaArma,d*d*d*523);m.reservaArma-=l;lancaGota(add(b,sc(sub(s[0],b),r)),sc(v,(1-r)*(.75+.2*Math.random())),d,m,l)}m.armaSg=Math.max(0,m.armaSg-.03*k)}}
 let j=0;const A=[0,0,0],B=[0,0,0];
 for(const g of GOTAS){const vt=9.5*(1-Math.exp(-g.d*520)),sp=Math.sqrt(g.vx*g.vx+g.vy*g.vy+g.vz*g.vz),f=1/(1+9.8*sp/(vt*vt)*dt);
  g.vx*=f;g.vz*=f;g.vy=(g.vy-9.8*dt)*f;A[0]=g.x;A[1]=g.y;A[2]=g.z;g.x+=g.vx*dt;g.y+=g.vy*dt;g.z+=g.vz*dt;B[0]=g.x;B[1]=g.y;B[2]=g.z;
  let t=2,quem=null,osso=0;
  if(g.dono)for(const o of g.dono.nb){const dx=o.x-g.x,dz=o.z-g.z,q=dx*dx+dz*dz;if(q>(o.down?1.4:.32)||!o.down&&g.y>2.1)continue;const h=o.down?0:o.hPe||0;
   A[1]-=h;B[1]-=h;const cf=o._cf;if(o._cb&&!o.fisM)o._cf=frameN;   // as caixas do último passo bastam: não refaz a pose por causa de uma gota
   const u=segCorpo(o,A,B,.004,true);o._cf=cf;if(u>=0&&u<t){t=u;quem=o;osso=ossoHit}A[1]+=h;B[1]+=h}
  if(quem){const h=quem.down?0:quem.hPe||0;molhaCorpo(quem,osso,[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t-h,A[2]+(B[2]-A[2])*t],g);continue}
  if(g.y<=0){const k=A[1]>g.y?Math.max(0,Math.min(1,A[1]/(A[1]-g.y))):0,vh=hyp(g.vx,g.vz),va=Math.max(.3,-g.vy);
   // forma pelo ângulo de impacto: largura ÷ comprimento = seno do ângulo; o diâmetro da marca é ~4× o da gota
   SGQ.push(['c',A[0]+(g.x-A[0])*k,A[2]+(g.z-A[2])*k,g.d*2*(.85+.3*Math.random()),Math.min(5,Math.sqrt(vh*vh+va*va)/va),Math.atan2(g.vx,g.vz),g.l]);continue}
  GOTAS[j++]=g}
 GOTAS.length=j}
// gota que bateu em alguém: respingo no lugar exato, no corpo em repouso; respingos vizinhos se juntam
function molhaCorpo(o,b,p,g){const k=caixasDe(o).find(q=>q.b===b),R=restC()[b];if(!k||!R)return;const q=M4.p(R,M4.p(k.I,toB(o,p))),gr=GRUPO[b]||0,K=o.pingos||(o.pingos=[]),r0=.012+g.d*4;
 let w=null,e=.07;for(const n of K){const d=len(sub(n.p,q));if(n.gr===gr&&d<e){e=d;w=n}}
 if(w){w.r=Math.min(.14,Math.sqrt(w.r*w.r+r0*r0*.6)+e*.15);return}
 if(K.length<8){K.push({p:q,gr,r:r0});return}
 const i=REG_I[REG[b]];if(i!=null){const mc=o.mancha||(o.mancha=[0,0,0,0,0,0]);mc[i]=Math.min(.6,mc[i]+.02)}}
// lugar, diâmetro e velocidade de cada gota para o desenho (7 números)
function retratoGotas(){const d=new Float32Array(GOTAS.length*7);let o=0;for(const g of GOTAS){d[o]=g.x;d[o+1]=g.y;d[o+2]=g.z;d[o+3]=g.vx;d[o+4]=g.vy;d[o+5]=g.vz;d[o+6]=g.d;o+=7}return d}

// ---- marca visível de cada ferida ----
// Fica no corpo mesmo depois que a ferida coagula. Lugar e rumos no corpo em repouso (REST), o mesmo espaço em que o pixel é pintado.
// vol: litros que saíram ali · R: raio encharcado · r: até dois escorridos (em pé e depois de cair), cada um com rumo e comprimento.
let agressor=null,REST_C=null;
const restC=()=>REST_C||(REST_C=bake(pose({ls:.08,rs:-.08})).M);
function restDir(b,v){const R=restC()[b];return[R[0]*v[0]+R[4]*v[1]+R[8]*v[2],R[1]*v[0]+R[5]*v[1]+R[9]*v[2],R[2]*v[0]+R[6]*v[1]+R[10]*v[2]]}
// superfície do corpo por osso: raio x, raio z, centro z, y mínimo e máximo
const SUP={1:[.16,.105,0,-.12,.08],2:[.15,.105,0,0,.2],13:[.18,.12,.008,0,.26],14:[.054,.052,.004,0,.08],3:[.084,.098,.012,.02,.2],15:[.1,.07,0,-.02,.02],16:[.1,.07,0,-.02,.02],
 4:[.055,.057,0,-.27,.02],6:[.055,.057,0,-.27,.02],5:[.042,.044,0,-.23,0],7:[.042,.044,0,-.23,0],8:[.08,.083,0,-.4,0],10:[.08,.083,0,-.4,0],9:[.045,.05,-.004,-.4,0],11:[.045,.05,-.004,-.4,0],17:[.045,.045,-.03,-.04,0],18:[.045,.045,-.03,-.04,0]};
const GRUPO={4:1,5:1,6:2,7:2,8:3,9:3,17:3,10:4,11:4,18:4};
function marcaFerida(o,w,c,d){const S=SUP[w.b]||SUP[13],real=c&&c.b!=null&&c.b>=0;
 // o ponto de contato vai para a pele; sem contato medido (flecha), um lugar qualquer do osso
 let ang=Math.atan2(w.pl[0],w.pl[2]-S[2]),y=w.pl[1];if(!real||!isFinite(ang+y)){ang=(Math.random()-.5)*2.4;y=S[3]+Math.random()*(S[4]-S[3])}
 y=Math.max(S[3],Math.min(S[4],y));const p=[Math.sin(ang)*S[0],y,Math.cos(ang)*S[1]+S[2]],nf=restDir(w.b,[Math.sin(ang),0,Math.cos(ang)]),P=M4.p(restC()[w.b],p);
 // corte no rumo em que a lâmina andava, deitado na pele
 const m=agressor;let v=null;
 if(m&&m.sa&&m.sa.vb&&len(m.sa.vb)>.5){const z=toW(m,[0,0,0]);v=sub(toW(m,m.sa.vb),z);const z2=toB(o,[0,0,0]);v=sub(toB(o,v),z2);
  const B=(o.poseFisica&&o.poseFisica.r.M||restC())[w.b];v=restDir(w.b,[B[0]*v[0]+B[1]*v[1]+B[2]*v[2],B[4]*v[0]+B[5]*v[1]+B[6]*v[2],B[8]*v[0]+B[9]*v[1]+B[10]*v[2]])}
 const tang=u=>{const t=sub(u,sc(nf,dot(u,nf)));return len(t)>.15*len(u)?nrm(t):null};
 const a=Math.random()*Math.PI;v=v&&tang(v)||tang([Math.cos(a)*nf[2],Math.sin(a),-Math.cos(a)*nf[0]])||[0,1,0];
 const K=o.marcas||(o.marcas=[]),h=w.tipo==='corte'?Math.min(.11,.025+.06*Math.min(1.4,d))*(GRUPO[w.b]||w.b===3||w.b===14?.6:1):0;
 if(K.length>=6){let q=K[0],m0=9;for(const k of K){const e=len(sub(k.p,P));if(e<m0){m0=e;q=k}}w.mk=q;return}   // já há seis: esta engrossa a mais próxima
 w.mk={b:w.b,p:P,ang:Math.atan2(nf[0],nf[2]),v,h,tipo:w.tipo==='corte'?1:2,gr:GRUPO[w.b]||0,vol:0,R:.004,t:simT,g:[0,-1,0],r:[]};K.push(w.mk)}
function molhaMarca(k,litros){if(!k||!(litros>0))return;k.vol+=litros;k.t=simT;
 k.Rf=Math.min(.19,.006+Math.sqrt(k.vol*.55/(.9*Math.PI)));   // lã e linho seguram perto de 0,9 L/m²; o resto escorre
 escorreMarca(k,litros)}
function escorreMarca(k,litros){
 let r=k.r.find(q=>dot(q.d,k.g)>.75);if(!r){if(k.r.length<2)k.r.push(r={d:k.g.slice(),L:0});else r=k.r[1]}
 const dL=litros*6.3,f=dL/(r.L+dL+1e-6);r.d=nrm(add(sc(r.d,1-f),sc(k.g,f)));r.L=Math.min(k.gr===0?.95:.7,r.L+dL)}
// linhas da textura de feridas para o quadro (a linha 0 fica vazia)
const FER={n:1,d:new Float32Array(64*SGL*4)};
function linhaFeridas(m){const K=m.marcas;const G=m.pingos;if(!(K&&K.length)&&!(G&&G.length))return 0;const L=SGL*4;
 if((FER.n+1)*L>FER.d.length){const d=new Float32Array(FER.d.length*2);d.set(FER.d);FER.d=d}
 let o=FER.n*L;FER.d.fill(0,o,o+L);
 if(G)G.forEach((g,i)=>FER.d.set([g.p[0],g.p[1],g.p[2],g.gr+1+g.r],o+(24+i)*4));
 if(K)for(const k of K){const a=k.r[0],b=k.r[1],q=a?sc(a.d,a.L):[0,0,0],s=b?sc(b.d,b.L):[0,0,0];
  FER.d.set([k.p[0],k.p[1],k.p[2],k.tipo+4*k.gr+32*Math.round(k.h/.005),q[0],q[1],q[2],k.R,s[0],s[1],s[2],Math.exp(-(simT-k.t)/60)*.98+Math.round((m.terra||0)*8),k.v[0],k.v[1],k.v[2],k.ang],o);o+=16}
 return FER.n++}
// bits do desenho: mancha de sangue por região (3 bits cada), palidez (2 bits) e sangue na arma
function bitsSangue(m){const c=m.mancha;let v=0;if(c)for(let i=0;i<6;i++)v+=Math.min(7,Math.round(c[i]*7))*Math.pow(8,i);
 const pal=m.sangue<.6?3:m.sangue<.7?2:m.sangue<.82?1:0;return 16*v+4194304*pal}

// ================= soldado controlado pelo jogador (inspirado no controle de Half Sword) =================
// O mouse não dispara golpes prontos: ele dá o lugar onde as mãos e a arma querem estar. Quem leva a arma até lá é a
// mesma física dos outros (torque e força limitados pelo braço, fôlego, medo e ferida; colisão com tudo no caminho).
// Mexer o mouse rápido = golpe rápido; a energia na hora do contato decide o ferimento, como para qualquer um.
// m.J (vem da página): cx, cy ∈ [-1,1] (cursor virtual: direita/cima), est (ponta à frente), mart (bate com o martelo),
// mx, mz (teclas: direita, frente), corre, yaw (rumo desejado do corpo).
// estocada: J.ext ∈ [-.12,.45] diz quanto a ponta vai à frente (no modo estocada o mouse empurra e puxa)
function jogExt(J){return Math.max(0,Math.min(1,((J.ext??.45)+.12)/.57))}
// rumo: o corpo segue a câmera; travado no alvo (Z), encara o inimigo
function jogRumo(m){const J=m.J,o=m.tgt;if(J.trava&&o&&!o.down&&hyp(o.x-m.x,o.z-m.z)<5)return Math.atan2(o.x-m.x,o.z-m.z);return J.yaw}
function jogDir(az,el){const c=Math.cos(el);return[Math.sin(az)*c,Math.sin(el),Math.cos(az)*c]}
function decideJog(m,dt){m.flee=false;m.congela=0;m.solto=true;m.plan=null;if(m.st!=='guarda')m.st='guarda';
 m.foe=m.tgt=acharAlvo(m);m.obj='controlado por você';
 const pede=m.J.arma,tem=m.sa?m.sa.tipo:'acha';
 // 1 2 3 4: acha, espada, adaga, malho (guarda a que tem e saca a outra; a acha volta às mãos)
 if(pede&&pede!==tem){if(m.esc&&(pede==='acha'||pede==='malho'))largaEscudo(m);if(pede==='lanca'){m.esc=1;armaLanca(m)}else if(pede==='acha'){if(m.sa)guardar(m);m.equipamento='acha';m.larga=false;m.trans={from:poseDe(m),t:0,dur:.5}}else{if(m.sa)guardar(m);m.equipamento=pede;sacar(m,pede)}}
 else if(m.equipamento&&m.equipamento!=='acha'&&!m.sa&&!m.larga)sacar(m,m.equipamento);
 if(m.larga&&!m.sa)sacar(m,'espada')}
// Pegada do jogador (Half Sword: meia-espada = mão de trás na lâmina; perde alcance, ganha controle e força na ponta):
// J.curta → acha na meia-haste (mãos correm para o meio), espada na meia-espada, malho curto, adaga com a mão no pomo.
// Agarrar (J.agarraN muda a cada toque em G): a mão esquerda pega a gola ou a arma de quem estiver ao alcance.
// Só com a mão esquerda livre: a espada e o malho passam a uma mão; com a acha (duas mãos sempre) não dá.
function jogPegada(m){const J=m.J,sa=m.sa;
 if(m.pega&&(!sa||sa.tipo==='acha'))m.pega=null;
 if(!sa||!sa.v||sa.st==='saca')return;const ag=!!m.pega;
 const quer=sa.tipo==='adaga'?(J.curta?'meia':'baixo'):sa.tipo==='lanca'?(J.curta?'curta':'uma'):m.esc?'uma':ag?'uma':J.curta?(sa.tipo==='malho'?'curta':'meia'):duasMaos(m)?'duas':'uma';
 if(sa.peg!==quer){sa.peg=quer;if(sa.tipo!=='adaga'&&quer==='duas')sa.guarda=WEAP[sa.tipo].G2[0]}}
const OMBRO_E=[.18,1.4,.05],ALC_MAO=.68;
function pontoSeg(a,b,p){const ab=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(p,a),ab)/(dot(ab,ab)||1)));return add(a,sc(ab,t))}
function jogAgarra(m,dt){const J=m.J,n=J.agarraN|0;
 if(n!==(m.jogAgN|0)){m.jogAgN=n;
  if(m.pega){m.pega=null}
  else if(m.sa&&m.sa.tipo!=='acha'&&m.sa.sacada){const sh=toW(m,OMBRO_E);let best=null,bd=ALC_MAO+.25;
   for(const o of men){if(o===m||o.down)continue;if(hyp(o.x-m.x,o.z-m.z)>1.6)continue;
    // gola: atrás do pescoço, à altura do ombro de quem é agarrado
    const gp=[o.x,1.38,o.z],dg=len(sub(gp,sh));if(dg<bd){bd=dg;best={o,tipo:'gola'}}
    // arma: o ponto da haste/lâmina dele mais perto da mão
    if(o.seg){const q=pontoSeg(o.seg[0],o.seg[1],sh),da=len(sub(q,sh));if(da<bd-.05){bd=da;best={o,tipo:'arma'}}}}
   if(best){m.pega=best;stats.agarra=(stats.agarra||0)+1;evento([best.o.x,1.6,best.o.z],best.tipo==='gola'?'agarrou pela gola':'agarrou a arma dele','#fc8')}
   else evento([m.x,1.8,m.z],'nada ao alcance da mão','#aaa')}}
 const g=m.pega;if(!g)return;const o=g.o;
 if(o.down&&g.tipo==='arma'||o.chao==='morto'){m.pega=null;return}
 const sh=toW(m,OMBRO_E);let q=g.tipo==='gola'?[o.x-Math.sin(o.yaw)*.12,1.38,o.z-Math.cos(o.yaw)*.12]:o.seg?pontoSeg(o.seg[0],o.seg[1],sh):null;
 if(!q){m.pega=null;return}
 let d=sub(q,sh),l=len(d);
 // o braço tem comprimento: longe demais, o outro escapa (ou arrasta junto, se o puxão for pequeno)
 if(l>ALC_MAO+.25){m.pega=null;evento([o.x,1.6,o.z],'escapou da mão','#aaa');return}
 if(l>ALC_MAO){const ex=(l-ALC_MAO),ux=d[0]/l,uz=d[2]/l,ma=cargaCorporal(m).total||1,mo=cargaCorporal(o).total||1,k=ex*12*dt;
  // puxão: os dois corpos se aproximam conforme a massa; quem é puxado perde o equilíbrio pelo tranco
  const dvo=k*ma/(ma+mo)*20;o.vx-=ux*dvo;o.vz-=uz*dvo;m.vx+=ux*k*mo/(ma+mo)*20;m.vz+=uz*k*mo/(ma+mo)*20;
  o.equil-=dvo*(g.tipo==='gola'?.35:.12)}
 if(g.tipo==='arma'){   // arma presa: o embalo dele morre na minha mão; força contra força para soltar
  if(o.sa){o.sa.w=(o.sa.w||0)*.3;if(o.sa.vg)o.sa.vg=sc(o.sa.vg,.3)}else{o.waz*=.3;o.wel*=.3;o.vext*=.3}
  const fo=(o.fBraco||1)*(.4+.6*o.stam),fm=(m.fBraco||1)*(.4+.6*m.stam)*.55;   // uma mão contra as duas dele
  if(Math.random()<dt*1.6*fo/(fo+fm)){m.pega=null;evento([o.x,1.6,o.z],'arrancou a arma da sua mão','#aaa');return}}
 else if(Math.random()<dt*.35*(.4+.6*o.stam)){m.pega=null;evento([o.x,1.6,o.z],'soltou-se da gola','#aaa');return}
 m.stam=Math.max(0,m.stam-dt*.03/P.folego);
 g.mao=toB(m,l>ALC_MAO?add(sh,sc(d,ALC_MAO/l)):q)}
function vontadeJog(m){const J=m.J;m.obj='controlado por você';let mx=J.mx||0,mz=J.mz||0;const l=hyp(mx,mz);if(l<.01)return[0,0];mx/=l;mz/=l;
 const c=Math.cos(m.yaw),s=Math.sin(m.yaw),p0=-mx,v=(J.corre?2.6:1.3)*(mz<0?.7:1);   // de costas anda mais devagar
 return[(c*p0+s*mz)*v,(-s*p0+c*mz)*v]}
function alvoJog(m){const J=m.J;
 // defesa (botão direito): põe a haste entre si e a arma de quem ameaça; sem ameaça, haste alta e atravessada à frente
 if(J.def){const a=ameaca(m);if(a){const h=toB(m,pontoW(a,a.az,a.el,a.ext,1.4)),bx=h[0]-PIV[0],bz=h[2]-PIV[2];
   m.tAz=Math.max(-1.3,Math.min(1.3,Math.atan2(bx,bz)));m.tEl=Math.max(.2,Math.min(1.6,Math.atan2(h[1]-PIV[1],hyp(bx,bz))+.2));m.apara=a}
  else{m.tAz=-J.cx*.9;m.tEl=1.05+J.cy*.45;m.apara=null}m.tExt=-.15;m.tMao=J.curta?.55:0;m.tPgap=J.curta?PEGA.meia[0]:PEGA.guarda[0];m.tTroca=J.troca?1:0;m.tFace=0;return}m.tAz=-J.cx*1.3;m.tEl=.5+J.cy*(J.cy>0?1.1:1.0);m.tExt=J.est?Math.max(-.12,Math.min(.45,J.ext??.45)):-.12;m.tMao=J.curta?.55:0;m.tPgap=J.curta?PEGA.meia[0]:J.est?PEGA.estocada[0]:PEGA.guarda[0];m.tTroca=J.troca?1:0;m.tFace=J.mart?Math.PI:0;m.face=J.mart?'martelo':'lamina';m.apara=null}
function jogPlano(m){return{tipo:m.J.est?'furo':m.J.mart?'impacto':'corte',nome:'seu golpe'}}
// fôlego: arma acelerando com força custa (o golpe dos outros custa ~0,07 por golpe); o acerto só rearma depois de a
// arma sair do contato e parar de embalar por 0,3 s (senão a lâmina encostada contaria vários golpes)
function jogFolego(m,vel,dt,forca){if(forca)m.stam=Math.max(0,m.stam-dt*.08/P.folego);
 if(m.hitThis||m.sa&&m.sa.acertou){if(vel<1.2)m.jogRearma=(m.jogRearma||0)+dt;else m.jogRearma=0;if(m.jogRearma>.3){m.hitThis=false;if(m.sa)m.sa.acertou=false;m.jogRearma=0}}}
function jogMao(m,sa,dt){const J=m.J,cx=J.cx,cy=J.cy,est=!!J.est||sa.tipo==='lanca';let h,v;
 // defesa: a lâmina atravessada na frente do corpo, na altura e no lado para onde o mouse aponta (ou contra quem ameaça)
 if(J.def){const a=ameaca(m);let qx=cx,qy=cy;if(a){const hh=toB(m,pontoW(a,a.az,a.el,a.ext,1.4));qx=Math.max(-1,Math.min(1,-hh[0]/.5));qy=Math.max(-1,Math.min(1,(hh[1]-1.3)/.4))}
  h=sa.tipo==='adaga'?[-.12-qx*.2,1.25+qy*.25,.3]:[-qx*.18,1.3+qy*.25,.34];v=nrm([qx>0?-.8:.8,.55+qy*.3,.25]);sa.tg='corte';
  jogFolego(m,Math.max(sa.w||0,len(sa.vg)*2),dt,false);return{h,v,tw:h[0]*1.2,cheio:false}}
 if(sa.tipo==='adaga'){h=[-.18-cx*.26,1.2+cy*.3,.32+(est?.3*jogExt(J):0)];v=jogDir(-cx*.9,est?cy*.5:cy*1.1-.3);sa.tg='furo'}
 else{h=[-cx*.3,1.2+cy*.3,.32-Math.max(0,cy)*.18+Math.max(0,-cy)*.12+(est?.3*jogExt(J):0)];v=est?jogDir(-cx*.45,cy*.4):jogDir(-cx*.8,.55+cy*1.3);sa.tg=est?'furo':sa.tipo==='malho'?'impacto':'corte'}
 const ang=Math.acos(Math.max(-1,Math.min(1,dot(sa.v,v))));jogFolego(m,Math.max(sa.w||0,len(sa.vg)*2),dt,ang>.25||len(sub(h,sa.g))>.15);
 return{h,v,tw:h[0]*1.5,cheio:ang>.25}}

// ================= espada, malho e adaga: a arma é um corpo rígido na mão =================
// A mão é puxada por força limitada; a arma gira com velocidade angular própria (vetor), então tem embalo: passa do alvo,
// custa a frear e muda de direção em curva. Nada atravessa nada, em três partes:
//  1) o caminho de cada subpasso é varrido em pedaços de ≤ 4,5 cm contra corpos (de pé e caídos), armas e chão;
//  2) no contato há choque: a arma perde a velocidade contra o corpo, o resto escorrega; o atingido leva o empurrão;
//  3) se os corpos andaram para cima de uma arma parada, ela é afastada antes de se mover (desencosta).
let subK=0,nSub=4,golpeN=0;
const R_BRACO=.562;
function trechoArma(sa,g,v){if(sa.tipo==='adaga'){const T=sa.tec&&TEC_A[sa.tec];return[add(g,sc(v,T&&T.cabo&&sa.st==='golpe'?-.11:.03)),add(g,sc(v,ADG.L))]}
 const W=WEAP[sa.tipo],d=sa.inv?sc(v,-1):v,og=sub(g,sc(d,apoioDireito(sa)));return[add(og,sc(d,sa.tipo==='lanca'?0:sa.inv?-.2:.08)),add(og,sc(d,W.D.L))]}
// desv: quanto o desenho deslocou a arma para ela ficar na mão (braço curto); a colisão usa a arma onde ela é vista
function noMundo(m,sa,g,v){let[a,b]=trechoArma(sa,g,v);const d=m._desv;if(d){a=add(a,d);b=add(b,d)}return[toW(m,a),toW(m,b)]}
// corpo por perto que o segmento pode tocar (teste barato antes das caixas)
function pertoSeg(o,A,B){if(o.down&&o.fall>.5){const h=(o.hBase||0)+.75;if(A[1]>h&&B[1]>h)return false;return segDist6(A[0],0,A[2],B[0],0,B[2],o.x,0,o.z,o.x,0,o.z)<1.9}
 return segEixo(A,B,o)<(o.esc?.95:.75)}
function toca(m,A,B,so){if(!so){if(B[1]<.015||A[1]<.015)return{chao:true};if(dentroCorpo(m,B,-.02,false))return{proprio:true}}
 const x0=Math.min(A[0],B[0]),x1=Math.max(A[0],B[0]),z0=Math.min(A[2],B[2]),z1=Math.max(A[2],B[2]),y0=Math.min(A[1],B[1])-.04,y1=Math.max(A[1],B[1])+.04;
 for(const o of m.nbw){if(so==='amigo'&&(o.team!==m.team||o.down))continue;const R=o.down&&o.fall>.5?1.9:o.esc?.95:.76;
  if(o.x>x0-R&&o.x<x1+R&&o.z>z0-R&&o.z<z1+R&&pertoSeg(o,A,B)){const t=segCorpo(o,A,B,.012,true);if(t>=0)return{o,t,b:ossoHit,p:add(A,sc(sub(B,A),t)),caido:o.down&&o.fall>.5}}
  if(!so&&o.seg&&!o.down){const C=o.seg[0],D=o.seg[1];   // caixas envolventes antes da conta de distância
   if((C[0]<D[0]?D[0]:C[0])<x0-.04||(C[0]<D[0]?C[0]:D[0])>x1+.04||(C[2]<D[2]?D[2]:C[2])<z0-.04||(C[2]<D[2]?C[2]:D[2])>z1+.04||(C[1]<D[1]?D[1]:C[1])<y0||(C[1]<D[1]?C[1]:D[1])>y1)continue;
   if(segDist(A,B,C,D)<.032)return{arma:o,p:null}}}
 return null}
// ponto mais próximo entre dois segmentos (para arma contra arma)
function maisPerto(A,B,C,D){let bs=0,bt=0,bd=1e9;for(let i=0;i<=8;i++){const p=add(A,sc(sub(B,A),i/8)),q=pontoSeg(C,D,p),d=len(sub(p,q));if(d<bd){bd=d;bs=i/8;bt=q}}
 const q=bt,p=pontoSeg(A,B,q);return[p,pontoSeg(C,D,p)]}
// por onde sair: a face da caixa mais rasa, de preferência a do lado de onde a arma veio (ref); fundo = quanto entrou
function saidaCorpo(o,A,B,ref,f=.012){const c=Math.cos(o.yaw),s=Math.sin(o.yaw),lo=p=>{const x=p[0]-o.x,z=p[2]-o.z;return[c*x-s*z,p[1],s*x+c*z]},a=lo(A),b=lo(B),r=ref?lo(ref):null;let best=null;
 for(const k of caixasDe(o)){const I=k.I,La=M4.p(I,a),Lb=M4.p(I,b);let t0=0,t1=1,ok=true;
  for(let i=0;i<3&&ok;i++){const l=k.c[i]-k.h[i]-f,h=k.c[i]+k.h[i]+f,d=Lb[i]-La[i];if(Math.abs(d)<1e-9){if(La[i]<l||La[i]>h)ok=false}else{let u=(l-La[i])/d,v=(h-La[i])/d;if(u>v){const w=u;u=v;v=w}if(u>t0)t0=u;if(v<t1)t1=v;if(t0>t1)ok=false}}
  if(!ok)continue;const Lr=r?M4.p(I,r):null;let mn=1e9,ei=0,es=1,et=0,fu=0;
  for(let i=0;i<3;i++){const p0=La[i]+(Lb[i]-La[i])*t0,p1=La[i]+(Lb[i]-La[i])*t1;
   for(const sg of[1,-1]){const e0=sg>0?k.c[i]+k.h[i]+f-p0:p0-(k.c[i]-k.h[i]-f),e1=sg>0?k.c[i]+k.h[i]+f-p1:p1-(k.c[i]-k.h[i]-f),d=Math.max(e0,e1);
    const custo=d*(Lr&&sg*(Lr[i]-k.c[i])<k.h[i]*.6?2.5:1);if(custo<mn){mn=custo;fu=d;ei=i;es=sg;et=e0>e1?t0:t1}}}
  if(!best||fu>best.fundo){// normal no corpo = linha ei da rotação inversa (a base é ortonormal)
   const n=nrm([I[ei]*es,I[4+ei]*es,I[8+ei]*es]);best={fundo:fu,n:[c*n[0]+s*n[2],n[1],-s*n[0]+c*n[2]],p:add(A,sc(sub(B,A),et)),b:k.b}}}
 return best}
const paraB=(m,v)=>{const c=Math.cos(m.yaw),s=Math.sin(m.yaw);return[c*v[0]-s*v[2],v[1],s*v[0]+c*v[2]]},paraW=(m,v)=>{const c=Math.cos(m.yaw),s=Math.sin(m.yaw);return[c*v[0]+s*v[2],v[1],-s*v[0]+c*v[2]]};
// contato c no segmento (A,B): normal n (do obstáculo para a arma), ponto p e quanto entrou
function contatoArma(m,c,A,B,ref){if(c.o){const q=saidaCorpo(c.o,A,B,ref);return q||{n:nrm(sub(ref||A,c.p)),p:c.p,fundo:0,b:c.b}}
 if(c.arma){const[p,q]=maisPerto(A,B,c.arma.seg[0],c.arma.seg[1]);let d=sub(p,q),l=len(d);
  if(l<1e-4){d=sub(ref||A,q);l=len(d)||1}return{n:sc(d,1/l),p,fundo:Math.max(0,.034-l)}}
 if(c.chao){const p=A[1]<B[1]?A:B;return{n:[0,1,0],p,fundo:Math.max(0,.017-p[1])}}
 return{n:nrm(paraW(m,[B[0]>m.x?.3:-.3,.2,1])),p:B,fundo:.01}}
// a mão não passa do braço (ombros da última pose) e fica à frente do peito; com duas mãos, as duas têm de chegar
function limitaMao(m,sa,g,v){if(!m._omD)return g;
 const L=m._itor?M4.p(m._itor,g):null;if(L&&Math.abs(L[0])<.23&&L[1]<.36&&L[1]>-.25&&L[2]<.165){L[2]=.165;g=M4.p(m._tor,L)}
 for(let i=0;i<2;i++){let d=sub(g,m._omD),l=len(d);if(l>R_BRACO)g=add(m._omD,sc(d,R_BRACO/l));
  if(sa.tipo==='adaga')break;const pg=WEAP[sa.tipo].PEG[sa.peg];if(pg.L==null||sa.st==='troca')break;
  const off=sc(sa.inv?sc(v,-1):v,pg.L-pg.R),h=add(g,off);d=sub(h,m._omE);l=len(d);if(l<=R_BRACO)break;g=sub(add(m._omE,sc(d,R_BRACO/l)),off)}
 return g}
let _esfGiro=0;   // fração do torque da mão usada na última chamada
function giraArma(sa,vT,aMax,cheio,kg,dt){const om=sa.om||(sa.om=[0,0,0]);let ac=[0,0,0];
 if(vT){let ax=crs(sa.v,vT),s=len(ax);const ang=Math.atan2(s,dot(sa.v,vT));if(s<1e-5){ax=ang>1?ortho([0,1,0],sa.v,[1,0,0]):[0,0,0]}else ax=sc(ax,1/s);
  if(cheio&&ang>.2){const par=dot(om,ax),lat=sub(om,sc(ax,par));ac=add(sc(ax,aMax*1.35*Math.max(.1,1-Math.max(0,par)/38)),sc(lat,-14))}   // empurra com tudo; quanto mais rápido, menos o músculo acelera (Hill)
  else{ac=sub(sc(ax,kg*ang),sc(om,1.8*Math.sqrt(kg)));const l=len(ac);if(l>aMax)ac=sc(ac,aMax/l)}}
 _esfGiro=Math.min(1,len(ac)/aMax);
 sa.om=add(om,sc(ac,dt));sa.om=sub(sa.om,sc(sa.v,dot(sa.om,sa.v)));const w=len(sa.om);if(w>32)sa.om=sc(sa.om,32/w);sa.w=Math.min(w,32);
 return nrm(add(sa.v,sc(crs(sa.om,sa.v),dt)))}
// leva a arma de (g,v) para (g2,v2) em pedaços; para no primeiro contato. Devolve o contato (ou null)
function varre(m,sa,g2,v2){const g0=sa.g,v0=sa.v,n=Math.max(1,Math.min(12,Math.ceil((len(sub(g2,g0))+len(sub(v2,v0))*(sa.tipo==='adaga'?ADG.L:WEAP[sa.tipo].D.L))/.045)));
 for(let q=1;q<=n;q++){const u=q/n,g=q===n?g2:add(g0,sc(sub(g2,g0),u)),v=q===n?v2:nrm(add(v0,sc(sub(v2,v0),u))),[A,B]=noMundo(m,sa,g,v),c=toca(m,A,B);
  if(c){const ref=m.seg?add(m.seg[0],sc(sub(m.seg[1],m.seg[0]),c.t??.7)):null,k=contatoArma(m,c,A,B,ref);
   if(sa.preso!=null&&k.fundo<sa.preso-1e-5){sa.preso=k.fundo;sa.g=g;sa.v=v;m.seg=[A,B];continue}   // já estava encostada: só pode sair
   return Object.assign(c,k,{resto:1-(q-1)/n})}
  sa.preso=null;sa.g=g;sa.v=v;m.seg=[A,B]}
 return null}
// os corpos andaram: arma parada que ficou dentro de alguém é afastada (gira na mão e a mão cede); se nem assim, os corpos se afastam
function desencosta(m,sa){let c=null,k=null;for(let i=0;i<4;i++){const[A,B]=noMundo(m,sa,sa.g,sa.v);c=toca(m,A,B);if(!c){sa.preso=null;m.seg=[A,B];return}
  const ref=m.seg?add(m.seg[0],sc(sub(m.seg[1],m.seg[0]),c.t??.7)):null;k=contatoArma(m,c,A,B,ref);const nl=paraB(m,k.n),r=sub(toB(m,k.p),sa.g),d=k.fundo+.004,rl=len(r),al=Math.min(.5,d*rl/(rl*rl+.12)/Math.max(.3,len(crs(r,nl))/(rl||1)));
  const eixo=crs(r,nl),el=len(eixo);if(el>1e-4)sa.v=nrm(add(sa.v,crs(sc(eixo,al/el),sa.v)));
  sa.g=limitaMao(m,sa,add(sa.g,sc(nl,Math.max(.25*d,d-al*rl))),sa.v)}
 const[A,B]=noMundo(m,sa,sa.g,sa.v);c=toca(m,A,B);m.seg=[A,B];if(!c){sa.preso=null;return}
 k=contatoArma(m,c,A,B,null);sa.preso=k.fundo;sa.presoT=(sa.presoT||0)+1;
 if(c.o&&!c.caido){const d=Math.min(.012,k.fundo*.5),h=hyp(k.n[0],k.n[2]);if(h>.2){m.x+=k.n[0]/h*d;m.z+=k.n[2]/h*d;c.o.x-=k.n[0]/h*d;c.o.z-=k.n[2]/h*d}}}
// choque: impulso ao longo da normal, com a massa que a arma mostra naquele ponto (mão + giro). Devolve velocidade, impulso
function choque(m,sa,c,I,mMao){const n=paraB(m,c.n),r=sub(toB(m,c.p),sa.g),vp=add(add(sa.vg,crs(sa.om,r)),paraB(m,[m.vx||0,0,m.vz||0]));let vo=[0,0,0],inv=1/mMao+Math.pow(len(crs(r,n)),2)/I;
 const o=c.arma||c.o;let so=null,ro=null,Io=1,no=null;
 if(c.arma&&o.sa&&o.sa.om&&!o.fis){so=o.sa;no=paraB(o,c.n);ro=sub(toB(o,c.p),so.g);Io=so.tipo==='adaga'?.05:so.tipo==='lanca'?1.3:.25;vo=paraB(m,paraW(o,add(so.vg,crs(so.om,ro))));inv+=1/3+Math.pow(len(crs(ro,no)),2)/Io}
 else if(o)vo=paraB(m,[o.vx||0,0,o.vz||0]);
 if(c.o)inv+=1/14;   // cabeça, braço ou tronco cedem antes do corpo inteiro
 const rel=sub(vp,vo),vn=dot(rel,n);if(vn>=0)return{vn:0,J:0,v:len(rel)};
 const J=-(1+(c.arma?.35:c.chao?.2:.08))*vn/inv;sa.vg=add(sa.vg,sc(n,J/mMao));sa.om=add(sa.om,sc(crs(r,n),J/I));
 if(so){so.vg=sub(so.vg,sc(no,J/3));so.om=sub(so.om,sc(crs(ro,no),J/Io))}
 return{vn:-vn,J,v:len(rel)}}
// o atingido sente: empurrão no corpo, tronco e quadril giram e dobram, perde o que estava armando
function abala(o,m,c,J,E){if(o.down||!isFinite(J))return;J=Math.min(J,60);const M=75*(o.massa||1),n=sc(c.n,-1);o.vx+=n[0]*J/M;o.vz+=n[2]*J/M;m.vx-=n[0]*J/M*.4;m.vz-=n[2]*J/M*.4;
 const q=toB(o,c.p),f=paraB(o,n),alto=Math.max(0,q[1]-1);o.vt+=Math.max(-5,Math.min(5,(f[0]*q[2]-f[2]*q[0])*-J/1.6));o.vl+=Math.max(-4,Math.min(4,f[2]*alto*J/5));o.equil-=J*.009;
 const furia=o.encurr?.5:1,p=Math.min(.95,E/55)*furia*(1-.35*(o.experiencia||0));
 if(o.sa&&!o.jog&&(o.sa.st==='arma'||o.sa.st==='golpe'||o.sa.st==='apara')&&Math.random()<p){o.sa.st='volta';o.sa.t=0;o.sa.serie=0;stats.cortados=(stats.cortados||0)+1}
 o.dor=Math.min(1,(o.dor||0)+E/90);o.cool=Math.max(o.cool,Math.min(.9,E/80)*(.4+Math.random()*.6)*furia)}
// ---------- cada golpe é um: força, ritmo, amplitude, pontaria, finta, sequência ----------
function ameacaMao(m){for(const o of (m.nbi||m.nb))if(o.sa&&riscoDe(m,o))return o;return null}
function carater(m,sa,serie){   // sorteia o jeito deste golpe
 const fat=1-m.stam,fu=furiaDe(m),r=Math.random();
 // muitos golpes são médios, alguns são toques para medir o outro, alguns vão com o corpo todo
 let k=.62+.42*Math.pow(r,.8)+(m.agr-1)*.3+.22*fu-.28*m.fear-.22*fat-.22*(m.sofre||0);if(!serie&&!fu&&Math.random()<.16*(1.2-Math.min(1,m.agr*.6)))k*=.68;
 sa.k=Math.max(.42,Math.min(1.18,k));sa.rit=Math.max(.6,Math.min(1.45,m.temp*(.84+.34*Math.random())*(1-.28*fat)*(1+.18*fu+.12*m.fear)));
 sa.amp=Math.max(.35,Math.min(1.1,(serie?.55:.75)*sa.k+.25*Math.random()));const e=.075*(1.25-(m.experiencia||0))*(1+m.fear+fat+.6*fu*(1-controleDe(m)));
 sa.erro=[(Math.random()-.5)*2*e,(Math.random()-.5)*2*e,(Math.random()-.5)*e];sa.golpeId=++golpeN;sa.passoR=null}
// o arco do golpe pega um amigo? então escolhe outro golpe ou espera
function arcoLivre(m,sa,T,o,ptB){if(sa.tipo==='lanca'){// na fileira o conto bateria em quem está atrás: arma menos, até onde houver espaço
  for(const a of[1,.55,.2]){sa.ampMax=a;if(arcoLanca(m,sa,T,o,ptB,a))return true}return false}
 const pb=toB(m,toW(o,ptB)),peg=sa.peg,st=sa.st;sa.peg=T.peg;sa.st='golpe';let livre=true;const omb=[T.h[0]>0?.18:-.18,1.42,0],d1=nrm(sub(pb,omb)),alc=sa.tipo==='adaga'?.3:WEAP[sa.tipo].alc||.6,h1=limitaMao(m,sa,sub(pb,sc(d1,alc)),d1),v0=nrm(T.v);
 for(let i=1;i<=5&&livre;i++){const u=i/5,v=nrm(add(sc(v0,1-u),sc(d1,u))),h=add(sc(T.h,1-u),sc(h1,u)),[A,B]=noMundo(m,sa,h,v);if(toca(m,A,B,'amigo'))livre=false}
 sa.peg=peg;sa.st=st;return livre}
// lança: recua até onde dá (fração a da armação), aponta e vai em linha reta. Livre se nem a haste nem o conto tocam um amigo
function armaL(T,G,a){return add(sc(G.h,1-a),sc(T.h,a))}
function arcoLanca(m,sa,T,o,ptB,a){const pb=toB(m,toW(o,ptB)),W=WEAP.lanca,inv=sa.inv,R=sa.R,pg=PEG_L[T.peg];if(T.cabo)return true;const h0=armaL(T,W.G[T.g],a),d=nrm(sub(pb,h0)),h1=limitaMao(m,sa,sub(pb,sc(d,pg.alc)),d);sa.inv=false;sa.R=pg.R;let livre=true;
 for(const u of[0,.25,.5,.75,1]){const h=add(sc(h0,1-u),sc(h1,u)),v=T.tg==='furo'?nrm(sub(pb,h)):nrm(add(sc(nrm(T.v),1-u),sc(d,u))),[A,B]=noMundo(m,sa,h,v);if(toca(m,A,B,'amigo')){livre=false;break}}
 sa.inv=inv;sa.R=R;return livre}
function escolheGolpe(m,o,serie){const sa=m.sa,ad=sa.tipo==='adaga',TT=ad?TEC_A:WEAP[sa.tipo].T;let k=null;
 for(let i=0;i<4;i++){let q=ad?escolheTecA(m,o):WEAP[sa.tipo].esc(m,o);
  if(serie&&!sa.forca)for(let j=0;j<4;j++){const T=TT[q];if(T.peg===sa.peg&&(ad?len(sub(T.h,sa.g))<.55:dot(nrm(T.v),sa.v)>-.15))break;q=ad?escolheTecA(m,o):WEAP[sa.tipo].esc(m,o)}   // emenda de onde a arma está
  const T=TT[q],pt=T.alvo[Math.random()*T.alvo.length|0];if(arcoLivre(m,sa,T,o,pt)){k=q;sa.ptB=pt;break}}
 if(!k){stats.segurou=(stats.segurou||0)+1;return false}
 const T=TT[k];sa.tec=k;sa.ult=k;sa.tg=T.tg;sa.o=o;sa.acertou=false;carater(m,sa,serie);sa.ptB=add(sa.ptB,sa.erro);
 sa.finta=!serie&&!ad&&sa.peg===T.peg&&Math.random()<.1+.14*(m.experiencia||0)-.1*m.fear;
 sa.st=sa.peg!==T.peg?'troca':'arma';sa.t=0;sa.pegNova=T.peg;sa.serie=serie?(sa.serie||0)+1:0;if(serie)stats.series=(stats.series||0)+1;
 m.stam=Math.max(0,m.stam-(ad?.014:.026)*sa.k/P.folego);stats.golpes1=(stats.golpes1||0)+1;const sk=ad?'tecA':WEAP[sa.tipo].stat;(stats[sk]||(stats[sk]={}))[k]=(stats[sk][k]||0)+1;return true}
function decideMao(m,o,dist){const sa=m.sa;if(sa.st!=='guarda'||m.cool>0||!o||o.down)return;if(dist>limiteAnimacao(sa.tipo))return;
 if(m.stam<.12&&furiaDe(m)<.5){m.cool=.3+Math.random()*.5;return}   // sem fôlego: segura a guarda
 if(hesita(m))return;
 if(m.esc&&dist<(sa.tipo==='lanca'?1.25:.95)&&(sa.tipo==='lanca'||Math.random()<.35)){if(Math.random()<.7){sa.st='escudada';sa.t=0;sa.acertou=false;sa.tec=null;m.stam=Math.max(0,m.stam-.03/P.folego)}else m.cool=.15+.3*Math.random();return}   // perto demais para a ponta
 if(!escolheGolpe(m,o,false))m.cool=.12+Math.random()*.2}
function decideEspada(m,o,dist){decideMao(m,o,dist)}
function decideAdaga(m,o,dist){decideMao(m,o,dist)}
// fim do golpe: emenda outro (quem é agressivo, treinado, descansado) ou volta à guarda, com pausa que nunca é igual
function fimGolpe(m){const sa=m.sa,o=sa.o,fu=furiaDe(m),ad=sa.tipo==='adaga';
 const p=(ad?.42:.24)+.4*(m.agr-1)+.22*(m.experiencia||0)+.3*fu-.45*(1-m.stam)-.4*m.fear-.14*(sa.serie||0);
 if(o&&!o.down&&!m.jog&&m.stun<=0&&!(m.dor>.5)&&hyp(o.x-m.x,o.z-m.z)<limiteAnimacao(sa.tipo)-.05&&Math.random()<p&&escolheGolpe(m,o,true))return;
 sa.st='volta';sa.t=0;sa.pausa=(.12+.95*Math.pow(Math.random(),1.7))*(1+.9*(1-m.stam)+.7*m.fear)/(m.agr*(1+.8*fu))}
// aparo: vê o golpe vindo, reage no seu tempo e põe a lâmina no caminho; quem apara costuma responder
function veGolpe(m,sa,dt){if(m.jog||m.esc||sa.st==='golpe'||sa.st==='troca'||sa.st==='saca'||m.stun>0||m.flee)return;const a=ameacaMao(m)||ameaca(m);
 if(a&&sa.viu!==idAcao(a)){sa.viu=idAcao(a);const p=.5+.42*(m.experiencia||0)-.25*m.fear-.3*(1-m.stam)-(sa.st==='arma'?.3:0)-.3*furiaDe(m)-(sa.tipo==='adaga'?.06:0);if(Math.random()<p){sa.apDe=a;sa.apT=m.reac*.35+Math.random()*.06}}
 if(sa.apDe&&sa.apT!=null){
  if(!riscoDe(m,sa.apDe)||idAcao(sa.apDe)!==sa.viu){sa.apDe=null;sa.apT=null;return}
  sa.apT-=dt;if(sa.apT<=0){sa.apT=null;sa.st='apara';sa.t=0;stats.tentaAparar=(stats.tentaAparar||0)+1}}}
// Onde pôr a lâmina: a uns 30 cm do ponto que ele mira, na linha entre esse ponto e o ombro dele, atravessada no plano em que a arma
// dele vem (corte de cima: lâmina deitada; corte de lado: em pé; estocada: cruzada na linha). Quem segura o golpe é o contato.
function poseAparo(m,sa){const a=sa.apDe;if(!a||!a.seg||!riscoDe(m,a)||idAcao(a)!==sa.viu)return null;const q=toB(m,a.seg[1]),x=Math.max(-.4,Math.min(.4,q[0]*.6)),y=Math.max(1,Math.min(1.6,q[1]));
 const mira=a.sa&&a.sa.ptB&&pontoMira(a);if(!mira)return{h:[x*.5-.05,y-.18,.38],v:nrm([x>0?.55:-.55,.75,.3])};
 const alvo=toB(m,mira),c=Math.cos(a.yaw),s=Math.sin(a.yaw),L=nrm(sub(toB(m,[a.x-.18*c,1.42,a.z+.18*s]),alvo)),B=add(alvo,sc(L,.3)),e=sub(q,alvo),lado=sub(e,sc(L,dot(e,L)));
 let v=a.sa.tg==='furo'||len(lado)<.12?ortho([B[0]>-.05?.45:-.45,.85,.1],L,[0,1,0]):nrm(crs(L,lado));
 if(Math.abs(v[1])>.45?v[1]<0:v[0]<0)v=sc(v,-1);   // a ponta sobe; deitada, vai da direita para a esquerda, que é de onde o punho direito a segura
 const meio=sa.tipo==='adaga'?ADG.L*.55:WEAP[sa.tipo].D.L*.42;return{h:sub(B,sc(v,meio)),v}}
// guarda que cabe: no meio dos companheiros a arma vai em pé; com inimigo perto, uma guarda que não encoste em ninguém
function escolheGuarda(m,sa){const W=WEAP[sa.tipo];if(emRiste(m)&&W.G.langort){for(const k of['langort','fila2','rasa']){const G=W.G[k];if(!G)continue;const[A,B]=noMundo(m,sa,G.h,nrm(G.v));if(!toca(m,A,B,'amigo'))return k}return'porte'}let perto=false;for(const o of (m.nbi||m.nb))if(o.team!==m.team&&!o.down&&hyp(o.x-m.x,o.z-m.z)<(sa.tipo==='lanca'?4:2.7)){perto=true;break}
 if(!perto)return'porte';const a=Math.random()*W.G2.length|0;for(let i=0;i<W.G2.length;i++){const k=W.G2[(a+i)%W.G2.length],G=W.G[k],[A,B]=noMundo(m,sa,G.h,nrm(G.v));if(!toca(m,A,B,'amigo'))return k}return'porte'}
// ninguém segura a arma imóvel: respiração, peso, medo (treme) e cansaço (a ponta desce)
function vivo(m,h,v){const s=(m.idx||0)*1.7+m.temp*9,t=simT*(.8+.4*m.temp),a=.014+.012*(1-m.stam),tr=.007*m.fear+.006*(m.sofre||0);
 const g=m.ciclo,an=m.animo;
 const solto=m.sa?.st==='guarda'&&!m.pux&&!emRiste(m)&&g?
  (1-.65*(an?.alerta||0))*(1-.38*(an?.controle??.5)):0;
 const bal=solto*(g?.torax||0),apoio=solto*(g?.carga||0);
 const repouso=solto*(g?.ritmo||0)*(m.st==='marcha'?1:.18);
 const dx=a*(Math.sin(t*1.3+s)+.6*Math.sin(t*2.7+s*2)),dy=a*(Math.sin(t*1.7+s*3)+.5*Math.sin(t*3.1+s))+tr*Math.sin(simT*52+s),dz=a*Math.sin(t*1.1+s*5);
 return[add(h,[dx+.025*apoio,dy-.05*(1-m.stam)-.105*repouso+.026*solto*(g?.alto||0),dz+.076*bal-.05*repouso]),nrm(add(v,[.045*bal+dx*5+tr*3*Math.sin(simT*47+s),dy*4-.18*(1-m.stam),dz*3]))]}
// ---------- fio ----------
// sa.e = para onde o fio aponta (perpendicular à lâmina). No golpe acompanha a velocidade da lâmina; armando, já vira para o
// lado do golpe que vem; parada, olha para a frente. Espada e malho são simétricos (dois gumes, duas faces): vale o lado mais perto.
function velLamina(sa){const r=sa.tipo==='malho'?.7:.55,u=add(sc(crs(sa.om,sa.v),r),sa.vg);return sub(u,sc(sa.v,dot(u,sa.v)))}
function viraFio(m,sa,dt){let e=null;
 if(sa.st==='arma'&&sa.o){const P_=pontoMira(m);if(P_)e=sub(toB(m,P_),[0,1.42,0])}
 else{const u=velLamina(sa);if(len(u)>(sa.st==='golpe'?.6:2.5))e=u}
 if(!e)e=[0,-.5,1];
 e=sub(e,sc(sa.v,dot(e,sa.v)));let l=len(e);if(l<.05)return;e=sc(e,1/l);
 let a=sub(sa.e,sc(sa.v,dot(sa.e,sa.v)));l=len(a);a=l>1e-3?sc(a,1/l):e;if(dot(a,e)<0)e=sc(e,-1);
 sa.e=rodaPara(a,e,(sa.st==='golpe'?32:sa.st==='arma'?18:9)*dt)}   // giro do punho (rad/s)
// ---------- passo ----------
function avancaCorpo(m,sa,T,P_,dt){// o passo do golpe é um empurrão das pernas em ~0,14 s, não um salto de velocidade
 const dx=P_[0]-m.x,dz=P_[2]-m.z,d=hyp(dx,dz);
 // Reserva de passo pela parte útil da arma à frente da mão. Um alvo que
 // se aproxima pode cancelar o restante do impulso, sem puxar o atacante atrás.
 const util=T.cabo?.14:sa.tipo==='adaga'?ADG.L:sa.peg==='meia'?.55:
  sa.peg==='mord'?apoioDireito(sa)+.1:Math.abs(WEAP[sa.tipo].D.L-apoioDireito(sa));
 const falta=clampR((d-.42-util*(T.reto?.9:.75))/.36,0,1);
 if(sa.passoR==null)sa.passoR=T.passo*(.55+.55*sa.k);
 sa.passoR=Math.min(sa.passoR,T.passo*(.55+.55*sa.k)*falta);
 if(!sa.passoR||d<.001)return;
 const u=Math.min(1,sa.t/.14),a=clampR((sa.t-dt)/.14,0,1);
 const q=sa.passoR*(u*u*(3-2*u)-a*a*(3-2*a));
 m.vx+=dx/d*q;m.vz+=dz/d*q}
function passoMao(m,sa,ht,vT,o,dt){// o: F força da mão, mMao massa que ela leva, kp, aMax, kg, cheio, I
 if(ht)ht=limitaMao(m,sa,ht,vT||sa.v);
 if(ht){const kd=2*Math.sqrt(o.kp),e=sub(ht,sa.g),el=len(e),am=o.F/o.mMao;let a;
  if(o.bal&&el>.07){const n=sc(e,1/el),vn=dot(sa.vg,n);a=add(sc(n,am*Math.max(.1,1-Math.max(0,vn)/10)),sc(sub(sa.vg,sc(n,vn)),-22))}   // golpe: empurra até o fim, sem frear antes do alvo
  else{a=sub(sc(e,o.kp),sc(sa.vg,kd));const al=len(a),mx=am*(o.bal?1.6:1);if(al>mx)a=sc(a,mx/al)}sa.vg=add(sa.vg,sc(a,dt))}
 const vl=len(sa.vg);if(vl>7.5)sa.vg=sc(sa.vg,7.5/vl);const v2=giraArma(sa,vT,o.aMax,o.cheio,o.kg,dt);m.esfArma=(m.esfArma||0)+_esfGiro*forcaMao(m)*dt;
 let g2=limitaMao(m,sa,add(sa.g,sc(sa.vg,dt)),v2);
 if(!sa.sacada){sa.g=g2;sa.v=sa.d=v2;return null}
 if(subK===0||sa.preso!=null)desencosta(m,sa);
 let c=varre(m,sa,g2,v2);sa.d=sa.v;if(!c)return null;
 c.w=len(sa.om);c.vg=len(sa.vg);sa.vb=velLamina(sa);const h=choque(m,sa,c,o.I,o.mMao);c.J=h.J;c.vn=h.vn;c.vt=h.v;
 // o que sobrou do movimento escorrega pela superfície
 const r=dt*c.resto;if(r>1e-4&&!c.proprio){const n=paraB(m,c.n);varre(m,sa,limitaMao(m,sa,add(add(sa.g,sc(sa.vg,r)),sc(n,.0015)),sa.v),nrm(add(sa.v,sc(crs(sa.om,sa.v),r))));sa.d=sa.v}
 return c}
// Corpo inteiro no golpe de espada, adaga e malho, de baixo para cima: pernas (sa.jo: quanto os joelhos carregam; sa.pe: peso
// na perna de trás < 0 < perna da frente), cintura (sa.hw), costas e abdômen (sa.tpp e a diferença entre cintura e ombros) e
// ombros (sa.tw). Armando, tudo torce para trás e os joelhos dobram; no golpe as pernas estendem, a cintura abre primeiro e
// os ombros vêm atrás dela. tw/tp são o giro e a inclinação que a técnica pede.
function giraTronco(sa,tw,tp,cheio,dt){const k=(cheio?10:5.5)*(sa.rit||1),f=x=>Math.min(1,dt*x),st=sa.st,arma=st==='arma',gol=st==='golpe',a=arma?Math.min(1,sa.amp??1):gol?sa.k??1:0;
 if(sa.hw==null){sa.hw=0;sa.jo=0;sa.pe=0}
 const luta=arma||gol,passa=gol&&Math.abs(tw)<.2?Math.sign(tw||1)*.2:tw;   // estocada e golpe reto também abrem a cintura
 sa.hw+=((luta?clampR(passa*.9,-.6,.6):tw*.5)-sa.hw)*f(gol?19*(sa.rit||1):arma?9*(sa.rit||1):4.5);
 sa.tw+=((luta?passa*1.75:tw)-sa.tw)*f(k);sa.tpp+=((arma?tp-.06*a:tp)-sa.tpp)*f(k);
 sa.jo+=((arma?.09*a:gol?.015:0)-sa.jo)*f(gol?13:8);sa.pe+=((arma?-.075*a:gol?.11*a:0)-sa.pe)*f(gol?12:7)}
function corpoGolpe(m,p,sa){const hw=sa.hw||0,tw=sa.tw||0;
 p.pyaw=(p.pyaw||0)+hw;p.ty=(p.ty||0)+tw-hw;p.nk=(p.nk||0)-tw*.8;p.tp=(p.tp||0)+(sa.tpp||0);p.tr=(p.tr||0)-.14*tw;   // olhos no adversário; o tronco inclina para o lado do corte
 if(!sa.jo&&!sa.pe||!m.pes||!p.fR)return;p.py-=sa.jo;p.pz=(p.pz||0)+sa.pe;
 // o quadril girou e andou: baixa o que faltar para cada pé apoiado continuar no chão
 const c=Math.cos(p.pyaw),s=Math.sin(p.pyaw);for(const[q,g,hx]of[[p.fR,m.pes[0],-.1],[p.fL,m.pes[1],.1]]){if(g.ar)continue;const d=hyp(q[0]-(p.px||0)-c*hx,q[2]-p.pz+s*hx),need=Math.sqrt(Math.max(.05,.895*.895-d*d))-.86+(q[1]-.07);if(need<p.py)p.py=Math.max(need,-.3)}}
// Quem foge olha para onde corre. De tempos em tempos dá uma olhada rápida por cima do ombro (0,35 a 0,6 s, cabeça e um pouco do
// tronco) para ver se vem alguém: mais vezes com o perseguidor perto, nenhuma quando ninguém vem atrás. m.viraCab: ângulo (rad)
// Olhada para os lados: de tempos em tempos, entre uma ação e outra, o homem confere o que tem ao lado: um inimigo que não é o seu,
// se houver, ou um dos lados. Quem está golpeando, aparando ou vendo um golpe vir não tira os olhos. Só o que o pescoço alcança sem
// virar os pés (até 65°). Enquanto olha para o lado vê o que vem de lá e percebe menos o que vem de frente (riscoDe).
const VIRA_MAX=1.13;
function vigia(m,dt){
 const st=m.sa?m.sa.st:m.st;
 if(!(st==='guarda'||st==='marcha')||m.stun>0||m.ko>0||m.mata||m.resgata||m.ajoelha||m.senta||m.posBatalha||m.congela>0){m.olhaL=0;return 0}
 if(m.olhaL>0){m.olhaL-=dt;if(!(m.idx+frameN&3)&&(ameaca(m)||ameacaMao(m)))m.olhaL=0;return m.olhaA}
 m.olhaT-=dt;if(m.olhaT>0)return 0;
 let b=0,s=1e9,perto=9;
 for(const o of m.nbi||[]){if(o.down)continue;const d=hyp(o.x-m.x,o.z-m.z);if(o===m.tgt){perto=d;continue}
  const a=wrap(Math.atan2(o.x-m.x,o.z-m.z)-m.yaw),g=Math.abs(a);if(g<.45||g>2.3||d>6)continue;const w=d-(o.tgt===m||o.flanco?2:0);if(w<s){s=w;b=a}}
 const alerta=m.animo?.alerta||0;
 m.olhaT=(1.6+3*Math.random())*(1.25-.6*alerta)*(m.calmo?1.8:1)*(perto<m.alc+.3?1.4:1);
 m.olhaL=(b?.4:.28)+.35*Math.random();if(perto<m.alc+.3)m.olhaL*=.6;   // com o inimigo ao alcance, só um relance
 m.olhaA=b?clampR(b,-VIRA_MAX,VIRA_MAX):(Math.random()<.5?-1:1)*(.45+.6*Math.random());
 stats.olhadas=(stats.olhadas||0)+1;return m.olhaA}
function olhaTras(m,dt){let q=0;
 if(m.flee&&!m.down){m.olhaT-=dt;
  if(m.olhaT<=0){let b=null,bd=12;for(const o of men){if(o.team===m.team||o.down||o.flee)continue;const d=hyp(o.x-m.x,o.z-m.z);if(d<bd){bd=d;b=o}}
   if(b){const a=wrap(Math.atan2(b.x-m.x,b.z-m.z)-m.yaw);if(Math.abs(a)>.9){m.olhaL=.35+Math.random()*.25;m.olhaA=Math.sign(a)*Math.min(1.25,Math.abs(a)*.5+.2)*(.8+.2*Math.random())}}
   m.olhaT=m.olhaL+(b?.9+.22*bd:2.5)*(.6+Math.random()*.9)}
  if(m.olhaL>0){m.olhaL-=dt;q=m.olhaA}}
 else if(!m.down&&!m.jog)q=vigia(m,dt);
 else m.olhaL=0;
 const v=m.viraCab||0;m.viraCab=v+Math.max(-7*dt,Math.min(7*dt,(q-v)*Math.min(1,dt*14)))}
// golpe em curso, para o corpo físico continuar (duelo/ponte.js); null = em guarda
function golpeAtual(m){const sa=m.sa;if(!sa||!sa.tec||sa.st!=='arma'&&sa.st!=='golpe'||!WEAP[sa.tipo])return null;const T=WEAP[sa.tipo].T[sa.tec];return T?{tipo:sa.tipo,st:sa.st==='arma'?'prep':'golpe',t:sa.t,h:T.h,v:T.v,tg:T.tg}:null}
// saiu do corpo físico: a caixa recebe os pés, a mão e a arma onde a física deixou, e a pose passa de uma à outra (misturaOssos)
function saiDaFisica(m){const M=m.fisM;if(!M)return;m.fisSai={M,t:simT};m.saiuT=simT;if(m.down){deitaComo(m,m.fisSai);return}
 iniciaPes(m);[17,18].forEach((b,i)=>{const w=toW(m,[M[b][12],0,M[b][14]]),f=m.pes[i];f.p=[w[0],w[2]];f.de=f.para=f.p});
 const sa=m.sa;if(sa&&sa.v&&sa.sacada){const A=M[5],O=M[{espada:19,adaga:20,malho:21,lanca:23}[sa.tipo]];sa.g=[0,1,2].map(i=>A[12+i]-A[4+i]*.29);if(O){sa.v=nrm([O[4],O[5],O[6]]);if(sa.inv)sa.v=sc(sa.v,-1);sa.d=sa.v}
  sa.vg=[0,0,0];sa.om=[0,0,0];sa.st='guarda';sa.t=0}}
// saiu do corpo físico deitado: a caixa assume o rumo, a face (de bruços ou de costas) e o lugar em que a física o deixou
function deitaComo(m,S){const M=S.M,P=toW(m,[M[1][12],0,M[1][14]]),C=toW(m,[M[3][12],0,M[3][14]]),dx=C[0]-P[0],dz=C[2]-P[2],vivo=m.chao!=='morto'&&m.chao!=='ko'&&!(m.chao==='cai'&&m.depois!=='consciente');
 const antes={x:m.x,z:m.z,yaw:m.yaw};
 if(hyp(dx,dz)>.15){const costas=M[13][9]>0;m.fd=Math.atan2(dx,dz);m.yaw=costas?wrap(m.fd+Math.PI):m.fd;m.queda=costas?'costas':'frente'}
 m.roll0=0;m.giro=0;m.trans=null;m.fall=Math.max(m.fall,.97);if(m.chao==='arrasta'||m.chao==='levanta'){m.chao='consciente';m.tc=0}
 const B=bake(poseDe(m)).mdl[1],W=toW(m,[B[12],0,B[14]]);m.x+=P[0]-W[0];m.z+=P[2]-W[2];m.ox=m.x;m.oz=m.z;m.vx=m.vz=0;
 // as matrizes guardadas estavam no referencial antigo do homem: passam para o novo
 S.M=reenquadra(M,antes,m);
 S.fixo=!vivo;S.dur=.9}
// matrizes de ossos no referencial do homem em `antes` ({x,z,yaw}) → no referencial de m agora (mesmo lugar no mundo)
function reenquadra(M,antes,m){return M.map(b=>{if(!b)return b;const n=b.slice(),o=toB(m,toW(antes,[b[12],b[13],b[14]]));for(const i of[0,4,8]){const a=toW({x:0,z:0,yaw:antes.yaw},[b[i],b[i+1],b[i+2]]),c=toB({x:0,z:0,yaw:m.yaw},a);n[i]=c[0];n[i+1]=c[1];n[i+2]=c[2]}n[12]=o[0];n[13]=o[1];n[14]=o[2];return n})}
// No chão a pose vem de várias partes (queda, gemer, arrastar, levantar, mão na ferida) e ao passar de uma para outra um cotovelo ou
// joelho podia trocar de lado num só passo. Quando uma junta muda de velocidade mais do que um corpo consegue (12 cm num passo de
// 1/30 s), a pose desenhada parte de onde estava e chega à nova em 0,25 s, junta a junta.
const JUNTA_V=[3,5,7,9,11,17,18];
function semSalto(m,V){
 if(!m.down&&!(simT-m.tErgueu<1)){m.vis=null;return}
 const a=m.vis,dt=a?simT-a.t:9;if(dt<=0)return;
 const W=V=>JUNTA_V.map(b=>toW(m,[V[b][12],V[b][13],V[b][14]]));
 let w=W(V),D=null;
 if(dt<.12){const f=dt*30,dif=()=>{let s=0;D=w.map((p,i)=>{const d=sc(sub(p,a.w[i]),1/f);s=Math.max(s,len(sub(d,a.D?a.D[i]:[0,0,0])));return d});return s};
  if(dif()>.12&&!(m.fisSai&&m.fisSai.fixo)){m.fisSai={M:reenquadra(a.V,a,m),t:a.t,dur:.25};const k=dt/.25;misturaOssos(m.fisSai.M,V,k*k*(3-2*k));w=W(V);dif()}}
 m.vis={t:simT,x:m.x,z:m.z,yaw:m.yaw,V:V.slice(),w,D}}
// passagem entre duas poses junta a junta: gira cada osso sobre o osso de que ele nasce (misturar as matrizes direto encolhia
// braços e pernas no meio do caminho). A partir da pose A (física) para B (caixa), k de 0 a 1; escreve em B
const PAI_OSSO=[[1,0],[2,1],[13,2],[14,13],[3,14],[15,13],[16,13],[4,15],[5,4],[6,16],[7,6],[8,1],[9,8],[17,9],[10,1],[11,10],[18,11],[12,5],[19,5],[20,5],[21,5],[22,7],[23,5],[24,7]];
function misturaOssos(A,B,k){const R=[];for(const[b,p]of PAI_OSSO){const a=A[b],q=B[b];if(!a||!q)continue;const Ap=p?A[p]:null,Bp=p?B[p]:null,novo=giroEntre(a,q,k);
  let o;if(!p||!R[p])o=[0,1,2].map(i=>a[12+i]+(q[12+i]-a[12+i])*k);
  else{const la=M4.p(M4.inv(semEscala(Ap)),a.slice(12,15)),lb=M4.p(M4.inv(semEscala(Bp)),q.slice(12,15));o=M4.p(R[p],[0,1,2].map(i=>la[i]+(lb[i]-la[i])*k))}
  novo[12]=o[0];novo[13]=o[1];novo[14]=o[2];R[b]=semEscala(novo);B[b]=novo}}
function semEscala(M){const x=nrm([M[0],M[1],M[2]]),y=nrm([M[4],M[5],M[6]]),z=nrm([M[8],M[9],M[10]]);return M4.B(x,y,z,[M[12],M[13],M[14]])}
// giro de A para B pelo caminho mais curto, na fração k (eixo × ângulo da rotação B·Aᵀ); a escala de cada eixo vai junto
function giroEntre(A,B,k){const ea=[0,4,8].map(i=>len([A[i],A[i+1],A[i+2]])),eb=[0,4,8].map(i=>len([B[i],B[i+1],B[i+2]]));if(Math.min(...ea,...eb)<1e-5)return B.slice();
 const a=[0,4,8].map((i,j)=>sc([A[i],A[i+1],A[i+2]],1/ea[j])),b=[0,4,8].map((i,j)=>sc([B[i],B[i+1],B[i+2]],1/eb[j]));
 let w=[0,0,0],tr=0;for(let j=0;j<3;j++){w=add(w,crs(a[j],b[j]));tr+=dot(a[j],b[j])}
 const s=len(w)/2,c=(tr-1)/2,ang=Math.atan2(s,c);let n;
 if(s>=1e-5)n=sc(w,.5/s);
 else if(c>0)n=[1,0,0];
 else{
  // A meia volta anula a soma dos produtos vetoriais. O eixo comum
  // sobrevive na maior soma de colunas correspondentes das duas poses.
  const somas=a.map((v,i)=>add(v,b[i]));
  n=nrm(somas.reduce((p,q)=>dot(p,p)>=dot(q,q)?p:q));
  if(dot(n,w)<0)n=sc(n,-1);
 }
 const g=ang*k,C=Math.cos(g),S=Math.sin(g);
 const e=a.map((v,j)=>sc(add(add(sc(v,C),sc(crs(n,v),S)),sc(n,dot(n,v)*(1-C))),ea[j]+(eb[j]-ea[j])*k));return[...e[0],0,...e[1],0,...e[2],0,A[12],A[13],A[14],1]}
function forcaMao(m){return m.fBraco*forcaCansada(m)*forcaDor(m)*(.4+.6*m.stam)*(1-.35*Math.min(1,m.dor||0))}
function acerta(m,sa,c,E,T,nome){const o=c.o;
 if(c.b===24){sa.acertou=true;const J=Math.min(60,c.J||0),n=c.n;noEscudo(o,c,E);if(!o.down){o.vx-=n[0]*J/75;o.vz-=n[2]*J/75}evento(c.p,`${nome}: ${E|0} J → parou no escudo`,'#9cf');return}
 let tg=sa.tg;
 if(tg==='furo'&&m.seg&&len(sub(m.seg[sa.inv&&sa.tipo==='lanca'?0:1],c.p))>.12){tg=sa.tipo==='espada'?'corte':'impacto';E*=.35}   // encostou de lado, longe da ponta: raspa, não perfura
 sa.acertou=true;const costas=!c.caido&&Math.cos(wrap(Math.atan2(m.x-o.x,m.z-o.z)-o.yaw))<-.3;
 const res=ferir(o,m,c,tg,E,costas,c.caido?(c.b===3||c.b===14?'cabeca':'tronco'):undefined);abala(o,m,c,c.J,E);if(T&&T.efeito==='equil')o.equil-=.6;
 if(o.team===m.team)stats.amigos++;else stats.acertos++;evento(c.p,`${nome}: ${E|0} J → ${res}`,'#fd6')}
function batida(m,sa,c,dt){// arma contra arma no golpe: conta aparo e quem aparou pode responder na hora
 const o=c.arma;if(c.vn>2){stats.aparos++;if(o.sa&&o.sa.st==='apara'&&!o.jog){o.sa.apDe=null;o.sa.st='guarda';o.sa.t=0;o.cool=Math.random()<.45+.35*(o.experiencia||0)?0:.2+Math.random()*.4;stats.respostas=(stats.respostas||0)+(o.cool===0?1:0)}}}
// arma pesada na ponta (malho): o golpe é um arco num plano, da armação, passando pelo alvo e seguindo além dele
// (a cabeça não para onde o alvo estava: só o acerto, o chão ou o fim do arco a param). As mãos vão à frente da cabeça
// no mesmo plano: puxam logo para a frente e para baixo do alvo e a cabeça vem atrás, e no fim do arco ficam baixas.
function rotEixo(v,n,a){const c=Math.cos(a),s=Math.sin(a);return add(add(sc(v,c),sc(crs(n,v),s)),sc(n,dot(n,v)*(1-c)))}
function arcoPesado(sa,dir,omb,pb){
 // mãos: puxam logo para a frente e para baixo do alvo (a meio braço do ombro); a cabeça vem atrás (chicote)
 const baixo=nrm(sub(dir,[0,.55,0])),ht=add(omb,sc(nrm(add(dir,baixo)),.55));ht[1]=Math.max(.8,ht[1]);ht[2]=Math.max(-.15,ht[2]);
 const dH=nrm(sub(pb,ht));   // de onde as mãos vão estar, a cabeça tem de passar pelo alvo
 if(!sa.arc){let n=crs(sa.w0,dH);if(len(n)<.08)n=crs(sa.w0,[0,1,0]);if(len(n)<.08)n=[1,0,0];n=nrm(n);
  const a0=Math.acos(Math.max(-1,Math.min(1,dot(sa.w0,dH))));sa.arc={n,u0:sa.w0,tot:Math.min(3.1,a0+.7+.6*(sa.k||.8))}}
 const A=sa.arc,vp=sub(sa.v,sc(A.n,dot(sa.v,A.n))),sw=Math.max(0,Math.atan2(dot(crs(A.u0,vp),A.n),dot(A.u0,vp)));
 return[rotEixo(A.u0,A.n,Math.min(A.tot,sw+.9)),ht,sw>A.tot-.12]}
function passoEspada(m,dt){const sa=m.sa,W=WEAP[sa.tipo],D=W.D,TT=W.T;sa.t+=dt;if(m.dor>0)m.dor=Math.max(0,m.dor-dt*1.3);
 if(m.jog&&sa.sacada&&sa.st!=='saca'&&sa.st!=='jog'){sa.st='jog';sa.tec='seu golpe';sa.inv=false}
 if(!sa.v)iniciaMao(m,sa);
 veGolpe(m,sa,dt);
 if(W.livre){if(sa.R==null)sa.R=PEG_L.uma.R;const q=PEG_L[sa.st==='troca'?sa.pegNova:sa.peg].R-sa.R;if(q)sa.R+=clampR(q,-1.6*dt,1.6*dt)}
 let ht=null,vT=null,twT=0,tpT=0,cheio=false,kg=55,kp=130,forca=1;const T=sa.tec?TT[sa.tec]:null,G=W.G[sa.peg==='duas'||W.livre?sa.guarda:sa.peg]||W.G.uma||W.G.porte;
 if(m.esc)passoEscudo(m,sa,dt);
 if(sa.st==='saca'){if(sa.t<.35){ht=PUNHO[sa.tipo]||PUNHO.espada;vT=[0,-1,0]}else{if(!sa.sacada){sa.sacada=true;sa.v=[0,1,0];sa.om=[0,0,0]}ht=G.h;vT=nrm(G.v)}if(sa.t>.7){sa.st='guarda';sa.t=0}}
 else if(sa.st==='guarda'||sa.st==='volta'){{const g=m.pux?GUARDA_PUXA:G;[ht,vT]=vivo(m,g.h,W.livre&&g!==W.G.porte?apontaL(m,g):nrm(g.v))}twT=G.tw!=null?G.tw:sa.guarda==='vomTag'?-.25:sa.guarda==='ochs'?-.2:0;
  if((sa.peg==='duas'||W.livre)&&(sa.tg0-=dt)<=0){if(W.livre){const o=m.tgt;sa.peg=o&&!o.down&&hyp(o.x-m.x,o.z-m.z)<1.65?'curta':'uma'}sa.guarda=escolheGuarda(m,sa);sa.tg0=.7+Math.random()*2.4}
  if(sa.preso!=null&&(sa.presoT||0)>12){sa.presoT=0;sa.guarda='porte';sa.tg0=.8}
  if(sa.inv){sa.v=sc(sa.v,-1);sa.inv=false}
  if(sa.st==='volta'&&sa.t>.16/sa.rit){sa.st='guarda';sa.t=0;m.cool=Math.max(m.cool,sa.pausa??.3)}}
 else if(sa.st==='jog'){const q=jogMao(m,sa,dt);ht=q.h;vT=q.v;twT=q.tw;cheio=q.cheio;kg=140;if(cheio)kp=450}
 else if(sa.st==='apara'){const q=poseAparo(m,sa);if(!q||sa.t>.42){sa.st='volta';sa.t=0;sa.apDe=null;sa.pausa=.05+Math.random()*.3}else{ht=q.h;vT=q.v;kg=240;kp=380;forca=1.4;twT=q.h[0]*.7}}
 else if(sa.st==='escudada'){ht=G.h;vT=nrm(G.v);twT=sa.t<.15?.2:-.3;tpT=sa.t<.15?-.05:.22;escudada(m,dt)}
 else if(sa.st==='troca'){ht=sa.g;vT=sa.v;if(sa.t>(W.livre?.24:.35)){sa.peg=sa.pegNova;sa.st='arma';sa.t=0;stats.trocaEsp=(stats.trocaEsp||0)+1}}
 else{const P_=pontoMira(m);if(!P_||!T){sa.st='volta';sa.t=0}else{const pb=toB(m,P_),inv=sa.peg==='mord'||!!T.cabo;if(inv!==sa.inv){sa.v=sc(sa.v,-1);sa.om=[0,0,0];sa.inv=inv}
  if(sa.st==='arma'){// arma tanto quanto a intenção pede: toque sai quase da guarda, golpe cheio vem de trás
   const a=sa.tipo==='malho'&&sa.peg!=='curta'?Math.max(.85,Math.min(1,sa.amp)):Math.min(1,sa.amp);   // malho: o peso na ponta só embala com a cabeça bem atrás
   ht=W.livre&&!T.cabo?armaL(T,W.G[T.g],Math.min(a,sa.ampMax??1)):add(sc(G.h,1-a),sc(T.h,a));vT=nrm(add(sc(nrm(G.v),(1-a)*.7),nrm(T.v)));twT=T.tw[0]*a;tpT=T.tp[0]*a;kg=150*sa.rit;kp=170*sa.rit;
   if(T.tg==='furo')vT=nrm(sub(pb,sa.g));   // estocada: só sai com a ponta apontada
    const ang=Math.acos(Math.max(-1,Math.min(1,dot(sa.v,vT))));if(sa.t>.14/sa.rit&&ang<(T.tg==='furo'?.17:.4)||sa.t>.62/sa.rit){sa.st='golpe';sa.t=0;sa.w0=sa.v;sa.arc=null}}
  else{twT=T.tw[1]*(.5+.6*sa.k);tpT=T.tp[1]*sa.k;cheio=true;kp=450;forca=.45+.62*sa.k;avancaCorpo(m,sa,T,P_,dt);
   let fim=false;
   if(!T.reto&&(T.tg==='corte'||T.tg==='impacto'&&!T.cabo)){// corte: sai da armação, passa pelo alvo e segue no embalo
    const pg=W.PEG[sa.peg],rr=pg.r!=null?pg.r:sa.peg==='mord'?.72:D.r,omb=[T.h[0]>0?.18:-.18,1.42,0],dir=nrm(sub(pb,omb));
    if(sa.tipo==='malho'){[vT,ht,fim]=arcoPesado(sa,dir,omb,pb)}
    else{vT=nrm(add(dir,sc(sub(dir,sa.w0),.7)));ht=add(sub(pb,sc(dir,rr)),sc(dir,.12));if(T.cruza)ht=add(ht,[.12,0,0]);fim=dot(sa.v,vT)>.94}}
   else{vT=nrm(sub(pb,sa.g));ht=add(sub(pb,sc(vT,W.alc?(T.cabo?punhoL(sa)-.12:PEG_L[sa.peg].alc):T.cabo?.22:sa.peg==='meia'?.55:T.reto?D.L*.9:D.L*.7)),sc(vT,.18));fim=sa.t>.14&&len(sub(limitaMao(m,sa,ht,vT),sa.g))<.05}
   if(sa.finta&&sa.t>.05+.03/sa.rit){sa.finta=false;const o=sa.o;stats.fintas=(stats.fintas||0)+1;if(!escolheGolpe(m,o,true)){sa.st='volta';sa.t=0}}   // ameaça de um lado, bate do outro
   else if(fim||sa.t>.45)fimGolpe(m)}}}
 giraTronco(sa,twT,tpT,cheio,dt);
 const pg=W.PEG[sa.peg]||W.PEG.uma,I=(pg.I!=null?pg.I:sa.peg==='mord'?D.Im:D.I)+D.Ibr,fm=forcaMao(m),mMao=D.m+2.5;   // na estocada de lança vão a haste, o braço e parte do corpo que avança
 viraFio(m,sa,dt);   // antes do contato: depois dele a lâmina já ricocheteou
 const c=passoMao(m,sa,ht,vT,{F:(cheio?320:220)*fm*forca*(pg.L==null&&sa.peg!=='mord'?W.livre?.8:.7:1),mMao,kp,aMax:pg.tq*fm*forca/I,kg:D.kg?Math.max(D.kg*.6,kg):kg,cheio,bal:sa.st==='golpe',I},dt);
 if(!c)return;const gol=sa.st==='golpe'||sa.st==='jog'&&(c.w>3||c.vg>2.5);if(!gol)return;
 if(c.o&&!sa.acertou){const r=Math.max(.2,len(sub(c.p,toW(m,sa.g)))),vp=c.w*r+c.vg,rasp=Math.max(.45,Math.min(1,1.5*c.vn/(c.vt||1)));   // de raspão entra pouco
  const E=(sa.tg==='furo'?.5*(W.livre?3.6:sa.peg==='uma'?3:6)*Math.pow(c.vg+c.w*.1,2):.5*I*c.w*c.w+.5*(D.m+1)*c.vg*c.vg)*rasp*embalo(m,c.o,c.p,dirGolpe(m,sa,c.p),vp);
  if(vp>1.2&&E>3)acerta(m,sa,c,E,T,T?T.nome:sa.tec)}
 else if(c.arma)batida(m,sa,c);
 if(sa.st!=='jog'&&(c.vn>1||sa.t>.2))fimGolpe(m)}
function passoAdaga(m,dt){const sa=m.sa;sa.t+=dt;if(m.dor>0)m.dor=Math.max(0,m.dor-dt*1.3);if(m.jog&&sa.sacada&&sa.st!=='saca'&&sa.st!=='jog'){sa.st='jog';sa.tec='seu golpe'}
 if(!sa.v){sa.v=sa.d;sa.om=[0,0,0];sa.w=0;sa.peg=sa.peg||'baixo';sa.tw=0;sa.tpp=0;sa.rit=1;sa.k=.8}
 veGolpe(m,sa,dt);
 const T=sa.tec?TEC_A[sa.tec]:null,riste=emRiste(m)&&(sa.st==='guarda'||sa.st==='volta');if(riste&&sa.peg==='baixo')sa.peg='cima';const G=riste&&sa.peg==='cima'?RISTE_A:GUARD_A[sa.peg];let ht=null,vT=null,twT=0,tpT=0,cheio=false,kg=110,kp=140,forca=1;
 if(sa.st==='saca'){if(sa.t<.25){ht=PUNHO.adaga;vT=[0,-1,0]}else{if(!sa.sacada){sa.sacada=true;sa.v=[0,-1,0];sa.om=[0,0,0]}ht=G.h;vT=nrm(G.v)}if(sa.t>.5){sa.st='guarda';sa.t=0}}
 else if(sa.st==='guarda'||sa.st==='volta'){{const g=m.pux?GUARDA_PUXA:G;[ht,vT]=vivo(m,g.h,nrm(g.v))}if(sa.st==='volta'&&sa.t>.14/sa.rit){sa.st='guarda';sa.t=0;m.cool=Math.max(m.cool,(sa.pausa??.3)*.8)}}
 else if(sa.st==='jog'){const q=jogMao(m,sa,dt);ht=q.h;vT=q.v;twT=q.tw;cheio=q.cheio;if(cheio)kp=520;kg=260}
 else if(sa.st==='apara'){const q=poseAparo(m,sa);if(!q||sa.t>.42){sa.st='volta';sa.t=0;sa.apDe=null;sa.pausa=.05+Math.random()*.25}else{ht=q.h;vT=q.v;kg=260;kp=360;forca=1.3;twT=q.h[0]}}
 else if(sa.st==='troca'){ht=G.h;vT=nrm(GUARD_A[sa.pegNova].v);if(sa.t>.3){sa.peg=sa.pegNova;sa.st='arma';sa.t=0;stats.trocaAdg=(stats.trocaAdg||0)+1}}
 else{const P_=pontoMira(m);if(!P_||!T){sa.st='volta';sa.t=0}else{const pb=toB(m,P_);
  if(sa.st==='arma'){const a=Math.min(1,sa.amp+.1);ht=alcM(add(sc(G.h,1-a),sc(T.h,a)));vT=nrm(T.v);twT=T.tw[0]*a;tpT=T.tp[0]*a;kp=300*sa.rit;kg=220;
   if(sa.t>.1/sa.rit&&len(sub(sa.g,limitaMao(m,sa,ht,vT)))<.12||sa.t>.5/sa.rit){sa.st='golpe';sa.t=0}}
  else{twT=T.tw[1]*(.5+.6*sa.k);tpT=T.tp[1]*sa.k;cheio=true;kp=520;forca=.5+.58*sa.k;avancaCorpo(m,sa,T,P_,dt);
   if(T.cabo){vT=nrm(G.v);ht=sub(pb,sc(vT,-.1))}else{vT=nrm(add(sub(pb,sa.g),sa.peg==='baixo'?[0,-.4,0]:sa.peg==='cima'&&T.h[1]<1?[0,.2,0]:[0,0,0]));ht=add(pb,sc(vT,.28-ADG.L*.75))}   // mira além da pele: o braço não freia antes do alvo

   if(sa.t>.38||sa.t>.12&&len(sub(limitaMao(m,sa,ht,vT),sa.g))<.04)fimGolpe(m)}}}
 giraTronco(sa,twT,tpT,cheio,dt);const fm=forcaMao(m),I=.045;
 const c=passoMao(m,sa,ht,vT,{F:(cheio?290:sa.st==='arma'?240:180)*fm*forca*(sa.peg==='meia'?1.3:1),mMao:ADG.m+2.2,kp,aMax:9*fm/I,kg,cheio:false,bal:sa.st==='golpe',I},dt);
 if(!c)return;const gol=sa.st==='golpe'||sa.st==='jog'&&c.vg>2;if(!gol)return;
 if(c.o&&!sa.acertou&&c.vg>1){const rasp=Math.max(.5,Math.min(1,1.6*c.vn/(c.vt||1))),E=.5*(T?T.meff:2.5)*c.vg*c.vg*rasp*(sa.agarra?1.15:1)*embalo(m,c.o,c.p,dirGolpe(m,sa,c.p),c.vg);acerta(m,sa,c,E,T,T?T.nome:'adaga')}
 else if(c.arma)batida(m,sa,c);
 if(sa.st!=='jog'&&(c.vn>.8||sa.t>.2))fimGolpe(m)}

// ================= dor =================
// Cada golpe sentido vira uma dor num ponto da pele (m.dores): some depressa no começo e devagar depois. Lutando, a adrenalina
// esconde parte dela. m.sofre (0–1) é o total sentido agora; m.dg diz quanto cada região pesa na postura; m.encolhe é o medo no corpo.
// A mão livre vai ao ponto que mais dói (ou sangra) e, se ele estiver fora do alcance, ao lugar mais perto que o braço alcança.
const DG_I={cabeca:0,tronco:1,bD:2,bE:3,pD:4,pE:5};
function peleDe(b,pl){const S=SUP[b]||SUP[13],a=Math.atan2(pl[0],pl[2]-S[2]),y=Math.max(S[3],Math.min(S[4],pl[1]));return pontoPele(b,a,y)}
function pontoPele(b,a,y){const S=SUP[b],x=Math.sin(a),z=Math.cos(a);return{b,p:[x*S[0],y,z*S[1]+S[2]],n:nrm([x/S[0],0,z/S[1]])}}
function sentir(o,c,reg,d,E,nF){if(o.chao==='morto'||d<.03&&E<25)return;const F=o.feridas||[],w=F.length>nF?F[F.length-1]:null;
 let b=w?w.b:c&&c.b!=null&&c.b>=0&&REG[c.b]===reg?c.b:OSSO_REG[reg]||13,pl=w&&w.pl;
 if(!pl){pl=[0,0,.1];if(c&&c.p){const M=(o.poseFisica?o.poseFisica.r:bake(poseDe(o))).M;pl=M4.p(M4.inv(M[b]),toB(o,c.p))}}
 if(!pl.every(isFinite))pl=[0,0,.1];
 const D=o.dores||(o.dores=[]),q=Object.assign(peleDe(b,pl),{reg,w,v:Math.min(1,.2+.75*d+E/400),t:0});q.v0=q.v;D.push(q);
 if(D.length>5){D.sort((a,b)=>b.v-a.v);D.length=5}
 o.susto=Math.min(1,(o.susto||0)+.25+d)}
// braço ocupado golpeando, aparando ou trocando de arma não larga nada; com inimigo ao alcance só quem tem a mão sobrando
function maosLivres(m){return m.esc&&!m.down?[]:maosLivres_(m)}
function maosLivres_(m){if(m.fis)return m.jog||m.down||m.fis.caido>0?[]:m.fis.ia.st!=='guarda'&&m.fis.ia.st!=='volta'?[]:!m.tgt||m.tgt.down||m.flee||hyp(m.tgt.x-m.x,m.tgt.z-m.z)>(m.sa&&m.sa.tipo==='adaga'?1.7:3)||m.susto>.45&&m.sa&&m.sa.tipo==='adaga'?[1]:[];
 if(m.jog||m.resgata||m.mata||m.arq&&m.arqFase==='atira'&&!m.down)return[];
 if(m.down)return m.chao==='consciente'?[1,-1]:[];
 const o=m.tgt&&!m.tgt.down?m.tgt:null,dist=o?hyp(o.x-m.x,o.z-m.z):9,sa=m.sa;
 if(m.ajoelha||m.pega&&m.pega.mao)return[];
 if(m.larga&&!sa)return[1,-1];
 if(sa){if(sa.st!=='guarda'&&sa.st!=='volta')return[];
  if(sa.tipo==='adaga')return sa.peg==='meia'||sa.agarra?[]:dist>1.7||m.susto>.45||m.flee?[1]:[];
  return dist>3||m.flee?[1]:[]}
 return(m.st==='marcha'||m.st==='guarda')&&(dist>4||m.flee)?[1]:[]}
// lugar da pele mais perto da dor que a mão deste lado alcança na pose atual
function ondeSegurar(m,q,lado){const M=m.fis&&m.fisM||m._M;if(!M||!M[q.b])return null;if(lado<0?q.b===4||q.b===5||q.b===15:q.b===6||q.b===7||q.b===16)return null;
 const S=M4.p(M[13],[lado*.2,.23,0]),IT=M4.inv(M[13]),alvo=M4.p(M[q.b],q.p),max=LA+LB-.015;let me=null,mv=.34;
 const ossos=GRUPO[q.b]>2?(GRUPO[q.b]===3?[8,9]:[10,11]):q.b===3||q.b===14?[3,14]:q.b===13||q.b===2||q.b===1?[13,2,1]:q.b<6||q.b===15?[4,5]:[6,7];
 const testa=k=>{const P_=M4.p(M[k.b],k.p),e=len(sub(P_,alvo));if(e>=mv)return;const N=M4.v(M[k.b],k.n),T=add(P_,sc(N,.035)),v=sub(S,T),l=len(v);if(l>max||l<ROM.elbowMin)return;
  const L=M4.p(IT,T);if(L[2]<-.06&&L[1]<.3)return;                                       // o braço não chega às costas
  if(dot(N,v)/l<(k.b===3||k.b===14?-.75:-.6))return;                                    // do outro lado do corpo a palma não assenta
  me=k;mv=e};
 testa(q);if(me)return Object.assign(me===q?{b:q.b,p:q.p,n:q.n}:me,{e:mv});
 for(const b of ossos){const S_=SUP[b];for(let j=0;j<=5;j++)for(let i=0;i<14;i++)testa(pontoPele(b,i*Math.PI/7,S_[3]+(S_[4]-S_[3])*j/5))}
 return me&&Object.assign(me,{e:mv})}
function passoDor(m,dt){if(m.chao==='morto'){m.maosDor=null;m.sofre=0;return}
 const D=m.dores;if(m.susto>0)m.susto=Math.max(0,m.susto-dt/1.1);
 const o=m.tgt&&!m.tgt.down&&!m.down?m.tgt:null,dist=o?hyp(o.x-m.x,o.z-m.z):9;
 const adr=(dist<2.5&&!m.flee?.45+.25*(m.experiencia||0):0)*(1-.6*(m.susto||0)),k=1-Math.exp(-dt*3.5);
 const g=[0,0,0,0,0,0];let nao=1;
 if(D&&D.length){for(let i=D.length-1;i>=0;i--){const q=D[i];q.t+=dt;q.v=q.v0*(.45*Math.exp(-q.t/10)+.55*Math.exp(-q.t/240));if(q.v<.05){D.splice(i,1);continue}
   nao*=1-.75*q.v;const j=DG_I[q.reg];g[j]=Math.max(g[j],q.v)}}
 m.sofre=(m.sofre||0)+(Math.min(1,(1-nao)*(1-adr)+.35*(m.susto||0))-(m.sofre||0))*k;
 // com gente colada não há espaço para dobrar o corpo à frente: aí ele encolhe para baixo
 {const cola=dist<3||m.nb.some(q=>q!==m&&!q.down&&hyp(q.x-m.x,q.z-m.z)<.95)?1:0;m.colado=(m.colado||0)+(cola-(m.colado||0))*k}
 // o medo encolhe; quem está golpeando se solta para golpear
 const gol=m.sa&&(m.sa.st==='golpe'||m.sa.st==='arma')||m.st==='golpe'||m.st==='preparo',f=m.down?0:Math.max(m.fear||0,m.congela>0?.9:0,m.flee?.7:0);
 m.encolhe=(m.encolhe||0)+(Math.max(0,f-.2)/.8*(gol?.35:1)*(m.encurr?.5:1)-(m.encolhe||0))*k;
 if(m.dg||nao<1){const G=m.dg||(m.dg=[0,0,0,0,0,0]);for(let j=0;j<6;j++)G[j]+=(g[j]*(1-adr)*(gol?.4:1)-G[j])*k}
 passoToque(m,dt)}
function passoToque(m,dt){const L=m.maosDor||(m.maosDor=[]),D=m.dores;if(!L.length&&(!D||!D.length))return;
 m.tToq=(m.tToq||0)-dt;const livres=maosLivres(m);
 if(m.tToq<=0){m.tToq=.3+.1*Math.random();const usa=new Set();
  if(livres.length&&D&&m._M){const nota=q=>q.v+(q.w?Math.min(1,q.w.ext/.002):0),ord=D.filter(q=>nota(q)>.22).sort((a,b)=>nota(b)-nota(a));
   for(const q of ord){if(usa.size>=livres.length)break;
    // não troca de mão à toa: a que já segura fica
    const ja=L.find(t=>t.dor===q&&livres.includes(t.lado));let me=null;
    for(const l of ja?[ja.lado]:livres){if(usa.has(l))continue;const k=ondeSegurar(m,q,l);if(k&&(!me||k.e<me.e-.02))me=Object.assign(k,{lado:l})}
    if(!me)continue;usa.add(me.lado);const t=L.find(t=>t.lado===me.lado);
    if(t&&t.b===me.b){t.para=me.p;t.nPara=me.n;t.dor=q;t.sai=false;t.perto=me.e<.09}
    else if(t)t.sai=true;                                                                // tira a mão daqui antes de ir para outro osso
    else L.push({lado:me.lado,b:me.b,p:me.p,n:me.n,para:me.p,nPara:me.n,u:0,x:0,dor:q,sai:false,perto:me.e<.09})}}
  for(const t of L)if(!usa.has(t.lado))t.sai=true}
 for(let i=L.length-1;i>=0;i--){const t=L[i],sai=t.sai||!livres.includes(t.lado);
  t.x=Math.max(0,Math.min(1,t.x+dt/(sai?-.2:.28+.15*(1-(m.susto||0)))));t.u=t.x*t.x*(3-2*t.x);
  if(sai&&t.x<=0){L.splice(i,1);continue}
  // a mão escorrega pela pele até o novo lugar
  const k=1-Math.exp(-dt*7),S=SUP[t.b],q=add(sc(t.p,1-k),sc(t.para,k)),pele=pontoPele(t.b,Math.atan2(q[0]/S[0],(q[2]-S[2])/S[1]),q[1]);t.p=pele.p;t.n=pele.n}}
function poseToque(m,p){const L=m.maosDor;if(!L||!L.length||m.chao==='morto')return;p.toca=L.map(t=>({lado:t.lado,b:t.b,p:t.p,n:t.n,u:t.u}));
 const e=L.find(t=>t.lado>0);if(e&&!m.down&&e.u>.02)p.naHaste=false;                       // a esquerda larga o cabo: a direita fica com a arma
 if(!m.down||m.chao!=='consciente')return;
 // no chão, encolhe-se em volta da ferida; de costas também puxa a perna ferida para as mãos
 const u=Math.max(...L.map(t=>t.u)),s=u*Math.min(1,.4+(m.sofre||0)),costas=m.queda!=='frente';p.tp=(p.tp||0)+.3*s;p.np=(p.np||0)+.25*s;
 if(costas)for(const[a,b,g]of[['rs','rk',3],['ls','lk',4]]){const f=L.some(t=>GRUPO[t.b]===g)?1:.35;p[a]=(p[a]||0)+f*s*(1.25-Math.min(1.25,p[a]||0));p[b]=(p[b]||0)+f*s*(1.5-Math.min(1.5,p[b]||0))}}
// postura de quem sente dor e medo, de pé
function poseDor(m,p){const G=m.dg,s=m.encolhe||0,v=simT*(.9+.2*m.temp)+(m.idx||0)*2.1;
 const cb=1-.85*(m.colado||0);
 if(s>.01){p.tp=(p.tp||0)+.36*s*cb;p.np=(p.np||0)+.16*s+.12*s*(1-cb);p.py-=.085*s;p.pz=(p.pz||0)-.05*s;p.clavicula=(p.clavicula||0)+.03*s*Math.sin(simT*50+v)}   // ombros e cabeça para baixo, joelhos moles, tremor
 if(!G)return;const[ca,tr,bD,bE,pD,pE]=G,onda=Math.sin(v*1.9),D=m.dores||[],lado=r=>{const q=D.find(q=>q.reg===r);return q?-Math.sign(q.p[0]||0):0};
 p.tp+=(.46*tr+.2*ca+.12*Math.max(bD,bE)+.12*Math.max(pD,pE))*(.45+.55*cb);p.np+=.12*tr+.26*ca;
 p.tr+=.17*tr*lado('tronco')+.13*(bD-bE)+.05*ca*onda;p.nk=(p.nk||0)+.12*ca*Math.sin(v*1.3);p.py-=.05*tr+.03*ca;
 p.ty=(p.ty||0)-.16*(bD-bE);                                                                // recua o ombro do braço ferido
 // manca: poupa a perna ferida. O corpo cai para cima dela no apoio curto; parado, o peso fica na outra e o calcanhar sobe
 if(m.pes&&(pD>.05||pE>.05))for(const[g,i,l]of[[pD,0,1],[pE,1,-1]]){if(g<.05)continue;const f=m.pes[i],so=!f.ar&&m.pes[1-i].ar;m._ap=m._ap||[0,0];m._ap[i]+=((so?1:0)-m._ap[i])*.3;
  p.tr+=l*.2*g*m._ap[i];p.py-=.07*g*m._ap[i];p.tp+=.1*g*m._ap[i];
  if(!f.ar&&!m.pes[1-i].ar&&hyp(m.vx,m.vz)<.25){p.px=(p.px||0)+l*.045*g;const k=i?'fL':'fR',a=.45*g;if(p[k]){p[k]=[p[k][0],p[k][1]+alturaApoio(a),p[k][2]];p[i?'fpL':'fpR']=a}}}
 // segurar a perna exige curvar-se até ela
 const t=(m.maosDor||[]).find(t=>GRUPO[t.b]>2);if(t){p.tp+=.45*t.u*(.4+.6*cb);p.py-=.06*t.u}
 p.py=Math.max(-.32,p.py)}
function manca(m,i){const G=m.dg;if(!G)return 1;return(1-.32*G[i?4:5])*(1+.22*G[i?5:4])}   // passo curto sobre a perna ferida, lento com ela
function forcaDor(m){return 1-.28*(m.sofre||0)}
function hesita(m){const s=(m.sofre||0)*.7+.3*(m.encolhe||0);if(s<.15||m.encurr||Math.random()>s*.55)return false;m.cool=.2+Math.random()*.7*s;stats.hesitou=(stats.hesitou||0)+1;return true}
// usados pelo corpo físico (duelo/ponte.js): ponto da mão na pele e braço dobrado até ele, com o cotovelo para fora do corpo
function toqueDe(M,t){return add(M4.p(M[t.b],t.p),sc(M4.v(M[t.b],t.n),.035))}
function bracoAte(M,S,E,T,u,pegada){const fora=M4.v(M[13],[.75,-.65,.25]),polo=add(sc(nrm(sub(E,S)),1-u),sc(fora,u)),[E2,H]=ik2(S,T,polo,LA,LB,ROM.elbowMin);
 const y=nrm(sub(S,E2)),w=nrm(sub(E2,H)),pz=sc(polo,-1);
 const z=pegada?ortho(M[pegada].slice(8,11),y,pz):ortho(pz,y,M[6].slice(8,11));
 const v=pegada?ortho(M[pegada+1].slice(8,11),w,pz):ortho(pz,w,M[7].slice(8,11));
 return[M4.B(crs(y,z),y,z,S),M4.B(crs(w,v),w,v,E2)]}
