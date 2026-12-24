// Lê as matrizes finais do personagem, sem alterar a pose nem avançar o relógio.
const laboratorio=(()=>{
 const canvas=document.querySelector('#ossos'),ctx=canvas.getContext('2d');
 const botao=document.querySelector('#medidas'),info=document.querySelector('#leitura');
 let ativo=new URLSearchParams(location.search).get('lab')==='1';
 function alternar(){
  botao.setAttribute('aria-pressed',String(ativo));
  canvas.hidden=info.hidden=!ativo;
 }
 alternar();
 botao.onclick=()=>{ativo=!ativo;alternar();desenhar()};
 function projetar(m,local){
  const [x,y,z]=toW(m,local);
  return [(1+VP[0]*x+VP[4]*y+VP[8]*z+VP[12])*innerWidth/2,
   (1-VP[1]*x-VP[5]*y-VP[9]*z-VP[13])*innerHeight/2];
 }
 function linha(pontos,cor){
  ctx.beginPath();for(const p of pontos)ctx.lineTo(...p);
  ctx.strokeStyle='#15120e';ctx.lineWidth=5;ctx.stroke();
  ctx.strokeStyle=cor;ctx.lineWidth=2.5;ctx.stroke();
  for(const [x,y] of pontos){
   ctx.beginPath();ctx.arc(x,y,3.5,0,2*Math.PI);
   ctx.fillStyle=cor;ctx.fill();ctx.lineWidth=1;ctx.strokeStyle='#15120e';ctx.stroke();
  }
 }
 // Segmentos corporais aproximados em % do peso corporal, sem equipamento.
 function centro(M){
  let soma=[0,0,0];
  function incluir(b,y,peso){soma=add(soma,sc(M4.p(M[b],[0,y,0]),peso/100))}
  incluir(1,0,14);incluir(2,.1,15);incluir(13,.12,21);incluir(3,.1,8);
  for(const b of [4,6]){
   incluir(b,-LA*.44,3);incluir(b+1,-LB*.6,2);
   incluir(b+4,-LC*.43,10);incluir(b+5,-LS*.43,4.5);
   incluir(b===4?17:18,-.04,1.5);
  }
  return soma;
 }
 function desvio(M,b){
  const mao=M4.p(M[b],[0,-LB,0]),a=M[12],d=a.slice(4,7);
  const v=sub(mao,a.slice(12,15)),u=clampR(dot(v,d),-.1,1.52);
  return (100*len(sub(v,sc(d,u)))).toFixed(1).replace('.',',');
 }
 let anterior,trilha=[];
 return function medirPose(m,M,t,bruta){
  if(!ativo){trilha=[];return}
  if(canvas.width!==cv.width||canvas.height!==cv.height){
   canvas.width=cv.width;canvas.height=cv.height;
  }
  ctx.setTransform(canvas.width/innerWidth,0,0,canvas.height/innerHeight,0,0);
  ctx.clearRect(0,0,innerWidth,innerHeight);
  const tela=p=>projetar(m,p),ponto=(b,y=0)=>tela(M4.p(M[b],[0,y,0]));
  const ang=b=>Math.round(Math.acos(clampR(dot(M[b].slice(4,7),M[b+1].slice(4,7)),-1,1))*180/Math.PI)+'°';
  const dados=[t.toFixed(2).replace('.',',')+' s',ang(4),ang(6),ang(8),ang(10)];
  if(m!==anterior){trilha=[];anterior=m}
  info.querySelector('section').hidden=!bruta;
  if(bruta){
   if(t!==trilha.at(-1)?.t)trilha.push({t,p:M4.p(M[12],[0,1.7,0])});
   while(trilha.length&&trilha[0].t<t-.42)trilha.shift();
   ctx.beginPath();
   for(const a of trilha)ctx.lineTo(...tela(a.p));
   ctx.strokeStyle='#ff9160';ctx.lineWidth=2;ctx.stroke();
   linha([ponto(12,1.7)],'#ff9160');
  }
  linha([ponto(1),ponto(2),ponto(13),ponto(14),ponto(3,.13)],'#fff5da');
  for(const [b,cor] of [[4,'#62e3f2'],[6,'#ffbc63']]){
   linha([ponto(13,.2),ponto(b),ponto(b+1),ponto(b+1,-LB)],cor);
   linha([ponto(1),ponto(b+4),ponto(b+5),ponto(b+5,-LS)],cor);
   // Contato geométrico da sola com o plano do chão, tolerância de 2 cm.
   const sola=[[-.084,-.06],[-.081,.19]].map(([y,z])=>M4.p(M[b===4?17:18],[0,y,z]));
   const apoio=sola.filter(p=>p[1]<=.02);
   if(apoio.length)linha(apoio.map(tela),cor);
   dados.push(apoio.length===2?'Planta':!apoio.length?'Ar':apoio[0]===sola[0]?'Calcanhar':'Ponta');
  }
  const c=centro(M);
  ctx.setLineDash([3,4]);linha([tela(c),tela([c[0],0,c[2]])],'#92ffc1');ctx.setLineDash([]);
  if(bruta)for(const pose of [bruta,M])dados.push(desvio(pose,5),desvio(pose,7));
  info.querySelectorAll('output').forEach((o,i)=>o.value=dados[i]??'');
 };
})();
