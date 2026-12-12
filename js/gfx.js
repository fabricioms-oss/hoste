/* Hoste — desenho dos indivíduos: silhueta vetorial vista de cima, animada pelo que cada um faz e sente.
   Um único comando de desenho para todos os vivos (mais um para as sombras) e um para os mortos.
   O sangue fica gravado numa textura do chão e seca com o tempo. */
function HosteGfx(gl) {
  const VS = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec2 p0; layout(location=1) in vec2 p1; layout(location=2) in uvec4 an; layout(location=3) in uvec4 sa; layout(location=4) in uvec4 an2; layout(location=5) in uvec4 an3; layout(location=6) in uvec4 an4; layout(location=7) in float bt;
uniform vec2 cam, res; uniform float z, dpr, al, T, fdt, pass, detail, corpse, layer;
uniform vec4 KA[16], KB[16], KC[16]; uniform vec3 TC[2];
out vec2 lp; flat out ivec4 I; flat out vec4 F; flat out ivec4 W;
flat out vec3 cTab, cArm, cSkin, cHair, cHorse, cDot; flat out vec2 SO; flat out ivec4 X2; flat out ivec4 X3; flat out ivec4 X4; flat out vec2 MV; flat out float FA;
float hs(float n) { return fract(sin(n) * 43758.5453); }
float WL(float id) { return id == 1. ? 1. : id == 2. ? .6 : id == 3. ? 2.5 : id == 4. ? .8 : id == 5. ? 1.7 : id == 6. ? .75 : id == 7. ? .95 : id == 8. ? 3.7 : .8; }
void main() {
  vec2 cr = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)); MV = vec2(0., 1.); X3 = ivec4(0, 0, 0, 255); X4 = ivec4(0); FA = 9.;
  vec2 pos; int st, kit, team, bits = 0; float ang, ph = 0., kind = 0., spd = 0., seed; ivec4 w = ivec4(0);
  if (corpse > .5) {
    pos = p1; uint b0 = an.x; team = int(b0 & 1u); bool bled = (b0 & 2u) != 0u, horse = (b0 & 4u) != 0u;
    st = horse ? 9 : 8; FA = (b0 & 64u) != 0u || horse ? 9. : max(0., T - bt); kit = int(an.y); ang = float(an.z) / 256. * 6.2831853; seed = float(an.w) / 255.;
    w = ivec4(bled ? 3 : 2, 0, int((b0 >> 4u) & 3u), 3); X2 = ivec4((b0 & 8u) != 0u ? 2 : 0, 0, 0, 0);
  } else {
    if (p1.x > 1e6) { gl_Position = vec4(2., 2., 2., 1.); return; }
    pos = mix(p0, p1, al);
    vec2 cs = abs(pos - cam) * z * dpr; float mg = 4.5 * z * dpr + 24.;
    if (cs.x > res.x * .5 + mg || cs.y > res.y * .5 + mg) { gl_Position = vec4(2., 2., 2., 1.); return; } // fora da tela
    st = int(an.y & 7u); bits = int(an.y >> 3u);
    if (layer > -.5 && ((st >= 6) != (layer < .5))) { gl_Position = vec4(2., 2., 2., 1.); return; } // camada 0: caídos e rendidos (no chão); camada 1: quem está em pé, por cima
    kit = int(sa.y); team = int(sa.x); seed = float(sa.w) / 255.;
    if (int(sa.z & 7u) >= 3) bits |= 32; if ((sa.z & 16u) != 0u) bits |= 64;
    ang = float(an.x) / 256. * 6.2831853;
    float p = float(an.z);
    if (p >= 128.) { ph = (p - 128.) / 127.; kind = 1.; } else if (p > 0.) { ph = (p - 1.) / 126.; kind = st == 6 ? 3. : 2.; }
    spd = p0.x > 1e6 ? 0. : length(p1 - p0) / max(fdt, .001);
    uint wb = an.w; w = ivec4(int(wb & 3u), int((wb >> 2u) & 3u), int((wb >> 4u) & 3u), int(wb >> 6u)); X2 = ivec4(an2); X3 = ivec4(an3); X4 = ivec4(an4); if (an4.w >= 1u) spd = float(an4.x) / 20.; if (st == 6) FA = float(an2.z) / 100.; // caído: tempo desde a queda
  }
  vec3 tc = TC[team];
  float v1 = hs(seed * 91.7 + 1.3);
  vec4 ka = KA[kit], kb = KB[kit];
  bool ride = (bits & 2) != 0;
  // cor de longe: a mesma leitura de estado de antes
  vec3 c = tc; float sz = ka.x == 1. ? .69 : .8;
  if (ka.x == 1.) c = c + (1. - c) * .3; else if (ka.x == 2.) { c *= .78; if (ride) sz = 1.25; }
  if (st >= 8) { c = tc * .22 + vec3(.227, .086, .063); sz = st == 9 ? 1. : .32; }
  else if (st == 6) { c = vec3(c.r * .3 + .204, c.g * .25 + .086, c.b * .25 + .078); sz *= .75; }
  else if (st == 7) { c = vec3(.8, .78, .67); sz *= .8; }
  else if (st == 3) c = c * .15 + vec3(.8, .8, .776);
  else if (st == 2) c = vec3(.58, .59, .7);
  else if (st == 4) c = vec3(1., .63, .14);
  else if (st == 5 || w.x >= 2) c = vec3(c.r * .45 + .41, c.g * .4 + .086, c.b * .4 + .078);
  else {
    if ((bits & 64) != 0) { c = vec3(1., .92, .47); sz = 1.73; }
    else if ((bits & 32) != 0) c = c * .25 + vec3(.745, .698, .463);
    else if (st == 1) c = c * .72 + .16;
    if ((bits & 1) != 0) c = vec3(c.r * .3 + .725, c.g * .3 + .569, c.b * .15 + .118);
  }
  cDot = max(c - v1 * .1, 0.);
  I = ivec4(st, kit, team, bits); F = vec4(ph, kind, spd, seed); W = w;
  float pxm = z * dpr;
  if (detail < .5) {
    float s = max(sz, 1.7 / pxm); lp = (cr - .5) * s;
    vec2 sc = (pos + lp - cam) * pxm; gl_Position = vec4(2. * sc.x / res.x, -2. * sc.y / res.y, 0., 1.); return;
  }
  float v2 = hs(seed * 53.1 + 2.7), v3 = hs(seed * 17.3 + 4.1);
  cTab = tc * (.8 + .32 * v1);
  cArm = kb.z >= 3. ? vec3(.64, .67, .7) * (.9 + .18 * v2) : kb.z >= 2. ? vec3(.45, .47, .5) * (.9 + .2 * v2) : mix(tc, vec3(.76, .68, .52), .72) * (.85 + .25 * v2);
  cSkin = mix(vec3(.88, .69, .56), vec3(.58, .4, .29), v3);
  cHair = v1 > .86 ? vec3(.7, .52, .28) : mix(vec3(.1, .07, .05), vec3(.4, .26, .14), v2);
  cHorse = v3 < .4 ? vec3(.4, .24, .13) : v3 < .65 ? vec3(.55, .32, .16) : v3 < .82 ? vec3(.13, .1, .09) : vec3(.6, .58, .55);
  if (st >= 8) { cTab *= .62; cArm *= .66; cSkin *= .72; cHorse *= .75; }
  float wid = ka.y, wl = WL(wid); bool sw = wid == 1. || wid == 4. || wid == 5. || wid == 6. || wid == 7.;
  // quadro justo para a pose: menos pixels para pintar
  float hx = .55, bk = .62, fr = .62; bool fb = (bits & 16) != 0, thr = wid == 2. || wid == 3. || wid == 8.;
  if (st == 9) { hx = 1.15; bk = 1.6; fr = 1.75; }
  else if (st == 6 || st == 8) { hx = 1.05; bk = 1.15; fr = 1.15; }
  else if (st == 7) { hx = .75; bk = .7; fr = 1.; }
  else if (ride) { hx = .85; bk = 1.6; fr = 1.6 + (wid == 8. ? 2.4 : .7); if (kind == 1.) hx = 1.5; }
  else if (kind == 1.) { if (thr) { fr = 1.2 + wl; bk = wid == 3. ? .7 : .62; } else { hx = .55 + wl * .95; bk = .6 + wl * .9; fr = .55 + wl; } }
  else if ((X2.x & 32) != 0) { fr = .9; }
  else if (st == 3 || st == 5) { bk = .6 + wl * .85; hx = .55 + wl * .4; }
  else if (ka.w > 0. && !fb) { if (kind == 2.) { fr = 1.05; hx = .85; } else hx = .62; }
  else if (thr) { fr = .62 + wl; bk = wid == 3. ? .72 : .62; }
  else if (fb || st == 4 || st == 1) { fr = .55 + wl; hx = .55 + (st == 4 || st == 1 ? wl * .9 : .12); bk = st == 4 ? .6 + wl * .6 : .62; }
  else bk = .62 + wl * .55;
  hx += .2; bk += .2; fr += .2;
  lp = vec2(mix(-hx, hx, cr.x), mix(-bk, fr, cr.y));
  vec2 fw = vec2(cos(ang), sin(ang)), rt = vec2(-fw.y, fw.x);
  if (corpse < .5 && X4.w >= 1) { float ma = float(X4.y) / 256. * 6.2831853; vec2 dv = vec2(cos(ma), sin(ma)); MV = vec2(dot(dv, rt), dot(dv, fw)); }
  else if (corpse < .5 && p0.x < 1e6) { vec2 dm = p1 - p0; float dl = length(dm); if (dl > 1e-4) MV = vec2(dot(dm, rt), dot(dm, fw)) / dl; }
  vec2 sw2 = st >= 6 && st != 7 ? vec2(.06, .08) : ride ? vec2(.28, .36) : vec2(.13, .18);
  SO = vec2(dot(sw2, rt), dot(sw2, fw)); // sombra em coordenadas do corpo
  vec2 off = vec2(0.);
  if (st == 2) pos += .012 * vec2(sin(T * 23. + seed * 90.), cos(T * 19. + seed * 70.)); // tremendo
  vec2 sc = (pos + rt * lp.x + fw * lp.y + off - cam) * pxm;
  gl_Position = vec4(2. * sc.x / res.x, -2. * sc.y / res.y, 0., 1.);
}`;

  const FS = `#version 300 es
precision highp float; precision highp int;
in vec2 lp; flat in ivec4 I; flat in vec4 F; flat in ivec4 W;
flat in vec3 cTab, cArm, cSkin, cHair, cHorse, cDot; flat in vec2 SO; flat in ivec4 X2; flat in ivec4 X3; flat in ivec4 X4; flat in vec2 MV; flat in float FA;
uniform float aa, T, pass, detail, atlOn; uniform highp sampler2DArray ATL;
uniform vec4 KA[16], KB[16], KC[16]; uniform vec3 TC[2];
out vec4 o;
vec4 acc; float AA, BK = 1., LY = 0.; float VK = 1., HK = 1., SHA = 1e5, FALLU = 0., FALLC = 1.; vec2 LEAN = vec2(0.); // FALLU: progresso da queda; LEAN: quanto o corpo já tombou (vista de cima)
 vec2 LD = vec2(-.58, -.81); bool SPR = false; int CL = 0, CI = 0; // SPR: de perto, desenhado com as peças do atlas; CL classe (1 homem de armas, 2 arqueiro inglês, 3 arqueiro francês, 4 besteiro, 5 cavaleiro); LY camada do atlas // BK < 1: braço pendurado (desce para fora do plano, cotovelo quase não abre visto de cima)
