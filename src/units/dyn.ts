// A1-6 振動・地震工学の計算(図と本文の例はここから出す)。
// 単位: 質量 t、剛性 kN/m、力 kN、加速度 m/s²、時間 s。kN/m ÷ t = 1/s² なので ω = √(k/m) がそのまま rad/s になる。

export const G = 9.8;

/** 単元の例題と同じ1自由度系 */
export const SDOF = { m: 100, k: 4.0e4 };

/** 固有円振動数 ω(rad/s)・固有周期 T(s)・固有振動数 f(Hz) */
export function natural(m: number, k: number) {
  const omega = Math.sqrt(k / m);
  const T = (2 * Math.PI) / omega;
  return { omega, T, f: 1 / T };
}

/** 減衰のある自由振動(初めの変位 u0、初めの速度 0)の変位 */
export function freeVibration(h: number, T: number, t: number, u0 = 1) {
  const w = (2 * Math.PI) / T;
  const wd = w * Math.sqrt(1 - h * h);
  return u0 * Math.exp(-h * w * t) * (Math.cos(wd * t) + (h / Math.sqrt(1 - h * h)) * Math.sin(wd * t));
}

/** 1 周期ごとに揺れの山が何倍になるか(対数減衰率 δ = 2πh/√(1−h²)) */
export const decayPerCycle = (h: number) => Math.exp((-2 * Math.PI * h) / Math.sqrt(1 - h * h));

/** 地面を正弦波で揺すったときの、質量の加速度 ÷ 地面の加速度(β = 揺する振動数 ÷ 固有振動数) */
export const accelRatio = (beta: number, h: number) => Math.sqrt(1 + (2 * h * beta) ** 2) / Math.sqrt((1 - beta * beta) ** 2 + (2 * h * beta) ** 2);

// ----------------------------------------------------------------------
// 説明用の人工の地震動(乱数の種を固定。振動数の成分を足し合わせ、包絡線を掛ける)

export const GM_DT = 0.01;
export const GM_DUR = 20;
/** 地面の最大加速度(人工の波の最大値をこの値にそろえる) */
export const PGA = 3.0;

function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** 包絡線(2 s で立ち上がり、10 s まで一定、その後に減る) */
export const envelope = (t: number) => (t < 2 ? (t / 2) ** 2 : t < 10 ? 1 : Math.exp(-0.3 * (t - 10)));

let gmCache: number[] | null = null;
/** 人工の地震動の加速度(m/s²、GM_DT ごと) */
export function groundMotion(): number[] {
  if (gmCache) return gmCache;
  const rnd = lcg(20261202);
  const n = Math.round(GM_DUR / GM_DT) + 1;
  const NF = 80;
  const f0 = 0.2;
  const f1 = 15;
  const fg = 2.5; // 地盤の卓越振動数(金井・田治見の形)
  const hg = 0.6;
  const comps = Array.from({ length: NF }, (_, i) => {
    const f = f0 * (f1 / f0) ** (i / (NF - 1));
    const df = f * Math.log(f1 / f0) / (NF - 1);
    const r = f / fg;
    const kt = (1 + 4 * hg * hg * r * r) / ((1 - r * r) ** 2 + 4 * hg * hg * r * r);
    const hp = (f / 0.4) ** 4 / (1 + (f / 0.4) ** 4); // 長い周期を弱める
    return { w: 2 * Math.PI * f, a: Math.sqrt(kt * hp * df), ph: 2 * Math.PI * rnd() };
  });
  const a = Array.from({ length: n }, (_, j) => {
    const t = j * GM_DT;
    let v = 0;
    for (const c of comps) v += c.a * Math.sin(c.w * t + c.ph);
    return v * envelope(t);
  });
  const mx = Math.max(...a.map(Math.abs));
  gmCache = a.map((v) => (v / mx) * PGA);
  return gmCache;
}

/**
 * 1自由度系の地震応答(ニューマークの平均加速度法。地震動の 1 刻みを sub 回に分け、間は直線で補う)。
 * 質量 1 あたりの運動方程式 ü + 2hω u̇ + ω² u = −ag。u は地面に対する変位、acc は質量の絶対加速度。
 */
