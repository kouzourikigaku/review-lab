// 場面 2: 厚い計算書の、どこを先に開くか(背骨・桁と向き・余裕)
import { useState } from "react";
import { f1, f2 } from "../units/caseDerive.ts";
import { BOX, RECV1, T1, T3 } from "./calc.ts";
import { sideP, topLoad } from "./der.ts";
import { tocOf } from "./book/calcBook.tsx";
import { LOOK, bookById, pageNo } from "./book/registry.ts";
import { DocRef, Look } from "./book/Viewer.tsx";
import { GHOST, SPINE_FOCUS } from "./focus.ts";
import type { F } from "./focus.ts";
import { ChooseMany, FocusBox, More, P, Pair, ScenePage, Sec, Situation, SpineMap, V, Who, Words } from "./kit.tsx";
import { SPINE_MAIN } from "./scenes.ts";
import type { SpineId } from "./scenes.ts";

const ID = "T2";
const zBot = T1.wet.zBot;
/** 第 1 回の計算書の目次(章ごとのページ数は、書類から数える) */
const TOC = tocOf(bookById.calc1);
const PAGES_BODY = TOC.filter((r) => !r.machine).reduce((a, r) => a + r.n, 0);
const PAGES_MACHINE = TOC.filter((r) => r.machine).reduce((a, r) => a + r.n, 0);
const PAGES_ALL = PAGES_BODY + PAGES_MACHINE;
const MACHINE_PCT = Math.round((PAGES_MACHINE / PAGES_ALL) * 10);
const BODY_LAST = TOC.filter((r) => !r.machine).length;
const appA = TOC.find((r) => r.no === "付録 A")!;
const PG = { cond: pageNo(LOOK.t2Cond), loadSum: pageNo(LOOK.t2Load), moment: pageNo(LOOK.t2Moment), summary: pageNo(LOOK.t2Summary) };

/** 誤りが入る段の例。入った段から下へ、何が変わるか */
type Ex = { k: string; at: SpineId; name: string; spread: SpineId[]; body: React.ReactNode; find: string; f: F };
const EXAMPLES: Ex[] = [
  {
    k: "water",
    at: "cond",
    name: "地下水位を取り違えた",
    spread: ["load", "force", "check", "detail"],
    body: (
      <>
        水位が違うと、側壁を横から押す力が変わる(下の端で、水が有れば <V how={sideP(zBot)}>{f2(T1.pBotWet)}</V>、無ければ{" "}
        <V how={sideP(zBot, true)}>{f2(T1.pBotDry)}</V> kN/m²)。荷重が変われば、曲げも、照査も、鉄筋も変わる。
      </>
    ),
    find: "設計条件の表を、柱状図と 1 行ずつ照らす(1 行で見つかる)",
    f: { view: "oblique", layers: { ...GHOST, surcharge: true }, loads: { earth: "on", uplift: true } },
  },
  {
    k: "live",
    at: "load",
    name: "車の重さ(活荷重)を入れ忘れた",
    spread: ["force", "check", "detail"],
    body: (
      <>
        頂版の荷重が <V how={topLoad({})}>{f2(T3.okTop)}</V> でなく <V how={topLoad({ live: true })}>{f2(T3.recvTop)}</V> kN/m²
        になる。骨組は正しく解かれても、小さい荷重を正しく解いた答えになる。
      </>
    ),
    find: "荷重の合計を、自分で数えた桁(土 + 車 + 自重)と比べる",
    f: { view: "front", layers: { ...GHOST, surcharge: true }, loads: { topLoad: "recvMissing" }, extra: { recv: { live: true } } },
  },
  {
    k: "dir",
    at: "model",
    name: "右の壁に、横の力を逆向きに入れた",
    spread: ["force", "check", "detail"],
    body: <>左右対称の箱なのに、曲げの図が左右で違う形になる。数字の表だけを読むと気づきにくいが、図の形を見れば一目で分かる。</>,
    find: "曲げの図が左右対称かを見る(形の崩れとして出る)",
    f: { view: "front", layers: { ...GHOST, concrete: "ghost", water: false }, loads: { moment: "both" }, extra: { recv: RECV1 } },
  },
  {
    k: "allow",
    at: "check",
    name: "許容値を、別の材料の値で比べた",
    spread: ["detail"],
    body: <>荷重も曲げも正しい。照査の表の「許容値」の列だけが違う。影響はその表と、そこから決めた鉄筋まで。</>,
    find: "照査の表の許容値の列を、設計条件の材料と照らす",
    f: SPINE_FOCUS.check,
  },
  {
    k: "bar",
    at: "detail",
    name: "配筋図に、鉄筋の間隔を写し違えた",
    spread: [],
    body: <>計算は全部正しい。図面だけが違う。ただ、造られるのは図面の方(場面 6)。</>,
    find: "計算書の鉄筋の欄と、配筋図を照らす",
    f: SPINE_FOCUS.detail,
  },
];