const vec3 STEEL = vec3(.62, .64, .67), WOOD = vec3(.42, .3, .18), BLOOD = vec3(.38, .025, .025), BOOT = vec3(.22, .17, .13), DARK = vec3(.07, .06, .05), GOLD = vec3(.86, .68, .28);
void L(float d, vec3 c) { float a = clamp(.5 - d / AA, 0., 1.); acc = vec4(c * VK * a, a) + acc * (1. - a); }
// volume: v = posição através da peça (-1 a 1, com direção, coordenadas do corpo); bordas escuras, lado do sol claro
float cyl(vec2 v) { float s2 = min(dot(v, v), 1.); return HK * (.72 + .32 * sqrt(1. - s2) + .2 * dot(v, LD)); }
float sE(vec2 p, vec2 r) { return (length(p / r) - 1.) * min(r.x, r.y); }
float sC(vec2 p, vec2 a, vec2 b, float r) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - r; }
float sD(vec2 p, float r) { return length(p) - r; }
vec2 R2(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
vec2 dA(float t) { return vec2(sin(t), cos(t)); }
float h1(float n) { return fract(sin(n) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float n = i.x + i.y * 57.;
  return mix(mix(h1(n), h1(n + 1.), f.x), mix(h1(n + 57.), h1(n + 58.), f.x), f.y); }
float WL(float id) { return id == 1. ? 1. : id == 2. ? .6 : id == 3. ? 2.5 : id == 4. ? .8 : id == 5. ? 1.7 : id == 6. ? .75 : id == 7. ? .95 : id == 8. ? 3.7 : id == 9. ? .32 : .8; }

// peças desenhadas (atlas, alfa pré-multiplicado). q de 0 a 1 dentro do retângulo r; topo da imagem = q.y 0
const vec4 RB = vec4(0.00000, 0.00000, 0.25000, 0.10156), RH = vec4(0.00000, 0.10938, 0.12500, 0.23438), RU = vec4(0.13281, 0.10938, 0.25781, 0.16601), RF = vec4(0.13281, 0.17383, 0.25781, 0.22071), RP = vec4(0.26562, 0.10938, 0.31055, 0.23438), RL = vec4(0.32812, 0.00000, 0.37891, 0.14160),
  RW = vec4(0.38672, 0.00000, 0.52539, 0.50000), RWF = vec4(0.53320, 0.01465, 0.57227, 0.50000), RWB = vec4(0.58008, 0.01465, 0.61816, 0.50000), RWT = vec4(0.62598, 0.00000, 0.76758, 0.03614);
// acha no atlas: 281 px por metro nas 4 vistas (lateral 512 px = WL + .12; frente/costas 497 px; topo 145×37 px; encaixe a 23% do topo da lateral)
// outras classes (camadas 1 a 4 do atlas, uma por classe; 5 cavalo). Índice CI = CL - 1; vec4(0.) = sem peça
const vec4 CB[5] = vec4[](vec4(0.00000, 0.00000, 0.25000, 0.10156), vec4(0.71582, 0.00000, 0.87598, 0.06738), vec4(0.57910, 0.00000, 0.75488, 0.07422), vec4(0.00000, 0.18750, 0.18848, 0.26660), vec4(0.36328, 0.00000, 0.55664, 0.08008));
const vec4 CH[5] = vec4[](vec4(0.00000, 0.10938, 0.12500, 0.23438), vec4(0.10742, 0.00000, 0.22852, 0.12891), vec4(0.02832, 0.00000, 0.18457, 0.16113), vec4(0.52051, 0.00000, 0.64551, 0.15723), vec4(0.19336, 0.00000, 0.30469, 0.13086));
const vec4 CH0[5] = vec4[](vec4(0.), vec4(0.29004, 0.00000, 0.38184, 0.11328), vec4(0.25488, 0.00000, 0.36426, 0.13477), vec4(0.70410, 0.00000, 0.79199, 0.11328), vec4(0.));
const vec4 CU[5] = vec4[](vec4(0.13281, 0.10938, 0.25781, 0.16601), vec4(0.38477, 0.00000, 0.51953, 0.07031), vec4(0.36719, 0.00000, 0.57617, 0.07617), vec4(0.79492, 0.00000, 0.93262, 0.08008), vec4(0.55957, 0.00000, 0.70215, 0.07031));
const vec4 CF[5] = vec4[](vec4(0.13281, 0.17383, 0.25781, 0.22071), vec4(0.52246, 0.00000, 0.71289, 0.06836), vec4(0.75781, 0.00000, 0.98242, 0.07227), vec4(0.19141, 0.18750, 0.34961, 0.24609), vec4(0.70508, 0.00000, 0.85645, 0.06250));
const vec4 CP[5] = vec4[](vec4(0.26562, 0.10938, 0.31055, 0.23438), vec4(0.23145, 0.00000, 0.28711, 0.12793), vec4(0.18750, 0.00000, 0.25195, 0.15332), vec4(0.64844, 0.00000, 0.70117, 0.13086), vec4(0.30762, 0.00000, 0.36035, 0.12109));
// tamanho visto de cima em metros: elmo (largura) e cabeça sem elmo; o alto sai da proporção da peça
const float CHS[5] = float[](.27, .3, .34, .33, .27), CH0S[5] = float[](0., .21, .22, .21, 0.);
const vec4 EBOW = vec4(0.00000, 0.29980, 0.41016, 0.34277), EBOWS = vec4(0.00000, 0.00000, 0.02734, 0.29688), EMAL = vec4(0.03027, 0.00000, 0.10449, 0.17773), FBOW = vec4(0.00000, 0.25977, 0.29395, 0.30566), FBOWS = vec4(0.00000, 0.00000, 0.02539, 0.25684), XA = vec4(0.00000, 0.00000, 0.17578, 0.18457), XU = vec4(0.17871, 0.00000, 0.35352, 0.18457), XSW = vec4(0.46289, 0.00000, 0.51758, 0.16504), KLL = vec4(0.00000, 0.00000, 0.09375, 0.19922), KLR = vec4(0.09668, 0.00000, 0.19043, 0.19922), KLAN = vec4(0.00000, 0.20215, 0.42773, 0.26270);
// poses (camada 6): caídos inteiros (tabardo gravado em magenta, PF pinta com a cor do lado), cabeças sem elmo, elmo e manopla largados, armas largadas (na diagonal), cavalo morto 2, gibões inteiros (TE inglês, TFR francês, TX besteiro) para os caídos das outras classes
const vec4 W5 = vec4(0.00000, 0.00000, 0.12305, 0.26855), D1 = vec4(0.12598, 0.00000, 0.35254, 0.25586), W6 = vec4(0.35547, 0.00000, 0.49121, 0.24902), D2 = vec4(0.49414, 0.00000, 0.64551, 0.24512), HD2 = vec4(0.00000, 0.27148, 0.40430, 0.50977), W7 = vec4(0.40723, 0.27148, 0.67090, 0.50781), IPV = vec4(0.67383, 0.27148, 0.79785, 0.48535), IBW = vec4(0.80078, 0.27148, 0.98438, 0.48438), D3 = vec4(0.00000, 0.51270, 0.12109, 0.71582), TFR = vec4(0.12402, 0.51270, 0.27246, 0.71484), W4 = vec4(0.27539, 0.51270, 0.46582, 0.71289), ILA = vec4(0.46875, 0.51270, 0.65527, 0.70508), TE = vec4(0.65820, 0.51270, 0.79199, 0.69434), IAX = vec4(0.79492, 0.51270, 0.97363, 0.69043), ISW = vec4(0.00000, 0.71875, 0.16797, 0.89258), IXB = vec4(0.17090, 0.71875, 0.34082, 0.88086), TX = vec4(0.34375, 0.71875, 0.50195, 0.86133), ISS = vec4(0.50488, 0.71875, 0.63281, 0.85059), ILB = vec4(0.63574, 0.71875, 0.75879, 0.84570), HLM = vec4(0.76172, 0.71875, 0.82715, 0.81250), HB = vec4(0.83008, 0.71875, 0.90137, 0.80957), HY = vec4(0.90430, 0.71875, 0.97559, 0.80859), GNT = vec4(0.00000, 0.89551, 0.08301, 0.96582);
const vec4 HCAP = vec4(0.00000, 0.00000, 0.19043, 0.39941), HBODY = vec4(0.19336, 0.00000, 0.36523, 0.37793), HDEADC = vec4(0.36816, 0.00000, 0.96289, 0.29395), HDEAD = vec4(0.00000, 0.40234, 0.59473, 0.69434), HNECK = vec4(0.59766, 0.40234, 0.75195, 0.64355), HTAIL = vec4(0.75488, 0.40234, 0.82617, 0.60645), HCAPN = vec4(0.82910, 0.40234, 0.99902, 0.60645), HHEAD = vec4(0.00000, 0.69727, 0.10449, 0.88965), HCHAN = vec4(0.10742, 0.69727, 0.20703, 0.87695), HSAD = vec4(0.20996, 0.69727, 0.49219, 0.86914), HTAIL2 = vec4(0.49512, 0.69727, 0.62109, 0.86621);
void P(vec2 q, vec4 r) { if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return; vec4 c = texture(ATL, vec3(mix(r.xy, r.zw, q), LY)); c.rgb *= VK; acc = c + acc * (1. - c.a); }
// peça com tinta: o cinza claro (pano sem brasão) leva a cor tc; o resto (couro, ouro) fica; k multiplica tudo (pelagem do cavalo)
void PT(vec2 q, vec4 r, vec3 tc, vec3 k) { if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return; vec4 c = texture(ATL, vec3(mix(r.xy, r.zw, q), LY));
  vec3 u = c.rgb / max(c.a, 1e-3); float g = (1. - smoothstep(.06, .16, max(u.r, max(u.g, u.b)) - min(u.r, min(u.g, u.b)))) * smoothstep(.45, .7, u.g);
  vec3 b = k.x < 0. ? vec3(dot(c.rgb, vec3(.3, .59, .11))) * -k / .371 : c.rgb * k; // k negativo: pelagem (recolore pela luminância)
  c.rgb = mix(min(b, vec3(c.a)), c.rgb * tc, g); acc = c + acc * (1. - c.a); }
// peça deitada ao longo de a→b; a cai em u0 e b em u1 da largura da peça; w = espessura em metros
void Pseg(vec2 p, vec2 a, vec2 b, float u0, float u1, float w, vec4 r) { vec2 d = b - a; float l = max(length(d), 1e-4); d /= l; vec2 o = p - a, n = vec2(-d.y, d.x); float k0 = VK; VK = k0 * cyl(n * dot(o, n) / abs(w) * 2.); P(vec2(u0 + dot(o, d) / (l / (u1 - u0)), .5 - dot(o, n) / w), r); VK = k0; }
// peça em pé (ponta no topo da imagem) de a até a + d*len
// peça girada: o alto da imagem aponta para u; S em metros
void PR(vec2 p, vec2 c, vec2 u, vec2 S, vec4 r) { vec2 o = p - c; P(vec2(.5 + dot(o, vec2(u.y, -u.x)) / S.x, .5 - dot(o, u) / S.y), r); }
// peça em pé com volume (cilindro) e só o trecho v0..v1 da imagem (v = 1 em a)
void Pupv(vec2 p, vec2 a, vec2 d, float len, float w, vec4 r, float v0, float v1) { vec2 o = p - a, n = vec2(-d.y, d.x); float t = dot(o, d) / len; if (t < -.08 || t > 1.08) return; float k0 = VK; VK = k0 * cyl(n * dot(o, n) / abs(w) * 2.); P(vec2(.5 - dot(o, n) / w, v1 - (v1 - v0) * t), r); VK = k0; }
float SHD = 1.;
void PF(vec2 p, vec2 cc, vec2 u, vec2 S, vec4 r) { vec2 o = p - cc; vec2 q = vec2(.5 + dot(o, vec2(u.y, -u.x)) / S.x, .5 - dot(o, u) / S.y);
  if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return; vec4 c = texture(ATL, vec3(mix(r.xy, r.zw, q), LY)); vec3 w = c.rgb / max(c.a, 1e-3);
  float k = clamp((min(w.r, w.b) - w.g) / max(w.r, .05) * 1.6, 0., 1.), l = (w.r + w.b) * .5; w.g = max(w.g, min(w.r, w.b));
  c.rgb = mix(w, cTab * (.35 + l), k) * c.a * SHD; acc = c + acc * (1. - c.a); }
// arma largada no chão (desenho na diagonal); falso se não há peça
bool dropped(vec2 p, vec2 c, vec2 d, float wid, float mis) {
  vec4 r = mis == 3. ? IXB : (mis == 1. || mis == 2.) ? IBW : wid == 5. ? IAX : wid == 1. ? ISW : (wid == 2. || wid == 9.) ? ISS : (wid == 8. || wid == 3.) ? ILA : vec4(0.);
  if (r.z == 0.) return false; float L = mis == 3. ? .9 : mis > 0. ? (mis == 1. ? 1.8 : 1.2) : min(WL(wid) + .12, 2.6), lx = r.z - r.x, ly = r.w - r.y;
  float ly0 = LY; LY = 6.; PR(p, c, R2(d, .7854), vec2(lx, ly) / max(lx, ly) * L * .74, r); LY = ly0; return true; }
void Pup(vec2 p, vec2 a, vec2 d, float len, float w, vec4 r) { vec2 o = p - a, n = vec2(-d.y, d.x); float k0 = VK; VK = k0 * cyl(n * dot(o, n) / abs(w) * 2.); P(vec2(.5 - dot(o, n) / w, 1. - dot(o, d) / len), r); VK = k0; }
// cápsula com volume
void LC(vec2 p, vec2 a, vec2 b, float r, vec3 c) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0., 1.); vec2 e = pa - ba * h; float k0 = VK; VK = k0 * cyl(e / r); L(length(e) - r, c); VK = k0; }
vec2 elb(vec2 a, vec2 b, float A, vec2 side) { vec2 d = b - a; float l = max(length(d), 1e-4), lc = min(l, 2. * A - .002), x = lc * .5, y = sqrt(max(A * A - x * x, 0.));
  vec2 u = d / l, n = vec2(-u.y, u.x); return a + u * x + n * y * clamp(dot(n, side) / (length(side) * .3), -1., 1.) * BK; }
