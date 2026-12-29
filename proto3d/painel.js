'use strict';
const idUI=k=>document.getElementById(k),toques=new Map();
let seguir=false,toque=null;
const pc=v=>Math.round(100*Math.max(0,Math.min(1,v)))+'%';
const secoesFicha=[...document.querySelectorAll('#ficha nav button')];
let secaoFicha=0,ultimoSoldado=-1,ultimaLista='';
function textoFicha(id,valor){
 const el=idUI(id);
 if(el.textContent!==valor)el.textContent=valor;
}
function abrirSecao(i){
 secaoFicha=i;ultimaLista='';
 secoesFicha.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
 idUI('ficha').scrollTop=0;
 idUI('dados').innerHTML=i===2?
  '<div class="grade"><div>Derrubou <strong id="quedasFicha"></strong></div><div>Matou <strong id="mortesFicha"></strong></div></div><ol id="eventos"></ol>':
  '<div class="grade"></div><div class="nota" id="notaFicha"></div>';
 if(i!==2){
  const grade=idUI('dados').firstElementChild;
  for(const chave of i===0?['sangue','folego','equilibrio','bracos','pernas']:['experiencia','disciplina','medo','coragem','raiva','alerta','controle','pressao']){
   const item=document.createElement('div');
   item.className=chave;item.id='valor-'+chave;
   item.innerHTML='<div class="medida"><span></span><strong></strong></div><div class="trilho" aria-hidden="true"><i></i></div>';
   grade.append(item);
  }
 }
}
secoesFicha.forEach((b,i)=>b.onclick=()=>{abrirSecao(i);exibirFicha()});
function medida(chave,nome,v,extra=''){
 const el=idUI('valor-'+chave);
 el.hidden=!Number.isFinite(v);
 if(el.hidden)return;
 const linha=el.firstElementChild,valor=pc(v);
 if(linha.firstChild.textContent!==nome)linha.firstChild.textContent=nome;
 if(linha.lastChild.textContent!==extra+valor){
  linha.lastChild.textContent=extra+valor;
  el.lastElementChild.firstChild.style.width=valor;
 }
}
function exibirFicha(){
 const f=S.ficha,box=idUI('ficha');
 box.hidden=!f;
 if(!f){seguir=false;ultimoSoldado=-1;return}
 if(ultimoSoldado!==S.selIdx){abrirSecao(0);ultimoSoldado=S.selIdx}
 box.classList.toggle('franca',!!f.team);
 textoFicha('pessoa',f.nome);
 textoFicha('origem',(f.team?'França':'Inglaterra')+' · Nº '+(S.selIdx+1));
 textoFicha('funcao',[f.papel,f.equipamento].filter(Boolean).join(' · '));
 textoFicha('atividade',[...new Set([f.estado,f.movimento].filter(Boolean))].join(' · '));
 textoFicha('aviso',f.sangrando?' · Sangrando':'');
 if(secaoFicha===0){
  const litros=n=>n.toFixed(2).replace('.',',');
  medida('sangue','Sangue',f.sangue,f.litrosIniciais?litros(f.sangue*f.litrosIniciais)+' / '+litros(f.litrosIniciais)+' L · ':'');
  medida('folego','Fôlego',f.folego);
  medida('equilibrio','Equilíbrio',f.equilibrio);
  medida('bracos','Fadiga · braços',f.fadiga?.bracos??0);
  medida('pernas','Fadiga · pernas',f.fadiga?.pernas??0);
  const locais={cab:'Cabeça',tro:'Tronco',bD:'Braço direito',bE:'Braço esquerdo',pD:'Perna direita',pE:'Perna esquerda'};
  const lesoes=Object.entries(f.feridas).filter(([,v])=>v>0).map(([k,v])=>locais[k]+' '+(v<.005?'<1%':pc(v)));
  idUI('notaFicha').classList.toggle('lesao',lesoes.length>0);
  textoFicha('notaFicha',lesoes.length?'Ferimentos · '+lesoes.join(' · '):'Sem ferimentos registrados');
 }else if(secaoFicha===1){
  medida('experiencia','Experiência',f.experiencia);
  medida('disciplina','Disciplina',f.disciplina);
  medida('medo','Medo',f.medo);
  medida('coragem','Coragem',f.coragem);
  const a=f.animo;
  medida('raiva',a?.furia>.3?'Fúria':'Raiva',a?.furia>.3?a.furia:a?.raiva);
  medida('alerta','Alerta',a?.alerta);
  medida('controle','Autocontrole',a?.controle);
  medida('pressao','Pressão',f.pressao);
  textoFicha('notaFicha','Origem · '+(f.lugar||'Desconhecida')+' · '+(f.amigos?.length?'Amigos · '+f.amigos.join(', '):'Sem amigos por perto'));
 }else{
  textoFicha('quedasFicha',String(f.quedas));
  textoFicha('mortesFicha',String(f.mortes));
  const lista=f.diario.join('\n')||'Sem eventos registrados';
  if(ultimaLista===lista)return;
  ultimaLista=lista;
  const eventos=idUI('eventos');eventos.replaceChildren();
  for(const item of lista.split('\n')){
   const li=document.createElement('li'),partes=item.match(/^(\d+ s)\s+(.*)$/);
   if(partes){const tempo=document.createElement('time');tempo.textContent=partes[1];li.append(tempo)}
   li.append(partes?partes[2]:item);eventos.append(li);
  }
 }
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
 // o menor zoom em que os quatro cantos do exército, do chão à cabeça, cabem na tela, com o conjunto no meio
 const cantos=[a-1,b+1].flatMap(x=>[c-1,d+1].flatMap(z=>[[x,0,z],[x,2,z]])),h=cv.height;
 for(let i=0;i<12;i++){
  camera();const q=cantos.map(proj);if(q.some(p=>!p[2])){cam.zoom*=2;continue}
  const y=q.map(p=>p[1]),alto=Math.min(...y),baixo=Math.max(...y),lado=Math.max(...q.map(p=>Math.abs(p[0]/cv.width*2-1)));
  arrastaChao(innerWidth/2,(alto+baixo)/2/h*innerHeight,innerWidth/2,innerHeight/2);
  cam.zoom=Math.min(180,Math.max(1.65,cam.zoom*Math.max(lado,(baixo-alto)/h)/.88));
 }
}
function vista(){
 if(!S)return;
 if(seguir&&S.selInfo){cam.x=S.selInfo[0];cam.z=S.selInfo[1]}
 // qualidade máxima em qualquer zoom (regra do Fabricio): a caixa de areia não troca de malha pela distância
 textoFicha('seguir',seguir?'Soltar':'Seguir');
 idUI('seguir').setAttribute('aria-pressed',String(seguir));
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
// botão direito segurado: para os lados gira em volta do centro da tela, para cima e para baixo inclina (de quase rente ao chão a quase a pino)
function girar(dx,dy){cam.yaw-=dx*.005;cam.pitch=Math.max(.25,Math.min(1.5,cam.pitch+dy*.004))}
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.onpointerdown=e=>{
 cv.setPointerCapture(e.pointerId);
 toques.set(e.pointerId,[e.clientX,e.clientY]);toque=toques.size===1&&e.button===0?[e.clientX,e.clientY]:null;
};
cv.onpointermove=e=>{
 const p=toques.get(e.pointerId);if(!p)return;
 const x=e.clientX,y=e.clientY;
 if(e.buttons&2){girar(x-p[0],y-p[1]);toque=null}
 else if(toques.size===2){
  const q=[...toques.values()].find(o=>o!==p);
  zoom(Math.hypot(q[0]-p[0],q[1]-p[1])/Math.max(1,Math.hypot(q[0]-x,q[1]-y)));
 }else if(!toque||Math.hypot(x-toque[0],y-toque[1])>5){
  seguir=false;toque=null;pan(x-p[0],y-p[1],x,y);
 }
 toques.set(e.pointerId,[x,y]);
};
cv.onpointerup=e=>{toques.delete(e.pointerId);if(toque)apontar(...toque);toque=null};
cv.onpointercancel=e=>{toques.delete(e.pointerId);toque=null};
cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0012))},{passive:false});

