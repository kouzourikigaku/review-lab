import { useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DRAG_SVG, DragX, Grip } from '../ui/drag.tsx';
import { FitTex } from '../ui/Tex.tsx';
import { Val } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { Arrow } from './figsA11.tsx';
import { GC, GS, GW, boxWeight, combos, k0, kOfMove, ka, kp, needStrength, triPressure, uplift } from './loads.ts';

const NAVY = '#1f2a44';
const WATER = '#0b6fc2';
const SOIL = '#efe6d6';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
/** 式の中の数(小数2桁まで、末尾の 0 は省く) */
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
/** 縦に動かす図: 図の上ではページを縦にスクロールさせない(つかんだ物を上下に動かすため) */
const DRAG_SVG_Y = { touchAction: 'pinch-zoom' } as const;

/** 決まった種から作る、毎回同じ乱数(模式図の揺らぎ用) */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

/** 図2-1: 荷重の大きさの時間変化(模式図) */
export function LoadTimeFig() {
  const x0 = 142;
  const x1 = 470;
  const n = 170;
  const rows: [string, string, number[]][] = (() => {
    const r1 = rng(7);
    const r2 = rng(11);
    const live: number[] = [];
    let v = 0.35;
    for (let i = 0; i < n; i++) {
      if (i % 12 === 0) v = 0.15 + 0.45 * r1();
      live.push(v);
    }
    const wind = Array.from({ length: n }, (_, i) => {
      const gust = 0.08 + 0.18 * r2() * r2();
      const storm = Math.exp(-(((i - 118) / 4) ** 2)) * 0.75;
      return Math.min(1, gust + storm);
    });
    const quake = Array.from({ length: n }, (_, i) => {
      const t = i - 80;
      return t >= 0 && t < 9 ? Math.abs(Math.sin(t * 1.9)) * Math.exp(-t / 4) * 1.0 : 0;
    });
    return [
      ['固定荷重', 'いつも同じ', Array(n).fill(0.6)],
      ['活荷重', '使われ方で変わる', live],
      ['風荷重', 'まれに大きくなる', wind],
      ['地震の荷重', 'まれ・短い・大きい', quake],
    ];
  })();
  const H = 58;
  return (
    <Fig n="2-1" title="荷重の大きさは、時間とともにどう変わるか" caption="模式図(縦の大きさは荷重どうしで比べられない)。固定荷重は一定、活荷重は使われ方で変わる。風や地震は、ふだんは小さい(地震は 0)が、まれに短い間だけ大きくなる。この性質の違いが、組合せ方と係数の違いになる。">
      <svg viewBox="0 0 480 290" className="w-full" role="img" aria-label="4つの荷重の時間変化">
        {rows.map(([name, note, ys], k) => {
          const base = 14 + k * 66 + H;
          const d = ys.map((y, i) => `${i ? 'L' : 'M'}${(x0 + ((x1 - x0) * i) / (n - 1)).toFixed(1)},${(base - y * (H - 6)).toFixed(1)}`).join('');
          return (
            <g key={name}>
              <text x={4} y={base - 30} fontSize={15} fontWeight={700} fill={C.ink}>
                {name}
              </text>
              <text x={4} y={base - 12} fontSize={11.5} fill={C.dim}>
                {note}
              </text>
              <line x1={x0} y1={base} x2={x1} y2={base} stroke={C.axis} strokeWidth={1} />
              <path d={d} fill="none" stroke={NAVY} strokeWidth={2} />
            </g>
          );
        })}
        <text x={(x0 + x1) / 2} y={284} textAnchor="middle" fontSize={13} fill={C.dim}>
          時間(数十年の間)→
        </text>
      </svg>
    </Fig>
  );
}

type WallMode = 'water' | 'ka' | 'k0';

