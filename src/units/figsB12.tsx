import { useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymT, Val } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { CITE_NAME, RET, TRACE, kaSlope, slopeCase } from './codes.ts';
import type { CiteCase, Mark } from './codes.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const VIOLET = '#6d28d9';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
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

// ======================================================================
/** 図B1.2-1: 計算書の照査から、引用した基準・版・条文の適用条件・構造物の条件までを順に追う */
const MARK: Record<Mark, { icon: string; cls: string; word: string }> = {
  ok: { icon: '✓', cls: 'border-[#16a34a] bg-[#ecfdf3]', word: '合う' },
  warn: { icon: '△', cls: 'border-[#ca8a04] bg-[#fefce8]', word: '確かめが要る' },
  ng: { icon: '✕', cls: 'border-[#e11d48] bg-[#fff1f2]', word: '合わない' },
};
export function TraceFig() {
  const [c, setC] = useState<CiteCase>('old');
  const steps = TRACE[c];
  const first = steps.findIndex((s) => s.mark === 'ng');
  return (
    <Fig n="B1.2-1" title="引用を、条文の適用条件と構造物の条件まで追う" caption="成果物の適用基準の一覧の 1 行を、上から順に確かめる手順の模式。例の内容は説明用で、基準の条の番号・規定は、指定された版の原典で確かめること。">
      <p className="text-[13px] text-ink-dim">例を選ぶと、どの段で食い違いが見つかるかが変わる。</p>
      <Seg value={c} options={(['ok', 'old', 'range', 'borrow'] as CiteCase[]).map((k) => [k, CITE_NAME[k]] as [CiteCase, string])} onChange={setC} />
      <ol className="mt-2 space-y-1">
        {steps.map((s, i) => {
          const m = MARK[s.mark];
          return (
            <li key={s.name}>
              <div className={`rounded-lg border px-2.5 py-1.5 leading-snug ${m.cls}`}>
                <p className="text-[13.5px] font-bold">
                  <span aria-hidden className="mr-1.5">
                    {m.icon}
                  </span>
                  {i + 1}. {s.name}
                  <span className="ml-2 text-[11.5px] font-normal text-ink-dim">({m.word})</span>
                </p>
                <p className="text-[13px]">{s.text}</p>
              </div>
              {i < steps.length - 1 && <p className="text-center text-[11px] leading-none text-ink-dim">▼</p>}
            </li>
          );
        })}
      </ol>
      <div className="mt-2 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        {first < 0 ? (steps.some((s) => s.mark === 'warn') ? '食い違いはないが、確かめの要る段がある。' : '全部の段が合う。引用は条文まで追えて、適用条件も構造物に合う。') : `${first + 1} 段目(${steps[first].name})で食い違いが見つかる。`}
        {' '}基準の名前だけを見て止めず、版・条文・適用条件・構造物の条件まで追う。
      </div>
      <HowToRead
        items={[
          <>緑の ✓ が合う段、黄の △ が確かめの要る段、赤の ✕ が合わない段。</>,
          <>上の段が合っていても、下の段で食い違うことが多い(名前と版は正しいが、条文の前提が構造物に合わない、など)。</>,
          <>準用は誤りではない。準用の理由と範囲が書かれていないことを指摘する。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B1.2-2: 式の適用条件の外で使うと、結果がずれる(背面の地表面の傾きをつかんで動かす) */
export function SlopeFig() {
  const [beta, setBeta] = useState(20);
  const svg = useRef<SVGSVGElement>(null);
  const r = slopeCase(beta);
  const xw = 150; // 壁の背面
  const yt = 110; // 壁の天端
  const yb = 270; // 壁の底
  const run = 180;
  const rad = (d: number) => (d * Math.PI) / 180;
  const ys = yt - run * Math.tan(rad(beta));
  const setTo = (d: number) => setBeta(Math.round(Math.min(25, Math.max(0, d))));
  const kp = 2; // 圧力 1 kPa あたりの px
  const p0 = r.ka0 * RET.gamma * RET.H;
  const p1 = r.ka * RET.gamma * RET.H;
  const ya = yb - (yb - yt) / 3; // 合力の高さ(底から H/3)
  const kf = 1; // 力 1 kN/m あたりの px
  const L1 = r.pa * kf;
  const L0 = r.pa0 * kf;
  const tail1 = { x: xw + L1 * Math.cos(rad(beta)), y: ya - L1 * Math.sin(rad(beta)) };
  const col = r.ratio > 1.0001 ? C.yld : '#16a34a';
  const dB = given(`地表面の傾き β = ${beta}°`, String.raw`\beta = ${beta}^\circ\ \ (\text{つかんで動かした値})`, '擁壁の背面の地表面の傾き(例)。');
  const dPhi = given(`内部摩擦角 φ = ${RET.phi}°`, String.raw`\phi = ${RET.phi}^\circ\ \ (\text{与えた値})`, '背面の土の内部摩擦角(例の値)。');
  const dG = given(`土の単位体積重量 γ = ${RET.gamma} kN/m³`, String.raw`\gamma = ${RET.gamma}\ \mathrm{kN/m^3}\ \ (\text{与えた値})`, '背面の土の単位体積重量(例の値)。');
  const dH = given(`壁の高さ H = ${RET.H} m`, String.raw`H = ${RET.H}\ \mathrm{m}\ \ (\text{与えた値})`, '擁壁の高さ(例の値)。');
  const dKa0: Derivation = {
    title: `水平とした式の Ka = ${tn(r.ka0, 3)}`,
    lines: [String.raw`K_a = \frac{1 - \sin\phi}{1 + \sin\phi} = \frac{1 - \sin ${RET.phi}^\circ}{1 + \sin ${RET.phi}^\circ} = ${tn(r.ka0, 3)}`],
    note: 'ランキンの式で、背面の地表面が水平(β = 0)のとき。計算書が引用した式。',
  };
  const cb = Math.cos(rad(beta));
  const cp = Math.cos(rad(RET.phi));
  const dKa: Derivation = {
    title: `傾きを入れた Ka = ${tn(r.ka, 3)}`,
    lines: [
      String.raw`K_a = \cos\beta\,\frac{\cos\beta - \sqrt{\cos^2\beta - \cos^2\phi}}{\cos\beta + \sqrt{\cos^2\beta - \cos^2\phi}}`,
      String.raw`= ${tn(cb, 4)} \times \frac{${tn(cb, 4)} - \sqrt{${tn(cb * cb, 4)} - ${tn(cp * cp, 4)}}}{${tn(cb, 4)} + \sqrt{${tn(cb * cb, 4)} - ${tn(cp * cp, 4)}}} = ${tn(r.ka, 3)}`,
    ],
    note: `ランキンの式で、背面の地表面が β = ${beta}° で傾くとき(壁の背面は鉛直で滑らか)。土圧は地表面に平行に働く。β = 0 で上の式と同じ。`,
  };
  const dPa = (ka: number, pa: number, which: string): Derivation => ({
    title: `${which}の Pa = ${tn(pa, 1)} kN/m`,
    lines: [String.raw`P_a = \tfrac{1}{2} K_a \gamma H^2 = 0.5 \times ${tn(ka, 3)} \times ${RET.gamma} \times ${RET.H}^2 = ${tn(pa, 1)}\ \mathrm{kN/m}`],
    note: '壁の幅 1 m あたりの主働土圧の合力。作用する高さは底から H/3。',
  });
  const dRatio: Derivation = {
    title: `土圧の比 = ${tn(r.ratio, 3)}`,
    lines: [String.raw`\frac{K_a(\beta = ${beta}^\circ)}{K_a(\beta = 0)} = \frac{${tn(r.ka, 3)}}{${tn(r.ka0, 3)}} = ${tn(r.ratio, 3)}`],
    note: r.ratio > 1.0001 ? '水平とした式は、土圧をこの比の分だけ小さく見積もる(危険側)。' : '地表面が水平なので、式の前提に合う。',
  };
  return (
    <Fig n="B1.2-2" title="式を適用条件の外で使うと、結果がずれる: 背面が傾いた擁壁の土圧" caption={`擁壁の高さ ${RET.H} m・土の単位体積重量 ${RET.gamma} kN/m³・内部摩擦角 ${RET.phi}°(例の値)。ランキンの式で、壁の背面は鉛直で滑らか、地下水と上載荷重はないとした。圧力と力の矢印は、それぞれ同じ縮尺。`}>
      <p className="text-[13px] text-ink-dim">右上の ○ をつかんで上下に動かすと、背面の地表面の傾きが変わる。</p>
      <svg ref={svg} viewBox="0 10 480 335" className="mt-1 w-full select-none" style={{ touchAction: 'pinch-zoom' }} role="group" aria-label="背面の地表面の傾きと主働土圧">
        <defs>
          <marker id="b12n" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0L10,5L0,10z" fill={NAVY} />
          </marker>
          <marker id="b12g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0L10,5L0,10z" fill={GRAY} />
          </marker>
        </defs>
        {/* 土 */}
        <path d={`M${xw},${yt}L${xw + run},${ys}L470,${ys}L470,${yb}L${xw},${yb}Z`} fill={C.brown} fillOpacity={0.12} pointerEvents="none" />
        <line x1={xw} y1={yt} x2={xw + run} y2={ys} stroke={C.brown} strokeWidth={2} pointerEvents="none" />
        <line x1={xw + run} y1={ys} x2={470} y2={ys} stroke={C.brown} strokeWidth={2} pointerEvents="none" />
        <line x1={xw} y1={yt} x2={470} y2={yt} stroke={GRAY} strokeDasharray="4 3" pointerEvents="none" />
        <text x={466} y={yt - 4} textAnchor="end" fontSize={10} fill={C.dim}>
          水平の場合
        </text>
        {/* 地面と壁 */}
        <rect x={20} y={yb} width={450} height={8} fill="#cbd5e1" pointerEvents="none" />
        <rect x={xw - 22} y={yt} width={22} height={yb - yt} fill="#e2e8f0" stroke={GRAY} pointerEvents="none" />
        <text x={xw - 11} y={yt - 6} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.ink}>
          擁壁
        </text>
        {/* 高さ */}
        <line x1={xw - 40} y1={yt} x2={xw - 40} y2={yb} stroke={VIOLET} pointerEvents="none" />
        <Val how={dH} x={xw - 46} y={(yt + yb) / 2} textAnchor="end" fontSize={11.5} fontWeight={700} fill={VIOLET} style={halo}>
          <I id="s_Hret">H</I> = {RET.H} m
        </Val>
        {/* 圧力の分布(水平とした式: 点線、傾きを入れた式: 実線) */}
        <path d={`M${xw},${yt}L${xw + p0 * kp},${yb}L${xw},${yb}`} fill="none" stroke={GRAY} strokeDasharray="4 3" pointerEvents="none" />
        <path d={`M${xw},${yt}L${xw + p1 * kp},${yb}L${xw},${yb}Z`} fill={NAVY} fillOpacity={0.1} stroke={NAVY} strokeWidth={1.5} pointerEvents="none" />
        {/* 合力 */}
        <line x1={xw + L0} y1={ya} x2={xw + 2} y2={ya} stroke={GRAY} strokeWidth={2} strokeDasharray="5 3" markerEnd="url(#b12g)" pointerEvents="none" />
        <line x1={tail1.x} y1={tail1.y} x2={xw + 2} y2={ya} stroke={NAVY} strokeWidth={3} markerEnd="url(#b12n)" pointerEvents="none" />
        <text x={tail1.x + 4} y={tail1.y - 4} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <Is id="s_PaRet" m="P" s="a" />
        </text>
        {/* 傾き */}
        <Val how={dB} x={xw + 70} y={yt - 8 - 70 * Math.tan(rad(beta)) * 0.5} fontSize={12} fontWeight={700} fill={C.brown} style={halo}>
          <I id="s_betaBf">β</I> = {beta}°
        </Val>
        <Val how={dG} x={20} y={40} fontSize={11.5} fill={NAVY} style={halo}>
          土 <I id="s_gs">γ</I> = {RET.gamma} kN/m³
        </Val>
        <Val how={dPhi} x={20} y={58} fontSize={11.5} fill={NAVY} style={halo}>
          <I id="s_phi">φ</I> = {RET.phi}°
        </Val>
        <DragX svg={svg} axis="y" hit={{ x: xw + run - 22, y: ys - 22, w: 44, h: 44 }} onX={(py) => setTo((Math.atan(Math.max(0, yt - py) / run) * 180) / Math.PI)} onStep={(k) => setTo(beta + k)} label="背面の地表面の傾き" valueText={`${beta} 度`}>
          <Grip x={xw + run} y={ys} color={C.brown} r={9} dir="y" />
        </DragX>
        {/* 結果 */}
        <Val how={dKa0} x={20} y={300} fontSize={11.5} fill={GRAY} style={halo}>
          水平とした式: <Is id="s_KaBeta" m="K" s="a" />= {tn(r.ka0, 3)}
        </Val>
        <Val how={dPa(r.ka0, r.pa0, '水平とした式')} x={250} y={300} fontSize={11.5} fill={GRAY} style={halo}>
          <Is id="s_PaRet" m="P" s="a" />= {tn(r.pa0, 1)} kN/m
        </Val>
        <Val how={dKa} x={20} y={318} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          傾きを入れた式: <Is id="s_KaBeta" m="K" s="a" />= {tn(r.ka, 3)}
        </Val>
        <Val how={dPa(r.ka, r.pa, '傾きを入れた式')} x={250} y={318} fontSize={11.5} fontWeight={700} fill={NAVY} style={halo}>
          <Is id="s_PaRet" m="P" s="a" />= {tn(r.pa, 1)} kN/m
        </Val>
        <Val how={dRatio} x={20} y={338} fontSize={12} fontWeight={700} fill={col} style={halo}>
          傾きを入れた土圧は、水平とした式の {tn(r.ratio, 2)} 倍
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        {beta === 0
          ? '地表面が水平なので、引用した式の前提に合う。'
          : `傾き ${beta}° で、土圧は水平とした式の ${tn(r.ratio, 2)} 倍(${tn((r.ratio - 1) * 100, 0)} % 大きい)。向きも地表面に平行に傾く。式の名前と出典が正しくても、前提が構造物に合わなければ使えない。`}
        {beta >= 22 ? ` 傾きが内部摩擦角 ${RET.phi}° に近づくと急に大きくなる(${RET.phi}° で Ka = cos φ = ${tn(kaSlope(RET.phi), 3)})。` : ''}
      </div>
      <HowToRead
        items={[
          <>茶の線が背面の地表面、灰の点線が「水平の場合」。紺の三角形と矢印が傾きを入れた土圧、灰の点線の三角形と矢印が水平とした式の土圧。</>,
          <>矢印の長さは合力に比例する。傾きを入れた土圧は、地表面に平行(下向きに傾く)に働く。</>,
          <>計算書が引用した式の前提(地表面が水平、壁の背面が鉛直で滑らか、地下水がない、など)を書き出し、構造物の条件と一つずつ比べる。</>,
        ]}
      />
    </Fig>
  );
}
