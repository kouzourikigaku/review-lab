import { Callout, P, Section, Table, Toc, UL } from '../doc/ui.tsx';
import { Term } from '../ui/glossary.tsx';
import { Checklist, Example, Foot, H2, Pager, UnitHead, UnitLink, UnitTail, byId } from '../pages/parts.tsx';
import { StructureProvider, Workspace } from './structure.tsx';
import { FIND_B39, VerifyCaseFig } from './caseB39.tsx';
import { SensFig, TornadoFig } from './figsB39.tsx';

const u = byId['B3-9'];

function Sub({ children }: { children: string }) {
  return <h3 className="mt-6 text-[17px] font-bold">{children}</h3>;
}

export default function LessonB39() {
  return (
    <StructureProvider layers={{ surcharge: false, pipe: false }}>
    <Workspace head={<UnitHead u={u} />}>
      <Toc
        items={[
          ['why', 'なぜ大事か'],
          ['case', '案件の検算と感度'],
          ['s1', '検算・ベンチマーク'],
          ['s2', 'メッシュの収束'],
          ['s3', 'パラメータの感度'],
          ['s4', 'ほかの手法・実測との比較'],
          ['ex', '例題'],
          ['cl', 'チェックリスト'],
          ['ref', '参考資料'],
        ]}
      />

      <Section id="why" title="なぜ大事か" lead="解析の結果を判断に使うには、二つのことを示す必要がある。モデルが意図どおりに作られ、正しく解かれていること(検証)と、そのモデルが目的に対して実物を十分に表していること(妥当性確認)。さらに、値の分からないパラメータが結論をどれだけ左右するか(感度)を示して、はじめて「この結論は信頼できる」と言える。">
        <P>
          この単元では、<Term id="vnv">検証と妥当性確認</Term>、メッシュの収束、<Term id="sensitivity">感度</Term>、実測・既往の結果との比較を、B-3 の締めくくりとしてまとめる。
        </P>
        <Table
          head={['問い', '方法']}
          rows={[
            ['正しく解いているか(検証)', '手計算・理論解・単純なモデル・ベンチマークとの比較、メッシュの収束'],
            ['正しいモデルか(妥当性確認)', '実測・実験・既往の解析・類似の構造との比較'],
            ['結論は揺らがないか(感度)', '不確かなパラメータを幅の両端で振る'],
          ]}
        />
      </Section>

      <Section id="case" no="学習項目 1" title="案件の解析報告書で、検算と感度を確かめる">
        <Callout title="この単元の論点(3 行で)">
          ① 釣り合いの検算は、解けたかの確かめで、<b>モデルの誤りは見つけられない</b>。② <b>別の方法(骨組の計算)と着目点の値を比べた表</b>があるか。③ 値のよく分からない入力(地盤のばね)を<b>振って</b>、判定が変わる量・大きく動く量を見分けたか。
        </Callout>
        <P>
          B3-1〜B3-5 で開いた解析報告書の、最後の章(検算)を開く。この章があれば、B3-3 の支え方の誤りは、報告書を受け取る前に設計者が見つけられた。
        </P>
        <VerifyCaseFig />
        <Table head={['手順', '開く物', '比べる物', 'この報告書で見つかったこと']} rows={FIND_B39} />
        <P>
          検算・照合・感度は、解析の答えを判断に使えるかを決める最後の確かめ。学習項目 2 以降は、一般の例で、ベンチマーク・収束・感度・ほかの手法との比べ方を見る。
        </P>
      </Section>

      <Section id="s1" no="学習項目 2" title="検算・ベンチマーク">
        <P>
          反力の合計と荷重の釣り合い、単純な部分の手計算(単純梁の曲げ・軸力・たわみ)との比較は、どの解析にも求める。理論解のある問題(片持ち梁・円孔の板・オイラーの柱)を同じソフト・同じ要素で解き、要素の性能を確かめるのがベンチマークである。
        </P>
      </Section>

      <Section id="s2" no="学習項目 3" title="メッシュの収束">
        <P>
          メッシュの収束は、照査に使う量について確かめる(<UnitLink id="B3-2" />)。変位が収束していても、局部の応力は収束していないことがある。特異点の値は、収束を求めるのではなく、評価の方法を変える。
        </P>
      </Section>

      <Section id="s3" no="学習項目 4" title="パラメータの感度">
        <P>
          地盤ばね・材料の強度・支点の拘束・減衰など、値に幅のあるパラメータを、根拠の幅の両端で振って解く。照査値が 1.0 を超える条件があれば、その条件が起こりうるかを確かめる。
        </P>
        <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
  <summary className="cursor-pointer text-[15px] font-bold">一般の例の図: 地盤ばねの感度を開く</summary>
  <SensFig />
</details>
        <P>
          複数のパラメータを並べて比べるには、トルネード図(パラメータごとの結果の幅を、幅の大きい順に並べた図)が便利である。上にあるパラメータほど、根拠を詳しく確かめる。
        </P>
        <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
  <summary className="cursor-pointer text-[15px] font-bold">一般の例の図: トルネード図を開く</summary>
  <TornadoFig />
</details>
      </Section>

      <Section id="s4" no="学習項目 5" title="ほかの手法・実測・既往の結果との比較">
        <P>
          同じ構造を別の手法(骨組解析・簡易式)や別のソフトで解いた結果、実測(固有振動数・たわみ・ひずみ)、既往の解析・類似の構造の結果と比べる。違いがあれば、その理由を説明させる。説明できない違いは、モデルの誤りの手がかりになる。
        </P>
        <Sub>レビューでの使い方</Sub>
        <Callout title="結論の文に、不確かさの扱いを書かせる">
          「基本値で 0.85、OK」ではなく、「ばねの値が基本値の 0.57 倍以上であれば OK。地盤調査から幅は 0.7〜1.5 倍で、その範囲で OK」のように、不確かさと結論の関係を書かせる。
        </Callout>
        <Sub>よくある誤り</Sub>
        <UL
          items={[
            '検証(手計算との比較)がなく、結果の図と結論だけ',
            '感度を振っているが、振る幅の根拠がない',
            '合否が入れ替わる条件があるのに、基本値の結果だけを報告している',
            '実測と違う理由を説明せず、パラメータを合わせて一致させている',
          ]}
        />
      </Section>

      <div id="ex" className="scroll-mt-6">
        <Example u={u} />
      </div>
      <p className="mt-2 text-[14px] text-ink-dim">図B3.9-2 の紺の点が例題の 3 つの結果。</p>
      <div id="cl" className="scroll-mt-6">
        <Checklist u={u} />
      </div>
      <UnitTail u={u} />

      <H2>関連する単元</H2>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
        <UnitLink id="B3-1" />
        <UnitLink id="B3-2" />
        <UnitLink id="B3-3" />
        <UnitLink id="B3-8" />
        <UnitLink id="C1" />
      </p>

      <H2 id="ref">参考資料</H2>
      <UL
        items={[
          <>ASME V&V 10: Guide for Verification and Validation in Computational Solid Mechanics — 検証と妥当性確認の考え方</>,
          <>NAFEMS: Benchmark Tests — 要素・ソフトの性能を確かめる標準の問題</>,
        ]}
      />
      <p className="mt-2 text-xs text-ink-dim">
        書誌は一般の資料で確かめたが、原典での確認はまだ。図の照査値・パラメータの幅は説明用の仮の数値。
      </p>
      <Foot />
      <Pager u={u} />
    </Workspace>
    </StructureProvider>
  );
}
