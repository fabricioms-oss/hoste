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
uniform highp sampler2D uB;uniform mat4 uVP;uniform vec4 uOlho;uniform vec3 uL;uniform vec3 uMat[11];uniform vec3 uTeam[4];uniform int uArm;
uniform vec3 uPele[4];uniform vec3 uCab[6];uniform vec3 uCam[4];uniform vec3 uCal[6];flat out vec3 vC;out vec3 vN;flat out float vM;out vec3 vWp;out vec3 vLocal;flat out int vDesign;
uniform highp sampler2D uOld;
uniform vec2 uShutter;uniform float uPrev;
out vec2 vMotion;out vec3 vR;out vec3 vB;flat out ivec4 vG;flat out vec3 vSj;uniform mat4 uRest[25];
mat4 bone(highp sampler2D uB,int f,int b){int x=b*3;return transpose(mat4(texelFetch(uB,ivec2(x,f),0),texelFetch(uB,ivec2(x+1,f),0),texelFetch(uB,ivec2(x+2,f),0),vec4(0,0,0,1)));}
float hs(uint s,uint k){uint h=s*747796405u+k*2891336453u+12345u;h^=h>>16;h*=2246822519u;h^=h>>13;h*=3266489917u;h^=h>>16;return float(h&65535u)/65535.;}
// forma do corpo por soldado: largura do tronco, barriga, músculo dos membros (só o desenho; a física segue as caixas)
vec3 forma(vec3 p,int b,float gx,float gb,float gm){
 if(b==1||b==2||b==13){p.x*=gx;p.z*=gx;if(b==2&&p.z>0.)p.z*=1.+gb;if(b==1&&p.z>0.)p.z*=1.+gb*.5;}
 else if(b>=4&&b<=11){p.x*=gm;p.z*=gm;}
 return p;}
