/* Hoste — página: escolha, posicionamento, desenho e controles. A simulação roda em js/sim.js. */
{
const $ = s => document.querySelector(s);
const D = HOSTE_DATA;
const fmt = n => Math.round(n).toLocaleString('pt-BR');
const pc = v => Math.round(v * 100);
const c01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cv = $('#gl'), ov = $('#ov'), ctx = ov.getContext('2d');
const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) { document.body.insertAdjacentHTML('beforeend', '<p style="position:fixed;inset:0;display:grid;place-items:center;color:#b4ad97">Este navegador não tem WebGL2, que o jogo usa para desenhar os soldados.</p>'); throw new Error('sem webgl2'); }

/* ---------- simulação: worker, ou na própria página se o worker falhar ---------- */
let sim = null;
function startSim() {
  try { const w = new Worker('js/sim.js'); w.onmessage = e => onSim(e.data); w.onerror = () => { if (!simOk) fallback(); }; sim = { post: (m, t) => w.postMessage(m, t || []) }; }
  catch (e) { fallback(); }
}
let simOk = false;
function fallback() {
  if (sim && sim.local) return;
  const s = document.createElement('script'); s.src = 'js/sim.js';
  s.onload = () => { const core = createSim((m) => setTimeout(() => onSim(m), 0)); sim = { local: true, post: (m) => core.handle(m) }; if (pendingNew) sim.post(pendingNew); };
  document.body.appendChild(s);
}
let pendingNew = null;

/* ---------- estado vindo da simulação ---------- */
let N = 0, W2 = 800, H2 = 600, units = [], kits = [], teams = [], weather = null, zones = [], phase = 'setup', simTime = 0, over = false;
let posCur = null, tCur = 0, frameGap = 33, paused = false, speed = 1, showFear = false, fearVis = 0;
const sel = new Set();
const cam = { x: 0, y: 0, z: 1 };
let vw = innerWidth, vh = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
let simMs = 0, effSpeed = 1;

/* ---------- WebGL ---------- */
function prog(vs, fs, names) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const loc = {}; for (const n of names) loc[n] = gl.getUniformLocation(p, n); return { p, loc };
}
const PT = prog(`#version 300 es
layout(location=0) in vec2 p0;layout(location=2) in vec2 p1;layout(location=1) in vec4 c;
uniform vec2 cam,res;uniform float z,dpr,minp,al;out vec3 vc;out float vs;
void main(){if(c.a==0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;vc=vec3(0);vs=0.;return;}
vec2 p=mix(p0,p1,al);vec2 s=(p-cam)*z*dpr;gl_Position=vec4(2.*s.x/res.x,-2.*s.y/res.y,0,1);float ps=min(64.,max(minp*dpr,c.a*2.*z*dpr));gl_PointSize=ps;vs=ps;vc=c.rgb;}`,
`#version 300 es
precision mediump float;in vec3 vc;in float vs;out vec4 o;
void main(){vec2 q=abs(gl_PointCoord-.5);float e=max(q.x,q.y);o=vec4(vc*((vs>5.&&e>.5-1.1/vs)?.55:1.),1);}`, ['cam', 'res', 'z', 'dpr', 'minp', 'al']);
const GR = prog(`#version 300 es
void main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}`,
`#version 300 es
precision highp float;uniform vec2 cam,res,bnd,tsz,fsz;uniform float z,dpr,tc,fc,hr,showF,rain,fog;uniform sampler2D tt,ft,bt;uniform vec4 bb;out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int k=0;k<4;k++){v+=a*n(p);p=p*2.03+17.;a*=.5;}return v;}
void main(){vec2 f=gl_FragCoord.xy;vec2 w=cam+vec2(f.x-res.x*.5,res.y*.5-f.y)/(z*dpr);
vec2 uv=((w+bnd)/tc+.5)/tsz;vec4 T=texture(tt,uv);vec2 e=1./tsz;
float hl=texture(tt,uv-vec2(e.x,0)).r,hr2=texture(tt,uv+vec2(e.x,0)).r,hu=texture(tt,uv-vec2(0,e.y)).r,hd=texture(tt,uv+vec2(0,e.y)).r;
vec3 nm=normalize(vec3((hl-hr2)*hr/(2.*tc),(hu-hd)*hr/(2.*tc),1.));float lit=clamp(dot(nm,normalize(vec3(-.5,-.6,.9))),0.,1.);
float g=fbm(w*.0045),fine=n(w*.8);
vec3 c=mix(vec3(.17,.21,.105),vec3(.28,.32,.16),g);
c=mix(c,vec3(.24,.19,.12)*(1.+.08*n(w*.3)),T.g*.9);
float canopy=smoothstep(.35,.75,fbm(w*.09+3.));c=mix(c,mix(vec3(.07,.13,.06),vec3(.12,.2,.08),canopy),T.b);
float wa=T.a;c=mix(c,vec3(.16,.25,.3)+.04*n(w*.4),smoothstep(.6,.95,wa));c=mix(c,vec3(.3,.31,.26),smoothstep(.3,.5,wa)*(1.-smoothstep(.6,.95,wa)));
c*=.72+.42*lit;c*=1.+.08*smoothstep(1.5,6.,z)*(fine-.5);
if(rain>0.)c*=vec3(.86,.88,.92);
if(showF>0.){vec4 q=texture(ft,((w+bnd)/fc+1.5)/fsz);float hb=q.r*smoothstep(0.,.3,q.b),hrr=q.g*smoothstep(0.,.3,q.a),hh=max(hb,hrr);
 vec3 hc=mix(vec3(1.,.86,.25),vec3(.95,.2,.1),smoothstep(.3,.65,hh));hc=mix(hc,vec3(.8,.15,.75),smoothstep(.7,1.,hh));c=mix(c*(1.-.35*showF),hc,smoothstep(.06,.3,hh)*.82*showF);}
if(bb.z>0.){vec2 bu=(w-bb.xy)/bb.zw;if(bu.x>0.&&bu.y>0.&&bu.x<1.&&bu.y<1.){vec2 B=texture(bt,bu).rg;if(B.r>.015){
 float nb=n(w*7.)*.6+n(w*2.3)*.4,m=smoothstep(.1,.3,B.r+(nb-.5)*.16)*(rain>0.?.8:1.);
 vec3 bc=mix(vec3(.2,.075,.05),vec3(.42,.035,.03),clamp(B.g*1.6,0.,1.));bc*=1.-.3*smoothstep(.35,1.,B.r);bc=mix(bc,bc*.75,T.g*.6);
 bc+=.07*B.g*smoothstep(.65,.95,n(w*11.+5.))*smoothstep(4.,9.,z*dpr);c=mix(c,bc,m*.92);}}}
vec2 ob=max(abs(w)-bnd,0.);c=mix(c,c*.42,step(.001,ob.x+ob.y));
vec2 u2=f/res-.5;c*=1.-.45*dot(u2,u2);o=vec4(c,1);}`, ['cam', 'res', 'z', 'dpr', 'bnd', 'tsz', 'fsz', 'tc', 'fc', 'hr', 'showF', 'rain', 'fog', 'tt', 'ft', 'bt', 'bb']);
const FOGP = prog(`#version 300 es
void main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}`,
`#version 300 es
precision mediump float;uniform float a;uniform vec2 res;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/res-.5;o=vec4(.62,.64,.6,a*(.75+.5*dot(u,u)));}`, ['a', 'res']);
const arrB = gl.createBuffer(), stkB = gl.createBuffer();
const AVAO = gl.createVertexArray(), SVAO = gl.createVertexArray(), EMPTY = gl.createVertexArray();
const G = HosteGfx(gl);
let scount = 0;
const TTX = gl.createTexture(), FTX = gl.createTexture();
let acount = 0, fearW = 1, fearH = 1, terr = null;
function setupVAO(vao, pb0, pb1, cb, stride) {
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, pb0); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, stride || 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, pb1); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, stride || 0, 0);
  if (cb) { gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 0, 0); } else gl.disableVertexAttribArray(1);
  gl.bindVertexArray(null);
}
function tex(t, w, h, data, filter) {
  gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

/* ---------- mensagens da simulação ---------- */
function onSim(m) {
  simOk = true;
  if (m.t === 'init') {
    N = m.N; W2 = m.W2; H2 = m.H2; kits = m.kits; teams = m.teams; weather = m.weather; zones = m.deployZones; units = m.units; phase = m.phase; over = false;
    terr = { TW: m.TW, TH: m.TH, TC: m.TC, FW: m.FW, FH: m.FH, FC: m.FC, hr: m.hrange };
    tex(TTX, m.TW, m.TH, m.tex, gl.LINEAR); fearW = m.FW; fearH = m.FH; tex(FTX, m.FW, m.FH, new Uint8Array(m.FW * m.FH * 4), gl.LINEAR);
    G.init(m, teams); scount = 0; posCur = null; STAT = m.stat; SEED = m.seed || 1; KITV = m.kitVis; nameCache.clear(); closeWho();
    sel.clear(); buildCards(); fit(); enterDeploy(); return;
  }
  if (m.t === 'frame') {
    if (!N) return;
    phase = m.phase; simTime = m.time; units = m.units; simMs = m.simMs; effSpeed = m.effSpeed;
    // posições anterior e atual vão para a placa de vídeo; o desenho interpola entre elas
    G.frame(m); posCur = true;
    if (follow >= 0) { const fx = m.pos[follow * 2], fy = m.pos[follow * 2 + 1]; if (fx < 1e6) { cam.x += (fx - cam.x) * .25; cam.y += (fy - cam.y) * .25; } }
    const now = performance.now(); frameGap = frameGap * .8 + Math.min(120, now - tCur) * .2; tCur = now;
    if (m.fear) { gl.bindTexture(gl.TEXTURE_2D, FTX); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, fearW, fearH, gl.RGBA, gl.UNSIGNED_BYTE, m.fear); }
    messengers = m.msgs; horns = m.horns || []; for (const e of m.events) toast(e);
    able = m.able;
    if (!sim.local) sim.post({ t: 'recycle', pos: m.pos, col: m.ani }, [m.pos.buffer, m.ani.buffer]);
    return;
  }
  if (m.t === 'stakes') { G.stakes(m.p); return; }
  if (m.t === 'found') { window.__found = m; return; }
  if (m.t === 'pick') return onPick(m);
  if (m.t === 'unitInfo') return drawPanel(m.info);
  if (m.t === 'who') { if (m.info) { if (!m.info.alive && follow === m.info.i) follow = -1; drawWho(m.info); } return; }
  if (m.t === 'end') return showEnd(m);
}
let messengers = [], horns = [], able = [0, 0], STAT = null, SEED = 1, KITV = [];

