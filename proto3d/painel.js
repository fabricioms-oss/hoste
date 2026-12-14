'use strict';
const idUI=k=>document.getElementById(k),toques=new Map();
let seguir=false,toque=null;
const pc=v=>Math.round(100*Math.max(0,Math.min(1,v)))+'%';
function exibirFicha(){
 const f=S.ficha,box=idUI('ficha');
 box.hidden=!f;
 if(!f){seguir=false;return}
 idUI('pessoa').textContent=f.nome+'  #'+(S.selIdx+1);
 const locais={cab:'cabeça',tro:'tronco',bD:'braço D',bE:'braço E',pD:'perna D',pE:'perna E'};
 const feridas=Object.entries(f.feridas).filter(([,v])=>v>0).map(([k,v])=>locais[k]+' '+pc(v));
 const linhas=[(f.team?'França':'Inglaterra')+' · '+f.papel+' · '+f.estado,
  'Fôlego '+pc(f.folego)+' · Medo '+pc(f.medo)+' · Coragem '+pc(f.coragem),
  'Fadiga · braços '+pc(f.fadiga?.bracos||0)+' · pernas '+pc(f.fadiga?.pernas||0),
  'Equilíbrio '+pc(f.equilibrio)+(f.disciplina!=null?' · Disciplina '+pc(f.disciplina):''),
  'Sangue '+pc(f.sangue)+(f.sangrando?' · Sangrando':''),
  ...(feridas.length?[feridas.join(' · ')]:[]),
  'Derrubou '+f.quedas+' · Matou '+f.mortes,...f.diario];
 const texto=linhas.join('\n');
 if(idUI('dados').textContent!==texto)idUI('dados').textContent=texto;
}
function selecionar(i){
 seguir=false;W.postMessage({sel:i});
 idUI('ficha').scrollTop=0;
}
function apontar(x,y){
 if(!S||!VP)return;
 const rect=cv.getBoundingClientRect();
 let b=-1,bd=29;
 for(let i=0;i<S.n;i++){
  const q=proj([S.pos[i*3],S.pos[i*3+2]?.22:.95,S.pos[i*3+1]]);
  const dx=q[0]*rect.width/cv.width+rect.left-x,dy=q[1]*rect.height/cv.height+rect.top-y;
  const d=Math.hypot(dx,dy);
  if(d<bd){b=i;bd=d}
 }
 selecionar(b);
}
function zoom(k){cam.zoom=Math.min(180,Math.max(1.65,cam.zoom*k))}
function campo(){
 if(!S)return;
 let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity;
 for(let i=0;i<S.n;i++){
  const x=S.pos[3*i],z=S.pos[3*i+1];
  a=Math.min(x,a);b=Math.max(x,b);c=Math.min(z,c);d=Math.max(z,d);
 }
 seguir=false;cam.x=(a+b)/2;cam.z=(c+d)/2;
 const co=Math.abs(Math.cos(cam.yaw)),si=Math.abs(Math.sin(cam.yaw));
 cam.zoom=.58*Math.max(((b-a)*co+(d-c)*si+2)*innerHeight/innerWidth,(d-c)*co+(b-a)*si+3);
}
function vista(){
 if(!S)return;
 if(seguir&&S.selInfo){cam.x=S.selInfo[0];cam.z=S.selInfo[1]}
 // qualidade máxima em qualquer zoom (regra do Fabricio): a caixa de areia não troca de malha pela distância
 idUI('seguir').textContent=seguir?'Soltar':'Seguir';
 const resumo=S.n+' soldados · '+Math.floor(S.tempo)+' s';
 if(idUI('resumo').textContent!==resumo)idUI('resumo').textContent=resumo;
}
idUI('seguir').onclick=()=>{seguir=!seguir;if(seguir)cam.zoom=2.65};
idUI('fechar').onclick=()=>selecionar(-1);
idUI('campo').onclick=campo;
idUI('mais').onclick=()=>zoom(.65);
idUI('menos').onclick=()=>zoom(1.55);
idUI('pausa').onclick=()=>idUI('bPa').click();
idUI('busca').onsubmit=e=>{
 e.preventDefault();const n=idUI('numero');n.blur();
 if(S&&n.valueAsNumber<=S.n){selecionar(n.valueAsNumber-1);seguir=true;cam.zoom=2.65}
};
cv.onpointerdown=e=>{
 cv.setPointerCapture(e.pointerId);
 toques.set(e.pointerId,[e.clientX,e.clientY]);toque=toques.size===1?[e.clientX,e.clientY]:null;
};
cv.onpointermove=e=>{
 const p=toques.get(e.pointerId);if(!p)return;
 const x=e.clientX,y=e.clientY;
 if(toques.size===2){
  const q=[...toques.values()].find(o=>o!==p);
  zoom(Math.hypot(q[0]-p[0],q[1]-p[1])/Math.max(1,Math.hypot(q[0]-x,q[1]-y)));
 }else if(!toque||Math.hypot(x-toque[0],y-toque[1])>5){
  seguir=false;toque=null;pan(x-p[0],y-p[1]);
 }
 toques.set(e.pointerId,[x,y]);
};
cv.onpointerup=e=>{toques.delete(e.pointerId);if(toque)apontar(...toque);toque=null};
cv.onpointercancel=e=>{toques.delete(e.pointerId);toque=null};
cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0012))},{passive:false});
