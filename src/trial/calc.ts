// 試作「決める練習」(#T)の場面で使う数値。案件(boxcase.ts)と、その計算(boxmore.ts)から出す。
// 画面の数値は、すべてここの値から出す(手で書かない)。
import { BOX, HGT, SITE, SPAN, boxFrame, boxLoads, soilOnTop } from "../units/boxcase.ts";
import type { BarFace, BoxOpt, MemberResult } from "../units/boxcase.ts";
import {
  ALLOW,
  BAR_TBL,
  FS_UPLIFT,
  KV,
  STRATA,
  STRATA_RECV,
  STRUT_NEED,
  TEMP,
  asOf,
  bendStress,
  boxSupport,
  crackM,
  crackWidth,
  effDepthOf,
  excWidth,
  femOpen,
  FEM_MESH,
  groundMotion,
  shearStress,
  strutBuckle,
  strutCheck,
  uplift,
  upliftBackfill,
} from "../units/boxmore.ts";

// ---------------------------------------------------------------- 照査の表(ハンチの端と版の中央)
const T = [BOX.tBot, BOX.tWall, BOX.tTop, BOX.tWall];
const IN: BarFace[] = ["botIn", "rightIn", "topIn", "leftIn"];
const OUT: BarFace[] = ["botOut", "rightOut", "topOut", "leftOut"];
/** 版の端の照査の位置(節点から、側壁の半分 + ハンチ) */
export const FACE_SLAB = BOX.tWall / 2 + SITE.haunch;
/** 側壁の上の端・下の端の照査の位置 */
export const FACE_WALL_TOP = BOX.tTop / 2 + SITE.haunch;
export const FACE_WALL_BOT = BOX.tBot / 2 + SITE.haunch;

export type CheckPos = { name: string; pos: string; k: number; x: number };
/** 照査の位置(部材の番号 k = 0 底版・1 右の側壁・2 頂版・3 左の側壁。x は部材の始点から) */
export function checkPositions(): CheckPos[] {
  return [
    { name: "頂版", pos: "左の端", k: 2, x: SPAN - FACE_SLAB },
    { name: "頂版", pos: "中央", k: 2, x: SPAN / 2 },
    { name: "頂版", pos: "右の端", k: 2, x: FACE_SLAB },
    { name: "底版", pos: "左の端", k: 0, x: FACE_SLAB },
    { name: "底版", pos: "中央", k: 0, x: SPAN / 2 },
    { name: "底版", pos: "右の端", k: 0, x: SPAN - FACE_SLAB },
    { name: "左の側壁", pos: "上の端", k: 3, x: FACE_WALL_TOP },
    { name: "左の側壁", pos: "下の端", k: 3, x: HGT - FACE_WALL_BOT },
    { name: "右の側壁", pos: "上の端", k: 1, x: HGT - FACE_WALL_TOP },
    { name: "右の側壁", pos: "下の端", k: 1, x: FACE_WALL_BOT },
  ];
}

export type CheckRow = CheckPos & {
  M: number;
  V: number;
  face: BarFace;
  /** 内側・外側 */
  side: "内側" | "外側";
  bar: { d: number; s: number };
  d: number;
  sc: number;
  ss: number;
  tau: number;
  /** その行の曲げを決めた荷重のケース(1 = 地下水あり、2 = 地下水が箱より下) */
  cs: 1 | 2;
};
type Bars = Partial<Record<BarFace, { d: number; s: number }>>;
/**
 * 照査の表。frames は荷重のケース(1 つか 2 つ)。位置ごとに、曲げの大きい方のケースを取る(せん断は大きい方)。
 * bars = 鉄筋を差し替える面(T4 の D22 など)。
 */
