// node ferramentas/andar.cjs — cada homem anda do seu jeito: velocidade, cadência, passada e pé de apoio na marcha
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert','igual',src+'\n('+test.toString()+')(assert,igual)')(assert,process.argv.includes('igual'));
function test(assert,igual){
 let s=7;Math.random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
 P.distancia=34;P.andarIgual=igual;resetCaixa();
 const hz=30,D=men.map(()=>({v:0,n:0,vi:[],passos:0,ar:[false,false],desliza:0,pp:null})),dir=[];let err=0,ne=0,salto=0;const py=[];
 for(let i=0;i<hz*11;i++){passoCaixa(1/hz);if(i<hz*3)continue;let r=0;
  men.forEach((m,k)=>{const d=D[k],v=Math.hypot(m.vx,m.vz);d.v+=v;d.n++;d.vi.push(v);if(m.pes[0].ar)r++;
   m.pes.forEach((f,j)=>{if(f.ar&&!d.ar[j])d.passos++;if(!f.ar&&!d.ar[j]&&d.pp)d.desliza=Math.max(d.desliza,Math.hypot(f.p[0]-d.pp[j][0],f.p[1]-d.pp[j][1]));d.ar[j]=f.ar});d.pp=m.pes.map(f=>f.p.slice());
   const y=bake(poseDe(m)).M;assert(y.every(a=>a.every(Number.isFinite)));if(py[k]!=null)salto=Math.max(salto,Math.abs(y[1][13]-py[k]));py[k]=y[1][13]});
  for(const U of UNI){assert(U.ordem==='marcha');err+=U.err;ne++}
  dir.push(r/men.length)}
 const q=a=>{a=[...a].sort((x,y)=>x-y);return{min:a[0],p10:a[a.length*.1|0],med:a[a.length>>1],p90:a[a.length*.9|0],max:a[a.length-1]}};
 const f=(n,a)=>{const o=q(a);console.log(n.padEnd(34),Object.entries(o).map(([k,v])=>k+' '+v.toFixed(2)).join('  '));return o};
 f('velocidade média (m/s)',D.map(d=>d.v/d.n));
 const inst=f('velocidade num instante (m/s)',D.map(d=>d.vi[120])),cad=f('passos por minuto',D.map(d=>d.passos/(d.n/hz)*60));
 f('passada (m)',D.map(d=>d.v/hz/d.passos));const pe=f('fração com o pé direito no ar',dir);
 const desl=Math.max(...D.map(d=>d.desliza));console.log('erro de lugar (m)',(err/ne).toFixed(2),' deslize do pé plantado (m)',desl.toFixed(4),' salto da pelve por quadro (m)',salto.toFixed(3));
 if(igual)return;
 assert(inst.p90-inst.p10>.1,'velocidades iguais');assert(cad.p90-cad.p10>12,'cadências iguais');assert(pe.max<.85,'passo sincronizado');
 assert(err/ne<.6,'formação desfeita');assert(desl<1e-6,'pé desliza');assert(salto<.05,'pelve salta');
}
