// A1-7 水理学の計算(図と本文の例はここから出す)。単位: m、s、kN、kPa。

export const GW = 9.8; // 水の単位体積重量 kN/m³
export const GG = 9.8; // 重力の加速度 m/s²

/** 円の面積 */
export const circle = (D: number) => (Math.PI * D * D) / 4;
/** 速度水頭 v²/2g */
export const vhead = (v: number) => (v * v) / (2 * GG);

/** 単元の例題: 内径 1.2 m の管に 2.0 m³/s */
export const PIPE_Q = 2.0;
export const PIPE_D = 1.2;

// ----------------------------------------------------------------------
/** 図7-1: 管の途中のしぼり(連続式とベルヌーイの式。損失は無視) */
export const VENTURI = { Q: PIPE_Q, D1: PIPE_D, p1: 10 /* 断面 1 の圧力水頭 m */ };
export function venturi(D2: number) {
  const { Q, D1, p1 } = VENTURI;
  const A1 = circle(D1);
  const A2 = circle(D2);
  const v1 = Q / A1;
  const v2 = Q / A2;
  const hv1 = vhead(v1);
  const hv2 = vhead(v2);
  const H = p1 + hv1; // 管の中心を高さの基準(z = 0)
  const p2 = H - hv2;
  return { A1, A2, v1, v2, hv1, hv2, H, p2 };
}

// ----------------------------------------------------------------------
/** 図7-2: 管路の損失(ダルシー・ワイスバッハの式。f と形状損失係数は例の値) */
export const PIPELINE = { Q: PIPE_Q, L: 1000, f: 0.02, ze: 0.5, zo: 1.0 };
export function pipeline(D: number) {
  const { Q, L, f, ze, zo } = PIPELINE;
  const A = circle(D);
  const v = Q / A;
  const hv = vhead(v);
  const hf = ((f * L) / D) * hv;
  const he = ze * hv;
  const ho = zo * hv;
  return { A, v, hv, hf, he, ho, total: hf + he + ho };
}

// ----------------------------------------------------------------------
/** 図7-3: 長方形の開水路(マニングの式) */
export const CHANNEL = { b: 3, I: 1 / 1000, n: 0.015 };
export function manning(h: number) {
  const { b, I, n } = CHANNEL;
  const A = b * h;
  const S = b + 2 * h;
  const R = A / S;
  const v = (1 / n) * R ** (2 / 3) * Math.sqrt(I);
  const Q = v * A;
  const Fr = v / Math.sqrt(GG * h);
  return { A, S, R, v, Q, Fr };
}

// ----------------------------------------------------------------------
/** 図7-4: 鉛直な壁の静水圧と、地震の時の動水圧(ウェスターガードの式) */
export function wallPressure(h: number, kh: number) {
  const P = 0.5 * GW * h * h;
  const yP = h / 3; // 底からの高さ
  const pBottom = GW * h;
  const Pd = (7 / 12) * kh * GW * h * h;
  const yPd = 0.4 * h; // 底からの高さ
  const pdBottom = (7 / 8) * kh * GW * h;
  return { P, yP, pBottom, Pd, yPd, pdBottom, M: P * yP, Md: Pd * yPd };
}
/** 深さ y(水面から)の動水圧 */
export const pd = (h: number, y: number, kh: number) => (7 / 8) * kh * GW * Math.sqrt(h * y);

// ----------------------------------------------------------------------
/** 図7-5: 上向きの浸透とボイリング(砂の試料。値は例の値) */
export const SEEP = { l: 1.0, gsat: 19, k: 1e-4, area: 1 };
export function seepage(dh: number) {
  const { l, gsat, k, area } = SEEP;
  const gsub = gsat - GW;
  const ic = gsub / GW;
  const i = dh / l;
  const sBottom = gsub * l - GW * dh; // 試料の底の有効応力(上向きの浸透)
  const q = k * i * area;
  return { gsub, ic, i, sBottom, q, Fs: i > 0 ? ic / i : Infinity };
}

// ----------------------------------------------------------------------
/** 図7-6: 堰の底面の揚圧力(排水孔の有無。排水孔で水圧の差を 1/3 に下げるのは例の値) */
export const WEIR = { B: 10, H2: 1, xd: 2, alpha: 1 / 3 };
export function uplift(H1: number, drain: boolean) {
  const { B, H2, xd, alpha } = WEIR;
  const u1 = GW * H1;
  const u2 = GW * H2;
  if (!drain) {
    const U = ((u1 + u2) / 2) * B;
    const x = (B * (2 * u2 + u1)) / (3 * (u1 + u2)); // 上流の端からの距離(台形の重心)
    return { u1, u2, ud: u1 + ((u2 - u1) * xd) / B, U, x, pts: [[0, u1], [B, u2]] as [number, number][] };
  }
  const ud = u2 + alpha * (u1 - u2);
  const U1 = ((u1 + ud) / 2) * xd;
  const U2 = ((ud + u2) / 2) * (B - xd);
  const x1 = (xd * (2 * ud + u1)) / (3 * (u1 + ud));
  const x2 = xd + ((B - xd) * (2 * u2 + ud)) / (3 * (ud + u2));
  const U = U1 + U2;
  return { u1, u2, ud, U, x: (U1 * x1 + U2 * x2) / U, pts: [[0, u1], [xd, ud], [B, u2]] as [number, number][] };
}
