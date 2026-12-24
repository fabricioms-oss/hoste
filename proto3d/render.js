'use strict';
// Desenho: WebGL2, baixa resolução, paleta, contorno, câmera presa ao pixel.
// A página define fill() (preenche inst, visN, aliveVis) e envia os ossos para boneTex.
// ================= WebGL =================
const cv=document.getElementById('c');
const gl=cv.getContext('webgl2',{antialias:false,depth:false,alpha:false,powerPreference:'high-performance'});
if(!gl){if(typeof avisarFalha==='function')avisarFalha('WebGL 2 indisponível. Abra em outro navegador com aceleração gráfica.');else document.body.innerHTML='<p style="padding:20px">WebGL2 indisponível.</p>';throw new Error('no webgl2')}
function prog(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(t);
 gl.shaderSource(sh,'#version 300 es\nprecision highp float;precision highp int;\n'+s);gl.compileShader(sh);
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
 const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name.replace('[0]','')]=gl.getUniformLocation(p,a.name)}p.u=u;return p}
// Uma textura compartilhada pelas duas hostes. Coordenadas da roupa em repouso,
// projetadas de frente e de costas, sem placas flutuando sobre o tecido.
function tecerTabardos(){
 const cv=document.createElement('canvas');cv.width=cv.height=1024;
 const c=cv.getContext('2d');
 const lis=new Path2D('M0 20Q-7 14 -3 6C-25 8 -16 -18 -4 1Q-10 -9 0 -22Q10 -9 4 1C16 -18 25 8 3 6Q7 14 0 20M-10 2H10V6H-10Z');
 const leao=new Path2D('M-15 -4L-21 -6L-18 -11L-19 -15L-13 -13L-9 -15L-7 -8Q2 -8 9 -4C25 -8 9 -15 7 -10C0 -13 8 -18 16 -15C28 -10 19 -3 14 -2L18 8L13 13H7L13 6L6 2L0 11H-6L0 3L-9 1L-17 13H-24L-16 3L-12 0L-25 -3L-25 -7Z');
 for(let t=0;t<2;t++){
  c.save();c.translate(256+512*t,0);c.scale(1024,1280);
  c.fillStyle=t?'#193e76':'#f2e4ca';c.fillRect(-.25,0,.5,.8);
  if(!t){c.fillStyle='#b22626';c.fillRect(-.032,0,.064,.8);c.fillRect(-.25,.278,.5,.06)}
  c.fillStyle=t?'#edbc60':'#a32720';c.strokeStyle=t?'#ad7934':'#824326';c.lineWidth=1;
  for(const y of t?[.21,.31,.41,.51,.61,.71]:[.216,.39]){
   for(const x of t?(y===.31||y===.51||y===.71?[0,-.14,.14]:[-.078,.078]):[-.098,.098]){
    c.save();c.translate(x,y);c.scale(t?.00172:.00235,.00165);
    const p=t?lis:leao;c.fill(p);c.stroke(p);c.restore();
   }
  }
  // Couro, aplicações de latão e fivela sobre a própria roupa.
  if(!t){c.fillStyle='#5f3622';c.fillRect(-.25,.445,.5,.029)}
  c.translate(0,.512);c.rotate(.144);c.fillStyle='#663b27';c.fillRect(-.28,-.022,.56,.044);
  c.fillStyle='#cc9b51';
  for(let i=-5;i<=5;i++)c.fillRect(i*.045-.017,-.014,.034,.028);
  c.fillStyle='#593829';c.fillRect(-.018,-.009,.036,.018);
  c.restore();
 }
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);
 gl.generateMipmap(gl.TEXTURE_2D);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 return tex;
}
const tabardos=tecerTabardos();
const VS_MAN=`
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aBM;layout(location=3)in vec4 iA;layout(location=4)in vec4 iB;
layout(location=5)in vec3 aQ;layout(location=6)in vec3 aW;
uniform highp sampler2D uB;uniform mat4 uVP;uniform vec3 uL;uniform vec3 uMat[11];uniform vec3 uTeam[4];uniform int uArm;
uniform vec3 uPele[4];uniform vec3 uCab[6];uniform vec3 uCam[4];uniform vec3 uCal[6];flat out vec3 vC;out vec3 vN;flat out float vM;out vec3 vWp;out vec3 vLocal;flat out int vDesign;
uniform highp sampler2D uOld;
uniform vec2 uShutter;uniform float uPrev;
out vec2 vMotion;out vec3 vR;out vec3 vB;flat out ivec4 vG;flat out vec3 vSj;uniform mat4 uRest[23];
mat4 bone(highp sampler2D uB,int f,int b){int x=b*3;return transpose(mat4(texelFetch(uB,ivec2(x,f),0),texelFetch(uB,ivec2(x+1,f),0),texelFetch(uB,ivec2(x+2,f),0),vec4(0,0,0,1)));}
float hs(uint s,uint k){uint h=s*747796405u+k*2891336453u+12345u;h^=h>>16;h*=2246822519u;h^=h>>13;h*=3266489917u;h^=h>>16;return float(h&65535u)/65535.;}
// forma do corpo por soldado: largura do tronco, barriga, músculo dos membros (só o desenho; a física segue as caixas)
vec3 forma(vec3 p,int b,float gx,float gb,float gm){
 if(b==1||b==2||b==13){p.x*=gx;p.z*=gx;if(b==2&&p.z>0.)p.z*=1.+gb;if(b==1&&p.z>0.)p.z*=1.+gb*.5;}
 else if(b>=4&&b<=11){p.x*=gm;p.z*=gm;}
 return p;}
void main(){int b=int(aBM.x+.5),m=int(aBM.y+.5),pb=int(aW.x+.5),ly=int(aW.z+.5),fl=int(iB.x+.5),fu=int(iB.y+.5);
 int tw=int(iA.w+.5),t=tw&1,ib=int(iB.w+.5);uint sd=uint(tw>>1);
 int cab=hs(sd,1u)<.12?0:hs(sd,2u)<.6?1:2,bar=hs(sd,3u)<.35?0:hs(sd,4u)<.6?1:2;
 int ak=(ib>>2)&3;bool A=uArm!=0&&ak!=3,H=A&&(ib&2)==0;
 int hk=ak>=2?3:int(hs(sd,21u)*2.99);bool ros=!H||hk>=2,bv=!H||hk==3;
 bool vis=ly==0||(ly==1&&!A)||(ly==2&&A)||(ly==6&&H&&hk==0)||(ly==14&&H&&hk==2)||(ly==10&&H&&hk==0)||(ly==12&&H&&(hk==0||hk==2))||(ly==11&&H&&hk==1)||(ly==13&&H&&hk==3)
  ||(ly==9&&ros)||(ly==3&&cab>0&&!H)||(ly==7&&cab==2&&!H)||(ly==4&&bar>0&&bv)||(ly==8&&bar==2&&bv);
 bool cordao=ly==6&&m==5;
 bool disco=ly==2&&b==13&&m==5;
 if((cordao&&t!=0)||(disco&&(t!=0||ak!=0)))vis=false;
 vLocal=aP;vDesign=0;
 if(ly==2&&m==2&&ak<=1){
   vLocal.y+=b==1?.95:b==2?1.:1.2;
   vDesign=1+t;
 }else if(ly==10&&m==0)vDesign=5;
 else if(cordao)vDesign=3;
 else if(ly==12||(ly==2&&b==1&&m==1))vDesign=4;
 if(!vis){gl_Position=vec4(2.,2.,2.,1.);vC=vec3(0);vN=vec3(0,1,0);vM=0.;vWp=vec3(0);vR=vB=vSj=vec3(0);vG=ivec4(0);return;}
 float alt=.94+.12*hs(sd,5u),gx=.92+.2*hs(sd,6u),gb=.25*hs(sd,7u)*hs(sd,7u),gm=.9+.25*hs(sd,8u);
 mat4 M=bone(uB,fl,b);    // ossos já vêm no espaço do homem
 vec4 localPos=vec4((b==1&&m==10&&ly==0)?aP:forma(aP,b,gx,gb,gm),1.);
 vec3 p=(M*localPos).xyz,n=mat3(M)*aN;
 if(aW.y>0.){mat4 Q=bone(uB,fl,pb);p=mix(p,(Q*vec4(forma(aQ,pb,gx,gb,gm),1.)).xyz,aW.y);}
 p*=alt;float c=cos(iA.z),s=sin(iA.z);
 vec3 w=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+vec3(iA.x,0.,iA.y);n=normalize(vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z));
 vMotion=vec2(0.);
 if(uPrev>0.||uShutter.x>0.){
  vec4 prev=texelFetch(uOld,ivec2(textureSize(uOld,0).x-1,fl),0);
  if(prev.w>0.){
   mat4 oldM=bone(uOld,fl,b);vec3 old=(oldM*localPos).xyz;
   if(aW.y>0.)old=mix(old,(bone(uOld,fl,pb)*vec4(forma(aQ,pb,gx,gb,gm),1.)).xyz,aW.y);
   old*=alt;
   float co=cos(prev.z),si=sin(prev.z);
   old=vec3(co*old.x+si*old.z,old.y,-si*old.x+co*old.z)+vec3(prev.x,0.,prev.y);
   // Mesma câmera nos dois instantes. Ignora saltos de pose.
   if(distance(w,old)<.8){
    vMotion=(uVP*vec4(w-old,0.)).xy*uShutter;
    w=mix(w,old,uPrev);
    vec3 on=mat3(oldM)*aN;
    on=vec3(co*on.x+si*on.z,on.y,-si*on.x+co*on.z);
    if(dot(n,on)>-.85)n=normalize(mix(n,on,uPrev));
   }
  }
 }
 gl_Position=uVP*vec4(w,1.);vWp=w+n*.035;
#ifdef SOMBRA
 vC=vec3(0);vN=n;vM=0.;vR=vB=vSj=vec3(0);vG=ivec4(0);return;
#endif
 vec3 col=m==2?uTeam[t*2]:m==5?uTeam[t*2+1]:m==6?uPele[int(hs(sd,9u)*3.99)]:m==7?(hs(sd,11u)<.15?uCab[5]:uCab[int(hs(sd,10u)*4.99)])
  :m==8?uCam[int(hs(sd,12u)*3.99)]:m==9?uCal[int(hs(sd,13u)*5.99)]:uMat[m];if(ly==2&&m<2&&ak>0)col=ak==1?mix(uMat[1],uMat[0],.35):uCam[2]*.85;
 if(disco)col=uMat[0];
 if(vDesign>0&&vDesign<5)col=vec3(1.);
 int rg=(b==3||b==14)?0:(b==13||b==2||b==1)?1:(b==4||b==5||b==15)?2:(b==6||b==7||b==16)?3:(b==8||b==9||b==17)?4:(b==10||b==11||b==18)?5:-1;
 float sv=rg>=0?float((ib>>(4+3*rg))&7)/7.:0.;int pal=(ib>>22)&3;
 // sangue: a mancha é pintada por pixel, no corpo em repouso (não estica com a pose); aqui só vão o lugar e o material
 vR=(uRest[b]*vec4(aP,1.)).xyz;vB=aP;
 bool lam=(b==12&&aP.y>1.15)||b==19||b==20||(b==21&&aP.y>.85);
 int gr=(b==4||b==5)?1:(b==6||b==7)?2:(b==8||b==9||b==17)?3:(b==10||b==11||b==18)?4:0;
 int ma=lam?4:(b==12||b>=19)?5:(m==6||m==7)?1:(m<2&&!(ly==2&&ak>=1))?2:0;   // 0 pano 1 pele 2 aço 4 lâmina 5 cabo
 int bz=int(iB.z+.5);
 vG=ivec4(bz>>6,gr,ma,b);vSj=vec3(sv,float((bz>>1)&7)/7.,(b==5||b==7)?float((bz>>4)&3)/3.:0.);
 if(m==6&&pal>0)col=mix(col,vec3(.78,.77,.76),.16*float(pal));                                  // palidez de quem perdeu sangue
 if((ib&1)!=0)col*=.72;vC=col;vN=n;vM=((m==0||disco)&&ly!=1)?1.:0.;}`;
