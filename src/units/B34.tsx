import { Callout, Eq, P, Section, Table, Toc, UL } from '../doc/ui.tsx';
import { Term } from '../ui/glossary.tsx';
import { OVER_B34 } from '../ui/symbols.ts';
import { SymScope } from '../ui/Tex.tsx';
import { Checklist, Example, Foot, H2, Pager, UnitHead, UnitLink, UnitTail, byId } from '../pages/parts.tsx';
import { StructureProvider, Workspace } from './structure.tsx';
import { StressMapFig, FIND_B34 } from './caseB34.tsx';
import { HoleFig, MohrFig } from './figsB34.tsx';

const u = byId['B3-4'];

function Sub({ children }: { children: string }) {
  return <h3 className="mt-6 text-[17px] font-bold">{children}</h3>;
}

export default function LessonB34() {
  return (
    <StructureProvider layers={{ surcharge: false, pipe: true }}>
    <Workspace head={<UnitHead u={u} />}>
    <SymScope over={OVER_B34}>
      <Toc
        items={[
          ['why', 'なぜ大事か'],
          ['case', '案件の FEM の応力図'],
          ['s1', '主応力・ミーゼス応力・成分の応力'],
          ['s2', '膜応力・曲げ応力'],
          ['s3', '応力集中・特異点・平均化'],
          ['s4', '変形図・反力・エネルギー'],
          ['ex', '例題'],
          ['cl', 'チェックリスト'],
          ['ref', '参考資料'],
        ]}
      />

      <Section id="why" title="なぜ大事か" lead="コンター図は、ソフトが既定で選んだ応力の種類・位置・平均化で塗られている。赤い所が危ないとは限らず、青い所が安全とも限らない。照査に使う量を、照査式の定義に合わせて取り出させることが、結果を読む照査の中心になる。">
        <P>
          この単元では、応力の種類(<Term id="principal">主応力</Term>・<Term id="misesStress">ミーゼス応力</Term>・成分)、<Term id="membraneBend">膜応力と曲げ応力</Term>、<Term id="stressConc">応力集中</Term>と特異点、変形・反力の読み方を学ぶ。
        </P>
      </Section>

      <Section id="case" no="学習項目 1" title="案件の FEM の報告書で、応力図の読み方と判定の値を確かめる">
        <Callout title="この単元の論点(3 行で)">
          ① 応力図の<b>量</b>(どの面・どの向き・符号・単位)が書かれているか。② <b>凡例</b>が判定の目安(ft など)と比べられる形か。③ 判定に<b>要素を細かくしても変わらない量</b>を使い、入隅の点の値で「小さい・大きい」を決めていないか。隅は構造細目で手当てしているか。
        </Callout>
        <P>
          B3-1〜B3-3 と同じ解析報告書の、3 章の応力図と結論を開く。左の列は、側壁の外面の曲げ応力を、引張強度 ft で固定した凡例で塗った物。
        </P>
        <StressMapFig />
        <Table head={['手順', '開く物', '比べる物', 'この報告書で見つかったこと']} rows={FIND_B34} />
        <P>
          色の図は、凡例と量の定義が分かって初めて読める。<b>判定の値は、収束を確かめた断面力から取り</b>、特異点は値ではなく形(補強筋・面取り)で手当てする。学習項目 2 以降は、主応力・膜応力と曲げ応力・応力集中と特異点・変形図と反力を、一般の例で説明する。
        </P>
      </Section>

      <Section id="s1" no="学習項目 2" title="主応力・ミーゼス応力・成分の応力">
        <P>
          成分の応力(σx・σy・τxy)は座標系の向きで変わる。主応力は、向きを変えてせん断が 0 になる面の垂直応力で、最大・最小がある。ミーゼス応力は、3 つの成分を 1 つの正の値にまとめた量で、鋼の降伏の判定に使う。
        </P>
        <Eq tex={String.raw`\sigma_1,\ \sigma_2 = \frac{\sigma_x + \sigma_y}{2} \pm \sqrt{\left(\frac{\sigma_x - \sigma_y}{2}\right)^2 + \tau_{xy}^2}`} note="平面応力の主応力。記号は押すと説明が出る。" />
        <Eq tex={String.raw`\sigma_{vm} = \sqrt{\sigma_x^2 - \sigma_x \sigma_y + \sigma_y^2 + 3 \tau_{xy}^2}`} note="平面応力のミーゼス応力。常に正。" />
        <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
  <summary className="cursor-pointer text-[15px] font-bold">一般の例の図: 主応力とモールの円を開く</summary>
  <MohrFig />
</details>
        <Table
          head={['照査', '使う量']}
          rows={[
            ['鋼の降伏', 'ミーゼス応力(または基準の合成応力の式)'],
            ['コンクリートのひび割れ', '最大主応力(引張)'],
            ['コンクリートの圧壊・座屈', '最小主応力・成分の応力(圧縮)と、その向き'],
            ['疲労', '基準の定める応力の範囲(主応力の向きが変わるかも見る)'],
          ]}
        />
      </Section>

      <Section id="s2" no="学習項目 3" title="膜応力・曲げ応力">
        <P>
          シェル要素の応力は、板厚の表・裏・中央で違う。中央の値が膜応力(板厚で平均した応力)、表と裏の差の半分が曲げ応力。座屈・全体の強さは膜応力で、局部の降伏・疲労は表面の応力で見ることが多い。どの面の応力を取り出したかを、図の凡例と出力の設定で確かめさせる。
        </P>
      </Section>

      <Section id="s3" no="学習項目 4" title="応力集中・特異点・平均化">
        <P>
          孔・切り欠き・断面の急変では応力が局部的に大きくなる(応力集中)。丸い縁の応力集中は、細かくすれば一定の値に収束する。直角の入隅・集中荷重の点は特異点で、収束しない(<UnitLink id="B3-2" />)。
        </P>
        <Eq tex={String.raw`\frac{\sigma}{\sigma_0} = 1 + \frac{1}{2}\left(\frac{a}{r}\right)^2 + \frac{3}{2}\left(\frac{a}{r}\right)^4`} note="広い板の円孔の、引張と直角の断面の応力(キルシュの解)。r = a の縁で 3 倍。" />
        <details className="mt-4 rounded-xl border border-studio-600 bg-white px-4 py-2">
  <summary className="cursor-pointer text-[15px] font-bold">一般の例の図: 応力集中と特異点を開く</summary>
  <HoleFig />
</details>
        <P>
          ソフトは、要素の中(積分点)の応力を節点に外挿し、隣の要素と平均して滑らかな図を塗ることが多い。平均すると、ピークは小さく見え、材料の境目・板の折れ目では違う物どうしが混ざる。照査に使った値が、積分点・節点・平均のどれかを示させる。
        </P>
      </Section>

      <Section id="s4" no="学習項目 5" title="変形図・反力・エネルギー">
        <P>
          応力の前に、変形図を見る。変形の形が実物の想定と合うか(支点が動いていないか、荷重の向きどおりか、つながっているはずの部材が離れていないか)は、モデルの誤りを見つける近道である。反力の合計が荷重と釣り合うか、反力の分布が力の流れの想定と合うかも確かめる。
        </P>
        <P>
          ひずみエネルギーの分布は、どの部材が荷重を受け持っているかを示す。想定外の部材にエネルギーが集まっていれば、剛性の入力の誤りを疑う。
        </P>
        <Sub>レビューでの使い方</Sub>
        <Callout title="コンター図には、種類・位置・座標系・凡例の範囲を書かせる">
          「何の応力を、どの面・どの位置で、どの座標系で、どう平均して塗ったか」と、凡例の上限・下限を図ごとに書かせる。凡例の範囲が図ごとに違うと、色で比べられない。
        </Callout>
        <Sub>よくある誤り</Sub>
        <UL
          items={[
            'ミーゼス応力でコンクリートや座屈を判定している',
            '特異点のピークで「降伏する」と判定し、過大な補強を求める(または無視する根拠がない)',
            '平均した節点の値でピークを小さく見ている',
            'シェルの中央面の応力で、表面の疲労を照査している',
          ]}
        />
      </Section>

      <div id="ex" className="scroll-mt-6">
        <Example u={u} />
      </div>
      <p className="mt-2 text-[14px] text-ink-dim">図B3.4-2 の初めの状態が例題(σx = 120、σy = −40、τxy = 30)。</p>
      <div id="cl" className="scroll-mt-6">
        <Checklist u={u} />
      </div>
      <UnitTail u={u} />

      <H2>関連する単元</H2>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
        <UnitLink id="A1-1" />
        <UnitLink id="B3-2" />
        <UnitLink id="B3-5" />
        <UnitLink id="B3-9" />
      </p>

      <H2 id="ref">参考資料</H2>
      <UL
        items={[
          <>S. P. Timoshenko, J. N. Goodier: Theory of Elasticity — 円孔のある板の応力(キルシュの解)、モールの円</>,
          <>日本鋼構造協会: 鋼構造物の疲労設計指針 — ホットスポット応力の評価の方法</>,
        ]}
      />
      <p className="mt-2 text-xs text-ink-dim">
        書誌は一般の資料で確かめたが、原典での確認はまだ。図の孔の半径・遠くの応力・照査と使う量の対応は説明のための例。
      </p>
      <Foot />
      <Pager u={u} />
    </SymScope>
    </Workspace>
    </StructureProvider>
  );
}
