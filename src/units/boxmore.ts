// 通しの案件(ボックスカルバート)の、B シリーズの各単元で使う計算。
// 地盤のばねで支える骨組、断面の照査(許容応力度法の形)、浮き上がり、仮設の切梁の座屈、応答変位法の地盤の変位、
// 開口の周りの FEM の結果の模式、鉄筋の数量。値は説明のための例(基準の式の形は、原典での確認がまだ)。
import { BOX, HGT, SITE, SPAN, boxLoads } from "./boxcase.ts";
import type { BarFace, BoxOpt, MemberResult } from "./boxcase.ts";
import { SY, column } from "./steel.ts";

// ---------------------------------------------------------------- 一般の骨組(節点 3 自由度、ばね・支点つき)
export type GMem = {
  i: number;
  j: number;
  t: number;
  /** 局所の y(部材の始点から終点を見て左)向きの分布荷重の、始点・終点の値(kN/m) */
  qa: number;
  qb: number;
  /** 部材の軸の向きの一様な分布荷重(kN/m) */
  qx: number;
  /** 曲げの剛さの倍率(ひび割れの後の剛性など。既定 1) */
  eif?: number;
};

function solveLin(A: number[][], b: number[]) {
  const n = b.length;
  const M = A.map((r, k) => [...r, b[k]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++)
      if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      if (f === 0) continue;
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((r, k) => r[n] / r[k]);
}

/**
 * 骨組を剛性法で解く。fixed = 止める自由度(3 × 節点 + 0:x・1:y・2:回転)、springs = ばね(自由度と剛さ kN/m)。
 * 戻り値の部材の at(x) は、曲げ(局所の y の側が引張を正)・せん断・軸力(圧縮を正)。
 */
export function solveGen(
  X: number[],
  Y: number[],
  mems: GMem[],
  fixed: number[],
  springs: { dof: number; k: number }[] = [],
) {
  const nd = 3 * X.length;
  const K = Array.from({ length: nd }, () => new Array(nd).fill(0));
  const F = new Array(nd).fill(0);
  const geo = mems.map((m) => {
    const dx = X[m.j] - X[m.i];
    const dy = Y[m.j] - Y[m.i];
    const L = Math.hypot(dx, dy);
    const c = dx / L;
    const s = dy / L;
    const EA = BOX.Ec * m.t;
    const EI = ((BOX.Ec * m.t ** 3) / 12) * (m.eif ?? 1);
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
    const fe = [
      (m.qx * L) / 2,
      (m.qa * L) / 2 + (dq * 3 * L) / 20,
      (m.qa * L * L) / 12 + (dq * L * L) / 30,
      (m.qx * L) / 2,
      (m.qa * L) / 2 + (dq * 7 * L) / 20,
      (-m.qa * L * L) / 12 - (dq * L * L) / 20,
    ];
    const kg = T[0].map((_, a) =>
      T[0].map((_, b) =>
        k.reduce(
          (acc, kr, p) => acc + T[p][a] * kr.reduce((s2, kv, q) => s2 + kv * T[q][b], 0),
          0,
        ),
      ),
    );
    const fg = T[0].map((_, a) => fe.reduce((acc, f, p) => acc + T[p][a] * f, 0));
    const dof = [3 * m.i, 3 * m.i + 1, 3 * m.i + 2, 3 * m.j, 3 * m.j + 1, 3 * m.j + 2];
    dof.forEach((r, a) => {
      F[r] += fg[a];
      dof.forEach((cc, b) => (K[r][cc] += kg[a][b]));
    });
    return { L, k, T, fe, dof };
  });
  springs.forEach(({ dof, k }) => (K[dof][dof] += k));
  const free = Array.from({ length: nd }, (_, i) => i).filter((i) => !fixed.includes(i));
  const uf = solveLin(
    free.map((r) => free.map((c) => K[r][c])),
    free.map((r) => F[r]),
  );
  const u = new Array(nd).fill(0);
  free.forEach((r, k) => (u[r] = uf[k]));
  // 支点の反力(止めた自由度)と、ばねの力(ばねが骨組を押し返す力、+ = 自由度の正の向き)
  const R = fixed.map((r) => {
    let v = -F[r];
    for (let c = 0; c < nd; c++) v += K[r][c] * u[c];
    return v;
  });
  const S = springs.map(({ dof, k }) => -k * u[dof]);
  const members = mems.map((m, n) => {
    const g = geo[n];
    const ug = g.dof.map((d) => u[d]);
    const ul = g.T.map((row) => row.reduce((a, tv, q) => a + tv * ug[q], 0));
    const fl = g.k.map((row, a) => row.reduce((s2, kv, q) => s2 + kv * ul[q], 0) - g.fe[a]);
    const [Ni, Vi, Mi] = fl;
    const L = g.L;
    const at = (x: number) => {
      const Q = m.qa * x + ((m.qb - m.qa) * x * x) / (2 * L);
      const Qm = (m.qa * x * x) / 2 + ((m.qb - m.qa) * x ** 3) / (6 * L);
      const Msag = -Mi + Vi * x + Qm;
      return { M: -Msag, V: Vi + Q, N: Ni + m.qx * x };
    };
    return { len: L, at, t: m.t };
  });
  return { u, R, S, members };
}

// ---------------------------------------------------------------- 地盤のばねで支える箱
/** 地盤の鉛直のばね定数(kN/m³)。基礎の下の地盤 N = 10 の砂質土、E0 = 2800N、kv = E0/0.3 ×(Bv/0.3)^(−3/4) の形(例) */
export const SOIL_N = 10;
export const KV = (() => {
  const E0 = 2800 * SOIL_N;
  const kv0 = E0 / 0.3;
  const Bv = SPAN + BOX.tWall; // 底版の幅(外形)
  return { E0, kv0, Bv, kv: kv0 * (Bv / 0.3) ** -0.75 };
})();

export type Support = "uniform" | "spring" | "fixed";
/**
 * 箱を、底版の下の支え方を変えて解く。uniform = 等分布の地盤反力を荷重として入れる(B2-3 の骨組)、
 * spring = 底版を地盤の鉛直のばねで支える、fixed = 底版の下を全部止める(固定)。
 * 底版は n に分けて、ばね・支点を節点に置く。水平は節点 0 だけ止める(荷重は左右で釣り合うので反力は 0)。
 */
export function boxSupport(mode: Support, kScale = 1, o: BoxOpt = {}, n = 24, crackMid = 1) {
  const ld = boxLoads(o);
  if (mode === "uniform") {
    // B2-3 と同じ考え方(1 本の部材)
    const X = [0, SPAN, SPAN, 0];
    const Y = [0, 0, HGT, HGT];
    const r = solveGen(
      X,
      Y,
      [
        { i: 0, j: 1, t: ld.tBot, qa: ld.bot, qb: ld.bot, qx: 0 },
        { i: 1, j: 2, t: BOX.tWall, qa: ld.pBot * ld.pRight, qb: ld.pTop * ld.pRight, qx: -ld.selfWall },
        { i: 2, j: 3, t: BOX.tTop, qa: ld.top, qb: ld.top, qx: 0 },
        { i: 3, j: 0, t: BOX.tWall, qa: ld.pTop, qb: ld.pBot, qx: ld.selfWall },
      ],
      [0, 1, 4],
    );
    const pressure = Array.from({ length: n + 1 }, (_, k) => ({ x: (SPAN * k) / n, p: ld.react }));
    return { ld, members: r.members as MemberResult[], pressure, u: r.u, X, Y, ground: ld.react - ld.uBot };
  }
  // 節点: 底版の 0..n、右上 n+1、左上 n+2
  const X = Array.from({ length: n + 1 }, (_, k) => (SPAN * k) / n);
  const Y = X.map(() => 0);
  X.push(SPAN, 0);
  Y.push(HGT, HGT);
  const TR = n + 1;
  const TL = n + 2;
  const qb = ld.uBot - ld.selfBot; // 底版の上向きの荷重(水圧 − 自重)。地盤が持つ分はばね・支点
  const mems: GMem[] = [];
  // crackMid = 底版の中央の半分の、ひび割れた後の曲げ剛性の倍率 Ie/Ig(B3-5)
  for (let k = 0; k < n; k++) {
    const mid = k >= n / 4 && k < (3 * n) / 4;
    mems.push({ i: k, j: k + 1, t: ld.tBot, qa: qb, qb, qx: 0, eif: mid ? crackMid : 1 });
  }
  mems.push({ i: n, j: TR, t: BOX.tWall, qa: ld.pBot * ld.pRight, qb: ld.pTop * ld.pRight, qx: -ld.selfWall });
  mems.push({ i: TR, j: TL, t: BOX.tTop, qa: ld.top, qb: ld.top, qx: 0 });
  mems.push({ i: TL, j: 0, t: BOX.tWall, qa: ld.pTop, qb: ld.pBot, qx: ld.selfWall });
  const h = SPAN / n;
  const fixed = mode === "fixed" ? X.slice(0, n + 1).flatMap((_, k) => [3 * k, 3 * k + 1]) : [0];
  const springs =
    mode === "spring"
      ? X.slice(0, n + 1).map((_, k) => ({ dof: 3 * k + 1, k: KV.kv * kScale * (k === 0 || k === n ? h / 2 : h) }))
      : [];
  const r = solveGen(X, Y, mems, fixed, springs);
  // 地盤が押し返す力(節点の力 → 単位長さあたりの圧力)
  const force =
    mode === "spring"
      ? r.S
      : X.slice(0, n + 1).map((_, k) => r.R[fixed.indexOf(3 * k + 1)]);
  const pressure = force.map((F, k) => ({ x: X[k], p: F / (k === 0 || k === n ? h / 2 : h) + ld.uBot }));
  const segs = r.members.slice(0, n);
  const bottom: MemberResult = {
    name: "底版",
    len: SPAN,
    t: ld.tBot,
    qa: qb,
    qb,
    at: (x: number) => {
      const k = Math.min(n - 1, Math.max(0, Math.floor(x / h - 1e-9)));
      return segs[k].at(x - k * h);
    },
  };
  const named = (m: (typeof r.members)[number], name: string, q: [number, number]): MemberResult => ({
    name,
    len: m.len,
    t: m.t,
    at: m.at,
    qa: q[0],
    qb: q[1],
  });
  const members: MemberResult[] = [
    bottom,
    named(r.members[n], "右の側壁", [ld.pBot, ld.pTop]),
    named(r.members[n + 1], "頂版", [ld.top, ld.top]),
    named(r.members[n + 2], "左の側壁", [ld.pTop, ld.pBot]),
  ];
  const sumGround = force.reduce((a, b) => a + b, 0);
  return { ld, members, pressure, u: r.u, X, Y, ground: sumGround / SPAN, settle: -r.u[3 * Math.round(n / 2) + 1] };
}

// ---------------------------------------------------------------- 断面の照査(許容応力度法の形、奥行き 1 m)
/** 鉄筋 1 本の断面積(mm²)と単位重量(kg/m) */
export const BAR_TBL: Record<number, { A: number; w: number }> = {
  13: { A: 126.7, w: 0.995 },
  16: { A: 198.6, w: 1.56 },
  19: { A: 286.5, w: 2.25 },
  22: { A: 387.1, w: 3.04 },
};
/** 許容応力度(例の値): コンクリート σca = f'ck/3、鉄筋 SD345 σsa、せん断 τa(斜引張鉄筋なし)、ヤング係数比 n */
export const ALLOW = { sca: BOX.fck / 3, ssa: 180, ta: 0.39, n: 15 } as const;

/** 部材・面ごとの有効高さ(mm): 厚さ − かぶり − 主鉄筋の半径 */
export function effDepthOf(face: BarFace, t: number) {
  const out = face.endsWith("Out");
  const c = (out ? SITE.coverOut : SITE.coverIn) * 1000;
  return t * 1000 - c - SITE.bars[face].d / 2;
}
/** 鉄筋の量(mm²/m) */
export const asOf = (d: number, s: number) => (BAR_TBL[d].A * 1000) / s;

/** 単鉄筋の長方形の断面の曲げの応力度(軸力は省く。M は kN·m/m、b = 1000) */
export function bendStress(M: number, As: number, d: number) {
  const b = 1000;
  const p = As / (b * d);
  const np = ALLOW.n * p;
  const k = -np + Math.sqrt(np * np + 2 * np);
  const j = 1 - k / 3;
  const Mn = Math.abs(M) * 1e6;
  return { p, k, j, x: k * d, sc: (2 * Mn) / (k * j * b * d * d), ss: Mn / (As * j * d) };
}
/** せん断の応力度 τ = V/(b d)(N/mm²) */
export const shearStress = (V: number, d: number) => (Math.abs(V) * 1000) / (1000 * d);

// ---------------------------------------------------------------- 浮き上がり(奥行き 1 m)
/** 箱のコンクリートの断面積(ハンチを含む、m²)と重さ(kN/m) */
export function boxWeight() {
  const outer = (SPAN + BOX.tWall) * (HGT + BOX.tTop / 2 + BOX.tBot / 2);
  const inner = BOX.bIn * BOX.hIn - 4 * (SITE.haunch ** 2 / 2);
  const A = outer - inner;
  return { outer, inner, A, W: A * BOX.gConc };
}
/**
 * 浮き上がりの安全率 Fs = 下向きの重さ ÷ 浮力。soil = 頂版の上の土を数えるか(埋め戻しの後)。数を渡すと、頂版の上に埋め戻した厚さ(m)。
 * full = 内空に水が満ちているか。浮力 = γw ×(底版の下面の地下水位からの深さ)× 底版の幅。側面の摩擦は見込まない。
 */
export function uplift(soil: boolean | number, full: boolean, gwl: number = BOX.gwl) {
  const B = SPAN + BOX.tWall;
  const hw = Math.max(0, BOX.cover + HGT + BOX.tTop / 2 + BOX.tBot / 2 - gwl); // 底版の下面の、地下水位からの深さ
  const U = BOX.gW * hw * B;
  const bw = boxWeight();
  const hs = soil === true ? BOX.cover : soil === false ? 0 : Math.min(soil, BOX.cover);
  // 頂版の上の土のうち、地下水位より上(γt)と下(γsat)。頂版の上面は GL−cover
  const h2 = Math.min(hs, Math.max(0, BOX.cover - gwl));
  const h1 = hs - h2;
  const Ws = (BOX.gSoil * h1 + BOX.gSat * h2) * B;
  const Ww = full ? BOX.gW * bw.inner : 0;
  const Wsum = bw.W + Ws + Ww;
  return { B, hw, U, Wc: bw.W, Ws, Ww, W: Wsum, Fs: Wsum / U };
}
export const FS_UPLIFT = 1.2;
/** 施工時(内空は空)に Fs = FS_UPLIFT になる、頂版の上の埋め戻しの厚さ(m)。排水はここまで続ける */
export function upliftBackfill(need = FS_UPLIFT, gwl: number = BOX.gwl) {
  let lo = 0;
  let hi: number = BOX.cover;
  for (let k = 0; k < 60; k++) {
    const m = (lo + hi) / 2;
    if (uplift(m, false, gwl).Fs < need) lo = m;
    else hi = m;
  }
  return hi;
}

// ---------------------------------------------------------------- 仮設: 土留めと切梁
/**
 * 施工計画の仮設(例): 土留めの壁(鋼矢板)の内面と側壁の外面の間 gap、切梁は H-200×200×8×12 を 2 段。
 * 切梁の長さ = 掘削の幅。中間杭が無ければ、座屈の長さ = 切梁の長さ。
 */
export const TEMP = {
  gapRecv: 0.3, // 受け取った施工計画の離れ(m)
  gapNeed: 1.0, // 外型枠の組立・解体と防水の作業に要る離れ(例)
  wallT: 0.4, // 鋼矢板の壁の厚さ(模型の上の見かけ、m)
  depth: BOX.cover + HGT + BOX.tTop / 2 + BOX.tBot / 2 + 0.3, // 掘削の深さ(底版の下 + 均しコンクリート・砕石 0.3 m)
  struts: [1.0, 3.2], // 切梁の深さ(GL から、m)
  spacing: 3.0, // 切梁の水平の間隔(箱の軸の向き、m)
  N: 580, // 切梁 1 本の軸力(kN、施工計画書の土留めの計算から。例の値)
  // H-200×200×8×12
  sec: { name: "H-200×200×8×12", A: 6353, iy: 50.2, ix: 86.2, b: 200 } as StrutSec,
  /** 座屈の長さを全長にして足りなくなったので上げた部材(B1-4・B3-6) */
  secFix: { name: "H-250×250×9×14", A: 9143, iy: 63.2, ix: 108, b: 250 } as StrutSec,
  lRecv: 2.0, // 受け取った計算の座屈の長さ(中間杭の間隔と仮定)
};
/** 掘削の幅(土留めの壁の内面の間)= 切梁の長さ */
export const excWidth = (gap: number) => SPAN + BOX.tWall + 2 * gap;
/**
 * 切梁の照査(例): σ = N/A、許容 σca = 安全率 1.7 で割った基準耐荷力 × 仮設の割増し 1.5。
 * 柱の基準耐荷力曲線は A1-4 と同じ形(steel.ts)。
 */
export function strutCheck(l: number, N = TEMP.N, sec = TEMP.sec) {
  const c = column(l * 1000, sec.iy);
  const sca = (c.scr / 1.7) * 1.5;
  const s = (N * 1000) / sec.A;
  return { ...c, l, sca, s, ratio: s / sca, ok: s <= sca };
}
/** H 形の切梁の断面(A mm²、断面二次半径 iy 弱軸・ix 強軸 mm、フランジの幅 b mm) */
export type StrutSec = { name: string; A: number; iy: number; ix: number; b: number };
/** 許容応力度 σca = σcr/1.7 × 1.5 と同じ判定を、耐力の倍率 σcr/σ で書いたときに要る値 */
export const STRUT_NEED = 1.7 / 1.5;
/**
 * 切梁の座屈の検討(B3-6): 両端ピン・長さ l の柱。
 * 固有値の倍率 = σe/σ(弱軸・強軸)、設計曲線の倍率 = σcr/σ、
 * 初期のたわみ e0(mm)を入れた弾塑性の目安の倍率 = σu/σ(エアトン・ペリーの式、縁 = フランジの先 b/2、残留応力なし)。
 */
export function strutBuckle(l: number, sec = TEMP.sec, N = TEMP.N) {
  const s = (N * 1000) / sec.A;
  const w = column(l * 1000, sec.iy);
  const st = column(l * 1000, sec.ix);
  const perryAt = (e0: number) => {
    const eta = (e0 * (sec.b / 2)) / sec.iy ** 2;
    const B = SY + w.se * (1 + eta);
    const su = (B - Math.sqrt(B * B - 4 * SY * w.se)) / 2;
    return { e0, eta, su, f: su / s };
  };
  return { l, sec, s, weak: w, strong: st, fEig: w.se / s, fEig2: st.se / s, fCurve: w.scr / s, perryAt };
}

// ---------------------------------------------------------------- 応答変位法(地盤の変位)
export type Stratum = { name: string; top: number; bot: number; N: number; soil: "sand" | "clay"; color: string };
/** 柱状図 No.1(案件の位置)の地層(GL からの深さ、m)。GL−14 m の砂礫(N ≥ 50)を工学的基盤とする(例) */
export const STRATA: Stratum[] = [
  { name: "盛土", top: 0, bot: 1.2, N: 5, soil: "sand", color: "#d9c49b" },
  { name: "砂質土", top: 1.2, bot: 6.0, N: 10, soil: "sand", color: "#e8d58f" },
  { name: "粘性土", top: 6.0, bot: 14.0, N: 4, soil: "clay", color: "#a9b59a" },
  { name: "砂礫(基盤)", top: 14.0, bot: 17.0, N: 50, soil: "sand", color: "#b9a58a" },
];
/** 解析報告書が使った地層(粘性土の下端を GL−20 m とした。離れた No.2 の柱状図) */
export const STRATA_RECV: Stratum[] = [
  STRATA[0],
  STRATA[1],
  { ...STRATA[2], bot: 20.0 },
  { ...STRATA[3], top: 20.0, bot: 23.0 },
];
const vsOf = (s: Stratum) => (s.soil === "clay" ? 100 : 80) * Math.cbrt(s.N);
/** 地盤の固有周期 Ts = 4 Σ Hi/Vsi(基盤より上)、地表の変位の振幅 u0 = (2/π²) Sv Ts、深さ z の変位 u0 cos(πz/2H) */
export const SV = 0.8; // 基盤の速度応答スペクトル(m/s、例の値)
export function groundMotion(st: Stratum[]) {
  const soft = st.filter((s) => s.N < 50);
  const H = soft[soft.length - 1].bot;
  const terms = soft.map((s) => ({ s, vs: vsOf(s), h: s.bot - s.top, r: (s.bot - s.top) / vsOf(s) }));
  const Ts = 4 * terms.reduce((a, t) => a + t.r, 0);
  const u0 = (2 / Math.PI ** 2) * SV * Ts;
  const u = (z: number) => u0 * Math.cos((Math.PI * z) / (2 * H));
  const zT = BOX.cover;
  const zB = BOX.cover + HGT + BOX.tTop / 2 + BOX.tBot / 2;
  return { H, terms, Ts, u0, u, zT, zB, uT: u(zT), uB: u(zB), du: u(zT) - u(zB) };
}

// ---------------------------------------------------------------- 開口の周りの FEM(模式)
/**
 * 右の側壁の管の箱抜き(0.8 × 0.8 m)の周りを、箱の 6 m の区間のシェル要素で解いた、という設定の値。
 * 開口から離れた所の応力は、骨組の側壁の曲げから σ0 = 6M/t² とする。開口の隅は入隅(270°)の特異点で、
 * 要素の平均の応力は要素の寸法 h の −0.4555 乗で増え続ける(弾性の解の形)。開口の横の帯の平均は、
 * 断面が減った分だけ増え、要素を細かくすると一定の値に近づく(説明のための模式の式)。
 */
export const OPEN = { w: 0.8, h: 0.8, y: SITE.pipe.y, z: SITE.pipe.z, seg: 6.0 };
/** 解析報告書の FEM の要素の寸法(開口の隅、mm)。受け取った報告書は粗い 200、直した報告書は 50(B3-2) */
export const FEM_MESH = { recv: 200, fixed: 50 } as const;
/** mode = 底版の下の支え方。受け取った報告書は "fixed"(B3-3 の誤り)、直した報告書は "spring" */
export function femOpen(mode: Support = "spring", o: BoxOpt = {}) {
  const r = boxSupport(mode, 1, o);
  const wall = r.members[1];
  const yEdge = OPEN.y - OPEN.h / 2; // 開口の下の縁の高さ(骨組の座標)
  const M = wall.at(yEdge).M; // 開口が無いときの、そこの曲げ(外側引張は負、kN·m/m)
  const t = BOX.tWall;
  const s0 = Math.abs((6 * M) / (t * t)) / 1000; // 外面の曲げの応力(N/mm²)
  const lam = 0.5445; // 入隅 270° の特異性の指数(応力は r^(λ−1))
  /** 開口の隅の要素の応力(要素の寸法 h mm) */
  const peak = (h: number) => s0 * 1.65 * (h / 200) ** (lam - 1);
  /** 開口の横の帯(幅 1.0 m)の曲げの平均(kN·m/m)。開口で切られた幅の分が両横の帯に移る形。h → 0 で一定の値へ */
  const bandInf = Math.abs(M) * (1 + OPEN.w / (2 * 1.0));
  const band = (h: number) => bandInf * (1 - 0.06 * (h / 200) ** 2);
  return { M, yEdge, s0, peak, bandInf, band, sizes: [200, 100, 50, 25] };
}

// ---------------------------------------------------------------- ひび割れと剛性(B3-5)
/** ひび割れ曲げモーメント Mcr = ft Z(Z = b t²/6、ft = 0.23 f'ck^(2/3)、kN·m/m) */
export function crackM(t: number) {
  const ft = 0.23 * BOX.fck ** (2 / 3);
  const Z = (1000 * (t * 1000) ** 2) / 6;
  return { ft, Z, Mcr: (ft * Z) / 1e6 };
}
/**
 * ひび割れた後の有効な断面二次モーメントの倍率(ブランソンの式の形): Ie/Ig = (Mcr/Ma)³ + (1 − (Mcr/Ma)³) Icr/Ig、
 * Ma = 部材の曲げの最大(絶対値)。Icr は鉄筋の量から(n = 15、奥行き 1 m)。
 */
export function effI(t: number, Ma: number, As: number, d: number) {
  const { Mcr } = crackM(t);
  const Ig = (1000 * (t * 1000) ** 3) / 12;
  const bs = bendStress(Ma, As, d);
  const x = bs.x;
  const Icr = (1000 * x ** 3) / 3 + ALLOW.n * As * (d - x) ** 2;
  if (Math.abs(Ma) <= Mcr) return { Mcr, Ig, Icr, r: 1 };
  const a = (Mcr / Math.abs(Ma)) ** 3;
  return { Mcr, Ig, Icr, r: a + (1 - a) * (Icr / Ig) };
}

// ---------------------------------------------------------------- 鉄筋の数量(B2-5)
/** 長さ len(m)の区間に、間隔 s(mm)で並べた本数(両端を含む) */
export const barCount = (len: number, s: number) => Math.floor((len * 1000) / s + 1e-9) + 1;
/** 底版の内側の主鉄筋 1 本の長さ(m、内空の幅 + 両側の定着 0.6 m ずつ。例) */
export const BOT_IN_LEN = BOX.bIn + 2 * 0.6;
export function barWeight(s: number, d = 19, len = SITE.length) {
  const n = barCount(len - 0.1, s);
  const one = BOT_IN_LEN * BAR_TBL[d].w;
  return { n, one, W: n * one };
}

/**
 * ひび割れ幅 w = 1.1 k1 k2 k3 {4c + 0.7(cs − φ)}(σs/Es + ε'csd)(mm、示方書の形。例)。
 * k1 = 1.0(異形鉄筋)、k2 = 15/(f'c + 20) + 0.7、k3 = 1(1 段)、ε'csd = 150 × 10⁻⁶、許容 wa = 0.005 c(一般の環境)。
 * c = かぶり(鉄筋の表面まで、mm)、cs = 鉄筋の間隔、φ = 鉄筋の径
 */
export const CRACK = { k1: 1.0, k3: 1.0, ecsd: 150e-6, Es: 2.0e5, waRate: 0.005 } as const;
export function crackWidth(ss: number, c: number, cs: number, phi: number) {
  const k2 = 15 / (BOX.fck + 20) + 0.7;
  const k = 1.1 * CRACK.k1 * k2 * CRACK.k3;
  const L = 4 * c + 0.7 * (cs - phi);
  const e = ss / CRACK.Es + CRACK.ecsd;
  return { k2, k, L, e, w: k * L * e, wa: CRACK.waRate * c };
}
