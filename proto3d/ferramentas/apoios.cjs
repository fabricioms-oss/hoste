// node ferramentas/apoios.cjs — peso por pé: subida contínua, corpo de baixo cedendo, ossos inteiros
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+teste.toString()+')(assert)')(assert);
function teste(assert){
 const caido=(x,z,fd,chao,tq)=>Object.assign(novo(0,x,z,0,tq),{down:true,fall:1,fd,queda:'costas',chao,depois:chao,tq,qv:3,tc:5,nb:[],nbw:[],temp:1,diario:[],roll0:0,ladoQ:1,qT:1});
 for(const hz of [30,60,120]){
  const dt=1/hz;
  P.apoios=true;resetCaixa();
  // atravessa dois corpos cruzados: a pelve sobe, mas nunca de repente
  const a=caido(0,0,1.45,'morto',1),b=caido(.1,.15,2.9,'morto',2),m=Object.assign(novo(0,0,-1.6,0,0),{nb:[],nbw:[],temp:1,diario:[],st:'marcha'});
  men=[a,b,m];let y0=null,vmax=0,alto=0,cede=0;const antes=[];
  for(let i=0;i<5*hz;i++){
   montaPilhas(dt);cargaCorporal(m);m.vz+=clampR((m.z>2?0:.8)-m.vz,-3*dt,3*dt);m.z+=m.vz*dt;passoPes(m,dt);
   if(i===hz>>1)antes.push(a.apC.L[0],a.apC.L[1]);
   const M=bake(poseDe(m)).M,y=M[1][13];assert(Number.isFinite(y));
   if(y0!=null&&i>hz)vmax=Math.max(vmax,Math.abs(y-y0)*hz);y0=y;alto=Math.max(alto,m.hPe);
   if(antes.length)cede=Math.max(cede,antes[0]-a.apC.L[0],antes[1]-a.apC.L[1]);
   for(const c of[a,b]){const B=bake(poseDe(c)).M;
    for(const[s,e,l]of[[4,5,LA],[6,7,LA],[8,9,LC],[10,11,LC]])assert(Math.abs(len(sub(B[s].slice(12,15),B[e].slice(12,15)))-l)<.001);}
  }
  assert(alto>.1,'subiu nos corpos '+alto);assert(vmax<1.4,'pelve saltou: '+vmax+' m/s a '+hz);
  assert(cede>.02,'corpo de baixo não cedeu '+cede);
  assert(b.hBase>.03,'quem caiu por cima fica por cima');
  assert(m.hPe<.02,'voltou ao chão');
  // a fila reage à queda de quem está na frente
  m.vz=0;m.frente=novo(0,m.x,m.z+.9,0,0);m.frente.st='golpe';
  for(let i=0;i<hz;i++)respirar(m,1/hz);
  const p=poseDePe(m),q=poseRespirada(m,p);
  assert.ok(q.gb[1]>p.gb[1]+.14);
  m.frente.down=true;
  for(let i=0;i<hz;i++)respirar(m,1/hz);
  assert.ok(m.respiracao.fila<.01);
  console.log(hz+' Hz: subiu',alto.toFixed(2),'m, pelve no máximo',vmax.toFixed(2),'m/s, corpo de baixo cedeu',(cede*100).toFixed(1),'cm');
 }
 console.log('Peso por pé verificado');
}
