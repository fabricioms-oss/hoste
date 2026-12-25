// node ferramentas/decisoes.cjs
// Treino, disciplina, medo e raiva nas decisões. Cada caso muda um traço só, com os mesmos sorteios.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['corpo','caixa','movimento'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
Function('assert',src+'\n('+test.toString()+')(assert)')(assert);
function test(assert){
 const sorteio=seed=>{Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)};
 const homem=(t={})=>Object.assign(novo(0,0,0,0,0),{experiencia:.5,disc:.5,agr:1,temp:1,cdev:0,idx:1,papel:'linha',nb:[],nbi:[],nbw:[],
  animo:{medo:0,raiva:t.raiva||0,alerta:0,furia:clampR(((t.raiva||0)-.52)/.38,0,1)}},t);
 const fracao=(n,f)=>{sorteio(1415);let s=0;for(let i=0;i<n;i++)if(f())s++;return s/n};
 // A raiva pesa menos em quem tem treino e disciplina. Encurralado continua no máximo.
 const calmo=homem(),bravo=homem({raiva:.9}),contido=homem({raiva:.9,experiencia:1,disc:1});
 assert.equal(furiaDe(calmo),0);
 assert(furiaDe(bravo)>furiaDe(contido)+.2&&furiaDe(contido)>0);
 assert.equal(furiaDe(homem({encurr:true})),1);
 // Aparo com a acha: uma decisão por golpe do outro, melhor com treino, pior com raiva, medo e cansaço.
 const ve=t=>fracao(4000,()=>percebe(homem(t),{plan:{}}));
 const p={novato:ve({experiencia:0}),comum:ve({}),veterano:ve({experiencia:1}),bravo:ve({raiva:.9}),medo:ve({fear:.8}),cansado:ve({stam:.2})};
 assert(p.novato<p.comum-.1&&p.comum<p.veterano-.1);
 for(const k of ['bravo','medo','cansado'])assert(p[k]<p.comum-.1,k);
 {const m=homem(),a={plan:{}},v=percebe(m,a);for(let i=0;i<50;i++)assert.equal(percebe(m,a),v)}
 // Romper a fileira: só com raiva acima da disciplina e inimigo ao alcance.
 const perto={x:0,z:2,down:false},longe={x:0,z:9,down:false};
 assert(rompe(homem({raiva:.9,disc:.3,tgt:perto})));
 assert(!rompe(homem({raiva:.9,disc:.9,tgt:perto})));
 assert(!rompe(homem({raiva:.9,disc:.3,tgt:longe})));
 assert(!rompe(homem({raiva:.4,disc:.3,tgt:perto})));
 // Pausa entre golpes de espada: a raiva encurta, o medo e o cansaço alongam.
 const pausa=t=>{sorteio(1415);let s=0;for(let i=0;i<2000;i++){const m=homem({...t,sa:{tipo:'espada',o:null}});fimGolpe(m);s+=m.sa.pausa}return s/2000};
 const q={comum:pausa({}),bravo:pausa({raiva:.9}),medo:pausa({fear:.8}),cansado:pausa({stam:.2})};
 assert(q.bravo<q.comum*.85&&q.medo>q.comum*1.2&&q.cansado>q.comum*1.2);
 // Batalha inteira: o lado furioso larga a formação, o calmo a mantém.
 const batalha=raiva=>{
  sorteio(7);Object.assign(P,{porFileira:8,fileiras:2,arcos:false,composicao:[[100,0,0,0],[100,0,0,0]]});resetCaixa();
  let solto=0,n=0;
  for(let i=0;i<450;i++){
   for(const m of men)if(!m.team){m.experiencia=m.disc=.5;if(m.animo){m.animo.raiva=raiva;m.animo.furia=clampR((raiva-.52)/.38,0,1)}}
   passoCaixa(1/30);for(const m of men){respirar(m,1/30);if(!m.team&&!m.down){n++;if(m.solto)solto++}}
  }
  return solto/n;
 };
 const s={calmo:batalha(0),furioso:batalha(.9)};
 assert(s.furioso>s.calmo+.25);
 const f=o=>Object.entries(o).map(([k,v])=>k+' '+v.toFixed(2)).join(', ');
 console.log('Percebe o golpe a tempo:',f(p),'\nPausa entre golpes, s:',f(q),'\nFora da formação:',f(s));
}
