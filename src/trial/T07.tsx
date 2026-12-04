// 場面 7: 「FEM で底版の曲げは 0」を認めるか(想定した世界)
import { useState } from "react";
import { DocTable } from "../units/boxKit.tsx";
import { Loc, Sheet, SheetLine } from "../units/caseKit.tsx";
import { f1, f2 } from "../units/caseDerive.ts";
import { Val } from "../ui/derive.tsx";
import { ALLOW, SPAN, T6, T7 } from "./calc.ts";
import type { CheckRow, T7Mode } from "./calc.ts";
import { kvD, kvRange, rowM, rowSs, settleD, supForce, supM, supMember } from "./der.ts";
import type { F } from "./focus.ts";
import { Choose, FocusBox, More, P, Pair, ScenePage, Sec, Situation, V, Who, Words } from "./kit.tsx";

const ID = "T7";
const O = `${ID}-look`;
const LAY = { soil: "ghost", concrete: "solid", rebar: false, water: false, surcharge: false, pipe: false } as const;
const MID_PT = [{ at: [SPAN / 2, 0] as [number, number] }];
const sup = (m: T7Mode, extra: F["extra"] = {}): F => ({
  view: "front",
  layers: LAY,
  hi: m === "uniform" ? [] : ["bottom"],
  hiTone: m === "fixed" ? "red" : "amber",
  extra: { ...(m === "uniform" ? {} : { springs: m }), ...extra },
  points: MID_PT,
});
const bars = (m: T7Mode, d: number, s: number, ok: boolean): F => ({
  ...sup(m, { bars: [{ face: "botIn", s, d, tone: ok ? "teal" : "red" }] }),
  view: "oblique",
  layers: { ...LAY, concrete: "ghost" },
});
const MODES: { m: T7Mode; label: string; short: string }[] = [
  { m: "fixed", label: "底版の下を固定(報告書)", short: "固定" },
  { m: "spring", label: "地盤のばね(土質調査の値)", short: "地盤のばね" },
  { m: "uniform", label: "等分布の反力(計算書の骨組)", short: "計算書の骨組" },
];
const S = { fixed: T7.fixed, spring: T7.spring, uniform: T7.uni };
const B = T7.bar;
/** 底版の中央の鉄筋の応力(地盤のばねの曲げ、鉄筋を変えた時) */
const ssRow = (x: { d: number; s: number; dd: number }): CheckRow => ({ ...T6.r, M: T7.spring.mid, bar: { d: x.d, s: x.s }, d: x.dd, cs: 1 });
const ssHow = (x: { d: number; s: number; dd: number }) => rowSs(ssRow(x), `D${x.d}@${x.s}、地盤のばねの曲げ`);
const lEnd = (SPAN - T7.fixed.lMid) / 2;

