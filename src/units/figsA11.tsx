import { useRef, useState } from 'react';
import { C, Fig } from '../doc/ui.tsx';
import { DRAG_SVG, DragX, Grip } from '../ui/drag.tsx';
import { Val, ValB, SymT } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { sharePair } from './beam.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';

export function Arrow({ x1, y1, x2, y2, color, w = 2, dash }: { x1: number; y1: number; x2: number; y2: number; color: string; w?: number; dash?: string }) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const hx = x2 - 9 * Math.cos(a);
  const hy = y2 - 9 * Math.sin(a);
  const px = 4.5 * Math.sin(a);
  const py = -4.5 * Math.cos(a);
  return (
    <g>
      <line x1={x1} y1={y1} x2={hx} y2={hy} stroke={color} strokeWidth={w} strokeDasharray={dash} />
      <path d={`M${hx + px},${hy + py}L${hx - px},${hy - py}L${x2},${y2}Z`} fill={color} />
    </g>
  );
}

const D11_W: Derivation = {
  title: '等分布荷重 w = 10 kN/m',
  lines: [String.raw`w = 10\ \text{kN/m}\ \ (\text{与えた値})`],
  note: '例として与えた荷重。梁の 1 m ごとに 10 kN が載る(床の重さなどを梁 1 本分に集めた形)。',
};
const D11_SUM: Derivation = {
  title: '荷重の合計 60 kN',
  lines: [String.raw`w L = 10 \times 6 = 60\ \text{kN}`],
  note: '1 m あたり 10 kN が 6 m にわたって載るので、合計は掛け算。その位置は、荷重が一様に並ぶので中央(左端から 3 m)。',
};
const D11_R: Derivation = {
  title: '反力 RA = RB = 30 kN',
  lines: [
    String.raw`\Sigma M = 0\ (\text{B のまわり}):\ R_A \times 6 = 60 \times 3`,
    String.raw`R_A = \frac{180}{6} = 30\ \text{kN}`,
    String.raw`\Sigma F_y = 0:\ R_A + R_B = 60 \ \Rightarrow\ R_B = 60 - 30 = 30\ \text{kN}`,
  ],
  note: '1行目: B の点のまわりで、荷重の合計(中央に 60 kN)が回そうとする力と、RA が回し返す力がつり合う。B を回る中心に選ぶと RB が式から消えるので、RA だけが残る。3行目: 上下の力の合計が 0。',
};

/** 図1-1: 荷重と反力のつり合い(単純梁) */
export function FreeBodyFig() {
  const x0 = 50;
  const x1 = 430;
  const y = 90;
  return (
    <Fig n="1-1" title="荷重と反力のつり合い" caption="等分布荷重は、合計(10 kN/m × 6 m = 60 kN)が中央に集まった1本の力と同じ働きをする(点線)。左右の反力は、上下のつり合いと、回そうとする力のつり合いの2つの式で決まる。">
      <svg viewBox="0 0 480 190" className="w-full" role="group" aria-label="単純梁の荷重と反力">
        <line x1={x0} y1={36} x2={x1} y2={36} stroke={NAVY} strokeWidth={1.5} />
        {Array.from({ length: 13 }, (_, i) => (
          <Arrow key={i} x1={x0 + ((x1 - x0) * i) / 12} y1={36} x2={x0 + ((x1 - x0) * i) / 12} y2={y - 6} color={NAVY} w={1.2} />
        ))}
        <Val how={D11_W} x={x0} y={26} fontSize={16} fill={NAVY} fontWeight={700}>
          <SymT id="s_w">w</SymT> = 10 kN/m
        </Val>
        <Arrow x1={(x0 + x1) / 2} y1={8} x2={(x0 + x1) / 2} y2={y - 6} color={C.violet} w={3} dash="5 4" />
        <Val how={D11_SUM} x={(x0 + x1) / 2 + 8} y={18} fontSize={16} fill={C.violet} fontWeight={700}>
          合計 60 kN
        </Val>
        <rect x={x0} y={y - 4} width={x1 - x0} height={8} fill={C.ink} />
        <path d={`M${x0},${y + 4}L${x0 - 9},${y + 20}L${x0 + 9},${y + 20}Z`} fill="#fff" stroke={C.ink} strokeWidth={1.5} />
        <path d={`M${x1},${y + 4}L${x1 - 9},${y + 17}L${x1 + 9},${y + 17}Z`} fill="#fff" stroke={C.ink} strokeWidth={1.5} />
        <line x1={x1 - 11} y1={y + 21} x2={x1 + 11} y2={y + 21} stroke={C.ink} strokeWidth={1.5} />
        <Arrow x1={x0} y1={162} x2={x0} y2={y + 26} color={GRAY} w={2.5} />
        <Arrow x1={x1} y1={162} x2={x1} y2={y + 26} color={GRAY} w={2.5} />
        <Val how={D11_R} x={x0 + 8} y={160} fontSize={16} fill={GRAY} fontWeight={700}>
          <SymT id="s_R">RA</SymT> = 30 kN
        </Val>
        <Val how={D11_R} x={x1 - 8} y={160} textAnchor="end" fontSize={16} fill={GRAY} fontWeight={700}>
          <SymT id="s_R">RB</SymT> = 30 kN
        </Val>
        <line x1={x0} y1={180} x2={x1} y2={180} stroke={C.violet} strokeWidth={1} />
        <text x={(x0 + x1) / 2} y={176} textAnchor="middle" fontSize={14} fill={C.violet}>
          <SymT id="s_L">L</SymT> = 6 m
        </text>
      </svg>
    </Fig>
  );
}

