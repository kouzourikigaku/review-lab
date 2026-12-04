import { Callout, Eq, P, Section, Table, Toc, UL } from "../doc/ui.tsx";
import { Term } from "../ui/glossary.tsx";
import { OVER_B24 } from "../ui/symbols.ts";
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
import { CheckTableFig, FIND_B24 } from "./caseB24.tsx";
import { LtbFig, MatrixFig } from "./figsB24.tsx";

const u = byId["B2-4"];

function Sub({ children }: { children: string }) {
  return <h3 className="mt-6 text-[17px] font-bold">{children}</h3>;
}

export default function LessonB24() {
  return (
    <StructureProvider layers={{ surcharge: false, pipe: false }}>
      <Workspace head={<UnitHead u={u} />}>
        <SymScope over={OVER_B24}>
          <Toc
            items={[
              ["why", "なぜ大事か"],
              ["case", "案件の照査の表"],
              ["s1", "曲げ・せん断・軸力"],
              ["s2", "座屈・疲労・接合部"],
              ["s3", "転倒・滑動・支持力・沈下"],
              ["s4", "使用性・耐久性・構造細目"],
              ["ex", "例題"],
              ["cl", "チェックリスト"],
              ["ref", "参考資料"],
            ]}
          />

          <Section
            id="why"
            title="なぜ大事か"
            lead="計算書に書かれた照査が全部 OK でも、書かれていない壊れ方は照査されていない。照査漏れは、計算書を頭から読んでも見つからない。部材ごとに起こりうる壊れ方を先に並べ、計算書の照査を当てはめて、空いた欄を探す。"
          >
            <P>
              この単元の道具は<Term id="checkMatrix">照査マトリクス</Term>
              である。行に壊れ方、列に照査式・計算書の状態を並べる。あわせて、荷重・照査式・許容値(制限値)が同じ
              <Term id="designSystem">設計体系</Term>で揃っているかを確かめる。
            </P>
          </Section>

          <Section
            id="case"
            no="学習項目 1"
            title="案件の曲げ・せん断の照査の表で、漏れを探す"
          >
            <Callout title="この単元の論点(3 行で)">
              ① 照査の表の 1 行ずつで、<b>曲げの符号 → 引張側の鉄筋</b>
              が合っているか。符号が変わりうる隅の近くは、両側の鉄筋を照査する。②
              曲げとせん断の<b>両方</b>
              の表があるか。「省略」は数字で根拠を示させる。③
              判定の基準(許容応力度)が、材料と荷重の状態に合うか。
            </Callout>
            <P>
              B シリーズで通して使う案件(道路の下を横断する 1 連の RC
              ボックスカルバート、架空)の、計算書 4
              章を開く。照査の位置と断面力は 4.1(
              <a href="#B2-3" className="font-bold text-comp underline">
                B2-3
              </a>
              )、荷重のケースは{" "}
              <a href="#B2-1" className="font-bold text-comp underline">
                B2-1
              </a>{" "}
              で確かめた物を使う。
            </P>
            <CheckTableFig />
            <Table
              head={[
                "手順",
                "開く物",
                "比べる物",
                "この計算書で見つかったこと",
              ]}
              rows={FIND_B24}
            />
            <P>
              書かれた照査が全部 OK
              でも、書かれていない照査は確かめられていない。
              <b>
                部材・位置ごとに、起こりうる壊れ方(曲げの両側・せん断)を先に並べ
              </b>
              、表の空いた欄を探す。学習項目 2
              以降は、壊れ方の一覧(照査のマトリクス)と、座屈・転倒・使用性などの照査を、一般の例で説明する。
            </P>
            <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
              <summary className="cursor-pointer text-[15px] font-bold">
                一般の例の図: 照査のマトリクス(部材ごとの壊れ方)を開く
              </summary>
              <MatrixFig />
            </details>
          </Section>

          <Section id="s1" no="学習項目 2" title="曲げ・せん断・軸力">
            <P>
              断面の照査の基本。照査は書かれていることが多いが、
              <b>どの断面で</b>
              照査したかを確かめる。最大の断面力の断面だけでなく、断面が変わる所・鉄筋が減る所(段落とし)・開口のある所も照査が要る。
            </P>
            <UL
              items={[
                "曲げとせん断が、それぞれ最大になる断面で照査されているか",
                "断面・配筋が変わる所(段落とし・継手・開口)で照査されているか",
                "軸力と曲げを同時に受ける部材で、組合せの照査になっているか",
                "照査式の荷重の値が、出力のどのケース・どの位置の値か追えるか",
              ]}
            />
          </Section>

          <Section id="s2" no="学習項目 3" title="座屈・疲労・接合部">
            <P>
              鋼の部材は、断面の強さに届く前に座屈で壊れることがある。全体座屈・局部座屈・
              <Term id="ltb">横ねじれ座屈</Term>
              はそれぞれ別の照査で、断面の応力度の照査からは見えない。横ねじれ座屈は、圧縮側のフランジを横から止める点(固定点)の間隔で決まる。
            </P>
            <Eq
              tex={String.raw`M_{cr} = \frac{\pi}{L_b}\sqrt{E I_y G J + \left(\frac{\pi E}{L_b}\right)^2 I_y I_w},\qquad M_u = \min(M_y,\ M_{cr})`}
              note="左は弾性の横ねじれ座屈モーメント(両端で横のずれとねじれを止め、一様な曲げを受ける場合)。右は図で傾向を見るための簡略で、実際の照査は適用する基準の式による。記号は押すと説明が出る。"
            />
            <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
              <summary className="cursor-pointer text-[15px] font-bold">
                一般の例の図: H 形鋼の梁の横ねじれ座屈を開く
              </summary>
              <LtbFig />
            </details>
            <P>
              疲労は、繰り返しの荷重(車両・クレーン・機械・波)を受ける部材で照査する(
              <UnitLink id="A1-4" />
              )。接合部(ボルト・溶接・柱脚・定着)は、部材より先に壊れないことを確かめる。部材の照査だけで接合部の照査がない計算書は多い。
            </P>
          </Section>

          <Section id="s3" no="学習項目 4" title="転倒・滑動・支持力・沈下">
            <P>
              部材が全部 OK
              でも、構造物全体が倒れる・滑る・沈むことがある。擁壁・基礎・水路・門柱などでは、全体の安定の照査を確かめる(
              <UnitLink id="A1-5" />
              )。
            </P>
            <Table
              head={["照査", "見ること"]}
              rows={[
                ["転倒", "合力の作用位置が、底面の中央の範囲にあるか"],
                ["滑動", "滑動の安全率。底面の摩擦の値の根拠"],
                [
                  "支持力",
                  "底面の地盤の反力が許容値以下か。偏った反力の最大値",
                ],
                ["沈下・全体の安定", "軟らかい地盤での沈下量・円弧すべり"],
              ]}
            />
          </Section>

          <Section id="s4" no="学習項目 5" title="使用性・耐久性・構造細目">
            <P>
              強さの照査だけで、使用性(たわみ・振動・ひび割れ幅)と耐久性(かぶり・塩害・中性化)の照査がない計算書がある。構造細目(最小の鉄筋量・鉄筋の間隔・定着の長さ・板の幅厚比)も、基準が求める照査の一部である。
            </P>
            <Sub>レビューでの使い方</Sub>
            <Callout title="計算書の目次からではなく、壊れ方の一覧から表を作る">
              計算書の目次から照査マトリクスを作ると、計算書にない壊れ方は表に出てこない。部材の種類ごとの壊れ方の一覧(基準の照査の項目)から行を作り、計算書を当てはめる。対象外とした行には理由を書かせる。
            </Callout>
            <Callout tone="warn" title="設計体系の混在に注意">
              限界状態設計法で係数を掛けた荷重に、許容応力度設計法の許容値を当てるなど、体系が混ざると安全の余裕が狂う。照査式ごとに、荷重・係数・許容値(制限値)の出どころが同じ基準・同じ版かを確かめる(
              <UnitLink id="A1-2" />・<UnitLink id="B1-2" />
              )。
            </Callout>
          </Section>

          <div id="ex" className="scroll-mt-6">
            <Example u={u} />
          </div>
          <p className="mt-2 text-[14px] text-ink-dim">
            図B2.4-2 の鋼製の柱の表が例題。図B2.4-3 は、例題の表で ×
            になった横ねじれ座屈を、H 形鋼の梁の例で確かめる図。
          </p>
          <div id="cl" className="scroll-mt-6">
            <Checklist u={u} />
          </div>
          <UnitTail u={u} />

          <H2>関連する単元</H2>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
            <UnitLink id="A1-2" />
            <UnitLink id="A1-3" />
            <UnitLink id="A1-4" />
            <UnitLink id="A1-5" />
            <UnitLink id="B2-3" />
            <UnitLink id="B3-6" />
          </p>

          <H2 id="ref">参考資料</H2>
          <UL
            items={[
              <>日本建築学会: 鋼構造設計規準 — 許容曲げ応力度と横座屈</>,
              <>
                日本道路協会: 道路橋示方書・同解説 II 鋼橋・鋼部材編 —
                横ねじれ座屈を考えた曲げの制限値
              </>,
              <>
                Timoshenko, S. P. and Gere, J. M.: Theory of Elastic Stability —
                弾性の横ねじれ座屈モーメントの式
              </>,
            ]}
          />
          <p className="mt-2 text-xs text-ink-dim">
            書誌は一般の資料で確かめたが、原典での確認はまだ。図B2.4-3
            の耐力は降伏と弾性の座屈の小さい方とした簡略で、基準の式ではない。断面の性質は角の丸みを除いて計算した。設計の曲げは例の値。
          </p>
          <Foot />
          <Pager u={u} />
        </SymScope>
      </Workspace>
    </StructureProvider>
  );
}
