import { Callout, Eq, P, Section, Table, Toc, UL } from '../doc/ui.tsx';
import { Term } from '../ui/glossary.tsx';
import { OVER_B33 } from '../ui/symbols.ts';
import { SymScope } from '../ui/Tex.tsx';
import { Checklist, Example, Foot, H2, Pager, UnitHead, UnitLink, UnitTail, byId } from '../pages/parts.tsx';
import { StructureProvider, Workspace } from './structure.tsx';
import { SupportFig, FIND_B33 } from './caseB33.tsx';
import { SpringFig, ThermFig } from './figsB33.tsx';

const u = byId['B3-3'];

function Sub({ children }: { children: string }) {
  return <h3 className="mt-6 text-[17px] font-bold">{children}</h3>;
}

export default function LessonB33() {
  return (
    <StructureProvider layers={{ surcharge: false, pipe: false }}>
    <Workspace head={<UnitHead u={u} />}>
    <SymScope over={OVER_B33}>
      <Toc
        items={[
          ['why', 'なぜ大事か'],
          ['case', '案件の FEM の支え方'],
          ['s1', '固定・ピン・ばね・支承'],
          ['s2', '接触・摩擦・すべり・離れ'],
          ['s3', '分布荷重・集中荷重・初期応力'],
          ['s4', '拘束のしすぎ・剛体の動き'],
          ['ex', '例題'],
          ['cl', 'チェックリスト'],
          ['ref', '参考資料'],
        ]}
      />

      <Section id="why" title="なぜ大事か" lead="境界条件は、モデルの外の世界(支承・地盤・隣の部材)を、少数の拘束とばねに置き換えたものである。置き換えが実物と違えば、要素やメッシュがどれほど正しくても、力の流れそのものが違う答えになる。">
        <P>
          この単元では、支点の拘束・<Term id="springSupport">ばね支点</Term>・<Term id="contact">接触</Term>・荷重の入れ方と、<Term id="overConstraint">拘束のしすぎ</Term>を照査する。境界条件の図と反力の一覧が、照査の主な資料になる。
        </P>
      </Section>

      <Section id="case" no="学習項目 1" title="案件の FEM の報告書で、底版の下の支え方を確かめる">
        <Callout title="この単元の論点(3 行で)">
          ① 支え方が実物を表しているか(地盤の上の箱を「固定」にしていないか)。② 支えの値(地盤のばね)が<b>調査の結果</b>から出ているか。③ 支えの近くの曲げと<b>反力の分布</b>を骨組と並べ、地盤が引っ張る所が無いか。
        </Callout>
        <P>
          B3-1・B3-2 と同じ解析報告書の、2.4 の境界条件と 3.3 の結果を開く。比べる物は、土質調査報告書(<a href="#B1-3" className="font-bold text-comp underline">B1-3</a>)と、B2 で直した計算書 3 章の骨組。
        </P>
        <SupportFig />
        <Table head={['手順', '開く物', '比べる物', 'この報告書で見つかったこと']} rows={FIND_B33} />
        <P>
          反力の合計が荷重と釣り合っていても、支え方の誤りは見つからない。<b>分布</b>と、<b>支えの近くの部材の曲げ</b>を、骨組・手計算の目安と並べて初めて分かる。学習項目 2 以降は、支え・接触・荷重の入れ方・拘束のしすぎを、一般の例で説明する。
        </P>
      </Section>

      <Section id="s1" no="学習項目 2" title="固定・ピン・ばね・支承">
        <P>
          実物の支えは、完全な固定でも完全なピンでもないことが多い。ボルトの接合・ゴムの支承・基礎の回転は、その中間のばねで表す。中間の支えを片方の極端だけで解くと、ある部位で危険側になる。
        </P>
        <Eq tex={String.raw`M_e = \frac{w L^2}{12}\cdot\frac{k L}{k L + 2 EI}`} note="両端に同じ回転ばね k がある梁の、等分布荷重による端の曲げ。k = 0 でピン、k = ∞ で固定。記号は押すと説明が出る。" />
        <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
  <summary className="cursor-pointer text-[15px] font-bold">一般の例の図: 支えの硬さで曲げが変わるを開く</summary>
  <SpringFig />
</details>
        <P>
          ばねの値には根拠(支承の試験値・基礎の地盤ばね・接合部の剛性の式)を求める。根拠が弱いなら、両方の極端で解いて結果を挟ませる。
        </P>
      </Section>

      <Section id="s2" no="学習項目 3" title="接触・摩擦・すべり・離れ">
        <P>
          基礎と地盤、支承と桁、部材の重なりなど、押されれば力を伝え、引かれれば離れる所は、接触でモデル化しないと、引張を伝える(実物より強い)モデルになる。接触は非線形なので、荷重の段ごとの収束(<UnitLink id="B3-5" />)も確かめる。
        </P>
        <Table
          head={['実物', 'モデルでの扱い', '確かめること']}
          rows={[
            ['直接基礎の底面', '圧縮だけ伝える接触・ばね', '浮き上がりの範囲、底面の反力の分布'],
            ['可動の支承', '水平に動ける・摩擦', '摩擦係数と、動く向きの拘束'],
            ['重ね継手・当て板', '接触・摩擦・ボルト', 'すべりの前と後で、力の伝わり方が変わるか'],
          ]}
        />
      </Section>

      <Section id="s3" no="学習項目 4" title="分布荷重・集中荷重・初期応力">
        <P>
          集中荷重を 1 つの節点に入れると、その点の応力は特異点になり、収束しない(<UnitLink id="B3-2" />)。実物の載荷の面積に分布させて入れる。荷重の位置・向き・大きさは、荷重と反力の釣り合いの表で確かめる。
        </P>
        <P>
          施工の段階で生じる応力(架設の順序・プレストレス・溶接)は、初期応力として入れるか、段階の解析で求める。完成系だけのモデルに、架設の段階の応力が入っているかを確かめる。
        </P>
      </Section>

      <Section id="s4" no="学習項目 5" title="拘束のしすぎ・剛体の動き">
        <P>
          温度・乾燥収縮・クリープ・支点の沈下のように、変形で生じる力は、拘束の強さに比例する。実物が動ける所を止めると、解析の中にしかない応力が出る。
        </P>
        <Eq tex={String.raw`N = \frac{E A\,\alpha\,\Delta T}{1 + 2 E A/(K L)}`} note="両端に同じ水平ばね K がある梁の、温度の変化による軸力。K = ∞ で両端を止めた場合。" />
        <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
  <summary className="cursor-pointer text-[15px] font-bold">一般の例の図: 拘束のしすぎと温度の力を開く</summary>
  <ThermFig />
</details>
        <P>
          逆に、拘束が足りないと、モデルが剛体として動けてしまい、解けない(特異な剛性の行列)か、警告を出して不自然な値を返す。計算のログの警告と、反力の合計が荷重と釣り合っているかを確かめさせる。
        </P>
        <Sub>レビューでの使い方</Sub>
        <Callout title="境界条件を変えた感度を求める">
          支点の拘束・ばねの値を、根拠の幅の両端で振った結果を表にさせる。照査値が大きく変わる所は、境界条件の根拠を詳しく確かめる(<UnitLink id="B3-9" />)。
        </Callout>
        <Sub>よくある誤り</Sub>
        <UL
          items={[
            '可動の支承を固定で表し、温度で大きな軸力・反力が出ている',
            '基礎の底面に引張を伝え、浮き上がりを見落とす',
            '集中荷重を 1 つの節点に入れ、その点の応力で照査している',
            '中間の支えを、片方の極端(固定かピン)だけで解いている',
          ]}
        />
      </Section>

      <div id="ex" className="scroll-mt-6">
        <Example u={u} />
      </div>
      <p className="mt-2 text-[14px] text-ink-dim">図B3.3-2 の両端(ピン・固定)が例題の 2 つの場合。</p>
      <div id="cl" className="scroll-mt-6">
        <Checklist u={u} />
      </div>
      <UnitTail u={u} />

      <H2>関連する単元</H2>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
        <UnitLink id="A1-1" />
        <UnitLink id="B3-2" />
        <UnitLink id="B3-5" />
        <UnitLink id="B3-8" />
        <UnitLink id="B3-9" />
      </p>

      <H2 id="ref">参考資料</H2>
      <UL
        items={[
          <>日本道路協会: 道路橋支承便覧 — 支承の形式と、可動・固定の条件</>,
          <>NAFEMS: How to Do Finite Element Analysis — 境界条件・接触・剛体の動きの扱い</>,
        ]}
      />
      <p className="mt-2 text-xs text-ink-dim">
        書誌は一般の資料で確かめたが、原典での確認はまだ。図の曲げ剛性・軸の剛性・線膨張係数・ばねの範囲は例の値。
      </p>
      <Foot />
      <Pager u={u} />
    </SymScope>
    </Workspace>
    </StructureProvider>
  );
}
