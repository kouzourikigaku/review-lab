// B シリーズを通して使う架空の案件: 道路の下を横断する 1 連の鉄筋コンクリートのボックスカルバート。
// 寸法・荷重・材料は説明のための例。骨組解析(部材の中心線、奥行き 1 m あたり、底版の反力は等分布)を、ここで解く。

export const BOX = {
  name: '○○線 横断ボックスカルバート(架空の案件)',
  bIn: 3.0, // 内空の幅(m)
  hIn: 2.5, // 内空の高さ(m)
  tTop: 0.35, // 頂版の厚さ(m)
  tWall: 0.35, // 側壁の厚さ(m)
  tBot: 0.4, // 底版の厚さ(m)
  cover: 2.0, // 土被り(m)
  gSoil: 18, // 土の単位体積重量(地下水位より上、湿潤、kN/m³)
  gSat: 19, // 土の単位体積重量(地下水位より下、飽和、kN/m³)
  gW: 9.8, // 水の単位体積重量(kN/m³)
  gwl: 1.5, // 地下水位(地表からの深さ、m。調査の柱状図)
  gConc: 24.5, // 鉄筋コンクリートの単位体積重量(kN/m³)
  live: 10, // 活荷重(地表の等分布に置き換えた値、kN/m²)
  K0: 0.5, // 静止土圧係数
  Ec: 2.5e7, // コンクリートのヤング係数(kN/m²)
  fck: 24, // 設計基準強度(N/mm²)
} as const;

/** 部材の中心線で表した骨組の寸法(m) */
export const SPAN = BOX.bIn + BOX.tWall; // 3.35
export const HGT = BOX.hIn + BOX.tTop / 2 + BOX.tBot / 2; // 2.875
/** 地表から底版の下面までの深さ(m) */
const SEC_YB_DEPTH = BOX.cover + BOX.tTop + BOX.hIn + BOX.tBot; // 5.25

/**
 * 計算書に仕込む誤り(thick: 底版の厚さの入力、live: 頂版の活荷重の入れ忘れ、side: 右の側壁の土圧の向きが逆、
 * dry: 地下水を考えていない = 調査の地下水位を設計条件に入れず、土を全部 18 kN/m³ で数え、水圧も入れていない)
 */
export type BoxErr = 'thick' | 'live' | 'side' | 'dry';
export type BoxOpt = { thick?: boolean; live?: boolean; side?: boolean; dry?: boolean; /** 地下水位(地表からの深さ m)。省くと調査の値 */ gwl?: number };
/** 受け取った計算書の誤り(全部入り) */
export const RECEIVED: BoxOpt = { thick: true, live: true, side: true, dry: true };

/**
 * 深さ z(地表から、m)の所の、土の縦の有効応力・横の土圧・水圧(kN/m²)。
 * 横の土圧 = K0 ×(上載荷重 + 土の柱の有効な重さ)、水圧 = γw ×(地下水位からの深さ)。水圧は向きによらず同じなので K0 を掛けない。
 */
export function sidePressure(z: number, dry = false, gwl: number = BOX.gwl) {
  const h1 = dry ? z : Math.min(z, gwl); // 地下水位より上の土の厚さ
  const h2 = dry ? 0 : Math.max(0, z - gwl); // 地下水位より下の土の厚さ
  const gE = BOX.gSat - BOX.gW; // 水の中の土の有効な重さ(水中の単位体積重量)
  const sv = BOX.live + BOX.gSoil * h1 + gE * h2;
  const pe = BOX.K0 * sv;
  const u = BOX.gW * h2;
  return { z, h1, h2, gE, sv, pe, u, p: pe + u };
}
/** 頂版の上の土の重さ(全応力、kN/m²) */
export function soilOnTop(dry = false, gwl: number = BOX.gwl) {
  if (dry) return { h1: BOX.cover, h2: 0, w: BOX.gSoil * BOX.cover };
  const h1 = Math.min(BOX.cover, gwl);
  const h2 = BOX.cover - h1;
  return { h1, h2, w: BOX.gSoil * h1 + BOX.gSat * h2 };
}

