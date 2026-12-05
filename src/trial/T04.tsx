// 場面 4: 「NG なので鉄筋を太くした」案を認めるか(桁と向き)
import { useState } from "react";
import { Loc } from "../units/caseKit.tsx";
import { f1, f2 } from "../units/caseDerive.ts";
import { ALLOW, HGT, RECV1, SPAN, T4 } from "./calc.ts";
import { corner, hBalance, rowSs, rowTau } from "./der.ts";
import { LOOK, pageNo } from "./book/registry.ts";
import { DocRef, Look } from "./book/Viewer.tsx";
import { GHOST } from "./focus.ts";
import type { F } from "./focus.ts";
import { Choose, FocusBox, More, P, Pair, ScenePage, Sec, Situation, V, Who, Words } from "./kit.tsx";
import { CheckSheet } from "./sheet.tsx";

const ID = "T4";
const O = `${ID}-look`;
const LAY = { ...GHOST, concrete: "ghost", water: false } as const;
const M_RECV: F = { view: "front", layers: LAY, loads: { moment: "bad" }, extra: { recv: RECV1 } };
const M_BOTH: F = { view: "front", layers: LAY, loads: { moment: "both" }, extra: { recv: RECV1 } };
const M_OK: F = { view: "front", layers: LAY, loads: { moment: "good" } };
const LOAD_REV: F = { view: "front", layers: { ...GHOST, water: true }, loads: { earth: "reversed" }, extra: { recv: RECV1 } };
const PROP: F = {
  view: "front",
  layers: { ...LAY, rebar: true },
  hi: ["left", "right"],
  hiTone: "red",
  extra: {
    bars: [
      { face: "leftOut", s: T4.propBars.leftOut.s, d: T4.propBars.leftOut.d, tone: "red" },
      { face: "rightIn", s: T4.propBars.rightIn.s, d: T4.propBars.rightIn.d, tone: "red" },
    ],
  },
};
const ng7 = T4.rowsRecv[T4.ngRecv[0]];
const ng9 = T4.rowsRecv[T4.ngRecv[1]];
const ok9 = T4.rowsOk[T4.ngRecv[1]];
const r3 = T4.rowsRecv[3];
const BL_PT = { points: [{ at: [0, 0] as [number, number] }] };
const BR_PT = { points: [{ at: [SPAN, 0] as [number, number] }] };

function Worlds() {
  const [w, setW] = useState<"m" | "load" | "ok">("m");
  const NAMES = { m: "計算書の曲げの図", load: "計算書の横の力", ok: "向きを直した曲げの図" } as const;
  const f = w === "m" ? M_BOTH : w === "load" ? LOAD_REV : M_OK;
  return (
    <FocusBox k={`${ID}-w-${w}`} caption={NAMES[w]} f={f}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="見る物を切り替える">
        {(Object.keys(NAMES) as (keyof typeof NAMES)[]).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={w === k}
            onClick={() => setW(k)}
            className={`min-h-[34px] rounded-lg border px-2.5 text-[14px] font-bold ${w === k ? "border-rose-700 bg-rose-700 text-white" : "border-studio-600 bg-white"}`}
          >
            {NAMES[k]}
          </button>
        ))}
      </div>
      {w === "m" && (
        <p className="mt-2">
          赤 = 計算書。箱は左右対称で、土も水も左右から同じに押すのに、左下の隅は <V how={corner(RECV1, "BL", "計算書")}>{f2(T4.cRecv.BL)}</V>、右下の隅は{" "}
          <V how={corner(RECV1, "BR", "計算書")}>{f2(T4.cRecv.BR)}</V> kN·m。大きさも向き(符号)も違う。灰色 = 向きを直した計算。
        </p>
      )}
      {w === "load" && (
        <p className="mt-2">
          計算書は、右の側壁を押す土と水を、内側から外へ向けて入れていた。左右の力が同じ向きになり、横の力の合計は <V how={hBalance(true)}>{f1(2 * T4.Hs)}</V> kN(正しくは{" "}
          <V how={hBalance(false)}>0</V>)。箱を横へ押し流す力が、骨組の中に残っている。
        </p>
      )}
      {w === "ok" && (
        <p className="mt-2">
          向きを直すと、図は左右対称になり、4 つの隅はどれも外側が引っ張られる(下の隅 <V how={corner({}, "BL", "直した計算")}>{f2(T4.cOk.BL)}</V>、上の隅{" "}
          <V how={corner({}, "TL", "直した計算")}>{f2(T4.cOk.TL)}</V> kN·m)。
        </p>
      )}
    </FocusBox>
  );
}

