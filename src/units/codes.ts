// B1-2 適用法令・基準・版の確認(図と本文の例はここから出す)。値は説明用の例。

// ----------------------------------------------------------------------
/** 図B1.2-2: ランキンの主働土圧係数(背面の地表面が角度 β で傾くとき)。β = 0 で (1 − sin φ)/(1 + sin φ) */
export const RET = { H: 5, gamma: 18, phi: 30 }; // 壁の高さ(m)・土の単位体積重量(kN/m³)・内部摩擦角(度)
const rad = (d: number) => (d * Math.PI) / 180;
export function kaSlope(betaDeg: number, phiDeg = RET.phi) {
  const cb = Math.cos(rad(betaDeg));
  const cp = Math.cos(rad(phiDeg));
  const r = Math.sqrt(cb * cb - cp * cp);
  return (cb * (cb - r)) / (cb + r);
}
/** 主働土圧の合力 Pa = ½ Ka γ H²(壁の幅 1 m あたり、kN/m)。向きは地表面に平行 */
export function paOf(ka: number, c = RET) {
  return 0.5 * ka * c.gamma * c.H * c.H;
}
export function slopeCase(betaDeg: number) {
  const ka0 = kaSlope(0);
  const ka = kaSlope(betaDeg);
  return { ka0, ka, pa0: paOf(ka0), pa: paOf(ka), ratio: ka / ka0 };
}

// ----------------------------------------------------------------------
/** 図B1.2-1: 引用を条文まで追う(段ごとの確かめの結果) */
export type Mark = 'ok' | 'ng' | 'warn';
export interface TraceStep {
  name: string;
  text: string;
  mark: Mark;
}
export type CiteCase = 'ok' | 'old' | 'range' | 'borrow';
export const CITE_NAME: Record<CiteCase, string> = { ok: '正しく引用', old: '旧版を使った', range: '適用条件の外', borrow: '準用の理由がない' };
export const TRACE: Record<CiteCase, TraceStep[]> = {
  ok: [
    { name: '計算書の照査', text: '鉄筋コンクリートの床版の曲げの照査(常時)。', mark: 'ok' },
    { name: '引用した基準・版', text: '道路橋示方書・同解説 平成 29 年版(該当の編・条まで書かれている)。', mark: 'ok' },
    { name: '仕様書の指定', text: '特記仕様書: 道路橋示方書 平成 29 年版。引用と一致する。', mark: 'ok' },
    { name: '条文の適用条件', text: 'その条が対象とする部材の種類と荷重の状態(鉄筋コンクリートの床版・常時)。', mark: 'ok' },
    { name: 'この構造物の条件', text: '鉄筋コンクリートの床版で、照査は常時の荷重の組合せ。条件に合う。', mark: 'ok' },
  ],
  old: [
    { name: '計算書の照査', text: '鋼桁の断面の照査。', mark: 'ok' },
    { name: '引用した基準・版', text: '道路橋示方書 平成 24 年版(許容応力度法)。', mark: 'ok' },
    { name: '仕様書の指定', text: '特記仕様書は平成 29 年版(部分係数を用いる設計法)を指定。版が違う。設計の体系そのものが違うので、係数だけ差し替えても直らない。', mark: 'ng' },
    { name: '条文の適用条件', text: '旧版の条文は、旧版の荷重・係数の体系の中で使う前提。新しい版の荷重の組合せと混ぜて使えない。旧版を使う理由(既設の当初設計との比べなど)も書かれていない。', mark: 'ng' },
    { name: 'この構造物の条件', text: 'どの照査に旧版を使ったか(全体か一部か)を確かめ、理由がなければ指摘する。理由があれば、両版の結果の差と、どちらで判定するかを協議で決める。', mark: 'warn' },
  ],
  range: [
    { name: '計算書の照査', text: '擁壁の安定の照査。主働土圧を求める。', mark: 'ok' },
    { name: '引用した基準・版', text: '土圧の式: ランキンの式 Ka = (1 − sin φ)/(1 + sin φ)。', mark: 'ok' },
    { name: '仕様書の指定', text: '仕様書の指定する指針の、土圧の考え方と矛盾しない。', mark: 'ok' },
    { name: '条文の適用条件', text: 'この式は、背面の地表面が水平・壁の背面が鉛直で滑らか、を前提にする。', mark: 'ok' },
    { name: 'この構造物の条件', text: '背面の地表面は 20° の傾斜(盛土ののり面)。前提に合わない。土圧を小さく見積もる(図B1.2-2)。', mark: 'ng' },
  ],
  borrow: [
    { name: '計算書の照査', text: '農業用の開水路の側壁の照査。', mark: 'ok' },
    { name: '引用した基準・版', text: '道路の擁壁の指針を準用(版は書かれている)。', mark: 'warn' },
    { name: '仕様書の指定', text: '仕様書は、水路の設計基準を指定。道路の指針の準用は指定にない。', mark: 'warn' },
    { name: '条文の適用条件', text: '準用の理由(水路の基準にない照査を補う、など)と、準用する範囲(どの条か)が書かれていない。', mark: 'ng' },
    { name: 'この構造物の条件', text: '水路の側壁は、内側の水圧・空水時と満水時の荷重の組合せがあり、道路の擁壁と条件が違う(A2-4)。準用の範囲と、違う条件の扱いを示させる。', mark: 'warn' },
  ],
};
