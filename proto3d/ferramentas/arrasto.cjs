// Arrastar o amigo: distância entre a mão de quem puxa e o corpo desenhado do caído, e quanto o corpo anda sem ser tocado.
// Uso: node ferramentas/arrasto.cjs [semente=1] [segundos=45]
const fs=require('node:fs'),R=require('node:path').join(__dirname,'..'),SD=+(process.argv[2]||1),TS=+(process.argv[3]||45);
const src=fs.readFileSync(R+'/../js/nomes.js','utf8')+'\n'+['corpo','caixa','movimento','fichas'].map(n=>fs.readFileSync(R+'/'+n+'.js','utf8')).join('\n');
Function('SD','TS',src+'\n('+t.toString()+')(SD,TS)')(SD,TS);
function t(SD,TS){let seed=SD*7919;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 Object.assign(P,{porFileira:22,fileiras:5,colT:[22,22],filT:[5,5],espaco:.75,forca:450,massa:1,coragem:0,pressao:1,arm:['nenhuma','nenhuma'],arcos:false,disc:[.65,.65],empurra:1,lama:.25,flechas:0,arqueiros:0,espacoPessoal:true,composicao:[[0,0,100,0],[0,100,0,0]]});
 resetCaixa();prepararFichas();
 const osso=(m)=>{const p=poseRespirada(m,poseDe(m));return poseVisual(m,p,{mdl:bake(p).mdl.slice()},simT)};
 // distância de um ponto do mundo às caixas da malha do caído
 const dist=(f,M,w)=>{const q=toB(f,w);let d=9;for(const k of CBOX){const l=M4.p(M4.inv(M[k.b]),q),e=l.map((v,i)=>Math.max(0,Math.abs(v-k.c[i])-k.h[i]));d=Math.min(d,len(e))}return d};
 const D=[],ant=new Map();let solto=0,anda=0,semMao=0,n=0,ms=0,salto=0;
 for(let i=0;i<TS*30;i++){const t0=performance.now();passoCaixa(1/30);for(const m of men)respirar(m,1/30);atualizarFeridas();ms+=performance.now()-t0;
  for(const m of men){const f=m.resgata;if(!f||m.down){ant.delete(m);continue}n++;
   const V=osso(m),F=osso(f),d=Math.min(...(m.maosPux||[1]).map(l=>dist(f,F,toW(m,M4.p(V[l<0?5:7],[0,-LB,0]))))),h=toW(m,M4.p(V[7],[0,-LB,0])),a=ant.get(m);
   if(a&&a.f===f){const u=hyp(f.x-a.x,f.z-a.z);if(m.pux===null||m.pux===undefined&&typeof pegaGola==='function')solto+=u;else if(u>.004){D.push(d);anda+=u;if(d>.05)semMao+=u}if(len(sub(h,a.h))>.25)salto++}ant.set(m,{f,x:f.x,z:f.z,h})}}
 D.sort((a,b)=>a-b);const q=u=>D.length?(D[D.length*u|0]*100).toFixed(1):'-';
 console.log(`semente ${SD}: resgates ${stats.resgates||0} (levados ${stats.resgatados||0}), arrastando ${(n/30).toFixed(0)} s; mão-corpo com o corpo andando p10/50/90 ${q(.1)}/${q(.5)}/${q(.9)} cm; andou ${anda.toFixed(1)} m, (mais ${solto.toFixed(1)} m se arrastando sozinho ou empurrado, antes de pegarem) sem mão ${(100*semMao/(anda||1)).toFixed(0)}%; saltos ${salto}; mortos ${stats.mortos}; ${(ms/(TS*30)).toFixed(1)} ms`)}
