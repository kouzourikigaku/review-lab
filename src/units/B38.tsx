import { Callout, Eq, P, Section, Table, Toc, UL } from '../doc/ui.tsx';
import { Term } from '../ui/glossary.tsx';
import { OVER_B38 } from '../ui/symbols.ts';
import { SymScope } from '../ui/Tex.tsx';
import { Checklist, Example, Foot, H2, Pager, UnitHead, UnitLink, UnitTail, byId } from '../pages/parts.tsx';
import { StructureProvider, Workspace } from './structure.tsx';
import { FIND_B38, UpliftCaseFig } from './caseB38.tsx';
import { WaterWayFig, WesterFig } from './figsB38.tsx';

const u = byId['B3-8'];

function Sub({ children }: { children: string }) {
  return <h3 className="mt-6 text-[17px] font-bold">{children}</h3>;
}

export default function LessonB38() {
  return (
    <StructureProvider layers={{ surcharge: false, pipe: false }}>
    <Workspace head={<UnitHead u={u} />}>
    <SymScope over={OVER_B38}>
      <Toc
        items={[
          ['why', 'なぜ大事か'],
          ['case', '案件の浮き上がり'],
          ['s1', '地盤ばね・境界・減衰'],
          ['s2', '地盤と構造物の相互作用'],
          ['s3', '付加質量・動水圧'],
          ['s4', '浸透・間隙水圧・揚圧力'],
          ['ex', '例題'],
          ['cl', 'チェックリスト'],
          ['ref', '参考資料'],
        ]}
      />

      <Section id="why" title="なぜ大事か" lead="地盤と水は、構造物を支え、押し、一緒に揺れる。その影響をばね・質量・荷重のどれで入れるかで、剛性も質量も地震の力も変わる。値のばらつきが大きく、しかも同じ影響を二重に入れたり、入れ忘れたりしやすい所である。">
        <P>
          この単元では、地盤ばねと境界、地盤と構造物の相互作用、<Term id="hydrodynamic">動水圧</Term>と<Term id="addedMass">付加質量</Term>、浸透・揚圧力の扱いを照査する。
        </P>
      </Section>

      <Section id="case" no="学習項目 1" title="案件の浮き上がりの照査で、いちばん軽い時を確かめる">
        <Callout title="この単元の論点(3 行で)">
          ① 重さに数えた物が、<b>いつも有る物だけ</b>か(内空の水を数えていないか)。② 浮力の水位・幅が、柱状図・一般図と合うか。③ 箱が<b>いちばん軽い時(埋め戻しの前)</b>に排水を止めていないか。止めるなら、いつまで続けるかを数で決めたか。
        </Callout>
        <P>
          地下水は、箱を押し上げる力(浮力・揚圧力)になる。浮き上がりの照査は、計算書だけでなく、施工計画書の排水を止める時期と合わせて開く。
        </P>
        <UpliftCaseFig />
        <Table head={['手順', '開く物', '比べる物', 'この成果品で見つかったこと']} rows={FIND_B38} />
        <P>
          浮き上がりは、完成した後より施工中に起こりやすい。地盤と水の影響の入れ方の一般は、学習項目 2 以降(ばね・相互作用・動水圧・揚圧力)で見る。
        </P>
      </Section>

      <Section id="s1" no="学習項目 2" title="地盤ばね・境界・減衰">
        <P>
          地盤ばねは、地盤の変形係数(<Term id="groundConst">地盤定数</Term>)と基礎の寸法から、基準の式で求めることが多い。地盤定数のばらつきは大きいので、ばねの値の幅を振った感度を求める(<UnitLink id="B3-9" />)。
        </P>
        <P>
          地盤を要素で表すときは、地盤の範囲と、端の境界(固定・粘性境界)の影響を確かめる。範囲が狭く端を固定すると、波が端で反射して、実物にない揺れが出る。
        </P>
      </Section>

      <Section id="s2" no="学習項目 3" title="地盤と構造物の相互作用">
        <P>
          剛な基礎の上の構造物と、ばねの上の構造物では、周期も力の分担も違う。地盤が柔らかいほど周期が長くなり、地盤への逸散の減衰も加わる。相互作用を入れたか、入れないならその理由(安全側になる根拠)を示させる。
        </P>
        <Table
          head={['比べるモデル', '変わる物']}
          rows={[
            ['剛な基礎 ↔ ばねの基礎', '固有周期、基礎・杭の力、上部の力の分担'],
            ['水のない時 ↔ 満水の時', '質量・周期、壁にかかる力'],
            ['地盤の減衰なし ↔ あり', '応答の大きさ'],
          ]}
        />
      </Section>

      <Section id="s3" no="学習項目 4" title="付加質量・動水圧">
        <P>
          地震のとき、水に接する壁には、静水圧に加えて動水圧がかかる。剛な鉛直の壁ではウェスターガードの式が目安になる。
        </P>
        <Eq tex={String.raw`p = \frac{7}{8} k_h \gamma_w \sqrt{H y},\qquad P = \frac{7}{12} k_h \gamma_w H^2`} note="水面から深さ y の動水圧と、その合力(幅 1 m あたり)。H = 水深。記号は押すと説明が出る。" />
        <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
  <summary className="cursor-pointer text-[15px] font-bold">一般の例の図: 動水圧(付加質量)を開く</summary>
  <WesterFig />
</details>
        <P>
          解析では、動水圧を荷重として入れるか、壁と一緒に動く水の質量(付加質量)として入れる。両方で入れると二重になる。付加質量で入れると、質量が増えて周期も変わる。
        </P>
        <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
  <summary className="cursor-pointer text-[15px] font-bold">一般の例の図: 水の入れ方の二重計上を開く</summary>
  <WaterWayFig />
</details>
      </Section>

      <Section id="s4" no="学習項目 5" title="浸透・間隙水圧・揚圧力">
        <P>
          底面にかかる揚圧力・間隙水圧は、安定計算(滑動・転倒・浮き上がり)と、FEM の荷重で同じ条件になっているかを確かめる。排水の設備・止水の効果を、どこまで見込んだかの根拠も求める。
        </P>
        <Sub>レビューでの使い方</Sub>
        <Callout title="剛とばね、水のない時と満水の時を並べさせる">
          基礎を剛とした場合とばねの場合、水のない時と満水の時で、周期と主要な力を表にさせる。差が大きい所は、ばね・水の扱いの根拠を詳しく確かめる。
        </Callout>
        <Sub>よくある誤り</Sub>
        <UL
          items={[
            '動水圧を付加質量と荷重の両方で入れている',
            '地盤の範囲が狭く、端を固定して反射の揺れが出ている',
            '地盤ばねを 1 つの値だけで決め、ばらつきの感度がない',
            '揚圧力の条件が、安定計算と FEM で違う',
          ]}
        />
      </Section>

      <div id="ex" className="scroll-mt-6">
        <Example u={u} />
      </div>
      <p className="mt-2 text-[14px] text-ink-dim">図B3.8-2 の初めの状態(水深 20 m・震度 0.2)が例題。</p>
      <div id="cl" className="scroll-mt-6">
        <Checklist u={u} />
      </div>
      <UnitTail u={u} />

      <H2>関連する単元</H2>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
        <UnitLink id="A1-5" />
        <UnitLink id="A1-7" />
        <UnitLink id="A2-3" />
        <UnitLink id="B3-3" />
        <UnitLink id="B3-7" />
        <UnitLink id="B3-9" />
      </p>

      <H2 id="ref">参考資料</H2>
      <UL
        items={[
          <>H. M. Westergaard: Water Pressures on Dams during Earthquakes, Transactions of ASCE, 1933 — 動水圧の式</>,
          <>日本道路協会: 道路橋示方書・同解説 V 耐震設計編 — 動水圧、地盤ばね</>,
        ]}
      />
      <p className="mt-2 text-xs text-ink-dim">
        書誌は一般の資料で確かめたが、原典での確認はまだ。図の壁の重さは例の値。
      </p>
      <Foot />
      <Pager u={u} />
    </SymScope>
    </Workspace>
    </StructureProvider>
  );
}
