import { Callout, Eq, P, Section, Table, Toc, UL } from "../doc/ui.tsx";
import { Term } from "../ui/glossary.tsx";
import { OVER_B21 } from "../ui/symbols.ts";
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
import { BoxFig, WaterFig } from "./figsB21.tsx";
import { InputFig } from "./caseB21.tsx";

const u = byId["B2-1"];

function Sub({ children }: { children: string }) {
  return <h3 className="mt-6 text-[17px] font-bold">{children}</h3>;
}

export default function LessonB21() {
  return (
    <StructureProvider layers={{ surcharge: true, pipe: false }}>
      <Workspace head={<UnitHead u={u} />}>
        <SymScope over={OVER_B21}>
          <Toc
            items={[
              ["why", "なぜ大事か"],
              ["case", "案件の設計条件と荷重"],
              ["s1", "荷重の一覧と組合せ"],
              ["s2", "水位・地盤・環境の条件"],
              ["s3", "材料・断面・劣化の反映"],
              ["s4", "ケース分けと支配的な条件"],
              ["ex", "例題"],
              ["cl", "チェックリスト"],
              ["ref", "参考資料"],
            ]}
          />

          <Section
            id="why"
            title="なぜ大事か"
            lead="計算書の誤りの多くは、計算そのものではなく入力にある。荷重の漏れ・二重計上・単位の取り違い・都合のよい値の選択は、どれも計算の手順を追っても見つからない。入力の値を、一つずつ出どころ(図面・調査・基準)と照合して初めて見つかる。"
          >
            <P>
              この単元では、計算書の最初の数ページ(設計条件・荷重・材料定数)を、
              <b>出どころとの照合 → 漏れ・重なりの確認 → ケースの組み立て</b>
              の順に確かめる。荷重と組合せの考え方は <UnitLink id="A1-2" />
              、土圧・水圧は <UnitLink id="A1-5" /> で学んだ。
            </P>
            <Table
              head={["入力", "照合する出どころ", "よくある誤り"]}
              rows={[
                [
                  "荷重",
                  "図面(寸法・仕上げ)・設備の資料・基準",
                  "漏れ・二重計上・単位",
                ],
                [
                  "水位・地盤",
                  "調査報告(柱状図・試験・観測)",
                  "都合のよい値の選択・層の取り違い",
                ],
                [
                  "材料・断面",
                  "図面・仕様書・調査(既設)",
                  "規格値と実測の混同・劣化の未反映",
                ],
                [
                  "ケース",
                  "基準の組合せ・施工と供用の段階",
                  "支配的なケースの見落とし",
                ],
              ]}
            />
          </Section>

          <Section
            id="case"
            no="学習項目 1"
            title="案件の設計条件と荷重の一覧を、出典と照合して積み直す"
          >
            <Callout title="この単元の論点(3 行で)">
              ① 設計条件の値を 1 行ずつ、<b>出典の書類を開いて</b>
              照合する(出典の欄が空なら質問する)。②
              照合した値で荷重の一覧を手で積み直し、計算書の値と比べる。③
              水位のように変わる値は、変わる幅のどちらの端で厳しくなるかでケースを分ける。
            </Callout>
            <P>
              B シリーズで通して使う案件(道路の下を横断する 1 連の RC
              ボックスカルバート、架空)の、計算書の 2 章を開く。B1
              で見つけた食い違い(指針の版・地下水位)が、2
              章の値と荷重にどう出ているかを、表の上で確かめる。
            </P>
            <InputFig />
            <Table
              head={[
                "手順",
                "開く物",
                "比べる物",
                "この成果品で見つかったこと",
              ]}
              rows={[
                [
                  "値を出典と照合",
                  "計算書 2.2 設計条件",
                  "一般図 S-01・柱状図 No.1・指針",
                  "地下水位「なし」・飽和の重さが無い。活荷重の出典が 2016 年版で、頂版に載せていない",
                ],
                [
                  "荷重を積み直す",
                  "計算書 2.3 荷重の一覧",
                  "手順 1 で照合した値",
                  "頂版の上 44.58 → 55.08、側壁の下端 50.45 → 69.62 kN/m²。ケースが 1 つだけ",
                ],
              ]}
            />
            <P>
              足し算が合っていても、入れた値が違えば答えは違う。
              <b>値の出典 → 積み直し → ケース</b>
              の順に確かめる。水位を直すと、版の中央は水位が低い時の方が厳しくなる。学習項目
              2
              以降は、荷重・水位・材料・ケースの考え方を、一般の例(地中の水槽)で説明する。
            </P>
          </Section>

          <Section id="s1" no="学習項目 2" title="荷重の一覧と組合せ">
            <P>
              荷重は、項目ごとに<b>値・出どころ・何を含むか</b>
              を並べた一覧にさせる。「何を含むか」を書かせると、
              <Term id="doubleCount">二重計上</Term>
              が見える。たとえば地下水位より下の土圧を飽和単位体積重量で求めると、土圧が水の重さを含んでしまい、さらに水圧を足すと水を二度数える。
            </P>
            <Eq
              tex={String.raw`p = K_0 \gamma' H + \gamma_w H,\qquad \gamma' = \gamma_{sat} - \gamma_w`}
              note="地表まで地下水がある場合の、深さ H の点の土圧と水圧(静止土圧)。誤りは γ' の代わりに γsat を使うこと。記号は押すと説明が出る。"
            />
            <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
              <summary className="cursor-pointer text-[15px] font-bold">
                一般の例の図: 壁の土圧と水圧(二重計上)を開く
              </summary>
              <WaterFig />
            </details>
            <P>
              組合せの表では、ケースごとに同時に作用する荷重と係数を一覧にさせる(
              <Term id="combination">荷重の組合せ</Term>
              )。一覧の荷重がどのケースにも入っていない、あるいは同時に起こらない荷重が同じケースに入っている、という誤りを探す。
            </P>
            <Sub>よくある誤り</Sub>
            <UL
              items={[
                "飽和単位体積重量で求めた土圧に、水圧も足している(二重計上)",
                "自重を、部材の荷重と節点の荷重の両方で入れている",
                "kN と kgf、kN/m² と kN/m、m と mm を取り違えている(結果が約 10 倍・1,000 倍違う)",
                "仕上げ・設備・添架物などの荷重が一覧にない",
              ]}
            />
          </Section>

          <Section id="s2" no="学習項目 3" title="水位・地盤・環境の条件">
            <P>
              水位・地盤の定数は、調査報告の値と照合する。複数の観測値・試験値があるときは、どれを採ったかと理由を書かせる。照査ごとに
              <b>厳しい側</b>が違うので、1
              つの値で全部を照査すると、どこかで危険側になる。
            </P>
            <Table
              head={["条件", "厳しい側の例"]}
              rows={[
                [
                  "地下水位",
                  "浮き上がり・水圧は高い水位、地盤の反力・土の有効重量は低い水位",
                ],
                [
                  "地盤の強さ",
                  "支持力は小さい値、受働側の抵抗を当てにする照査も小さい値",
                ],
                [
                  "土の重さ",
                  "土圧(作用)は大きい値、抵抗に数える重さは小さい値",
                ],
                [
                  "環境",
                  "塩分・凍結・酸などの作用。かぶり・材料の選び方に効く",
                ],
              ]}
            />
            <Sub>レビューでの使い方</Sub>
            <Callout title="調査報告の値と、計算の入力の対応表を作らせる">
              入力した水位・地盤の定数ごとに、調査報告のどの値(どの孔・どの試験・どの時期)を採ったかを書かせる。照査ごとに厳しい側を採っているか、都合のよい値だけを選んでいないかを見る。
            </Callout>
          </Section>

          <Section id="s3" no="学習項目 4" title="材料・断面・劣化の反映">
            <P>
              材料定数(強度・ヤング係数・単位体積重量)と断面の寸法は、図面・仕様書と照合する。既設の構造物では、実測と規格値を区別させ、劣化(断面の欠損・腐食)を入力に反映したかを確かめる(
              <UnitLink id="B1-3" />
              )。
            </P>
            <UL
              items={[
                "材料の強度の値が、図面・仕様書の材料と一致するか(SS400 と SM490 など)",
                "断面の寸法が、最新の図面と一致するか(図面の改定が計算に反映されているか)",
                "コンクリートのヤング係数・鋼材の降伏点が、基準の値・板厚の区分と合うか",
                "既設では、実測の強度・残っている断面を使っているか",
              ]}
            />
          </Section>

          <Section id="s4" no="学習項目 5" title="ケース分けと支配的な条件">
            <P>
              ケースは、荷重の組合せ × 水位 × 中の状態(空・満水)×
              施工と供用の段階で組み立てる。計算書が
              <Term id="governCase">支配的なケース</Term>
              だけを照査しているなら、ほかのケースが小さい理由を書かせる。浮き上がりと地盤の反力のように、照査ごとに厳しい水位が逆になることがある。
            </P>
            <Eq
              tex={String.raw`F_s = \frac{W}{U} \ge 1.2,\qquad q = \frac{W + W_c - U}{B} \le q_a`}
              note="地中の水槽の浮き上がり(中が空)と地盤の反力(中が満水)。U = γw B hw は揚圧力。必要な安全率 1.2 は例の値。記号は押すと説明が出る。"
            />
            <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
              <summary className="cursor-pointer text-[15px] font-bold">
                一般の例の図: 地中の水槽の浮き上がりと地盤の反力(ケース)を開く
              </summary>
              <BoxFig />
            </details>
            <Sub>レビューでの使い方</Sub>
            <Callout title="照査ごとに、厳しい条件の組み合わせを書かせる">
              照査の項目(浮き上がり・地盤の反力・部材の断面力)ごとに、どの水位・中の状態・荷重の組合せが厳しいかと、その理由を表にさせる(
              <Term id="emptyFull">空水時と満水時</Term>
              )。表にないケースが支配的になっていないかを、図B2.1-3
              のように条件を振って確かめる。
            </Callout>
          </Section>

          <div id="ex" className="scroll-mt-6">
            <Example u={u} />
          </div>
          <p className="mt-2 text-[14px] text-ink-dim">
            図B2.1-2
            の初めの状態が例題(地下水面が地表)。地下水面を下げると、二重計上の差が小さくなる。
          </p>
          <div id="cl" className="scroll-mt-6">
            <Checklist u={u} />
          </div>
          <UnitTail u={u} />

          <H2>関連する単元</H2>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
            <UnitLink id="A1-2" />
            <UnitLink id="A1-5" />
            <UnitLink id="A1-7" />
            <UnitLink id="A2-4" />
            <UnitLink id="B1-3" />
            <UnitLink id="B2-2" />
          </p>

          <H2 id="ref">参考資料</H2>
          <UL
            items={[
              <>
                土木学会: コンクリート標準示方書[設計編] —
                作用(荷重)の種類と組合せ
              </>,
              <>
                日本道路協会: 道路橋示方書・同解説 IV 下部構造編 —
                土圧・水圧・浮力の扱い
              </>,
              <>
                農林水産省: 土地改良事業計画設計基準 設計「水路工」 —
                空水時・満水時と地下水位の扱い
              </>,
            ]}
          />
          <p className="mt-2 text-xs text-ink-dim">
            書誌は一般の資料で確かめたが、原典での確認はまだ。図の水槽の重さ・安全率・許容の支持力度・水位は例の値で、実際の値は適用する基準と調査で決まる。
          </p>
          <Foot />
          <Pager u={u} />
        </SymScope>
      </Workspace>
    </StructureProvider>
  );
}