// wv: vista definida pela pose. 1 lateral, 2 subindo (frente, fio para cima), 3 descendo (costas, martelo para cima), 4 em pé (topo); negativo = lâmina do outro lado.
// A inclinação vem do encurtamento len/WL: abaixo de .35 é topo; acima de .85 (deitada) é lateral; a vista só muda quando a inclinação passa do limite.
void weapon(vec2 p, vec2 a, vec2 d, float len, float id, float wv) {
  if (len <= 0.) return;
  if (SPR && (id == 1. || id == 2.) && CL >= 3) { LY = 3.; Pup(p, a + d * len, -d, len + .12, .2 * (len + .12) / .72, XSW); LY = float(CI); return; } // espada nua
  if (SPR && id == 7. && CL == 2) { Pup(p, a - d * .08, d, len + .08, .28, EMAL); return; } // malho
  if (SPR && id == 8. && CL == 5) { Pseg(p, a, a + d * len, 0., 1., .22, KLAN); return; } // lança: deitada em riste; em pé encurta
  if (SPR && id == 5. && CL == 1) {
    float r = len / WL(id), v = abs(wv), sd = wv < 0. ? -1. : 1., L2 = len + .12;
    v = (v > 3.5 || r < .35) ? 4. : (r > .85 || v < 1.5) ? 1. : v;
    if (v == 4.) { vec2 o = p - (a + d * .77 * L2); P(vec2(.5 - dot(o, vec2(-d.y, d.x)) / (.37 * sd), .5 - dot(o, d) / .132), RWT); }
    else if (v == 2.) Pup(p, a, d, L2 * .9707, .142 * sd, RWF);
    else if (v == 3.) Pup(p, a, d, L2 * .9707, .139 * sd, RWB);
    else Pup(p, a, d, L2, .36 * sd, RW);
    return; }
  vec2 b = a + d * len, n = vec2(-d.y, d.x); float th = atan(d.x, d.y);
  if (id == 1. || id == 2. || id == 9.) {
    L(sC(p, a - d * .1, a + d * .08, .022), DARK);
    vec2 g = a + d * .09; L(sC(p, g - n * .09, g + n * .09, .018), STEEL * .8);
    L(sC(p, g, b, .021), STEEL * 1.15);
    return;
  }
  L(sC(p, a, b, id == 8. ? .034 : .021), WOOD);
  vec2 q = R2(p - b, th);
  if (id == 3. || id == 8.) { L(sE(q - vec2(0., .05), vec2(.032, .11)), STEEL * 1.1); if (id == 8.) L(sD(p - (a + d * .45), .065), STEEL); }
  else if (id == 4.) L(sE(q - vec2(.07, -.03), vec2(.075, .05)), STEEL);
  else if (id == 5.) { L(sE(q - vec2(.07, -.07), vec2(.075, .055)), STEEL); L(sE(q - vec2(-.05, -.07), vec2(.04, .03)), STEEL * .85); L(sE(q - vec2(0., .04), vec2(.018, .08)), STEEL); }
  else if (id == 6.) { L(sD(q, .065), STEEL * .9); L(sD(q, .03), STEEL * 1.15); }
  else if (id == 7.) L(sE(q, vec2(.095, .06)), vec3(.43, .43, .46));
}
void shield(vec2 p, float phi, float sz, vec3 face) {
  float r = .3, an = atan(p.x, p.y) - phi; an = mod(an + 3.14159, 6.28318) - 3.14159;
  float span = sz > 1.5 ? .8 : .52, rr = length(p);
  float d = max(abs(rr - r) - (sz > 1.5 ? .06 : .05), (abs(an) - span) * rr);
  L(d, GOLD * .75); L(d + .014, face); L(sD(p - r * dA(phi), .028), STEEL);
}
void arrowsIn(vec2 p, int n, float seed, float spread) {
  for (int k = 0; k < 3; k++) { if (k >= n) break;
    float a = h1(seed * 11. + float(k) * 3.1), b = h1(seed * 7. + float(k) * 5.3);
    vec2 s = vec2((a - .5) * spread * 2., .02 + (b - .5) * spread), d = dA((a - .5) * 1.6 + (b - .5));
    L(sC(p, s, s + d * .34, .011), vec3(.3, .22, .13));
    L(sE(R2(p - (s + d * .33), atan(d.x, d.y)), vec2(.026, .05)), vec3(.86, .84, .78));
  }
}
void headIn(vec2 p, float helm, int bits, vec3 team) {
  if ((bits & 96) != 0) L(sE(p - vec2(0., -.1), vec2(.035, .11)), (bits & 64) != 0 ? GOLD : team * 1.15 + .12);
  if (SPR && CL == 1 && helm < 1.) { float ly0 = LY; LY = 6.; P(vec2(.5 + p.x / .21, .5 - p.y / .27), dot(cHair, vec3(.33)) > .42 ? HY : HB); LY = ly0; return; }
  if (SPR) { vec4 r = helm >= 1. ? CH[CI] : CH0[CI]; float w = helm >= 1. ? CHS[CI] : CH0S[CI];
    if (r.z > 0. && (helm >= 2. || CL > 1)) { float h = w * (r.w - r.y) / (r.z - r.x); P(vec2(.5 + p.x / w, .5 - p.y / h), r); return; } }
  if (helm >= 2.) { L(sD(p, .118), STEEL * .92); L(max(abs(p.y - .075) - .008, abs(p.x) - .065), DARK); }
  else if (helm >= 1.) { L(sD(p, .113), STEEL); L(max(sD(p, .104), .072 - p.y), cSkin); }
  else { L(sD(p, .1), cHair); L(max(sD(p, .097), .05 - p.y), cSkin); }
}
void headF(vec2 p, float helm, int bits, vec3 team) { float k0 = VK; VK = k0 * cyl(p / .15) * 1.08; headIn(p, helm, bits, team); VK = k0; }
void torso(vec2 pt, float armor, float wnd, float seed) { float k0 = VK; VK = k0 * cyl(pt / vec2(.3, .2)) * 1.04; // ombros em cúpula
  L(sE(pt, vec2(.25 + (armor >= 3. ? .02 : 0.), .145)), cArm);
  if (armor >= 3. && !SPR) { L(sE(pt - vec2(-.17, .02), vec2(.08, .085)), cArm * 1.13); L(sE(pt - vec2(.17, .02), vec2(.08, .085)), cArm * 1.13); }
  L(sE(pt - vec2(0., -.01), armor >= 2. ? vec2(.2, .125) : vec2(.16, .115)), cTab);
  if (SPR) P(vec2(.5 + pt.x / .58, .45 - pt.y / .236), CB[CI]);
  if (wnd >= 2.) { float m = vn(pt * 11. + seed * 37.); L(max(sE(pt, vec2(.22, .13)), ((wnd >= 3. ? .42 : .6) - m) * .12), BLOOD); }
  VK = k0;
}
// dois segmentos de comprimento A ligando a e b; a junta dobra para o lado 'side' (cinemática inversa de dois ossos)
void limb2(vec2 p, vec2 a, vec2 b, float A, float r, vec2 side, vec3 c) {
  vec2 d = b - a; float l = length(d);
  if (AA < .036 && l > .04) {
    float lc = min(l, 2. * A - .002), x = lc * .5, y = sqrt(max(A * A - x * x, 0.));
    vec2 u = d / l, n = vec2(-u.y, u.x); float k = clamp(dot(n, side) / (length(side) * .3), -1., 1.);
    vec2 e = a + u * x + n * y * k * BK; LC(p, a, e, r, c); LC(p, e, b, r * .9, c * .95);
  } else LC(p, a, b, r, c);
}
// homem em pé: mão perto do ombro = braço descendo (vertical); visto de cima o cotovelo quase não sai do corpo
float bkA(vec2 s, vec2 h) { return mix(.35, 1., smoothstep(.18, .42, length(h - s))); }
void arm(vec2 p, vec2 s, vec2 h, bool plate, bool hurt) { float sx = sign(s.x + 1e-4), cr = smoothstep(-.05, .15, -h.x * sx);
  if (SPR) { vec2 e = elb(s, h, .25, mix(vec2(sx, -.35), vec2(.25 * sx, 1.), cr)); Pseg(p, s, e, .16, .82, .115, CU[CI]); Pseg(p, e, h, .12, .85, .1, CF[CI]); return; }
  limb2(p, s, h, .25, .055, mix(vec2(sx, -.35), vec2(.25 * sx, 1.), cr), hurt ? mix(cArm, BLOOD, .45) : cArm * .92); L(sD(p - h, .043), plate ? STEEL : cSkin); }
// pé no ciclo da passada: apoio (plantado, vai para trás em relação ao corpo) e balanço (volta no ar)
float gaitF(float f, float sf) { f = fract(f); return f < sf ? mix(1., -1., f / sf) : mix(-1., 1., smoothstep(0., 1., (f - sf) / (1. - sf))); }
float gaitUp(float f, float sf) { f = fract(f); return f < sf ? 0. : sin((f - sf) / (1. - sf) * 3.14159); }
// tabela de poses: mãos (esquerda, direita), cabeça para a frente, agachamento
const vec4 PH[5] = vec4[](vec4(-.13, .16, .13, .16), vec4(-.08, .14, .08, .14), vec4(-.13, .27, .13, .27), vec4(-.02, .26, .1, .12), vec4(.0, .0, .0, .0));
const vec2 PB[5] = vec2[](vec2(.03, 0.), vec2(.07, 1.), vec2(.08, .6), vec2(.07, 1.), vec2(0., 0.));

void setCL(vec4 ka, vec4 kb, bool onHorse) { bool plate = kb.w >= 3.;
  CL = atlOn < .5 || AA >= .02 ? 0 : ka.y == 5. && plate && kb.y >= 2. && !onHorse ? 1 : ka.y == 8. && plate ? 5 : onHorse ? 0 : ka.w == 1. ? 2 : ka.w == 2. ? 3 : ka.w == 3. ? 4 : 0;
  SPR = CL > 0; CI = max(CL - 1, 0); LY = float(CI); }