const pMan=prog(VS_MAN,
// luz por pixel com normal suave e três faixas: as facetas da malha não aparecem, só as zonas de luz e sombra
`in vec2 vMotion;in vec3 vLocal;flat in int vDesign;uniform sampler2D uCloth;uniform vec3 uView;uniform float uMetal;
flat in vec3 vC;in vec3 vN;flat in float vM;in vec3 vWp;uniform vec3 uL;out vec4 o;uniform highp sampler2DShadow uSM;uniform mat4 uLVP;uniform float uSB;uniform float uShadow;
float sombra(vec3 w){vec4 l=uLVP*vec4(w,1.);vec3 q=l.xyz*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 0.;
 // sol com borda suave: cinco leituras comparadas e filtradas (0 = luz, 1 = sombra)
 vec2 e=1.3/vec2(textureSize(uSM,0));float z=q.z-uSB;
 return 1.-.2*(texture(uSM,vec3(q.xy,z))+texture(uSM,vec3(q.xy+e*vec2(.9,.4),z))+texture(uSM,vec3(q.xy+e*vec2(-.4,.9),z))+texture(uSM,vec3(q.xy+e*vec2(-.9,-.4),z))+texture(uSM,vec3(q.xy+e*vec2(.4,-.9),z)));}
in vec3 vR;in vec3 vB;flat in ivec4 vG;flat in vec3 vSj;uniform highp sampler2D uSg;
float h3(vec3 p){uvec3 q=uvec3(ivec3(p)+4096);uint h=q.x*374761393u+q.y*668265263u+q.z*2147483647u;h=(h^(h>>13))*1274126177u;h^=h>>16;return float(h&65535u)/65535.;}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
// gotículas que caíram no corpo: esferas pequenas em células; a superfície corta cada uma num círculo
float pingos(vec3 p,float cel,float quanto){vec3 q=p/cel,i=floor(q),c=vec3(h3(i),h3(i+31.),h3(i+67.));if(h3(i+97.)>quanto)return 0.;
 float r=.1+.22*c.x*c.y;return smoothstep(r,r*.7,length(fract(q)-(.33+.34*c)));}
// sangue das feridas (4 texels cada): lugar no corpo em repouso e tipo · escorrido 1 e raio encharcado · escorrido 2 e umidade · rumo do corte e lado
// devolve: x espessura, y umidade, z carne aberta
vec3 feridas(vec3 P,int mat){vec3 res=vec3(0.);
 for(int i=0;i<6;i++){vec4 t0=texelFetch(uSg,ivec2(i*4,vG.x),0);if(t0.w<.5)break;
  int cod=int(t0.w+.5),gr=(cod>>2)&7;if(gr!=vG.y&&!(gr==0&&vG.y>2))continue;
  vec4 t1=texelFetch(uSg,ivec2(i*4+1,vG.x),0),t2=texelFetch(uSg,ivec2(i*4+2,vG.x),0),t3=texelFetch(uSg,ivec2(i*4+3,vG.x),0);
  vec3 d=P-t0.xyz,nf=vec3(sin(t3.w),0.,cos(t3.w));float R=t1.w,sem=t0.x*91.+t0.y*37.+float(i)*7.3;
  float dl=dot(d,nf),frente=smoothstep(-.17,-.07,dl),a=0.;
  // corte: fenda no rumo da lâmina, larga no meio e fina nas pontas; estocada: furo
  float h=float(cod>>5)*.005,u=clamp(dot(d,t3.xyz),-h,h),dist=length(d-t3.xyz*u),n2=n3(P*24.+sem),n1=n3(P*80.+sem);
  if(gr==vG.y&&mat!=2){float w=((cod&3)==1?.0085*(1.-.75*abs(u)/max(h,.001)):.0075)+.004*(n1-.5);res.z=max(res.z,smoothstep(w+.002,w-.002,dist)*frente);}
  // encharcado: o pano puxa o sangue pelas fibras; a pele segura pouco; o aço não segura
  float Re=(mat==0?R:mat==1?R*.3+.006:0.)*(.55+.9*n2)+(n1-.5)*.018;
  if(Re>.002)a=frente*(.42*smoothstep(Re,Re-.007,dist)+.5*smoothstep(Re*.85,Re*.25,dist));
  // escorrido: fios que descem pela gravidade, cada um com seu comprimento
  for(int k=0;k<2;k++){vec3 r=k==0?t1.xyz:t2.xyz;float L=length(r);if(L<.012)continue;vec3 g=r/L;float t=dot(d,g);if(t<-.02||t>L)continue;
   float nn=abs(dot(nf,g));vec3 e=nn<.8?normalize(cross(nf,g)):normalize(vec3(0,1,0)-g*g.y+vec3(1e-4,0,0));
   float s=dot(d,e)+(n3(vec3(t*11.,sem,1.))-.5)*.035*smoothstep(0.,.12,t),W=(mat==0?.016:.009)+R*(mat==0?.42:.3);
   if(abs(s)>W)continue;
   float fio=n3(vec3(s*(mat==0?62.:95.),sem*3.,t*2.5)),Lf=L*(.25+.75*n3(vec3(s*38.,sem,9.)));
   float lim=.34+.26*t/L,f=smoothstep(lim,lim+(mat==0?.16:.07),fio)*smoothstep(W,W*.55,abs(s))*smoothstep(Lf,Lf-.02,t);
   a=max(a,f*(mat==0?.72:.9)*(nn<.8?frente:1.));}
  if(a>res.x)res.y=t2.w;res.x=max(res.x,a);}
 return res;}
void main(){vec3 normal=normalize(vN);float l=dot(normal,uL);
 float lv;
 {
   // luz contínua em qualquer distância: sol, céu e um pouco de volta do chão
   float luz=.48+.06*normal.y+.62*max(0.,l);
   if(vM>.5){
    vec3 reflexo=reflect(-uView,normal);
    float ceu=smoothstep(-.16,.42,reflexo.y);
    float faixa=pow(max(0.,dot(reflexo,normalize(vec3(-.45,.65,.6)))),12.);
    luz=.38+.28*ceu+.5*max(0.,l)+.35*uMetal*faixa+.13*pow(1.-abs(dot(normal,uView)),3.);
   }
   lv=luz;
 }
 float sol=l>0.?1.-sombra(vWp)*uShadow:0.;
 lv=mix(min(lv,.52+.08*normal.y),lv,sol*smoothstep(0.,.12,l)+(1.-smoothstep(0.,.12,l)));
 vec3 color=vC;
 if(vDesign==1||vDesign==2){
   vec2 uv=vec2(.25+.5*float(vDesign-1)+vLocal.x,(1.5-vLocal.y)*1.25);
   color*=texture(uCloth,uv).rgb;
 }else if(vDesign==3){
   float a=atan(vLocal.z+.018,vLocal.x)*14.+vLocal.y*90.;
   color*=mix(vec3(.65,.09,.08),vec3(.98,.89,.74),smoothstep(-.18,.18,sin(a)));
 }else if(vDesign==5&&vLocal.z>.115){
   // Pontos da viseira na própria superfície, sem pequenas caixas soltas.
   vec2 cell=(vLocal.xy-vec2(-.068,.046))/.018;
   if(all(greaterThan(cell,vec2(0.)))&&all(lessThan(cell,vec2(3.,4.))))
     color*=smoothstep(.1,.27,length(fract(cell)-.5))*.86+.14;
 }else if(vDesign==4){
   vec2 st=vec2(vLocal.x+vLocal.z*.43,vLocal.y)*95.;
   float fade=1.-smoothstep(.25,.9,length(fwidth(st)));
   st.x+=.5*mod(floor(st.y),2.);
   color*=vec3(.24,.235,.22)+fade*.24*smoothstep(.19,.39,length(fract(st)-.5));
 }
 // ---- sangue ----
 vec3 sg=vec3(0.);int mat=vG.z;
 if(mat==4){ // lâmina: junta perto da ponta, escorre para o cabo em filetes e falha onde raspou
  if(vSj.y>0.){float b0=vG.w==12?1.15:vG.w==21?.85:vG.w==19?.1:.06,b1=vG.w==12?1.6:vG.w==21?1.2:vG.w==19?.95:.36,y=clamp((vB.y-b0)/(b1-b0),0.,1.);
   if(vB.y>b0){float n=.6*n3(vec3(vB.x*70.,vB.y*9.,vB.z*70.)+float(vG.x))+.4*n3(vB*vec3(160.,38.,160.));
    float q=vSj.y*(.3+.34*smoothstep(0.,.55,y))-n;sg=vec3(smoothstep(0.,.2,q+.1)*(.45+.45*n3(vB*vec3(90.,14.,90.)+5.)),.75,0.);}}
 }else if(mat!=5){
  if(vG.x>0)sg=feridas(vR,mat);
  float sj=vSj.x*(mat==2?.6:1.);
  if(sj>0.){ // sangue dos outros: gotículas; de quem está deitado na poça, pano encharcado
   float a=max(pingos(vR,.034,sj*.55),pingos(vR+.5,.075,sj*.4));
   a=max(a,smoothstep(.0,.14,sj-.42-.75*n3(vR*13.)+.2)*.7);if(a>sg.x){sg.x=a;sg.y=.5;}}
  if(vSj.z>0.){float a=smoothstep(-.2,-.25,vB.y)*smoothstep(0.,.2,vSj.z*1.1-n3(vB*70.)*.8)*.85;if(a>sg.x){sg.x=a;sg.y=.7;}}
 }
 if(sg.x>.01||sg.z>0.){float e=sg.x;
  vec3 seco=vec3(.15,.042,.028),vivo=vec3(.33,.018,.016),fundo=mix(seco*.8,vivo*.62,sg.y);
  // fino tinge o material e deixa ver o que há embaixo; grosso cobre e fica quase preto
  vec3 tinta=color*mix(vec3(.62,.3,.24),vec3(.8,.13,.11),sg.y),cheio=mix(mix(seco,vivo,sg.y),fundo,smoothstep(.55,.95,e));
  color=mix(color,mix(tinta,cheio,smoothstep(.2,.62,e)),smoothstep(0.,.22,e));
  color=mix(color,vec3(.16,.008,.01),sg.z);e=max(e,sg.z);
  // molhado reflete o sol num ponto pequeno; o pano espalha e quase não brilha
  vec3 ns=normalize(normal+.22*(vec3(n3(vR*120.),n3(vR*120.+9.),n3(vR*120.+23.))-.5));
  float esp=pow(max(0.,dot(ns,normalize(uL+uView))),70.)*sg.y*smoothstep(.35,.7,e)*(mat==0?.12:.5)*sol;
  color+=vec3(1.,.9,.86)*esp/max(lv,.3);lv=mix(lv,min(lv,1.),smoothstep(0.,.4,e));
 }
 // Alfa livre da cena opaca. 255 identifica cenário, 112 indica repouso.
 vec2 mv=round(vMotion*min(2.,7./max(.001,length(vMotion))))+7.;
 o=vec4(color*lv,(mv.x+15.*mv.y)/255.);}`);