export function checkRows(frames: { o: BoxOpt; cs: 1 | 2 }[], bars: Bars = {}): CheckRow[] {
  const fr = frames.map((c) => ({ f: boxFrame(c.o), cs: c.cs }));
  return checkPositions().map((p) => {
    const cand = fr.map(({ f, cs }) => ({ r: f.members[p.k].at(p.x), cs }));
    const pick = cand.reduce((a, b) => (Math.abs(b.r.M) > Math.abs(a.r.M) ? b : a));
    const V = Math.max(...cand.map((c) => Math.abs(c.r.V)));
    const M = pick.r.M;
    const face = M >= 0 ? IN[p.k] : OUT[p.k];
    const bar = bars[face] ?? SITE.bars[face];
    const d = T[p.k] * 1000 - (face.endsWith("Out") ? SITE.coverOut : SITE.coverIn) * 1000 - bar.d / 2;
    const s = bendStress(M, asOf(bar.d, bar.s), d);
    return { ...p, M, V, face, side: M >= 0 ? "内側" : "外側", bar, d, sc: s.sc, ss: s.ss, tau: shearStress(V, d), cs: pick.cs };
  });
}
/** 行の中で、許容値に対する割合がいちばん大きい物 */
export function worst(rows: CheckRow[]) {
  const all = rows.flatMap((r, i) => [
    { i, kind: "sc" as const, v: r.sc, a: ALLOW.sca, ratio: r.sc / ALLOW.sca },
    { i, kind: "ss" as const, v: r.ss, a: ALLOW.ssa, ratio: r.ss / ALLOW.ssa },
    { i, kind: "tau" as const, v: r.tau, a: ALLOW.ta, ratio: r.tau / ALLOW.ta },
  ]);
  const by = (k: "sc" | "ss" | "tau") => all.filter((a) => a.kind === k).reduce((a, b) => (b.ratio > a.ratio ? b : a));
  return { sc: by("sc"), ss: by("ss"), tau: by("tau"), all: all.reduce((a, b) => (b.ratio > a.ratio ? b : a)) };
}
/** 曲げの図の最大(部材ごと)。x = 位置 */
export function peakOf(m: MemberResult, sign: 1 | -1 = 1) {
  let best = -Infinity;
  let bx = 0;
  for (let i = 0; i <= 400; i++) {
    const x = (m.len * i) / 400;
    const v = sign * m.at(x).M;
    if (v > best) {
      best = v;
      bx = x;
    }
  }
  return { x: bx, M: sign * best };
}

// ---------------------------------------------------------------- T1 地下水を設計条件にどう入れるか
export const T1 = (() => {
  const wet = boxLoads({});
  const dry = boxLoads({ dry: true });
  const fw = boxFrame({});
  const fd = boxFrame({ dry: true });
  const botMid = (f: ReturnType<typeof boxFrame>) => f.members[0].at(SPAN / 2).M;
  const botEnd = (f: ReturnType<typeof boxFrame>) => f.members[0].at(FACE_SLAB).M;
  return {
    wet,
    dry,
    /** 側壁の下の端(骨組の節点の高さ)の横の圧力 */
    pBotWet: wet.pBot,
    pBotDry: dry.pBot,
    pRatio: wet.pBot / dry.pBot,
    /** 底版の中央の曲げ */
    midWet: botMid(fw),
    midDry: botMid(fd),
    midRatio: botMid(fd) / botMid(fw),
    /** 底版の端(ハンチの端)の曲げ */
    endWet: botEnd(fw),
    endDry: botEnd(fd),
    /** 浮力(底版の下の水圧) */
    uBot: wet.uBot,
    upliftFs: uplift(true, false).Fs,
  };
})();

// ---------------------------------------------------------------- 受け取った計算書(第 1 回の提出)
/** 第 1 回の提出の誤り: 頂版の活荷重の省略(T3)と、右の側壁の土圧・水圧の向き(T4)。地下水の 2 ケースは入っている */
export const RECV1: BoxOpt = { live: true, side: true };
export const CASES_OK = [
  { o: {} as BoxOpt, cs: 1 as const },
  { o: { dry: true } as BoxOpt, cs: 2 as const },
];
export const CASES_RECV1 = [
  { o: { ...RECV1 } as BoxOpt, cs: 1 as const },
  { o: { ...RECV1, dry: true } as BoxOpt, cs: 2 as const },
];