void man(vec2 p, int st, int bits, float ph, float kind, float spd, float seed, vec4 ka, vec4 kb, bool onHorse) {
  float t = T + seed * 7.;
  int f2 = X2.x; bool stunned = (X2.y & 1) != 0, carry = (f2 & 32) != 0, pris = st == 7;
  if ((f2 & 8) != 0) p.x = -p.x; // canhoto: espelhado, escudo no braço direito
  vec2 so = SO / 1.4, ld0 = LD; if ((f2 & 8) != 0) { so.x = -so.x; LD.x = -LD.x; } // so: deslocamento da sombra por metro de altura
  bool flee = st == 3, ret = st == 5, frz = st == 2, hes = st == 1, brk = st == 4, fight = (bits & 16) != 0;
  bool legw = (W.y & 1) != 0, armw = (W.y & 2) != 0, plate = kb.w >= 3.;
  setCL(ka, kb, onHorse);
  float run = onHorse ? 0. : smoothstep(1.9, 2.7, spd);
  float trn = (float(X2.z) - 128.) / 18., acl = (float(X2.w) - 128.) / 15.; vec2 mv = MV; if (FALLU > 0.) { trn = 0.; acl = 0.; }
  if ((f2 & 8) != 0) { mv.x = -mv.x; trn = -trn; }
  float walk = onHorse ? 0. : smoothstep(.12, .45, spd);
  float piv = onHorse ? 0. : (1. - walk) * smoothstep(.8, 2.2, abs(trn)); // girando parado: passinhos no lugar
  float stepg = max(walk, piv);
  float gf = X4.w >= 1 ? float(X4.z) / 256. : t * (legw ? 4. : mix(5.7, 8.8, run)) / 6.28318, g = gf * 6.28318, sg = sin(g);
  float cyc = (1.25 + .35 * min(4., spd)) * (plate ? .88 : 1.);
  // passo com peso: o pé de apoio fica plantado e o corpo passa por cima; o outro volta no ar
  float ex = clamp(cyc * .25, 0., .45) * walk + piv * .07;
  vec2 fdir = normalize(mix(mv, vec2(sign(trn) * .6, .8), piv / (piv + walk + 1e-3)));
  float sf = mix(.62, .4, run), pL = gaitF(gf, sf), pR = gaitF(gf + .5, sf);
  // mancando: a perna ferida mal sai do lugar e o corpo pende para o lado dela
  vec2 fL = vec2(-.11 - (plate ? .015 : 0.), -.02) + fdir * pL * ex, fR = vec2(.11 + (plate ? .015 : 0.), -.02) + fdir * pR * ex * (legw ? .35 : 1.);
  // o peso passa de um pé para o outro (mais com armadura); acelerar inclina para a frente, frear para trás
  float sway = (.014 + (plate ? .018 : 0.)) * stepg;
  float fly = run * gaitUp(gf, sf) * gaitUp(gf + .5, sf); fly = fly > 0. ? sqrt(fly) : 0.;
  vec2 bo = vec2(legw ? .055 * sg * stepg : -sway * sin(g + 1.), run * .05 + clamp(acl * .012, -.05, .06));
  bo.x += (1. - stepg) * .008 * sin(t * .5 + seed * 6.); // parado: muda o peso de perna
  if (stunned) bo += vec2(.07 * sin(t * 2.6), .04 * sin(t * 3.3)); // cambaleia
  if (!onHorse && pass > .5 && (bits & 1) != 0) L(abs(sE(p, vec2(.42, .42))) - .025, vec3(.95, .78, .3));
  float wid = ka.y, mis = ka.w;
  if (wid == 8. && (!onHorse || (spd < 3.5 && fight))) wid = ka.z; // a lança fica; espada no corpo a corpo ou a pé
  if ((f2 & 4) != 0) { wid = 9.; mis = 0.; } // só o punhal
  float wl = WL(wid);
  bool bowUp = mis > 0. && kind == 2. && !fight;
  bool hasShield = kb.x > 0. && !(flee && seed > .3) && !pris && !carry;
  bool dropW = flee && h1(seed * 3.3) > .45;
  float tw = 0., phi = hes || frz ? -.05 : fight ? -.45 : -.8, sUp = 0., sHit = 0., handZ = 1.05, tipS = 1.; // handZ: altura das mãos (m); tipS: ponta da arma acima (1) ou abaixo (-1) da mão
  vec2 SR = vec2(.21, .02), SL = vec2(-.21, .02), HR = vec2(.24, .2), HL = vec2(-.24, .18), wa = vec2(0.), wd = vec2(0., 1.);
  float wlen = 0., wv = 1., swingP = kind == 1. ? ph : -1.;
  int swk = X3.x >= 3 && X3.x <= 7 ? X3.x - 3 : 1; // golpe vindo da simulação (byte 8): 0 de cima, 1 lateral esq., 2 lateral dir., 3 estocada, 4 baixo; sem tipo, lateral
  int mode = 0; bool leftOnShaft = false;
  if (bowUp) { mode = mis == 3. ? 3 : 1; tw = mis == 3. ? -.2 : -.85; }
  else if (mis > 0. && !fight && !flee && !ret) mode = 2;
  if (pris) { mode = 4; HR = vec2(.05, .3); HL = vec2(-.05, .3); } // prisioneiro levado: mãos à frente, sem arma
  else if (carry) { mode = 4; HR = vec2(.13, .5); HL = vec2(-.13, .5); } // arrastando um ferido pelos ombros
  else if (stunned && mode == 0) { mode = 5; HR = vec2(.1, .1); HL = vec2(-.1, .1); wa = vec2(.26, -.05); wd = dA(2.9); wlen = wl * .5; } // mãos na cabeça, arma pendendo
  if (mode == 0) {
    bool thr = wid == 3. || wid == 8. || wid == 2. || wid == 9.;
    if (flee || ret) { HR = vec2(.22, .05 + .2 * sg); HL = ret ? vec2(-.09, .1) : vec2(-.22, .05 - .2 * sg); wd = dA(2.7); wa = HR; wlen = dropW ? 0. : wl * .8; }
    else if (frz) { HR = vec2(.09, .2); HL = vec2(-.09, .2); wa = HR - vec2(0., .05); wd = normalize(vec2(.05, 1.)); wlen = min(wl, .3); wv = 4.; }
    else if (thr && !fight && swingP < 0. && !hes && !(wid == 8. && onHorse)) { HR = vec2(.27, .02); wd = vec2(0., 1.); wlen = wl * .1; wa = HR - wd * wlen; wv = 4.; } // lança em descanso: em pé, ponta para o céu
    else if (thr) {
      float o2 = swingP >= 0. ? .5 * sin(3.14159 * swingP) : 0., back = hes ? -.15 : 0.;
      if (wid == 2. || wid == 9.) { HR = vec2(.2, .22 + o2 + back); wa = HR; wd = normalize(vec2(-.08, 1.)); wlen = wl; }
      else if (wid == 8.) { bool couch = spd > 4.; HR = vec2(.24, couch ? .05 + o2 : .1); wd = couch ? dA(-.05) : normalize(vec2(.06, 1.)); wa = HR - (couch ? wd * 1.2 : vec2(0., .2)); wlen = couch ? 3.7 : .7; }
      else { HR = vec2(.19, .06 + o2 + back); HL = vec2(.07, .36 + o2 + back); wd = normalize(vec2(-.04, 1.)); wa = HR - wd * .55; wlen = wl; leftOnShaft = true; }
    } else {
      bool two = wid == 5. || wid == 7.;
      float th0 = hes ? .55 : brk ? 1.9 : fight ? -.1 : (two ? .2 : -.05), th = th0, up = 0., hit = 0.;
      // golpe: preparação até 35%, impacto perto de 50% (quando a simulação aplica o dano), volta à guarda até 100%
      // el = elevação da arma no plano de frente (0 = deitada à frente, 90° = em pé, 180° = deitada para trás); visto de cima o comprimento é wl·cos(el)
      float el = fight || hes ? 1.38 : 0.; // guarda: arma quase em pé (de cima só a cabeça); no golpe ela desce // guarda: arma erguida na diagonal, não deitada
      if (swingP >= 0.) {
        up = swingP < .35 ? sin(1.5708 * swingP / .35) : swingP < .6 ? cos(1.5708 * (swingP - .35) / .25) : 0.;
        hit = swingP < .35 ? 0. : swingP < .6 ? (swingP - .35) / .25 : 1. - (swingP - .6) / .4;
        sUp = up; sHit = hit;
        float b = (two ? 2.5 : 1.7);
        float sp0 = smoothstep(0., .35, swingP), sp1 = smoothstep(.35, .55, swingP), sp2 = smoothstep(.6, 1., swingP);
        if (swk == 2) { th = swingP < .35 ? mix(th0, -b, sp0) : swingP < .6 ? mix(-b, .9, sp1) : mix(.9, th0, sp2); el = mix(el, .1, max(up, hit)); } // da esquerda: revés horizontal
        else if (swk == 1) { th = swingP < .35 ? mix(th0, b, sp0) : swingP < .6 ? mix(b, -.9, sp1) : mix(-.9, th0, sp2); el = mix(el, .1, max(up, hit)); } // da direita: horizontal
        else if (swk == 0) { el = swingP < .35 ? mix(el, 2.6, sp0) : swingP < .6 ? mix(2.6, -.15, sp1) : mix(-.15, el, sp2); th = mix(th0, .06, max(up, hit)); } // de cima: sobe por cima da cabeça e desce à frente
        else if (swk == 4) { el = swingP < .35 ? mix(el, -2.5, sp0) : swingP < .6 ? mix(-2.5, .9, sp1) : mix(.9, el, sp2); th = mix(th0, .35, max(up, hit)); } // de baixo: desce para trás e sobe à frente
        else { th = mix(th0, .08, max(up, hit)); el = mix(el, 0., max(up, hit)); } // estocada: ponta à frente
      }
      tw = clamp(-(th - th0) * .2, -.5, .5); // o tronco torce com o golpe (preparo para trás, solta para a frente)
      wd = dA(th); HR = SR + .3 * dA(th * .55 + .25);
      float ce = cos(el), se = sin(el);
      handZ = 1. + .2 * se + (swingP >= 0. && swk == 0 ? .75 * max(se, 0.) * up : 0.); tipS = se < 0. ? -1. : 1.;
      if (swingP >= 0. && swk == 0) HR = mix(HR, vec2(.08, .02 + .3 * max(ce, 0.)), max(up, hit)); // de cima: mãos sobem sobre a cabeça e descem à frente
      if (swingP >= 0. && swk == 4) HR = mix(HR, vec2(.2, .05 + .25 * ce), max(up, hit)); // de baixo: mãos baixas ao lado, sobem
      if (swingP >= 0. && swk == 3) { HR = vec2(.15, .04 + .4 * hit - .1 * up); wd = normalize(vec2(-.05, 1.)); } // estocada: recua e estende
      if (ce < 0.) wd = -wd; // passou da vertical: a cabeça da arma fica atrás
      if (two) { HL = HR + wd * .28 * max(abs(ce), .3); wa = HR - wd * .15 * abs(ce); leftOnShaft = true; } else wa = HR;
      wlen = wl * max(abs(ce), .12);
      wv = abs(ce) > .85 ? 1. : se > .92 ? 4. : (swingP >= 0. && swingP < .35) || (swingP >= 0. && swk == 4 && swingP < .6) ? 2. : 3.; // deitada: lateral; em pé: só a cabeça; subindo: frente; descendo: costas
      if (swingP < 0. && (fight || hes)) { HR = vec2(.13, .2); HL = vec2(.01, .25); wd = dA(th0 * .3); wlen = wl * .15; wa = HR - wd * (.77 * (wlen + .12) - .1); wv = 4.; leftOnShaft = true; } // guarda: mãos juntas à frente do peito, arma em pé; de cima, a cabeça logo à frente das mãos
      if (swingP >= 0. && swk == 2) wv = -abs(wv); // revés: a lâmina do outro lado
      if (!fight && swingP < 0. && !brk && !hes) { // em descanso: parado, arma em pé ao lado (de cima só a cabeça); andando, no ombro inclinada para trás
        HR = vec2(.27, .02 + .03 * walk); wd = vec2(0., 1.); wlen = wl * .12; wa = HR - wd * .77 * (wlen + .12); wv = 4.; // parado ou andando: em pé na mão, ao lado do corpo; de cima só a cabeça
        HL = vec2(-.24, .18); leftOnShaft = false; }
    }
    if (hasShield && !(flee || ret)) HL = .26 * dA(phi);
  } else if (mode == 2) { HL = vec2(-.29, .05); HR = vec2(.2, .08); }
  int act = X3.x; float actp = float(X3.y) / 255., wpin = float(X3.z) / 255., wbr = float(X3.w) / 255.; // pesos já suavizados na simulação
  float crouch = 0., hfw = 0., squeeze = 0.;
  if (mode == 0 && swingP >= 0. && swk == 4 && !onHorse) crouch = .4 * sin(3.14159 * min(swingP / .6, 1.)); // golpe baixo: dobra os joelhos
  bool freeP = mode == 0 && !flee && !ret && !pris && !carry && !stunned && !onHorse;
  float room = X4.w >= 1 ? float(X4.w - 1) / 80. : 3.; // espaço livre à frente (simulação, m)
  if (mode == 0 && !flee && !ret && !onHorse && wpin > .01) { // espremido: braços junto ao corpo, arma em pé
    float k = wpin; HL = mix(HL, PH[0].xy, k); HR = mix(HR, PH[0].zw, k);
    wd = normalize(mix(wd, vec2(.03, 1.), k)); wa = mix(wa, HR - vec2(0., .3), k); hfw += PB[0].x * k; squeeze = .14 * k;
    wlen *= 1. - .75 * k; if (k > .5) wv = 4.; // em pé: visto de cima encurta; passou da metade, só a cabeça da arma
    if (room < .5 && !fight) { float q = k * (1. - room / .5); HL = mix(HL, vec2(-.15, .3), q); HR = mix(HR, vec2(.15, .3), q); hfw += .06 * q; leftOnShaft = false; } // empurrando: mãos nas costas de quem está à frente, corpo inclinado
  }
  { // a arma não entra no corpo de ninguém: para nele ou sobe
    if (mode == 0 && !flee && !ret && room < 3. && wd.y > .15 && wlen > .1) { float lim = (room - wa.y) / wd.y; if (lim < wlen) { wlen = max(.1, lim); float r = wlen / wl; wv = r < .35 ? 4. : abs(wv) > 1.5 ? wv : 2. * sign(wv); } } }
  if (act == 1 && freeP) { // flechas caindo perto: encolhe, cabeça baixa, escudo ou braços por cima
    float k = actp; crouch = max(crouch, k * PB[1].y); hfw += PB[1].x * k;
    if (hasShield) { phi = mix(phi, -.05, k); HL = mix(HL, PH[3].xy, k); HR = mix(HR, PH[3].zw, k); }
    else if (abs(wv) < 3.5) { HL = mix(HL, PH[1].xy, k); HR = mix(HR, PH[1].zw, k); wd = normalize(mix(wd, dA(2.8), k)); wa = mix(wa, HR, k); wlen *= 1. - .3 * k; } // arma em pé: só abaixa a cabeça (Azincourt: viseira contra as flechas), a arma fica na mão
  }
  if (freeP && swingP < 0. && wbr > .01) { // sem fôlego: mãos nos joelhos, arfando
    float k = wbr; HL = mix(HL, PH[2].xy, k); HR = mix(HR, PH[2].zw, k);
    wd = normalize(mix(wd, dA(2.3), k)); wa = mix(wa, HR, k); wlen *= 1. - .35 * k; crouch = max(crouch, k * PB[2].y); hfw += PB[2].x * k;
    bo.y += .012 * k * sin(t * 9.);
  }
  if (armw && mode == 0 && !fight && !flee) { HR = vec2(.25, -.06); wa = HL; wd = dA(2.5); wlen *= .8; } // braço ferido pendendo; a arma na outra mão
  if (freeP && !fight && swingP < 0. && W.x >= 2 && !hasShield && h1(seed * 5.1) > .35 && act != 1) { HL = legw ? vec2(-.13, -.02) : vec2(-.05, .1); leftOnShaft = true; } // mão no ferimento (não balança)
  // agachado fica mais baixo, logo menor visto de cima; no ar da corrida, um pouco maior
  if (mode == 0 && swingP >= 0. && !onHorse) { // golpe com o corpo: o peso recua no preparo e vai à frente no impacto; o pé da frente avança
    bo.y += -.05 * sUp + .12 * sHit; hfw += .05 * sHit; fL += vec2(.02, .17) * sHit; fR.y -= .04 * sHit; }
  if (FALLU > 0.) { // caindo: braços abrem para amortecer, a arma escapa da mão
    float k = smoothstep(0., .45, FALLU); HL = mix(HL, vec2(-.4, .3), k); HR = mix(HR, vec2(.42, .25), k); wa = mix(wa, HR, k); wlen *= 1. - .6 * k; leftOnShaft = false; handZ = mix(handZ, 1.2, k); }
  float zs = 1. + .1 * crouch - .04 * fly - (swk == 0 ? .05 * sUp : 0.); // golpe de cima: na ponta dos pés, mais perto de quem olha
  if (zs != 1.) { p = (p - bo) * zs + bo; }
  bool rest = mode == 0 && !fight && swingP < 0. && !flee && !ret && !frz && !brk && !hes && !pris && !carry && !stunned && act != 1;
  bool hangL = rest && !hasShield && !leftOnShaft;
  if (hangL && mode == 0) HL = vec2(-.25, .05);
  if (hangL) HL.y += (mode == 2 ? .1 : .17) * pR * ex * walk; // braço livre balança ao contrário da perna
  if (rest) HR.y += (leftOnShaft ? .03 : .08) * pL * ex * walk;
  tw += (.07 + .05 * run) * sin(g) * walk * (rest || flee || ret ? 1. : .35) - clamp(trn * .05, -.22, .22);
  float pr = clamp((HR.y - .12) / .35, 0., 1.), pl = clamp((HL.y - .12) / .35, 0., 1.); // o ombro vai à frente com a mão: o tronco não é uma placa
  vec2 bo0 = bo; bo += LEAN * 1.3; HL += LEAN * 1.1; HR += LEAN * 1.1; wa += LEAN * 1.1; float lz = length(LEAN);
  vec2 pt = R2(p - bo + LEAN * .2, -tw), sr = R2(SR + vec2(0., .06 * pr), tw) + bo, sl = R2(SL + vec2(0., .06 * pl), tw) + bo;
  pt.y /= 1. + .9 * lz; // tombando: o peito (ou as costas) aparece visto de cima
  // pernas com joelho: o quadril gira ao contrário dos ombros; o joelho vai à frente (dobra fora do plano)
  vec2 hL = R2(vec2(-.1, -.03), -tw * .6) + bo0 * .55 + LEAN * .75, hR = R2(vec2(.1, -.03), -tw * .6) + bo0 * .55 + LEAN * .75; // tombando, os joelhos dobram: a perna encurta vista de cima
  if (FALLU > 0.) { fL.x -= .1 * lz; fR.x += .1 * lz; }
  if (!onHorse) {
    float uL = gaitUp(gf, sf) * stepg, uR = gaitUp(gf + .5, sf) * stepg; // pé no ar fica um pouco maior visto de cima
    vec2 kf = normalize(mix(vec2(0., 1.), fdir, walk)) * (1. - lz);
    vec2 kL = mix(hL, fL, .45) + kf * (.05 + .15 * uL + .15 * crouch) + vec2(-.02 - .12 * lz, 0.), kR = mix(hR, fR, .45) + kf * (.05 + .15 * uR + .15 * crouch) + vec2(.02 + .12 * lz, 0.); // caindo: joelhos abrem
    vec3 lc = plate ? cArm * .82 : mix(cTab, BOOT, .55);
    HK = .9;
    if (SPR && (CL == 1 || CL == 5)) { LY = 0.; // greva desenhada: canela do pé ao joelho, coxa do joelho ao quadril (a joelheira no meio da imagem)
      vec2 d = kL - fL; float l = max(length(d), .01); Pupv(p, fL, d / l, l, -.11 * sign(d.y + 1e-4), RL, .5, 1.);
      d = hL - kL; l = max(length(d), .01); Pupv(p, kL, d / l, l, -.12 * sign(d.y + 1e-4), RL, 0., .5);
      d = kR - fR; l = max(length(d), .01); Pupv(p, fR, d / l, l, .11 * sign(d.y + 1e-4), RL, .5, 1.);
      d = hR - kR; l = max(length(d), .01); Pupv(p, kR, d / l, l, .12 * sign(d.y + 1e-4), RL, 0., .5); LY = float(CI); }
    else { vec3 lr = legw ? mix(lc, BLOOD, .45) : lc; LC(p, kL, fL, .05, lc); LC(p, hL, kL, .062, lc * 1.05); LC(p, kR, fR, .05, lr); LC(p, hR, kR, .062, lr * 1.05); }
    HK = 1.; VK = .84; // pés por cima da canela
    if (SPR) { float lL = .27 * (1. + .15 * uL), lR = .27 * (1. + .15 * uR); P(vec2(.5 + (p - fL).x / (lL * .36), .45 - (p - fL).y / lL), CP[CI]); P(vec2(.5 + (p - fR).x / (lR * .36), .45 - (p - fR).y / lR), CP[CI]); }
    else { L(sE(p - fL, vec2(.07, .12) * (1. + .15 * uL)), BOOT); L(sE(p - fR, vec2(.07, .12) * (1. + .15 * uR)), legw ? mix(BOOT, BLOOD, .55) : BOOT); }
    VK = 1.;
    HK = 1.; vec2 pc = R2(p - (hL + hR) * .5, tw * .6); VK = cyl(pc / vec2(.2, .14)); L(sE(pc, vec2(.18, .11)), plate ? cArm * .9 : mix(cTab, BOOT, .3)); VK = 1.; // quadril
  } else if (CL == 5) { Pup(p, vec2(-.33, -.3), normalize(vec2(.06, 1.)), .58, .27, KLL); Pup(p, vec2(.33, -.3), normalize(vec2(-.06, 1.)), .58, .27, KLR); } // pernas de montaria ao lado do cavalo
  float dn = length(p - bo); bool nb = dn < .5, na = dn < 1.;
  if (mode == 2 && nb) { L(sE(p - vec2(.22, -.2), vec2(.06, .1)), vec3(.35, .25, .15)); L(sD(p - vec2(.22, -.12), .035), vec3(.9, .88, .8)); }
  if (nb) torso(pt * vec2(1. + squeeze, 1.), kb.z, float(W.x), seed);
  if (na && (mode < 1 || mode >= 4 || mode == 2)) { BK = hangL ? .3 : bkA(sl, HL); arm(p, sl, HL, plate, false); BK = bkA(sr, HR); arm(p, sr, HR, plate, armw); BK = 1.; }
  if ((mode == 0 || mode == 5) && wlen > 0. && (abs(wv) > 3.5 || wlen < .35 * wl)) { // arma em pé: a cabeça fica na mão, nunca solta no ar
    float hd = SPR && wid == 5. && CL == 1 ? .77 * (wlen + .12) : wlen; wa = HR - wd * (hd - .06); }
  if (mode == 0 || mode == 5) weapon(p, wa, wd, wlen, wid, wv);
  else if (mode == 2) { if (CL == 2 || CL == 3) { float bl = CL == 2 ? 1.8 : 1.2; Pup(p, vec2(-.31, -.42), normalize(vec2(.03, 1.)), bl, bl * (CL == 2 ? .092 : .099), CL == 2 ? EBOWS : FBOWS); }
    else if (CL == 4) Pup(p, vec2(-.2, .35), dA(3.), .86, .82, XU); else L(sC(p, vec2(-.3, -.25), vec2(-.28, .38), .024), WOOD); }
  else if (mode == 1) { // arco: braço esquerdo estendido, corda puxada até o rosto
    float R0 = mis == 1. ? 1.45 : .95, Rb = R0 * (1. - .22 * ph);
    vec2 G = vec2(-.03, .62), C = G - vec2(0., Rb);
    float an = atan(p.x - C.x, p.y - C.y), spn = .65;
    vec2 T1 = C + Rb * dA(spn), T2 = C + Rb * dA(-spn), Nk = G - vec2(0., .1 + .48 * ph);
    if (CL == 2 || CL == 3) { // arco desenhado: verga sem corda; puxar encurta a corda e curva mais
      float W0 = CL == 2 ? 1.75 : 1.15, Wb = W0 * (1. - .1 * ph), Hb = W0 * (CL == 2 ? .105 : .156) * (1. + .9 * ph), top = G.y + .03;
      T1 = vec2(G.x + Wb * .48, top - Hb * .85); T2 = vec2(G.x - Wb * .48, top - Hb * .85);
      L(sC(p, T1, Nk, .007), vec3(.85, .82, .72)); L(sC(p, T2, Nk, .007), vec3(.85, .82, .72));
      P(vec2(.5 + (p.x - G.x) / Wb, (top - p.y) / Hb), CL == 2 ? EBOW : FBOW);
    } else {
    L(sC(p, T1, Nk, .007), vec3(.85, .82, .72)); L(sC(p, T2, Nk, .007), vec3(.85, .82, .72));
    L(max(abs(length(p - C) - Rb) - .022, (abs(an) - spn) * Rb), WOOD * 1.1); }
    if (ph > .02) { L(sC(p, Nk, G + vec2(0., .1), .012), vec3(.5, .38, .22)); L(sE(p - (G + vec2(0., .13)), vec2(.02, .05)), STEEL); }
    BK = bkA(sr, Nk); arm(p, sl, G, plate, false); arm(p, sr, Nk, plate, armw); BK = 1.;
  } else if (mode == 3) { // besta
    float lo = ph > .5 ? 0. : .25;
    if (CL == 4) Pup(p, vec2(.04, -.1 - lo), vec2(0., 1.), .86, .82, ph > .5 ? XA : XU); else {
    L(sC(p, vec2(.04, -lo), vec2(.04, .72 - lo), .03), WOOD);
    L(max(abs(length(p - vec2(.04, .3 - lo)) - .38) - .02, (abs(atan(p.x - .04, p.y - .3 + lo)) - .7) * .38), STEEL * .8); }
    arm(p, sl, vec2(.0, .45 - lo), plate, false); arm(p, sr, vec2(.06, .12 - lo), plate, armw);
  }
  if (nb) {
    headF(R2(p - bo - vec2(0., .03 + run * .05 + hfw) - LEAN * .35, clamp(trn * .09, -.5, .5)), (f2 & 2) != 0 || (pris && seed > .5) ? 0. : kb.y, bits, TC[I.z]);
    if (hasShield && mode != 1) shield(p - bo, phi, kb.x, cTab * .75);
    if (W.z > 0) arrowsIn(p, W.z, seed, .16);
  }
  if (!onHorse) { float cf = FALLC; // sombra de cada parte pela altura: perna do pé (no chão) ao quadril; arma erguida faz sombra comprida
    vec2 hc = bo + vec2(0., .03 + run * .05 + hfw) + LEAN * .35;
    float d = min(sE(R2(p - bo - so * 1.35 * cf, -tw), vec2(.25, .15)), sD(p - hc - so * 1.62 * cf, .12));
    d = min(d, min(sC(p, fL, hL + so * .95 * cf, .06), sC(p, fR, hR + so * .95 * cf, .06)));
    d = min(d, min(sC(p, sl + so * 1.35 * cf, HL + so * 1.05 * cf, .045), sC(p, sr + so * 1.35 * cf, HR + so * handZ * cf, .045)));
    if ((mode == 0 || mode == 5) && wlen > 0.) { float vz = max(0., handZ + tipS * sqrt(max(wl * wl - wlen * wlen, 0.))); d = min(d, sC(p, wa + so * handZ * cf, wa + wd * wlen + so * vz * cf, .022)); }
    SHA = d; }
  LD = ld0; SPR = false; CL = 0; LY = 0.;
}
void horse(vec2 p, float spd, float seed, int bits, vec4 kc, float rear) {
  float t = T + seed * 5., gait = spd < 2.5 ? 0. : spd < 5. ? 1. : 2.;
  float om = gait == 0. ? 5.5 : gait == 1. ? 9. : 12., amp = (gait == 0. ? .13 : gait == 1. ? .19 : .3) * smoothstep(.2, 1., spd), g = X4.w >= 1 ? float(X4.z) / 256. * 6.28318 : t * om;
  vec4 ph = gait == 0. ? vec4(0., .5, .25, .75) : gait == 1. ? vec4(0., .5, .5, 0.) : vec4(0., .1, .5, .6);
  vec3 leg = cHorse * .78;
  if (pass > .5 && (bits & 1) != 0) L(abs(sE(p - vec2(0., -.1), vec2(.55, 1.15))) - .03, vec3(.95, .78, .3));
  if (abs(p.x) > .62 || p.y < -1.5 || p.y > 1.5 + .6 * rear) return;
  if (rear > 0. && p.y > -.1) p.y = -.1 + (p.y + .1) * (1. + 1.1 * rear); // a frente sobe: vista de cima, encurta
  if (rear < .35) { L(sC(p, vec2(-.17, .5), vec2(-.2, .5 + amp * sin(g + 6.283 * ph.x)), .065), leg);
  L(sC(p, vec2(.17, .5), vec2(.2, .5 + amp * sin(g + 6.283 * ph.y)), .065), leg); } // patas dianteiras no ar
  L(sC(p, vec2(-.17, -.7), vec2(-.2, -.7 + amp * sin(g + 6.283 * ph.z)), .07), leg);
  L(sC(p, vec2(.17, -.7), vec2(.2, -.7 + amp * sin(g + 6.283 * ph.w)), .07), leg);
  float bob = (gait == 2. ? .05 : .02) * sin(g * 2.);
  if (atlOn > .5 && AA < .025) { // de perto: peças desenhadas (castanho do atlas recolorido pela pelagem)
    LY = 5.; vec3 k = -cHorse; bool cap = kc.y > 0.;
    vec2 tip = vec2(.12 * sin(t * 2.3) * (1. + spd * .1), -1.42 - .04 * min(spd, 5.)); vec2 td = normalize(vec2(0., -.86) - tip);
    Pup(p, tip, td, length(vec2(0., -.86) - tip), spd > 3. ? .33 : .2, spd > 3. ? HTAIL2 : HTAIL);
    if (cap) PT(vec2(.5 + p.x / .84, .5 - (p.y + .1) / 1.76), HCAP, cTab * 1.2, k); else PT(vec2(.5 + p.x / .74, .5 - (p.y + .1) / 1.63), HBODY, vec3(1.), k);
    vec2 nq = vec2(.5 + p.x / .4, .5 - (p.y - .76 - bob * .5) / .62);
    if (cap) PT(nq * vec2(1., 1.) + vec2(0., .0), HCAPN, cTab * 1.2, k); else PT(nq, HNECK, vec3(1.), k);
    vec2 hq = vec2(.5 + p.x / .27, .5 - (p.y - 1.2 - bob) / .5);
    PT(hq, HHEAD, vec3(1.), k); if (cap) PT(hq * vec2(1., 1.) , HCHAN, vec3(1.), vec3(1.));
    PT(vec2(.5 + p.x / .82, .5 - (p.y + .02) / .5), HSAD, vec3(1.), vec3(1.));
    LY = float(CI); arrowsIn(p - vec2(0., -.4), W.z, seed * 1.7, .3); return; }
  L(sC(p, vec2(0., -.95), vec2(.1 * sin(t * 2.3), -1.38), .05), cHair * .6);
  if (kc.y > 0.) { L(sE(p - vec2(0., -.08), vec2(.4, .99)), GOLD * .8); L(sE(p - vec2(0., -.08), vec2(.375, .965)), cTab * .9); }
  else { L(sE(p - vec2(0., -.08), vec2(.34, .92)), cHorse); L(sE(p - vec2(0., -.08), vec2(.12, .7)), cHorse * 1.12); }
  L(sC(p, vec2(0., .5), vec2(0., .98 + bob), .14), kc.y > 0. ? cTab * .9 : cHorse);
  L(sC(p, vec2(0., .55), vec2(0., 1. + bob), .035), cHair * .5);
  vec2 hp = p - vec2(0., 1.2 + bob);
  L(sE(hp, vec2(.1, .22)), cHorse); L(sE(hp - vec2(0., .13), vec2(.07, .08)), cHorse * .6);
  L(sD(hp - vec2(-.05, -.15), .025), cHorse * .7); L(sD(hp - vec2(.05, -.15), .025), cHorse * .7);
  L(sC(p, vec2(-.3, -.2), vec2(-.34, .05), .05), cArm * .9); L(sC(p, vec2(.3, -.2), vec2(.34, .05), .05), cArm * .9);
  arrowsIn(p - vec2(0., -.4), W.z, seed * 1.7, .3);
}
void kneel(vec2 p, bool surr, int bits, float seed, vec4 ka, vec4 kb) {
  float wid = ka.y == 8. ? ka.z : ka.y; setCL(ka, kb, false);
  bool noHelm = (surr && h1(seed * 2.) > .5) || (X2.x & 2) != 0;
  if (surr && !(SPR && dropped(p, vec2(-.1, .75), normalize(vec2(1., .2)), wid, 0.))) weapon(p, vec2(-.4, .55), normalize(vec2(1., .2)), WL(wid), wid, 1.); // arma largada à frente
  if (surr && CL == 1 && noHelm) { LY = 6.; PR(p, vec2(.38, .42), dA(seed * 6.), vec2(.24, .34), HLM); PR(p, vec2(-.42, .3), dA(seed * 9.), vec2(.17, .145), GNT); LY = 0.; } // elmo e manopla entregues no chão
  L(sC(p, vec2(-.1, -.02), vec2(-.12, -.44), .07), BOOT * 1.2); L(sC(p, vec2(.1, -.02), vec2(.12, -.44), .07), (W.y & 1) != 0 ? mix(BOOT, BLOOD, .5) : BOOT * 1.2);
  torso(p, kb.z, float(W.x), seed);
  if (surr) { L(sC(p, vec2(-.2, .02), vec2(-.21, .15), .05), cArm); L(sC(p, vec2(.2, .02), vec2(.21, .15), .05), cArm); L(sD(p - vec2(-.21, .17), .045), cSkin); L(sD(p - vec2(.21, .17), .045), cSkin); }
  else { arm(p, vec2(-.2, .02), vec2(-.24, .36), kb.w >= 3., false); arm(p, vec2(.2, .02), vec2(.24, .36), kb.w >= 3., false); }
  headF(p - vec2(0., .02), noHelm ? 0. : kb.y, bits, TC[I.z]); SPR = false; CL = 0; LY = 0.;
}
void lying(vec2 p, bool alive, int bits, float ph, float kind, float seed, vec4 ka, vec4 kb) {
  float t = T + seed * 9., v = h1(seed * 5.7), v2 = h1(seed * 8.3);
  bool carried = (X2.x & 64) != 0, unc = (X2.x & 1) != 0;
  bool crawl = alive && kind == 3. && ph > .5 && (bits & 4) == 0 && !carried && !unc, conscious = alive && W.w < 3 && !unc && !carried;
  // consciente: se contorce, puxa os joelhos; inconsciente ou morto: imóvel
  float wr = conscious && !crawl ? sin(t * 1.6) * (.6 + .4 * sin(t * .37)) : 0.;
  float wid = ka.y == 8. ? ka.z : ka.y, wl = WL(wid);
  if (atlOn > .5 && AA < .02) { // de perto: arma largada desenhada; homem de armas caído desenhado inteiro
    if (!crawl && !carried) { vec2 wdir = dA(v * 6.28); if (dropped(p, vec2(.5 * (v - .5) * 2., .2 + v2 * .5), wdir, wid, ka.w > 0. && h1(seed * 3.) > .5 ? ka.w : 0.)) wid = 0.; }
    if (kb.w >= 3. && kb.y >= 2. && ka.w == 0.) {
      vec4 r = (!alive || unc) ? (v < .4 ? D1 : v < .75 ? D2 : D3) : carried ? W7 : crawl ? W5 : (alive && (bits & 4) != 0) ? W6 : W4;
      // mesma escala do homem em pé (ombros ~.6 m, corpo ~1,6 m); de costas = caiu para trás: cabeça para trás, pés onde estava; de bruços = caiu para a frente
      bool back = r == D1 || r == W4; vec2 S = vec2(r.z - r.x, r.w - r.y) * 6.2, u = dA(wr * .07) * (back ? -1. : 1.); LY = 6.; SHD = alive ? 1. : .8;
      PF(p, vec2(0., (back ? -.3 : r == D3 ? 0. : .25) + (crawl ? .06 * sin(t * 3.) : 0.)), u, S, r); LY = 0.; SHD = 1.;
      if (W.x >= 2) { float m = vn(p * 10. + seed * 23.); L(max(sE(p - vec2(0., .1), vec2(.2, .3)), ((W.x >= 3 ? .4 : .58) - m) * .12), BLOOD); }
      arrowsIn(p - vec2(0., .1), W.z, seed, .18); return; }
    setCL(ka, kb, false); if (CL == 1 || CL == 5) { SPR = false; CL = 0; } } // outras classes: caído montado com as peças da própria classe
  bool cls = SPR && CL >= 2 && CL <= 4;
  if (!crawl && !carried && wid > 0.) { vec2 wdir = dA(v * 6.28); weapon(p, vec2(.5 * (v - .5) * 2., .2 + v2 * .5) - wdir * wl * .5, wdir, wl, wid, 1.); }
  if (kb.x > 0.) L(sE(R2(p - vec2(-.55, -.1 + v2 * .3), v * 3.), vec2(.24, .15 + kb.x * .04)), cTab * .7);
  float sp = .08 + .15 * v2, kL = max(wr, 0.) * .3, kR = max(-wr, 0.) * .3, drag = crawl ? sin(t * 3.) * .12 : 0.;
  if (crawl) { kL = max(0., sin(t * 3.)) * .45; kR = max(0., -sin(t * 3.)) * .45; drag = 0.; } // rastejando: puxa um joelho, depois o outro
  vec3 leg = cls ? mix(cTab, BOOT, .55) : BOOT * 1.2; vec2 fL = vec2(-.12 - sp + kL * .4, -.9 + kL + drag), fR = vec2(.12 + sp - kR * .4, -.9 + kR - drag);
  limb2(p, vec2(-.1, -.15), fL, .4, .07, vec2(-1., 0.), leg);
  limb2(p, vec2(.1, -.15), fR, .4, .07, vec2(1., 0.), (W.y & 1) != 0 ? mix(leg, BLOOD, .55) : leg);
  if (cls) { // botas, gibão inteiro da classe (o cinza pega a cor do lado)
    vec2 dl = normalize(fL - vec2(-.1, -.15)), dr = normalize(fR - vec2(.1, -.15));
    Pup(p, fL - dl * .07, dl, .27, .1, CP[CI]); Pup(p, fR - dr * .07, dr, .27, .1, CP[CI]);
    L(sE(p - vec2(0., .1), vec2(.15, .27)), cTab);
    vec4 r = CL == 2 ? TE : CL == 3 ? TFR : TX; float tw = .5, th = tw * (r.w - r.y) / (r.z - r.x);
    LY = 6.; PT(vec2(.5 + p.x / tw, .5 - (p.y - .13) / th), r, cTab * 1.25, vec3(alive ? 1. : .8)); LY = float(CI);
  } else {
  L(sE(p - vec2(0., .12), vec2(.23, .35)), cArm);
  L(sE(p - vec2(0., .1), vec2(.15, .27)), cTab); }
  if (W.x >= 2) { float m = vn(p * 10. + seed * 23.); L(max(sE(p - vec2(0., .1), vec2(.22, .34)), ((W.x >= 3 ? .4 : .58) - m) * .12), BLOOD); }
  vec2 hl, hr;
  if (crawl) { float c = sin(t * 3.); hl = vec2(-.28, .55 + .35 * max(0., c)); hr = vec2(.28, .55 + .35 * max(0., -c)); }
  else if (v < .33) { hl = vec2(-.3, .75); hr = vec2(.32, .7 + .06 * wr); }
  else if (v < .66) { hl = vec2(-.55, .3 + .1 * wr); hr = vec2(.5, .38); }
  else { hl = vec2(-.32, -.15 + .08 * wr); hr = vec2(.3, -.12); }
  if (alive && (bits & 4) != 0 && !unc) { hl = vec2(-.26, .45); hr = vec2(.26, .45); } // tentando se levantar
  if (carried) { hl = vec2(-.13, .98); hr = vec2(.13, .98); } // puxado pelos braços
  arm(p, vec2(-.2, .36), hl, kb.w >= 3., false); arm(p, vec2(.2, .36), hr, kb.w >= 3., (W.y & 2) != 0);
  headF(p - vec2(0., .6 + .03 * wr), (X2.x & 2) != 0 ? 0. : kb.y, bits & 96, TC[I.z]);
  arrowsIn(p - vec2(0., .1), W.z, seed, .18); SPR = false; CL = 0; LY = 0.;
}
void horseDead(vec2 p, float seed, vec4 kc) {
  vec3 c = cHorse; float v = h1(seed * 4.1);
  if (atlOn > .5 && AA < .025) { LY = 5.; // de perto: cavalo caído de lado (cabeça para a frente, patas para +x)
    if (kc.y == 0. && v > .5) { LY = 6.; PT(vec2(.5 - p.y / 2.5, .5 + (p.x - .15) / 1.47), HD2, vec3(1.), -cHorse); }
    else PT(vec2(.5 - p.y / 2.5, .5 + (p.x - .22) / 1.23), kc.y > 0. ? HDEADC : HDEAD, cTab * 1.1, -cHorse); LY = 0.;
    arrowsIn(p, W.z, seed, .35); return; }
  L(sC(p, vec2(.25, .5), vec2(.95, .72), .07), c * .8); L(sC(p, vec2(.25, .32), vec2(.92, .2 + v * .2), .07), c * .8);
  L(sC(p, vec2(.25, -.55), vec2(.97, -.42), .075), c * .8); L(sC(p, vec2(.25, -.72), vec2(.9, -.98), .075), c * .8);
  L(sC(p, vec2(0., -.95), vec2(.12, -1.45), .05), cHair * .5);
  if (kc.y > 0.) { L(sE(p, vec2(.53, 1.02)), GOLD * .6); L(sE(p, vec2(.5, .99)), cTab * .85); }
  else { L(sE(p, vec2(.48, 1.)), c); L(sE(p - vec2(.18, 0.), vec2(.16, .75)), c * 1.15); }
  L(sC(p, vec2(0., .8), vec2(-.25, 1.3), .14), c);
  L(sE(R2(p - vec2(-.33, 1.48), .5), vec2(.1, .22)), c);
  arrowsIn(p, W.z, seed, .35);
}
// caído de costas (desenho do homem de armas) cai para trás; o resto cai para a frente
float fallDir(bool alive, float seed, vec4 ka, vec4 kb) { return atlOn > .5 && AA < .02 && kb.w >= 3. && kb.y >= 2. && ka.w == 0. && (alive || h1(seed * 5.7) < .4) ? -1. : 1.; }
// deitado: o desenho do homem de armas já tem os pés onde ele estava; o feito por fórmula é centrado e vai meio metro para o lado da queda
float lieShift(float dir, vec4 ka, vec4 kb) { return atlOn > .5 && AA < .02 && kb.w >= 3. && kb.y >= 2. && ka.w == 0. ? 0. : .45 * dir; }
void main() {
  if (detail < .5) { o = vec4(cDot, 1.); return; }
  AA = aa * 1.1; acc = vec4(0.); SHA = 1e5; LD = -normalize(SO + vec2(1e-5));
  int st = I.x, kit = I.y, bits = I.w;
  vec4 ka = KA[kit], kb = KB[kit], kc = KC[kit];
  float ph = F.x, kind = F.y, spd = F.z, seed = F.w;
  // cada desenho tem uma só chamada (o compilador copia a função inteira a cada chamada)
  int mst = st, mb = bits; float mph = ph, mkind = kind, mspd = spd, dir = 1., w = 1.; vec2 mp = lp; bool mOn = false, doMan = false, doLie = false, doKneel = false;
  if (st == 9) horseDead(lp, seed, kc);
  else if (st == 8 || st == 6) {
    if (st == 6 && (bits & 4) != 0 && kind == 3. && ph > .55) doKneel = true;
    else { doLie = true; dir = fallDir(st == 6, seed, ka, kb);
      if (FA < .8) { // queda em 0,8 s: o corpo tomba sobre os pés (vista de cima: cabeça e ombros se afastam dos pés), acelerando; no fim vira o desenho de deitado
        float u = clamp(FA / .8, 0., 1.), th = 1.5708 * u * u; FALLU = max(u, .001); LEAN = vec2(0., dir * sin(th)); FALLC = cos(th);
        doMan = true; mp = lp + vec2(0., dir * .5 * smoothstep(0., 1., u)); mst = 0; mb = bits & ~17; mph = 0.; mkind = 0.; mspd = 0.; w = smoothstep(.7, 1., u); } } // os pés escorregam para trás
  }
  else if (st == 7) { if ((X2.x & 16) != 0 && spd > .3) { doMan = true; mph = 0.; mkind = 0.; } else doKneel = true; }
  else if ((bits & 2) != 0) { float rr = X3.x == 2 ? sin(3.14159 * float(X3.y) / 255.) : 0.; horse(lp, spd, seed, bits, kc, rr); doMan = true; mOn = true; mp = lp - vec2(0., -.12 - .18 * rr); }
  else doMan = true;
  if (doKneel) kneel(lp, st == 7, bits, seed, ka, kb);
  if (doMan) { man(mp, mst, mb, mph, mkind, mspd, seed, ka, kb, mOn); FALLU = 0.; LEAN = vec2(0.); FALLC = 1.; }
  if (doLie && w > 0.) { vec4 a0 = acc; acc = vec4(0.); lying(lp - vec2(0., lieShift(dir, ka, kb)), st == 6, st == 8 ? 0 : bits, st == 8 ? 0. : ph, st == 8 ? 0. : kind, seed, ka, kb); acc = mix(a0, acc, w); }
  // sombra no mesmo passo: forma simples deslocada para o lado oposto ao sol
  vec2 q = lp - SO; float sd;
  if (st == 9) sd = sE(q, vec2(.55, 1.05));
  else if (st == 6 || st == 8) { sd = sE(q - vec2(0., .1 + lieShift(dir, ka, kb)), vec2(.3, .85)); if (FA < .8) sd = mix(SHA, sd, w); }
  else if (st == 7) sd = sE(q, vec2(.27, .32));
  else if ((bits & 2) != 0) sd = sE(q - vec2(0., -.05), vec2(.42, 1.1));
  else sd = SHA < 1e4 ? SHA : min(sE(q, vec2(.28, .17)), sD(q - vec2(0., .03), .13)); // em pé: sombra de cada parte (man)
  float sa = clamp(.5 - sd / AA, 0., 1.) * (st >= 8 ? .15 : .3);
  if (acc.a < .004 && sa < .004) discard;
  vec4 body = vec4(0.);
  if (acc.a > .004) {
    // de longe a cor do estado (time, fuga, pânico, escolhido) domina; de perto aparecem os detalhes
    float k = 1. - .72 * smoothstep(6., 28., 1. / aa) - .2 * smoothstep(40., 90., 1. / aa); // bem de perto quase sem tinta: o tabardo já mostra o lado
    vec3 base = acc.rgb / acc.a; float lu = dot(base, vec3(.3, .59, .11));
    body = vec4(mix(base, cDot * (.45 + 1.1 * lu), k) * acc.a, acc.a);
  }
  o = body + vec4(0., 0., 0., sa) * (1. - body.a);
}`;

  // sangue no chão: cada evento soma quantidade (R) e umidade (G); a umidade cai com o tempo (seca, escurece)
  const SVS = `#version 300 es