export function boxLoads(o: BoxOpt = {}) {
  const tBot = o.thick ? 0.35 : BOX.tBot; // 誤り: 底版の厚さを側壁と同じにした
  const gwl = o.gwl ?? BOX.gwl;
  const soil = soilOnTop(o.dry, gwl).w;
  const selfTop = BOX.gConc * BOX.tTop;
  const top = soil + (o.live ? 0 : BOX.live) + selfTop; // 誤り: 頂版の活荷重の入れ忘れ
  const selfWall = BOX.gConc * BOX.tWall; // 側壁の自重(kN/m、高さ方向)
  const selfBot = BOX.gConc * tBot;
  // 地盤の反力は、正しい荷重の合計から求めた値(誤りがあっても、反力は別の表で正しく出していた、という設定)
  const topOk = soil + BOX.live + selfTop;
  const total = topOk * SPAN + 2 * selfWall * HGT + BOX.gConc * tBot * SPAN;
  const react = total / SPAN;
  const zTop = BOX.cover + BOX.tTop / 2;
  const zBot = zTop + HGT;
  const sTop = sidePressure(zTop, o.dry, gwl);
  const sBot = sidePressure(zBot, o.dry, gwl);
  const pTop = sTop.p;
  const pBot = sBot.p;
  // 底版の下の水圧(浮力の元)。地盤の反力の合計(react × SPAN)には、この水圧も含まれる
  const uBot = o.dry ? 0 : BOX.gW * Math.max(0, SEC_YB_DEPTH - gwl);
  return { tBot, soil, selfTop, top, topOk, selfWall, selfBot, total, react, bot: react - selfBot, zTop, zBot, sTop, sBot, pTop, pBot, uBot, pRight: o.side ? -1 : 1 };
}

// ---------- 2 次元の骨組の剛性法(節点 3 自由度) ----------
type Mem = { i: number; j: number; t: number; qa: number; qb: number; qx: number };

