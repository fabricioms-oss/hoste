const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+teste.toString()+')(assert)')(assert);
function teste(assert){
 let seed=13;
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 resetCaixa();
 const soldado=(team,z)=>Object.assign(novo(team,0,z,team?Math.PI:0,0),{
  idx:team,nb:[],nbw:[],experiencia:.95,disc:.75,reac:.12,st:'guarda',stam:1,fear:0,press:0});
 const m=soldado(0,0),o=soldado(1,1.5);
 m.nb=m.nbi=[o];o.nb=[m];
 sacar(o,'espada');sacar(m,'espada');
 Object.assign(o.sa,{o:m,st:'arma',t:.2,tg:'furo',golpeId:1,peg:'duas'});
 Object.assign(m.sa,{st:'guarda',peg:'duas'});
 assert.equal(ameacaMao(m),o);
 o.z=-1;assert.equal(ameacaMao(m),null);
 o.z=1.5;o.sa.peg='meia';assert.equal(ameacaMao(m),null);
 o.sa.peg='duas';
 const sorteio=Math.random;Math.random=()=>0;
 veGolpe(m,m.sa,.016);assert.equal(m.sa.st,'guarda');
 o.sa.st='volta';veGolpe(m,m.sa,.2);assert.equal(m.sa.st,'guarda');
 o.sa.st='golpe';o.sa.golpeId++;
 veGolpe(m,m.sa,.016);veGolpe(m,m.sa,.12);assert.equal(m.sa.st,'apara');
 m.sa.st='guarda';
 const lateral=autopreserva(m,0,0,.033);assert(Math.abs(lateral[0])>.5);
 o.z=3;assert.deepEqual(autopreserva(m,0,.5,.033),[0,.5]);
 assert.equal(m.recuoT,0);
 Math.random=sorteio;
 o.z=1.55;assert.equal(TEC_E[escolheTecE(m,o)].tg,'furo');
 o.z=.96;assert.equal(escolheTecE(m,o),'meia');
 o.z=.68;trocaAperto(m,.4);assert.equal(m.sa.tipo,'espada');
 trocaAperto(m,.7);assert.equal(m.sa.tipo,'adaga');
 const l=soldado(0,0);l.uni={modo:'falange'};l.slot=[0,1];l.sa={tipo:'lanca'};
 o.z=2.1;assert.equal(escolheTecL(l,o),'cimaRosto');
 l.sa.ult='cimaRosto';assert.equal(escolheTecL(l,o),'cimaPeito');
 // Uma brecha estreita admite a lança, mas o companheiro no eixo bloqueia ambos.
 Object.assign(l.uni,{yaw:0,x:0,z:1,esp:1});l.alc=2.13;
 const frente=soldado(0,1);l.nb=[frente,o];l.nbi=[o];
 assert.equal(alvoFormacao(l),null);
 frente.x=.41;assert.equal(alvoFormacao(l),o);
 l.sa.tipo='espada';assert.equal(alvoFormacao(l),null);
 frente.flee=true;frente.x=0;assert.equal(alvoFormacao(l),null);
 frente.down=true;assert.equal(alvoFormacao(l),o);
 // A fila comprimida freia menos. Uma fuga não deve ser anulada pelo alinhamento.
 const fila=soldado(0,0),vizinho=soldado(0,.82),pressao=P.pressao;
 fila.nbw=[vizinho];P.pressao=0;
 const freio=folgaColetiva(fila,0,1)[1];P.pressao=1;
 const empurrao=folgaColetiva(fila,0,1)[1];P.pressao=pressao;
 assert(freio>=0&&freio<empurrao&&empurrao<1);
 fila.flee=true;assert.equal(folgaColetiva(fila,0,-1)[1],-1);
 // O primeiro da segunda fileira ocupa a brecha real da sua coluna.
 Object.assign(P,{porFileira:4,fileiras:3,unidade:true,arcos:false});
 resetCaixa();passoUnidades(1/30);
 const u=UNI[0],ponta=u.ms.find(h=>h.slot[1]===0&&!h.bandeira);
 const reserva=u.ms.find(h=>h.slot[0]===ponta.slot[0]&&h.slot[1]===1);
 ponta.down=true;passoUnidades(1/30);assert.equal(reserva.slot[1],0);
 // Confrontos completos com armas fixas. Não confundir troca livre e composição exclusiva.
 for(const [a,b] of [[1,1],[0,2],[4,1]]){
  seed=1415;
  const c=i=>Array.from({length:5},(_,k)=>i===k?100:0);
  Object.assign(P,{porFileira:5,fileiras:3,espacoPessoal:true,composicao:[c(a),c(b)]});
  resetCaixa();
  let pares=0,colados=0;
  for(let i=0;i<450;i++){
   passoCaixa(1/30);
   for(const h of men)if(!h.down&&!h.flee){
    const f=h.tgt;if(!f||f.down)continue;
    const d=hyp(h.x-f.x,h.z-f.z);
    if(d<2.5){pares++;if(d<.5)colados++}
   }
  }
  const golpes=stats.golpes+(stats.golpes1||0);
  console.log(a,b,{golpes,contatos:stats.acertos,pares,colados});
  assert(golpes>0&&stats.acertos>0&&pares>0&&colados/pares<.01);
 }
}