const pGround=prog(`layout(location=0)in vec2 aG;uniform mat4 uVP;out vec2 vW;
void main(){vW=aG;gl_Position=uVP*vec4(aG.x,0.,aG.y,1.);}`,
`in vec2 vW;out vec4 o;
uniform highp sampler2DShadow uSM;uniform mat4 uLVP;uniform float uSB;uniform float uShadow;
float sombra(vec3 w){vec4 l=uLVP*vec4(w,1.);vec3 q=l.xyz*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 0.;
 // sol com borda suave: cinco leituras comparadas e filtradas (0 = luz, 1 = sombra)
 vec2 e=1.3/vec2(textureSize(uSM,0));float z=q.z-uSB;
 return 1.-.2*(texture(uSM,vec3(q.xy,z))+texture(uSM,vec3(q.xy+e*vec2(.9,.4),z))+texture(uSM,vec3(q.xy+e*vec2(-.4,.9),z))+texture(uSM,vec3(q.xy+e*vec2(-.9,-.4),z))+texture(uSM,vec3(q.xy+e*vec2(.4,-.9),z)));}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 q=vW;float n=vn(q*.07)*.5+vn(q*.5)*.25+vn(q*2.3)*.15+vn(q*9.)*.1;   // terreno contínuo: manchas grandes, torrões e grão fino, sem blocos
 float mud=max(smoothstep(.5,.65,vn(q*.04+7.)),(1.-smoothstep(4.,22.,abs(vW.y)))*.85);
 vec3 g=mix(vec3(.27,.37,.16),vec3(.36,.45,.2),n),md=mix(vec3(.27,.21,.13),vec3(.39,.3,.19),n);o=vec4(mix(g,md,smoothstep(.42,.58,mud+n*.3-.15))*(1.-.5*uShadow*sombra(vec3(vW.x,.02,vW.y))),1.);}`);