// Rotação relativa pelo arco curto. Perto de meia volta o produto vetorial
// desaparece, mas a maior coluna de R + I ainda determina o eixo.
vec4 arcoRigido(mat3 a,mat3 b,float t){
 mat3 r=b*transpose(a);
 vec3 v=vec3(r[1].z-r[2].y,r[2].x-r[0].z,r[0].y-r[1].x);
 float w=1.+r[0].x+r[1].y+r[2].z;
 vec4 q;
 if(w>.001)q=normalize(vec4(v,w));
 else{
  int j=r[0].x>r[1].y?0:1;
  if(r[2].z>r[j][j])j=2;
  vec3 eixo=r[j]+transpose(r)[j];
  eixo[j]+=2.-w;
  eixo=normalize(eixo);
  if(dot(eixo,v)<0.)eixo=-eixo;
  q=normalize(vec4(eixo*4.,length(v)));
 }
 return normalize(mix(vec4(0.,0.,0.,1.),q,t));
}
vec3 giraRigido(vec4 q,vec3 p){return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}
mat3 rumo(float c,float s){return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
float apoioArma(mat4 arma,mat4 braco){
 vec3 delta=(braco*vec4(0.,-.29,0.,1.)).xyz-arma[3].xyz;
 float y=dot(delta,arma[1].xyz);
 return length(delta-y*arma[1].xyz)<.085?y:0.;
}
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
 // câmera dentro de um homem: ele não é desenhado, para não aparecer oco por dentro
 if(uOlho.w>0.&&distance(uOlho.xyz,vec3(iA.x,clamp(uOlho.y,0.,1.8),iA.y))<.55)vis=false;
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
   // Uma decisão por osso. Um corte rápido não pode deixar a ponta
   // no instante novo e a guarda no anterior.
   mat3 atual=rumo(c,s),anterior=rumo(co,si);
   vec3 origem=atual*M[3].xyz*alt+vec3(iA.x,0.,iA.y);
   vec3 antes=anterior*oldM[3].xyz*alt+vec3(prev.x,0.,prev.y);
   bool objeto=b==12||b>=19;
   if(distance(origem,antes)<(objeto?1.8:.8)&&dot(oldM[1].xyz,oldM[1].xyz)>.01&&dot(M[1].xyz,M[1].xyz)>.01){
    if(distance(w,old)<.8){vec4 a=uVP*vec4(w,1.),z=uVP*vec4(old,1.);vMotion=(a.xy/max(a.w,.1)-z.xy/max(z.w,.1))*uShutter;}
    if(objeto&&uPrev>0.){
     mat3 a=atual*mat3(M),z=anterior*mat3(oldM);
     vec4 giro=arcoRigido(a,z,uPrev);
     float y=0.,y0=0.;
     if(b!=22&&b!=24){
      y=apoioArma(M,bone(uB,fl,5));
      y0=apoioArma(oldM,bone(uOld,fl,5));
     }
     vec3 centro=mix(origem+a[1]*(alt*y),antes+z[1]*(alt*y0),uPrev);
     w=centro+giraRigido(giro,a*(localPos.xyz-vec3(0.,mix(y,y0,uPrev),0.)))*alt;
     n=giraRigido(giro,n);
    }else{
     w=mix(w,old,uPrev);
     vec3 on=anterior*mat3(oldM)*aN;
     if(dot(n,on)>-.85)n=normalize(mix(n,on,uPrev));
    }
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
 bool lam=(b==12&&aP.y>1.15)||b==19||b==20||(b==21&&aP.y>.85)||(b==23&&aP.y>2.03);
 int gr=(b==4||b==5)?1:(b==6||b==7)?2:(b==8||b==9||b==17)?3:(b==10||b==11||b==18)?4:0;
 int ma=lam?4:(b==12||b>=19)?5:(m==6||m==7)?1:(m<2&&!(ly==2&&ak>=1))?2:0;   // 0 pano 1 pele 2 aço 4 lâmina 5 cabo
 int bz=int(iB.z+.5);
 vG=ivec4(bz>>6,gr,ma,b);vSj=vec3(sv,float((bz>>1)&7)/7.,(b==5||b==7)?float((bz>>4)&3)/3.:0.);
 if(m==6&&pal>0)col=mix(col,vec3(.78,.77,.76),.16*float(pal));                                  // palidez de quem perdeu sangue
 bool aco=m==0&&(b==19||b==20||b==23);   // lâmina de espada e adaga: aço polido
 if(aco)vDesign=b==19?6:b==20?7:8;
 if((ib&1)!=0&&!aco)col*=.72;vC=col;vN=n;vM=((m==0||disco)&&ly!=1)?1.:0.;}`;
const pMan=prog(VS_MAN,
// luz por pixel com normal suave e três faixas: as facetas da malha não aparecem, só as zonas de luz e sombra
`in vec2 vMotion;in vec3 vLocal;flat in int vDesign;uniform sampler2D uCloth;uniform vec3 uView;uniform vec4 uOlho;vec3 olhar(vec3 w){return uOlho.w>0.?normalize(uOlho.xyz-w):uView;}uniform float uMetal;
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
vec3 feridas(vec3 P,int mat,out float terra){vec3 res=vec3(0.);terra=0.;
 for(int i=0;i<6;i++){vec4 t0=texelFetch(uSg,ivec2(i*4,vG.x),0);if(t0.w<.5)break;
  int cod=int(t0.w+.5),gr=(cod>>2)&7;if(gr!=vG.y&&!(gr==0&&vG.y>2))continue;
  vec4 t1=texelFetch(uSg,ivec2(i*4+1,vG.x),0),t2=texelFetch(uSg,ivec2(i*4+2,vG.x),0),t3=texelFetch(uSg,ivec2(i*4+3,vG.x),0);
  vec3 d=P-t0.xyz;float al=max(t1.w*1.6+.03+float(cod>>5)*.005,max(length(t1.xyz),length(t2.xyz))+.1);if(dot(d,d)>al*al)continue;   // longe demais desta ferida
  terra=floor(t2.w);t2.w=fract(t2.w);
  vec3 nf=vec3(sin(t3.w),0.,cos(t3.w));float R=t1.w,sem=t0.x*91.+t0.y*37.+float(i)*7.3;
  float dl=dot(d,nf),frente=smoothstep(-.17,-.07,dl),a=0.;
  // corte: fenda no rumo da lâmina, larga no meio e fina nas pontas; estocada: furo
  float h=float(cod>>5)*.005,u=clamp(dot(d,t3.xyz),-h,h),dist=length(d-t3.xyz*u),n2=n3(P*24.+sem),n1=n3(P*80.+sem);
  if(gr==vG.y&&mat!=2){float w=((cod&3)==1?.0085*(1.-.75*abs(u)/max(h,.001)):.0075)+.004*(n1-.5);res.z=max(res.z,smoothstep(w+.002,w-.002,dist)*frente);}
  // encharcado: o pano puxa o sangue pelas fibras; a pele segura pouco; o aço não segura
  float Re=(mat==0?R:mat==1?R*.3+.006:0.)*(.55+.9*n2)+(n1-.5)*.018;
  // trama: o sangue corre mais longe por alguns fios, na vertical e na horizontal
  if(mat==0&&Re>.01&&dist<Re+.04)Re+=.034*(max(n3(P*vec3(300.,22.,300.)+sem),n3(P*vec3(26.,300.,26.)+sem))-.55);
  if(Re>.002)a=frente*(.2*smoothstep(Re+.008,Re,dist)*float(mat==0)+.34*smoothstep(Re,Re-.008,dist)+.44*smoothstep(Re*.85,Re*.25,dist));   // borda clara de soro, meio encharcado
  // escorrido: fios que descem pela gravidade, cada um com seu comprimento
  for(int k=0;k<2;k++){vec3 r=k==0?t1.xyz:t2.xyz;float L=length(r);if(L<.012)continue;vec3 g=r/L;float t=dot(d,g);if(t<-.02||t>L)continue;
   float nn=abs(dot(nf,g));vec3 e=nn<.8?normalize(cross(nf,g)):normalize(vec3(0,1,0)-g*g.y+vec3(1e-4,0,0));
   float s=dot(d,e)+(n3(vec3(t*11.,sem,1.))-.5)*.035*smoothstep(0.,.12,t),W=(mat==0?.016:.009)+R*(mat==0?.42:.3);
   bool furo=(cod&3)==2;if(furo)W=(mat==0?.011:.006)+R*.07;
   if(abs(s)>W)continue;
   float fio=furo?.95:n3(vec3(s*(mat==0?62.:95.),sem*3.,t*2.5)),Lf=furo?L*(1.-.25*abs(s)/W):L*(.25+.75*n3(vec3(s*38.,sem,9.)));
   float lim=.34+.26*t/L,f=smoothstep(lim,lim+(mat==0?.16:.07),fio)*smoothstep(W,W*.55,abs(s))*smoothstep(Lf,Lf-.02,t);
   a=max(a,f*(mat==0?.72:.9)*(nn<.8?frente:1.));}
  if(a>res.x)res.y=t2.w;res.x=max(res.x,a);}
 // respingos que vieram de fora: gotículas em volta de onde cada gota bateu, densas no meio
 for(int i=24;i<32;i++){vec4 t=texelFetch(uSg,ivec2(i,vG.x),0);if(t.w<.5)break;int gr=int(t.w)-1;if(gr!=vG.y)continue;
  float r=fract(t.w),q=length(P-t.xyz);if(q>r)continue;float k=1.-q/r,a=max(pingos(P,.02,k*1.3),pingos(P+.37,.011,k));
  a=max(a,smoothstep(.0,.25,k*1.5-.75-.5*n3(P*90.)));if(a>res.x){res.x=a*.9;res.y=.55;}}
 return res;}
void main(){vec3 normal=normalize(vN);float l=dot(normal,uL);
 float lv;
 {
   // luz contínua em qualquer distância: sol, céu e um pouco de volta do chão
   float luz=.48+.06*normal.y+.62*max(0.,l);
   if(vM>.5){
    vec3 reflexo=reflect(-olhar(vWp),normal);
    float ceu=smoothstep(-.16,.42,reflexo.y);
    float faixa=pow(max(0.,dot(reflexo,normalize(vec3(-.45,.65,.6)))),12.);
    luz=.38+.28*ceu+.5*max(0.,l)+.35*uMetal*faixa+.13*pow(1.-abs(dot(normal,olhar(vWp))),3.);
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
 if(vDesign>=6){
   // aço polido: reflete o céu, o chão e o sol; a lâmina não é um espelho perfeito, então o reflexo ondula ao longo dela
   float y=vLocal.y,meia=vDesign==6?mix(.0235,.0135,smoothstep(.08,.7,y))*(1.-smoothstep(.7,.86,y)):vDesign==8?.024*(1.-smoothstep(2.12,2.3,y)):.0115*(1.-smoothstep(.05,.35,y));
   vec3 r=normalize(reflect(-olhar(vWp),normal)+.13*vec3(sin(y*11.+.7),sin(y*17.),cos(y*13.)));
   float claro=l>0.?sol:1.;
   vec3 aco=mix(vec3(.2,.18,.16),vec3(.66,.72,.79),smoothstep(-.25,.45,r.y))+vec3(.3,.31,.32)*exp(-r.y*r.y*22.);
   aco=aco*mix(.62,1.,claro)+vec3(1.,.95,.84)*uMetal*sol*(1.1*pow(max(0.,dot(r,uL)),40.)+.22*max(0.,l));
   aco+=.2*smoothstep(.62,.8,abs(vLocal.x)/max(meia,.001))*mix(.5,1.,claro);   // fio amolado, mais claro
   color=min(aco,vec3(1.))/lv;   // o sangue entra por cima, com a luz de sempre
 }
 // ---- sangue ----
 vec3 sg=vec3(0.);float terra=0.;int mat=vG.z;
 if(mat==4){ // lâmina: junta perto da ponta, escorre para o cabo em filetes e falha onde raspou
  if(vSj.y>0.){float b0=vG.w==12?1.15:vG.w==21?.85:vG.w==19?.1:vG.w==23?1.95:.06,b1=vG.w==12?1.6:vG.w==21?1.2:vG.w==19?.95:vG.w==23?2.3:.36,y=clamp((vB.y-b0)/(b1-b0),0.,1.);
   if(vB.y>b0){float n=.6*n3(vec3(vB.x*70.,vB.y*9.,vB.z*70.)+float(vG.x))+.4*n3(vB*vec3(160.,38.,160.));
    float q=vSj.y*(.3+.34*smoothstep(0.,.55,y))-n;sg=vec3(smoothstep(0.,.2,q+.1)*(.45+.45*n3(vB*vec3(90.,14.,90.)+5.)),.75,0.);}}
 }else if(mat!=5){
  if(vG.x>0)sg=feridas(vR,mat,terra);
  float sj=vSj.x*(mat==2?.6:1.);
  if(sj>0.){ // sangue dos outros: gotículas; de quem está deitado na poça, pano encharcado
   float a=max(pingos(vR,.034,sj*.55),pingos(vR+.5,.05,sj*.3));
   a=max(a,smoothstep(.0,.3,sj*1.1-.3-.4*n3(vR*17.)-.35*n3(vR*61.))*.6);if(a>sg.x){sg.x=a;sg.y=.5;}}
  if(vSj.z>0.){float a=smoothstep(-.2,-.25,vB.y)*smoothstep(0.,.2,vSj.z*1.1-n3(vB*70.)*.8)*.85;if(a>sg.x){sg.x=a;sg.y=.7;}}
 }
 if(sg.x>.01||sg.z>0.){float e=sg.x;
  float pega=clamp(terra/8.,0.,1.)*(1.-.55*sg.y);   // terra gruda, mais no que já secou
  vec3 seco=mix(vec3(.135,.047,.03),vec3(.095,.05,.032),n3(vR*45.)),vivo=vec3(.33,.018,.016),fundo=mix(seco*.8,vivo*.62,sg.y);
  // fino tinge o material e deixa ver o que há embaixo; grosso cobre e fica quase preto
  vec3 tinta=color*mix(vec3(.62,.3,.24),vec3(.8,.13,.11),sg.y),cheio=mix(mix(seco,vivo,sg.y),fundo,smoothstep(.55,.95,e));
  color=mix(color,mix(tinta,cheio,smoothstep(.2,.62,e)),smoothstep(0.,.22,e));
  color=mix(color,mix(vec3(.2,.145,.09),vec3(.13,.09,.055),n3(vR*30.)),smoothstep(.62-.6*pega,.9-.5*pega,.6*n3(vR*38.)+.4*n3(vR*130.))*pega*.85*smoothstep(0.,.2,e));
  color=mix(color,vec3(.16,.008,.01)*mix(vec3(.75,1.6,1.6),vec3(1.),sg.y),sg.z);e=max(e,sg.z);
  // molhado reflete o sol num ponto pequeno; o pano espalha e quase não brilha
  vec3 ns=normalize(normal+.22*(vec3(n3(vR*120.),n3(vR*120.+9.),n3(vR*120.+23.))-.5));
  float esp=pow(max(0.,dot(ns,normalize(uL+olhar(vWp)))),70.)*sg.y*smoothstep(.35,.7,e)*(mat==0?.12:.5)*sol;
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
// sangue no chão: a textura guarda espessura (÷12 mm), quanto a terra bebeu e quão fresco está. O pixel compara a espessura
// com o relevo miúdo dos torrões: fino fica nas frestas, grosso cobre tudo e reflete o sol.
uniform sampler2D uMapa;uniform float uMapaS;uniform vec3 uL;uniform vec3 uView;uniform vec4 uOlho;vec3 olhar(vec3 w){return uOlho.w>0.?normalize(uOlho.xyz-w):uView;}
vec3 sangueChaoCor(vec3 c,vec2 p,out float esp){esp=0.;vec3 terraCor=c;vec2 u=p/(2.*uMapaS)+.5;if(uMapaS<=0.||u.x<0.||u.y<0.||u.x>1.||u.y>1.)return c;
 vec4 b0=texture(uMapa,u);if(b0.r+b0.g<.0008)return c;   // terra limpa: sem mais contas
 vec4 b=texture(uMapa,u+(vec2(vn(p*31.),vn(p*31.+40.))-.5)*.018/uMapaS);if(b.r+b.g<.002)return c;
 float gr=.5*vn(p*13.)+.32*vn(p*41.+7.)+.18*vn(p*110.),h=b.r*12.,f=clamp(b.b,0.,1.);
 float bebeu=smoothstep(.12,.62,b.g*1.25+(.5-gr)*.42*smoothstep(0.,.12,b.g));
 vec3 seco=vec3(.105,.05,.033),vivo=vec3(.27,.018,.015),preto=vec3(.105,.008,.009);
 c=mix(c,mix(c*vec3(.5,.26,.2),mix(seco,vivo*.72,f),.55),bebeu*.9);
 float e=h-gr*1.5+.35,cob=smoothstep(0.,.35,e)*smoothstep(.02,.15,h);
 vec3 liq=mix(vivo,preto,smoothstep(.2,2.4,e));liq=mix(seco*mix(1.,.65,smoothstep(.5,2.,e)),liq,f);
 c=mix(c,liq,cob);
 // secando: racha, perde a cor e a terra solta volta a cobrir
 float po=(1.-f)*smoothstep(.45,.8,.55*vn(p*23.+3.)+.45*vn(p*75.));c=mix(c,terraCor*.82,po*.55*max(cob,bebeu));
 float raso=1.-smoothstep(.4,1.8,e);vec3 nn=normalize(vec3((vn(p*38.)-.5)*(.1+.7*raso),1.,(vn(p*38.+17.)-.5)*(.1+.7*raso)));
 esp=cob*f*(.4*pow(max(0.,dot(nn,normalize(uL+olhar(vec3(p.x,0.,p.y))))),90.)+.03*smoothstep(.3,1.5,e)*(.4+vn(p*5.)));
 return c;}
// ao longe o grão fica menor que um pixel e cintilaria: vira a sua média
float vf(vec2 q,float k,float px){return mix(vn(q*k),.5,smoothstep(.35,1.,px*k));}
void main(){vec2 q=vW,lx=fwidth(vW)*uOlho.w;float px=max(lx.x,lx.y),n=vf(q,.07,px)*.5+vf(q,.5,px)*.25+vf(q,2.3,px)*.15+vf(q,9.,px)*.1;   // terreno contínuo: manchas grandes, torrões e grão fino, sem blocos
 float mud=max(smoothstep(.5,.65,vn(q*.04+7.)),(1.-smoothstep(4.,22.,abs(vW.y)))*.85);
 vec3 g=mix(vec3(.27,.37,.16),vec3(.36,.45,.2),n),md=mix(vec3(.27,.21,.13),vec3(.39,.3,.19),n);vec3 cor=mix(g,md,smoothstep(.42,.58,mud+n*.3-.15));float sol=1.-uShadow*sombra(vec3(vW.x,.02,vW.y)),esp=0.;cor=sangueChaoCor(cor,vW,esp);
 o=vec4(cor*(.5+.5*sol)+vec3(1.,.93,.88)*esp*sol,1.);}`);
const pShadow=prog(`layout(location=0)in vec2 aQ;layout(location=3)in vec4 iA;layout(location=4)in vec4 iB;uniform mat4 uVP;uniform highp sampler2D uOld;uniform float uPrev;out vec2 vQ;void main(){vQ=aQ;vec2 c=iA.xy;if(uPrev>0.){vec4 v=texelFetch(uOld,ivec2(textureSize(uOld,0).x-1,int(iB.x)),0);if(v.w>0.)c=mix(c,v.xy,uPrev);}gl_Position=uVP*vec4(c.x+aQ.x*.3,.01,c.y+aQ.y*.3,1.);}`,
`in vec2 vQ;out vec4 o;void main(){if(dot(vQ,vQ)>1.)discard;o=vec4(vec3(.82),1.);}`);
const pPost=prog(`const vec2 V[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));void main(){gl_Position=vec4(V[gl_VertexID],0,1);}`,
`uniform sampler2D uC;uniform highp sampler2D uD;uniform int uS;uniform int uF;uniform float uT;uniform float uZ;uniform highp sampler3D uLut;uniform int uKs;uniform float uDetalhe;out vec4 o;
uniform float uBlur;
uniform vec4 uProf; // perto, longe, 1 = perspectiva, distância do alvo
uniform vec4 uCeu; // altura do raio no centro da tela e quanto muda até a borda de cima
float metros(float d){return uProf.z>0.?uProf.x*uProf.y/(uProf.y-d*(uProf.y-uProf.x)):uProf.x+d*(uProf.y-uProf.x);}
float fundura(ivec2 q){return metros(texelFetch(uD,q,0).r);}
// Num plano inclinado em perspectiva, 1/distância cresce por igual de pixel em pixel: a distância de um lado sai da do lado oposto.
vec2 plano(float d,vec2 oposto){vec2 k=2./d-1./oposto;return mix(vec2(uProf.y),1./max(k,1e-6),step(1e-6,k));}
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
   float z=fundura(q);
   vec3 sum=vec3(0.);float weight=0.;
   for(int i=-2;i<=2;i++){
    if(i==0)continue;
    ivec2 at=clamp(q+ivec2(round(delta*float(i)*.25)),ivec2(0),sz-1);
    vec4 tap=texelFetch(uC,at,0);
    if(tap.a<.9&&abs(fundura(at)-z)<uT){
     sum+=tap.rgb;weight+=1.;
    }
   }
   c=mix(c,sum/max(weight,1.),min(1.,weight)*uBlur*smoothstep(1.,4.,length(delta)));
  }
 }
 float bruta=texelFetch(uD,q,0).r,longe=metros(bruta);
 if((uF&1)!=0){float d=longe;ivec2 m=sz-1;
  vec2 x=vec2(fundura(min(q+ivec2(1,0),m)),fundura(max(q-ivec2(1,0),0))),y=vec2(fundura(min(q+ivec2(0,1),m)),fundura(max(q-ivec2(0,1),0)));
  // Em perspectiva o chão distante muda muitos metros de um pixel para o outro: só conta o que passa da inclinação do plano.
  vec2 bx=vec2(d),by=bx;if(uProf.z>0.){bx=max(bx,plano(d,x.yx));by=max(by,plano(d,y.yx));}
  float dm=max(max(x.x-bx.x,x.y-bx.y),max(y.x-by.x,y.y-by.y))-uProf.z*d*d*3e-7/uProf.x;   // menos o grão da profundidade
  if(dm>uT)c*=.5;
  // escurecimento entre corpos (oclusão pela profundidade): vizinhos mais perto da câmera, entre 8 cm e 1,5 m, tapam a luz ambiente
  float oc=0.;const ivec2 K[8]=ivec2[8](ivec2(3,0),ivec2(-3,0),ivec2(0,3),ivec2(0,-3),ivec2(5,5),ivec2(-5,-5),ivec2(-5,5),ivec2(5,-5));   // aos pares opostos
  for(int i=0;i<8;i+=2){vec2 v=vec2(fundura(clamp(q+K[i]*uKs,ivec2(0),m)),fundura(clamp(q+K[i+1]*uKs,ivec2(0),m))),e=((uProf.z>0.?min(vec2(d),plano(d,v.yx)):vec2(d))-v)*uZ;oc+=(e.x>.08&&e.x<1.5?1.:0.)+(e.y>.08&&e.y<1.5?1.:0.);}
  if(bruta<.9999)c*=1.-.32*smoothstep(2.,7.,oc);}
 // céu encoberto e o ar entre a câmera e o que está muito longe: só pesa de centenas de metros em diante
 if(uProf.z>0.){float alto=uCeu.x+uCeu.y*((float(q.y)+.5)/float(sz.y)*2.-1.);vec3 ar=vec3(.55,.57,.56);
  c=bruta>=1.?mix(ar,vec3(.36,.42,.48),smoothstep(0.,.5,alto)):mix(c,ar,1.-exp(-pow(longe/1500.,2.)));}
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
  float z=(longe-uProf.w)/max(3.,uZoom);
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
const instS=new Float32Array(MAXI*8),GR_I=new Int32Array(NGR+1),grTmp=new Uint8Array(MAXI),orTmp=new Int32Array(MAXI),prTmp=new Float32Array(MAXI);
function grupoDe(o){const ib=Math.round(inst[o+7]),ak=(ib>>2)&3,A=armadura!==0&&ak!==3;if(!A)return 0;if(ib&2)return 1;
 const sd=(Math.round(inst[o+3])>>1)>>>0;return 2+(ak>=2?3:Math.floor(hsJ(sd,21)*2.99))}
function ordenaGrupos(){const c=new Int32Array(NGR+1);for(let i=0;i<visN;i++){const g=grupoDe(i*8);grTmp[i]=g;c[g+1]++}
 for(let g=0;g<NGR;g++)c[g+1]+=c[g];GR_I.set(c);const p=c.slice(0,NGR);
 // de pé antes dos caídos e, em cada parte, do mais perto da câmera para o mais longe: o que fica escondido não chega a ser pintado
 for(let i=0;i<visN;i++){orTmp[i]=i;prTmp[i]=inst[i*8]*camF[0]+inst[i*8+1]*camF[2]}
 const perto=(a,b)=>prTmp[a]-prTmp[b];orTmp.subarray(0,aliveVis).sort(perto);orTmp.subarray(aliveVis,visN).sort(perto);
 for(let j=0;j<visN;j++){const i=orTmp[j],g=grTmp[i];instS.set(inst.subarray(i*8,i*8+8),(p[g]++)*8)}}
function desenhaGrupos(lv){lv=lv|0;for(let g=0;g<NGR;g++){const n=GR_I[g+1]-GR_I[g];if(!n)continue;const o=GR_I[g]*32;
  gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);gl.vertexAttribPointer(3,4,gl.FLOAT,false,32,o);gl.vertexAttribPointer(4,4,gl.FLOAT,false,32,o+16);
  gl.drawElementsInstanced(gl.TRIANGLES,GR_N[lv][g],gl.UNSIGNED_SHORT,GR_OFF[lv][g]*2,n)}
 gl.vertexAttribPointer(3,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(4,4,gl.FLOAT,false,32,16)}
const manVAO=vao(()=>{buf(VMF);const F=56;for(const[l,n,o]of[[0,3,0],[1,3,12],[2,2,24],[5,3,32],[6,3,44]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,F,o)}
 buf(IMG,gl.ELEMENT_ARRAY_BUFFER);instAttr()});
let armadura=1;
const shVAO=vao(()=>{buf(new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);instAttr()});
// chão até o horizonte, em 3×3 placas: a do meio pequena, para a profundidade das marcas de sangue não perder precisão
const gVAO=vao(()=>{const L=[-5000,-300,300,5000],G=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++){const a=L[i],b=L[i+1],c=L[j],d=L[j+1];G.push(a,c,b,d,b,c,a,c,a,d,b,d)}buf(new Float32Array(G));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)});
// Mantém só o retrato anterior. A ordem dos visíveis muda com a câmera.
const trail={tex:gl.createTexture(),rows:0,ids:new Map(),last:null,scale:0,weight:0,end:0,span:0};
// Um intervalo de atraso para animar os quadros entre retratos da física.
// O relógio é real, inclusive em câmera lenta. Nunca extrapola posições.
function motionFrame(frame,paused,now){
 const t=trail,amount=globalThis.hosteVisual?.blur||0;
 t.scale=t.weight=t.end=0;
 if(paused||graficoLeve){t.last=null;return}
 const prev=t.last,dt=prev?frame.tempo-prev.tempo:0;
 const fimAntes=t.ate||0;t.ate=0;
 t.last=frame;
 if(dt<=0||dt>.25||!frame.visN)return;
 // o trecho dura o que a simulação leva de verdade para andar isso (frame.ritmo: ms de relógio por segundo de batalha):
 // com milhares de contas por homem ela pode andar devagar, mas o desenho segue liso entre um retrato e o outro
 const span=Math.min(300,Math.max(1000/30,dt*(frame.ritmo||1000)*(frame.atras?.85:1)));
 if(span>(t.cadence||0)*1300){
  t.span=span;t.end=t.ate=(now-fimAntes<34&&now>=fimAntes?fimAntes:now)+span;   // emenda no fim do trecho anterior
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
 t.scale=halfH>32?0:.5*Math.min(1,amount*.055/dt);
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
// Em perspectiva o mapa de sombra cobre quem está na tela, e só: fora daí não há quem faça sombra. O tamanho muda em degraus,
// senão a borda das sombras treme quando alguém dá um passo.
let smX=0,smY=0;
function luzHomens(){const f=sc(SOL,-1),r=nrm(crs(f,[0,1,0])),u=crs(r,f),H=2.2*u[1];
 let a=1e9,b=-1e9,c=1e9,d=-1e9,g=1e9,h=-1e9;
 for(let i=0;i<visN;i++){const x=instS[i*8],z=instS[i*8+1],p=x*r[0]+z*r[2],q=x*u[0]+z*u[2],v=x*f[0]+z*f[2];
  if(p<a)a=p;if(p>b)b=p;if(q<c)c=q;if(q>d)d=q;if(v<g)g=v;if(v>h)h=v}
 if(!visN)a=b=c=d=g=h=0;d+=H;
 const degrau=(v,x)=>x<=v&&x>v*.72?v:x*1.12;smX=degrau(smX,(b-a)/2+1.8);smY=degrau(smY,(d-c)/2+1.8);
 const tx=2*smX/SMS,ty=2*smY/SMS,cx=Math.round((a+b)/2/tx)*tx,cy=Math.round((c+d)/2/ty)*ty,F=Math.max(80,(h-g)/2+8),m=(g+h)/2;
 LVP=new Float32Array([r[0]/smX,u[0]/smY,f[0]/F,0,r[1]/smX,u[1]/smY,f[1]/F,0,r[2]/smX,u[2]/smY,f[2]/F,0,-cx/smX,-cy/smY,-m/F,1])}
function luzCam(){if(camD)return luzHomens();
 const sp=Math.max(.3,Math.sin(cam.pitch)),R=Math.max(halfW,halfH/sp)+3,f=sc(SOL,-1),r=nrm(crs(f,[0,1,0])),u=crs(r,f);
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

function olhoUsa(U){gl.uniform3fv(U.uView,sc(camF,-1));gl.uniform4f(U.uOlho,camE[0],camE[1],camE[2],camD?1:0)}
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

// ================= câmera =================
// cam.fov (abertura vertical, em radianos) > 0: perspectiva, quem está longe aparece menor. 0: ortográfica com encaixe no pixel,
// para as telas de inspeção e a vista de exércitos, que medem pela tela. cam.zoom é a meia altura vista no alvo, nas duas.
const cam={x:0,z:0,yaw:.55,pitch:.9,zoom:14,fov:0};
let VP,camR,camU,camF,halfW,halfH,camD=0,camN=1,camL=500;   // camD: distância do olho ao alvo (0 = ortográfica)
const NEAR=1,FAR=500;
function camera(){const cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
 const f=[-Math.sin(cam.yaw)*cp,-sp,-Math.cos(cam.yaw)*cp],r=nrm(crs(f,[0,1,0])),u=crs(r,f);
 halfH=cam.zoom;halfW=cam.zoom*lowW/lowH;const tex=2*halfH/lowH;
 if(cam.fov>0){
  camD=halfH/Math.tan(cam.fov/2);camN=Math.max(.3,camD*.03);camL=8000;
  const e=sub([cam.x,cam.y||0,cam.z],sc(f,camD)),k=camL-camN;
  VP=M4.mul(new Float32Array([camD/halfW,0,0,0,0,camD/halfH,0,0,0,0,-(camL+camN)/k,-1,0,0,-2*camL*camN/k,0]),
   new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,e),-dot(u,e),dot(f,e),1]));
  camR=r;camU=u;camF=f;camE=e;return}
 camD=0;camN=NEAR;camL=FAR;
 const t=[cam.x,cam.y||0,cam.z];const tr=Math.round(dot(t,r)/tex)*tex,tu=Math.round(dot(t,u)/tex)*tex,tf=dot(t,f);
 const ts=add(add(sc(r,tr),sc(u,tu)),sc(f,tf)),e=sub(ts,sc(f,250));
 const V=new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,e),-dot(u,e),dot(f,e),1]);
 const P=new Float32Array([1/halfW,0,0,0,0,1/halfH,0,0,0,0,-2/(FAR-NEAR),0,0,0,-(FAR+NEAR)/(FAR-NEAR),1]);
 VP=M4.mul(P,V);camR=r;camU=u;camF=f;camE=e}
