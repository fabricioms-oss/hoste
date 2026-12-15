// O painel só altera uniforms da cena. A simulação continua independente.
(()=>{
 const presets={
  'Medieval':[5,8,-13,-9,105,85,13,12,15,10],
  'Cinema histórico':[2,19,-30,-32,118,80,24,27,32,5],
  'Pintura histórica':[8,4,-18,46,90,56,17,20,22,0],
  'Diorama':[9,13,18,12,120,128,6,9,5,40],
  'Neutro':[0,0,0,0,100,100,0,0,0,0]
 };
 const labels=['Exposição','Contraste','Saturação','Temperatura','Sombras','Brilho do metal','Névoa','Vinheta','Granulação','Nitidez'];
 const min=[-50,-50,-100,-100,0,0,0,0,0,0],max=[50,50,100,100,150,200,100,100,100,100];
 const key='hoste.visual.1';
 let values=presets.Medieval.slice(),original=false;
 try{
  const data=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(data?.values)&&data.values.length===10&&data.values.every((n,i)=>Number.isInteger(n)&&n>=min[i]&&n<=max[i])){
   values=data.values;original=data.original===true;
  }
 }catch{}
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
 <section>${labels.map((l,i)=>`<label>${l}<output></output><input type="range" min="${min[i]}" max="${max[i]}"></label>`).join('')}</section></aside>`);
 const btn=document.querySelector('#visualBtn'),panel=document.querySelector('#visualPanel');
 const [compare,close]=panel.querySelectorAll('button'),style=panel.querySelector('select');
 const inputs=panel.querySelectorAll('input'),outputs=panel.querySelectorAll('output');
 function apply(){
  const [e,c,s,t,h,m,f,v,g,n]=values;
  globalThis.hosteVisual=original?null:{grade:[1+e/100,1+c/100,1+s/100,t/100],shadow:h/100,metal:m/100,fog:f/125,edge:v/110,grain:g/500,sharp:n/100};
  globalThis.visualMudou=true;
  compare.textContent=original?'Ver ajustes':'Ver original';
  compare.setAttribute('aria-pressed',String(original));
  style.value=Object.keys(presets).find(k=>presets[k].every((x,i)=>x===values[i]))||'Personalizado';
  inputs.forEach((input,i)=>{input.value=values[i];outputs[i].value=values[i]});
 }
 function save(){try{localStorage.setItem(key,JSON.stringify({values,original}))}catch{}}
 inputs.forEach((input,i)=>{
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
