'use strict';
// Mandar num grupo: escolher homens e dizer para onde vão. Quem anda, para, luta ou desobedece é a simulação (ordenar() em caixa.js).
// Botão Grupo (ou tecla G) liga o modo: arrastar cerca homens com um retângulo · clicar num soldado pega o grupo inteiro dele ·
// com um grupo escolhido, clicar no chão ou num inimigo manda ir até lá. Fora do modo, Shift + arrastar também cerca.
// Com homens escolhidos aparece a barra de comandos: Mover, Atacar, Defender, Parede, Falange (teclas 1 a 5). Sem escolha, dá para pegar um lado inteiro ou todos.
// Clique direito sem arrastar sempre manda o grupo escolhido (arrastar com o direito continua girando a visão; o do meio move o campo).
const grp={modo:false,sel:[],time:-1,caixa:null,dir:null,sinal:null};
const grpDica=document.createElement('div');grpDica.id='dicaGrupo';grpDica.hidden=true;grpDica.setAttribute('role','status');document.body.append(grpDica);
{const st=document.createElement('style');st.textContent='#dicaGrupo{position:fixed;left:50%;bottom:112px;transform:translateX(-50%);background:#1e1b17eb;color:#f5e9cf;border:1px solid #857352;border-radius:10px;padding:7px 12px;font:14px/1.4 system-ui;pointer-events:none;text-align:center;max-width:88vw}#dicaGrupo[hidden]{display:none}#grupo[aria-pressed=true]{background:#6a5428}body.modoGrupo #c{cursor:crosshair}#comandos{position:fixed;left:50%;bottom:62px;transform:translateX(-50%);display:flex;gap:6px;padding:6px;background:#1e1b17eb;border:1px solid #857352;border-radius:10px;max-width:96vw;box-sizing:border-box}#comandos[hidden],#comandos button[hidden]{display:none}#comandos button{margin:0;padding:8px 12px;min-height:36px;font:14px/1.2 system-ui;color:#f5e9cf;background:#33291c;border:1px solid #6b5a3c;border-radius:7px;cursor:pointer;white-space:nowrap}#comandos button:hover:not(:disabled){background:#4a3b25}#comandos button:disabled{opacity:.4;cursor:default}#comandos button[aria-pressed=true]{background:#8a6a2c;border-color:#ffe28a}@media(max-width:560px){#comandos{gap:3px;padding:4px}#comandos button{padding:8px 7px;font-size:12px}}';document.head.append(st)}
// barra de comandos do grupo escolhido
const CMD=[['mover','Mover','Clique depois no destino (1)'],['ataca','Atacar','Cada homem procura um inimigo e dá a volta se a frente estiver cheia (2)'],
 ['defende','Defender','Fica no lugar e luta com quem chegar, sem perseguir (3)'],['parede','Parede','Ombro a ombro, sem ceder o lugar (4)'],
 ['falange','Falange','Lança e escudo: fileiras cerradas, lanças apontadas para a frente, sem ceder o lugar (5)']],LADOS=[['0','Vermelhos'],['1','Azuis'],['2','Todos']];
const cmdBarra=document.createElement('div');cmdBarra.id='comandos';cmdBarra.hidden=true;cmdBarra.setAttribute('role','toolbar');cmdBarra.setAttribute('aria-label','Comandos do grupo');document.body.append(cmdBarra);
for(const[k,n,t]of[...LADOS.map(([k,n])=>[k,n,'Escolher '+n.toLowerCase()]),...CMD]){const b=document.createElement('button');b.type='button';b.dataset.k=k;b.textContent=n;b.title=t;b.onclick=()=>{b.blur();grpComando(k)};cmdBarra.append(b)}
let destinoPendente=false,ordemDada=null;   // ordemDada: mostra o botão aceso já no clique, até o retrato da simulação confirmar
function grpComando(k){
 if(!S||jog.i>=0)return;
 if(LADOS.some(l=>l[0]===k)){const ids=[];for(let i=0;i<S.n;i++)if(!S.pos[i*3+2]&&(k==='2'||(S.grupo[i]&1)===+k))ids.push(i);grpEscolhe(ids);return}
 if(!grp.sel.length||S.resultado)return;
 if(k==='mover'){if(grp.time<0)return;destinoPendente=!destinoPendente;grpAtualiza();return}
 destinoPendente=false;W.postMessage({ordem:{ids:grp.sel,tipo:k}});ordemDada={k,t:performance.now()};grpAtualiza();
}
// a postura em curso, se todos os escolhidos estão na mesma
function grpPostura(){if(!S||!grp.sel.length)return'';const o=new Map(S.ordens.map(o=>[o[0],o[6]]));let k=null;for(const i of grp.sel){const q=o.get(S.grupo[i])||'';if(k===null)k=q;else if(k!==q)return''}return k}
function grpBotoes(){
 const n=grp.sel.length,ver=(grp.modo||n>0)&&jog.i<0;cmdBarra.hidden=!ver;if(!ver)return;
 const p=ordemDada&&performance.now()-ordemDada.t<900?ordemDada.k:grpPostura(),fim=!!(S&&S.resultado);
 for(const b of cmdBarra.children){const k=b.dataset.k,lado=k<'3';b.hidden=lado?n>0:!n;b.disabled=!lado&&(fim||k==='mover'&&grp.time<0);b.setAttribute('aria-pressed',String(k==='mover'?destinoPendente:!lado&&k===p))}
}
function grpAtualiza(){
 const b=idUI('grupo'),n=grp.sel.length;b.setAttribute('aria-pressed',String(grp.modo));document.body.classList.toggle('modoGrupo',grp.modo);
 grpDica.hidden=!grp.modo&&!n;
 grpDica.textContent=n?n+(n>1?' homens':' homem')+(destinoPendente?' · clique no destino':grp.time<0?' dos dois lados':grp.modo?' · escolha um comando ou clique no destino':' · clique direito no destino')
  :'Arraste para cercar homens, clique num deles para pegar o grupo todo, ou escolha um lado';
 grpBotoes();
 globalThis.visualMudou=true;
}
function grpEscolhe(ids){grp.sel=ids;grp.time=ids.length&&ids.every(i=>(S.grupo[i]&1)===(S.grupo[ids[0]]&1))?S.grupo[ids[0]]&1:-1;destinoPendente=false;ordemDada=null;grpAtualiza()}
function grpModo(v){grp.modo=v;grp.caixa=null;if(!v)grpEscolhe([]);else grpAtualiza()}
// ponto do chão debaixo do cursor (câmera ortográfica: o raio anda na direção da vista)
function chaoEm(x,y){const r=cv.getBoundingClientRect(),a=((x-r.left)/r.width*2-1)*halfW,b=(1-(y-r.top)/r.height*2)*halfH;
 const p=[0,1,2].map(k=>camE[k]+camR[k]*a+camU[k]*b),t=-p[1]/camF[1];return[p[0]+camF[0]*t,p[2]+camF[2]*t]}