/* ---------- tela de escolha ---------- */
let choice = { epoca: 'medieval', confronto: 'cem_anos', lado: 0 };
function setupUI() {
  $('#eras').innerHTML = D.epocas.map(e => `<button class="opt" data-era="${e.id}" aria-pressed="${e.id === choice.epoca}"><span><b>${esc(e.nome)}</b><small>${esc(e.periodo)}</small></span><em>${e.confrontos.some(c => c.a) ? 'Jogável' : esc(e.confrontos[0].status)}</em></button>`).join('');
  const ep = D.epocas.find(e => e.id === choice.epoca);
  if (!ep.confrontos.some(c => c.id === choice.confronto && c.a)) { const f = ep.confrontos.find(c => c.a); choice.confronto = f ? f.id : null; }
  $('#matches').innerHTML = ep.confrontos.map(c => `<button class="opt" data-m="${c.id}" aria-pressed="${c.id === choice.confronto}" ${c.a ? '' : 'disabled'}><span><b>${esc(c.nome)}</b><small>${esc(c.periodo || 'Disponível na ' + c.status.toLowerCase())}</small></span><em>${esc(c.status)}</em></button>`).join('');
  const mt = ep.confrontos.find(c => c.id === choice.confronto);
  if (mt) {
    const fa = D.faccoes[mt.a], fb = D.faccoes[mt.b];
    $('#sides').innerHTML = [fa, fb].map((f, i) => `<button class="opt" data-side="${i}" aria-pressed="${choice.lado === i}"><span><b>${esc(f.nome)}</b><small>${f.doutrina === 'defensiva' ? 'Defende posição' : 'Ataca'} · ${i === 0 ? mt.razao[0] : mt.razao[1]} para ${i === 0 ? mt.razao[1] : mt.razao[0]}</small></span><em style="background:rgb(${f.cor})">&nbsp;</em></button>`).join('');
    $('#mnote').textContent = mt.nota || '';
  } else { $('#sides').innerHTML = ''; $('#mnote').textContent = ''; }
  $('#ficha').innerHTML = (ep.ficha.length ? ep.ficha : [['Em preparo', 'As regras desta época entram na ' + ep.confrontos[0].status.toLowerCase() + '.']]).map(([a, b]) => `<li><b>${esc(a)}.</b> ${esc(b)}</li>`).join('');
  $('#doc').href = D.DOC;
  $('#goDeploy').disabled = !mt;
  $('#gonote').textContent = mt ? '' : 'Este confronto entra numa próxima etapa.';
}
$('#eras').addEventListener('click', e => { const b = e.target.closest('[data-era]'); if (!b) return; choice.epoca = b.dataset.era; setupUI(); });
$('#matches').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b || b.disabled) return; choice.confronto = b.dataset.m; setupUI(); });
$('#sides').addEventListener('click', e => { const b = e.target.closest('[data-side]'); if (!b) return; choice.lado = +b.dataset.side; setupUI(); });
$('#goDeploy').onclick = () => {
  const cfg = { epoca: choice.epoca, confronto: choice.confronto, lado: choice.lado, total: +$('#size').value, clima: $('#clima').value, seed: (Math.random() * 1e9) | 0 };
  pendingNew = { t: 'new', cfg }; sim.post(pendingNew);
  $('#setup').hidden = true; $('#end').hidden = true;
};
function enterDeploy() {
  $('#setup').hidden = true; $('#deploybar').hidden = false; $('#top').hidden = false; $('#cards').hidden = false;
  let helpOff = false; try { helpOff = localStorage.getItem('hoste-help2') === '0'; } catch (e) {}
  $('#help').hidden = helpOff;
  const tA = teams[0], tB = teams[1];
  $('#sub').textContent = `${fmt(tA.total + tB.total)} indivíduos · ${tA.nome} contra ${tB.nome}`;
  $('#fA').style.color = `rgb(${tA.cor})`; $('#fB').style.color = `rgb(${tB.cor})`; $('#barA').style.background = `rgb(${tA.cor})`; $('#barB').style.background = `rgb(${tB.cor})`;
  const v = weather.vento, vs = Math.hypot(v[0], v[1]);
  $('#wx').textContent = weather.nome === 'seco' ? 'Tempo seco' : weather.nome === 'chuva' ? 'Chuva, chão enlameado' + (vs > 1 ? `, vento ${vs.toFixed(0)} m/s` : '') : weather.nome === 'neblina' ? 'Neblina: visão de 90 m' : `Vento ${vs.toFixed(0)} m/s`;
  paused = false; $('#pause').textContent = 'Pausar';
}
$('#start').onclick = () => { sim.post({ t: 'start' }); $('#deploybar').hidden = true; };
$('#back').onclick = () => { showSetup(); };
$('#menu').onclick = () => { sim.post({ t: 'pause', v: true }); showSetup(); };
function showSetup() { $('#setup').hidden = false; $('#deploybar').hidden = true; $('#end').hidden = true; $('#panel').hidden = true; setupUI(); }

/* ---------- câmera ---------- */
function resize() { vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); for (const c of [cv, ov]) { c.width = Math.round(vw * dpr); c.height = Math.round(vh * dpr); } }
const w2s = (x, y) => [(x - cam.x) * cam.z + vw / 2, (y - cam.y) * cam.z + vh / 2];
const s2w = (x, y) => [cam.x + (x - vw / 2) / cam.z, cam.y + (y - vh / 2) / cam.z];
function fit() { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const u of units) { x0 = Math.min(x0, u.cx); x1 = Math.max(x1, u.cx); y0 = Math.min(y0, u.cy); y1 = Math.max(y1, u.cy); }
  cam.x = (x0 + x1) / 2; cam.y = (y0 + y1) / 2 + 40; cam.z = Math.max(.3, Math.min(vw / ((x1 - x0) + 300), (vh - 190) / ((y1 - y0) + 320))); }
function clampCam() { cam.x = Math.max(-W2, Math.min(W2, cam.x)); cam.y = Math.max(-H2, Math.min(H2, cam.y)); }
function zoomAt(sx, sy, f) { const [a, b] = s2w(sx, sy); cam.z = Math.max(.25, Math.min(60, cam.z * f)); const [c, d] = s2w(sx, sy); cam.x += a - c; cam.y += b - d; clampCam(); }

