// 場面 5: 全部 OK の照査の表で、承認してよいか(余裕)
import { useState } from "react";
import { f1, f2 } from "../units/caseDerive.ts";
import { ALLOW, BOX, T3, T4, T5, T6 } from "./calc.ts";
import { corner, rowSc, rowSs, rowTau, topLoad } from "./der.ts";
import { LOOK } from "./book/registry.ts";
import { DocRef, Look } from "./book/Viewer.tsx";
import { GHOST } from "./focus.ts";
import type { F } from "./focus.ts";
import { Choose, FocusBox, More, P, Pair, ScenePage, Sec, Situation, V, Who, Words } from "./kit.tsx";
import { CheckSheet, rowLoc } from "./sheet.tsx";

const ID = "T5";
const O = `${ID}-look`;
const LAY = { ...GHOST, concrete: "ghost", water: false } as const;
const M_OK: F = { view: "front", layers: LAY, loads: { moment: "good" } };
const SHEAR: F = { view: "front", layers: LAY, loads: { shear: "good" } };
const W = T5.w;
const rT = T5.rows[W.tau.i];
const rS = T5.rows[W.ss.i];
const rC = T5.rows[W.sc.i];
const pct = (x: number) => Math.round(x * 100);

type Kind = "sc" | "ss" | "tau";
const KIND: Record<Kind, { name: string; what: string; r: typeof rT; f: F }> = {
  sc: {
    name: "コンクリートが押しつぶされない",
    what: "曲げで押される側の、コンクリートの縁。",
    r: rC,
    f: { ...M_OK, ...rowLoc(rC, M_OK) } as F,
  },
  ss: {
    name: "鉄筋が伸びすぎない",
    what: "曲げで引っ張られる側の鉄筋。",
    r: rS,
    f: { ...M_OK, ...rowLoc(rS, M_OK) } as F,
  },
  tau: {
    name: "版が、ずれるように割れない(せん断)",
    what: "支える所に近い版の端で、版をずらそうとする力。この表では、コンクリートの厚さで持つ。",
    r: rT,
    f: { ...SHEAR, ...rowLoc(rT, SHEAR) } as F,
  },
};
const ratioOf = (k: Kind, r: typeof rT) => (k === "sc" ? r.sc / ALLOW.sca : k === "ss" ? r.ss / ALLOW.ssa : r.tau / ALLOW.ta);
const valOf = (k: Kind, r: typeof rT) =>
  k === "sc" ? <V how={rowSc(r)}>{f2(r.sc)}</V> : k === "ss" ? <V how={rowSs(r)}>{f1(r.ss)}</V> : <V how={rowTau(r)}>{r.tau.toFixed(3)}</V>;
const allowOf = (k: Kind) => (k === "sc" ? f1(ALLOW.sca) : k === "ss" ? String(ALLOW.ssa) : String(ALLOW.ta));