let camE;
// ponto do mundo → [x, y, pixels por metro ali] na imagem; pixels = 0 atrás da câmera
function proj(p){const v=VP,w=v[3]*p[0]+v[7]*p[1]+v[11]*p[2]+v[15];if(w<=(camD?camN:0))return[-1e5,-1e5,0];
 const x=v[0]*p[0]+v[4]*p[1]+v[8]*p[2]+v[12],y=v[1]*p[0]+v[5]*p[1]+v[9]*p[2]+v[13];
 return[(x/w*.5+.5)*cv.width,(.5-y/w*.5)*cv.height,cv.height/(2*halfH)*(camD?camD/w:1)]}
// ponto do chão debaixo de (x, y) da janela. Acima do horizonte, ou longe demais, devolve null
function chaoEm(x,y){const b=cv.getBoundingClientRect(),h=((x-b.left)/b.width*2-1)*halfW,v=(1-(y-b.top)/b.height*2)*halfH;
 const s=add(sc(camR,h),sc(camU,v)),o=camD?camE:add(camE,s),d=camD?add(sc(camF,camD),s):camF;
 if(d[1]>=-1e-4)return null;const t=-o[1]/d[1];if(camD&&t>12)return null;return[o[0]+d[0]*t,o[2]+d[2]*t]}
