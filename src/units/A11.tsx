import { Callout, Eq, M, P, Section, Table, Toc, UL, jump } from '../doc/ui.tsx';
import { Term } from '../ui/glossary.tsx';
import { Checklist, Example, Foot, H2, Pager, UnitHead, UnitLink, UnitTail, byId } from '../pages/parts.tsx';
import { ValB } from '../ui/derive.tsx';
import BeamFig, { EI, L as SPAN, W as UDL } from './BeamFig.tsx';
import { solveBeam } from './beam.ts';
import type { Support } from './beam.ts';
import { deflection } from './beamDerive.ts';

/** 表のたわみの値の求め方(図1-2 と同じ式) */
function deflHow(sup: Support) {
  const load = { kind: 'udl', w: UDL } as const;
  const r = solveBeam(sup, load, SPAN, EI);
  return deflection({ sup, load, L: SPAN, EI, RA: r.RA, RB: r.RB, MA: r.M[0], MB: r.M[r.M.length - 1] }).how;
}
import { FlowStrip, FreeBodyFig, PairFig, SectionStressFig } from './figsA11.tsx';

const u = byId['A1-1'];

/** 解説の小見出し(レビューでの使い方・よくある誤り) */
function Sub({ children }: { children: string }) {
  return <h3 className="mt-6 text-[17px] font-bold">{children}</h3>;
}

