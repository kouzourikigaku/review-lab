import { Callout, Eq, P, Section, Table, Toc, UL } from '../doc/ui.tsx';
import { Term } from '../ui/glossary.tsx';
import { OVER_B32 } from '../ui/symbols.ts';
import { SymScope } from '../ui/Tex.tsx';
import { Checklist, Example, Foot, H2, Pager, UnitHead, UnitLink, UnitTail, byId } from '../pages/parts.tsx';
import { StructureProvider, Workspace } from './structure.tsx';
import { MeshCaseFig, FIND_B32 } from './caseB32.tsx';
import { MeshFig, OffsetFig } from './figsB32.tsx';

const u = byId['B3-2'];

function Sub({ children }: { children: string }) {
  return <h3 className="mt-6 text-[17px] font-bold">{children}</h3>;
}

export default function LessonB32() {
  return (
    <StructureProvider layers={{ surcharge: false, pipe: true }}>
    <Workspace head={<UnitHead u={u} />}>
    <SymScope over={OVER_B32}>
      <Toc
        items={[
          ['why', 'なぜ大事か'],
          ['case', '案件の FEM のメッシュ'],
          ['s1', 'はり・シェル・ソリッド要素'],
          ['s2', '節点・オフセット・剛域'],
          ['s3', 'メッシュの分割と収束'],
          ['s4', '対称・省略・局部のモデル'],
          ['ex', '例題'],
          ['cl', 'チェックリスト'],
          ['ref', '参考資料'],
        ]}
      />

      <Section id="why" title="なぜ大事か" lead="FEM の結果は、実物ではなくモデルの答えである。要素の種類・節点の位置・メッシュの細かさが挙動に合っていなければ、正しく解いても、実物と違う答えが出る。しかも結果の図はもっともらしく見えるので、モデルの図と入力を見ないと誤りに気づけない。">
        <P>
          この単元では、<Term id="elemType">要素の種類</Term>、<Term id="offsetRigid">オフセット・剛域</Term>、<Term id="meshConv">メッシュの収束</Term>、対称・省略の条件を照査する。どれも、計算書の結果の図ではなく、モデル図と入力データで確かめる。
        </P>
      </Section>

      <Section id="case" no="学習項目 1" title="案件の FEM の報告書で、要素とメッシュを確かめる">
        <Callout title="この単元の論点(3 行で)">
          ① 要素の<b>種類</b>が、見たい挙動(側壁の面外の曲げ)を表せるか。② 見たい所(開口の周り)の要素が、値の変化に追いつく<b>細かさ</b>か。③ 寸法を半分ずつ変えて、判定に使う量が<b>収束</b>したかを確かめ、増え続ける量(入隅の点)を判定に使っていないか。
        </Callout>
        <P>
          B3-1 と同じ、右の側壁の管の箱抜き(0.8 × 0.8 m)の周りを解いた解析報告書の、2 章のモデルを開く。左の列は、側壁の外面に要素の境を描いた物。
        </P>
        <MeshCaseFig />
        <Table head={['手順', '開く物', '比べる物', 'この報告書で見つかったこと']} rows={FIND_B32} />
        <P>
          色の図は、粗いメッシュでも細かいメッシュでも、もっともらしく見える。<b>寸法を変えた 3 つの結果の表</b>が無ければ、値がどれだけ動くかは分からない。学習項目 2 以降は、要素の種類・オフセット・収束・省略したモデルを、一般の例で説明する。
        </P>
      </Section>

      <Section id="s1" no="学習項目 2" title="はり・シェル・ソリッド要素">
        <P>
          要素は、見たい挙動を表せる自由度を持つものを選ぶ。はり要素は断面が平らなままの曲げ・軸力・ねじりを、シェル要素は板の面内と曲げを、ソリッド要素は 3 次元の応力を表す。
        </P>
        <Table
          head={['要素', '向く対象', '注意']}
          rows={[
            ['はり', '骨組・部材の断面力', '局部の応力・板の座屈は出ない。断面の変形(ゆがみ)も出ない'],
            ['シェル', '鋼の板・薄い壁・床版', '板厚の中央の面に置く。表・裏・中央の応力を区別する'],
            ['ソリッド', '厚い部材・接合部・基礎', '板厚の方向に要素が少ないと曲げを表せない(1 層では硬すぎる)'],
          ]}
        />
        <P>
          同じ要素でも、1 次(節点が角だけ)と 2 次(辺の中にも節点)で精度が違う。1 次のソリッド要素を曲げに使うと、細かくしないと硬すぎる答えが出る(せん断ロッキング)。要素の名前と次数を、ソフトの説明書と照らして確かめさせる。
        </P>
      </Section>

      <Section id="s2" no="学習項目 3" title="節点・オフセット・剛域">
        <P>
          はり・シェル要素は、断面の図心(シェルは板厚の中央)の線・面に置く。床版と鋼桁のように図心がずれている部材をつなぐときは、オフセット(剛な棒・節点の結合)で、図心の間の距離を入れる。入れないと、合成の効果が出ない。
        </P>
        <Eq tex={String.raw`I = I_g + I_c + \frac{A_g A_c}{A_g + A_c}\, e^2`} note="2 本の部材を一体にしたときの断面二次モーメント。e = 図心の間の距離。記号は押すと説明が出る。" />
        <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
  <summary className="cursor-pointer text-[15px] font-bold">一般の例の図: 合成桁のオフセットを開く</summary>
  <OffsetFig />
</details>
        <P>
          柱と梁の接合部の<Term id="offsetRigid">剛域</Term>も同じ考え方で、部材の太さの分だけ、曲がらない部分を入れる。剛域を入れないとスパンが長く柔らかい答えに、入れすぎると硬い答えになる。
        </P>
      </Section>

      <Section id="s3" no="学習項目 4" title="メッシュの分割と収束">
        <P>
          要素を細かくしていくと、答えはある値に近づく(収束する)。粗い・中くらい・細かいの 3 つで解き、見たい量が変わらなくなったかを確かめる。寸法を半分ずつにした 3 つの結果があれば、収束の速さと、寸法 0 の値(外挿値)を見積もれる。
        </P>
        <Eq tex={String.raw`\text{収束の次数} = \log_2 \frac{\text{中} - \text{粗}}{\text{細} - \text{中}},\qquad \text{外挿値} = \text{細} + \frac{\text{細} - \text{中}}{2^{\text{次数}} - 1}`} note="要素の寸法を半分ずつにした 3 つの結果から求める(リチャードソンの外挿)。" />
        <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
  <summary className="cursor-pointer text-[15px] font-bold">一般の例の図: メッシュの分割と収束を開く</summary>
  <MeshFig />
</details>
        <P>
          収束しない量もある。入隅(直角の内側の角)・荷重の点・支点の点では、弾性の解そのものが無限大になる(<Term id="singularity">特異点</Term>)。細かくするほど値が増え続けるので、その点の値で照査してはいけない。少し離れた位置の値、断面力に積分した値、基準の定める評価の方法を使わせる。
        </P>
      </Section>

      <Section id="s4" no="学習項目 5" title="対称・省略・局部のモデル">
        <P>
          対称の条件で半分・4 分の 1 のモデルにできるのは、形・支え・荷重・変形の形まで対称なときだけ。座屈・振動では、対称でないモード(ねじれ・横の揺れ)が先に出ることがあり、対称のモデルでは見落とす。
        </P>
        <Sub>レビューでの使い方</Sub>
        <Callout title="粗いモデルと細かいモデルで、主要な結果を並べさせる">
          変位・反力・断面力・照査に使う応力を、2〜3 のメッシュで表にさせる。変位と反力が合っていて応力だけ大きく違う所は、特異点か、メッシュが足りない所。
        </Callout>
        <Sub>よくある誤り</Sub>
        <UL
          items={[
            '入隅・荷重の点のピークの応力で照査している',
            '床版と桁を同じ線に置き、合成の剛性が出ていない',
            '厚い部材をソリッド要素 1 層で表し、曲げが硬すぎる',
            '対称のモデルで、対称でない座屈モードを見落とす',
          ]}
        />
      </Section>

      <div id="ex" className="scroll-mt-6">
        <Example u={u} />
      </div>
      <p className="mt-2 text-[14px] text-ink-dim">図B3.2-3 の紺の点が例題の 3 つの結果。</p>
      <div id="cl" className="scroll-mt-6">
        <Checklist u={u} />
      </div>
      <UnitTail u={u} />

      <H2>関連する単元</H2>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
        <UnitLink id="B3-1" />
        <UnitLink id="B3-4" />
        <UnitLink id="B3-9" />
      </p>

      <H2 id="ref">参考資料</H2>
      <UL
        items={[
          <>ASME V&V 20: Standard for Verification and Validation in Computational Fluid Dynamics and Heat Transfer — 格子の収束の評価(リチャードソンの外挿)の考え方</>,
          <>NAFEMS: How to Do Finite Element Analysis — 要素の選び方・メッシュの収束・特異点の扱い</>,
        ]}
      />
      <p className="mt-2 text-xs text-ink-dim">
        書誌は一般の資料で確かめたが、原典での確認はまだ。図のメッシュの結果は説明用の仮の数値、合成桁の寸法は例の値。
      </p>
      <Foot />
      <Pager u={u} />
    </SymScope>
    </Workspace>
    </StructureProvider>
  );
}
