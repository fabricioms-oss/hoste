// O painel só altera uniforms da cena. A simulação continua independente.
(()=>{
 const presets={
  'Hoste FX':[14,10,-13,-6,114,132,9,35,38,42,18,34,42,54,18,1],
  'Cinema histórico':[16,12,-38,-14,125,115,19,48,54,18,32,38,18,83,32,1],
  'Película 16 mm':[20,14,-54,24,112,105,17,58,81,12,54,47,9,32,40,1],
  'Medieval':[7,7,-13,-9,105,103,13,19,20,20,10,12,14,20,0,0],
  'Pintura histórica':[14,8,-19,46,92,67,18,36,27,0,35,24,25,10,46,0],
  'Diorama':[12,12,15,12,120,128,6,22,8,52,0,24,35,18,16,0],
  'Neutro':[0,0,0,0,100,100,0,0,0,0,0,0,0,0,0,0]
 };
 // Exposição curta para as cenas próximas.
 for(const [i,preset] of Object.values(presets).entries())preset.push([22,30,35,15,0,0,0][i]);
 const labels=['Exposição','Contraste','Saturação','Temperatura','Sombras','Brilho do metal','Névoa','Vinheta','Granulação','Nitidez','Tamanho do grão','Curva de filme','Vibrância','Sombras frias e luz quente','Bloom','Grão animado','Desfoque de movimento'];
 const min=[-50,-50,-100,-100,0,0,0,0,0,0,0,0,0,0,0,0,0],max=[50,50,100,100,150,200,100,100,100,100,100,100,100,100,100,1,100];
 const key='hoste.visual.3';   // padrão Neutro (Fabricio, 18/12): escolhas guardadas antes não valem mais
 let values=presets.Neutro.slice(),original=false;
 try{
  const data=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(data?.values)&&data.values.length===16){
   const old=Object.values(presets).find(p=>data.values.every((n,i)=>p[i]===n));
   data.values.push(old?.[16]??18);
  }
  if(Array.isArray(data?.values)&&data.values.length===labels.length&&data.values.every((n,i)=>Number.isInteger(n)&&n>=min[i]&&n<=max[i])){
   values=data.values;original=data.original===true;
  }
 }catch{}
 if(modoLeve){values=presets.Neutro.slice();original=true}
 document.body.insertAdjacentHTML('beforeend',`<style>
 #visualBtn,#visualPanel{position:fixed;right:8px;top:8px;z-index:11;background:#211e19f5;border:1px solid #877254;border-radius:12px;color:#ffe1a6;font:14px system-ui;margin:0}
 #visualBtn{height:42px;padding:0 14px}
 #visualPanel{width:min(302px,100vw - 16px);max-height:calc(100dvh - 16px);overflow:auto;overscroll-behavior:contain;box-sizing:border-box;box-shadow:0 6px 26px #0005}
 #visualPanel header{position:sticky;top:0;background:#211e19;padding:10px 12px;border-bottom:1px solid #65573f;z-index:1}
 #visualPanel strong{font:21px Georgia}
 #visualPanel button,#visualPanel select{background:#383129;color:#fff1d9;border:1px solid #78654c;border-radius:7px;font:14px system-ui;min-height:38px;margin:0}
 #visualPanel select{width:100%;margin-top:9px;font-size:16px}
 #visualPanel button[aria-pressed=true]{background:#eed19a;color:#241a12}
 #visualPanel header div{display:flex;align-items:center;justify-content:space-between}
 #visualPanel label{display:grid;grid-template-columns:auto 36px;gap:1px;color:#eee3cf;padding:4px 14px}
 #visualPanel output{text-align:right;color:#edc888}
 #visualPanel input{grid-column:1/-1;width:100%;margin:0;height:23px;accent-color:#d2ac6b}
 #visualPanel section{padding:6px 0}
 @media(max-width:620px){#visualPanel{top:auto;bottom:6px;max-height:49dvh;width:calc(100vw - 16px)}}
 </style><button id="visualBtn">Visual</button>
 <aside hidden id="visualPanel" aria-label="Visual da batalha"><header><div><strong>Visual</strong>
 <button aria-pressed="false">Ver original</button><button aria-label="Fechar painel">✕</button></div>
 <select aria-label="Estilo visual">${Object.keys(presets).map(n=>'<option>'+n+'</option>').join('')}<option disabled>Personalizado</option></select></header>
 <section>${[16,8,10,15,11,12,13,14,9,0,1,2,3,4,5,6,7].map(i=>`<label>${labels[i]}<output></output><input data-index="${i}" type="range" min="${min[i]}" max="${max[i]}"></label>`).join('')}</section></aside>`);
 const btn=document.querySelector('#visualBtn'),panel=document.querySelector('#visualPanel');
 const [compare,close]=panel.querySelectorAll('button'),style=panel.querySelector('select');
 const inputs=panel.querySelectorAll('input');
 function apply(){
  const [e,c,s,t,h,m,f,v,g,n,size,curve,vib,tint,bloom,motion]=values;
  globalThis.hosteVisual=original?null:{blur:values[16]/100,grade:[1+e/100,1+c/100,1+s/100,t/100],shadow:h/100,metal:m/100,fog:f/125,edge:v/110,grain:g/170,sharp:n/58,
   style:[curve/100,vib/80,tint/100,bloom/100],size:1+size*.035,motion};
  globalThis.visualMudou=true;
  compare.textContent=original?'Ver ajustes':'Ver original';
  compare.setAttribute('aria-pressed',String(original));
  style.value=Object.keys(presets).find(k=>presets[k].every((x,i)=>x===values[i]))||'Personalizado';
  inputs.forEach(input=>{const i=+input.dataset.index;input.value=values[i];input.previousElementSibling.value=i===15?(values[i]?'Sim':'Não'):values[i]});
 }
 function save(){if(modoLeve)return;try{localStorage.setItem(key,JSON.stringify({values,original}))}catch{}}
 inputs.forEach(input=>{const i=+input.dataset.index;
  input.oninput=()=>{values[i]=+input.value;original=false;apply()};
  input.onchange=save;
 });
 style.onchange=()=>{values=presets[style.value].slice();original=false;apply();save()};
 compare.onclick=()=>{original=!original;apply();save()};
 btn.onclick=()=>{panel.hidden=false;btn.hidden=true};
 close.onclick=()=>{panel.hidden=true;btn.hidden=false};
 panel.onkeydown=e=>{if(e.key==='Escape')close.click()};
 apply();
})();