const pShadow=prog(`layout(location=0)in vec2 aQ;layout(location=3)in vec4 iA;uniform mat4 uVP;out vec2 vQ;void main(){vQ=aQ;gl_Position=uVP*vec4(iA.x+aQ.x*.3,.01,iA.y+aQ.y*.3,1.);}`,
`in vec2 vQ;out vec4 o;void main(){if(dot(vQ,vQ)>1.)discard;o=vec4(vec3(.82),1.);}`);
const pPost=prog(`const vec2 V[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));void main(){gl_Position=vec4(V[gl_VertexID],0,1);}`,
`uniform sampler2D uC;uniform highp sampler2D uD;uniform int uS;uniform int uF;uniform float uT;uniform float uZ;uniform highp sampler3D uLut;uniform int uKs;uniform float uDetalhe;out vec4 o;
uniform float uBlur;
uniform vec4 uGrade; // exposição, contraste, saturação, temperatura
uniform vec4 uFilm; // grão, vinheta, névoa, nitidez
uniform float uZoom;
uniform vec4 uStyle; // curva, vibrância, tons divididos, difusão
uniform vec2 uGrain;
float noiseFilm(vec2 pixel){
 vec3 p=fract(vec3(pixel,uGrain.y)*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
const float BY[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
void main(){ivec2 sz=textureSize(uC,0);ivec2 q=min(ivec2(gl_FragCoord.xy)/uS,sz-1);vec3 c=texelFetch(uC,q,0).rgb;
 if(uBlur>0.){
  float code=round(texelFetch(uC,q,0).a*255.);
  if(code<225.&&code!=112.){
   vec2 delta=vec2(mod(code,15.),floor(code/15.))-7.;
   float z=texelFetch(uD,q,0).r;
   vec3 sum=vec3(0.);float weight=0.;
   for(int i=-2;i<=2;i++){
    if(i==0)continue;
    ivec2 at=clamp(q+ivec2(round(delta*float(i)*.25)),ivec2(0),sz-1);
    vec4 tap=texelFetch(uC,at,0);
    if(tap.a<.9&&abs(texelFetch(uD,at,0).r-z)<uT){
     sum+=tap.rgb;weight+=1.;
    }
   }
   c=mix(c,sum/max(weight,1.),min(1.,weight)*uBlur*smoothstep(1.,4.,length(delta)));
  }
 }
 if((uF&1)!=0){float d=texelFetch(uD,q,0).r;ivec2 m=sz-1;
  float dm=max(max(texelFetch(uD,min(q+ivec2(1,0),m),0).r,texelFetch(uD,max(q-ivec2(1,0),0),0).r),max(texelFetch(uD,min(q+ivec2(0,1),m),0).r,texelFetch(uD,max(q-ivec2(0,1),0),0).r));
  if(dm-d>uT)c*=.5;
  // escurecimento entre corpos (oclusão pela profundidade): vizinhos mais perto da câmera, entre 8 cm e 1,5 m, tapam a luz ambiente
  float oc=0.;const ivec2 K[8]=ivec2[8](ivec2(3,0),ivec2(-3,0),ivec2(0,3),ivec2(0,-3),ivec2(5,5),ivec2(-5,5),ivec2(5,-5),ivec2(-5,-5));
  for(int i=0;i<8;i++){float e=(d-texelFetch(uD,clamp(q+K[i]*uKs,ivec2(0),m),0).r)*uZ;oc+=e>.08&&e<1.5?1.:0.;}
  if(d<.9999)c*=1.-.32*smoothstep(2.,7.,oc);}
 if((uF&2)!=0)c+=(BY[(q.x&3)+(q.y&3)*4]/16.-.47)*.07;
 if((uF&4)!=0)c=mix(texture(uLut,clamp(c,0.,1.)*(31./32.)+.5/32.).rgb,c,uDetalhe);
 if(uZoom>0.){
  vec2 uv=(vec2(q)+.5)/vec2(sz);
  if(uFilm.w>0.){
   vec3 avg=vec3(0.);
   for(int i=0;i<4;i++){
    ivec2 offset=i<2?ivec2(i*2-1,0):ivec2(0,i*2-5);
    avg+=texelFetch(uC,clamp(q+offset,ivec2(0),sz-1),0).rgb;
   }
   c+=clamp(texelFetch(uC,q,0).rgb-avg*.25,-.12,.12)*uFilm.w;
  }
  // Difusão de altas luzes em dois anéis, sem alterar os pixels do HUD.
  if(uStyle.w>0.){
   vec3 halo=vec3(0.);
   for(int i=0;i<8;i++){
    float a=float(i)*.78539816;
    ivec2 off=ivec2(round(vec2(cos(a),sin(a))*((i%2==0)?2.:5.)));
    vec3 h=texelFetch(uC,clamp(q+off,ivec2(0),sz-1),0).rgb;
    halo+=h*smoothstep(.48,.95,dot(h,vec3(.213,.715,.072)));
   }
   c+=halo*(1.-c)*(.22*uStyle.w);
  }
  c=(c*uGrade.x-.4)*uGrade.y+.4;
  vec3 base=clamp(c,0.,1.);
  c=mix(c,base*base*(3.-2.*base),uStyle.x);
  float y=clamp(dot(c,vec3(.2126,.7152,.0722)),0.,1.);
  float chroma=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
  c+=(c-y)*uStyle.y*max(0.,1.-chroma*1.6);
  c+=uStyle.z*mix(vec3(-.045,.026,.086),vec3(.115,.045,-.075),smoothstep(.16,.79,y));
  c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,uGrade.z);
  c*=1.+vec3(.18,.025,-.18)*uGrade.w;
  float z=(texelFetch(uD,q,0).r*499.-249.)/max(3.,uZoom);
  c=mix(c,vec3(.72,.75,.76),uFilm.z*smoothstep(-1.3,1.5,z));
  vec2 r=uv*2.-1.;
  c*=1.-uFilm.y*smoothstep(.2,2.,dot(r,r));
  if(uFilm.x>0.){
   vec2 p=gl_FragCoord.xy/uGrain.x;
   float grain=.68*noiseFilm(floor(p))+.32*noiseFilm(floor(p*1.91)+71.)-.5;
   c+=grain*uFilm.x*(.65+1.4*y*(1.-y));
  }
 }
 o=vec4(c,1.);}`);

// paleta limitada: tons de luz de cada material + chão + sombras
const MAT=[[.5,.52,.56],[.24,.24,.27],[0,0,0],[.44,.29,.15],[.05,.05,.06],[0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0],COURO];
const TEAM=[[.62,.13,.11],[.86,.7,.22],[.16,.25,.56],[.86,.86,.8]];
const PAL=[];const SANGUE_COR=[[.36,.03,.03],[.28,.025,.025],[.2,.02,.02],[.17,.05,.03]];
{const lv=[.52,.74,1,1.22];for(const c of MAT.concat(TEAM,PELE,CABELO,CAMISA,CALCA)){if(!c[0]&&!c[1])continue;for(const l of lv)PAL.push(c.map(x=>Math.min(1,x*l)))}
 for(const c of[[.27,.37,.16],[.32,.41,.18],[.36,.45,.2],[.27,.21,.13],[.33,.25,.16],[.39,.3,.19]]){PAL.push(c);PAL.push(c.map(x=>x*.6))}
 PAL.push([.02,.02,.03],[.12,.1,.09],[1,.93,.75],[.2,.16,.12]);
 for(const c of SANGUE_COR)for(const l of[.52,.74,1,1.22])PAL.push(c.map(x=>Math.min(1,x*l)))}
