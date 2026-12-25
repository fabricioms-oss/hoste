// Arma que atravessa corpo e arma que sai da mão, medido na pose DESENHADA (30 Hz), com o padrão da caixa de areia.
// FIS=1: segue um homem da frente, com o corpo físico (duelo/ponte.js) ligado em volta dele, e mede só esses homens.
// ORDEM=falange (ou parede, defende): os vermelhos recebem a ordem e os azuis atacam. COMP='[[0,0,0,0,100],[0,100,0,0,0]]': armas por lado.
// Uso: node ferramentas/armas.cjs [segundos=40] [sementes=1,2,3] [homens por fileira=22] [pasta do proto3d]
const fs=require('node:fs'),path=require('node:path');
const [,,TS='40',SEM='1,2,3',COL='22',DIR=path.join(__dirname,'..')]=process.argv;
const le=(...p)=>fs.readFileSync(path.join(DIR,...p),'utf8');
const src=[le('..','js','nomes.js'),...['fichas','corpo','caixa','movimento'].map(n=>le(n+'.js'))].join('\n');
(async()=>{let R,Pn;if(process.env.FIS){R=(await import(path.join(DIR,'duelo','vendor','rapier.mjs'))).default;Pn=await import(path.join(DIR,'duelo','ponte.js'))}
await Function('cfg',src+'\nreturn ('+teste.toString()+')(cfg)')({R,Pn,Q:Pn?(await import(path.join(DIR,'duelo','fisica.js'))).Q.rot:null,T:+TS,sem:SEM.split(',').map(Number),col:+COL})})();
async function teste(cfg){
 const T={q:0,fura:0,furaIni:0,furaAmi:0,parado:0,ep:0,epFant:0,epDur:0,mao:[],maoE:[],palma:[],salto:0,ms:0,passos:0,golpes:0,acertos:0,amigos:0,aparos:0,caidos:[],fim:[],E:[],dur:{},estados:{}};
 for(const s0 of cfg.sem){let seed=s0*7919;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  Object.assign(P,{porFileira:cfg.col,fileiras:5,colT:[cfg.col,cfg.col],filT:[5,5],espaco:.75,forca:450,massa:1,coragem:0,pressao:1,folego:1,tempo:1,arm:['nenhuma','nenhuma'],arcos:false,disc:[.65,.65],empurra:1,lama:.25,flechas:0,arqueiros:0,espacoPessoal:true,composicao:process.env.COMP?JSON.parse(process.env.COMP):[[0,0,100,0],[0,100,0,0]]});
  resetCaixa();prepararFichas();if(process.env.ORDEM){const l=t=>men.map((m,i)=>m.team===t?i:-1).filter(i=>i>=0);ordenar(l(0),null,null,process.env.ORDEM);atacar(l(1))}sel=null;const ponte=cfg.R?await cfg.Pn.criarPonte(cfg.R,{men:()=>men,stats:()=>stats,jogador:()=>null,sel:()=>sel,simT:()=>simT,CBOX,CESC,bake,poseDe,toW,ferir:(...a)=>ferir(...a),evento,armDe,vontadeJog,jogRumo,toque:toqueDe,emRiste,posto,golpeAtual,saiDaFisica,cair,braco:bracoAte}):null;let fisN=0;
  const fer0=ferir;ferir=function(o,m,c,tipo,E,...r){if(m&&m.sa){m._hitT=simT;if(m.fis&&m.sa.tipo==='espada'){T.ft=T.ft||{};T.ft[tipo]=(T.ft[tipo]||0)+1}if(m.sa.tipo==='espada'&&m.sa.tg==='corte'&&m.sa.vb&&!m.fis&&len(m.sa.vb)>1){const x=bake(poseDe(m)).mdl[19].slice(0,3);(T.fio||(T.fio=[])).push(Math.acos(Math.min(1,Math.abs(dot(nrm(m.sa.vb),x))))*57.3)}T.E.push(E);if(!m.fis&&m.sa.tg==='furo'&&m.seg&&c.p&&!c.caido){const s=m.sa,[a,b]=m.seg,u=len(sub(b,c.p));(T.pt||(T.pt={}));(T.pt[s.tipo]||(T.pt[s.tipo]=[])).push(u)}((T.Ea||(T.Ea={}))[m.sa.tipo+' '+tipo]||(T.Ea[m.sa.tipo+' '+tipo]=[])).push(E)}return fer0(o,m,c,tipo,E,...r)};
  const ant=new Map(),ep=new Map();
  for(let f=0;f<cfg.T*30;f++){
   const t0=performance.now();passoCaixa(1/30);if(ponte){if(f>150&&(!sel||sel.down))sel=men.find(m=>!m.down&&m.nb.some(o=>o.team!==m.team&&!o.down&&hyp(o.x-m.x,o.z-m.z)<2))||null;ponte.passo(1/30)}for(const m of men)respirar(m,1/30);atualizarFeridas();T.ms+=performance.now()-t0;T.passos++;
   const V=new Map();
   for(const m of men){if(m.fisM){const g=[m._cb,m._ab,m._abT,m._cf];caixasDeM(m,m.fisM);V.set(m,{M:m.fisM,cb:{cb:m._cb,ab:m._ab,abT:m._abT}});[m._cb,m._ab,m._abT,m._cf]=g;continue}const base=poseDe(m),p=poseRespirada(m,base),r=bake(p),M=poseVisual(m,p,{mdl:r.mdl.slice()},simT);
    const cb={};cb.x=m.x;cb.z=m.z;cb.yaw=m.yaw;const g=m._cb,ab=m._ab,abT=m._abT,cf=m._cf;caixasDeM(m,M);Object.assign(cb,{cb:m._cb,ab:m._ab,abT:m._abT});m._cb=g;m._ab=ab;m._abT=abT;m._cf=cf;V.set(m,{M,cb})}
   const testa=(o,A,B)=>{const c=V.get(o).cb,g=[o._cb,o._ab,o._abT,o._cf];o._cb=c.cb;o._ab=c.ab;o._abT=c.abT;o._cf=frameN;const t=segCorpo(o,A,B,-.025,true);[o._cb,o._ab,o._abT,o._cf]=g;return t>=0};
   for(const m of men){const sa=m.sa;if(ponte&&!m.fisM||m.down||!sa||!sa.sacada||m.ajoelha||m.mata){ant.delete(m);ep.delete(m);continue}
    const M=V.get(m).M,b=sa.tipo==='espada'?19:sa.tipo==='malho'?21:sa.tipo==='lanca'?23:20,L=b===23?[.05,2.28]:b===19?[.09,.85]:b===21?[.05,1.0]:[.06,.34];
    const A=toW(m,M4.p(M[b],[0,L[0],0])),B=toW(m,M4.p(M[b],[0,L[1],0])),mD=M4.p(M[5],[0,-LB,0]),mE=M4.p(M[7],[0,-LB,0]);
    const pg=b===19?PEG_E[sa.peg]:b===21?PEG_M[sa.peg]:b===23?{R:punhoL(sa),L:null}:{R:0,L:null},cabo=y=>M4.p(M[b],[0,y,0]);if(m.fisM){const a=m.fis.arma;T.q++;if(a){const w=y=>{const q=a.b.rotation(),p=a.b.translation();return add([p.x,p.y,p.z],cfg.Q([q.x,q.y,q.z,q.w],[0,y,0]))},mm=l=>{const p=m.fis.b['mao'+l].translation();return[p.x,p.y,p.z]};for(const j of a.juntas){
      const alvo=w(j.y),dir=j.lado==='D';
      (dir?T.mao:T.maoE).push(len(sub(mm(j.lado),alvo)));
      T.palma.push(len(sub(toW(m,dir?mD:mE),alvo)));
     }const vp=m.seg&&ant.get(m)?len(sub(m.seg[1],ant.get(m).B))*30:0;if(vp>40)T.rapida=(T.rapida||0)+1}}
    else{T.q++;T.mao.push(len(sub(mD,cabo(b===20?0:typeof apoioDireito==="function"?apoioDireito(sa):pg.R))));if(pg.L!=null&&sa.st!=='troca')T.maoE.push(len(sub(mE,cabo(pg.L))))}
    if(m.esc&&b===23&&M[24]){T.eq=(T.eq||0)+1;const I=M4.inv(M[24]),a=M4.p(I,M4.p(M[23],[0,0,0])),c=M4.p(I,M4.p(M[23],[0,2.3,0])),u=a[2]/(a[2]-c[2]);if(u>0&&u<1&&hyp(a[0]+(c[0]-a[0])*u,a[1]+(c[1]-a[1])*u)<ESC_R-.02)T.proprio=(T.proprio||0)+1}
    const pv=ant.get(m);if(pv&&len(sub(B,pv.B))>1.2)T.salto++;
    T.estados[sa.st]=(T.estados[sa.st]||0)+1;
    let quem=null;for(const o of m.nbw){if(!V.has(o)||segEixo(A,B,o)>1.1&&!o.down)continue;
     if(testa(o,A,B)){quem=o;break}
     if(pv&&!o.down)for(let k=1;k<6;k++){const u=k/6,l=(a,b)=>a.map((v,i)=>v+(b[i]-v)*u);if(testa(o,l(pv.A,A),l(pv.B,B))){quem=o;break}}
     if(quem)break}
    if(quem){T.fura++;if(quem.team===m.team)T.furaAmi++;else T.furaIni++;if(sa.st==='guarda')T.parado++;
     const e=ep.get(m);if(e&&e.o===quem)e.n++;else{if(e)fecha(e);ep.set(m,{o:quem,m,t:simT,n:1})}}
    else{const e=ep.get(m);if(e&&simT-e.t-e.n/30>.1){fecha(e);ep.delete(m)}}
    ant.set(m,{A,B})}}
  function fecha(e){T.ep++;T.epDur+=e.n/30;if(!(e.m._hitT>=e.t-.12&&e.m._hitT<=e.t+e.n/30+.12))T.epFant++}
  ferir=fer0;for(const k in (stats.fx||{})){const mm=/^(entrou|abriu) ([0-9.]+) cm$/.exec(k);const g=mm?mm[1]:/osso|órgãos/.test(k)?k:null;if(!g)continue;const X=(T.fx||(T.fx={}));X[g]=X[g]||{n:0,cm:0};X[g].n+=stats.fx[k];if(mm)X[g].cm+=stats.fx[k]*+mm[2]}for(const k of ["series","fintas","respostas","tentaAparar","cortados","segurou"])(T.x||(T.x={}))[k]=(T.x[k]||0)+(stats[k]||0);T.golpes+=stats.golpes1||0;T.acertos+=stats.acertos;T.amigos+=stats.amigos;T.aparos+=stats.aparos;T.caidos.push([0,1].map(t=>men.filter(m=>m.team===t&&m.down).length).join('×'))}
 const pc=(a,p)=>{const s=a.slice().sort((x,y)=>x-y);return s[Math.floor((s.length-1)*p)]||0},f=(x,n=1)=>x.toFixed(n);
 console.log(`lâmina dentro de corpo: ${f(100*T.fura/T.q,2)}% do tempo (inimigo ${f(100*T.furaIni/T.q,2)}, amigo ${f(100*T.furaAmi/T.q,2)}, em guarda ${f(100*T.parado/T.q,2)})`);
 if(T.eq)console.log(`lança através do próprio escudo: ${f(100*(T.proprio||0)/T.eq,2)}% do tempo`);
 console.log(`travessias: ${T.ep}, sem ferir ninguém ("fantasma") ${T.epFant}, duração média ${f(1000*T.epDur/T.ep,0)} ms`);
 if(T.palma.length)console.log(`palma desenhada→junta ativa: p95 ${f(100*pc(T.palma,.95),2)} máx ${f(100*pc(T.palma,1),2)} cm`);
 console.log(`mão direita→punho: p50 ${f(100*pc(T.mao,.5))} p95 ${f(100*pc(T.mao,.95))} p99 ${f(100*pc(T.mao,.99))} máx ${f(100*pc(T.mao,1))} cm; > 8 cm em ${f(100*T.mao.filter(x=>x>.08).length/T.mao.length,2)}% do tempo`);
 console.log(`mão esquerda→arma: p50 ${f(100*pc(T.maoE,.5))} p95 ${f(100*pc(T.maoE,.95))} máx ${f(100*pc(T.maoE,1))} cm; ponta saltou > 1,2 m num quadro: ${T.salto}`);
 console.log(`golpes ${T.golpes}, acertos ${T.acertos}, amigos ${T.amigos}, aparos ${T.aparos}; energia p10/p50/p90 ${[.1,.5,.9].map(p=>f(pc(T.E,p),0)).join('/')} J; caídos vermelhos×azuis ${T.caidos.join(' ')}; ${f(T.ms/T.passos)} ms/passo`);if(T.ft)console.log('corpo físico, golpes de espada:',JSON.stringify(T.ft));for(const k in T.pt||{})console.log(k,`estocadas: ${T.pt[k].length}, contato a até 10 cm da ponta em ${f(100*T.pt[k].filter(x=>x<.1).length/T.pt[k].length,0)}%`);if(T.fio)console.log(`ângulo entre o fio e o movimento no corte: p50 ${f(pc(T.fio,.5),0)}° p90 ${f(pc(T.fio,.9),0)}°; de chapa (> 45°) ${f(100*T.fio.filter(x=>x>45).length/T.fio.length,0)}% de ${T.fio.length}`);for(const k in T.Ea)console.log(k,T.Ea[k].length,[.1,.5,.9].map(p=>f(pc(T.Ea[k],p),0)).join('/'),'J');if(stats.noEscudo)console.log('golpes parados no escudo',stats.noEscudo,'· escudadas',stats.escudadas||0,'· lança trocada por espada',stats.lancaParaEspada||0);if(cfg.R)console.log('ponta acima de 40 m/s em',T.rapida||0,'quadros');console.log(JSON.stringify(T.x),JSON.stringify(T.estados));
 if(T.fx)console.log('profundidade',Object.entries(T.fx).map(([k,v])=>k+' '+v.n+(v.cm?' (média '+(v.cm/v.n).toFixed(1)+' cm)':'')).join('; '));
}