// ---------------------------------------------------------------- T3 頂版の荷重(数字を追う)
export const T3 = (() => {
  const st = soilOnTop();
  const ok = boxLoads({});
  const recv = boxLoads({ live: true });
  const fOk = boxFrame({});
  const fNo = boxFrame({ live: true });
  const mid = (f: ReturnType<typeof boxFrame>) => f.members[2].at(SPAN / 2).M;
  const d = effDepthOf("topIn", BOX.tTop);
  const As = asOf(SITE.bars.topIn.d, SITE.bars.topIn.s);
  const ssOk = bendStress(mid(fOk), As, d).ss;
  const ssNo = bendStress(mid(fNo), As, d).ss;
  return {
    h1: st.h1,
    h2: st.h2,
    soilUp: BOX.gSoil * st.h1,
    soilDown: BOX.gSat * st.h2,
    soil: st.w,
    self: ok.selfTop,
    live: BOX.live,
    recvTop: recv.top,
    okTop: ok.top,
    loadRatio: ok.top / recv.top,
    /** ほかを正しくして、活荷重だけ省いた計算と、入れた計算の、頂版の中央の曲げ・鉄筋の応力 */
    midNo: mid(fNo),
    midOk: mid(fOk),
    ssNo,
    ssOk,
    d,
    As,
    /** 手で確かめる: 単純梁の wL²/8(両端の曲げ + 中央の曲げに等しい) */
    wl8: (ok.top * SPAN * SPAN) / 8,
    endOk: fOk.members[2].at(0).M,
    /** 左の側壁の上の端(ハンチの端)の曲げ: 頂版の荷重は、骨組を通して側壁にも伝わる */
    wallTopNo: fNo.members[3].at(FACE_WALL_TOP).M,
    wallTopOk: fOk.members[3].at(FACE_WALL_TOP).M,
    /** 受け取った計算書の、下向きの合計と、地盤の反力の合計(反力は別の表で正しい合計から出していた) */
    downRecv: recv.top * SPAN + 2 * recv.selfWall * HGT + recv.selfBot * SPAN,
    upRecv: recv.react * SPAN,
    /** 照査の表(2 ケース)の頂版の中央: 受け取った計算書と、直した計算 */
    rowNo: checkRows([
      { o: { live: true }, cs: 1 },
      { o: { live: true, dry: true }, cs: 2 },
    ])[1],
    rowOk: checkRows(CASES_OK)[1],
    /** ケース 1 だけの頂版の中央の行(鉄筋の応力の求め方に使う) */
    row1No: checkRows([{ o: { live: true }, cs: 1 }])[1],
    row1Ok: checkRows([{ o: {}, cs: 1 }])[1],
  };
})();

// ---------------------------------------------------------------- T4 左右で違う曲げの図
export const T4 = (() => {
  const fr = boxFrame(RECV1);
  const fo = boxFrame({});
  // 4 つの隅(節点)の曲げ: 左下 = 底版の始点、右下 = 底版の終点、右上 = 頂版の始点、左上 = 頂版の終点
  const corners = (f: ReturnType<typeof boxFrame>) => ({
    BL: f.members[0].at(0).M,
    BR: f.members[0].at(SPAN).M,
    TR: f.members[2].at(0).M,
    TL: f.members[2].at(SPAN).M,
  });
  const rowsRecv = checkRows(CASES_RECV1);
  const ngRecv = rowsRecv.map((r, i) => (r.ss > ALLOW.ssa ? i : -1)).filter((i) => i >= 0);
  const ng = rowsRecv[ngRecv[0]];
  // 受注者の案: NG の面の鉄筋を D22@125 にした
  const up = { d: 22, s: 125 };
  const rowsUp = checkRows(CASES_RECV1, { [ng.face]: up });
  const rowsOk = checkRows(CASES_OK);
  // 受注者の案の全体: 左の側壁の外側(下)を D22@125、右の側壁の内側(下)を D19@125。せん断が足りない所にはせん断補強筋
  const propBars = { leftOut: up, rightIn: { d: 19, s: 125 } };
  const rowsProp = checkRows(CASES_RECV1, propBars);
  const L = boxLoads({});
  /** 側壁 1 枚を押す横の力の合計(台形の面積、奥行き 1 m) */
  const Hs = ((L.pTop + L.pBot) / 2) * HGT;
  return {
    propBars,
    rowsProp,
    /** 受注者の案でも、せん断が許容を超える行 */
    propTauNg: rowsProp.map((r, i) => (r.tau > ALLOW.ta ? i : -1)).filter((i) => i >= 0),
    /** 受け取った計算書で、許容を超える行(鉄筋の応力・せん断) */
    recvNg: rowsRecv.map((r, i) => (r.ss > ALLOW.ssa || r.tau > ALLOW.ta ? i : -1)).filter((i) => i >= 0),
    Hs,
    wOk: worst(rowsOk),
    cRecv: corners(fr),
    cOk: corners(fo),
    rowsRecv,
    ngRecv,
    ng,
    up,
    ngUp: rowsUp[ngRecv[0]],
    okAt: rowsOk[ngRecv[0]],
    rowsOk,
    /** 受け取った計算書で、曲げの向き(符号)が正しい計算と逆の行 */
    flip: rowsRecv.map((r, i) => (Math.sign(r.M) !== Math.sign(rowsOk[i].M) ? i : -1)).filter((i) => i >= 0),
    pBot: boxLoads({}).pBot,
    pTop: boxLoads({}).pTop,
  };
})();