/** 底版の、支えが押し返す力と曲げの図(奥行き 1 m) */
function SupFig({ m }: { m: T7Mode }) {
  const s = S[m];
  const x0 = 50;
  const W = 320;
  const K = W / SPAN;
  const X = (x: number) => x0 + x * K;
  const yS = 64; // 底版の下の面
  // 押し返す力の強さ(kN/m)の尺度
  const kp = 70 / (T7.fixed.fEnd / lEnd);
  const zone = (xa: number, xb: number, F: number, key: string, how: ReturnType<typeof supForce>, anchor: "start" | "middle" | "end") => {
    const q = F / (xb - xa);
    const h = Math.max(3, Math.abs(q) * kp);
    const up = q >= 0;
    const col = up ? "#0f766e" : "#e11d48";
    const n = Math.max(1, Math.round(((xb - xa) * K) / 22));
    const tx = anchor === "start" ? X(xa) : anchor === "end" ? X(xb) : (X(xa) + X(xb)) / 2;
    return (
      <g key={key}>
        <rect x={X(xa)} y={yS} width={(xb - xa) * K} height={h} fill={col} fillOpacity={0.18} />
        {Array.from({ length: n }, (_, i) => {
          const ax = X(xa) + (((xb - xa) * K) / n) * (i + 0.5);
          return h >= 8 ? (
            <path
              key={i}
              d={up ? `M${ax},${yS + h}V${yS + 2}m-4,6l4,-6l4,6` : `M${ax},${yS + 2}V${yS + h}m-4,-6l4,6l4,-6`}
              stroke={col}
              strokeWidth={1.4}
              fill="none"
            />
          ) : null;
        })}
        <Val how={how} x={tx} y={yS + h + 16} textAnchor={anchor} fontSize={13} fontWeight={700} fill={col}>
          {f1(F)} kN
        </Val>
      </g>
    );
  };
  // 曲げの図
  const yM = 240;
  const kM = 42 / 50;
  const path = (c: { x: number; M: number }[]) => c.map((p, i) => `${i ? "L" : "M"}${X(p.x).toFixed(1)},${(yM - p.M * kM).toFixed(1)}`).join("");
  const col = m === "fixed" ? "#e11d48" : m === "spring" ? "#0f766e" : "#1e3a8a";
  return (
    <svg viewBox="0 0 420 304" className="mt-2 w-full rounded-lg border border-studio-600 bg-white" role="img" aria-label={`底版の支えが押し返す力と曲げ(${MODES.find((x) => x.m === m)!.label})`}>
      <text x={8} y={16} fontSize={12.5} fontWeight={700} fill="#475569">
        支えが底版を押し返す力(奥行き 1 m、水圧を除く)
      </text>
      {/* 側壁の下の端と底版 */}
      <rect x={X(0) - 7} y={26} width={14} height={yS - 26} fill="#94a3b8" />
      <rect x={X(SPAN) - 7} y={26} width={14} height={yS - 26} fill="#94a3b8" />
      <rect x={X(0) - 7} y={yS - 12} width={W + 14} height={12} fill="#cbd5e1" stroke="#64748b" />
      <text x={X(SPAN / 2)} y={yS - 18} textAnchor="middle" fontSize={12} fill="#475569">
        底版
      </text>
      {zone(0, lEnd, s.fEnd, "l", supForce(m, "end"), "start")}
      {zone(lEnd, SPAN - lEnd, s.fMid, "c", supForce(m, "mid"), "middle")}
      {zone(SPAN - lEnd, SPAN, s.fEnd, "r", supForce(m, "end"), "end")}
      <text x={8} y={yM - 66} fontSize={12.5} fontWeight={700} fill="#475569">
        底版の曲げ(上 = 内側が引っ張られる)
      </text>
      <line x1={X(0)} x2={X(SPAN)} y1={yM} y2={yM} stroke="#64748b" />
      {m !== "uniform" && <path d={path(T7.uni.curve)} stroke="#94a3b8" strokeDasharray="5 4" fill="none" strokeWidth={1.4} />}
      {m !== "uniform" && (
        <g>
          <path d={`M${X(SPAN) - 118},${yM - 70}h22`} stroke="#94a3b8" strokeDasharray="5 4" strokeWidth={1.4} />
          <text x={X(SPAN)} y={yM - 66} textAnchor="end" fontSize={11.5} fill="#64748b">
            計算書の骨組
          </text>
        </g>
      )}
      <path d={path(s.curve)} stroke={col} fill="none" strokeWidth={2.4} />
      <Val how={supM(m, "mid")} x={X(SPAN / 2)} y={m === "fixed" ? yM - 8 : yM - s.mid * kM - 8} textAnchor="middle" fontSize={14} fontWeight={700} fill={col}>
        {f2(s.mid)}
      </Val>
      <Val how={supM(m, "end")} x={X(0) + 4} y={yM - s.end * kM + 16} textAnchor="start" fontSize={13} fontWeight={700} fill={col}>
        {f2(s.end)}
      </Val>
      <text x={X(SPAN)} y={yM + 58} textAnchor="end" fontSize={11.5} fill="#64748b">
        kN·m(ケース 1)
      </text>
    </svg>
  );
}