// o que se arrasta fica debaixo do cursor
function arrastaChao(x0,y0,x,y){const a=chaoEm(x0,y0),b=chaoEm(x,y);if(!a||!b)return false;cam.x+=a[0]-b[0];cam.z+=a[1]-b[1];camera();return true}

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
 mapaPasso();
 ordenaGrupos();gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,instS,0,visN*8);
 if(QL.n<4)sombraPassa();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,QL.n<4?smTex:smVazio);gl.activeTexture(gl.TEXTURE0);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,lowW,lowH);gl.clearColor(.1,.1,.1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 gl.enable(gl.CULL_FACE);gl.useProgram(pMan);const U=pMan.u;
 const detalhe=Math.min(1,Math.max(0,(innerHeight*.9/halfH-90)/130));
 bindPrevious(U);
 gl.uniform2f(U.uShutter,trail.scale*lowW,trail.scale*lowH);
 gl.uniform1f(U.uMetal,globalThis.hosteVisual?.metal??1);gl.uniformMatrix4fv(U.uVP,false,VP);sombraUsa(pMan);gl.uniform3fv(U.uL,SOL);
 gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,tabardos);gl.uniform1i(U.uCloth,4);olhoUsa(U);
 gl.uniform3fv(U.uMat,MAT.flat());gl.uniform3fv(U.uPele,PELE.flat());gl.uniform3fv(U.uCab,CABELO.flat());gl.uniform3fv(U.uCam,CAMISA.flat());gl.uniform3fv(U.uCal,CALCA.flat());gl.uniform1i(U.uArm,armadura);gl.uniform3fv(U.uTeam,TEAM.flat());gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,boneTex);gl.uniform1i(U.uB,0);
 gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,sgTex);gl.uniform1i(U.uSg,6);gl.activeTexture(gl.TEXTURE0);gl.uniformMatrix4fv(U.uRest,false,REST_GL);
 const nv=nivelMalha(),useLod=nv===2;
 gl.bindVertexArray(manVAO);if(useLod)gl.drawElementsInstanced(gl.TRIANGLES,IM_LOD,gl.UNSIGNED_SHORT,0,visN);else desenhaGrupos(nv);gl.disable(gl.CULL_FACE);
 // o chão vem depois dos homens: só é pintado onde aparece
 gl.useProgram(pGround);gl.uniformMatrix4fv(pGround.u.uVP,false,VP);sombraUsa(pGround);gl.uniform3fv(pGround.u.uL,SOL);olhoUsa(pGround.u);gl.uniform1f(pGround.u.uMapaS,MP.usado?MP.S:0);gl.uniform1i(pGround.u.uMapa,1);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,MP.usado?MP.tex[MP.i]:null);gl.activeTexture(gl.TEXTURE0);gl.bindVertexArray(gVAO);gl.drawArrays(gl.TRIANGLES,0,54);
 gl.useProgram(pShadow);bindPrevious(pShadow.u);gl.uniformMatrix4fv(pShadow.u.uVP,false,VP);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.DST_COLOR,gl.ZERO);
 gl.bindVertexArray(shVAO);gl.drawArraysInstanced(gl.TRIANGLES,0,6,aliveVis);gl.disable(gl.BLEND);gl.depthMask(true);
 sangueDesenha();
 gotasDesenha();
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
 gl.uniform1i(Q.uKs,Math.max(1,Math.round(2/pix)));gl.uniform1f(Q.uT,.35);gl.uniform1f(Q.uZ,QL.n<4?1:0);gl.uniform4f(Q.uProf,camN,camL,camD?1:0,camD||250);gl.uniform4f(Q.uCeu,camF[1],camD?camU[1]*halfH/camD:0,0,0);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_3D,lutTex);gl.uniform1i(Q.uLut,2);
 gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);gl.activeTexture(gl.TEXTURE0);
 // pós feito na resolução baixa (cada texel = um bloco de pix×pix); só amplia na tela
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,postFbo);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);gl.blitFramebuffer(0,0,lowW,lowH,0,0,cv.width,cv.height,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}