// ---------------------------------------------------------------- T5 照査の表(第 2 回の提出、全部 OK)
export const T5 = (() => {
  const rows = checkRows(CASES_OK);
  const w = worst(rows);
  return { rows, w };
})();

// ---------------------------------------------------------------- T6 配筋図の間隔(強さとひび割れ)
export const T6 = (() => {
  const rows = checkRows(CASES_OK);
  const iMid = rows.findIndex((r) => r.name === "底版" && r.pos === "中央");
  const r = rows[iMid];
  const c = SITE.coverIn * 1000; // 内空の側のかぶり(鉄筋の表面まで)
  const at = (s: number) => {
    const ss = bendStress(r.M, asOf(r.bar.d, s), r.d).ss;
    const cw = crackWidth(ss, c, s, r.bar.d);
    return { s, ss, w: cw.w, wa: cw.wa, cw };
  };
  // 太い D22 を @250 で(有効高さは太い分だけ減る)
  const d22 = (() => {
    const d = r.d - (22 - r.bar.d) / 2;
    const ss = bendStress(r.M, asOf(22, 250), d).ss;
    return { ss, w: crackWidth(ss, c, 250, 22).w };
  })();
  /** ひび割れ幅が目安に収まる、いちばん広い間隔(25 mm 刻み) */
  const limit = [250, 225, 200, 175, 150, 125].find((s) => at(s).w <= at(s).wa) ?? 125;
  return { iMid, r, c, s125: at(125), s200: at(200), s250: at(250), as125: asOf(19, 125), as250: asOf(19, 250), d22, limit };
})();

// ---------------------------------------------------------------- T7 底版の下を止めた FEM
/** 壁の下の端の区間の幅(m、骨組の節点から)。地盤が押し返す力を、この区間と真ん中に分けて数える */
export const T7_END = 0.5;
export type T7Mode = "fixed" | "spring" | "uniform";
export const T7 = (() => {
  const run = (m: T7Mode) => {
    const r = boxSupport(m);
    const n = r.pressure.length - 1;
    const h = SPAN / n;
    // 地盤が押し返す力(水圧を除く、節点ごとの kN)。+ = 上向き
    const f = r.pressure.map((p, k) => (p.p - r.ld.uBot) * (k === 0 || k === n ? h / 2 : h));
    const isEnd = (x: number) => x < T7_END || x > SPAN - T7_END;
    const end = f.filter((_, k) => r.pressure[k].x < T7_END).reduce((a, v) => a + v, 0);
    const mid = f.filter((_, k) => !isEnd(r.pressure[k].x)).reduce((a, v) => a + v, 0);
    const bot = r.members[0];
    return {
      r,
      mid: bot.at(SPAN / 2).M,
      end: bot.at(0).M,
      curve: Array.from({ length: 49 }, (_, k) => ({ x: (SPAN * k) / 48, M: bot.at((SPAN * k) / 48).M })),
      fEnd: end,
      fMid: mid,
      /** 真ん中の区間の長さ */
      lMid: SPAN - 2 * (r.pressure.filter((p) => p.x < T7_END).length - 0.5) * h,
      total: r.ground * SPAN,
      topMid: r.members[2].at(r.members[2].len / 2).M,
      wallMid: r.members[1].at(r.members[1].len / 2).M,
      settle: "settle" in r ? (r.settle ?? 0) : 0,
    };
  };
  const fixed = run("fixed");
  const spring = run("spring");
  const uni = run("uniform");
  const ld = fixed.r.ld;
  // 受注者の案: 底版の内側を最小の鉄筋 D13@250 に(有効高さは細い分だけ増える)
  const base = effDepthOf("botIn", BOX.tBot);
  const barAt = (d: number, s: number) => {
    const dd = base + (SITE.bars.botIn.d - d) / 2;
    return { d, s, dd, ss: bendStress(spring.mid, asOf(d, s), dd).ss };
  };
  const plan = barAt(13, 250);
  /** 間を取った案(D16@250) */
  const half = barAt(16, 250);
  const now = barAt(SITE.bars.botIn.d, SITE.bars.botIn.s);
  return {
    fixed,
    spring,
    uni,
    ld,
    kv: KV,
    plan,
    half,
    now,
    bar: SITE.bars.botIn,
    dBar: base,
    /** 底版に下から効く、水の押し上げ − 自重(kN/m²) */
    lift: ld.uBot - ld.selfBot,
    diff: Math.abs(spring.mid - uni.mid) / uni.mid,
    /** ばね定数を何倍かにした時の底版の中央の曲げ(ばねの値の幅) */
    kRange: [0.5, 2, 100].map((k) => {
      const r = boxSupport("spring", k);
      return { k, mid: r.members[0].at(SPAN / 2).M, settle: r.settle ?? 0 };
    }),
  };
})();