// paleta por tabela 3D (32³): cada cor da tela vira a mais próxima da paleta numa só leitura, com quantas cores forem
const lutTex=gl.createTexture();{const N=32,d=new Uint8Array(N*N*N*4);let o=0;
 for(let b=0;b<N;b++)for(let g=0;g<N;g++)for(let r=0;r<N;r++){const c=[(r+.5)/N,(g+.5)/N,(b+.5)/N];let bd=1e9,bc=c;
  for(const p of PAL){const e0=c[0]-p[0],e1=c[1]-p[1],e2=c[2]-p[2],dd=e0*e0*.3+e1*e1*.59+e2*e2*.11;if(dd<bd){bd=dd;bc=p}}
  d[o++]=bc[0]*255+.5;d[o++]=bc[1]*255+.5;d[o++]=bc[2]*255+.5;d[o++]=255}
 gl.bindTexture(gl.TEXTURE_3D,lutTex);gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,N,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,d);
 for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_3D,p,gl.NEAREST);
 for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,p,gl.CLAMP_TO_EDGE)}

// buffers
function vao(setup){const v=gl.createVertexArray();gl.bindVertexArray(v);setup();gl.bindVertexArray(null);return v}
function buf(data,target=gl.ARRAY_BUFFER,usage=gl.STATIC_DRAW){const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,data,usage);return b}
const MAXI=20000;
const instBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);gl.bufferData(gl.ARRAY_BUFFER,MAXI*32,gl.DYNAMIC_DRAW);
const inst=new Float32Array(MAXI*8);
function instAttr(){gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.FLOAT,false,32,0);gl.vertexAttribDivisor(3,1);
 gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,4,gl.FLOAT,false,32,16);gl.vertexAttribDivisor(4,1)}
// ---- grupos por equipamento: cada homem só processa as camadas que aparecem nele ----
// (antes todo homem passava pelas ~3.900 faces de todas as camadas e o shader jogava fora as escondidas: armadura e corpo nu,
// seis elmos, cabelo...). A conta de visibilidade é a mesma do shader; o shader continua escondendo cabelo/barba pela semente.
function hsJ(s,k){let h=(Math.imul(s,747796405)+Math.imul(k,2891336453|0)+12345)>>>0;h=(h^(h>>>16))>>>0;h=Math.imul(h,2246822519|0)>>>0;h=(h^(h>>>13))>>>0;h=Math.imul(h,3266489917|0)>>>0;h=(h^(h>>>16))>>>0;return(h&65535)/65535}
const NGR=6;   // 0 sem armadura · 1 armadura sem elmo · 2..5 armadura com elmo do tipo 0..3
function grupoVis(g,ly){const A=g>=1,H=g>=2,hk=g-2,ros=!H||hk>=2,bv=!H||hk===3;
 return ly===0||(ly===1&&!A)||(ly===2&&A)||(ly===6&&H&&hk===0)||(ly===14&&H&&hk===2)||(ly===10&&H&&hk===0)||(ly===12&&H&&(hk===0||hk===2))||(ly===11&&H&&hk===1)||(ly===13&&H&&hk===3)
  ||(ly===9&&ros)||(ly===3&&!H)||(ly===7&&!H)||(ly===4&&bv)||(ly===8&&bv)}
// GR_OFF[nível][grupo]: nível 0 = malha completa, 1 = média (homem pequeno na tela)
const GR_OFF=[[],[]],GR_N=[[],[]];
const IMG=(()=>{const st=14,out=Array.from(IMU),fx=[[IM_LOD,IM_LOD+IM_N],[IM_LOD+IM_N,IM_LOD+IM_N+IM_M]];
 for(let lv=0;lv<2;lv++)for(let g=0;g<NGR;g++){GR_OFF[lv].push(out.length);
  for(let i=fx[lv][0];i<fx[lv][1];i+=3){const ly=Math.round(VMF[IMU[i]*st+st-1]);if(grupoVis(g,ly))out.push(IMU[i],IMU[i+1],IMU[i+2])}GR_N[lv].push(out.length-GR_OFF[lv][g])}
 return new Uint16Array(out)})();
// ordena as instâncias por grupo (contagem estável) e guarda onde cada grupo começa
const instS=new Float32Array(MAXI*8),GR_I=new Int32Array(NGR+1),grTmp=new Uint8Array(MAXI);
function grupoDe(o){const ib=Math.round(inst[o+7]),ak=(ib>>2)&3,A=armadura!==0&&ak!==3;if(!A)return 0;if(ib&2)return 1;
 const sd=(Math.round(inst[o+3])>>1)>>>0;return 2+(ak>=2?3:Math.floor(hsJ(sd,21)*2.99))}
function ordenaGrupos(){const c=new Int32Array(NGR+1);for(let i=0;i<visN;i++){const g=grupoDe(i*8);grTmp[i]=g;c[g+1]++}
 for(let g=0;g<NGR;g++)c[g+1]+=c[g];GR_I.set(c);const p=c.slice(0,NGR);
 for(let i=0;i<visN;i++){const g=grTmp[i];instS.set(inst.subarray(i*8,i*8+8),(p[g]++)*8)}}
function desenhaGrupos(lv){lv=lv|0;for(let g=0;g<NGR;g++){const n=GR_I[g+1]-GR_I[g];if(!n)continue;const o=GR_I[g]*32;
  gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);gl.vertexAttribPointer(3,4,gl.FLOAT,false,32,o);gl.vertexAttribPointer(4,4,gl.FLOAT,false,32,o+16);
  gl.drawElementsInstanced(gl.TRIANGLES,GR_N[lv][g],gl.UNSIGNED_SHORT,GR_OFF[lv][g]*2,n)}
 gl.vertexAttribPointer(3,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(4,4,gl.FLOAT,false,32,16)}
const manVAO=vao(()=>{buf(VMF);const F=56;for(const[l,n,o]of[[0,3,0],[1,3,12],[2,2,24],[5,3,32],[6,3,44]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,F,o)}
 buf(IMG,gl.ELEMENT_ARRAY_BUFFER);instAttr()});
let armadura=1;
const shVAO=vao(()=>{buf(new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);instAttr()});
const gVAO=vao(()=>{const S=800;buf(new Float32Array([-S,-S,S,S,S,-S,-S,-S,-S,S,S,S]));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)});
// Mantém só o retrato anterior. A ordem dos visíveis muda com a câmera.
const trail={tex:gl.createTexture(),rows:0,ids:new Map(),last:null,scale:0,weight:0,end:0,span:0};
// Um intervalo de atraso para animar os quadros entre retratos da física.
// O relógio é real, inclusive em câmera lenta. Nunca extrapola posições.
function motionFrame(frame,paused,now){
 const t=trail,amount=globalThis.hosteVisual?.blur||0;
 t.scale=t.weight=t.end=0;
 if(paused||graficoLeve||halfH>32){t.last=null;return}
 const prev=t.last,dt=prev?frame.tempo-prev.tempo:0;
 const elapsed=now-t.stamp;
 t.stamp=now;t.last=frame;
 if(dt<=0||dt>.25||!frame.visN)return;
 if(elapsed>0&&elapsed<85&&trail.fast&&frame.visN<=256&&halfH<16){
  t.span=1000/30;t.end=now+t.span;
 }
 if(!amount&&!t.end)return;
 const width=NB*3+1,stride=width*4;
 gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,t.tex);
 if(t.rows<frame.visN){
  t.rows=Math.ceil(frame.visN*1.25);
  t.data=new Float32Array(t.rows*stride);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,width,t.rows,0,gl.RGBA,gl.FLOAT,null);texNearest();
 }
 t.ids.clear();
 for(let i=0;i<prev.visN;i++)t.ids.set(prev.inst[i*8+5],i);
 for(let i=0;i<frame.visN;i++){
  const j=t.ids.get(frame.inst[i*8+5]),start=i*stride,end=start+NB*12;
  t.data[end+3]=j===undefined?0:1;
  if(j===undefined)continue;
  t.data.set(prev.bones.subarray(j*NB*12,(j+1)*NB*12),start);
  t.data.set(prev.inst.subarray(j*8,j*8+3),end);
 }
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,width,frame.visN,gl.RGBA,gl.FLOAT,t.data,0);
 gl.activeTexture(gl.TEXTURE0);
 t.scale=.5*Math.min(1,amount*.055/dt);
}
const boneTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,boneTex);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,NB*3,NROWS,0,gl.RGBA,gl.FLOAT,boneData);
// ossos de cada quadro: reescreve a textura no lugar (realocar a cada retrato custa caro, sobretudo no celular)
let boneRows=NROWS;function ossosSobe(data,n){n=Math.max(1,n);gl.bindTexture(gl.TEXTURE_2D,boneTex);
 if(n>boneRows){boneRows=Math.ceil(n*1.25);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,NB*3,boneRows,0,gl.RGBA,gl.FLOAT,null)}
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,NB*3,n,gl.RGBA,gl.FLOAT,data,0)}
for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);

