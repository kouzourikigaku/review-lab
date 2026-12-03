// 土圧を詳しく見る図(A1-2 で作り、A1-5 土質力学・基礎工学 の図5-5 として使っている)。
// 壁の動きと土圧係数(土の要素の σv・σh、すべり面、モールの円、K と壁の動き)と、Ka・Kp をモール・クーロンの条件から導くポップアップ。
// 図の中の記号は SymT で包み、押すと説明が出る(2026-12-02 の方針)。
import { useRef, useState } from 'react';
import { C, Fig } from '../doc/ui.tsx';
import { DRAG_SVG, DragX, Grip } from '../ui/drag.tsx';
import { FitTex } from '../ui/Tex.tsx';
import { SymT, Val } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { Arrow } from './figsA11.tsx';
import { GS, k0, kOfMove, ka, kp } from './loads.ts';

const NAVY = '#1f2a44';
const SOIL = '#efe6d6';
/** 主働の側(受働の側は紫)。橙は引張に使うので、ここでは使わない */
const ACTIVE = C.teal;
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));

/**
 * 本文の要旨(A1-2 に一度書いた説明。A1-5 で文章にするときの下書き):
 * - 縦の応力 σv = γz は上の土の重さで決まり、壁が動いても変わらない。横の応力 σh は、土が横に伸び縮みできるかで変わる。動かなければ σh = K0 σv。
 * - 壁が離れると σh が下がり、縦と横の差が大きくなりすぎると斜めの面でずれて壊れる(くさび)。それ以上は下がらない = 主働(最小)。
 *   押し込むと σh が上がって σv を追い越し、土が斜め上へ押し上げられて壊れる = 受働(最大)。どちらも壊れる限界なので、モール・クーロンの条件から Ka・Kp が出る。
 * - 少し離れるだけで Ka 近くまで下がるが、Kp 近くまで上げるには数十倍の動きが要る。壁の動きの量で、どの土圧を使ってよいかが決まる。
 *   レビューでは、選んだ土圧と、許容する壁の変位がかみ合っているかを見る。
 * - 要る動きの量は文献で幅がある(主働は高さの 0.1〜0.4% 程度、受働は数% 以上)。出典を挙げずに幅で書き、曲線は模式と明記する。
 */

/** Ka・Kp の式の導き方(モール・クーロンの壊れる条件から) */
export const MOHR_DERIVE: Derivation = {
  title: '主働土圧係数 Ka と受働土圧係数 Kp の導き方',
  lines: [
    String.raw`\tau_f = \sigma \tan\varphi`,
    String.raw`\frac{\sigma_1 - \sigma_3}{2} = \frac{\sigma_1 + \sigma_3}{2}\sin\varphi`,
    String.raw`\frac{\sigma_3}{\sigma_1} = \frac{1 - \sin\varphi}{1 + \sin\varphi}`,
    String.raw`\text{主働}: \sigma_1 = \sigma_v,\ \sigma_3 = \sigma_h \ \Rightarrow\ K_a = \frac{\sigma_h}{\sigma_v} = \frac{1 - \sin\varphi}{1 + \sin\varphi}`,
    String.raw`\text{受働}: \sigma_1 = \sigma_h,\ \sigma_3 = \sigma_v \ \Rightarrow\ K_p = \frac{\sigma_h}{\sigma_v} = \frac{1 + \sin\varphi}{1 - \sin\varphi}`,
    String.raw`\varphi = 30^\circ:\ \sin\varphi = 0.5 \ \Rightarrow\ K_a = \frac{0.5}{1.5} = \frac{1}{3},\quad K_p = \frac{1.5}{0.5} = 3`,
  ],
  note: '1行目: 粘着力のない土(砂など)は、ある面の上で、ずらす応力 τ が「面を押す応力 σ × tan φ」に達するとずれて壊れる(摩擦と同じ形)。2行目: 土の一点の応力をモールの円(中心 (σ1+σ3)/2、半径 (σ1−σ3)/2)で表すと、円が 1行目の直線にちょうど触れるときが壊れる直前。中心から直線までの距離は 中心 × sin φ なので、これが半径に等しい。3行目: 2行目を σ3/σ1 について解く。4・5行目: 縦の σv は上の土の重さで決まり、壁が動いても変わらない。壁が離れると σh が下がり(σh が σ3)、押し込むと σh が上がって σv を追い越す(σh が σ1)。どちらも円が直線に触れたところで止まる。',
};