precision highp float;
layout(location=0) in vec4 a; layout(location=1) in float k;
uniform vec4 bb; uniform float tx;
out vec2 q; flat out float kd; flat out float sc; flat out float sd;
void main() {
  vec2 cr = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2. - 1.;
  float s = a.w; vec2 d = vec2(cos(a.z), sin(a.z)), r = vec2(-d.y, d.x);
  vec2 ex = k < .5 ? vec2(s * .7, s * 1.3) : vec2(s);
  vec2 e2 = max(ex, vec2(tx * 1.3));
  sc = (ex.x * ex.y) / (e2.x * e2.y); kd = k; sd = fract(sin(dot(a.xy, vec2(12.9898, 78.233))) * 43758.5453);
  q = cr * e2 / ex;
  vec2 w = a.xy + r * cr.x * e2.x + d * (cr.y * e2.y + (k < .5 ? s * .9 : 0.));
  gl_Position = vec4((w - bb.xy) / bb.zw * 2. - 1., 0., 1.);
}`;
  const SFS = `#version 300 es
precision highp float;
in vec2 q; flat in float kd; flat in float sc; flat in float sd; out vec4 o;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  float a;
  if (kd < .5) { // respingo: mancha na origem e gotas na direção do golpe
    float core = 1. - smoothstep(.25, .6, length(vec2(q.x * 1.4, q.y + .6)));
    float drops = step(.62, h(floor(q * 4.) + sd * 17.)) * (1. - smoothstep(.4, 1., abs(q.x))) * (1. - smoothstep(.7, 1., q.y));
    a = max(core, drops * .8) * .38;
  } else { float r = length(q) + (h(floor(q * 3.) + sd * 9.) - .5) * .35; a = (1. - smoothstep(.55, 1., r)) * (kd < 1.5 ? .35 : .45); }
  a *= sc;
  o = vec4(a, a, 0., 0.);
}`;
  // estacas: fincadas inclinadas, ponta afiada voltada para o inimigo
  const KVS = `#version 300 es
