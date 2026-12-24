'use strict';
// Simulação da caixa de areia num processo separado: a física, as decisões e o cálculo das poses (ossos)
// rodam aqui; a página só desenha. Assim o FPS do desenho não depende do tamanho da batalha.
try{importScripts('../js/nomes.js')}catch(e){importScripts('nomes.js')}   // no repositório fica em js/; no artefato publicado, ao lado
importScripts('fichas.js?v=lanca3','corpo.js?v=lanca3','caixa.js?v=lanca3','medir.js','movimento.js?v=lanca3','corpos.js?v=lanca3');
// corpo físico (duelo/ponte.js): quem está perto do soldado controlado ou do escolhido vira 15 segmentos com juntas e músculos
let ponte=null;
// cada núcleo livre do processador (menos um para esta simulação e um para o desenho) cuida de alguns homens (corpos.js);
// se o navegador não deixar abrir os processos, ou no teste ?fis=N, a física roda aqui mesmo, como antes
function corpoAqui(){import('./duelo/vendor/rapier.mjs').then(R=>import('./duelo/ponte.js?v=lanca3').then(Pn=>Pn.criarPonte(R.default,{men:()=>men,stats:()=>stats,jogador:()=>jogador,sel:()=>sel,
 simT:()=>simT,CBOX,CESC,bake,poseDe,toW,ferir,evento,golpeAtual,saiDaFisica,cair,armDe,vontadeJog,jogRumo,toque:toqueDe,emRiste,posto,braco:bracoAte,grupo:()=>P.fisGrupo|0,visao:visaoFisica,teto:()=>teto}))).then(p=>{ponte=p}).catch(e=>{console.error('corpo físico indisponível',e);postMessage({aviso:'corpo físico indisponível: '+(e&&e.message)})});}
