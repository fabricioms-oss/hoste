/* Hoste — simulação. Roda num worker; se o navegador não permitir, roda na própria página.
   Cada soldado é um indivíduo. Regras e números: documento de pesquisa em HOSTE_DATA.DOC */
function createSim(post) {
  'use strict';
  const D = HOSTE_DATA;
  const DT = 1 / 15, CELL = 2.5, ENG = 2.8, E2 = ENG * ENG, FC = 8, TC = 4, FSTEP = 3;
  const S_FORM = 0, S_HES = 1, S_FRZ = 2, S_FLEE = 3, S_BRK = 4, S_RET = 5, S_DOWN = 6, S_SURR = 7;
  const HEAD = 0, TORSO = 1, ARM = 2, LEG = 3;
  const F_STD = 1, F_GEN = 2, F_ART = 4, F_LEGW = 8, F_ARMW = 16, F_UP = 32, F_HW = 64, F_DISM = 128;
  const DMGI = { corte: 0, ponta: 1, contundente: 2 };
  const BLEEDR = [0, .0006, .0022, .0065], CLOT = [1, Math.pow(.995, DT), Math.pow(.998, DT), Math.pow(.9995, DT)];
  const WFEAR = [0, .06, .15, .3], WTER = [0, .02, .08, .2];
  const rnd = Math.random;
  const c01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const lerp = (r, t) => r[0] + (r[1] - r[0]) * t;

  // ---------- estado ----------
  let N = 0, NS = 0, MARKS = 0, phase = 'idle', paused = false, speed = 1, over = false, time = 0, stepN = 0, aiBoth = false, wantFear = false;
  let X, Y, VX, VY, IX, IY, CD, RL, CH, JX, JY, KEY, STR, DEX, EXP, QW, QA, BMOR, MOR, DISC, SPF, FEAR, BLOOD, BLEED, STT, DEC, NF, NFL, NVX, NVY, STAM, SMAX, AGR, LUN, LCD, PRESS, DNT;
  let TEAM, ALIVE, KIT, CV, RANK, ORIG, ST, WND, REAR, AMMO, FLAGS, AGE;
  let UNIT, ROW, COL, CELLI, sorted, BST, TMP, MARK, SQD, GX, GY, GVX, GVY, GAX, GAY, GFR, GPK, GST, GSQ, GPR, SQLOSS;
  let units = [], kits = [], teams = [], generals = [-1, -1];
  let UAX, UAY, UFX, UFY, USP, UCOLS, UFIRE, USEL, UPACE, UPURS, UANT, UORD, UKIT, UERR0, UHOLD;
  let uCnt, uDown, uND, uNX, uNY, uCX, uCY, uCC, uErr, uErrN, uFight, uFlee, uFearS, uStam, uAmmo, uSurr;
  let W2 = 800, H2 = 600, GW = 1, GH = 1, cellStart, cellCount, cellFill;
  let FW = 1, FH = 1, FS = 1, DENn, DENB, TER, TT, COU, NOI, FSUM, FCNT, FTEX, fearDirty = false;
  let STK = null, STKT = null, stakeP = null;
  let TW = 1, THh = 1, HGT, MUD, FOR, WAT, TSPD, TFAT, HGX, HGY, hmin = 0, hmax = 1;
  let CPX, CCOL, ccount = 0, cSent = 0;
  let FAX, FAY, SWG, DRT, ARS, SWT; // SWT: último golpe (tipo+1) | 8 = arma na outra mão
  let SWD, PTG, ROOM, HNX, HNY; // duração do golpe em curso; alvo do golpe que ainda não chegou (-1); espaço livre à frente (m)
  // direção do olhar, golpe em curso, gotejar de sangue, flechas cravadas
  // estado do indivíduo além do básico
  let F2, F3, STN, SCR, ATK, LINK, LTIM, LGT, LGC, LGA, LGN, FATE, FBY, DTM, CIDX;
  let ASP, BUND, DLD, BODY = null, STANDC = null, TRN, ACL, MSGK = null, MASS, DUCK, HREAR, SLX, SLY, GMS, AVX, AVY, GPH, WDK, WPN, WBR, CRX, CRY; // massa (kg), encolhido, cavalo empinando, deslize da queda
  const msgMarked = []; // giro (rad/s) e aceleração para a frente (m/s²), para o corpo animar com peso // falta de ar, corpos por baixo ao cair, peso por cima; corpos no chão e gente de pé por célula
  const G_UNC = 1, G_HELM = 2, G_DIS = 4, G_LH = 8, G_PRIS = 16, G_CARRY = 32, G_CARRIED = 64, G_ESC = 128;
  const H_FORCED = 1, H_SICK = 2, H_FAINT = 4, H_SH2 = 8, H_SH3 = 16, H_LANCE = 32;
  const NLOG = 10, WIDMAP = { espada: 1, espada_curta: 2, lanca: 3, machado: 4, acha: 5, maca: 6, malho: 7, lanca_montada: 8 };
  let massacre = [false, false], hitW = 0, msgSeq = 0;
  // histórico de cada soldado: tipo | local<<6 | lado<<9 | arma<<11 | gravidade<<15 | fresta<<17 | direção<<20
  function logE(i, type, other, loc, side, wpn, lv, gap, dir, xb) {
    const k = i * NLOG + (LGN[i] % NLOG); if (LGN[i] < 65000) LGN[i]++;
    LGT[k] = time; LGA[k] = other; LGC[k] = type | (loc << 6) | (side << 9) | (wpn << 11) | (lv << 15) | (gap << 17) | (dir << 20) | ((xb || 0) << 22);
  }
  // tipos de golpe: de cima (cabeça e ombros), lateral pela esquerda ou pela direita do alvo (braço, tronco, lado da cabeça), estocada (tronco e rosto), baixo (pernas)
  const SW_TOP = 0, SW_SL = 1, SW_SR = 2, SW_TH = 3, SW_LOW = 4;
  // peso de cada golpe por arma (de cima, lateral, estocada, baixo), na ordem de WIDMAP; 9 = punhal
  const SWW = [[1, 1, 1, .3], [1, 1.1, .8, .25], [.4, .4, 2, .15], [.12, .05, 2.4, .06], [1.2, 1, .05, .4], [1, .9, .6, .5], [1.2, 1, 0, .12], [1.3, 1, 0, .06], [0, 0, 1, 0], [.25, .15, 2, 0]];
  const SWE = [1.1, 1, 1, .85, .85], SWS = [1.15, 1.1, 1.1, .85, .9]; // energia e fôlego por tipo de golpe
  function plated(j) { const kj = KIT[j]; return KTORSO[kj] >= 3 || (KHEAD[kj] === 2 && (F2[j] & G_HELM) === 0); }
  // cada soldado escolhe o golpe pela arma, pelo espaço, pelo alvo (caído, armadura, escudo) e pelo cansaço
  function chooseSwing(i, j, w, downed) {
    const ww = SWW[w] || SWW[0]; let a = ww[0], b = ww[1], c = ww[2], e = ww[3];
    if (downed) { b = 0; e = 0; a += .2; c += .3; } // caído: de cima ou estocada para baixo (Towton)
    else {
      const q = c01((PRESS[i] - .35) / .8); b *= 1 - .9 * q; e *= 1 - .6 * q; a *= 1 - .35 * q; c *= 1 + .6 * q; // no aperto não cabe golpe largo
      if (plated(j)) { c *= w === 5 ? 1.4 : 2.2; b *= .5; if (w !== 5 && w !== 6 && w !== 7) a *= .6; } // placa: a ponta nas frestas; acha, maça e malho batem com o martelo
      const sh = KSHIELD[KIT[j]]; if (sh) { a *= 1.2; e *= 1 + .4 * sh; } // escudo: por cima e por baixo (Visby)
      const s = STAM[i]; a *= .45 + .55 * s; b *= .55 + .45 * s; e *= .6 + .4 * s; // cansado: golpe curto
    }
    let r = rnd() * (a + b + c + e);
    if ((r -= a) < 0) return SW_TOP; if ((r -= c) < 0) return SW_TH; if ((r -= e) < 0 || b <= 0) return b <= 0 && e <= 0 ? (a > 0 ? SW_TOP : SW_TH) : SW_LOW;
    // lateral: o destro corta de direita, que cai no lado esquerdo do alvo; procura o lado sem escudo e sem a arma
    const ljr = (F2[j] & G_LH) !== 0, off = ljr ? 1 : 0, sh = KSHIELD[KIT[j]];
    let pL = (F2[i] & G_LH) ? .35 : .65;
    pL += (off === 0 ? 1 : -1) * (sh ? -.18 * sh : .1 * (DEX[i] + EXP[i]));
    return rnd() < pL ? SW_SL : SW_SR;
  }
  function swDmg(w, sw, pl) { return w === 6 || w === 7 ? 2 : w === 5 ? (sw === SW_TH ? 1 : pl && sw !== SW_LOW ? 2 : 0) : w === 3 || w === 8 || w === 9 ? 1 : sw === SW_TH ? 1 : 0; }
  const SAR = new Float32Array(65536 * 3); let sarN = 0, sarSent = 0; // flechas cravadas no chão: x, y, ângulo
  const BEV = new Float32Array(4096 * 5); let bevN = 0, hitDX = 0, hitDY = 1; // eventos de sangue para o chão
  function bev(x, y, a, sz, kind) { if (bevN >= 4096) return; const o = bevN++ * 5; BEV[o] = x; BEV[o + 1] = y; BEV[o + 2] = a; BEV[o + 3] = sz; BEV[o + 4] = kind; }
  const angB = (x, y) => ((Math.atan2(y, x) * 40.743665 + 512) | 0) & 255; // 256 passos por volta
  const AMAX = 50000;
  const AX0 = new Float32Array(AMAX), AY0 = new Float32Array(AMAX), AX1 = new Float32Array(AMAX), AY1 = new Float32Array(AMAX), AT = new Float32Array(AMAX), ADUR = new Float32Array(AMAX), APK = new Float32Array(AMAX), AE = new Float32Array(AMAX), ADF = new Float32Array(AMAX);
  const AKIND = new Uint8Array(AMAX), ASH = new Int32Array(AMAX);
  const DBG = { whiff: [0, 0], impact: [0, 0], refall: [0, 0], pathMs: 0, pathN: 0, msgNew: 0, msgKill: 0, msgDel: 0, msgT: 0, msgD: 0, msgOv: 0, msgSteps: 0, trip: [0, 0], push: [0, 0], pinned: [0, 0], crush: [0, 0], fired: [0, 0], hit: [0, 0], horse: [0, 0], horseFall: [0, 0], stake: [0, 0], shield: [0, 0], armor: [0, 0], wound: [0, 0], kill: [0, 0], swc: [0, 0, 0, 0, 0], swp: [0, 0, 0, 0, 0], swd: [0, 0, 0, 0, 0], swk: [0, 0, 0, 0, 0], swz: new Array(30).fill(0) };
  let acount = 0;
  let lost = [[0, 0, 0], [0, 0, 0]], initT = [0, 0];
  const ARMY = [0, 0], ARMYEV = [0, 0];
  let messengers = [], events = [], weather = null, cfg = null, deployZones = [];
  let KWID, KWID2, KREACH, KSEP, KLOAD, KTYPE, KSHIELD, KHEAD, KTORSO, KLIMB, KHORSE, KHARM, KE0, KE1, KDMG, KCD, KLANCE, KE20, KE21, KDMG2, KMIS, KMR, KME0, KME1, KMI0, KMI1, KMARCH, KRUN;
  let pool = { pos: [], col: [] };

  function alloc(n) {
    const F = () => new Float32Array(n), U = () => new Uint8Array(n), I = () => new Int32Array(n);
    X = F(); Y = F(); VX = F(); VY = F(); IX = F(); IY = F(); CD = F(); RL = F(); CH = F(); JX = F(); JY = F(); KEY = F();
    STR = F(); DEX = F(); EXP = F(); QW = F(); QA = F(); BMOR = F(); MOR = F(); DISC = F(); SPF = F(); FEAR = F(); BLOOD = F(); BLEED = F();
    STT = F(); DEC = F(); NF = F(); NFL = F(); NVX = F(); NVY = F(); STAM = F(); SMAX = F(); AGR = F(); LUN = F(); LCD = F(); PRESS = F(); DNT = F(); // DNT: hora em que caiu (só para a animação da queda)
    TEAM = U(); ALIVE = U(); KIT = U(); CV = U(); RANK = U(); ORIG = U(); ST = U(); WND = U(); REAR = U(); AMMO = U(); FLAGS = U(); AGE = U();
    UNIT = I(); ROW = I(); COL = I(); CELLI = I(); sorted = I(); BST = I(); TMP = I(); MARK = new Uint32Array(n); SQD = I();
    GX = F(); GY = F(); GVX = F(); GVY = F(); GAX = F(); GAY = F(); GFR = F(); GPK = U(); GST = U(); GSQ = I(); GPR = F();
    CPX = new Float32Array(n * 4); CCOL = new Uint8Array(n * 8); FAX = F(); FAY = F(); SWG = F(); DRT = F(); ARS = U(); SWT = U(); SWD = F(); HNX = F(); HNY = F(); PTG = new Int32Array(n).fill(-1); ROOM = F().fill(3);
    ASP = F(); BUND = F(); DLD = F(); TRN = F(); ACL = F(); MASS = F(); DUCK = F(); HREAR = F(); SLX = F(); SLY = F(); GMS = F(); AVX = F(); AVY = F(); GPH = F(); WDK = F(); WPN = F(); WBR = F(); CRX = F(); CRY = F(); F2 = U(); F3 = U(); STN = F(); SCR = F(); ATK = U(); LINK = I(); LTIM = F(); FATE = U(); FBY = I(); DTM = F(); CIDX = new Int32Array(n * 2);
    LGT = new Float32Array(n * NLOG); LGC = new Uint32Array(n * NLOG); LGA = new Int32Array(n * NLOG); LGN = new Uint16Array(n);
    pool = { pos: [], col: [] };
  }

  // ---------- aleatório com semente (terreno) ----------
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function makeNoise(seed) {
    const r = mulberry(seed), P = new Uint8Array(512), V = new Float32Array(256);
    for (let i = 0; i < 256; i++) { P[i] = i; V[i] = r(); }
    for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = P[i]; P[i] = P[j]; P[j] = t; }
    for (let i = 0; i < 256; i++) P[i + 256] = P[i];
    const h = (x, y) => V[P[(P[x & 255] + y) & 255]];
    const n = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
    return (x, y, o) => { let v = 0, a = .5, s = 0; for (let k = 0; k < (o || 4); k++) { v += a * n(x, y); s += a; x = x * 2.03 + 17.1; y = y * 2.03 + 3.7; a *= .5; } return v / s; };
  }

  // ---------- montar batalha ----------
  function newBattle(c) {
    cfg = c; STK = null; STKT = null; stakeP = null; sarN = sarSent = 0; bevN = 0;
    const ep = D.epocas.find(e => e.id === c.epoca), mt = ep.confrontos.find(m => m.id === c.confronto);
    const fa = D.faccoes[mt.a], fb = D.faccoes[mt.b];
    const facs = c.lado === 0 ? [fa, fb] : [fb, fa];
    const ratio = c.lado === 0 ? mt.razao : [mt.razao[1], mt.razao[0]];
    const R = D.regioes[mt.regiao];
    const rr = mulberry(c.seed || 1);
    weather = pickWeather(R, c.clima, rr);
    const keys = c.lado === 0 ? [mt.a, mt.b] : [mt.b, mt.a];
    teams = facs.map((f, t) => ({ f, key: keys[t], total: Math.round(c.total * ratio[t] / (ratio[0] + ratio[1])), cultura: f.cultura, doutrina: f.doutrina, saude: (mt.saude || {})[keys[t]] || null }));
    // planos dos regimentos
    kits = []; const plans = [];
    for (let t = 0; t < 2; t++) {
      for (const tpl of teams[t].f.unidades) {
        const k = kits.length; kits.push(makeKit(tpl, teams[t].f));
        const n = Math.max(30, Math.round(teams[t].total * tpl.parte / tpl.regimentos));
        for (let r = 0; r < tpl.regimentos; r++) plans.push({ team: t, tpl, kit: k, n, r });
      }
    }
    for (let t = 0; t < 2; t++) { teams[t].mkit = kits.length; kits.push(makeKit(MSG_TPL, teams[t].f)); } // mensageiros
    N = plans.reduce((s, p) => s + p.n, 0); alloc(N); buildKitArrays(); massacre = [false, false]; msgSeq = 0;
    // geometria
    const GAP = 300;
    const dimOf = p => { const K = kits[p.kit], c2 = p.tpl.fileiras ? Math.ceil(p.n / p.tpl.fileiras) : Math.max(6, Math.round(Math.sqrt(p.n * K.ck))); return { c: c2, w: c2 * K.sp, d: Math.ceil(p.n / c2) * K.sp }; };
    let maxW = 0, maxD = 0; const halfW = [0, 0];
    const layout = [[], []];
    for (let t = 0; t < 2; t++) {
      const pl = plans.filter(p => p.team === t);
      const front = pl.filter(p => p.tpl.linha === 0 && !p.tpl.flanco), flank = pl.filter(p => p.tpl.linha === 0 && p.tpl.flanco), back = pl.filter(p => p.tpl.linha === 1);
      const left = flank.filter((p, i) => i % 2 === 0), right = flank.filter((p, i) => i % 2 === 1);
      const row = [...left, ...front, ...right];
      const widths = row.map(p => dimOf(p).w), tw = widths.reduce((a, b) => a + b, 0) + 10 * (row.length - 1);
      let x = -tw / 2; const sg = t ? -1 : 1;
      row.forEach((p, i) => { const dm = dimOf(p); layout[t].push({ p, ax: x + dm.w / 2, ay: sg * GAP / 2, c: dm.c }); x += dm.w + 10; maxD = Math.max(maxD, dm.d); });
      const bw = back.map(p => dimOf(p).w), bt = bw.reduce((a, b) => a + b, 0) + 30 * (back.length - 1);
      let bx = -bt / 2; const fd = Math.max(...front.map(p => dimOf(p).d), 10);
      back.forEach(p => { const dm = dimOf(p); layout[t].push({ p, ax: bx + dm.w / 2, ay: sg * (GAP / 2 + fd + 45), c: dm.c }); bx += dm.w + 30; maxD = Math.max(maxD, fd + 45 + dm.d); });
      maxW = Math.max(maxW, tw, bt); halfW[t] = Math.max(tw, bt) / 2;
    }
    W2 = maxW / 2 + 520; H2 = GAP / 2 + maxD + 420;
    GW = Math.ceil(2 * W2 / CELL) + 2; GH = Math.ceil(2 * H2 / CELL) + 2;
    cellStart = new Int32Array(GW * GH); cellCount = new Int32Array(GW * GH); cellFill = new Int32Array(GW * GH); BODY = new Float32Array(GW * GH); STANDC = new Uint16Array(GW * GH); MSGK = new Int16Array(GW * GH); msgMarked.length = 0;
    FW = Math.ceil(2 * W2 / FC) + 3; FH = Math.ceil(2 * H2 / FC) + 3; FS = FW * FH;
    DENn = new Float32Array(2 * FS); DENB = new Float32Array(2 * FS); TER = new Float32Array(2 * FS); TT = new Float32Array(2 * FS); COU = new Float32Array(2 * FS);
    NOI = new Float32Array(FS); FSUM = new Float32Array(2 * FS); FCNT = new Float32Array(2 * FS); FTEX = new Uint8Array(FS * 4);
    genTerrain(R, maxW / 2, GAP, rr, halfW);
    deployZones = [0, 1].map(t => { const sg = t ? -1 : 1; const y0 = sg * (GAP / 2 - 30), y1 = sg * (GAP / 2 + maxD + 160); return { x0: -maxW / 2 - 200, x1: maxW / 2 + 200, y0: Math.min(y0, y1), y1: Math.max(y0, y1) }; });
    // soldados
    units = []; lost = [[0, 0, 0], [0, 0, 0]]; initT = [0, 0]; ARMY[0] = ARMY[1] = ARMYEV[0] = ARMYEV[1] = 0;
    let s = 0; const sqBase = { v: 0 };
    for (let t = 0; t < 2; t++) {
      const byTpl = new Map();
      for (const L of layout[t]) { if (!byTpl.has(L.p.tpl)) byTpl.set(L.p.tpl, []); byTpl.get(L.p.tpl).push(L); }
      for (const [tpl, Ls] of byTpl) {
        const tot = Ls.reduce((a, L) => a + L.p.n, 0), pool2 = new Int32Array(tot);
        for (let j = 0; j < tot; j++, s++) { genSoldier(s, t, Ls[0].p.kit, tpl, teams[t].f.origens); pool2[j] = s; }
        pool2.sort((a, b) => KEY[b] - KEY[a]);
        // os melhores regimentos no centro
        const order = Ls.slice().sort((a, b) => Math.abs(a.ax) - Math.abs(b.ax));
        let off = 0;
        for (const L of order) { makeUnit(t, L.p.kit, tpl, pool2.subarray(off, off + L.p.n), L.ax, L.ay, L.c, sqBase); off += L.p.n; }
      }
    }
    const U = units.length, F = () => new Float32Array(U), I = () => new Int32Array(U);
    UAX = F(); UAY = F(); UFX = F(); UFY = F(); USP = F(); UCOLS = I(); UFIRE = new Int16Array(U); USEL = new Uint8Array(U); UPACE = F(); UPURS = new Uint8Array(U); UANT = F(); UORD = new Uint8Array(U); UHOLD = new Uint8Array(U); UKIT = new Int16Array(U); UERR0 = F();
    uCnt = I(); uDown = I(); uND = I(); uCC = I(); uErrN = I(); uFight = I(); uFlee = I(); uSurr = I(); uNX = F(); uNY = F(); uCX = F(); uCY = F(); uErr = F(); uFearS = F(); uStam = F(); uAmmo = F();
    SQLOSS = new Float32Array(sqBase.v + 1);
    for (const u of units) { UCOLS[u.id] = Math.min(u.cols, u.n); UKIT[u.id] = u.kit; }
    // generais
    generals = [-1, -1];
    for (let t = 0; t < 2; t++) {
      const cand = units.filter(u => u.team === t).sort((a, b) => (kits[b.kit].type === 2) - (kits[a.kit].type === 2) || b.tier - a.tier)[0];
      if (cand && cand.off.length) { const g = cand.off[0]; RANK[g] = 4; FLAGS[g] |= F_GEN; generals[t] = g; cand.general = true; }
    }
    const per = {}; for (const u of units.slice().sort((a, b) => a.team - b.team || a.kit - b.kit || a.ax - b.ax)) { const k = u.team + ':' + u.kit; per[k] = (per[k] || 0) + 1; u.num = per[k]; }
    acount = 0; ccount = 0; cSent = 0; time = 0; stepN = 0; over = false; messengers = []; events = [];
    phase = 'deploy'; paused = false;
    // IA também posiciona: já nasce no lugar do modelo
    for (const u of units) if (u.team === 1 || aiBoth) aiInitialFlags(u);
    for (let i = 0; i < N; i++) MASS[i] = 64 + 20 * (((i * 2654435761) >>> 0) % 1000) / 1000 + KLOAD[KIT[i]] * 35;
    sync(); buildGrid();
    postInit();
  }
  function pickWeather(R, clima, rr) {
    let w = { chuva: false, neblina: false, vento: [0, 0], nome: 'seco' };
    let c = clima;
    if (!c || c === 'auto') { const r = rr(); c = r < R.chuva ? 'chuva' : r < R.chuva + R.neblina * (1 - R.chuva) ? 'neblina' : rr() < R.vento ? 'vento' : 'seco'; }
    if (c === 'chuva') { w.chuva = true; w.nome = 'chuva'; }
    if (c === 'neblina') { w.neblina = true; w.nome = 'neblina'; }
    if (c === 'vento' || (c === 'chuva' && rr() < .5)) { const a = rr() * Math.PI * 2, sp = 3 + rr() * 6; w.vento = [Math.cos(a) * sp, Math.sin(a) * sp]; if (c === 'vento') w.nome = 'vento'; }
    w.visib = w.neblina ? 90 : 450;
    return w;
  }
  const MSG_TPL = { id: 'msg', nome: 'Mensageiro', tipo: 'cavalaria', parte: 0, regimentos: 0, arma: 'espada', elmo: 0, tronco: 1, membros: 0, escudo: 0, cavalo: true, armaduraCavalo: 0, origem: [0, 0, 1, 0, 0] };
  function makeKit(tpl, fac) {
    const A = D.armaduras, arma = D.armas[tpl.arma], arma2 = D.armas[tpl.arma2 || tpl.arma], mis = tpl.tiro ? D.tiro[tpl.tiro] : null;
    const type = tpl.tipo === 'cavalaria' ? 2 : tpl.tipo === 'tiro' ? 1 : 0;
    const peso = A[tpl.tronco].peso + A[tpl.membros].peso * .6 + tpl.elmo * 2;
    const load = peso / 35;
    return {
      tpl, fac, type, nome: tpl.nome, arma, arma2, mis, load, peso,
      sp: type === 2 ? 2.3 : type === 1 ? 1.6 : 1.25, ck: type === 2 ? 1.6 : type === 1 ? 5 : 2.6,
      sep: type === 2 ? .95 : .55, reach: arma.alcance,
      head: tpl.elmo, torso: tpl.tronco, limb: tpl.membros, shield: tpl.escudo, horse: tpl.cavalo ? 1 : 0, harm: tpl.armaduraCavalo || 0,
      march: type === 2 ? 1.8 : 1.3 * (1 - .1 * Math.min(1, load)), run: type === 2 ? 6.7 : 3.6 * (1 - .35 * load), trot: 3.6
    };
  }
  function buildKitArrays() {
    const n = kits.length, F = () => new Float32Array(n), U = () => new Uint8Array(n);
    KREACH = F(); KSEP = F(); KLOAD = F(); KTYPE = U(); KSHIELD = U(); KHEAD = U(); KTORSO = U(); KLIMB = U(); KHORSE = U(); KHARM = U();
    KE0 = F(); KE1 = F(); KDMG = U(); KCD = F(); KLANCE = U(); KE20 = F(); KE21 = F(); KDMG2 = U();
    KMIS = new Int8Array(n); KMR = F(); KME0 = F(); KME1 = F(); KMI0 = F(); KMI1 = F(); KMARCH = F(); KRUN = F(); KWID = U(); KWID2 = U();
    kits.forEach((k, i) => {
      KREACH[i] = k.horse && k.arma.nome === 'lança de cavaleiro' ? k.arma2.alcance + .6 : k.reach; KSEP[i] = k.sep; KLOAD[i] = k.load; KTYPE[i] = k.type; KSHIELD[i] = k.shield;
      KHEAD[i] = k.head; KTORSO[i] = k.torso; KLIMB[i] = k.limb; KHORSE[i] = k.horse; KHARM[i] = k.harm;
      KE0[i] = k.arma.e[0]; KE1[i] = k.arma.e[1]; KDMG[i] = DMGI[k.arma.dano]; KCD[i] = k.arma.cd;
      KLANCE[i] = k.arma.nome === 'lança de cavaleiro' ? 1 : 0; KE20[i] = k.arma2.e[0]; KE21[i] = k.arma2.e[1]; KDMG2[i] = DMGI[k.arma2.dano];
      if (KLANCE[i]) { KCD[i] = k.arma2.cd; }
      KMIS[i] = k.mis ? 1 : -1; if (k.mis) { KMR[i] = k.mis.alcance; KME0[i] = k.mis.e[0]; KME1[i] = k.mis.e[1]; KMI0[i] = k.mis.intervalo[0]; KMI1[i] = k.mis.intervalo[1]; }
      KMARCH[i] = k.march; KRUN[i] = k.run; KWID[i] = WIDMAP[k.tpl.arma] || 1; KWID2[i] = WIDMAP[k.tpl.arma2 || k.tpl.arma] || 1;
    });
  }
  function genSoldier(s, team, kit, tpl, origens) {
    const mix = tpl.origem; let r = rnd(), p = 0; while (p < mix.length - 1 && r > mix[p]) { r -= mix[p]; p++; }
    const O = origens[p], L = a => c01(lerp(a, rnd()) + (rnd() - .5) * .08);
    STR[s] = L(O.forca); DEX[s] = L(O.destreza); EXP[s] = L(O.exp); QW[s] = L(O.qarma); QA[s] = L(O.qarm); BMOR[s] = MOR[s] = L(O.moral); ORIG[s] = p;
    AGE[s] = Math.round(lerp(O.idade, Math.pow(rnd(), 1.4)));
    KEY[s] = EXP[s] * .4 + QW[s] * .2 + QA[s] * .2 + STR[s] * .1 + DEX[s] * .1 + (rnd() - .5) * .06;
    TEAM[s] = team; KIT[s] = kit; ALIVE[s] = 1; BLOOD[s] = 1; FEAR[s] = NF[s] = .05 + (1 - EXP[s]) * .1;
    CD[s] = rnd() * 2; RL[s] = rnd() * 6; CV[s] = (rnd() * 30) | 0; BST[s] = -1; DEC[s] = rnd(); FAX[s] = 0; FAY[s] = team ? 1 : -1; DRT[s] = rnd() * 2;
    // temperamento: cerca de um quarto agressivo (Sabin, 2000)
    AGR[s] = rnd() < .25 ? .6 + rnd() * .4 : rnd() * .35;
    SMAX[s] = 1 - Math.max(0, AGE[s] - 30) * .012;
    F2[s] = rnd() < .1 ? G_LH : 0; F3[s] = 0; LINK[s] = -1; STN[s] = 0; SCR[s] = 0; ATK[s] = 0; LGN[s] = 0; FATE[s] = 0; FBY[s] = -1; LTIM[s] = 0;
    if (p === 0 && rnd() < .6) { F3[s] |= H_FORCED; BMOR[s] = MOR[s] = MOR[s] * .75; AGR[s] *= .4; } // camponês trazido à força
    if (EXP[s] < .5 && rnd() < .03) F3[s] |= H_FAINT; // reação vagal ao sangue (minoria)
    const hs = teams[team].saude; if (hs && rnd() < hs.parte) { F3[s] |= H_SICK; SMAX[s] -= .25; STR[s] *= .85; }
    STAM[s] = SMAX[s];
    const K = kits[kit]; AMMO[s] = K.mis ? K.mis.municao : 0;
  }
  function makeUnit(team, kit, tpl, mem, ax, ay, c, sqBase) {
    const n = mem.length, K = kits[kit], fy = team ? 1 : -1, fx = 0;
    const u = { id: units.length, team, kit, tpl, init: n, n, alive: n, able: n, down: 0, flee: 0, surr: 0, members: new Int32Array(n * 2 + 64), cols: c,
      ax, ay, ax0: ax, ay0: ay, fx, fy, tx: ax, ty: ay, tfx: fx, tfy: fy, cx: ax, cy: ay, order: null, reT: rnd() * 1.5, wait: 0, fightFrac: 0, err: 0, firing: null, auto: null,
      near: null, nearD: 1e9, dead: false, routed: false, fleeFrac: 0, fear: 0, lost: [0, 0, 0], off: [], std: -1, stdLost: false, joined: 0, pending: [], commandless: false,
      run: false, pursue: false, pursuing: null, pursT: 0, general: false, stam: 1, ammo: K.mis ? K.mis.municao : 0, nm: K.nome };
    u.members.set(mem);
    const nOff = Math.max(1, Math.ceil(n / 120)), nSgt = Math.ceil(n / 25), nVet = Math.round(n * .15), cols = Math.min(c, n);
    let ts = 0, ds = 0, sx = 0, sy = 0;
    for (let k = 0; k < n; k++) {
      const s = mem[k];
      RANK[s] = k < nOff ? 3 : k < nOff + nSgt ? 2 : k < nOff + nSgt + nVet ? 1 : 0; if (RANK[s] === 3) u.off.push(s);
      DISC[s] = Math.min(1, .12 + .55 * EXP[s] + .25 * BMOR[s] + .08 * RANK[s]);
      SPF[s] = .9 + .14 * STR[s] + .06 * rnd(); UNIT[s] = u.id; SQD[s] = sqBase.v + ((k / 9) | 0);
      const amp = (1.25 - DISC[s]) * .5 * K.sp; JX[s] = (rnd() - .5) * amp; JY[s] = (rnd() - .5) * amp;
      const row = (k / cols) | 0, col = k % cols, lat = (col - (cols - 1) / 2) * K.sp, dep = row * K.sp;
      X[s] = IX[s] = ax - fy * lat - fx * dep + JX[s]; Y[s] = IY[s] = ay + fx * lat - fy * dep + JY[s]; ROW[s] = row; COL[s] = col;
      ts += ORIG[s]; ds += DISC[s]; sx += X[s]; sy += Y[s];
    }
    sqBase.v += Math.ceil(n / 9) + 1;
    const sg = mem.findIndex((s, k) => RANK[s] === 2); u.std = sg >= 0 ? mem[sg] : mem[0]; FLAGS[u.std] |= F_STD;
    u.tier = Math.round(ts / n); u.disc = ds / n; u.cx = sx / n; u.cy = sy / n;
    initT[team] += n; units.push(u);
  }
  function aiInitialFlags(u) {
    const cu = teams[u.team].cultura, K = kits[u.kit];
    u.pursue = K.type === 2 ? rnd() < cu.perseguir + .3 : rnd() < cu.perseguir * .5;
  }

  // ---------- terreno ----------
  function genTerrain(R, frontHalf, GAP, rr, halfW) {
    TW = Math.ceil(2 * W2 / TC) + 1; THh = Math.ceil(2 * H2 / TC) + 1;
    const n = TW * THh; HGT = new Float32Array(n); MUD = new Uint8Array(n); FOR = new Uint8Array(n); WAT = new Uint8Array(n);
    TSPD = new Float32Array(n); TFAT = new Float32Array(n); HGX = new Float32Array(n); HGY = new Float32Array(n);
    const nz = makeNoise((rr() * 1e9) | 0), nz2 = makeNoise((rr() * 1e9) | 0), nz3 = makeNoise((rr() * 1e9) | 0);
    const defSide = teams[0].doutrina === 'defensiva' ? 0 : teams[1].doutrina === 'defensiva' ? 1 : -1;
    const yDef = defSide < 0 ? 0 : defSide === 0 ? GAP / 2 : -GAP / 2, yAtt = -yDef;
    const woods = [];
    for (let k = 0; k < (R.bosquesSoltos || 0); k++) {
      for (let tries = 0; tries < 20; tries++) {
        const x = (rr() * 2 - 1) * (W2 - 60), y = (rr() * 2 - 1) * (H2 - 60), r = 25 + rr() * 45;
        if (Math.abs(x) < frontHalf + 80 + r && Math.abs(y) < GAP / 2 + 260 + r) continue;
        woods.push([x, y, r]); break;
      }
    }
    let river = null;
    if (rr() < R.rioChance) { const side = rr() < .5 ? -1 : 1; river = { x: side * (frontHalf + 140 + rr() * 80), a: 20 + rr() * 30, f: .004 + rr() * .004, fords: [(rr() - .5) * GAP, (rr() - .5) * GAP * 1.6] }; }
    for (let j = 0; j < THh; j++) for (let i = 0; i < TW; i++) {
      const c = j * TW + i, wx = -W2 + i * TC, wy = -H2 + j * TC;
      let h = R.relevo * ((nz(wx * .004, wy * .004, 4) - .5) * 2.2) + R.relevo * .5 * ((nz2(wx * .012, wy * .012, 3) - .5) * 2);
      let f = 0;
      if (R.bosquesFlanco) {
        let t = defSide < 0 ? .5 : c01((wy - yAtt) / (yDef - yAtt));
        // o campo afunila do atacante para o defensor, até os bosques encostarem nas pontas da linha de quem defende (Agincourt)
        const hA = (defSide < 0 ? frontHalf : halfW[1 - defSide]) + 160, hD = defSide < 0 ? hA : Math.max(halfW[defSide] + 18, hA * (1 - R.afunila));
        const hw = hA + (hD - hA) * t + (nz3(wx * .02, wy * .02, 2) - .5) * 50;
        if (Math.abs(wx) > hw && Math.abs(wy) < H2 - 40) f = c01((Math.abs(wx) - hw) / 25);
      }
      for (const w of woods) { const d = Math.hypot(wx - w[0], wy - w[1]) + (nz3(wx * .03, wy * .03, 2) - .5) * 25; if (d < w[2]) f = Math.max(f, c01((w[2] - d) / 15)); }
      let wat = 0;
      if (river) { const rx = river.x + Math.sin(wy * river.f) * river.a; const d = Math.abs(wx - rx); if (d < 9) { wat = 255; for (const fy of river.fords) if (Math.abs(wy - fy) < 14) wat = 128; h -= 2.5 * (1 - d / 9); } }
      let m = 0;
      if (weather.chuva) { const mm = nz2(wx * .01 + 40, wy * .01, 3); m = c01((mm - (R.arado ? .42 : .55)) / .15); if (R.arado && Math.abs(wy) < GAP / 2 + 120 && Math.abs(wx) < frontHalf + 120) m = Math.max(m, c01((mm - .3) / .2)); }
      HGT[c] = h; FOR[c] = f * 255; MUD[c] = m * 255; WAT[c] = wat;
    }
    hmin = 1e9; hmax = -1e9; for (let c = 0; c < n; c++) { hmin = Math.min(hmin, HGT[c]); hmax = Math.max(hmax, HGT[c]); }
    for (let j = 0; j < THh; j++) for (let i = 0; i < TW; i++) {
      const c = j * TW + i, a = HGT[j * TW + Math.max(0, i - 1)], b = HGT[j * TW + Math.min(TW - 1, i + 1)], u = HGT[Math.max(0, j - 1) * TW + i], d = HGT[Math.min(THh - 1, j + 1) * TW + i];
      HGX[c] = (b - a) / (2 * TC); HGY[c] = (d - u) / (2 * TC);
      const mu = MUD[c] / 255, fo = FOR[c] / 255, wa = WAT[c] === 255 ? 1 : WAT[c] === 128 ? .3 : 0;
      TSPD[c] = Math.max(.2, 1 - .45 * mu - .4 * fo - .65 * wa); TFAT[c] = 1 + 1.0 * mu + .3 * fo + 1.0 * wa;
    }
  }
  const tcOf = (x, y) => { let i = ((x + W2) / TC + .5) | 0, j = ((y + H2) / TC + .5) | 0; if (i < 0) i = 0; else if (i >= TW) i = TW - 1; if (j < 0) j = 0; else if (j >= THh) j = THh - 1; return j * TW + i; };

  // ---------- formação ----------
  function reassign(u) {
    const m = u.members, stamp = ++MARKS; let n = 0;
    for (let i = 0; i < u.n; i++) { const s = m[i]; if (ALIVE[s] && UNIT[s] === u.id && MARK[s] !== stamp) { MARK[s] = stamp; m[n++] = s; } }
    u.n = n; let a = 0;
    for (let i = 0; i < n; i++) { const s = m[i], st = ST[s]; if (st !== S_FLEE && st !== S_DOWN && st !== S_RET && st !== S_SURR) TMP[a++] = s; }
    if (!a) return;
    const cols = Math.max(1, Math.min(u.cols, a)), rx = -u.tfy, ry = u.tfx, ox = u.tx, oy = u.ty;
    UCOLS[u.id] = cols;
    const arr = TMP.subarray(0, a);
    for (let k = 0; k < a; k++) { const s = arr[k]; KEY[s] = (X[s] - ox) * rx + (Y[s] - oy) * ry; }
    arr.sort((p, q) => KEY[p] - KEY[q]);
    const base = (a / cols) | 0, extra = a % cols; let p = 0;
    for (let c = 0; c < cols; c++) {
      const sz = base + (c < extra ? 1 : 0), seg = arr.subarray(p, p + sz);
      for (let k = 0; k < sz; k++) { const s = seg[k]; KEY[s] = -((X[s] - ox) * u.tfx + (Y[s] - oy) * u.tfy); }
      seg.sort((p2, q2) => KEY[p2] - KEY[q2]);
      for (let r = 0; r < sz; r++) { ROW[seg[r]] = r; COL[seg[r]] = c; }
      p += sz;
    }
  }
  function sync() {
    for (const u of units) { const i = u.id; UAX[i] = u.ax; UAY[i] = u.ay; UFX[i] = u.fx; UFY[i] = u.fy; USP[i] = kits[u.kit].sp; UFIRE[i] = u.firing ? u.firing.id : -1; UPURS[i] = u.pursuing ? 1 : 0; UORD[i] = u.order || u.pursuing ? 1 : 0; UHOLD[i] = (!u.order || u.order.hold) && !u.pursuing && Math.hypot(u.tx - u.ax, u.ty - u.ay) < 2 ? 1 : 0; }
  }
  function buildGrid() {
    cellCount.fill(0); STANDC.fill(0);
    for (let i = 0; i < N; i++) { if (!ALIVE[i]) continue; const c = ((((Y[i] + H2) / CELL) | 0) * GW + (((X[i] + W2) / CELL) | 0)); CELLI[i] = c; cellCount[c]++; if (ST[i] !== S_DOWN) STANDC[c]++; }
    let a = 0; for (let c = 0, L = cellCount.length; c < L; c++) { cellStart[c] = a; a += cellCount[c]; }
    NS = a; cellFill.set(cellStart);
    for (let i = 0; i < N; i++) if (ALIVE[i]) { const k = cellFill[CELLI[i]]++; sorted[k] = i; GX[k] = X[i]; GY[k] = Y[i]; GVX[k] = VX[i]; GVY[k] = VY[i]; GAX[k] = AVX[i]; GAY[k] = AVY[i]; GFR[k] = FEAR[i]; GPR[k] = PRESS[i]; GMS[k] = MASS[i] + (KHORSE[KIT[i]] === 1 && (FLAGS[i] & F_DISM) === 0 ? 550 + KHARM[KIT[i]] * 30 : 0); GPK[k] = TEAM[i] << 1 | (KHORSE[KIT[i]] === 1 && (FLAGS[i] & F_DISM) === 0 ? 1 : 0); GST[k] = ST[i]; GSQ[k] = SQD[i]; }
  }
  const cellOf = (x, y) => ((((y + H2) / CELL) | 0) * GW + (((x + W2) / CELL) | 0));
  // corpos no chão por célula de 2,5 m (fração da área coberta): um homem deitado ocupa ~0,9 m², um cavalo ~2,2 m²
  const BMAN = .9 / (CELL * CELL), BHORSE = 2.2 / (CELL * CELL);
  function bodies() {
    BODY.fill(0);
    for (let k = 0; k < ccount; k++) BODY[cellOf(CPX[k * 2], CPX[k * 2 + 1])] += (CCOL[k * 4] & 4) ? BHORSE : BMAN;
    for (let i = 0; i < N; i++) if (ALIVE[i] === 1 && ST[i] === S_DOWN) BODY[CELLI[i]] += BMAN;
  }
  const fcOf = (x, y) => (((y + H2) / FC) | 0) * FW + (((x + W2) / FC) | 0) + FW + 1;

  // ---------- corpo ----------
  function terror(x, y, team, v) { TER[team * FS + fcOf(x, y)] += v; }
  const evlog = []; let testing = false;
  function ev(s) { events.push(s); if (events.length > 20) events.shift(); if (testing) evlog.push(Math.round(time) + ' ' + s); }
  function die(s, kind) { // 0 na hora, 1 sangrou, 2 deixou o campo
    if (LINK[s] >= 0) unlink(s);
    if (FATE[s] === 0) { FATE[s] = kind === 0 ? 1 : kind === 1 ? 2 : 3; if (kind === 1) logE(s, 12, -1, 0, 0, 0, 0, 0, 0); else if (kind === 2) logE(s, 14, -1, 0, 0, 0, 0, 0, 0); }
    DTM[s] = time;
    ALIVE[s] = 0; const u = units[UNIT[s]]; u.lost[kind]++; lost[TEAM[s]][kind]++;
    if (kind !== 2) { if (SQLOSS) SQLOSS[SQD[s]] += 1; }
    if (FLAGS[s] & F_GEN && kind !== 2) { ARMYEV[TEAM[s]] += .2; ev((TEAM[s] ? 'O general inimigo' : 'Seu general') + ' caiu'); }
    if (kind === 2) return;
    terror(X[s], Y[s], TEAM[s], RANK[s] >= 3 ? 1.5 : kind === 0 ? .35 : .12);
    CIDX[ccount] = s;
    corpse(X[s], Y[s], TEAM[s] | (kind === 1 ? 2 : 0) | ((F2[s] & G_HELM) ? 8 : 0) | (Math.min(3, ARS[s]) << 4) | (ST[s] === S_DOWN && time - DNT[s] > .8 ? 64 : 0), KIT[s], angB(FAX[s], FAY[s]) + ((rnd() - .5) * 60 | 0));
    bev(X[s], Y[s], 0, kind === 1 ? 1 : .75, 2);
  }
  // mortos: [time | sangrou<<1 | cavalo<<2 | flechas<<4, kit, ângulo, semente]
  function corpse(x, y, b0, kit, ang) {
    if (ccount * 2 >= CPX.length) return; const k = ccount++;
    CPX[k * 2] = x; CPX[k * 2 + 1] = y; CCOL[k * 4] = b0; CCOL[k * 4 + 1] = kit; CCOL[k * 4 + 2] = ang & 255; CCOL[k * 4 + 3] = (rnd() * 256) | 0;
  }
  function horseDown(j, src) { // o cavalo morre ou fica no chão; o cavaleiro segue a pé
    { const sp = Math.sqrt(VX[j] * VX[j] + VY[j] * VY[j]); if (sp > 3) { FAX[j] = VX[j] / sp; FAY[j] = VY[j] / sp; SLX[j] = FAX[j] * Math.min(3, sp * .3); SLY[j] = FAY[j] * Math.min(3, sp * .3); } }
    FLAGS[j] = (FLAGS[j] | F_DISM) & ~F_HW; FEAR[j] += .3; if (BODY !== null) BODY[cellOf(X[j], Y[j])] += BHORSE; logE(j, 18, -1, 0, 0, 0, 0, src || 0, 0); CIDX[ccount] = -1;
    const a = Math.atan2(FAY[j], FAX[j]) + (rnd() < .5 ? 1.57 : -1.57) * (.6 + .4 * rnd());
    corpse(X[j] - FAY[j] * .6, Y[j] + FAX[j] * .6, TEAM[j] | 4 | (Math.min(3, ARS[j]) << 4), KIT[j], angB(Math.cos(a), Math.sin(a)));
    bev(X[j] - FAY[j] * .6, Y[j] + FAX[j] * .6, 0, 1.5, 2);
  }
  // levantar-se de armadura, exausto e na lama demora (Agincourt: muitos não se levantaram)
  function fall(s, temp, dx, dy, slide) { if (dx !== undefined) { const l = Math.sqrt(dx * dx + dy * dy); if (l > 1e-6) { FAX[s] = dx / l; FAY[s] = dy / l; if (slide) { SLX[s] = FAX[s] * slide; SLY[s] = FAY[s] * slide; } } } if (ST[s] !== S_DOWN) DNT[s] = time; if (BODY !== null && ST[s] !== S_DOWN) { const c = cellOf(X[s], Y[s]); BUND[s] = BODY[c]; BODY[c] += BMAN; DLD[s] = 0; } ST[s] = S_DOWN; VX[s] = VY[s] = 0; LUN[s] = 0; PTG[s] = -1; SWG[s] = 0; if (temp) { FLAGS[s] |= F_UP; STT[s] = (3 + rnd() * 5) * (1 + KLOAD[KIT[s]] * (1 - STAM[s]) * 2) * (MUD[tcOf(X[s], Y[s])] > 120 ? 1.8 : 1); } else FLAGS[s] &= ~F_UP; terror(X[s], Y[s], TEAM[s], .1); }
  function stun(j, t) { if (ST[j] < S_DOWN && ST[j] !== S_SURR) { STN[j] = Math.max(STN[j], Math.min(12, t)); LUN[j] = 0; } }
  function unconscious(j, t) { if (ST[j] !== S_DOWN) fall(j, true); F2[j] |= G_UNC; FLAGS[j] |= F_UP; STT[j] = Math.max(STT[j], t); }
  function unlink(i) { // desfaz arrastar ou escoltar
    const c = LINK[i]; LINK[i] = -1; if (c < 0) return;
    if (LINK[c] === i) LINK[c] = -1;
    if (F2[i] & G_ESC) F2[c] &= ~G_PRIS; if (F2[c] & G_ESC) F2[i] &= ~G_PRIS;
    F2[i] &= ~(G_CARRY | G_CARRIED | G_ESC); F2[c] &= ~(G_CARRY | G_CARRIED | G_ESC);
  }
  // quanto um prisioneiro parece valer em resgate: posto, origem, armadura e equipamento à vista
  function ransomValue(j) { return (ORIG[j] >= 4 ? 1 : 0) + (RANK[j] >= 3 ? .8 : 0) + (KTORSO[KIT[j]] >= 3 ? .4 : KTORSO[KIT[j]] >= 2 ? .15 : 0) + QA[j] * .3; }
  function capture(c, j) {
    ST[j] = S_SURR; VX[j] = VY[j] = 0; FLAGS[j] &= ~F_UP; F2[j] = (F2[j] & ~G_UNC) | G_PRIS; LINK[j] = c; LINK[c] = j; F2[c] |= G_ESC; LTIM[c] = 20 + rnd() * 15;
    logE(j, 10, c, 0, 0, 0, 0, 0, 0); logE(c, 30, j, 0, 0, 0, 0, 0, 0);
  }
  function wound(j, lv, loc) {
    bev(X[j], Y[j], Math.atan2(hitDY, hitDX), lv === 3 ? 1.1 : lv === 2 ? .7 : .35, 0);
    if (lv > WND[j]) WND[j] = lv;
    BLEED[j] += BLEEDR[lv] * (.6 + .8 * rnd()); FEAR[j] += WFEAR[lv];
    if (loc === LEG && lv >= 2) FLAGS[j] |= F_LEGW; if (loc === ARM && lv >= 2) FLAGS[j] |= F_ARMW;
    if ((loc === LEG || loc === ARM) && lv >= 2 && rnd() < .08) { FLAGS[j] |= F_ART; BLEED[j] += .03; }
    terror(X[j], Y[j], TEAM[j], WTER[lv]);
    if (lv === 3 && ST[j] !== S_DOWN && ST[j] !== S_SURR) { if (rnd() < .45) fall(j, false); else if (ST[j] !== S_BRK && ST[j] !== S_FLEE) ST[j] = S_RET; }
  }
  // Energia contra armadura por região (Williams 2003). Locais: com escudo mais pernas; sem elmo, cabeça (Visby, Towton)
  function hitBody(j, E, dmg, att, frontal, missile, downed, sw) {
    const kj = KIT[j], sh = KSHIELD[kj], wpn = hitW; if (sw === undefined || missile) sw = -1;
    if (att >= 0 && !missile) { hitDX = X[j] - X[att]; hitDY = Y[j] - Y[att]; }
    // de onde veio o golpe para quem o recebe: frente, lado ou costas; e qual lado do corpo
    const hl = Math.sqrt(hitDX * hitDX + hitDY * hitDY) || 1, fdot = -(hitDX * FAX[j] + hitDY * FAY[j]) / hl;
    const dir = downed ? 0 : fdot > .45 ? 0 : fdot < -.35 ? 2 : 1, lh = (F2[j] & G_LH) !== 0;
    // de frente, um destro acerta mais o lado esquerdo de quem enfrenta
    let side = dir === 1 ? ((hitDX * FAY[j] - hitDY * FAX[j]) > 0 ? 1 : 0) : dir === 2 ? 2 : ((att >= 0 && (F2[att] & G_LH)) ? (rnd() < .65 ? 1 : 0) : (rnd() < .65 ? 0 : 1));
    let r = rnd(), loc;
    if (KHORSE[kj] && (FLAGS[j] & F_DISM) === 0 && missile && r < .6) { // flecha no cavalo: o alvo maior (Agincourt, Crécy)
      const hthr = D.armaduras[KHARM[kj] ? 1 : 0].flecha;
      if (E > hthr * (.8 + .4 * rnd())) {
        DBG.horse[TEAM[j]]++; CH[j] = 0; FEAR[j] += .1; terror(X[j], Y[j], TEAM[j], .06);
        if ((FLAGS[j] & F_HW) !== 0 || rnd() < .2) { // cavalo cai: o cavaleiro vai ao chão e segue a pé, se puder
          DBG.horseFall[TEAM[j]]++; horseDown(j, 0); terror(X[j], Y[j], TEAM[j], .15);
          if (rnd() < .3) wound(j, 1 + (rnd() < .35 ? 1 : 0), LEG);
          if (ST[j] !== S_DOWN) { fall(j, rnd() < .7); STT[j] += 4 + rnd() * 6; } // preso sob o cavalo, atordoado
        } else { FLAGS[j] |= F_HW; if (rnd() < .3 && ST[j] < S_FLEE) { ST[j] = S_FLEE; STT[j] = 0; } } // ferido, o cavalo dispara
      }
      return;
    }
    r = rnd();
    const shOn = sh > 0 && (dir === 0 && frontal || (dir === 1 && side === (lh ? 1 : 0)));
    let ls = side === 2 ? (rnd() < .5 ? 0 : 1) : side; // lado do membro atingido
    if (sw >= 0) { // zona pelo tipo de golpe
      if (dir !== 1) ls = sw === SW_SL ? 0 : sw === SW_SR ? 1 : sw === SW_TOP ? ls : (rnd() < .5 ? 0 : 1);
      if (sw === SW_TOP) loc = r < .55 ? HEAD : r < .85 ? ARM : TORSO;
      else if (sw === SW_TH) loc = r < .6 ? TORSO : r < .92 ? HEAD : ARM;
      else if (sw === SW_LOW) loc = r < .88 ? LEG : TORSO;
      else loc = r < .4 ? ARM : r < .75 ? TORSO : HEAD;
      // o escudo cobre tronco e o braço dele; o golpe desliza para a cabeça ou as pernas (Visby)
      if (shOn && (loc === TORSO || ((loc === ARM || (sh === 2 && loc === LEG)) && ls === (lh ? 1 : 0))) && rnd() < .3 * sh) loc = sw === SW_LOW || sw === SW_TH ? LEG : HEAD;
    }
    else if (dir === 2) loc = r < .22 ? HEAD : r < .55 ? TORSO : r < .65 ? ARM : LEG; // nuca, costas, pernas de quem foge
    else if (shOn && sh === 2) loc = r < .25 ? HEAD : r < .4 ? TORSO : r < .65 ? ARM : LEG; // escudo grande: sobram cabeça e pernas (Visby)
    else if (shOn) loc = r < .25 ? HEAD : r < .55 ? TORSO : r < .75 ? ARM : LEG;
    else if (dir === 1) loc = r < .2 ? HEAD : r < .48 ? TORSO : r < .78 ? ARM : LEG;
    else loc = r < .22 ? HEAD : r < .62 ? TORSO : r < .8 ? ARM : LEG;
    if (loc === ARM || loc === LEG) side = ls;
    const hk = (F2[j] & G_HELM) ? 0 : KHEAD[kj];
    let a = loc === HEAD ? (hk === 2 ? 3 : hk === 1 ? 2 : 0) : loc === TORSO ? KTORSO[kj] : KLIMB[kj], gap = 0;
    const met = a >= 2;
    if (loc === HEAD && hk === 1 && rnd() < .3) { a = 0; gap = 1; } // rosto desprotegido no elmo aberto
    if (a >= 2) { const gp = downed ? .5 : missile ? .04 : (.06 + .14 * (att >= 0 ? DEX[att] : .5)) * (sw === SW_TH && a >= 3 ? 2.2 : dmg === 1 ? 1.6 : dmg === 0 ? .5 : 1); // a estocada mira as frestas da placa
      if (rnd() < gp) { a = 1; gap = loc === HEAD ? 1 : loc === TORSO ? (sw === SW_LOW ? 3 : sw === SW_TH ? (rnd() < .75 ? 2 : 3) : rnd() < .5 ? 2 : 3) : loc === ARM ? 2 : 4; } } // viseira, axila, virilha, atrás do joelho
    const xb = sw >= 0 ? (sw + 1) | (met ? 8 : 0) | (dmg === 2 ? 16 : 0) : 0;
    if (sw >= 0) DBG.swz[sw * 6 + (loc === HEAD ? 0 : loc === TORSO ? 1 : loc === ARM ? 2 + ls : 4 + ls)]++;
    const T = D.armaduras[a];
    const q = .8 + .4 * QA[j];
    let ex;
    if (dmg === 2) ex = (E * (1 - T.absorve) - 40) / 45;
    else { const thr = (missile ? T.flecha : dmg === 0 ? T.corte : T.ponta) * q; ex = (E - thr) / 40; }
    if (ex <= 0) {
      const tr = E * (1 - T.absorve);
      FEAR[j] += .02; if (sw >= 0) DBG.swd[sw]++;
      if (loc === HEAD && !missile && tr > 28 && ST[j] !== S_DOWN) {
        // pancada no elmo: concussão sem sangue; atordoa, derruba ou apaga (Towton: muitos golpes na cabeça)
        if (hk > 0 && tr > 45 && rnd() < .07) { F2[j] |= G_HELM; logE(j, 7, att, loc, side, wpn, 0, 0, dir, xb); }
        if (tr > 60 && rnd() < .22) { unconscious(j, 15 + rnd() * 75); logE(j, 4, att, loc, side, wpn, 0, 0, dir, xb); return; }
        stun(j, 1 + tr / 22 * (dir === 2 && hk === 2 ? 1.5 : 1)); logE(j, 2, att, loc, side, wpn, 0, 0, dir, xb);
        if (rnd() < .2) { fall(j, true); logE(j, 3, att, loc, side, wpn, 0, 0, dir); }
        return;
      }
      if (sw >= 0) logE(j, 38, att, loc, side, wpn, 0, gap, dir, xb); // desviado pela armadura
      // golpe aguentado pela armadura ainda desequilibra; exausto e na lama, o homem de armadura cai (Agincourt)
      if (!missile && ST[j] !== S_DOWN && rnd() < tr / 150 * (1.15 - STAM[j]) * (MUD[tcOf(X[j], Y[j])] > 120 ? 1.6 : 1) * (.3 + KLOAD[kj]) * .5) { if (att >= 0) fall(j, true, X[j] - X[att], Y[j] - Y[att], .4); else fall(j, true); logE(j, 3, att, loc, side, wpn, 0, 0, dir); }
      return;
    }
    let lv = ex < .6 ? 1 : ex < 1.6 ? 2 : 3;
    if (loc === HEAD) { if (ex > 1.2 && rnd() < .5) { if (sw >= 0) DBG.swk[sw]++; killBy(j, att, loc, side, wpn, gap, dir, xb); return; } lv = Math.min(3, lv + 1); }
    if (loc === TORSO && ex > 2.2 && rnd() < .35) { if (sw >= 0) DBG.swk[sw]++; killBy(j, att, loc, side, wpn, gap, dir, xb); return; }
    if (loc === ARM || loc === LEG) lv = Math.max(1, lv - (rnd() < .4 ? 1 : 0));
    logE(j, 1, att, loc, side, wpn, lv, gap, dir, xb);
    wound(j, lv, loc);
    if (!ALIVE[j]) { if (sw >= 0) DBG.swk[sw]++; return; }
    if (lv >= 2) SCR[j] = 2 + rnd() * 3; // grito de dor
    if (loc === HEAD && lv >= 2 && ST[j] !== S_DOWN) { if (rnd() < .25) { unconscious(j, 15 + rnd() * 60); logE(j, 4, att, loc, side, wpn, 0, 0, dir, xb); } else stun(j, 2 + rnd() * 5); }
    // braço da arma ferido: a arma cai (sobra o punhal) ou passa para a outra mão
    if (loc === ARM && side === (lh ? 0 : 1) && (F2[j] & G_DIS) === 0) {
      const rr = rnd();
      if (lv >= 2 && rr < .4) { F2[j] |= G_DIS; logE(j, 26, -1, 0, 0, 0, 0, 0, 0); }
      else if ((SWT[j] & 8) === 0 && rr < (lv >= 2 ? .8 : .12)) { SWT[j] |= 8; F2[j] ^= G_LH; logE(j, 39, -1, 0, 0, 0, 0, 0, 0); }
    }
    // perna ferida: manca ou cai
    if (loc === LEG && ST[j] !== S_DOWN && ST[j] !== S_SURR && rnd() < (lv >= 2 ? .3 : .06)) { fall(j, true); logE(j, 3, att, loc, side, wpn, 0, 0, dir); }
  }
  function riding(i) { return KHORSE[KIT[i]] === 1 && (FLAGS[i] & F_DISM) === 0; }
  function killBy(j, att, loc, side, wpn, gap, dir, xb) {
    if (FATE[j] === 0) { const st = ST[j]; FATE[j] = st === S_SURR ? 5 : st === S_DOWN ? 6 : 1; FBY[j] = att; logE(j, st === S_DOWN ? 21 : 11, att, loc || 0, side || 0, wpn || 0, 0, gap || 0, dir || 0, xb); }
    die(j, 0); if (att >= 0) EXP[att] = Math.min(1, EXP[att] + .015);
  }
  // golpe com tempo: preparação (~35%), impacto no meio, volta à guarda; o dano só acontece no impacto, se o alvo ainda estiver ao alcance
  function windup(i, j, k) {
    const dis = (F2[i] & G_DIS) !== 0, w0 = dis ? 9 : KLANCE[k] ? KWID2[k] : KWID[k], sw = chooseSwing(i, j, w0, false);
    let dur = Math.min(1, .55 * KCD[k]) * (sw === SW_TH ? .7 : 1) * (1.15 - .3 * DEX[i]);
    if (ROOM[i] < .7 && sw !== SW_TH) dur *= .8; // sem espaço: golpe curto
    dur = Math.min(dur, CD[i] * .9);
    SWT[i] = (SWT[i] & 8) | (sw + 1); SWG[i] = SWD[i] = dur; PTG[i] = j;
  }
  function strike(i, j, d, x, y, psw) {
    const ki = KIT[i], kj = KIT[j], vs = ST[j], vu = UNIT[j];
    const rear = vs !== S_FLEE && ((x - X[j]) * UFX[vu] + (y - Y[j]) * UFY[vu]) < -.35 * d;
    if (rear && REAR[j] < 250) REAR[j]++;
    // cavalo recusa frente densa com lanças (Waterloo)
    if (riding(i) && CH[i] > 1 && !rear && KREACH[kj] >= 2 && vs === S_FORM && !riding(j) && rnd() < .75) {
      CH[i] = 0; LUN[i] = 0; LCD[i] = 2 + rnd() * 2; FEAR[i] += .03; const k = -2.5 / (d || 1); VX[i] = (X[j] - x) * k; VY[i] = (Y[j] - y) * k; return;
    }
    if (psw === undefined) { SWG[i] = SWD[i] = .42; } if (ATK[j] < 250) ATK[j]++;
    const extra = Math.max(0, ATK[j] / 1.6 - 1); // vários atacantes: só se apara um golpe por vez (Visby)
    const fi = FEAR[i], fj = FEAR[j], dis = (F2[i] & G_DIS) !== 0;
    let charge = riding(i) && CH[i] > 1 && KLANCE[ki] && !(F3[i] & H_LANCE) && !dis;
    const w0 = dis ? 9 : charge ? 8 : KLANCE[ki] ? KWID2[ki] : KWID[ki], sw = charge ? SW_TH : psw !== undefined ? psw : chooseSwing(i, j, w0, false);
    SWT[i] = (SWT[i] & 8) | (sw + 1); DBG.swc[sw]++;
    const di = DEX[i] * (1 - .35 * Math.max(0, fi - .3)) * (BLOOD[i] < .7 ? .7 : 1) * (FLAGS[i] & F_ARMW ? .7 : 1) * (.7 + .3 * STAM[i]) * (SWT[i] & 8 ? .65 : 1);
    // aparar depende de onde vem o golpe e da guarda: o lado da arma e o do escudo seguram; o lado fraco, de lado e por baixo, menos
    const shj = KSHIELD[kj], offj = (F2[j] & G_LH) ? 1 : 0, hxl = Math.sqrt((X[j] - x) * (X[j] - x) + (Y[j] - y) * (Y[j] - y)) || 1;
    const fdj = ((x - X[j]) * FAX[j] + (y - Y[j]) * FAY[j]) / hxl;
    let g = sw === SW_TOP ? .95 : sw === SW_TH ? .85 : sw === SW_LOW ? (shj === 2 ? .9 : .7) : ((sw === SW_SL ? 0 : 1) === offj ? (shj ? 1 + .15 * shj : .6) : 1.05);
    if (fdj < .45) g *= fdj < -.35 ? .15 : .6; // de lado não se vê o golpe; por trás, quase nada
    g *= 1 - .9 * c01((PRESS[j] - .45) / .55); // braços presos no aperto: não apara
    const dj = DEX[j] * (1 - .35 * Math.max(0, fj - .3)) * (BLOOD[j] < .7 ? .7 : 1) * (.55 + .45 * STAM[j]) * g * (SWT[j] & 8 ? .7 : 1);
    let p = .45 + .3 * (di / (1 + .35 * extra * (STN[j] > 0 ? 2 : 1)) - dj * (STN[j] > 0 ? .4 : 1)) + .1 * extra + (STN[j] > 0 ? .2 : 0) - (BLOOD[i] < .7 ? .1 : 0) + (rear ? .2 : 0) + (vs === S_FRZ || vs === S_FLEE || vs === S_RET || vs === S_DOWN || vs === S_SURR ? .35 : 0) + (LUN[j] > 0 ? .08 : 0);
    if (!rear && shj && vs !== S_FLEE && vs !== S_DOWN) p -= (sw === SW_TOP || sw === SW_TH || (sw === SW_SL ? 0 : 1) === offj ? .12 : .04) * shj; // o golpe que vem para o lado do escudo para nele
    STAM[i] -= .012 * (1 + .5 * KLOAD[ki]) * SWS[sw];
    if (rnd() > p) { FEAR[j] += .008; DBG.swp[sw]++; return; }
    let e0 = charge ? KE0[ki] : KLANCE[ki] ? KE20[ki] : KE0[ki], e1 = charge ? KE1[ki] : KLANCE[ki] ? KE21[ki] : KE1[ki];
    const dmg = charge || dis ? 1 : swDmg(w0, sw, plated(j));
    if (dis) { e0 = 30; e1 = 60; } // punhal
    hitW = w0;
    if (charge && rnd() < .45) { F3[i] |= H_LANCE; logE(i, 8, -1, 0, 0, 8, 0, 0, 0); } // a lança parte-se no choque
    else if (!dis && !charge && rnd() < .003) { F2[i] |= G_DIS; logE(i, 8, -1, 0, 0, hitW, 0, 0, 0); hitW = 9; } // arma quebrada: sobra o punhal
    let E = (e0 + (e1 - e0) * rnd()) * (.65 + .7 * STR[i]) * (.8 + .4 * QW[i]) * (.6 + .4 * STAM[i]) * (charge ? 1 : SWE[sw]);
    const dh = HGT[tcOf(x, y)] - HGT[tcOf(X[j], Y[j])]; E *= 1 + Math.max(-.2, Math.min(.2, dh * .08));
    if (riding(i) && CH[i] > 1) { CH[i] = 0; const k = .9 / (d || 1); X[j] -= (x - X[j]) * k; Y[j] -= (y - Y[j]) * k; FEAR[j] += .25; terror(X[j], Y[j], TEAM[j], .25); if (!riding(j) && rnd() < .25) fall(j, true); }
    hitBody(j, E, dmg, i, !rear, false, false, sw);
  }
  function fire(i, e) {
    if (acount >= AMAX || !e.n || AMMO[i] === 0) return;
    let s = e.members[(rnd() * e.n) | 0]; if (!ALIVE[s]) s = e.members[(rnd() * e.n) | 0];
    const k = KIT[i], dx = X[s] - X[i], dy = Y[s] - Y[i], d = Math.hypot(dx, dy);
    if (d > KMR[k] || d > weather.visib + 30) return;
    const dur = .5 + d / 55, spr = (1.5 + d * .035) * (1.55 - .7 * DEX[i] - .3 * EXP[i]) * (1 + FEAR[i] * .5) * (units[UNIT[i]].lof ? 1.8 : 1), ang = rnd() * 6.2832, rr = Math.sqrt(rnd()) * spr, a = acount++;
    AX0[a] = X[i]; AY0[a] = Y[i];
    AX1[a] = X[s] + VX[s] * dur * .7 + Math.cos(ang) * rr + weather.vento[0] * dur * .4; AY1[a] = Y[s] + VY[s] * dur * .7 + Math.sin(ang) * rr + weather.vento[1] * dur * .4;
    AT[a] = 0; ADUR[a] = dur; APK[a] = d * .2; ADF[a] = d;
    AE[a] = (KME0[k] + (KME1[k] - KME0[k]) * STR[i]) * (weather.chuva ? .85 : 1) * (.9 + .2 * rnd());
    AKIND[a] = D.tiro[kits[k].tpl.tiro].proj === 'virote' ? 1 : 0;
    AMMO[i]--; STAM[i] -= .006; DBG.fired[TEAM[i]]++; ASH[a] = i;
  }
  function land(a) {
    const x = AX1[a], y = AY1[a];
    if (x <= -W2 || x >= W2 || y <= -H2 || y >= H2) return;
    if (FOR[tcOf(x, y)] > 140 && rnd() < .5) return; // árvores seguram
    const gx = ((x + W2) / CELL) | 0, gy = ((y + H2) / CELL) | 0; let best = -1, bd = 1, near = -1, nd = 9;
    for (let cy = gy - 1; cy <= gy + 1; cy++) { if (cy < 0 || cy >= GH) continue; for (let cx = gx - 1; cx <= gx + 1; cx++) { if (cx < 0 || cx >= GW) continue;
      const c = cy * GW + cx, st = cellStart[c], en = st + cellCount[c];
      for (let k = st; k < en; k++) { const j = sorted[k]; if (!ALIVE[j] || ST[j] === S_DOWN) continue; const dx = X[j] - x, dy = Y[j] - y, d2 = dx * dx + dy * dy, q = d2 * (riding(j) ? 1 : 2.4);
        if (q < bd) { bd = q; best = j; } if (d2 < nd) { nd = d2; near = j; } if (d2 < 9 && BST[j] < 0 && !riding(j)) { const r = DUCK[j] <= 0 ? rnd() : 1; if (DUCK[j] < 0) { if (r < .35 + FEAR[j]) rnd(); DUCK[j] = 1; } else if (r < .35 + FEAR[j]) DUCK[j] = 1 + rnd() * (.6 + FEAR[j]); else if (DUCK[j] > 0 && DUCK[j] < .9) DUCK[j] = .9; } } } } // sob a chuva de flechas fica abaixado; não levanta e abaixa a cada flecha
    if (near >= 0) { TER[TEAM[near] * FS + fcOf(x, y)] += .012; FEAR[near] += .01; }
    if (best < 0 || rnd() > .6) { if (sarN < 65536) { const o = sarN++ * 3; SAR[o] = x; SAR[o + 1] = y; SAR[o + 2] = Math.atan2(AY1[a] - AY0[a], AX1[a] - AX0[a]); } return; }
    const j = best, st = ST[j], u = UNIT[j], kj = KIT[j]; DBG.hit[TEAM[j]]++;
    const dx = AX1[a] - AX0[a], dy = AY1[a] - AY0[a], frontal = dx * UFX[u] + dy * UFY[u] < 0;
    if (KTYPE[kj] !== 1 && st !== S_FLEE && st !== S_RET && st !== S_DOWN && frontal && KSHIELD[kj] && rnd() < (KSHIELD[kj] === 2 ? .35 + .3 * QA[j] : .15 + .15 * QA[j])) { FEAR[j] += .015; DBG.shield[TEAM[j]]++; if (ARS[j] < 7) ARS[j]++; return; }
    const dist = ADF[a], Ei = AE[a] * (1 - .001 * dist) / (1 + .2 * Math.min(1, dist / 200));
    hitDX = dx; hitDY = dy; hitW = AKIND[a] ? 11 : 10; hitBody(j, Ei, 1, ASH[a], frontal, true);
    if (ALIVE[j] && ARS[j] < 7 && rnd() < .5) ARS[j]++; // flecha cravada no acolchoado, na malha ou no cavalo
  }

  // ---------- mente ----------
  function psych(i, fc, own, en, fighting, st, nsq, uid) {
    const fr = DENB[own + fc], ef = DENB[en + fc];
    const out = ef > 6 ? Math.max(0, ef / (fr + ef + 1) - .5) * 2 : 0;
    const ter = TER[own + fc], cou = COU[own + fc] * (1 - Math.min(.7, NOI[fc] * .02)), ex = EXP[i];
    const res = .5 + .55 * ex + .12 * Math.min(3, RANK[i]);
    const sq = SQLOSS[SQD[i]];
    const stress = ARMY[TEAM[i]] + .4 * (ter > 0 ? ter : 0) + .35 * out + .15 * WND[i] + .5 * NFL[i] + (fighting ? .06 : 0) + REAR[i] * .05
      + (st === S_FLEE ? .45 * (1 - ex * .5) : 0) + UANT[uid] * (1 - ex * .5) + Math.min(.25, sq * .04) * (AGR[i] > .6 ? .3 : 1)
      + (nsq === 0 && !fighting ? .04 : 0) + (PRESS[i] > .6 ? Math.min(.25, (PRESS[i] - .6) * .3) : 0) + (1 - STAM[i]) * .1 + (BLOOD[i] < .85 ? .15 : 0) + (BLOOD[i] < .7 ? .25 : 0);
    const dt2 = DT * 2; let f = FEAR[i];
    f += (stress / res - f) * .6 * dt2;
    f += (NF[i] - f) * .3 * (1 - .6 * ex) * dt2;
    f -= ((cou < 1.5 ? cou : 1.5) * .35 + (ter < 0 ? -ter * .25 : 0)) * dt2;
    FEAR[i] = f < 0 ? 0 : f > 1.6 ? 1.6 : f;
    let m = MOR[i]; m += ((BMOR[i] - m) * .03 - (ter > 0 ? ter * .025 : ter * .04)) * dt2; MOR[i] = m < .05 ? .05 : m > 1 ? 1 : m;
    if (AGR[i] > .6 && sq > 1 && st === S_FORM && rnd() < .002) { ST[i] = S_BRK; STT[i] = 10 + rnd() * 10; } // vingança
    REAR[i] = 0;
    if ((F3[i] & H_FAINT) && ter > .35 && st < S_FLEE && rnd() < .006) { unconscious(i, 5 + rnd() * 15); logE(i, 19, -1, 0, 0, 0, 0, 0, 0); }
  }
  function toFlee(i, fc, own, en) { ST[i] = S_FLEE; STT[i] = 0; LUN[i] = 0; TER[own + fc] += .12; TER[en + fc] -= .05; }
  function rally(i) {
    ST[i] = S_FORM; FEAR[i] *= .8; IX[i] = X[i]; IY[i] = Y[i];
    const u = units[UNIT[i]];
    if (!u.dead && !u.routed && Math.hypot(u.cx - X[i], u.cy - Y[i]) < 180) { u.reT = Math.min(u.reT, .5); return; }
    let b = null, bd = 240;
    for (const v of units) if (v.team === TEAM[i] && v.kit === KIT[i] && !v.dead && !v.routed && v.n < v.members.length) { const d = Math.hypot(v.cx - X[i], v.cy - Y[i]); if (d < bd) { bd = d; b = v; } }
    if (b && b !== u) { b.members[b.n++] = i; UNIT[i] = b.id; const c = Math.max(1, UCOLS[b.id]); ROW[i] = Math.ceil(b.n / c); COL[i] = (rnd() * c) | 0; b.reT = Math.min(b.reT, .5); b.joined++; }
  }
  function decide(i, fc, own, en, adj) {
    const st = ST[i]; if (st === S_DOWN || st === S_RET || st === S_SURR) return;
    const f = FEAR[i], m = MOR[i], hes = .3 + .35 * m, fl = Math.min(1, .55 + .45 * m) - ((F3[i] & H_FORCED) ? .12 : 0);
    // rendição: cercado ou alcançado, sem fôlego (cultura do inimigo e valor de resgate)
    if ((st === S_FLEE || st === S_FRZ) && adj) {
      const ec = teams[1 - TEAM[i]].cultura, ef = DENB[en + fc], fr = DENB[own + fc];
      if (STAM[i] < .3 || ef > fr * 2 + 3) { const p = .08 + .25 * (1 - STAM[i]) + ec.piedade * .3 + (RANK[i] >= 3 || ORIG[i] >= 4 ? ec.resgate * .3 : 0); if (rnd() < p * .5) { ST[i] = S_SURR; VX[i] = VY[i] = 0; LUN[i] = 0; STN[i] = 0; if (LINK[i] >= 0) unlink(i); logE(i, 9, -1, 0, 0, 0, 0, 0, 0); return; } }
    }
    if (st === S_BRK) { if (STT[i] <= 0) { ST[i] = S_FRZ; STT[i] = 2 + rnd() * 3; FEAR[i] = hes; } return; }
    if (st === S_FRZ) { if (STT[i] > 0) return; if (f > fl) toFlee(i, fc, own, en); else ST[i] = f > hes ? S_HES : S_FORM; return; }
    if (st === S_FLEE) {
      const u = units[UNIT[i]], stdOk = !u.stdLost && !u.routed && ALIVE[u.std] ? .2 : 0;
      if (STT[i] > 6 && f < hes * .65 && DENB[en + fc] < 1 && rnd() < .25 + .5 * EXP[i] + .2 * Math.min(1, COU[own + fc]) + stdOk) rally(i);
      return;
    }
    if (WND[i] >= 2 && f > hes && rnd() < .12) { ST[i] = S_RET; return; }
    if (f > fl) {
      const r = rnd(), pb = .015 + .07 * STR[i] * (1 - EXP[i]), pz = .05 + .35 * (1 - EXP[i]) * (1 - DEX[i]);
      if (r < pb) { ST[i] = S_BRK; STT[i] = 10 + rnd() * 15; FEAR[i] = .15; }
      else if (r < pb + pz) { ST[i] = S_FRZ; STT[i] = 2 + rnd() * 4; }
      else toFlee(i, fc, own, en);
    } else ST[i] = f > hes ? S_HES : S_FORM;
  }

  // ---------- passo ----------
  // resultados de trabalho (evita alocar objetos por soldado)
  let rIMP = 0, rIX = 0, rIY = 0, rHX = 0, rHY = 0, rPR = 0, rSX = 0, rSY = 0, rBest = -1, rBD = 0, rBDN = -1, rClose = 0, rVX = 0, rVY = 0, rBFD = -1, rBSU = -1, gBest = -1;
  function scan(i, x, y, tm, rs, rb, mi) {
    const gx = ((x + W2) / CELL) | 0, gy = ((y + H2) / CELL) | 0;
    const y0 = gy > 0 ? gy - 1 : 0, y1 = gy < GH - 1 ? gy + 1 : gy, x0 = gx > 0 ? gx - 1 : 0, x1 = gx < GW - 1 ? gx + 1 : gx;
    let imp = 0, ix = 0, iy = 0, hx = 0, hy = 0, pr = 0, tb = 0, nb = 0, nn = 0, nf = 0, nfl = 0, nvx = 0, nvy = 0, nsq = 0, bdd = 4, sx = 0, sy = 0, best = -1, bd = E2, bdn = -1, nclose = 0, bfd = -1, bfdd = 4, bsu = -1, bsud = 4;
    const sq = SQD[i], fax = FAX[i], fay = FAY[i]; let room = 3;
    for (let cy = y0; cy <= y1; cy++) {
      const s0 = cellStart[cy * GW + x0], e0 = cellStart[cy * GW + x1] + cellCount[cy * GW + x1];
      for (let kk = s0; kk < e0; kk++) {
        const dx = x - GX[kk], dy = y - GY[kk], d2 = dx * dx + dy * dy;
        if (d2 >= E2 || sorted[kk] === i) continue;
        const gs = GST[kk], pk = GPK[kk];
        if (gs === S_DOWN) { if ((pk >> 1) !== tm) { if (d2 < bdd) { bdd = d2; bdn = sorted[kk]; } } else if (d2 < bfdd) { bfdd = d2; bfd = sorted[kk]; } continue; }
        { const ah = -(dx * fax + dy * fay); if (ah > 0 && ah < room) { const la = dx * fay - dy * fax; if (la < .34 && la > -.34) room = ah; } } // corpo à frente, no caminho da arma
        const ms = rs + ((pk & 1) ? .95 : .55);
        if (d2 < ms * ms) {
          if (d2 > 1e-6) { const d = Math.sqrt(d2), p = (ms - d) / d; sx += dx * p; sy += dy * p; const rbs = rb + ((pk & 1) ? .7 : .28); if (d < rbs) { const mk = GMS[kk], o = (rbs - d) / d * 2 * mk / (mi + mk); hx += dx * o; hy += dy * o;
            // choque: velocidade com que ele vem para cima de mim; a parte que me cabe é a da massa dele (choque inelástico)
            const cl = ((GAX[kk] - AVX[i]) * dx + (GAY[kk] - AVY[i]) * dy) / d; if (cl > 2.4 && GAX[kk] * GAX[kk] + GAY[kk] * GAY[kk] > 4.8) { /* só quem vem correndo ou a galope */ const dv = cl * mk / (mi + mk); if (dv > imp) { imp = dv; ix = dx / d; iy = dy / d; } }
            if ((pk >> 1) === tm) { pr += (rbs - d) / rbs; const vx = GVX[kk], vy = GVY[kk], vv = vx * vx + vy * vy; if (vv > .0025 && dx * vx + dy * vy > 0) { tb += GPR[kk] * (vv > .25 ? 1 : Math.sqrt(vv) * 2); nb++; } } else pr += (rbs - d) / rbs * .3; } }
          else { sx += rnd() - .5; sy += rnd() - .5; hx += (rnd() - .5) * .3; hy += (rnd() - .5) * .3; pr += 1; }
          if (d2 < .7) nclose++;
        }
        if ((pk >> 1) !== tm) { if (gs !== S_SURR) { if (d2 < bd) { const j = sorted[kk]; if (ALIVE[j] === 1) { bd = d2; best = j; } } } else if (d2 < bsud) { bsud = d2; bsu = sorted[kk]; } }
        else { nn++; nf += GFR[kk]; if (gs === S_FLEE) nfl++; nvx += GVX[kk]; nvy += GVY[kk]; if (GSQ[kk] === sq) nsq++; }
      }
    }
    if (nn > 0) { NF[i] = nf / nn; NFL[i] = nfl / nn; NVX[i] = nvx / nn; NVY[i] = nvy / nn; } else { NF[i] = FEAR[i]; NFL[i] = 0; NVX[i] = 0; NVY[i] = 0; }
    ROOM[i] = room - .22; rIMP = imp; rIX = ix; rIY = iy; rHX = hx; rHY = hy; rPR = pr + (nb > 0 ? .8 * tb / nb : 0); rSX = sx; rSY = sy; rBest = best; rBD = bd; rBDN = bdn; rClose = nclose; rBFD = bfd; rBSU = bsu;
    return nsq;
  }
  function behFlee(i, uid, tm, x, y, fc, en, best, bd, maxSp) {
    let ax = DENB[en + fc - 1] - DENB[en + fc + 1], ay = DENB[en + fc - FW] - DENB[en + fc + FW];
    const ag = Math.sqrt(ax * ax + ay * ay); if (ag > 0) { ax /= ag; ay /= ag; }
    ay += (tm ? -1 : 1) * .9; ax += NVX[i] / (maxSp + .1) * .6; ay += NVY[i] / (maxSp + .1) * .6;
    const u = units[uid]; if (!u.stdLost && ALIVE[u.std] && !u.routed && STT[i] > 4) { const ddx = X[u.std] - x, ddy = Y[u.std] - y, dd = Math.sqrt(ddx * ddx + ddy * ddy) || 1; ax += ddx / dd * .4; ay += ddy / dd * .4; }
    const dl = Math.sqrt(ax * ax + ay * ay) || 1, v = maxSp * 1.05; let dvx = ax / dl * v, dvy = ay / dl * v;
    if (best >= 0) { const ed = Math.sqrt(bd) || 1; dvx += (x - X[best]) / ed * v * .8; dvy += (y - Y[best]) / ed * v * .8; }
    rVX = dvx; rVY = dvy;
  }
  function behFallen(i, uid, tm, k, x, y, bdn) { // golpear quem caiu (Towton) ou capturar nobre para resgate
    const cu = teams[tm].cultura, ddx = X[bdn] - x, ddy = Y[bdn] - y, dd = Math.sqrt(ddx * ddx + ddy * ddy);
    if (dd >= KREACH[k] + .5) return;
    if (LINK[bdn] >= 0) return;
    const cw = KTORSO[k] >= 2 ? 1 : .45, rage = (SQLOSS[SQD[i]] > 2 ? .5 : 0) + (AGR[i] > .6 ? .5 : 0);
    if (gBest < 0 && LINK[i] < 0 && rnd() < cu.resgate * (.08 + .5 * ransomValue(bdn)) * cw * DT * 2) { capture(i, bdn); return; }
    else if (CD[i] <= 0 && rnd() < cu.brutalidade * (1 + rage) * DT * 3) { CD[i] = KCD[k]; SWG[i] = SWD[i] = .42; hitW = KTORSO[KIT[bdn]] >= 2 ? 9 : (F2[i] & G_DIS) ? 9 : KWID[k]; const sw = chooseSwing(i, bdn, hitW, true); SWT[i] = (SWT[i] & 8) | (sw + 1); DBG.swc[sw]++; hitBody(bdn, (KE0[k] + KE1[k]) * .5 * (.65 + .7 * STR[i]), hitW === 9 ? 1 : KDMG[k] === 2 ? 1 : sw === SW_TH ? 1 : KDMG[k], i, true, false, true, sw); }
  }
  function behMelee(i, uid, k, st, target, bd, pace, fear, pin, horse, x, y) {
    const d = Math.sqrt(bd), myR = (F2[i] & G_DIS) ? .8 : KREACH[k], enR = (F2[target] & G_DIS) ? .8 : KREACH[KIT[target]], hes = st === S_HES;
    const hold = enR + .35;
    // avançar para golpear em pulso curto; os agressivos com mais frequência (Sabin, 2000)
    if (LUN[i] <= 0 && LCD[i] <= 0 && !hes) {
      const lam = (.12 + 1.1 * AGR[i] * (1 - Math.min(1, fear))) * STAM[i] * (st === S_BRK ? 3 : 1) * (UPURS[uid] ? 2 : 1) * (ST[target] === S_FLEE ? 3 : 1);
      if (rnd() < lam * DT) LUN[i] = 2 + rnd();
    }
    if (horse && CH[i] > 1) LUN[i] = Math.max(LUN[i], .5);
    const lunging = LUN[i] > 0;
    const goal = lunging ? myR * .8 : (myR < hold ? hold : Math.max(hold, Math.min(myR * .95, hold + .2)));
    const ex = X[target] - x, ey = Y[target] - y;
    let dvx = 0, dvy = 0, behind = 0;
    if (UHOLD[uid] === 1 && st !== S_BRK) { // atrás do próprio lugar na linha: não recua mais, firma o pé (Gesta Henrici Quinti: a linha inglesa aguentou)
      const cols = UCOLS[uid], sp = USP[uid], fx = UFX[uid], fy = UFY[uid], lat = (COL[i] - (cols - 1) * .5) * sp, dep = ROW[i] * sp;
      behind = (UAX[uid] - fy * lat - fx * dep - x) * fx + (UAY[uid] + fx * lat - fy * dep - y) * fy;
    }
    if (d > goal + .25) { const v = lunging ? Math.max(pace, 1.6) : hes ? 0 : .6; dvx = ex / d * v; dvy = ey / d * v; }
    else if (d < goal - .2 && !lunging && behind < .4) { const v = hes ? 1 : .8; dvx = -ex / d * v; dvy = -ey / d * v; }
    if (behind > .8) { const v = Math.min(.9, behind * .6); dvx += UFX[uid] * v; dvy += UFY[uid] * v; }
    if (d <= myR + .1 && CD[i] <= 0 && STN[i] <= 0 && pin > .45 && rnd() > c01(1.55 - 1.3 * pin)) { CD[i] = .3 + .4 * rnd(); DBG.pinned[TEAM[i]]++; if ((F3[i] & 128) === 0) { F3[i] |= 128; logE(i, 35, -1, 0, 0, 0, 0, 0, 0); } } // espremido: sem espaço para erguer a arma (Monstrelet; Waurin)
    else if (d <= myR + .1 && CD[i] <= 0 && STN[i] <= 0) {
      const poke = !lunging && myR >= hold;
      CD[i] = KCD[k] * (1.25 - .5 * DEX[i]) * (1 + fear * .6) * (hes ? 1.6 : 1) * (poke ? 1.5 : 1) * (st === S_BRK ? .7 : 1) * (1 + .25 * WND[i]) * (1.5 - .5 * STAM[i]) * (BLOOD[i] < .7 ? 1.8 : 1) * (.8 + .4 * rnd());
      if (riding(i)) strike(i, target, d, x, y);
      else windup(i, target, k);
      if (lunging) { LUN[i] = Math.min(LUN[i], .5); LCD[i] = 1.5 + rnd() * 3.5 * (1 - AGR[i]); }
    }
    rVX = dvx; rVY = dvy;
  }
  function behSlot(i, uid, k, st, x, y, tc, pace, maxSp) {
    const cols = UCOLS[uid], sp = USP[uid], fx = UFX[uid], fy = UFY[uid];
    const lat = (COL[i] - (cols - 1) * .5) * sp, dep = ROW[i] * sp;
    const fj = FOR[tc] > 120 ? 2.5 : 1;
    const tx = UAX[uid] - fy * lat - fx * dep + JX[i] * fj, ty = UAY[uid] + fx * lat - fy * dep + JY[i] * fj;
    const lr = Math.min(1, (.5 + 4 * DISC[i]) * DT / fj); IX[i] += (tx - IX[i]) * lr; IY[i] += (ty - IY[i]) * lr;
    const ex = IX[i] - x, ey = IY[i] - y, ed = Math.sqrt(ex * ex + ey * ey);
    uErr[uid] += ed; uErrN[uid]++;
    let dvx = 0, dvy = 0;
    if (ed > .15) { const v = Math.min(maxSp, pace * (ed > 6 ? 1.25 : 1), ed * 2.2) * (st === S_HES ? .6 : 1); dvx = ex / ed * v; dvy = ey / ed * v; }
    const wn = (1 - DISC[i]) * .5; dvx += (rnd() - .5) * wn; dvy += (rnd() - .5) * wn;
    if (KMIS[k] >= 0) { RL[i] -= DT; const f = UFIRE[uid]; if (f >= 0 && RL[i] <= 0 && ed < 5 && AMMO[i] > 0 && (st === S_FORM || rnd() < .5)) { fire(i, units[f]); RL[i] = (KMI0[k] + (KMI1[k] - KMI0[k]) * rnd()) * (1.2 - .3 * DEX[i]) * (1.4 - .4 * STAM[i]); } }
    rVX = dvx; rVY = dvy;
  }
  function stamina(i, k, horse, spd, tc, best, gxh, gyh) {
    // fôlego (Askew e colegas, 2012): custo 1 = máximo sustentável sem armadura a 2,7 m/s; armadura completa leva o limite a 1,7 m/s; lama e subida multiplicam
    let s = STAM[i];
    if (horse) s -= (spd > 5.5 ? .03 : spd > 3 ? .006 : -.006) * DT;
    else {
      const L = KLOAD[k] < 1.3 ? KLOAD[k] : 1.3, up = spd > .2 ? Math.max(0, (gxh * VX[i] + gyh * VY[i]) / spd) : 0;
      // 1 = limite sustentável. Parado: metabolismo de base. Andando: custo cresce com a velocidade ao quadrado,
      // com a carga (armadura dobra o custo: Askew 2012) e com o terreno (lama ~1,8×: Soule e Goldman 1972).
      // Na lama: custo na velocidade real vezes o coeficiente do terreno (equação de Pandolf; Soule e Goldman, 1972), sem contar a lama duas vezes.
      const ve = spd;
      const cost = (.3 * (1 + .3 * L) + .118 * ve * ve * (1 + 1.4 * L) * TFAT[tc] * (1 + up * 6)) * (1 + Math.max(0, AGE[i] - 38) * .015);
      if (cost > 1) s -= ((cost - 1) * .015 + (cost > 1.6 ? (cost - 1.6) * .025 : 0)) * DT;
      else if (best < 0) s += (1 - cost) * .01 * DT;
    }
    if (s > SMAX[i]) s = SMAX[i]; else if (s < 0) s = 0; STAM[i] = s;
  }
  function soldier(i) {
    if (ALIVE[i] !== 1) return;
    const uid = UNIT[i], tm = TEAM[i], k = KIT[i], horse = riding(i);
    let st = ST[i];
    if (BLEED[i] > 0) {
      BLOOD[i] -= BLEED[i] * DT; if ((FLAGS[i] & F_ART) === 0) BLEED[i] *= CLOT[WND[i]];
      if (BLOOD[i] < .5) { die(i, 1); return; }
      if (BLOOD[i] < .6 && st !== S_DOWN) { fall(i, false); st = S_DOWN; }
      if (BLEED[i] > .0004 && (DRT[i] -= DT) <= 0) { const b = BLEED[i]; DRT[i] = Math.min(5, Math.max(.25, .0025 / b)) * (.7 + .6 * rnd()); bev(X[i], Y[i], rnd() * 6.283, .08 + Math.min(.25, b * 8), 1); }
    }
    uCnt[uid]++;
    if (st === S_DOWN) {
      uDown[uid]++;
      if (BLOOD[i] < .62) F2[i] |= G_UNC; // perda de sangue acima de 40%: apagado (ATLS, classe IV)
      if (SLX[i] !== 0 || SLY[i] !== 0) { const nx = X[i] + SLX[i] * .25, ny = Y[i] + SLY[i] * .25; if (nx > -W2 + 2 && nx < W2 - 2 && ny > -H2 + 2 && ny < H2 - 2) { X[i] = nx; Y[i] = ny; } SLX[i] *= .75; SLY[i] *= .75; if (Math.abs(SLX[i]) + Math.abs(SLY[i]) < .01) SLX[i] = SLY[i] = 0; }
      if ((FLAGS[i] & F_UP) !== 0) { if (DLD[i] < .05) STT[i] -= DT; if (STT[i] <= 0 && BLOOD[i] > .6) {
        if (rnd() < (1 - STAM[i]) * (MUD[tcOf(X[i], Y[i])] > 120 ? .5 : .2) * (.4 + KLOAD[k])) { STT[i] = 1.2 + rnd() * 2; STAM[i] -= .03; DBG.refall[tm]++; logE(i, 37, -1, 0, 0, 0, 0, 0, 0); } // tenta e cai de novo
        else { ST[i] = S_HES; FLAGS[i] &= ~F_UP; F2[i] &= ~G_UNC; STN[i] = 1 + rnd() * 2; } } }
      else if (BLOOD[i] > .62 && DLD[i] < .3 && (F2[i] & (G_UNC | G_CARRIED)) === 0 && Math.sin(time * .8 + i * 1.7) > .1) { // consciente: rasteja para trás, para longe do inimigo
        const ry = tm ? -1 : 1, r = 1.2 * DT; let fx = FAX[i] * (1 - r), fy = FAY[i] * (1 - r) + ry * r; const fl = Math.sqrt(fx * fx + fy * fy) || 1; FAX[i] = fx / fl; FAY[i] = fy / fl;
        const v = (.1 + .12 * STR[i]) * ((FLAGS[i] & F_LEGW) !== 0 ? .6 : 1) * (WND[i] >= 3 ? .5 : 1) * (BLOOD[i] - .6) * 2.5;
        X[i] = Math.max(-W2 + .1, Math.min(W2 - .1, X[i] + FAX[i] * v * DT)); Y[i] = Math.max(-H2 + .1, Math.min(H2 - .1, Y[i] + FAY[i] * v * DT));
      }
      // caído no meio do aperto: pisoteado ou sufocado, sobretudo de armadura na lama
      // gente de pé por cima e corpos que caíram depois dele: não levanta, é pisoteado e perde o ar (asfixia por compressão)
      if ((stepN & 7) === (i & 7)) {
        const c = CELLI[i], rho = STANDC[c] / (CELL * CELL), cov = BODY[c], d8 = DT * 8;
        const bt = (cov - BUND[i] - BMAN) * (cov < 1 ? cov : 1) - .08, top = (rho > 2.4 ? (rho - 2.4) * .5 : 0) + (bt > 0 ? bt * 1.3 : 0);
        DLD[i] = top;
        if (top > 0) {
          ASP[i] += top * .016 * d8 * (1.2 - .4 * STAM[i]) * (MUD[tcOf(X[i], Y[i])] > 120 ? 1.4 : 1);
          if (rho > 2.4 && rnd() < (rho - 2.4) * .05 * d8) { wound(i, rnd() < .2 ? 2 : 1, rnd() < .6 ? TORSO : HEAD); logE(i, 34, -1, 0, 0, 0, 0, 0, 0); }
          if (top > .3 && ASP[i] < .03) logE(i, 33, -1, 0, 0, 0, 0, 0, 0);
        } else if (ASP[i] > 0) ASP[i] = Math.max(0, ASP[i] - .02 * d8);
        if (ASP[i] > .6) F2[i] |= G_UNC;
        if (ASP[i] >= 1) { FATE[i] = 7; DBG.crush[tm]++; logE(i, 13, -1, 0, 0, 0, 0, 0, 0); die(i, 0); return; }
      }
      return;
    }
    if (st === S_SURR) { uSurr[uid]++; return; }
    let x = X[i], y = Y[i];
    const fc = fcOf(x, y), own = tm * FS, en = FS - own, rs = KSEP[k], tc = tcOf(x, y);
    let sx = 0, sy = 0, hx = 0, hy = 0, best = -1, bd = E2, bdn = -1, nclose = 0, impV = 0, impX = 0, impY = 0;
    if (((i + stepN) & 1) === 0) {
      const mi = MASS[i] + (horse ? 550 + KHARM[k] * 30 : 0);
      const nsq = scan(i, x, y, tm, rs, horse ? .7 : .28, mi);
      if (rIMP > 0) { impV = rIMP; impX = rIX; impY = rIY; }
      sx = rSX; sy = rSY; hx = rHX; hy = rHY; best = rBest; bd = rBD; bdn = rBDN; nclose = rClose;
      BST[i] = best;
      PRESS[i] = PRESS[i] * .6 + rPR * .4;
      psych(i, fc, own, en, best >= 0, st, nsq, uid);
      if (best < 0 && LINK[i] < 0 && (st === S_FORM || st === S_HES) && STN[i] <= 0) {
        const bs = rBSU, bf = rBFD;
        if (bs >= 0 && LINK[bs] < 0 && (F2[bs] & G_PRIS) === 0 && rnd() < 1.2 * DT * 2) { // rendido diante dele: prender para resgate, matar ou deixar
          const cu = teams[tm].cultura, pc = Math.min(.95, cu.resgate * (.15 + .5 * ransomValue(bs)) * (KTORSO[k] >= 2 ? 1 : .45));
          const pk = cu.brutalidade * (1 - pc) * (1 + (SQLOSS[SQD[i]] > 2 ? .5 : 0) + (AGR[i] > .6 ? .5 : 0)) * .5, r = rnd();
          if (r < pc) capture(i, bs); else if (r < pc + pk) { hitW = (F2[i] & G_DIS) ? 9 : KWID[k]; killBy(bs, i, 0, 0, hitW, 0, 0); }
        } else if (bf >= 0 && LINK[bf] < 0 && (F3[bf] & 64) === 0 && DENB[en + fc] < 2 && !horse && rnd() < (SQD[bf] === SQD[i] ? .3 : .05) * (1.2 - DISC[i]) * DT * 2) {
          // arrastar o companheiro ferido para trás (tira um homem da luta)
          LINK[i] = bf; LINK[bf] = i; F2[i] |= G_CARRY; F2[bf] |= G_CARRIED; F3[bf] |= 64; LTIM[i] = 12 + rnd() * 12;
          logE(i, 15, bf, 0, 0, 0, 0, 0, 0); logE(bf, 16, i, 0, 0, 0, 0, 0, 0);
        }
      }
    } else {
      best = BST[i];
      if (best >= 0) { if (ALIVE[best] !== 1 || ST[best] === S_DOWN || ST[best] === S_SURR) best = -1; else { const dx = X[best] - x, dy = Y[best] - y; bd = dx * dx + dy * dy; if (bd > E2 * 1.4) best = -1; } }
    }
    if (st === S_FRZ || st === S_BRK) STT[i] -= DT; else if (st === S_FLEE) STT[i] += DT;
    if ((DEC[i] -= DT) <= 0) { decide(i, fc, own, en, best >= 0 && bd < 4); DEC[i] = .2 + (1 - EXP[i]) * 1.1 * rnd() + .15 * rnd(); st = ST[i]; if (st === S_SURR) { uSurr[uid]++; return; } }
    const gxh = HGX[tc], gyh = HGY[tc];
    let stk = 0; if (STK !== null) { const sc = STK[tc]; if (sc !== 0 && STKT[tc] !== tm + 1) stk = sc; }
    const maxSp = (stk !== 0 ? (horse ? .3 : .6) : 1) * (horse || !KHORSE[k] ? KRUN[k] : 2.4) * SPF[i] * (.45 + .55 * STAM[i]) * ((FLAGS[i] & F_LEGW) !== 0 ? .5 : 1) * (1 - .1 * WND[i]) * TSPD[tc] * (horse && FOR[tc] > 120 ? .35 : 1) * (BODY[CELLI[i]] > .1 ? 1 / (1 + (horse ? 3 : 1.6) * (BODY[CELLI[i]] - .1)) : 1);
    const p0 = UPACE[uid] * SPF[i], pace = p0 < maxSp ? p0 : maxSp;
    const fear = FEAR[i];
        CD[i] -= DT; LUN[i] -= DT; LCD[i] -= DT; if (SWG[i] > 0) SWG[i] -= DT;
    if (PTG[i] >= 0 && SWG[i] <= SWD[i] * .5) { // impacto
      const j = PTG[i]; PTG[i] = -1;
      if (ALIVE[j] && ST[j] !== S_SURR && STN[i] <= 0) { const ddx = X[j] - x, ddy = Y[j] - y, dj = Math.sqrt(ddx * ddx + ddy * ddy), rr = (F2[i] & G_DIS) ? .8 : KREACH[k];
        if (dj <= rr + .35) strike(i, j, dj, x, y, (SWT[i] & 7) - 1); else DBG.whiff[TEAM[i]]++; } // saiu do alcance: golpe no vazio
    }
    rVX = 0; rVY = 0; gBest = best;
    const rdx = 0, rdy = tm ? -1 : 1; // retaguarda do próprio exército
    let lk = LINK[i];
    if (lk >= 0 && ((F2[i] & (G_CARRY | G_ESC)) === 0 || !ALIVE[lk] || ((F2[i] & G_CARRY) && ST[lk] !== S_DOWN) || ((F2[i] & G_ESC) && ST[lk] !== S_SURR) || (best >= 0 && bd < 4) || st >= S_FLEE)) { unlink(i); lk = -1; }
    if (lk >= 0 && (F2[i] & G_CARRY)) { // arrastando um ferido de costas para a retaguarda
      LTIM[i] -= DT; const v = .85 * (.6 + .4 * STAM[i]); rVX = rdx * v; rVY = rdy * v;
      if (LTIM[i] <= 0) unlink(i);
    } else if (lk >= 0 && (F2[i] & G_ESC)) { // levando o prisioneiro para trás das linhas
      LTIM[i] -= DT; rVX = rdx * 1.2; rVY = rdy * 1.2;
      if (LTIM[i] <= 0) { logE(lk, 24, i, 0, 0, 0, 0, 0, 0); LINK[lk] = -1; LINK[i] = -1; F2[i] &= ~G_ESC; } // fica preso na retaguarda
    } else if (st === S_FLEE) { uFlee[uid]++; behFlee(i, uid, tm, x, y, fc, en, best, bd, maxSp); }
    else if (st === S_RET) { rVX = (rnd() - .5) * .6; rVY = (tm ? -1 : 1) * maxSp * .35; }
    else if (st !== S_FRZ) {
      if (bdn >= 0 && st !== S_HES && (best < 0 || rnd() < .5)) behFallen(i, uid, tm, k, x, y, bdn);
      if (best >= 0) { uFight[uid]++; behMelee(i, uid, k, st, best, bd, pace, fear, PRESS[i], horse, x, y); }
      else if (st === S_BRK) { const e = units[uid].near; if (e) { const ex = e.cx - x, ey = e.cy - y, ed = Math.sqrt(ex * ex + ey * ey) || 1; rVX = ex / ed * maxSp; rVY = ey / ed * maxSp; } }
      else if (UPURS[uid] === 1) { const ex = UAX[uid] + JX[i] * 8 - x, ey = UAY[uid] + JY[i] * 8 - y, ed = Math.sqrt(ex * ex + ey * ey) || 1; rVX = ex / ed * maxSp * .95; rVY = ey / ed * maxSp * .95; }
      else behSlot(i, uid, k, st, x, y, tc, pace, maxSp);
    }
    if (STN[i] > 0) { STN[i] -= DT; rVX = rVX * .2 + Math.sin(time * 2.7 + i) * .35; rVY = rVY * .2 + Math.cos(time * 2.1 + i) * .35; } // atordoado: cambaleia
    else if (BLOOD[i] < .7) { rVX = rVX * .5 + (rnd() - .5) * 1.2; rVY = rVY * .5 + (rnd() - .5) * 1.2; } // confuso pela perda de sangue (ATLS classe III)
    let dvx = rVX, dvy = rVY;
    const vlen = Math.sqrt(dvx * dvx + dvy * dvy);
    if (vlen > .1) { const slope = (gxh * dvx + gyh * dvy) / vlen; if (slope > 0) { const f = slope * 3 < .5 ? 1 - slope * 3 : .5; dvx *= f; dvy *= f; } }
    if (DUCK[i] !== 0) { DUCK[i] -= DT; if (DUCK[i] < -1.5) DUCK[i] = 0; } if (HREAR[i] > 0) HREAR[i] -= DT; // negativo: levantou há pouco, a próxima flecha o faz abaixar de novo sem sortear
    const ofx = FAX[i], ofy = FAY[i], ovx = VX[i], ovy = VY[i];
    {
      const mu = .62 - .3 * MUD[tc] / 255, m0 = MASS[i] + (horse ? 550 : 0);
      const aL = Math.min(mu * 9.8, horse ? 2.4 : 3.6 * 80 / m0 * (.55 + .45 * STAM[i])) * DT, aT = mu * 9.8 * (horse ? .9 : 1) * DT;
      const sm = horse ? 2.2 * DT : 6 * DT; let ddx = (dvx - VX[i]) * sm, ddy = (dvy - VY[i]) * sm; const sp0 = Math.sqrt(VX[i] * VX[i] + VY[i] * VY[i]);
      if (sp0 > .3) { const ux = VX[i] / sp0, uy = VY[i] / sp0; let al = ddx * ux + ddy * uy, la = -ddx * uy + ddy * ux; al = al > aL ? aL : al < -aL * 1.3 ? -aL * 1.3 : al; la = la > aT ? aT : la < -aT ? -aT : la; ddx = ux * al - uy * la; ddy = uy * al + ux * la; }
      else { const dl = Math.sqrt(ddx * ddx + ddy * ddy); if (dl > aL) { ddx *= aL / dl; ddy *= aL / dl; } }
      VX[i] += ddx; VY[i] += ddy;
      // choque recebido: muda a velocidade; se passar do que um passo consegue segurar (ponto de captura), cai na direção do empurrão
      if (impV > 0) {
        VX[i] += impX * impV * .8; VY[i] += impY * impV * .8;
        const reach = (.55 - .1 * Math.min(1, KLOAD[k])) * (MUD[tc] > 120 ? .65 : 1) * (.6 + .4 * STAM[i]) + (UHOLD[uid] === 1 && st === S_FORM ? .15 : 0) + (nclose >= 3 ? .2 : 0); /* os vizinhos seguram */
        if (!horse && ST[i] !== S_DOWN && impV > 3.13 * reach) { DBG.impact[tm]++; if (impV > 3.5 && rnd() < .5) wound(i, rnd() < .3 ? 2 : 1, rnd() < .5 ? TORSO : LEG); fall(i, true, impX, impY, Math.min(2.2, impV * .35)); logE(i, 36, -1, 0, 0, 0, 0, 0, 0); }
      }
    }
    const spd = Math.sqrt(VX[i] * VX[i] + VY[i] * VY[i]);
    if (horse) CH[i] = spd > 5 ? Math.min(3, CH[i] + DT) : Math.max(0, CH[i] - DT * .7);
    if (horse && stk !== 0 && spd > 1.2) { // cavalo nas estacas: empalado ou recusa
      if (rnd() < Math.min(.07, stk * .005) * (spd > 4 ? 1 : .35)) {
        DBG.stake[tm]++; horseDown(i, 1); terror(x, y, tm, .3); FEAR[i] += .25;
        if (rnd() < .45) wound(i, rnd() < .4 ? 2 : 1, LEG); if (ST[i] !== S_DOWN) fall(i, rnd() < .6);
      } else {
      CH[i] = 0; VX[i] *= -.6; VY[i] *= -.6; FEAR[i] += .015; HREAR[i] = 1.2; }
    }
    if (ST[i] !== S_DOWN) { // para onde olha: o inimigo que enfrenta; ao andar ou fugir, a direção do passo; parado, a frente da unidade ou o alvo dos arqueiros
      let tx, ty;
      if (F2[i] & G_CARRY) { tx = -rdx; ty = -rdy; }
      else if (best >= 0 && st !== S_FLEE && st !== S_RET) { tx = X[best] - x; ty = Y[best] - y; }
      else if (spd > .5 && (st === S_FLEE || st === S_RET || spd > 1.1)) { tx = VX[i]; ty = VY[i]; }
      else if (KMIS[k] >= 0 && UFIRE[uid] >= 0) { const f = units[UFIRE[uid]]; tx = f.cx - x; ty = f.cy - y; }
      else { tx = UFX[uid]; ty = UFY[uid]; }
      const tl = Math.sqrt(tx * tx + ty * ty);
      if (tl > 1e-4) { const r = horse ? 2.5 * DT : 7 * DT, ux = tx / tl, uy = ty / tl, bs = ux * FAX[i] + uy * FAY[i] < -.9 ? .15 : 0; const fx = FAX[i] + (ux - FAX[i]) * r - FAY[i] * bs, fy = FAY[i] + (uy - FAY[i]) * r + FAX[i] * bs, fl = Math.sqrt(fx * fx + fy * fy) || 1; FAX[i] = fx / fl; FAY[i] = fy / fl; }
    }
    TRN[i] = TRN[i] * .7 + Math.atan2(ofx * FAY[i] - ofy * FAX[i], ofx * FAX[i] + ofy * FAY[i]) / DT * .3;
    ACL[i] = ACL[i] * .7 + ((VX[i] - ovx) * FAX[i] + (VY[i] - ovy) * FAY[i]) / DT * .3;
    stamina(i, k, horse, spd, tc, best, gxh, gyh);
    // empurrão e esmagamento; lama derruba quem tem armadura pesada (Agincourt)
    // espaço pessoal cede a quem quer avançar, lutar ou fugir; o corpo não cede: quem empurra por trás comprime quem está na frente
    const mot = UORD[uid] === 1 || best >= 0 || st === S_FLEE || st === S_BRK || st === S_RET, ys = mot ? .15 : .7, ycap = mot ? .045 : .35;
    const m = Math.sqrt(sx * sx + sy * sy), sk = m * ys > ycap ? ycap / m : ys;
    const brace = UHOLD[uid] === 1 && (st === S_FORM || st === S_HES) && spd < .7 && !horse ? .35 : 1;
    const hm = Math.sqrt(hx * hx + hy * hy) * brace, hk = hm * .55 > .3 ? .3 / hm * brace : .55 * brace;
    const P = PRESS[i], mud = MUD[tc] > 120;
    if (ST[i] !== S_DOWN) {
      if (P > 1.1 && rnd() < (P - 1.1) * .03 * DT) wound(i, rnd() < .25 ? 2 : 1, TORSO); // costelas e fôlego no aperto
      // o empurrão derruba: lama, armadura e cansaço (Agincourt)
      if (!horse && P > .4 && rnd() < (P - .4) * .08 * (mud ? 2 : 1) * (.4 + KLOAD[k]) * (1.3 - STAM[i]) * DT) { DBG.push[tm]++; fall(i, true, hx, hy, .3); logE(i, mud ? 22 : 32, -1, 0, 0, 0, 0, 0, 0); }
      // tropeçar nos caídos
      else { const cov = BODY[CELLI[i]], rho = STANDC[CELLI[i]] / (CELL * CELL); if (cov > .25 && rnd() < (cov - .25) * (.005 * spd + (P > .15 ? (P - .15) * .1 : 0)) * (horse ? .5 : 1) * (1 + .3 * (rho < 3 ? rho : 3)) * (.5 + KLOAD[k]) * (mud ? 1.6 : 1) * (1.3 - STAM[i]) * DT) { DBG.trip[tm]++; if (horse) { horseDown(i, 2); fall(i, rnd() < .7); } else { fall(i, true, VX[i], VY[i], Math.min(.8, spd * .3)); logE(i, 31, -1, 0, 0, 0, 0, 0, 0); } } }
    }
    // a correção do contato é calculada a cada dois passos: metade agora, metade no passo seguinte (sem solavanco)
    // a correção do contato se divide entre o passo em que é medida e o seguinte: aplicada de uma vez, o corpo vai e volta a 7,5 Hz (pipoca)
    let cxd = sx * sk + hx * hk, cyd = sy * sk + hy * hk;
    if (((i + stepN) & 1) === 0) { cxd *= .5; cyd *= .5; CRX[i] = cxd; CRY[i] = cyd; } else { cxd = CRX[i]; cyd = CRY[i]; CRX[i] = CRY[i] = 0; }
    if (((i + stepN) & 1) === 0) { HNX[i] = HNX[i] * .6 + hx * .4; HNY[i] = HNY[i] * .6 + hy * .4; } // normal do contato suavizada: sem ela o freio liga e desliga a cada passo
    { const hnx = HNX[i], hny = HNY[i], hn = hnx * hnx + hny * hny; // encostado de lado: não anda para dentro do vizinho (de frente, empurra)
      if (hn > 1e-6) { const l = Math.sqrt(hn), nx = hnx / l, ny = hny / l, vin = VX[i] * nx + VY[i] * ny;
        if (vin < 0 && Math.abs(nx * FAX[i] + ny * FAY[i]) < .6) { const f = Math.min(1, l * 6) * .7; VX[i] -= vin * nx * f; VY[i] -= vin * ny * f; } } }
    x += VX[i] * DT + cxd; y += VY[i] * DT + cyd;
    if (MSGK !== null && MSGK[CELLI[i]] > 0) { const mm = messengers[MSGK[CELLI[i]] - 1]; if (mm) { const ex2 = x - mm.x, ey2 = y - mm.y, ed2 = Math.hypot(ex2, ey2); if (ed2 < 1.7 && ed2 > .01) { const pz = Math.min(.25, (1.7 - ed2) * .5); x += ex2 / ed2 * pz; y += ey2 / ed2 * pz; } } }
    if (horse && stk === 0 && STK !== null && ST[i] !== S_DOWN) { // cavalo diante das estacas: não entra; quem chega rápido se empala
      const c2 = tcOf(x, y);
      if (STK[c2] !== 0 && STKT[c2] !== tm + 1) {
        if (rnd() < Math.min(.5, spd * .075)) { DBG.stake[tm]++; horseDown(i, 1); terror(x, y, tm, .3); FEAR[i] += .25; if (rnd() < .45) wound(i, rnd() < .4 ? 2 : 1, LEG); fall(i, rnd() < .6); STT[i] += 4 + rnd() * 6; }
        else { FEAR[i] += .03; CH[i] = 0; }
        x = X[i]; y = Y[i]; VX[i] *= -.5; VY[i] *= -.5;
      }
    }
    if (x < -W2 + .01 || x > W2 - .01 || y < -H2 + .01 || y > H2 - .01) {
      if (st === S_FLEE || st === S_RET) { die(i, 2); return; }
      x = Math.max(-W2 + .01, Math.min(W2 - .01, x)); y = Math.max(-H2 + .01, Math.min(H2 - .01, y));
    }
    { // pesos das poses, com subida e descida graduais
      const stv = ST[i], calm = BST[i] < 0 && (stv === S_FORM || stv === S_HES || stv === S_FRZ) && !horse;
      const tD = calm && DUCK[i] > 0 ? 1 : 0; WDK[i] += (tD - WDK[i]) * (tD > WDK[i] ? .3 : .07);
      const tP = stv === S_DOWN || horse ? 0 : c01((PRESS[i] - .4) / .5); WPN[i] += (tP - WPN[i]) * .15;
      const asp = Math.sqrt(AVX[i] * AVX[i] + AVY[i] * AVY[i]), tB = calm && STAM[i] < .2 && (asp < .3 || (WBR[i] > .5 && asp < .6)) ? c01((.2 - STAM[i]) / .12) : 0; WBR[i] += (tB - WBR[i]) * .08;
    }
    { const avx = (x - X[i]) / DT, avy = (y - Y[i]) / DT; AVX[i] += (avx - AVX[i]) * .25; AVY[i] += (avy - AVY[i]) * .25;
      const as = Math.sqrt(AVX[i] * AVX[i] + AVY[i] * AVY[i]);
      const cyc = horse ? 1.4 + .38 * as : (1.25 + .35 * Math.min(4, as)) * (1 - .12 * Math.min(1, KLOAD[k])); // ciclo de dois passos, em metros
      GPH[i] = (GPH[i] + as * DT / cyc + (as < .3 ? Math.min(.5, Math.abs(TRN[i]) * .12) * DT : 0)) % 1; }
    X[i] = x; Y[i] = y;
    if (lk >= 0 && LINK[i] === lk) {
      if (F2[i] & G_CARRY) { X[lk] = x + FAX[i] * .85; Y[lk] = y + FAY[i] * .85; FAX[lk] = -FAX[i]; FAY[lk] = -FAY[i]; }
      else if (F2[i] & G_ESC) { X[lk] = x + rdx * 1.1; Y[lk] = y + rdy * 1.1; FAX[lk] = rdx; FAY[lk] = rdy; }
    }
    if (SCR[i] > 0) { SCR[i] -= DT; NOI[fcOf(x, y)] += 2; TER[own + fcOf(x, y)] += .004; } // o grito espalha medo entre os seus
    if (BLOOD[i] < .85 && (F3[i] & H_SH2) === 0) { F3[i] |= H_SH2; logE(i, 23, -1, 0, 0, 0, 0, 0, 0); }
    else if (BLOOD[i] < .7 && (F3[i] & H_SH3) === 0) { F3[i] |= H_SH3; logE(i, 25, -1, 0, 0, 0, 0, 0, 0); }
    uNX[uid] += x; uNY[uid] += y; uND[uid]++; uFearS[uid] += FEAR[i]; uStam[uid] += STAM[i]; uAmmo[uid] += AMMO[i];
    const fc2 = fcOf(x, y); FSUM[own + fc2] += FEAR[i]; FCNT[own + fc2]++;
    if (best >= 0) NOI[fc2] += 1;
    if (st !== S_FLEE && st !== S_RET) { uCX[uid] += x; uCY[uid] += y; uCC[uid]++; DENn[own + fc2] += 1; }
  }
  function step() {
    buildGrid();
    uCnt.fill(0); uDown.fill(0); uND.fill(0); uCC.fill(0); uErrN.fill(0); uFight.fill(0); uFlee.fill(0); uSurr.fill(0); uNX.fill(0); uNY.fill(0); uCX.fill(0); uCY.fill(0); uErr.fill(0); uFearS.fill(0); uStam.fill(0); uAmmo.fill(0);
    for (let i = 0; i < N; i++) soldier(i);
    for (let a = 0; a < acount; a++) {
      AT[a] += DT / ADUR[a];
      if (AT[a] >= 1) { land(a); const l = --acount; AX0[a] = AX0[l]; AY0[a] = AY0[l]; AX1[a] = AX1[l]; AY1[a] = AY1[l]; AT[a] = AT[l]; ADUR[a] = ADUR[l]; APK[a] = APK[l]; AE[a] = AE[l]; ADF[a] = ADF[l]; AKIND[a] = AKIND[l]; ASH[a] = ASH[l]; a--; }
    }
    stepMessengers();
    updateUnits();
    if (stepN % FSTEP === FSTEP - 1) fields();
    time += DT; stepN++;
    if (stepN % 15 === 0) tick();
  }

  // ---------- campos (medo como fluido, coragem, barulho) ----------
  function fields() {
    const inv = 1 / FSTEP;
    for (let tm = 0; tm < 2; tm++) {
      const o = tm * FS;
      for (let y = 1; y < FH - 1; y++) for (let x = 1; x < FW - 1; x++) {
        const c = o + y * FW + x;
        DENB[c] = (DENn[c - FW - 1] + DENn[c - FW] + DENn[c - FW + 1] + DENn[c - 1] + DENn[c] + DENn[c + 1] + DENn[c + FW - 1] + DENn[c + FW] + DENn[c + FW + 1]) * inv;
        TT[c] = (TER[c] * .5 + (TER[c - 1] + TER[c + 1] + TER[c - FW] + TER[c + FW]) * .125) * .88;
      }
    }
    const sw = TER; TER = TT; TT = sw;
    if (wantFear) {
      for (let c = 0; c < FS; c++) { const n0 = FCNT[c], n1 = FCNT[FS + c], o = c * 4;
        FTEX[o] = n0 ? Math.min(255, FSUM[c] / n0 * 255) : 0; FTEX[o + 1] = n1 ? Math.min(255, FSUM[FS + c] / n1 * 255) : 0;
        FTEX[o + 2] = Math.min(255, n0 * inv * 40); FTEX[o + 3] = Math.min(255, n1 * inv * 40); }
      fearDirty = true;
    }
    FSUM.fill(0); FCNT.fill(0); DENn.fill(0); COU.fill(0);
    for (let c = 0; c < FS; c++) NOI[c] *= .6;
    for (const u of units) {
      if (u.dead) continue;
      for (const s of u.off) { if (!ALIVE[s] || ST[s] === S_DOWN || ST[s] === S_FLEE || ST[s] === S_SURR) continue;
        const c = u.team * FS + fcOf(X[s], Y[s]); COU[c] += 1; COU[c - 1] += .5; COU[c + 1] += .5; COU[c - FW] += .5; COU[c + FW] += .5; }
    }
  }

  // ---------- regimentos ----------
  function updateUnits() {
    for (const u of units) {
      if (u.dead) continue;
      const id = u.id, c = uCnt[id];
      if (c === 0) { u.dead = true; u.alive = 0; u.able = 0; u.n = 0; u.routed = true; continue; }
      const nd = uND[id];
      u.alive = c; u.down = uDown[id]; u.flee = uFlee[id]; u.surr = uSurr[id]; u.able = uCC[id];
      if (uCC[id] > 0) { u.cx = uCX[id] / uCC[id]; u.cy = uCY[id] / uCC[id]; } else if (nd > 0) { u.cx = uNX[id] / nd; u.cy = uNY[id] / nd; }
      u.fx2 = nd ? uNX[id] / nd : u.cx; u.fy2 = nd ? uNY[id] / nd : u.cy;
      u.fear = nd ? uFearS[id] / nd : 0; u.fightFrac = uCC[id] ? uFight[id] / uCC[id] : 0; u.err = uErrN[id] ? uErr[id] / uErrN[id] : 0;
      u.stam = nd ? uStam[id] / nd : 0; u.ammo = nd ? uAmmo[id] / nd : 0;
      u.fleeFrac = nd ? uFlee[id] / nd : 1;
      const was = u.routed; u.routed = u.fleeFrac > .6 || u.able < Math.max(3, u.init * .04);
      if (u.routed) { if (!was) { u.order = null; u.pursuing = null; u.pending = []; ev(u.nm + (u.team ? ' inimigos' : ' ' + u.num) + ' debandaram'); } u.firing = null; if ((u.reT -= DT) <= 0) { reassign(u); u.reT = 2; } continue; }
      if (was) { u.ax = u.cx; u.ay = u.cy; u.tx = u.ax; u.ty = u.ay; reassign(u); }
      // ordens que chegaram
      if (u.pending.length) {
        for (let q = u.pending.length - 1; q >= 0; q--) if (u.pending[q].at + (u.commandless ? 8 : 0) <= time) { applyOrder(u, u.pending[q].ord); u.pending.splice(q, 1); }
      }
      const K = kits[u.kit], T = K;
      // perseguição
      if (u.pursuing) {
        const e = u.pursuing; u.pursT += DT;
        if (e.dead || e.flee === 0 || u.pursT > 70 || Math.hypot(e.fx2 - u.cx, e.fy2 - u.cy) > 450) { u.pursuing = null; u.order = null; u.tx = u.cx; u.ty = u.cy; u.ax = u.cx; u.ay = u.cy; reassign(u); }
        else { u.ax = e.fx2; u.ay = e.fy2; UPACE[id] = K.run; continue; }
      }
      if (u.order) {
        const e = u.order.target;
        if (e.dead || e.routed) {
          if (e.routed && !e.dead && (u.pursue || (u.disc < .4 && rnd() < (1 - u.disc) * DT * 2))) { u.pursuing = e; u.pursT = 0; u.order = null; }
          else { u.order = null; u.tx = u.ax; u.ty = u.ay; }
        } else {
          let dx = e.cx - u.cx, dy = e.cy - u.cy; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d; u.tfx = dx; u.tfy = dy;
          if (K.mis) { if (d > Math.min(K.mis.alcance, weather.visib) * .95) { const rg = Math.min(K.mis.alcance, weather.visib) * .8; u.tx = e.cx - dx * rg; u.ty = e.cy - dy * rg; } else if (Math.hypot(u.tx - u.ax, u.ty - u.ay) > 1.5) { u.tx = u.ax; u.ty = u.ay; } }
          else { u.tx = e.cx; u.ty = e.cy; }
          u.chargeD = d;
        }
      }
      // passo: marcha, ou carga nos últimos metros
      let pace = K.march;
      if (u.run) pace = K.run * (K.horse ? .55 : 1);
      if (u.order && !K.mis) { const d = u.chargeD || 1e9; if (K.horse) pace = d < 70 ? K.run : d < 250 ? K.trot : K.march; else if (d < 30 && u.stam > .45 && !u.order.hold) pace = K.run * (TSPD[tcOf(u.cx, u.cy)] < .8 ? .7 : 1); } // a pé, só os últimos metros, e sem fôlego não se corre
      UPACE[id] = pace;
      if (u.wait > 0) u.wait -= DT;
      else {
        const dx = u.tx - u.ax, dy = u.ty - u.ay, d = Math.hypot(dx, dy);
        if (d > .01) { let sp = pace * .92 * Math.max(K.horse && u.order && (u.chargeD || 1e9) < 260 ? .75 : .12, Math.min(1, 1 - (u.err - 4) / 10)) * (1 - Math.min(.6, u.fear * .5)) * TSPD[tcOf(u.ax, u.ay)]; if (!K.mis && uFight[id] >= 8) { // engajada: quem segura não avança; quem ataca empurra, a âncora passa da frente e a retaguarda aperta (até ~12 m além do normal)
          const over = Math.hypot(u.ax - u.cx, u.ay - u.cy) - Math.ceil(u.able / Math.max(1, UCOLS[id])) * K.sp * .5;
          sp = u.order && u.order.hold || over > 12 ? 0 : (teams[u.team].doutrina === 'ofensiva' ? .75 : .3) * (1 - Math.min(.8, u.fear)) * (.4 + .6 * u.stam) * Math.sqrt(TSPD[tcOf(u.ax, u.ay)]);
        } const s2 = Math.min(d, sp * DT); u.ax += dx / d * s2; u.ay += dy / d * s2; }
        const a0 = Math.atan2(u.fy, u.fx); let da = Math.atan2(u.tfy, u.tfx) - a0;
        if (da > Math.PI) da -= 2 * Math.PI; else if (da < -Math.PI) da += 2 * Math.PI;
        const mr = (K.horse ? .9 : .45) * DT * (.5 + u.disc), an = a0 + Math.max(-mr, Math.min(mr, da)); u.fx = Math.cos(an); u.fy = Math.sin(an);
      }
      if ((u.reT -= DT) <= 0) { reassign(u); u.reT = 1.4 + rnd() * .4; }
      u.firing = null;
      if (K.mis && u.fightFrac < .25) {
        const still = Math.hypot(u.tx - u.ax, u.ty - u.ay) < 1.5, e = u.order ? u.order.target : (still ? u.auto : null);
        if (e && !e.dead && still && u.err < 6 && Math.hypot(e.cx - u.cx, e.cy - u.cy) <= Math.min(K.mis.alcance, weather.visib)) {
          // linha de tiro: com os seus à frente, a besta (tiro tenso) não atira; o arco atira por cima, às cegas (Agincourt: besteiros e arqueiros franceses atrás dos homens de armas quase não atiraram)
          const ex = e.cx - u.ax, ey = e.cy - u.ay, ed = Math.hypot(ex, ey) || 1, own = u.team * FS; let blk = 0;
          for (let q = 16; q < ed * .6; q += 18) { const v = DENB[own + fcOf(u.ax + ex / ed * q, u.ay + ey / ed * q)]; if (v > blk) blk = v; }
          u.lof = blk > 60 ? 1 : 0;
          const mel = e.fightFrac > .12 && DENB[own + fcOf(e.cx, e.cy)] > 20; // os seus já no corpo a corpo com o alvo: não se atira
          if (!mel && (!u.lof || K.mis.proj !== 'virote')) u.firing = e;
        }
      }
    }
    sync();
  }
  function applyOrder(u, o) {
    if (u.dead || u.routed) return;
    u.wait = (1 - u.disc) * 2.2 + .15;
    if (o.kind === 'move') { u.order = null; u.pursuing = null; u.tx = o.x; u.ty = o.y; u.tfx = o.fx; u.tfy = o.fy; if (o.cols) u.cols = o.cols; u.run = !!o.run; reassign(u); }
    else if (o.kind === 'attack') { const e = units[o.target]; if (!e || e.dead) return; u.order = { target: e, hold: !!o.hold }; u.pursuing = null; u.run = !!o.run; const dx = e.cx - u.cx, dy = e.cy - u.cy, d = Math.hypot(dx, dy) || 1; u.tfx = dx / d; u.tfy = dy / d; if (!kits[u.kit].mis) { u.tx = e.cx; u.ty = e.cy; } reassign(u); }
    else if (o.kind === 'halt') { u.order = null; u.pursuing = null; u.tx = u.ax; u.ty = u.ay; u.run = false; u.wait = .3; }
    else if (o.kind === 'pursue') { u.pursue = !!o.on; u.wait = 0; }
  }
  // Comando: trombeta perto do general, mensageiro longe (Vegécio; Lívio)
  function issue(u, o) {
    if (u.dead) return;
    if (phase === 'deploy') { placeUnit(u, o); return; }
    if (o.kind === 'pursue') { u.pending.push({ at: time + 1, ord: o }); return; }
    const g = generals[u.team];
    let gx, gy; if (g < 0 || !ALIVE[g] || ST[g] === S_SURR) { const z = deployZones[u.team]; gx = (z.x0 + z.x1) / 2; gy = u.team ? z.y0 : z.y1; } else { gx = X[g]; gy = Y[g]; const gu = units[UNIT[g]]; if (gu && !gu.dead) { const rr = unitRect(gu); gx = gu.cx - gu.fx * (rr[1] / 2 + 7); gy = gu.cy - gu.fy * (rr[1] / 2 + 7); } }
    const d = Math.hypot(gx - u.cx, gy - u.cy);
    if (d < 220 && g >= 0 && ALIVE[g]) { u.pending.push({ at: time + 1.5, ord: o }); horns.push({ x: X[g], y: Y[g], tx: u.cx, ty: u.cy, team: u.team, uid: u.id, t: time }); return; }
    DBG.msgNew++; messengers.push({ id: ++msgSeq, t0: time, d0: d, team: u.team, x: gx, y: gy, fx: 0, fy: u.team ? 1 : -1, uid: u.id, ord: o });
  }
  const MSGV = 10; // mensageiro a galope, ~10 m/s
  // retângulo do regimento: largura e profundidade
  function unitRect(u) { const K = kits[u.kit], cols = Math.max(1, Math.min(UCOLS[u.id], Math.max(u.able, 1))); return [cols * K.sp, Math.ceil(Math.max(u.able, 1) / cols) * K.sp]; }
  const occ = (x, y) => (x < -W2 + 1 || x >= W2 - 1 || y < -H2 + 1 || y >= H2 - 1) ? 99 : STANDC[cellOf(x, y)];
  const MANG = [0, .3, -.3, .6, -.6, .95, -.95, 1.35, -1.35, 1.8, -1.8, 2.4, -2.4, 3.1];
  // caminho do mensageiro: A* (ponderado) numa grade de 5 m; gente é quase parede (passa só espremido), perto de gente custa mais, perto do inimigo muito mais
  let PG = null, PS = null, PF = null, PH = null, PP = null, pstamp = 0, CWg = 0, CHg = 0;
  const C5 = CELL * 2;
  const occ5 = (cx, cy) => { const a = cy * 2 * GW + cx * 2; return STANDC[a] + STANDC[a + 1] + STANDC[a + GW] + STANDC[a + GW + 1]; };
  function msgPath(m, tx, ty) { const T0 = performance.now(); msgPath2(m, tx, ty); DBG.pathMs += performance.now() - T0; DBG.pathN++; }
  function msgPath2(m, tx, ty) {
    CWg = (GW >> 1) - 1; CHg = (GH >> 1) - 1; const n = CWg * CHg;
    if (PG === null || PG.length !== n) { PG = new Float32Array(n); PS = new Uint32Array(n); PF = new Float32Array(n); PP = new Int32Array(n); PH = new Int32Array(40000); }
    pstamp++; const eo = (1 - m.team) * FS;
    const cl = (v, hi) => v < 0 ? 0 : v > hi ? hi : v;
    const sx0 = cl(((m.x + W2) / C5) | 0, CWg - 1), sy0 = cl(((m.y + H2) / C5) | 0, CHg - 1), gxT = cl(((tx + W2) / C5) | 0, CWg - 1), gyT = cl(((ty + H2) / C5) | 0, CHg - 1);
    const s0 = sy0 * CWg + sx0;
    let hn = 0; const push = c => { let k = hn++; while (k > 0) { const pa = (k - 1) >> 1; if (PF[PH[pa]] <= PF[c]) break; PH[k] = PH[pa]; k = pa; } PH[k] = c; };
    const pop = () => { const top = PH[0], last = PH[--hn]; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= hn) break; if (c + 1 < hn && PF[PH[c + 1]] < PF[PH[c]]) c++; if (PF[PH[c]] >= PF[last]) break; PH[k] = PH[c]; k = c; } PH[k] = last; return top; };
    const H = (x, y) => Math.hypot(x - gxT, y - gyT) * 1.3;
    PS[s0] = pstamp; PG[s0] = 0; PF[s0] = H(sx0, sy0); PP[s0] = -1; push(s0);
    let goal = -1, it = 0;
    while (hn > 0 && it++ < 9000 && hn < 39990) {
      const c = pop(), cx = c % CWg, cy = (c / CWg) | 0;
      if (Math.abs(cx - gxT) <= 1 && Math.abs(cy - gyT) <= 1) { goal = c; break; }
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= CWg || ny >= CHg) continue;
        const nc = ny * CWg + nx, o = occ5(nx, ny);
        const k = (o ? 12 + o * 6 : 1) + DENB[eo + fcOf(nx * C5 - W2 + 2.5, ny * C5 - H2 + 2.5)] * .5;
        const g = PG[c] + (dx && dy ? 1.414 : 1) * k;
        if (PS[nc] === pstamp && PG[nc] <= g) continue;
        PS[nc] = pstamp; PG[nc] = g; PF[nc] = g + H(nx, ny); PP[nc] = c; push(nc);
      }
    }
    m.pt = time; m.ptx = tx; m.pty = ty;
    if (goal < 0) { m.path = null; return; }
    const path = []; for (let c = goal; c !== s0 && c >= 0 && path.length < 1000; c = PP[c]) path.push(c); path.reverse(); m.path = path; m.pi = 0;
  }
  function stepMessengers() {
    for (const c of msgMarked) MSGK[c] = 0; msgMarked.length = 0;
    for (let q = messengers.length - 1; q >= 0; q--) {
      const m = messengers[q], u = units[m.uid];
      if (u.dead && !m.ret) { messengers.splice(q, 1); continue; }
      // alvo: o ponto da borda do regimento mais perto dele, não o meio da tropa; na volta, a retaguarda do regimento do general
      let tx, ty;
      if (m.ret) { const g = generals[m.team], gu = g >= 0 && ALIVE[g] ? units[UNIT[g]] : null; if (gu && !gu.dead) { const r2 = unitRect(gu); tx = gu.cx - gu.fx * (r2[1] / 2 + 6); ty = gu.cy - gu.fy * (r2[1] / 2 + 6); } else { const z = deployZones[m.team]; tx = (z.x0 + z.x1) / 2; ty = m.team ? z.y0 : z.y1; } }
      else { const rr = unitRect(u), rx = -u.fy, ry = u.fx, ox = m.x - u.cx, oy = m.y - u.cy;
      const lat = Math.max(-rr[0] / 2, Math.min(rr[0] / 2, ox * rx + oy * ry)), dep = Math.max(-rr[1] / 2, Math.min(rr[1] / 2, ox * u.fx + oy * u.fy));
      tx = u.cx + rx * lat + u.fx * dep; ty = u.cy + ry * lat + u.fy * dep; }
      const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy) || .01;
      // entrega: alguém do regimento a 4 m
      let near = d < 2; if (!near && !m.ret && d < 14) { const gx0 = ((m.x + W2) / CELL) | 0, gy0 = ((m.y + H2) / CELL) | 0; for (let yy = gy0 - 2; yy <= gy0 + 2 && !near; yy++) for (let xx = gx0 - 2; xx <= gx0 + 2 && !near; xx++) { if (xx < 0 || yy < 0 || xx >= GW || yy >= GH) continue; const c = yy * GW + xx, st = cellStart[c], en2 = st + cellCount[c]; for (let k = st; k < en2; k++) { const j = sorted[k]; if (UNIT[j] === u.id && (X[j] - m.x) ** 2 + (Y[j] - m.y) ** 2 < 16) { near = true; break; } } } }
      if (near && !m.ret) { DBG.msgDel++; DBG.msgT += time - m.t0; DBG.msgD += m.d0; u.pending.push({ at: time, ord: m.ord }); m.ret = true; m.t1 = time; m.path = null; m.pt = undefined; m.best = undefined; continue; }
      if (m.ret && (d < 5 || time - m.t1 > 90)) { messengers.splice(q, 1); continue; }
      // rumo: segue o caminho calculado (refeito a cada 2 s); perto do alvo ou sem caminho, leque de raios
      const eo = (1 - m.team) * FS, fc = fcOf(m.x, m.y), en = DENB[eo + fc];
      if (m.pt === undefined || time - m.pt > (m.path ? 4 : 3) && (!m.path || Math.hypot(tx - m.ptx, ty - m.pty) > 10 || time - m.pt > 10)) msgPath(m, tx, ty);
      let wx = tx, wy = ty;
      if (m.path && m.path.length) {
        const here0 = (((m.y + H2) / C5) | 0) * CWg + (((m.x + W2) / C5) | 0); for (let k = m.pi; k < Math.min(m.path.length, m.pi + 5); k++) if (m.path[k] === here0) m.pi = k + 1;
        const wk = m.path[Math.min(m.path.length - 1, m.pi + 1)]; wx = (wk % CWg + .5) * C5 - W2; wy = (((wk / CWg) | 0) + .5) * C5 - H2;
      }
      const h0 = Math.atan2(wy - m.y, wx - m.x), look = Math.min(20, Math.hypot(wx - m.x, wy - m.y) + 2);
      let bh = h0, bc = 1e9, ba = 0, bclear = 0;
      for (const a of MANG) {
        const h = h0 + a, cx_ = Math.cos(h), cy_ = Math.sin(h); let clr = look;
        for (let r = 1.5; r <= look; r += 1.5) if (occ(m.x + cx_ * r, m.y + cy_ * r) > 0) { clr = r - 1.5; break; }
        const c = Math.abs(a) * 5 + (look - clr) * 2.5 + DENB[eo + fcOf(m.x + cx_ * 10, m.y + cy_ * 10)] * .4 + (m.side && a !== 0 && Math.sign(a) !== m.side ? 2 : 0);
        if (c < bc) { bc = c; bh = h; ba = a; bclear = clr; }
      }
      if (ba !== 0) m.side = Math.sign(ba);
      // preso sem avançar: tenta pelo outro lado
      if (m.best === undefined || d < m.best - 2) { m.best = d; m.bt = time; } else if (time - m.bt > 5) { m.side = -(m.side || 1); m.bt = time; }
      m.fx += (Math.cos(bh) - m.fx) * .3; m.fy += (Math.sin(bh) - m.fy) * .3; const fl = Math.sqrt(m.fx * m.fx + m.fy * m.fy) || 1; m.fx /= fl; m.fy /= fl;
      // a galope com caminho livre; a passo entre a tropa; não entra onde há gente apertada
      const here = occ(m.x, m.y), v = (bclear >= 8 && here === 0 ? MSGV : here > 0 ? 1.5 : 3.5) * DT, nx = m.x + m.fx * Math.min(d, v), ny = m.y + m.fy * Math.min(d, v);
      if (occ(nx, ny) < 2 || here >= 2) { m.x = nx; m.y = ny; }
      if (en > 6 && rnd() < Math.min(.5, (en - 6) * .015) * DT) {
        CIDX[ccount] = -1; corpse(m.x, m.y, m.team | 2, teams[m.team].mkit, angB(m.fx, m.fy) + 64);
        CIDX[ccount] = -1; corpse(m.x + m.fy, m.y - m.fx, m.team | 4, teams[m.team].mkit, angB(-m.fy, m.fx)); bev(m.x, m.y, 0, 1.3, 2);
        ev(m.team ? 'Mensageiro inimigo abatido' : 'Seu mensageiro foi morto: a ordem para ' + u.nm + ' ' + u.num + ' se perdeu'); u.msgLost = time; DBG.msgKill++; messengers.splice(q, 1);
      }
    }
      for (const m of messengers) { DBG.msgSteps++; const c0 = cellOf(m.x, m.y); let ov = false; for (let yy = -1; yy <= 1 && !ov; yy++) for (let xx = -1; xx <= 1 && !ov; xx++) { const c = c0 + yy * GW + xx; if (c < 0 || c >= cellCount.length) continue; for (let k = cellStart[c], e = k + cellCount[c]; k < e; k++) { const j = sorted[k]; if (ST[j] !== S_DOWN && (X[j] - m.x) ** 2 + (Y[j] - m.y) ** 2 < .81) { ov = true; break; } } } if (ov) DBG.msgOv++; }
    // os soldados abrem passagem para o cavalo
    for (let q = 0; q < messengers.length; q++) { const mc = cellOf(messengers[q].x, messengers[q].y); for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) { const c = mc + yy * GW + xx; if (c >= 0 && c < MSGK.length && MSGK[c] === 0) { MSGK[c] = q + 1; msgMarked.push(c); } } }
  }
  function placeUnit(u, o) {
    if (o.kind !== 'move') { if (o.kind === 'pursue') u.pursue = !!o.on; return; }
    const z = deployZones[u.team]; const x = Math.max(z.x0, Math.min(z.x1, o.x)), y = Math.max(z.y0, Math.min(z.y1, o.y));
    u.ax = u.tx = x; u.ay = u.ty = y; u.fx = u.tfx = o.fx; u.fy = u.tfy = o.fy; if (o.cols) u.cols = o.cols;
    reassign(u);
    const K = kits[u.kit], cols = UCOLS[u.id];
    for (let k = 0; k < u.n; k++) { const s = u.members[k]; const lat = (COL[s] - (cols - 1) / 2) * K.sp, dep = ROW[s] * K.sp; X[s] = IX[s] = x - u.fy * lat - u.fx * dep + JX[s]; Y[s] = IY[s] = y + u.fx * lat - u.fy * dep + JY[s]; VX[s] = VY[s] = 0; }
    u.cx = x - u.fx * (u.n / cols) * K.sp / 2; u.cy = y - u.fy * (u.n / cols) * K.sp / 2;
    sync(); buildGrid();
  }
  function tick() {
    // vizinhos, medo de antecipação, coragem do estandarte
    for (const u of units) {
      if (u.dead) continue; let best = null, bd = 1e9, auto = null, ad = 1e9;
      const K = kits[u.kit], rng = K.mis ? Math.min(K.mis.alcance, weather.visib) : 0;
      for (const v of units) {
        if (v.dead || v === u || v.team === u.team || v.routed) continue; const d = Math.hypot(v.cx - u.cx, v.cy - u.cy);
        if (d < bd) { bd = d; best = v; }
        if (rng && d <= rng && (v.fightFrac < .05 || DENB[u.team * FS + fcOf(v.cx, v.cy)] < 12) && d < ad) { ad = d; auto = v; } // na coluna engajada, atira no meio dela se os seus não estão lá (tiro de flanco em Agincourt)
      }
      u.near = best; u.nearD = bd; u.auto = auto;
      // o pior medo é logo antes do contato (Fear in Battle, 1943)
      UANT[u.id] = u.fightFrac < .05 && bd < 130 ? .3 * c01(1 - (bd - 25) / 105) : 0;
      // estandarte
      if (!u.stdLost && !u.routed) {
        const s = u.std;
        if (!ALIVE[s] || ST[s] === S_FLEE || ST[s] === S_DOWN || ST[s] === S_SURR) {
          let nb = -1, nd2 = 25;
          for (let k = 0; k < u.n; k++) { const m = u.members[k]; if (m === s || !ALIVE[m] || UNIT[m] !== u.id || ST[m] !== S_FORM) continue; const d2 = (X[m] - X[s]) ** 2 + (Y[m] - Y[s]) ** 2; if (d2 < nd2) { nd2 = d2; nb = m; } }
          FLAGS[s] &= ~F_STD;
          if (nb >= 0 && rnd() < .6) { u.std = nb; FLAGS[nb] |= F_STD; }
          else { u.stdLost = true; terror(X[s], Y[s], u.team, 1.5); for (let k = 0; k < u.n; k++) FEAR[u.members[k]] += .08; ev('Estandarte ' + (u.team ? 'inimigo' : 'de ' + u.nm + ' ' + u.num) + ' perdido'); }
        }
      }
      // oficiais: sem nenhum vivo, o regimento fica sem comando até um sargento assumir
      const offAlive = u.off.some(s => ALIVE[s] && ST[s] !== S_DOWN && ST[s] !== S_SURR && ST[s] !== S_FLEE);
      if (!offAlive && !u.routed) {
        if (!u.commandless) { u.commandless = true; }
        if (rnd() < .08) { for (let k = 0; k < u.n; k++) { const m = u.members[k]; if (ALIVE[m] && UNIT[m] === u.id && RANK[m] === 2 && ST[m] === S_FORM) { RANK[m] = 3; u.off.push(m); u.commandless = false; break; } } }
      } else u.commandless = false;
    }
    for (let t = 0; t < 2; t++) ARMYEV[t] *= .97;
    for (let q = 0; q < SQLOSS.length; q++) SQLOSS[q] *= .985;
    prisoners(); bodies();
    for (let t = 0; t < 2; t++) {
      const g = generals[t];
      if (g >= 0 && ALIVE[g] && ST[g] !== S_SURR && ST[g] !== S_FLEE && !(ST[g] === S_DOWN && (F2[g] & G_UNC))) continue;
      let nb = -1, bs = -1e9;
      for (const u of units) { if (u.team !== t || u.dead) continue; for (const s of u.off) { if (s === g || !ALIVE[s] || ST[s] >= S_FLEE) continue; const sc = RANK[s] * 10 + ORIG[s] * 2 - DENB[(1 - t) * FS + fcOf(X[s], Y[s])] * .2 - (u.routed ? 50 : 0); if (sc > bs) { bs = sc; nb = s; } } }
      if (g >= 0) { FLAGS[g] &= ~F_GEN; const og = units[UNIT[g]]; if (og) og.general = false; }
      generals[t] = nb;
      if (nb >= 0) { FLAGS[nb] |= F_GEN; RANK[nb] = 4; units[UNIT[nb]].general = true; if (g >= 0) ev(t ? 'Outro nobre assume o comando inimigo' : 'O comando passa a um oficial de ' + units[UNIT[nb]].nm + ' ' + units[UNIT[nb]].num); }
    }
    // IA
    for (const u of units) {
      if (u.dead || u.routed || !u.near || phase !== 'run') continue;
      if (!(u.team === 1 || aiBoth)) { // automático para o jogador: reagir quando atacado
        if (!u.order && !u.pursuing && !kits[u.kit].mis && u.fightFrac > .04 && Math.hypot(u.tx - u.ax, u.ty - u.ay) < 2 && !u.pending.length) applyOrder(u, { kind: 'attack', target: u.near.id, hold: true });
        continue;
      }
      aiUnit(u);
    }
    // vitória
    for (let t = 0; t < 2; t++) {
      let able = 0; for (const u of units) if (u.team === t && !u.dead && !u.routed) able += u.able;
      const ratio = able / initT[t]; ARMY[t] = Math.max(0, .4 - ratio) * 1.6 + ARMYEV[t];
      if (!over && phase === 'run' && ratio < .12) { over = true; endBattle(1 - t); }
    }
  }
  function prisoners() {
    const held = [0, 0];
    for (let i = 0; i < N; i++) {
      if (ATK[i]) ATK[i] >>= 1;
      if (!ALIVE[i] || ST[i] !== S_SURR) continue;
      if (F2[i] & G_PRIS) held[1 - TEAM[i]]++;
      if (LINK[i] < 0) { // os seus chegam: libertado
        const fc = fcOf(X[i], Y[i]), own = DENB[TEAM[i] * FS + fc], en = DENB[(1 - TEAM[i]) * FS + fc];
        if (own > 4 && own > en * 2.5 && rnd() < .3) { ST[i] = S_HES; F2[i] &= ~G_PRIS; FEAR[i] = .4; logE(i, 17, -1, 0, 0, 0, 0, 0, 0); }
      }
    }
    // muitos presos na retaguarda e o inimigo ainda com forças inteiras: ordem de matar os prisioneiros (Agincourt, 1415)
    for (let t = 0; t < 2; t++) {
      if (massacre[t] || held[t] < 25 || phase !== 'run' || !(t === 1 || aiBoth)) continue;
      let fresh = 0, mine = 0; for (const u of units) { if (u.dead || u.routed) continue; if (u.team === t) mine += u.able; else if (u.fightFrac < .05) fresh += u.able; }
      if (fresh < mine * .3 || rnd() > .05 * (.5 + teams[t].cultura.brutalidade)) continue;
      massacre[t] = true; let n = 0;
      for (let i = 0; i < N; i++) if (ALIVE[i] && ST[i] === S_SURR && (F2[i] & G_PRIS) && TEAM[i] === 1 - t) { FATE[i] = 5; logE(i, 20, -1, 0, 0, 0, 0, 0, 0); die(i, 0); n++; }
      ev((t ? 'Os ' + teams[1].f.nome.toLowerCase() : 'Seu exército') + (t ? ' mataram ' : ' matou ') + n + ' prisioneiros com medo de um novo ataque');
    }
  }
  function aiUnit(u) {
    const K = kits[u.kit], doc = teams[u.team].doutrina;
    if (time < 4 || u.pending.length || messengers.some(m => m.uid === u.id) || (u.msgLost && time - u.msgLost < 15)) return;
    const cur = u.order && u.order.target;
    if (doc === 'defensiva') {
      // sai da linha contra inimigo caído, exausto ou em pânico logo à frente (os arqueiros em Agincourt); contra cavalaria inteira, fica atrás das estacas
      const nv = u.near; if (!cur && nv && u.nearD < 60 && !nv.routed && !(kits[nv.kit].type === 2 && (K.mis || nv.able > nv.init * .3)) && (K.mis ? (u.ammo < 2 || nv.down > nv.able * .6 || nv.fear > .6 || nv.stam < .3) : (nv.fightFrac > .08 || nv.down > nv.able * .3 || nv.fear > .5 || nv.stam < .4))) { issue(u, { kind: 'attack', target: u.near.id, hold: !K.mis }); return; }
      if (K.mis) return; // atira à vontade de onde está
      if (K.horse) { // reserva: ataca quem está engajado, pelo flanco
        let tg = null, bd = 500; for (const v of units) if (v.team !== u.team && !v.dead && !v.routed && v.fightFrac > .1) { const d = Math.hypot(v.cx - u.cx, v.cy - u.cy); if (d < bd) { bd = d; tg = v; } }
        if (tg && cur !== tg) issue(u, { kind: 'attack', target: tg.id });
        return;
      }
      if (!cur && u.nearD < 40) issue(u, { kind: 'attack', target: u.near.id, hold: true });
      return;
    }
    let tgt = u.near;
    if (K.horse) {
      if (time < 25 || u.withdrawn) return;
      let mt = 0; for (let k = 0; k < u.n; k++) { const m = u.members[k]; if (ALIVE[m] && (FLAGS[m] & F_DISM) === 0 && ST[m] !== S_DOWN) mt++; }
      if (mt < u.init * .35) { u.withdrawn = true; issue(u, { kind: 'move', x: u.ax0, y: u.ay0, fx: 0, fy: u.team ? 1 : -1 }); ev((u.team ? 'A carga dos ' + u.nm.toLowerCase() + ' inimigos' : 'A carga de ' + u.nm + ' ' + u.num) + ' fracassou: voltam para se refazer'); return; }
      let bd = 700; for (const v of units) if (v.team !== u.team && !v.dead && !v.routed && kits[v.kit].mis) { const d = Math.hypot(v.cx - u.cx, v.cy - u.cy); if (d < bd) { bd = d; tgt = v; } }
    }
    if (K.mis) { // tiro em apoio: no que a batalha principal ataca (plano francês de Agincourt: arqueiros e besteiros apoiando os homens de armas)
      const cnt = new Map(); for (const v of units) if (v.team === u.team && !v.dead && !v.routed && !kits[v.kit].mis && !kits[v.kit].horse && v.order && !v.order.target.dead) cnt.set(v.order.target, (cnt.get(v.order.target) || 0) + v.able);
      let bc = 0, sup = null; for (const [t, c] of cnt) if (c > bc && !t.routed) { bc = c; sup = t; }
      if (sup) { if (cur !== sup) issue(u, { kind: 'attack', target: sup.id }); return; }
      if (time < 30) return; // espera a batalha principal avançar
    }
    const score = v => { let sc = Math.hypot(v.cx - u.cx, v.cy - u.cy) - (!K.horse && !K.mis && kits[v.kit].type === 0 && kits[v.kit].torso >= 3 ? 140 : 0) - (!K.horse && v.general ? 60 : 0); return sc; };
    if (!K.horse && !K.mis) { let bs = 1e9; for (const v of units) if (v.team !== u.team && !v.dead && !v.routed) { const sc = score(v); if (sc < bs) { bs = sc; tgt = v; } } }
    if (!cur || cur.dead || cur.routed || (cur !== tgt && score(cur) > score(tgt) + 80)) issue(u, { kind: 'attack', target: tgt.id });
  }
  function endBattle(winner) {
    const pris = [0, 0], wounded = [0, 0];
    for (let i = 0; i < N; i++) if (ALIVE[i]) { if (ST[i] === S_SURR) pris[TEAM[i]]++; else if (WND[i] >= 2) wounded[TEAM[i]]++; }
    // lista nominal: nobres e oficiais de cada lado, com o destino
    const roll = [[], []];
    for (let i = 0; i < N; i++) if (RANK[i] >= 3 || ORIG[i] >= 4) { const t = TEAM[i]; if (roll[t].length < 400) roll[t].push([i, ALIVE[i] ? (ST[i] === S_SURR ? 9 : WND[i] >= 2 ? 8 : 0) : FATE[i], FBY[i]]); }
    let late = [0, 0]; for (let i = 0; i < N; i++) if (ALIVE[i] && (WND[i] >= 3 || BLOOD[i] < .7 || (FLAGS[i] & F_ART))) late[TEAM[i]]++;
    post({ t: 'end', winner, time, lost, pris, wounded, initT, names: teams.map(t => t.f.nome), roll, late });
  }

  // ---------- saída para a página ----------
  function postInit() {
    const stat = new Uint8Array(N * 4); // [time, kit, posto | estandarte<<3 | general<<4, semente]
    for (let i = 0; i < N; i++) { stat[i * 4] = TEAM[i]; stat[i * 4 + 1] = KIT[i]; stat[i * 4 + 2] = RANK[i] | ((FLAGS[i] & F_STD) ? 8 : 0) | ((FLAGS[i] & F_GEN) ? 16 : 0) | (ORIG[i] << 5); stat[i * 4 + 3] = (Math.imul(i + 1, 2654435761) >>> 24) & 255; }
    const tex = new Uint8Array(TW * THh * 4), hr = Math.max(1, hmax - hmin);
    for (let c = 0; c < TW * THh; c++) { tex[c * 4] = (HGT[c] - hmin) / hr * 255; tex[c * 4 + 1] = MUD[c]; tex[c * 4 + 2] = FOR[c]; tex[c * 4 + 3] = WAT[c]; }
    post({ t: 'init', N, W2, H2, TW, TH: THh, TC, FW, FH, FC, hrange: hmax - hmin, tex, weather, deployZones, phase,
      seed: cfg.seed || 1, teams: teams.map(t => ({ nome: t.f.nome, key: t.key, cor: t.f.cor, total: initT[teams.indexOf(t)], doutrina: t.doutrina, doenca: t.saude ? t.saude.doenca : '' })),
      kits: kits.map(k => ({ nome: k.nome, type: k.type, sp: k.sp, arma: k.arma.nome, arma2: k.arma2.nome, tiro: k.mis ? k.mis.nome : '', cabeca: D.elmos[k.head], tronco: D.armaduras[k.torso].nome, membros: D.armaduras[k.limb].nome, escudo: D.escudos[k.shield], cavalo: k.horse, peso: Math.round(k.peso) })),
      units: unitSummaries(), stat, kitVis: kits.map(k => ({ type: k.type, w: k.tpl.arma, w2: k.tpl.arma2 || k.tpl.arma, mis: k.tpl.tiro || '', shield: k.shield, head: k.head, torso: k.torso, limb: k.limb, horse: k.horse, harm: k.harm })) }, [tex.buffer, stat.buffer]);
    frame();
  }
  function unitSummaries() {
    return units.map(u => ({ id: u.id, team: u.team, kit: u.kit, nm: u.nm, num: u.num, tier: u.tier, init: u.init, alive: u.alive, able: u.able, down: u.down, flee: u.flee, surr: u.surr,
      cx: u.cx, cy: u.cy, ax: u.ax, ay: u.ay, tx: u.tx, ty: u.ty, fx: u.fx, fy: u.fy, tfx: u.tfx, tfy: u.tfy, cols: u.cols, fear: u.fear, fightFrac: u.fightFrac, routed: u.routed, dead: u.dead,
      tgt: u.order ? u.order.target.id : u.pursuing ? u.pursuing.id : -1, purs: !!u.pursuing, pursue: u.pursue, pend: u.pending.length + messengers.filter(m => m.uid === u.id).length, cmd: !u.commandless,
      std: !u.stdLost && ALIVE[u.std], sx: X[u.std], sy: Y[u.std], stam: u.stam, ammo: u.ammo, disc: u.disc, general: u.general, lost: u.lost, joined: u.joined, run: u.run }));
  }
  let gallery = null, m_tread = false; const horns = [];
  function galleryStep() {
    for (const g of gallery) {
      const i = g.i; X[i] = g.x; Y[i] = g.y; FAX[i] = g.fx; FAY[i] = g.fy; ST[i] = g.st; ALIVE[i] = 1;
      if (g.press !== undefined) { PRESS[i] = g.press; WPN[i] = c01((g.press - .4) / .5); } if (g.stam !== undefined) { STAM[i] = g.stam; WBR[i] = g.stam < .2 ? c01((.2 - g.stam) / .12) : 0; } WDK[i] = g.duck ? 1 : 0; if (g.duck) DUCK[i] = 1.2; if (g.rear) HREAR[i] = 1.2 * (1 - ((gTime * .8) % 1));
      if (g.wnd !== undefined) WND[i] = g.wnd; if (g.flags !== undefined) FLAGS[i] = g.flags; if (g.blood !== undefined) BLOOD[i] = g.blood; if (g.f2 !== undefined) F2[i] = g.f2;
      if (g.vx || g.vy) { const k = m_tread ? 0 : (gTime * 1) % 6; g.x = g.x0 + g.vx * k; g.y = g.y0 + g.vy * k; X[i] = g.x; Y[i] = g.y; VX[i] = g.vx; VY[i] = g.vy; AVX[i] = g.vx; AVY[i] = g.vy; const as = Math.hypot(g.vx, g.vy), cyc = riding(i) ? 1.4 + .38 * as : (1.25 + .35 * Math.min(4, as)) * (1 - .12 * Math.min(1, KLOAD[KIT[i]])); GPH[i] = (GPH[i] + as / 30 / cyc) % 1; } else { AVX[i] = AVY[i] = 0; }
      if (g.st === S_DOWN && !(g.flags & F_UP)) DNT[i] = time - ((gTime * .5 + g.x * .07) % 1.6); // galeria: a queda se repete
      BST[i] = g.fight ? 0 : -1; SWG[i] = 0; if (g.sw !== undefined) { BST[i] = 0; SWT[i] = g.sw + 1; SWD[i] = .42; SWG[i] = Math.max(.001, .42 * (1 - (g.swp !== undefined ? g.swp : (gTime * .5 + g.sw * .2) % 1))); }
    }
    gTime += 1 / 30;
  }
  let gTime = 0;
  function frame() {
    if (gallery) galleryStep();
    while (horns.length && time - horns[0].t > 3) horns.shift();
    // por soldado: [ângulo, estado | escolhido<<3 | montado<<4 | levantando<<5 | sangrando<<6 | combatendo<<7, fase da ação, ferida | perna<<2 | braço<<3 | flechas<<4 | sangue perdido<<6]
    const pos = pool.pos.pop() || new Float32Array(N * 2), ani = pool.col.pop() || new Uint8Array(N * 16);
    for (let i = 0; i < N; i++) {
      const o = i * 16;
      if (!ALIVE[i]) { pos[i * 2] = 1e7; pos[i * 2 + 1] = 1e7; continue; }
      pos[i * 2] = X[i]; pos[i * 2 + 1] = Y[i];
      const st = ST[i], fl = FLAGS[i], k = KIT[i], b = BLOOD[i];
      let ph = 0;
      if (SWG[i] > 0) ph = 128 + ((1 - SWG[i] / (SWD[i] || .42)) * 127 | 0);
      else if (st === S_DOWN) ph = (fl & F_UP) !== 0 ? Math.max(0, Math.min(127, (1 - STT[i] / 3) * 127)) | 0 : (b > .62 && Math.sin(time * .8 + i * 1.7) > .1 ? 127 : 0);
      else if (KMIS[k] >= 0 && UFIRE[UNIT[i]] >= 0 && AMMO[i] > 0 && BST[i] < 0 && (st === S_FORM || st === S_HES)) ph = 1 + (RL[i] < 2.5 ? (1 - RL[i] / 2.5) * 126 | 0 : 0);
      ani[o] = angB(FAX[i], FAY[i]);
      ani[o + 1] = st | (USEL[UNIT[i]] ? 8 : 0) | (riding(i) ? 16 : 0) | ((fl & F_UP) ? 32 : 0) | (BLEED[i] > .0004 ? 64 : 0) | (BST[i] >= 0 && st < 3 ? 128 : 0);
      ani[o + 2] = ph;
      ani[o + 3] = Math.min(3, WND[i]) | ((fl & F_LEGW) ? 4 : 0) | ((fl & F_ARMW) ? 8 : 0) | (Math.min(3, ARS[i]) << 4) | ((b > .9 ? 0 : b > .75 ? 1 : b > .62 ? 2 : 3) << 6);
      ani[o + 4] = F2[i]; ani[o + 5] = (STN[i] > 0 ? 1 : 0) | (SCR[i] > 0 ? 2 : 0) | (b < .85 ? 4 : 0) | (b < .7 ? 8 : 0); ani[o + 6] = st === S_DOWN ? Math.min(255, (time - DNT[i]) * 100 | 0) : 128 + Math.max(-127, Math.min(127, TRN[i] * 18 | 0)); // caído: centésimos de segundo desde a queda ani[o + 7] = 128 + Math.max(-127, Math.min(127, ACL[i] * 15 | 0));
      const rid = (fl & 0) === 0 && riding(i); let act = 0, ap = 0;
      if (rid && HREAR[i] > 0) { act = 2; ap = (1 - HREAR[i] / 1.2) * 255 | 0; }
      else if (!rid && DUCK[i] > 0 && BST[i] < 0 && (st === S_FORM || st === S_HES || st === S_FRZ)) { act = 1; ap = Math.min(255, DUCK[i] * 160) | 0; }
      if (act !== 2) { act = WDK[i] > .01 ? 1 : 0; ap = Math.min(255, WDK[i] * 255 | 0); }
      if (act !== 2 && SWG[i] > 0 && (SWT[i] & 7)) { act = 2 + (SWT[i] & 7); ap = (1 - SWG[i] / (SWD[i] || .42)) * 255 | 0; } // 3 de cima, 4 lateral esq., 5 lateral dir., 6 estocada, 7 baixo
      ani[o + 8] = act; ani[o + 9] = ap; ani[o + 10] = st === S_DOWN ? 0 : Math.min(255, WPN[i] * 255 | 0); ani[o + 11] = Math.min(255, WBR[i] * 255 | 0);
      { const as = Math.sqrt(AVX[i] * AVX[i] + AVY[i] * AVY[i]); ani[o + 12] = Math.min(255, as * 20 | 0); ani[o + 13] = angB(AVX[i], AVY[i]); ani[o + 14] = (GPH[i] * 256) & 255; ani[o + 15] = 1 + Math.min(250, Math.max(0, ROOM[i]) * 80 | 0); } // 15: 1 + espaço livre à frente ×80 (m)
    }
    // flechas no ar: posição sobre o chão, direção (inclinada para baixo no fim do voo) e altura
    const arr = new Float32Array(acount * 4);
    for (let a = 0; a < acount; a++) { const t = AT[a], o = a * 4; arr[o] = AX0[a] + (AX1[a] - AX0[a]) * t; arr[o + 1] = AY0[a] + (AY1[a] - AY0[a]) * t; arr[o + 2] = Math.atan2(AY1[a] - AY0[a], AX1[a] - AX0[a]); arr[o + 3] = APK[a] * 2.4 * t * (1 - t) + 1.4 * (1 - t); }
    const sa = SAR.slice(sarSent * 3, sarN * 3); sarSent = sarN;
    const cp = CPX.slice(cSent * 2, ccount * 2), cc = CCOL.slice(cSent * 4, ccount * 4), cFrom = cSent; cSent = ccount;
    const blood = BEV.slice(0, bevN * 5); bevN = 0;
    const msg = { t: 'frame', time, phase, pos, ani, arr, sa, blood, cFrom, cp, cc, units: unitSummaries(), msgs: messengers.map(m => [m.x, m.y, m.team, Math.atan2(m.fy, m.fx), m.id, teams[m.team].mkit]), horns: horns.filter(h => time - h.t < 3 && h.team === 0).map(h => [h.x, h.y, h.tx, h.ty, time - h.t, h.uid]), events: events.splice(0), over,
      able: [0, 1].map(t => units.reduce((s, u) => s + (u.team === t && !u.dead && !u.routed ? u.able : 0), 0)), simMs, effSpeed };
    const tr = [pos.buffer, ani.buffer, arr.buffer, sa.buffer, blood.buffer, cp.buffer, cc.buffer];
    if (fearDirty) { msg.fear = FTEX.slice(); tr.push(msg.fear.buffer); fearDirty = false; }
    post(msg, tr);
  }
  function soldierInfo(i) {
    const u = units[UNIT[i]], K = kits[KIT[i]];
    return { i, team: TEAM[i], uid: u.id, nm: u.nm, num: u.num, rank: RANK[i], orig: teams[TEAM[i]].f.origens[ORIG[i]].nome, age: AGE[i], str: STR[i], dex: DEX[i], exp: EXP[i], qw: QW[i], qa: QA[i],
      mor: MOR[i], fear: Math.min(1, FEAR[i]), disc: DISC[i], stam: STAM[i], st: ST[i], fighting: BST[i] >= 0, wnd: WND[i], blood: BLOOD[i], bleeding: BLEED[i] > .0004, art: !!(FLAGS[i] & F_ART),
      legw: !!(FLAGS[i] & F_LEGW), armw: !!(FLAGS[i] & F_ARMW), std: !!(FLAGS[i] & F_STD), gen: !!(FLAGS[i] & F_GEN), ammo: AMMO[i], ammoMax: K.mis ? K.mis.municao : 0, proj: K.mis ? K.mis.proj : '', arma: K.arma.nome, tiro: K.mis ? K.mis.nome : '', lanceBroken: !!(F3[i] & H_LANCE), swt: SWT[i],
      mao: (F2[i] & G_DIS) ? 'punhal' : KLANCE[KIT[i]] && ((FLAGS[i] & F_DISM) || (F3[i] & H_LANCE)) ? K.arma2.nome : K.arma.nome, agr: AGR[i], x: X[i], y: Y[i],
      alive: !!ALIVE[i], f2: F2[i], f3: F3[i], stun: STN[i] > 0, scream: SCR[i] > 0, link: LINK[i], fate: FATE[i], by: FBY[i], dtime: DTM[i], ars: ARS[i], kit: KIT[i], origIdx: ORIG[i],
      cap: u.off.length ? u.off[0] : -1, horse: KHORSE[KIT[i]] === 1, dism: !!(FLAGS[i] & F_DISM), log: logOf(i) };
  }
  function logOf(i) {
    const n = Math.min(LGN[i], NLOG), out = [];
    for (let q = LGN[i] - n; q < LGN[i]; q++) { const k = i * NLOG + (q % NLOG); out.push([LGT[k], LGC[k], LGA[k]]); }
    return out;
  }
  function unitInfo(id) {
    const u = units[id]; if (!u) return null;
    const cnt = [0, 0, 0, 0, 0, 0, 0, 0], wn = [0, 0, 0, 0], ex = [0, 0, 0, 0, 0, 0]; let n = 0, fight = 0; const sum = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let k = 0; k < u.n; k++) { const s = u.members[k]; if (!ALIVE[s] || UNIT[s] !== u.id) continue; n++; cnt[ST[s]]++; wn[WND[s]]++;
      sum[0] += STR[s]; sum[1] += DEX[s]; sum[2] += EXP[s]; sum[3] += QW[s]; sum[4] += QA[s]; sum[5] += MOR[s]; sum[6] += Math.min(1, FEAR[s]); sum[7] += STAM[s]; sum[8] += AGE[s];
      if (BST[s] >= 0 && (ST[s] === S_FORM || ST[s] === S_HES || ST[s] === S_BRK)) fight++; if (STN[s] > 0) ex[0]++; if (F2[s] & G_UNC) ex[1]++; if (F2[s] & G_CARRY) ex[2]++; if (F2[s] & G_ESC) ex[3]++; if (F3[s] & H_SICK) ex[4]++; if (F3[s] & H_FORCED) ex[5]++; }
    const avg = sum.map(v => n ? v / n : 0);
    const eta = Math.max(0, ...u.pending.map(p => p.at - time), ...messengers.filter(m => m.uid === u.id).map(m => Math.hypot(u.cx - m.x, u.cy - m.y) / MSGV));
    return { id, n, cnt, wn, fight, avg, lost: u.lost, init: u.init, disc: u.disc, tier: u.tier, nm: u.nm, num: u.num, team: u.team, kit: u.kit, joined: u.joined,
      cmd: !u.commandless, std: !u.stdLost, pend: u.pending.length + messengers.filter(m => m.uid === u.id).length, eta, pursue: u.pursue, general: u.general, ammo: u.ammo, ex };
  }
  function pickSoldier(wx, wy, r) {
    const rc = Math.ceil(r / CELL), gx = ((wx + W2) / CELL) | 0, gy = ((wy + H2) / CELL) | 0; let best = -1, bd = r * r;
    for (let cy = gy - rc; cy <= gy + rc; cy++) { if (cy < 0 || cy >= GH) continue; for (let cx = gx - rc; cx <= gx + rc; cx++) { if (cx < 0 || cx >= GW) continue;
      const c = cy * GW + cx, st = cellStart[c], en = st + cellCount[c]; for (let k = st; k < en; k++) { const j = sorted[k]; if (!ALIVE[j]) continue; const dx = X[j] - wx, dy = Y[j] - wy, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; best = j; } } } }
    if (best < 0) { let cd = r * r; for (let k = 0; k < ccount; k++) { const s2 = CIDX[k]; if (s2 < 0) continue; const dx = CPX[k * 2] - wx, dy = CPX[k * 2 + 1] - wy, d2 = dx * dx + dy * dy; if (d2 < cd) { cd = d2; best = s2; } } }
    return best;
  }

  // ---------- relógio ----------
  let lastT = 0, acc = 0, simMs = 0, effSpeed = 1, timer = null, effAcc = 0, effT = 0;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  function loop() {
    const t = now(), dt = Math.min(.25, (t - lastT) / 1000); lastT = t;
    if (phase === 'run' && !paused) {
      acc += dt * speed; let n = 0; const t0 = now(), budget = 28;
      while (acc >= DT && now() - t0 < budget) { step(); acc -= DT; n++; }
      if (acc > DT * 4) acc = DT * 4;
      if (n) simMs = simMs * .85 + (now() - t0) / n * .15;
      effAcc += n * DT; effT += dt; if (effT > 1) { effSpeed = effAcc / effT; effAcc = 0; effT = 0; }
    }
    if (N) frame();
    timer = setTimeout(loop, 33);
  }

  function beginBattle() {
    if (phase !== 'deploy') return;
    phase = 'run'; paused = false; for (const u of units) { u.reT = 0; }
    plantStakes();
  }
  // Estacas dos arqueiros (Agincourt): uma por homem, numa faixa de 1,5 a 5 m à frente da linha
  function plantStakes() {
    STK = new Uint8Array(TW * THh); STKT = new Uint8Array(TW * THh); const pts = [];
    for (const u of units) {
      const K = kits[u.kit]; if (!K.tpl.estacas || u.dead) continue;
      const cols = Math.min(u.cols, u.n), w = cols * K.sp, dp = Math.ceil(u.n / cols) * K.sp;
      const put = (lat, dep, dx, dy) => { const x = u.ax - u.fy * lat + u.fx * dep, y = u.ay + u.fx * lat + u.fy * dep, c = tcOf(x, y), j = (rnd() - .5) * .5, ca = Math.cos(j), sa = Math.sin(j); pts.push(x, y, dx * ca - dy * sa, dx * sa + dy * ca); if (STK[c] < 250) STK[c]++; STKT[c] = u.team + 1; };
      for (let s = 0; s < u.n; s++) put((rnd() - .5) * (w + 2), 1.5 + rnd() * 3.5, u.fx, u.fy);
      // ponta da linha sem vizinho: as estacas dobram pelo flanco
      for (const side of [-1, 1]) {
        const ox = u.ax - u.fy * side * (w / 2 + 20), oy = u.ay + u.fx * side * (w / 2 + 20);
        if (units.some(v => v !== u && v.team === u.team && !v.dead && Math.hypot(v.ax - ox, v.ay - oy) < kits[v.kit].sp * v.cols / 2 + 15)) continue;
        const m = Math.round(u.n * (dp + 5) / (w + 2)) + 20;
        for (let s = 0; s < m; s++) put(side * (w / 2 + 1.5 + rnd() * 3.5), 5 - rnd() * (dp + 5), -u.fy * side, u.fx * side);
      }
    }
    if (!pts.length) { STK = null; return; }
    stakeP = new Float32Array(pts); post({ t: 'stakes', p: stakeP.slice() });
  }
  function handle(m) {
    switch (m.t) {
      case 'new': newBattle(m.cfg); if (!timer) { lastT = now(); loop(); } break;
      case 'start': beginBattle(); break;
      case 'pause': paused = m.v; break;
      case 'gallery': {
        paused = true; gallery = []; m_tread = !!m.tread; const pick = (team, kitType, n) => { const r = []; for (let i = 0; i < N && r.length < n; i++) if (ALIVE[i] && TEAM[i] === team && KTYPE[KIT[i]] === kitType && !(F_GEN & FLAGS[i])) r.push(i); return r; };
        const foot = pick(m.team || 0, 0, 40).filter(i => KMIS[KIT[i]] < 0), arch = pick(0, 1, 6), cav = pick(1, 2, 4), x0 = m.x, y0 = m.y, R = 2.2;
        const F = FLAGS, base = { fx: 0, fy: -1, st: S_FORM, press: 0, stam: .9, wnd: 0, blood: 1, f2: 0 };
        const add = (i, o) => { const g = Object.assign({ i }, base, o); g.x0 = g.x; g.y0 = g.y; g.flags = (o.flags !== undefined ? o.flags : F[i] & ~(F_LEGW | F_ARMW | F_UP)); gallery.push(g); };
        let q = 0;
        [{}, { press: 1.1 }, { duck: true }, { stam: .04 }, { flags: F_ARMW }, { wnd: 2, flags: F_LEGW, st: S_HES }, { st: S_HES }].forEach((o, c) => add(foot[q++], Object.assign({ x: x0 + c * R, y: y0 }, o)));
        [{ vx: 0, vy: -1.3 }, { vx: 0, vy: -4.2 }, { vx: 0, vy: 1.0 }, { vx: 1.1, vy: 0 }].forEach((o, c) => add(foot[q++], Object.assign({ x: x0 + c * R * 1.4, y: y0 + 4 }, o)));
        [{ vx: 0, vy: -5.5 }, { vx: 0, vy: -1.4 }].forEach((o, c) => add(arch[c], Object.assign({ x: x0 + (4 + c) * R * 1.4, y: y0 + 4 }, o)));
        [{ st: S_DOWN, fx: 0, fy: -1, blood: .5 }, { st: S_DOWN, fx: 0, fy: 1, blood: .5 }, { st: S_DOWN, fx: 1, fy: 0, blood: .5 }, { st: S_DOWN, fx: 0, fy: -1, blood: .9 }, { st: S_DOWN, fx: -.7, fy: -.7, blood: .9, flags: F_UP }].forEach((o, c) => add(foot[q++], Object.assign({ x: x0 + c * R * 1.2, y: y0 + 8.5 }, o)));
        [{ fy: 1 }, { fy: 1, rear: true }, { fy: 1, vx: 0, vy: 9 }].forEach((o, c) => add(cav[c], Object.assign({ x: x0 + c * 4, y: y0 + 13, f2: 0 }, o)));
        for (let c = 0; c < 10; c++) add(foot[q++], { x: x0 + (c % 5) * R * 1.3, y: y0 + 17 + (c >= 5 ? 3 : 0), sw: c % 5, swp: c >= 5 ? .5 : .25 }); // golpes: preparação e golpe
        for (const g of gallery) if (g.flags & F_UP) STT[g.i] = 1.5;
        break;
      }
      case 'speed': speed = m.v; break;
      case 'select': USEL.fill(0); for (const id of m.ids) USEL[id] = 1; break;
      case 'orders': for (const o of m.list) { const u = units[o.id]; if (u && u.team === 0 || (aiBoth && u)) issue(u, o); } break;
      case 'find': { let r = null; for (let i = 0; i < N && !r; i++) if (ALIVE[i] && ST[i] === m.st && (m.w === undefined || WND[i] >= m.w) && (m.team === undefined || TEAM[i] === m.team) && (!m.fight || BST[i] >= 0) && (!m.legw || (FLAGS[i] & F_LEGW)) && (!m.f2 || (F2[i] & m.f2)) && (!m.stun || STN[i] > 0)) r = { x: X[i], y: Y[i] }; post(Object.assign({ t: 'found', req: m.req }, r || {})); break; }
      case 'recycle': if (m.pos && m.pos.length === N * 2) pool.pos.push(m.pos); if (m.col && m.col.length === N * 16) pool.col.push(m.col); break;
      case 'fear': wantFear = m.v; break;
      case 'who': post({ t: 'who', info: m.i >= 0 && m.i < N ? soldierInfo(m.i) : null }); break;
      case 'pick': { const s = pickSoldier(m.x, m.y, m.r); post({ t: 'pick', req: m.req, kind: m.kind, s: s >= 0 ? soldierInfo(s) : null }); break; }
      case 'unitInfo': post({ t: 'unitInfo', info: unitInfo(m.id) }); break;
      case 'ai': aiBoth = m.v; break;
      case 'snap': { const o = []; for (let i = 0; i < N; i++) if (ALIVE[i] && Math.abs(X[i] - m.x) < m.r && Math.abs(Y[i] - m.y) < m.r) o.push([+X[i].toFixed(4), +Y[i].toFixed(4), TEAM[i], ST[i], +PRESS[i].toFixed(2), KTYPE[KIT[i]], BST[i] >= 0 ? 1 : 0, UNIT[i], +VX[i].toFixed(2), +VY[i].toFixed(2), +STAM[i].toFixed(2)]); const cs = []; for (let k = 0; k < ccount; k++) if (Math.abs(CPX[k * 2] - m.x) < m.r && Math.abs(CPX[k * 2 + 1] - m.y) < m.r) cs.push([+CPX[k * 2].toFixed(2), +CPX[k * 2 + 1].toFixed(2), CCOL[k * 4] & 5]); post({ t: 'snap', o, cs, units: units.map(u => [u.id, u.team, u.nm, +u.cx.toFixed(1), +u.cy.toFixed(1), +u.ax.toFixed(1), +u.ay.toFixed(1), u.order ? u.order.target.id : -1, u.able, +u.err.toFixed(1), +u.fear.toFixed(2), +u.fightFrac.toFixed(2), +u.stam.toFixed(2), +UPACE[u.id].toFixed(2), +Math.hypot(u.ax - u.cx, u.ay - u.cy).toFixed(1)]) }); break; }
      case 'test': { // usado só nos testes automáticos
        aiBoth = !!m.aiBoth; testing = true; if (phase === 'deploy') beginBattle();
        if (m.stam) for (let i = 0; i < N; i++) STAM[i] = Math.min(STAM[i], m.stam[TEAM[i]]);
        const log = [], t0 = now(); let steps = 0;
        while (steps < m.steps && !over) { step(); steps++; if (steps % (15 * 20) === 0) { const c = [[0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]]; const sm = [0, 0, 0, 0], fi = [0, 0], xs = [0, 0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < N; i++) if (ALIVE[i]) { c[TEAM[i]][ST[i]]++; sm[TEAM[i] * 2] += STAM[i]; sm[TEAM[i] * 2 + 1]++; if (BST[i] >= 0) fi[TEAM[i]]++; if (STN[i] > 0) xs[0]++; if (F2[i] & G_UNC) xs[1]++; if (F2[i] & G_CARRY) xs[2]++; if (F2[i] & G_ESC) xs[3]++; if (F2[i] & G_PRIS) xs[4]++; if (F2[i] & G_HELM) xs[5]++; if (F2[i] & G_DIS) xs[6]++; if (SCR[i] > 0) xs[7]++; } let dm = 0; for (let f = 0; f < FS; f++) { const v = DENB[f] + DENB[FS + f]; if (v > dm) dm = v; } let dz = 0, p3 = 0, fl = 0; for (let c = 0; c < cellCount.length; c++) { const n = STANDC[c]; if (n > dz) dz = n; if (n / 6.25 > 2.5) p3 += n; } const pp = [0, 0, 0, 0]; let pm = 0; for (let i = 0; i < N; i++) if (ALIVE[i]) { if (ST[i] === S_DOWN) { fl++; if (DLD[i] > 0) pp[3]++; } else { if (PRESS[i] > .4) pp[0]++; if (PRESS[i] > .8) pp[1]++; if (PRESS[i] > 1.2) pp[2]++; if (PRESS[i] > pm) pm = PRESS[i]; } } const fates = [0,0,0,0,0,0,0,0,0]; for (let i = 0; i < N; i++) if (!ALIVE[i]) fates[FATE[i]]++; log.push({ t: Math.round(time), B: c[0], R: c[1], ar: acount, dm: Math.round(dm), dz: +(dz / 6.25).toFixed(2), p3, fates, fl, pp, pm: +pm.toFixed(2), st: [+(sm[0] / sm[1]).toFixed(2), +(sm[2] / sm[3]).toFixed(2)], fi, xs, msg: messengers.length }); } }
        const pris = [0, 0]; for (let i = 0; i < N; i++) if (ALIVE[i] && ST[i] === S_SURR) pris[TEAM[i]]++;
        // causa: arma do pior ferimento de cada morto, por lado e tipo de tropa
        const cause = {}; for (let i = 0; i < N; i++) { if (ALIVE[i] || FATE[i] === 3 || KIT[i] >= teams[0].mkit) continue; let bw = -1, bl = -1, ba = -1, bt2 = 0; const n = Math.min(NLOG, LGN[i]); for (let q = 0; q < n; q++) { const c = LGC[i * NLOG + q], ty = c & 63, lv = (c >> 15) & 3, w = (c >> 11) & 15; if ((ty === 1 || ty === 11 || ty === 21) && (ty !== 1 ? 9 : lv) >= bl) { bl = ty !== 1 ? 9 : lv; bw = w; ba = LGA[i * NLOG + q]; bt2 = LGT[i * NLOG + q]; } } if (bw === 1 && ba >= 0) { const kk = 'ATT' + TEAM[i] + ':k' + KIT[ba] + ':' + ((FLAGS[ba] & F_DISM) ? 'd' : 'm') + ':t' + (Math.round(bt2 / 60)); cause[kk] = (cause[kk] || 0) + 1; } const key = TEAM[i] + ':' + KTYPE[KIT[i]] + ':f' + FATE[i] + ':w' + bw; cause[key] = (cause[key] || 0) + 1; }
        post({ t: 'test', cause, live: messengers.map(m => [Math.round(time - m.t0), Math.round(m.d0), Math.round(m.x), Math.round(m.y), m.uid, Math.round(m.best || 0)]), ms: (now() - t0) / steps, steps, time, over, lost, pris, initT, log, weather: weather.nome, dbg: DBG, evlog, units: units.map(u => ({ team: u.team, nm: u.nm, init: u.init, able: u.able, lost: u.lost, routed: u.routed })) });
        break;
      }
    }
  }
  return { handle };
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  importScripts('eras.js');
  const sim = createSim((m, tr) => postMessage(m, tr || []));
  onmessage = e => sim.handle(e.data);
}