precision highp float;
layout(location=0) in vec4 a;
uniform vec2 cam, res; uniform float z, dpr, pass;
out vec2 q;
void main() {
  vec2 cr = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  float pxm = z * dpr, big = max(1., 1.6 / (pxm * .12));
  q = vec2(mix(-.12, .12, cr.x) * big, mix(-.15, 1.05, cr.y));
  vec2 f = a.zw, r = vec2(-f.y, f.x);
  vec2 w = a.xy + r * q.x + f * q.y + (pass < .5 ? vec2(.2, .28) : vec2(0.));
  vec2 sc = (w - cam) * pxm; gl_Position = vec4(2. * sc.x / res.x, -2. * sc.y / res.y, 0., 1.);
}`;
  const KFS = `#version 300 es
precision highp float;
in vec2 q; uniform float pass, aa; out vec4 o;
void main() {
  float y = clamp(q.y, 0., .9), r = .045 * (1. - smoothstep(.55, .9, q.y)) + .006;
  float d = length(vec2(q.x, q.y - y)) - r;
  float a = clamp(.5 - d / max(aa, .02), 0., 1.);
  if (a < .01) discard;
  vec3 c = mix(vec3(.33, .23, .13), vec3(.7, .6, .45), smoothstep(.6, .85, q.y));
  o = pass < .5 ? vec4(0., 0., 0., a * .3) : vec4(c * a, a);
}`;
  // flechas: no ar (com sombra deslocada pela altura) e cravadas no chão, apontando para quem atirou
  const AVS = `#version 300 es
