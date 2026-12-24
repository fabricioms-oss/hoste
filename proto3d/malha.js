'use strict';
// ================= malha visual: corpo humano low-poly + camada de armadura =================
// Presa aos mesmos ossos da simulação. As caixas de ESS/DET continuam sendo a física (CBOX) e o desenho de longe (LOD).
// Vértice (14 floats): posição no osso(3) normal(3) osso material | posição no osso pai(3) osso pai peso camada
// A junta (cotovelo, joelho, cintura, pescoço) mistura a posição do osso com a do pai: a pele dobra em vez de abrir fresta.
// Camadas: 0 sempre · 1 corpo sob a armadura · 2 armadura · 3 cabelo · 7 cabelo comprido · 4 barba · 8 barba cheia
//          6 elmo · 9 rosto (some sob o elmo fechado)
// Materiais: 0 aço 1 ferro escuro 2 cor do lado 3 madeira 4 preto 5 2ª cor do lado 6 pele 7 cabelo 8 camisa 9 calça 10 couro
const PAI={1:1,2:1,13:2,14:13,3:14,15:13,16:13,4:15,5:4,6:16,7:6,8:1,9:8,10:1,11:10,17:9,18:11,12:12,19:19,20:20,23:23,24:24};
const VM=[],IM=[];
const REST=bake(pose({ls:.08,rs:-.08})).M;
function paiDe(b,p){const q=PAI[b];if(q===b)return p;return M4.p(M4.inv(REST[q]),M4.p(REST[b],p))}
// prim: anéis ao longo de um eixo do osso ('y' ou 'z'); anel = [pos, raio1, raio2, desl1, desl2, peso do pai]
//  eixo y: raio1 = x, raio2 = z, desl = (x? não) → desl1 = z, desl2 = x; eixo z: raio1 = x, raio2 = y, desl1 = y, desl2 = x
function prim(b,mat,cam,an,eixo,N){N=N||((b>=4&&b<=11)||b===17||b===18||b===14?6:8);N=Math.max(3,Math.round(N*NK));const base=VM.length/14,P=[],T=[];
 for(const[a,r1,r2,o1,o2]of an)for(let k=0;k<N;k++){const t=(k+.5)/N*Math.PI*2,c=Math.cos(t)*r1,s=Math.sin(t)*r2;
  P.push(eixo==='z'?[c+(o2||0),s+(o1||0),a]:[c+(o2||0),a,s+(o1||0)])}
 const R=an.length;for(let i=0;i<R-1;i++)for(let k=0;k<N;k++){const a=i*N+k,b2=i*N+(k+1)%N,c=a+N,d=b2+N;T.push([a,c,b2],[b2,c,d])}
 // tampas
 const cap=(i,inv)=>{const r=an[i];if(r[1]<1e-3&&r[2]<1e-3)return;const ci=P.length;
  P.push(eixo==='z'?[r[4]||0,r[3]||0,r[0]]:[r[4]||0,r[0],r[3]||0]);for(let k=0;k<N;k++){const a=i*N+k,b2=i*N+(k+1)%N;T.push(inv?[ci,a,b2]:[ci,b2,a])}};
 cap(0,eixo==='y');cap(R-1,eixo!=='y');
 // sentido dos triângulos: normal para fora (confere pelo centro)
 const nor=P.map(()=>[0,0,0]);
 const mid=sc(P.reduce((u,p)=>add(u,p),[0,0,0]),1/P.length);
 for(const t of T){const[a,b2,c]=t.map(i=>P[i]);let n=crs(sub(b2,a),sub(c,a));const ctr=sc(add(add(a,b2),c),1/3);
  if(dot(n,sub(ctr,mid))<0){[t[1],t[2]]=[t[2],t[1]];n=sc(n,-1)}
  // a tampa não puxa a normal do anel: senão a borda da cintura e das juntas acende em triângulos
  const tampa=t.some(i=>i>=R*N);for(const i of t)if(!tampa||i>=R*N)for(let j=0;j<3;j++)nor[i][j]+=n[j]}
 P.forEach((p,i)=>{const ring=Math.min(R-1,Math.floor(i/N)),w=i<R*N?(an[ring][5]||0):(i===P.length-1?(an[R-1][5]||0):(an[0][5]||0));
  const q=w>0?paiDe(b,p):p,n=nrm(nor[i]);VM.push(p[0],p[1],p[2],n[0],n[1],n[2],b,mat,q[0],q[1],q[2],PAI[b],w,cam)});
 for(const t of T)IM.push(base+t[0],base+t[1],base+t[2])}
