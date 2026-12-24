'use strict';
// Simulação da caixa de areia num processo separado: a física, as decisões e o cálculo das poses (ossos)
// rodam aqui; a página só desenha. Assim o FPS do desenho não depende do tamanho da batalha.
try{importScripts('../js/nomes.js')}catch(e){importScripts('nomes.js')}   // no repositório fica em js/; no artefato publicado, ao lado
importScripts('diagnostico.js?v=integracao1','quadro-worker.js?v=integracao1','fichas.js?v=integracao1','corpo.js?v=integracao1','caixa.js?v=integracao1','medir.js','movimento.js?v=integracao1','corpos.js?v=integracao1');
// corpo físico (duelo/ponte.js): quem está perto do soldado controlado ou do escolhido vira 15 segmentos com juntas e músculos
let ponte=null;
// cada núcleo livre do processador (menos um para esta simulação e um para o desenho) cuida de alguns homens (corpos.js);
// se o navegador não deixar abrir os processos, ou no teste ?fis=N, a física roda aqui mesmo, como antes
function corpoAqui(){import('./duelo/vendor/rapier.mjs').then(R=>import('./duelo/ponte.js?v=integracao1').then(Pn=>Pn.criarPonte(R.default,{men:()=>men,stats:()=>stats,jogador:()=>jogador,sel:()=>sel,
 simT:()=>simT,CBOX,CESC,bake,poseDe,toW,ferir,evento,golpeAtual,saiDaFisica,cair,armDe,vontadeJog,jogRumo,toque:toqueDe,emRiste,posto,braco:bracoAte,grupo:()=>P.fisGrupo|0,visao:visaoFisica,teto:()=>teto}))).then(p=>{ponte=p}).catch(e=>{console.error('corpo físico indisponível',e);postMessage({aviso:'corpo físico indisponível: '+(e&&e.message)})});}
function corpoFisico(){const n=Math.max(1,Math.min(8,(navigator.hardwareConcurrency||4)-2));
 try{ponte=criarCorpos('corpo-worker.js?v=integracao1',n,{visao:visaoFisica,aoFalhar(e){console.warn('corpo físico sem processos próprios:',e);ponte=null;corpoAqui()}})}catch(e){console.warn(e);ponte=null;corpoAqui()}}
// corpo físico pela câmera: até ZOOM_FIS metros de meia altura de tela, quem aparece nela (homem de 1,8 m, com folga em metros)
const ZOOM_FIS=5;
function naTela(m,folga){const qx=m.x-cam.e[0],qy=.9-cam.e[1],qz=m.z-cam.e[2];
 return Math.abs(qx*cam.r[0]+qy*cam.r[1]+qz*cam.r[2])<cam.hw+folga&&Math.abs(qx*cam.u[0]+qy*cam.u[1]+qz*cam.u[2])<cam.hh+folga}
naTela.dist=m=>{const qx=m.x-cam.e[0],qy=.9-cam.e[1],qz=m.z-cam.e[2];return Math.hypot(qx*cam.r[0]+qy*cam.r[1]+qz*cam.r[2],qx*cam.u[0]+qy*cam.u[1]+qz*cam.u[2])};   // até o centro da tela
// quantos corpos físicos cabem sem a batalha andar mais devagar que o tempo real: sobe de um em um enquanto sobra tempo no
// passo de 33 ms (simulação + poses) e desce assim que falta
let teto=4,carga=0,desde=0;
function ajustaTeto(ms){carga+=(ms-carga)*.15;if(++desde<12)return;const n=ponte?ponte.fis.size:0;
 if(carga>30&&n){teto=Math.max(0,Math.min(teto,n)-Math.ceil((carga-28)/4));desde=0}else if(carga<25&&n>=teto){teto++;desde=0}}
function visaoFisica(){return P.fisVisao&&cam&&cam.hh<=ZOOM_FIS?naTela:null}
let jogador=null,atualizar=true,cam=null,pausado=false,last=performance.now(),livre=true,msMed=0;
const PAPEIS_=PAPEIS;
let temporizador,oculta=false;
// ordem da barra: atacar, segurar o lugar numa postura (defende, parede, falange) ou ir até um ponto. Cada lado recebe a sua.
function comando(o){if(o.tipo==='ataca'){atacar(o.ids);return}
 for(const t of[0,1]){const ids=o.ids.filter(i=>men[i]&&men[i].team===t);if(ids.length)o.tipo?ordenar(ids,null,null,o.tipo):ordenar(ids,o.x,o.z)}}