precision highp float;
layout(location=0) in vec4 a;
uniform vec2 cam, res; uniform float z, dpr, pass, stuck;
out vec2 q;
void main() {
  vec2 cr = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  float pxm = z * dpr, wd = max(.06, 1.4 / pxm), ln = stuck > .5 ? .42 : .8;
  q = vec2(mix(-1., 1., cr.x), mix(0., 1., cr.y));
  vec2 f = vec2(cos(a.z), sin(a.z)), r = vec2(-f.y, f.x);
  vec2 lp = vec2(q.x * wd, (stuck > .5 ? -q.y : q.y - .5) * ln);
  vec2 sh = pass < .5 ? (stuck > .5 ? vec2(.16, .22) : vec2(.35, .45) * a.w) : vec2(0.);
  vec2 w = a.xy + r * lp.x + f * lp.y + sh;
  vec2 sc = (w - cam) * pxm; gl_Position = vec4(2. * sc.x / res.x, -2. * sc.y / res.y, 0., 1.);
}`;
  const AFS = `#version 300 es
precision highp float;
in vec2 q; uniform float pass, aa, stuck, detail; out vec4 o;
void main() {
  float x = abs(q.x), y = q.y;
  float shaft = 1. - smoothstep(.25, .6, x);
  float fl = (stuck > .5 ? step(.7, y) : step(y, .22)) * (1. - smoothstep(.55, 1., x));
  float a = max(shaft, fl * detail);
  if (a < .02) discard;
  vec3 c = fl * detail > shaft * .5 && x > .3 ? vec3(.68, .64, .56) : (stuck < .5 && y > .9 ? vec3(.6, .62, .64) : vec3(.3, .23, .14));
  if (stuck > .5) a *= .85;
  o = pass < .5 ? vec4(0., 0., 0., a * .25) : vec4(c * a, a);
}`;
  // sangue de perto: cada evento vira um decalque desenhado (img/sangue.png, grade 6×5 de 170 px).
  // golpe forte: jato no sentido do golpe, que se abre em 1/4 s; golpe médio: estouro; leve e gotejar: gotas (paradas, acumulam numa mancha);
  // queda ou morte: poça que cresce por 45 s. Fresco é vermelho vivo; seca e escurece em 2 a 3 min.
  const GVS = `#version 300 es
precision highp float;
layout(location=0) in vec4 a; layout(location=1) in vec4 b;
uniform vec2 cam, res; uniform float z, dpr, T;
out vec2 uv; flat out float age;
void main() {
  vec2 cr = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2. - 1.;
  float k = b.x, sd = b.z, s = a.w, S, rot = sd * 6.2832; age = max(T - b.y, 0.); vec2 cell, org = vec2(0.);
  if (k < .5) {
    if (s > 1.) { cell = vec2(floor(sd * 4.99), 4.); S = 1.4 * s * (.3 + .7 * smoothstep(0., .25, age)); rot = a.z - .7854; org = vec2(-.78); }
    else if (s > .5) { cell = vec2(floor(sd * 5.99), 1.); S = 1.1 * s * (.45 + .55 * smoothstep(0., .15, age)); }
    else { cell = vec2(floor(sd * 5.99), 0.); S = s + .2; }
  } else if (k < 1.5) { cell = vec2(floor(sd * 5.99), 0.); S = 2.2 * s + .1; }
  else { cell = vec2(floor(sd * 4.99), 3.); S = 1.9 * s * (.3 + .7 * smoothstep(0., 45., age)); }
  float c = cos(rot), si = sin(rot); vec2 l = (cr - org) * S * .5;
  vec2 w = a.xy + vec2(c * l.x - si * l.y, si * l.x + c * l.y);
  uv = (cell + vec2(.5 + cr.x * .5, .5 - cr.y * .5)) * (170. / 1024.);
  vec2 sc = (w - cam) * z * dpr; gl_Position = vec4(2. * sc.x / res.x, -2. * sc.y / res.y, 0., 1.);
}`;
  const GFS = `#version 300 es
precision highp float;
uniform sampler2D SG; uniform float fz; in vec2 uv; flat in float age; out vec4 o;
void main() { vec4 c = texture(SG, uv); float dry = smoothstep(6., 160., age);
  c.rgb *= mix(vec3(1.12, 1., 1.), vec3(.48, .38, .36), dry); o = c * fz * mix(1., .85, dry); }`;
  const DVS = `#version 300 es
void main() { vec2 v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(v * 2. - 1., 0., 1.); }`;
  const DFS = `#version 300 es