// feridas visíveis: uma linha por homem sangrando (SGL texels; a linha 0 é de quem não tem ferida). Vem do worker.
const REST_GL=new Float32Array(NB*16);for(let b=0;b<NB;b++)REST_GL.set(REST[b],b*16);
const sgTex=gl.createTexture();let sgRows=1;
function feridasSobe(d){gl.bindTexture(gl.TEXTURE_2D,sgTex);const n=d?d.length/(SGL*4):1;
 if(!d||n>sgRows){sgRows=d?Math.ceil(n*1.5):1;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,SGL,sgRows,0,gl.RGBA,gl.FLOAT,null)}
 if(d)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,SGL,n,gl.RGBA,gl.FLOAT,d,0)}
feridasSobe(null);for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);

// ================= sombra pelo sol: mapa de profundidade visto da luz, só sobre a área da tela =================
const pSm=prog('#define SOMBRA\n'+VS_MAN,'out vec4 o;void main(){o=vec4(0.);}');
const graficoLeve=typeof modoLeve!=='undefined'&&modoLeve;
let SMS=graficoLeve?512:2048,smTex=null,smFbo=null,LVP=new Float32Array(16);
let smVazio=null;function smVazioCria(){smVazio=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,smVazio);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,1,1,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,new Uint32Array([0xffffffff]));texSombra()}
// comparação com filtro: cada leitura já mistura os quatro vizinhos
function texSombra(){texNearest();for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL)}
function smCria(){if(!smVazio)smVazioCria();if(smFbo){gl.deleteFramebuffer(smFbo);gl.deleteTexture(smTex)}smTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,smTex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,SMS,SMS,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);texSombra();
 smFbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,smFbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,smTex,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
const SOL=nrm([.5,.62,.4]);
function luzCam(){const sp=Math.max(.3,Math.sin(cam.pitch)),R=Math.max(halfW,halfH/sp)+3,f=sc(SOL,-1),r=nrm(crs(f,[0,1,0])),u=crs(r,f);
 const tex=2*R/SMS,c=[cam.x,0,cam.z],cr=Math.round(dot(c,r)/tex)*tex,cu=Math.round(dot(c,u)/tex)*tex,cf=dot(c,f);
 const ts=add(add(sc(r,cr),sc(u,cu)),sc(f,cf)),e=sub(ts,sc(f,80));
 const V=new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,e),-dot(u,e),dot(f,e),1]),N=1,F=160;
 const P=new Float32Array([1/R,0,0,0,0,1/R,0,0,0,0,-2/(F-N),0,0,0,-(F+N)/(F-N),1]);LVP=M4.mul(P,V);return R}
// mesma regra da tela: longe o homem é desenhado com as caixas, então a sombra dele também
// A vista de exércitos escolhe o nível por tamanho projetado. As outras mantêm a malha completa.
function lodAgora(){return false}
// nível da malha pelo tamanho do homem na tela (pixels da imagem baixa): 2 caixas (<22) · 1 média (<70) · 0 completa
function nivelMalha(){return lodMode}
function bindPrevious(U){
 gl.uniform1f(U.uPrev,trail.weight);
 gl.uniform1i(U.uOld,5);
 gl.activeTexture(gl.TEXTURE5);
 gl.bindTexture(gl.TEXTURE_2D,trail.scale||trail.weight?trail.tex:boneTex);
 gl.activeTexture(gl.TEXTURE0);
}
function sombraPassa(){if(!smFbo)smCria();luzCam();gl.bindFramebuffer(gl.FRAMEBUFFER,smFbo);gl.viewport(0,0,SMS,SMS);gl.clear(gl.DEPTH_BUFFER_BIT);
 gl.colorMask(false,false,false,false);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);
 gl.useProgram(pSm);const U=pSm.u;bindPrevious(U);gl.uniformMatrix4fv(U.uVP,false,LVP);if(U.uArm)gl.uniform1i(U.uArm,armadura);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,boneTex);if(U.uB)gl.uniform1i(U.uB,0);
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);
 const nv=nivelMalha();gl.bindVertexArray(manVAO);if(nv===2)gl.drawElementsInstanced(gl.TRIANGLES,IM_LOD,gl.UNSIGNED_SHORT,0,visN);else desenhaGrupos(nv);   // sombra sem cor
 gl.cullFace(gl.BACK);gl.disable(gl.CULL_FACE);gl.colorMask(true,true,true,true)}
function sombraUsa(p){gl.uniform1f(p.u.uShadow,globalThis.hosteVisual?.shadow??1);gl.uniformMatrix4fv(p.u.uLVP,false,LVP);gl.uniform1i(p.u.uSM,3);gl.uniform1f(p.u.uSB,.0006)}

// alvo de baixa resolução
let lodMode=0,flags=5,visN=0,aliveVis=0,lastTris=0;
// resolução cheia da tela (pixels reais do aparelho, até 2× nos de alta densidade): sem pixelado, em qualquer zoom
let pix=graficoLeve?1:1/Math.min(2,self.devicePixelRatio||1),lowW=0,lowH=0,postFbo=null,postTex=null,fbo=null,colTex=null,depTex=null;
function texNearest(){for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
function resize(){
 const w=Math.max(64,Math.floor(innerWidth/pix)),h=Math.max(48,Math.floor(innerHeight/pix));
 if(w===lowW&&h===lowH&&fbo)return;
 globalThis.visualMudou=true;
 lowW=w;lowH=h;
 cv.width=lowW;cv.height=lowH;cv.style.width=Math.round(lowW*pix)+'px';cv.style.height=Math.round(lowH*pix)+'px';
 if(fbo){gl.deleteFramebuffer(fbo);gl.deleteTexture(colTex);gl.deleteTexture(depTex)}
 if(postFbo){gl.deleteFramebuffer(postFbo);gl.deleteTexture(postTex)}
 postTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,postTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,lowW,lowH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);texNearest();
 postFbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,postFbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,postTex,0);
 colTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,colTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,lowW,lowH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);texNearest();
 depTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,depTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,lowW,lowH,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);texNearest();
 fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,colTex,0);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depTex,0);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer 3D indisponível');
 gl.bindFramebuffer(gl.FRAMEBUFFER,postFbo);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer de saída indisponível');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
addEventListener('resize',resize);

// ================= câmera ortográfica com encaixe no pixel =================
const cam={x:0,z:0,yaw:.55,pitch:.9,zoom:14};
let VP,camR,camU,camF,halfW,halfH;
const NEAR=1,FAR=500;
function camera(){const cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
 const f=[-Math.sin(cam.yaw)*cp,-sp,-Math.cos(cam.yaw)*cp],r=nrm(crs(f,[0,1,0])),u=crs(r,f);
 halfH=cam.zoom;halfW=cam.zoom*lowW/lowH;const tex=2*halfH/lowH;
 const t=[cam.x,cam.y||0,cam.z];const tr=Math.round(dot(t,r)/tex)*tex,tu=Math.round(dot(t,u)/tex)*tex,tf=dot(t,f);
 const ts=add(add(sc(r,tr),sc(u,tu)),sc(f,tf)),e=sub(ts,sc(f,250));
 const V=new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,e),-dot(u,e),dot(f,e),1]);
 const P=new Float32Array([1/halfW,0,0,0,0,1/halfH,0,0,0,0,-2/(FAR-NEAR),0,0,0,-(FAR+NEAR)/(FAR-NEAR),1]);
 VP=M4.mul(P,V);camR=r;camU=u;camF=f;camE=e}
