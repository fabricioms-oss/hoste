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

// Distância horizontal à envoltória convexa dos contatos estimados.
// Não inclui apoio de mãos, da arma ou de outros corpos.
function foraDaBase(M,c){
 const pontos=[];
 for(const osso of [17,18]){
  for(const [y,z] of [[-.084,-.06],[-.081,.19]]){
   for(const x of [-.045,.045]){
    const p=M4.p(M[osso],[x,y,z]);
    if(p[1]<=.02)pontos.push([p[0],p[2]]);
   }
  }
 }
 if(!pontos.length)return null;
 pontos.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const cruz=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
 function metade(lista){
  const face=[];
  for(const p of lista){
   while(face.length>1&&cruz(face.at(-2),face.at(-1),p)<=0)face.pop();
   face.push(p);
  }
  if(face.length>1)face.pop();
  return face;
 }
 const borda=metade(pontos).concat(metade(pontos.reverse())),p=[c[0],c[2]];
 let dentro=borda.length>=3,min=Infinity;
 for(let i=0;i<borda.length;i++){
  const a=borda[i],b=borda[(i+1)%borda.length];
  if(cruz(a,b,p)<0)dentro=false;
  const dx=b[0]-a[0],dz=b[1]-a[1];
  const t=clampR(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1),0,1);
  min=Math.min(min,Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz));
 }
 return dentro?0:min;
}

// Inspeção de silhueta, com a base do cabo e os calcanhares no plano y=0.
function poseInspecao(){
 return pose({py:.054,rk:0,lk:0,gb:[-.38,1.18,.30],db:[0,1,0],
  eb:[-1,0,0],mao:1.015,hLb:[.325,.94,.09],fpR:0,fpL:0});
}
