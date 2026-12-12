'use strict';
// Caixa de areia: física primeiro. Nada de animação pronta para o golpe.
// A acha é um corpo rígido girando em volta das mãos (dois ângulos: az = lado, el = altura).
// O soldado só escolhe um ALVO de ângulo; os braços aplicam torque limitado (força × fôlego).
// A cada subpasso a acha é testada contra corpos, outras armas e o chão. Bateu: para, quica, transfere impulso.
// A pose desenhada sai desse estado (IK das mãos na haste, tronco gira com a arma, pernas pela velocidade).

const P={porFileira:12,fileiras:3,espaco:.9,forca:140,coragem:.5,folego:1,tempo:1}; // controles da página
const I_ACHA=5,G_TORQ=5,R_PTS=[.55,.95,1.25,1.45],R_CAB=1.4,BODY_R=.3,TORSO_R=.24,M_BODY=90,M_EFF=3;
// golpes: [az, el] do preparo → [az, el] do fim do arco (relativo à frente do corpo)
const GOLPES=[{nome:'de cima',ini:[0,2.2],fim:[0,-.6],p:.45},{nome:'de lado',ini:[-1.9,.35],fim:[1.0,.2],p:.3},{nome:'de baixo',ini:[-.35,-.75],fim:[.1,1.0],p:.25}];
const GUARDA=1.0,OMBRO=1.3;
let men=[],stats,simT=0;
function novo(team,x,z,yaw,rank){return{team,x,z,vx:0,vz:0,yaw,rank,az:0,el:OMBRO,waz:0,wel:0,tAz:0,tEl:OMBRO,
 st:'marcha',t:0,kind:0,hitThis:false,cool:Math.random()*.8,wounds:0,fear:0,stam:1,down:false,fall:0,flash:0,wph:Math.random(),flee:false,tgt:null,press:0,nb:[]}}
function resetCaixa(){men=[];stats={golpes:0,acertos:0,amigos:0,corpo:0,arma:0,chao:0,caidos:0,fuga:0};simT=0;
 for(let t=0;t<2;t++)for(let r=0;r<P.fileiras;r++)for(let c=0;c<P.porFileira;c++){
  const x=(c-(P.porFileira-1)/2)*P.espaco+(Math.random()-.5)*.1,z=(t?1:-1)*(3+r*P.espaco);men.push(novo(t,x,z,t?Math.PI:0,r))}}

// geometria da acha no espaço do corpo (frente +z, direita -x)
function wgeo(az,el){const ce=Math.cos(el),d=[Math.sin(az)*ce,Math.sin(el),Math.cos(az)*ce];
 return[[-.1+.12*Math.sin(az),1.1+.3*Math.max(0,Math.sin(el)),.12+.18*Math.max(0,ce)],d]}
function toW(m,p){const c=Math.cos(m.yaw),s=Math.sin(m.yaw);return[m.x+c*p[0]+s*p[2],p[1],m.z-s*p[0]+c*p[2]]}
function shaft(m,az,el){const[g,d]=wgeo(az,el);return[toW(m,add(g,sc(d,-.5))),toW(m,add(g,sc(d,1.55)))]}
function segDist(p1,q1,p2,q2){const d1=sub(q1,p1),d2=sub(q2,p2),r=sub(p1,p2),a=dot(d1,d1),e=dot(d2,d2),f=dot(d2,r),c=dot(d1,r),b=dot(d1,d2),den=a*e-b*b;
 let s=den>1e-9?Math.min(1,Math.max(0,(b*f-c*e)/den)):0,t=(b*s+f)/e;if(t<0){t=0;s=Math.min(1,Math.max(0,-c/a))}else if(t>1){t=1;s=Math.min(1,Math.max(0,(b-c)/a))}
 return len(sub(add(p1,sc(d1,s)),add(p2,sc(d2,t))))}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// testa a acha numa posição candidata; devolve o primeiro obstáculo
function colide(m,az,el){const[g,d]=wgeo(az,el);
 for(let k=0;k<R_PTS.length;k++){const p=toW(m,add(g,sc(d,R_PTS[k])));
  if(p[1]<.03)return{tipo:'chao',k};
  for(const o of m.nb){if(o.down&&o.fall>.5)continue;const dx=p[0]-o.x,dz=p[2]-o.z;
   if(dx*dx+dz*dz<TORSO_R*TORSO_R&&p[1]<1.8)return{tipo:'corpo',o,k,p}}}
 const[a,b]=shaft(m,az,el);
 for(const o of m.nb){if(o.down)continue;const[c,e]=o.seg;if(segDist(a,b,c,e)<.05)return{tipo:'arma',o}}
 return null}

function acharAlvo(m){let best=null,bd=4.5;for(const o of m.nb){if(o.team===m.team||o.down)continue;const d=Math.hypot(o.x-m.x,o.z-m.z);if(d<bd){bd=d;best=o}}return best}

