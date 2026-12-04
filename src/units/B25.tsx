import { Callout, Eq, P, Section, Table, Toc, UL } from '../doc/ui.tsx';
import { Term } from '../ui/glossary.tsx';
import { OVER_B25 } from '../ui/symbols.ts';
import { SymScope } from '../ui/Tex.tsx';
import { Checklist, Example, Foot, H2, Pager, UnitHead, UnitLink, UnitTail, byId } from '../pages/parts.tsx';
import { StructureProvider, Workspace } from './structure.tsx';
import { DrawingFig, FIND_B25 } from './caseB25.tsx';
import { BarFig, QtyFig } from './figsB25.tsx';

const u = byId['B2-5'];

function Sub({ children }: { children: string }) {
  return <h3 className="mt-6 text-[17px] font-bold">{children}</h3>;
}

export default function LessonB25() {
  return (
    <StructureProvider layers={{ surcharge: false, pipe: false }}>
    <Workspace head={<UnitHead u={u} />}>
    <SymScope over={OVER_B25}>
      <Toc
        items={[
          ['why', 'なぜ大事か'],
          ['case', '案件の配筋図と数量'],
          ['s1', '構造寸法・断面・材料'],
          ['s2', '配筋・接合・定着・かぶり'],
          ['s3', '部材番号と計算断面'],
          ['s4', '数量・施工条件・注記'],
          ['ex', '例題'],
          ['cl', 'チェックリスト'],
          ['ref', '参考資料'],
        ]}
      />

      <Section id="why" title="なぜ大事か" lead="工事で作られるのは図面であって、計算書ではない。計算で成り立った断面・配筋が図面に正しく描かれていなければ、照査は成り立たない。そして工事の費用は、図面から拾った数量で決まる。計算書・図面・数量の 3 つが揃って初めて、成果物になる。">
        <P>
          この単元では、<Term id="crossCheck">計算書と図面を双方向に照合</Term>し、<Term id="qtyCalc">数量計算書</Term>が図面から再現できるかを確かめる。計算書 → 図面の向きでは照査した内容が図面にあるかを、図面 → 計算書の向きでは図面だけで変えた内容(照査されていない変更)がないかを見る。
        </P>
        <Table
          head={['向き', '見つかる誤りの例']}
          rows={[
            ['計算書 → 図面', '計算で必要な鉄筋が図面にない・断面が違う・補強が描かれていない'],
            ['図面 → 計算書', '図面の改定(寸法・開口・配筋)が計算に反映されていない'],
            ['図面 → 数量', '数量が古い図面・別の案で拾われている'],
          ]}
        />
      </Section>

      <Section id="case" no="学習項目 1" title="案件の配筋図と数量計算書で、照査した鉄筋を追う">
        <Callout title="この単元の論点(3 行で)">
          ① 計算書で照査した断面・鉄筋が、<b>1 行ずつ図面にあるか</b>(計算書 → 図面)。② 数量計算書の数量を、<b>拾い方の決まりで数え直して</b>再現できるか(図面 → 数量)。③ 食い違ったら、図面どおりに造ったときの照査を出し、どちらに揃えるかを設計者に決めさせる。
        </Callout>
        <P>
          B シリーズで通して使う案件(道路の下を横断する 1 連の RC ボックスカルバート、架空)の、計算書 5 章の配筋の一覧を、配筋図 S-11 の鉄筋表と比べ、数量計算書まで追う。照査の値は 4.2(<a href="#B2-4" className="font-bold text-comp underline">B2-4</a>)の物を使う。
        </P>
        <DrawingFig />
        <Table head={['手順', '開く物', '比べる物', 'この成果品で見つかったこと']} rows={FIND_B25} />
        <P>
          図面が直っても、数量・工事の費用・施工計画まで直らなければ、食い違いは残る。<b>1 か所の食い違いを見つけたら、その値を写した先(数量・図面の別の枚)をたどって</b>、全部を直させる。学習項目 2 以降は、1 m あたりの鉄筋量での比べ方、部材番号の対応、数量の再現を、一般の例で説明する。
        </P>
      </Section>

      <Section id="s1" no="学習項目 2" title="構造寸法・断面・材料">
        <P>
          計算に使った寸法・断面・材料を、図面の値と照合する。図面の改定の履歴(いつ・何を変えたか)と、計算書の版を対応させる。改定が計算書に反映されていなければ、改定の影響を照査させる。
        </P>
        <UL
          items={[
            '部材の寸法(厚さ・幅・高さ)と、計算の断面が一致するか',
            '材料(コンクリートの強度・鉄筋・鋼材の種類)が一致するか',
            '開口・切り欠き・段差など、図面だけにある形が計算で考えられているか',
          ]}
        />
      </Section>

      <Section id="s2" no="学習項目 3" title="配筋・接合・定着・かぶり">
        <P>
          配筋は、1 m あたりの鉄筋量に直して比べると、太さと間隔の違いをまとめて見られる。計算書と図面で太さ・間隔が違えば、どちらが正しいかを確かめ、図面を直すか、図面の配筋で再照査させる。
        </P>
        <Eq tex={String.raw`A_s = \frac{a \times 1000}{s} \ge A_{req}`} note="壁・床版の幅 1 m あたりの鉄筋量。a = 1 本の断面積、s = 間隔(mm)。記号は押すと説明が出る。" />
        <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
  <summary className="cursor-pointer text-[15px] font-bold">一般の例の図: 計算書と図面の配筋の食い違い(1 m あたりの鉄筋量)を開く</summary>
  <BarFig />
</details>
        <P>
          定着・継手の長さ、かぶり、鉄筋のあき(間隔の最小)は、構造細目として図面で確かめる(<UnitLink id="A1-3" />)。鋼構造では、ボルトの本数・径・配置、溶接の種類・寸法が、計算書の接合の照査と一致するかを見る。
        </P>
      </Section>

      <Section id="s3" no="学習項目 4" title="部材番号と計算断面">
        <P>
          計算書の部材番号・断面の名前(C1・G2 など)と、図面の部材記号が対応しているかを確かめる。対応表がなければ作らせる。同じ記号の部材でも、位置によって断面力が違うので、どの位置の断面力で照査した断面かを追える必要がある。
        </P>
        <Sub>レビューでの使い方</Sub>
        <Callout title="無作為に選んだ部材で、両方向に追う">
          計算書から部材を 3〜5 本無作為に選んで図面で探し、図面からも同じ数を選んで計算書で探す。判定の余裕が小さい部材は必ず含める。追えなかった部材と、食い違った値を一覧にする。
        </Callout>
      </Section>

      <Section id="s4" no="学習項目 5" title="数量・施工条件・注記">
        <P>
          数量計算書の数量を、図面から再現できるかを確かめる。図面を直したのに数量計算書が古いままだと、工事の費用が合わない。逆に、数量が再現できない部材は、どの配筋(古い図面・別の案)で拾われたかを探すと、食い違いの出どころの手がかりになる。
        </P>
        <Eq tex={String.raw`n = \frac{L}{s} + 1,\qquad W = n\, l\, m`} note="壁の主鉄筋の本数(端数は切り捨て)と質量。L = 壁の長さ、l = 1 本の長さ、m = 単位質量。記号は押すと説明が出る。" />
        <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
  <summary className="cursor-pointer text-[15px] font-bold">一般の例の図: 数量計算書がどの配筋で拾われたかを探すを開く</summary>
  <QtyFig />
</details>
        <P>
          施工の条件(施工の順序・仮設・打ち継ぎの位置)と注記(材料の指定・施工の注意)が、計算の前提と合っているかも確かめる(<UnitLink id="B1-4" />)。打ち継ぎの位置が計算の想定と違う、施工の順序で生じる応力が計算にない、といった食い違いが残りやすい。
        </P>
        <Sub>よくある誤り</Sub>
        <UL
          items={[
            '計算書と図面で、鉄筋の太さ・間隔が違う',
            '図面の改定が、計算書・数量計算書に反映されていない',
            '図面にない注記(材料・施工)が計算の前提になっている',
          ]}
        />
      </Section>

      <div id="ex" className="scroll-mt-6">
        <Example u={u} />
      </div>
      <p className="mt-2 text-[14px] text-ink-dim">図B2.5-2 の初めの状態が例題(計算書 D22@150、図面 D22@200)。</p>
      <div id="cl" className="scroll-mt-6">
        <Checklist u={u} />
      </div>
      <UnitTail u={u} />

      <H2>関連する単元</H2>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
        <UnitLink id="A1-3" />
        <UnitLink id="B1-4" />
        <UnitLink id="B2-1" />
        <UnitLink id="B2-4" />
        <UnitLink id="C1" />
      </p>

      <H2 id="ref">参考資料</H2>
      <UL
        items={[
          <>JIS G 3112: 鉄筋コンクリート用棒鋼 — 異形棒鋼の公称断面積・単位質量</>,
          <>土木学会: コンクリート標準示方書[設計編] — 鉄筋の定着・継手・かぶり・あきの構造細目</>,
        ]}
      />
      <p className="mt-2 text-xs text-ink-dim">
        書誌は一般の資料で確かめたが、原典での確認はまだ。図の必要な鉄筋量・壁の長さ・1 本の長さ・数量計算書の値は例の値。
      </p>
      <Foot />
      <Pager u={u} />
    </SymScope>
    </Workspace>
    </StructureProvider>
  );
}