// ================= sangue no chão e no ar =================
// Gotas: a simulação (caixa.js, passoGotas) diz onde estão, onde caem e com que forma.
// Marca de cada gota e pegada = decalque (8 floats): x z raio · semente · hora · tipo (1+rumo pegada, 20+rumo gota) · alongamento · 0
// Volume (poças, arrasto e o que cada gota deixa) = mapa do chão, que soma, escoa, é bebido pela terra e seca.
// Reciclagem: cada palmo de chão (8 cm) guarda poucas marcas. Cheio, a nova ocupa o lugar da mais velha dali, que já virou volume no mapa.
const DN=12000,DS=8,CEL=.08,PORCEL=5;
const SG={nd:0,id:0,muda:new Set(),cel:new Map(),dec:new Float32Array(DN*DS),t:0,gotas:null,chegou:0,parado:false};
function sangueRecebe(L,tempo,gotas,parado){if(tempo!=null)SG.t=tempo;SG.gotas=gotas||null;SG.chegou=performance.now();SG.parado=!!parado;if(!L)return;for(const e of L){
 if(e[0]==='c'){const r=e[3];sangueChao(e[1],e[2],r,20+volta(e[5]),e[4],Math.random());mapaDeposita(e[1],e[2],Math.max(.024,r*1.6),e[6],0)}
 else if(e[0]==='v')mapaDeposita(e[1],e[2],e[4],e[3],.05);                                      // caído sangrando
 else if(e[0]==='r')mapaDeposita(e[1],e[2],e[5]*1.15,(e[6]||0)*.6,.1+.42*e[4],e[3]);            // corpo arrastado
 else if(e[0]==='m')mapaDeposita(e[1],e[2],.05,1e-5,.3*(e[3]??1));                              // mão ensanguentada apoiada no chão
 else if(e[0]==='f')sangueChao(e[1],e[2],.15,1+volta(e[3]),1,e[4])}}                            // pegada: força no lugar da semente
