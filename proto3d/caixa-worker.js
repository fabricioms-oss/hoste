'use strict';
// Simulação da caixa de areia num processo separado: a física, as decisões e o cálculo das poses (ossos)
// rodam aqui; a página só desenha. Assim o FPS do desenho não depende do tamanho da batalha.
try{importScripts('../js/nomes.js')}catch(e){importScripts('nomes.js')}   // no repositório fica em js/; no artefato publicado, ao lado
importScripts('diagnostico.js','fichas.js','corpo.js','caixa.js','medir.js','movimento.js','quadro-worker.js');
let atualizar=true,cam=null,pausado=false,last=performance.now(),livre=true,msMed=0;
const PAPEIS_=PAPEIS;
let temporizador,oculta=false;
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
 if(q.P)Object.assign(P,q.P);if(q.reset)reiniciar();if(q.cam)cam=q.cam;if(q.pausa!==undefined)pausado=q.pausa;
 if(q.ack)livre=true;if(q.sel!==undefined)sel=q.sel>=0?men[q.sel]:null;if(q.medir)postMessage({medido:medir()})};
let saldo=0;
function reiniciar(){
 // Sorteio restrito ao worker. Sem semente explícita, manter o sorteio normal.
 let estado=semente;
 Math.random=semente===null?sorteioNativo:()=>((estado=(Math.imul(estado,1664525)+1013904223)>>>0)/4294967296);
 passos=0;quadroVisual=0;msMed=0;ultimoTempo=-1;
 rodada++;perfil=coletar?iniciarDiagnostico(semente,P):null;
 resetCaixa();sel=null;prepararFichas();saldo=0;drenaSangue();
}
const PASSO=1/30;
function avancarPasso(){
 const inicio=performance.now();
 passoCaixa(PASSO);
 const meio=perfil?performance.now():0;
 for(const m of men)respirar(m,P.tempo/30);
 atualizarFeridas();
 const fim=performance.now();
 if(perfil){
  perfil.tempos.simulacao.incluir(meio-inicio);
  perfil.tempos.corpo.incluir(fim-meio);
 }
 passos++;
 msMed+=(fim-inicio-msMed)*(passos===1?1:.1);
}
function tick(){const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;
 if(!pausado&&men.length){
  saldo+=dt;
  while(saldo+1e-10>=PASSO){avancarPasso();saldo=Math.max(0,saldo-PASSO)}
 }
 if(livre&&men.length&&(atualizar||(!pausado&&simT!==ultimoTempo))){livre=false;atualizar=false;enviar()}
 temporizador=setTimeout(tick,Math.max(0,1000/30-(performance.now()-now)))}   // simulação a 30 Hz: o resto do tempo fica para o desenho
Object.assign(P,{porFileira:10,fileiras:5,arcos:false});
reiniciar();tick();
