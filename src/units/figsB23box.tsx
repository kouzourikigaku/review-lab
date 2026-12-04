// B2-3 の図(通しの案件のボックスカルバート): 力の流れと、計算書の追い方
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { C, Fig } from '../doc/ui.tsx';
import { Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { BOX, HGT, SPAN, boxFrame, boxLoads } from './boxcase.ts';
import { BoxConcrete, DocPage, DocTable, FrameLine, MDiagram, Mark, SOIL, SOIL_LINE, mPoints } from './boxKit.tsx';
import { NAVY, SVG_STYLE, Status, given, halo } from './figKit.tsx';
import { useLinkFocus } from './structure.tsx';
import type { Focus } from './structTypes.ts';
import { SEC } from './boxcase.ts';

const SOLID = {
  soil: 'solid',
  concrete: 'solid',
  rebar: false,
  water: false,
} as const;
const FLOW_FOCUS: Omit<Focus, 'key'>[] = [
  {
    caption: '図B2.3-1 ① 箱と骨組',
    view: 'front',
    layers: { ...SOLID, surcharge: false },
    loads: { frame: true },
  },
  {
    caption: '図B2.3-1 ② 頂版の上の重さ',
    view: 'oblique',
    layers: { ...SOLID, soil: 'ghost', surcharge: true },
    hi: ['soilTop'],
    loads: { soilTop: true, live: 'on' },
  },
  {
    caption: '図B2.3-1 ③ 自重',
    view: 'oblique',
    layers: { ...SOLID, soil: 'ghost', surcharge: false },
    loads: { self: true },
  },
  {
    caption: '図B2.3-1 ④ 地盤の反力',
    view: 'front',
    layers: { ...SOLID, surcharge: false },
    loads: { react: true },
  },
  {
    caption: '図B2.3-1 ⑤ 横の土圧',
    view: 'front',
    layers: { ...SOLID, surcharge: false },
    loads: { earth: 'on' },
  },
  {
    caption: '図B2.3-1 ⑥ 曲げモーメント図',
    view: 'front',
    layers: { ...SOLID, surcharge: false },
    loads: { moment: 'good' },
  },
];

function traceFocus(st: number, open: boolean, fixed: boolean): Focus {
  const key = `trace-${st}-${open}-${fixed}`;
  const base = {
    key,
    view: 'front' as const,
    layers: { ...SOLID, surcharge: false },
  };
  const red = (at: [number, number, number], text: string) => [{ at, text, tone: 'red' as const }];
  if (st === 0)
    return {
      ...base,
      caption: '図B2.3-2 手順 1 入力: 部材の厚さ',
      hi: ['bottom'],
      hiTone: open ? 'red' : 'amber',
      tags: open ? red([SEC.cx, SEC.yB - 0.9, 0.1], '底版 図面 400 ↔ 計算書 350') : undefined,
    };
  if (st === 1)
    return {
      ...base,
      caption: '図B2.3-2 手順 2 荷重: 頂版の上',
      view: 'oblique',
      layers: { ...SOLID, soil: 'ghost', surcharge: true },
      hi: ['top'],
      hiTone: 'amber',
      loads: { live: open && !fixed ? 'missing' : 'on' },
      tags: open && !fixed ? red([SEC.cx, SEC.gl + 2.4, -6], '活荷重 10 kN/m² が計算書の頂版の荷重に無い') : undefined,
    };
  if (st === 2)
    return {
      ...base,
      caption: '図B2.3-2 手順 3 釣り合い',
      loads: {
        frame: true,
        earth: open ? (fixed ? 'on' : 'reversed') : undefined,
      },
      tags: open && !fixed ? red([SEC.cx, SEC.yB - 0.9, 0.1], '右の側壁の土圧の向きが逆') : undefined,
    };
  if (st === 3)
    return {
      ...base,
      caption: `図B2.3-2 手順 4 形(${fixed ? '直した' : '受け取った'}計算書)`,
      loads: { moment: fixed ? 'good' : open ? 'both' : 'bad' },
      tags: open && !fixed ? red([SEC.cx, SEC.yT + 1.1, 0.1], '左右で違う(灰色 = 正しい形)') : undefined,
    };
  return {
    ...base,
    caption: `図B2.3-2 手順 5 照査へ(${fixed ? '直した' : '受け取った'}計算書)`,
    loads: { moment: fixed ? 'good' : 'bad' },
    hi: open && !fixed ? ['cornerTL', 'cornerBR'] : undefined,
    tags: open && !fixed ? red([SEC.cx, SEC.yT + 1.1, 0.1], '符号が逆の隅 = 外側の鉄筋の照査が無い') : undefined,
  };
}

const f1 = (v: number) => v.toFixed(1);
const f2 = (v: number) => v.toFixed(2);

// ======================================================================
/** 図B2.3-1: 力の流れ(段を進めると、荷重・反力・土圧・曲げが順に出る) */
const STAGES = ['箱と骨組', '頂版の上の重さ', '自重', '地盤の反力', '横の土圧', '曲げモーメント図'];
export function FlowFig() {
  const [s, setS] = useState(0);
  const [auto, setAuto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useLinkFocus(ref, { key: `flow-${s}`, ...FLOW_FOCUS[s] });
  useEffect(() => {
    if (!auto) return;
    const id = setInterval(() => setS((v) => (v + 1) % STAGES.length), 2600);
    return () => clearInterval(id);
  }, [auto]);
  const ld = boxLoads();
  const r = boxFrame();
  const mp = mPoints(r.members);
  const k = 58;
  const ox = 83;
  const oy = 318;
  const X = (x: number) => ox + x * k;
  const Y = (y: number) => oy - y * k;
  const gy = Y(HGT + BOX.tTop / 2 + BOX.cover); // 地表
  const topOut = Y(HGT + BOX.tTop / 2);
  const botOut = Y(-BOX.tBot / 2);
  const wTop = ld.top * SPAN;
  const wWall = 2 * ld.selfWall * HGT;
  const wBot = ld.selfBot * SPAN;
  const Hs = ((ld.pTop + ld.pBot) / 2) * HGT;
  const dTop: Derivation = {
    title: `頂版にかかる荷重 = ${f1(ld.top)} kN/m² → ${f1(wTop)} kN`,
    lines: [
      String.raw`\text{土} + \text{活荷重} + \text{自重} = ${BOX.gSoil} \times ${BOX.cover.toFixed(1)} + ${BOX.live} + ${BOX.gConc} \times ${BOX.tTop} = ${f2(ld.top)}\ \mathrm{kN/m^2}`,
      String.raw`${f2(ld.top)} \times ${SPAN} = ${f1(wTop)}\ \mathrm{kN}\ \ (\text{奥行き 1 m あたり})`,
    ],
    note: '土の単位体積重量 18 kN/m³・土被り 2.0 m・活荷重 10 kN/m²(地表の等分布に置き換えた値)・鉄筋コンクリート 24.5 kN/m³。値は説明のための例。',
  };
  const dWall: Derivation = {
    title: `側壁の自重 = ${f1(wWall)} kN`,
    lines: [String.raw`${BOX.gConc} \times ${BOX.tWall} \times ${HGT} \times 2 = ${f1(wWall)}\ \mathrm{kN}`],
    note: '骨組の部材の長さ(中心線の高さ 2.875 m)で数えた。',
  };
  const dBot: Derivation = {
    title: `底版の自重 = ${f1(wBot)} kN`,
    lines: [String.raw`${BOX.gConc} \times ${BOX.tBot} \times ${SPAN} = ${f1(wBot)}\ \mathrm{kN}`],
    note: '',
  };
  const dDown: Derivation = {
    title: `下向きの合計 = ${f1(ld.total)} kN`,
    lines: [String.raw`${f1(wTop)} + ${f1(wWall)} + ${f1(wBot)} = ${f1(ld.total)}\ \mathrm{kN}`],
    note: '奥行き 1 m あたり。',
  };
  const dUp: Derivation = {
    title: `地盤の反力 = ${f1(ld.react)} kN/m² → ${f1(ld.react * SPAN)} kN`,
    lines: [String.raw`\frac{${f1(ld.total)}}{${SPAN}} = ${f2(ld.react)}\ \mathrm{kN/m^2},\qquad ${f2(ld.react)} \times ${SPAN} = ${f1(ld.react * SPAN)}\ \mathrm{kN}`],
    note: '底版の下の反力を等分布と仮定した(簡易な設計でよく使う仮定)。下向きの合計と必ず等しい。',
  };
  const dP: Derivation = {
    title: `側壁の土圧の合力 = ${f1(Hs)} kN(片側)`,
    lines: [
      String.raw`\text{上端}:\ ${BOX.K0} \times (${BOX.live} + ${BOX.gSoil} \times ${f2(ld.zTop)}) = ${f2(ld.pTop)}\ \mathrm{kN/m^2}`,
      String.raw`\text{下端}:\ ${BOX.K0} \times (${BOX.live} + ${BOX.gSoil} \times ${f2(ld.zBot)}) = ${f2(ld.pBot)}\ \mathrm{kN/m^2}`,
      String.raw`\frac{${f2(ld.pTop)} + ${f2(ld.pBot)}}{2} \times ${HGT} = ${f1(Hs)}\ \mathrm{kN}`,
    ],
    note: '土圧 = 静止土圧係数 0.5(例の値)×(活荷重 + 土の重さ × 深さ)。深さは、地表から骨組の頂版・底版の中心線まで。左右で同じ大きさ、向きが逆。',
  };
  const mv = (title: string, v: number, note: string) => given(`${title} = ${f1(v)} kN·m`, String.raw`M = ${f1(v)}\ \mathrm{kN\cdot m}\ \ (\text{骨組解析の結果、内側引張を正})`, note);
  const dSum: Derivation = {
    title: `頂版の隅と中央の曲げの和 = ${f1(-mp.tl + mp.topMax)} kN·m`,
    lines: [String.raw`${f1(-mp.tl)} + ${f1(mp.topMax)} = ${f1(-mp.tl + mp.topMax)} = \frac{w L^2}{8} = \frac{${f2(ld.top)} \times ${SPAN}^2}{8} = ${f1((ld.top * SPAN ** 2) / 8)}`],
    note: '両端に同じ曲げがかかる梁では、端の曲げ(の大きさ)と中央の曲げの和が、単純梁の中央の曲げ wL²/8 に等しい。電算の出力を手で確かめられる関係。',
  };
  const cx = X(SPAN / 2);
  const MS = 0.0145;
  const arrowsDown = Array.from({ length: 8 }, (_, i) => X((SPAN * (i + 0.5)) / 8));
  const show = (n: number, children: ReactNode) => (s === n ? <g className="fade-in">{children}</g> : null);
  const side = (sgn: 1 | -1) => {
    const xw = sgn > 0 ? X(-BOX.tWall / 2) : X(SPAN + BOX.tWall / 2);
    return Array.from({ length: 6 }, (_, i) => {
      const y = ((i + 0.5) / 6) * HGT;
      const p = ld.pBot + ((ld.pTop - ld.pBot) * y) / HGT;
      const len = p * 0.9;
      const py = Y(y);
      return <path key={i} d={`M${xw - sgn * len},${py}H${xw - sgn * 3}m${-sgn * 6},-4l${sgn * 6},4l${-sgn * 6},4`} fill="none" stroke={C.brown} strokeWidth={2} />;
    });
  };
  return (
    <Fig n="B2.3-1" title="力の流れ: 電算が何を解いているのかを、先に頭に入れる" caption="通しの案件(架空)。奥行き 1 m あたり。寸法・荷重は説明のための例。">
      <div ref={ref}>
        <p className="text-[13px] text-ink-dim">「次へ」を押すか、段の名前を押すと、荷重が 1 つずつ現れる。「自動で見る」で順に流れる。</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {STAGES.map((name, i) => (
            <button
              key={name}
              type="button"
              onClick={() => (setAuto(false), setS(i))}
              aria-pressed={s === i}
              className={`min-h-[32px] rounded-full border px-2.5 text-[12.5px] font-bold ${s === i ? 'border-comp bg-comp text-white' : 'border-studio-600 text-ink-dim'}`}
            >
              {i + 1}. {name}
            </button>
          ))}
        </div>
        <svg viewBox="0 0 360 356" className="mt-2 w-full select-none" style={SVG_STYLE} role="img" aria-label="ボックスカルバートの力の流れ">
          <rect x={0} y={gy} width={360} height={356 - gy} fill={SOIL} pointerEvents="none" />
          <line x1={0} y1={gy} x2={360} y2={gy} stroke={SOIL_LINE} strokeWidth={2} pointerEvents="none" />
          <rect x={0} y={gy - 7} width={360} height={7} fill="#57534e" pointerEvents="none" />
          <text x={6} y={gy - 11} fontSize={12} fill={C.dim}>
            道路
          </text>
          <g opacity={s === 5 ? 0.35 : 1}>
            <BoxConcrete ox={ox} oy={oy} k={k} />
          </g>
          <FrameLine ox={ox} oy={oy} k={k} dash color={s === 0 ? C.red : '#64748b'} />
          {show(
            0,
            <>
              <text x={cx} y={205} textAnchor="middle" fontSize={14} fontWeight={700} fill={NAVY} style={halo}>
                内空 {BOX.bIn.toFixed(1)} × {BOX.hIn.toFixed(1)} m
              </text>
              <text x={cx} y={250} textAnchor="middle" fontSize={13.5} fill={C.red} style={halo}>
                赤の点線 = 電算の骨組
              </text>
              <text x={cx} y={270} textAnchor="middle" fontSize={13.5} fill={C.red} style={halo}>
                {SPAN} × {HGT} m
              </text>
              <text x={cx} y={288} textAnchor="middle" fontSize={12} fill={C.red} style={halo}>
                (部材の中心線)
              </text>
              <path d={`M${cx},${gy + 2}V${topOut - 2}M${cx - 5},${gy + 2}h10M${cx - 5},${topOut - 2}h10`} stroke={NAVY} fill="none" pointerEvents="none" />
              <text x={cx + 8} y={(gy + topOut) / 2 + 5} fontSize={14} fill={NAVY} style={halo}>
                土被り {BOX.cover.toFixed(1)} m
              </text>
            </>,
          )}
          {show(
            1,
            <>
              <rect x={X(0)} y={gy} width={SPAN * k} height={topOut - gy} fill="#f59e0b" fillOpacity={0.15} stroke="#f59e0b" strokeDasharray="5 3" pointerEvents="none" />
              {arrowsDown.map((x) => (
                <path key={x} d={`M${x},${gy + 4}V${topOut - 3}m-4,-6l4,6l4,-6`} fill="none" stroke={C.amber} strokeWidth={2} pointerEvents="none" className="drop-in" />
              ))}
              <text x={cx} y={200} textAnchor="middle" fontSize={13} fill={NAVY} style={halo}>
                土 + 活荷重 + 頂版の自重
              </text>
              <Val how={dTop} x={cx} y={226} textAnchor="middle" fontSize={14.5} fontWeight={700} fill={NAVY} style={halo}>
                {f1(ld.top)} kN/m² × {SPAN} m
              </Val>
              <Val how={dTop} x={cx} y={250} textAnchor="middle" fontSize={14.5} fontWeight={700} fill={NAVY} style={halo}>
                = {f1(wTop)} kN
              </Val>
            </>,
          )}
          {show(
            2,
            <>
              <rect x={X(-BOX.tWall / 2)} y={topOut} width={BOX.tWall * k} height={botOut - topOut} fill="#f59e0b" fillOpacity={0.4} pointerEvents="none" />
              <rect x={X(SPAN - BOX.tWall / 2)} y={topOut} width={BOX.tWall * k} height={botOut - topOut} fill="#f59e0b" fillOpacity={0.4} pointerEvents="none" />
              <rect x={X(-BOX.tWall / 2)} y={Y(BOX.tBot / 2)} width={(SPAN + BOX.tWall) * k} height={BOX.tBot * k} fill="#f59e0b" fillOpacity={0.4} pointerEvents="none" />
              <Val how={dWall} x={cx} y={200} textAnchor="middle" fontSize={14} fontWeight={700} fill={NAVY} style={halo}>
                側壁 {f1(wWall)} kN
              </Val>
              <Val how={dBot} x={cx} y={224} textAnchor="middle" fontSize={14} fontWeight={700} fill={NAVY} style={halo}>
                底版 {f1(wBot)} kN
              </Val>
              <Val how={dDown} x={cx} y={262} textAnchor="middle" fontSize={13.5} fill={NAVY} style={halo}>
                下向きの合計 {f1(ld.total)} kN
              </Val>
            </>,
          )}
          {show(
            3,
            <>
              {arrowsDown.map((x) => (
                <path key={x} d={`M${x},354V${botOut + 3}m-4,6l4,-6l4,6`} fill="none" stroke={C.teal} strokeWidth={2} pointerEvents="none" className="rise-in" />
              ))}
              <Val how={dDown} x={cx} y={205} textAnchor="middle" fontSize={14} fill={NAVY} style={halo}>
                下向き {f1(ld.total)} kN
              </Val>
              <Val how={dUp} x={cx} y={230} textAnchor="middle" fontSize={14.5} fontWeight={700} fill={C.teal} style={halo}>
                上向き {f1(ld.react * SPAN)} kN
              </Val>
              <text x={cx} y={258} textAnchor="middle" fontSize={14} fontWeight={700} fill={C.teal} style={halo}>
                → 等しい(釣り合う)
              </text>
            </>,
          )}
          {show(
            4,
            <>
              {side(1)}
              {side(-1)}
              <Val how={dP} x={cx} y={200} textAnchor="middle" fontSize={14} fontWeight={700} fill={C.brown} style={halo}>
                左 {f1(Hs)} kN →
              </Val>
              <Val how={dP} x={cx} y={224} textAnchor="middle" fontSize={14} fontWeight={700} fill={C.brown} style={halo}>
                ← 右 {f1(Hs)} kN
              </Val>
              <text x={cx} y={256} textAnchor="middle" fontSize={13.5} fill={C.brown} style={halo}>
                同じ大きさ・逆向き
              </text>
              <text x={cx} y={276} textAnchor="middle" fontSize={13.5} fill={C.brown} style={halo}>
                → 打ち消し合う
              </text>
            </>,
          )}
          {show(
            5,
            <>
              <MDiagram members={r.members} ox={ox} oy={oy} k={k} s={MS} />
              <Val how={mv('左上の隅', mp.tl, '外側が引張(負)。')} x={X(0) - 8} y={Y(HGT) - 10} textAnchor="end" fontSize={14} fontWeight={700} fill={C.teal} style={halo}>
                {f1(mp.tl)}
              </Val>
              <Val how={mv('右上の隅', mp.tr, '外側が引張(負)。')} x={X(SPAN) + 8} y={Y(HGT) - 10} fontSize={14} fontWeight={700} fill={C.teal} style={halo}>
                {f1(mp.tr)}
              </Val>
              <Val how={mv('左下の隅', mp.bl, '外側が引張(負)。')} x={X(0) - 8} y={Y(0) + 24} textAnchor="end" fontSize={14} fontWeight={700} fill={C.teal} style={halo}>
                {f1(mp.bl)}
              </Val>
              <Val how={mv('右下の隅', mp.br, '外側が引張(負)。')} x={X(SPAN) + 8} y={Y(0) + 24} fontSize={14} fontWeight={700} fill={C.teal} style={halo}>
                {f1(mp.br)}
              </Val>
              <Val how={mv('頂版の中央', mp.topMax, '内側が引張(正)。')} x={cx} y={Y(HGT) + mp.topMax * MS * k + 18} textAnchor="middle" fontSize={14} fontWeight={700} fill={C.teal} style={halo}>
                +{f1(mp.topMax)}
              </Val>
              <Val how={mv('底版の中央', mp.botMax, '内側が引張(正)。')} x={cx} y={Y(0) - mp.botMax * MS * k - 8} textAnchor="middle" fontSize={14} fontWeight={700} fill={C.teal} style={halo}>
                +{f1(mp.botMax)}
              </Val>
              <text x={cx} y={238} textAnchor="middle" fontSize={12.5} fill={C.dim} style={halo}>
                曲げ(kN·m)
              </text>
            </>,
          )}
        </svg>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => (setAuto(false), setS((v) => (v + STAGES.length - 1) % STAGES.length))}
            className="min-h-[34px] rounded-lg border border-studio-600 px-3 text-[13px] font-bold"
          >
            前へ
          </button>
          <button
            type="button"
            onClick={() => (setAuto(false), setS((v) => (v + 1) % STAGES.length))}
            className="min-h-[34px] rounded-lg border border-comp bg-comp px-3 text-[13px] font-bold text-white"
          >
            次へ
          </button>
          <button
            type="button"
            onClick={() => setAuto(!auto)}
            aria-pressed={auto}
            className={`min-h-[34px] rounded-lg border px-3 text-[13px] font-bold ${auto ? 'border-comp text-comp' : 'border-studio-600 text-ink-dim'}`}
          >
            {auto ? '止める' : '自動で見る'}
          </button>
        </div>
        <Status>
          {s === 0 && (
            <>
              道路の下 {BOX.cover.toFixed(1)} m に埋まった、内空 {BOX.bIn.toFixed(1)} × {BOX.hIn.toFixed(1)} m
              の箱。電算は、この箱を部材の中心線の四角い骨組(赤の点線)に置き換えて解く。骨組の寸法は、内空に部材の厚さの半分ずつを足した値になる。
            </>
          )}
          {s === 1 && (
            <>
              頂版には、上の土の重さ・車の荷重(活荷重)・頂版の自重がかかる。合わせて <ValB how={dTop}>{f1(ld.top)} kN/m²</ValB>、幅 {SPAN} m で <ValB how={dTop}>{f1(wTop)} kN</ValB>。
            </>
          )}
          {s === 2 && (
            <>
              側壁と底版の自重を足す。側壁 <ValB how={dWall}>{f1(wWall)}</ValB>
              、底版 <ValB how={dBot}>{f1(wBot)}</ValB> kN。下向きの合計は <ValB how={dDown}>{f1(ld.total)} kN</ValB>。
            </>
          )}
          {s === 3 && (
            <>
              下向きの合計を、底版の下の地盤が押し返す。反力は <ValB how={dUp}>{f1(ld.react)} kN/m²</ValB> で、合計は下向きと等しい。
              <b>計算書でも、荷重の合計と反力の合計が等しいかを最初に見る。</b>
            </>
          )}
          {s === 4 && (
            <>
              側壁には、深いほど大きい土圧がかかる。合力は片側 <ValB how={dP}>{f1(Hs)} kN</ValB>
              。左右で同じ大きさ・逆向きなので、箱全体を横に動かす力にはならない。
              <b>左右対称の構造と荷重なので、結果も左右対称になるはず。</b>
            </>
          )}
          {s === 5 && (
            <>
              釣り合った荷重で骨組を解くと、隅は外側が引張(負)、版の中央は内側が引張(正)。頂版の隅と中央の曲げの和は、手で求めた <ValB how={dSum}>wL²/8 = {f1((ld.top * SPAN ** 2) / 8)}</ValB> kN·m
              に等しい。この形と値を覚えておくと、計算書の誤りが見える(図B2.3-2)。
            </>
          )}
        </Status>
      </div>
    </Fig>
  );
}

// ======================================================================
/** 図B2.3-2: 計算書を追う(手順を押して進み、見つけたことを確かめる) */
const STEPS = ['入力', '荷重', '釣り合い', '形', '照査へ'] as const;

function MiniDrawing() {
  // 一般図の断面(寸法は mm)
  const k = 38;
  const ox = 40;
  const oy = 170;
  const X = (x: number) => ox + x * k;
  const Y = (y: number) => oy - y * k;
  const tw = BOX.tWall;
  const W = BOX.bIn + 2 * tw;
  const Ht = BOX.hIn + BOX.tTop + BOX.tBot;
  return (
    <svg viewBox="0 0 300 186" className="w-full" role="img" aria-label="一般図の断面">
      <path d={`M${X(0)},${Y(0)}H${X(W)}V${Y(Ht)}H${X(0)}Z M${X(tw)},${Y(BOX.tBot)}V${Y(BOX.tBot + BOX.hIn)}H${X(tw + BOX.bIn)}V${Y(BOX.tBot)}Z`} fill="#e2e8f0" fillRule="evenodd" stroke="#334155" />
      <g fontSize={13} fill="#334155" fontFamily="ui-monospace, monospace">
        <text x={X(W / 2)} y={Y(BOX.tBot + BOX.hIn / 2) + 4} textAnchor="middle">
          3,000 × 2,500
        </text>
        <text x={X(W) + 6} y={Y(Ht - BOX.tTop / 2) + 4}>
          頂版 350
        </text>
        <text x={X(W) + 6} y={Y(BOX.tBot / 2) + 4} fill="#be123c" fontWeight={700}>
          底版 400
        </text>
        <text x={X(W / 2)} y={Y(BOX.tBot + BOX.hIn / 2) + 22} textAnchor="middle">
          側壁 350
        </text>
      </g>
      <text x={4} y={14} fontSize={12} fill="#64748b">
        一般図(断面、単位 mm)
      </text>
    </svg>
  );
}

function MPage({ fixed, ghost }: { fixed: boolean; ghost: boolean }) {
  const r = boxFrame(fixed ? {} : { thick: true, live: true, side: true });
  const good = boxFrame();
  const mp = mPoints(r.members);
  const k = 50;
  const ox = 70;
  const oy = 200;
  const X = (x: number) => ox + x * k;
  const Y = (y: number) => oy - y * k;
  const s = 0.0075;
  const col = fixed ? C.teal : C.red;
  const lab = (x: number, y: number, v: number, anchor: 'start' | 'end' | 'middle') => (
    <text x={x} y={y} textAnchor={anchor} fontSize={14} fontWeight={700} fill={col} fontFamily="ui-monospace, monospace" style={halo}>
      {v > 0 ? '+' : ''}
      {f1(v)}
    </text>
  );
  return (
    <svg viewBox="0 0 310 240" className="w-full" role="img" aria-label="曲げモーメント図">
      <FrameLine ox={ox} oy={oy} k={k} />
      {!fixed && ghost && (
        <g opacity={0.5}>
          <MDiagram members={good.members} ox={ox} oy={oy} k={k} s={s} color="#94a3b8" />
        </g>
      )}
      <MDiagram members={r.members} ox={ox} oy={oy} k={k} s={s} color={col} />
      {lab(X(0) - 8, Y(HGT) - 8, mp.tl, 'end')}
      {lab(X(SPAN) + 8, Y(HGT) - 8, mp.tr, 'start')}
      {lab(X(0) - 8, Y(0) + 18, mp.bl, 'end')}
      {lab(X(SPAN) + 8, Y(0) + 18, mp.br, 'start')}
      {lab(X(mp.topX), Y(HGT) + mp.topMax * s * k + 14, mp.topMax, 'middle')}
      {lab(X(mp.botX), Y(0) - mp.botMax * s * k - 6, mp.botMax, 'middle')}
      <text x={4} y={14} fontSize={12} fill="#64748b">
        内側引張を正(kN·m){!fixed && ghost ? '。灰色 = 直した計算' : ''}
      </text>
    </svg>
  );
}

export function TraceFig() {
  const [st, setSt] = useState(0);
  const [open, setOpen] = useState<boolean[]>(STEPS.map(() => false));
  const [fixed, setFixed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useLinkFocus(ref, traceFocus(st, open[st], fixed));
  const recv = boxFrame({ thick: true, live: true, side: true });
  const good = boxFrame();
  const ldR = recv.ld;
  const ldG = good.ld;
  const R = fixed ? good.R : recv.R;
  const Hs = ((ldG.pTop + ldG.pBot) / 2) * HGT;
  const mr = mPoints(recv.members);
  const mg = mPoints(good.members);
  const dLive: Derivation = {
    title: `頂版の荷重(手で数えた値)= ${f2(ldG.top)} kN/m²`,
    lines: [String.raw`${BOX.gSoil} \times ${BOX.cover.toFixed(1)} + ${BOX.live} + ${BOX.gConc} \times ${BOX.tTop} = 36.00 + 10.00 + 8.58 = ${f2(ldG.top)}`],
    note: '計算書の表は 44.58(活荷重 10.00 が無い)。側壁の土圧の欄では活荷重を入れているので、入れ忘れと分かる。',
  };
  const dV: Derivation = {
    title: `鉛直の反力の合計 = ${f1(recv.R.V0 + recv.R.V1)} kN`,
    lines: [
      String.raw`${f2(recv.R.V0)} + ${f2(recv.R.V1)} = ${f2(recv.R.V0 + recv.R.V1)}\ \mathrm{kN}`,
      String.raw`\text{活荷重}\ ${BOX.live} \times ${SPAN} = ${f2(BOX.live * SPAN)}\ \mathrm{kN}\ \ \text{と一致}`,
    ],
    note: '地盤の反力は活荷重を含めて数えたのに、頂版の荷重に活荷重が無いので、差が仮の支点に出た。',
  };
  const dH: Derivation = {
    title: `水平の反力 = ${f1(recv.R.H0)} kN`,
    lines: [
      String.raw`\text{片側の土圧の合力} = \frac{${f2(ldG.pTop)} + ${f2(ldG.pBot)}}{2} \times ${HGT} = ${f2(Hs)}`,
      String.raw`2 \times ${f2(Hs)} = ${f2(2 * Hs)}\ \mathrm{kN}\ \ (\text{反力の大きさと一致})`,
    ],
    note: '片側の土圧が 0 なら差は 1 倍、向きが逆なら 2 倍になる。2 倍なので、片側の土圧の向きが逆に入っている。',
  };
  const look = (items: ReactNode[]) => (
    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13.5px] leading-relaxed">
      {items.map((x, i) => (
        <li key={i}>{x}</li>
      ))}
    </ul>
  );
  const steps: {
    page: ReactNode;
    look: ReactNode;
    compare: ReactNode;
    find: ReactNode;
  }[] = [
    {
      page: (
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr]">
          <DocPage chap="3.2" title="節点と部材" page="3-2">
            <DocTable
              head={['節点', 'X (m)', 'Y (m)']}
              rows={[
                ['1', '0.000', '0.000'],
                ['2', '3.350', '0.000'],
                ['3', '3.350', '2.875'],
                ['4', '0.000', '2.875'],
              ]}
              mark={[2]}
            />
            <DocTable
              head={['部材', '名称', '節点', '厚さ t (m)']}
              rows={[
                ['1', '底版', '1-2', '0.350'],
                ['2', '右側壁', '2-3', '0.350'],
                ['3', '頂版', '3-4', '0.350'],
                ['4', '左側壁', '4-1', '0.350'],
              ]}
              mark={[0, 1, 2, 3]}
              bad={open[0] ? [0] : []}
            />
          </DocPage>
          <div className="rounded-md border border-slate-300 bg-white p-2">
            <MiniDrawing />
          </div>
        </div>
      ),
      look: look(['節点の座標(骨組の寸法)', '部材ごとの厚さ']),
      compare: look([<>一般図の寸法。骨組の幅 = 内空 3.000 + 側壁 0.350 = 3.350、高さ = 内空 2.500 + 頂版 0.350/2 + 底版 0.400/2 = 2.875</>]),
      find: (
        <>
          <Mark n="!" tone="red" /> 座標は合っているが、
          <b>底版の厚さが 0.350</b>(一般図は 400 mm)。高さ 2.875 は底版 400 mm で計算しているので、断面の表の入力の誤り。底版の曲げの剛さは (350/400)³ ≒ 0.67 倍になり、隅の曲げの分担が変わる。
        </>
      ),
    },
    {
      page: (
        <DocPage chap="3.3" title="荷重" page="3-3">
          <DocTable
            head={['部位', '内訳', '値']}
            rows={[
              ['頂版', `土 ${BOX.gSoil}×${BOX.cover.toFixed(2)}`, '36.00'],
              ['', `自重 ${BOX.gConc}×${BOX.tTop}`, '8.58'],
              ['', '計 (kN/m²)', f2(ldR.top)],
              ['側壁', `土圧 上端 ${BOX.K0}×(${BOX.live}+18×${f2(ldR.zTop)})`, f2(ldR.pTop)],
              ['', `土圧 下端 ${BOX.K0}×(${BOX.live}+18×${f2(ldR.zBot)})`, f2(ldR.pBot)],
              ['', `自重 ${BOX.gConc}×${BOX.tWall} (kN/m)`, f2(ldR.selfWall)],
              ['底版', `自重 ${BOX.gConc}×0.35`, f2(ldR.selfBot)],
              ['', '地盤反力 (kN/m²)', f2(ldR.react)],
            ]}
            mark={[0, 1, 2, 3, 4]}
            bad={open[1] ? [2] : []}
          />
        </DocPage>
      ),
      look: look(['頂版にかかる荷重の内訳と合計', '側壁の土圧の式']),
      compare: look(['自分で数えた荷重(土・活荷重・自重)', '同じ表のほかの欄(土圧の式に何が入っているか)']),
      find: (
        <>
          <Mark n="!" tone="red" /> 頂版の計が 44.58 で、
          <b>活荷重 10 kN/m² が無い</b>。手で数えると <ValB how={dLive}>{f2(ldG.top)}</ValB>。側壁の土圧の式には活荷重 10 が入っているので、入れ忘れと分かる。底版の自重も 0.35 m で数えている(手順 1
          と同じ誤り)。
        </>
      ),
    },
    {
      page: (
        <DocPage chap="3.5" title="支点の反力(仮の支点)" page="3-5">
          <p className="mt-1 text-[11.5px] text-slate-500">底版の地盤反力は荷重として入れ、骨組が動かないよう、節点 1・2 に仮の支点を置いた。</p>
          <DocTable
            head={['支点', '水平 H (kN)', '鉛直 V (kN)']}
            rows={[
              ['節点 1', f2(R.H0 + 0), f2(R.V0 + 0)],
              ['節点 2', '—', f2(R.V1 + 0)],
              ['合計', f2(R.H0 + 0), f2(R.V0 + R.V1 + 0)],
            ]}
            mark={[2]}
            bad={open[2] && !fixed ? [2] : []}
          />
        </DocPage>
      ),
      look: look(['仮の支点の反力の合計(水平・鉛直)']),
      compare: look(['0(荷重が釣り合っていれば、仮の支点は何も支えない)', '図B2.3-1 の荷重の合計・土圧の合力']),
      find: (
        <>
          <Mark n="!" tone="red" /> 0 にならない。鉛直の <ValB how={dV}>{f1(recv.R.V0 + recv.R.V1)} kN</ValB> は活荷重 10 × 3.35 = 33.5 kN と一致(手順 2 の誤り)。水平の{' '}
          <ValB how={dH}>{f1(recv.R.H0)} kN</ValB> は、片側の土圧の合力 {f1(Hs)} kN のちょうど 2 倍で、<b>右の側壁の土圧の向きが逆</b>
          に入っている。荷重の表(手順 2)は正しく見えても、入力が違えば、ここで分かる。「直した計算書」に切り替えると、すべて 0 になる。
        </>
      ),
    },
    {
      page: (
        <DocPage chap="3.6" title="断面力図(曲げモーメント)" page="3-6">
          <MPage fixed={fixed} ghost={open[3]} />
        </DocPage>
      ),
      look: look(['曲げモーメント図の形(左右対称か、隅と中央の符号)']),
      compare: look(['図B2.3-1 の形(左右対称、隅は負・中央は正)']),
      find: (
        <>
          <Mark n="!" tone="red" /> 左右対称の構造と荷重なのに、
          <b>図が左右で違う</b>。右下の隅は内側が引張(+{f1(mr.br)})、左上の隅も +{f1(mr.tl)} で、隅が負になる形と合わない。版の中の最大の位置も中央からずれている(頂版 {f2(mr.topX)} m、底版{' '}
          {f2(mr.botX)} m。中央は {f2(SPAN / 2)} m)。数値を読む前に、形で誤りが分かる。
        </>
      ),
    },
    {
      page: (
        <DocPage chap="4.1" title="照査に用いる断面力(曲げ、kN·m)" page="4-1">
          <DocTable
            head={['位置', '計算書', '直した値']}
            rows={[
              ['頂版 中央', f1(mr.topMax), f1(mg.topMax)],
              ['頂版 左の隅', f1(mr.tl), f1(mg.tl)],
              ['頂版 右の隅', f1(mr.tr), f1(mg.tr)],
              ['底版 中央', f1(mr.botMax), f1(mg.botMax)],
              ['底版 左の隅', f1(mr.bl), f1(mg.bl)],
              ['底版 右の隅', f1(mr.br), f1(mg.br)],
            ]}
            mark={[0, 3]}
            bad={open[4] ? [1, 5] : []}
          />
        </DocPage>
      ),
      look: look(['照査(4 章)に使った値が、3 章のどの出力から来たか', '値の大きさと符号']),
      compare: look(['直した計算の値']),
      find: (
        <>
          <Mark n="!" tone="red" /> 誤りで値が大きくなる所(頂版の中央 {f1(mr.topMax)}、底版の左の隅 {f1(mr.bl)})と、
          <b>
            符号が逆になる所(頂版の左の隅 {f1(mr.tl)}、底版の右の隅 {f1(mr.br)})
          </b>
          が混ざる。符号が逆の隅では、外側の鉄筋の引張を照査していないことになり、危険側。「大きめに出ているから安全」とは言えないので、直した計算で照査をやり直させる(
          <a href="#B2-4" className="font-bold text-comp underline">
            B2-4
          </a>
          )。
        </>
      ),
    },
  ];
  const cur = steps[st];
  return (
    <Fig
      n="B2.3-2"
      title="計算書を追う: 入力 → 荷重 → 釣り合い → 形 → 照査、の順に見ると、仕込んだ 3 つの誤りが見つかる"
      caption="図B2.3-1 の案件の、架空の計算書の抜き出し。誤りを 3 つ仕込んである(底版の厚さ・頂版の活荷重・右の側壁の土圧の向き)。"
    >
      <div ref={ref}>
        <p className="text-[13px] text-ink-dim">手順を押して計算書のページを開く。「見る所」と「比べる物」で自分で探してから、「見つけたこと」を押す。</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {STEPS.map((name, i) => (
            <button
              key={name}
              type="button"
              onClick={() => setSt(i)}
              aria-pressed={st === i}
              className={`min-h-[34px] rounded-lg border px-2.5 text-[13px] font-bold ${st === i ? 'border-comp bg-comp text-white' : 'border-studio-600 text-ink-dim'}`}
            >
              {i + 1}. {name}
              {open[i] && <span className="ml-1">✓</span>}
            </button>
          ))}
        </div>
        {st >= 2 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[13px]">
            {[false, true].map((v) => (
              <button
                key={String(v)}
                type="button"
                onClick={() => setFixed(v)}
                aria-pressed={fixed === v}
                className={`min-h-[32px] rounded-full border px-2.5 font-bold ${fixed === v ? (v ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-rose-600 bg-rose-600 text-white') : 'border-studio-600 text-ink-dim'}`}
              >
                {v ? '直した計算書' : '受け取った計算書'}
              </button>
            ))}
          </div>
        )}
        <div className="mt-2 rounded-lg bg-slate-100 p-2">{cur.page}</div>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2">
            <p className="text-[12px] font-bold text-amber-800">見る所</p>
            {cur.look}
          </div>
          <div className="rounded-lg border border-sky-300 bg-sky-50 px-3 py-2">
            <p className="text-[12px] font-bold text-sky-800">比べる物</p>
            {cur.compare}
          </div>
        </div>
        {open[st] ? (
          <div className="mt-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
            <p className="text-[12px] font-bold text-rose-800">見つけたこと</p>
            {cur.find}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setOpen(open.map((v, i) => (i === st ? true : v)))}
            className="mt-2 min-h-[36px] w-full rounded-lg border border-rose-400 bg-white px-3 text-[13.5px] font-bold text-rose-700"
          >
            見つけたこと(答え合わせ)
          </button>
        )}
        <div className="mt-2 flex gap-2">
          {st > 0 && (
            <button type="button" onClick={() => setSt(st - 1)} className="min-h-[34px] rounded-lg border border-studio-600 px-3 text-[13px] font-bold">
              前の手順
            </button>
          )}
          {st < STEPS.length - 1 && (
            <button type="button" onClick={() => setSt(st + 1)} className="ml-auto min-h-[34px] rounded-lg border border-comp bg-comp px-3 text-[13px] font-bold text-white">
              次の手順
            </button>
          )}
        </div>
        <p className="mt-2 text-[12.5px] text-ink-dim">
          <span className="text-amber-300">■</span> 黄色の行 = 見る所、赤い枠 = 誤り(答え合わせの後に出る)。
        </p>
      </div>
    </Fig>
  );
}