/** ② 誤りが入る段を選ぶと、それより下の、変わる段が光る */
function Spread() {
  const [k, setK] = useState(EXAMPLES[0].k);
  const ex = EXAMPLES.find((e) => e.k === k)!;
  const at = SPINE_MAIN.find((s) => s.id === ex.at)!;
  return (
    <FocusBox k={`${ID}-spread-${k}`} caption={`誤りの例: ${ex.name}`} f={ex.f}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="誤りの例を選ぶ">
        {EXAMPLES.map((e) => (
          <button
            key={e.k}
            type="button"
            aria-pressed={k === e.k}
            onClick={() => setK(e.k)}
            className={`min-h-[34px] rounded-lg border px-2.5 text-left text-[13.5px] font-bold ${k === e.k ? "border-rose-700 bg-rose-700 text-white" : "border-studio-600 bg-white"}`}
          >
            {e.name}
          </button>
        ))}
      </div>
      <div className="mt-2 rounded-lg border border-studio-600 bg-white p-2.5">
        <SpineMap at={ex.spread} pick={ex.at} />
        <p className="mt-1.5 text-[12.5px] text-ink-dim">紫 = 誤りが入った段。黒 = それで答えが変わる段。白 = 変わらない段。</p>
      </div>
      <p className="mt-2">
        <b>
          入った段: {at.no} {at.name}。
        </b>
        {ex.body}
      </p>
      <p className="mt-1">
        <b>見つけ方:</b> {ex.find}。
      </p>
    </FocusBox>
  );
}