// decisão (10×/s): alvo, medo, máquina do golpe
function decide(m,dt){const o=m.tgt=acharAlvo(m);const dist=o?Math.hypot(o.x-m.x,o.z-m.z):99;
 let perto=0,caidos=0;for(const f of m.nb)if(f.team===m.team&&Math.hypot(f.x-m.x,f.z-m.z)<3){perto++;if(f.down)caidos++}
 const alvoMedo=Math.min(1,m.wounds*.7+(perto?caidos/perto:0)*.8+m.press*.25+(1-m.stam)*.3-P.coragem*.5);
 m.fear+=(Math.max(0,alvoMedo)-m.fear)*Math.min(1,dt*.6);
 if(!m.flee&&m.fear>.8){m.flee=true;stats.fuga++;m.st='marcha'}
 if(m.flee)return;
 if(m.st==='marcha'||m.st==='guarda'){m.st=o&&dist<4?'guarda':'marcha';
  if(m.st==='guarda'&&m.cool<=0&&dist>1.1&&dist<2.4&&m.stam>.15){
   let r=Math.random(),k=0;while(k<2&&r>GOLPES[k].p){r-=GOLPES[k].p;k++}m.kind=k;m.st='preparo';m.t=0;m.hitThis=false;stats.golpes++;m.stam=Math.max(0,m.stam-.07/P.folego)}}}

function alvoAngulos(m){const G=GOLPES[m.kind];
 if(m.flee||m.st==='marcha'){m.tAz=0;m.tEl=OMBRO}
 else if(m.st==='guarda'||m.st==='volta'){m.tAz=0;m.tEl=GUARDA-(1-m.stam)*.6}
 else if(m.st==='preparo'){m.tAz=G.ini[0];m.tEl=G.ini[1]}
 else{m.tAz=G.fim[0];m.tEl=G.fim[1]}}

function bate(m,c,dt){const w=Math.hypot(m.waz*Math.cos(m.el),m.wel),r=c.k!==undefined?R_PTS[c.k]:1,v=w*r,conta=v>1.5&&!m.toque;m.toque=true;
 if(c.tipo==='chao'){if(conta)stats.chao++}
 else if(c.tipo==='arma'){if(conta)stats.arma++;c.o.waz*=-.3;c.o.wel*=-.3}
 else{const o=c.o;if(conta)stats.corpo++;
  // impulso na direção em que a cabeça da acha estava indo
  const[g,d]=wgeo(m.az,m.el),d2=wgeo(m.az+m.waz*.01,m.el+m.wel*.01)[1],tg=nrm(toW({x:0,z:0,yaw:m.yaw},sub(d2,d)));
  const J=v*M_EFF/M_BODY;o.vx+=tg[0]*J;o.vz+=tg[2]*J;
  if(m.st==='golpe'&&!m.hitThis&&v>3){const dano=(v-3)/5*(c.k>=2?1:.35);m.hitThis=true;o.wounds+=dano;o.flash=.12;
   if(o.team===m.team)stats.amigos++;else stats.acertos++;
   if(o.wounds>=1&&!o.down){o.down=true;o.fall=0;o.yaw=Math.atan2(m.x-o.x,m.z-o.z);stats.caidos++}}}
 m.waz*=-.2;m.wel*=-.2;if(m.st==='golpe')m.st='volta',m.t=0}

function subpasso(dt){
 for(const m of men){if(m.down)continue;m.seg=shaft(m,m.az,m.el)}
 for(const m of men){if(m.down)continue;
  // controlador PD com torque limitado pela força e pelo fôlego; gravidade puxa a acha para baixo
  const amax=P.forca*(.35+.65*m.stam)/I_ACHA,kp=m.st==='golpe'?140:60,kd=m.st==='golpe'?8:15;
  let ax=kp*wrap(m.tAz-m.az)-kd*m.waz,ae=kp*(m.tEl-m.el)-kd*m.wel;const am=Math.hypot(ax,ae);if(am>amax){ax*=amax/am;ae*=amax/am}
  ae-=G_TORQ*Math.cos(m.el);
  m.waz+=ax*dt;m.wel+=ae*dt;
  m.stam=Math.max(0,m.stam-Math.abs(ax*m.waz+ae*m.wel)*I_ACHA*dt*.0005/P.folego);
  const naz=m.az+m.waz*dt,nel=Math.min(2.6,Math.max(-1.2,m.el+m.wel*dt));
  const c=colide(m,naz,nel);if(!c){m.az=naz;m.el=nel;m.toque=false;continue}
  // desliza pelo obstáculo se der para seguir num eixo só; senão para e quica
  if(c.tipo!=='corpo'||m.st!=='golpe'){if(!colide(m,m.az,nel)){m.el=nel;m.waz*=.3;continue}if(!colide(m,naz,m.el)){m.az=naz;m.wel*=.3;continue}}
  bate(m,c,dt)}}