export function respond(T: number, h: number, ag = groundMotion(), sub = 4) {
  const w = (2 * Math.PI) / T;
  const c = 2 * h * w;
  const kk = w * w;
  const dt = GM_DT / sub;
  const ga = 0.5;
  const be = 0.25;
  const kh = kk + (ga / (be * dt)) * c + 1 / (be * dt * dt);
  const A = 1 / (be * dt) + (ga / be) * c;
  const B = 1 / (2 * be) + dt * (ga / (2 * be) - 1) * c;
  let u = 0;
  let v = 0;
  let acc = -ag[0];
  const U: number[] = [0];
  const ACC: number[] = [0];
  // 最大値は、描くために間引いた点ではなく、積分の全部の時刻で比べる
  let Sa = Math.abs(ag[0]);
  let aSa = -ag[0];
  let tSa = 0;
  let Sd = 0;
  for (let j = 0; j < ag.length - 1; j++) {
    for (let s = 0; s < sub; s++) {
      const p0 = -(ag[j] + ((ag[j + 1] - ag[j]) * s) / sub);
      const p1 = -(ag[j] + ((ag[j + 1] - ag[j]) * (s + 1)) / sub);
      const dph = p1 - p0 + A * v + B * acc;
      const du = dph / kh;
      const dv = (ga / (be * dt)) * du - (ga / be) * v + dt * (1 - ga / (2 * be)) * acc;
      const da = du / (be * dt * dt) - v / (be * dt) - acc / (2 * be);
      u += du;
      v += dv;
      acc += da;
      const a = -(c * v + kk * u);
      if (Math.abs(a) > Sa) {
        Sa = Math.abs(a);
        aSa = a;
        tSa = (j + (s + 1) / sub) * GM_DT;
      }
      if (Math.abs(u) > Sd) Sd = Math.abs(u);
    }
    U.push(u);
    ACC.push(-(c * v + kk * u)); // 絶対加速度 = ü + ag = −(2hω u̇ + ω² u)
  }
  // u・acc は GM_DT ごとに間引いた値(図に描く用)。Sa・Sd・tSa は全部の時刻から求めた最大
  return { u: U, acc: ACC, Sa, aSa, tSa, Sd };
}

/** 応答スペクトルの周期(0.02 s 刻み) */
export const SPEC_T = Array.from({ length: 150 }, (_, i) => Number((0.02 * (i + 1)).toFixed(2)));
const specCache = new Map<number, { T: number; Sa: number; Sd: number }[]>();
/** 加速度・変位の応答スペクトル(減衰定数 h) */
export function spectrum(h: number) {
  const c = specCache.get(h);
  if (c) return c;
  const ag = groundMotion();
  const s = SPEC_T.map((T) => {
    const r = respond(T, h, ag);
    return { T, Sa: r.Sa, Sd: r.Sd };
  });
  specCache.set(h, s);
  return s;
}

// ----------------------------------------------------------------------
/** 図6-5: 高架水槽(脚の上に水槽。質量は水槽の位置に集まるとする) */
export const TANK = { m0: 100, k: 4.0e4, area: 25, leg: 8, height: 4, cg0: 10, h: 0.05 };

export function tank(hw: number) {
  const mw = TANK.area * hw; // 水 1 m³ = 1 t
  const m = TANK.m0 + mw;
  const { T } = natural(m, TANK.k);
  const { Sa } = respond(T, TANK.h);
  const F = m * Sa;
  const hg = (TANK.m0 * TANK.cg0 + mw * (TANK.leg + hw / 2)) / m;
  return { mw, m, T, Sa, F, kh: Sa / G, hg, M: F * hg };
}

/** 図6-6: 弾性のままなら出る力 Fe と、降伏する強さ Fy から、必要な塑性率 μ */
export function ductility(Fe: number, Fy: number, rule: 'energy' | 'disp', k: number) {
  const R = Fe / Fy;
  const mu = rule === 'energy' ? (R * R + 1) / 2 : R;
  const de = Fe / k;
  const dy = Fy / k;
  return { R, mu, de, dy, dmax: mu * dy };
}