/** 図2-2: 壁にかかる水圧・土圧(水面・地表面をつかんで上下に動かす) */
export function WallPressureFig() {
  const [mode, setMode] = useState<WallMode>('water');
  const [h, setH] = useState(4);
  const svg = useRef<SVGSVGElement>(null);
  const base = 296; // 壁の根元
  const km = 40; // 1 m あたりの px
  const kp = 3; // 1 kPa あたりの px
  const wallX = 330;
  const top = base - km * h;
  const K = mode === 'water' ? 1 : mode === 'ka' ? ka(30) : k0(30);
  const g = mode === 'water' ? GW : GS;
  const r = triPressure(K * g, h);
  const setTo = (v: number) => setH(Math.min(6, Math.max(1, Math.round(v * 2) / 2)));
  const isWater = mode === 'water';
  const arrows = Array.from({ length: Math.floor(h / 0.5) }, (_, i) => (i + 1) * 0.5);
  const kName = mode === 'ka' ? 'K_a' : 'K_0';
  const dP: Derivation = isWater
    ? {
        title: `底の水圧 p = ${tn(r.p, 1)} kPa`,
        lines: [String.raw`p = \gamma_w h`, String.raw`= 9.8 \times ${tn(h)} = ${tn(r.p, 1)}\ \text{kPa}`],
        note: `深さ ${tn(h)} m の水は、その上にある水の重さで押される。底が 1 m² の水の柱の重さは 9.8 × ${tn(h)} kN なので、1 m² あたり ${tn(r.p, 1)} kN(= kPa)。水の圧力は向きによらず同じ大きさなので、壁を横に押す圧力もこの値。`,
      }
    : {
        title: `底の土圧 p = ${tn(r.p, 1)} kPa`,
        lines: [
          String.raw`\sigma_v = \gamma h = 18 \times ${tn(h)} = ${tn(GS * h, 1)}\ \text{kPa}`,
          String.raw`p = ${kName}\,\sigma_v = ${tn(K, 3)} \times ${tn(GS * h, 1)} = ${tn(r.p, 1)}\ \text{kPa}`,
        ],
        note: `1行目: 深さ ${tn(h)} m の土は、上の土の重さで縦に押される(σv)。2行目: 土が横に押す強さは、縦の ${kName === 'K_a' ? 'Ka' : 'K0'} 倍しかない。水と違い、土は粒どうしの摩擦で自分を支えるため。K の値は、壁が動くかどうかで変わる(図2-3)。`,
      };
  const dPP: Derivation = {
    title: `合力 P = ${tn(r.P, 1)} kN/m と、その高さ h/3`,
    lines: [
      String.raw`P = \frac{1}{2} \times p \times h`,
      String.raw`= \frac{1}{2} \times ${tn(r.p, 1)} \times ${tn(h)} = ${tn(r.P, 1)}\ \text{kN/m}`,
      String.raw`\frac{h}{3} = \frac{${tn(h)}}{3} = ${tn(h / 3)}\ \text{m}\ \ (\text{底から})`,
    ],
    note: '圧力は深さに比例するので、分布は三角形になる。合力は三角形の面積(底 p × 高さ h ÷ 2)で、奥行き 1 m あたりの力(kN/m)。合力が働く高さは三角形の重心で、底から h/3。上から 2h/3 ではなく、底に近い側に寄る。',
  };
  return (
    <Fig
      n="2-2"
      title="壁にかかる水圧・土圧は、深さに比例する"
      caption={
        <>
          壁の奥行き 1 m あたり。水の単位体積重量 γw = 9.8 kN/m³、土は γ = 18 kN/m³・内部摩擦角 φ = 30°(主働 Ka = 1/3、静止 K0 = 0.5)。紺の矢印の長さは圧力の強さに比例する(水圧と土圧で同じ縮尺)。紫の矢印は合力の位置を示す(長さは縮尺外)。土は乾いた土として描いた。地下水があれば、土圧とは別に水圧も足す。
        </>
      }
    >
      <Seg
        value={mode}
        options={[
          ['water', '水圧'],
          ['ka', '土圧(主働)'],
          ['k0', '土圧(静止)'],
        ]}
        onChange={setMode}
      />
      <p className="mt-2 text-[13px] text-ink-dim">{isWater ? '水面' : '地表面'}(○)をつかんで上下に動かすと、深さ h が変わる。</p>
      <svg ref={svg} viewBox="0 0 480 312" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="壁と、水圧・土圧の分布">
        {/* 水・土 */}
        <rect x={30} y={top} width={wallX - 30} height={base - top} fill={isWater ? WATER : SOIL} fillOpacity={isWater ? 0.12 : 1} />
        {!isWater &&
          Array.from({ length: 30 }, (_, i) => (
            <circle key={i} cx={40 + ((i * 53) % 280)} cy={top + 8 + ((i * 37) % Math.max(10, base - top - 14))} r={1.6} fill="#b9a988" />
          ))}
        <line x1={30} y1={top} x2={wallX} y2={top} stroke={isWater ? WATER : '#8a7a5c'} strokeWidth={2} />
        {/* 壁と底 */}
        <rect x={wallX} y={base - km * 6.4} width={22} height={km * 6.4} fill="#cbd5e3" stroke={C.ink} strokeWidth={1.5} />
        <rect x={20} y={base} width={400} height={10} fill="#94a3b8" />
        {/* 圧力の分布(三角形)と矢印 */}
        <path d={`M${wallX},${top}L${wallX - kp * r.p},${base}L${wallX},${base}Z`} fill={NAVY} fillOpacity={0.12} stroke={NAVY} strokeWidth={1.5} />
        {arrows.map((z) => (
          <Arrow key={z} x1={wallX - kp * K * g * z} y1={top + km * z} x2={wallX - 1} y2={top + km * z} color={NAVY} w={1.6} />
        ))}
        <Val how={dP} x={wallX - kp * r.p - 6} y={base - 8} textAnchor="end" fontSize={15} fill={NAVY} fontWeight={700} style={halo}>
          p = {tn(r.p, 1)} kPa
        </Val>
        {/* 合力 */}
        <Arrow x1={wallX - 92} y1={base - km * r.z} x2={wallX - 2} y2={base - km * r.z} color={C.violet} w={3.5} dash="6 4" />
        <Val how={dPP} x={wallX - 96} y={base - km * r.z - 8} fontSize={15} fill={C.violet} fontWeight={700} style={halo}>
          合力 P = {tn(r.P, 1)} kN/m
        </Val>
        {/* 寸法: h と h/3 */}
        <g stroke={C.violet} strokeWidth={1.2}>
          <line x1={392} y1={top} x2={392} y2={base} />
          <line x1={386} y1={top} x2={398} y2={top} />
          <line x1={386} y1={base} x2={398} y2={base} />
          <line x1={366} y1={base - km * r.z} x2={366} y2={base} />
          <line x1={360} y1={base - km * r.z} x2={372} y2={base - km * r.z} />
        </g>
        <text x={402} y={(top + base) / 2 + 5} fontSize={15} fill={C.violet} fontWeight={700}>
          h = {tn(h)} m
        </text>
        <Val how={dPP} x={402} y={base - (km * r.z) / 2 + 22} fontSize={13} fill={C.violet}>
          h/3
        </Val>
        {/* つかむ: 水面・地表面 */}
        <DragX
          svg={svg}
          axis="y"
          hit={{ x: 30, y: top - 18, w: wallX - 30, h: 36 }}
          onX={(py) => setTo((base - py) / km)}
          onStep={(d) => setTo(h + d * 0.5)}
          label={isWater ? '水の深さ' : '土の高さ'}
          valueText={`${h} m`}
        >
          <Grip x={80} y={top} color={isWater ? WATER : '#8a7a5c'} dir="y" />
          <text x={98} y={top - 8} fontSize={14} fill={C.ink} fontWeight={700} style={halo}>
            {isWater ? '水面' : '地表面'}
          </text>
        </DragX>
      </svg>
      <div className="mt-2 space-y-0.5 rounded-lg bg-studio-800 px-3 py-2 text-[15px]">
        {isWater ? (
          <>
            <FitTex>{String.raw`p = \gamma_w h = 9.8 \times ${tn(h)} = ${tn(r.p)}\ \text{kPa}`}</FitTex>
            <FitTex>{String.raw`P = \frac{\gamma_w h^2}{2} = \frac{9.8 \times ${tn(h)}^2}{2} = ${tn(r.P)}\ \text{kN/m}`}</FitTex>
          </>
        ) : (
          <>
            <FitTex>{String.raw`p = ${kName}\,\gamma h = ${tn(K, 3)} \times 18 \times ${tn(h)} = ${tn(r.p)}\ \text{kPa}`}</FitTex>
            <FitTex>{String.raw`P = \frac{${kName}\,\gamma h^2}{2} = \frac{${tn(K, 3)} \times 18 \times ${tn(h)}^2}{2} = ${tn(r.P)}\ \text{kN/m}`}</FitTex>
          </>
        )}
        <FitTex>{String.raw`M = P \times \frac{h}{3} = ${tn(r.P)} \times ${tn(h / 3)} = ${tn(r.M, 1)}\ \text{kN·m/m}\ \ (\text{壁の根元の曲げ})`}</FitTex>
      </div>
    </Fig>
  );
}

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

