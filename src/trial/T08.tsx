// 場面 8: 開口の隅の応力で、補強の量を決めさせるか(理想と実物)
import { useState } from "react";
import { Loc, Sheet, SheetLine } from "../units/caseKit.tsx";
import { f1, f2 } from "../units/caseDerive.ts";
import { OPEN } from "../units/boxmore.ts";
import { Val } from "../ui/derive.tsx";
import { ALLOW, T8, T6 } from "./calc.ts";
import type { CheckRow } from "./calc.ts";
import { bandD, ftD, mcrD, peakD, rowSs } from "./der.ts";
import type { F } from "./focus.ts";
import { Choose, FocusBox, More, P, Pair, ScenePage, Sec, Situation, V, Who, Words } from "./kit.tsx";

const ID = "T8";
const O = `${ID}-look`;
const LAY = { soil: "off", concrete: "solid", rebar: false, water: false, surcharge: false, pipe: true } as const;
const fem = (fine: boolean | null, contour: boolean, ok = false): F => ({
  view: "side",
  layers: LAY,
  extra: { fem: { mesh: fine == null ? undefined : fine ? "fine" : "coarse", contour, tone: ok ? "teal" : "red" } },
});
const SIZES = T8.peaks.map((p) => p.h);
const peakOf = (h: number) => T8.peaks.find((p) => p.h === h)!.v;
const bandOf = (h: number) => T8.bands.find((p) => p.h === h)!.v;
const P200 = peakOf(200);
const P100 = peakOf(100);
const P25 = peakOf(25);
const BAND = bandOf(T8.fixMesh);
/** 開口の横の帯の、外側の鉄筋の応力(要素 50 mm の帯の曲げ) */
const bandRow: CheckRow = { ...T6.r, name: "側壁", pos: "開口の横の帯", M: -BAND, face: "rightOut", side: "外側", bar: T8.bar, d: T8.dOut, cs: 1 };
const bandSsHow = rowSs(bandRow, `要素 ${T8.fixMesh} mm の帯の曲げ`);

/** ② 要素の寸法と、隅の応力・帯の曲げ */
function MeshFig({ h }: { h: number }) {
  const W = 420;
  const colW = 190;
  const base = 196;
  const AX = 44; // 破線の札を置く左の幅
  const bar = (i: number, x0: number, v: number, max: number, how: ReturnType<typeof peakD>, txt: string, over: boolean) => {
    const bw = 28;
    const gap = (colW - AX - 4 * bw) / 4;
    const x = x0 + AX + gap / 2 + i * (bw + gap);
    const hh = (v / max) * 120;
    const on = SIZES[i] === h;
    const col = over ? "#e11d48" : "#0f766e";
    return (
      <g key={`${x0}-${i}`} opacity={on ? 1 : 0.45}>
        <rect x={x} y={base - hh} width={bw} height={hh} fill={col} fillOpacity={on ? 0.85 : 0.5} rx={2} />
        <Val how={how} x={x + bw / 2} y={base - hh - 5} textAnchor="middle" fontSize={12} fontWeight={700} fill={col}>
          {txt}
        </Val>
        <text x={x + bw / 2} y={base + 15} textAnchor="middle" fontSize={11.5} fill="#475569">
          {SIZES[i]}
        </text>
      </g>
    );
  };
  const pMax = P25 * 1.12;
  const bMax = T8.Mcr * 1.08;
  const yFt = base - (T8.ft / pMax) * 120;
  const yMcr = base - (T8.Mcr / bMax) * 120;
  const x2 = W - colW - 10;
  return (
    <svg viewBox={`0 0 ${W} 236`} className="mt-2 w-full rounded-lg border border-studio-600 bg-white" role="img" aria-label="要素の寸法ごとの、隅の応力と帯の曲げ">
      <text x={10} y={18} fontSize={12.5} fontWeight={700} fill="#475569">
        隅の 1 つの要素の応力(N/mm²)
      </text>
      <text x={x2} y={18} fontSize={12.5} fontWeight={700} fill="#475569">
        開口の横の帯の曲げ(kN·m)
      </text>
      <line x1={10} x2={10 + colW} y1={base} y2={base} stroke="#64748b" />
      <line x1={x2} x2={x2 + colW} y1={base} y2={base} stroke="#64748b" />
      <line x1={10} x2={10 + colW} y1={yFt} y2={yFt} stroke="#e11d48" strokeDasharray="5 4" />
      <Val how={ftD()} x={10} y={yFt - 18} fontSize={11.5} fontWeight={700} fill="#e11d48">
        <tspan x={10}>ft</tspan>
        <tspan x={10} dy={14}>
          {f2(T8.ft)}
        </tspan>
      </Val>
      <line x1={x2} x2={x2 + colW} y1={yMcr} y2={yMcr} stroke="#e11d48" strokeDasharray="5 4" />
      <Val how={mcrD()} x={x2} y={yMcr - 18} fontSize={11.5} fontWeight={700} fill="#e11d48">
        <tspan x={x2}>ひび割れ</tspan>
        <tspan x={x2} dy={14}>
          {f2(T8.Mcr)}
        </tspan>
      </Val>
      {SIZES.map((s, i) => bar(i, 10, peakOf(s), pMax, peakD(s), f2(peakOf(s)), peakOf(s) > T8.ft))}
      {SIZES.map((s, i) => bar(i, x2, bandOf(s), bMax, bandD(s), f1(bandOf(s)), false))}
      <text x={W / 2} y={base + 32} textAnchor="middle" fontSize={11.5} fill="#475569">
        要素の寸法(mm、右ほど細かい)
      </text>
    </svg>
  );
}

