'use strict';
// Mandar num grupo: escolher homens e dizer para onde vão. Quem anda, para, luta ou desobedece é a simulação (ordenar() em caixa.js).
// Botão Grupo (ou tecla G) liga o modo: arrastar cerca homens com um retângulo · clicar num soldado pega o grupo inteiro dele ·
// com um grupo escolhido, clicar no chão ou num inimigo manda ir até lá. Fora do modo, Shift + arrastar também cerca.
// Clique direito sem arrastar sempre manda o grupo escolhido (arrastar com o direito continua girando a visão; o do meio move o campo).
const grp={modo:false,sel:[],time:-1,caixa:null,dir:null,sinal:null};
const grpDica=document.createElement('div');grpDica.id='dicaGrupo';grpDica.hidden=true;grpDica.setAttribute('role','status');document.body.append(grpDica);
{const st=document.createElement('style');st.textContent='#dicaGrupo{position:fixed;left:50%;bottom:64px;transform:translateX(-50%);background:#1e1b17eb;color:#f5e9cf;border:1px solid #857352;border-radius:10px;padding:7px 12px;font:14px/1.4 system-ui;pointer-events:none;text-align:center;max-width:88vw}#dicaGrupo[hidden]{display:none}#grupo[aria-pressed=true]{background:#6a5428}body.modoGrupo #c{cursor:crosshair}';document.head.append(st)}
function grpAtualiza(){
 const b=idUI('grupo'),n=grp.sel.length;b.setAttribute('aria-pressed',String(grp.modo));document.body.classList.toggle('modoGrupo',grp.modo);
 grpDica.hidden=!grp.modo&&!n;
 grpDica.textContent=n?n+(n>1?' homens':' homem')+(grp.modo?' · clique no destino':' · clique direito no destino')
  :'Arraste para cercar homens, ou clique num deles para pegar o grupo todo';
 globalThis.visualMudou=true;
}
function grpEscolhe(ids){grp.sel=ids;grp.time=ids.length?S.grupo[ids[0]]&1:-1;grpAtualiza()}
function grpModo(v){grp.modo=v;grp.caixa=null;if(!v)grpEscolhe([]);else grpAtualiza()}
// ponto do chão debaixo do cursor (câmera ortográfica: o raio anda na direção da vista)
function chaoEm(x,y){const r=cv.getBoundingClientRect(),a=((x-r.left)/r.width*2-1)*halfW,b=(1-(y-r.top)/r.height*2)*halfH;
 const p=[0,1,2].map(k=>camE[k]+camR[k]*a+camU[k]*b),t=-p[1]/camF[1];return[p[0]+camF[0]*t,p[2]+camF[2]*t]}
function naTela(i){const r=cv.getBoundingClientRect(),q=proj([S.pos[i*3],S.pos[i*3+2]?.22:.95,S.pos[i*3+1]]);return[q[0]*r.width/cv.width+r.left,q[1]*r.height/cv.height+r.top]}
function grpManda(x,y){
 if(!grp.sel.length||!S||S.resultado)return;
 const p=chaoEm(x,y);W.postMessage({ordem:{ids:grp.sel,x:p[0],z:p[1]}});grp.sinal={p,t:performance.now()};globalThis.visualMudou=true;
}
function grpCerca(c){
 const x0=Math.min(c.x0,c.x),x1=Math.max(c.x0,c.x),y0=Math.min(c.y0,c.y),y1=Math.max(c.y0,c.y),lado=[[],[]];
 for(let i=0;i<S.n;i++){if(S.pos[i*3+2])continue;const q=naTela(i);if(q[0]>=x0&&q[0]<=x1&&q[1]>=y0&&q[1]<=y1)lado[S.grupo[i]&1].push(i)}
 grpEscolhe(lado[1].length>lado[0].length?lado[1]:lado[0]);   // pegou os dois lados: fica o que tem mais homens
}
function grpClica(x,y){
 let b=-1,bd=29;for(let i=0;i<S.n;i++){if(S.pos[i*3+2])continue;const q=naTela(i),d=Math.hypot(q[0]-x,q[1]-y);if(d<bd){b=i;bd=d}}
 if(grp.sel.length&&(b<0||(S.grupo[b]&1)!==grp.time)){grpManda(x,y);return}
 if(b<0)return;
 const g=S.grupo[b],ids=[];for(let i=0;i<S.n;i++)if(S.grupo[i]===g&&!S.pos[i*3+2])ids.push(i);grpEscolhe(ids);
}
addEventListener('pointerdown',e=>{
 if(jog.i>=0||e.target!==cv||!S||!VP)return;
 if(e.button===2){grp.dir=[e.clientX,e.clientY];return}
 if(grp.caixa){const c=grp.caixa;grp.caixa=null;toques.set(c.id,[c.x,c.y]);globalThis.visualMudou=true;return}   // segundo dedo: volta a ser zoom
 if(e.button!==0||toques.size||!grp.modo&&!e.shiftKey)return;
 e.stopPropagation();e.preventDefault();cv.setPointerCapture(e.pointerId);
 grp.caixa={id:e.pointerId,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,arrasta:false};
},true);
addEventListener('pointermove',e=>{
 const d=grp.dir;if(d&&Math.hypot(e.clientX-d[0],e.clientY-d[1])>5)grp.dir=null;
 const c=grp.caixa;if(!c||c.id!==e.pointerId)return;e.stopPropagation();
 c.x=e.clientX;c.y=e.clientY;if(Math.hypot(c.x-c.x0,c.y-c.y0)>5)c.arrasta=true;globalThis.visualMudou=true;
},true);
addEventListener('pointerup',e=>{
 if(e.button===2){const d=grp.dir;grp.dir=null;if(d&&jog.i<0&&e.target===cv)grpManda(e.clientX,e.clientY);return}
 const c=grp.caixa;if(!c||c.id!==e.pointerId)return;e.stopPropagation();grp.caixa=null;globalThis.visualMudou=true;
 if(jog.i>=0||!S)return;if(c.arrasta)grpCerca(c);else grpClica(c.x,c.y);
},true);
addEventListener('pointercancel',()=>{grp.caixa=grp.dir=null;globalThis.visualMudou=true},true);
addEventListener('keydown',e=>{if(jog.i>=0||e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||e.repeat)return;
 if(e.key==='Escape')grpModo(false);else if(e.key.toLowerCase()==='g'&&!e.ctrlKey&&!e.metaKey)grpModo(!grp.modo)});