let camE;

// resolução automática: o visual é sempre pixel 2; só engrossa o pixel quando o quadro passa de ~22 ms e volta quando sobra folga
// qualidade sempre no máximo (pedido do Fabricio): pixel 2, sombra 2048 pelo corpo inteiro, oclusão ligada
const QL={n:0};
// medidor: tempo da página por quadro e, onde o navegador deixa, tempo da placa de vídeo (consulta de tempo da GPU)
const MED={js:0,gpu:-1,q:[],ext:gl.getExtension('EXT_disjoint_timer_query_webgl2')};
function medeTexto(){return`página ${MED.js.toFixed(1)} ms · GPU ${MED.gpu<0?'sem medida':MED.gpu.toFixed(1)+' ms'} · triângulos ${(lastTris*2/1000|0)} mil`}
function render(alpha){const t0=performance.now();let q=null;
 if(MED.ext){for(let i=MED.q.length-1;i>=0;i--){const x=MED.q[i];if(gl.getQueryParameter(x,gl.QUERY_RESULT_AVAILABLE)){if(!gl.getParameter(MED.ext.GPU_DISJOINT_EXT))MED.gpu+=(gl.getQueryParameter(x,gl.QUERY_RESULT)/1e6-Math.max(0,MED.gpu))*.2;gl.deleteQuery(x);MED.q.splice(i,1)}}
  if(MED.q.length<4){q=gl.createQuery();gl.beginQuery(MED.ext.TIME_ELAPSED_EXT,q)}}
 renderQ(alpha);if(q){gl.endQuery(MED.ext.TIME_ELAPSED_EXT);MED.q.push(q)}MED.js+=(performance.now()-t0-MED.js)*.1}
function renderQ(alpha){camera();fill(alpha);
 ordenaGrupos();gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,instS,0,visN*8);
 if(QL.n<4)sombraPassa();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,QL.n<4?smTex:smVazio);gl.activeTexture(gl.TEXTURE0);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,lowW,lowH);gl.clearColor(.1,.1,.1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 gl.useProgram(pGround);gl.uniformMatrix4fv(pGround.u.uVP,false,VP);sombraUsa(pGround);gl.bindVertexArray(gVAO);gl.drawArrays(gl.TRIANGLES,0,6);
 gl.useProgram(pShadow);gl.uniformMatrix4fv(pShadow.u.uVP,false,VP);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.DST_COLOR,gl.ZERO);
 gl.bindVertexArray(shVAO);gl.drawArraysInstanced(gl.TRIANGLES,0,6,aliveVis);gl.disable(gl.BLEND);gl.depthMask(true);
 sangueDesenha();
 gl.enable(gl.CULL_FACE);gl.useProgram(pMan);const U=pMan.u;
 const detalhe=Math.min(1,Math.max(0,(innerHeight*.9/halfH-90)/130));
 bindPrevious(U);
 gl.uniform2f(U.uShutter,trail.scale*lowW,trail.scale*lowH);
 gl.uniform1f(U.uMetal,globalThis.hosteVisual?.metal??1);gl.uniformMatrix4fv(U.uVP,false,VP);sombraUsa(pMan);gl.uniform3fv(U.uL,SOL);
 gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,tabardos);gl.uniform1i(U.uCloth,4);gl.uniform3fv(U.uView,sc(camF,-1));
 gl.uniform3fv(U.uMat,MAT.flat());gl.uniform3fv(U.uPele,PELE.flat());gl.uniform3fv(U.uCab,CABELO.flat());gl.uniform3fv(U.uCam,CAMISA.flat());gl.uniform3fv(U.uCal,CALCA.flat());gl.uniform1i(U.uArm,armadura);gl.uniform3fv(U.uTeam,TEAM.flat());gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,boneTex);gl.uniform1i(U.uB,0);
 gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,sgTex);gl.uniform1i(U.uSg,6);gl.activeTexture(gl.TEXTURE0);gl.uniformMatrix4fv(U.uRest,false,REST_GL);
 const nv=nivelMalha(),useLod=nv===2;
 gl.bindVertexArray(manVAO);if(useLod)gl.drawElementsInstanced(gl.TRIANGLES,IM_LOD,gl.UNSIGNED_SHORT,0,visN);else desenhaGrupos(nv);gl.disable(gl.CULL_FACE);
 lastTris=useLod?visN*IM_LOD/3:[...Array(NGR).keys()].reduce((t,g)=>t+(GR_I[g+1]-GR_I[g])*GR_N[nv][g]/3,0);
 gl.bindFramebuffer(gl.FRAMEBUFFER,postFbo);gl.viewport(0,0,lowW,lowH);gl.disable(gl.DEPTH_TEST);
 gl.useProgram(pPost);const Q=pPost.u;
 const fx=globalThis.hosteVisual;
 gl.uniform1f(Q.uBlur,trail.scale?Math.min(.83,(fx?.blur||0)*1.45):0);
 gl.uniform1f(Q.uZoom,fx?halfH:0);
 if(fx){
  gl.uniform4fv(Q.uGrade,fx.grade);
  gl.uniform4fv(Q.uStyle,fx.style);
  gl.uniform2f(Q.uGrain,fx.size/pix,fx.motion?Math.floor(performance.now()*.024)%4096:0);
  gl.uniform4f(Q.uFilm,fx.grain,fx.edge,fx.fog*(1.-.65*detalhe),fx.sharp);
 }
 gl.uniform1f(Q.uDetalhe,1);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,colTex);gl.uniform1i(Q.uC,0);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,depTex);gl.uniform1i(Q.uD,1);gl.uniform1i(Q.uS,1);gl.uniform1i(Q.uF,flags);
 gl.uniform1i(Q.uKs,Math.max(1,Math.round(2/pix)));gl.uniform1f(Q.uT,.35/(FAR-NEAR));gl.uniform1f(Q.uZ,QL.n<4?FAR-NEAR:0);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_3D,lutTex);gl.uniform1i(Q.uLut,2);
 gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);gl.activeTexture(gl.TEXTURE0);
 // pós feito na resolução baixa (cada texel = um bloco de pix×pix); só amplia na tela
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,postFbo);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);gl.blitFramebuffer(0,0,lowW,lowH,0,0,cv.width,cv.height,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}


// ================= sangue no chão e no ar =================
// gotas voam com gravidade e viram manchas onde caem; poças crescem embaixo de quem está caído (raio pelo volume)
// decalque (7 floats): x y z raio · semente · hora em que caiu · tipo (0 gota/poça, 1+yaw pegada)
const DN=12000,DS=7;
const SG={n:0,P:new Float32Array(4000*6),dec:new Float32Array(DN*DS),nd:0,id:0,pocas:new Map(),last:0,t:0};
function sangueRecebe(L){if(!L)return;for(const e of L){
 if(e[0]==='g'){if(SG.n>=4000)continue;const o=SG.n++*6;SG.P.set([e[1],e[2],e[3],e[4],e[5],e[6]],o)}
 else if(e[0]==='j'){for(let i=0;i<e[4]&&SG.n<4000;i++){const a=Math.random()*6.283,v=e[5]*(.4+Math.random()*.8),o=SG.n++*6;SG.P.set([e[1],e[2],e[3],Math.cos(a)*v,.5+Math.random()*1.2,Math.sin(a)*v],o)}}
 else if(e[0]==='m')sangueChao(e[1],0,e[2],.05+Math.random()*.03,0,e[3]);          // mão ensanguentada apoiada no chão
 else if(e[0]==='r')sangueChao(e[1],0,e[2],e[5],10+((e[3]%6.2832)+6.2832)%6.2832,e[4]);          // borrão do arrasto
 else if(e[0]==='f')sangueChao(e[1],0,e[2],.15,1+((e[3]%6.2832)+6.2832)%6.2832,e[4])          // pegada de sangue
 else if(e[0]==='p'){const v=SG.pocas.get(e[1]);SG.pocas.set(e[1],[e[2],e[3]+.004,e[4],e[5],(e[1]*.618)%1,v?v[5]:SG.t,0])}}}