/** ② 3 つの余裕。押すと、その余裕がいちばん小さい所が模型に出る */
function Margins() {
  const [k, setK] = useState<Kind>("tau");
  const K = KIND[k];
  return (
    <FocusBox k={`${ID}-m-${k}`} caption={`${K.name}: いちばん厳しい所`} f={K.f}>
      <div className="grid gap-1.5">
        {(Object.keys(KIND) as Kind[]).map((kk) => {
          const r = KIND[kk].r;
          const q = ratioOf(kk, r);
          return (
            <button
              key={kk}
              type="button"
              aria-pressed={k === kk}
              onClick={() => setK(kk)}
              className={`rounded-lg border px-3 py-1.5 text-left ${k === kk ? "border-slate-800 bg-slate-50 ring-1 ring-slate-800" : "border-studio-600 bg-white"}`}
            >
              <span className="flex flex-wrap items-baseline justify-between gap-x-2 text-[14px]">
                <b>{KIND[kk].name}</b>
                <span className="text-[13px] text-ink-dim">
                  {r.name}の{r.pos}・許容の {pct(q)} %
                </span>
              </span>
              <span className="mt-1 block h-2.5 rounded-full bg-slate-200">
                <span className={`block h-2.5 rounded-full ${q > 0.7 ? "bg-amber-500" : "bg-teal-600"}`} style={{ width: `${Math.min(100, q * 100)}%` }} />
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-2">
        <b>{K.name}。</b>
        {K.what}いちばん厳しいのは{K.r.name}の{K.r.pos}で {valOf(k, K.r)} N/mm²(許してよい値 {allowOf(k)})。
      </p>
    </FocusBox>
  );
}

export default function SceneT5() {
  return (
    <ScenePage id={ID} initial={{ key: `${ID}-init`, caption: "直した計算の曲げの図", ...M_OK }} layers={{ surcharge: false, pipe: false }}>
      <Sec n="1" title="場面" id="scene">
        <Situation from="受注者(設計)の「設計計算書(第 2 回の提出)」" ask="全部 OK の照査の総括表で、承認してよいか。承認するなら、何を記録に残すか">
          <P>
            場面 3・4 で直させた計算書が戻ってきた。頂版の荷重は <V how={topLoad({})}>{f2(T3.okTop)}</V> kN/m² になり、曲げの図は左右対称(下の隅は左右とも{" "}
            <V how={corner({}, "BL", "第 2 回")}>{f2(T4.cOk.BL)}</V> kN·m)。総括表は、全部の行が OK。
          </P>
          <P>担当課からは「全部 OK なら余裕があるはず。鉄筋を減らして安くできないか」と聞かれている。</P>
        </Situation>
        <Who>許容応力度の照査では、計算した応力を「許してよい値」(許容値)と比べる。許容値は、壊れる強さより十分小さく決めてある。</Who>
      </Sec>

      <Sec n="2" title="何が起きうるか" id="look2">
        <P>「OK」は 1 つでなく、別々の 3 つの余裕の集まり。押すと、その余裕がいちばん小さい所が、模型と図面に出る。</P>
        <Margins />
        <P>
          3 つの余裕は、効く物が違う。鉄筋を増やすと鉄筋の余裕は増えるが、せん断の余裕はほとんど変わらない(この表のせん断は、コンクリートの厚さで持つ)。
        </P>
      </Sec>

      <Sec n="3" title="見る所" id="look" fkey={O} focus={M_OK} caption="照査の総括表(第 2 回の提出)">
        <div className="grid gap-2">
          <Look t={LOOK.t5Summary} what={<>全部の行が OK。許容値に対する割合がいちばん大きい行と、それが何の照査か。</>} />
          <Look t={LOOK.t5Allow} what={<>せん断の許容値 {ALLOW.ta} N/mm² が、何を前提にした値か(コンクリートだけで持つ時の値)。</>} />
        </div>
        <div className="mt-2 rounded-lg border border-studio-600 bg-white p-2.5">
          <p className="text-[13px] font-bold">総括表の行を、模型で見る</p>
          <CheckSheet rows={T5.rows} O={O} base={M_OK} label="第 2 回" mark={[W.tau.i]} note="色を付けた行 = 許容値に対する割合がいちばん大きい行。部材・位置を押すと、模型と図面にその場所が出る。幅の狭い画面では、表を横に送れる。" />
        </div>
        <Pair
          a={{ label: `いちばん厳しい行(${rT.name}の${rT.pos}、せん断)`, v: <V how={rowTau(rT, "第 2 回")}>{rT.tau.toFixed(3)}</V>, src: "N/mm²" }}
          b={{ label: "許してよい値", v: String(ALLOW.ta), src: "N/mm²(コンクリートだけで持つ時の例)" }}
          note={<>許容の {pct(W.tau.ratio)} %。鉄筋の応力は、いちばん大きい行でも許容の {pct(W.ss.ratio)} %。</>}
        />
      </Sec>

      <Sec n="4" title="決める" id="decide">
        <Choose
          id={ID}
          base={M_OK}
          choices={[
            {
              key: "plain",
              label: "全部 OK なので、そのまま承認する。",
              verdict: "ok",
              tempt: "照査は全部通っている。ほかに見る物は無い。",
              result: (
                <>
                  承認は正しい。ただ、どこがいちばん厳しく、それが何に対する余裕かを残さないと、後で条件が変わった時(場面 13)、どこから見直せばよいかを、また一から探すことになる。
                </>
              ),
              focus: M_OK,
            },
            {
              key: "reduce",
              label: "鉄筋の応力は許容の半分以下。鉄筋を減らす案を出させてから承認する。",
              verdict: "bad",
              tempt: "余裕が大きい = 無駄が多い、に見える。担当課の期待にも応えられる。",
              result: (
                <>
                  いちばん厳しいせん断({pct(W.tau.ratio)} %)は、鉄筋を減らしても良くならない。一方、鉄筋の間隔を広げると、ひび割れの幅が広がる。底版の真ん中を @{T6.s250.s} にすると、鉄筋の応力は {f1(T6.s250.ss)} N/mm²
                  で許容に収まるが、ひび割れ幅は {T6.s250.w.toFixed(2)} mm で、目安の {T6.s250.wa.toFixed(2)} mm を超える(場面 6)。総括表に無い性能を削ることになる。
                </>
              ),
              focus: { ...M_OK, layers: { ...LAY, rebar: true }, extra: { bars: [{ face: "botIn", s: T6.s250.s, tone: "red" }] } },
            },
            {
              key: "hand",
              label: "全部 OK は出来すぎ。全部の行を電卓で検算させてから承認する。",
              verdict: "bad",
              tempt: "前の提出に誤りが 2 つあった。今度も何かあるかもしれない。",
              result: (
                <>
                  前の誤りは、照査の計算でなく、荷重と荷重の向き(照査より上の段)にあった。それが直ったかは、荷重の表と曲げの図の形で、もう確かめた。総括表を全部検算しても、電算と同じ数字が出るだけで、時間が消える。
                </>
              ),
              focus: M_OK,
            },
            {
              key: "record",
              label: `承認する。いちばん厳しい所(${rT.name}の端のせん断、許容の ${pct(W.tau.ratio)} %)と、それが何に対する余裕かを記録に残す。`,
              verdict: "best",
              result: (
                <>
                  承認と一緒に、「この箱でいちばん余裕が小さいのは、底版の両端のせん断。持っているのはコンクリートの厚さ」と残る。水位や荷重が変わった時(場面 13)、まずそこを見ればよい。担当課には、鉄筋を減らしても、いちばん厳しい所は良くならないと説明できる。
                </>
              ),
              focus: KIND.tau.f,
            },
          ]}
          answer={{
            conclusion: (
              <>
                承認する。いちばん厳しい所(底版の両端のせん断、許容の {pct(W.tau.ratio)} %)と、それを持っているのがコンクリートの厚さであることを、記録に残す。鉄筋は減らさない。
              </>
            ),
            reason: (
              <>
                「全部 OK」は、別々の余裕の集まり。いちばん小さい余裕が、この箱の弱い所で、条件が変わった時に最初に効く。鉄筋の応力の余裕が大きいのは、ひび割れを抑えるため(許容値と配筋の間隔)でもあり、無駄とは限らない。
              </>
            ),
            where: (
              <>
                総括表 <DocRef t={LOOK.t5Summary} /> の、許容値に対する割合がいちばん大きい行。{rT.name}の{rT.pos}のせん断 {rT.tau.toFixed(3)} / {ALLOW.ta}。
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
              直した計算で、全部の所が、許してよい値の中に収まりました。いちばん厳しいのは箱の床の両端で、許してよい値の 4 分の 3 ほどです。ここは床の厚さで持っている所なので、鉄筋を減らしても安全は増えず、ひび割れが増えます。鉄筋はこのままにします。
            </>
          }
          ask={
            <>
              第 2 回の提出を承認する。底版端部のせん断応力度(許容値の {pct(W.tau.ratio)} %)を本構造物の照査上の支配箇所として記録する。今後、設計条件に変更がある場合は、当該箇所の照査結果を併せて報告すること。
            </>
          }
        />
      </Sec>

      <More units={[["B2-4", "照査式・判定基準・照査漏れの確認"], ["A1-3", "鉄筋コンクリート工学"], ["B2-5", "図面・計算書・数量の整合確認"]]}>
        <p>
          <b>許してよい値の中の余裕。</b>許容値は、材料が壊れる強さを、安全のための係数で割って決めてある(例: コンクリートの強さ {BOX.fck} N/mm² に対し、押す側の許容 {f1(ALLOW.sca)})。だから「許容の 75 %」は「壊れるまで 25 %」ではない。依頼主に説明する時は、「許してよい値の 4 分の 3」と言う。
        </p>
        <p className="mt-2">
          <b>せん断が厳しくなる理由。</b>せん断の力は、版を支える所(隅)の近くで大きい。照査の位置は、隅から少し離れたハンチの端。底版は、下から押し返す力(照査の位置で {f2(rT.V)} kN のせん断)を、厚さ {Math.round(BOX.tBot * 1000)} mm のコンクリートで持つ。余裕を増やすなら、厚くする・ハンチを大きくする・せん断補強筋を入れる、のどれか。
        </p>
        <p className="mt-2">
          <b>照査の漏れも見る。</b>総括表に無い照査(ひび割れ幅・浮き上がり・施工の途中)は、OK でも NG でもなく「確かめていない」。それぞれ場面 6・場面 1 と 12 で見る。
        </p>
      </More>
    </ScenePage>
  );
}