const volta=a=>((a%6.2832)+6.2832)%6.2832;
function sangueChao(x,z,r,k,el,sem){const c=Math.floor(x/CEL)*8192+Math.floor(z/CEL);let L=SG.cel.get(c),i;if(!L)SG.cel.set(c,L=[]);
 if(L.length>=PORCEL)i=L.shift();
 else{i=SG.id++%DN;if(SG.id>DN){const o=i*DS,D=SG.dec,v=Math.floor(D[o]/CEL)*8192+Math.floor(D[o+1]/CEL),V=SG.cel.get(v);   // reserva cheia: a mais velha do campo sai e deixa a terra tingida
   if(V){const j=V.indexOf(i);if(j>=0)V.splice(j,1);if(!V.length&&V!==L)SG.cel.delete(v)}mapaDeposita(D[o],D[o+1],Math.max(.022,D[o+2]),0,.22)}}
 L.push(i);SG.dec.set([x,z,r,sem,SG.t,k,el,0],i*DS);SG.muda.add(i);SG.nd=Math.min(DN,Math.max(SG.nd,i+1))}
// ---- mapa do chão ----
// RGBA: espessura ÷ 12 mm · bebido pela terra · fresco · relevo do terreno ÷ 12 mm. Só a área onde caiu sangue é recalculada.
const MP={N:2048,S:15,i:0,tex:null,fb:null,usado:false,fila:[],cx:null,t:0,f16:!!gl.getExtension('EXT_color_buffer_float')};
const TELA=`const vec2 V[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));void main(){gl_Position=vec4(V[gl_VertexID],0,1);}`;
const pMpIni=prog(TELA,`uniform float uTex;out vec4 o;
float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=gl_FragCoord.xy*uTex;o=vec4(0.,0.,0.,(5.*vn(p*2.1)+3.*vn(p*6.7+9.)+1.2*vn(p*19.))/12.);}`);
// escoa para o vizinho mais baixo (o que passa da película que a terra segura), a terra bebe, o resto seca
const pMpPasso=prog(TELA,`uniform sampler2D uM;uniform float uDt;uniform float uLama;out vec4 o;
void main(){ivec2 q=ivec2(gl_FragCoord.xy),m=textureSize(uM,0)-1;vec4 c=texelFetch(uM,q,0);float d=0.;
 const ivec2 K[4]=ivec2[4](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));const float segura=.05;float fr=c.b*c.r,pe=c.r;
 for(int i=0;i<4;i++){vec4 n=texelFetch(uM,clamp(q+K[i],ivec2(0),m),0);float dif=(c.r+c.a)-(n.r+n.a);
  if(dif>0.)d-=min(dif*.2,max(0.,c.r-segura)*.22);else{float e=min(-dif*.2,max(0.,n.r-segura)*.22);d+=e;fr+=e*min(n.b,1.);pe+=e;}}
 float h=max(0.,c.r+d),f=pe>1e-5?clamp(fr/pe,0.,1.):min(c.b,1.);
 float bebe=min(h,uDt*(.0008-.0005*uLama+.004*h));h-=bebe;
 f*=exp(-uDt/mix(35.,200.,smoothstep(.03,.25,h)));
 o=vec4(h,min(1.,c.g+bebe*9.),f,c.a);}`);
