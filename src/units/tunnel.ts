// A2-4 水路・トンネルの計算(図と本文の例はここから出す)。寸法・係数は説明用の例。

export const GW = 9.8;

// ----------------------------------------------------------------------
/** 図2.4-1: 圧力水路の覆工(薄肉の円筒とみなす) */
export const PIPE = { r: 1500, t: 300, ft: 2.5 }; // 半径 mm、厚さ mm、コンクリートの引張強度(例の値)N/mm²
/** p: 内水圧(N/mm²)、share: 地山が受け持つ割合 */
export function hoop(p: number, share: number) {
  const N = p * PIPE.r * (1 - share); // N/mm(= kN/m)
  const sig = N / PIPE.t;
  const head = (p * 1000) / GW; // 水頭(m)
  return { N, sig, head, crack: sig >= PIPE.ft };
}

// ----------------------------------------------------------------------
/** 図2.4-2: テルツァギの緩み土圧(粘着力 0、上載荷重 0、K = 1) */
export const LOOSE = { R0: 3, phi: 30, gamma: 18, K: 1 };
const rad = (d: number) => (d * Math.PI) / 180;
export const B1 = LOOSE.R0 / Math.tan((Math.PI / 4 + rad(LOOSE.phi) / 2) / 2);
export const Ktan = LOOSE.K * Math.tan(rad(LOOSE.phi));
export function loosen(H: number) {
  const x = (Ktan * H) / B1;
  const sv = ((LOOSE.gamma * B1) / Ktan) * (1 - Math.exp(-x));
  const full = LOOSE.gamma * H;
  return { sv, full, ratio: sv / full, x, limit: (LOOSE.gamma * B1) / Ktan };
}

// ----------------------------------------------------------------------
/** 図2.4-3: 開水路の側壁(片持ちの壁。幅 1 m あたり) */
export const WALL = { H: 3, Ka: 1 / 3, gamma: 18 };
/** hw: 内側の水深、soil: 背面に土があるか */
export function wall(hw: number, soil: boolean) {
  const { H, Ka, gamma } = WALL;
  const Ps = soil ? 0.5 * Ka * gamma * H * H : 0; // 土圧の合力(内側へ押す)
  const Ms = (Ps * H) / 3;
  const Pw = 0.5 * GW * hw * hw; // 内水圧の合力(外側へ押す)
  const Mw = (Pw * hw) / 3;
  const M = Ms - Mw; // 正: 土の側(外の面)が引張
  return { Ps, Ms, Pw, Mw, M };
}
