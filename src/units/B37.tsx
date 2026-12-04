import { Callout, Eq, P, Section, Table, Toc, UL } from '../doc/ui.tsx';
import { Term } from '../ui/glossary.tsx';
import { OVER_B37 } from '../ui/symbols.ts';
import { SymScope } from '../ui/Tex.tsx';
import { Checklist, Example, Foot, H2, Pager, UnitHead, UnitLink, UnitTail, byId } from '../pages/parts.tsx';
import { StructureProvider, Workspace } from './structure.tsx';
import { FIND_B37, QuakeInputFig } from './caseB37.tsx';
import { ModalFig, PeriodFig } from './figsB37.tsx';

const u = byId['B3-7'];

function Sub({ children }: { children: string }) {
  return <h3 className="mt-6 text-[17px] font-bold">{children}</h3>;
}

export default function LessonB37() {
  return (
    <StructureProvider layers={{ surcharge: false, pipe: false }}>
    <Workspace head={<UnitHead u={u} />}>
    <SymScope over={OVER_B37}>
      <Toc
        items={[
          ['why', 'なぜ大事か'],
          ['case', '案件の地震の時の入力'],
          ['s1', '質量・固有モード・有効質量'],
          ['s2', '減衰定数・モードの重ね合わせ'],
          ['s3', '入力地震動・振幅の調整'],
          ['s4', '時間刻み・継続時間・最大応答'],
          ['ex', '例題'],
          ['cl', 'チェックリスト'],
          ['ref', '参考資料'],
        ]}
      />

      <Section id="why" title="なぜ大事か" lead="動的な解析の結果は、質量・剛性・減衰・入力の 4 つで決まる。どれか 1 つの入力の誤り(単位・方向・振幅)で、地震の力が何倍も違う答えになる。しかも、時刻歴の波形や応答の図はもっともらしく見えるので、簡易な目安と比べないと気づけない。">
        <P>
          この単元では、<Term id="naturalPeriod">固有周期</Term>の確かめ方、<Term id="effMassRatio">有効質量比</Term>とモードの数、<Term id="damping">減衰</Term>、入力地震動、時刻歴の設定を照査する。揺れの基礎は <UnitLink id="A1-6" /> にある。
        </P>
      </Section>

      <Section id="case" no="学習項目 1" title="案件の地震の時の解析報告書で、入力の地盤の条件を確かめる">
        <Callout title="この単元の論点(3 行で)">
          ① 地層・基盤の深さを、<b>箱の位置の柱状図</b>で決めたか。② 地盤の固有周期と変位の式に、表の値が正しく入っているか。③ 「安全側」の判断を、<b>箱に効く量(箱の上と下の変位の差)</b>で行っているか。
        </Callout>
        <P>
          この案件の地震の時の照査は、応答変位法(地盤の変位を、地盤のばねを通して箱に与える静的な方法)。答えを決めるのは入力の地盤の変位なので、その入力の出どころを開く。
        </P>
        <QuakeInputFig />
        <Table head={['手順', '開く物', '比べる物', 'この報告書で見つかったこと']} rows={FIND_B37} />
        <P>
          動的な解析(時刻歴・モードの重ね合わせ)でも同じで、答えは入力で決まる。学習項目 2 以降は、一般の建物・橋脚の例で、質量・剛性・減衰・入力の確かめ方を見る。
        </P>
      </Section>

      <Section id="s1" no="学習項目 2" title="質量・固有モード・有効質量">
        <P>
          固有値解析の結果は、まず 1 次の固有周期を簡易式・類似の構造と比べる。周期は √(質量/剛性) に比例するので、大きく違えば、質量か剛性の入力を疑う。
        </P>
        <Eq tex={String.raw`T = 2\pi\sqrt{\frac{m}{k}},\qquad T \approx 0.02\, h`} note="1 自由度の固有周期と、鉄筋コンクリート造の建物の簡易式(h = 建物の高さ)。記号は押すと説明が出る。" />
        <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
  <summary className="cursor-pointer text-[15px] font-bold">一般の例の図: 固有周期の確かめを開く</summary>
  <PeriodFig />
</details>
        <P>
          質量の単位(t と kN の取り違え)、積載・付加質量の入れ漏れ、床・壁の剛性の入れ漏れ、剛域・オフセットの誤り(<UnitLink id="B3-2" />)が、周期のずれのよくある原因である。
        </P>
      </Section>

      <Section id="s2" no="学習項目 3" title="減衰定数・モードの重ね合わせ">
        <P>
          応答スペクトル法では、モードごとの最大の応答を重ね合わせる。重ね合わせるモードの数は、方向ごとの有効質量の累計が 90% 程度になるまでを目安にする。
        </P>
        <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
  <summary className="cursor-pointer text-[15px] font-bold">一般の例の図: モードの数と有効質量を開く</summary>
  <ModalFig />
</details>
        <P>
          モードの組合せの方法(二乗和の平方根・CQC 法)は、周期の近いモードがあるときに結果が違う。減衰定数は、構造の種類と振幅で違い、基準の値か根拠のある値を使う。時刻歴の解析のレイリー減衰は、2 つの振動数で減衰を合わせる方法なので、合わせた振動数の外では減衰が大きく(または小さく)なる。合わせた振動数と、主要なモードの減衰を示させる。
        </P>
      </Section>

      <Section id="s3" no="学習項目 4" title="入力地震動・振幅の調整">
        <P>
          入力地震動の種類(基準の波・観測の波・作った波)、入力の位置(基盤か地表か)、方向と組合せ、振幅の調整(<Term id="responseSpectrum">応答スペクトル</Term>に合わせたか)を確かめる。入力の位置を取り違えると、地盤の増幅を二重に入れたり、入れ忘れたりする(<UnitLink id="B3-8" />)。
        </P>
        <Table
          head={['確かめること', '起こりうる誤り']}
          rows={[
            ['入力の位置', '地表の波を基盤に入れ、地盤で増幅させている'],
            ['方向の組合せ', '2 方向の同時入力・組合せの規則が基準と違う'],
            ['振幅の調整', '目標のスペクトルに合わせた周期の範囲が、構造の周期を含まない'],
            ['波の数', '1 波だけで判定し、波によるばらつきを見ていない'],
          ]}
        />
      </Section>

      <Section id="s4" no="学習項目 5" title="時間刻み・継続時間・最大応答">
        <P>
          時間刻みは、見たい最も短い周期の 1/10 程度以下、かつ入力の波形の刻み以下が目安である。継続時間は、主要な揺れが終わり、応答が十分小さくなるまでとする。最大応答は、時刻ごとの最大の組合せか、成分ごとの最大かで違うので、取り出し方を示させる。
        </P>
        <Sub>レビューでの使い方</Sub>
        <Callout title="固有周期・有効質量・底面のせん断力を、簡易な方法と並べさせる">
          1 次の周期を簡易式と、底面のせん断力を震度法(重さ × 震度)と比べた表を求める。数倍違えば、入力の誤りを疑う。
        </Callout>
        <Sub>よくある誤り</Sub>
        <UL
          items={[
            '重さ(kN)を質量(t)の欄に入れ、周期が約 3 倍になっている',
            '有効質量の累計が足りないまま、モードを打ち切っている',
            'レイリー減衰で、高次のモードの減衰が過大になっている',
            '入力の位置を取り違え、地盤の増幅を二重に入れている',
          ]}
        />
      </Section>

      <div id="ex" className="scroll-mt-6">
        <Example u={u} />
      </div>
      <p className="mt-2 text-[14px] text-ink-dim">図B3.7-2 の初めの状態(質量の倍率 9.8)が、例題の誤りの一つの例。</p>
      <div id="cl" className="scroll-mt-6">
        <Checklist u={u} />
      </div>
      <UnitTail u={u} />

      <H2>関連する単元</H2>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
        <UnitLink id="A1-6" />
        <UnitLink id="A2-2" />
        <UnitLink id="A3-3" />
        <UnitLink id="B3-2" />
        <UnitLink id="B3-8" />
      </p>

      <H2 id="ref">参考資料</H2>
      <UL
        items={[
          <>A. K. Chopra: Dynamics of Structures — 有効質量、モードの重ね合わせ、レイリー減衰</>,
          <>建築基準法施行令・告示 — 建築物の設計用一次固有周期の略算(T = h(0.02 + 0.01α))</>,
        ]}
      />
      <p className="mt-2 text-xs text-ink-dim">
        書誌は一般の資料で確かめたが、原典での確認はまだ。図の周期の倍率と、目安の帯の幅は説明のための例。
      </p>
      <Foot />
      <Pager u={u} />
    </SymScope>
    </Workspace>
    </StructureProvider>
  );
}
