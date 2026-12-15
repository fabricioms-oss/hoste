'use strict';
(()=>{
const el=id=>document.getElementById(id),mapa=el('mapa'),ctx=mapa.getContext('2d');
let medo,worker,base,frame,anterior,recebido,escolha=-1,seguir=false,pausa=false,ajustar=true;
let quedas,direcoes,estados,corpos,historico,px,altura,modo,tempo,visiveis,ultimoPedido=0;
const caidosVisuais=new Set();
const dedos=new Map(),ta=2*Math.PI,largura=NB*12;
const atlas=new Float32Array((NROWS+80)*largura),individuos=new Map();
function gravar(row,M){
 for(let b=0;b<NB;b++)for(let k=0;k<3;k++){
  const o=row*largura+b*12+k*4,a=M[b];
  atlas[o]=a[k];atlas[o+1]=a[k+4];atlas[o+2]=a[k+8];atlas[o+3]=a[k+12];
 }
}
// A fase da passada vem do deslocamento acumulado no motor 2D.
function ciclo(f,v){
 const a=f*ta,s=Math.sin(a),c=Math.cos(a),k=Math.min(1,v*2),r=Math.min(1,Math.max(0,v-1.5)/1.8);
 const giro=s*k,bal=Math.sin(a-.23)*k,inclina=.06*k+.16*r;
 return pose({...PORT,rs:(.43+.15*r)*giro,ls:-(.43+.15*r)*giro,
  rk:.12+(.74+.38*r)*k*Math.max(0,c),lk:.12+(.74+.38*r)*k*Math.max(0,-c),
  py:-.035-(.035+.03*r)*Math.abs(giro),px:.035*c*k,pyaw:.11*giro,
  ty:-.11*giro-.1*bal,clavicula:-.1*bal,obliquo:.045*c*k,tr:-.05*c*k,
  tp:inclina,np:-.72*inclina,nk:.08*bal,cabecaLateral:.004*c*k});
}
gravar(0,bake(ciclo(0,0)).mdl);
for(let i=0;i<16;i++){
 gravar(i+1,bake(ciclo(i/16,1.3)).mdl);
 gravar(i+17,bake(ciclo(i/16,3.2)).mdl);
}
for(let i=0;i<20;i++){
 const p=sample(CLIPS.side,(i+.5)/20),M=bake(p).mdl;
 encaixeVisual(M,p);gravar(37+i,M);
 gravar(77+i,bake(sample(CLIPS.fall,i/19)).mdl);
}
function nome(i){
 const a=base.stat,j=i*4;
 return HosteNomes.make(i,base.teams[a[j]].key,a[j+2]&7,a[j+2]>>5,base.kitVis[a[j+1]].type,base.seed).nome;
}
const cond=['Em formação','Hesitante','Paralisado','Em fuga','Disperso','Recuando','Caído','Rendido'];
const evento={1:'Ferimento',2:'Atordoado',3:'Derrubado',4:'Desacordado',7:'Perdeu o elmo',8:'Equipamento quebrado',9:'Rendeu-se',10:'Capturado',11:'Morto',12:'Morreu por hemorragia',13:'Morreu sob pressão da multidão',14:'Saiu do campo',15:'Socorreu',16:'Socorrido',17:'Libertado',18:'Caiu da montaria',19:'Desmaiou',20:'Morreu em cativeiro',21:'Morto no chão',22:'Escorregou',23:'Perda de sangue',24:'Preso',25:'Confusão',26:'Braço ferido',30:'Capturou',31:'Tropeçou',32:'Caiu na multidão',33:'Preso sob corpos',34:'Pisoteado',35:'Comprimido',36:'Derrubado em colisão',37:'Caiu ao levantar'};
function ficha(s){
 if(!s.alive&&s.fate!==3)corpos.set(s.i,s);
 for(const [t,c,o] of s.log){
  const tipo=c&63;
  if(o<0||![3,11,21].includes(tipo))continue;
  if(!historico.has(o))historico.set(o,new Map());
  historico.get(o).set([t,s.i,tipo].join('/'),[t,tipo===3?'Derrubou':'Matou',s.i]);
 }
 if(s.i!==escolha)return;
 const pc=x=>Math.round(100*x)+'%',linhas=[];
 for(const [t,c,o] of s.log){
  const tipo=c&63,regiao=[1,11,21].includes(tipo)?[' na cabeça',' no tronco',' no braço',' na perna'][(c>>6)&7]||'':'';
  linhas.push([t,(evento[tipo]||'Ocorrência')+regiao,o]);
 }
 if(historico.has(s.i))linhas.push(...historico.get(s.i).values());
 el('nome').textContent=nome(s.i);
 el('origem').textContent=base.teams[s.team].nome+' · '+s.age+' anos · #'+(s.i+1)+' · '+s.nm+' '+s.num;
 el('dados').textContent=[
  (s.alive?cond[s.st]:s.fate===3?'Fora do campo':'Morto')+(s.horse&&!s.dism?' · Montado':''),
  'Moral '+pc(s.mor)+' · Medo '+pc(s.fear)+' · Fôlego '+pc(s.stam),
  'Experiência '+pc(s.exp)+' · Disciplina '+pc(s.disc),
  'Força '+pc(s.str)+' · Destreza '+pc(s.dex),
  'Sangue '+pc(s.blood)+(s.bleeding&&s.alive?' · Sangrando':'')+(s.legw?' · Perna ferida':'')+(s.armw?' · Braço ferido':''),
  ...linhas.sort((a,b)=>b[0]-a[0]).map(([t,msg,o])=>Math.floor(t)+' s   '+msg+(o>=0?' · '+nome(o)+' #'+(o+1):''))].join('\n');
 el('ficha').hidden=false;
 if(s.fate===3)seguir=false;
}
function pedir(i){worker.postMessage({t:'who',i})}
function reciclar(f){worker.postMessage({t:'recycle',pos:f.pos,col:f.ani},[f.pos.buffer,f.ani.buffer])}
function mensagem({data:m}){
 if(m.t==='init'){
  el('numero').max=m.N;el('numero').value='';
  quedas=new Float32Array(m.N);direcoes=new Uint8Array(m.N);
  medo=null;base=m;estados=new Uint8Array(m.N);
  worker.postMessage({t:'fear',v:true});worker.postMessage({t:'ai',v:true});worker.postMessage({t:'start'});sincronizarPausa();
 }else if(m.t==='who'&&m.info)ficha(m.info);
 else if(m.t==='frame'){
  if(m.fear)medo=m.fear;
  if(frame&&m.time===frame.time){reciclar(m);return}
  if(anterior)reciclar(anterior);
  anterior=frame;frame=m;recebido=performance.now();
  // Consulta apenas transições. As atribuições vêm do registro da vítima.
  for(let i=0;i<base.N;i++){
   const st=m.pos[2*i]>1e6?8:m.ani[i*16+1]&7;
   if(st!==estados[i]&&(st===6||st===8))pedir(i);
   if((st===6||st===8)&&estados[i]!==6&&estados[i]!==8)quedas[i]=m.time;
   if(st!==8)direcoes[i]=m.ani[i*16];
   if(st!==estados[i]){
    if(st===6||st===8)caidosVisuais.add(i);
    else caidosVisuais.delete(i);
   }
   estados[i]=st;
  }
 }
}
function iniciar(){
 if(worker)worker.terminate();
 caidosVisuais.clear();ALT.clear();
 frame=base=anterior=null;corpos=new Map();historico=new Map();individuos.clear();
 el('fechar').click();ajustar=true;pausa=false;el('pausar').textContent='Pausar';
 el('total').textContent='Formando fileiras…';
 ultimaVista=null;
 worker=new Worker('../js/sim.js');worker.onmessage=mensagem;
 worker.onerror=()=>el('total').textContent='Erro ao iniciar simulação';
 worker.postMessage({t:'new',cfg:{exercitos3D:true,epoca:'medieval',confronto:'cem_anos',lado:0,total:+el('escala').value,clima:'seco',seed:1415}});
}
let misturaTempo=1,ultimaVista;
function coord(i,k){
 const j=i*2+k;
 if(estados[i]===8){const s=corpos.get(i);return s?(k?s.y:s.x):1e7}
 return anterior?anterior.pos[j]+(frame.pos[j]-anterior.pos[j])*misturaTempo:frame.pos[j];
}
function campo(){
 let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
 for(let i=0;i<base.N;i++){
  if(estados[i]===8)continue;
  const x=coord(i,0),z=coord(i,1);
  x0=Math.min(x,x0);x1=Math.max(x,x1);z0=Math.min(z,z0);z1=Math.max(z,z1);
 }
 if(!Number.isFinite(x0))return;
 cam.x=(x0+x1)/2;cam.z=(z0+z1)/2;
 cam.zoom=Math.max(12,.64*(z1-z0),.56*(x1-x0)*innerHeight/innerWidth);
 ajustar=false;seguir=false;
}
function tela(i){
 const x=coord(i,0),z=coord(i,1);
 return [innerWidth/2+(x-cam.x)*px,innerHeight/2+((z-cam.z)*Math.sin(cam.pitch)+(cam.y-(estados[i]===6||estados[i]===8?0:.9))*Math.cos(cam.pitch))*px];
}
function escolher(x,y){
 let b=-1,d=26;
 for(let i=0;i<base.N;i++){
  const dx=(coord(i,0)-cam.x)*px+innerWidth/2-x;
  if(Math.abs(dx)>d)continue;
  const dy=tela(i)[1]-y,r=Math.hypot(dx,Math.max(0,Math.abs(dy)-(estados[i]===6||estados[i]===8?0:.68*px*Math.cos(cam.pitch))));
  if(r<d){b=i;d=r}
 }
 if(b<0)return;
 selecionar(b,false);
}
function selecionar(i,acompanhar){
 escolha=i;seguir=acompanhar;el('ficha').hidden=true;pedir(i);
 if(acompanhar)cam.zoom=2.9;
}
el('busca').onsubmit=e=>{
 e.preventDefault();el('numero').blur();
 if(base&&frame)selecionar(+el('numero').value-1,true);

}
function multidao(){
 const camada=el('camada').selectedIndex;
 const fundo=ctx.createLinearGradient(0,0,innerWidth,innerHeight);
 fundo.addColorStop(0,'#333f30');fundo.addColorStop(.57,'#5a583d');fundo.addColorStop(1,'#3f4933');
 ctx.fillStyle=fundo;ctx.fillRect(0,0,innerWidth,innerHeight);
 const passo=px*(px<2?100:25);
 ctx.fillStyle='rgba(255,240,199,.085)';
 for(let x=(innerWidth/2-cam.x*px)%passo;x<innerWidth;x+=passo)ctx.fillRect(x,0,1,innerHeight);
 for(let y=(innerHeight/2-cam.z*px)%passo;y<innerHeight;y+=passo)ctx.fillRect(0,y,innerWidth,1);
 const w=Math.max(.85,px*.63),h=Math.max(1,px*.79),sy=Math.sin(cam.pitch)*px;
 visiveis=0;
 for(let i=0;i<base.N;i++){
  const mundoX=coord(i,0),x=innerWidth/2+(mundoX-cam.x)*px;
  if(x< -w||x>innerWidth+w)continue;
  const mundoZ=coord(i,1),y=innerHeight/2+(mundoZ-cam.z)*sy;
  if(y< -h||y>innerHeight+h)continue;
  const team=base.stat[i*4];
  ctx.fillStyle=estados[i]===8?'#30271f':estados[i]===6?'#917555':team?'#68ade5':'#f2987a';
  if(camada&&estados[i]!==8){
   const cel=(1+Math.floor((mundoZ+base.H2)/base.FC))*base.FW+1+Math.floor((mundoX+base.W2)/base.FC);
   const nivel=camada===1?(medo?medo[4*cel+team]:0):frame.ani[i*16+10];
   ctx.fillStyle=nivel>175?'#ff5140':nivel>90?'#ffac47':nivel>45?'#ffe295':'#90cdb7';
  }
  ctx.fillRect(x-w*.5,y-h*.5,w,h);visiveis++;
 }
}
// A cópia visual pode ajustar a passada sem escrever na posição da simulação.
stats={};
P.apoios=true;
function individual(i,x,z,yaw,v,a,j,acao){
 const m=individuos.get(i)||Object.assign(novo(base.stat[4*i],x,z,yaw,0),{nbw:[],st:'marcha',hora:tempo});
 const dt=Math.min(.12,Math.max(0,tempo-m.hora)),dir=ta*a[j+13]/256;
 m.hora=tempo;m.x=x;m.z=z;m.yaw=yaw;m.vx=v*Math.cos(dir);m.vz=v*Math.sin(dir);
 m.fPerna=a[j+3]&4?.72:1;
 const solo=ALT.size?pisoSola([x,z],yaw):0;
 m.hPe=m.hPe==null?solo:m.hPe+(solo-m.hPe)*Math.min(1,dt*10);
 if(dt||!m.pes)passoPes(m,dt);
 m.x=x;m.z=z;
 // Mantém o apoio e a pelve da marcha durante a ação.
 const p=poseDePe(m);p.ry+=m.hPe;
 if(acao>=0){
  const u=clampR(Math.min(acao,1-acao)/.22,0,1),peso=u*u*(3-2*u);
  const q=sample(CLIPS.side,acao);
  for(const k of ['ty','tp','tr','nk','np'])p[k]+=(q[k]-p[k])*peso;
  // Converte os dois referenciais para o mesmo espaço antes de misturar.
  const {tor}=colunaPose(p);
  for(const k of ['g','d','e']){
   const destino=k==='g'?M4.p(tor,q[k]):M4.v(tor,q[k]);
   p[k+'b']=add(sc(p[k+'b'],1-peso),sc(destino,peso));
  }
 }else{
  const cansaco=a[j+11]/255,resp=Math.sin(tempo*3+i)*(.006+.014*cansaco);
  const inclinacao=resp+.11*a[j+10]/255+.12*cansaco+.15*a[j+9]/255;
  p.tp+=inclinacao;p.np-=.7*inclinacao;p.tr+=(a[j+6]-128)*.001;
  if(estados[i]===7){p.py-=.28;p.fR=p.fL=null;p.rk=p.lk=1.5;p.rs=p.ls=.8}
 }
 // Filtra os alvos antes da IK. Interpolar ossos prontos esticaria os braços.
 const ganho=1-Math.exp(-dt/.055);
 for(const k of ['gb','db','eb']){
  const antes=m.alvos?.[k];
  if(antes)p[k]=add(sc(antes,1-ganho),sc(p[k],ganho));
 }
 m.alvos={gb:p.gb,db:p.db,eb:p.eb};
 return [m,poseVisual(m,p,bake(p),tempo)];
}
// Uma linha por pose compartilhada. Só o primeiro plano recebe ossos exclusivos.
// O clipe de queda gira em torno dos pés e termina atrás da origem.
function pisoLocal(sp){
 ALT.clear();
 for(const i of caidosVisuais){
  const x=coord(i,0),z=coord(i,1);
  if(Math.abs(x-cam.x)>halfW+4||Math.abs(z-cam.z)*sp>halfH+4)continue;
  const h=ESP*clampR((tempo-quedas[i]-.4)/.4,0,1);
  if(!h)continue;
  const yaw=Math.PI/2-ta*direcoes[i]/256,s=Math.sin(yaw),c=Math.cos(yaw);
  for(let j=0;j<=9;j++)for(const w of [-.14,0,.14]){
   const k=hk(x-s*j*.19+c*w,z-c*j*.19-s*w);
   ALT.set(k,Math.max(h,ALT.get(k)||0));
  }
 }
}
window.fill=()=>{
 visN=aliveVis=0;let rows=NROWS;
 const a=frame.ani,sp=Math.sin(cam.pitch),novos=new Map();
 if(modo===0)pisoLocal(sp);
 for(let n=-1;n<base.N;n++){
  const i=n<0?escolha:n;
  if(i<0||(n>=0&&i===escolha)||visN>=MAXI)continue;
  const x=coord(i,0),z=coord(i,1);
  if(Math.abs(x-cam.x)>halfW+1.8||Math.abs(z-cam.z)*sp>halfH+2)continue;
  const j=i*16,st=estados[i],down=st===6||st===8,v=a[j+12]/20;
  const f0=anterior?anterior.ani[j+14]:a[j+14],f=(f0+((a[j+14]-f0+256)%256)*misturaTempo)/256%1;
  // Interpola a fase como a posição, inclusive na entrada e na saída.
  const atual=a[j+2],ant=anterior?anterior.ani[j+2]:atual;
  const inicio=ant>=128?(ant-128)/128:0,fim=atual>=128?(atual-128)/128:1;
  const acao=atual<128&&ant<128?-1:inicio+(fim-inicio)*misturaTempo;
  const queda=Math.min(19,Math.max(0,Math.floor(20*(tempo-quedas[i])/.8)));
  const sentido=direcoes[i],antes=anterior&&st!==8?anterior.ani[j]:sentido;
  const yaw=Math.PI/2-ta*(antes+(((sentido-antes+384)%256)-128)*misturaTempo)/256;
  let row=down?77+queda:acao>=0?37+Math.min(19,Math.floor(acao*20)):v<.12?0:(v>2?17:1)+Math.floor(f*16);
  if(modo===0&&!down&&rows<atlas.length/largura){
   const [m,M]=individual(i,x,z,yaw,v,a,j,acao);
   row=rows++;gravar(row,M);novos.set(i,m);
  }
  const k=visN++*8;
  inst[k]=x;inst[k+1]=z;inst[k+2]=yaw;
  inst[k+3]=base.stat[i*4]+2*i;inst[k+4]=inst[k+5]=row;
  inst[k+6]=0;inst[k+7]=(down?1:0)+(a[j+4]&2);
  if(!down)aliveVis++;
 }
 individuos.clear();for(const [i,m] of novos)individuos.set(i,m);
 ossosSobe(atlas,rows);visiveis=visN;
};
function quadro(now){
 requestAnimationFrame(quadro);
 if(!frame)return;

 const dt=anterior?frame.time-anterior.time:0;
 misturaTempo=pausa||dt<=0?1:Math.min(1,Math.max(0,(now-recebido)/Math.min(140,dt*1000)));
 tempo=frame.time-dt*(1-misturaTempo);
 if(ajustar)campo();
 if(seguir&&escolha>=0&&coord(escolha,0)<1e6){cam.x=coord(escolha,0);cam.z=coord(escolha,1)}
 px=innerHeight/(2*cam.zoom);altura=1.8*px;
 cam.yaw=0;cam.pitch=.54+1.02*Math.min(1,cam.zoom/45);cam.y=.9;
 modo=altura<15?3:altura<40?2:altura<110?1:0;
 el('camada').hidden=modo!==3;
 // A pausa ainda permite mover a câmera e selecionar pessoas.
 const vista=[tempo,cam.x,cam.z,cam.zoom,innerWidth,innerHeight,escolha,seguir,corpos.size,el('camada').selectedIndex].join('/');
 if(vista===ultimaVista)return;
 ultimaVista=vista;
 if(modo===3){individuos.clear();mapa.hidden=false;multidao()}
 else{mapa.hidden=true;lodMode=modo;render(1)}
 const alvo=el('alvo');
 alvo.hidden=escolha<0||coord(escolha,0)>1e6;
 if(!alvo.hidden){
  const [x,y]=tela(escolha);alvo.style.left=x+'px';alvo.style.top=y+'px';
 }
 if(escolha>=0&&now-ultimoPedido>450){pedir(escolha);ultimoPedido=now}
 el('seguir').textContent=seguir?'Soltar':'Seguir';
 el('total').textContent=base.N.toLocaleString('pt-BR')+' pessoas · '+Math.floor(tempo)+' s';
 el('estado').textContent=['Indivíduo','Fileiras','Formações','Exércitos'][modo]+' · '+visiveis+' à vista · '+(modo===3&&el('camada').selectedIndex?'verde → vermelho · baixo a alto':'toque para inspecionar');
}
function zoom(k,x=innerWidth/2,y=innerHeight/2){
 const antes=cam.zoom;
 cam.zoom=Math.max(1.65,Math.min(3000,cam.zoom*k));
 if(!seguir){
  cam.x+=(x-innerWidth/2)*2*(antes-cam.zoom)/innerHeight;
  cam.z+=(y-innerHeight/2)*2*(antes-cam.zoom)/innerHeight/Math.sin(cam.pitch);
 }
}
let toque;
for(const c of [cv,mapa]){
 c.onpointerdown=e=>{
  c.setPointerCapture(e.pointerId);dedos.set(e.pointerId,[e.clientX,e.clientY]);
  toque=dedos.size===1?[e.clientX,e.clientY]:null;
 };
 c.onpointermove=e=>{
  const p=dedos.get(e.pointerId);if(!p)return;
  const x=e.clientX,y=e.clientY;
  if(dedos.size===2){
   const q=[...dedos.values()].find(v=>v!==p);
   zoom(Math.hypot(q[0]-p[0],q[1]-p[1])/Math.max(1,Math.hypot(q[0]-x,q[1]-y)),(q[0]+x)/2,(q[1]+y)/2);
  }else if(px&&(!toque||Math.hypot(x-toque[0],y-toque[1])>5)){
   toque=null;seguir=false;cam.x-=(x-p[0])/px;cam.z-=(y-p[1])/px/Math.sin(cam.pitch);
  }
  dedos.set(e.pointerId,[x,y]);
 };
 c.onpointerup=e=>{dedos.delete(e.pointerId);if(toque&&frame)escolher(...toque);toque=null};
 c.onpointercancel=e=>{dedos.delete(e.pointerId);toque=null};
 c.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0016),e.clientX,e.clientY)};
}
el('mais').onclick=()=>zoom(.55);el('menos').onclick=()=>zoom(1.8);
el('seguir').onclick=()=>{seguir=!seguir;if(seguir)cam.zoom=2.9};
el('fechar').onclick=()=>{escolha=-1;seguir=false;el('ficha').hidden=true};
el('geral').onclick=()=>ajustar=true;
function sincronizarPausa(){worker.postMessage({t:'pause',v:pausa||document.hidden})}
document.addEventListener('visibilitychange',sincronizarPausa);
el('pausar').onclick=()=>{pausa=!pausa;sincronizarPausa();el('pausar').textContent=pausa?'Continuar':'Pausar'};
el('escala').onchange=iniciar;
function tamanho(){mapa.width=innerWidth;mapa.height=innerHeight}
addEventListener('resize',tamanho);tamanho();resize();iniciar();requestAnimationFrame(quadro);
})();