function elip(b,mat,cam,c,r,N){const an=[];const L=Math.max(3,Math.round((N&&N<8?4:6)*NK));for(let i=0;i<=L;i++){const f=-Math.cos(i/L*Math.PI),s=Math.sin(i/L*Math.PI);
 an.push([c[1]+f*r[1],r[0]*s,r[2]*s,c[2],c[0]])}prim(b,mat,cam,an,'y',N)}
function caixa(bx,cam){const[b,m,cx,cy,cz,sx,sy,sz]=bx,h=[sx/2,sy/2,sz/2],base=VM.length/14;
 for(const[n,u,v]of FACES){const o=VM.length/14;for(const[a,c]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=[0,1,2].map(i=>[cx,cy,cz][i]+(n[i]+u[i]*a+v[i]*c)*h[i]);
  VM.push(p[0],p[1],p[2],n[0],n[1],n[2],b,m,p[0],p[1],p[2],b,0,cam)}IM.push(o,o+1,o+2,o,o+2,o+3)}}
// lâmina: dois gumes em ±X, nervura no meio da chapa (±Z), afinando até a ponta. an = [y, meia largura, meia espessura]; faces planas
function lamina(b,an){const tri=(p,q,r,c)=>{let n=crs(sub(q,p),sub(r,p));if(len(n)<1e-9)return;n=nrm(n);if(dot(n,sub(p,c))<0){[q,r]=[r,q];n=sc(n,-1)}const o=VM.length/14;
  for(const v of[p,q,r])VM.push(v[0],v[1],v[2],n[0],n[1],n[2],b,0,v[0],v[1],v[2],b,0,0);IM.push(o,o+1,o+2)};
 const anel=([y,l,e])=>[[l,y,0],[0,y,e],[-l,y,0],[0,y,-e]];
 for(let i=0;i<an.length-1;i++){const A=anel(an[i]),B=anel(an[i+1]),c=[0,(an[i][0]+an[i+1][0])/2,0];for(let k=0;k<4;k++){const j=(k+1)%4;tri(A[k],B[k],B[j],c);tri(A[k],B[j],A[j],c)}}}
const LAMINA={19:[[.08,.0235,.0065],[.45,.0195,.006],[.7,.0135,.005],[.79,.0085,.004],[.86,0,0]],   // espada de estocada e corte (Oakeshott XV/XVIII, c. 1400): ponta aguda
 23:[[2.04,.006,.008],[2.09,.024,.0075],[2.16,.021,.0065],[2.24,.012,.0045],[2.3,0,0]],                       // ponta de lança em folha, com nervura
 20:[[.05,.0115,.009],[.22,.0085,.007],[.31,.005,.0045],[.35,0,0]]};                                 // adaga rondel: quase uma sovela