// O rascunho só chega à simulação ao aplicar os dois lados.
{
 const tipos=['Acha','Espada','Faca (adaga)','Malho','Lança e escudo'];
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
   campos.forEach((c,i)=>c.value=valores[i]||0);
   seletor.value=tipos.every((_,i)=>valores[i]===(i<4?25:0))?'mix':valores.includes(100)&&valores.filter(Boolean).length===1?String(valores.indexOf(100)):'';
   validar();
  }
  for(const campo of campos)campo.oninput=()=>{seletor.value='';validar()};
  seletor.onchange=()=>{
   const v=seletor.value;
   if(v!=='')definir(tipos.map((_,i)=>v==='mix'?(i<4?25:0):i===Number(v)?100:0));
  };
  definir(COMPOSICAO[t]);
  return {ler,definir,validar};
 });
 idUI('copiar').onclick=()=>{if(grupos[0].validar())grupos[1].definir(grupos[0].ler())};
 function aplicar(composicao){
  for(const k of ['arqueiros','flechas'])idUI('s_'+k).disabled=!!composicao;
  recomeca();W.postMessage({P:{composicao},reset:true});
  idUI('situacao').textContent=composicao?'Composição fixa ativa':'Padrão ativo';
 }
 idUI('aplicar').onclick=()=>{
  if(grupos.every(g=>g.validar()))aplicar(grupos.map(g=>g.ler()));
  else idUI('situacao').textContent='Confira os totais. A batalha continua sem alterações.';
 };
 idUI('padrao').onclick=()=>{grupos.forEach(g=>g.definir([100,0,0,0,0]));aplicar(null)};
 for(const k of ['arqueiros','flechas'])idUI('s_'+k).disabled=true;idUI('situacao').textContent='Composição fixa ativa';
}
