import { Callout, Eq, P, Section, Table, Toc, UL } from '../doc/ui.tsx';
import { Term } from '../ui/glossary.tsx';
import { OVER_B31 } from '../ui/symbols.ts';
import { SymScope } from '../ui/Tex.tsx';
import { Checklist, Example, Foot, H2, Pager, UnitHead, UnitLink, UnitTail, byId } from '../pages/parts.tsx';
import { StructureProvider, Workspace } from './structure.tsx';
import { FemPurposeFig, FIND_B31 } from './caseB31.tsx';
import { CutFig, MethodFig } from './figsB31.tsx';

const u = byId['B3-1'];

function Sub({ children }: { children: string }) {
  return <h3 className="mt-6 text-[17px] font-bold">{children}</h3>;
}

export default function LessonB31() {
  return (
    <StructureProvider layers={{ surcharge: false, pipe: true }}>
    <Workspace head={<UnitHead u={u} />}>
    <SymScope over={OVER_B31}>
      <Toc
        items={[
          ['why', 'なぜ大事か'],
          ['case', '案件の FEM の目的'],
          ['s1', '解析の目的と評価の指標'],
          ['s2', '手計算・骨組解析・FEM の使い分け'],
          ['s3', '解析の範囲と省略する範囲'],
          ['s4', '期待する精度'],
          ['s5', '成果物として求める物'],
          ['ex', '例題'],
          ['cl', 'チェックリスト'],
          ['ref', '参考資料'],
        ]}
      />

      <Section id="why" title="なぜ大事か" lead="FEM は、形や支え方が複雑な部分の応力・変形を求められる強い道具だが、問いがはっきりしないまま使うと、色のきれいな図が並ぶだけで、何を確かめたのか分からない成果物になる。発注者が最初に決めるのは、解析で答える問いと、その答えをどの基準で判定するかである。">
        <P>
          この単元では、解析を始める前に<Term id="analysisPlan">解析計画書</Term>で、目的・手法・範囲・精度・成果物を合意する考え方を学ぶ。合意がないと、結果が出てから「その解析では判定できない」「再現できない」と分かり、手戻りが大きい。
        </P>
        <Table
          head={['決めること', '決めないと起こること']}
          rows={[
            ['問いと判定の基準', '結果の応力を、どの照査式で判定するか決まらない'],
            ['手法(要素・非線形)', '過剰に詳しいモデル、または足りないモデルになる'],
            ['範囲と省略', '切り出した境界の影響が、見たい点に残る'],
            ['成果物', '第三者が再現・検算できない'],
          ]}
        />
      </Section>

      <Section id="case" no="学習項目 1" title="案件の FEM の報告書で、問いと答えを確かめる">
        <Callout title="この単元の論点(3 行で)">
          ① 目的が「何を・どの量で・どの基準で確かめる」の形か。仕様書の求めに合うか。② 骨組の計算では<b>足りない理由</b>と、FEM で解く<b>範囲</b>が書かれているか。③ 結果を<b>骨組・手計算の目安と並べ</b>、結論が判定(量・基準・OK/NG)になっているか。
        </Callout>
        <P>
          B シリーズで通して使う案件(道路の下を横断する 1 連の RC ボックスカルバート、架空)では、右の側壁を管が貫き、0.8 × 0.8 m の箱抜きがある。その周りを FEM で解いた解析報告書を開く。比べる骨組は、B2 で直した計算書 3 章の物。
        </P>
        <FemPurposeFig />
        <Table head={['手順', '開く物', '比べる物', 'この報告書で見つかったこと']} rows={FIND_B31} />
        <P>
          目的が決まらないまま解くと、どの値を取り出して何と比べるかも決まらず、誤ったモデルの小さな値が「問題ない」の根拠になってしまう。<b>FEM の前に、問い・判定の量・比べる目安を決めさせる</b>。要素の細かさ(<a href="#B3-2" className="font-bold text-comp underline">B3-2</a>)・支え方(<a href="#B3-3" className="font-bold text-comp underline">B3-3</a>)・取り出す値(<a href="#B3-4" className="font-bold text-comp underline">B3-4</a>)は、続く単元で同じ報告書を確かめる。学習項目 2 以降は、手法の選び方・切り出す範囲・精度・成果物を、一般の例で説明する。
        </P>
      </Section>

      <Section id="s1" no="学習項目 2" title="解析の目的と評価の指標">
        <P>
          目的は「〜を確かめる」の形で、確かめる部位と現象(降伏・座屈・ひび割れ・変位)まで書かせる。評価の指標は、どの基準のどの照査に使う量か(局部の応力か、断面力か、耐力か、変位か)を決める。指標が決まれば、取り出す結果と、要素・メッシュに求める細かさも決まる。
        </P>
        <UL
          items={[
            '何を確かめるか(部位・現象)',
            'どの量で、どの基準の照査式で判定するか',
            '結果を、どの判断(設計の採否・補強の要否)に使うか',
          ]}
        />
      </Section>

      <Section id="s2" no="学習項目 3" title="手計算・骨組解析・FEM の使い分け">
        <P>
          断面力で判定でき、基準の式がそのまま使えるなら、手計算・骨組解析で足りる。部材の中の応力の分布、板の座屈、接触・降伏の後の挙動を見るときに、シェル・ソリッド要素の FEM が要る。FEM を使う提案には、手計算・骨組解析では足りない理由を書かせる。
        </P>
        <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
  <summary className="cursor-pointer text-[15px] font-bold">一般の例の図: 問いから手法を選ぶを開く</summary>
  <MethodFig />
</details>
        <P>
          FEM で求めた量も、判定は基準の式・設計曲線で行うことが多い。たとえば座屈は、固有値の倍率をそのまま耐力にせず、設計曲線か初期不整を入れた解析で判定する(<UnitLink id="B3-6" />)。
        </P>
      </Section>

      <Section id="s3" no="学習項目 4" title="解析の範囲と省略する範囲">
        <P>
          構造全体を細かい要素で解くことは少なく、見たい部分を<Term id="cutRegion">切り出し</Term>、切った境界に骨組解析の断面力・変位を与える。切った境界の近くは、境界の与え方の影響で応力が乱れる。乱れは、境界から離れるほど小さくなる(サン・ブナンの原理)。
        </P>
        <Eq tex={String.raw`\frac{\Delta\sigma(x)}{\Delta\sigma(0)} \approx \exp\left(-\frac{\pi x}{h}\right)`} note="境界の乱れが、境界から x 離れた所に残る割合の目安(帯板の減衰を安全側に丸めた形)。h = 桁高。記号は押すと説明が出る。" />
        <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
  <summary className="cursor-pointer text-[15px] font-bold">一般の例の図: 切り出す範囲と境界の乱れを開く</summary>
  <CutFig />
</details>
        <P>
          切り出しの長さは、見たい点から桁高の 1 倍程度以上を目安とし、長さを変えた感度で、見たい量が変わらないことを確かめさせる。省略した部材(付属物・二次部材)の質量・剛性の扱いも、計画書に書かせる。
        </P>
      </Section>

      <Section id="s4" no="学習項目 5" title="期待する精度">
        <P>
          精度は、判定の余裕との関係で決める。照査値が 0.5 なら 10% の誤差は結論を変えないが、0.95 なら変える。メッシュの収束(<UnitLink id="B3-2" />)、境界条件の感度(<UnitLink id="B3-3" />)、材料の値の幅(<UnitLink id="B3-9" />)を、どこまで確かめるかを、余裕に応じて決めておく。
        </P>
        <Callout title="精度は「何桁出るか」ではない">
          ソフトは何桁でも数字を出すが、モデル化(境界・材料・荷重)の誤差のほうがずっと大きい。結果の数字の桁ではなく、モデル化の仮定を変えたときの結果の幅で、精度を語らせる。
        </Callout>
      </Section>

      <Section id="s5" no="学習項目 6" title="発注時に成果物として求める物">
        <P>
          第三者が<Term id="reproduce">再現</Term>・検算できることを、成果物の条件にする。仕様書に書いていない物は、後から出してもらえないことが多い。
        </P>
        <Table
          head={['成果物', '何に使うか']}
          rows={[
            ['入力データ(ファイル)', '再計算・別のソフトでの検算'],
            ['ソフトの名前と版', '版による結果の違い・既知の不具合の確認'],
            ['計算のログ(警告・収束の記録)', '警告の見落とし・収束しなかった段の確認'],
            ['メッシュ図・境界条件の図', 'モデル化の照査(B3-2・B3-3)'],
            ['荷重と反力の釣り合い', '荷重の入れ漏れ・単位の誤りの確認'],
            ['手計算・単純なモデルとの比較', '検証(B3-9)'],
            ['再現の手順', '担当が変わっても、同じ結果を出せること'],
          ]}
        />
        <Sub>よくある誤り</Sub>
        <UL
          items={[
            '問い(何を、どの基準で判定するか)がないまま、解析が始まる',
            '切り出した境界の近くの応力で照査している',
            '成果物がコンター図と結論だけで、入力データ・ソフトの版がない',
          ]}
        />
      </Section>

      <div id="ex" className="scroll-mt-6">
        <Example u={u} />
      </div>
      <p className="mt-2 text-[14px] text-ink-dim">図B3.1-2 の初めの状態が例題の答え(局部・座屈・非線形を見る、基準の想定の外)。</p>
      <div id="cl" className="scroll-mt-6">
        <Checklist u={u} />
      </div>
      <UnitTail u={u} />

      <H2>関連する単元</H2>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
        <UnitLink id="B1-1" />
        <UnitLink id="B3-2" />
        <UnitLink id="B3-3" />
        <UnitLink id="B3-6" />
        <UnitLink id="B3-9" />
      </p>

      <H2 id="ref">参考資料</H2>
      <UL
        items={[
          <>土木学会: 構造工学シリーズ — 構造物の有限要素解析の品質(モデル化・検証・妥当性確認)に関する資料</>,
          <>ASME V&V 10: Guide for Verification and Validation in Computational Solid Mechanics — 計算力学の検証と妥当性確認の考え方</>,
        ]}
      />
      <p className="mt-2 text-xs text-ink-dim">
        書誌は一般の資料で確かめたが、原典での確認はまだ。図の問いと手法の対応、桁高、減衰の形は説明のための簡略な例。
      </p>
      <Foot />
      <Pager u={u} />
    </SymScope>
    </Workspace>
    </StructureProvider>
  );
}