// k: 0 gota; 1..7.3 pegada (1 + rumo); força da pegada vai no lugar da semente
function sangueChao(x,y,z,r,k,forca){const o=(SG.id++%DN)*DS;SG.dec.set([x,y+.005,z,r,forca!=null?forca:Math.random(),SG.t,k||0],o);SG.nd=Math.min(DN,SG.nd+1)}
function sanguePasso(dt){SG.t+=dt;let j=0;const P=SG.P;for(let i=0;i<SG.n;i++){const o=i*6;P[o+4]-=9.8*dt;P[o]+=P[o+3]*dt;P[o+1]+=P[o+4]*dt;P[o+2]+=P[o+5]*dt;
  if(P[o+1]<=0){const v=Math.hypot(P[o+3],P[o+5]);sangueChao(P[o],0,P[o+2],.035+Math.random()*.04+Math.min(.05,v*.02));continue}if(j!==i)P.copyWithin(j*6,o,o+6);j++}SG.n=j}
const pSgD=prog(`layout(location=0)in vec2 aQ;layout(location=3)in vec4 iA;layout(location=4)in vec3 iS;uniform mat4 uVP;out vec2 vQ;flat out vec3 vS;out vec3 vWd;
void main(){vQ=aQ;vS=iS;vec2 q=aQ*iA.w;if(iS.z>9.5){float c=cos(iS.z-10.),s=sin(iS.z-10.);q=vec2(c*aQ.x+s*aQ.y*.75,-s*aQ.x+c*aQ.y*.75)*iA.w;}else if(iS.z>.5){float c=cos(iS.z-1.),s=sin(iS.z-1.);q=vec2(c*aQ.x*.45+s*aQ.y,-s*aQ.x*.45+c*aQ.y)*iA.w;}
 vWd=vec3(iA.x+q.x,iA.y+.02,iA.z+q.y);gl_Position=uVP*vec4(iA.x+q.x,iA.y,iA.z+q.y,1.);}`,
`in vec2 vQ;flat in vec3 vS;in vec3 vWd;out vec4 o;
uniform highp sampler2DShadow uSM;uniform mat4 uLVP;uniform float uSB;uniform float uShadow;uniform float uT;
float sombra(vec3 w){vec4 l=uLVP*vec4(w,1.);vec3 q=l.xyz*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 0.;
 // sol com borda suave: cinco leituras comparadas e filtradas (0 = luz, 1 = sombra)
 vec2 e=1.3/vec2(textureSize(uSM,0));float z=q.z-uSB;
 return 1.-.2*(texture(uSM,vec3(q.xy,z))+texture(uSM,vec3(q.xy+e*vec2(.9,.4),z))+texture(uSM,vec3(q.xy+e*vec2(-.4,.9),z))+texture(uSM,vec3(q.xy+e*vec2(-.9,-.4),z))+texture(uSM,vec3(q.xy+e*vec2(.4,-.9),z)));}
float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
uniform float uLama;
void main(){float a=atan(vQ.y,vQ.x),r=length(vQ),age=max(0.,uT-vS.y),L=uLama;
 if(vS.z>9.5){ // borrão do arrasto: listras no sentido do arrasto (pano e armadura raspando), falhas, bordas comidas
  vec2 p=vQ;float f=vS.x,n=vn(vWd.xz*9.),n2=vn(vWd.xz*3.+7.);
  float borda=.4+.35*f+.45*(n-.5),ponta=1.-.35*vn(vWd.xz*5.+2.);if(length(vec2(p.x/borda,p.y/ponta))>1.)discard;
  if(n2<.42-.35*f||vn(vWd.xz*16.+5.)<.17-.17*f)discard;}
 else if(vS.z>.5){ // pegada: sola alongada, calcanhar e ponta; some aos poucos conforme o pé limpa
  vec2 p=vQ;float sola=length(vec2(p.x*1.15,(p.y-.15)*.75)),calc=length(vec2(p.x*1.3,(p.y+.55)*1.4));if(min(sola,calc)>.62)discard;
  if(vn(vWd.xz*14.)>vS.x*1.05+.15)discard;}
 else{float t=.72+.16*sin(a*3.+vS.x*40.)+.1*sin(a*7.+vS.x*17.)+L*.12*sin(a*13.+vS.x*29.);if(r>t)discard;}
 // fresco: vermelho vivo e molhado (brilho onde a luz bate); seca em alguns minutos: escurece para marrom
 float seco=smoothstep(20.,240.,age);
 vec3 c=mix(vec3(.34,.025,.025),vec3(.17,.035,.025),seco);if(r<.45&&vS.z<.5)c*=.85;if(vS.z>9.5)c*=.6+.45*vn(vWd.xz*6.)*(.6+.4*vS.x);
 if(seco<.5&&vn(vWd.xz*18.+3.)>.78)c=mix(c,vec3(.42,.04,.035),1.-seco*2.);   // molhado: um vermelho um pouco mais vivo onde a luz bate, sem clarear
 float terra=(.25+.6*L)*(.6+.4*vn(vWd.xz*7.+11.));c=mix(c,vec3(.15,.06,.04),terra);   // a terra bebe e escurece o sangue
 o=vec4(c*(1.-.38*uShadow*sombra(vWd)),1.);}`);
const pSgP=prog(`layout(location=0)in vec3 aP;uniform mat4 uVP;uniform float uPs;void main(){gl_Position=uVP*vec4(aP,1.);gl_PointSize=uPs;}`,
`out vec4 o;void main(){o=vec4(.38,.025,.025,1.);}`);
const sgDecBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sgDecBuf);gl.bufferData(gl.ARRAY_BUFFER,(DN+600)*DS*4,gl.DYNAMIC_DRAW);
const sgDecVAO=vao(()=>{buf(new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ARRAY_BUFFER,sgDecBuf);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.FLOAT,false,DS*4,0);gl.vertexAttribDivisor(3,1);
 gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,3,gl.FLOAT,false,DS*4,16);gl.vertexAttribDivisor(4,1)});
const sgPtBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sgPtBuf);gl.bufferData(gl.ARRAY_BUFFER,4000*24,gl.DYNAMIC_DRAW);
const sgPtVAO=vao(()=>{gl.bindBuffer(gl.ARRAY_BUFFER,sgPtBuf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0)});
const sgTmp=new Float32Array((DN+600)*DS);
function sangueDesenha(){const t=performance.now(),dt=Math.min(.05,(t-(SG.last||t))/1000);SG.last=t;sanguePasso(dt);
 // poças primeiro (gotas e pegadas por cima)
 let n=0;for(const p of SG.pocas.values()){if(n>=600)break;sgTmp.set(p,n*DS);n++}sgTmp.set(SG.dec.subarray(0,SG.nd*DS),n*DS);n+=SG.nd;
 if(n){gl.useProgram(pSgD);gl.uniformMatrix4fv(pSgD.u.uVP,false,VP);gl.uniform1f(pSgD.u.uLama,typeof P!=='undefined'&&P.lama||0);gl.uniform1f(pSgD.u.uT,SG.t);sombraUsa(pSgD);gl.bindBuffer(gl.ARRAY_BUFFER,sgDecBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,sgTmp,0,n*DS);
  gl.bindVertexArray(sgDecVAO);gl.drawArraysInstanced(gl.TRIANGLES,0,6,n)}
 if(SG.n){gl.useProgram(pSgP);gl.uniformMatrix4fv(pSgP.u.uVP,false,VP);gl.uniform1f(pSgP.u.uPs,Math.max(1,Math.min(8,.03/(2*halfH/lowH))));
  gl.bindBuffer(gl.ARRAY_BUFFER,sgPtBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,SG.P,0,SG.n*6);gl.bindVertexArray(sgPtVAO);gl.drawArrays(gl.POINTS,0,SG.n)}}
function sangueLimpa(){SG.n=0;SG.nd=0;SG.id=0;SG.t=0;SG.pocas.clear()}
addEventListener('keydown',e=>{if(e.key.toLowerCase()==='c')armadura^=1});  // C: mostra o corpo sem armadura (só o desenho)
