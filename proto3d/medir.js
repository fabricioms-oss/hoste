'use strict';
// Medidor de sobreposição (independente da física): conta o que se atravessa no estado atual, com a geometria desenhada.
// Uso no console: medir()  →  {armaArma, armaCorpo, armaProprio, corpoCorpo, bracoCorpo, vivoCaido, caidoCaido}
function medir(){const vivos=men.filter(m=>!m.down),caidos=men.filter(m=>m.down&&m.fall>=1),R={armaArma:0,armaCorpo:0,armaProprio:0,corpoCorpo:0,bracoCorpo:0,vivoCaido:0,caidoCaido:0};
 const seg=m=>{let[g,d]=wgeo(m.az,m.el,m.ext,m);g=sub(g,sc(d,m.mao||0));return[toW(m,add(g,sc(d,-.32))),toW(m,add(g,sc(d,1.7))),g,d]};
 // caixas do desenho (espaço do corpo): tronco com ombreiras, cabeça, pelve
 // caixas do desenho na pose atual (todas as peças da malha do corpo; braços só contam nos outros)
 const CX=new Map();for(const o of vivos){const M=bake(poseDe(o)).M;CX.set(o,CBOX.map(k=>({I:M4.inv(M[k.b]),c:k.c,h:k.h,braco:k.braco})))}
 const dentro=(o,p,folga,bracos=true)=>{const q=toB(o,p);for(const k of CX.get(o)){if(k.braco&&!bracos)continue;const L=M4.p(k.I,q);
  if(Math.abs(L[0]-k.c[0])<k.h[0]+folga&&Math.abs(L[1]-k.c[1])<k.h[1]+folga&&Math.abs(L[2]-k.c[2])<k.h[2]+folga)return true}return false};
 const S=vivos.map(seg);
 for(let i=0;i<vivos.length;i++){const m=vivos[i],[a,b,g,d]=S[i];
  for(let j=i+1;j<vivos.length;j++)if(segDist(a,b,S[j][0],S[j][1])<.04)R.armaArma++;
  let fura=false,propria=false;
  for(let r=-.32;r<=1.7;r+=.025){const p=toW(m,add(g,sc(d,r)));
   for(const o of vivos)if(o!==m&&Math.hypot(o.x-p[0],o.z-p[2])<.9&&dentro(o,p,-.01))fura=true;
   if((r<-.1||r>.65)&&dentro(m,p,-.03,false))propria=true}
  if(fura)R.armaCorpo++;if(propria)R.armaProprio++;
  for(let j=i+1;j<vivos.length;j++){const o=vivos[j];if(Math.hypot(o.x-m.x,o.z-m.z)>.8)continue;
   // tronco×tronco (caixas 2D giradas, teste de eixos separadores)
   const box=u=>{const c=Math.cos(u.yaw),s=Math.sin(u.yaw);return{c:[u.x,u.z],ax:[[c,-s],[s,c]],h:[.31,.12]}};const A=box(m),B=box(o);let sep=false;
   for(const ax of[...A.ax,...B.ax]){const pr=X=>Math.abs(X.ax[0][0]*ax[0]+X.ax[0][1]*ax[1])*X.h[0]+Math.abs(X.ax[1][0]*ax[0]+X.ax[1][1]*ax[1])*X.h[1];
    if(Math.abs((B.c[0]-A.c[0])*ax[0]+(B.c[1]-A.c[1])*ax[1])>pr(A)+pr(B)-.02){sep=true;break}}if(!sep)R.corpoCorpo++}
  // braços (cotovelos e mãos do desenho) dentro de outro corpo
  const r=bake(poseDe(m)),pel=r.rel[1];
  for(const b2 of[5,7]){const M=M4.mul(pel,r.rel[b2]);for(const q of[M4.p(M,[0,0,0]),M4.p(M,[0,-.29,0])]){const p=toW(m,q);
   for(const o of vivos)if(o!==m&&Math.hypot(o.x-p[0],o.z-p[2])<.9&&dentro(o,p,-.03,false)){R.bracoCorpo++;break}}}
  // vivo pisando dentro de um caído
  for(const c of caidos){const hx=c.x-Math.sin(c.yaw)*1.6,hz=c.z-Math.cos(c.yaw)*1.6;if(segDist([m.x,0,m.z],[m.x,0,m.z],[c.x,0,c.z],[hx,0,hz])<.26)R.vivoCaido++}}
 for(let i=0;i<caidos.length;i++)for(let j=i+1;j<caidos.length;j++){const a=caidos[i],b=caidos[j];
  if(segDist([a.x,0,a.z],[a.x-Math.sin(a.yaw)*1.6,0,a.z-Math.cos(a.yaw)*1.6],[b.x,0,b.z],[b.x-Math.sin(b.yaw)*1.6,0,b.z-Math.cos(b.yaw)*1.6])<.26)R.caidoCaido++}
 R.vivos=vivos.length;R.caidos=caidos.length;return R}