const pMpPoe=prog(`layout(location=0)in vec2 aQ;layout(location=3)in vec4 iA;layout(location=4)in vec3 iS;uniform float uS;out vec2 vQ;flat out vec2 vV;
void main(){vQ=aQ;vV=vec2(iA.w,iS.x);float c=cos(iS.y),s=sin(iS.y),y=iS.y!=0.?1.5:1.;vec2 q=vec2(c*aQ.x+s*aQ.y*y,-s*aQ.x+c*aQ.y*y)*iA.z;gl_Position=vec4((iA.xy+q)/uS,0.,1.);}`,
`in vec2 vQ;flat in vec2 vV;out vec4 o;void main(){float r=dot(vQ,vQ);if(r>1.)discard;float k=exp(-2.5*r)*(1.-r*r);o=vec4(vV.x*k,vV.y*k,k*2.,0.);}`);
const mpBuf=gl.createBuffer(),mpMax=2000,mpTmp=new Float32Array(mpMax*7);gl.bindBuffer(gl.ARRAY_BUFFER,mpBuf);gl.bufferData(gl.ARRAY_BUFFER,mpTmp.byteLength,gl.DYNAMIC_DRAW);
const QUADRO=new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]);
const mpVAO=vao(()=>{buf(QUADRO);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,mpBuf);
 gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.FLOAT,false,28,0);gl.vertexAttribDivisor(3,1);gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,3,gl.FLOAT,false,28,12);gl.vertexAttribDivisor(4,1)});
function mapaCria(){const N=MP.N;
 // o lado do mapa acompanha a largura da frente: ~1,5 cm por ponto na batalha padrão
 const c=typeof P!=='undefined'&&P?Math.max(P.col0||22,P.col1||22)*(P.espaco||.75):16;MP.S=Math.max(15,Math.min(50,c*.5+7));
 if(!MP.tex){MP.tex=[0,1].map(()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,MP.f16?gl.RGBA16F:gl.RGBA8,N,N,0,gl.RGBA,MP.f16?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
   for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);return t});
  MP.fb=MP.tex.map(t=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return f})}
 gl.viewport(0,0,N,N);gl.disable(gl.DEPTH_TEST);gl.useProgram(pMpIni);gl.uniform1f(pMpIni.u.uTex,2*MP.S/N);gl.bindVertexArray(null);
 for(const f of MP.fb){gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.drawArrays(gl.TRIANGLES,0,3)}
 MP.usado=true;MP.i=0;MP.cx=null;MP.t=SG.t}
// litros viram espessura: o miolo da mancha tem litros ÷ (área efetiva)
function mapaDeposita(x,z,r,litros,bebe,rumo){if(MP.fila.length<mpMax*7)MP.fila.push(x,z,r,litros/(Math.PI*r*r*.33)/12,Math.min(.6,bebe+litros/(r*r)*.9),rumo||0,0)}
function mapaPasso(){if(!MP.fila.length&&!MP.cx)return;if(!MP.usado)mapaCria();const N=MP.N,S=MP.S,px=v=>Math.floor((v/(2*S)+.5)*N);
 gl.viewport(0,0,N,N);gl.disable(gl.DEPTH_TEST);
 if(MP.fila.length){const n=Math.min(mpMax,MP.fila.length/7),F=MP.fila;let c=MP.cx||[1e9,1e9,-1e9,-1e9];
  for(let i=0;i<n;i++){const o=i*7,x=F[o],z=F[o+1],r=F[o+2];mpTmp.set([x,z,r,F[o+3],F[o+4],F[o+5],0],o);
   if(Math.abs(x)<S&&Math.abs(z)<S)c=[Math.min(c[0],x-.6),Math.min(c[1],z-.6),Math.max(c[2],x+.6),Math.max(c[3],z+.6)]}
  if(c[0]<1e8)MP.cx=c;MP.fila.length=0;gl.bindFramebuffer(gl.FRAMEBUFFER,MP.fb[MP.i]);gl.useProgram(pMpPoe);gl.uniform1f(pMpPoe.u.uS,S);
  gl.bindBuffer(gl.ARRAY_BUFFER,mpBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,mpTmp,0,n*7);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.bindVertexArray(mpVAO);gl.drawArraysInstanced(gl.TRIANGLES,0,6,n);gl.disable(gl.BLEND)}
 if(SG.t<MP.t)MP.t=SG.t;   // batalha recomeçou
 if(MP.cx&&SG.t-MP.t>=.125){const dt=Math.min(.5,SG.t-MP.t);MP.t=SG.t;const c=MP.cx,x0=Math.max(0,px(c[0])),y0=Math.max(0,px(c[1])),x1=Math.min(N,px(c[2])+1),y1=Math.min(N,px(c[3])+1);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,MP.tex[MP.i]);MP.i^=1;gl.bindFramebuffer(gl.FRAMEBUFFER,MP.fb[MP.i]);gl.enable(gl.SCISSOR_TEST);gl.scissor(x0,y0,x1-x0,y1-y0);
  gl.useProgram(pMpPasso);gl.uniform1i(pMpPasso.u.uM,0);gl.uniform1f(pMpPasso.u.uDt,dt);gl.uniform1f(pMpPasso.u.uLama,typeof P!=='undefined'&&P&&P.lama||0);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.SCISSOR_TEST)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
