// node ferramentas/lacos.cjs
// Amigos, pulsos de luta, perseguição conforme a disciplina e trecho fraco.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 const cena=(seed,extra={})=>{Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  Object.assign(P,{colT:[14,14],filT:[4,4],espaco:.75,forca:450,massa:1,coragem:0,empurra:1,pressao:1,disc:[.65,.65],lama:.25,arm:['nenhuma','nenhuma'],espacoPessoal:true,trecho:0,composicao:[[0,100,0,0,0],[0,100,0,0,0]]},extra);resetCaixa()};
 const passo=()=>{passoCaixa(1/30);for(const m of men)respirar(m,1/30)};
 // amigos: até quatro vizinhos do mesmo lado, sempre dos dois lados, iguais na mesma formação
 cena(1);const rede=()=>men.map(m=>m.amigos.map(f=>men.indexOf(f)).join());const r1=rede();
 let laços=0;for(const m of men){assert(m.amigos.length<=4);laços+=m.amigos.length;
  for(const f of m.amigos){assert(f.team===m.team&&f.amigos.includes(m));assert.equal(Math.abs(f.col-m.col)+Math.abs(f.rank-m.rank),1)}}
 cena(2);assert.deepEqual(rede(),r1);
 // raiva: só de quem viu um amigo ser ferido por inimigo; de costas e longe não vê; golpe do próprio lado não conta
 const o=men.find(m=>m.team===0&&m.rank===1&&m.amigos.length>1),[a,b]=o.amigos,ini=men.find(m=>m.team===1);
 b.x=o.x;b.z=o.z+4;b.yaw=0;   // a 4 m, olhando para o outro lado
 a.z=o.z-1;a.x=o.x;a.yaw=0;
 amigoAtingido(o,a,.6);assert.equal(a.irado,0);
 amigoAtingido(o,ini,.6);assert(a.irado>.5&&a.vinga===ini&&b.irado===0);
 const estranho=men.find(m=>m.team===0&&!o.amigos.includes(m)&&m!==o);assert.equal(estranho.irado,0);
 // batalha: homens recuam para respirar e voltam a lutar; a distância entre as linhas abre e fecha
 cena(3);let voltou=0,lutou=0;const antes=new Set();
 for(let i=0;i<1350;i++){passo();for(const m of men){if(m.down){antes.delete(m);continue}
   if(m.recua>0)antes.add(m);else if(antes.has(m)&&m.tenso<.35){voltou++;antes.delete(m);m._volta=true}
   if(m._volta&&m.sa?.st==='golpe'){lutou++;m._volta=false}}}
 const pulsos=stats.pulsos;assert(pulsos>5&&voltou>5&&lutou>2,'pulsos '+[pulsos,voltou,lutou]);
 // ordem de segurar a linha: ninguém recua por conta própria
 cena(3);ordenar(men.map((m,i)=>i).filter(i=>men[i].team===0),null,null,'parede');
 for(let i=0;i<600;i++){const ja=new Set(men.filter(m=>m.recua>0));passo();assert(!men.some(m=>m.team===0&&m.recua>0&&!ja.has(m)&&!m.solto&&m.stam>.45))}   // quem começou exausto pode terminar o recuo já descansado
 // perseguição: mesmo inimigo em fuga, só a disciplina muda
 const caca=disc=>{let n=0;for(const s of[4,5]){cena(s,{disc:[disc,.65],composicao:[[0,100,0,0,0],[0,100,0,0,0]]});for(let i=0;i<240;i++)passo();const c=stats.cacas||0;
   for(let i=0;i<180;i++){for(const m of men)if(m.team&&!m.down){m.fear=1;m.flee=true}stats.fimT=0;passo()}n+=(stats.cacas||0)-c}return n};
 const solta=caca(.1),firme=caca(.95);assert(solta>=5*Math.max(1,firme),'perseguição '+[solta,firme]);
 // trecho fraco: só o meio do lado escolhido
 cena(6,{trecho:2});const T=men.filter(m=>m.medroso);assert(T.length&&T.length<men.length/4&&T.every(m=>m.team===1&&Math.abs(m.col-6.5)<2));
 P.trecho=0;
 console.log('laços por homem',(laços/men.length).toFixed(1),'· pulsos',pulsos,'· voltaram',voltou,'e lutaram',lutou,'· saíram atrás: indisciplinados',solta,'disciplinados',firme);
}
