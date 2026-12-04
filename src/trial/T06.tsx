// 場面 6: 強さは足りる、と言う配筋図のまま造らせるか(余裕)
import { useState } from "react";
import { DocTable } from "../units/boxKit.tsx";
import { Loc, Sheet, SheetLine } from "../units/caseKit.tsx";
import { f1 } from "../units/caseDerive.ts";
import { ALLOW, SPAN, T6 } from "./calc.ts";
import { crackD, rowSs } from "./der.ts";
import { PG } from "./doc.ts";
import type { F } from "./focus.ts";
import { Choose, FocusBox, More, P, Pair, ScenePage, Sec, Situation, V, Who, Words } from "./kit.tsx";

const ID = "T6";
const O = `${ID}-look`;
const R = T6.r;
const phi = R.bar.d;
const LAY = { soil: "off", concrete: "ghost", rebar: false, water: false, surcharge: false, pipe: false } as const;
const barsAt = (s: number, ok: boolean, d?: number): F => ({
  view: "oblique",
  layers: LAY,
  hi: ["bottom"],
  hiTone: ok ? "amber" : "red",
  extra: { bars: [{ face: "botIn", s, d, tone: ok ? "teal" : "red" }] },
});
const AT = [T6.s125, T6.s200, T6.s250];
const ssHow = (s: number) => rowSs({ ...R, bar: { d: phi, s } }, `@${s}`);
const wHow = (x: (typeof AT)[number]) => crackD(x.ss, T6.c, x.s, phi);
const MID_PT = { points: [{ at: [SPAN / 2, 0] as [number, number] }] };

/** ② 間隔を変えると、強さとひび割れ幅がどう変わるか */
function Spacing() {
  const [i, setI] = useState(2);
  const x = AT[i];
  const okW = x.w <= x.wa;
  return (
    <FocusBox k={`${ID}-s-${x.s}`} caption={`底版の内側の鉄筋 D${phi}@${x.s}`} f={barsAt(x.s, okW)}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="鉄筋の間隔を選ぶ">
        {AT.map((a, k) => (
          <button
            key={a.s}
            type="button"
            aria-pressed={i === k}
            onClick={() => setI(k)}
            className={`min-h-[34px] rounded-lg border px-3 text-[14px] font-bold ${i === k ? "border-slate-800 bg-slate-800 text-white" : "border-studio-600 bg-white"}`}
          >
            D{phi}@{a.s}
          </button>
        ))}
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg border border-studio-600 bg-white px-3 py-2">
          <p className="text-[13px] font-bold text-ink-dim">強さ: 鉄筋の応力(許容 {ALLOW.ssa})</p>
          <p className="font-mono text-[20px] font-bold">
            <V how={ssHow(x.s)}>{f1(x.ss)}</V> <span className="text-[13px]">N/mm²</span>
          </p>
          <span className="mt-1 block h-2.5 rounded-full bg-slate-200">
            <span className="block h-2.5 rounded-full bg-teal-600" style={{ width: `${(x.ss / ALLOW.ssa) * 100}%` }} />
          </span>
          <p className="mt-1 text-[13px] font-bold text-teal-700">足りる</p>
        </div>
        <div className="rounded-lg border border-studio-600 bg-white px-3 py-2">
          <p className="text-[13px] font-bold text-ink-dim">ひび割れ幅(目安 {x.wa.toFixed(2)} mm)</p>
          <p className="font-mono text-[20px] font-bold">
            <V how={wHow(x)}>{x.w.toFixed(3)}</V> <span className="text-[13px]">mm</span>
          </p>
          <span className="mt-1 block h-2.5 rounded-full bg-slate-200">
            <span className={`block h-2.5 rounded-full ${okW ? "bg-teal-600" : "bg-rose-600"}`} style={{ width: `${Math.min(100, (x.w / (x.wa * 1.6)) * 100)}%` }} />
          </span>
          <p className={`mt-1 text-[13px] font-bold ${okW ? "text-teal-700" : "text-rose-700"}`}>{okW ? "目安に収まる" : "目安を超える"}</p>
        </div>
      </div>
      <p className="mt-2">
        間隔を広げると、鉄筋の量が減って 1 本の応力が上がる。それでも強さは足りる。一方、ひび割れは本数が減って間隔が広がり、1 本の幅が広くなる。箱の底は地下水の中にある。幅の広いひび割れから水が入ると、何十年かけて鉄筋がさびる。
      </p>
    </FocusBox>
  );
}

