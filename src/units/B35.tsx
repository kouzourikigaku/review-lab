import { Callout, Eq, P, Section, Table, Toc, UL } from '../doc/ui.tsx';
import { Term } from '../ui/glossary.tsx';
import { OVER_B35 } from '../ui/symbols.ts';
import { SymScope } from '../ui/Tex.tsx';
import { Checklist, Example, Foot, H2, Pager, UnitHead, UnitLink, UnitTail, byId } from '../pages/parts.tsx';
import { FactorFig, IncFig } from './figsB35.tsx';

const u = byId['B3-5'];

function Sub({ children }: { children: string }) {
  return <h3 className="mt-6 text-[17px] font-bold">{children}</h3>;
}

export default function LessonB35() {
  return (
    <SymScope over={OVER_B35}>
      <UnitHead u={u} />
      <Toc
        items={[
          ['why', 'なぜ大事か'],
          ['s1', '材料の構成則と降伏'],
          ['s2', 'ひび割れ・圧壊・塑性化'],
          ['s3', '大変形・P-Δ 効果'],
          ['s4', '荷重増分・収束・不釣り合い力'],
          ['s5', '安全係数を掛ける位置'],
          ['ex', '例題'],
          ['cl', 'チェックリスト'],
          ['ref', '参考資料'],
        ]}
      />

      <Section id="why" title="なぜ大事か" lead="非線形の解析は、線形の解析より多くの仮定(材料の曲線・解き方・終局の決め方)の上に立つ。仮定のどれかが違えば、耐力が大きくも小さくも出る。しかも、収束しなかった段の結果や、二重に掛けた安全係数は、結果の図からは見えない。">
        <P>
          この単元では、材料の構成則、ひび割れ・降伏、大変形、<Term id="convergence">収束</Term>の確かめ方、<Term id="factorPlace">安全係数を掛ける位置</Term>を照査する。
        </P>
      </Section>

      <Section id="s1" no="学習項目 1" title="材料の構成則と降伏">
        <P>
          構成則は、材料の応力とひずみの関係(弾性・降伏・硬化・軟化)である。鋼は降伏の後の硬化の扱いで、コンクリートは引張の軟化と圧縮の曲線の形で、結果が変わる。値の根拠(規格値・試験値・基準の式)と、平均値か特性値かを示させる。
        </P>
      </Section>

      <Section id="s2" no="学習項目 2" title="ひび割れ・圧壊・塑性化">
        <P>
          ひび割れ・降伏が起こると剛性が落ち、力の分担が変わる。荷重-変位の曲線を示させ、どこで剛性が落ちたか(ひび割れ・鉄筋の降伏・コンクリートの圧壊)を読む。ひび割れの扱い(分散・離散)と、メッシュへの依存(軟化があると要素の寸法で結果が変わる)も確かめる。
        </P>
      </Section>

      <Section id="s3" no="学習項目 3" title="大変形・P-Δ 効果">
        <P>
          変形が大きくなると、変形した形で釣り合いを考える必要がある(幾何の非線形)。柱の頭が水平に動くと、軸力が曲げを生む(P-Δ 効果)。細長い柱・ケーブル・座屈を見る解析では、幾何の非線形を入れたかを確かめる(<UnitLink id="B3-6" />)。
        </P>
      </Section>

      <Section id="s4" no="学習項目 4" title="荷重増分・収束の判定・不釣り合い力">
        <P>
          非線形の解析は、荷重を少しずつ増やし(荷重増分)、各段で釣り合うまで反復する。釣り合いの残り(不釣り合い力)が許容値まで下がれば、その段は収束した。
        </P>
        <Eq tex={String.raw`R = P - F(u)`} note="不釣り合い力 = 加えた荷重 − その変位で部材が出す内力。記号は押すと説明が出る。" />
        <IncFig />
        <P>
          収束しないまま次の段へ進む設定や、許容値が緩すぎる設定では、曲線から外れた答えが出る。各段の反復の回数・不釣り合い力の記録を求め、収束しなかった段がないかを確かめる。荷重-変位の曲線の頂点(耐力)の付近は収束しにくいので、変位の制御・弧長法で追えているかも見る。
        </P>
      </Section>

      <Section id="s5" no="学習項目 5" title="安全係数を掛ける位置">
        <P>
          非線形の解析で耐力を求めるとき、材料の係数(<Term id="materialFactor">材料係数</Term>)を材料の強度に掛けて解くか、得られた耐力に掛けるかで、答えが大きく違うことがある。
        </P>
        <Eq tex={String.raw`a = \frac{A_s f_y}{0.85\,(f'_c/\gamma_c)\, b},\qquad M_u = A_s f_y \left(d - \frac{a}{2}\right)`} note="長方形の断面の曲げ耐力。コンクリートの強度を γc で割って解く場合。" />
        <FactorFig />
        <Table
          head={['掛ける位置', '特徴', '確かめること']}
          rows={[
            ['材料の強度', '壊れ方を決めない材料の係数は、耐力にほとんど効かない', '壊れ方が変わらないか(下げた強度で別の壊れ方にならないか)'],
            ['解析の結果(耐力)', '一律に下がる', '基準が定める係数か。材料にも掛けて二重になっていないか'],
            ['両方(基準の定め)', '基準によっては両方に分けて掛ける', '基準の定めどおりの組合せか'],
          ]}
        />
        <Sub>レビューでの使い方</Sub>
        <Callout title="解析の前に、係数を掛ける位置を合意する">
          どちらのやり方も基準によっては正しいが、混ぜると二重に掛けたり掛け忘れたりする。解析計画書(<UnitLink id="B3-1" />)に、材料の値(平均値・特性値・設計値)と、係数を掛ける位置を書かせる。
        </Callout>
        <Sub>よくある誤り</Sub>
        <UL
          items={[
            '収束しなかった段の結果を、耐力としている',
            '材料の強度にも耐力にも係数を掛け、二重になっている',
            '材料の値が平均値か特性値かが書かれていない',
            '荷重の制御のまま頂点を越えようとして、耐力の付近で解が止まっている',
          ]}
        />
      </Section>

      <div id="ex" className="scroll-mt-6">
        <Example u={u} />
      </div>
      <p className="mt-2 text-[14px] text-ink-dim">図B3.5-2 の初めの状態(γc = 1.3)が例題。</p>
      <div id="cl" className="scroll-mt-6">
        <Checklist u={u} />
      </div>
      <UnitTail u={u} />

      <H2>関連する単元</H2>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
        <UnitLink id="A1-3" />
        <UnitLink id="B3-1" />
        <UnitLink id="B3-6" />
        <UnitLink id="B3-9" />
      </p>

      <H2 id="ref">参考資料</H2>
      <UL
        items={[
          <>土木学会: コンクリート標準示方書[設計編] — 非線形有限要素解析による性能照査、材料係数と部材係数</>,
          <>fib Model Code for Concrete Structures 2010 — 非線形解析で安全係数を掛ける方法(global resistance factor など)</>,
        ]}
      />
      <p className="mt-2 text-xs text-ink-dim">
        書誌は一般の資料で確かめたが、原典での確認はまだ。図の荷重-変位の関係は説明のための例(3 本の直線)。
      </p>
      <Foot />
      <Pager u={u} />
    </SymScope>
  );
}
