import { useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymB, SymT, Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { HB, MATRIX, covCount, hProps, ltb, mcr } from './b2calc.ts';
import type { Cov, Member } from './b2calc.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const GREEN = '#16a34a';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const t0 = (v: number) => Math.round(v).toLocaleString();
const given = (title: string, tex: string, note: string): Derivation => ({ title, lines: [tex], note });
const Is = ({ id, m, s }: { id: string; m: string; s: string }) => (
  <>
    <tspan fontStyle="italic">
      <SymT id={id}>{m}</SymT>
    </tspan>
    <tspan fontSize="0.72em" dy={3}>
      <SymT id={id}>{s}</SymT>
    </tspan>
    <tspan dy={-3}> </tspan>
  </>
);

const COV_ORDER: Cov[] = ['done', 'part', 'miss', 'na'];
const COV_TEXT: Record<Cov, string> = { done: '○ 照査あり', part: '△ 一部', miss: '× 漏れ', na: '対象外' };
const COV_CLS: Record<Cov, string> = {
  done: 'border-green-600/40 bg-green-600/10 text-green-800',
  part: 'border-amber-500/50 bg-amber-500/10 text-amber-800',
  miss: 'border-rose-600/50 bg-rose-600/10 text-rose-700',
  na: 'border-studio-600 bg-studio-800 text-ink-dim',
};
const COV_ASK: Record<Cov, string> = {
  done: '照査式・荷重のケース・許容値の体系が揃っているかを見る',
  part: '照査していない部分(どの接合・どのケース)を挙げさせる',
  miss: '照査を追加させる(指摘)',
  na: '対象外とした理由を書かせる',
};
const MEMBER_NAME: Record<Member, string> = { col: '鋼製の柱(圧縮と曲げ)', wall: '鉄筋コンクリートの擁壁' };

// ======================================================================
/** 図B2.4-1: 照査マトリクス(計算書の状態の欄を押して切り替える) */
export function MatrixFig() {
  const [mem, setMem] = useState<Member>('col');
  const [st, setSt] = useState<Record<Member, Cov[]>>({ col: MATRIX.col.map((r) => r.st), wall: MATRIX.wall.map((r) => r.st) });
  const rows = MATRIX[mem];
  const cur = st[mem];
  const c = covCount(cur);
  const cycle = (i: number) => setSt({ ...st, [mem]: cur.map((v, j) => (j === i ? COV_ORDER[(COV_ORDER.indexOf(v) + 1) % COV_ORDER.length] : v)) });
  const reset = () => setSt({ ...st, [mem]: MATRIX[mem].map((r) => r.st) });
  return (
    <Fig n="B2.4-1" title="照査マトリクス: 壊れ方ごとに照査を対応させ、空いた欄を探す" caption="部材の起こりうる壊れ方を先に並べ、計算書の照査を当てはめた表(状態は例。鋼製の柱は例題の表)。">
      <p className="text-[13px] text-ink-dim">部材を切り替える。「計算書」の欄を押すと、状態が ○ → △ → × → 対象外 と変わる。手もとの計算書で埋めてみる。</p>
      <Seg value={mem} options={(['col', 'wall'] as Member[]).map((k) => [k, MEMBER_NAME[k]] as [Member, string])} onChange={setMem} />
      <div className="mt-2 overflow-x-auto">
        <table className="w-full border-collapse text-[13.5px]">
          <thead>
            <tr className="border-b border-studio-600 text-left text-ink-dim">
              <th className="px-2 py-1.5 font-bold">壊れ方</th>
              <th className="px-2 py-1.5 font-bold">照査</th>
              <th className="px-2 py-1.5 font-bold">計算書</th>
              <th className="hidden px-2 py-1.5 font-bold sm:table-cell">レビューで求めること</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.mode} className="border-b border-studio-700 align-top">
                <td className="px-2 py-1.5">{r.mode}</td>
                <td className="px-2 py-1.5">{r.check}</td>
                <td className="px-2 py-1.5">
                  <button type="button" onClick={() => cycle(i)} className={`min-h-[36px] min-w-[84px] rounded-lg border px-2 py-1 text-[13px] font-bold ${COV_CLS[cur[i]]}`} aria-label={`${r.mode}の計算書の状態: ${COV_TEXT[cur[i]]}(押すと切り替わる)`}>
                    {COV_TEXT[cur[i]]}
                  </button>
                </td>
                <td className="hidden px-2 py-1.5 text-ink-dim sm:table-cell">{COV_ASK[cur[i]]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        {c.n} 項目のうち、照査あり {c.done}・一部 {c.part}・漏れ {c.miss}・対象外 {c.na}。
        {c.miss + c.part > 0 ? ` 指摘の候補は × と △ の ${c.miss + c.part} 項目。` : ' 漏れはない。'}
        {c.na > 0 ? ' 対象外は、その理由が計算書に書かれているかを確かめる。' : ''}{' '}
        <button type="button" onClick={reset} className="ml-1 rounded border border-studio-600 px-2 py-0.5 text-[13px] text-ink-dim">
          例に戻す
        </button>
      </div>
      <HowToRead
        items={[
          <>行は壊れ方。計算書の目次から作るのではなく、部材の種類から先に並べる(計算書にない壊れ方は、目次からは出てこない)。</>,
          <>× が照査漏れ、△ が一部だけの照査。対象外は理由を書かせる(疲労なら、繰り返しの荷重が小さいこと)。</>,
          <>○ の欄も、荷重・照査式・許容値が同じ設計体系(許容応力度設計法か、限界状態設計法か)で揃っているかを見る。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B2.4-2: H 形鋼の梁の横ねじれ座屈(固定点の間隔 Lb の ○ を左右に動かす) */
export function LtbFig() {
  const [Lb, setLb] = useState(8);
  const svg = useRef<SVGSVGElement>(null);
  const p = hProps();
  const r = ltb(Lb);
  const x0 = 60;
  const x1 = 450;
  const LMAX = 12;
  const X = (l: number) => x0 + ((x1 - x0) * l) / LMAX;
  const yb = 300;
  const yt = 140;
  const MMAX = 400;
  const Y = (m: number) => yb - ((yb - yt) * m) / MMAX;
  const setTo = (l: number) => setLb(Math.round(Math.min(LMAX, Math.max(1, l)) * 10) / 10);
  const pts: string[] = [];
  for (let l = 1; l <= LMAX + 1e-9; l += 0.05) if (mcr(l) <= MMAX) pts.push(`${pts.length ? 'L' : 'M'}${X(l).toFixed(1)},${Y(mcr(l)).toFixed(1)}`);
  const mu: string[] = [];
  for (let l = 1; l <= LMAX + 1e-9; l += 0.1) mu.push(`${mu.length ? 'L' : 'M'}${X(l).toFixed(1)},${Y(Math.min(p.My, mcr(l))).toFixed(1)}`);
  // 上の略図: 梁(12 m)の圧縮側のフランジを上から見る。固定点を Lb ごとに置く
  const sx0 = 60;
  const sx1 = 450;
  const sy = 72;
  const SX = (l: number) => sx0 + ((sx1 - sx0) * l) / LMAX;
  const brace: number[] = [];
  for (let l = 0; l <= LMAX + 1e-9; l += Lb) brace.push(l);
  if (LMAX - brace[brace.length - 1] > 1e-6) brace.push(LMAX);
  const amp = Math.min(14, 2 + 1.2 * Lb) * (r.Mcr < p.My ? 1 : 0.35);
  const wave: string[] = [];
  for (let k = 0; k + 1 < brace.length; k++) {
    const a = brace[k];
    const b = brace[k + 1];
    for (let i = 0; i <= 20; i++) {
      const l = a + ((b - a) * i) / 20;
      wave.push(`${wave.length ? 'L' : 'M'}${SX(l).toFixed(1)},${(sy + amp * Math.sin((Math.PI * i) / 20) * (k % 2 ? -1 : 1)).toFixed(1)}`);
    }
  }
  const fmt = (v: number) => {
    const e = Math.floor(Math.log10(v));
    return { m: tn(v / 10 ** e, 3), e };
  };
  const iy = fmt(p.Iy);
  const jj = fmt(p.J);
  const iw = fmt(p.Iw);
  const dMcr: Derivation = {
    title: `横ねじれ座屈モーメント Mcr = ${t0(r.Mcr)} kN·m`,
    lines: [
      String.raw`M_{cr} = \frac{\pi}{L_b}\sqrt{E I_y G J + \left(\frac{\pi E}{L_b}\right)^2 I_y I_w}`,
      String.raw`L_b = ${t0(Lb * 1000)}\ \mathrm{mm},\quad I_y = ${iy.m} \times 10^{${iy.e}}\ \mathrm{mm^4}`,
      String.raw`J = ${jj.m} \times 10^{${jj.e}}\ \mathrm{mm^4},\quad I_w = ${iw.m} \times 10^{${iw.e}}\ \mathrm{mm^6}`,
      String.raw`M_{cr} = ${t0(r.Mcr)}\ \mathrm{kN \cdot m}`,
    ],
    note: `H-${HB.h}×${HB.b}×${HB.tw}×${HB.tf}(角の丸みは無視)、E = 2.0×10⁵、G = 7.7×10⁴ N/mm²。両端で横のずれとねじれを止め、一様な曲げを受ける場合の弾性の値。`,
  };
  const dMy: Derivation = {
    title: `降伏モーメント My = ${t0(p.My)} kN·m`,
    lines: [String.raw`M_y = \sigma_y Z = ${HB.sy} \times ${t0(p.Zx)} = ${t0(p.My)}\ \mathrm{kN \cdot m}`],
    note: '強軸まわりの断面係数 Z(mm³)を使い、N·mm を kN·m に直した。断面の応力度の照査(σ = M/Z ≤ 許容値)は、この線だけを見ていることになる。',
  };
  const dMu: Derivation = {
    title: `曲げの耐力(簡略)Mu = ${t0(r.Mu)} kN·m`,
    lines: [String.raw`M_u = \min(M_y,\ M_{cr}) = \min(${t0(r.My)},\ ${t0(r.Mcr)}) = ${t0(r.Mu)}\ \mathrm{kN \cdot m}`],
    note: '傾向を見るための簡略化。実際の基準は、両者の中間の領域で耐力を下げる式と、安全率・係数を使う。',
  };
  const dMd = given(`設計の曲げ Md = ${HB.Md} kN·m`, String.raw`M_d = ${HB.Md}\ \mathrm{kN \cdot m}\ \ (\text{与えた値})`, '荷重から求めた曲げ(例の値)。');
  const dLb = given(`固定点の間隔 Lb = ${tn(Lb, 1)} m`, String.raw`L_b = ${tn(Lb, 1)}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, '圧縮側のフランジの横のずれを止める点の間隔。');
  const col = r.okLtb ? GREEN : C.red;
  return (
    <Fig n="B2.4-2" title="照査漏れの例: 横ねじれ座屈を見ないと、応力度だけでは OK に見える" caption={`H-${HB.h}×${HB.b}×${HB.tw}×${HB.tf} の梁(SS400 相当、σy = ${HB.sy} N/mm²)。曲げの耐力は降伏と弾性の横ねじれ座屈の小さい方とした簡略の図で、設計の式ではない。設計の曲げ ${HB.Md} kN·m は例の値。`}>
      <p className="text-[13px] text-ink-dim">横軸の紺の ○ をつかんで左右に動かすと、固定点の間隔(横つなぎの間隔)が変わる。</p>
      <svg ref={svg} viewBox="0 40 480 300" className="mt-1 w-full select-none" style={{ touchAction: 'pinch-zoom' }} role="group" aria-label="固定点の間隔と、横ねじれ座屈">
        {/* 略図 */}
        <text x={sx0} y={52} fontSize={10.5} fill={C.dim}>
          上から見た圧縮側のフランジ(長さ 12 m)と固定点(▲)
        </text>
        <line x1={sx0} y1={sy} x2={sx1} y2={sy} stroke={GRAY} strokeDasharray="3 3" pointerEvents="none" />
        <path d={wave.join('')} fill="none" stroke={r.Mcr < p.My ? C.red : NAVY} strokeWidth={2.5} pointerEvents="none" />
        {brace.map((l) => (
          <path key={l} d={`M${SX(l)},${sy + 8} l-6,10 h12 z`} fill={NAVY} pointerEvents="none" />
        ))}
        {/* グラフ */}
        <line x1={x0} y1={yb} x2={x1} y2={yb} stroke={C.axis} pointerEvents="none" />
        <line x1={x0} y1={yb} x2={x0} y2={yt - 10} stroke={C.axis} pointerEvents="none" />
        {[0, 100, 200, 300, 400].map((m) => (
          <text key={m} x={x0 - 6} y={Y(m) + 4} textAnchor="end" fontSize={9.5} fill={C.dim}>
            {m}
          </text>
        ))}
        {[0, 2, 4, 6, 8, 10, 12].map((l) => (
          <text key={l} x={X(l)} y={yb + 34} textAnchor="middle" fontSize={9.5} fill={C.dim}>
            {l}
          </text>
        ))}
        <text x={x1} y={yb + 34 + 14} textAnchor="end" fontSize={9.5} fill={C.dim}>
          固定点の間隔(m)
        </text>
        <text x={x0 + 4} y={yt - 14} fontSize={9.5} fill={C.dim}>
          曲げ(kN·m)
        </text>
        <path d={pts.join('')} fill="none" stroke={C.amber} strokeWidth={1.8} strokeDasharray="6 3" pointerEvents="none" />
        <line x1={x0} y1={Y(p.My)} x2={x1} y2={Y(p.My)} stroke={GRAY} strokeWidth={1.5} pointerEvents="none" />
        <path d={mu.join('')} fill="none" stroke={NAVY} strokeWidth={3} pointerEvents="none" />
        <line x1={x0} y1={Y(HB.Md)} x2={x1} y2={Y(HB.Md)} stroke={C.red} strokeDasharray="4 3" pointerEvents="none" />
        <Val how={dMy} x={x1} y={Y(p.My) - 6} textAnchor="end" fontSize={11} fill={GRAY} style={halo}>
          降伏 <Is id="s_My" m="M" s="y" />= {t0(p.My)}
        </Val>
        <Val how={dMd} x={x1} y={Y(HB.Md) + 15} textAnchor="end" fontSize={11} fontWeight={700} fill={C.red} style={halo}>
          設計の曲げ <Is id="s_Mdb24" m="M" s="d" />= {HB.Md}
        </Val>
        <text x={X(4.6)} y={Y(392)} fontSize={10.5} fill={C.amber} style={halo}>
          横ねじれ座屈(弾性)
        </text>
        {/* 今の点 */}
        <line x1={X(Lb)} y1={yb} x2={X(Lb)} y2={Y(r.Mu)} stroke={NAVY} strokeDasharray="2 3" pointerEvents="none" />
        <circle cx={X(Lb)} cy={Y(r.Mu)} r={5} fill={col} stroke="#fff" strokeWidth={1.5} pointerEvents="none" />
        <DragX svg={svg} hit={{ x: X(Lb) - 22, y: yb - 22, w: 44, h: 44 }} onX={(px) => setTo(((px - x0) / (x1 - x0)) * LMAX)} onStep={(k) => setTo(Lb + k * 0.1)} label="固定点の間隔" valueText={`${tn(Lb, 1)} m`}>
          <Grip x={X(Lb)} y={yb} color={NAVY} r={9} />
        </DragX>
        <Val how={dLb} x={x0 + 4} y={yt - 32} fontSize={12} fontWeight={700} fill={NAVY} style={halo}>
          <Is id="s_Lbltb" m="L" s="b" />= {tn(Lb, 1)} m:
        </Val>
        <Val how={dMcr} x={x0 + 110} y={yt - 32} fontSize={12} fill={C.amber} style={halo}>
          <Is id="s_Mltb" m="M" s="cr" />= {t0(r.Mcr)}
        </Val>
        <Val how={dMu} x={x0 + 230} y={yt - 32} fontSize={12} fontWeight={700} fill={col} style={halo}>
          耐力 <Is id="s_Mub24" m="M" s="u" />= {t0(r.Mu)} {r.okLtb ? '≥' : '<'} {HB.Md}
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        応力度だけの照査(<SymB id="s_Mdb24">Md</SymB> ≤ <SymB id="s_My">My</SymB>)は {r.okNo ? 'OK' : 'NG'}。横ねじれ座屈を入れると {r.okLtb ? 'OK' : 'NG'}(耐力 <ValB how={dMu}>{t0(r.Mu)}</ValB> kN·m)。
        {r.okNo && !r.okLtb
          ? ' 固定点の間隔が長く、横ねじれ座屈の照査が漏れていると、危険側の判定を見逃す。'
          : r.Mcr < r.My
            ? ' 横ねじれ座屈が降伏より先に起きる範囲(耐力が下がっている)。'
            : ' 降伏が先に起きる範囲(横ねじれ座屈は決まらない)。'}
      </div>
      <HowToRead
        items={[
          <>上の略図は、圧縮側のフランジを上から見た形。固定点(▲)の間で横にふくらむ(座屈の形、誇張)。</>,
          <>灰の横線が降伏モーメント、橙の点線が弾性の横ねじれ座屈モーメント、紺の太線が小さい方(簡略の耐力)。赤の点線が設計の曲げ。</>,
          <>計算書に断面の応力度の照査しかなければ、灰の線だけを見ていることになる。固定点の間隔(横つなぎ・小梁の位置)を図面で確かめ、横ねじれ座屈の照査を求める。</>,
        ]}
      />
    </Fig>
  );
}