let perfil=null,semente=null,passos=0,coletar=false,rodada=0;
const sorteioNativo=Math.random;
onmessage=e=>{const q=e.data;
 if(q.relatorio){postMessage({relatorio:perfil?.relatorio(passos)});return}
 if(q.reset){
  if(q.semente!==undefined)semente=q.semente;
  if(q.diagnostico!==undefined)coletar=q.diagnostico;
 }else if(perfil)perfil.registrar(passos,q);
 // Suspender a aba não altera a pausa escolhida pelo jogador.
 if(q.oculta!==undefined && oculta!==q.oculta){
  oculta=q.oculta;
  if(oculta)clearTimeout(temporizador);
  else{last=performance.now();atualizar=true;tick()}
 }
 if(q.cam||q.reset||q.P||q.sel!==undefined||q.pausa!==undefined)atualizar=true;
 if(q.P){Object.assign(P,q.P);if(P.fisGrupo&&ponte&&ponte.W_){ponte.limpar();for(const w of ponte.W_)w.w.terminate();ponte=null;corpoAqui()}}if(q.reset)reiniciar();if(q.cam)cam=q.cam;if(q.pausa!==undefined)pausado=q.pausa;
 if(q.jog!==undefined){atualizar=true;const n=q.jog.i>=0?men[q.jog.i]:null;
  if(jogador&&jogador!==n){jogador.jog=false;jogador.J=null;jogador.st='guarda';if(jogador.sa&&jogador.sa.st==='jog')jogador.sa.st='guarda'}
  if(n){if(!n.jog){n.st='guarda';n.plan=null;n.calmo=false}n.jog=true;n.J=q.jog.J;jogador=n;sel=n}else jogador=null}
 if(q.ordem){atualizar=true;comando(q.ordem)}
 if(q.ack)livre=true;if(q.sel!==undefined)sel=q.sel>=0?men[q.sel]:null;if(q.medir)postMessage({medido:medir()})};
let saldo=0;
function reiniciar(){
 // Sorteio restrito ao worker. Sem semente explícita, manter o sorteio normal.
 let estado=semente;
 Math.random=semente===null?sorteioNativo:()=>((estado=(Math.imul(estado,1664525)+1013904223)>>>0)/4294967296);
 passos=0;quadroVisual=0;msMed=0;ultimoTempo=-1;
 rodada++;perfil=coletar?iniciarDiagnostico(semente,P):null;
 if(ponte)ponte.limpar();resetCaixa();sel=null;prepararFichas();saldo=0;drenaSangue();GOTAS=[];
}
const PASSO=1/30;
function avancarPasso(){
 const inicio=performance.now();
 passoCaixa(PASSO);
 if(ponte&&P.tempo>0)ponte.passo(P.tempo/30);
 const meio=perfil?performance.now():0;
 for(const m of men)respirar(m,P.tempo/30);
 atualizarFeridas();passoGotas(P.tempo/30);
 const fim=performance.now();
 if(perfil){
  perfil.tempos.simulacao.incluir(meio-inicio);
  perfil.tempos.corpo.incluir(fim-meio);
 }
 passos++;
 msMed+=(fim-inicio-msMed)*(passos===1?1:.1);
}
function tick(){if(ponte&&ponte.esperando){temporizador=setTimeout(tick,1);return}
 const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;let passos=0;
 if(!pausado&&men.length){saldo+=dt;
  // conta mais cara que o tempo real: um passo por retrato (a batalha anda mais devagar, sem saltos), sem acumular atraso
  const lento=msMed>30;if(lento)saldo=Math.min(saldo,1/30+1e-9);let feitos=0;
  const juntos=ponte&&ponte.W_&&ponte.fis.size;   // com corpo físico nos outros núcleos, um passo de cada vez: o próximo só sai se nenhum núcleo atrasou
  while(saldo+1e-10>=PASSO&&!(juntos&&feitos)){feitos++;avancarPasso();saldo=Math.max(0,saldo-PASSO)}
  passos=feitos}else envio=0
 if(livre&&men.length&&(atualizar||(!pausado&&simT!==ultimoTempo))){livre=false;atualizar=false;enviar()}
 if(passos&&ponte&&!ponte.W_)ajustaTeto((performance.now()-now)/passos);
 temporizador=setTimeout(tick,saldo>=1/30?0:Math.max(0,1000/30-(performance.now()-now)))}   // simulação a 30 Hz: o resto do tempo fica para o desenho
Object.assign(P,{porFileira:10,fileiras:5,arcos:false});
if(typeof Worker!=='undefined')corpoFisico();
reiniciar();tick();
