// 場面 13: 水位が想定より高かった。設計をやり直させるか(想定した世界・余裕)
import { useState } from "react";
import { BOX, SPAN } from "../units/boxcase.ts";
import { Loc, Sheet, SheetLine } from "../units/caseKit.tsx";
import { f1, f2 } from "../units/caseDerive.ts";
import { T12, T13 } from "./calc.ts";
import { rowTau, upliftD } from "./der.ts";
import type { F } from "./focus.ts";
import { pageNo } from "./book/registry.ts";
import { Choose, FocusBox, More, P, Pair, ScenePage, Sec, Situation, V, Who, Words } from "./kit.tsx";

const ID = "T13";
const O = `${ID}-look`;
const LAY = { soil: "ghost", concrete: "solid", rebar: false, water: true, surcharge: false, pipe: false } as const;
type At = typeof T13.plan;
const water = (gwl: number, tone: "ok" | "bad" = "ok"): F => ({
  view: "front",
  layers: LAY,
  hi: ["bottom"],
  hiTone: tone === "ok" ? "amber" : "red",
  extra: { gwl },
});
const AT: { k: string; label: string; a: At }[] = [
  { k: "plan", label: `GL−${f1(T13.plan.gwl)}(設計)`, a: T13.plan },
  { k: "found", label: `GL−${f1(T13.found.gwl)}(見つかった)`, a: T13.found },
  { k: "top", label: "GL 0(地表まで)", a: T13.top },
];
const gl = (a: At) => (a.gwl === 0 ? "GL 0" : `GL−${f1(a.gwl)}`);
const tauRow = (a: At) => a.rows[a.tau.i];
const tauHow = (a: At) => rowTau(tauRow(a), `水位 ${gl(a)}`);
const doneHow = (a: At) => upliftD(true, false, a.gwl, `完成時、水位 ${gl(a)}`);
const hbHow = (a: At) => upliftD(a.hb, false, a.gwl, `施工時、上の土 ${f2(a.hb)} m、水位 ${gl(a)}`);
const oldHow = upliftD(T12.hb, false, T13.found.gwl, `施工時、上の土 ${f2(T12.hb)} m、水位 ${gl(T13.found)}`);

/** 1 つの物差し(値と、要る値・許容) */
function Gauge({ name, v, how, limit, max, good, note }: { name: string; v: number; how: ReturnType<typeof upliftD>; limit: number; max: number; good: boolean; note: string }) {
  return (
    <div className="rounded-lg border border-studio-600 bg-white px-3 py-2">
      <p className="text-[13px] font-bold text-ink-dim">{name}</p>
      <p className="font-mono text-[20px] font-bold">
        <V how={how}>{f2(v)}</V> <span className="text-[12.5px] font-normal text-ink-dim">{note}</span>
      </p>
      <span className="relative mt-1 block h-2.5 rounded-full bg-slate-200">
        <span className={`block h-2.5 rounded-full ${good ? "bg-teal-600" : "bg-rose-600"}`} style={{ width: `${Math.min(100, (v / max) * 100)}%` }} />
        <span className="absolute top-[-3px] h-4 w-0.5 bg-rose-600" style={{ left: `${(limit / max) * 100}%` }} />
      </span>
    </div>
  );
}

function Levels() {
  const [i, setI] = useState(1);
  const { a, label } = AT[i];
  const tau = a.tau.ratio;
  return (
    <FocusBox k={`${ID}-w-${a.gwl}`} caption={`地下水位 ${label}`} f={water(a.gwl)}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="地下水位を選ぶ">
        {AT.map((x, k) => (
          <button
            key={x.k}
            type="button"
            aria-pressed={i === k}
            onClick={() => setI(k)}
            className={`min-h-[34px] rounded-lg border px-3 text-[14px] font-bold ${i === k ? "border-slate-800 bg-slate-800 text-white" : "border-studio-600 bg-white"}`}
          >
            {x.label}
          </button>
        ))}
      </div>
      <div className="mt-2 grid gap-2">
        <Gauge name="① 完成した箱の強さ(余裕のいちばん小さい所、せん断の応力 ÷ 許容)" v={tau} how={tauHow(a)} limit={1} max={1.3} good={tau <= 1} note={`${tauRow(a).name}の${tauRow(a).pos}。1 以下で OK`} />
        <Gauge name="② 完成した箱の浮き上がり(安全率)" v={a.done.Fs} how={doneHow(a)} limit={T12.need} max={2.2} good={a.done.Fs >= T12.need} note={`要る ${T12.need}`} />
        <Gauge name={`③ 造っている途中: 計画の ${f2(T12.hb)} m 埋めて排水を止めた時の安全率`} v={atStop(a)} how={upliftD(T12.hb, false, a.gwl, `施工時、上の土 ${f2(T12.hb)} m、水位 ${gl(a)}`)} limit={T12.need} max={2.2} good={atStop(a) >= T12.need} note={`要る ${T12.need}`} />
      </div>
      <p className="mt-2">
        {a.gwl === BOX.gwl ? (
          <>設計の前提。3 つとも足りる。</>
        ) : (
          <>
            水位が上がると、① はほとんど変わらない(水圧は増えるが、水の中の土は軽くなる)。② は下がるが足りる。変わるのは ③: 要る埋め戻しが <V how={hbHow(a)}>{f2(a.hb)}</V> m に増え、計画の {f2(T12.hb)} m では足りない。
          </>
        )}
      </p>
    </FocusBox>
  );
}
function atStop(a: At) {
  return a.gwl === T13.plan.gwl ? T12.atHb.Fs : a.gwl === T13.found.gwl ? T13.oldStop.Fs : T13.topStop.Fs;
}