const D13: Derivation = {
  title: '縁の応力 8.4 N/mm²',
  lines: [
    String.raw`M = \frac{w L^2}{8} = \frac{10 \times 6^2}{8} = 45\ \text{kN·m} = 45 \times 10^6\ \text{N·mm}`,
    String.raw`Z = \frac{200 \times 400^2}{6} = 5.33 \times 10^6\ \text{mm}^3`,
    String.raw`\sigma_{\max} = \frac{M}{Z} = \frac{45 \times 10^6}{5.33 \times 10^6} = 8.4\ \text{N/mm}^2`,
  ],
  note: '1行目: 図1-1 の単純梁の中央の曲げモーメント(図1-2 の最大値と同じ)。単位を N と mm にそろえる(kN·m → N·mm は 10⁶ 倍)。2行目: 長方形の断面係数は 幅 × 高さ² ÷ 6。3行目: 上の縁は圧縮、下の縁は引張で、大きさは同じ。',
};

/** 図1-3: 曲げによる断面の応力の分布 */
export function SectionStressFig() {
  // b = 200, h = 400 mm、M = 45 kN·m → σ = M/Z = 45×10⁶ / (200×400²/6) ≈ 8.4 N/mm²
  const top = 36;
  const h = 160;
  const cx = 300;
  const s = 70; // 8.4 N/mm² を 70 px に
  return (
    <Fig
      n="1-3"
      title="曲げモーメントを、断面の応力に割り振る"
      caption="幅 200 mm・高さ 400 mm の長方形の断面に、曲げモーメント 45 kN·m(図1-2 の単純梁の中央)。応力は中立軸からの距離に比例し、上の縁で圧縮、下の縁で引張が最大になる。"
    >
      <svg viewBox="0 0 480 236" className="w-full" role="group" aria-label="断面と応力の分布">
        <rect x={90} y={top} width={80} height={h} fill="#e3e9f2" stroke={C.ink} strokeWidth={2} />
        <line x1={80} y1={top + h / 2} x2={cx + s + 30} y2={top + h / 2} stroke={C.axis} strokeDasharray="4 3" />
        <text x={130} y={top + h + 22} textAnchor="middle" fontSize={14} fill={C.dim}>
          <SymT id="s_bsec">b</SymT> = 200 mm
        </text>
        <text x={82} y={top + h / 2 - 6} textAnchor="end" fontSize={14} fill={C.dim}>
          <SymT id="s_hrect">h</SymT> = 400
        </text>
        <text x={cx + s + 34} y={top + h / 2 + 4} fontSize={14} fill={C.dim}>
          中立軸
        </text>
        <line x1={cx} y1={top} x2={cx} y2={top + h} stroke={C.ink} strokeWidth={1.5} />
        <path d={`M${cx},${top + h / 2}L${cx - s},${top}L${cx},${top}Z`} fill={C.blue} fillOpacity={0.25} stroke={C.blue} strokeWidth={1.5} />
        <path d={`M${cx},${top + h / 2}L${cx + s},${top + h}L${cx},${top + h}Z`} fill={C.orange} fillOpacity={0.25} stroke={C.orange} strokeWidth={1.5} />
        <Val how={D13} x={cx + 6} y={top - 10} textAnchor="end" fontSize={15} fill={C.blue} fontWeight={700}>
          圧縮 8.4 N/mm²
        </Val>
        <Val how={D13} x={cx - 6} y={top + h + 22} fontSize={15} fill={C.orange} fontWeight={700}>
          引張 8.4 N/mm²
        </Val>
      </svg>
    </Fig>
  );
}