function Mesh() {
  const [i, setI] = useState(0);
  const h = SIZES[i];
  const p = peakOf(h);
  return (
    <FocusBox k={`${ID}-mesh-${h}`} caption={`要素 ${h} mm の FEM の、側壁の外面の応力`} f={fem(null, true, true)}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="要素の寸法を選ぶ">
        {SIZES.map((s, k) => (
          <button
            key={s}
            type="button"
            aria-pressed={i === k}
            onClick={() => setI(k)}
            className={`min-h-[34px] rounded-lg border px-3 text-[14px] font-bold ${i === k ? "border-slate-800 bg-slate-800 text-white" : "border-studio-600 bg-white"}`}
          >
            {s} mm
          </button>
        ))}
      </div>
      <MeshFig h={h} />
      <p className="mt-2">
        要素 {h} mm: 隅の応力は <V how={peakD(h)}>{f2(p)}</V> N/mm²(ft {f2(T8.ft)} を{p > T8.ft ? "超える" : "超えない"})。帯の曲げは <V how={bandD(h)}>{f2(bandOf(h))}</V> kN·m。
        {h === 200
          ? "ここから要素を半分ずつにしていく。"
          : h === 25
            ? `帯の曲げは止まった。隅の応力は、まだ増え続ける(さらに半分の 12.5 mm で ${f2(T8.p125)})。`
            : `隅の応力は、半分にするたびに ${f2(T8.grow)} 倍。帯の曲げは、ほとんど変わらなくなる。`}
      </p>
      <p className="mt-2 text-[14px] text-ink-dim">赤の破線: 左 = コンクリートの引張の強さ ft、右 = 側壁がひび割れる曲げ。模型の側壁の色: 赤 = 外面の引っ張りが ft を超える所。赤は開口の下の 2 つの隅に集まる(側壁の上下の端の赤は、頂版・底版との隅の曲げで、計算書の照査の表で確かめている所)。</p>
    </FocusBox>
  );
}

