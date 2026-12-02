// A2-3 ダム・堰・水門の計算(図と本文の例はここから出す)。寸法・係数は説明用の例。

export const GW = 9.8; // 水の単位体積重量(kN/m³)

// ----------------------------------------------------------------------
/** 図2.3-1: 堰体の安定(滑動・転倒・底面の応力)。上流の面は鉛直、下流の面は斜め。幅 1 m あたり */
export const WEIR = {
  H: 5, // 堰の高さ(m)
  top: 2, // 天端の幅(m)
  B: 8, // 底面の幅(m)
  gc: 24, // コンクリートの単位体積重量(kN/m³)
  mu: 0.7, // 底面の摩擦係数
  lam: 0.5, // 排水・止水があるとき、上流の端の揚圧力 = λ × 静水圧
  kh: 0.15, // 地震時の水平震度(例の値)
};
const A1 = WEIR.top * WEIR.H; // 長方形の部分
const A2 = ((WEIR.B - WEIR.top) * WEIR.H) / 2; // 三角形の部分
export const WW = (A1 + A2) * WEIR.gc; // 自重 600 kN/m
/** 重心の、上流の端(かかと)からの距離と、底面からの高さ */
export const XG = (A1 * (WEIR.top / 2) + A2 * (WEIR.top + (WEIR.B - WEIR.top) / 3)) / (A1 + A2);
export const YG = (A1 * (WEIR.H / 2) + A2 * (WEIR.H / 3)) / (A1 + A2);

export function stability(h: number, drain: boolean, quake: boolean) {
  const { B, mu, kh } = WEIR;
  const lam = drain ? WEIR.lam : 1;
  const P = 0.5 * GW * h * h; // 静水圧の合力
  const yP = h / 3;
  const u0 = lam * GW * h; // かかとの揚圧力
  const U = 0.5 * u0 * B;
  const xU = B / 3; // かかとから
  const Hi = quake ? kh * WW : 0; // 自重の慣性力
  const Pd = quake ? (7 / 12) * kh * GW * h * h : 0; // 動水圧(ウェスターガード)
  const yPd = 0.4 * h;
  const Hsum = P + Hi + Pd;
  const V = WW - U;
  const Fs = (mu * V) / Hsum;
  // つま先(下流の端)まわりのモーメント
  const Mr = WW * (B - XG);
  const Mo = P * yP + U * (B - xU) + Hi * YG + Pd * yPd;
  const xr = (Mr - Mo) / V; // 合力の作用位置(つま先から)
  const e = B / 2 - xr; // 底面の中心からのずれ(正はつま先の側)
  const inThird = Math.abs(e) <= B / 6 + 1e-9;
  let qToe: number;
  let qHeel: number;
  if (inThird) {
    qToe = (V / B) * (1 + (6 * e) / B);
    qHeel = (V / B) * (1 - (6 * e) / B);
  } else if (e > 0) {
    qToe = (2 * V) / (3 * xr);
    qHeel = 0;
  } else {
    qHeel = (2 * V) / (3 * (B - xr));
    qToe = 0;
  }
  return { lam, P, yP, u0, U, xU, Hi, Pd, yPd, Hsum, V, Fs, Mr, Mo, xr, e, inThird, qToe, qHeel, FsNoU: (mu * WW) / Hsum };
}

// ----------------------------------------------------------------------
/** 図2.3-2: ゲートの主桁の配置(幅 b、水深 h、主桁 n 本) */
export const GATE = { b: 5 };
export function beams(h: number, n: number, equal: boolean) {
  const pos: number[] = [];
  for (let k = 1; k <= n; k++) {
    pos.push(equal ? ((2 * h) / (3 * Math.sqrt(n))) * (k ** 1.5 - (k - 1) ** 1.5) : ((k - 0.5) * h) / n);
  }
  // 受け持つ範囲: 隣の主桁との中点で分ける(等荷重の配置では、三角形の面積を n 等分する境目)
  const bnd = [0];
  for (let k = 1; k < n; k++) bnd.push(equal ? h * Math.sqrt(k / n) : (pos[k - 1] + pos[k]) / 2);
  bnd.push(h);
  const load = pos.map((_, k) => 0.5 * GW * (bnd[k + 1] ** 2 - bnd[k] ** 2) * GATE.b);
  const P = 0.5 * GW * h * h * GATE.b;
  return { pos, bnd, load, P, max: Math.max(...load) };
}

// ----------------------------------------------------------------------
/** 図2.3-3: ゲートから門柱へ(2 門のゲート、門柱 3 本) */
export function piers(h: number, bothClosed: boolean) {
  const P = 0.5 * GW * h * h * GATE.b; // 1 門のゲートの水圧の合力
  const R = P / 2; // 片側の戸当りへの反力
  const gates = [true, bothClosed];
  const Rp = [gates[0] ? R : 0, (gates[0] ? R : 0) + (gates[1] ? R : 0), gates[1] ? R : 0];
  const arm = h / 3;
  return { P, R, Rp, arm, M: Rp.map((r) => r * arm) };
}
