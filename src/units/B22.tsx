import { Callout, Eq, P, Section, Table, Toc, UL } from "../doc/ui.tsx";
import { Term } from "../ui/glossary.tsx";
import { OVER_B22 } from "../ui/symbols.ts";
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
import { FIND_B22, HandFig } from "./caseB22.tsx";
import { SPAN } from "./boxcase.ts";
import { BoundFig, TribFig } from "./figsB22.tsx";

const u = byId["B2-2"];

function Sub({ children }: { children: string }) {
  return <h3 className="mt-6 text-[17px] font-bold">{children}</h3>;
}

export default function LessonB22() {
  return (
    <StructureProvider layers={{ surcharge: false, pipe: false }}>
      <Workspace head={<UnitHead u={u} />}>
        <SymScope over={OVER_B22}>
          <Toc
            items={[
              ["why", "なぜ大事か"],
              ["case", "案件の頂版の断面力の手計算"],
              ["s1", "自由体図と荷重の経路"],
              ["s2", "単純梁・片持梁への置き換え"],
              ["s3", "反力・応力・変形の概算"],
              ["s4", "桁の確認と、上限・下限"],
              ["ex", "例題"],
              ["cl", "チェックリスト"],
              ["ref", "参考資料"],
            ]}
          />

          <Section
            id="why"
            title="なぜ大事か"
            lead="電算の出力は、入力が誤っていても、もっともらしい数字を出す。発注者がすべての計算を追い直すことはできないが、主要な値を単純なモデルで概算し、桁と傾向が合うかを見ることはできる。概算と合わない値が、詳しく追うべき所になる。"
          >
            <P>
              概算は、詳細な計算の代わりではなく、<b>誤りを見つける道具</b>
              である。1〜2
              割の違いは、モデルの細かさの違いで説明できることが多い。半分・2
              倍・10 倍の違いは、入力か荷重の経路の誤りを疑う。梁の公式は{" "}
              <UnitLink id="A1-1" /> で学んだ。
            </P>
            <Table
              head={["概算と詳細の違い", "考えられる原因", "対応"]}
              rows={[
                [
                  "1〜2 割",
                  "連続性・剛性の分配・モデルの細かさ",
                  "理由を説明させる",
                ],
                [
                  "半分・2 倍",
                  "荷重の経路・支え方・載せ方の誤り",
                  "入力を追う",
                ],
                ["10 倍・1/1,000", "単位の誤り", "入力の単位を確かめる"],
              ]}
            />
          </Section>

          <Section
            id="case"
            no="学習項目 1"
            title="案件の頂版の曲げ・せん断を、手計算で確かめる"
          >
            <Callout title="この単元の論点(3 行で)">
              ① 骨組の版の曲げは、<b>中央 −(両端の平均)= wL²/8</b>{" "}
              に戻る。戻した値で、入った荷重が分かる。② せん断は、両端の和 =
              wL、差 = 隅の曲げの差 /L。③
              左右対称の箱で左右の値が違えば、左右で違う荷重が入っている。
            </Callout>
            <P>
              B シリーズで通して使う案件(道路の下を横断する 1 連の RC
              ボックスカルバート、架空)の、計算書 3
              章の頂版の断面力を開く。頂版は、側壁の中心の間 {SPAN.toFixed(2)} m
              の梁として、手で wL²/8・wL/2 を出せる。
            </P>
            <HandFig />
            <Table
              head={[
                "手順",
                "開く物",
                "比べる物",
                "この計算書で見つかったこと",
              ]}
              rows={FIND_B22}
            />
            <P>
              この確かめ方は釣り合いだけで決まるので、モデルの細かさの違いは入らない。学習項目の
              1〜2 割の目安(なぜ大事か の表)と違い、
              <b>少しでも合わなければ、入力の荷重か載せ方が違う</b>。学習項目 2
              以降は、自由体図・置き換え・概算・上限と下限の考え方を、一般の例(建物の柱・連続桁)で説明する。
            </P>
          </Section>

          <Section id="s1" no="学習項目 2" title="自由体図と荷重の経路">
            <P>
              構造物を切り出して、働く力(荷重と反力)を全部描いた図が自由体図である。床
              → 梁 → 柱 → 基礎のように、荷重がどこを通って地盤まで流れるか(
              <Term id="loadPath">荷重の経路</Term>
              )を描かせると、計算書のどこにどの荷重が入っているかを追える。
            </P>
            <P>
              柱の軸力は、<Term id="tribArea">負担面積</Term>
              で概算できる。隣の柱との中間の線で床を区切り、その面積に床の荷重と層の数を掛ける。
            </P>
            <Eq
              tex={String.raw`N \approx q A n`}
              note="柱の軸力の概算。q = 床の荷重、A = 負担面積、n = 層の数。記号は押すと説明が出る。"
            />
            <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
              <summary className="cursor-pointer text-[15px] font-bold">
                一般の例の図: 負担面積で柱の軸力を概算するを開く
              </summary>
              <TribFig />
            </details>
          </Section>

          <Section id="s2" no="学習項目 3" title="単純梁・片持梁への置き換え">
            <P>
              複雑な構造物も、部分ごとに単純梁・片持梁・両端固定梁に置き換えられる。置き換えたモデルで、支え方を両極端に振ると、詳細な計算の値が入るべき範囲が出る。
            </P>
            <Table
              head={["置き換え", "中央(または根元)の曲げ", "使う場面の例"]}
              rows={[
                ["単純梁(両端ピン)", "wL²/8", "連続桁の径間の上限の目安"],
                [
                  "両端固定梁",
                  "中央 wL²/24、端 wL²/12",
                  "連続桁の径間の下限の目安",
                ],
                ["片持梁", "wL²/2(根元)", "擁壁のたて壁・張り出し床版"],
                [
                  "一端固定・他端ピン",
                  "固定端 wL²/8、径間 9wL²/128",
                  "端の径間の目安",
                ],
              ]}
            />
          </Section>

          <Section id="s3" no="学習項目 4" title="反力・応力・変形の概算">
            <P>
              概算する値は、反力の合計(荷重の合計と等しい)、主要な断面の曲げ・せん断、最大のたわみ。応力度は、曲げを断面係数で割れば出る。たわみは剛性に反比例するので、断面を
              2 倍にしても半分にならない(I は高さの 3 乗)ことにも注意する。
            </P>
            <UL
              items={[
                "反力の合計 = 荷重の合計(釣り合い)。電算の出力でまず確かめる(B2-3)",
                "荷重を 2 倍にすれば、線形の計算なら断面力も 2 倍(傾向の確認)",
                "支間を 2 倍にすれば、等分布荷重の曲げは 4 倍、たわみは 16 倍",
              ]}
            />
          </Section>

          <Section id="s4" no="学習項目 5" title="桁の確認と、上限・下限">
            <P>
              連続桁の中間の径間の中央の曲げは、両端ピン(単純梁)なら
              wL²/8、両端固定なら wL²/24 になる。この 2 つで
              <Term id="boundCheck">挟む</Term>
              と、計算書の値の桁を確かめられる。
            </P>
            <Eq
              tex={String.raw`\frac{w L^2}{24} \le M \le \frac{w L^2}{8},\qquad M = \frac{w L^2}{8} + \frac{M_B + M_C}{2}`}
              note="左は挟む範囲(下限は目安)。右は中の径間の中央の曲げで、単純梁の曲げに両端の支点の曲げ(負)を足したもの。記号は押すと説明が出る。"
            />
            <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
              <summary className="cursor-pointer text-[15px] font-bold">
                一般の例の図: 連続桁の中央の曲げを上限・下限で挟むを開く
              </summary>
              <BoundFig />
            </details>
            <Callout tone="warn" title="下限は、隣の径間に荷重がないときの目安">
              隣の径間にも荷重が載ると、支点の負の曲げが両端固定のときより大きくなり、中央の曲げは下限の目安を下回る(等しい
              3 径間で全部に載せると
              0.025wL²)。中央の曲げが最大になるのは、その径間だけに載せたとき。計算書の値が、どの載せ方の結果かを確かめる。
            </Callout>
            <Sub>レビューでの使い方</Sub>
            <Callout title="主要な部材を 3〜5 か所選び、概算と比べた表を作る">
              最大の断面力が出る部材と、判定の余裕が小さい部材から選ぶ。概算の値・計算書の値・比・違いの理由を並べる。違いの理由を設計者に説明させ、説明できない違いを指摘にする。
            </Callout>
          </Section>

          <div id="ex" className="scroll-mt-6">
            <Example u={u} />
          </div>
          <p className="mt-2 text-[14px] text-ink-dim">
            図B2.2-3 の初めの値が例題(計算書 1,250
            kN·m)。荷重の載せ方を切り替えて、3 径間の連続桁の値と比べられる。
          </p>
          <div id="cl" className="scroll-mt-6">
            <Checklist u={u} />
          </div>
          <UnitTail u={u} />

          <H2>関連する単元</H2>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
            <UnitLink id="A1-1" />
            <UnitLink id="A2-5" />
            <UnitLink id="B2-1" />
            <UnitLink id="B2-3" />
            <UnitLink id="B3-9" />
          </p>

          <H2 id="ref">参考資料</H2>
          <UL
            items={[
              <>
                構造力学の教科書 —
                三連モーメントの式(連続梁)、梁の公式(単純梁・固定梁・片持梁)、負担面積による軸力の概算
              </>,
            ]}
          />
          <p className="mt-2 text-xs text-ink-dim">
            公式は一般の教科書の範囲。図の建物のスパン・床の荷重・層の数・計算書の値は架空の例。
          </p>
          <Foot />
          <Pager u={u} />
        </SymScope>
      </Workspace>
    </StructureProvider>
  );
}