function corpoFisico(){const n=Math.max(1,Math.min(8,(navigator.hardwareConcurrency||4)-2));
 try{ponte=criarCorpos('corpo-worker.js?v=lanca3',n,{visao:visaoFisica,aoFalhar(e){console.warn('corpo físico sem processos próprios:',e);ponte=null;corpoAqui()}})}catch(e){console.warn(e);ponte=null;corpoAqui()}}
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
onmessage=e=>{const q=e.data;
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
function hudTexto(){const S=stats;let fo=0,me=0,n=0;const pe=[0,0];for(const m of men)if(!m.down){fo+=m.stam;me+=m.fear;n++;if(!m.flee)pe[m.team]++}
 const lista=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+v).join(' · ');
 return `soldados ${men.length}   tempo ${simT.toFixed(1)} s   simulação ${msMed.toFixed(1)} ms/passo (a batalha anda a ${Math.min(100,1e5/ritmo).toFixed(0)}% do tempo real)${ponte?`   corpo físico: ${ponte.fis.size} homens, ${ponte.ms.toFixed(1)} ms${ponte.W_?` em ${ponte.nucleos} de ${ponte.W_.length} núcleos`:''}`:''}
de pé e lutando: vermelhos ${pe[0]}  azuis ${pe[1]}   caídos ${S.caidos}   fugindo agora ${men.filter(m=>m.flee&&!m.down).length} (total ${S.fuga})   encurralados ${men.filter(m=>m.encurr&&!m.down).length}
golpes pelas costas ${S.costas}   aparos ${S.aparos}   ganchos ${S.ganchos||0}   golpes segurados p/ não pegar amigo ${S.segurou||0}   tropeços ${S.tropecos||0}
fazendo agora: ${lista(men.filter(m=>!m.down).reduce((a,m)=>(a[m.obj||'?']=(a[m.obj||'?']||0)+1,a),{}))}
no chão: ${lista(men.filter(m=>m.down).reduce((a,m)=>{const k={cai:'caindo',ko:'desmaiados',morto:'mortos',consciente:'caídos acordados',levanta:'levantando',arrasta:'se arrastando',rendido:'rendidos'}[m.chao]||m.chao;a[k]=(a[k]||0)+1;return a},{}))||'ninguém'}   derrubados por empurrão ${S.derrubados||0}   pisoteio ${(S.pisoteio||0).toFixed(0)} s
feridos de pé: mancando ${men.filter(m=>!m.down&&Math.max(m.ff.pD,m.ff.pE)>.15).length}   sem a acha ${men.filter(m=>!m.down&&m.larga).length}   tontos ${men.filter(m=>!m.down&&m.stun>0).length}   sem fôlego ${men.filter(m=>!m.down&&m.vento>0).length}   sangrando ${men.filter(m=>m.sangra>.0005&&m.chao!=='morto').length}   sem elmo ${men.filter(m=>!m.elmo).length}
armas de uma mão: de espada ${men.filter(m=>!m.down&&m.sa&&m.sa.tipo==='espada').length}   de lança ${men.filter(m=>!m.down&&m.sa&&m.sa.tipo==='lanca').length}   com escudo ${men.filter(m=>!m.down&&m.esc).length}   golpes parados no escudo ${S.noEscudo||0}   acabando com caído (adaga) ${men.filter(m=>!m.down&&m.mata).length}   punhaladas em caídos ${S.punhaladas||0}   golpes de espada/adaga ${S.golpes1||0}
fôlego médio ${(fo/(n||1)*100).toFixed(0)}%   medo médio ${(me/(n||1)*100).toFixed(0)}%
golpes ${S.golpes}   sem espaço p/ golpear ${S.semEspaco}   acertos no inimigo ${S.acertos}   amigos atingidos ${S.amigos}
acha travada: em corpo ${S.corpo}   em outra arma ${S.arma}   no chão ${S.chao}
técnicas escolhidas: ${lista(S.porTipo)}`+(sel?`\nferimentos do escolhido: cabeça ${(sel.ff.cab*100)|0}% tronco ${(sel.ff.tro*100)|0}% braços ${(sel.ff.bD*100)|0}/${(sel.ff.bE*100)|0}% pernas ${(sel.ff.pD*100)|0}/${(sel.ff.pE*100)|0}%  sangue ${(sel.sangue*100)|0}%${sel.sangra>.0005?' (sangrando)':''}${sel.elmo?'':' sem elmo'}${sel.down?'  no chão: '+sel.chao:''}`:'')+(sel&&!sel.down?`\nescolhido (${PAPEIS_[sel.papel]}, agora: ${sel.obj||''}${sel.plan&&sel.st!=='guarda'?', '+sel.plan.nome:''}): cadeia ${(sel.cadeia*100)|0}% (pernas ${(sel.pernas*100)|0}%, giro ${(sel.tronco*100)|0}%)  equilíbrio ${(Math.max(0,sel.equil)*100)|0}%${sel.tropeco>0?' TROPEÇANDO':''}  fôlego ${(sel.stam*100)|0}%  medo ${(sel.fear*100)|0}%  ferido ${(sel.wounds*100)|0}%  ${sel.congela>0?'congelado de medo':sel.st}`:'')}
// Só matrizes locais. Posição, orientação e simulação continuam a cada passo.
// O buffer enviado é transferido para a página, por isso guardamos uma cópia.
const posesDistantes=new WeakMap();
let envio=0,envioT=0,ritmo=1000;   // ms de relógio que a simulação leva para andar 1 s de batalha
let quadroVisual=0,ultimoTempo=-1;
function escreverPose(m,bones,inicio){
  // O desenho pode ler a pose física deste passo, sem renovar as caixas por visibilidade.
  if(m.fisM){const M=m.fisM;for(let b=0;b<NB;b++){const B=M[b];for(let k=0;k<3;k++){const o=inicio+(b*3+k)*4;bones[o]=B[k];bones[o+1]=B[4+k];bones[o+2]=B[8+k];bones[o+3]=B[12+k]}}return}   // corpo físico: ossos pelos segmentos
  const cache=m.poseFisica?.t===simT?m.poseFisica:null;
  const base=cache?cache.p:poseDe(m),p=poseRespirada(m,base);
  // os ossos desta pose só são calculados se a reação ao golpe não trocar a pose (senão eram calculados duas vezes)
  const visual=poseVisual(m,p,{get mdl(){return(cache&&p===base?cache.r:bake(p)).mdl.slice()}},simT);
  // saiu do corpo físico há pouco: passa da última pose física para a da caixa em 0,35 s (sem salto)
  if(m.fisSai&&m.fisSai.fixo){if((m.chao==='morto'||m.chao==='ko')&&!m.puxadoPor)for(const[b]of PAI_OSSO){if(m.fisSai.M[b]&&b!==12&&b<19)visual[b]=m.fisSai.M[b]}   // morto ou desmaiado fica como caiu
   else{m.fisSai.fixo=false;m.fisSai.t=simT}}
  if(m.fisSai&&!m.fisSai.fixo){const k=(simT-m.fisSai.t)/(m.fisSai.dur||.35);if(k>=1||k<0)m.fisSai=null;else{misturaOssos(m.fisSai.M,visual,k*k*(3-2*k))}}
  semSalto(m,visual);
  for(let b=0;b<NB;b++){const M=visual[b];for(let k=0;k<3;k++){const o=inicio+(b*3+k)*4;bones[o]=M[k];bones[o+1]=M[4+k];bones[o+2]=M[8+k];bones[o+3]=M[12+k]}}
}
function enviar(){
 ultimoTempo=simT;quadroVisual++;
 // Altura aproximada em pixels CSS na câmera ortográfica.
 const pixels=cam?.altura*1.8/(2*cam?.hh);
 const intervalo=1;   // qualidade máxima em qualquer zoom (regra do Fabricio): toda pose a cada quadro, de perto e de longe
 const n=men.length,pos=new Float32Array(n*3);let q=0,alive=0;
 const visivel=m=>{if(!cam)return true;const qx=m.x-cam.e[0],qy=.9-cam.e[1],qz=m.z-cam.e[2];
  return Math.abs(qx*cam.r[0]+qy*cam.r[1]+qz*cam.r[2])<cam.hw+2.5&&Math.abs(qx*cam.u[0]+qy*cam.u[1]+qz*cam.u[2])<cam.hh+2.5};
 // Os índices da ficha são globais. As poses ocupam apenas as linhas visíveis.
 const vis=new Uint8Array(n);let linhas=0;
 men.forEach((m,i)=>{if(visivel(m)){vis[i]=1;linhas++}const L=m.fisU||m;pos[i*3]=L.x;pos[i*3+1]=L.z;pos[i*3+2]=m.down?1:0});
 const bones=new Float32Array(Math.max(1,linhas)*NB*12),inst=new Float32Array(linhas*8);
 FER.n=1;
 for(let pass=0;pass<2;pass++)for(let i=0;i<n;i++){const m=men[i];if(m.down!==(pass===1)||!vis[i])continue;
  const inicio=q*NB*12;
  const espaçar=intervalo>1&&m!==sel&&!m.down&&!(m.trans&&m.trans.t<m.trans.dur)&&!(m.flash>0)&&!(m.tropeco>0);
  const anterior=posesDistantes.get(m);
  if(espaçar&&anterior&&anterior.quadro===quadroVisual-1&&(i+quadroVisual)%intervalo!==0){
   bones.set(anterior.dados,inicio);
   anterior.quadro=quadroVisual;
  }else{
   escreverPose(m,bones,inicio);
   if(espaçar){
    const linha=anterior||{dados:new Float32Array(NB*12)};
    linha.dados.set(bones.subarray(inicio,inicio+NB*12));
    linha.quadro=quadroVisual;
    posesDistantes.set(m,linha);
   }
  }
  const o=q*8;{const L=m.fisU||m;inst[o]=L.x;inst[o+1]=L.z;inst[o+2]=L.yaw}   // corpo físico: o lugar que combina com os ossos dele
  inst[o+3]=m.team+2*(i%2048);inst[o+4]=q;inst[o+5]=i;inst[o+6]=(m.flash>0?1:0)+2*(m.armaSg|0)+16*Math.round(m.maoSg||0)+64*linhaFeridas(m);inst[o+7]=(m.down&&m.fall>=1?1:0)+(m.elmo===false?2:0)+4*Math.max(0,['placa','malha','gambeson','nenhuma'].indexOf(armDe(m)))+bitsSangue(m);q++;if(pass===0)alive=q}
 // arcos testados pelo escolhido e pancadas perto dele, já no mundo
 let arcos=[],evs=[],selInfo=null;
 if(sel)selInfo=[sel.x,sel.z,sel.yaw,sel.down?1:0,sel.stam];if(sel&&!sel.down){if(P.arcos)arcos=sel.cands.map(c=>({pts:c.pts.map(pt=>cabecaW(sel,pt)),k:c.escolhido?3:c.hit&&c.V>4?2:c.hit?1:0,txt:c.hit&&c.V>4?`${c.nome} ${c.E|0} J`:''}));
  evs=eventos.filter(e=>Math.hypot(e.p[0]-sel.x,e.p[2]-sel.z)<4).map(e=>({p:e.p,txt:e.txt,cor:e.cor,t:e.t}))}
 {const a=performance.now(),d=simT-envioT;if(envio&&d>0){const r=(a-envio)/d;ritmo+=(Math.min(3e4,Math.max(1000,r))-ritmo)*.25}envio=a;envioT=simT}
 const fim=stats.resultado;
 const feridas=FER.d.slice(0,FER.n*SGL*4);
 const gotas=retratoGotas();
 // grupo de cada homem (par = vermelho, ímpar = azul) e as marchas em curso: [grupo, centro x, z, destino x, z, chegou]
 const grupo=new Int32Array(n);for(let i=0;i<n;i++)grupo[i]=men[i].team;const ordens=[];
 UNI.forEach((U,u)=>{const g=2*(u+1)+U.team;for(const m of U.ms)grupo[m.idx]=g;if(U.ordenada&&!fim)ordens.push([g,...centroOrdem(U),...U.destino,U.chegou?1:0,U.ataca?'ataca':U.modo||''])});
 postMessage({grupo,ordens,ritmo,feridas,gotas,resultado:fim&&[fim.time,fim.reunidos,fim.aptos],ficha:fichaAtual(sel),tempo:simT,sg:drenaSangue(),bones,inst,pos,n,visN:q,aliveVis:alive,hud:hudTexto(),arcos,evs,selInfo,selIdx:sel?men.indexOf(sel):-1,jogIdx:jogador&&men.includes(jogador)?men.indexOf(jogador):-1,fisIdx:ponte?[...ponte.fis.keys()].map(m=>men.indexOf(m)):[]},[bones.buffer,inst.buffer,pos.buffer,feridas.buffer,gotas.buffer])}