// ---- marcas de gota e pegadas ----
const pSgD=prog(`layout(location=0)in vec2 aQ;layout(location=3)in vec4 iA;layout(location=4)in vec4 iS;uniform mat4 uVP;uniform float uPx;out vec2 vQ;flat out vec4 vS;out vec3 vWd;flat out float vAa;
void main(){float el=iS.z,r=iA.z,a,fo=1.;vec2 m;
 if(iS.y>19.5){a=iS.y-20.;m=vec2(2.4,1.+1.9*el);fo=max(1.,uPx*(uVP*vec4(iA.x,0.,iA.y,1.)).w*.7/r);}else{a=iS.y-1.;m=vec2(.45,1.);}
 float c=cos(a),s=sin(a);vec2 q=aQ*m;vQ=iS.y>19.5?q:aQ;q*=r*fo;q=vec2(c*q.x+s*q.y,-s*q.x+c*q.y);
 vS=vec4(iA.w,iS.x,iS.y,el);vAa=1./(fo*fo);vWd=vec3(iA.x+q.x,.02,iA.y+q.y);gl_Position=uVP*vec4(iA.x+q.x,.005,iA.y+q.y,1.);}`,
`in vec2 vQ;flat in vec4 vS;in vec3 vWd;flat in float vAa;out vec4 o;uniform float uT;uniform vec3 uL;uniform vec3 uView;uniform vec4 uOlho;vec3 olhar(vec3 w){return uOlho.w>0.?normalize(uOlho.xyz-w):uView;}
uniform highp sampler2DShadow uSM;uniform mat4 uLVP;uniform float uSB;uniform float uShadow;
float sombra(vec3 w){vec4 l=uLVP*vec4(w,1.);vec3 q=l.xyz*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 0.;return 1.-texture(uSM,vec3(q.xy,q.z-uSB));}
float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){float age=max(0.,uT-vS.y),a=0.,s=vS.x;vec2 p=vQ,aa=fwidth(vQ);float w=max(aa.x,aa.y);
 if(vS.z<9.){ // pegada: sola e calcanhar; some aos poucos conforme o pé limpa
  float sola=length(vec2(p.x*1.15,(p.y-.15)*.75)),calc=length(vec2(p.x*1.3,(p.y+.55)*1.4)),n=vn(vWd.xz*26.)*.6+vn(vWd.xz*80.)*.4;
  a=smoothstep(.64,.5,min(sola,calc)+(n-.5)*.5)*smoothstep(-.12,.2,s*.95-n)*.65;}
 else{ // gota: círculo ou elipse no rumo da queda, borda quebrada pelos torrões, cauda e gotículas à frente
  float el=vS.w,ang=atan(p.x,p.y/el),bor=1.+.3*(vn(vec2(ang*1.9+s*50.,s*90.))-.5)+.22*(vn(vWd.xz*330.)-.5);
  float d=length(vec2(p.x,p.y/el))-bor;
  float cau=el>1.35?max(abs(p.x)-.42*(1.-clamp((p.y-el*.7)/(el*.95),0.,1.)),abs(p.y-el*1.15)-el*.5):9.;
  for(int i=0;i<3;i++){float k=float(i),r=.12+.2*h2(vec2(s,k));vec2 c=el>1.35?vec2((h2(vec2(k,s))-.5)*1.3,el*(1.45+.32*k*h2(vec2(s+k,3.)))):vec2(cos(s*40.+k*2.3),sin(s*40.+k*2.3))*(1.35+.8*h2(vec2(s+3.,k)));
   if(h2(vec2(s+7.,k))<.6)d=min(d,length((p-c)*vec2(1.,el>1.35?.6:1.))-r);}
  a=smoothstep(w,-w,min(d,cau))*vAa;}
 if(a<.01)discard;
 float f=exp(-age/40.);vec3 c=mix(vec3(.115,.05,.033),vec3(.27,.018,.016),f)*(.8+.35*vn(vWd.xz*60.));
 float esp=pow(max(0.,dot(normalize(vec3((vn(vWd.xz*90.)-.5)*.8,1.,(vn(vWd.xz*90.+9.)-.5)*.8)),normalize(uL+olhar(vWd)))),70.)*f*f*.22,so=1.-uShadow*sombra(vWd);
 o=vec4(c*(.5+.5*so)+esp*so,a*(.55+.38*f));}`);
const sgDecBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sgDecBuf);gl.bufferData(gl.ARRAY_BUFFER,DN*DS*4,gl.DYNAMIC_DRAW);
const sgDecVAO=vao(()=>{buf(QUADRO);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ARRAY_BUFFER,sgDecBuf);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.FLOAT,false,DS*4,0);gl.vertexAttribDivisor(3,1);
 gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,4,gl.FLOAT,false,DS*4,16);gl.vertexAttribDivisor(4,1)});
// mistura só a cor: o alfa da cena guarda o movimento para o borrão
function misturaCor(){gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false)}
function fimMistura(){gl.disable(gl.BLEND);gl.depthMask(true)}
function sangueDesenha(){if(!SG.nd)return;
 // sobe só o que chegou desde o quadro anterior
 if(SG.muda.size){gl.bindBuffer(gl.ARRAY_BUFFER,sgDecBuf);let a=DN,b=0;
  if(SG.muda.size<40)for(const i of SG.muda)gl.bufferSubData(gl.ARRAY_BUFFER,i*DS*4,SG.dec,i*DS,DS);
  else{for(const i of SG.muda){if(i<a)a=i;if(i>=b)b=i+1}gl.bufferSubData(gl.ARRAY_BUFFER,a*DS*4,SG.dec,a*DS,(b-a)*DS)}SG.muda.clear()}
 const U=pSgD.u;gl.useProgram(pSgD);gl.uniformMatrix4fv(U.uVP,false,VP);gl.uniform1f(U.uT,SG.t);gl.uniform1f(U.uPx,2*halfH/lowH/(camD||1));gl.uniform3fv(U.uL,SOL);olhoUsa(U);sombraUsa(pSgD);
 misturaCor();gl.bindVertexArray(sgDecVAO);gl.drawArraysInstanced(gl.TRIANGLES,0,6,SG.nd);fimMistura()}
// ---- gotas no ar: redondas, esticadas pelo que andam durante a exposição do quadro ----
const pSgP=prog(`layout(location=0)in vec2 aQ;layout(location=3)in vec4 iA;layout(location=4)in vec3 iV;uniform mat4 uVP;uniform float uDt;uniform vec2 uTela;out vec2 vQ;flat out vec2 vF;
void main(){vec3 v=vec3(iA.w,iV.xy),p=iA.xyz+v*uDt;vec4 a=uVP*vec4(p,1.),b=uVP*vec4(p-v*.014,1.);if(min(a.w,b.w)<.2){gl_Position=vec4(2.,2.,2.,1.);return;}a.xyz/=a.w;b.xyz/=b.w;vec2 pa=a.xy*uTela,pb=b.xy*uTela,d=pa-pb;float L=length(d),r0=iV.z*.5*length(vec3(uVP[0].y,uVP[1].y,uVP[2].y))/a.w*uTela.y,r=max(r0,.75);
 vec2 e=L>.01?d/L:vec2(0,1),n=vec2(-e.y,e.x),q=(pa+pb)*.5+e*aQ.y*(L*.5+r+1.)+n*aQ.x*(r+1.);vQ=vec2(aQ.x*(r+1.),aQ.y*(L*.5+r+1.));vF=vec2(L*.5,r);
 gl_Position=vec4(q/uTela,(a.z+b.z)*.5,1.);}`,
`in vec2 vQ;flat in vec2 vF;out vec4 o;void main(){float d=length(vec2(vQ.x,vQ.y-clamp(vQ.y,-vF.x,vF.x)))-vF.y,a=smoothstep(.5,-.5,d)*mix(.95,.6,smoothstep(0.,14.,vF.x));if(a<.02)discard;o=vec4(mix(vec3(.3,.015,.015),vec3(.42,.05,.045),smoothstep(-.3,-1.,d/vF.y)),a);}`);
const sgPtBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sgPtBuf);gl.bufferData(gl.ARRAY_BUFFER,3000*28,gl.DYNAMIC_DRAW);
const sgPtVAO=vao(()=>{buf(QUADRO);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,sgPtBuf);
 gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.FLOAT,false,28,0);gl.vertexAttribDivisor(3,1);gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,3,gl.FLOAT,false,28,16);gl.vertexAttribDivisor(4,1)});
function gotasDesenha(){const G=SG.gotas,n=G?Math.min(3000,G.length/7):0;if(!n)return;const U=pSgP.u;gl.useProgram(pSgP);gl.uniformMatrix4fv(U.uVP,false,VP);
 gl.uniform1f(U.uDt,SG.parado?0:Math.min(.05,(performance.now()-SG.chegou)/(SG.ritmo||1000)));gl.uniform2f(U.uTela,lowW*.5,lowH*.5);
 gl.bindBuffer(gl.ARRAY_BUFFER,sgPtBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,G,0,n*7);misturaCor();gl.bindVertexArray(sgPtVAO);gl.drawArraysInstanced(gl.TRIANGLES,0,6,n);fimMistura()}
function sangueLimpa(){SG.nd=SG.id=0;SG.muda.clear();SG.cel.clear();SG.t=0;SG.gotas=null;MP.fila.length=0;MP.cx=null;MP.t=0;MP.usado=false}