// 1) longe: as caixas de sempre (índices 0..IM_LOD)
for(const bx of ESS)caixa(bx,0);
const IM_LOD=IM.length;
// o corpo é montado duas vezes: completo e médio (metade dos lados em cada anel) para quando o homem é pequeno na tela
let NK=1;
function corpoMalha(){
// 2) corpo (pele e roupa de baixo)
const C1=1,AR=2;
prim(1,9,C1,[[-.15,.07,.07],[-.11,.13,.095],[-.05,.165,.11],[.03,.16,.105],[.08,.15,.1]],'y');               // quadril (calça)
prim(1,10,C1,[[.04,.163,.108],[.08,.153,.103]],'y');                                                            // cinto
prim(2,8,C1,[[-.03,.15,.1,0,0,.5],[.07,.145,.1],[.17,.16,.11],[.23,.165,.115]],'y');                            // barriga (camisa)
prim(13,8,C1,[[-.03,.165,.115,0,0,.5],[.08,.18,.12,.01],[.18,.185,.12,.005],[.25,.165,.105],[.3,.1,.075],[.32,.05,.045]],'y'); // peito
for(const s of[-1,1]){const cl=s<0?15:16,ar=s<0?4:6,fo=s<0?5:7,th=s<0?8:10,sh=s<0?9:11,ft=s<0?17:18;
 elip(cl,8,C1,[s*.12,.035,0],[.1,.055,.07]);                                                                  // ombro (trapézio)
 prim(ar,8,C1,[[.05,.03,.035],[.02,.06,.06,0,0,.25],[-.06,.058,.06],[-.17,.05,.052],[-.27,.044,.046],[-.31,.03,.03]],'y'); // braço
 prim(fo,8,C1,[[.02,.044,.046,0,0,.5],[-.06,.047,.05],[-.17,.038,.038],[-.24,.031,.03],[-.26,.02,.02]],'y');    // antebraço
 elip(fo,6,0,[0,-.295,0],[.042,.05,.04],6);                                                                    // mão fechada na haste
 prim(th,9,C1,[[.06,.05,.05],[.03,.085,.09,0,0,.5],[-.06,.087,.09],[-.21,.072,.075],[-.38,.056,.058],[-.46,.045,.045]],'y'); // coxa
 prim(sh,9,C1,[[.03,.05,.055,0,0,.5],[-.09,.053,.06,-.008],[-.25,.042,.045],[-.4,.033,.035],[-.46,.025,.025]],'y'); // canela
 prim(ft,10,C1,[[-.085,.03,.025,-.035],[-.06,.045,.042,-.033],[.05,.05,.033,-.05],[.15,.04,.022,-.057],[.185,.015,.01,-.06]],'z'); // sapato
}
prim(14,6,9,[[-.03,.058,.055,0,0,.5],[.04,.052,.05,.005],[.09,.05,.05,.01]],'y');                                 // pescoço
prim(3,6,9,[[-.01,.05,.055,.015],[.04,.072,.08,.018],[.12,.088,.1,.01],[.19,.083,.097],[.24,.055,.065],[.262,.012,.015]],'y'); // cabeça
prim(3,6,9,[[.087,.014,.012,.104],[.097,.017,.02,.109],[.16,.009,.009,.096]],'y',6);
if(NK===1){
 caixa([3,10,0,.056,.102,.05,.005,.006],9);
 for(const s of [-1,1])caixa([3,7,s*.034,.151,.099,.046,.008,.009],9);
}                                                                       // nariz
caixa([3,4,-.033,.134,.098,.024,.009,.01],9);caixa([3,4,.033,.134,.098,.024,.009,.01],9);                      // olhos
prim(3,7,3,[[.1,.09,.1,-.03],[.16,.093,.108,-.012],[.21,.082,.097,-.008],[.25,.05,.06],[.268,.012,.015]],'y');   // cabelo curto
prim(3,7,7,[[-.03,.07,.04,-.075],[.06,.085,.055,-.065],[.13,.09,.065,-.05]],'y');                              // cabelo comprido (nuca)
prim(3,7,4,[[.005,.05,.05,.06],[.05,.074,.064,.045],[.1,.08,.06,.035]],'y');                                     // barba
prim(3,7,8,[[-.06,.02,.02,.07],[-.03,.045,.035,.075],[.01,.06,.05,.06]],'y');                                    // barba cheia (queixo)
// 3) armadura: aço por cima do corpo, tabardo da cor do lado
prim(1,2,AR,[[-.235,.235,.174],[-.14,.218,.156],[-.05,.199,.14],[.03,.178,.13],[.09,.174,.124]],'y');                    // aba do tabardo
prim(2,2,AR,[[-.03,.17,.12,0,0,.5],[.07,.168,.12],[.17,.18,.13],[.23,.185,.135]],'y');
prim(13,2,AR,[[-.03,.185,.135,0,0,.5],[.08,.202,.149,.006],[.18,.212,.148,.005],[.25,.185,.125],[.3,.12,.09],[.33,.06,.055]],'y');
prim(14,1,AR,[[-.04,.09,.085,0,0,.5],[.04,.075,.07],[.09,.06,.06]],'y');                                        // gorjal
for(const s of[-1,1]){const cl=s<0?15:16,ar=s<0?4:6,fo=s<0?5:7,th=s<0?8:10,sh=s<0?9:11,ft=s<0?17:18;
 prim(ar,0,AR,[[-.14,.073,.08],[-.105,.08,.085],[-.101,.072,.078],[-.067,.086,.093],[-.062,.081,.087],[-.022,.097,.102],[.026,.09,.094],[.069,.05,.053],[.075,.005,.005]],'y',8);
 // Discos ingleses nos ombros
 prim(13,5,AR,[[.084,.052,.052,.18,s*.185],[.126,.055,.055,.18,s*.185],[.135,.046,.046,.18,s*.185],[.143,.01,.01,.18,s*.185]],'z',10);
 prim(ar,0,AR,[[-.04,.068,.07],[-.17,.062,.064],[-.29,.055,.057]],'y');                                        // braçal
 elip(fo,0,AR,[0,.0,-.015],[.058,.06,.06],6);                                                                  // cotoveleira
 prim(fo,0,AR,[[-.03,.056,.058],[-.15,.05,.05],[-.24,.044,.044]],'y');                                         // antebraço
 prim(fo,1,AR,[[-.196,.066,.067],[-.254,.046,.049]],'y',6);                                                      // punho da manopla
 if(NK===1){
  prim(fo,1,AR,[[-.35,.029,.034],[-.31,.047,.048],[-.26,.037,.038]],'y',8);
  for(let i=0;i<4;i++){
   const y=-.272-.021*i,r=.047-.002*Math.abs(i-1);
   prim(fo,0,AR,[[y,r,.048],[y-.014,r+.002,.051],[y-.019,r-.003,.043]],'y',8);
  }
  elip(fo,0,AR,[-s*.039,-.288,.026],[.022,.037,.023],6);
 }else elip(fo,0,AR,[0,-.294,0],[.05,.069,.05],6);                                                                    // manopla
 prim(th,0,AR,[[.06,.07,.07],[-.02,.1,.105],[-.2,.086,.09],[-.38,.07,.072],[-.466,.069,.07]],'y');               // coxote
 elip(sh,0,AR,[0,.0,.03],[.082,.08,.066],8);                                                                   // joelheira
 prim(sh,0,AR,[[-.025,.072,.076,-.008],[-.25,.056,.06],[-.395,.047,.052],[-.466,.054,.057]],'y');                                   // grevas
 prim(ft,0,AR,[[-.09,.042,.037,-.032],[-.06,.056,.052,-.032],[.02,.061,.06,-.026],[.08,.059,.043,-.044],[.084,.054,.037,-.045],[.132,.052,.035,-.05],[.136,.047,.03,-.05],[.192,.039,.023,-.058],[.224,.006,.007,-.062]],'z'); // escarpe
}
// elmos de 1415 (efígies e bronzes tumulares ingleses e franceses c. 1400–1420; Wallace Collection A69, Churburg 13; Gravett,
// "English Medieval Knight 1400–1500"). Camadas por tipo, escolhido por soldado no shader:
//  6 casco pontudo do bacinete (tipo 0) · 14 casco do bacinete aberto (tipo 2) · 10 viseira de focinho "cara de porco" (tipo 0) · 12 camal de malha (tipos 0 e 2)
//  11 grande bacinete: casco redondo até o pescoço com gorjal de placa e viseira arredondada (tipo 1)
//  13 chapéu de ferro dos arqueiros (tipo 3). Rosto aparece no bacinete aberto e no chapéu de ferro.
// casco do bacinete: desce bem atrás e dos lados, ponta no alto puxada para trás
prim(3,0,6,[[-.04,.104,.112,-.012],[.04,.116,.124,-.004],[.13,.119,.128,-.006],[.21,.1,.108,-.02],[.27,.06,.066,-.032],[.315,.018,.02,-.042],[.33,.002,.002,-.045]],'y');
// Cordão inglês, camada do casco fechado. O shader oculta o cordão nos franceses.
prim(3,5,6,[[.181,.105,.115,-.017],[.19,.127,.137,-.017],[.211,.125,.134,-.02],[.222,.098,.106,-.02]],'y',14);
// bacinete aberto (tipo 2): mesmo casco, mas a borda da frente sobe e recua e o rosto fica de fora
prim(3,0,14,[[-.035,.1,.082,-.066],[.11,.116,.093,-.051],[.17,.115,.096,-.046],[.184,.113,.133,-.014],[.225,.101,.119,-.017],[.273,.071,.084,-.025],[.32,.006,.008,-.034]],'y',12);
if(NK===1){
 prim(3,1,14,[[.176,.114,.132,-.014],[.186,.116,.135,-.014],[.19,.112,.13,-.014]],'y',12);
 for(const s of [-1,1]){
  prim(3,10,14,[[.012,.012,.04,-.002,s*.099],[.14,.013,.039,.016,s*.108]],'y',6);
  elip(3,0,14,[s*.119,.125,.025],[.009,.012,.012],6);
 }
}
// viseira de focinho: cone para a frente e um pouco para baixo, articulada dos lados; fendas dos olhos e furos de respiro
prim(3,0,10,[[.045,.114,.103,.102],[.115,.102,.087,.098],[.157,.065,.066,.082],[.203,.012,.02,.05]],'z',10);
for(const s of [-1,1]){
 caixa([3,4,s*.046,.149,.136,.078,.015,.029],10);
 caixa([3,0,s*.111,.13,.03,.016,.03,.03],10);
}
// O camal acompanha o tórax, para não girar sobre os ombros junto com a cabeça.
prim(13,1,12,[[.143,.166,.176,.003],[.195,.21,.168],[.249,.217,.153],[.31,.129,.132],[.364,.109,.11]],'y',12);
// grande bacinete: casco redondo e fechado até o pescoço, gorjal de placa sobre os ombros, viseira arredondada
prim(3,0,11,[[-.18,.19,.155],[-.14,.14,.13],[-.08,.112,.118],[0,.112,.12,-.004],[.09,.12,.128,-.006],[.17,.115,.122,-.012],[.24,.088,.094,-.02],[.29,.045,.05,-.026],[.312,.004,.004,-.03]],'y');
prim(3,0,11,[[.075,.112,.12,.11],[.12,.096,.1,.1],[.165,.06,.064,.09],[.185,.01,.01,.088]],'z');
caixa([3,4,0,.17,.135,.1,.011,.05],11);caixa([3,4,.03,.095,.17,.012,.03,.02],11);caixa([3,4,-.03,.095,.17,.012,.03,.02],11);
// chapéu de ferro: copa e aba larga
prim(3,0,13,[[.11,.118,.126,-.005],[.19,.113,.12,-.008],[.26,.075,.08,-.01],[.295,.02,.022,-.012],[.3,.002,.002,-.012]],'y');
prim(3,0,13,[[.1,.2,.21,-.005],[.118,.205,.215,-.005]],'y',10);
// Barra de malha sob a sobreveste.
prim(1,1,AR,[[-.27,.222,.163],[-.23,.224,.163]],'y',10);
// Bainhas no quadril, visíveis mesmo quando a mão se afasta.
for(const [i,L] of [[0,.87],[1,.37]]){
 const start=VM.length,m=bainhaVisual[i];
 prim(1,10,0,[[.04,.039,.026],[L-.05,.029,.019],[L,.014,.013]],'y',6);
 for(let j=start;j<VM.length;j+=14){
  const pos=M4.p(m,VM.slice(j,j+3)),n=M4.v(m,VM.slice(j+3,j+6));
  for(let k=0;k<3;k++){VM[j+k]=VM[j+8+k]=pos[k];VM[j+3+k]=n[k]}
 }
}
for(const bx of ESS.concat(DET)){
 const [b,m]=bx;
 if(b===12&&m===0&&bx[3]===1.38){
  prim(12,0,0,[[0,.023,.055,1.38],[.084,.015,.065,1.38],[.161,.009,.139,1.38],[.181,.003,.094,1.38]],'z',6);
 }else if((b===19&&bx[3]===.47)||(b===20&&bx[3]===.2)||(b===23&&m===0))lamina(b,LAMINA[b]);   // a caixa continua só para o desenho de massa.html
 else if(b===23)prim(23,m,0,m===3?[[.15,.013,.013],[1.1,.0135,.0135],[2,.011,.011]]:bx[3]<1?[[0,.001,.001],[.13,.011,.011],[.2,.016,.016]]:[[1.97,.013,.013],[2.06,.011,.011]],'y',8);
 else if(b===24){   // tigela de madeira coberta com a cor do lado, aro largo e, por trás, a braçadeira e a alça
  prim(24,2,0,[[-.005,.4,.4],[.03,.345,.345],[.058,.2,.2],[.066,.002,.002]],'z',28);prim(24,5,0,[[-.04,.44,.44],[-.028,.45,.45],[-.012,.44,.44],[.002,.39,.39]],'z',28);
  prim(24,3,0,[[-.043,.43,.43],[-.038,.43,.43]],'z',28);caixa([24,10,-.02,0,-.06,.05,.16,.03],0);caixa([24,10,-.36,0,-.06,.03,.14,.025],0)}
 else if(b===12||b===19||b===20||b===21||b===22)caixa(bx,0);
}
}
NK=1;corpoMalha();
const IM_N=IM.length-IM_LOD;
NK=.5;corpoMalha();NK=1;
const IM_M=IM.length-IM_LOD-IM_N;
const VMF=new Float32Array(VM),IMU=new Uint16Array(IM);
// cores por soldado (a paleta inclui todas): pele, cabelo, camisa de linho, calça de lã
const PELE=[[.86,.68,.55],[.78,.58,.44],[.66,.47,.34],[.5,.35,.25]];
const CABELO=[[.12,.09,.07],[.26,.17,.1],[.42,.29,.16],[.72,.58,.33],[.55,.25,.12],[.6,.6,.58]];
const CAMISA=[[.82,.78,.68],[.7,.66,.56],[.56,.52,.44],[.45,.42,.36]];
const CALCA=[[.45,.16,.13],[.33,.25,.17],[.24,.31,.2],[.36,.36,.38],[.2,.23,.36],[.5,.42,.3]];
const COURO=[.32,.2,.12];
