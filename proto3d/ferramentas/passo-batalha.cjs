// Como os homens andam em batalha, medido no corpo DESENHADO (leve e físico).
// Uso: node ferramentas/passo-batalha.cjs [segundos=8] [semente=1] [mista|espada|acha] ; FIS=40 (padrão) põe 40 homens no corpo físico, FIS=0 nenhum; DIR= outra cópia; JSON=1
// Para cada homem de pé que anda a mais de 0,5 m/s: pés em relação ao quadril no rumo do movimento (média da passada ~0 andando;
// muito negativa = pernas arrastadas para trás), inclinação do tronco, tamanho do passo, pé que escorrega apoiado e altura do pé no ar.
const fs=require('node:fs'),path=require('node:path');
const DIR=process.env.DIR||path.join(__dirname,'..'),le=(...p)=>fs.readFileSync(path.join(DIR,...p),'utf8');
const [,,TS='8',SEM='1',ARM='mista']=process.argv;
const src=[le('..','js','nomes.js'),...['fichas','corpo','caixa','movimento'].map(n=>le(n+'.js'))].join('\n');
(async()=>{let R,Pn;const FIS=+(process.env.FIS??40);if(FIS){R=(await import(path.join(DIR,'duelo','vendor','rapier.mjs'))).default;Pn=await import(path.join(DIR,'duelo','ponte.js'))}
await Function('cfg',src+'\nreturn ('+teste.toString()+')(cfg)')({R,Pn,T:+TS,s:+SEM,arm:ARM,json:process.env.JSON,FIS,confere:!process.env.DIR})})();
async function teste(cfg){
 let seed=cfg.s*7919;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const C={acha:[100,0,0,0,0],espada:[0,100,0,0,0],adaga:[0,0,100,0,0]},comp=cfg.arm==='mista'?[C.adaga,C.espada]:[C[cfg.arm],C[cfg.arm]];
 Object.assign(P,{porFileira:12,fileiras:4,colT:[12,12],filT:[4,4],espaco:.75,forca:450,massa:1,coragem:0,pressao:1,folego:1,tempo:1,arm:['nenhuma','nenhuma'],arcos:false,disc:[.65,.65],empurra:1,lama:.25,flechas:0,arqueiros:0,espacoPessoal:true,composicao:comp,trecho:0});
 resetCaixa();prepararFichas();sel=null;
 const ponte=cfg.R?await cfg.Pn.criarPonte(cfg.R,{men:()=>men,stats:()=>stats,jogador:()=>null,sel:()=>sel,simT:()=>simT,grupo:()=>cfg.FIS,CBOX,CESC,bake,poseDe,toW,ferir:(...a)=>ferir(...a),evento,armDe,vontadeJog,jogRumo,toque:toqueDe,emRiste,posto,golpeAtual,saiDaFisica,cair,braco:bracoAte,acerta:typeof acertaFisico==='function'?acertaFisico:null}):null;
 const G=180/Math.PI,H=new Map(),A={},dt=1/30;
 for(let f=0;f<cfg.T*30;f++){passoCaixa(dt);
  if(ponte){if(!sel||sel.down)sel=men.find(m=>!m.down&&m.nb.some(o=>o.team!==m.team&&!o.down&&hyp(o.x-m.x,o.z-m.z)<2))||null;for(const m of men)if(m.fis){m.corre=!!(m.caca||m.flanco&&!inimigoFirme(m,m.alc+.6));if(typeof andarDe==='function')m.an=andarDe(m)}ponte.passo(dt)}
  for(const m of men)respirar(m,dt);atualizarFeridas();
  for(const m of men){if(m.down||m.recupera||m.ajoelha||m.senta){H.delete(m);continue}
   let M=m.fisM;const fis=!!M;if(!M){if(m.fis)continue;const p=poseRespirada(m,poseDe(m));M=poseVisual(m,p,{mdl:bake(p).mdl.slice()},simT)}
   const t=(b,q)=>M4.p(M[b],q),W=q=>toW(m,q);
   const qd=W(sc(add(t(8,[0,0,0]),t(10,[0,0,0])),.5)),ca=W(t(13,[0,.2,0])),pe=[W(t(9,[0,-LS,0])),W(t(11,[0,-LS,0]))];
   const h=H.get(m)||{q:[],pe:[null,null],ap:[null,null],ar:[0,0]};H.set(m,h);if(h.fis!==fis){h.q=[];h.ap=[null,null];h.pe=[null,null];h.fis=fis}
   h.q.push(qd);if(h.q.length>16)h.q.shift();if(h.q.length<16)continue;
   const v=sc(sub(qd,h.q[0]),2),sp=hyp(v[0],v[2]);const ant=h.pe;h.pe=pe;if(sp<.5||!ant[0])continue;const u=[v[0]/sp,0,v[2]/sp];
   const rumo=u[0]*Math.sin(m.yaw)+u[2]*Math.cos(m.yaw),g=(fis?'físico ':'leve ')+(m.flee?'foge':rumo>.7?'frente':rumo<-.5?'costas':'lado')+(sp>1.5?' corre':' anda');
   const a=A[g]||(A[g]={n:0,cm:0,tras:0,inc:0,incs:[],passos:[],desl:0,nd:0,alt:[],homens:new Map(),v:0});a.n++;a.v+=sp;
   const x=pe.map(p=>dot(sub(p,qd),u)),cm=(x[0]+x[1])/2;a.cm+=cm;if(x[0]<-.05&&x[1]<-.05)a.tras++;
   const T=sub(ca,qd),inc=Math.atan2(dot(T,[Math.sin(m.yaw),0,Math.cos(m.yaw)]),T[1])*G;a.incs.push(inc);
   const hm=a.homens.get(m)||{i:0,n:0,l:[]};hm.i+=inc;hm.n++;a.homens.set(m,hm);
   for(let i=0;i<2;i++){const d=hyp(pe[i][0]-ant[i][0],pe[i][2]-ant[i][2]),vp=d/dt;
    if(vp<.35){if(h.ap[i]===null){if(h.ult){const s=dot(sub(pe[i],h.ult),u);if(h.quem===1-i&&s>.02){a.passos.push(s);hm.l.push(s);if(h.alt)a.alt.push(h.alt)}}h.ult=pe[i];h.quem=i}h.ap[i]=1;h.alt=0}
    else{h.ap[i]=null;h.alt=Math.max(h.alt||0,pe[i][1]);}
    if(pe[i][1]<.1){a.nd++;if(vp>.3)a.desl++}}
  }}
 const med=(v,k=.5)=>{v=v.slice().sort((a,b)=>a-b);return v.length?v[Math.floor(k*(v.length-1))]:0},r=x=>+x.toFixed(2),out={};
 for(const [g,a] of Object.entries(A).sort())if(a.n>40){const hs=[...a.homens.values()].filter(h=>h.n>20).map(h=>h.i/h.n);
  out[g]={n:a.n,vel:r(a.v/a.n),pesNoQuadril_cm:Math.round(100*a.cm/a.n),doisPesAtras:Math.round(100*a.tras/a.n),tronco:Math.round(med(a.incs)),tronco90:Math.round(med(a.incs,.9)),passo_cm:Math.round(100*med(a.passos)),passo10a90:[.1,.9].map(k=>Math.round(100*med(a.passos,k))).join('-'),peRente:Math.round(100*a.desl/Math.max(1,a.nd)),alturaPe_cm:Math.round(100*med(a.alt)),troncoEntreHomens:hs.length>2?Math.round(med(hs,.1))+' a '+Math.round(med(hs,.9)):'-'}}
 const o=out['físico frente anda'];   // medido: 12 a 19%, 14 a 17%, 47 a 51 cm (antes da correção: 30 a 33%, 40 a 42%, 33 a 41 cm)
 if(cfg.confere&&cfg.FIS&&(o.doisPesAtras>25||o.peRente>25||o.passo_cm<42)){console.error('andar arrastado',o);process.exitCode=1}
 if(cfg.json)console.log(JSON.stringify(out));else console.table(out)}