export default function SceneT8() {
  return (
    <ScenePage id={ID} initial={{ key: `${ID}-init`, caption: "解析報告書の FEM(要素 200 mm)", ...fem(false, true) }} layers={{ surcharge: false, soil: "off" }}>
      <Sec n="1" title="場面" id="scene">
        <Situation from="受注者(設計)の「解析報告書(開口の周りの FEM)」の解き直し版" ask="開口の隅の応力で、補強の要・不要を決めさせるか">
          <P>
            場面 7 で、底版の下を地盤のばねにして解き直させた報告書が届いた。5 章の結論は「開口の下の隅の最大の応力は {f2(P200)} N/mm² で、コンクリートの引張の強さ {f2(T8.ft)} を下回る。ひび割れは生じないので、開口の補強は不要」。配筋図の開口の周りには、補強の鉄筋が描かれていない。
          </P>
        </Situation>
        <Who>FEM は、鋭い角・つながった板という理想の形を解く。理想の形の、ある 1 点の値が、実物で何を意味するかを決めるのは、解析ではなく読む側。</Who>
      </Sec>

      <Sec n="2" title="何が起きうるか" id="look2">
        <P>要素の寸法を変えて、同じ側壁を解き直す。左は隅の 1 つの要素の応力、右は開口の横の幅 1 m の帯の曲げ。</P>
        <Mesh />
      </Sec>

      <Sec n="3" title="見る所" id="look" fkey={O} focus={fem(false, true)} caption="報告書の要素の寸法と、5 章の結論">
        <div className="grid gap-2 rounded-lg bg-slate-100 p-2">
          <Sheet doc="解析報告書(開口の周りの FEM、解き直し)" chap="2.2" title="要素の寸法" page="2-2">
            <SheetLine mark>
              要素の寸法: <Loc O={O} id="size" v={`${T8.recvMesh} mm(一様)`} loc={fem(false, false)} />。寸法を変えた比べ: 記載なし。
            </SheetLine>
          </Sheet>
          <Sheet doc="解析報告書(開口の周りの FEM、解き直し)" chap="5.1" title="開口の周りの照査" page="5-1">
            <SheetLine mark bad>
              開口の隅の最大の応力 <Loc O={O} id="peak" v={`${f2(P200)} N/mm²`} loc={fem(false, true)} /> ≦ 引張の強さ ft <V how={ftD()}>{f2(T8.ft)}</V> N/mm²
            </SheetLine>
            <SheetLine bad>→ ひび割れは生じない。開口の補強は不要とする。</SheetLine>
          </Sheet>
          <Sheet doc="配筋図(第 2 回の提出)" title="S-12 側壁の開口の周り" page="図">
            <SheetLine bad>
              開口 {f1(OPEN.w)} × {f1(OPEN.h)} m の周り: <Loc O={O} id="draw" v="補強の鉄筋の記載なし(主鉄筋を開口で切るだけ)" loc={{ ...fem(true, false), extra: { fem: { tone: "red" }, bars: [{ face: "rightOut", s: T8.bar.s, tone: "red" }] } }} />
            </SheetLine>
          </Sheet>
        </div>
        <Pair
          a={{ label: "要素 200 mm の隅", v: <V how={peakD(200)}>{f2(P200)}</V>, src: `N/mm²。ft ${f2(T8.ft)} 以下 → 補強不要` }}
          b={{ label: "要素 100 mm の隅", v: <V how={peakD(100)}>{f2(P100)}</V>, src: `N/mm²。ft ${f2(T8.ft)} 超 → ひび割れる` }}
          note="同じ側壁、同じ荷重。要素を半分にしただけで、判定が裏返る。判定が要素の寸法で決まるなら、その値は判定に使えない。"
        />
      </Sec>

      <Sec n="4" title="決める" id="decide">
        <Choose
          id={ID}
          base={fem(false, true)}
          choices={[
            {
              key: "accept",
              label: `隅の応力が ft 以下なので、報告書のとおり補強は不要とする。`,
              verdict: "bad",
              tempt: "解析で確かめた結果が OK。補強の鉄筋を足す根拠が無い。",
              result: (
                <>
                  要素を 100 mm にすれば <V how={peakD(100)}>{f2(P100)}</V> で ft を超え、結論が裏返る。「OK」は構造物ではなく、要素の粗さが出した答え。実物の開口の隅には、乾燥や温度でもひび割れが入りやすい。補強の無い隅からは、斜めのひび割れが伸びる。
                </>
              ),
              focus: fem(false, true),
            },
            {
              key: "fine",
              label: `要素を ${SIZES[3]} mm まで細かくさせ、隅の応力 ${f2(P25)} から補強の量を計算させる。`,
              verdict: "bad",
              tempt: "細かいほど正しい。いちばん細かい解析の、いちばん大きい値で決めれば安全側。",
              result: (
                <>
                  隅の応力は、細かくするほど止まらずに増える(12.5 mm で <V how={peakD(12.5)}>{f2(T8.p125)}</V>)。鋭い角の理想の値は、角では無限大。補強の量が、構造物でなく、要素の寸法の選び方で決まってしまう。
                </>
              ),
              focus: fem(true, true),
            },
            {
              key: "band",
              label: "隅の応力は判定に使わせず、開口の横の帯の曲げ(細かくしても変わらない値)で、鉄筋を照査させる。",
              verdict: "ok",
              tempt: "収束する値で照査するのが、FEM の読み方の基本。",
              result: (
                <>
                  帯の曲げ <V how={bandD(T8.fixMesh)}>{f2(BAND)}</V> kN·m で、外側の鉄筋の応力は <V how={bandSsHow}>{f1(T8.bandSs)}</V> N/mm²(許容 {ALLOW.ssa})。強さは足りる。ただ、隅に集まる引っ張りは残る。配筋図の開口の周りは、補強の無いまま。
                </>
              ),
              focus: fem(true, false, true),
            },
            {
              key: "both",
              label: "帯の曲げで鉄筋を照査させ、隅には決まりの補強(開口の周りの鉄筋・隅の斜めの鉄筋)を図面に入れさせる。",
              verdict: "best",
              result: (
                <>
                  強さは、収束する帯の曲げで確かめる(鉄筋の応力 <V how={bandSsHow}>{f1(T8.bandSs)}</V>)。隅の応力が大きいことは「ここからひび割れが始まる」という場所の知らせとして使い、量は決まり(構造細目)で入れる。どちらも、要素の寸法に左右されない。
                </>
              ),
              focus: { ...fem(true, false, true), extra: { fem: { mesh: "fine", tone: "teal" }, bars: [{ face: "rightOut", s: T8.bar.s, tone: "teal" }] } },
            },
          ]}
          answer={{
            conclusion: "隅の応力で、補強の要・不要も量も決めさせない。強さは帯の曲げで照査させ、隅には決まりの補強を図面に入れさせる。",
            reason: (
              <>
                鋭い角の応力は、理想の形の値で、要素を細かくするほど増え続ける。要素の寸法で判定が裏返る値は、判定に使えない。実物の角は、少し丸く、ひび割れて力を回す。だから強さは細かくしても止まる値で確かめ、隅は「ひび割れが始まる所」として決まりの補強で押さえる。
              </>
            ),
            where: (
              <>
                報告書 2.2 の要素の寸法(200 mm 一様、寸法を変えた比べが無い)と、5.1 の結論(隅の 1 つの要素の値で判定)。配筋図 S-12 の開口の周り。
              </>
            ),
          }}
        />
      </Sec>

      <Sec n="5" title="言葉にする" id="words">
        <Words
          id={ID}
          say={
            <>
              解析の「補強は不要」は、計算の細かさを変えると「必要」に変わる値で判断していました。角の 1 点の値は、細かく計算するほど大きくなるので、判断には使えません。強さは別の安定した値で確かめると十分です。開口の角はひび割れが入りやすい所なので、決まりどおりの補強を入れさせます。
            </>
          }
          ask={
            <>
              解析報告書 5.1 の開口補強の要否の判定は、開口隅角部の要素の応力(要素寸法 {T8.recvMesh} mm)によっており、要素寸法により判定が変わる。開口側方の帯状部分の断面力(要素寸法を変えて収束を確認したもの)により照査すること。あわせて、開口部の補強鉄筋(隅角部の斜め補強筋を含む)を配筋図に記載すること。
            </>
          }
        />
      </Sec>

      <More units={[["B3-2", "要素・メッシュ・モデル化の照査"], ["B3-4", "応力・変形・反力の読み方"], ["A1-3", "鉄筋コンクリート工学"]]}>
        <p>
          <b>半分にして比べる。</b>FEM の値を判定に使う前に、要素を半分にした解析と比べさせる。帯の曲げは、100 → 50 mm で <V how={bandD(100)}>{f2(bandOf(100))}</V> → <V how={bandD(50)}>{f2(BAND)}</V>({f1(((BAND - bandOf(100)) / BAND) * 100)} % 増)。隅の応力は <V how={peakD(100)}>{f2(P100)}</V> → <V how={peakD(50)}>{f2(peakOf(50))}</V>({f1((T8.grow - 1) * 100)} % 増)。止まる値だけが、判定に使える。
        </p>
        <p className="mt-2">
          <b>帯は、ひび割れない。</b>帯の曲げ <V how={bandD(T8.fixMesh)}>{f2(BAND)}</V> は、側壁がひび割れる曲げ <V how={mcrD()}>{f2(T8.Mcr)}</V> より小さい。帯の全体としてはひび割れない。ひび割れるのは、隅の小さな範囲だけ。その範囲を、斜めの鉄筋で細かく抑える。
        </p>
        <p className="mt-2">
          <b>理想の値の使い道。</b>隅の応力が大きいことは、無意味ではない。「ひび割れが始まる場所」を教えてくれる。使うのは場所で、値ではない。
        </p>
      </More>
    </ScenePage>
  );
}
