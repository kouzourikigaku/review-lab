import { Callout, Eq, P, Section, Table, Toc, UL } from '../doc/ui.tsx';
import { Term } from '../ui/glossary.tsx';
import { OVER_B23 } from '../ui/symbols.ts';
import { SymScope } from '../ui/Tex.tsx';
import { Checklist, Example, Foot, H2, Pager, UnitHead, UnitLink, UnitTail, byId } from '../pages/parts.tsx';
import { BalanceFig, BeamFig } from './figsB23.tsx';

const u = byId['B2-3'];

function Sub({ children }: { children: string }) {
  return <h3 className="mt-6 text-[17px] font-bold">{children}</h3>;
}

export default function LessonB23() {
  return (
    <SymScope over={OVER_B23}>
      <UnitHead u={u} />
      <Toc
        items={[
          ['why', 'なぜ大事か'],
          ['s1', '入力データとモデル図'],
          ['s2', '反力・断面力・変形'],
          ['s3', '最大値と発生位置'],
          ['s4', 'エラー・警告・収束の情報'],
          ['ex', '例題'],
          ['cl', 'チェックリスト'],
          ['ref', '参考資料'],
        ]}
      />

      <Section id="why" title="なぜ大事か" lead="電算の計算書は数百ページになり、全部を読むことはできない。しかし、入力から判定までの 1 本の筋を追い、釣り合いと形を確かめれば、計算全体の信頼の土台が確かめられる。土台が崩れていれば、ほかの出力を読む意味がない。">
        <P>
          この単元では、代表的な荷重のケースを 1 つ選び、<b>入力 → モデル図 → 釣り合い → 変形図と断面力図 → 最大値 → 判定</b>の順に追った記録(追跡の記録)を作る。概算の道具は <UnitLink id="B2-2" /> で学んだ。
        </P>
        <Table
          head={['手順', '見ること', '見つかる誤りの例']}
          rows={[
            ['入力', '節点・部材・断面・荷重を図面と照合', '寸法・断面・荷重の値の誤り'],
            ['モデル図', '支点の条件・部材のつながり', '固定とピンの取り違い・つながっていない部材'],
            ['釣り合い', '荷重の合計 = 反力の合計', '荷重の入れ忘れ・向きの誤り'],
            ['形', '変形図と断面力図が力学的に自然か', '支点の条件・剛性の誤り'],
            ['最大値', '発生位置が自然か', '載せ方・荷重の位置の誤り'],
          ]}
        />
      </Section>

      <Section id="s1" no="学習項目 1" title="入力データとモデル図">
        <P>
          入力のデータ(節点の座標・部材・断面の性質・材料・支点・荷重)は、図面と照合する。全部の照合が難しければ、主要な部材と、判定の余裕が小さい部材を選んで照合する。モデル図(部材と支点を描いた図)を計算書に必ず入れさせる。
        </P>
        <UL
          items={[
            '節点の座標・部材の長さが図面と合うか(単位の m と mm)',
            '断面の性質(断面積・断面二次モーメント)が、図面の断面から再計算した値と合うか',
            '支点の条件(固定・ピン・ローラー・ばね)が、構造の実際と設計の考え方に合うか',
            '部材の端の条件(剛接合・ピン接合)が、図面の接合の詳細と合うか',
          ]}
        />
      </Section>

      <Section id="s2" no="学習項目 2" title="反力・断面力・変形">
        <P>
          出力で最初に見るのは<Term id="equilCheck">釣り合い</Term>である。荷重のケースごとに、入力した荷重の合計と、反力の合計を比べる。合わなければ、ほかの出力を信用しない。
        </P>
        <Eq tex={String.raw`\sum P = \sum R`} note="鉛直の釣り合い(水平・回転も同じように確かめる)。P = 入力した荷重、R = 支点の反力。記号は押すと説明が出る。" />
        <BalanceFig />
        <P>
          次に、<Term id="deformShape">変形図と断面力図</Term>の形を見る。固定端では変形図の傾きが 0 で、負の曲げが出る。ピンでは曲げが 0。曲げの符号が変わる所(反曲点)で、変形図の曲がりの向きが変わる。支点の条件の入力の誤りは、形を見ればすぐ分かる。
        </P>
        <Eq tex={String.raw`M = -\frac{w L^2}{8} + \frac{5 w L}{8} x - \frac{w x^2}{2},\qquad \max v \approx \frac{w L^4}{185 EI}`} note="一端固定・他端ピンの梁の等分布荷重(x は固定端から)。単純梁なら M = wx(L − x)/2、最大のたわみ 5wL⁴/(384EI)。記号は押すと説明が出る。" />
        <BeamFig />
      </Section>

      <Section id="s3" no="学習項目 3" title="最大値と発生位置">
        <P>
          判定に使う最大値が、力学的に自然な位置に出ているかを見る。一端固定・他端ピンの梁の正の曲げの最大は 5L/8(中央ではない)、片持梁の曲げの最大は根元、連続桁の負の曲げの最大は中間支点。不自然な位置に最大があれば、荷重の位置・載せ方・支点の条件を疑う。
        </P>
        <Table
          head={['見ること', '自然な姿の例']}
          rows={[
            ['曲げの最大', '支点の上(負)、径間の中(正)。集中荷重の下'],
            ['せん断の最大', '支点のそば'],
            ['たわみの最大', '径間の中央付近、片持梁の先端'],
            ['軸力', '下の層の柱ほど大きい'],
          ]}
        />
      </Section>

      <Section id="s4" no="学習項目 4" title="エラー・警告・収束の情報">
        <P>
          電算は、計算の異常を<Term id="warnMsg">エラー・警告</Term>で知らせる。「不安定(剛性が特異)」「部材の長さが 0」「収束しない」などの警告は、結果がもっともらしく見えても無視しない。非線形の計算では、収束の判定と繰り返しの回数を確かめる(<UnitLink id="B3-5" />)。
        </P>
        <Sub>レビューでの使い方</Sub>
        <Callout title="警告の一覧と、その扱いを計算書に書かせる">
          出た警告をすべて一覧にさせ、それぞれ無害と判断した理由か、直した内容を書かせる。警告の出力を計算書から省いていないかも確かめる(出力の全体のページ数・ログの有無)。
        </Callout>
        <Callout tone="check" title="追跡の記録を 1 本作る">
          代表的なケース 1 つについて、入力の値 → 出力の値 → 判定の値を、ページを示しながら 1 本の筋で追った記録を作る。筋が途切れる所(どの出力から判定の値を取ったか分からない)が、説明を求める所になる。
        </Callout>
      </Section>

      <div id="ex" className="scroll-mt-6">
        <Example u={u} />
      </div>
      <p className="mt-2 text-[14px] text-ink-dim">図B2.3-1 の初めの状態が例題(荷重 4,000 kN・反力 3,640 kN)。荷重の項目を外して、差の 360 kN と一致する項目を探せる。</p>
      <div id="cl" className="scroll-mt-6">
        <Checklist u={u} />
      </div>
      <UnitTail u={u} />

      <H2>関連する単元</H2>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
        <UnitLink id="A1-1" />
        <UnitLink id="B2-2" />
        <UnitLink id="B3-3" />
        <UnitLink id="B3-4" />
        <UnitLink id="B3-9" />
      </p>

      <H2 id="ref">参考資料</H2>
      <UL
        items={[
          <>構造力学の教科書 — 一端固定・他端ピンの梁の公式(固定端の曲げ wL²/8、たわみの最大 ≒ wL⁴/185EI)</>,
          <>使っている構造解析のソフトの使用説明書 — 警告の意味と、支点・部材の端の条件の指定</>,
        ]}
      />
      <p className="mt-2 text-xs text-ink-dim">公式は一般の教科書の範囲。図の荷重の項目・反力・梁の寸法と剛性は架空の例。</p>
      <Foot />
      <Pager u={u} />
    </SymScope>
  );
}