function solve(A: number[][], b: number[]) {
  const n = b.length;
  const M = A.map((r, k) => [...r, b[k]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((r, k) => r[n] / r[k]);
}

export type MemberResult = {
  name: string;
  len: number;
  t: number;
  /** 位置 x(m、部材の始点から)と、曲げ(内側引張を正、kN·m)・せん断(kN)・軸力(圧縮を正、kN) */
  at: (x: number) => { M: number; V: number; N: number };
  qa: number;
  qb: number;
};

/**
 * 骨組を解く。節点 0 = 左下、1 = 右下、2 = 右上、3 = 左上。部材は反時計回り(底版・右の側壁・頂版・左の側壁)で、
 * 部材の局所の y は内側を向く。仮の支点(節点 0 の水平・鉛直、節点 1 の鉛直)の反力は、荷重が釣り合えば 0 になる。
 */
export type FrameSpec = { L: number; H: number; tTop: number; tWall: number; tBot: number; top: number; bot: number; pTop: number; pBot: number; pRight: number; selfWall: number };
export function boxFrame(o: BoxOpt = {}) {
  const ld = boxLoads(o);
  return { ld, ...frame({ L: SPAN, H: HGT, tTop: BOX.tTop, tWall: BOX.tWall, tBot: ld.tBot, top: ld.top, bot: ld.bot, pTop: ld.pTop, pBot: ld.pBot, pRight: ld.pRight, selfWall: ld.selfWall }) };
}
export function frame(sp: FrameSpec) {
  const X = [0, sp.L, sp.L, 0];
  const Y = [0, 0, sp.H, sp.H];
  const mems: (Mem & { name: string })[] = [
    { name: '底版', i: 0, j: 1, t: sp.tBot, qa: sp.bot, qb: sp.bot, qx: 0 },
    { name: '右の側壁', i: 1, j: 2, t: sp.tWall, qa: sp.pBot * sp.pRight, qb: sp.pTop * sp.pRight, qx: -sp.selfWall },
    { name: '頂版', i: 2, j: 3, t: sp.tTop, qa: sp.top, qb: sp.top, qx: 0 },
    { name: '左の側壁', i: 3, j: 0, t: sp.tWall, qa: sp.pTop, qb: sp.pBot, qx: sp.selfWall },
  ];
  const K = Array.from({ length: 12 }, () => new Array(12).fill(0));
  const F = new Array(12).fill(0);
  const geo = mems.map((m) => {
    const dx = X[m.j] - X[m.i];
    const dy = Y[m.j] - Y[m.i];
    const L = Math.hypot(dx, dy);
    const c = dx / L;
    const s = dy / L;
    const EA = BOX.Ec * m.t;
    const EI = (BOX.Ec * m.t ** 3) / 12;
    const k = [
      [EA / L, 0, 0, -EA / L, 0, 0],
      [0, (12 * EI) / L ** 3, (6 * EI) / L ** 2, 0, (-12 * EI) / L ** 3, (6 * EI) / L ** 2],
      [0, (6 * EI) / L ** 2, (4 * EI) / L, 0, (-6 * EI) / L ** 2, (2 * EI) / L],
      [-EA / L, 0, 0, EA / L, 0, 0],
      [0, (-12 * EI) / L ** 3, (-6 * EI) / L ** 2, 0, (12 * EI) / L ** 3, (-6 * EI) / L ** 2],
      [0, (6 * EI) / L ** 2, (2 * EI) / L, 0, (-6 * EI) / L ** 2, (4 * EI) / L],
    ];
    const T = [
      [c, s, 0, 0, 0, 0],
      [-s, c, 0, 0, 0, 0],
      [0, 0, 1, 0, 0, 0],
      [0, 0, 0, c, s, 0],
      [0, 0, 0, -s, c, 0],
      [0, 0, 0, 0, 0, 1],
    ];
    const dq = m.qb - m.qa;
    // 台形の分布荷重(局所の +y)と、一様な軸方向の荷重の、等価な節点の力(局所)
    const fe = [(m.qx * L) / 2, (m.qa * L) / 2 + (dq * 3 * L) / 20, (m.qa * L * L) / 12 + (dq * L * L) / 30, (m.qx * L) / 2, (m.qa * L) / 2 + (dq * 7 * L) / 20, (-m.qa * L * L) / 12 - (dq * L * L) / 20];
    const kg = T[0].map((_, a) => T[0].map((_, b) => k.reduce((acc, kr, p) => acc + T[p][a] * kr.reduce((s2, kv, q) => s2 + kv * T[q][b], 0), 0)));
    const fg = T[0].map((_, a) => fe.reduce((acc, f, p) => acc + T[p][a] * f, 0));
    const dof = [3 * m.i, 3 * m.i + 1, 3 * m.i + 2, 3 * m.j, 3 * m.j + 1, 3 * m.j + 2];
    dof.forEach((r, a) => {
      F[r] += fg[a];
      dof.forEach((cc, b) => (K[r][cc] += kg[a][b]));
    });
    return { L, k, T, fe, dof };
  });
  const fixed = [0, 1, 4];
  const free = Array.from({ length: 12 }, (_, i) => i).filter((i) => !fixed.includes(i));
  const uf = solve(
    free.map((r) => free.map((c) => K[r][c])),
    free.map((r) => F[r]),
  );
  const u = new Array(12).fill(0);
  free.forEach((r, k) => (u[r] = uf[k]));
  const R = fixed.map((r) => K[r].reduce((a, kv, c) => a + kv * u[c], 0) - F[r]);
  const members: MemberResult[] = mems.map((m, n) => {
    const g = geo[n];
    const ug = g.dof.map((d) => u[d]);
    const ul = g.T.map((row) => row.reduce((a, tv, q) => a + tv * ug[q], 0));
    const fl = g.k.map((row, a) => row.reduce((s2, kv, q) => s2 + kv * ul[q], 0) - g.fe[a]);
    const [Ni, Vi, Mi] = fl;
    const L = g.L;
    const at = (x: number) => {
      // ∫0^x q dξ と ∫0^x (x − ξ) q dξ(台形なので閉じた形)
      const Q = m.qa * x + ((m.qb - m.qa) * x * x) / (2 * L);
      const Qm = (m.qa * x * x) / 2 + ((m.qb - m.qa) * x ** 3) / (6 * L);
      const Msag = -Mi + Vi * x + Qm; // 局所の −y の側(外側)引張を正
      return { M: -Msag, V: Vi + Q, N: Ni + m.qx * x };
    };
    return { name: m.name, len: L, t: m.t, at, qa: m.qa, qb: m.qb };
  });
  return { members, R: { H0: R[0], V0: R[1], V1: R[2] }, u, X, Y };
}

/** 部材の中の曲げの最大(内側引張)と、端の曲げ(外側引張は負) */
export function memberPeaks(m: MemberResult, n = 200) {
  let max = -Infinity;
  let xMax = 0;
  for (let k = 0; k <= n; k++) {
    const x = (m.len * k) / n;
    const M = m.at(x).M;
    if (M > max) {
      max = M;
      xMax = x;
    }
  }
  return { Mi: m.at(0).M, Mj: m.at(m.len).M, max, xMax };
}

// ---------- 3D・図面のための、現場と配筋の値(説明のための例) ----------
export type BarFace = 'topIn' | 'topOut' | 'botIn' | 'botOut' | 'leftIn' | 'leftOut' | 'rightIn' | 'rightOut';
export const SITE = {
  haunch: 0.15, // 内側の隅のハンチ(m)。骨組の計算では無視している
  length: 12, // 模型に描くボックスの長さ(m、道路を横断する方向)
  gwlDepth: BOX.gwl, // 地下水位(地表からの深さ、m)
  coverOut: 0.07, // 土に接する面のかぶり(m)
  coverIn: 0.05, // 内空の側の面のかぶり(m)
  bars: {
    topIn: { d: 19, s: 125 },
    topOut: { d: 16, s: 125 },
    botIn: { d: 19, s: 125 },
    botOut: { d: 19, s: 125 },
    leftIn: { d: 16, s: 250 },
    leftOut: { d: 19, s: 125 },
    rightIn: { d: 16, s: 250 },
    rightOut: { d: 19, s: 125 },
  } as Record<BarFace, { d: number; s: number }>,
  dist: { d: 13, s: 250 }, // 配力筋
  pipe: { dia: 0.5, y: 0.85, z: -7.5 }, // 右の側壁を貫く管(中心の高さは骨組の座標、z は模型の奥行き)。側壁の箱抜きは 0.8 × 0.8 m
  road: { z0: -10, z1: -2 }, // 車道の範囲(z)。外は歩道
} as const;
/** 断面の外形と内空の座標(骨組の座標: 左下の節点が原点、m) */
export const SEC = {
  xL: -BOX.tWall / 2,
  xR: SPAN + BOX.tWall / 2,
  yB: -BOX.tBot / 2,
  yT: HGT + BOX.tTop / 2,
  xiL: BOX.tWall / 2,
  xiR: SPAN - BOX.tWall / 2,
  yiB: BOX.tBot / 2,
  yiT: HGT - BOX.tTop / 2,
  gl: HGT + BOX.tTop / 2 + BOX.cover, // 地表の高さ
  cx: SPAN / 2,
} as const;
/** 主鉄筋の位置(断面の中の線分)。外側はかぶり、内側は内空の面からかぶりの位置 */
export function barLines() {
  const { xL, xR, yB, yT, xiL, xiR, yiB, yiT } = SEC;
  const o = (f: BarFace) => SITE.coverOut + SITE.bars[f].d / 2000;
  const i = (f: BarFace) => SITE.coverIn + SITE.bars[f].d / 2000;
  const ox0 = xL + o('leftOut');
  const ox1 = xR - o('rightOut');
  const oy0 = yB + o('botOut');
  const oy1 = yT - o('topOut');
  const L: Record<BarFace, [number, number, number, number]> = {
    topOut: [ox0, oy1, ox1, oy1],
    botOut: [ox0, oy0, ox1, oy0],
    leftOut: [ox0, oy0, ox0, oy1],
    rightOut: [ox1, oy0, ox1, oy1],
    topIn: [ox0 + 0.05, yiT + i('topIn'), ox1 - 0.05, yiT + i('topIn')],
    botIn: [ox0 + 0.05, yiB - i('botIn'), ox1 - 0.05, yiB - i('botIn')],
    leftIn: [xiL - i('leftIn'), oy0 + 0.05, xiL - i('leftIn'), oy1 - 0.05],
    rightIn: [xiR + i('rightIn'), oy0 + 0.05, xiR + i('rightIn'), oy1 - 0.05],
  };
  return L;
}

/**
 * 変形の形(部材ごとに、部材の中心線の点の変位、m)。節点の変位を直線でつなぎ、部材の中のたわみ w を
 * w'' = −M/EI(内側引張が正の曲げで、部材は内側へたわむ)、w(0) = w(L) = 0 を数値で積分して足す。
 */
export function deformShape(r: ReturnType<typeof frame>, n = 40) {
  const ends: [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
  ];
  return r.members.map((m, k) => {
    const [i, j] = ends[k];
    const c = (r.X[j] - r.X[i]) / m.len;
    const s = (r.Y[j] - r.Y[i]) / m.len;
    const EI = (BOX.Ec * m.t ** 3) / 12;
    const h = m.len / n;
    // 曲率を 2 回積分(台形則)して、両端が 0 になるよう直線を引く
    const kap = Array.from({ length: n + 1 }, (_, q) => -m.at(q * h).M / EI);
    const slope = [0];
    for (let q = 1; q <= n; q++) slope.push(slope[q - 1] + ((kap[q - 1] + kap[q]) / 2) * h);
    const w0 = [0];
    for (let q = 1; q <= n; q++) w0.push(w0[q - 1] + ((slope[q - 1] + slope[q]) / 2) * h);
    const corr = w0[n] / m.len;
    return Array.from({ length: n + 1 }, (_, q) => {
      const t = q / n;
      const x = q * h;
      const ux = r.u[3 * i] * (1 - t) + r.u[3 * j] * t;
      const uy = r.u[3 * i + 1] * (1 - t) + r.u[3 * j + 1] * t;
      const w = w0[q] - corr * x; // 局所の y(内側)へのたわみ
      return { x0: r.X[i] + c * x, y0: r.Y[i] + s * x, dx: ux - s * w, dy: uy + c * w, w };
    });
  });
}