let saldo=0;
function reiniciar(){
 if(ponte)ponte.limpar();resetCaixa();sel=null;prepararFichas();saldo=0;drenaSangue();GOTAS=[];
}
function tick(){if(ponte&&ponte.esperando){temporizador=setTimeout(tick,1);return}
 const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;let passos=0;
 if(!pausado&&men.length){const t0=performance.now();saldo+=dt;
  // conta mais cara que o tempo real: um passo por retrato (a batalha anda mais devagar, sem saltos), sem acumular atraso
  const lento=msMed>30;if(lento)saldo=Math.min(saldo,1/30+1e-9);let feitos=0;
  const juntos=ponte&&ponte.W_&&ponte.fis.size;   // com corpo físico nos outros núcleos, um passo de cada vez: o próximo só sai se nenhum núcleo atrasou
  while(saldo>=1/30&&!(juntos&&feitos)){feitos++;passoCaixa(1/30);if(ponte&&P.tempo>0)ponte.passo(P.tempo/30);for(const m of men)respirar(m,P.tempo/30);atualizarFeridas();passoGotas(P.tempo/30);saldo-=1/30}
  if(feitos){msMed+=((performance.now()-t0)/feitos-msMed)*.1;passos=feitos}}else envio=0
 if(livre&&men.length&&(atualizar||(!pausado&&simT!==ultimoTempo))){livre=false;atualizar=false;enviar()}
 if(passos&&ponte&&!ponte.W_)ajustaTeto((performance.now()-now)/passos);
 temporizador=setTimeout(tick,saldo>=1/30?0:Math.max(0,1000/30-(performance.now()-now)))}   // simulação a 30 Hz: o resto do tempo fica para o desenho
Object.assign(P,{porFileira:10,fileiras:5,arcos:false});
corpoFisico();reiniciar();tick();