precision mediump float; uniform vec4 c; out vec4 o; void main() { o = c; }`;

  function prog(vs, fs, names) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const loc = {}; for (const n of names) loc[n] = gl.getUniformLocation(p, n); return { p, loc };
  }
  const SP = prog(VS, FS, ['cam', 'res', 'z', 'dpr', 'al', 'T', 'fdt', 'pass', 'detail', 'corpse', 'layer', 'KA', 'KB', 'KC', 'TC', 'aa', 'ATL', 'atlOn']);
  // peças desenhadas: uma camada de 1024×1024 por classe (o homem de armas, 1024×512, ocupa a metade de cima da camada 0)
  const ATLS = ['homem_de_armas', 'arqueiro_ingles', 'arqueiro_frances', 'besteiro', 'cavaleiro', 'cavalo', 'poses'];
  const atl = { tex: gl.createTexture(), ok: 0 }, sang = { tex: gl.createTexture(), ok: 0 };
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, atl.tex); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 11, gl.RGBA8, 1024, 1024, ATLS.length);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  { let left = ATLS.length; ATLS.forEach((n, i) => { const im = new Image(); im.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, atl.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, im.width, im.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      if (--left === 0) { gl.generateMipmap(gl.TEXTURE_2D_ARRAY); atl.ok = 1; } }; im.src = 'img/' + n + '.png'; }); }
  { const im = new Image(); im.onload = () => { gl.bindTexture(gl.TEXTURE_2D, sang.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); sang.ok = 1; };
    im.src = 'img/sangue.png'; }
  const BP = prog(SVS, SFS, ['bb', 'tx']);
  const GP = prog(GVS, GFS, ['cam', 'res', 'z', 'dpr', 'T', 'SG', 'fz']);
  const GMAX = 65536, decB = gl.createBuffer(), GVAO = gl.createVertexArray(); let gHead = 0, gCount = 0;
  gl.bindBuffer(gl.ARRAY_BUFFER, decB); gl.bufferData(gl.ARRAY_BUFFER, GMAX * 32, gl.DYNAMIC_DRAW);
  gl.bindVertexArray(GVAO); for (const l of [0, 1]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, l * 16); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null);
  const DP = prog(DVS, DFS, ['c']);
  const KP = prog(KVS, KFS, ['cam', 'res', 'z', 'dpr', 'pass', 'aa']);
  const AP = prog(AVS, AFS, ['cam', 'res', 'z', 'dpr', 'pass', 'aa', 'stuck', 'detail']);
  const arB = gl.createBuffer(), saB = gl.createBuffer(), ARVAO = gl.createVertexArray(), SAVAO = gl.createVertexArray(); let acount = 0, sacount = 0;
  for (const [v, b] of [[ARVAO, arB], [SAVAO, saB]]) { gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(0); gl.vertexAttribDivisor(0, 1); }
  gl.bindVertexArray(ARVAO); gl.bindBuffer(gl.ARRAY_BUFFER, arB); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  const stkB = gl.createBuffer(), KVAO = gl.createVertexArray(); let scount = 0;
  const WID = { espada: 1, espada_curta: 2, lanca: 3, machado: 4, acha: 5, maca: 6, malho: 7, lanca_montada: 8 };
  const MID = { arco_longo: 1, arco_curto: 2, besta: 3, dardo: 4 };

  let N = 0, KA = new Float32Array(64), KB = new Float32Array(64), KC = new Float32Array(64), TCc = new Float32Array(6);
  const posA = gl.createBuffer(), posB = gl.createBuffer(), aniB = gl.createBuffer(), statB = gl.createBuffer(), corP = gl.createBuffer(), corD = gl.createBuffer(), corT = gl.createBuffer(), bevB = gl.createBuffer();
  const VAO = gl.createVertexArray(), CVAO = gl.createVertexArray(), BVAO = gl.createVertexArray(), EMPTY = gl.createVertexArray();
  let prev = posA, cur = posB, have = 0, ccount = 0, tPrev = 0, tCur = 0;
  let blood = null, dryAt = 20;
  // mensageiros: cavaleiros de verdade, desenhados como os demais
  const mP0 = gl.createBuffer(), mP1 = gl.createBuffer(), mAn = gl.createBuffer(), mSt = gl.createBuffer(), MVAO = gl.createVertexArray();
  let mcount = 0, mPrev = new Map();
  gl.bindVertexArray(MVAO);
  for (const [loc, b, n, fl] of [[0, mP0, 2, 1], [1, mP1, 2, 1]]) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(loc, 1); }
  gl.bindBuffer(gl.ARRAY_BUFFER, mAn); gl.enableVertexAttribArray(2); gl.vertexAttribIPointer(2, 4, gl.UNSIGNED_BYTE, 8, 0); gl.vertexAttribDivisor(2, 1);
  gl.enableVertexAttribArray(4); gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_BYTE, 8, 4); gl.vertexAttribDivisor(4, 1);
  gl.bindBuffer(gl.ARRAY_BUFFER, mSt); gl.enableVertexAttribArray(3); gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_BYTE, 0, 0); gl.vertexAttribDivisor(3, 1);
  gl.bindVertexArray(null);
  function messengers(list) {
    const n = list.length; mcount = n; const next = new Map(); if (!n) { mPrev = next; return; }
    const a0 = new Float32Array(n * 2), a1 = new Float32Array(n * 2), an = new Uint8Array(n * 8), st = new Uint8Array(n * 4);
    list.forEach((m, k) => {
      const pv = mPrev.get(m[4]); a1[k * 2] = m[0]; a1[k * 2 + 1] = m[1]; a0[k * 2] = pv ? pv[0] : m[0]; a0[k * 2 + 1] = pv ? pv[1] : m[1]; next.set(m[4], [m[0], m[1]]);
      an[k * 8] = ((Math.round(m[3] * 40.743665) % 256) + 256) % 256; an[k * 8 + 1] = 16; st[k * 4] = m[2]; st[k * 4 + 1] = m[5]; st[k * 4 + 2] = 1; st[k * 4 + 3] = (m[4] * 37) & 255;
    });
    mPrev = next;
    for (const [b, d] of [[mP0, a0], [mP1, a1], [mAn, an], [mSt, st]]) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STREAM_DRAW); }
  }

  function bindPos() {
    gl.bindVertexArray(VAO);
    gl.bindBuffer(gl.ARRAY_BUFFER, prev); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, cur); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, aniB); gl.enableVertexAttribArray(2); gl.vertexAttribIPointer(2, 4, gl.UNSIGNED_BYTE, 16, 0); gl.vertexAttribDivisor(2, 1);
    gl.enableVertexAttribArray(4); gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_BYTE, 16, 4); gl.vertexAttribDivisor(4, 1);
    gl.enableVertexAttribArray(5); gl.vertexAttribIPointer(5, 4, gl.UNSIGNED_BYTE, 16, 8); gl.vertexAttribDivisor(5, 1);
    gl.enableVertexAttribArray(6); gl.vertexAttribIPointer(6, 4, gl.UNSIGNED_BYTE, 16, 12); gl.vertexAttribDivisor(6, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, statB); gl.enableVertexAttribArray(3); gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_BYTE, 0, 0); gl.vertexAttribDivisor(3, 1);
    gl.bindVertexArray(null);
  }
  function init(m, teams) {
    N = m.N; have = 0; ccount = 0; dryAt = 20; scount = 0; acount = 0; sacount = 0; mcount = 0; mPrev = new Map(); gHead = gCount = 0;
    gl.bindBuffer(gl.ARRAY_BUFFER, saB); gl.bufferData(gl.ARRAY_BUFFER, 65536 * 16, gl.DYNAMIC_DRAW);
    gl.bindVertexArray(SAVAO); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    for (const b of [posA, posB]) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, N * 8, gl.DYNAMIC_DRAW); }
    gl.bindBuffer(gl.ARRAY_BUFFER, aniB); gl.bufferData(gl.ARRAY_BUFFER, N * 16, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, statB); gl.bufferData(gl.ARRAY_BUFFER, m.stat, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, corP); gl.bufferData(gl.ARRAY_BUFFER, N * 16, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, corD); gl.bufferData(gl.ARRAY_BUFFER, N * 8, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, corT); gl.bufferData(gl.ARRAY_BUFFER, N * 8, gl.DYNAMIC_DRAW); // hora em que cada morto apareceu (animação da queda)
    gl.bindVertexArray(CVAO);
    gl.bindBuffer(gl.ARRAY_BUFFER, corP); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 1);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, corD); gl.enableVertexAttribArray(2); gl.vertexAttribIPointer(2, 4, gl.UNSIGNED_BYTE, 0, 0); gl.vertexAttribDivisor(2, 1);
    gl.disableVertexAttribArray(3); gl.disableVertexAttribArray(4); gl.disableVertexAttribArray(5); gl.disableVertexAttribArray(6);
    gl.bindBuffer(gl.ARRAY_BUFFER, corT); gl.enableVertexAttribArray(7); gl.vertexAttribPointer(7, 1, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(7, 1);
    gl.bindVertexArray(BVAO);
    gl.bindBuffer(gl.ARRAY_BUFFER, bevB); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(0, 1);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(1, 1);
    gl.bindVertexArray(null);
    KA.fill(0); KB.fill(0); KC.fill(0);
    m.kitVis.forEach((k, i) => { if (i >= 16) return;
      KA.set([k.type, WID[k.w] || 1, WID[k.w2] || WID[k.w] || 1, MID[k.mis] || 0], i * 4);
      KB.set([k.shield, k.head, k.torso, k.limb], i * 4); KC.set([k.horse, k.harm, 0, 0], i * 4); });
    teams.forEach((t, i) => TCc.set(t.cor.map(v => v / 255), i * 3));
    // textura do sangue: só a área onde se luta, com o maior detalhe que cabe
    const zs = m.deployZones, x0 = Math.max(-m.W2, Math.min(zs[0].x0, zs[1].x0) - 100), x1 = Math.min(m.W2, Math.max(zs[0].x1, zs[1].x1) + 100);
    const y0 = Math.max(-m.H2, Math.min(zs[0].y0, zs[1].y0) - 100), y1 = Math.min(m.H2, Math.max(zs[0].y1, zs[1].y1) + 100);
    const w = x1 - x0, h = y1 - y0, mx = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)), tx = Math.max(.3, w / mx, h / mx, Math.sqrt(w * h / 8e6));
    const TW = Math.ceil(w / tx), TH = Math.ceil(h / tx);
    if (!blood) { blood = { tex: gl.createTexture(), fbo: gl.createFramebuffer() }; }
    gl.bindTexture(gl.TEXTURE_2D, blood.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, TW, TH, 0, gl.RG, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, blood.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, blood.tex, 0);
    gl.viewport(0, 0, TW, TH); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    Object.assign(blood, { x0, y0, w: TW * tx, h: TH * tx, TW, TH, tx });
  }
  function frame(m) {
    const t = prev; prev = cur; cur = t;
    gl.bindBuffer(gl.ARRAY_BUFFER, cur); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.pos);
    if (!have) { gl.bindBuffer(gl.ARRAY_BUFFER, prev); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.pos); tPrev = m.time - 1 / 30; } else tPrev = tCur;
    tCur = m.time; have = 1;
    gl.bindBuffer(gl.ARRAY_BUFFER, aniB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.ani);
    messengers(m.msgs || []);
    bindPos();
    if (m.cp.length) { gl.bindBuffer(gl.ARRAY_BUFFER, corP); gl.bufferSubData(gl.ARRAY_BUFFER, m.cFrom * 8, m.cp); gl.bindBuffer(gl.ARRAY_BUFFER, corD); gl.bufferSubData(gl.ARRAY_BUFFER, m.cFrom * 4, m.cc);
      const nc = m.cp.length / 2; gl.bindBuffer(gl.ARRAY_BUFFER, corT); gl.bufferSubData(gl.ARRAY_BUFFER, m.cFrom * 4, new Float32Array(nc).fill(have ? m.time : -99)); ccount = m.cFrom + nc; }
    acount = m.arr.length / 4; if (acount) { gl.bindBuffer(gl.ARRAY_BUFFER, arB); gl.bufferData(gl.ARRAY_BUFFER, m.arr, gl.STREAM_DRAW); }
    if (m.sa && m.sa.length) { const k = m.sa.length / 3, d = new Float32Array(k * 4); for (let i = 0; i < k; i++) { d[i * 4] = m.sa[i * 3]; d[i * 4 + 1] = m.sa[i * 3 + 1]; d[i * 4 + 2] = m.sa[i * 3 + 2]; }
      if (sacount + k <= 65536) { gl.bindBuffer(gl.ARRAY_BUFFER, saB); gl.bufferSubData(gl.ARRAY_BUFFER, sacount * 16, d); sacount += k; } }
    const n = m.blood ? m.blood.length / 5 : 0;
    if (n) { // decalques: anel que guarda os últimos 65536 (os mais antigos continuam na textura do chão)
      const d = new Float32Array(n * 8);
      for (let i = 0; i < n; i++) { for (let j = 0; j < 4; j++) d[i * 8 + j] = m.blood[i * 5 + j]; d[i * 8 + 4] = m.blood[i * 5 + 4]; d[i * 8 + 5] = m.time; d[i * 8 + 6] = Math.random(); }
      gl.bindBuffer(gl.ARRAY_BUFFER, decB);
      for (let o = 0; o < n;) { const k = Math.min(n - o, GMAX - gHead); gl.bufferSubData(gl.ARRAY_BUFFER, gHead * 32, d, o * 8, k * 8); gHead = (gHead + k) % GMAX; o += k; }
      gCount = Math.min(GMAX, gCount + n);
    }
    if (n && blood) {
      gl.bindBuffer(gl.ARRAY_BUFFER, bevB); gl.bufferData(gl.ARRAY_BUFFER, m.blood, gl.STREAM_DRAW);
      gl.bindFramebuffer(gl.FRAMEBUFFER, blood.fbo); gl.viewport(0, 0, blood.TW, blood.TH);
      gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(BP.p); gl.uniform4f(BP.loc.bb, blood.x0, blood.y0, blood.w, blood.h); gl.uniform1f(BP.loc.tx, blood.tx);
      gl.bindVertexArray(BVAO); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    if (blood && m.time > dryAt) { // seca: a umidade cai cerca de 6% a cada 20 s de batalha
      dryAt = m.time + 20;
      gl.bindFramebuffer(gl.FRAMEBUFFER, blood.fbo); gl.viewport(0, 0, blood.TW, blood.TH);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.useProgram(DP.p); gl.uniform4f(DP.loc.c, 1, .94, 1, 1);
      gl.bindVertexArray(EMPTY); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
  }
  function arrows(vao, n, stuck, cam, z, dpr, w, h, detail) {
    const L = AP.loc; gl.useProgram(AP.p); gl.uniform2f(L.cam, cam.x, cam.y); gl.uniform2f(L.res, w, h); gl.uniform1f(L.z, z); gl.uniform1f(L.dpr, dpr);
    gl.uniform1f(L.aa, 1 / (z * dpr)); gl.uniform1f(L.stuck, stuck); gl.uniform1f(L.detail, detail); gl.bindVertexArray(vao);
    if (detail) { gl.uniform1f(L.pass, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
    gl.uniform1f(L.pass, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }
  function stakes(p) {
    gl.bindBuffer(gl.ARRAY_BUFFER, stkB); gl.bufferData(gl.ARRAY_BUFFER, p, gl.STATIC_DRAW); scount = p.length / 4;
    gl.bindVertexArray(KVAO); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 1); gl.bindVertexArray(null);
  }
  function common(cam, z, dpr, w, h, al, pass, detail, corpse) {
    const L = SP.loc; gl.useProgram(SP.p);
    gl.uniform2f(L.cam, cam.x, cam.y); gl.uniform2f(L.res, w, h); gl.uniform1f(L.z, z); gl.uniform1f(L.dpr, dpr); gl.uniform1f(L.al, al);
    gl.uniform1f(L.T, tPrev + (tCur - tPrev) * al); gl.uniform1f(L.fdt, Math.max(.001, tCur - tPrev)); gl.uniform1f(L.pass, pass); gl.uniform1f(L.detail, detail); gl.uniform1f(L.corpse, corpse); gl.uniform1f(L.layer, -1);
    gl.uniform4fv(L.KA, KA); gl.uniform4fv(L.KB, KB); gl.uniform4fv(L.KC, KC); gl.uniform3fv(L.TC, TCc); gl.uniform1f(L.aa, 1 / (z * dpr));
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, atl.tex); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(L.ATL, 1); gl.uniform1f(L.atlOn, atl.ok);
  }
  // desenha mortos, sombras e vivos; com poucos pixels por metro, volta ao ponto colorido de antes
  function draw(cam, z, dpr, w, h, al) {
    if (!have) return;
    const detail = z * dpr >= 5 ? 1 : 0;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (gCount && sang.ok && z * dpr >= 3) {
      const L = GP.loc; gl.useProgram(GP.p); gl.uniform2f(L.cam, cam.x, cam.y); gl.uniform2f(L.res, w, h); gl.uniform1f(L.z, z); gl.uniform1f(L.dpr, dpr);
      gl.uniform1f(L.T, tPrev + (tCur - tPrev) * al); gl.uniform1f(L.fz, Math.min(1, (z * dpr - 3) / 4));
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, sang.tex); gl.uniform1i(L.SG, 3); gl.activeTexture(gl.TEXTURE0);
      gl.bindVertexArray(GVAO); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, gCount);
    }
    if (ccount) { common(cam, z, dpr, w, h, 1, 1, detail, 1); gl.bindVertexArray(CVAO); gl.vertexAttribI4ui(3, 0, 0, 0, 0); gl.vertexAttribI4ui(4, 0, 0, 0, 0); gl.vertexAttribI4ui(5, 0, 0, 0, 255); gl.vertexAttribI4ui(6, 0, 0, 0, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ccount); }
    if (scount) {
      gl.useProgram(KP.p); gl.uniform2f(KP.loc.cam, cam.x, cam.y); gl.uniform2f(KP.loc.res, w, h); gl.uniform1f(KP.loc.z, z); gl.uniform1f(KP.loc.dpr, dpr); gl.uniform1f(KP.loc.aa, 1 / (z * dpr));
      gl.bindVertexArray(KVAO);
      if (detail) { gl.uniform1f(KP.loc.pass, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, scount); }
      gl.uniform1f(KP.loc.pass, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, scount);
    }
    if (sacount && z * dpr >= 2) arrows(SAVAO, sacount, 1, cam, z, dpr, w, h, detail);
    gl.bindVertexArray(VAO);
    common(cam, z, dpr, w, h, al, 1, detail, 0); // primeiro quem está no chão, depois quem está em pé: quem anda passa por cima de quem caiu
    gl.uniform1f(SP.loc.layer, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N); gl.uniform1f(SP.loc.layer, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N); gl.uniform1f(SP.loc.layer, -1);
    if (mcount) { gl.bindVertexArray(MVAO); gl.vertexAttribI4ui(5, 0, 0, 0, 255); gl.vertexAttribI4ui(6, 0, 0, 0, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, mcount); }
    if (acount) arrows(ARVAO, acount, 0, cam, z, dpr, w, h, detail);
    gl.bindVertexArray(null); gl.disable(gl.BLEND);
  }
  return { init, frame, draw, stakes, blood: () => blood };
}
