import { useRef, useState } from 'react';
import { C, Fig } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { COMP, MESH, offset, richardson, sFit, uFit } from './b3calc.ts';
import { GRAY, GREEN, I, Is, NAVY, SVG_STYLE, Status, given, halo, logPos, logVal, tn } from './figKit.tsx';

// ======================================================================
/** 図B3.2-3: メッシュの収束(要素の寸法の ○ を左右に動かす) */
export function MeshFig() {
  const [h, setH] = useState(25);
  const svg = useRef<SVGSVGElement>(null);
  const HMAX = 200;
  const HMIN = 5;
  const x0 = 60;
  const x1 = 440;
  // 寸法が小さい(細かい)ほど右
  const X = (hh: number) => x0 + (x1 - x0) * (1 - logPos(hh, HMIN, HMAX));
  const inv = (px: number) => logVal(1 - (px - x0) / (x1 - x0), HMIN, HMAX);
  const setTo = (v: number) => setH(Math.round(Math.min(HMAX, Math.max(HMIN, v))));
  const ru = richardson(MESH.u);
  const sq = sFit(h);
  const yU = (u: number) => 150 - ((u - 4.4) / (5.0 - 4.4)) * 90;
  const yS = (s: number) => 300 - ((s - 100) / (600 - 100)) * 110;
  const cu: string[] = [];
  const cs: string[] = [];
  for (let f = 0; f <= 1.0001; f += 0.01) {
    const hh = logVal(1 - f, HMIN, HMAX);
    cu.push(`${cu.length ? 'L' : 'M'}${X(hh).toFixed(1)},${yU(uFit(hh)).toFixed(1)}`);
    cs.push(`${cs.length ? 'L' : 'M'}${X(hh).toFixed(1)},${yS(Math.min(620, sFit(hh).s)).toFixed(1)}`);
  }
  const dRich: Derivation = {
    title: `変位の収束の次数 p = ${tn(ru.p, 2)}、外挿値 = ${tn(ru.inf, 3)} mm`,
    lines: [
      String.raw`p = \log_2 \frac{${MESH.u[1]} - ${MESH.u[0]}}{${MESH.u[2]} - ${MESH.u[1]}} = \log_2 ${tn((MESH.u[1] - MESH.u[0]) / (MESH.u[2] - MESH.u[1]), 2)} = ${tn(ru.p, 2)}`,
      String.raw`\text{寸法 0 の外挿} = ${MESH.u[2]} + \frac{${MESH.u[2]} - ${MESH.u[1]}}{2^{${tn(ru.p, 2)}} - 1} = ${tn(ru.inf, 3)}\ \mathrm{mm}`,
    ],
    note: `要素の寸法を半分ずつにした 3 つの結果から求める(リチャードソンの外挿)。25 mm の結果と外挿値の差は ${tn(ru.err * 100, 2)} %。`,
  };
  const dS: Derivation = {
    title: `隅の応力の増え方: 寸法を半分にすると ${tn(2 ** sq.q, 2)} 倍`,
    lines: [String.raw`\frac{${MESH.s[2]}}{${MESH.s[1]}} = ${tn(MESH.s[2] / MESH.s[1], 3)},\quad \frac{${MESH.s[1]}}{${MESH.s[0]}} = ${tn(MESH.s[1] / MESH.s[0], 3)}`, String.raw`\text{当てはめ} = ${MESH.s[2]} \times \left(\frac{25}{${h}}\right)^{${tn(sq.q, 3)}} = ${tn(sq.s, 0)}\ \mathrm{N/mm^2}`],
    note: '増え方が一定の比で続き、ある値に近づかない。直角の入隅の弾性の解は、隅からの距離の −0.46 乗で無限大になる(特異点)。当てはめの指数もそれに近い。',
  };
  const dU: Derivation = {
    title: `寸法 ${h} mm の変位(当てはめ)= ${tn(uFit(h), 3)} mm`,
    lines: [String.raw`${tn(ru.inf, 3)} - C \times ${h}^{${tn(ru.p, 2)}} = ${tn(uFit(h), 3)}\ \mathrm{mm}`],
    note: '3 つの結果を通る当てはめの曲線(C は 25 mm の点を通るように決めた)。',
  };
  const pt = (i: number) => given(`寸法 ${MESH.h[i]} mm の結果`, String.raw`\text{変位}\ ${MESH.u[i]}\ \mathrm{mm},\quad \text{隅の応力}\ ${MESH.s[i]}\ \mathrm{N/mm^2}\ \ (\text{例題の値})`, '例題の、説明用の仮の数値。');
  return (
    <Fig n="B3.2-3" title="メッシュの収束: 変位は収束するが、入隅の応力は細かくするほど増え続ける" caption="例題の 3 つのメッシュの結果(説明用の仮の数値)と、それを通る当てはめの曲線。横軸は要素の寸法(対数、右ほど細かい)。">
      <p className="text-[13px] text-ink-dim">下の軸の ○ をつかんで左右に動かすと、要素の寸法が変わり、当てはめの値が出る。</p>
      <svg ref={svg} viewBox="0 30 480 320" className="mt-1 w-full select-none" style={SVG_STYLE} role="group" aria-label="要素の寸法と、変位・隅の応力">
        <text x={x0} y={48} fontSize={10.5} fill={C.dim}>
          最大の変位(mm)
        </text>
        <line x1={x0} y1={150} x2={x1} y2={150} stroke={C.axis} pointerEvents="none" />
        <line x1={x0} y1={yU(ru.inf)} x2={x1} y2={yU(ru.inf)} stroke={GREEN} strokeDasharray="5 3" pointerEvents="none" />
        <Val how={dRich} x={x0 + 4} y={yU(ru.inf) - 6} fontSize={10.5} fill={GREEN} style={halo}>
          外挿 {tn(ru.inf, 2)}
        </Val>
        <path d={cu.join('')} fill="none" stroke={C.teal} strokeWidth={2} pointerEvents="none" />
        <text x={x0} y={188} fontSize={10.5} fill={C.dim}>
          開口の隅の最大の応力(N/mm²)
        </text>
        <line x1={x0} y1={300} x2={x1} y2={300} stroke={C.axis} pointerEvents="none" />
        <path d={cs.join('')} fill="none" stroke={C.red} strokeWidth={2} pointerEvents="none" />
        {[100, 300, 500].map((s) => (
          <text key={s} x={x0 - 6} y={yS(s) + 4} textAnchor="end" fontSize={9.5} fill={C.dim}>
            {s}
          </text>
        ))}
        {[4.5, 4.7, 4.9].map((u) => (
          <text key={u} x={x0 - 6} y={yU(u) + 4} textAnchor="end" fontSize={9.5} fill={C.dim}>
            {u}
          </text>
        ))}
        {MESH.h.map((hh, i) => (
          <g key={hh}>
            <circle cx={X(hh)} cy={yU(MESH.u[i])} r={4.5} fill={NAVY} pointerEvents="none" />
            <circle cx={X(hh)} cy={yS(MESH.s[i])} r={4.5} fill={NAVY} pointerEvents="none" />
            <Val how={pt(i)} x={X(hh)} y={yU(MESH.u[i]) + 18} textAnchor="middle" fontSize={10.5} fill={NAVY} style={halo}>
              {MESH.u[i]}
            </Val>
            <Val how={pt(i)} x={X(hh) - 8} y={yS(MESH.s[i]) - 8} textAnchor="end" fontSize={10.5} fill={NAVY} style={halo}>
              {MESH.s[i]}
            </Val>
            <text x={X(hh)} y={316} textAnchor="middle" fontSize={9.5} fill={C.dim}>
              {hh}
            </text>
          </g>
        ))}
        <text x={x1} y={330} textAnchor="end" fontSize={9.5} fill={C.dim}>
          要素の寸法(mm)→ 細かい
        </text>
        <line x1={X(h)} y1={60} x2={X(h)} y2={300} stroke={GRAY} strokeDasharray="2 3" pointerEvents="none" />
        <DragX svg={svg} hit={{ x: X(h) - 22, y: 278, w: 44, h: 44 }} onX={(px) => setTo(inv(px))} onStep={(k) => setTo(h * (k > 0 ? 0.9 : 1.1))} label="要素の寸法" valueText={`${h} mm`}>
          <Grip x={X(h)} y={300} color={NAVY} r={9} />
        </DragX>
        <Val how={dU} x={x1} y={74} textAnchor="end" fontSize={11.5} fontWeight={700} fill={C.teal} style={halo}>
          {h} mm: 変位 {tn(uFit(h), 3)}
        </Val>
        <Val how={dS} x={x1} y={206} textAnchor="end" fontSize={11.5} fontWeight={700} fill={C.red} style={halo}>
          {h} mm: 隅の応力 {tn(sq.s, 0)}
        </Val>
      </svg>
      <Status>
        変位は 50 → 25 mm で {tn(((MESH.u[2] - MESH.u[1]) / MESH.u[2]) * 100, 1)} % しか変わらず、収束している(<ValB how={dRich}>外挿</ValB> との差 {tn(ru.err * 100, 2)} %)。隅の応力は、寸法を半分にするたびに約 {tn(2 ** sq.q, 2)} 倍になり、収束しない(<ValB how={dS}>増え方</ValB>)。
        {h < 25 ? ` さらに細かい ${h} mm では ${tn(sq.s, 0)} N/mm² になる計算。この点の値で照査してはいけない。` : ''}
      </Status>
      <HowToRead
        items={[
          <>紺の点が例題の 3 つのメッシュの結果。曲線はそれを通る当てはめ。上が変位、下が開口の隅の応力。</>,
          <>変位は細かくするほど一定の値(緑の点線)に近づく。隅の応力は近づかない。入隅の応力の特異点の典型。</>,
          <>メッシュの収束は「見たい量」について確かめさせる。特異点の値は、少し離れた位置の値・断面力・基準の評価の方法(ホットスポット応力など)に置き換えさせる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B3.2-2: 合成桁のオフセット(床版の図心の ○ を上下に動かす) */
export function OffsetFig() {
  const [e, setE] = useState(0);
  const svg = useRef<SVGSVGElement>(null);
  const r = offset(e);
  const k = 0.12; // 1 mm あたりの px
  const yg = 200; // 鋼桁の図心
  const ys = yg - e * k; // 床版の図心(モデルの位置)
  const ysTrue = yg - COMP.e * k;
  const setTo = (v: number) => setE(Math.round(Math.min(COMP.e, Math.max(0, v)) / 25) * 25);
  const dI: Derivation = {
    title: `合成の断面二次モーメント I = ${tn(r.I / 1e9, 2)}×10⁹ mm⁴`,
    lines: [
      String.raw`I = I_g + I_c + \frac{A_g A_c}{A_g + A_c}\, e^2`,
      String.raw`= ${tn(COMP.Ig / 1e9, 2)} \times 10^9 + ${tn(COMP.Ic / 1e9, 3)} \times 10^9 + ${tn(r.share, 0)} \times ${e}^2 = ${tn(r.I / 1e9, 2)} \times 10^9\ \mathrm{mm^4}`,
    ],
    note: '床版はヤング係数比 7 で鋼に換算した。e = 0 は、床版と鋼桁を同じ節点の線に置いた(オフセットを入れない)モデル。',
  };
  const dRatio: Derivation = {
    title: `たわみ ÷ 実物のたわみ = ${tn(r.ratio, 2)}`,
    lines: [String.raw`\frac{\text{実物の}\ I}{I} = \frac{${tn(r.Ifull / 1e9, 2)}}{${tn(r.I / 1e9, 2)}} = ${tn(r.ratio, 2)}`],
    note: 'たわみは曲げ剛性に反比例する。応力の分布(床版と鋼桁の受け持ち)も実物と違ってくる。',
  };
  const dE = given(`図心の間の距離 e = ${e} mm`, String.raw`e = ${e}\ \mathrm{mm}\ \ (\text{つかんで動かした値})`, `実物は ${COMP.e} mm(鋼桁の高さ 1,400 mm の半分 + 床版の厚さ 250 mm の半分、例の値)。`);
  return (
    <Fig n="B3.2-2" title="オフセット: 床版と鋼桁を同じ線に置くと、剛性を何倍も小さく見積もる" caption="鋼桁(断面積 20,000 mm²・断面二次モーメント 4.0×10⁹ mm⁴)と床版(幅 2,500・厚さ 250 mm、ヤング係数比 7)の合成桁を、2 本のはり要素で表した模式(寸法は例の値)。">
      <p className="text-[13px] text-ink-dim">床版の線の ○ をつかんで上下に動かすと、モデルの中の図心の間の距離(オフセット)が変わる。</p>
      <svg ref={svg} viewBox="0 36 480 292" className="mt-1 w-full select-none" style={SVG_STYLE} role="group" aria-label="合成桁のオフセットと剛性">
        {/* 実物の断面 */}
        <text x={40} y={56} fontSize={12} fill={C.dim}>
          実物の断面
        </text>
        <rect x={20} y={ysTrue - 15} width={120} height={30} fill="#e2e8f0" stroke={GRAY} pointerEvents="none" />
        <rect x={74} y={ysTrue + 15} width={12} height={yg - ysTrue + 70} fill="#cbd5e1" stroke={GRAY} pointerEvents="none" />
        <rect x={56} y={yg + 82} width={48} height={8} fill="#cbd5e1" stroke={GRAY} pointerEvents="none" />
        {/* モデル */}
        <text x={170} y={56} fontSize={12} fill={C.dim}>
          モデル(2 本のはり要素と剛な棒)
        </text>
        <line x1={190} y1={yg} x2={440} y2={yg} stroke={NAVY} strokeWidth={4} pointerEvents="none" />
        <text x={442} y={yg + 4} fontSize={12} fill={NAVY}>
          鋼桁
        </text>
        <line x1={190} y1={ys} x2={440} y2={ys} stroke={C.teal} strokeWidth={4} pointerEvents="none" />
        {[210, 270, 330, 390].map((x) => (
          <line key={x} x1={x} y1={ys} x2={x} y2={yg} stroke={GRAY} strokeDasharray="3 3" pointerEvents="none" />
        ))}
        <line x1={170} y1={ysTrue} x2={185} y2={ysTrue} stroke={C.teal} strokeDasharray="2 2" pointerEvents="none" />
        <text x={186} y={ysTrue - 6} fontSize={11} fill={C.teal}>
          実物の床版の図心
        </text>
        <DragX svg={svg} axis="y" hit={{ x: 278, y: ys - 22, w: 44, h: 44 }} onX={(py) => setTo((yg - py) / k)} onStep={(kk) => setTo(e + kk * 25)} label="図心の間の距離" valueText={`${e} mm`}>
          <Grip x={300} y={ys} color={C.teal} r={9} dir="y" />
        </DragX>
        <Val how={dE} x={330} y={Math.min(ys - 8, yg - 24)} fontSize={14} fontWeight={700} fill={C.teal} style={halo}>
          床版 <I id="s_eoff">e</I> = {e} mm
        </Val>
        <Val how={dI} x={190} y={yg + 42} fontSize={14} fill={NAVY} style={halo}>
          <I id="s_Icomp">I</I> = {tn(r.I / 1e9, 2)}×10⁹ mm⁴
        </Val>
        <Val how={dRatio} x={190} y={yg + 66} fontSize={14} fontWeight={700} fill={r.ratio > 1.05 ? C.red : GREEN} style={halo}>
          たわみは実物の {tn(r.ratio, 2)} 倍
        </Val>
        <Val how={given(`鋼桁 Ig = ${tn(COMP.Ig / 1e9, 1)}×10⁹ mm⁴`, String.raw`I_g = ${tn(COMP.Ig / 1e9, 1)} \times 10^9\ \mathrm{mm^4},\quad A_g = ${COMP.Ag.toLocaleString()}\ \mathrm{mm^2}\ \ (\text{与えた値})`, '鋼桁だけの値(例の値)。')} x={94} y={yg + 30} fontSize={13} fill={NAVY} style={halo}>
          <Is id="s_Ig" m="I" s="g" />・<Is id="s_Ag" m="A" s="g" />
        </Val>
        <Val how={given(`床版 Ac = ${tn(COMP.Ac, 0)} mm²`, String.raw`A_c = \frac{2500 \times 250}{7} = ${tn(COMP.Ac, 0)}\ \mathrm{mm^2},\quad I_c = ${tn(COMP.Ic / 1e8, 2)} \times 10^8\ \mathrm{mm^4}`, '床版をヤング係数比 7 で鋼に換算した値(例の値)。')} x={80} y={ysTrue + 5} textAnchor="middle" fontSize={13} fill={NAVY} style={halo}>
          <Is id="s_Acs" m="A" s="c" />・<Is id="s_Ic" m="I" s="c" />
        </Val>
      </svg>
      <Status>
        オフセット {e} mm のモデルの剛性は、実物の {tn(1 / r.ratio, 2)} 倍、たわみは <ValB how={dRatio}>{tn(r.ratio, 2)}</ValB> 倍。
        {e === 0 ? ' 床版と鋼桁を同じ線に置くと、合成の効果がまったく入らない。' : e < COMP.e ? ' オフセットが実物より小さい。' : ' 実物どおり。'}
      </Status>
      <HowToRead
        items={[
          <>左が実物の断面、右がモデル。鋼桁と床版をそれぞれはり要素にし、剛な棒でつなぐ。</>,
          <>床版の線を鋼桁の線に重ねる(e = 0)と、2 本が別々に曲がるだけになり、合成桁の剛性が出ない。</>,
          <>モデル図で、要素の線の位置(図心か上の縁か)と、オフセット・剛域の入れ方を確かめさせる。柱と梁の接合部の剛域も同じ。</>,
        ]}
      />
    </Fig>
  );
}
