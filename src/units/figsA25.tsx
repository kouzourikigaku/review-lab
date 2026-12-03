import { useRef, useState } from 'react';
import { C, Fig } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymT, Val } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { FitTex } from '../ui/Tex.tsx';
import { HowToRead } from './figsA21.tsx';
import { HSUP, KB, PATH, PILE, SEAT, SUPPORTS, distribute, loadPath, pileForces, seatNeed } from './bridge.ts';
import type { Bear } from './bridge.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const VIOLET = '#6d28d9';
const ORANGE = '#ea580c';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const t0 = (v: number) => Math.round(v).toLocaleString();
const DRAG_SVG = { touchAction: 'pan-y pinch-zoom' } as const;
const given = (title: string, tex: string, note: string): Derivation => ({ title, lines: [tex], note });
const I = ({ id, children }: { id: string; children: string }) => (
  <tspan fontStyle="italic">
    <SymT id={id}>{children}</SymT>
  </tspan>
);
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
function Markers({ id }: { id: string }) {
  const m = (k: string, c: string) => (
    <marker key={k} id={`${id}${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M0,0L10,5L0,10z" fill={c} />
    </marker>
  );
  return <defs>{[m('n', NAVY), m('g', GRAY), m('o', ORANGE), m('r', C.red)]}</defs>;
}

// ======================================================================
/** 図2.5-1: 床版から地盤へ(支間をつかんで動かす) */
export function LoadPathFig() {
  const [L, setL] = useState(30);
  const svg = useRef<SVGSVGElement>(null);
  const r = loadPath(L);
  const { w, n, Wpier, Wfoot, Bf } = PATH;
  const px = 240;
  const yg = 80; // 桁の下の面
  const ytop = 100; // 橋脚の頭
  const yfo = 230; // フーチングの上
  const yfb = 254; // フーチングの底
  const ax0 = 70;
  const ax1 = 430;
  const ya = 330;
  const AX = (v: number) => ax0 + ((ax1 - ax0) * (v - 20)) / 30;
  const setTo = (v: number) => setL(Math.min(50, Math.max(20, Math.round(v))));
  const kq = 0.18;
  const dL = given(`支間 L = ${L} m`, String.raw`L = ${L}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, '支承から支承までの長さ。例題は 30 m。橋脚の両側の径間は同じ支間とした。');
  const dw = given(`桁 1 本の死荷重 w = ${w} kN/m`, String.raw`w = ${w}\ \mathrm{kN/m}\ \ (\text{与えた値})`, `桁・床版・舗装・地覆などを、桁 1 本あたりに割り振った値(例題と同じ)。桁は ${n} 本とした。`);
  const dR: Derivation = { title: `支承 1 つの反力 R = ${t0(r.R)} kN`, lines: [String.raw`R = \frac{wL}{2} = \frac{${w} \times ${L}}{2} = ${t0(r.R)}\ \mathrm{kN}`], note: '単純桁の両端の支承が、桁 1 本の死荷重を半分ずつ受ける(A1-1)。活荷重・付属物は別に足す。' };
  const dTop: Derivation = { title: `橋脚の頭の鉛直力 = ${t0(r.top)} kN`, lines: [String.raw`2\,n\,R = 2 \times ${n} \times ${t0(r.R)} = ${t0(r.top)}\ \mathrm{kN}`], note: `両側の径間から、桁 ${n} 本ずつの反力を受ける。上部工の計算書の反力の合計と、下部工の計算書の作用力が一致するかを、ここで確かめる。` };
  const dBase: Derivation = { title: `基礎の底の鉛直力 = ${t0(r.base)} kN`, lines: [String.raw`${t0(r.top)} + ${Wpier} + ${Wfoot} = ${t0(r.base)}\ \mathrm{kN}`], note: `橋脚の重量 ${Wpier} kN、フーチングとその上の土の重量 ${Wfoot} kN(例の値)を足す。` };
  const dq: Derivation = { title: `地盤の反力 q = ${tn(r.q, 1)} kN/m²`, lines: [String.raw`q = \frac{${t0(r.base)}}{${Bf} \times ${Bf}} = ${tn(r.q, 1)}\ \mathrm{kN/m^2}`], note: `フーチングは ${Bf} m 角とした。鉛直力だけで、偏りのない場合(偏りは図2.5-3)。地盤の許容の支持力と比べる(A1-5)。` };
  return (
    <Fig n="2.5-1" title="荷重の流れ: 床版 → 桁 → 支承 → 橋脚 → 基礎 → 地盤" caption={`2 つの単純桁の間の橋脚の側面の模式図(死荷重だけ)。桁 1 本の死荷重 ${w} kN/m・桁 ${n} 本、橋脚・フーチングの重量は例の値。`}>
      <p className="text-[13px] text-ink-dim">下の軸の ○ をつかんで左右に動かすと、支間が変わる。</p>
      <svg ref={svg} viewBox="0 20 480 360" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="床版から地盤への荷重の流れ">
        <Markers id="a25p" />
        {/* 桁 */}
        <rect x={20} y={yg - 22} width={px - 24} height={22} fill="#cbd5e1" stroke={GRAY} />
        <rect x={px + 4} y={yg - 22} width={460 - px - 4} height={22} fill="#cbd5e1" stroke={GRAY} />
        {Array.from({ length: 13 }, (_, i) => 30 + i * 33).map((x) => (
          <line key={x} x1={x} y1={yg - 46} x2={x} y2={yg - 26} stroke={NAVY} strokeWidth={1.4} markerEnd="url(#a25pn)" />
        ))}
        <Val how={dw} x={24} y={yg - 52} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_w">w</I> = {w} kN/m(桁 1 本)× {n} 本
        </Val>
        {/* 支承と反力 */}
        {[px - 16, px + 16].map((x) => (
          <g key={x}>
            <path d={`M${x - 7},${ytop}L${x},${yg}L${x + 7},${ytop}Z`} fill={GRAY} />
          </g>
        ))}
        <Val how={dR} x={px - 34} y={ytop + 16} textAnchor="end" fontSize={11.5} fontWeight={700} fill={GRAY} style={halo}>
          支承 <I id="s_Rbear">R</I> = {t0(r.R)} kN
        </Val>
        {/* 橋脚 */}
        <rect x={px - 30} y={ytop} width={60} height={yfo - ytop} fill="#e2e8f0" stroke={GRAY} />
        <Val how={dTop} x={px + 36} y={ytop + 16} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          橋脚の頭 {t0(r.top)} kN
        </Val>
        <line x1={px + 40} y1={ytop + 24} x2={px + 40} y2={ytop + 24 + 0.008 * r.top} stroke={NAVY} strokeWidth={3} markerEnd="url(#a25pn)" />
        {/* フーチングと地盤 */}
        <rect x={20} y={yfb} width={440} height={36} fill="#e7e0d4" />
        <rect x={px - 80} y={yfo} width={160} height={yfb - yfo} fill="#cbd5e1" stroke={GRAY} />
        <Val how={dBase} x={px + 86} y={yfo + 16} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          基礎の底 {t0(r.base)} kN
        </Val>
        <path d={`M${px - 80},${yfb}L${px - 80},${yfb + kq * r.q}L${px + 80},${yfb + kq * r.q}L${px + 80},${yfb}Z`} fill={GRAY} fillOpacity={0.25} stroke={GRAY} />
        <Val how={dq} x={px} y={yfb + kq * r.q + 14} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={GRAY} style={halo}>
          地盤 <I id="s_qbase">q</I> = {tn(r.q, 1)} kN/m²
        </Val>
        <text x={24} y={ytop + 30} fontSize={10.5} fill={C.dim}>
          ← 径間 1
        </text>
        <text x={456} y={ytop + 30} textAnchor="end" fontSize={10.5} fill={C.dim}>
          径間 2 →
        </text>
        {/* 支間の軸 */}
        <line x1={ax0} y1={ya} x2={ax1} y2={ya} stroke={GRAY} strokeWidth={3} strokeLinecap="round" />
        {[20, 30, 40, 50].map((v) => (
          <text key={v} x={AX(v)} y={ya + 24} textAnchor="middle" fontSize={10} fill={C.dim}>
            {v}
          </text>
        ))}
        <DragX svg={svg} hit={{ x: AX(L) - 22, y: ya - 22, w: 44, h: 44 }} onX={(x) => setTo(20 + ((x - ax0) * 30) / (ax1 - ax0))} onStep={(dd) => setTo(L + dd)} label="支間" valueText={`${L} m`}>
          <Grip x={AX(L)} y={ya} color={VIOLET} r={9} />
        </DragX>
        <Val how={dL} x={Math.min(Math.max(AX(L), 110), 390)} y={ya - 14} textAnchor="middle" fontSize={12} fontWeight={700} fill={VIOLET} style={halo}>
          支間 <I id="s_L">L</I> = {L} m
        </Val>
      </svg>
      <HowToRead
        items={[
          <>上から下へ、それぞれの段で受ける鉛直の力。支承は桁 1 本の反力、橋脚の頭は両側の径間の全部の桁の反力、基礎の底は橋脚とフーチングの重さを足した力。</>,
          <>灰が、フーチングの底の地盤の反力(偏りなし)。</>,
          <>計算書は上部工・下部工・基礎で分かれていることが多い。段の境目で数値が一致するか(荷重の抜け・二重の計上がないか)を、この順にたどって確かめる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図2.5-2: 支承の条件と水平力の配分(支承を押して切り替える) */
const BEAR_NAME: Record<Bear, string> = { fix: '固定', mov: '可動', rub: 'ゴム' };
const NEXT: Record<Bear, Bear> = { fix: 'mov', mov: 'rub', rub: 'fix' };
export function BearingFig() {
  const [b, setB] = useState<Bear[]>(['mov', 'fix', 'mov', 'mov']);
  const r = distribute(b);
  const xs = [40, 173, 307, 440];
  const yg = 90;
  const hs = [60, 70, 150, 60];
  const kf = 0.04;
  const dH: Derivation = { title: `上部構造の慣性力 H = ${t0(r.H)} kN`, lines: [String.raw`H = k_h W = ${HSUP.kh} \times ${HSUP.W} = ${t0(r.H)}\ \mathrm{kN}`], note: `上部構造の重量 ${HSUP.W} kN、水平震度 ${HSUP.kh}(例の値)。橋の軸の向きの揺れを考える。` };
  return (
    <Fig n="2.5-2" title="支承の条件: 地震の水平力は、固定とゴムの支承の支点へ、硬さに応じて配られる" caption={`3 径間の連続桁の側面の模式図。橋台はとても硬い、P1 は低い橋脚(${SUPPORTS[1].kp / 1000} 千 kN/m)、P2 は高い橋脚(${SUPPORTS[2].kp / 1000} 千 kN/m)、ゴムの支承の水平のばね ${KB / 1000} 千 kN/m は例の値。可動の支承の摩擦は無視した。`}>
      <p className="text-[13px] text-ink-dim">支承の記号を押すと、固定 → 可動 → ゴム の順に切り替わる。</p>
      <svg viewBox="0 20 480 352" className="mt-1 w-full select-none" role="group" aria-label="支承の条件と水平力の配分">
        <Markers id="a25b" />
        <rect x={20} y={yg - 20} width={440} height={20} fill="#cbd5e1" stroke={GRAY} />
        <line x1={250} y1={yg - 30} x2={250 + kf * r.H} y2={yg - 30} stroke={NAVY} strokeWidth={3} markerEnd="url(#a25bn)" />
        <Val how={dH} x={246} y={yg - 36} textAnchor="end" fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          慣性力 <I id="s_Hsup">H</I> = {t0(r.H)} kN
        </Val>
        {xs.map((x, i) => {
          const s = SUPPORTS[i];
          const abut = i === 0 || i === 3;
          const yb = yg + 8 + hs[i];
          const on = r.Hi[i] > 0.5;
          const dHi: Derivation = {
            title: `${s.name} が受ける水平力 = ${t0(r.Hi[i])} kN`,
            lines:
              b[i] === 'mov'
                ? [String.raw`k_i = 0\ \ (\text{可動の支承は水平力を伝えない})`]
                : [
                    b[i] === 'fix' ? String.raw`k_i = k_p = ${t0(s.kp)}\ \mathrm{kN/m}` : String.raw`k_i = \frac{1}{1/k_p + 1/k_b} = \frac{1}{1/${t0(s.kp)} + 1/${t0(KB)}} = ${t0(r.k[i])}\ \mathrm{kN/m}`,
                    String.raw`H_i = H\,\frac{k_i}{\sum k} = ${t0(r.H)} \times \frac{${t0(r.k[i])}}{${t0(r.sum)}} = ${t0(r.Hi[i])}\ \mathrm{kN}`,
                  ],
            note: b[i] === 'rub' ? 'ゴムの支承と下部構造は、直列のばね(どちらも同じ力を受け、変位が足し合わさる)。' : b[i] === 'fix' ? '固定の支承は、下部構造の硬さそのままで水平力を受ける。' : '可動の支承は、桁の伸び縮みを逃がす代わりに、水平力をほとんど伝えない。',
          };
          return (
            <g key={s.name}>
              <rect x={x - 32} y={yg + 38 + hs[i]} width={64} height={6} fill="#e7e0d4" pointerEvents="none" />
              {abut ? <rect x={x - 24} y={yg + 8} width={48} height={hs[i] + 30} fill="#e2e8f0" stroke={GRAY} /> : <rect x={x - 12} y={yg + 8} width={24} height={hs[i] + 30} fill="#e2e8f0" stroke={GRAY} />}
              <text x={x} y={322} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.ink}>
                {s.name}
              </text>
              <g
                role="button"
                tabIndex={0}
                aria-label={`${s.name} の支承(いまは${BEAR_NAME[b[i]]})を切り替える`}
                className="cursor-pointer"
                onClick={() => setB(b.map((v, j) => (j === i ? NEXT[v] : v)))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setB(b.map((v, j) => (j === i ? NEXT[v] : v)));
                  }
                }}
              >
                <rect x={x - 22} y={yg - 2} width={44} height={14} fill="transparent" />
                {b[i] === 'fix' && <path d={`M${x - 9},${yg + 8}L${x},${yg}L${x + 9},${yg + 8}Z`} fill={NAVY} />}
                {b[i] === 'mov' && (
                  <>
                    <path d={`M${x - 9},${yg + 5}L${x},${yg}L${x + 9},${yg + 5}Z`} fill="#fff" stroke={NAVY} strokeWidth={1.5} />
                    <circle cx={x - 4} cy={yg + 6.5} r={1.8} fill={NAVY} />
                    <circle cx={x + 4} cy={yg + 6.5} r={1.8} fill={NAVY} />
                  </>
                )}
                {b[i] === 'rub' && <rect x={x - 10} y={yg} width={20} height={8} fill={'#475569'} fillOpacity={0.6} stroke={'#475569'} />}
                <text x={x} y={yg + 24} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={NAVY} style={halo}>
                  {BEAR_NAME[b[i]]}
                </text>
              </g>
              {on && <line x1={x} y1={yb - 10} x2={x - kf * r.Hi[i]} y2={yb - 10} stroke={GRAY} strokeWidth={3} markerEnd="url(#a25bg)" />}
              <Val how={dHi} x={x} y={340} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={on ? C.ink : GRAY}>
                <Is id="s_Hbi" m="H" s="i" />= {t0(r.Hi[i])}
              </Val>
            </g>
          );
        })}
        {r.sum > 0 ? (
          <Val
            how={{ title: `上部構造の水平の変位 = ${tn(r.disp, 1)} mm`, lines: [String.raw`\frac{H}{\sum k} = \frac{${t0(r.H)}}{${t0(r.sum)}} \times 1000 = ${tn(r.disp, 1)}\ \mathrm{mm}`], note: '弾性とした目安。ゴムの支承を使うと、変位が大きくなる代わりに、水平力が分散し、固有周期が延びて地震の力も小さくなる(免震の考え方。ここでは震度を変えていない)。' }}
            x={240}
            y={362}
            textAnchor="middle"
            fontSize={12}
            fontWeight={700}
            fill={VIOLET}
          >
            上部構造の変位 {tn(r.disp, 1)} mm
          </Val>
        ) : (
          <text x={240} y={362} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.red}>
            水平力を受ける支点がない(全部が可動)
          </text>
        )}
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[15px]">
        <FitTex>{String.raw`H_i = H\,\frac{k_i}{\sum k}:\ \ ${r.Hi.map((h, i) => `\\text{${SUPPORTS[i].name}}\\ ${t0(h)}`).join(',\\ ')}\ \mathrm{kN}`}</FitTex>
      </div>
      <HowToRead
        items={[
          <>紺の矢印が、上部構造の慣性力(橋の軸の向き)。灰の矢印が、それぞれの支点の下部構造が受ける水平力(長さは力に比例)。</>,
          <>固定の支承の支点だけが水平力を受ける。固定を 1 か所にすると、その橋脚が全部を受ける。ゴムの支承にすると、いくつもの支点に、硬さ(ばね)の比で分かれる。</>,
          <>下部工の計算書の水平力が、上部工の支承の条件(固定・可動・ゴム)と合っているかを確かめる。支承の条件を変えると、橋脚・基礎の設計が全部変わる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図2.5-3: 杭基礎の杭頭の軸力(鉛直力の作用位置をつかんで動かす) */
export function PileFig() {
  const V = 12500;
  const [e, setE] = useState(0.8);
  const svg = useRef<SVGSVGElement>(null);
  const r = pileForces(V, e);
  const cx = 240;
  const ks = 30; // 1 m あたり
  const yf = 120; // フーチングの上
  const yb = 160; // フーチングの底
  const kf = 0.03;
  const setTo = (v: number) => setE(Math.min(3, Math.max(-3, Math.round(v * 10) / 10)));
  const dV = given(`鉛直力 V = ${t0(V)} kN`, String.raw`V = ${V}\ \mathrm{kN}\ \ (\text{与えた値})`, '図2.5-1 で支間 30 m のときの、基礎の底の鉛直力。');
  const de = given(`作用位置のずれ e = ${tn(e)} m`, String.raw`e = ${tn(e)}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, '鉛直力が、杭の群れの中心からずれている距離。地震の水平力による曲げ M は、V × e と同じ働きをする。');
  const dM: Derivation = { title: `曲げ M = ${t0(Math.abs(r.M))} kN·m`, lines: [String.raw`M = V e = ${V} \times ${tn(e)} = ${t0(r.M)}\ \mathrm{kN\cdot m}`], note: '杭の群れの中心まわりの曲げ。' };
  return (
    <Fig n="2.5-3" title="杭基礎: 曲げが加わると、端の杭ほど押され、反対の端の杭は引かれる" caption={`フーチングと杭(3 列 × 3 本 = ${r.n} 本、列の間隔 2.5 m)の側面の模式図。杭頭を剛につながれた群れとみなした簡単な式。押込み ${PILE.Ra} kN・引抜き ${PILE.Rt} kN の許容の値は例の値。`}>
      <p className="text-[13px] text-ink-dim">紺の矢印の ○ をつかんで左右に動かすと、鉛直力の作用位置(曲げ)が変わる。</p>
      <svg ref={svg} viewBox="0 10 480 362" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="杭基礎の杭頭の軸力">
        <Markers id="a25k" />
        <rect x={10} y={yf - 6} width={460} height={240} fill="#e7e0d4" />
        <rect x={cx - 4 * ks} y={yf} width={8 * ks} height={yb - yf} fill="#cbd5e1" stroke={GRAY} />
        <line x1={cx} y1={yf - 6} x2={cx} y2={yb + 4} stroke={VIOLET} strokeDasharray="3 3" />
        {/* 鉛直力 */}
        <line x1={cx + ks * e} y1={30} x2={cx + ks * e} y2={yf - 2} stroke={NAVY} strokeWidth={3} markerEnd="url(#a25kn)" />
        <DragX svg={svg} hit={{ x: cx + ks * e - 22, y: 18, w: 44, h: 44 }} onX={(x) => setTo((x - cx) / ks)} onStep={(dd) => setTo(e + dd * 0.1)} label="鉛直力の作用位置" valueText={`${tn(e)} m`}>
          <Grip x={cx + ks * e} y={40} color={NAVY} r={9} />
        </DragX>
        <Val how={dV} x={cx + ks * e + (e > 0 ? -16 : 16)} y={66} textAnchor={e > 0 ? 'end' : 'start'} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_Vfoot">V</I> = {t0(V)} kN
        </Val>
        <Val how={de} x={cx + ks * e + (e > 0 ? -16 : 16)} y={84} textAnchor={e > 0 ? 'end' : 'start'} fontSize={11.5} fontWeight={700} fill={VIOLET} style={halo}>
          <I id="s_ecc">e</I> = {tn(e)} m
        </Val>
        <Val how={dM} x={cx + ks * e + (e > 0 ? -16 : 16)} y={102} textAnchor={e > 0 ? 'end' : 'start'} fontSize={11.5} fontWeight={700} fill={ORANGE} style={halo}>
          <I id="s_M">M</I> = {t0(r.M)} kN·m
        </Val>
        {PILE.xs.map((x, i) => {
          const P = r.P[i];
          const px = cx + ks * x;
          const bad = P > PILE.Ra || P < -PILE.Rt;
          const dP: Derivation = {
            title: `杭 1 本の軸力(${i + 1} 列目) = ${t0(P)} kN`,
            lines: [String.raw`P_i = \frac{V}{n} + \frac{M\,x_i}{\sum x^2} = \frac{${V}}{${r.n}} + \frac{${t0(r.M)} \times (${x})}{${tn(r.sx2, 1)}}`, String.raw`= ${t0(P)}\ \mathrm{kN}\ \ (${P >= 0 ? '押込み' : '引抜き'})`],
            note: `Σx² = ${PILE.perRow} 本 × (${PILE.xs.map((v) => `${v}²`).join(' + ')}) = ${tn(r.sx2, 1)} m²。許容の値(押込み ${PILE.Ra} kN、引抜き ${PILE.Rt} kN、例の値)${bad ? 'を超える。' : 'の範囲。'}`,
          };
          return (
            <g key={x}>
              <rect x={px - 7} y={yb} width={14} height={170} fill="#94a3b8" stroke={GRAY} />
              {Math.abs(P) > 1 && (
                <line x1={px + 16} y1={P > 0 ? yb + 10 + kf * P : yb + 10} x2={px + 16} y2={P > 0 ? yb + 10 : yb + 10 - kf * P} stroke={bad ? C.red : GRAY} strokeWidth={3} markerEnd={`url(#a25k${bad ? 'r' : 'g'})`} />
              )}
              <Val how={dP} x={px} y={yb + 190 + (i % 2) * 0} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={bad ? C.red : C.ink}>
                <Is id="s_Pi" m="P" s={String(i + 1)} />= {t0(P)}
              </Val>
              <text x={px} y={yb + 206} textAnchor="middle" fontSize={10} fill={C.dim}>
                <I id="s_xi">x</I> = {x} m
              </text>
            </g>
          );
        })}
        <text x={cx + 4 * ks + 6} y={yf + 24} fontSize={10.5} fill={C.dim}>
          フーチング
        </text>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[15px]">
        <FitTex>{String.raw`P_i = \frac{V}{n} + \frac{M\,x_i}{\sum x^2}:\ \ ${r.P.map((p) => t0(p)).join(',\\ ')}\ \mathrm{kN}`}</FitTex>
      </div>
      <HowToRead
        items={[
          <>紺の矢印が、フーチングの底に働く鉛直力。中心(紫の点線)からずれると、曲げ M = V e が加わる。</>,
          <>杭の横の矢印が、杭頭が受ける軸力(上向きの矢印が押込み、下向きが引抜き)。中心から遠い杭ほど、曲げの影響が大きい。許容の値を超えると赤。</>,
          <>実際の杭基礎は、杭の軸方向・横方向のばねでモデルを作って解く(地震時は水平力も)。計算書の杭頭の反力の合計が、作用力と一致するかを確かめる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図2.5-4: 桁かかり長(支間をつかんで動かす) */
export function SeatFig() {
  const [l, setL] = useState(40);
  const svg = useRef<SVGSVGElement>(null);
  const need = seatNeed(l);
  const ok = SEAT.have >= need - 1e-9;
  const k = 150; // 1 m あたり
  const xe = 330; // 下部構造の縁
  const ax0 = 60;
  const ax1 = 440;
  const ya = 250;
  const AX = (v: number) => ax0 + ((ax1 - ax0) * (v - 10)) / 140;
  const setTo = (v: number) => setL(Math.min(150, Math.max(10, Math.round(v))));
  const dl = given(`支間 l = ${l} m`, String.raw`l = ${l}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, '桁の支間の長さ。');
  const dN: Derivation = { title: `必要な桁かかり長 = ${tn(need)} m`, lines: [String.raw`S_{EM} = 0.7 + 0.005\,l = 0.7 + 0.005 \times ${l} = ${tn(need)}\ \mathrm{m}`], note: '道路橋示方書 V の、桁かかり長の最小値の式の形(原典での確認はまだ)。ほかに、地震時の支承部の移動量と地盤のひずみから求める値もあり、大きい方をとる。' };
  const dH = given(`図面の桁かかり長 = ${SEAT.have} m`, String.raw`S_E = ${SEAT.have}\ \mathrm{m}\ \ (\text{与えた値})`, '桁の端から、下部構造の頂部の縁までの長さ(例の値)。');
  return (
    <Fig n="2.5-4" title="桁かかり長: 地震で桁がずれても、下部構造から落ちない長さを確保する" caption={`桁の端と橋台の頂部の側面の模式図。図面の桁かかり長 ${SEAT.have} m は例の値。必要な長さは、道路橋示方書 V の最小値の式の形(原典での確認はまだ)。`}>
      <p className="text-[13px] text-ink-dim">下の軸の ○ をつかんで左右に動かすと、支間が変わる。</p>
      <svg ref={svg} viewBox="0 30 480 270" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="桁かかり長">
        <Markers id="a25s" />
        {/* 下部構造 */}
        <rect x={xe - 260} y={130} width={260} height={60} fill="#e2e8f0" stroke={GRAY} />
        <text x={xe - 250} y={180} fontSize={10.5} fill={C.dim}>
          橋台の頂部
        </text>
        {/* 桁 */}
        <rect x={xe - k * SEAT.have} y={90} width={k * SEAT.have + 140} height={32} fill="#cbd5e1" stroke={GRAY} />
        <path d={`M${xe - k * SEAT.have + 30},130L${xe - k * SEAT.have + 38},122L${xe - k * SEAT.have + 46},130Z`} fill={GRAY} />
        <text x={xe + 60} y={110} fontSize={10.5} fill={C.dim}>
          桁 →
        </text>
        {/* 図面の値 */}
        <line x1={xe - k * SEAT.have} y1={80} x2={xe} y2={80} stroke={NAVY} strokeWidth={1.5} markerStart="url(#a25sn)" markerEnd="url(#a25sn)" />
        <Val how={dH} x={xe - (k * SEAT.have) / 2} y={72} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          図面 <Is id="s_SE" m="S" s="E" />= {SEAT.have} m
        </Val>
        {/* 必要な値 */}
        <rect x={xe - k * need} y={194} width={k * need} height={10} fill={ok ? C.green : C.red} fillOpacity={0.35} />
        <line x1={xe - k * need} y1={124} x2={xe - k * need} y2={206} stroke={ok ? C.green : C.red} strokeWidth={2} strokeDasharray="4 3" />
        <Val how={dN} x={xe - (k * need) / 2} y={220} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={ok ? C.green : C.red} style={halo}>
          必要 <Is id="s_SEM" m="S" s="EM" />= {tn(need)} m {ok ? '満たす' : '足りない'}
        </Val>
        <line x1={xe} y1={124} x2={xe} y2={206} stroke={GRAY} />
        {/* 支間の軸 */}
        <line x1={ax0} y1={ya} x2={ax1} y2={ya} stroke={GRAY} strokeWidth={3} strokeLinecap="round" />
        {[10, 50, 100, 150].map((v) => (
          <text key={v} x={AX(v)} y={ya + 24} textAnchor="middle" fontSize={10} fill={C.dim}>
            {v}
          </text>
        ))}
        <DragX svg={svg} hit={{ x: AX(l) - 22, y: ya - 22, w: 44, h: 44 }} onX={(x) => setTo(10 + ((x - ax0) * 140) / (ax1 - ax0))} onStep={(dd) => setTo(l + dd)} label="支間" valueText={`${l} m`}>
          <Grip x={AX(l)} y={ya} color={VIOLET} r={9} />
        </DragX>
        <Val how={dl} x={Math.min(Math.max(AX(l), 110), 390)} y={ya + 40} textAnchor="middle" fontSize={12} fontWeight={700} fill={VIOLET}>
          支間 <I id="s_lspan">l</I> = {l} m
        </Val>
      </svg>
      <HowToRead
        items={[
          <>紺が図面の桁かかり長(桁の端から下部構造の縁まで)。緑・赤の帯が、必要な最小の長さ。支間が長いほど、温度・地震で桁の端が大きく動くので、長く要る。</>,
          <>桁かかり長が足りないと、地震で桁がずれたときに、下部構造から落ちる。落橋防止の構造(ケーブル・ストッパー)は、桁かかり長と組み合わせて働く。</>,
          <>図面で、桁の端・支承・下部構造の縁の位置から桁かかり長を読み、計算書の必要な値と比べる。斜めの橋・曲がった橋は、桁が回転して落ちやすいので、別の確かめも要る。</>,
        ]}
      />
    </Fig>
  );
}