idUI('grupo').onclick=e=>{grpModo(!grp.modo);e.currentTarget.blur()};
// batalha recomeçada: os números passam a ser de outros homens
{const antes=recomeca;recomeca=function(){antes();grp.sinal=null;if(grp.sel.length)grpEscolhe([])}}

// na tela: um anel no chão sob cada escolhido, o caminho e a bandeirola do destino
function grpDesenha(){
 if(!S||!VP||jog.i>=0)return;
 if(grp.sel.some(i=>i>=S.n||S.pos[i*3+2])){grp.sel=grp.sel.filter(i=>i<S.n&&!S.pos[i*3+2]);if(!grp.sel.length)grp.time=-1;grpAtualiza()}
 const now=performance.now(),sn=grp.sinal&&now-grp.sinal.t<700?grp.sinal:null;if(!grp.sel.length&&!grp.caixa&&!sn)return;
 if(!S.selInfo){if(ov.width!==cv.width||ov.height!==cv.height){ov.width=cv.width;ov.height=cv.height}ox2.clearRect(0,0,ov.width,ov.height);marcou=true}
 const k=cv.width/cv.getBoundingClientRect().width,m=cv.width/(2*halfW),ry=Math.sin(cam.pitch);
 ox2.save();ox2.lineWidth=1.5*k;ox2.strokeStyle='#ffe28a';
 if(grp.sel.length){
  const r=.36*m;ox2.globalAlpha=.85;ox2.beginPath();
  for(const i of grp.sel){const q=proj([S.pos[i*3],0,S.pos[i*3+1]]);if(q[0]<-r||q[1]<-r||q[0]>cv.width+r||q[1]>cv.height+r)continue;ox2.moveTo(q[0]+r,q[1]);ox2.ellipse(q[0],q[1],r,r*ry,0,0,7)}
  ox2.stroke();
  const meus=new Set(grp.sel.map(i=>S.grupo[i]));
  for(const o of S.ordens){if(!meus.has(o[0])||o[5])continue;const a=proj([o[1],0,o[2]]),b=proj([o[3],0,o[4]]);
   ox2.setLineDash([6*k,5*k]);ox2.beginPath();ox2.moveTo(a[0],a[1]);ox2.lineTo(b[0],b[1]);ox2.stroke();ox2.setLineDash([]);
   ox2.beginPath();ox2.moveTo(b[0],b[1]);ox2.lineTo(b[0],b[1]-22*k);ox2.lineTo(b[0]+13*k,b[1]-17*k);ox2.lineTo(b[0],b[1]-12*k);ox2.fillStyle='#ffe28a';ox2.fill();ox2.stroke()}
 }
 if(sn){const q=proj([sn.p[0],0,sn.p[1]]),u=(now-sn.t)/700,r=(4+18*u)*k;ox2.globalAlpha=1-u;ox2.beginPath();ox2.ellipse(q[0],q[1],r,r*ry,0,0,7);ox2.stroke();globalThis.visualMudou=true}
 const c=grp.caixa;if(c&&c.arrasta){const b=cv.getBoundingClientRect();ox2.globalAlpha=1;ox2.fillStyle='rgba(255,226,138,.12)';
  const R=[(Math.min(c.x0,c.x)-b.left)*k,(Math.min(c.y0,c.y)-b.top)*k,Math.abs(c.x-c.x0)*k,Math.abs(c.y-c.y0)*k];ox2.fillRect(...R);ox2.strokeRect(...R)}
 ox2.restore();
}
{const antes=overlay;overlay=function(){antes();grpDesenha()}}
