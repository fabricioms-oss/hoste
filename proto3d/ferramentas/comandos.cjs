// node ferramentas/comandos.cjs [linha] — ordens de grupo: atacar (ninguém parado), defender, parede e falange. Compara com a mesma batalha sem ordem.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert','so',src+'\n('+test.toString()+')(assert,so)')(assert,process.argv[2]);
function test(assert,so){
 const semente=k=>{let s=k;Math.random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}};
 const roda=(nome,{col=[22,22],fil=[5,5],arma=[[0,0,100,0],[0,100,0,0]],dist=8,seg=30,ordem,k=3})=>{
  semente(k);Object.assign(P,{distancia:dist,composicao:arma,colT:col,filT:fil,espaco:.75,forca:450,massa:1,coragem:0,pressao:1,empurra:1,disc:[.65,.65],lama:.25,arm:['nenhuma','nenhuma'],espacoPessoal:true});resetCaixa();
  const lado=t=>men.map((m,i)=>m.team===t?i:-1).filter(i=>i>=0);ordem&&ordem(lado);
  const x0=men.map(m=>[m.x,m.z]);let ocioso=[0,0],n=[0,0],maxC=0;const lutou=new Set(),t0=performance.now();
  for(let i=0;i<seg*30;i++){const a=performance.now();passoCampo();maxC=Math.max(maxC,performance.now()-a);passoCaixa(1/30);assert(men.every(m=>Number.isFinite(m.x+m.z+m.yaw)));if(stats.resultado)break;
   for(const m of men){if(m.down||m.flee)continue;const perto=m.nbi.some(o=>!o.down&&Math.hypot(o.x-m.x,o.z-m.z)<2.4);if(perto)lutou.add(m);if(i>300){n[m.team]++;if(!perto&&Math.hypot(m.vx,m.vz)<.25)ocioso[m.team]++}}}
  const ms=(performance.now()-t0)/(simT*30),v=t=>men.filter(m=>m.team===t&&!m.down&&!m.flee).length,pc=t=>(100*ocioso[t]/(n[t]||1)).toFixed(0)+'%',L=t=>[...lutou].filter(m=>m.team===t).length;
  const desl=t=>{const a=men.map((m,i)=>[m,x0[i]]).filter(([m])=>m.team===t&&!m.down&&!m.flee).map(([m,p])=>Math.hypot(m.x-p[0],m.z-p[1])).sort((a,b)=>a-b);return(a[a.length>>1]||0).toFixed(1)};
  console.log(nome.padEnd(34),'de pé',v(0),'x',v(1),'· parados sem lutar',pc(0),pc(1),'· chegaram à luta',L(0),L(1),'· andou',desl(0),desl(1),'m · t',simT.toFixed(0),'s ·',ms.toFixed(1),'ms/passo · mapa máx',maxC.toFixed(1),'ms',stats.resultado?'· venceu '+stats.resultado.time:'');
  return{ocioso:ocioso.map((o,t)=>o/(n[t]||1)),L:[L(0),L(1)],v:[v(0),v(1)]}};
 const E=[[0,100,0,0],[0,100,0,0]],vez=k=>!so||so===k;
 if(vez('linha')){const c={col:[60,30],fil:[4,4],arma:E,seg:35};const a=roda('linha longa x curta, sem ordem',c),b=roda('linha longa ataca',{...c,ordem:l=>atacar(l(0))});roda('os dois atacam',{...c,ordem:l=>atacar([...l(0),...l(1)])});assert(b.L[0]>a.L[0]&&b.ocioso[0]<a.ocioso[0])}
 if(vez('igual')){const c={arma:E};roda('igual, sem ordem',c);roda('igual, todos atacam',{...c,ordem:l=>atacar([...l(0),...l(1)])})}
 if(vez('postura'))for(const q of['defende','parede','falange']){roda('vermelhos '+q+', azuis atacam',{arma:E,ordem:l=>{ordenar(l(0),null,null,q);atacar(l(1))}})}
 if(vez('acha')){const A=[[100,0,0,0],[100,0,0,0]];roda('acha: falange x ataque',{arma:A,ordem:l=>{ordenar(l(0),null,null,'falange');atacar(l(1))}})}
}
