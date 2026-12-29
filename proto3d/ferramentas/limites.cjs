// node ferramentas/limites.cjs [movimento.js antigo]
// Limites combinados de escápula, ombro, cotovelo e punho nos três golpes e em duelos de achas, e inversões quadro a quadro.
// Com um movimento.js antigo (git show REV:proto3d/movimento.js > /tmp/antes.js) mede aquela versão com as mesmas réguas, sem cobrar.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ler=n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8'),antes=process.argv[2];
// Uma versão sem estas réguas entra por cima da atual, que as fornece.
const velho=antes?fs.readFileSync(antes,'utf8'):'',completo=velho.includes('function angulosBraco');
const src=[...['../js/nomes','corpo','caixa'].map(ler),completo?'':ler('movimento'),velho,...['fichas','apoio-lab','duelo'].map(ler)].join('\n');
Function('assert','antes',src+'\n('+teste.toString()+')(assert,antes)')(assert,antes);
function teste(assert,antes){
 const perto=(a,b,e=1e-6)=>assert(Math.abs(a-b)<e,a+' != '+b);
 // Réguas conferidas em poses de exame: braço para o lado, à frente e pendurado, cotovelo a 90°, dos dois lados.
 for(const lado of [-1,1]){
  const b=lado<0?4:6,mede=(u,f,d)=>{
   const M=[];M[13]=M4.id();M[15]=M4.id();M[16]=M4.id();
   const y1=sc(u,-1),y2=sc(f,-1),z1=ortho(y2,y1,[0,0,1]),z2=ortho(d,y2,[0,1,0]);
   M[b]=M4.B(crs(y1,z1),y1,z1,[0,0,0]);M[b+1]=M4.B(crs(y2,z2),y2,z2,u);
   return angulosBraco(M,b,M4.B([1,0,0],d,[0,0,1],[0,0,0]));
  };
  let a=mede([0,-1,0],[0,0,1],[0,1,0]);perto(a.giro,0);perto(a.flexao,90);perto(a.pronacao,0);perto(a.cabo,90);perto(a.dobradica,0);perto(a.frouxo,0);
  a=mede([0,-1,0],[0,0,1],[-lado,0,0]);perto(a.pronacao,90);           // palma para baixo
  a=mede([lado,0,0],[0,0,1],[0,1,0]);perto(a.abertura,90);perto(a.plano,0);perto(a.giro,0);
  a=mede([lado,0,0],[0,-1,0],[0,0,1]);perto(a.giro,90);                 // mão para baixo: rotação interna
  a=mede([0,0,1],[0,1,0],[0,0,-1]);perto(a.plano,90);perto(a.giro,0);   // cotovelo para baixo
 }
 // Tetos um pouco acima do medido: pegam regressão, não aprovam o movimento.
 const TETO={over:{ombro:1,pronacao:30,inversoes:0},side:{ombro:1,pronacao:21,inversoes:0},rise:{ombro:1,pronacao:33,inversoes:0},
  duelo:{ombro:1,pronacao:6,inversoes:8},
  // Defeito conhecido, à parte para não esconder o golpe: sem a acha, a mão que segura o braço ferido do outro lado força o ombro.
  'sem acha':{ombro:30,pronacao:6,inversoes:5,dobradica:6}};
 let desvioHaste=0,viradaHaste=0;   // haste desenhada contra a simulada, em graus
 const cenas={},ultimo={},inversoes=[];
 const INVERSAO=1350;   // graus por segundo entre um osso e o anterior (45° num quadro de 1/30 s)
 const entre=(A,B)=>M4.mulA(M4.inv(A),B);
 const giro=(A,B)=>{let s=0;for(const j of [0,1,2,4,5,6,8,9,10])s+=A[j]*B[j];return Math.acos(clampR((s-1)/2,-1,1))*GRAU};
 function registrar(cena,quem,M,cabo,t,dt){
  const c=cenas[cena]||(cenas[cena]={n:0,ombro:0,pronacao:0,escapula:0,cotovelo:0,inversoes:0,frouxo:[],dobradica:[]});
  for(const b of [4,6]){
   const a=angulosBraco(M,b,cabo),e=excessosBraco(a);
   for(const v of Object.values(a))assert(v===null||Number.isFinite(v));
   c.n++;if(Math.abs(e.giro)>5)c.ombro++;if(Math.abs(e.pronacao)>5)c.pronacao++;
   if(a.elevacao>LIM_BRACO.elevacao||Math.abs(a.recuo)>LIM_BRACO.recuo)c.escapula++;
   if(a.flexao>LIM_BRACO.flexao)c.cotovelo++;
   c.dobradica.push(a.dobradica);if(a.frouxo!==null)c.frouxo.push(a.frouxo);
   for(const [junta,A,B] of [['ombro',13,b],['cotovelo',b,b+1]]){
    const R=entre(M[A],M[B]),k=[quem,b,junta].join(),v=ultimo[k];
    if(v&&t-v.t<dt*1.01){
     const w=giro(v.R,R)/dt;
     if(w>INVERSAO){c.inversoes++;inversoes.push({cena,quem,lado:b===4?'direito':'esquerdo',junta,t:+t.toFixed(3),grausPorS:Math.round(w),
      mao:M4.p(M[b+1],[0,-LB,0]).map(x=>+x.toFixed(2))})}
    }
    ultimo[k]={R,t};
   }
  }
 }
 for(const nome of ['over','side','rise']){
  const m={};
  for(let i=0;i<=240;i++){
   const t=i/60,p=sample(CLIPS[nome],(t%2)/2),r=bake(p),fim=[5,7].map(b=>M4.p(r.M[b],[0,-LB,0]));
   const M=poseVisual(m,p,{mdl:r.mdl.slice()},t);
   for(const y of [W0,1.4,W1])assert(M4.p(M[12],[0,y,0])[1]>.12,nome+" atingiu o solo");
   [5,7].forEach((b,k)=>perto(len(sub(M4.p(M[b],[0,-LB,0]),fim[k])),0));   // a correção não tira a mão do lugar
   registrar(nome,nome,M,M[12],t,1/60);
  }
 }
 for(const seed of [1415,42,777,117,119]){
  dueloLab.iniciar(seed);const haste={};
  for(let i=0;i<360;i++)for(const [j,o] of dueloLab.avancar().entries()){
   if(o.m.down)continue;
   const p=poseRespirada(o.m,poseDe(o.m));
   if(o.bruta&&p.db){
    const e=o.bruta[12].slice(4,7),d=nrm(p.db),a=Math.acos(clampR(dot(e,d),-1,1))*GRAU,v=haste[j];
    desvioHaste=Math.max(desvioHaste,a);
    if(v&&v.i===i-1)viradaHaste=Math.max(viradaHaste,(Math.acos(clampR(dot(e,v.e),-1,1))-Math.acos(clampR(dot(d,v.d),-1,1)))*GRAU);
    haste[j]={i,e,d};
   }
   registrar(o.m.larga?'sem acha':'duelo',seed+'/'+(j?'francês':'inglês'),o.M,o.bruta?o.M[12]:null,simT,1/30);
  }
 }
 const q=(a,f)=>!a.length?0:+a.sort((x,y)=>x-y)[Math.floor(f*(a.length-1))].toFixed(1),pct=(v,n)=>+(100*v/n).toFixed(1);
 const r=Object.fromEntries(Object.entries(cenas).map(([k,c])=>[k,{amostras:c.n,'escápula %':pct(c.escapula,c.n),'ombro %':pct(c.ombro,c.n),
  'cotovelo %':pct(c.cotovelo,c.n),'antebraço e punho %':pct(c.pronacao,c.n),'mão fora do cabo p50':q(c.frouxo,.5),'p95':q(c.frouxo,.95),
  'dobradiça p99':q(c.dobradica,.99),inversões:c.inversoes}]));
 console.table(r);
 for(const i of inversoes)console.log(JSON.stringify(i));
 console.log('Haste desenhada contra a simulada, em graus. Maior desvio',+desvioHaste.toFixed(1),'maior virada extra num quadro',+viradaHaste.toFixed(1));
 if(antes)return;
 assert(r["sem acha"]?.amostras>0,"O duelo deve exercitar a soltura da acha");
 assert(desvioHaste<15&&viradaHaste<15);
 for(const [k,v] of Object.entries(r)){
  assert.equal(v['escápula %'],0);assert.equal(v['cotovelo %'],0);
  assert(v['mão fora do cabo p50']<1,k);
  assert(v['dobradiça p99']<(TETO[k].dobradica||1)&&v['ombro %']<=TETO[k].ombro&&v['antebraço e punho %']<=TETO[k].pronacao&&v['inversões']<=TETO[k].inversoes,k+' acima do teto');
 }
}