/** ② 支え方を変えると、底版の曲げと、力の通り道がどう変わるか */
function Supports() {
  const [i, setI] = useState(0);
  const { m, label } = MODES[i];
  const s = S[m];
  return (
    <FocusBox k={`${ID}-sup-${m}`} caption={label} f={sup(m)}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="底版の下の支え方を選ぶ">
        {MODES.map((x, k) => (
          <button
            key={x.m}
            type="button"
            aria-pressed={i === k}
            onClick={() => setI(k)}
            className={`min-h-[34px] rounded-lg border px-3 text-[14px] font-bold ${i === k ? "border-slate-800 bg-slate-800 text-white" : "border-studio-600 bg-white"}`}
          >
            {x.short}
          </button>
        ))}
      </div>
      <SupFig m={m} />
      <p className="mt-2">
        {m === "fixed" ? (
          <>
            底版の下を止めると、壁から来る力は、壁の真下の端で受けて、底版を通らずに抜ける。真ん中は逆に、浮こうとする底版を支点が下へ引いている(<V how={supForce("fixed", "mid")}>{f1(s.fMid)}</V> kN)。底版はほとんど曲がらない(中央 <V how={supM("fixed", "mid")}>{f2(s.mid)}</V>)。沈下は 0。
          </>
        ) : m === "spring" ? (
          <>
            地盤は押されると沈み(中央 <V how={settleD()}>{f1(s.settle * 1000)}</V> mm)、沈んだ分だけ押し返す。押し返す力は底版の全体に広がり、底版は壁の間で曲がる(中央 <V how={supM("spring", "mid")}>{f2(s.mid)}</V>)。計算書の骨組との差は {f1(T7.diff * 100)} %。
          </>
        ) : (
          <>
            計算書の骨組は、地盤の押し返す力を、底版の全長に一様にかけた。中央の曲げ <V how={supM("uniform", "mid")}>{f2(s.mid)}</V>。地盤のばねで解いた値と、ほぼ同じ。
          </>
        )}
      </p>
      <p className="mt-2 text-[14px] text-ink-dim">3 つとも、支えが押し返す力の合計は同じ(箱の重さと荷重)。違うのは、どこで受けるか。</p>
    </FocusBox>
  );
}

