import { useRef, useState } from 'react';
import { C, Fig } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { Val, ValB } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { CUT, cutNeed, decay } from './b3calc.ts';
import { GRAY, GREEN, I, NAVY, SVG_STYLE, Status, given, halo, tn } from './figKit.tsx';

// ======================================================================
/** 図B3.1-1: 問いから手法を選ぶ(問いの答えを押して切り替える) */
const QS = [
  { k: 'local', q: '局所の応力・板の曲がり方を見たいか', yes: '部材の中の分布が要る', no: '断面力(曲げ・軸力)で足りる' },
  { k: 'buck', q: '板・部材の座屈で耐力が決まりそうか', yes: '座屈の形と耐力が要る', no: '降伏・断面の強さで決まる' },
  { k: 'nonlin', q: '降伏・ひび割れ・接触の後の挙動まで見るか', yes: '線形の外まで追う', no: '弾性の範囲で足りる' },
  { k: 'code', q: '基準の式・設計曲線がそのまま使えるか', yes: '基準の想定の範囲の中', no: '形・支え方が基準の想定の外' },
] as const;
type QK = (typeof QS)[number]['k'];

function recommend(a: Record<QK, boolean>) {
  if (a.code && !a.local && !a.buck && !a.nonlin) return { m: '手計算・骨組解析 + 基準の式', why: '基準の式が使え、断面力で判定できる。FEM は要らない(使っても、結果は基準の式で判定する)。', deliv: ['骨組のモデル図と入力', '断面力の図', '照査の表'] };
  const m: string[] = [];
  m.push(a.local || a.buck ? 'シェル要素の FEM(局部)' : '骨組解析');
  if (a.buck) m.push(a.nonlin ? '初期不整を入れた弾塑性の座屈解析' : '固有値座屈解析(モードの確認だけ)');
  else if (a.nonlin) m.push('材料・接触の非線形');
  const why = [
    a.local ? '分布を見るので、はり要素では足りない。' : '',
    a.buck ? (a.nonlin ? '耐力は、初期不整と降伏を入れて求める。' : '固有値の倍率は耐力ではない。耐力は設計曲線で決める。') : '',
    !a.code ? '基準の想定の外なので、解析の結果を判定に使う根拠(検証)を求める。' : '',
  ].join('');
  const deliv = ['入力データ(ファイル)とソフトの名前・版', 'メッシュ図と境界条件の図', '荷重と反力の釣り合い', '手計算との比較(検証)'];
  if (a.nonlin || a.buck) deliv.push('荷重-変位曲線と、各段の収束の記録');
  if (a.buck && a.nonlin) deliv.push('初期不整の形・大きさの根拠');
  return { m: m.join(' + '), why, deliv };
}