export default function SceneT6() {
  return (
    <ScenePage id={ID} initial={{ key: `${ID}-init`, caption: "配筋図の底版の鉄筋", ...barsAt(T6.s250.s, false) }} layers={{ surcharge: false, pipe: false, soil: "off" }}>
      <Sec n="1" title="場面" id="scene">
        <Situation from="受注者(設計)の「配筋図(第 2 回の提出)」と、受注者からの説明" ask={`配筋図の D${phi}@${T6.s250.s} のまま造らせるか`}>
          <P>
            計算書(第 2 回)は承認した(場面 5)。続けて配筋図を開くと、底版の内側の主鉄筋が D{phi}@{T6.s250.s}。計算書は D{phi}@{T6.s125.s}。受注者に聞くと「図面への写し違い。ただ、@{T6.s250.s}
            でも鉄筋の応力は {f1(T6.s250.ss)} N/mm² で、許容 {ALLOW.ssa} に収まる。図面は施工会社に渡してあるので、このまま行きたい」。
          </P>
        </Situation>
        <Who>造られるのは、計算書でなく図面の方。図面が計算書と違えば、計算の確かめは、造る物には届いていない。</Who>
      </Sec>

      <Sec n="2" title="何が起きうるか" id="look2">
        <P>間隔を押すと、模型の底版の鉄筋が切り替わる(内側の主鉄筋だけを色で示す)。</P>
        <Spacing />
      </Sec>

      <Sec n="3" title="見る所" id="look" fkey={O} focus={{ ...barsAt(T6.s250.s, false), ...MID_PT }} caption="計算書の鉄筋と、配筋図">
        <div className="grid gap-2 rounded-lg bg-slate-100 p-2">
          <Sheet doc="設計計算書(第 2 回の提出)" chap="6.1" title="使用鉄筋(主鉄筋)" page={String(PG.rebar)}>
            <DocTable
              head={["部材", "内側", "外側"]}
              rows={[
                ["頂版", "D19@125", "D16@125"],
                ["側壁", "D16@250", "D19@125"],
                ["底版", <b key="b">D{phi}@{T6.s125.s}</b>, "D19@125"],
              ]}
              mark={[2]}
            />
            <SheetLine>かぶり: 内側 {T6.c} mm(鉄筋の表面まで)。ひび割れ幅の照査: 記載なし。</SheetLine>
          </Sheet>
          <Sheet doc="配筋図(第 2 回の提出)" title="S-11 配筋図(断面)" page="図">
            <SheetLine bad>
              底版 内側 主鉄筋: <Loc O={O} id="bar" v={`D${phi}@${T6.s250.s}`} loc={{ ...barsAt(T6.s250.s, false), ...MID_PT }} />
            </SheetLine>
            <SheetLine>底版 外側 D19@125、配力筋 D13@250</SheetLine>
          </Sheet>
        </div>
        <Pair
          a={{ label: `@${T6.s125.s} のひび割れ幅`, v: <V how={wHow(T6.s125)}>{T6.s125.w.toFixed(3)}</V>, src: "mm(計算書の鉄筋)" }}
          b={{ label: `@${T6.s250.s} のひび割れ幅`, v: <V how={wHow(T6.s250)}>{T6.s250.w.toFixed(3)}</V>, src: `mm(配筋図の鉄筋)。目安 ${T6.s250.wa.toFixed(2)}` }}
          note="強さ(鉄筋の応力)はどちらも足りる。差が出るのは、計算書に照査の無い、ひび割れ幅の方。"
        />
      </Sec>

      <Sec n="4" title="決める" id="decide">
        <Choose
          id={ID}
          base={barsAt(T6.s250.s, false)}
          choices={[
            {
              key: "keep",
              label: `強さは足りるので、配筋図のまま @${T6.s250.s} で造らせる。`,
              verdict: "bad",
              tempt: "照査の数字は収まっている。図面を直すと、施工会社への出し直しが要る。",
              result: (
                <>
                  強さは足りるが、ひび割れ幅は <V how={wHow(T6.s250)}>{T6.s250.w.toFixed(3)}</V> mm で、目安 {T6.s250.wa.toFixed(2)} mm を超える。底版は地下水の中にあり、ひび割れから入った水で鉄筋がさびる。数十年後の補修として、費用が戻ってくる。
                </>
              ),
              focus: barsAt(T6.s250.s, false),
            },
            {
              key: "thick",
              label: `本数は @${T6.s250.s} のまま、太い D22 にして鉄筋の量を補わせる。`,
              verdict: "bad",
              tempt: "鉄筋の量(断面積)が戻れば、計算書と同じ性能になるように見える。",
              result: (
                <>
                  ひび割れ幅は、鉄筋の量だけでなく間隔で決まる。D22@{T6.s250.s} でも約 {T6.d22.w.toFixed(2)} mm で、目安を超える。太い鉄筋は、曲げて加工するのも重い。
                </>
              ),
              focus: barsAt(T6.s250.s, false, 22),
            },
            {
              key: "fix",
              label: `図面を計算書の @${T6.s125.s} に直させる。理由は「計算書と違うから」と伝える。`,
              verdict: "ok",
              tempt: "計算書と図面を合わせるのは、確かめの基本。",
              result: (
                <>
                  造る物は正しくなる。ただ、受注者の「@{T6.s250.s} でも強さは足りる」に答えていない。計算書にひび割れ幅の照査が無いままなので、次に同じ話が出た時も、また押し問答になる。
                </>
              ),
              focus: barsAt(T6.s125.s, true),
            },
            {
              key: "fixCrack",
              label: `図面を @${T6.s125.s} に直させ、計算書にひび割れ幅の照査を足させる。`,
              verdict: "best",
              result: (
                <>
                  @{T6.s125.s} のひび割れ幅は <V how={wHow(T6.s125)}>{T6.s125.w.toFixed(3)}</V> mm で目安に収まる。計算書に照査が入るので、「間隔を広げてよいか」は、次からは数字で答えられる(この底版なら、目安に収まるのは @{T6.limit} まで)。
                </>
              ),
              focus: barsAt(T6.s125.s, true),
            },
          ]}
          answer={{
            conclusion: `配筋図を計算書の D${phi}@${T6.s125.s} に直させ、計算書にひび割れ幅の照査を足させる。`,
            reason: (
              <>
                鉄筋は、強さのためだけでなく、ひび割れを細かく分けて幅を抑えるためにも入っている。強さの余裕があっても、間隔を広げればひび割れ幅が目安を超える。照査の無い性能は、OK でも NG でもなく「確かめていない」。
              </>
            ),
            where: (
              <>
                計算書の使用鉄筋の表(p.{PG.rebar})と、配筋図 S-11 の底版の内側。計算書に、ひび割れ幅の照査が無い。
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
              図面の鉄筋の間隔が、計算の倍になっていました。強さは足りますが、ひび割れの幅が広がり、地下水で鉄筋がさびやすくなります。図面を計算どおりに直させます。長く使う物なので、ひび割れの確かめも計算に足させます。
            </>
          }
          ask={
            <>
              配筋図 S-11 の底版内側主鉄筋(D{phi}@{T6.s250.s})が、設計計算書(D{phi}@{T6.s125.s})と整合していない。配筋図を修正すること。あわせて、設計計算書にひび割れ幅の照査を追加すること。
            </>
          }
        />
      </Sec>

      <More units={[["B2-5", "図面・計算書・数量の整合確認"], ["A1-3", "鉄筋コンクリート工学"], ["A1-8", "材料劣化・維持管理"]]}>
        <p>
          <b>3 つの間隔の比べ。</b>
          {AT.map((a, k) => (
            <span key={a.s}>
              {k > 0 && "、"}@{a.s}: 応力 <V how={ssHow(a.s)}>{f1(a.ss)}</V>・幅 <V how={wHow(a)}>{a.w.toFixed(3)}</V> mm
            </span>
          ))}
          。応力はどれも許容 {ALLOW.ssa} の中、幅は @{T6.s125.s} だけが目安の中。
        </p>
        <p className="mt-2">
          <b>許容応力度の照査と、ひび割れ。</b>鉄筋の許容応力を低めに決めるのは、ひび割れを抑える意味もある。それでも、間隔とかぶりは許容応力の照査に入らない。だから図面の間隔は、計算書の鉄筋の表と、1 本ずつ照らす。
        </p>
        <p className="mt-2">
          <b>ひび割れ幅の式と目安。</b>この教材の式・目安は、説明のための例(示方書の形)。適用する基準の版で、式と、環境に応じた目安が決まる。
        </p>
      </More>
    </ScenePage>
  );
}