function naTela(i){const r=cv.getBoundingClientRect(),q=proj([S.pos[i*3],S.pos[i*3+2]?.22:.95,S.pos[i*3+1]]);return[q[0]*r.width/cv.width+r.left,q[1]*r.height/cv.height+r.top]}
function grpManda(x,y){
 if(!grp.sel.length||!S||S.resultado||grp.time<0)return;   // com os dois lados escolhidos não há um destino só
 const p=chaoEm(x,y);W.postMessage({ordem:{ids:grp.sel,x:p[0],z:p[1]}});grp.sinal={p,t:performance.now()};destinoPendente=false;grpAtualiza();
}
function grpCerca(c){
 const x0=Math.min(c.x0,c.x),x1=Math.max(c.x0,c.x),y0=Math.min(c.y0,c.y),y1=Math.max(c.y0,c.y),lado=[[],[]];
 for(let i=0;i<S.n;i++){if(S.pos[i*3+2])continue;const q=naTela(i);if(q[0]>=x0&&q[0]<=x1&&q[1]>=y0&&q[1]<=y1)lado[S.grupo[i]&1].push(i)}
 grpEscolhe(lado[1].length>lado[0].length?lado[1]:lado[0]);   // pegou os dois lados: fica o que tem mais homens
}
function grpClica(x,y){
 let b=-1,bd=29;for(let i=0;i<S.n;i++){if(S.pos[i*3+2])continue;const q=naTela(i),d=Math.hypot(q[0]-x,q[1]-y);if(d<bd){b=i;bd=d}}
 if(destinoPendente){grpManda(x,y);return}
 if(grp.sel.length&&grp.time>=0&&(b<0||(S.grupo[b]&1)!==grp.time)){grpManda(x,y);return}
 if(b<0)return;
 const g=S.grupo[b],ids=[];for(let i=0;i<S.n;i++)if(S.grupo[i]===g&&!S.pos[i*3+2])ids.push(i);grpEscolhe(ids);
}
addEventListener('pointerdown',e=>{
 if(jog.i>=0||e.target!==cv||!S||!VP)return;
 if(e.button===2){grp.dir=[e.clientX,e.clientY];return}
 if(grp.caixa){const c=grp.caixa;grp.caixa=null;toques.set(c.id,[c.x,c.y]);globalThis.visualMudou=true;return}   // segundo dedo: volta a ser zoom
 if(e.button!==0||toques.size||!grp.modo&&!e.shiftKey&&!destinoPendente)return;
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
 if(e.key==='Escape')grpModo(false);else if(e.key>='1'&&e.key<='5'&&grp.sel.length&&!e.ctrlKey&&!e.metaKey&&!e.altKey)grpComando(CMD[e.key-1][0]);else if(e.key.toLowerCase()==='g'&&!e.ctrlKey&&!e.metaKey)grpModo(!grp.modo)});
idUI('grupo').onclick=e=>{grpModo(!grp.modo);e.currentTarget.blur()};
// batalha recomeçada: os números passam a ser de outros homens
{const antes=recomeca;recomeca=function(){antes();grp.sinal=null;if(grp.sel.length)grpEscolhe([])}}

// na tela: um anel no chão sob cada escolhido, o caminho e a bandeirola do destino
function grpDesenha(){
 grpBotoes();
 if(!S||!VP||jog.i>=0)return;
 if(grp.sel.some(i=>i>=S.n||S.pos[i*3+2])){grp.sel=grp.sel.filter(i=>i<S.n&&!S.pos[i*3+2]);if(!grp.sel.length)grp.time=-1;grpAtualiza()}
 const now=performance.now(),sn=grp.sinal&&now-grp.sinal.t<700?grp.sinal:null;if(!grp.sel.length&&!grp.caixa&&!sn)return;
 if(!S.selInfo){if(ov.width!==cv.width||ov.height!==cv.height){ov.width=cv.width;ov.height=cv.height}ox2.clearRect(0,0,ov.width,ov.height);marcou=true}
 const k=cv.width/cv.getBoundingClientRect().width,m=cv.width/(2*halfW),ry=Math.sin(cam.pitch);
 ox2.save();ox2.lineWidth=1.5*k;ox2.strokeStyle=grpPostura()==='ataca'?'#ff8a5c':'#ffe28a';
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
