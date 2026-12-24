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
 return function medirPose(m,M,t){
  if(!ativo)return;
  if(canvas.width!==cv.width||canvas.height!==cv.height){
   canvas.width=cv.width;canvas.height=cv.height;
  }
  ctx.setTransform(canvas.width/innerWidth,0,0,canvas.height/innerHeight,0,0);
  ctx.clearRect(0,0,innerWidth,innerHeight);
  const ponto=(b,y=0)=>projetar(m,M4.p(M[b],[0,y,0]));
  const ang=b=>Math.round(Math.acos(clampR(dot(M[b].slice(4,7),M[b+1].slice(4,7)),-1,1))*180/Math.PI);
  linha([ponto(1),ponto(2),ponto(13),ponto(14),ponto(3,.13)],'#fff5da');
  for(const [b,cor] of [[4,'#62e3f2'],[6,'#ffbc63']]){
   linha([ponto(13,.2),ponto(b),ponto(b+1),ponto(b+1,-LB)],cor);
   linha([ponto(1),ponto(b+4),ponto(b+5),ponto(b+5,-LS)],cor);
  }
  const dados=[t.toFixed(2).replace('.',',')+' s',ang(4),ang(6),ang(8),ang(10)];
  info.querySelectorAll('output').forEach((o,i)=>o.value=dados[i]+(i?'°':''));
 };
})();
