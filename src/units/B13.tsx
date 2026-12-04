import { Callout, Eq, P, Section, Table, Toc, UL } from "../doc/ui.tsx";
import { Term } from "../ui/glossary.tsx";
import { OVER_CORE, OVER_PAVE } from "../ui/symbols.ts";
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
import { CoreFig, PaveFig } from "./figsB13.tsx";
import { BoringFig, FIND_B13 } from "./caseB13.tsx";

const u = byId["B1-3"];

function Sub({ children }: { children: string }) {
  return <h3 className="mt-6 text-[17px] font-bold">{children}</h3>;
}

export default function LessonB13() {
  return (
    <StructureProvider layers={{ surcharge: true, pipe: true }}>
      <Workspace head={<UnitHead u={u} />}>
        <Toc
          items={[
            ["why", "なぜ大事か"],
            ["case", "案件の調査と設計条件"],
            ["s1", "竣工図と現況の違い"],
            ["s2", "寸法・配筋・材料強度の実測"],
            ["s3", "損傷・劣化・補修の履歴"],
            ["s4", "不明な事項の仮定と追加調査"],
            ["ex", "例題"],
            ["cl", "チェックリスト"],
            ["ref", "参考資料"],
          ]}
        />

        <Section
          id="why"
          title="なぜ大事か"
          lead="既設の構造物の照査は、計算の入力が現実の構造物を表していなければ意味がない。竣工図の寸法・設計基準強度をそのまま入れた計算は、いまの構造物ではなく、建てた時の計画を照査している。"
        >
          <P>
            既設の照査のレビューでは、<b>現地・図面・調査・計算のモデル</b>の 4
            つが食い違っていないかを確かめる。入力の値ごとに、それが実測か、推定か、規格値(図面の値)かを区別させ(
            <Term id="adoptValue">採用値</Term>
            )、採用した値が安全側で、かつ合理的かを見る。
          </P>
          <Table
            head={["入力の例", "出どころの区別", "確かめること"]}
            rows={[
              [
                "寸法・かぶり",
                "実測 / 竣工図",
                "実測の位置と数。竣工図との違い",
              ],
              [
                "配筋",
                "はつり・探査 / 竣工図",
                "見た範囲。見ていない部分の仮定",
              ],
              [
                "材料強度",
                "コア・引張試験 / 推定 / 規格値",
                "本数と位置。採用の決め方",
              ],
              [
                "荷重",
                "現況の調査 / 竣工図",
                "舗装の打ち重ね・増設した設備・用途の変更",
              ],
              [
                "劣化",
                "調査の結果 / 劣化の予測",
                "断面の欠損・ひび割れ・腐食を入力したか",
              ],
            ]}
          />
        </Section>

        <Section
          id="case"
          no="学習項目 1"
          title="案件の調査の結果と、計算書の設計条件を照合する"
        >
          <Callout title="この単元の論点(3 行で)">
            ① 設計条件の 1 行ずつに、<b>どの調査のどの値か</b>
            (出典)が書かれているか。②
            調査の値(柱状図の地層・孔内水位)と、設計条件の値が合うか。③
            抜けた条件が、計算書の先(荷重・浮き上がり)で前提の食い違いになっていないか。
          </Callout>
          <P>
            新設の案件でも、現地の条件(地盤・地下水)は調査で測った値から入力する。考え方は既設の照査と同じで、
            <b>現地(調査)と計算のモデルが食い違っていないか</b>を見る。B
            シリーズで通して使う案件(道路の下を横断する 1 連の RC
            ボックスカルバート、架空)の、土質調査報告書の柱状図と、計算書の 2
            章を開く。
          </P>
          <BoringFig />
          <Table
            head={["手順", "開く物", "比べる物", "この成果品で見つかったこと"]}
            rows={FIND_B13}
          />
          <P>
            同じ計算書の中で、ある章は調査の値を使い、別の章は使っていない、という食い違いは、
            <b>章をまたいで同じ条件を探す</b>と見つかる。学習項目 2
            以降は、既設の構造物の現況(竣工図と現況・実測・劣化・仮定)の考え方を、一般の例(既設の橋)で説明する。
          </P>
        </Section>

        <SymScope over={OVER_PAVE}>
          <Section id="s1" no="学習項目 2" title="竣工図と現況の違い">
            <P>
              <Term id="asBuilt">竣工図と現況</Term>
              は、しばしば違う。竣工の後の改造・補修・増設は、竣工図に書き足されていないことが多い。橋なら舗装の打ち重ね・添架物(管・ケーブル)・照明、建物なら設備の増設・用途の変更、水路なら堆砂・継ぎ足しなどである。荷重が増える違いは危険側になる。
            </P>
            <Eq
              tex={String.raw`w = w_0 + \gamma\, t\, b,\qquad M = \frac{w L^2}{8}`}
              note="単純桁の死荷重の曲げ。舗装の厚さ t が増えた分だけ死荷重が増える。記号は押すと説明が出る。"
            />
            <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
              <summary className="cursor-pointer text-[15px] font-bold">
                一般の例の図: 竣工図と現況の舗装の厚さの違い(既設の桁)を開く
              </summary>
              <PaveFig />
            </details>
            <Sub>レビューでの使い方</Sub>
            <Callout title="調査の結果と、計算の入力の対応表を作らせる">
              調査の項目(寸法・舗装・添架物・設備・改造の跡)ごとに、調査の結果、竣工図の値、計算に入れた値を並べた表を作らせる。違いがあれば、どちらを採ったかと理由を書かせる。現地の写真と、調査の範囲(見た所・見ていない所)も添えさせる。
            </Callout>
            <Sub>よくある誤り</Sub>
            <UL
              items={[
                "現地の調査はしたが、その結果が計算の入力に反映されていない(竣工図の値のまま)",
                "竣工の後に増えた荷重(舗装・添架物・設備)を見落としている",
                "竣工図と施工が違っていた(寸法・配筋)ことを、調査で確かめていない",
              ]}
            />
          </Section>
        </SymScope>

        <SymScope over={OVER_CORE}>
          <Section id="s2" no="学習項目 3" title="寸法・配筋・材料強度の実測">
            <P>
              材料強度は、<Term id="coreTest">コアの試験</Term>
              などで実測する。実測の値はばらつくので、平均だけでなく、ばらつきと本数を見て採用する値を決める。例題の
              3 本のコアでは、平均と標準偏差は次のようになる。
            </P>
            <Eq
              tex={String.raw`\bar{f} = \frac{\sum f_i}{n},\qquad s = \sqrt{\frac{\sum (f_i - \bar{f})^2}{n - 1}},\qquad \text{採用値の例} = \bar{f} - \frac{s}{2}`}
              note="平均 − 標準偏差/2 は、耐震診断の基準で使われる例のある形(原典での確認はまだ)。記号は押すと説明が出る。"
            />
            <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
              <summary className="cursor-pointer text-[15px] font-bold">
                一般の例の図: コアの圧縮強度と採用する強度を開く
              </summary>
              <CoreFig />
            </details>
            <P>
              寸法・かぶり・配筋は、はつり・電磁波レーダなどの探査で確かめる。見た範囲は一部なので、見ていない部分を竣工図の値で補うときは、その仮定を明示させる(学習項目
              5)。
            </P>
            <Sub>レビューでの使い方</Sub>
            <Callout title="実測・推定・規格値を区別させ、採用の根拠を書かせる">
              材料強度・寸法・かぶりの入力ごとに、実測か推定か規格値かを書かせる。実測の平均が設計基準強度(規格値)を下回るのに、設計基準強度で照査していれば指摘する。本数が少ないとき、採取の位置が偏っているときの扱い(追加の採取・低い値の採用)を確かめる。
            </Callout>
            <Sub>よくある誤り</Sub>
            <UL
              items={[
                "実測の値が設計基準強度より低いのに、設計基準強度で照査している(危険側)",
                "平均だけを使い、ばらつきと本数を考えていない",
                "劣化していない部位で採ったコアの値を、劣化した部位の照査に使っている",
              ]}
            />
          </Section>
        </SymScope>

        <Section id="s3" no="学習項目 4" title="損傷・劣化・補修の履歴">
          <P>
            点検の記録と補修の履歴から、どこが、いつから、どのように傷んでいるかを整理させる。劣化は、計算のモデルに入れて初めて照査に効く(
            <UnitLink id="A1-8" />
            )。補修した部分は、補修材が性能を受け持つと見るか、見ないかを決める。
          </P>
          <Table
            head={["劣化・損傷", "計算のモデルへの入れ方の例"]}
            rows={[
              ["鉄筋・鋼材の腐食", "断面の減少(残っている断面積)。付着の低下"],
              ["ひび割れ", "剛性の低下。水・塩分の入りやすさ(劣化の進み方)"],
              ["コンクリートの剥離・欠損", "断面の欠損。かぶりの減少"],
              [
                "補修・補強の跡",
                "補修材を性能に見込むか。補修の下の劣化の進み方",
              ],
            ]}
          />
          <Sub>よくある誤り</Sub>
          <UL
            items={[
              "点検の写真と損傷図はあるが、計算は健全な断面のまま",
              "補修で見えなくなった部分の劣化(補修の前の状態)を確かめていない",
            ]}
          />
        </Section>

        <Section id="s4" no="学習項目 5" title="不明な事項の仮定と追加調査">
          <P>
            埋まった基礎・見えない配筋・記録のない改造など、調べられない部分は残る。設計者は
            <Term id="unknownAssume">仮定</Term>
            を置いて計算する。レビューでは、仮定が<b>安全側</b>か、そして
            <b>結果への影響(感度)</b>がどれくらいかを確かめる。
          </P>
          <Table
            head={["仮定の影響", "求めること"]}
            rows={[
              [
                "小さい(仮定を変えても判定が変わらない)",
                "仮定と、影響が小さいことの確かめを書かせる",
              ],
              [
                "大きい(仮定で判定が変わる)",
                "安全側の仮定で照査させるか、追加の調査を提案させる",
              ],
              [
                "安全側が決められない(どちらにも振れる)",
                "幅を持たせた両方の場合で照査させる",
              ],
            ]}
          />
          <Sub>レビューでの使い方</Sub>
          <Callout title="仮定の一覧と、感度の確かめを求める">
            不明な事項と、置いた仮定の一覧を作らせる。判定の余裕が小さい照査について、仮定を動かすと判定が変わるかを確かめさせる。追加の調査が要るなら、その項目・方法・理由を成果物に書かせる(発注者が次の業務で調査を発注する根拠になる)。
          </Callout>
        </Section>

        <div id="ex" className="scroll-mt-6">
          <Example u={u} />
        </div>
        <p className="mt-2 text-[14px] text-ink-dim">
          図B1.3-3 の初めの値は、例題の 3
          本のコア。採用の決め方を切り替えて、危険側になる場合を確かめられる。
        </p>
        <div id="cl" className="scroll-mt-6">
          <Checklist u={u} />
        </div>
        <UnitTail u={u} />

        <H2>関連する単元</H2>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
          <UnitLink id="A1-3" />
          <UnitLink id="A1-8" />
          <UnitLink id="A3-5" />
          <UnitLink id="B1-1" />
          <UnitLink id="B2-1" />
        </p>

        <H2 id="ref">参考資料</H2>
        <UL
          items={[
            <>
              日本建築防災協会:
              既存鉄筋コンクリート造建築物の耐震診断基準・同解説 —
              コンクリートの強度の採用の考え方(平均と標準偏差)
            </>,
            <>
              JIS A 1107: コンクリートからのコアの採取方法及び圧縮強度試験方法
            </>,
            <>
              土木学会: コンクリート標準示方書[維持管理編] —
              調査の結果を照査に使う考え方
            </>,
          ]}
        />
        <p className="mt-2 text-xs text-ink-dim">
          書誌は一般の資料で確かめたが、原典での確認はまだ。採用の決め方(平均 −
          標準偏差/2)は例で、適用する基準・本数・採取の位置で変わる。図の桁の寸法・荷重・単位体積重量は例の値。
        </p>
        <Foot />
        <Pager u={u} />
      </Workspace>
    </StructureProvider>
  );
}