export default function SceneT4() {
  return (
    <ScenePage id={ID} initial={{ key: `${ID}-init`, caption: "計算書の曲げの図", ...M_RECV }} layers={{ surcharge: false, pipe: false }}>
      <Sec n="1" title="場面" id="scene">
        <Situation from="受注者(設計)の「設計計算書(第 1 回の提出)」の照査の総括表と、受注者からの連絡" ask="「NG なので鉄筋を太くした」案を認めるか">
          <P>
            総括表に NG の行がある。受注者からは「側壁の下の端で鉄筋の応力が許容 {ALLOW.ssa} を超えたので、左の側壁の外側を D{T4.up.d}@{T4.up.s}、右の側壁の内側を D
            {T4.propBars.rightIn.d}@{T4.propBars.rightIn.s} に太くし、せん断の足りない所にはせん断補強筋を入れる。配筋図も直してよいか」と連絡が来た。
          </P>
        </Situation>
        <Who>
          場面 2 で決めた順では、照査の表の前に、曲げの図 <DocRef t={LOOK.t4Moment} /> を開く。
        </Who>
      </Sec>

      <Sec n="2" title="何が起きうるか" id="look2">
        <P>押すと、模型と図面が切り替わる。図面の数字も、押すと求め方が出る。</P>
        <Worlds />
      </Sec>

      <Sec n="3" title="見る所" id="look" fkey={O} focus={M_RECV} caption="計算書の曲げの図と、照査の総括表">
        <div className="grid gap-2">
          <Look t={LOOK.t4Summary} what={<>NG の行。どの部材のどの位置で、何が許容を超えたか。</>} />
          <Look t={LOOK.t4Moment} what={<>4 つの隅の値と、図の形。左右対称の箱なら、図も左右対称になる。</>} />
          <Look t={LOOK.t4Input} what={<>右の側壁(部材 2)に入れた土圧・水圧の値と向き。左の側壁(部材 4)と比べる。</>} />
        </div>
        <div className="mt-2 rounded-lg border border-studio-600 bg-white p-2.5">
          <p className="text-[13px] font-bold">曲げの図の隅の値を、模型で見る</p>
          <p className="mt-1 text-[14px]">
            左下 <Loc O={O} id="BL" v={f2(T4.cRecv.BL)} loc={{ ...M_RECV, ...BL_PT }} />、右下 <Loc O={O} id="BR" v={f2(T4.cRecv.BR)} loc={{ ...M_RECV, ...BR_PT }} />
            、右上 <Loc O={O} id="TR" v={f2(T4.cRecv.TR)} loc={{ ...M_RECV, points: [{ at: [SPAN, HGT] }] }} />、左上{" "}
            <Loc O={O} id="TL" v={f2(T4.cRecv.TL)} loc={{ ...M_RECV, points: [{ at: [0, HGT] }] }} /> kN·m(<DocRef t={LOOK.t4Moment} />)
          </p>
          <p className="mt-3 text-[13px] font-bold">総括表の行を、模型で見る</p>
          <CheckSheet rows={T4.rowsRecv} O={O} base={M_RECV} label="受け取った計算書" note="部材・位置を押すと、模型と図面にその場所が出る。数字を押すと求め方が出る。幅の狭い画面では、表を横に送れる。" />
        </div>
        <Pair
          a={{ label: "左下の隅の曲げ", v: <V how={corner(RECV1, "BL", "計算書")}>{f2(T4.cRecv.BL)}</V>, src: `p.${pageNo(LOOK.t4Moment)}(kN·m)` }}
          b={{ label: "右下の隅の曲げ", v: <V how={corner(RECV1, "BR", "計算書")}>{f2(T4.cRecv.BR)}</V>, src: `p.${pageNo(LOOK.t4Moment)}(kN·m)` }}
          note="左右対称の箱と荷重なら、この 2 つは等しいはず。"
        />
      </Sec>

      <Sec n="4" title="決める" id="decide">
        <Choose
          id={ID}
          base={M_RECV}
          choices={[
            {
              key: "accept",
              label: "NG の所を OK にする案なので、認める。配筋図も直させる。",
              verdict: "bad",
              tempt: "受注者が自分で NG を見つけ、安全な側に直してきた。断る理由が見当たらない。",
              result: (
                <>
                  造る物が、無い力に合わせて変わる。右の側壁の下の端は、本当は外側が引っ張られる(<V how={rowSs(ok9, "直した計算")}>{f1(ok9.ss)}</V> N/mm² で足りる)のに、太くするのは内側。せん断補強筋の分も含め、要らない費用と、詰まった配筋が残る。左右の力の向きの誤りは、計算書に残ったまま。
                </>
              ),
              focus: PROP,
            },
            {
              key: "hand",
              label: "認める前に、NG の行の鉄筋の応力を、手で検算させる。",
              verdict: "bad",
              tempt: "照査の数字が本当か確かめるのは、慎重で正しく見える。",
              result: (
                <>
                  検算しても、同じ <V how={rowSs(ng7, "受け取った計算書")}>{f1(ng7.ss)}</V> N/mm² が出る。照査の式は正しく、誤りはその前の、荷重の向きにあるから。「検算で確かめた NG」として、太くする案に裏付けが付いてしまう。
                </>
              ),
              focus: M_RECV,
            },
            {
              key: "both",
              label: "太くする案を認め、あわせて右の側壁の荷重の向きも直させる。",
              verdict: "ok",
              tempt: "両方やれば、どちらに転んでも安全。",
              result: (
                <>
                  向きを直した計算では、元の鉄筋で全部の行が足りる(いちばん余裕の小さい行でも、許容に対して {Math.round(T4.wOk.all.ratio * 100)} %)。太くした鉄筋は要らなくなるが、2 つを同時に進めると、要らない変更が図面に残りやすい。
                </>
              ),
              focus: PROP,
            },
            {
              key: "redo",
              label: "太くする案は取り下げさせ、右の側壁の荷重の向きを直して、解析と照査をやり直させる。",
              verdict: "best",
              result: (
                <>
                  直した計算では、曲げの図は左右対称になり、NG の行は無くなる。側壁の下の端の鉄筋の応力は <V how={rowSs(T4.rowsOk[7], "直した計算")}>{f1(T4.rowsOk[7].ss)}</V> N/mm²、底版の左の端のせん断は{" "}
                  <V how={rowTau(T4.rowsOk[3], "直した計算")}>{T4.rowsOk[3].tau.toFixed(3)}</V> N/mm²。鉄筋は元のままでよい。
                </>
              ),
              focus: M_OK,
            },
          ]}
          answer={{
            conclusion: "鉄筋を太くする案は取り下げさせ、右の側壁の荷重の向きを直して、解析と照査をやり直させる。",
            reason: (
              <>
                左右対称の箱に、左右対称の荷重なら、曲げの図も左右対称になる。そうなっていない時点で、照査の NG は「誤った入力を正しく解いた答え」。NG の行を直すのでなく、図の形が崩れた原因を直す。直すと、元の鉄筋で全部足りる。
              </>
            ),
            where: (
              <>
                曲げの図 <DocRef t={LOOK.t4Moment} /> の 4 つの隅の値。左下 {f2(T4.cRecv.BL)} と右下 {f2(T4.cRecv.BR)} で、大きさも向きも違う。原因は、荷重の入力 <DocRef t={LOOK.t4Input} /> の右の側壁の行。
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
              箱は左右対称なのに、計算の力の図が左右で違う形でした。右の壁を押す土と水の向きが、逆に入っていたためです。向きを直すと、今の鉄筋で全部足ります。鉄筋を太くする提案は要らないので、取り下げてもらいます。
            </>
          }
          ask={
            <>
              右側壁に作用する土圧・水圧の載荷方向が逆である(曲げモーメント図 p.{pageNo(LOOK.t4Moment)} が左右非対称)。載荷方向を修正し、骨組解析と応力度の照査をやり直すこと。鉄筋の変更案は取り下げ、修正後の照査結果で配筋を決めること。
            </>
          }
        />
      </Sec>

      <More units={[["B2-3", "電算の計算書・出力の照査"], ["B2-2", "手計算・概算による確認"], ["A1-1", "構造力学"]]}>
        <p>
          <b>NG の行の数。</b>受け取った総括表では、{T4.recvNg.length} 行が許容を超えていた。左右の側壁の下の端は鉄筋の応力(<V how={rowSs(ng7, "受け取った計算書")}>{f1(ng7.ss)}</V>・
          <V how={rowSs(ng9, "受け取った計算書")}>{f1(ng9.ss)}</V>)、左の側壁の下の端と底版の左の端はせん断(<V how={rowTau(ng7, "受け取った計算書")}>{ng7.tau.toFixed(3)}</V>・
          <V how={rowTau(r3, "受け取った計算書")}>{r3.tau.toFixed(3)}</V>)。右の側壁の下の端のせん断も <V how={rowTau(ng9, "受け取った計算書")}>{ng9.tau.toFixed(3)}</V>{" "}
          で、許容 {ALLOW.ta} とほぼ同じ。どれも、向きの誤りが作った値。
        </p>
        <p className="mt-2">
          <b>引っ張られる側の取り違え。</b>10 行のうち {T4.flip.length} 行で、計算書の「引張側」(内側・外側)が、直した計算と逆。鉄筋は引っ張られる側に要るので、この行の照査は、そもそも違う鉄筋を見ている。受注者の案の
          D{T4.propBars.rightIn.d} も、本当は引っ張られない内側に入る。
        </p>
        <p className="mt-2">
          <b>受注者の案でも足りない所。</b>太くした後の総括表でも、せん断は {T4.propTauNg.length} 行で許容を超える(太い鉄筋は太い分だけ有効高さが減る)。だからせん断補強筋が要る、という案になる。誤りの上に、手当てが積み重なっていく形。
        </p>
        <p className="mt-2">
          <b>1 分でできる確かめ。</b>① 左右対称の箱なら、図も左右対称か。② 左右から押す力の合計は 0 か(横のつり合い)。③ 頂版・底版で、中央の曲げ − 両端の平均 = qL²/8 か。図面の曲げの数字を押すと、③ の確かめが出る。
        </p>
      </More>
    </ScenePage>
  );
}
