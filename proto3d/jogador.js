'use strict';
// Controlar um soldado (esquema pedido pelo Fabricio, à moda de Half Sword):
// W A S D anda em relação à câmera · botão do meio segurado (ou Q/E) gira a câmera, e o corpo vira para onde ela olha
// botão esquerdo segurado + mouse: as mãos e a arma seguem o mouse; a direção e a velocidade do movimento fazem o golpe
//   (de cima, de lado, de baixo), com a força, o torque, o fôlego e as feridas do homem (física em caixa.js)
// Alt segurado + esquerdo: estocada (mouse para frente empurra a ponta, para trás puxa) · botão direito segurado: defesa
// 1 2 3 4: acha, espada, adaga, malho · Shift corre · Z trava no inimigo · F lâmina/martelo · Esc ou T devolve o soldado
// do Half Sword: duplo clique esquerdo = estocada rápida · R pegada curta (meia-espada, meia-haste, malho curto, adaga no pomo)
// X troca a mão da frente na acha · G agarra com a mão esquerda a gola ou a arma de quem estiver ao alcance (G de novo solta)
const jog={i:-1,J:{cx:0,cy:0,est:false,ext:.45,mart:false,mx:0,mz:0,corre:false,yaw:0,trava:false,curta:false,troca:false,agarraN:0},teclas:new Set(),
 envio:0,yawCam:null,ultimo:0,esq:false,dir:false,meio:false,alt:false,pitch0:null,t:0,prendeu:false,clique:0,rapida:0};
// sem interface na tela enquanto controla: só o campo de batalha
{const st=document.createElement('style');st.textContent='body.jogando>*:not(#c):not(script):not(style){display:none!important}';document.head.append(st)}
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a)),lim=(v,a,b)=>Math.max(a,Math.min(b,v));
const jogPrende=()=>{if(document.pointerLockElement!==cv)try{const p=cv.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(e){}};

function jogAssumir(i){
 if(i<0||!S){jogSoltar();return}
 Object.assign(jog.J,{cx:0,cy:0,est:false,ext:.45,trava:false,curta:false,troca:false});
 jog.i=i;jog.ultimo=performance.now();jog.yawCam=null;jog.esq=jog.dir=jog.meio=jog.alt=false;jog.prendeu=false;delete jog.J.arma;
 if(S.selInfo&&S.selIdx===i)jog.J.yaw=S.selInfo[2];
 if(jog.pitch0==null)jog.pitch0=cam.pitch;
 cam.zoom=2.4;cam.pitch=.62;
 idUI('controlar').textContent='Soltar';idUI('controlar').setAttribute('aria-pressed','true');idUI('controlar').blur();
 document.body.classList.add('jogando');
 W.postMessage({jog:{i,J:{...jog.J}}});jogPrende();
}
function jogSoltar(){
 if(jog.i>=0)W.postMessage({jog:{i:-1}});
 jog.i=-1;jog.teclas.clear();document.body.classList.remove('jogando');
 if(jog.pitch0!=null){cam.pitch=jog.pitch0;jog.pitch0=null}
 idUI('controlar').textContent='Controlar';idUI('controlar').setAttribute('aria-pressed','false');
 if(document.pointerLockElement===cv)document.exitPointerLock();
}
idUI('controlar').onclick=()=>{if(jog.i>=0)jogSoltar();else if(S&&S.selIdx>=0)jogAssumir(S.selIdx)};
// Esc solta o mouse (o navegador faz isso sozinho): soltar o mouse devolve o soldado ao comportamento dele
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement===cv)jog.prendeu=true;else if(jog.i>=0&&jog.prendeu)jogSoltar()});

const jogEstoc=()=>jog.alt&&jog.esq;
addEventListener('pointerdown',e=>{if(jog.i<0||e.target!==cv)return;e.stopPropagation();e.preventDefault();
 if(e.pointerType==='mouse'&&document.pointerLockElement!==cv)jogPrende();
 if(e.button===0){jog.esq=true;const t=performance.now();if(t-jog.clique<280&&!jog.alt){jog.rapida=t;jog.clique=0}else jog.clique=t}else if(e.button===2)jog.dir=true;else if(e.button===1)jog.meio=true},true);
addEventListener('pointerup',e=>{if(jog.i<0)return;if(e.button===0)jog.esq=false;if(e.button===2)jog.dir=false;if(e.button===1)jog.meio=false;if(e.target===cv)e.stopPropagation()},true);
// com o mouse preso os eventos vão para o documento; sem prender, o movimento relativo também existe
addEventListener('pointermove',e=>{if(jog.i<0)return;
 if(document.pointerLockElement!==cv&&e.target!==cv)return;e.stopPropagation();
 if(e.buttons!=null){jog.esq=!!(e.buttons&1);jog.dir=!!(e.buttons&2);jog.meio=!!(e.buttons&4)}
 const dx=e.movementX||0,dy=e.movementY||0,J=jog.J;
 if(jog.meio){jogOlha(-dx*.0035);cam.pitch=lim(cam.pitch+dy*.0025,.25,1.3)}
 else if(jogEstoc()){J.cx=lim(J.cx+dx/300,-1,1);J.ext=lim(J.ext-dy/350,-.12,.45)}
 else if(jog.esq||jog.dir){J.cx=lim(J.cx+dx/220,-1,1);J.cy=lim(J.cy-dy/220,-1,1)}},true);