// ---------------------------------------------------------------- T8 開口の隅の応力
export const T8 = (() => {
  const r = femOpen("spring");
  const sizes = r.sizes;
  return {
    M: r.M,
    s0: r.s0,
    peaks: sizes.map((h) => ({ h, v: r.peak(h) })),
    bands: sizes.map((h) => ({ h, v: r.band(h) })),
    bandInf: r.bandInf,
    recvMesh: FEM_MESH.recv,
    fixMesh: FEM_MESH.fixed,
    /** 要素を半分にしたときの、隅の応力の増える割合 */
    grow: r.peak(100) / r.peak(200),
    /** 開口の横の帯の曲げで照査した鉄筋の応力(外側の主鉄筋、側壁) */
    bandSs: bendStress(r.band(FEM_MESH.fixed), asOf(SITE.bars.rightOut.d, SITE.bars.rightOut.s), effDepthOf("rightOut", BOX.tWall)).ss,
    dOut: effDepthOf("rightOut", BOX.tWall),
    bar: SITE.bars.rightOut,
    /** 要素をさらに半分(12.5 mm)にした時の隅の応力 */
    p125: r.peak(12.5),
    /** コンクリートの引張の強さの目安と、側壁がひび割れる曲げ */
    ...crackM(BOX.tWall),
  };
})();

// ---------------------------------------------------------------- T9 地震の地盤の変位(どの柱状図か)
export const T9 = (() => {
  const a = groundMotion(STRATA);
  const b = groundMotion(STRATA_RECV);
  return { site: a, far: b, ratio: a.du / b.du, u0Ratio: b.u0 / a.u0 };
})();

