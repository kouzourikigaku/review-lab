import { Callout, Eq, P, Section, Table, Toc, UL } from "../doc/ui.tsx";
import { Term } from "../ui/glossary.tsx";
import { OVER_B12 } from "../ui/symbols.ts";
import { SymScope } from "../ui/Tex.tsx";
import {
  Checklist,
  Example,
  Foot,
  H2,
  Pager,
  UnitHead,
  UnitLink,
  UnitTail,
  byId,
} from "../pages/parts.tsx";
import { StructureProvider, Workspace } from "./structure.tsx";
import { SlopeFig, TraceFig } from "./figsB12.tsx";
import { EditionFig } from "./caseB12.tsx";

const u = byId["B1-2"];

function Sub({ children }: { children: string }) {
  return <h3 className="mt-6 text-[17px] font-bold">{children}</h3>;
}

export default function LessonB12() {
  return (
    <StructureProvider layers={{ surcharge: true, pipe: true }}>
      <Workspace head={<UnitHead u={u} />}>
        <Toc
          items={[
            ["why", "なぜ大事か"],
            ["case", "案件の計算書の基準と版"],
            ["s1", "適用する法令・基準の一覧"],
            ["s2", "基準日・版・経過措置"],
            ["s3", "条文の適用条件"],
            ["s4", "基準を準用する場合の妥当性"],
            ["ex", "例題"],
            ["cl", "チェックリスト"],
            ["ref", "参考資料"],
          ]}
        />

        <Section
          id="why"
          title="なぜ大事か"
          lead="計算書の照査は、どれもどこかの基準の条文を根拠にしている。根拠が旧版だったり、条文の前提が構造物に合っていなかったりすると、計算そのものが正しくても照査は成り立たない。基準の名前を見ただけでは、この誤りは見つからない。"
        >
          <P>
            この単元では、成果物が引用した基準を、
            <b>版 → 条文 → 適用条件 → 構造物の条件</b>
            の順に追って確かめる。法令と基準の体系(法律・政令・告示・任意の基準・仕様書)の考え方は{" "}
            <UnitLink id="A1-9" />{" "}
            で学んだ。ここでは、それを成果物のレビューで使う。
          </P>
          <Table
            head={["確かめること", "問い", "学習項目"]}
            rows={[
              [
                "一覧",
                "使った法令・基準が、名前・版・範囲とともに並んでいるか",
                "1・2",
              ],
              ["版", "基準日に有効な版か。仕様書の指定と合うか", "1・3"],
              ["適用条件", "条文・式の前提が、構造物の条件に合うか", "4"],
              ["準用", "準用の理由と範囲が示され、妥当か", "5"],
            ]}
          />
        </Section>

        <Section
          id="case"
          no="学習項目 1"
          title="案件の計算書の基準と版を照合する"
        >
          <Callout title="この単元の論点(3 行で)">
            ① 計算書の適用基準の名前と<b>版</b>を、仕様書の指定と照合する。②
            版が違えば、新旧の対照で、この構造物の条件に効く条文を探す。③
            その条文が、計算書のどの数字を変えたかまでたどる。
          </Callout>
          <P>
            B シリーズで通して使う案件(道路の下を横断する 1 連の RC
            ボックスカルバート、架空)の、計算書の 1 章と 2
            章を開く。仕様書は指針の 2024 年版を指定している(
            <a href="#B1-1" className="font-bold text-comp underline">
              B1-1
            </a>
            )。
          </P>
          <EditionFig />
          <Table
            head={["手順", "開く物", "比べる物", "この成果品で見つかったこと"]}
            rows={[
              [
                "版を照合",
                "計算書 1.1 適用基準",
                "特記仕様書 第 3 条",
                "指針の版が 2016 年版(指定は 2024 年版)",
              ],
              [
                "版の違いが効く所",
                "計算書 2.3 頂版の荷重",
                "指針の新旧の対照 4.2",
                "土被りがちょうど 2.0 m で、旧版の省略の条を使い、頂版の活荷重を 0 にしていた",
              ],
            ]}
          />
          <P>
            版の誤りは、基準の名前だけを見ても見つからない。
            <b>版 → 変わった条文 → この構造物に当たるか → 計算書の数字</b>
            の順にたどる。土被りのように、条文の境目(2
            m)にちょうど掛かる条件は、版の違いが効きやすい。学習項目 2
            以降は、一覧・版・適用条件・準用の考え方を、一般の例で説明する。
          </P>
          <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
            <summary className="cursor-pointer text-[15px] font-bold">
              一般の例の図:
              引用を、条文の適用条件と構造物の条件まで追う手順を開く
            </summary>
            <TraceFig />
          </details>
        </Section>

        <Section id="s1" no="学習項目 2" title="適用する法令・基準の一覧">
          <P>
            成果物の最初に、<Term id="stdList">適用基準の一覧</Term>
            があるかを確かめる。一覧がなければ、作らせる。一覧には、名前だけでなく、版(発行年・改定年)と、どの照査に使ったかを書かせる。
          </P>
          <Table
            head={["一覧の列", "書かせること", "よくある不足"]}
            rows={[
              [
                "名前",
                "正式な名前と、発行した機関",
                "略称だけで、どの基準か分からない",
              ],
              ["版", "発行年・改定年(追補・正誤表も)", "版が書かれていない"],
              [
                "使った範囲",
                "どの照査・どの部材に使ったか",
                "全体に使ったのか一部なのか分からない",
              ],
              [
                "根拠",
                "仕様書の指定・法令の義務・準用の理由",
                "仕様書にない基準を、理由なく使っている",
              ],
            ]}
          />
          <Sub>レビューでの使い方</Sub>
          <Callout title="一覧と、計算書の中の引用を突き合わせる">
            計算書の各照査の根拠の欄(または脚注)に書かれた基準を拾い、一覧と照らす。一覧にない基準が計算書の中に出てきたら、一覧の漏れか、別の版を使っているかを確かめる。付録・参考計算の版も同じように確かめる。
          </Callout>
        </Section>

        <Section id="s2" no="学習項目 3" title="基準日・版・経過措置">
          <P>
            どの版を使うかは、<Term id="baseDate">基準日</Term>
            (契約の日・設計に着手した日など)と、改定のときの
            <Term id="transitional">経過措置</Term>
            、そして仕様書の指定で決まる。法令が義務として求める版と、契約で指定した版が違うこともある(
            <UnitLink id="A1-9" />
            )。
          </P>
          <Table
            head={["場面", "確かめること"]}
            rows={[
              [
                "基準が業務の途中で改定された",
                "経過措置で旧版が使えるか。仕様書の指定は変えるか(協議の記録)",
              ],
              [
                "仕様書の指定と違う版を使った",
                "理由(既設の当初設計との比べなど)と、使った範囲。差と判定の扱い",
              ],
              [
                "既設の照査で、建設時の基準を使った",
                "目的(当初の設計の再現)と、現行の基準での照査の要否",
              ],
              ["追補・正誤表が出ている", "反映したか(係数・式の訂正)"],
            ]}
          />
          <Sub>よくある誤り</Sub>
          <UL
            items={[
              "本文の照査は新しい版、付録の参考計算や部分的な照査は古い版で、版が混ざっている",
              "版が変わると設計の体系(許容応力度法 → 部分係数を用いる設計法)が変わるのに、係数だけを差し替えている",
              "前の業務の計算書を流用し、そのときの版のまま使っている",
            ]}
          />
        </Section>

        <SymScope over={OVER_B12}>
          <Section id="s3" no="学習項目 4" title="条文の適用条件">
            <P>
              条文や式には、成り立つ前提(<Term id="applyCond">適用条件</Term>
              )がある。構造物の種類・規模・材料・荷重の状態、幾何の条件(形・角度)などである。前提は、条文の本文ではなく、適用の範囲の条や解説に書かれていることが多い。
            </P>
            <P>
              例として、擁壁の主働土圧に使うランキンの式を考える。教科書でよく見る形は、
              <b>背面の地表面が水平</b>
              で、壁の背面が鉛直で滑らかなときのものである。地表面が角度 β
              で傾くと、式の形が変わる。
            </P>
            <Eq
              tex={String.raw`K_a = \cos\beta\,\frac{\cos\beta - \sqrt{\cos^2\beta - \cos^2\phi}}{\cos\beta + \sqrt{\cos^2\beta - \cos^2\phi}},\qquad P_a = \tfrac{1}{2} K_a \gamma H^2`}
              note="β = 0 で Ka = (1 − sin φ)/(1 + sin φ)。土圧は地表面に平行に働く。記号は押すと説明が出る。"
            />
            <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
              <summary className="cursor-pointer text-[15px] font-bold">
                一般の例の図:
                式を適用条件の外で使うと、結果がずれる(背面が傾いた擁壁)を開く
              </summary>
              <SlopeFig />
            </details>
            <Sub>レビューでの使い方</Sub>
            <Callout title="式の前提を書き出し、構造物の条件と一つずつ比べる">
              計算書が使った式・条文について、前提(形・材料・荷重・範囲)を書き出し、構造物の条件と比べる。前提から外れていれば、外れても安全側か、別の式を使うべきかを確かめる。範囲の境目の近く(規模・寸法が上限に近い)も要注意。
            </Callout>
            <Sub>よくある誤り</Sub>
            <UL
              items={[
                "式の前提(地表面が水平・地下水がない・上載荷重がない)を確かめずに使っている",
                "適用の範囲(支間・高さ・規模の上限)を超える構造物に、その基準を使っている",
                "常時の条文を、地震時や施工時の照査に使っている",
              ]}
            />
          </Section>
        </SymScope>

        <Section id="s4" no="学習項目 5" title="基準を準用する場合の妥当性">
          <P>
            対象の構造物の基準に必要な規定がないとき、ほかの分野の基準を
            <Term id="applyMutatis">準用</Term>
            することがある。準用は誤りではないが、<b>理由</b>
            (何が足りないので、何を補うか)と<b>範囲</b>
            (どの条を使うか)、そして準用先と条件が違う点の扱いを示させる。
          </P>
          <Table
            head={["確かめること", "問い"]}
            rows={[
              [
                "理由",
                "対象の基準に規定がないのか。あるのに、都合のよい方を選んでいないか",
              ],
              [
                "範囲",
                "どの条を準用したか。準用先の別の条と組み合わせていないか(A1-9 の基準の組み合わせ)",
              ],
              [
                "条件の違い",
                "準用先の前提(荷重・重要度・安全率)と、対象の構造物の違いをどう扱ったか",
              ],
              ["合意", "仕様書の指定にない準用なら、協議の記録があるか"],
            ]}
          />
          <Sub>よくある誤り</Sub>
          <UL
            items={[
              "準用した基準の荷重の係数と、対象の基準の材料の係数を組み合わせ、余裕が抜けている",
              "準用の理由が書かれず、レビューで初めて準用に気づく",
            ]}
          />
        </Section>

        <div id="ex" className="scroll-mt-6">
          <Example u={u} />
        </div>
        <p className="mt-2 text-[14px] text-ink-dim">
          図B1.2-2
          の「旧版を使った」は、例題と同じ場面(案件では図B1.2-1)。どの段で食い違いが見つかるかを確かめられる。
        </p>
        <div id="cl" className="scroll-mt-6">
          <Checklist u={u} />
        </div>
        <UnitTail u={u} />

        <H2>関連する単元</H2>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
          <UnitLink id="A1-2" />
          <UnitLink id="A1-5" />
          <UnitLink id="A1-9" />
          <UnitLink id="A2-1" />
          <UnitLink id="B1-1" />
          <UnitLink id="B2-4" />
        </p>

        <H2 id="ref">参考資料</H2>
        <UL
          items={[
            <>
              日本道路協会: 道路橋示方書・同解説(平成 24 年版・平成 29 年版)—
              例題の版の違い(許容応力度法と部分係数を用いる設計法)
            </>,
            <>
              ランキンの土圧の理論(傾いた地表面の主働土圧係数)—
              土質力学の教科書(例: B. M. Das, Principles of Geotechnical
              Engineering)
            </>,
            <>
              国土交通省: 設計業務等共通仕様書 —
              適用基準の扱いと、特記仕様書の優先
            </>,
          ]}
        />
        <p className="mt-2 text-xs text-ink-dim">
          書誌は一般の資料で確かめたが、原典での確認はまだ。図の擁壁の寸法・土の定数は例の値。基準の版の扱い・経過措置は、業務の仕様書と、改定のときの通知の原文で確かめる。
        </p>
        <Foot />
        <Pager u={u} />
      </Workspace>
    </StructureProvider>
  );
}