/** 図1-4: 剛性の違う2本の柱で水平力を分け合う */
export function PairFig() {
  const [r, setR] = useState(3);
  const Q = 60;
  const s = sharePair(r, Q);
  // 柱の太さは剛性の目安(模式)。柱1 の右の縁をつかんで動かす
  const w1 = 24 * r;
  const w2 = 24;
  const edge = 160 + w1 / 2;
  const svg = useRef<SVGSVGElement>(null);
  const setTo = (v: number) => setR(Math.min(4, Math.max(1, Math.round(v * 2) / 2)));
  const pc = (v: number) => String(Number((v * 100).toFixed(1)));
  const dShare: Derivation = {
    title: `分担の割合 柱1 ${pc(s.s1)}%、柱2 ${pc(1 - s.s1)}%`,
    lines: [String.raw`\text{柱1}: \frac{${r}}{${r} + 1} = ${Number(s.s1.toFixed(3))},\qquad \text{柱2}: \frac{1}{${r} + 1} = ${Number((1 - s.s1).toFixed(3))}`],
    note: `2本の柱の頭は同じだけ横に動く。同じだけ動かすのに要る力は剛性に比例するので、全体の水平力を剛性の比(${r} : 1)で分け合う。`,
  };
  const dHy: Derivation = {
    title: `柱1 が耐力に届く荷重 ${s.Hy.toFixed(0)} kN`,
    lines: [String.raw`(\text{全体の水平力}) \times ${Number(s.s1.toFixed(3))} = 60`, String.raw`(\text{全体の水平力}) = \frac{60}{${Number(s.s1.toFixed(3))}} = ${Number(s.Hy.toFixed(1))}\ \text{kN}`],
    note: `柱1 は全体の ${pc(s.s1)}% を受け持つので、柱1 の力が耐力 60 kN に届くのは、全体がこの値のとき。このとき柱2 はまだ ${Number((s.Hy - 60).toFixed(1))} kN しか受けていない。`,
  };
  const dHu: Derivation = {
    title: `粘りがあれば耐えられる荷重 ${s.Hu.toFixed(0)} kN`,
    lines: [String.raw`60 + 60 = 120\ \text{kN}`],
    note: '柱1 が耐力に届いた後も、壊れずに 60 kN を持ち続けられる(粘りがある)なら、増えた分は柱2 が受け持つ。両方が耐力に届くまで耐えられるので、2本の耐力の合計。粘りがなく柱1 が壊れると、柱2 だけでは足りず続けて壊れることもある。',
  };
  return (
    <Fig
      n="1-4"
      title="剛性と耐力は別のもの: 硬い柱に力が集まる"
      caption="2本の柱は、どちらも耐えられる力(耐力)が 60 kN。上の梁は十分に硬く、2本の柱の頭は同じだけ横に動く(適合条件)。同じだけ動くとき、受け持つ力は剛性に比例するので、硬い柱1 が先に耐力に届く。柱の太さは剛性の大きさの目安として描いた(模式)。"
    >
      <p className="text-[13px] text-ink-dim">柱1 の右の縁(○)をつかんで左右に動かすと、柱1 の剛性が変わる。</p>
      <svg ref={svg} viewBox="20 6 380 192" className="mx-auto mt-1 w-full max-w-md select-none" style={DRAG_SVG} role="group" aria-label="剛性の違う2本の柱">
        <rect x={110} y={36} width={260} height={14} fill={C.ink} />
        <Arrow x1={40} y1={43} x2={106} y2={43} color={NAVY} w={3} />
        <text x={30} y={28} fontSize={16} fill={NAVY} fontWeight={700}>
          水平力 <SymT id="s_Hf">H</SymT>
        </text>
        <rect x={160 - w1 / 2} y={50} width={w1} height={110} fill="#cbd5e3" stroke={C.ink} />
        <rect x={320 - w2 / 2} y={50} width={w2} height={110} fill="#cbd5e3" stroke={C.ink} />
        <rect x={100} y={160} width={280} height={8} fill="#94a3b8" />
        <text x={160} y={190} textAnchor="middle" fontSize={16} fontWeight={700}>
          柱1(剛性 {r} 倍)
        </text>
        <text x={320} y={190} textAnchor="middle" fontSize={16} fontWeight={700}>
          柱2
        </text>
        <DragX
          svg={svg}
          hit={{ x: edge - 22, y: 50, w: 44, h: 110 }}
          onX={(px) => setTo((px - 160) / 12)}
          onStep={(d) => setTo(r + d * 0.5)}
          label="柱1 の剛性(柱2 に対する倍率)"
          valueText={`${r} 倍`}
        >
          <line x1={edge} y1={50} x2={edge} y2={160} stroke={C.violet} strokeWidth={3} />
          <Grip x={edge} y={105} color={C.violet} />
        </DragX>
      </svg>
      <div className="mt-2 space-y-1.5 rounded-lg bg-studio-800 px-3 py-2 text-sm">
        <p>
          弾性の間の分担: 柱1 <ValB how={dShare}>{Math.round(s.s1 * 100)}%</ValB>、柱2 <ValB how={dShare}>{Math.round((1 - s.s1) * 100)}%</ValB>
        </p>
        {(
          [
            ['柱1 が耐力に届く荷重', s.Hy, C.orange, dHy],
            ['粘りがあれば耐えられる荷重', s.Hu, C.green, dHu],
          ] as const
        ).map(([t, v, c, how]) => (
          <div key={t}>
            <p>{t}</p>
            <p className="flex items-center gap-2">
              <span className="h-3 flex-1">
                <span className="block h-3 rounded" style={{ width: `${(v / 120) * 100}%`, background: c }} />
              </span>
              <ValB how={how} className="w-16 shrink-0 text-right">
                {v.toFixed(0)} kN
              </ValB>
            </p>
          </div>
        ))}
      </div>
    </Fig>
  );
}

/** 冒頭の流れ: 荷重 → 反力 → 断面力 → 応力 → 変形 */
export function FlowStrip({ onJump }: { onJump: (id: string) => void }) {
  const steps: [string, string, string][] = [
    ['荷重', 'kN、kN/m', 's1'],
    ['反力', 'kN', 's1'],
    ['断面力', 'kN、kN·m', 's2'],
    ['応力', 'N/mm²', 's3'],
    ['変形', 'mm', 's4'],
  ];
  return (
    <div className="mt-4 flex items-stretch gap-0.5 sm:gap-1.5">
      {steps.map(([t, u, id], i) => (
        <span key={t} className="flex min-w-0 flex-1 items-center gap-0.5 sm:gap-1.5">
          {i > 0 && <span className="text-xs text-ink-dim sm:text-base">→</span>}
          <button onClick={() => onJump(id)} className="min-w-0 flex-1 self-stretch rounded-lg border border-comp/40 bg-studio-900 px-1 py-1 text-center sm:px-2.5">
            <span className="block text-[15px] font-bold">{t}</span>
            <span className="block text-[10px] leading-tight text-ink-dim sm:text-[11px]">{u}</span>
          </button>
        </span>
      ))}
    </div>
  );
}
