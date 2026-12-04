import { useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { PER, effMass, period, periodRatio } from './b3calc.ts';
import type { Beam } from './b3calc.ts';
import { GRAY, GREEN, I, NAVY, SVG_STYLE, Status, given, halo, logPos, logVal, tn } from './figKit.tsx';

// ======================================================================
/** 図B3.7-2: 固有周期の確かめ(質量の倍率の ○ を左右に動かす。剛性の倍率はボタン) */
const MLO = 0.25;
const MHI = 16;
const snap = (v: number) => (Math.abs(v - 9.8) / 9.8 < 0.05 ? 9.8 : Number(v.toPrecision(2)));
export function PeriodFig() {
  const [mf, setMf] = useState(9.8);
  const [kf, setKf] = useState(1);
  const svg = useRef<SVGSVGElement>(null);
  const T = period(mf, kf);
  const ax0 = 60;
  const ax1 = 440;
  const MX = (m: number) => ax0 + logPos(m, MLO, MHI) * (ax1 - ax0);
  const setTo = (v: number) => setMf(snap(Math.min(MHI, Math.max(MLO, v))));
  const TMAX = 4;
  const TX = (t: number) => ax0 + (Math.min(t, TMAX) / TMAX) * (ax1 - ax0);
  const ratio = T / PER.T0;
  const dT: Derivation = {
    title: `固有周期 T = ${tn(T, 2)} s`,
    lines: [String.raw`T = 2\pi\sqrt{\frac{m}{k}} \propto \sqrt{\frac{m}{k}}`, String.raw`T = ${PER.T0} \times \sqrt{\frac{${mf}}{${kf === 1 ? 1 : tn(kf, 3)}}} = ${tn(T, 2)}\ \mathrm{s}`],
    note: `正しい質量・剛性で解けば、簡易式どおり ${PER.T0} s になる例とした。質量・剛性を何倍に取り違えたかで、周期は平方根の倍率で変わる。`,
  };
  const dT0: Derivation = {
    title: `簡易式 T = 0.02 h = ${PER.T0} s`,
    lines: [String.raw`T = 0.02\, h = 0.02 \times ${PER.h} = ${PER.T0}\ \mathrm{s}`],
    note: '鉄筋コンクリート造の建物の目安(建築の設計用一次固有周期の式で、鉄骨の部分がない場合)。',
  };
  const dM = given(`質量の倍率 ${mf}`, String.raw`\frac{\text{モデルの質量}}{\text{正しい質量}} = ${mf}\ \ (\text{つかんで動かした値})`, '9.8 は、重さ(kN)を質量(t)の欄に入れた場合。');
  return (
    <Fig n="B3.7-2" title="固有周期を簡易式と比べる: 3 倍違えば、質量か剛性が約 9 倍違う" caption={`高さ ${PER.h} m の鉄筋コンクリート造の建物(例題)。正しい入力で解けば簡易式どおり ${PER.T0} s になるとした模式。`}>
      <p className="text-[13px] text-ink-dim">下の軸の ○ をつかんで左右に動かすと、モデルの質量の倍率が変わる(対数の軸)。ボタンで剛性の倍率を切り替える。</p>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px]">
        <span>剛性の倍率</span>
        <Seg value={kf} options={[[1, '1(正しい)'], [1 / 3, '1/3'], [1 / 9, '1/9']]} onChange={setKf} />
      </div>
      <svg ref={svg} viewBox="0 30 480 230" className="mt-1 w-full select-none" style={SVG_STYLE} role="group" aria-label="質量・剛性の倍率と固有周期">
        <text x={ax0} y={52} fontSize={12} fill={C.dim}>
          1 次の固有周期(s)
        </text>
        <line x1={ax0} y1={90} x2={ax1} y2={90} stroke={C.axis} pointerEvents="none" />
        {[0, 1, 2, 3, 4].map((t) => (
          <text key={t} x={TX(t)} y={108} textAnchor="middle" fontSize={11} fill={C.dim}>
            {t}
          </text>
        ))}
        <rect x={TX(PER.T0 * 0.7)} y={80} width={TX(PER.T0 * 1.5) - TX(PER.T0 * 0.7)} height={20} fill={GREEN} fillOpacity={0.12} pointerEvents="none" />
        <line x1={TX(PER.T0)} y1={74} x2={TX(PER.T0)} y2={112} stroke={GREEN} strokeWidth={2} pointerEvents="none" />
        <Val how={dT0} x={TX(PER.T0)} y={128} textAnchor="middle" fontSize={13} fill={GREEN} style={halo}>
          簡易式 {PER.T0}
        </Val>
        <path d={`M${TX(T)},86l-9,-15h18z`} fill={ratio > 1.5 || ratio < 0.7 ? C.red : NAVY} pointerEvents="none" />
        <Val how={dT} x={ax1} y={150} textAnchor="end" fontSize={14} fontWeight={700} fill={ratio > 1.5 || ratio < 0.7 ? C.red : NAVY} style={halo}>
          解析 <I id="s_Tn">T</I> = {tn(T, 2)} s(簡易式の {tn(ratio, 1)} 倍){T > TMAX ? '(枠の外)' : ''}
        </Val>
        <text x={ax0} y={170} fontSize={12} fill={C.dim}>
          モデルの質量の倍率
        </text>
        <line x1={ax0} y1={205} x2={ax1} y2={205} stroke={C.axis} pointerEvents="none" />
        {[0.25, 1, 4, 16].map((m) => (
          <text key={m} x={MX(m)} y={232} textAnchor="middle" fontSize={11} fill={C.dim}>
            {m}
          </text>
        ))}
        <line x1={MX(1)} y1={198} x2={MX(1)} y2={212} stroke={C.axis} pointerEvents="none" />
        <DragX svg={svg} hit={{ x: MX(mf) - 22, y: 183, w: 44, h: 44 }} onX={(px) => setTo(logVal((px - ax0) / (ax1 - ax0), MLO, MHI))} onStep={(d) => setTo(mf * (d > 0 ? 1.1 : 1 / 1.1))} label="質量の倍率" valueText={String(mf)}>
          <Grip x={MX(mf)} y={205} color={NAVY} r={9} />
        </DragX>
        <Val how={dM} x={ax1} y={176} textAnchor="end" fontSize={14} fill={NAVY} style={halo}>
          <I id="s_mass">m</I> × {mf}
        </Val>
      </svg>
      <Status>
        解析の周期 <ValB how={dT}>{tn(T, 2)} s</ValB> は、簡易式の {tn(ratio, 1)} 倍。
        {ratio > 1.5 ? ' 長すぎる。質量の単位(重さを質量の欄に入れていないか)、剛性の低い要素、壁・床のモデル化の漏れを疑う。' : ratio < 0.7 ? ' 短すぎる。質量の入れ漏れ、剛すぎる要素・拘束を疑う。' : ' 簡易式の目安の範囲(緑の帯は説明用)。'}
      </Status>
      <HowToRead
        items={[
          <>上の軸が 1 次の固有周期。緑の線が簡易式の値、三角が解析の値。下の軸がモデルの質量の倍率。</>,
          <>周期は √(質量/剛性) に比例する。重さ(kN)を質量(t)の欄に入れると質量が 9.8 倍になり、周期は約 3.1 倍になる。</>,
          <>周期が応答スペクトルのどこに来るかで、地震の力が大きく変わる。簡易式・類似の構造と比べ、大きく違えば理由を説明させる。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B3.7-3: モードの数と有効質量の累計(モードの数の ○ を左右に動かす。形はボタン) */
export function ModalFig() {
  const [n, setN] = useState(1);
  const [kind, setKind] = useState<Beam>('bend');
  const svg = useRef<SVGSVGElement>(null);
  const em = effMass(kind);
  const pr = periodRatio(kind);
  const cum = em.slice(0, n).reduce((a, b) => a + b, 0);
  const need = em.findIndex((_, i) => em.slice(0, i + 1).reduce((a, b) => a + b, 0) >= 0.9) + 1;
  const x0 = 80;
  const x1 = 440;
  const bw = (x1 - x0) / 6;
  const BX = (i: number) => x0 + i * bw;
  const Y = (f: number) => 230 - f * 170;
  const setTo = (v: number) => setN(Math.round(Math.min(6, Math.max(1, v))));
  const dCum: Derivation = {
    title: `${n} 次までの有効質量の累計 = ${tn(cum * 100, 1)} %`,
    lines: [String.raw`\text{累計} = ${em
      .slice(0, n)
      .map((v) => tn(v * 100, 1))
      .join(' + ')} = ${tn(cum * 100, 1)}\ \%`],
    note: kind === 'shear' ? 'せん断で変形する一様な片持ちの棒: 8/((2i−1)²π²)。' : '曲げで変形する一様な片持ちの棒の、よく知られた値。',
  };
  const mode = (i: number): Derivation => ({
    title: `${i + 1} 次: 有効質量 ${tn(em[i] * 100, 1)} %、周期は 1 次の ${tn(pr[i], 3)} 倍`,
    lines: [kind === 'shear' ? String.raw`\text{有効質量比} = \frac{8}{(2 \times ${i + 1} - 1)^2 \pi^2} = ${tn(em[i], 4)}` : String.raw`\text{有効質量比} = ${em[i]}`],
    note: 'そのモードで揺れるとき、地震の力を受け持つ質量の割合。高次のモードほど周期が短い。',
  });
  return (
    <Fig n="B3.7-3" title="モードの数: 有効質量の累計が 90% 程度になるまで重ね合わせる" caption="一様な片持ちの棒(高い建物・橋脚の模式)の、モードごとの有効質量の割合。">
      <p className="text-[13px] text-ink-dim">下の ○ をつかんで左右に動かすと、重ね合わせるモードの数が変わる。ボタンで変形の形を切り替える。</p>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px]">
        <Seg value={kind} options={[['bend', '曲げ型(細長い)'], ['shear', 'せん断型(低い)']]} onChange={setKind} />
      </div>
      <svg ref={svg} viewBox="0 30 480 260" className="mt-1 w-full select-none" style={SVG_STYLE} role="group" aria-label="モードの数と有効質量">
        <line x1={x0} y1={Y(0)} x2={x1} y2={Y(0)} stroke={C.axis} pointerEvents="none" />
        <line x1={x0} y1={Y(0)} x2={x0} y2={Y(1)} stroke={C.axis} pointerEvents="none" />
        {[0, 0.5, 0.9, 1].map((f) => (
          <text key={f} x={x0 - 6} y={Y(f) + 4} textAnchor="end" fontSize={9.5} fill={f === 0.9 ? GREEN : C.dim}>
            {f * 100}%
          </text>
        ))}
        <line x1={x0} y1={Y(0.9)} x2={x1} y2={Y(0.9)} stroke={GREEN} strokeDasharray="5 3" pointerEvents="none" />
        {em.map((v, i) => {
          const base = em.slice(0, i).reduce((a, b) => a + b, 0);
          return (
            <g key={i}>
              <rect x={BX(i) + 8} y={Y(base + v)} width={bw - 16} height={Y(base) - Y(base + v)} fill={i < n ? C.teal : '#cbd5e1'} pointerEvents="none" />
              <Val how={mode(i)} x={BX(i) + bw / 2} y={Y(base + v) - 6} textAnchor="middle" fontSize={10.5} fill={i < n ? C.teal : GRAY} style={halo}>
                {tn(v * 100, 1)}
              </Val>
              <text x={BX(i) + bw / 2} y={Y(0) + 15} textAnchor="middle" fontSize={10} fill={C.dim}>
                {i + 1} 次
              </text>
            </g>
          );
        })}
        <Val how={dCum} x={x0 + 8} y={52} fontSize={12.5} fontWeight={700} fill={cum >= 0.9 ? GREEN : C.red} style={halo}>
          {n} 次までの累計 {tn(cum * 100, 1)} %
        </Val>
        <line x1={BX(0) + bw / 2} y1={260} x2={BX(5) + bw / 2} y2={260} stroke={C.axis} pointerEvents="none" />
        <DragX svg={svg} hit={{ x: BX(n - 1) + bw / 2 - 22, y: 238, w: 44, h: 44 }} onX={(px) => setTo((px - x0) / bw + 0.5)} onStep={(d) => setTo(n + d)} label="モードの数" valueText={`${n} 次まで`}>
          <Grip x={BX(n - 1) + bw / 2} y={260} color={C.teal} r={9} />
        </DragX>
      </svg>
      <Status>
        {n} 次までで <ValB how={dCum}>{tn(cum * 100, 1)} %</ValB>。この形では {need} 次までで 90% に届く。
        {cum < 0.9 ? ' 足りない。高次のモードの力(上の階・柱の頭のせん断など)を見落とす。' : ''}
      </Status>
      <HowToRead
        items={[
          <>棒が、モードごとの有効質量(積み上げ)。青緑が重ね合わせたモード、灰が省いたモード。緑の点線が 90%。</>,
          <>細長い(曲げ型の)構造は 1 次の割合が小さく、多くのモードが要る。</>,
          <>解析の結果の表で、方向ごとの有効質量の累計と、使ったモードの数を確かめる。3 次元のモデルでは、局部の振動のモードが多く出るので、数だけでは決めない。</>,
        ]}
      />
    </Fig>
  );
}
