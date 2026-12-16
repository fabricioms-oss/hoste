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
 const linhas=[(f.team?'França':'Inglaterra')+' · '+f.papel+' · '+f.estado+(f.equipamento?' · '+f.equipamento:''),
  ...(f.movimento?[f.movimento+' · Experiência '+pc(f.experiencia??.5)]:[]),
  'Fôlego '+pc(f.folego)+' · Medo '+pc(f.medo)+' · Coragem '+pc(f.coragem),
  ...(f.animo?[(f.animo.furia>.3?'Fúria '+pc(f.animo.furia):'Raiva '+pc(f.animo.raiva))+
   ' · Alerta '+pc(f.animo.alerta)+' · Autocontrole '+pc(f.animo.controle)]:[]),
  'Fadiga · braços '+pc(f.fadiga?.bracos||0)+' · pernas '+pc(f.fadiga?.pernas||0),
  'Equilíbrio '+pc(f.equilibrio)+(f.disciplina!=null?' · Disciplina '+pc(f.disciplina):''),
  'Sangue '+pc(f.sangue)+(f.litrosIniciais?' · '+(f.sangue*f.litrosIniciais).toFixed(2).replace('.',',')+' de '+f.litrosIniciais.toFixed(2).replace('.',',')+' L':'')+(f.sangrando?' · Sangrando':''),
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
 const fim=S.resultado;
 const resumo=fim?(fim[0]<0?'Sem vencedor':(fim[0]?'França':'Inglaterra')+' venceu · '+fim[1]+'/'+fim[2]+' reunidos'):S.n+' soldados · '+Math.floor(S.tempo)+' s';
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

// O rascunho só chega à simulação ao aplicar os dois lados.
{
 const tipos=['Acha','Espada','Faca (adaga)','Malho'];
 const grupos=['Vermelhos','Azuis'].map((lado,t)=>{
  const bloco=document.createElement('fieldset');
  bloco.innerHTML=`<legend>${lado}</legend><select aria-label="Modelo dos ${lado}">
   <option value="">Personalizado</option><option value="mix">Mistura igual</option>
   ${tipos.map((nome,i)=>`<option value="${i}">Só ${nome.toLowerCase()}</option>`).join('')}
   </select><div class="cotas">${tipos.map(nome=>`<label>${nome} %
    <input type="number" inputmode="numeric" min="0" max="100" step="1" required></label>`).join('')}</div>
   <output aria-live="polite"></output>`;
  idUI('grupos').append(bloco);
  const seletor=bloco.querySelector('select'),campos=[...bloco.querySelectorAll('input')],total=bloco.querySelector('output');
  const ler=()=>campos.map(c=>c.valueAsNumber);
  function validar(){
   const soma=ler().reduce((a,b)=>a+b,0);
   const ok=soma===100&&campos.every(c=>c.validity.valid);
   total.textContent=Number.isFinite(soma)?'Total '+soma+'%'+(ok?' ✓':' · ajuste para 100%'):'Preencha todos os campos';
   total.classList.toggle('erro',!ok);
   return ok;
  }
  function definir(valores){
   campos.forEach((c,i)=>c.value=valores[i]);
   seletor.value=valores.every(v=>v===25)?'mix':valores.includes(100)&&valores.filter(Boolean).length===1?String(valores.indexOf(100)):'';
   validar();
  }
  for(const campo of campos)campo.oninput=()=>{seletor.value='';validar()};
  seletor.onchange=()=>{
   const v=seletor.value;
   if(v!=='')definir(tipos.map((_,i)=>v==='mix'?25:i===Number(v)?100:0));
  };
  definir([100,0,0,0]);
  return {ler,definir,validar};
 });
 idUI('copiar').onclick=()=>{if(grupos[0].validar())grupos[1].definir(grupos[0].ler())};
 function aplicar(composicao){
  for(const k of ['arqueiros','flechas'])idUI('s_'+k).disabled=!!composicao;
  sangueLimpa();W.postMessage({P:{composicao},reset:true});
  idUI('situacao').textContent=composicao?'Composição fixa ativa':'Padrão ativo';
 }
 idUI('aplicar').onclick=()=>{
  if(grupos.every(g=>g.validar()))aplicar(grupos.map(g=>g.ler()));
  else idUI('situacao').textContent='Confira os totais. A batalha continua sem alterações.';
 };
 idUI('padrao').onclick=()=>{grupos.forEach(g=>g.definir([100,0,0,0]));aplicar(null)};
}