function passoCorpos(dt){
 // vizinhos (n pequeno: força bruta)
 for(const m of men)m.nb.length=0;
 for(let i=0;i<men.length;i++){const a=men[i];for(let j=i+1;j<men.length;j++){const b=men[j];const dx=b.x-a.x,dz=b.z-a.z;if(dx*dx+dz*dz<16){a.nb.push(b);b.nb.push(a)}}}
 for(const m of men){if(m.flash>0)m.flash-=dt;
  if(m.down){m.fall=Math.min(1,m.fall+dt/1.0);m.vx*=.9;m.vz*=.9;m.x+=m.vx*dt;m.z+=m.vz*dt;continue}
  m.t+=dt;m.cool-=dt;
  if(m.st==='preparo'&&(m.t>.75||Math.hypot(wrap(m.tAz-m.az),m.tEl-m.el)<.25)){m.st='golpe';m.t=0}
  else if(m.st==='golpe'&&(m.t>.55||Math.hypot(wrap(m.tAz-m.az),m.tEl-m.el)<.2)){m.st='volta';m.t=0}
  else if(m.st==='volta'&&m.t>.45){m.st='guarda';m.cool=.3+Math.random()*.8}
  if(m.st==='guarda'||m.st==='marcha')m.stam=Math.min(1,m.stam+dt*.05*P.folego);
  alvoAngulos(m);
  // vontade de andar: quem não alcança o inimigo empurra para frente; quem foge vai para trás
  const fw=m.team?-1:1;let dvx=0,dvz=fw*1.2;const o=m.tgt;
  if(m.flee){dvz=-fw*2;dvx=0}
  else if(o){const dx=o.x-m.x,dz=o.z-m.z,d=Math.hypot(dx,dz)||1,want=d>1.7?1.2:d<1.2?-.4:0;dvx=dx/d*want;dvz=dz/d*want}
  let ax=dvx-m.vx,az=dvz-m.vz;const am=Math.hypot(ax,az),lim=3*dt;if(am>lim){ax*=lim/am;az*=lim/am}m.vx+=ax;m.vz+=az;
  const face=m.flee?Math.atan2(0,-fw):o?Math.atan2(o.x-m.x,o.z-m.z):Math.atan2(m.vx,m.vz||fw);
  const tr=(m.st==='golpe'?1:3.5)*dt;m.yaw+=Math.max(-tr,Math.min(tr,wrap(face-m.yaw)));
  m.ox=m.x;m.oz=m.z;m.x+=m.vx*dt;m.z+=m.vz*dt;m.press=0}
 // contato duro entre corpos (o aperto nasce daqui)
 for(let it=0;it<3;it++)for(const a of men){if(a.down&&a.fall>.5)continue;for(const b of a.nb){if(b===a||b.down&&b.fall>.5)continue;if(men.indexOf(b)<men.indexOf(a))continue;
  const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d<2*BODY_R&&d>1e-6){const pen=(2*BODY_R-d)/2/d;a.x-=dx*pen;a.z-=dz*pen;b.x+=dx*pen;b.z+=dz*pen;a.press+=pen*d*4;b.press+=pen*d*4}}}
 for(const m of men){if(m.down)continue;m.vx=(m.x-m.ox)/dt;m.vz=(m.z-m.oz)/dt;m.press=Math.min(1,m.press);m.stam=Math.max(0,m.stam-m.press*dt*.06/P.folego)}}

let decT=0;
function passoCaixa(dtReal){const dt=dtReal*P.tempo;if(dt<=0)return;simT+=dt;
 decT+=dt;if(decT>.1){for(const m of men)if(!m.down)decide(m,decT);decT=0}
 passoCorpos(dt);const n=Math.max(1,Math.ceil(dt/(1/240)));for(let k=0;k<n;k++)subpasso(dt/n);
 for(const m of men){if(m.down)continue;m.wph=(m.wph+Math.hypot(m.vx,m.vz)*dt/1.62)%1}}

// pose desenhada a partir do estado físico
function poseDe(m){if(m.down)return sample(CLIPS.fall,m.fall);
 const sp=Math.hypot(m.vx,m.vz),a=m.wph*Math.PI*2,s=Math.sin(a),c=Math.cos(a),k=Math.min(1,sp/.6);
 const ty=Math.max(-.7,Math.min(.7,.45*m.az)),tp=m.st==='golpe'?.12*(1-Math.sin(m.el)):m.flee?-.1:0,py=-.045*Math.abs(s)*k;
 const tor=M4.mul(M4.T(0,1+py,0),M4.mul(M4.RY(ty),M4.RX(tp))),ti=M4.inv(tor);
 const[g,d]=wgeo(m.az,m.el),d2=wgeo(m.az+m.waz*.02,m.el+m.wel*.02)[1];let e=sub(d2,d);if(len(e)<.01)e=[0,0,1];
 return Object.assign(pose({}),{py,ty,tp,rs:.45*s*k-.08*(1-k),ls:-.45*s*k+.08*(1-k),rk:.12+.75*Math.max(0,c)*k,lk:.12+.75*Math.max(0,-c)*k,
  g:M4.p(ti,g),d:nrm(M4.v(ti,d)),e:M4.v(ti,e)})}
