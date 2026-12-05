// 場面 14: 変更の計算書(第 3 回の提出)を、一人で読んで決める
import { useState } from "react";
import { SPAN } from "../units/boxcase.ts";
import { Loc, Sheet, SheetLine } from "../units/caseKit.tsx";
import { f1, f2 } from "../units/caseDerive.ts";
import { ALLOW, BOX, FS_UPLIFT, T14 } from "./calc.ts";
import { rowSs, upliftD } from "./der.ts";
import { pageNo } from "./book/registry.ts";
import type { F } from "./focus.ts";
import { Choose, ChooseMany, FocusBox, More, P, Pair, ScenePage, Sec, Situation, V, Who, Words } from "./kit.tsx";
import { CheckSheet } from "./sheet.tsx";

const ID = "T14";
const O = `${ID}-look`;
const LAY = { soil: "ghost", concrete: "solid", rebar: false, water: true, surcharge: true, pipe: false } as const;
const MID = T14.iMid;
const rWet = T14.rowsRecv[MID];
const rDry = T14.rowsOk[MID];
const wet: F = { view: "front", layers: LAY, hi: ["bottom"], hiTone: "amber", extra: { gwl: T14.gwl }, points: [{ at: [SPAN / 2, 0] }] };
const dry: F = { view: "front", layers: { ...LAY, water: false }, hi: ["bottom"], hiTone: "amber", extra: { gwl: 6 }, points: [{ at: [SPAN / 2, 0] }] };
const stop: F = { view: "front", layers: LAY, hi: ["bottom"], hiTone: "red", extra: { gwl: T14.gwl, open: "flooded", shoring: { gap: 1.0, tone: "teal", quiet: true } }, points: [{ at: [SPAN / 2, 3.2], text: `上の土 ${f2(T14.hbOld)} m(図は省略)` }] };
const ssHow = (r: typeof rWet, w: string) => rowSs(r, w);
const hbHow = (h: number) => upliftD(h, false, T14.gwl, `施工時、上の土 ${f2(h)} m、水位 GL−${f1(T14.gwl)}`);