/* ---------- desenho ---------- */
function render() {
  const al = paused || phase !== 'run' ? 1 : c01((performance.now() - tCur) / Math.max(16, frameGap));
  gl.viewport(0, 0, cv.width, cv.height);
  fearVis += ((showFear ? 1 : 0) - fearVis) * .15;
  if (terr) {
    gl.useProgram(GR.p); const L = GR.loc;
    gl.uniform2f(L.cam, cam.x, cam.y); gl.uniform2f(L.res, cv.width, cv.height); gl.uniform1f(L.z, cam.z); gl.uniform1f(L.dpr, dpr);
    gl.uniform2f(L.bnd, W2, H2); gl.uniform2f(L.tsz, terr.TW, terr.TH); gl.uniform2f(L.fsz, terr.FW, terr.FH); gl.uniform1f(L.tc, terr.TC); gl.uniform1f(L.fc, terr.FC); gl.uniform1f(L.hr, terr.hr);
    gl.uniform1f(L.showF, fearVis); gl.uniform1f(L.rain, weather.chuva ? 1 : 0); gl.uniform1f(L.fog, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TTX); gl.uniform1i(L.tt, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, FTX); gl.uniform1i(L.ft, 1);
    const B = G.blood(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, B ? B.tex : null); gl.uniform1i(L.bt, 2); gl.uniform4f(L.bb, B ? B.x0 : 0, B ? B.y0 : 0, B ? B.w : 0, B ? B.h : 0); gl.activeTexture(gl.TEXTURE0);
    gl.bindVertexArray(EMPTY); gl.drawArrays(gl.TRIANGLES, 0, 3);
  } else { gl.clearColor(.08, .1, .06, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
  if (posCur) {
    gl.useProgram(PT.p); const L = PT.loc;
    gl.uniform2f(L.cam, cam.x, cam.y); gl.uniform2f(L.res, cv.width, cv.height); gl.uniform1f(L.z, cam.z); gl.uniform1f(L.dpr, dpr);
    gl.uniform1f(L.al, 1);
    G.draw(cam, cam.z, dpr, cv.width, cv.height, al);
    gl.useProgram(PT.p);
  }
  if (weather && weather.neblina) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(FOGP.p); gl.uniform1f(FOGP.loc.a, .28); gl.uniform2f(FOGP.loc.res, cv.width, cv.height); gl.bindVertexArray(EMPTY); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); }
}
const ICON = ['M12 3l7 3v5c0 4.4-3 7.8-7 10-4-2.2-7-5.6-7-10V6z', 'M7 3c5.5 3.5 5.5 14.5 0 18M7 3v18M4 12h15m-3-3 3 3-3 3', 'M7 4v7a5 5 0 0 0 10 0V4M7 8h2m6 0h2'];
const ICONP = ICON.map(d => new Path2D(d));
function rect(x, y, fx, fy, w, d) {
  const rx = -fy, ry = fx, p = [[x - rx * w / 2, y - ry * w / 2], [x + rx * w / 2, y + ry * w / 2], [x + rx * w / 2 - fx * d, y + ry * w / 2 - fy * d], [x - rx * w / 2 - fx * d, y - ry * w / 2 - fy * d]].map(q => w2s(q[0], q[1]));
  ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(p[i][0], p[i][1]); ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); ctx.lineTo(p[1][0], p[1][1]); ctx.lineWidth *= 2.2; ctx.stroke(); ctx.lineWidth /= 2.2;
}
function overlay() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, vw, vh);
  if (phase === 'deploy' && zones[0]) { const z = zones[0], [a, b] = w2s(z.x0, z.y0), [c, d] = w2s(z.x1, z.y1); ctx.fillStyle = 'rgba(231,184,74,.07)'; ctx.fillRect(a, b, c - a, d - b); ctx.strokeStyle = 'rgba(231,184,74,.8)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 1.5; ctx.strokeRect(a, b, c - a, d - b); ctx.setLineDash([]); }
  ctx.lineWidth = 1.2;
  for (const u of units) {
    if (!sel.has(u.id) || u.dead || u.routed) continue;
    ctx.setLineDash([5, 4]);
    if (u.tgt >= 0) { const e = units[u.tgt], [a, b] = w2s(u.cx, u.cy), [c, d] = w2s(e.cx, e.cy); ctx.strokeStyle = u.purs ? 'rgba(255,200,80,.9)' : 'rgba(255,110,80,.85)'; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); }
    else if (Math.hypot(u.tx - u.ax, u.ty - u.ay) > 3) { ctx.strokeStyle = 'rgba(231,184,74,.75)'; const K = kits[u.kit], a = Math.max(1, u.able), cols = Math.min(u.cols, a); rect(u.tx, u.ty, u.tfx, u.tfy, cols * K.sp, Math.ceil(a / cols) * K.sp); }
    ctx.setLineDash([]);
  }
  if (drag && drag.plan) {
    const z = phase === 'deploy' ? zones[0] : null;
    for (const p of drag.plan) {
      const K = kits[p.u.kit], a = Math.max(1, p.u.able), cols = Math.min(p.cols, a), w = cols * K.sp, dep = Math.ceil(a / cols) * K.sp;
      const out = z && (p.x < z.x0 || p.x > z.x1 || p.y < z.y0 || p.y > z.y1);
      if (drag.grab) { // fantasma da formação com o mesmo formato, e o caminho desde onde a unidade está
        const [a1, b1] = w2s(p.u.cx, p.u.cy), [a2, b2] = w2s(p.x - p.fx * dep / 2, p.y - p.fy * dep / 2);
        ctx.setLineDash([4, 5]); ctx.strokeStyle = 'rgba(231,184,74,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a1, b1); ctx.lineTo(a2, b2); ctx.stroke(); ctx.setLineDash([]);
        const rx = -p.fy, ry = p.fx, q = [[p.x - rx * w / 2, p.y - ry * w / 2], [p.x + rx * w / 2, p.y + ry * w / 2], [p.x + rx * w / 2 - p.fx * dep, p.y + ry * w / 2 - p.fy * dep], [p.x - rx * w / 2 - p.fx * dep, p.y - ry * w / 2 - p.fy * dep]].map(v => w2s(v[0], v[1]));
        ctx.fillStyle = out ? 'rgba(255,106,79,.16)' : 'rgba(231,184,74,.16)'; ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = out ? 'rgba(255,106,79,.95)' : 'rgba(231,184,74,.95)'; ctx.lineWidth = 1.4; rect(p.x, p.y, p.fx, p.fy, w, dep);
    }
  }
  if (drag && drag.box) { const x = Math.min(drag.sx, drag.cx), y = Math.min(drag.sy, drag.cy), w = Math.abs(drag.cx - drag.sx), h = Math.abs(drag.cy - drag.sy); ctx.fillStyle = 'rgba(231,184,74,.1)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = 'rgba(231,184,74,.9)'; ctx.strokeRect(x + .5, y + .5, w, h); }
  // mensageiros a cavalo levando ordens
  if (cam.z * dpr < 5) for (const m of messengers) { const [x, y] = w2s(m[0], m[1]); ctx.fillStyle = m[2] ? 'rgba(255,255,255,.6)' : '#f2c75a'; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 6.29); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1; ctx.stroke(); }
  // ordem por trombeta: a onda do som sai do general e chega ao regimento; lá aparece a nota
  for (const h of horns) {
    const [gx, gy] = w2s(h[0], h[1]), [ux, uy] = w2s(h[2], h[3]), dd = Math.hypot(ux - gx, uy - gy), a = h[4];
    const r = Math.min(dd, a / .65 * dd); // o som anda ~340 m/s: 220 m em ~0,65 s
    if (a < 1.2) { ctx.strokeStyle = `rgba(242,199,90,${(.75 * (1 - a / 1.2)).toFixed(3)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(gx, gy, Math.max(4, r), 0, 6.29); ctx.stroke(); }
    if (a > .5 && a < 3) { const al = a < 1 ? (a - .5) * 2 : a > 2.4 ? (3 - a) / .6 : 1; ctx.globalAlpha = al; ctx.fillStyle = '#f2c75a'; ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(a < 1.5 ? '♪ trombeta' : '♪ ordem recebida', ux, uy - 46); ctx.globalAlpha = 1; }
  }
  // estandartes: na posição do porta-estandarte
  const blink = Math.sin(performance.now() / 120) > 0;
  for (const u of units) {
    if (u.dead) continue;
    const bx = u.std ? u.sx : u.cx, by = u.std ? u.sy : u.cy;
    const [x, y] = w2s(bx, by); if (x < -30 || y < -40 || x > vw + 30 || y > vh + 30) continue;
    const t = teams[u.team], fy = y - 30, fx = x - 1;
    if (!u.std) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - 5, y - 5); ctx.lineTo(x + 5, y + 5); ctx.moveTo(x + 5, y - 5); ctx.lineTo(x - 5, y + 5); ctx.stroke(); continue; }
    ctx.strokeStyle = 'rgba(20,18,10,.85)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, fy); ctx.stroke();
    ctx.fillStyle = u.routed ? (blink ? '#e8e2d0' : '#9a9484') : `rgb(${t.cor})`; ctx.fillRect(fx, fy, 20, 14);
    if (sel.has(u.id)) { ctx.strokeStyle = '#f2c75a'; ctx.lineWidth = 2; ctx.strokeRect(fx - 1, fy - 1, 22, 16); }
    ctx.save(); ctx.translate(fx + 4, fy + 1.5); ctx.scale(.5, .5); ctx.strokeStyle = u.routed ? '#5a1a12' : '#fff'; ctx.lineWidth = 2.6; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(ICONP[kits[u.kit].type]); ctx.restore();
    const mo = c01(1 - u.fear); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(fx, fy + 16, 20, 3); ctx.fillStyle = mo > .55 ? '#9ccf62' : mo > .35 ? '#e7c14a' : '#ff6a4f'; ctx.fillRect(fx, fy + 16, 20 * mo, 3);
    if (u.general) { ctx.fillStyle = '#f2c75a'; ctx.font = '600 10px Inter'; ctx.fillText('G', fx + 22, fy + 10); }
    if (!u.cmd) { ctx.fillStyle = '#ff8a6a'; ctx.font = '600 10px Inter'; ctx.fillText('!', fx - 6, fy + 10); }
  }
  if (hoverS && hoverS.x !== undefined && cam.z >= 2.2) { const [x, y] = w2s(hoverS.x, hoverS.y), r = Math.max(4, cam.z * 1.1); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.strokeRect(x - r, y - r, r * 2, r * 2); }
}

/* ---------- seleção e ordens ---------- */
const mine = () => units.filter(u => u.team === 0);
const selUnits = () => units.filter(u => sel.has(u.id) && !u.dead && !u.routed);
function pushSel() { sim.post({ t: 'select', ids: [...sel] }); panelT = 0; }
function selectOnly(list, add) { if (!add) sel.clear(); for (const u of list) if (u.team === 0 && !u.dead && !u.routed) sel.add(u.id); pushSel(); }
function movePlan(S, px, py) {
  if (S.length === 1) { const u = S[0], dx = px - u.ax, dy = py - u.ay, d = Math.hypot(dx, dy); return [{ u, x: px, y: py, fx: d > 8 ? dx / d : u.tfx, fy: d > 8 ? dy / d : u.tfy, cols: u.cols }]; }
  let gx = 0, gy = 0, fx = 0, fy = 0; for (const u of S) { gx += u.ax; gy += u.ay; fx += u.tfx; fy += u.tfy; } gx /= S.length; gy /= S.length;
  const a0 = Math.atan2(fy, fx), dx = px - gx, dy = py - gy, a1 = Math.hypot(dx, dy) > 15 ? Math.atan2(dy, dx) : a0, c = Math.cos(a1 - a0), s = Math.sin(a1 - a0);
  return S.map(u => { const ox = u.ax - gx, oy = u.ay - gy; return { u, x: px + ox * c - oy * s, y: py + ox * s + oy * c, fx: u.tfx * c - u.tfy * s, fy: u.tfx * s + u.tfy * c, cols: u.cols }; });
}
function linePlan(S, ax, ay, bx, by) {
  let rx = bx - ax, ry = by - ay; const L = Math.hypot(rx, ry); rx /= L; ry /= L; const fx = ry, fy = -rx;
  const tot = S.reduce((s, u) => s + Math.max(1, u.able), 0), usable = Math.max(L - 4 * (S.length - 1), 1); let off = 0;
  return S.slice().sort((a, b) => ((a.cx - ax) * rx + (a.cy - ay) * ry) - ((b.cx - ax) * rx + (b.cy - ay) * ry)).map(u => {
    const K = kits[u.kit], a = Math.max(1, u.able); let cols = Math.round(usable * a / tot / K.sp); cols = Math.max(4, Math.ceil(a / 90), Math.min(a, cols));
    const w = Math.min(cols, a) * K.sp, x = ax + rx * (off + w / 2), y = ay + ry * (off + w / 2); off += w + 4; return { u, x, y, fx, fy, cols }; });
}
function sendPlans(plans, run) { sim.post({ t: 'orders', list: plans.map(p => ({ id: p.u.id, kind: 'move', x: p.x, y: p.y, fx: p.fx, fy: p.fy, cols: p.cols, run })) }); }
// unidade sua sob o cursor: o estandarte ou a área da formação
function unitAt(sx, sy) {
  const [wx, wy] = s2w(sx, sy); let best = null, bd = 1e18;
  for (const u of units) {
    if (u.team !== 0 || u.dead || u.routed) continue;
    if (u.std) { const [bx, by] = w2s(u.sx, u.sy); if (sx > bx - 3 && sx < bx + 23 && sy > by - 33 && sy < by - 10) return u; }
    const K = kits[u.kit], a = Math.max(1, u.able), cols = Math.min(u.cols, a), w = cols * K.sp, d = Math.ceil(a / cols) * K.sp;
    const dx = wx - u.cx, dy = wy - u.cy, lx = dx * -u.fy + dy * u.fx, ly = dx * u.fx + dy * u.fy, pad = 5 / cam.z;
    if (Math.abs(lx) < w / 2 + pad && Math.abs(ly) < d / 2 + pad) { const dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; best = u; } }
  }
  return best;
}
// arrastar e soltar: cada unidade mantém colunas, profundidade e a posição relativa às outras; Q/E ou a roda giram o conjunto
function grabStart(d, u, shift) {
  if (!sel.has(u.id)) selectOnly([u], shift);
  const S = selUnits(); if (!S.length) return false;
  const [gx, gy] = s2w(d.sx, d.sy);
  d.grab = { gx, gy, rot: 0, snap: S.map(v => ({ u: v, ax: v.ax, ay: v.ay, fx: v.fx, fy: v.fy, cols: v.cols })) };
  cv.style.cursor = 'grabbing'; return true;
}
function grabPlan(d) {
  const G = d.grab, [wx, wy] = s2w(d.cx, d.cy), c = Math.cos(G.rot), s = Math.sin(G.rot);
  return G.snap.map(o => { const rx = o.ax - G.gx, ry = o.ay - G.gy;
    return { u: o.u, x: wx + rx * c - ry * s, y: wy + rx * s + ry * c, fx: o.fx * c - o.fy * s, fy: o.fx * s + o.fy * c, cols: o.cols }; });
}
let lastRight = 0;
function command(wx, wy) {
  const S = selUnits(); if (!S.length) return;
  const now = performance.now(), run = now - lastRight < 350; lastRight = now;
  pickReq(wx, wy, 9, 'command', { run, S: S.map(u => u.id), wx, wy });
}
let pickId = 0; const pickCtx = new Map();
function pickReq(wx, wy, px, kind, extra) { const req = ++pickId; pickCtx.set(req, Object.assign({ kind }, extra || {})); sim.post({ t: 'pick', x: wx, y: wy, r: px / cam.z, req, kind }); }
let hoverS = null;
function onPick(m) {
  const c = pickCtx.get(m.req); pickCtx.delete(m.req); if (!c) return;
  const s = m.s;
  if (c.kind === 'hover') { hoverS = cam.z >= 2.2 ? s : null; tipDraw(); const h = s ? units[s.uid] : null; cv.style.cursor = h ? (h.team === 1 && sel.size ? 'crosshair' : 'pointer') : 'default'; return; }
  if (c.kind === 'select') { if (s && (cam.z * dpr >= 4 || s.team === 1 || !s.alive || s.st >= 6)) openWho(s); else if (!s) closeWho();
    if (s && s.team === 0 && s.alive && s.st < 6) { const u = units[s.uid]; if (c.shift) { sel.has(u.id) ? sel.delete(u.id) : sel.add(u.id); pushSel(); } else selectOnly([u], false); } else if (!c.shift) selectOnly([], false); return; }
  if (c.kind === 'tap') { if (s && s.team === 0) { sel.has(s.uid) ? sel.delete(s.uid) : sel.add(s.uid); pushSel(); } else if (sel.size) commandAt(c, s); return; }
  if (c.kind === 'command') commandAt(c, s);
}
function commandAt(c, s) {
  const S = selUnits(); if (!S.length) return;
  if (s && s.team === 1 && phase === 'run' && !units[s.uid].routed) sim.post({ t: 'orders', list: S.map(u => ({ id: u.id, kind: 'attack', target: s.uid, run: c.run })) });
  else sendPlans(movePlan(S, c.wx, c.wy), c.run);
}

/* ---------- entrada ---------- */
let drag = null, pinch = null, mouse = null; const ptrs = new Map();
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  cv.focus(); cv.setPointerCapture(e.pointerId);
  if (e.pointerType === 'touch') {
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; drag = null; }
    else drag = { kind: 'touch', sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY, moved: false, t0: performance.now(), on: unitAt(e.clientX, e.clientY) };
    return;
  }
  drag = { btn: e.button, sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY, moved: false, shift: e.shiftKey, on: e.button === 0 && !e.altKey ? unitAt(e.clientX, e.clientY) : null };
});
cv.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') {
    if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; cam.x -= (mx - pinch.mx) / cam.z; cam.y -= (my - pinch.my) / cam.z; zoomAt(mx, my, d / pinch.d); pinch = { d, mx, my }; return; }
    if (drag) {
      const dx = e.clientX - drag.cx, dy = e.clientY - drag.cy; if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 10) drag.moved = true;
      // segurar e arrastar com regimentos selecionados desenha a linha; sem seleção, move a câmera
      if (drag.moved && drag.on && !drag.grab && drag.lineMode === undefined) grabStart(drag, drag.on, true);
      if (drag.grab) { drag.cx = e.clientX; drag.cy = e.clientY; drag.plan = grabPlan(drag); return; }
      if (drag.moved && drag.lineMode === undefined) drag.lineMode = sel.size > 0 && performance.now() - drag.t0 > 350;
      if (drag.moved && drag.lineMode) { const S = selUnits(); if (S.length) { const [ax, ay] = s2w(drag.sx, drag.sy), [bx, by] = s2w(e.clientX, e.clientY); drag.plan = Math.hypot(bx - ax, by - ay) > 3 ? linePlan(S, ax, ay, bx, by) : null; } }
      else if (drag.moved) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; clampCam(); }
      drag.cx = e.clientX; drag.cy = e.clientY;
    }
    return;
  }
  mouse = { x: e.clientX, y: e.clientY };
  if (!drag) { hover(); if (unitAt(e.clientX, e.clientY)) cv.style.cursor = 'grab'; return; }
  const dx = e.clientX - drag.cx, dy = e.clientY - drag.cy; drag.cx = e.clientX; drag.cy = e.clientY;
  if (Math.hypot(drag.cx - drag.sx, drag.cy - drag.sy) > 6) drag.moved = true;
  if (drag.btn === 1 || (drag.btn === 0 && e.altKey)) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; clampCam(); return; }
  if (drag.btn === 0 && drag.moved && drag.on && !drag.grab && !drag.box) grabStart(drag, drag.on, drag.shift);
  if (drag.grab) { drag.plan = grabPlan(drag); return; }
  if (drag.btn === 0 && drag.moved) drag.box = true;
  if (drag.btn === 2 && drag.moved) { const S = selUnits(); if (S.length) { const [ax, ay] = s2w(drag.sx, drag.sy), [bx, by] = s2w(drag.cx, drag.cy); drag.plan = Math.hypot(bx - ax, by - ay) > 3 ? linePlan(S, ax, ay, bx, by) : null; } }
});
cv.addEventListener('pointerleave', () => { mouse = null; hoverS = null; $('#tip').hidden = true; });
function up(e) {
  if (e.pointerType === 'touch') {
    ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null;
    if (drag && drag.kind === 'touch' && ptrs.size === 0) {
      if (drag.plan) sendPlans(drag.plan, false);
      else if (!drag.moved) { const [wx, wy] = s2w(e.clientX, e.clientY); pickReq(wx, wy, 16, 'tap', { wx, wy, run: false }); }
    }
    if (ptrs.size === 0) drag = null; return;
  }
  if (!drag) return; const d = drag; drag = null;
  if (d.grab) { if (d.plan) sendPlans(d.plan, e.ctrlKey || e.metaKey); cv.style.cursor = 'default'; return; }
  if (d.btn === 0) {
    if (d.box) { const x0 = Math.min(d.sx, d.cx), x1 = Math.max(d.sx, d.cx), y0 = Math.min(d.sy, d.cy), y1 = Math.max(d.sy, d.cy); selectOnly(units.filter(u => { const [x, y] = w2s(u.cx, u.cy); return x >= x0 && x <= x1 && y >= y0 && y <= y1; }), d.shift); }
    else { const [wx, wy] = s2w(d.sx, d.sy); pickReq(wx, wy, 9, 'select', { shift: d.shift }); }
  } else if (d.btn === 2) {
    if (d.plan) sendPlans(d.plan, false);
    else if (!d.moved) { const [wx, wy] = s2w(d.sx, d.sy); command(wx, wy); }
  }
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); drag = null; pinch = null; cv.style.cursor = 'default'; });
cv.addEventListener('wheel', e => { e.preventDefault(); if (drag && drag.grab) { drag.grab.rot += Math.sign(e.deltaY) * Math.PI / 12; drag.plan = grabPlan(drag); return; } zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * .0015)); hover(); }, { passive: false });
const keys = new Set();
addEventListener('keydown', e => {
  if (e.target.tagName === 'SELECT' || !$('#setup').hidden) return;
  const k = e.key.toLowerCase(); keys.add(k);
  if (k === ' ') { e.preventDefault(); togglePause(); }
  else if (drag && drag.grab && (k === 'q' || k === 'e')) { drag.grab.rot += (k === 'q' ? -1 : 1) * Math.PI / 12; drag.plan = grabPlan(drag); }
  else if (k === 'escape') { if (drag && drag.grab) { drag = null; cv.style.cursor = 'default'; return; } selectOnly([], false); closeWho(); }
  else if (k === 'm') toggleFear();
  else if (k === 'h') sim.post({ t: 'orders', list: selUnits().map(u => ({ id: u.id, kind: 'halt' })) });
  else if (k === 'p') togglePursue();
  else if (k === 'a' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); selectOnly(mine(), false); }
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());
function panKeys(dt) { const s = 700 * dt / cam.z; let dx = 0, dy = 0;
  if (keys.has('w') || keys.has('arrowup')) dy -= s; if (keys.has('s') || keys.has('arrowdown')) dy += s;
  if (!keys.has('control') && !keys.has('meta') && (keys.has('a') || keys.has('arrowleft'))) dx -= s; if (keys.has('d') || keys.has('arrowright')) dx += s;
  if (dx || dy) { cam.x += dx; cam.y += dy; clampCam(); } }
function togglePursue() { const S = selUnits(); if (!S.length) return; const on = !S.every(u => u.pursue); sim.post({ t: 'orders', list: S.map(u => ({ id: u.id, kind: 'pursue', on })) }); toast(on ? 'Ordem: perseguir quem fugir' : 'Ordem: não perseguir'); }

/* ---------- ficha do indivíduo ---------- */
const tip = $('#tip'); let hoverT = 0;
const RNAME = ['Soldado', 'Cabo', 'Sargento', 'Oficial', 'General'], SONE = ['em forma', 'hesitando', 'travado de medo', 'fugindo', 'em fúria', 'ferido, recuando', 'caído', 'rendido'], WNAME = ['ileso', 'ferimento leve', 'ferimento médio', 'ferimento grave'];
function hover() { if (!mouse || drag) return; const now = performance.now(); if (now - hoverT < 90) return; hoverT = now; const [wx, wy] = s2w(mouse.x, mouse.y); pickReq(wx, wy, Math.max(6, cam.z * 1.2), 'hover'); }
function tipDraw() {
  const s = hoverS; if (!s || !mouse) { tip.hidden = true; return; }
  const extra = [s.legw ? 'perna ferida' : '', s.armw ? 'braço ferido' : '', s.art ? 'artéria cortada' : ''].filter(Boolean).join(', ');
  tip.innerHTML = `<b>${esc(nameOf(s.i).nome)}</b><br>${RNAME[s.rank]} · ${esc(s.orig)}${s.std ? ' · porta-estandarte' : ''}<br>${esc(s.nm)} ${s.num} · ${esc(teams[s.team].nome)} · ${s.age} anos<br>` +
    `Força ${pc(s.str)} · Destreza ${pc(s.dex)} · Experiência ${pc(s.exp)}<br>${esc(s.arma)}${s.tiro ? ' e ' + esc(s.tiro) + ` (${s.ammo} flechas)` : ''} · arma ${pc(s.qw)} · armadura ${pc(s.qa)}<br>` +
    `Moral ${pc(s.mor)} · Medo ${pc(s.fear)} · Fôlego ${pc(s.stam)} · ${s.agr > .6 ? 'agressivo' : 'cauteloso'}<br>` +
    `<b>${s.alive ? '' : 'Morto · '}${SONE[s.st]}${s.fighting && s.st < 3 ? ', combatendo' : ''}</b><br>${WNAME[s.wnd]}${extra ? ' (' + extra + ')' : ''}${s.wnd || s.blood < .99 ? ` · sangue ${pc(s.blood)}%${s.bleeding ? ', sangrando' : ''}` : ''}`;
  tip.hidden = false; tip.style.left = Math.min(mouse.x + 16, vw - 280) + 'px'; tip.style.top = Math.min(mouse.y + 16, vh - 170) + 'px';
}

/* ---------- nome e ficha completa de um soldado ---------- */
const nameCache = new Map();
function nameOf(i) {
  if (nameCache.has(i)) return nameCache.get(i);
  if (!STAT || i < 0) return { nome: '?', lugar: '', oficio: '', titulo: '' };
  const team = STAT[i * 4], kit = STAT[i * 4 + 1], rank = STAT[i * 4 + 2] & 7, orig = STAT[i * 4 + 2] >> 5;
  const n = HosteNomes.make(i, teams[team].key, rank, orig, KITV[kit] ? KITV[kit].type : 0, SEED); nameCache.set(i, n); return n;
}
const who = $('#who'); let whoI = -1, follow = -1, whoT = 0;
const tm2 = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const WPN = ['golpe', 'espada', 'espada curta', 'lança', 'machado', 'acha de armas', 'maça', 'malho', 'lança de cavaleiro', 'punhal', 'flecha', 'virote'];
const WACT = ['golpe', 'corte de espada', 'estocada de espada curta', 'estocada de lança', 'corte de machado', 'golpe de acha', 'pancada de maça', 'pancada de malho', 'lança de cavaleiro', 'punhalada', 'flecha', 'virote de besta'];
const LV = ['', 'leve', 'médio', 'grave'], DIRS = ['de frente', 'pelo lado', 'por trás'];
function locTxt(loc, side, dir) { const sd = side === 0 ? 'esquerdo' : side === 1 ? 'direito' : ''; const sf = side === 0 ? 'esquerda' : side === 1 ? 'direita' : '';
  return loc === 0 ? (dir === 2 ? 'na nuca' : 'na cabeça') : loc === 1 ? (dir === 2 ? 'nas costas' : 'no tronco') : loc === 2 ? 'no braço ' + (sd || 'direito') : 'na perna ' + (sf || 'esquerda'); }
// golpe escolhido (bits 22–26 do registro): tipo+1 | 8 armadura de metal na zona | 16 martelo/contundente
const SWN = ['', 'corte de cima', 'corte lateral pela esquerda', 'corte lateral pela direita', 'estocada', 'golpe baixo'];
const SWB = ['', 'golpe de cima', 'golpe lateral pela esquerda', 'golpe lateral pela direita', 'estocada', 'golpe baixo'];
function swTxt(x, w) { const t = x & 7; if (!t) return ''; return ((x & 16) || w === 6 || w === 7 ? SWB : SWN)[t]; }
function zoneTxt(loc, side, dir, x) { const t = x & 7, met = x & 8;
  if (loc === 0 && dir !== 2) return t === 4 ? 'no rosto' : t === 2 || t === 3 ? (met ? 'no lado do elmo' : 'no lado da cabeça') : met ? 'no elmo' : 'na cabeça';
  if (loc === 2 && t === 1) return 'no ombro ' + (side === 0 ? 'esquerdo' : 'direito');
  if (loc === 1 && dir !== 2 && t === 4) return 'no peito';
  return locTxt(loc, side, dir); }
const GAPS = ['', ', pela abertura do rosto', ', na axila, por baixo da armadura', ', na virilha', ', atrás do joelho'];
function logLine(e) {
  const [t, c, o] = e, ty = c & 63, loc = (c >> 6) & 7, side = (c >> 9) & 3, w = (c >> 11) & 15, lv = (c >> 15) & 3, gap = (c >> 17) & 7, dir = (c >> 20) & 3, x = (c >>> 22) & 31;
  const by = o >= 0 ? nameOf(o).nome : '', of = by ? ` de ${by}` : '', sw = swTxt(x, w), wn = WPN[w] && w ? ` de ${WPN[w]}` : '';
  const blow = sw ? `${sw}${wn}${of} ${zoneTxt(loc, side, dir, x)}` : '';
  const txt = {
    1: `${blow || `${WACT[w] || 'golpe'}${of} ${locTxt(loc, side, dir)}`}${GAPS[gap] || ''}, ${DIRS[dir]}: ferimento ${LV[lv]}`,
    2: `atordoado por ${blow || `${WACT[w] || 'golpe'} no elmo${of}`}, ${DIRS[dir]}`, 3: `derrubado${of ? ' por ' + by : ''}`, 4: `desacordado por ${blow || `${WACT[w] || 'golpe'} na cabeça${of}`}`,
    7: `o elmo foi arrancado${of ? ' por ' + by : ''}`, 8: w === 8 ? 'a lança partiu-se no choque' : `a arma quebrou; sacou o punhal`, 9: 'rendeu-se', 10: `feito prisioneiro por ${by}, para resgate`,
    11: `morto${of ? ' por ' + by : ''}: ${sw ? `${sw}${wn} ${zoneTxt(loc, side, dir, x)}` : `${WACT[w] || 'golpe'} ${locTxt(loc, side, dir)}`}${GAPS[gap] || ''}`, 12: 'morreu de hemorragia', 13: 'morreu pisoteado e sem ar no aperto', 14: 'fugiu do campo',
    15: `arrastou ${by}, ferido, para a retaguarda`, 16: `arrastado para a retaguarda por ${by}`, 17: 'libertado pelos seus', 18: gap === 1 ? 'o cavalo empalou-se nas estacas' : gap === 2 ? 'o cavalo tropeçou nos corpos e caiu' : 'o cavalo caiu, ferido por flecha',
    19: 'desmaiou ao ver sangue', 20: 'morto como prisioneiro, por ordem do comando inimigo', 21: `morto no chão${of ? ' por ' + by : ''}: ${sw ? `${sw}${wn} ${zoneTxt(loc, side, dir, x)}` : WACT[w] || 'golpe'}${GAPS[gap] || ''}`, 22: 'escorregou e caiu na lama',
    23: 'perdeu muito sangue: ansioso, coração disparado', 24: 'deixado preso atrás das linhas inimigas', 25: 'confuso pela perda de sangue', 26: 'o braço ferido largou a arma; sacou o punhal', 30: `prendeu ${by} para pedir resgate`,
    31: 'tropeçou nos caídos e foi ao chão', 32: 'derrubado pelo empurrão da multidão', 33: 'preso sob os corpos, sem conseguir levantar', 34: 'pisoteado no chão', 35: 'espremido no aperto, sem espaço para erguer a arma', 36: 'derrubado pelo choque de quem vinha correndo', 37: 'tentou levantar e caiu de novo',
    38: `${blow}${GAPS[gap] || ''}, ${x & 8 ? 'desviado' : 'sem ferir'}`, 39: 'braço da arma ferido; passou a arma para a outra mão'
  }[ty] || '';
  return `<li><time>${tm2(t)}</time> ${esc(txt)}</li>`;
}
function openWho(s) { whoI = s.i; drawWho(s); $('#help').hidden = true; }
function closeWho() { whoI = -1; follow = -1; if (who) who.hidden = true; }
function drawWho(s) {
  if (!s || s.i !== whoI) return;
  const n = nameOf(s.i), K = kits[s.kit] || {}, T = teams[s.team], loss = 1 - s.blood;
  const traits = [(s.f2 & 8 ? 1 : 0) ^ (s.swt & 8 ? 1 : 0) ? 'canhoto' : '', s.swt & 8 ? 'lutando com a outra mão' : '', s.f3 & 1 ? 'trazido à força' : '', s.f3 & 2 ? 'doente antes da batalha' + (T.doenca ? ' (' + T.doenca + ')' : '') : '', s.f3 & 4 ? 'sensível à visão de sangue' : ''].filter(Boolean);
  const shock = loss < .15 ? '' : loss < .3 ? 'choque classe II: ansioso, coração acelerado' : loss < .4 ? 'choque classe III: confuso' : 'choque classe IV: apagado';
  const FATE = ['', 'Morto em combate', 'Morreu sangrando', 'Fugiu do campo', '', 'Morto como prisioneiro', 'Morto no chão', 'Morto no aperto da multidão'];
  let state;
  if (!s.alive) state = `${FATE[s.fate] || 'Morto'} às ${tm2(s.dtime)}${s.by >= 0 && s.fate !== 3 ? ', por ' + esc(nameOf(s.by).nome) : ''}`;
  else {
    const p = [SONE[s.st]];
    if (s.st === 7 && s.f2 & 16) p.push(s.link >= 0 ? 'levado por ' + esc(nameOf(s.link).nome) : 'preso na retaguarda inimiga');
    if (s.f2 & 128 && s.link >= 0) p.push('levando ' + esc(nameOf(s.link).nome) + ' preso');
    if (s.f2 & 32 && s.link >= 0) p.push('arrastando ' + esc(nameOf(s.link).nome));
    if (s.f2 & 64 && s.link >= 0) p.push('arrastado por ' + esc(nameOf(s.link).nome));
    if (s.f2 & 1) p.push('desacordado'); if (s.stun) p.push('atordoado'); if (s.scream) p.push('gritando de dor');
    if (s.fighting && s.st < 3) p.push('combatendo' + ((s.swt & 7) ? ', último golpe: ' + SWN[s.swt & 7] : ''));
    state = p.join(' · ');
  }
  const kitDesc = [K.arma, K.tiro].filter(Boolean).join(' e ') + (s.f2 & 4 ? ' (agora só o punhal)' : '');
  const proj = s.proj === 'virote' ? 'virotes' : s.proj === 'dardo' ? 'dardos' : 'flechas';
  const armsNow = `Na mão: ${esc(s.mao)}${s.lanceBroken ? ' (a lança partiu-se)' : ''}${s.tiro ? ` · ${esc(s.tiro)}: ${s.ammo} de ${s.ammoMax} ${proj}${s.ammo === 0 ? ', sem munição' : ''}` : ''}`;
  who.innerHTML = `<button id="whoX" aria-label="Fechar ficha">×</button>
    <h3>${esc(n.nome)}</h3>
    <p>${RNAME[s.rank]}${n.titulo ? ' · ' + n.titulo : ''}${s.std ? ' · porta-estandarte' : ''} · ${esc(s.nm)} ${s.num} · ${esc(T.nome)}</p>
    <p>${s.age} anos · de ${esc(n.lugar)}${n.oficio ? ' · antes da guerra: ' + n.oficio : ''} · ${esc(s.orig)}</p>
    ${s.cap >= 0 && s.cap !== s.i ? `<p>Na companhia de ${esc(nameOf(s.cap).nome)}</p>` : ''}
    <p>Força ${pc(s.str)} · Destreza ${pc(s.dex)} · Experiência ${pc(s.exp)} · Moral ${pc(s.mor)}${s.alive ? ` · Medo ${pc(s.fear)} · Fôlego ${pc(s.stam)}` : ''}</p>
    ${s.alive ? `<p>${armsNow}</p>` : ''}
    <p>${esc(kitDesc)} · ${esc(K.tronco || '')}${s.f2 & 2 ? ' · perdeu o elmo' : K.cabeca ? ' · ' + esc(K.cabeca) : ''}${s.horse ? (s.dism ? ' · sem cavalo' : ' · a cavalo') : ''}${s.ars ? ` · ${s.ars} flecha${s.ars > 1 ? 's' : ''} cravada${s.ars > 1 ? 's' : ''}` : ''}</p>
    ${traits.length ? `<p>${traits.join(' · ')}</p>` : ''}
    <p class="st"><b>${state}</b></p>
    ${s.alive && (s.wnd || loss > .01) ? `<p>${WNAME[s.wnd]}${s.legw ? ', perna ferida' : ''}${s.armw ? ', braço ferido' : ''}${s.art ? ', artéria cortada' : ''} · perdeu ${pc(loss)}% do sangue${s.bleeding ? ', sangrando' : ''}${shock ? ' · ' + shock : ''}</p>` : ''}
    ${s.log.length ? `<ol>${s.log.map(logLine).join('')}</ol>` : '<p class="dim">Nada lhe aconteceu ainda.</p>'}
    ${s.alive ? `<button id="whoF" aria-pressed="${follow === s.i}">${follow === s.i ? 'Parar de acompanhar' : 'Acompanhar'}</button>` : ''}`;
  who.hidden = false;
  $('#whoX').onclick = closeWho;
  const f = $('#whoF'); if (f) f.onclick = () => { follow = follow === s.i ? -1 : s.i; drawWho(s); if (follow >= 0) cam.z = Math.max(cam.z, 12); };
}

/* ---------- cartas, painel, avisos ---------- */
const cardsEl = $('#cards'), panel = $('#panel');
function buildCards() {
  const m = mine().slice().sort((a, b) => a.kit - b.kit || a.num - b.num);
  cardsEl.innerHTML = m.map((u, i) => (i && u.kit !== m[i - 1].kit ? '<span class="sep"></span>' : '') + `<button class="card" data-id="${u.id}" title="${esc(u.nm)} ${u.num}"><span class="flag"></span><svg viewBox="0 0 24 24"><path d="${ICON[kits[u.kit].type]}"/></svg><b></b><span class="pips">${[0, 1, 2, 3, 4].map(k => `<u class="${k <= u.tier ? 'on' : ''}"></u>`).join('')}</span><i class="hp"><s></s></i><i class="mo"><s></s></i><i class="st"><s></s></i></button>`).join('');
}
cardsEl.addEventListener('click', e => { const b = e.target.closest('.card'); if (!b) return; const u = units[+b.dataset.id]; if (u.dead || u.routed) return;
  if (e.shiftKey || matchMedia('(pointer:coarse)').matches) { sel.has(u.id) ? sel.delete(u.id) : sel.add(u.id); pushSel(); } else selectOnly([u], false); });
cardsEl.addEventListener('dblclick', e => { const b = e.target.closest('.card'); if (!b) return; const u = units[+b.dataset.id]; cam.x = u.cx; cam.y = u.cy; cam.z = Math.max(cam.z, 3); });
function hud() {
  if (!units.length) return;
  $('#fA').textContent = fmt(able[0]); $('#fB').textContent = fmt(able[1]);
  const t = able[0] + able[1] || 1; $('#barA').style.width = able[0] / t * 100 + '%'; $('#barB').style.width = able[1] / t * 100 + '%';
  for (const b of cardsEl.querySelectorAll('.card')) {
    const u = units[+b.dataset.id], mo = c01(1 - u.fear);
    b.querySelector('b').textContent = fmt(u.dead ? 0 : u.able);
    b.querySelector('.hp s').style.width = (u.dead ? 0 : u.able / u.init * 100) + '%';
    const ms = b.querySelector('.mo s'); ms.style.width = mo * 100 + '%'; ms.style.background = mo > .55 ? '#9ccf62' : mo > .35 ? '#e7c14a' : '#ff6a4f';
    b.querySelector('.st s').style.width = c01(u.stam) * 100 + '%';
    b.querySelector('.flag').textContent = u.pend ? '⋯' : !u.cmd ? '!' : u.general ? 'G' : '';
    b.classList.toggle('sel', sel.has(u.id)); b.classList.toggle('rout', u.routed && !u.dead); b.classList.toggle('dead', u.dead); b.classList.toggle('fight', !u.dead && !u.routed && u.fightFrac > .03);
  }
  for (const id of [...sel]) { const u = units[id]; if (!u || u.dead || u.routed) sel.delete(id); }
  const sp = $('#spd'); sp.textContent = speed + '×' + (phase === 'run' && effSpeed < speed * .8 ? ` (real ${effSpeed.toFixed(1)}×)` : '');
  $('#perf').textContent = `sim ${simMs.toFixed(1)} ms · ${Math.floor(simTime / 60)}:${String(Math.floor(simTime % 60)).padStart(2, '0')}`;
}
let panelT = 0;
function requestPanel() { if (sel.size !== 1) { panel.hidden = true; return; } sim.post({ t: 'unitInfo', id: [...sel][0] }); }
const SNAME = ['em forma', 'hesitando', 'travados', 'fugindo', 'em fúria', 'feridos recuando', 'caídos', 'rendidos'];
const SCOLOR = ['#d9cfb4', '#c7c39a', '#9a9ab8', '#e8e2d0', '#ffa328', '#c0504a', '#6b4a3a', '#cfc8a0'];
const ORIGENS = D.faccoes.ingleses.origens.map(o => o.nome);
function drawPanel(I) {
  if (!I || sel.size !== 1 || I.id !== [...sel][0]) { if (sel.size !== 1) panel.hidden = true; return; }
  const K = kits[I.kit], n = I.n, a = I.avg;
  const rows = [[SNAME[0], I.cnt[0] - Math.min(I.cnt[0], I.fight), SCOLOR[0]], ['combatendo', I.fight, '#ff6a4f'], ...[1, 2, 4, 3, 5, 6, 7].map(k => [SNAME[k], I.cnt[k], SCOLOR[k]])];
  const eta = I.pend ? ` · ordem a caminho${I.eta > .5 ? `, cerca de ${Math.ceil(I.eta)} s` : ''}` : '';
  panel.innerHTML = `<h3>${esc(I.nm)} ${I.num}${I.general ? ' · guarda do general' : ''}</h3>` +
    `<p>${esc(ORIGENS[I.tier] || '')} · ${fmt(n)} vivos de ${fmt(I.init)} · disciplina ${pc(I.disc)}${I.joined ? ` · ${fmt(I.joined)} agregados` : ''}</p>` +
    `<p>${esc(K.arma)}${K.tiro ? ' e ' + esc(K.tiro) : ''} · ${esc(K.tronco)} · ${esc(K.cabeca)}${K.escudo !== 'sem escudo' ? ' · ' + esc(K.escudo) : ''} · cerca de ${K.peso} kg de armadura</p>` +
    `<dl><div><dt>Força</dt><dd>${pc(a[0])}</dd></div><div><dt>Destreza</dt><dd>${pc(a[1])}</dd></div><div><dt>Exper.</dt><dd>${pc(a[2])}</dd></div><div><dt>Arma</dt><dd>${pc(a[3])}</dd></div><div><dt>Armad.</dt><dd>${pc(a[4])}</dd></div></dl>` +
    rows.map(([l, v, c]) => `<div class="st"><span>${l}</span><i><s style="width:${n ? v / n * 100 : 0}%;background:${c}"></s></i><span>${fmt(v)}</span></div>`).join('') +
    `<p>Moral ${pc(a[5])} · medo ${pc(a[6])} · fôlego ${pc(a[7])} · idade média ${Math.round(a[8])}${K.tiro ? ` · ${Math.round(I.ammo)} flechas por homem` : ''}</p>` +
    `<p>Feridos: ${fmt(I.wn[1])} leves · ${fmt(I.wn[2])} médios · ${fmt(I.wn[3])} graves</p>` +
    (I.ex ? `<p>${[[I.ex[0], 'atordoados'], [I.ex[1], 'desacordados'], [I.ex[2], 'arrastando feridos'], [I.ex[3], 'levando presos'], [I.ex[4], 'doentes'], [I.ex[5], 'trazidos à força']].filter(e => e[0]).map(e => fmt(e[0]) + ' ' + e[1]).join(' · ') || 'Ninguém atordoado ou desacordado'}</p>` : '') +
    `<p>Mortos: ${fmt(I.lost[0])} na hora · ${fmt(I.lost[1])} sangraram · ${fmt(I.lost[2])} deixaram o campo</p>` +
    `<p>${I.cmd ? 'Com comando' : 'Sem oficiais: ordens esperam um sargento assumir'} · ${I.std ? 'estandarte de pé' : 'estandarte perdido'}${eta}</p>` +
    `<div class="acts"><button id="pPurs" aria-pressed="${I.pursue}">Perseguir quem fugir</button><button id="pHalt">Parar (H)</button></div>`;
  panel.hidden = false;
  $('#pPurs').onclick = togglePursue; $('#pHalt').onclick = () => sim.post({ t: 'orders', list: selUnits().map(u => ({ id: u.id, kind: 'halt' })) });
}
const evEl = $('#events');
function toast(text) { const d = document.createElement('div'); d.textContent = text; evEl.appendChild(d); while (evEl.children.length > 4) evEl.firstChild.remove(); setTimeout(() => { d.style.opacity = 0; setTimeout(() => d.remove(), 700); }, 6000); }
function showEnd(m) {
  const won = m.winner === 0;
  $('#endT').textContent = won ? 'Vitória' : 'Derrota';
  $('#endP').textContent = `${Math.floor(m.time / 60)}:${String(Math.floor(m.time % 60)).padStart(2, '0')} de batalha`;
  const row = t => { const i = m.initT[t], dead = m.lost[t][0] + m.lost[t][1]; return `<tr><td>${esc(m.names[t])}</td><td>${fmt(i)}</td><td>${fmt(m.lost[t][0])}</td><td>${fmt(m.lost[t][1])}</td><td>${fmt(m.lost[t][2])}</td><td>${fmt(m.pris[t])}</td><td>${(dead / i * 100).toFixed(1)}%</td></tr>`; };
  $('#endTab').innerHTML = `<tr><th></th><th>Início</th><th>Na hora</th><th>Sangraram</th><th>Fugiram</th><th>Presos</th><th>Mortos</th></tr>${row(0)}${row(1)}`;
  const FT = ['ileso', 'morto em combate', 'morreu sangrando', 'fugiu do campo', '', 'morto como prisioneiro', 'morto no chão', 'pisoteado no aperto', 'ferido', 'prisioneiro'];
  $('#endRoll').innerHTML = [0, 1].map(t => { const L = (m.roll || [[], []])[t].filter(e => e[1] !== 0).slice(0, 14);
    return `<div><h4>${esc(m.names[t])}: nobres e oficiais</h4>${L.length ? L.map(e => `<p><button class="lnk" data-i="${e[0]}">${esc(nameOf(e[0]).nome)}</button> — ${FT[e[1]]}${e[2] >= 0 && (e[1] === 1 || e[1] === 6) ? ' por ' + esc(nameOf(e[2]).nome) : ''}</p>`).join('') : '<p>Nenhum morto, ferido ou preso.</p>'}</div>`; }).join('') +
    `<p class="late">Feridos graves que dificilmente sobreviveriam aos dias seguintes, sem tratamento: ${fmt(m.late ? m.late[0] : 0)} ${esc(m.names[0].toLowerCase())}, ${fmt(m.late ? m.late[1] : 0)} ${esc(m.names[1].toLowerCase())} (regra do jogo: ferimento grave, artéria cortada ou mais de 30% do sangue perdido).</p>`;
  $('#endRoll').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; $('#end').hidden = true; sim.post({ t: 'who', i: +b.dataset.i }); whoI = +b.dataset.i; };
  setTimeout(() => { $('#end').hidden = false; }, 1200);
}
$('#watch').onclick = () => { $('#end').hidden = true; };
$('#again').onclick = () => showSetup();
function togglePause() { paused = !paused; sim.post({ t: 'pause', v: paused }); $('#pause').textContent = paused ? 'Continuar' : 'Pausar'; }
function toggleFear() { showFear = !showFear; sim.post({ t: 'fear', v: showFear }); $('#fear').setAttribute('aria-pressed', showFear ? 'true' : 'false'); }
$('#pause').onclick = togglePause; $('#fear').onclick = toggleFear;
$('#spd').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : speed === 4 ? 8 : 1; sim.post({ t: 'speed', v: speed }); };
$('#helpX').onclick = () => { $('#help').hidden = true; try { localStorage.setItem('hoste-help2', '0'); } catch (e) {} };

/* ---------- laço ---------- */
let last = performance.now(), hudT = 0;
function loop(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  panKeys(dt); render(); overlay();
  if ((hudT += dt) > .25) { hudT = 0; hud(); tipDraw(); }
  if ((panelT -= dt) <= 0) { panelT = .5; requestPanel(); }
  if (whoI >= 0 && (whoT -= dt) <= 0) { whoT = .7; sim.post({ t: 'who', i: whoI }); }
  requestAnimationFrame(loop);
}
addEventListener('resize', resize);
resize(); startSim(); setupUI(); requestAnimationFrame(loop);
window.__hoste = { post: m => sim.post(m), cam, units: () => units, phase: () => phase, msgs: () => messengers };
}