// ---------------------------------------------------------------- T10・T11 仮設(離れと切梁)
export const T10 = {
  gapRecv: TEMP.gapRecv,
  gapNeed: TEMP.gapNeed,
  wRecv: excWidth(TEMP.gapRecv),
  wNeed: excWidth(TEMP.gapNeed),
  /** 側壁の外で要る幅の内訳(例の値。合計が gapNeed) */
  need: [
    { name: "型枠・締め付け", w: 0.3 },
    { name: "組み立て・解体の人", w: 0.6 },
    { name: "防水と保護", w: 0.1 },
  ],
  /** 離れごとの切梁の照査の割合(σ/許容、座屈の長さ = 全長) */
  ratio: (gap: number) => strutCheck(excWidth(gap)).ratio,
  width: (gap: number) => excWidth(gap),
};
export const T11 = (() => {
  const l = excWidth(TEMP.gapNeed);
  const b = strutBuckle(l);
  const c = strutCheck(l);
  const cf = strutCheck(l, TEMP.N, TEMP.secFix);
  const c0 = strutCheck(excWidth(TEMP.gapRecv));
  return {
    l,
    N: TEMP.N,
    sec: TEMP.sec,
    secFix: TEMP.secFix,
    s: b.s,
    fEig: b.fEig,
    fCurve: b.fCurve,
    need: STRUT_NEED,
    ratio: c.ratio,
    sca: c.sca,
    ratioFix: cf.ratio,
    scaFix: cf.sca,
    sFix: cf.s,
    /** 製作の許容の曲がり L/1000 を入れた目安の倍率 */
    perry: b.perryAt((l * 1000) / 1000).f,
    e0: (l * 1000) / 1000,
    /** 切梁の水平の間隔を狭めた案(軸力は間隔に比例) */
    narrow: (() => {
      const sp = 2.5;
      const N = (TEMP.N * sp) / TEMP.spacing;
      return { sp, N, ratio: strutCheck(l, N).ratio };
    })(),
    spacing: TEMP.spacing,
    lOld: excWidth(TEMP.gapRecv),
    ratioOld: c0.ratio,
    /** 中間杭で座屈の長さを短くした時(当初の計算の前提) */
    ratioPile: strutCheck(TEMP.lRecv).ratio,
  };
})();

// ---------------------------------------------------------------- T12 排水を止める時期
export const T12 = (() => {
  const done = uplift(true, false);
  const open = uplift(false, false);
  const hb = upliftBackfill();
  /** 安全率がちょうど 1(浮く・浮かないの境)になる埋め戻しの厚さと、その少し上で止める案 */
  const h1 = upliftBackfill(1.0);
  const hTry = Math.ceil(h1 * 10) / 10;
  return { done, open, hb, atHb: uplift(hb, false), need: FS_UPLIFT, depthHb: BOX.cover - hb, h1, hTry, atTry: uplift(hTry, false), cover: BOX.cover };
})();

// ---------------------------------------------------------------- T13 水位が想定と違った
/** 水位(地表からの深さ m)ごとの、余裕のいちばん小さい所と浮き上がり */
export function atWater(gwl: number) {
  const rows = checkRows([
    { o: { gwl }, cs: 1 },
    { o: { dry: true }, cs: 2 },
  ]);
  const w = worst(rows);
  return {
    gwl,
    rows,
    tau: w.tau,
    ss: w.ss,
    done: uplift(true, false, gwl),
    hb: upliftBackfill(FS_UPLIFT, gwl),
  };
}
export const T13 = (() => {
  const plan = atWater(BOX.gwl);
  const found = atWater(1.0);
  const top = atWater(0);
  /** 想定の水位のまま、0.74 m 埋めた所で排水を止めたときの、見つかった水位での安全率 */
  const oldStop = uplift(plan.hb, false, found.gwl);
  const topStop = uplift(plan.hb, false, top.gwl);
  return { plan, found, top, oldStop, topStop };
})();

// ---------------------------------------------------------------- T14 変更の計算書(第 3 回の提出)
/** 第 3 回の提出: 水位 GL−1.0 m の 1 ケースだけ(地下水が箱より下のケースが消えた)。施工時の排水の停止は 0.74 m のまま */
export const T14 = (() => {
  const gwl = 1.0;
  const L = boxLoads({ gwl });
  const rowsRecv = checkRows([{ o: { gwl }, cs: 1 }]);
  const rowsOk = checkRows([
    { o: { gwl }, cs: 1 },
    { o: { dry: true }, cs: 2 },
  ]);
  const iMid = rowsOk.findIndex((r) => r.name === "底版" && r.pos === "中央");
  const hbOld = upliftBackfill();
  const hbNew = upliftBackfill(FS_UPLIFT, gwl);
  return {
    gwl,
    L,
    soilTop: soilOnTop(false, gwl),
    rowsRecv,
    rowsOk,
    iMid,
    wRecv: worst(rowsRecv),
    wOk: worst(rowsOk),
    done: uplift(true, false, gwl),
    hbOld,
    hbNew,
    atOld: uplift(hbOld, false, gwl),
    atNew: uplift(hbNew, false, gwl),
    open: uplift(false, false, gwl),
  };
})();

export { ALLOW, BAR_TBL, BOX, FS_UPLIFT, SITE, SPAN, HGT };