export default function LessonA11() {
  return (
    <>
      <UnitHead u={u} />
      <Toc
        items={[
          ['why', 'なぜ大事か'],
          ['s1', '力のつり合いと反力'],
          ['s2', '軸力・せん断力・曲げモーメント'],
          ['s3', '応力・ひずみ、主応力'],
          ['s4', 'たわみと変形の適合条件'],
          ['s5', '静定と不静定、剛性と耐力'],
          ['ex', '例題'],
          ['cl', 'チェックリスト'],
          ['ref', '参考資料'],
        ]}
      />

      <Section id="why" title="なぜ大事か" lead="計算書の数字は、ほとんどが「荷重 → 反力 → 断面力 → 応力 → 変形」の流れのどこかにある。この流れを一本でたどれれば、どの数字が怪しいかを自分で見つけられる。">
        <FlowStrip onJump={jump} />
        <P>
          設計者の計算は、電算の出力が何十ページにもなる。全部を検算することはできないが、この流れの各段で「桁が合っているか」「つり合っているか」を押さえれば、大きな誤りはたいてい見つかる。この単元で扱うのは、そのための道具である。
        </P>
      </Section>

      <Section id="s1" no="学習項目 1" title="力のつり合いと反力">
        <P>
          止まっている構造物では、かかる力がすべて<Term id="equilibrium">つり合って</Term>いる。平面の問題なら、つり合いの式は3つ。
        </P>
        <Eq tex={String.raw`\Sigma F_y = 0,\qquad \Sigma F_x = 0,\qquad \Sigma M = 0`} note="上下の力の合計、左右の力の合計、ある点のまわりに回そうとする力(モーメント)の合計が、どれも 0。記号は押すと説明が出る。" />
        <FreeBodyFig />
        <P>
          図1-1 の単純梁なら、上下のつり合いから <M>{String.raw`R_A + R_B = 60\ \text{kN}`}</M>、左端のまわりの回転のつり合いから <M>{String.raw`R_B \times 6 = 60 \times 3`}</M>。よって <M>{String.raw`R_A = R_B = 30\ \text{kN}`}</M>。支点が地面から受ける力が<Term id="reaction">反力</Term>で、荷重を地面へ逃がす出口の力である。
        </P>
        <Sub>レビューでの使い方</Sub>
        <Callout title="反力の合計 = 荷重の合計">
          荷重のケースごとに、計算書の反力の合計と、荷重の合計(自重・積載・土圧・水圧など)が合うかを確かめる。電算の計算書でも最初に見る所。合わなければ、荷重が抜けているか、二重に入っているか、出力されていない支え(ばねなど)に力が逃げている(<UnitLink id="B2-3" />)。
        </Callout>
        <Sub>よくある誤り</Sub>
        <UL
          items={[
            '偏心した荷重(柱の芯からずれた荷重など)で、回そうとする力を入れ忘れる',
            '等分布荷重の単位(kN/m と kN/m²)を取り違え、幅を掛け忘れる・二重に掛ける',
            '水平力(土圧・地震力)の反力を、どの支点が受け持つかが決まっていない',
          ]}
        />
      </Section>

      <Section id="s2" no="学習項目 2" title="軸力・せん断力・曲げモーメント">
        <P>
          部材を仮に切ると、切り口で左右が互いに力を及ぼし合っている。これが<Term id="sectionForce">断面力</Term>で、<Term id="axial">軸力</Term>(押す・引く)、<Term id="shear">せん断力</Term>(ずらす)、<Term id="moment">曲げモーメント</Term>(曲げる)の3つがある。切り出した片側のつり合いから求める。
        </P>
        <BeamFig />
        <P>
          せん断力は、切り口より左にある上下の力の合計。単純梁に等分布荷重なら、左端から x の位置で <M>{String.raw`V = 30 - 10x`}</M>(反力 30 kN から、切り口までの荷重 10x を引く)。右へ進むほど引く荷重が増えるので直線で減り、中央で 0、右端で −30(右の反力と同じ大きさ)になる。図1-2 の「切る位置」を動かすと、この足し算が図と式で見られる。
        </P>
        <P>支え方と荷重を変えてみると、次のことが分かる。</P>
        <UL
          items={[
            <>
              同じ荷重でも、支え方で曲げモーメントの大きさと形がまったく変わる。等分布荷重なら、単純梁の 45 kN·m に対して片持梁は 180 kN·m(4 倍)。
            </>,
            <>両端固定では、端で上側が引張(負)、中央で下側が引張(正)になる。鉄筋を上下どちらに入れるかは、ここで決まる。</>,
            <>曲げモーメントが最大になる所では、せん断力が 0 になる(集中荷重では、せん断力の符号が変わる所)。</>,
          ]}
        />
        <Eq tex={String.raw`\frac{dM}{dx} = V,\qquad \frac{dV}{dx} = -w`} note="曲げモーメントの傾きがせん断力、せん断力の傾きが荷重(w は下向きの分布荷重)。図の形を読むときの手がかりになる。" />
        <Sub>レビューでの使い方</Sub>
        <Callout title="断面力図の形を、荷重と支え方から予想してから見る">
          等分布荷重なら曲げは放物線、せん断は直線。集中荷重なら曲げは折れ線、せん断は階段。ピンやローラーの支点では曲げが 0。予想と違う形なら、支点の条件か荷重の入力を疑う。
        </Callout>
        <Sub>よくある誤り</Sub>
        <UL
          items={[
            '符号の約束(どちら向きを正とするか、曲げの図をどちら側に描くか)が、ソフト・分野・設計者で違うのに、確かめずに読む',
            '最大の断面力だけを見て、照査する断面(支点の上、断面が変わる所)の値を見落とす',
            '単純梁として計算した梁が、実際は連続していて支点の上で負の曲げが出る(またはその逆)',
          ]}
        />
      </Section>

      <Section id="s3" no="学習項目 3" title="応力・ひずみ、主応力">
        <P>
          断面力は部材全体が受け持つ力の量(kN、kN·m)。材料の強さと比べるには、断面の形で割り振って、一点あたりの力の強さ=<Term id="stress">応力</Term>(N/mm²)にする。
        </P>
        <Eq tex={String.raw`\sigma = \frac{N}{A},\qquad \sigma = \frac{M}{I}\,y,\qquad \sigma_{\max} = \frac{M}{Z}`} note="N = 軸力、A = 断面積、I = 断面二次モーメント、y = 中立軸からの距離、Z = 断面係数(長方形なら bh²/6)。" />
        <SectionStressFig />
        <P>
          図1-3 の断面では <M>{String.raw`Z = 200 \times 400^2 / 6 \approx 5.33 \times 10^6\ \text{mm}^3`}</M>、<M>{String.raw`\sigma = 45 \times 10^6 / 5.33 \times 10^6 \approx 8.4\ \text{N/mm}^2`}</M>。せん断の応力の平均は <M>{String.raw`V/A = 30 \times 10^3 / (200 \times 400) \approx 0.38\ \text{N/mm}^2`}</M> で、長方形の断面では中央でその 1.5 倍になる。
        </P>
        <P>
          応力に比例して材料は伸び縮みする。もとの長さに対する割合が<Term id="strain">ひずみ</Term>で、弾性の範囲では <M>{String.raw`\varepsilon = \sigma / E`}</M>。
        </P>
        <P>
          一点に曲げの応力とせん断の応力が同時にかかるとき、見る向きを変えると、せん断が 0 になる向きがある。その向きの引張・圧縮の応力が<Term id="principal">主応力</Term>。コンクリートのひび割れは、最大の主応力(引張)と直角に入りやすい。FEM の出力で主応力やミーゼス応力をどう読むかは <UnitLink id="B3-4" /> で扱う。
        </P>
        <Sub>レビューでの使い方</Sub>
        <Callout title="単位の換算で桁を確かめる">
          kN·m を N·mm にすると 10⁶ 倍、kN を N にすると 10³ 倍。応力の桁がおかしいときは、まずここを疑う。鋼の応力が数百 N/mm²、コンクリートの圧縮が十数 N/mm² といった、材料ごとのおおよその桁を覚えておくと、計算書を開いてすぐに違和感に気づける。
        </Callout>
        <Sub>よくある誤り</Sub>
        <UL items={['断面力(kN·m)と応力(N/mm²)を取り違えて、許容値と比べる', '断面係数 Z と断面二次モーメント I の取り違え(桁が大きく変わる)', '照査に使う断面(欠損・開口・有効幅)と、計算に使った断面が違う']} />
      </Section>

      <Section id="s4" no="学習項目 4" title="たわみと変形の適合条件">
        <P>曲げモーメントで部材は曲がり、たわむ。たわみは荷重に比例し、スパンの4乗に比例し、曲げにくさ EI に反比例する。</P>
        <Eq tex={String.raw`\delta = \frac{5 w L^4}{384\, EI}`} note="等分布荷重を受ける単純梁の中央のたわみ。L が 2 倍になると、たわみは 16 倍。" />
        <Table
          head={['支え方(等分布荷重)', 'たわみの最大', '図1-2 の値']}
          rows={[
            ['単純梁(中央)', <M key="a">{String.raw`5wL^4/384EI`}</M>, <ValB key="d" how={deflHow('simple')}>8.4 mm</ValB>],
            ['両端固定(中央)', <M key="b">{String.raw`wL^4/384EI`}</M>, <ValB key="d" how={deflHow('fixed')}>1.7 mm</ValB>],
            ['片持梁(先端)', <M key="c">{String.raw`wL^4/8EI`}</M>, <ValB key="d" how={deflHow('cantilever')}>81 mm</ValB>],
          ]}
          note="w = 10 kN/m、L = 6 m、EI = 2.0×10⁴ kN·m²。"
        />
        <P>
          変形には、つじつまが合わなければならない条件がある。固定端では傾きも変位も 0、つながった部材どうしは同じだけ動く。これを<Term id="compat">適合条件</Term>という。両端固定の梁の端の曲げ(−wL²/12)は、つり合いだけでは決まらず、「両端の傾きが 0」という適合条件を使って求めたもの。
        </P>
        <Sub>レビューでの使い方</Sub>
        <Callout title="たわみは EI の仮定で大きく変わる">
          コンクリートはひび割れると曲げにくさが下がる。全断面が有効として求めたたわみは、実際より小さく出ることがある。たわみの照査では、どの EI を使ったか(ひび割れの影響、クリープ)を確かめる。
        </Callout>
        <Sub>よくある誤り</Sub>
        <UL items={['たわみの制限値と比べる荷重(長期・短期、活荷重だけか全荷重か)の取り違え', 'たわみを求めた支え方が、断面力を求めた支え方と違う']} />
      </Section>

      <Section id="s5" no="学習項目 5" title="静定と不静定、剛性と耐力の違い、力の再配分">
        <P>
          つり合いの式だけで反力と断面力が決まる構造が<Term id="determinate">静定</Term>、決まらない構造が<Term id="indeterminate">不静定</Term>。単純梁・片持梁は反力が3つで静定。両端固定の梁は反力が6つで、つり合いの式(3つ)より3つ多い(軸方向の力を考えなければ2つ)。足りない分を適合条件で補って解く。
        </P>
        <Callout title="不静定では、剛性の仮定が力の配り方を決める">
          静定構造の断面力は部材の硬さに関係なく決まるが、不静定構造では硬い部分に力が集まる。支点のばね、部材の剛性(ひび割れで下がる RC など)、接合部の硬さの仮定を変えると、断面力そのものが変わる。計算書では、剛性の仮定とその根拠を確かめる(<UnitLink id="B3-3" />)。
        </Callout>
        <PairFig />
        <P>
          図1-4 は、<Term id="stiffness">剛性</Term>と<Term id="strength">耐力</Term>が別のものであることを示す。剛性 3 倍の柱は力の 75% を受け持ち、全体の荷重 80 kN で耐力 60 kN に届く。もう一本の柱はこのとき 20 kN しか受け持っていない。柱1 に粘りがあれば、耐力に届いた後も 60 kN を保ったまま変形が進み、増えた荷重は柱2 が受け持つ。両方が耐力に届く 120 kN まで耐えられる。これが<b>力の再配分</b>である。
        </P>
        <P>
          梁でも同じことが起きる。両端固定の梁に等分布荷重をかけると、弾性の間は端の曲げ(wL²/12)が中央(wL²/24)の 2 倍なので、端が先に耐えられる限界(全塑性モーメント <M>{String.raw`M_p`}</M>)に届く。そこで<Term id="hinge">塑性ヒンジ</Term>ができても、粘りがあれば中央が残りを受け持ち、中央も <M>{String.raw`M_p`}</M> に届いたときに耐えられなくなる。
        </P>
        <Eq
          tex={String.raw`w_1 = \frac{12\, M_p}{L^2}\ \ \text{(端が先に届く)},\qquad w_u = \frac{16\, M_p}{L^2}\ \ \text{(中央も届く)}`}
          note="端と中央の全塑性モーメントが同じ場合。この例(等分布荷重・左右対称で、端が負の曲げ・中央が正の曲げ)では、端の曲げの大きさと中央の曲げの大きさの和が、単純梁の中央の曲げ wL²/8 に等しい(端の曲げは、単純梁の曲げの山を、端の値の高さの水平線で切った形になるため)。そこで wL²/8 = 2Mp から wu が求まる。一般の荷重・非対称の梁では、この和の形にはならない。再配分で、耐えられる荷重は 4/3 倍になる。"
        />
        <Callout tone="warn" title="再配分を見込めるのは、粘りがある場合だけ">
          せん断で壊れる RC の部材や、局部座屈が先に起きる鋼の部材のように、粘りのない壊れ方では再配分は起きない。計算書が再配分を見込んでいる(保有水平耐力の計算、塑性設計など)ときは、その部材に十分な変形の能力があることが確かめられているかを見る。
        </Callout>
      </Section>

      <div id="ex" className="scroll-mt-6">
        <Example u={u} />
      </div>
      <div id="cl" className="scroll-mt-6">
        <Checklist u={u} />
      </div>
      <UnitTail u={u} />

      <H2 id="ref">参考資料</H2>
      <UL
        items={[
          <>『例題で学ぶ建築構造力学』1 静定構造力学編・2 不静定構造力学編、コロナ社、2013年</>,
          <>『建築構造の力学 2 不静定力学・振動応答解析編』第2版、森北出版、2021年(応力法・たわみ角法・マトリクス変位法)</>,
          <>『構造力学公式集』土木学会、1986年(梁の反力・断面力・たわみの公式)</>,
        ]}
      />
      <p className="mt-2 text-xs text-ink-dim">書誌は CiNii Books・国立国会図書館サーチで確かめた(2026年12月)。版と章は、手元の版で確かめてください。</p>
      <Foot />
      <Pager u={u} />
    </>
  );
}