/** 壁の動きと土圧係数(壁をつかんで左右に動かす)。n = 図の番号 */
export function EarthMoveFig({ n }: { n: string }) {
  const [u, setU] = useState(0);
  const svg = useRef<SVGSVGElement>(null);
  const r = kOfMove(u);
  const Ka = ka(30);
  const K0 = k0(30);
  const Kp = kp(30);
  const setTo = (v: number) => setU(Math.min(1, Math.max(-1, Math.round(v * 20) / 20)));
  // --- 上: 壁と土(高さ H = 6 m を 120 px)
  const top = 40;
  const base = 160;
  const wx0 = 330; // 動く前の、壁の土側の面
  const SH = 50; // u = ±1 のときの壁の動き(px、大きく誇張)
  const wx = wx0 + SH * u;
  const z = 4; // 土の要素の深さ
  const sv = GS * z;
  const sh = r.K * sv;
  const ks = 0.4; // 1 kPa あたりの px(要素の矢印)
  const ex = 160;
  const ey = top + 20 * z;
  // くさび(主働 45°+φ/2 = 60°、受働 45°−φ/2 = 30°)
  const run = u >= 0 ? 120 / Math.tan((60 * Math.PI) / 180) : 120 / Math.tan((30 * Math.PI) / 180);
  const wedge = `M${wx},${base}L${wx},${top}L${wx - run},${top}Z`;
  // --- 中: モールの円
  const my = 334; // σ 軸
  const mx = 40;
  const kM = 0.95; // 1 kPa あたりの px
  const s1 = Math.max(sv, sh);
  const s3 = Math.min(sv, sh);
  const cM = (s1 + s3) / 2;
  const rM = (s1 - s3) / 2;
  const tanP = Math.tan((30 * Math.PI) / 180);
  const lineEnd = Math.min(420 / kM, 118 / kM / tanP);
  const touch = r.m > 0.97;
  // --- 下: K と壁の動き
  const gy0 = 388;
  const gy1 = 502;
  const xc = 300;
  const GX = (uu: number) => xc + (uu >= 0 ? 160 * uu : 220 * uu);
  const lg = (v: number) => Math.log10(v);
  const GY = (K: number) => gy1 - ((lg(K) - lg(0.25)) / (lg(4) - lg(0.25))) * (gy1 - gy0);
  const curve = Array.from({ length: 201 }, (_, i) => -1 + i / 100)
    .map((uu, i) => `${i ? 'L' : 'M'}${GX(uu).toFixed(1)},${GY(kOfMove(uu).K).toFixed(1)}`)
    .join('');
  const state =
    u === 0
      ? '静止: 壁が動かない。横の押す力は K0 倍。'
      : u > 0
        ? r.m > 0.97
          ? '主働状態: 背面の土がくさび形にずれ落ちる。これ以上離れても、土圧はほとんど下がらない。'
          : '主働の側へ: 土が横に伸びて、横に押す力が下がっていく。'
        : r.m > 0.97
          ? '受働状態: 前の土が大きなくさび形で押し上げられる。抵抗はほぼ最大。'
          : '受働の側へ: 土が横に縮み、押し返す力が上がっていく。ただし最大まで出すには大きな動きが要る。';
  const pct = (r.d * 100).toFixed(r.d < 0.01 ? 2 : 1);
  const dK: Derivation = {
    title: `いまの土圧係数 K = ${tn(r.K)}`,
    lines: [
      String.raw`\text{壁の動き} \div \text{壁の高さ} = ${pct}\ \%\ \ (${u >= 0 ? '土から離れる' : '土へ押し込む'})`,
      String.raw`K = ${tn(r.K)}\ \ (K_a = ${tn(Ka)} \le K \le K_p = ${tn(Kp)})`,
    ],
    note: 'K は、下のグラフの曲線から読む。曲線は形を見せるための模式で、主働は高さの 0.1〜0.4% 程度、受働は数% 以上の動きで限界に近づく、という目安に合わせた。必要な動きの量は、土の締まり具合や壁の動き方(平行に動くか、根元まわりに回るか)で変わり、文献によっても幅がある。',
  };
  const dSv: Derivation = {
    title: `縦の応力 σv = ${tn(sv)} kPa`,
    lines: [String.raw`\sigma_v = \gamma z = 18 \times ${z} = ${tn(sv)}\ \text{kPa}`],
    note: `深さ ${z} m の土の上に載っている土の重さ。壁が動いても変わらない。`,
  };
  const dSh: Derivation = {
    title: `横の応力 σh = ${tn(sh, 1)} kPa`,
    lines: [String.raw`\sigma_h = K \sigma_v = ${tn(r.K)} \times ${tn(sv)} = ${tn(sh, 1)}\ \text{kPa}`],
    note: '横の応力は縦の K 倍。K は壁の動きで変わる(いまの K は、K の値を押すと求め方が出る)。壁が受ける土圧は、この σh。',
  };
  const dK0: Derivation = {
    title: `静止土圧係数 K0 = ${tn(K0)}`,
    lines: [String.raw`K_0 = 1 - \sin\varphi = 1 - \sin 30^\circ = 1 - 0.5 = 0.5`],
    note: '正規圧密の土でよく使われる経験式(ヤーキーの式)。壊れる条件から出す Ka・Kp と違い、土が壊れていない状態の値なので、理論から1つには決まらない。過去に今より大きな荷重を受けた土(過圧密)では、1 を超えることもある。',
  };
  return (
    <Fig
      n={n}
      title="土圧係数は、壁の動きで変わる(主働・静止・受働)"
      caption="模式図。土は γ = 18 kN/m³、φ = 30° の砂(粘着力なし)、壁の高さ 6 m。壁の動きは大きく誇張して描いた。下のグラフは、縦軸が対数目盛で、横軸の縮尺は左右で違う(受働の側は主働の側の約 9 分の 1 に縮めた)。曲線の形と、限界に達するのに要る動きの量は目安で、土と壁の動き方で変わる。"
    >
      <p className="text-[13px] text-ink-dim">壁(○)か、下のグラフの点(○)をつかんで左右に動かす。点線の下線の数値は、押すと求め方が出る。</p>
      <svg ref={svg} viewBox="0 0 480 540" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="壁の動きと、土の応力・モールの円・土圧係数">
        {/* 土と壁 */}
        <rect x={20} y={top} width={wx - 20} height={base - top} fill={SOIL} />
        {Math.abs(u) > 0.001 && <path d={wedge} fill={u > 0 ? ACTIVE : C.violet} fillOpacity={0.08 + 0.22 * r.m} />}
        {r.m > 0.5 && <line x1={wx} y1={base} x2={wx - run} y2={top} stroke={u > 0 ? ACTIVE : C.violet} strokeWidth={2} strokeDasharray="6 4" />}
        {r.m > 0.5 && (
          <text x={u > 0 ? wx - run - 6 : wx - run / 2} y={top + 18} textAnchor={u > 0 ? 'end' : 'middle'} fontSize={12.5} fontWeight={700} fill={u > 0 ? ACTIVE : C.violet} style={halo}>
            {u > 0 ? 'すべり面 60°(45° + ' : 'すべり面 30°(45° − '}
            <SymT id="s_phi">φ</SymT>/2)
          </text>
        )}
        <line x1={20} y1={top} x2={wx} y2={top} stroke="#8a7a5c" strokeWidth={2} />
        <rect x={wx} y={top - 8} width={22} height={base - top + 8} fill="#cbd5e3" stroke={C.ink} strokeWidth={1.5} />
        <line x1={wx0} y1={top - 18} x2={wx0} y2={base + 4} stroke={C.dim} strokeDasharray="3 3" />
        <rect x={10} y={base} width={460} height={8} fill="#94a3b8" />
        <text x={wx0 - 6} y={base + 24} textAnchor="end" fontSize={12} fill={C.violet}>
          ← 押し込む
        </text>
        <text x={wx0 + 6} y={base + 24} fontSize={12} fill={ACTIVE}>
          離れる →
        </text>
        {/* 土の要素と、縦・横の応力 */}
        <rect x={ex - 10} y={ey - 10} width={20} height={20} fill="#fff" stroke={C.ink} strokeWidth={1.5} />
        <Arrow x1={ex} y1={ey - 12 - ks * sv} x2={ex} y2={ey - 12} color={NAVY} w={2.5} />
        <Arrow x1={ex} y1={ey + 12 + ks * sv} x2={ex} y2={ey + 12} color={NAVY} w={2.5} />
        {sh * ks > 4 && <Arrow x1={ex - 12 - ks * sh} y1={ey} x2={ex - 12} y2={ey} color={C.comp} w={2.5} />}
        {sh * ks > 4 && <Arrow x1={ex + 12 + ks * sh} y1={ey} x2={ex + 12} y2={ey} color={C.comp} w={2.5} />}
        <Val how={dSv} x={ex + 8} y={ey - 22} fontSize={13} fontWeight={700} fill={NAVY} style={halo}>
          <SymT id="s_sigv">σv</SymT> = {tn(sv)}
        </Val>
        <Val how={dSh} x={ex - 14} y={ey + 30} textAnchor="end" fontSize={13} fontWeight={700} fill={C.comp} style={halo}>
          <SymT id="s_sigh">σh</SymT> = {tn(sh, 1)}
        </Val>
        <text x={ex + 16} y={ey + 30} fontSize={11.5} fill={C.dim} style={halo}>
          深さ {z} m の土
        </text>
        {/* つかむ: 壁 */}
        <DragX svg={svg} hit={{ x: wx - 18, y: top - 34, w: 58, h: base - top + 34 }} onX={(px) => setTo((px - 11 - wx0) / SH)} onStep={(dd) => setTo(u + dd * 0.05)} label="壁の動き" valueText={`${u >= 0 ? '離れる' : '押し込む'} ${pct}%`}>
          <Grip x={wx + 11} y={top - 20} color={C.violet} r={10} />
        </DragX>

        {/* モールの円 */}
        <text x={mx} y={my - 128} fontSize={13} fontWeight={700} fill={C.ink}>
          モールの円(土の一点の応力)
        </text>
        <line x1={mx} y1={my} x2={470} y2={my} stroke={C.axis} />
        <line x1={mx} y1={my} x2={mx} y2={my - 120} stroke={C.axis} />
        <text x={466} y={my + 15} textAnchor="end" fontSize={12} fill={C.dim}>
          <SymT id="s_sig">σ</SymT>
        </text>
        <text x={mx - 6} y={my - 108} textAnchor="end" fontSize={12} fill={C.dim}>
          <SymT id="s_tauf">τ</SymT>
        </text>
        <line x1={mx} y1={my} x2={mx + kM * lineEnd} y2={my - kM * lineEnd * tanP} stroke={C.red} strokeWidth={2} />
        <Val how={MOHR_DERIVE} x={mx + kM * lineEnd - 4} y={my - kM * lineEnd * tanP + 16} textAnchor="end" fontSize={12} fontWeight={700} fill={C.red} style={halo}>
          壊れる線 <SymT id="s_tauf">τ</SymT> = <SymT id="s_sig">σ</SymT> tan <SymT id="s_phi">φ</SymT>
        </Val>
        <path d={`M${mx + kM * (cM - rM)},${my}A${kM * rM},${kM * rM} 0 0 1 ${mx + kM * (cM + rM)},${my}`} fill={touch ? C.red : C.violet} fillOpacity={0.08} stroke={touch ? C.red : C.violet} strokeWidth={2} />
        <circle cx={mx + kM * sv} cy={my} r={4.5} fill={NAVY} />
        <circle cx={mx + kM * sh} cy={my} r={4.5} fill={C.comp} />
        <text x={mx + kM * sv} y={my + 16} textAnchor="middle" fontSize={12} fontWeight={700} fill={NAVY}>
          <SymT id="s_sigv">σv</SymT>
        </text>
        <text x={mx + kM * sh} y={my + 16} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.comp}>
          <SymT id="s_sigh">σh</SymT>
        </text>
        <text x={470} y={my - 108} textAnchor="end" fontSize={12} fontWeight={700} fill={touch ? C.red : C.dim}>
          {touch ? '円が線に触れた = 土が壊れる' : '円が線に触れていない = まだ壊れない'}
        </text>

        {/* K と壁の動き */}
        <text x={mx} y={gy0 - 14} fontSize={13} fontWeight={700} fill={C.ink}>
          土圧係数 <SymT id="s_K">K</SymT> と、壁の動き(壁の高さに対する割合)
        </text>
        <line x1={GX(-1)} y1={gy1} x2={GX(1)} y2={gy1} stroke={C.axis} />
        <line x1={xc} y1={gy0} x2={xc} y2={gy1} stroke={C.axis} strokeDasharray="3 3" />
        {(
          [
            [Ka, 'Ka', ACTIVE, MOHR_DERIVE],
            [K0, 'K0', NAVY, dK0],
            [Kp, 'Kp', C.violet, MOHR_DERIVE],
          ] as const
        ).map(([v, nm, col, how]) => (
          <g key={nm}>
            <line x1={GX(-1)} y1={GY(v)} x2={GX(1)} y2={GY(v)} stroke={col} strokeOpacity={0.4} strokeDasharray="4 3" />
            <Val how={how} x={GX(-1) - 26} y={GY(v) + 4} textAnchor="end" fontSize={12} fontWeight={700} fill={col}>
              <SymT id={`s_${nm}`}>{nm}</SymT> = {nm === 'Ka' ? '1/3' : tn(v)}
            </Val>
          </g>
        ))}
        <path d={curve} fill="none" stroke={C.ink} strokeWidth={2} />
        {[2, 4, 6].map((q) => (
          <text key={q} x={GX(-q / 6)} y={gy1 + 14} textAnchor="middle" fontSize={11} fill={C.dim}>
            {q}%
          </text>
        ))}
        {[0.2, 0.4].map((q) => (
          <text key={q} x={GX(q / 0.5)} y={gy1 + 14} textAnchor="middle" fontSize={11} fill={C.dim}>
            {q}%
          </text>
        ))}
        <text x={xc} y={gy1 + 14} textAnchor="middle" fontSize={11} fill={C.dim}>
          0
        </text>
        <text x={GX(-0.5)} y={gy1 + 28} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.violet}>
          ← 土へ押し込む(受働の側)
        </text>
        <text x={GX(0.5)} y={gy1 + 28} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={ACTIVE}>
          土から離れる(主働の側)→
        </text>
        <DragX svg={svg} hit={{ x: GX(u) - 22, y: GY(r.K) - 22, w: 44, h: 44 }} onX={(px) => setTo(px >= xc ? (px - xc) / 160 : (px - xc) / 220)} onStep={(dd) => setTo(u + dd * 0.05)} label="壁の動き(グラフの点)" valueText={`K = ${tn(r.K)}`}>
          <Grip x={GX(u)} y={GY(r.K)} color={C.ink} r={9} />
        </DragX>
        <Val how={dK} x={GX(u) + (u > 0.4 ? -14 : 14)} y={GY(r.K) + (r.K > 1.5 ? 26 : -12)} textAnchor={u > 0.4 ? 'end' : 'start'} fontSize={14} fontWeight={700} fill={C.ink} style={halo}>
          <SymT id="s_K">K</SymT> = {tn(r.K)}
        </Val>
      </svg>
      <p className="mt-1 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed">
        <b>{state}</b>
      </p>
      <div className="mt-1.5 space-y-0.5 rounded-lg bg-studio-800 px-3 py-2 text-[15px]">
        <FitTex>{String.raw`\sigma_v = \gamma z = 18 \times ${z} = ${tn(sv)}\ \text{kPa}\ \ (\text{変わらない})`}</FitTex>
        <FitTex>{String.raw`\sigma_h = K \sigma_v = ${tn(r.K)} \times ${tn(sv)} = ${tn(sh, 1)}\ \text{kPa}`}</FitTex>
      </div>
    </Fig>
  );
}

