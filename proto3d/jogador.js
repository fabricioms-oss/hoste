'use strict';
// Controlar um soldado (inspirado no controle de Half Sword): o mouse leva as mãos e a arma; quem decide a velocidade
// do golpe é o quanto você mexe o mouse, limitado pela força, fôlego e ferimentos do homem (a física está em caixa.js).
// Mouse: posição da arma (levar ao canto da tela gira o corpo) · botão esquerdo segurado: ponta à frente (estocada)
// botão direito ou F: lâmina ↔ martelo · W A S D: andar · Shift: correr · Q E: girar · T: assumir/soltar · Esc: solta o mouse
const jog={i:-1,J:{cx:0,cy:0,est:false,mart:false,mx:0,mz:0,corre:false,yaw:0},teclas:new Set(),envio:0,yawCam:null,ultimo:0};
const jogHud=document.createElement('div');
jogHud.id='jogHud';
jogHud.style.cssText='position:fixed;left:50%;bottom:14px;transform:translateX(-50%);background:rgba(0,0,0,.6);color:#eee;font:12px monospace;padding:6px 10px;border-radius:6px;display:none;pointer-events:none;text-align:center;line-height:1.5;z-index:5;white-space:pre';
document.body.append(jogHud);
const jogMira=document.createElement('canvas');jogMira.width=jogMira.height=64;jogMira.style.cssText='display:block;margin:4px auto 0';
const jogTexto=document.createElement('div');jogHud.append(jogTexto,jogMira);
const jmx=jogMira.getContext('2d');
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));

function jogAssumir(i){
 if(i<0||!S){jogSoltar();return}
 jog.i=i;jog.ultimo=performance.now();jog.J.cx=0;jog.J.cy=0;jog.J.est=false;jog.yawCam=null;
 if(S.selInfo&&S.selIdx===i)jog.J.yaw=S.selInfo[2];
 cam.zoom=Math.min(cam.zoom,3.2);
 jogHud.style.display='block';idUI('controlar').textContent='Soltar';idUI('controlar').setAttribute('aria-pressed','true');
 W.postMessage({jog:{i,J:{...jog.J}}});
}
function jogSoltar(){
 if(jog.i>=0)W.postMessage({jog:{i:-1}});
 jog.i=-1;jogHud.style.display='none';
 idUI('controlar').textContent='Controlar';idUI('controlar').setAttribute('aria-pressed','false');
 if(document.pointerLockElement===cv)document.exitPointerLock();
}
idUI('controlar').onclick=()=>{if(jog.i>=0)jogSoltar();else if(S&&S.selIdx>=0)jogAssumir(S.selIdx)};

// cursor virtual: com o mouse preso (pointer lock) soma o movimento; solto, usa a posição na tela
function jogCursor(dx,dy){const J=jog.J;J.cx+=dx;J.cy+=dy;
 if(J.cx>1){jogGira(-(J.cx-1)*1.6);J.cx=1}else if(J.cx<-1){jogGira((-1-J.cx)*1.6);J.cx=-1}
 J.cy=Math.max(-1,Math.min(1,J.cy))}
function jogGira(d){const J=jog.J,real=S&&S.selInfo?S.selInfo[2]:J.yaw;J.yaw=real+Math.max(-.9,Math.min(.9,wrapA(J.yaw+d-real)))}
addEventListener('pointerdown',e=>{if(jog.i<0||e.target!==cv)return;e.stopPropagation();e.preventDefault();
 if(document.pointerLockElement!==cv&&e.pointerType==='mouse'){cv.requestPointerLock?.();return}
 if(e.button===0)jog.J.est=true;else if(e.button===2)jog.J.mart=!jog.J.mart},true);
addEventListener('pointerup',e=>{if(jog.i<0)return;if(e.button===0)jog.J.est=false;if(e.target===cv)e.stopPropagation()},true);
addEventListener('pointermove',e=>{if(jog.i<0)return;
 if(document.pointerLockElement===cv){jogCursor(e.movementX/260,-e.movementY/260);e.stopPropagation();return}
 if(e.target!==cv)return;e.stopPropagation();
 const cx=(e.clientX-innerWidth/2)/(innerWidth*.32),cy=-(e.clientY-innerHeight*.5)/(innerHeight*.36);
 jog.J.cy=Math.max(-1,Math.min(1,cy));jog.J.cx=Math.max(-1,Math.min(1,cx));
 if(Math.abs(cx)>1)jog.giroBorda=-(cx-Math.sign(cx))*1.2;else jog.giroBorda=0},true);
cv.addEventListener('contextmenu',e=>{if(jog.i>=0)e.preventDefault()});
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;const k=e.key.toLowerCase();
 if(k==='t'){if(jog.i>=0)jogSoltar();else if(S&&S.selIdx>=0)jogAssumir(S.selIdx);return}
 if(jog.i<0)return;
 if(k==='f')jog.J.mart=!jog.J.mart;
 if('wasdqe'.includes(k)&&k.length===1){jog.teclas.add(k);e.stopImmediatePropagation()}
 if(e.key==='Shift')jog.J.corre=true},true);
addEventListener('keyup',e=>{const k=e.key.toLowerCase();jog.teclas.delete(k);if(e.key==='Shift')jog.J.corre=false});
addEventListener('blur',()=>{jog.teclas.clear();jog.J.est=false;jog.J.corre=false});

function jogQuadro(){
 if(jog.i<0)return;
 if(!S||S.jogIdx<0&&performance.now()-jog.ultimo>800){jogSoltar();return}
 if(S.jogIdx>=0)jog.ultimo=performance.now();
 const now=performance.now(),dt=Math.min(.1,(now-(jog.t||now))/1000);jog.t=now;const J=jog.J,t=jog.teclas;
 J.mx=(t.has('d')?1:0)-(t.has('a')?1:0);J.mz=(t.has('w')?1:0)-(t.has('s')?1:0);
 if(t.has('q'))jogGira(1.8*dt);if(t.has('e'))jogGira(-1.8*dt);
 if(jog.giroBorda&&document.pointerLockElement!==cv)jogGira(jog.giroBorda*dt);
 if(now-jog.envio>30){jog.envio=now;W.postMessage({jog:{i:jog.i,J:{...J}}})}
 const si=S.selInfo;
 if(si&&S.selIdx===jog.i){
  cam.x=si[0];cam.z=si[1];
  const alvo=si[2]+Math.PI;if(jog.yawCam==null)jog.yawCam=alvo;
  jog.yawCam+=wrapA(alvo-jog.yawCam)*Math.min(1,dt*4);cam.yaw=jog.yawCam;
  const caido=si[3],folego=Math.round((si[4]||0)*100);
  const txt=`${caido?'NO CHÃO':'você'} · fôlego ${folego}% · ${J.est?'ESTOCADA':J.mart?'martelo':'lâmina'}${J.corre?' · correndo':''}\nmouse: arma (canto gira) · esq.: ponta · dir./F: martelo · WASD · Shift · Q/E · T: soltar`;
  if(jogTexto.textContent!==txt)jogTexto.textContent=txt;
 }
 // mira: onde o mouse está pedindo a arma
 jmx.clearRect(0,0,64,64);jmx.strokeStyle='#888';jmx.strokeRect(4.5,4.5,55,55);
 jmx.fillStyle=J.est?'#ffd84a':'#fff';jmx.beginPath();jmx.arc(32+J.cx*27,32-J.cy*27,4,0,7);jmx.fill();
}
{const vista0=vista;vista=function(){jogQuadro();vista0()}}
