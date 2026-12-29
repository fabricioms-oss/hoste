// Anatomia medida em batalha, no corpo DESENHADO: todo homem, a cada passo, de pé e caído, corpo leve e corpo físico.
// Uso: node ferramentas/anatomia-batalha.cjs [segundos=10] [semente=1] [armas=espada|acha|malho|lanca|adaga|mista] ; FIS=1 liga o corpo físico
// Tornozelo com o peso em cima dobra até uns 40° (teste da parede), solto 20°.
// CASOS=junta mostra os piores exemplos dela; JSON=1 imprime só os números. Folga de 10° além da amplitude normal.
const fs=require('node:fs'),path=require('node:path');
const DIR=process.env.DIR||path.join(__dirname,'..'),le=(...p)=>fs.readFileSync(path.join(DIR,...p),'utf8');
const [,,TS='10',SEM='1',ARM='mista']=process.argv;
const src=[le('..','js','nomes.js'),...['fichas','corpo','caixa','movimento'].map(n=>le(n+'.js'))].join('\n');
(async()=>{let R,Pn;if(process.env.FIS){R=(await import(path.join(DIR,'duelo','vendor','rapier.mjs'))).default;Pn=await import(path.join(DIR,'duelo','ponte.js'))}
await Function('cfg',src+'\nreturn ('+teste.toString()+')(cfg)')({R,Pn,T:+TS,s:+SEM,arm:ARM,casos:process.env.CASOS,json:process.env.JSON})})();
async function teste(cfg){
 let seed=cfg.s*7919;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const C={acha:[100,0,0,0,0],espada:[0,100,0,0,0],adaga:[0,0,100,0,0],malho:[0,0,0,100,0],lanca:[0,0,0,0,100]};
 const comp=cfg.arm==='mista'?[C.adaga,C.espada]:[C[cfg.arm],C[cfg.arm]];
 Object.assign(P,{porFileira:12,fileiras:4,colT:[12,12],filT:[4,4],espaco:.75,forca:450,massa:1,coragem:0,pressao:1,folego:1,tempo:1,arm:['nenhuma','nenhuma'],arcos:false,disc:[.65,.65],empurra:1,lama:.25,flechas:0,arqueiros:0,espacoPessoal:true,composicao:comp,trecho:0});
 resetCaixa();prepararFichas();sel=null;
 const ponte=cfg.R?await cfg.Pn.criarPonte(cfg.R,API()):null;
 function API(){return{men:()=>men,stats:()=>stats,jogador:()=>null,sel:()=>sel,simT:()=>simT,CBOX,CESC,bake,poseDe,toW,ferir:(...a)=>ferir(...a),evento,armDe,vontadeJog,jogRumo,toque:toqueDe,emRiste,posto,golpeAtual,saiDaFisica,cair,braco:bracoAte,acerta:typeof acertaFisico==='function'?acertaFisico:null}}
 const G=GRAU,FOLGA=10,rel=(A,B)=>M4.mulA(M4.inv(A),B);
 // giro em volta do próprio eixo y e direção de y (balanço), sem a ordem dos ângulos interferir
 const giroY=R=>{const w=Math.sqrt(Math.max(0,1+R[0]+R[5]+R[10]))/2,y=Math.abs(w)>1e-3?(R[8]-R[2])/(4*w):1;return 2*Math.atan2(y,w)*G};
 const ang=(A,B)=>{let s=0;for(const j of [0,1,2,4,5,6,8,9,10])s+=A[j]*B[j];return Math.acos(clampR((s-1)/2,-1,1))*G};
 const dist=(a,b)=>len(sub(a,b)),fora=(v,a,b)=>v<a-FOLGA?a-v:v>b+FOLGA?v-b:0;
 const segseg=(p,q,r,s)=>{let m=9;for(let i=0;i<=8;i++){const a=add(p,sc(sub(q,p),i/8)),d=sub(s,r),u=clampR(dot(sub(a,r),d)/dot(d,d),0,1);m=Math.min(m,dist(a,add(r,sc(d,u))))}return m};
 let info=null;const T={},ult=new Map(),VEL=1500;
 const nota=(g,junta,ex,m,v)=>{const k=g+'|'+junta,t=T[k]||(T[k]={n:0,ruim:0,pior:0,casos:[]});t.n++;if(ex>0){t.ruim++;if(ex>t.pior)t.pior=ex;if(cfg.casos===junta){t.casos.push({ex:Math.round(ex),v:v===undefined?null:Math.round(v),id:men.indexOf(m),t:+simT.toFixed(2),obj:m.obj,st:m.sa?.st||m.st,arma:m.sa?.tipo,caido:!!m.down,foge:!!m.flee,...info})}}};
 function mede(m,M,fis){
  const g=(fis?'físico':'leve')+(m.down?' caído':' de pé'),N=(j,e,v)=>nota(g,j,e,m,v);
  let R=rel(M[1],M[13]),y=[R[4],R[5],R[6]];
  N('coluna giro',fora(giroY(R),-45,45),giroY(R));let f=Math.atan2(y[2],y[1])*G,l=Math.asin(clampR(y[0],-1,1))*G;
  N('coluna flexão',fora(f,-25,80),f);N('coluna lado',fora(l,-35,35),l);
  R=rel(M[13],M[3]);y=[R[4],R[5],R[6]];const gy=giroY(R);N('pescoço giro',fora(gy,-70,70),gy);f=Math.atan2(y[2],y[1])*G;l=Math.asin(clampR(y[0],-1,1))*G;
  N('pescoço flexão',fora(f,-55,45),f);N('pescoço lado',fora(l,-45,45),l);
  const arma=m.sa&&m.sa.sacada&&!m.sa.inv&&m.sa.peg!=='mord'&&!m.ajoelha&&!m.mata?{espada:19,adaga:20,malho:21,lanca:23}[m.sa.tipo]:0,cabo=arma?M[arma].map(v=>m.sa.tipo==='adaga'&&m.sa.peg==='baixo'?-v:v):null;
  for(const b of [4,6]){const a=angulosBraco(M,b,b===4&&!m.down?cabo:null),[lo,hi]=limiteGiro(a.abertura,a.plano),H=M4.p(M4.inv(M[13]),M4.p(M[b+1],[0,-LB,0]));info={lado:b===4?'D':'E',mao:H.map(x=>+x.toFixed(2)),ab:Math.round(a.abertura),plano:Math.round(a.plano),giro:Math.round(a.giro),pron:a.pronacao===null?null:Math.round(a.pronacao),cabo:a.cabo===null?null:Math.round(a.cabo),peg:m.sa?.peg};
   N('ombro giro',a.abertura>150?0:fora(a.giro,lo,hi),a.giro);if(a.pronacao!==null){const p=limitePronacao(a.cabo);N('antebraço e punho',fora(a.pronacao,-p,p),a.pronacao)}
   N('ombro atrás',a.abertura>55&&a.plano<-40-FOLGA&&a.plano>-140?-40-a.plano:0,a.plano);
   N('cotovelo dobra',fora(a.flexao,-5,150),a.flexao);N('cotovelo torto',a.flexao>20&&a.dobradica>FOLGA+5?a.dobradica:0,a.dobradica);
   const E=M4.p(M[b],[0,-LA,0]);N('solto (cm)',dist(E,M[b+1].slice(12,15))>.03?dist(E,M[b+1].slice(12,15))*100:0);
   const om=M4.p(M[13],[b===4?-.22:.22,.2,0]),d=dist(om,M[b].slice(12,15));N('ombro solto (cm)',d>.13?d*100:0)}
  info=null;
  for(const b of [8,10]){const lado=b===8?-1:1,H=rel(M[1],M[b]),u=[-H[4],-H[5],-H[6]],fx=Math.atan2(u[2],-u[1])*G,ab=Math.asin(clampR(lado*u[0],-1,1))*G,tw=giroY(H);
   N('quadril flexão',Math.abs(u[0])>.9?0:fora(fx,-30,120),fx);N('quadril abertura',fora(ab,-30,50),ab);N('quadril giro',fx>100?0:fora(tw*lado,-45,50),tw*lado);
   const K=rel(M[b],M[b+1]),k=Math.atan2(K[6],K[5])*G,kl=Math.asin(clampR(K[4],-1,1))*G;N('joelho dobra',fora(k,-2,135),k);N('joelho torto',Math.abs(kl)>FOLGA?Math.abs(kl):0,kl);N('joelho giro',Math.abs(giroY(K))>30+FOLGA?Math.abs(giroY(K)):0,giroY(K));
   const pe=M[b===8?17:18],F=rel(M[b+1],pe),dz=[F[8],F[9],F[10]],pl=Math.atan2(-dz[1],Math.hypot(dz[0],dz[2]))*G,fy=Math.atan2(dz[0],dz[2])*G;
   N('tornozelo',fora(pl,m.down?-20:-35,50),pl);N('pé giro',Math.abs(fy)>45+FOLGA?Math.abs(fy):0,fy*lado);
   const J=M4.p(M[b],[0,-LC,0]),A=M4.p(M[b+1],[0,-LS,0]);N('solto (cm)',Math.max(dist(J,M[b+1].slice(12,15)),dist(A,pe.slice(12,15)))>.04?100*Math.max(dist(J,M[b+1].slice(12,15)),dist(A,pe.slice(12,15))):0)}
  // corpo dentro do próprio corpo
  const p=(b,q)=>M4.p(M[b],q),ant=[5,7].map(b=>[p(b,[0,0,0]),p(b,[0,-LB,0])]),can=[9,11].map(b=>[p(b,[0,0,0]),p(b,[0,-LS,0])]),cox=[8,10].map(b=>[p(b,[0,0,0]),p(b,[0,-LC,0])]);
  let d=segseg(...ant[0],...ant[1]);N('antebraços cruzados dentro',d<.05?100*(.05-d):0);d=segseg(...can[0],...can[1]);N('canelas uma na outra',d<.06?100*(.06-d):0);
  d=Math.min(...ant.map(a=>segseg(...a,p(3,[0,.06,0]),p(3,[0,.16,0]))));N('antebraço na cabeça',d<.07?100*(.07-d):0);
  const I=M4.inv(M[13]);let den=0;for(const a of ant)for(let i=0;i<=10;i++){const q=M4.p(I,add(a[0],sc(sub(a[1],a[0]),i/10)));if(q[1]>-.1&&q[1]<.24&&(q[0]/.16)**2+(q[2]/.10)**2<1)den=1}N('antebraço no peito',den);
  // osso que vira de repente em relação ao anterior
  const a=ult.get(m),PAR=[['tronco',1,13],['cabeça',13,3],['ombro',13,4],['ombro',13,6],['cotovelo',4,5],['cotovelo',6,7],['quadril',1,8],['quadril',1,10],['joelho',8,9],['joelho',10,11]],q={i:frameN,fis,down:m.down,R:PAR.map(([,A,B])=>rel(M[A],M[B]))};
  if(a&&a.i===frameN-1&&a.fis===fis)PAR.forEach(([n],i)=>{const w=ang(a.R[i],q.R[i])*30;N('virada '+n,w>VEL?w:0,w)});
  ult.set(m,q)}
 for(let f=0;f<cfg.T*30;f++){passoCaixa(1/30);
  if(ponte){if(!sel||sel.down)sel=men.find(m=>!m.down&&m.nb.some(o=>o.team!==m.team&&!o.down&&hyp(o.x-m.x,o.z-m.z)<2))||null;ponte.passo(1/30)}
  for(const m of men)respirar(m,1/30);atualizarFeridas();
  for(const m of men){if(m.fisM){mede(m,m.fisM,true);continue}if(ponte&&!m.fis&&f%3)continue;const p=poseRespirada(m,poseDe(m)),V=poseVisual(m,p,{mdl:bake(p).mdl.slice()},simT);
   if(m.fisSai&&!m.fisSai.fixo){const k=(simT-m.fisSai.t)/(m.fisSai.dur||.35);if(k>=0&&k<1)misturaOssos(m.fisSai.M,V,k*k*(3-2*k))}
   mede(m,V,false)}}
 const res=Object.fromEntries(Object.entries(T).map(([k,t])=>[k,{n:t.n,pct:+(100*t.ruim/t.n).toFixed(2),pior:Math.round(t.pior)}]));
 // tetos um pouco acima do medido, de pé no corpo leve: pegam regressão
 const TETO={'tornozelo':.5,'joelho dobra':.5,'joelho giro':.5,'pé giro':.5,'ombro giro':3,'antebraço e punho':10,'cotovelo torto':1,'pescoço giro':.1,'coluna giro':.1};
 if(!process.env.DIR)for(const [j,t] of Object.entries(TETO)){const v=res['leve de pé|'+j];if(v&&v.pct>t){console.error('acima do teto:',j,v.pct);process.exitCode=1}}
 if(cfg.json){console.log(JSON.stringify(res));return}
 console.log(`${cfg.arm} semente ${cfg.s}${ponte?' físico':''}: % do tempo fora da amplitude (pior excesso)`);
 for(const g of [...new Set(Object.keys(res).map(k=>k.split('|')[0]))])console.log(g.padEnd(13),Object.entries(res).filter(([k,v])=>k.startsWith(g+'|')&&v.pct>=.05).sort((a,b)=>b[1].pct-a[1].pct).map(([k,v])=>k.split('|')[1]+' '+v.pct+'% ('+v.pior+')').join(' · ')||'tudo dentro');
 if(cfg.casos)for(const [k,t] of Object.entries(T))if(t.casos.length){t.casos.sort((a,b)=>b.ex-a.ex);console.log(k);for(let i=0;i<8;i++)console.log(JSON.stringify(t.casos[Math.floor(i*t.casos.length/8)]))}
}