export default function SceneT7() {
  return (
    <ScenePage id={ID} initial={{ key: `${ID}-init`, caption: "解析報告書のモデル(底版の下を固定)", ...sup("fixed") }} layers={{ surcharge: false, pipe: false }}>
      <Sec n="1" title="場面" id="scene">
        <Situation from="受注者(設計)の「解析報告書(開口の周りの FEM)」と、底版の配筋を変える提案" ask="「FEM で底版の曲げはほぼ 0」を認め、底版の鉄筋を減らすか">
          <P>
            側壁の開口の周りを確かめるため、箱の全体を FEM で解かせた。報告書の結果を見た受注者から提案が来た。「FEM では、底版の中央の曲げは {f2(T7.fixed.mid)} kN·m で、ほぼ 0。計算書の骨組の {f2(T7.uni.mid)} は、地盤の反力を単純にかけた安全側すぎる値。精密な FEM に合わせて、底版の内側の鉄筋を D{B.d}@{B.s} から、最小の D{T7.plan.d}@{T7.plan.s} に減らしたい」。
          </P>
        </Situation>
        <Who>細かく解いた答えは、その解析が置いた世界の中で正しい。世界が現場と違えば、細かさは何も保証しない。</Who>
      </Sec>

      <Sec n="2" title="何が起きうるか" id="look2">
        <P>底版の下の支え方を切り替える。模型の底版の下に、支え方が出る。図の数字を押すと、求め方が出る。</P>
        <Supports />
      </Sec>

      <Sec n="3" title="見る所" id="look" fkey={O} focus={sup("fixed")} caption="解析報告書の境界条件と反力">
        <div className="grid gap-2 rounded-lg bg-slate-100 p-2">
          <Sheet doc="解析報告書(開口の周りの FEM)" chap="2.4" title="境界条件" page="2-5">
            <SheetLine mark bad>
              底版の下: <Loc O={O} id="fix" v="下面の節点を全部固定(鉛直・水平)" loc={sup("fixed")} />
            </SheetLine>
            <SheetLine>側面の土・水の圧力は、荷重として入れる(計算書と同じ、ケース 1)。</SheetLine>
          </Sheet>
          <Sheet doc="解析報告書(開口の周りの FEM)" chap="4.3" title="底版の断面力と反力(抜き書き)" page="4-8">
            <DocTable
              head={["位置", "曲げ(kN·m)", "反力(kN)"]}
              rows={[
                [`端(壁側 ${f2(lEnd)} m)`, <V key="e" how={supM("fixed", "end")}>{f2(T7.fixed.end)}</V>, <V key="ef" how={supForce("fixed", "end")}>{f1(T7.fixed.fEnd)}</V>],
                ["中央・真ん中", <V key="m" how={supM("fixed", "mid")}>{f2(T7.fixed.mid)}</V>, <V key="mf" how={supForce("fixed", "mid")}>{f1(T7.fixed.fMid)}</V>],
              ]}
              mark={[1]}
            />
            <SheetLine bad>
              真ん中の反力が負: <Loc O={O} id="pull" v="支点が底版を下へ引いている" loc={{ ...sup("fixed"), points: [{ at: [SPAN / 2, 0], text: `反力 ${f1(T7.fixed.fMid)} kN` }] }} />
            </SheetLine>
          </Sheet>
          <Sheet doc="土質調査報告書" chap="3.2" title="地盤の定数(抜き書き)" page="3-4">
            <SheetLine>
              底版の下(GL−5.25 m 付近): 砂質土、N 値 10、変形係数 E0 = 2800 × N 値 = {T7.kv.E0.toLocaleString()} kN/m²
            </SheetLine>
            <SheetLine>
              → ばね定数にすると <V how={kvD()}>{Math.round(T7.kv.kv).toLocaleString()}</V> kN/m³(押すと少し沈む地盤)
            </SheetLine>
          </Sheet>
        </div>
        <Pair
          a={{ label: "FEM の底版の中央の曲げ", v: <V how={supM("fixed", "mid")}>{f2(T7.fixed.mid)}</V>, src: "kN·m(底版の下を固定)" }}
          b={{ label: "計算書の骨組", v: <V how={supM("uniform", "mid")}>{f2(T7.uni.mid)}</V>, src: "kN·m(地盤の反力を一様に)" }}
          note={
            <>
              答えの差は、解析の細かさの差ではない。報告書は、地盤を「どれだけ押しても沈まない岩」として解いた。土質調査の地盤は N 値 10 の砂で、押せば沈む。反力が負(地盤が底版を引く)のも、実物ではありえない。
            </>
          }
        />
      </Sec>

      <Sec n="4" title="決める" id="decide">
        <Choose
          id={ID}
          base={sup("fixed")}
          choices={[
            {
              key: "accept",
              label: `FEM の方が精密なので、提案のとおり D${T7.plan.d}@${T7.plan.s} に減らす。`,
              verdict: "bad",
              tempt: "細かい要素で解いた FEM の方が、骨組より正しく見える。鉄筋も減る。",
              result: (
                <>
                  実物の地盤は沈み、底版は計算書どおりに曲がる(地盤のばねで <V how={supM("spring", "mid")}>{f2(T7.spring.mid)}</V>)。D{T7.plan.d}@{T7.plan.s} の鉄筋の応力は <V how={ssHow(T7.plan)}>{f1(T7.plan.ss)}</V> N/mm² で、許容 {ALLOW.ssa} の {f1(T7.plan.ss / ALLOW.ssa)} 倍。底版の内側に、幅の広いひび割れが入る。
                </>
              ),
              focus: bars("spring", T7.plan.d, T7.plan.s, false),
            },
            {
              key: "half",
              label: `FEM と骨組の間を取って、D16@${T7.half.s} に減らす。`,
              verdict: "bad",
              tempt: "どちらの解析にも誤差がある。間を取れば、どちらにも寄りすぎない。",
              result: (
                <>
                  0 と {f2(T7.uni.mid)} の差は、計算の誤差ではなく、置いた世界の違い。間の世界は、現場のどこにも無い。D16@{T7.half.s} の応力は <V how={ssHow(T7.half)}>{f1(T7.half.ss)}</V> N/mm² で、許容 {ALLOW.ssa} を超える。
                </>
              ),
              focus: bars("spring", 16, T7.half.s, false),
            },
            {
              key: "frame",
              label: `鉄筋は計算書の D${B.d}@${B.s} のまま。FEM の報告書は、参考として受け取る。`,
              verdict: "ok",
              tempt: "骨組の計算書で照査は済んでいる。FEM の結果は使わなければよい。",
              result: (
                <>
                  底版は安全になる。ただ、同じ報告書で開口の周りも決めている。支えを固定にすると、側壁の中央の曲げは <V how={supMember("fixed", "wall")}>{f2(T7.fixed.wallMid)}</V>(ばねなら <V how={supMember("spring", "wall")}>{f2(T7.spring.wallMid)}</V>)、頂版の中央は <V how={supMember("fixed", "top")}>{f2(T7.fixed.topMid)}</V>(ばねなら <V how={supMember("spring", "top")}>{f2(T7.spring.topMid)}</V>)。支え方は、箱の全体の力の流れを変える。報告書の残りの結論も、置いた世界の上に立っている。
                </>
              ),
              focus: sup("fixed"),
            },
            {
              key: "redo",
              label: "提案は認めない。底版の下を、土質調査の値の地盤のばねにして、解き直させる。",
              verdict: "best",
              result: (
                <>
                  地盤のばね(<V how={kvD()}>{Math.round(T7.kv.kv).toLocaleString()}</V> kN/m³)で解くと、底版の中央は <V how={supM("spring", "mid")}>{f2(T7.spring.mid)}</V> で、骨組とほぼ同じ。鉄筋は D{B.d}@{B.s} のまま(応力 <V how={ssHow(T7.now)}>{f1(T7.now.ss)}</V>)。開口の周りの結論も、現場の地盤の上で出し直される。
                </>
              ),
              focus: sup("spring"),
            },
          ]}
          answer={{
            conclusion: `鉄筋を減らす提案は認めない。底版の下を地盤のばねにして、解析をやり直させる。`,
            reason: (
              <>
                「底版の曲げが 0」は、底版の下を止めた世界の答え。止めると、地盤を沈まない岩として扱うことになり、壁の力は底版を通らずに抜ける。現場の地盤は N 値 10 の砂で、押せば沈む。解析の細かさは、支え方の誤りを直さない。
              </>
            ),
            where: (
              <>
                解析報告書 2.4 の境界条件(底版の下を固定)と、4.3 の反力の向き(真ん中が負 = 地盤が引いている)。土質調査報告書 3.2 の地盤の値が、モデルのどこにも使われていない。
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
              細かい解析では底版がほとんど曲がらない、という結果でしたが、地盤を「まったく沈まない岩」として計算していました。実際の地盤は砂で少し沈み、底版は当初の計算どおりに曲がります。鉄筋は減らしません。地盤の性質を入れて、解析をやり直させます。
            </>
          }
          ask={
            <>
              解析報告書 2.4 の境界条件(底版下面の全節点を固定)は、現地の地盤(N 値 10 の砂質土)を表していない。土質調査報告書の地盤定数から地盤ばねを設定し、再解析すること。底版内側主鉄筋の変更(D{T7.plan.d}@{T7.plan.s})は認めない。
            </>
          }
        />
      </Sec>

      <More units={[["B3-3", "境界条件・接触・荷重入力の照査"], ["B3-4", "応力・変形・反力の読み方"], ["A1-5", "土質力学・基礎工学"]]}>
        <p>
          <b>反力の向きで 1 分の確かめ。</b>地盤は押し返せるが、引っ張れない。報告書の反力の図に、下向き(負)の地盤の反力が出ていたら、支え方を疑う。固定の真ん中の反力(<V how={supForce("fixed", "mid")}>{f1(T7.fixed.fMid)}</V> kN)が負になるのは、水の押し上げが底版の自重より大きく、止めた節点が浮こうとする底版を押さえるから。
        </p>
        <p className="mt-2">
          <b>沈下の桁。</b>地盤のばねでは、中央の沈下は <V how={settleD()}>{f1(T7.spring.settle * 1000)}</V> mm。押す力を kv で割れば、手でも桁が出る。数 mm の沈みでも、底版の曲げは 0 から {f2(T7.spring.mid)} に変わる。
        </p>
        <p className="mt-2">
          <b>ケースの数。</b>計算書の底版の中央は、ケース 2(地下水が箱より下)の <V how={rowM(T6.r)}>{f2(T6.r.M)}</V> kN·m で照査している。報告書の FEM はケース 1 だけ。解き直しでは、計算書と同じケースで解かせる。
        </p>
        <p className="mt-2">
          <b>地盤のばねの幅。</b>N 値から求めた変形係数には、ばらつきがある。底版の中央の曲げは、ばねを半分にしても <V how={kvRange()}>{f2(T7.kRange[0].mid)}</V>、倍にしても <V how={kvRange()}>{f2(T7.kRange[1].mid)}</V> で、ほとんど変わらない(押し返す力の合計は同じで、広がり方が少し変わるだけ)。効くのは、ばねの値よりも、「固定か、ばねか」の方。
        </p>
      </More>
    </ScenePage>
  );
}
