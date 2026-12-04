import { Callout, Eq, P, Section, Table, Toc, UL } from '../doc/ui.tsx';
import { Term } from '../ui/glossary.tsx';
import { OVER_B36 } from '../ui/symbols.ts';
import { SymScope } from '../ui/Tex.tsx';
import { Checklist, Example, Foot, H2, Pager, UnitHead, UnitLink, UnitTail, byId } from '../pages/parts.tsx';
import { StructureProvider, Workspace } from './structure.tsx';
import { FIND_B36, StrutBuckleFig } from './caseB36.tsx';
import { EigFig, ImpFig } from './figsB36.tsx';

const u = byId['B3-6'];

function Sub({ children }: { children: string }) {
  return <h3 className="mt-6 text-[17px] font-bold">{children}</h3>;
}

export default function LessonB36() {
  return (
    <StructureProvider layers={{ surcharge: false, pipe: false }}>
    <Workspace head={<UnitHead u={u} />}>
    <SymScope over={OVER_B36}>
      <Toc
        items={[
          ['why', 'なぜ大事か'],
          ['case', '案件の切梁の座屈'],
          ['s1', '固有値・座屈モード'],
          ['s2', '初期不整の形と大きさ'],
          ['s3', '残留応力・材料の非線形'],
          ['s4', '限界荷重と評価の基準'],
          ['ex', '例題'],
          ['cl', 'チェックリスト'],
          ['ref', '参考資料'],
        ]}
      />

      <Section id="why" title="なぜ大事か" lead="固有値座屈解析は、まっすぐで弾性のままの理想の構造の座屈荷重を出す。実物の柱・板には初期のたわみと残留応力があり、降伏もするので、耐力はそれよりずっと小さい。固有値の倍率をそのまま安全率と読むと、危険側の判断になる。">
        <P>
          この単元では、<Term id="eigenBuckling">固有値座屈解析</Term>と、<Term id="imperfection">初期不整</Term>を入れた弾塑性の解析の役割の違いを学ぶ。座屈の基礎は <UnitLink id="A1-4" /> にある。
        </P>
      </Section>

      <Section id="case" no="学習項目 1" title="案件の切梁の座屈の検討書で、耐力の判定を確かめる">
        <Callout title="この単元の論点(3 行で)">
          ① 解析のモデル(長さ・端の条件・座屈の向き)が、<b>仮設図の切梁</b>と合うか。② 固有値の倍率を安全率と比べず、<b>設計曲線</b>で判定したか。③ 解析で耐力を出すなら、<b>初期のたわみの大きさの根拠と残留応力</b>を入れたか。
        </Callout>
        <P>
          箱の本体は厚い RC で、座屈はふつう問題にならない。この案件で座屈を見るのは、仮設の土留めの切梁(鋼材)。<UnitLink id="B1-4" /> で離れを直して長くなった 1 段目の切梁の検討書を開く。
        </P>
        <StrutBuckleFig />
        <Table head={['手順', '開く物', '比べる物', 'この検討書で見つかったこと']} rows={FIND_B36} />
        <P>
          固有値の倍率は、どの部材が・どの向きに先に座屈するかを知るのに使う。耐力の判定は設計曲線(<UnitLink id="A1-4" />)か、根拠のある初期不整と残留応力を入れた解析で行う。学習項目 2 以降は、一般の柱で中身を見る。
        </P>
      </Section>

      <Section id="s1" no="学習項目 2" title="固有値・座屈モード">
        <P>
          固有値座屈解析が出すのは、荷重の倍率(固有値)と座屈の形(モード)である。柱なら、オイラーの座屈応力に当たる。
        </P>
        <Eq tex={String.raw`\sigma_e = \frac{\pi^2 E}{\lambda^2}`} note="両端ピンの柱の弾性の座屈応力。λ = 細長比。記号は押すと説明が出る。" />
        <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
  <summary className="cursor-pointer text-[15px] font-bold">一般の例の図: 固有値と設計曲線を開く</summary>
  <EigFig />
</details>
        <P>
          固有値の役割は、どの部材・板が、どの形で先に座屈するかを知ること。そのモードは、次の弾塑性の解析で入れる初期不整の形に使う。低い次数のモードが近い値で並ぶときは、複数のモードを確かめる。
        </P>
      </Section>

      <Section id="s2" no="学習項目 3" title="初期不整の形と大きさ">
        <P>
          初期不整は、製作の誤差による初期のたわみ・板の凹凸である。形は座屈モード(または実測の形)、大きさは製作の許容値(柱なら長さの 1/1000 など)を根拠にすることが多い。大きさしだいで耐力が変わるので、根拠を確かめる。
        </P>
        <Eq tex={String.raw`(\sigma_y - \sigma_u)(\sigma_e - \sigma_u) = \eta\,\sigma_e\,\sigma_u,\qquad \eta = \frac{e_0\, c}{r^2}`} note="初期のたわみ e0 のある柱の、縁が降伏した時の応力 σu(エアトン・ペリーの式)。c = 図心から縁までの距離、r = 断面二次半径。" />
        <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
  <summary className="cursor-pointer text-[15px] font-bold">一般の例の図: 初期のたわみの大きさと耐力を開く</summary>
  <ImpFig />
</details>
      </Section>

      <Section id="s3" no="学習項目 4" title="残留応力・材料の非線形">
        <P>
          溶接・圧延で生じる<Term id="residualStress">残留応力</Term>は、部材の一部を早く降伏させ、耐力を下げる。設計曲線(<Term id="columnBuckling">柱の座屈</Term>の基準耐荷力曲線)は、初期のたわみと残留応力の両方を含んだ実験にもとづく。FEM で耐力を求めるなら、残留応力を入れたか、入れない場合に初期不整を大きくして補ったかを確かめる。
        </P>
      </Section>

      <Section id="s4" no="学習項目 5" title="限界荷重と評価の基準">
        <P>
          弾塑性の解析では、荷重-変位の曲線の頂点を耐力(限界荷重)とする。頂点の付近は剛性が 0 に近く、荷重の制御では追えない。変位の制御・弧長法で頂点を越えて追えているかを確かめる(<UnitLink id="B3-5" />)。
        </P>
        <Table
          head={['解析', '得られる物', '耐力に使えるか']}
          rows={[
            ['固有値座屈', '座屈の倍率・モード', '使えない(理想の上限)'],
            ['弾性の大変形', '初期不整の増え方', '降伏を入れなければ使えない'],
            ['弾塑性の大変形(初期不整・残留応力あり)', '荷重-変位の曲線と頂点', '使える(不整の根拠と、係数の扱いを確かめる)'],
          ]}
        />
        <Sub>レビューでの使い方</Sub>
        <Callout tone="warn" title="固有値の倍率を「安全率」と書いた計算書に注意">
          固有値の倍率が 2.6 でも、設計曲線では 1.24 しかないことがある(例題)。耐力の判定に固有値を使っていないか、使っているなら、設計曲線との比べ方の根拠を求める。
        </Callout>
        <Sub>よくある誤り</Sub>
        <UL
          items={[
            '固有値座屈の倍率を、耐力の安全率としている',
            '初期不整の形・大きさの根拠がない(または小さすぎる)',
            '1 つのモードだけを初期不整にし、ほかのモードの影響を確かめていない',
            '荷重の制御で、頂点の前で止まった値を耐力としている',
          ]}
        />
      </Section>

      <div id="ex" className="scroll-mt-6">
        <Example u={u} />
      </div>
      <p className="mt-2 text-[14px] text-ink-dim">図B3.6-2 の初めの状態(λ = 80)が例題。</p>
      <div id="cl" className="scroll-mt-6">
        <Checklist u={u} />
      </div>
      <UnitTail u={u} />

      <H2>関連する単元</H2>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
        <UnitLink id="A1-4" />
        <UnitLink id="B3-1" />
        <UnitLink id="B3-5" />
        <UnitLink id="B3-9" />
      </p>

      <H2 id="ref">参考資料</H2>
      <UL
        items={[
          <>日本道路協会: 道路橋示方書・同解説 II 鋼橋・鋼部材編 — 柱の基準耐荷力曲線(平成24年版までの形)、製作の許容値</>,
          <>土木学会: 座屈設計ガイドライン — 固有値解析と弾塑性有限変位解析の使い分け、初期不整の与え方</>,
        ]}
      />
      <p className="mt-2 text-xs text-ink-dim">
        書誌は一般の資料で確かめたが、原典での確認はまだ。図の縁までの距離と断面二次半径の比は例の値。
      </p>
      <Foot />
      <Pager u={u} />
    </SymScope>
    </Workspace>
    </StructureProvider>
  );
}