export default function SceneT13() {
  return (
    <ScenePage id={ID} initial={{ key: `${ID}-init`, caption: `見つかった地下水位 GL−${f1(T13.found.gwl)}`, ...water(T13.found.gwl, "bad") }} layers={{ surcharge: false, pipe: false }}>
      <Sec n="1" title="場面" id="scene">
        <Situation from="受注者(施工)からの報告" ask={`水位が ${f1(T13.plan.gwl - T13.found.gwl)} m 高かった。設計をやり直させるか`}>
          <P>
            掘削を始めると、地下水位は GL−{f1(T13.found.gwl)} m だった。設計の前提は GL−{f1(T13.plan.gwl)} m(場面 1 で決めた値)。受注者は「水位が {f1(T13.plan.gwl - T13.found.gwl)} m 高い。設計をやり直すなら、工事を止めて待つ」と言う。
          </P>
        </Situation>
        <Who>前提が変わった時に要るのは、全部をやり直すことではなく、どの答えがその前提に敏感かを見分けること。</Who>
      </Sec>

      <Sec n="2" title="何が起きうるか" id="look2">
        <P>水位を変える。完成した箱の強さ・浮き上がりと、造っている途中の浮き上がりの、3 つの物差しが動く。赤い縦線が、要る値・許容。</P>
        <Levels />
      </Sec>

      <Sec n="3" title="見る所" id="look" fkey={O} focus={water(T13.found.gwl, "bad")} caption="前提の水位と、それに敏感な所">
        <div className="grid gap-2 rounded-lg bg-slate-100 p-2">
          <Sheet doc="設計計算書(第 2 回の提出)" chap="1.3" title="設計条件" page={pageNo({ doc: "calc2", page: "1.3" })}>
            <SheetLine mark>
              地下水位: <Loc O={O} id="gwl" v={`GL−${f1(T13.plan.gwl)} m(柱状図 No.1)`} loc={water(T13.plan.gwl)} />
            </SheetLine>
          </Sheet>
          <Sheet doc="施工計画書(排水、場面 12 で直した版)" chap="6.2" title="排水の停止" page="6-3">
            <SheetLine mark bad>
              停止の条件: <Loc O={O} id="stop" v={`頂版の上を ${f2(T12.hb)} m 以上埋め戻した後`} loc={{ ...water(T13.found.gwl, "bad"), extra: { gwl: T13.found.gwl, open: "flooded" }, points: [{ at: [SPAN / 2, 3.2], text: `上の土 ${f2(T12.hb)} m(図は省略)` }] }} />
              (水位 GL−{f1(T13.plan.gwl)} m の前提)
            </SheetLine>
          </Sheet>
        </div>
        <Pair
          a={{ label: `計画の ${f2(T12.hb)} m で止めた時(見つかった水位)`, v: <V how={oldHow}>{f2(T13.oldStop.Fs)}</V>, src: `安全率。要る ${T12.need}` }}
          b={{ label: "完成した箱の強さ(見つかった水位)", v: <V how={tauHow(T13.found)}>{f2(T13.found.tau.ratio)}</V>, src: `せん断 ÷ 許容(設計の水位で ${f2(T13.plan.tau.ratio)})` }}
          note="同じ 0.5 m の違いが、完成した箱にはほとんど効かず、造っている途中の浮き上がりには効く。"
        />
      </Sec>

      <Sec n="4" title="決める" id="decide">
        <Choose
          id={ID}
          base={water(T13.found.gwl)}
          choices={[
            {
              key: "redo",
              label: "前提が変わったので、設計計算書を全部やり直させる。工事は待つ。",
              verdict: "ok",
              tempt: "前提が違えば、計算の答えは信用できない。全部やり直せば確実。",
              result: (
                <>
                  完成した箱は、やり直しても答えがほとんど変わらない(<V how={tauHow(T13.plan)}>{f2(T13.plan.tau.ratio)}</V> → <V how={tauHow(T13.found)}>{f2(T13.found.tau.ratio)}</V>)。工事を止めた日数の分、費用がかかる。しかも、変わる所(排水を止める条件)は施工計画書の側にあり、計算書をやり直すだけでは直らない。
                </>
              ),
              focus: water(T13.found.gwl),
            },
            {
              key: "keep",
              label: "照査の余裕は大きいので、そのまま進めさせる。",
              verdict: "bad",
              tempt: "完成した箱の強さには、まだ 2 割以上の余裕がある。",
              result: (
                <>
                  完成した箱はそれで正しい。ただ、計画の {f2(T12.hb)} m で排水を止めると、安全率は <V how={oldHow}>{f2(T13.oldStop.Fs)}</V> で、要る {T12.need} に届かない。造っている途中の箱が、浮き上がりの余裕の無いまま水に入る。
                </>
              ),
              focus: { ...water(T13.found.gwl, "bad"), extra: { gwl: T13.found.gwl, open: "flooded" } },
            },
            {
              key: "bars",
              label: "水位が上がった分の安全を見て、底版の鉄筋を 1 割増やさせる。",
              verdict: "bad",
              tempt: "水圧が増えるなら、強くしておけば安心。",
              result: (
                <>
                  強さは足りており、増やす理由が無い(水位が上がっても <V how={tauHow(T13.found)}>{f2(T13.found.tau.ratio)}</V>)。浮き上がりは鉄筋では直らない。足りないのは、造っている途中の重さ。
                </>
              ),
              focus: water(T13.found.gwl),
            },
            {
              key: "check",
              label: `水位を変えた時に敏感な所だけ確かめさせ、排水を止める厚さを ${f2(T13.found.hb)} m に直させる。`,
              verdict: "best",
              result: (
                <>
                  完成した箱の強さは <V how={tauHow(T13.found)}>{f2(T13.found.tau.ratio)}</V>、浮き上がりは <V how={doneHow(T13.found)}>{f2(T13.found.done.Fs)}</V> で足りる。地表まで水が来ても(<V how={doneHow(T13.top)}>{f2(T13.top.done.Fs)}</V>)足りる。排水は、頂版の上を <V how={hbHow(T13.found)}>{f2(T13.found.hb)}</V> m 埋めるまで続ける。工事は止めずに済む。
                </>
              ),
              focus: water(T13.found.gwl),
            },
          ]}
          answer={{
            conclusion: `設計の全部はやり直させない。水位に敏感な所を確かめさせ、排水を止める条件を「${f2(T13.found.hb)} m 以上埋め戻した後」に直させる。`,
            reason: (
              <>
                前提が変わった時は、答えごとに、その前提への敏感さが違う。完成した箱の強さは、水圧が増えても水の中の土が軽くなるので、ほとんど変わらない。造っている途中の浮き上がりは、浮力が直接増えるので敏感。前提を 1 つの値でなく幅(地表まで)で見ておけば、次に水位が変わっても慌てない。
              </>
            ),
            where: <>設計計算書の設計条件(地下水位)と、施工計画書 6.2 の排水の停止の条件(水位の前提が書かれている)。</>,
          }}
        />
      </Sec>

      <Sec n="5" title="言葉にする" id="words">
        <Words
          id={ID}
          say={
            <>
              地下水が想定より 50 cm 高い所にありました。完成した箱の強さは、ほとんど影響を受けず、設計のやり直しは要りません。ただ、工事の途中で水のくみ上げを止める時期は、土を {Math.round(T13.found.hb * 100)} cm まで戻してからに改めさせます。工事は止めません。
            </>
          }
          ask={
            <>
              地下水位 GL−{f1(T13.found.gwl)} m の確認を受け、完成時の断面照査・浮上り照査への影響を確認し、報告すること。施工計画書 6.2 の排水停止の条件は、確認された水位で照査し、頂版上の埋戻し厚さ {f2(T13.found.hb)} m 以上に改めること。あわせて、施工中の地下水位を観測すること。
            </>
          }
        />
      </Sec>

      <More units={[["B2-1", "設計条件・荷重・材料定数の照査"], ["A1-7", "水理学"], ["A1-5", "土質力学・基礎工学"]]}>
        <p>
          <b>地表まで水が来たら。</b>完成した箱の強さ <V how={tauHow(T13.top)}>{f2(T13.top.tau.ratio)}</V>、浮き上がり <V how={doneHow(T13.top)}>{f2(T13.top.done.Fs)}</V>。排水を止めるのに要る埋め戻しは <V how={hbHow(T13.top)}>{f2(T13.top.hb)}</V> m。前提を幅で持っておくと、「どこまでなら設計の答えが変わらないか」が先に分かる。
        </p>
        <p className="mt-2">
          <b>水位の 2 つのケース。</b>計算書は、地下水がある時(ケース 1)と、箱より下の時(ケース 2)の 2 つで照査している。鉄筋の応力は、ケース 2 で決まる所が多く、水位が上がっても変わらない。水が「無い」ことが厳しい所もある。
        </p>
      </More>
    </ScenePage>
  );
}