/** ② 水位は 1 つの値でなく、季節で動く幅。答えごとに、厳しい側が違う */
function Ends() {
  const OPTS = [
    { k: "wet", label: `水位が高い時(GL−${f1(T14.gwl)})`, f: wet },
    { k: "dry", label: "水位が低い時(箱より下)", f: dry },
  ];
  const [i, setI] = useState(0);
  const o = OPTS[i];
  const isWet = o.k === "wet";
  return (
    <FocusBox k={`${ID}-e-${o.k}`} caption={o.label} f={o.f}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="水位を選ぶ">
        {OPTS.map((x, k) => (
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
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <div className={`rounded-lg border px-3 py-2 ${isWet ? "border-studio-600 bg-white" : "border-amber-400 bg-amber-50"}`}>
          <p className="text-[13px] font-bold text-ink-dim">底版の中央の鉄筋の応力(許容 {ALLOW.ssa})</p>
          <p className="font-mono text-[20px] font-bold">
            <V how={ssHow(isWet ? rWet : rDry, isWet ? `水位 GL−${f1(T14.gwl)}` : "水位が箱より下")}>{f1(isWet ? rWet.ss : rDry.ss)}</V> <span className="text-[13px]">N/mm²</span>
          </p>
          <p className="text-[13px] text-ink-dim">{isWet ? "低い時より小さい" : "こちらが大きい(厳しい側)"}</p>
        </div>
        <div className={`rounded-lg border px-3 py-2 ${isWet ? "border-amber-400 bg-amber-50" : "border-studio-600 bg-white"}`}>
          <p className="text-[13px] font-bold text-ink-dim">排水を止めるのに要る埋め戻し</p>
          <p className="font-mono text-[20px] font-bold">
            {isWet ? (
              <>
                <V how={hbHow(T14.hbNew)}>{f2(T14.hbNew)}</V> <span className="text-[13px]">m</span>
              </>
            ) : (
              <span className="text-[16px]">要らない(浮力が無い)</span>
            )}
          </p>
          <p className="text-[13px] text-ink-dim">{isWet ? "こちらが厳しい側" : "水が無ければ浮かない"}</p>
        </div>
      </div>
      <p className="mt-2">
        {isWet ? (
          <>水位が高いと、浮力が大きい。浮き上がりは、高い水位で決まる。底版を横から締める水圧も増え、底版の中央は曲がりにくくなる。</>
        ) : (
          <>水が無いと、上の土は水に浮かされず重く、横から押す水圧は無い。底版は、壁の間で大きく曲がる。底版の中央の強さは、低い水位で決まる。</>
        )}
      </p>
    </FocusBox>
  );
}

/** 第 3 回の計算書は、まだ棚に無い(後で足す)。それまでは、章立てが同じ第 2 回のページの番号で指す */
const PG = { topLoad: pageNo({ doc: "calc2", page: "2.1" }), summary: pageNo({ doc: "calc2", page: "5.5" }) };

export default function SceneT14() {
  return (
    <ScenePage id={ID} initial={{ key: `${ID}-init`, caption: `変更の計算書の前提(水位 GL−${f1(T14.gwl)})`, ...wet }} layers={{ pipe: false }}>
      <Sec n="1" title="場面" id="scene">
        <Situation from="受注者(設計)の「設計計算書(第 3 回の提出、変更)」" ask="変更の計算書を承認するか">
          <P>
            場面 13 で見つかった水位 GL−{f1(T14.gwl)} m に合わせた、変更の計算書が届いた。添え書きは「水位を変えて計算し直した。照査はすべて OK、浮き上がりも OK。工事を止めないよう、早めに承認をお願いしたい」。これまでの場面で使った見方で、一人で読む。
          </P>
        </Situation>
        <Who>変更の計算書は、変わった所だけでなく、変えた理由で「消えた物」がないかを見る。何かを足した時より、何かを消した時の方が、見落としやすい。</Who>
      </Sec>

      <Sec n="2" title="何が起きうるか" id="look2">
        <P>水位は、1 年の中で動く。高い時と低い時で、厳しくなる答えが違う。</P>
        <Ends />
      </Sec>

      <Sec n="3" title="見る所" id="look" fkey={O} focus={wet} caption="変更の計算書(第 3 回)">
        <div className="grid min-w-0 gap-2 rounded-lg bg-slate-100 p-2">
          <Sheet doc="設計計算書(第 3 回の提出、変更)" chap="0" title="変更の概要" page="i">
            <SheetLine>① 設計条件の地下水位を GL−{f1(BOX.gwl)} → GL−{f1(T14.gwl)} m に変更(施工時の確認による)。</SheetLine>
            <SheetLine>② 側壁の水圧・頂版の荷重を、変更した水位で計算し直した。</SheetLine>
            <SheetLine mark>
              ③ <Loc O={O} id="case" v="荷重のケースを 1 つにした" loc={dry} />(水位が上がったので、地下水が箱より下のケースは不要とした)。
            </SheetLine>
          </Sheet>
          <Sheet doc="設計計算書(第 3 回)" chap="2.1" title="頂版の荷重" page={String(PG.topLoad)}>
            <SheetLine>
              上の土: 水位より上 {f1(T14.soilTop.h1)} m × {BOX.gSoil} + 水位より下 {f1(T14.soilTop.h2)} m × ({BOX.gSat} − {BOX.gW}) + 車 {BOX.live} → {f2(T14.L.top)} kN/m²
            </SheetLine>
          </Sheet>
          <Sheet doc="設計計算書(第 3 回)" chap="5" title="照査の総括表(ケース 1 のみ)" page={String(PG.summary)}>
            <CheckSheet rows={T14.rowsRecv} O={O} base={wet} label={`第 3 回、水位 GL−${f1(T14.gwl)}`} mark={[MID]} note="色を付けた行 = 底版の中央。幅の狭い画面では、表を横に送れる。" />
            <SheetLine>判定: すべての照査位置で許容応力度以下。第 2 回より余裕が増えた行がある。</SheetLine>
          </Sheet>
          <Sheet doc="設計計算書(第 3 回)" chap="7" title="浮き上がりの照査" page="58">
            <SheetLine>
              7.1 完成時: 安全率 <V how={upliftD(true, false, T14.gwl, `完成時、水位 GL−${f1(T14.gwl)}`)}>{f2(T14.done.Fs)}</V> ≧ {FS_UPLIFT} → OK
            </SheetLine>
            <SheetLine mark>
              7.2 施工時: <Loc O={O} id="stop" v={`排水の停止は従前のとおり、頂版の上を ${f2(T14.hbOld)} m 埋め戻した後`} loc={stop} />
            </SheetLine>
          </Sheet>
        </div>
        <Pair
          a={{ label: `7.2 の ${f2(T14.hbOld)} m で止めた時の安全率`, v: <V how={hbHow(T14.hbOld)}>{f2(T14.atOld.Fs)}</V>, src: `水位 GL−${f1(T14.gwl)}。要る ${FS_UPLIFT}` }}
          b={{ label: "底版の中央の鉄筋の応力", v: <V how={ssHow(rWet, `第 3 回、水位 GL−${f1(T14.gwl)}`)}>{f1(rWet.ss)}</V>, src: <>N/mm²。水位が箱より下なら <V how={ssHow(rDry, "水位が箱より下")}>{f1(rDry.ss)}</V></> }}
          note="1 つは、変えるべき所が変わっていない。もう 1 つは、消してはいけない物が消えている。"
        />
      </Sec>

      <Sec n="4" title="決める" id="decide">
        <P>
          <b>まず、指摘する所を選ぶ。</b>
        </P>
        <ChooseMany
          id={`${ID}-pick`}
          need={2}
          base={wet}
          lead="この計算書で、受注者に直させる所を 2 つ選ぶ。"
          words={["指摘する。", "指摘しなくてよい。"]}
          items={[
            {
              key: "water",
              label: "側壁の水圧が、第 2 回より大きくなった",
              good: false,
              why: "水位を上げたので、水圧が増えるのは正しい。変えるべき所が変わっている。",
            },
            {
              key: "case",
              label: "荷重のケースが 1 つになった(地下水が箱より下のケースが消えた)",
              good: true,
              why: <>水位は季節で動く。高い水位が見つかっても、低い時が無くなったわけではない。底版の中央は、低い時の方が厳しい(<V how={ssHow(rDry, "水位が箱より下")}>{f1(rDry.ss)}</V> と <V how={ssHow(rWet, `水位 GL−${f1(T14.gwl)}`)}>{f1(rWet.ss)}</V>)。いまは OK のままでも、照査の表は、片方の世界の余裕を見せている。</>,
            },
            {
              key: "top",
              label: "頂版の荷重が、第 2 回より小さくなった",
              good: false,
              why: "水位より下の土は、水に浮かされて軽い。水位を上げれば、頂版の上の土は軽くなる。正しい。",
            },
            {
              key: "stop",
              label: `施工時の排水の停止が、${f2(T14.hbOld)} m のまま`,
              good: true,
              why: <>水位が上がれば浮力が増え、要る埋め戻しも増える(<V how={hbHow(T14.hbNew)}>{f2(T14.hbNew)}</V> m)。{f2(T14.hbOld)} m では安全率 <V how={hbHow(T14.hbOld)}>{f2(T14.atOld.Fs)}</V>。造っている途中の箱が、余裕の無いまま水に入る。</>,
            },
            {
              key: "margin",
              label: "照査の余裕が、第 2 回より増えた行がある",
              good: false,
              why: "これは「消えたケース」の結果で、手がかりとしては良い目の付け所。直させるのは、原因(ケースの削除)の方。",
            },
            {
              key: "fs",
              label: `完成時の浮き上がりの安全率が ${f2(T14.done.Fs)} に下がった`,
              good: false,
              why: `水位が上がれば下がるのは正しく、要る ${FS_UPLIFT} を上回っている。`,
            },
            {
              key: "input",
              label: "電算の入力データ(付録)の、全部の節点の荷重を確かめさせる",
              good: false,
              why: "変わったのは水位だけ。入力の誤りは、荷重の合計と曲げの形で見つける方が早い(場面 2〜4)。",
            },
            {
              key: "bars",
              label: "配筋図が、第 2 回から変わっていない",
              good: false,
              why: "鉄筋を変える必要のある照査は無い。変わっていないのが正しい。",
            },
          ]}
        />
        <div className="mt-5">
          <P>
            <b>次に、承認をどうするか決める。</b>
          </P>
          <Choose
            id={ID}
            base={stop}
            choices={[
              {
                key: "ok",
                label: "照査も浮き上がりも OK と書いてある。工事を止めないよう、承認する。",
                verdict: "bad",
                tempt: "変わったのは水位だけで、結論はすべて OK。",
                result: (
                  <>
                    7.2 の {f2(T14.hbOld)} m で排水を止めると、安全率 <V how={hbHow(T14.hbOld)}>{f2(T14.atOld.Fs)}</V>。承認した計算書のとおりに施工すると、余裕の無いまま箱が水に入る。
                  </>
                ),
                focus: stop,
              },
              {
                key: "all",
                label: "前提が変わった計算書は信用できない。全部をやり直させ、直るまで工事を止める。",
                verdict: "bad",
                tempt: "誤りが 2 つあるなら、ほかにもあるかもしれない。",
                result: <>直す所は 2 か所で、どちらも箱の部材を変えない。工事を止めた日数の分、費用と工期が延びる。不安は、全部をやり直す理由ではなく、どこを見るかを決める理由。</>,
                focus: wet,
              },
              {
                key: "stopOnly",
                label: `7.2 の排水の条件だけを ${f2(T14.hbNew)} m に直させて、承認する。ケースの削除は、結論が変わらないので見送る。`,
                verdict: "ok",
                tempt: "安全に関わる所だけを直せば、工事は止まらない。",
                result: (
                  <>
                    工事は安全に進む。ただ、承認した照査の表は、水がある時だけの世界の余裕を見せている(底版の中央 <V how={ssHow(rWet, `水位 GL−${f1(T14.gwl)}`)}>{f1(rWet.ss)}</V>、実際は <V how={ssHow(rDry, "水位が箱より下")}>{f1(rDry.ss)}</V>)。次に配筋の変更の相談が来た時、この表の余裕が根拠に使われる。
                  </>
                ),
                focus: stop,
              },
              {
                key: "two",
                label: "2 か所を指摘し、直した版で承認する。工事は止めない(排水は直した条件で続ける)。",
                verdict: "best",
                result: (
                  <>
                    排水は頂版の上を <V how={hbHow(T14.hbNew)}>{f2(T14.hbNew)}</V> m 埋めるまで続く。照査の表は、水が高い時と低い時の両方の世界で残る。直す量は小さく、工事も止まらない。
                  </>
                ),
                focus: wet,
              },
            ]}
            answer={{
              conclusion: "2 か所(消えた荷重のケース、施工時の排水の条件)を指摘し、直した版で承認する。工事は止めない。",
              reason: (
                <>
                  水位は、1 つの値でなく季節で動く幅。浮き上がりは高い水位で、底版の強さは低い水位で決まる。変更で「高い水位」に合わせたのは正しいが、低い水位の世界を消したのは誤り。もう 1 つ、水位に敏感な施工時の排水の条件が、変わっていない。どちらも、何を確かめた計算書かを、正しく残すための指摘。
                </>
              ),
              where: <>変更の概要 ③(ケースの削除とその理由)と、7.2 の施工時の排水の停止。照査の表で「第 2 回より余裕が増えた行」が手がかり。</>,
            }}
          />
        </div>
      </Sec>

      <Sec n="5" title="言葉にする" id="words">
        <Words
          id={ID}
          say={
            <>
              変更の計算書は、ほぼ正しく直っていますが、2 か所を直させます。地下水が低い時期の計算が消えていたので戻させます。工事の途中で水のくみ上げを止める時期が古い水位のままだったので、直させます。どちらも箱の形や鉄筋は変わらず、工事は止めずに進められます。
            </>
          }
          ask={
            <>
              ① 変更の概要 ③ で削除した荷重ケース(地下水位が構造物より下)は、地下水位の季節変動を考慮すると削除できない。従前の 2 ケースで照査すること。② 7.2 の排水停止の条件は、変更後の地下水位 GL−{f1(T14.gwl)} m で照査し、頂版上の埋戻し厚さ {f2(T14.hbNew)} m 以上に改めること。
            </>
          }
        />
      </Sec>

      <More units={[["B2-1", "設計条件・荷重・材料定数の照査"], ["B2-4", "照査式・判定基準・照査漏れの確認"]]}>
        <p>
          <b>使った見方。</b>想定した世界(水位は幅)、出どころ(頂版の荷重が軽くなった理由)、桁と向き(水圧が増え、上の土が軽くなる向き)、余裕(余裕が増えた行を疑う)、施工中(排水の条件)。場面 1〜13 で 1 つずつ練習した見方を、1 冊の中で組み合わせた。
        </p>
        <p className="mt-2">
          <b>変更の計算書の読み方。</b>変更の概要の 1 行ずつに、「それで何が変わるか」「何が消えたか」を問う。変更で余裕が増えた所は、まず理由を聞く。
        </p>
      </More>
    </ScenePage>
  );
}