export function MethodFig() {
  const [a, setA] = useState<Record<QK, boolean>>({ local: true, buck: true, nonlin: true, code: false });
  const r = recommend(a);
  return (
    <Fig n="B3.1-1" title="問いから手法を選ぶ: FEM が要るのは、手計算・骨組解析で答えられない問いがあるとき" caption="問いと手法の対応は、考え方を示すための簡略な例。初めは例題(鋼箱桁の支点部の補剛)の答え。">
      <p className="text-[13px] text-ink-dim">問いごとに「はい」「いいえ」を押して切り替えると、手法と、求める成果物が変わる。</p>
      <div className="mt-2 space-y-1.5">
        {QS.map((q) => (
          <div key={q.k} className="flex flex-wrap items-center gap-2 rounded-lg border border-studio-700 px-2 py-1.5">
            <span className="min-w-[12em] flex-1 text-[13.5px]">{q.q}</span>
            {[true, false].map((v) => (
              <button
                key={String(v)}
                type="button"
                onClick={() => setA({ ...a, [q.k]: v })}
                aria-pressed={a[q.k] === v}
                className={`min-h-[34px] rounded-lg border px-3 text-[13px] font-bold ${a[q.k] === v ? 'border-comp bg-comp text-white' : 'border-studio-600 text-ink-dim'}`}
              >
                {v ? 'はい' : 'いいえ'}
              </button>
            ))}
            <span className="w-full text-[12px] text-ink-dim">{a[q.k] ? q.yes : q.no}</span>
          </div>
        ))}
      </div>
      <Status>
        手法: <b>{r.m}</b>。{r.why}
        <br />
        求める成果物: {r.deliv.join('・')}。
      </Status>
      <HowToRead
        items={[
          <>問いが「断面力で判定でき、基準の式が使える」なら、FEM は要らない。FEM を使う提案があれば、手計算・骨組解析で足りない理由を書かせる。</>,
          <>座屈を見るとき、固有値座屈解析の倍率は耐力ではない(B3-6)。耐力まで解析で出すなら、初期不整と降伏を入れた解析と、収束の記録を求める。</>,
          <>手法が決まると、成果物も決まる。再現と第三者の検算に要るもの(入力・版・ログ・手順)は、発注の時に仕様書で求めておく。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図B3.1-2: 切り出す範囲と境界の乱れ(切る位置の ○ を左右に動かす) */
export function CutFig() {
  const [Lc, setLc] = useState(1.5);
  const svg = useRef<SVGSVGElement>(null);
  const h = CUT.h;
  const x0 = 60;
  const x1 = 440;
  const LMAX = 8;
  const X = (x: number) => x0 + ((x1 - x0) * x) / LMAX;
  const setTo = (v: number) => setLc(Math.round(Math.min(LMAX, Math.max(0.2, v)) * 10) / 10);
  const rest = decay(Lc);
  const need = cutNeed(0.05);
  const ok = rest <= 0.05 + 1e-9;
  // 上: 桁の側面と切る位置(支点は左端 = 見たい点)
  const yg0 = 66;
  const yg1 = 118;
  // 下: 残る割合のグラフ
  const yb = 290;
  const yt = 170;
  const Y = (f: number) => yb - (yb - yt) * f;
  const pts: string[] = [];
  for (let x = 0; x <= LMAX + 1e-9; x += 0.05) pts.push(`${pts.length ? 'L' : 'M'}${X(x).toFixed(1)},${Y(decay(x)).toFixed(1)}`);
  const dRest: Derivation = {
    title: `見たい点に残る乱れ = ${tn(rest * 100, 1)} %`,
    lines: [String.raw`\frac{\Delta\sigma(x)}{\Delta\sigma(0)} \approx \exp\left(-\frac{\pi x}{h}\right) = \exp\left(-\frac{\pi \times ${tn(Lc, 1)}}{${h}}\right) = ${tn(rest, 3)}`],
    note: '切った境界に生じた乱れ(実物と違う支え方による、つり合った応力のずれ)が、見たい点まで減衰して残る割合の目安。帯板の減衰を安全側に丸めた形で、形・荷重で変わる。',
  };
  const dNeed: Derivation = {
    title: `5 % 以下にする長さ = ${tn(need, 2)} m(桁高の ${tn(need / h, 2)} 倍)`,
    lines: [String.raw`x = \frac{h}{\pi}\ln\frac{1}{0.05} = \frac{${h}}{\pi} \times ${tn(Math.log(20), 3)} = ${tn(need, 2)}\ \mathrm{m}`],
    note: '目安の式から逆に求めた長さ。実際は、範囲を変えた 2 つのモデルで、見たい量が変わらないことを確かめる(感度)。',
  };
  const dh = given(`桁高 h = ${h} m`, String.raw`h = ${h}\ \mathrm{m}\ \ (\text{与えた値})`, '例の値。');
  const dL = given(`切り出しの長さ x = ${tn(Lc, 1)} m`, String.raw`x = ${tn(Lc, 1)}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, '支点(見たい点)から、切った境界までの長さ。');
  return (
    <Fig n="B3.1-2" title="切り出す範囲: 境界の乱れが、見たい点に残らない長さを取る" caption={`桁高 ${h} m の桁の支点部を切り出す模式(桁高は例の値)。下のグラフの曲線は減衰の目安で、形・荷重によって変わる。`}>
      <p className="text-[13px] text-ink-dim">上の図の、切る位置の ○ をつかんで左右に動かすと、切り出す長さが変わる。</p>
      <svg ref={svg} viewBox="0 30 480 300" className="mt-1 w-full select-none" style={SVG_STYLE} role="group" aria-label="切り出す範囲と境界の乱れ">
        <rect x={x0} y={yg0} width={x1 - x0} height={yg1 - yg0} fill="#e2e8f0" stroke={GRAY} strokeDasharray="4 3" pointerEvents="none" />
        <rect x={x0} y={yg0} width={X(Lc) - x0} height={yg1 - yg0} fill={C.teal} fillOpacity={0.25} stroke={C.teal} pointerEvents="none" />
        {Array.from({ length: Math.floor(Lc / 0.4) }, (_, i) => (
          <line key={i} x1={X((i + 1) * 0.4)} y1={yg0} x2={X((i + 1) * 0.4)} y2={yg1} stroke={C.teal} strokeOpacity={0.4} pointerEvents="none" />
        ))}
        <path d={`M${x0},${yg1 + 2} l-8,14 h16 z`} fill="#fff" stroke={NAVY} pointerEvents="none" />
        <text x={x0} y={yg1 + 32} textAnchor="middle" fontSize={10.5} fill={NAVY}>
          支点(見たい点)
        </text>
        <line x1={X(Lc)} y1={yg0 - 12} x2={X(Lc)} y2={yg1 + 12} stroke={C.red} strokeWidth={2} strokeDasharray="5 3" pointerEvents="none" />
        <DragX svg={svg} hit={{ x: X(Lc) - 22, y: yg1 - 4, w: 44, h: 44 }} onX={(px) => setTo(((px - x0) / (x1 - x0)) * LMAX)} onStep={(k) => setTo(Lc + k * 0.1)} label="切り出す長さ" valueText={`${tn(Lc, 1)} m`}>
          <Grip x={X(Lc)} y={yg1 + 18} color={C.red} r={9} />
        </DragX>
        <Val how={dh} x={x1 + 4} y={(yg0 + yg1) / 2 + 4} fontSize={11} fill={NAVY} style={halo}>
          <I id="s_hgir">h</I>
        </Val>
        <text x={x0 + 4} y={yg0 - 6} fontSize={10.5} fill={C.dim}>
          桁の側面(色の範囲をモデルにする)
        </text>
        {/* グラフ */}
        <line x1={x0} y1={yb} x2={x1} y2={yb} stroke={C.axis} pointerEvents="none" />
        <line x1={x0} y1={yb} x2={x0} y2={yt - 6} stroke={C.axis} pointerEvents="none" />
        {[0, 0.5, 1].map((f) => (
          <text key={f} x={x0 - 6} y={Y(f) + 4} textAnchor="end" fontSize={9.5} fill={C.dim}>
            {f * 100}%
          </text>
        ))}
        {[0, 2, 4, 6, 8].map((x) => (
          <text key={x} x={X(x)} y={yb + 14} textAnchor="middle" fontSize={9.5} fill={C.dim}>
            {x} m
          </text>
        ))}
        <rect x={X(need)} y={Y(0.05) - 1} width={x1 - X(need)} height={yb - Y(0.05) + 1} fill={GREEN} fillOpacity={0.15} pointerEvents="none" />
        <path d={pts.join('')} fill="none" stroke={C.amber} strokeWidth={2} pointerEvents="none" />
        <line x1={X(Lc)} y1={yb} x2={X(Lc)} y2={Y(rest)} stroke={C.red} strokeDasharray="2 3" pointerEvents="none" />
        <circle cx={X(Lc)} cy={Y(rest)} r={4.5} fill={ok ? GREEN : C.red} pointerEvents="none" />
        <Val how={dNeed} x={X(need) + 4} y={Y(0.05) - 6} fontSize={10.5} fill={GREEN} style={halo}>
          5% 以下: {tn(need, 2)} m 以上
        </Val>
        <Val how={dL} x={x1} y={yt - 10} textAnchor="end" fontSize={12} fontWeight={700} fill={NAVY} style={halo}>
          <I id="s_xcut">x</I> = {tn(Lc, 1)} m
        </Val>
        <Val how={dRest} x={x1} y={yt + 8} textAnchor="end" fontSize={12} fontWeight={700} fill={ok ? GREEN : C.red} style={halo}>
          残る乱れ {tn(rest * 100, 1)} %
        </Val>
      </svg>
      <Status>
        切り出しの長さ {tn(Lc, 1)} m(桁高の {tn(Lc / h, 2)} 倍)で、境界の乱れが見たい点に <ValB how={dRest}>{tn(rest * 100, 1)}</ValB> % 残る。
        {ok ? ' 目安の上では十分。範囲を広げたモデルとの比較(感度)で確かめさせる。' : ' 境界の影響が残る。範囲を広げるか、範囲を変えた感度で影響が小さいことを示させる。'}
      </Status>
      <HowToRead
        items={[
          <>上の色の範囲がモデルにする部分。赤の点線で切り、そこに支え・荷重を置く。</>,
          <>切った所の支え方は実物と違うので、乱れが生じる。乱れは境界から離れるほど急に小さくなる(サン・ブナンの原理)。</>,
          <>解析計画書には、範囲と、範囲を決めた根拠(感度の確認)を書かせる。境界の近くの応力は、照査に使わせない。</>,
        ]}
      />
    </Fig>
  );
}