addEventListener('auxclick',e=>{if(jog.i>=0&&e.button===1)e.preventDefault()},true);
// olhar gira o corpo: o rumo pedido não passa de ~70° à frente do corpo real (o corpo gira com a força das pernas)
function jogOlha(d){const J=jog.J;if(J.trava)return;const real=S&&S.selInfo?S.selInfo[2]:J.yaw;J.yaw=real+lim(wrapA(J.yaw+d-real),-1.2,1.2)}
cv.addEventListener('contextmenu',e=>{if(jog.i>=0)e.preventDefault()});
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;const k=e.key.toLowerCase();
 if(k==='t'){if(jog.i>=0)jogSoltar();else if(S&&S.selIdx>=0)jogAssumir(S.selIdx);return}
 if(jog.i<0)return;
 if(e.key==='Escape'){jogSoltar();return}
 if(k==='f')jog.J.mart=!jog.J.mart;
 else if(k==='z')jog.J.trava=!jog.J.trava;
 else if(k==='r'&&!e.repeat)jog.J.curta=!jog.J.curta;
 else if(k==='x'&&!e.repeat)jog.J.troca=!jog.J.troca;
 else if(k==='g'&&!e.repeat)jog.J.agarraN=(jog.J.agarraN+1)%1000;
 else if(e.key==='Alt'){jog.alt=true;e.preventDefault()}
 else if('1234'.includes(k)&&k.length===1)jog.J.arma=['acha','espada','adaga','malho'][+k-1];
 else if(e.key==='Shift')jog.J.corre=true;
 if('wasdqe1234rxg'.includes(k)&&k.length===1){jog.teclas.add(k);e.stopImmediatePropagation();e.preventDefault()}},true);
addEventListener('keyup',e=>{const k=e.key.toLowerCase();jog.teclas.delete(k);if(e.key==='Shift')jog.J.corre=false;if(e.key==='Alt'){jog.alt=false;e.preventDefault()}});
addEventListener('blur',()=>{jog.teclas.clear();jog.esq=jog.dir=jog.meio=jog.alt=false;jog.J.corre=false});

function jogQuadro(){
 if(jog.i<0)return;
 if(!S||S.jogIdx<0&&performance.now()-jog.ultimo>800){jogSoltar();return}
 if(S.jogIdx>=0)jog.ultimo=performance.now();
 const now=performance.now(),dt=Math.min(.1,(now-(jog.t||now))/1000);jog.t=now;const J=jog.J,t=jog.teclas;
 J.mx=(t.has('d')?1:0)-(t.has('a')?1:0);J.mz=(t.has('w')?1:0)-(t.has('s')?1:0);
 J.est=jogEstoc();J.def=jog.dir&&!jog.esq;
 // duplo clique: estocada curta sem o Alt (recolhe a ponta e empurra em 0,18 s, segura até 0,35 s)
 const tr=now-jog.rapida;if(jog.rapida&&tr<350){J.est=true;J.ext=-.12+.57*Math.min(1,tr/180)}else if(jog.rapida){jog.rapida=0;J.ext=.45}
 if(t.has('q'))jogOlha(1.8*dt);if(t.has('e'))jogOlha(-1.8*dt);
 // solto o botão, os braços voltam à guarda (a arma não fica pendurada no ar)
 if(!jog.esq&&!jog.dir&&!J.est){const k=Math.min(1,dt*2.5);J.cx-=J.cx*k;J.cy-=J.cy*k}
 if(!J.est)J.ext=.45;
 const si=S.selInfo;
 if(si&&S.selIdx===jog.i){
  if(J.trava)J.yaw=si[2];
  else J.yaw=si[2]+lim(wrapA(J.yaw-si[2]),-1.2,1.2);
  if(now-jog.envio>30){jog.envio=now;W.postMessage({jog:{i:jog.i,J:{...J}}})}
  cam.x=si[0];cam.z=si[1];
  const alvo=(J.trava?si[2]:J.yaw)+Math.PI;if(jog.yawCam==null)jog.yawCam=alvo;
  jog.yawCam+=wrapA(alvo-jog.yawCam)*Math.min(1,dt*(J.trava?5:14));cam.yaw=jog.yawCam;
 }
}
{const vista0=vista;vista=function(){jogQuadro();vista0()}}