/** 図2-3: 壁の動きと土圧係数(壁をつかんで左右に動かす) */
export function EarthMoveFig() {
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
  const xc = 290;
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
      n="2-3"
      title="土圧係数は、壁の動きで変わる(主働・静止・受働)"
      caption="模式図。土は γ = 18 kN/m³、φ = 30° の砂(粘着力なし)、壁の高さ 6 m。壁の動きは大きく誇張して描いた。下のグラフは、縦軸が対数目盛で、横軸の縮尺は左右で違う(受働の側は主働の側の約 9 分の 1 に縮めた)。曲線の形と、限界に達するのに要る動きの量は目安で、土と壁の動き方で変わる。"
    >
      <p className="text-[13px] text-ink-dim">壁(○)か、下のグラフの点(○)をつかんで左右に動かす。点線の下線の数値は、押すと求め方が出る。</p>
      <svg ref={svg} viewBox="0 0 480 540" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="壁の動きと、土の応力・モールの円・土圧係数">
        {/* 土と壁 */}
        <rect x={20} y={top} width={wx - 20} height={base - top} fill={SOIL} />
        {Math.abs(u) > 0.001 && <path d={wedge} fill={u > 0 ? C.orange : C.violet} fillOpacity={0.08 + 0.22 * r.m} />}
        {r.m > 0.5 && <line x1={wx} y1={base} x2={wx - run} y2={top} stroke={u > 0 ? C.orange : C.violet} strokeWidth={2} strokeDasharray="6 4" />}
        {r.m > 0.5 && (
          <text x={u > 0 ? wx - run - 6 : wx - run / 2} y={top + 18} textAnchor={u > 0 ? 'end' : 'middle'} fontSize={12.5} fontWeight={700} fill={u > 0 ? C.orange : C.violet} style={halo}>
            {u > 0 ? 'すべり面 60°(45° + φ/2)' : 'すべり面 30°(45° − φ/2)'}
          </text>
        )}
        <line x1={20} y1={top} x2={wx} y2={top} stroke="#8a7a5c" strokeWidth={2} />
        <rect x={wx} y={top - 8} width={22} height={base - top + 8} fill="#cbd5e3" stroke={C.ink} strokeWidth={1.5} />
        <line x1={wx0} y1={top - 18} x2={wx0} y2={base + 4} stroke={C.dim} strokeDasharray="3 3" />
        <rect x={10} y={base} width={460} height={8} fill="#94a3b8" />
        <text x={wx0 - 6} y={base + 24} textAnchor="end" fontSize={12} fill={C.violet}>
          ← 押し込む
        </text>
        <text x={wx0 + 6} y={base + 24} fontSize={12} fill={C.orange}>
          離れる →
        </text>
        {/* 土の要素と、縦・横の応力 */}
        <rect x={ex - 10} y={ey - 10} width={20} height={20} fill="#fff" stroke={C.ink} strokeWidth={1.5} />
        <Arrow x1={ex} y1={ey - 12 - ks * sv} x2={ex} y2={ey - 12} color={NAVY} w={2.5} />
        <Arrow x1={ex} y1={ey + 12 + ks * sv} x2={ex} y2={ey + 12} color={NAVY} w={2.5} />
        {sh * ks > 4 && <Arrow x1={ex - 12 - ks * sh} y1={ey} x2={ex - 12} y2={ey} color={C.orange} w={2.5} />}
        {sh * ks > 4 && <Arrow x1={ex + 12 + ks * sh} y1={ey} x2={ex + 12} y2={ey} color={C.orange} w={2.5} />}
        <Val how={dSv} x={ex + 8} y={ey - 22} fontSize={13} fontWeight={700} fill={NAVY} style={halo}>
          σv = {tn(sv)}
        </Val>
        <Val how={dSh} x={ex - 14} y={ey + 30} textAnchor="end" fontSize={13} fontWeight={700} fill={C.orange} style={halo}>
          σh = {tn(sh, 1)}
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
          σ
        </text>
        <text x={mx - 6} y={my - 108} textAnchor="end" fontSize={12} fill={C.dim}>
          τ
        </text>
        <line x1={mx} y1={my} x2={mx + kM * lineEnd} y2={my - kM * lineEnd * tanP} stroke={C.red} strokeWidth={2} />
        <Val how={MOHR_DERIVE} x={mx + kM * lineEnd - 4} y={my - kM * lineEnd * tanP + 16} textAnchor="end" fontSize={12} fontWeight={700} fill={C.red} style={halo}>
          壊れる線 τ = σ tan φ
        </Val>
        <path d={`M${mx + kM * (cM - rM)},${my}A${kM * rM},${kM * rM} 0 0 1 ${mx + kM * (cM + rM)},${my}`} fill={touch ? C.red : C.violet} fillOpacity={0.08} stroke={touch ? C.red : C.violet} strokeWidth={2} />
        <circle cx={mx + kM * sv} cy={my} r={4.5} fill={NAVY} />
        <circle cx={mx + kM * sh} cy={my} r={4.5} fill={C.orange} />
        <text x={mx + kM * sv} y={my + 16} textAnchor="middle" fontSize={12} fontWeight={700} fill={NAVY}>
          σv
        </text>
        <text x={mx + kM * sh} y={my + 16} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.orange}>
          σh
        </text>
        <text x={470} y={my - 108} textAnchor="end" fontSize={12} fontWeight={700} fill={touch ? C.red : C.dim}>
          {touch ? '円が線に触れた = 土が壊れる' : '円が線に触れていない = まだ壊れない'}
        </text>

        {/* K と壁の動き */}
        <text x={mx} y={gy0 - 14} fontSize={13} fontWeight={700} fill={C.ink}>
          土圧係数 K と、壁の動き(壁の高さに対する割合)
        </text>
        <line x1={GX(-1)} y1={gy1} x2={GX(1)} y2={gy1} stroke={C.axis} />
        <line x1={xc} y1={gy0} x2={xc} y2={gy1} stroke={C.axis} strokeDasharray="3 3" />
        {(
          [
            [Ka, 'Ka', C.orange, MOHR_DERIVE],
            [K0, 'K0', NAVY, dK0],
            [Kp, 'Kp', C.violet, MOHR_DERIVE],
          ] as const
        ).map(([v, nm, col, how]) => (
          <g key={nm}>
            <line x1={GX(-1)} y1={GY(v)} x2={GX(1)} y2={GY(v)} stroke={col} strokeOpacity={0.4} strokeDasharray="4 3" />
            <Val how={how} x={GX(-1) - 4} y={GY(v) + 4} textAnchor="end" fontSize={12} fontWeight={700} fill={col}>
              {nm} = {nm === 'Ka' ? '1/3' : tn(v)}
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
        <text x={GX(0.5)} y={gy1 + 28} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.orange}>
          土から離れる(主働の側)→
        </text>
        <DragX svg={svg} hit={{ x: GX(u) - 22, y: GY(r.K) - 22, w: 44, h: 44 }} onX={(px) => setTo(px >= xc ? (px - xc) / 160 : (px - xc) / 220)} onStep={(dd) => setTo(u + dd * 0.05)} label="壁の動き(グラフの点)" valueText={`K = ${tn(r.K)}`}>
          <Grip x={GX(u)} y={GY(r.K)} color={C.ink} r={9} />
        </DragX>
        <Val how={dK} x={GX(u) + (u > 0.4 ? -14 : 14)} y={GY(r.K) + (r.K > 1.5 ? 26 : -12)} textAnchor={u > 0.4 ? 'end' : 'start'} fontSize={14} fontWeight={700} fill={C.ink} style={halo}>
          K = {tn(r.K)}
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

/** 図2-4: 揚圧力と浮き上がり */
export function UpliftFig() {
  const B = 10;
  const Hb = 5; // 外の高さ
  const t = 0.35; // 壁・底版・頂版の厚さ
  const hw = 3;
  const bw = boxWeight(B, Hb, t);
  const W = bw.W;
  const r = uplift(B, hw, W);
  const kx = 20; // 1 m あたりの px
  const kF = 0.2; // 1 kN/m あたりの px(W と U は同じ縮尺)
  const ku = 1.2; // 1 kPa あたりの px
  const xL = 140;
  const xR = xL + B * kx;
  const yT = 52; // 上面(= 地表面)
  const yB = yT + Hb * kx; // 底面
  const yW = yB - hw * kx; // 地下水面
  const ti = t * kx;
  const dW: Derivation = {
    title: `空の水槽の重さ W = ${tn(W, 1)} kN/m`,
    lines: [
      String.raw`A_c = 10 \times 5 - (10 - 2 \times 0.35)(5 - 2 \times 0.35)`,
      String.raw`= 50 - 9.3 \times 4.3 = ${tn(bw.Ac)}\ \text{m}^2`,
      String.raw`W = \gamma_c A_c = ${GC} \times ${tn(bw.Ac)} = ${tn(W, 1)}\ \text{kN/m}`,
    ],
    note: `外の寸法が幅 ${B} m・高さ ${Hb} m、壁・底版・頂版の厚さ ${t} m(例の値)。1行目は、外の四角から中の空いた四角を引いた、コンクリートの断面積。奥行き 1 m あたりの重さは、断面積 × 単位体積重量。中の水は数えない(空のときがいちばん浮きやすい)。`,
  };
  const du: Derivation = {
    title: `底面の水圧 u = ${tn(r.u, 1)} kPa`,
    lines: [String.raw`u = \gamma_w h_w = 9.8 \times ${hw} = ${tn(r.u, 1)}\ \text{kPa}`],
    note: '底面は地下水面から hw だけ下にあるので、その深さの静水圧(図2-2 と同じ考え方)が、底面を下から押す。',
  };
  const dU: Derivation = {
    title: `揚圧力の合力 U = ${tn(r.U, 1)} kN/m`,
    lines: [String.raw`u = \gamma_w h_w = 9.8 \times ${hw} = ${tn(r.u, 1)}\ \text{kPa}`, String.raw`U = u \times B = ${tn(r.u, 1)} \times ${B} = ${tn(r.U, 1)}\ \text{kN/m}`, String.raw`\frac{W}{U} = \frac{${tn(W, 1)}}{${tn(r.U, 1)}} = ${tn(r.ratio)} < 1`],
    note: '底面の水圧は底面のどこでも同じ(底面が水平なので深さが同じ)。合力は、水圧 × 底面の幅(奥行き 1 m あたり)。重さ W がこれより小さいので、空にすると浮き上がる。',
  };
  return (
    <Fig
      n="2-4"
      title="揚圧力: 地下水の中の構造物を、底から押し上げる"
      caption={`地下に埋めた水槽(外の幅 ${B} m・高さ ${Hb} m、厚さ ${t} m、奥行き 1 m あたり)。底面は地下水面から ${hw} m 下。空のときの重さ W = ${tn(W, 1)} kN/m に対し、揚圧力の合力 U = ${tn(r.U, 1)} kN/m。W/U = ${tn(r.ratio)} で 1 を下回るので、空にすると浮き上がる。W と U の矢印の長さは同じ縮尺で力に比例し、底面の小さな矢印は圧力の強さに比例する。数値は例。`}
    >
      <svg viewBox="0 0 480 250" className="w-full" role="group" aria-label="揚圧力と構造物の重さ">
        <rect x={10} y={yT} width={460} height={236 - yT} fill={SOIL} />
        <rect x={10} y={yW} width={460} height={236 - yW} fill={WATER} fillOpacity={0.14} />
        <line x1={10} y1={yT} x2={470} y2={yT} stroke="#8a7a5c" strokeWidth={2} />
        <line x1={10} y1={yW} x2={470} y2={yW} stroke={WATER} strokeWidth={1.5} strokeDasharray="6 4" />
        <text x={14} y={yW - 6} fontSize={13} fill={WATER} fontWeight={700}>
          地下水面
        </text>
        <text x={14} y={yT - 6} fontSize={13} fill="#6b5d43" fontWeight={700}>
          地表面
        </text>
        {/* 水槽(空)。外の四角と中の空き(厚さ t) */}
        <rect x={xL} y={yT} width={xR - xL} height={yB - yT} fill="#cbd5e3" stroke={C.ink} strokeWidth={1.5} />
        <rect x={xL + ti} y={yT + ti} width={xR - xL - 2 * ti} height={yB - yT - 2 * ti} fill="#fff" stroke={C.ink} strokeWidth={1} />
        <text x={xL + 14} y={yT + 26} fontSize={12} fill={C.dim}>
          空の水槽
        </text>
        {/* 重さ W(下向き)と揚圧力の合力 U(上向き) */}
        <Arrow x1={xL + 96} y1={yT + 12} x2={xL + 96} y2={yT + 12 + kF * W} color={NAVY} w={3.5} />
        <Val how={dW} x={xL + 88} y={yT + 50} textAnchor="end" fontSize={15} fill={NAVY} fontWeight={700} style={halo}>
          W = {tn(W, 1)}
        </Val>
        <Arrow x1={xR - 50} y1={yB - 4} x2={xR - 50} y2={yB - 4 - kF * r.U} color={WATER} w={3.5} />
        <Val how={dU} x={xR - 58} y={yB - 20} textAnchor="end" fontSize={15} fill={WATER} fontWeight={700} style={halo}>
          U = {tn(r.U, 1)}
        </Val>
        {/* 底面の圧力 */}
        {Array.from({ length: 10 }, (_, i) => xL + 10 + i * 20).map((x) => (
          <Arrow key={x} x1={x} y1={yB + 4 + ku * r.u} x2={x} y2={yB + 2} color={WATER} w={1.5} />
        ))}
        <Val how={du} x={(xL + xR) / 2} y={yB + ku * r.u + 22} textAnchor="middle" fontSize={14} fill={WATER} fontWeight={700} style={halo}>
          底面の水圧 u = {tn(r.u, 1)} kPa
        </Val>
        {/* 寸法 */}
        <g stroke={C.violet} strokeWidth={1.2}>
          <line x1={xR + 24} y1={yW} x2={xR + 24} y2={yB} />
          <line x1={xR + 18} y1={yW} x2={xR + 30} y2={yW} />
          <line x1={xR + 18} y1={yB} x2={xR + 30} y2={yB} />
        </g>
        <text x={xR + 34} y={(yW + yB) / 2 + 5} fontSize={14} fill={C.violet} fontWeight={700}>
          hw = {hw} m
        </text>
        <text x={(xL + xR) / 2} y={246} textAnchor="middle" fontSize={13} fill={C.violet}>
          B = {B} m
        </text>
      </svg>
      <p className="mt-1 text-[13px] text-ink-dim">点線の下線の数値は、押すと求め方が出る。</p>
    </Fig>
  );
}

const SEG_COLOR: Record<string, [string, string]> = {
  D: ['#1f2a44', '#fff'],
  L: ['#4f5d7a', '#fff'],
  W: ['#9fb2d3', C.ink],
  E: ['#c7a8f0', C.ink],
};

/** 図2-5: 荷重の組合せ(地震の荷重の右端をつかんで動かす) */
export function ComboFig() {
  const [E, setE] = useState(45);
  const D = 30;
  const Lv = 35;
  const Wv = 25;
  const cs = combos(D, Lv, Wv, E);
  const gov = cs.reduce((a, c, i) => (c.ratio > cs[a].ratio ? i : a), 0);
  const x0 = 76;
  const k = 2.1; // 1 kN·m あたりの px
  const svg = useRef<SVGSVGElement>(null);
  const setTo = (v: number) => setE(Math.min(75, Math.max(0, Math.round(v / 5) * 5)));
  const rowY = (i: number) => 34 + i * 62;
  const eEnd = x0 + k * cs[2].S;
  const PART_NOTE: Record<string, string> = {
    D: '固定荷重(柱・梁・床などの重さ)による、柱の根元の曲げ。',
    L: '活荷重(人・物の重さ)による、柱の根元の曲げ。',
    W: '風荷重による、柱の根元の曲げ。',
    E: '地震の荷重による、柱の根元の曲げ。図で動かしている値。',
  };
  const dPart = (n: string, v: number): Derivation => ({
    title: `${n} = ${v} kN·m`,
    lines: [String.raw`${n} = ${v}\ \text{kN·m}\ \ (\text{与えた値})`],
    note: `${PART_NOTE[n]}この図では説明用に与えた仮の値。実際の設計では、荷重の大きさを求めてから、構造に入れて計算した結果(断面力)が入る。`,
  });
  const dAllow = (name: string, i: number): Derivation => ({
    title: `${name}の許容値 ${cs[i].allow} kN·m`,
    lines: [i === 0 ? String.raw`M_a \times 1 = 80\ \text{kN·m}` : String.raw`M_a \times 1.5 = 80 \times 1.5 = 120\ \text{kN·m}`],
    note: i === 0 ? '常時は、許容曲げ Ma(例の値 80 kN·m)そのものと比べる。' : '暴風時・地震時は一時的な状態なので、許容値を割り増して(この例では 1.5 倍)比べる。割増しの値は基準と材料で決まる。',
  });
  const dRatio = (c: (typeof cs)[number], i: number): Derivation => ({
    title: `${c.name}の使用割合 ${tn(c.ratio)}`,
    lines: [String.raw`\frac{S}{\text{許容値}} = \frac{${c.parts.map(([, v]) => v).join(' + ')}}{${c.allow}} = \frac{${c.S}}{${c.allow}} = ${tn(c.ratio)}`],
    note: `${c.parts.map(([n]) => n).join(' + ')} の曲げを足して、許容値で割る。1 以下なら許容値の中に収まる。3つの組合せのうち、この割合がいちばん大きいものが設計を決める${i === gov ? '(いまはこの組合せ)' : ''}。`,
  });
  return (
    <Fig
      n="2-5"
      title="荷重の組合せ: 比べるのは荷重の大きさではなく、許容値に対する割合"
      caption="柱の根元の曲げモーメントで比べた例(kN·m)。D = 固定荷重、L = 活荷重、W = 風、E = 地震。常時の許容曲げ Ma = 80 kN·m、暴風時・地震時の割増し 1.5。値はどれも説明用の仮の値。棒の長さは曲げの大きさに比例し、縦の線が許容値。"
    >
      <p className="text-[13px] text-ink-dim">地震時の棒の右端(○)をつかんで左右に動かすと、地震の荷重 E が変わる。</p>
      <svg ref={svg} viewBox="0 0 480 214" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="3つの組合せの棒グラフ">
        {cs.map((c, i) => {
          const y = rowY(i);
          let x = x0;
          return (
            <g key={c.name}>
              <text x={4} y={y + 18} fontSize={15} fontWeight={700} fill={C.ink}>
                {c.name}
              </text>
              {c.parts.map(([n, v]) => {
                const w = k * v;
                const el = (
                  <g key={n}>
                    <rect x={x} y={y} width={w} height={26} fill={SEG_COLOR[n][0]} stroke="#fff" strokeWidth={1} />
                    {w > 28 && (
                      <Val how={dPart(n, v)} x={x + w / 2} y={y + 18} textAnchor="middle" fontSize={13} fontWeight={700} fill={SEG_COLOR[n][1]}>
                        {n} {v}
                      </Val>
                    )}
                  </g>
                );
                x += w;
                return el;
              })}
              <line x1={x0 + k * c.allow} y1={y - 10} x2={x0 + k * c.allow} y2={y + 36} stroke={C.ink} strokeWidth={2} strokeDasharray="4 3" />
              <Val how={dAllow(c.name, i)} x={x0 + k * c.allow} y={y - 13} textAnchor="middle" fontSize={11.5} fill={C.dim}>
                許容 {c.allow}
              </Val>
              <Val how={dRatio(c, i)} x={476} y={y + 18} textAnchor="end" fontSize={16} fontWeight={700} fill={i === gov ? C.orange : C.ink} style={halo}>
                {tn(c.ratio)}
              </Val>
              {i === gov && (
                <text x={476} y={y + 38} textAnchor="end" fontSize={12} fontWeight={700} fill={C.orange}>
                  決まる
                </text>
              )}
            </g>
          );
        })}
        <text x={476} y={14} textAnchor="end" fontSize={12} fill={C.dim}>
          使用割合
        </text>
        <DragX svg={svg} hit={{ x: eEnd - 22, y: rowY(2) - 8, w: 44, h: 42 }} onX={(px) => setTo((px - x0) / k - D - Lv)} onStep={(d) => setTo(E + d * 5)} label="地震の荷重 E" valueText={`${E} kN·m`}>
          <Grip x={eEnd} y={rowY(2) + 13} color={C.violet} r={10} />
        </DragX>
      </svg>
      <div className="mt-2 rounded-lg bg-studio-800 px-3 py-2 text-[15px]">
        <FitTex>{String.raw`\text{使用割合} = \frac{S}{M_a \times (\text{割増し})}\qquad \text{${cs[gov].name}}: \frac{${cs[gov].S}}{80 \times ${gov === 0 ? 1 : 1.5}} = ${tn(cs[gov].ratio)}`}</FitTex>
      </div>
    </Fig>
  );
}

/** 正規分布の形(図2-6 の模式) */
const bell = (x: number, m: number, s: number) => Math.exp(-0.5 * ((x - m) / s) ** 2);

/** 図2-6: 荷重の効果と耐力のばらつき、設計値(模式図) */
export function SpreadFig() {
  const X = (v: number) => 20 + ((v - 50) / 180) * 440;
  const yb = 168;
  const hgt = 110;
  const xs = Array.from({ length: 181 }, (_, i) => 50 + i);
  const curve = (m: number, s: number) => xs.map((v, i) => `${i ? 'L' : 'M'}${X(v).toFixed(1)},${(yb - hgt * bell(v, m, s)).toFixed(1)}`).join('');
  const over = xs.map((v, i) => `${i ? 'L' : 'M'}${X(v).toFixed(1)},${(yb - hgt * Math.min(bell(v, 100, 13), bell(v, 172, 15))).toFixed(1)}`).join('') + `L${X(230)},${yb}L${X(50)},${yb}Z`;
  const Sk = 118;
  const Sd = 138;
  const Rk = 158;
  const Rd = 144;
  const mark = (v: number, color: string, label: string, y: number, anchor: 'start' | 'end') => (
    <g>
      <line x1={X(v)} y1={yb} x2={X(v)} y2={y + 4} stroke={color} strokeWidth={1.5} />
      <text x={X(v) + (anchor === 'start' ? 4 : -4)} y={y} textAnchor={anchor} fontSize={14} fontWeight={700} fill={color} style={halo}>
        {label}
      </text>
    </g>
  );
  return (
    <Fig
      n="2-6"
      title="荷重の効果 S と耐力 R は、どちらもばらつく"
      caption="模式図(横軸は断面力の大きさ、縦軸は起こりやすさ)。左の山が荷重の効果 S、右の山が耐力 R。2つの山が重なる所(赤)が、S が R を上回りうる範囲。限界状態設計法は、荷重の特性値 Sk を荷重係数で大きくした Sd と、耐力の特性値 Rk を材料係数で小さくした Rd を比べ、Sd ≦ Rd を確かめる。許容応力度設計法は、この余裕を耐力の側の安全率1つで持たせる。"
    >
      <svg viewBox="0 0 480 196" className="w-full" role="img" aria-label="荷重の効果と耐力のばらつき">
        <path d={over} fill={C.red} fillOpacity={0.25} />
        <path d={curve(100, 13)} fill="none" stroke={NAVY} strokeWidth={2.5} />
        <path d={curve(172, 15)} fill="none" stroke={C.green} strokeWidth={2.5} />
        <line x1={X(50)} y1={yb} x2={X(230)} y2={yb} stroke={C.axis} />
        <text x={X(100)} y={yb - hgt - 6} textAnchor="middle" fontSize={15} fontWeight={700} fill={NAVY}>
          荷重の効果 S
        </text>
        <text x={X(172)} y={yb - hgt - 6} textAnchor="middle" fontSize={15} fontWeight={700} fill={C.green}>
          耐力 R
        </text>
        {mark(Sk, NAVY, 'Sk', 92, 'end')}
        {mark(Sd, NAVY, 'Sd', 54, 'end')}
        {mark(Rk, C.green, 'Rk', 92, 'start')}
        {mark(Rd, C.green, 'Rd', 54, 'start')}
        <Arrow x1={X(Sk)} y1={100} x2={X(Sd)} y2={100} color={NAVY} w={2} />
        <Arrow x1={X(Rk)} y1={78} x2={X(Rd)} y2={78} color={C.green} w={2} />
        <text x={X(140)} y={yb + 20} textAnchor="middle" fontSize={13} fill={C.ink}>
          Sd ≦ Rd を確かめる
        </text>
      </svg>
    </Fig>
  );
}

/** 図2-7: 同じ軸力でも、設計法で求める強さが違う(固定と活の境目をつかんで動かす) */
export function MethodFig() {
  const [Lv, setL] = useState(200);
  const T = 600;
  const D = T - Lv;
  const r = needStrength(D, Lv);
  const svg = useRef<SVGSVGElement>(null);
  const x0 = 40;
  const k1 = 0.66; // 上の棒: 1 kN あたりの px
  const k2 = 0.33; // 下の棒: 1 kN あたりの px
  const xb = x0 + k1 * D;
  const setTo = (v: number) => setL(Math.min(T, Math.max(0, Math.round(v / 50) * 50)));
  const asdBig = r.asd > r.lsd + 1e-9;
  const lsdBig = r.lsd > r.asd + 1e-9;
  const dD: Derivation = {
    title: `固定 D = ${D} kN、活 L = ${Lv} kN`,
    lines: [String.raw`D + L = 600\ \text{kN}`, String.raw`D = 600 - L = 600 - ${Lv} = ${D}\ \text{kN}`],
    note: '合計は 600 kN のまま、活荷重の割合だけを変えている(図で動かしている値)。',
  };
  const dAsd: Derivation = {
    title: `許容応力度設計法が求める強さ ${tn(r.asd, 1)} kN`,
    lines: [String.raw`F_s\,(D + L) = 1.5 \times (${D} + ${Lv})`, String.raw`= 1.5 \times ${T} = ${tn(r.asd, 1)}\ \text{kN}`],
    note: '荷重はそのまま足し、余裕は安全率 Fs(仮の値 1.5)1つで持たせる。固定と活の割合が変わっても、合計が同じなら求める強さは同じ。',
  };
  const dLsd: Derivation = {
    title: `限界状態設計法が求める強さ ${tn(r.lsd, 1)} kN`,
    lines: [
      String.raw`\gamma_D D + \gamma_L L = 1.1 \times ${D} + 1.3 \times ${Lv} = ${tn(r.Sd, 1)}\ \text{kN}`,
      String.raw`\gamma_m(\gamma_D D + \gamma_L L) = 1.3 \times ${tn(r.Sd, 1)} = ${tn(r.lsd, 1)}\ \text{kN}`,
    ],
    note: '1行目: 荷重ごとに係数を掛けて足す(ばらつきの大きい活荷重ほど大きな係数)。2行目: 耐力は材料係数 γm で割り引かれるので、強さとしてはその分を掛けた値が要る。係数はどれも仮の値。',
  };
  return (
    <Fig
      n="2-7"
      title="同じ軸力 600 kN でも、活荷重の割合で、求める強さの大小が入れ替わる"
      caption="許容応力度設計法は安全率 Fs = 1.5、限界状態設計法は荷重係数 γD = 1.1・γL = 1.3、材料係数 γm = 1.3(どれも説明用の仮の値)。値そのものの大小に意味はない。見てほしいのは、限界状態設計法では、ばらつきの大きい活荷重が多いほど、求める強さが大きくなること。"
    >
      <p className="text-[13px] text-ink-dim">上の棒の、固定と活の境目(○)をつかんで左右に動かす。</p>
      <svg ref={svg} viewBox="0 0 480 196" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="固定荷重と活荷重の割合と、求める強さ">
        <text x={x0} y={18} fontSize={14} fontWeight={700} fill={C.ink}>
          柱の軸力(合計 600 kN)
        </text>
        <rect x={x0} y={26} width={k1 * D} height={28} fill={SEG_COLOR.D[0]} />
        <rect x={xb} y={26} width={k1 * Lv} height={28} fill={SEG_COLOR.L[0]} stroke="#fff" />
        {D >= 100 && (
          <Val how={dD} x={x0 + 6} y={45} fontSize={13} fontWeight={700} fill="#fff">
            固定 D = {D}
          </Val>
        )}
        {Lv >= 100 && (
          <Val how={dD} x={x0 + k1 * T - 6} y={45} textAnchor="end" fontSize={13} fontWeight={700} fill="#fff">
            活 L = {Lv}
          </Val>
        )}
        {(
          [
            ['許容応力度設計法', r.asd, asdBig, 98, dAsd],
            ['限界状態設計法', r.lsd, lsdBig, 152, dLsd],
          ] as const
        ).map(([t, v, big, y, dv]) => (
          <g key={t}>
            <text x={x0} y={y - 8} fontSize={14} fontWeight={700} fill={C.ink}>
              {t} が求める強さ
            </text>
            <rect x={x0} y={y} width={k2 * v} height={20} fill={big ? C.orange : '#cbd5e3'} />
            <Val how={dv} x={x0 + k2 * v + 6} y={y + 16} fontSize={15} fontWeight={700} fill={big ? C.orange : C.ink}>
              {tn(v, 1)} kN
            </Val>
          </g>
        ))}
        <DragX svg={svg} hit={{ x: xb - 22, y: 20, w: 44, h: 40 }} onX={(px) => setTo(T - (px - x0) / k1)} onStep={(d) => setTo(Lv - d * 50)} label="固定荷重と活荷重の境目" valueText={`固定 ${D} kN、活 ${Lv} kN`}>
          <Grip x={xb} y={40} color={C.violet} r={10} />
        </DragX>
      </svg>
      <div className="mt-2 space-y-0.5 rounded-lg bg-studio-800 px-3 py-2 text-[15px]">
        <FitTex>{String.raw`\text{許容応力度設計法}: F_s\,(D + L)`}</FitTex>
        <FitTex className="pl-4">{String.raw`= 1.5 \times ${T} = ${tn(r.asd, 1)}\ \text{kN}`}</FitTex>
        <FitTex>{String.raw`\text{限界状態設計法}: \gamma_m(\gamma_D D + \gamma_L L)`}</FitTex>
        <FitTex className="pl-4">{String.raw`= 1.3 \times (1.1 \times ${D} + 1.3 \times ${Lv}) = ${tn(r.lsd, 1)}\ \text{kN}`}</FitTex>
      </div>
    </Fig>
  );
}