export default function SceneT2() {
  return (
    <ScenePage id={ID} initial={{ key: `${ID}-init`, caption: "案件の箱", ...SPINE_FOCUS.cond }} layers={{ surcharge: true, pipe: false }}>
      <Sec n="1" title="場面" id="scene">
        <Situation from={`受注者(設計)の「設計計算書(第 1 回の提出)」${PAGES_ALL} ページ`} ask="最初の 1 時間で、どの 4 か所を開くか">
          <P>
            場面 1 で決めた設計条件で、計算書が届いた。明後日に受注者との打合せがある。それまでに 1 時間だけ取って、大きな誤りが無いかを見て、打合せで聞くことを決めておきたい。全部を読む時間は無い。
          </P>
        </Situation>
        <Who>細かい確認は、打合せの後に時間を取って行う。ここで決めるのは、限られた時間で、どこを先に開くか。</Who>
      </Sec>

      <Sec n="2" title="何が起きうるか" id="look2">
        <P>
          計算書の誤りは、どこかの段に入り、そこから下の段へ伝わる。誤りの例を押すと、どの段の答えが変わるか、模型と図面に何が出るかが分かる。
        </P>
        <Spread />
        <P>
          上の段に入った誤りほど、伝わる先が多い。一方、どの誤りも、入った段か、<b>形が崩れて見える段</b>(断面力の図)のどちらかで見つけやすい。
        </P>
      </Sec>

      <Sec n="3" title="見る所" id="look" focus={SPINE_FOCUS.load} caption="計算書の目次">
        <Look t={LOOK.t2Toc} what={<>章ごとのページの範囲と枚数。本文(1〜{BODY_LAST} 章)と、付録(電算の入力・出力のデータ)の境目を見る。</>} />
        <Pair
          a={{ label: `本文(1〜${BODY_LAST} 章)`, v: `${PAGES_BODY} ページ`, src: "目次から" }}
          b={{ label: "付録 A・B(電算の入力・出力のデータ)", v: `${PAGES_MACHINE} ページ`, src: "目次から" }}
          note={`ページの約 ${MACHINE_PCT} 割は、計算機が書いた数字の列。本文の ${PAGES_BODY} ページも、判断を変える所は、その中の数ページにある。`}
        />
      </Sec>

      <Sec n="4" title="決める" id="decide">
        <ChooseMany
          id={ID}
          need={4}
          base={SPINE_FOCUS.force}
          lead="最初の 1 時間で開く所を、4 つ選ぶ。"
          items={[
            {
              key: "intro",
              label: "「はじめに」と業務の概要",
              good: false,
              why: "判断を変えることは書いていない。後で目を通せば足りる。",
            },
            {
              key: "cond",
              label: `1 章の設計条件の表(p.${PG.cond})`,
              good: true,
              why: "前提が違えば、下の全部が違う。調査資料と、場面 1 で決めた条件と、1 行ずつ照らす。",
            },
            {
              key: "input",
              label: "付録 A の電算の入力データ(節点の座標・部材の番号の一覧)",
              good: false,
              why: `${appA.n} ページの数字の列。入力の誤りは、出力の図の形で見つける方が早い。疑う所が決まってから、その行だけ開く。`,
            },
            {
              key: "load",
              label: `2 章の荷重の合計(p.${PG.loadSum})`,
              good: true,
              why: `抜けと二重は、ここで見つかる。土の厚さ × 重さ + 車 + 自重を自分で数えた桁と比べる(頂版なら約 ${f1(T3.okTop)} kN/m²)。→ 場面 3`,
            },
            {
              key: "all",
              label: "5 章の照査の表を、全部の行、電卓で検算する",
              good: false,
              why: "1 時間が消える。しかも、前提や荷重の誤りは見つからない(誤った荷重を、正しく計算した答えだから)。",
            },
            {
              key: "force",
              label: `4 章の曲げの図(p.${PG.moment})`,
              good: true,
              why: "左右対称の箱なら、図も左右対称。隅 + 中央の和は wL²/8 の桁。入力の誤りは、形の崩れとして出る。→ 場面 4",
            },
            {
              key: "qty",
              label: "6 章の鉄筋の数量の集計表",
              good: false,
              why: "費用には効くが、安全の判断を最初に変える所ではない。配筋図との照らし合わせは、照査を見た後に(場面 6)。",
            },
            {
              key: "check",
              label: `5 章の照査の総括表で、余裕がいちばん小さい行(p.${PG.summary})`,
              good: true,
              why: "どこが一番厳しいか、それは何に対する余裕か。全部 OK の表でも、ここだけは読む。→ 場面 5",
            },
          ]}
          answer={{
            conclusion: (
              <>
                設計条件の表 → 荷重の合計 → 曲げの図 → 照査の総括表の、余裕がいちばん小さい行、の 4 か所を、この順に開く。
              </>
            ),
            reason: (
              <>
                上の段の誤りほど、下の全部に伝わる。条件と荷重は 1 行ずつ照らせば済み、曲げの図は形を見るだけで入力の誤りが分かる。照査の表は、全部の行でなく、余裕の小さい行から読む。電算の全データは、疑う所が決まってから、その行だけ開く。
              </>
            ),
            where: (
              <>
                目次
                <DocRef t={LOOK.t2Toc} />。設計条件の表 <DocRef t={LOOK.t2Cond} />、荷重の合計 <DocRef t={LOOK.t2Load} />、曲げの図 <DocRef t={LOOK.t2Moment} />、照査の総括表{" "}
                <DocRef t={LOOK.t2Summary} />。この 4 ページで、{PAGES_ALL} ページの判断の大半が決まる。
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
              計算書は {PAGES_ALL} ページありますが、約 {MACHINE_PCT} 割は計算機が書いた数字の一覧です。まず、前提の条件、箱にかかる力の合計、力の図の形、いちばん余裕の小さい所、の 4 か所を見ました。ここに大きな誤りが無ければ、残りは細かい確認です。
            </>
          }
          ask={
            <>
              照査の総括表に、各行の、許容値に対する割合と、その行を決めた荷重のケース(地下水あり・地下水が箱より下)を書き添えること。
            </>
          }
        />
      </Sec>

      <More units={[["B2-3", "電算の計算書・出力の照査"], ["B2-2", "手計算・概算による確認"], ["B2-1", "設計条件・荷重・材料定数の照査"]]}>
        <p>
          <b>4 か所で何が分かり、何は分からないか。</b>この 4 か所で、前提・荷重・入力の大きな誤りと、いちばん厳しい所は分かる。分からないのは、細目(かぶり・継手の長さ)と図面との食い違い、施工の途中の状態。それは打合せの後に、場面 6・場面 10〜12 の順で見る。
        </p>
        <p className="mt-2">
          <b>土被り {f1(BOX.cover)} m の頂版なら、荷重は何 kN/m² の桁か。</b>土 {BOX.gSoil}〜{BOX.gSat} kN/m³ × {f1(BOX.cover)} m で約 {Math.round(T3.soil)}、車
          {BOX.live}、版の自重 {f1(T3.self)}。合わせて約 {Math.round(T3.okTop)}。計算書の値がこの桁から 1 割以上外れていたら、内訳を開く(場面 3)。
        </p>
      </More>
    </ScenePage>
  );
}
