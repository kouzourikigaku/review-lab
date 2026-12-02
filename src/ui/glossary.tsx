import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { SYM_ENTRIES } from './symbols.ts';
import type { SymOverride } from './symbols.ts';
import { FitTex, SymScope } from './Tex.tsx';

/** 用語の説明。short = ひとこと、body = くわしく、sym = 式や代表的な値、see = 関連する用語 */
export interface Entry {
  title: string;
  short: string;
  body?: string;
  sym?: string;
  see?: string[];
}

export const GLOSSARY: Record<string, Entry> = {
  reaction: {
    title: '反力',
    short: '支点が構造物を押し返す力。荷重を地面へ逃がす出口の力。',
    body: '静止している構造物では、反力の合計と荷重の合計がつり合う。計算書の反力の合計が荷重の合計と合わなければ、どこかで荷重が抜けているか、二重に入っている。',
    see: ['equilibrium'],
  },
  equilibrium: {
    title: 'つり合い',
    short: '上下・左右の力の合計と、回そうとする力(モーメント)の合計が、どれも 0 になっていること。',
    body: '静止している物は、全体でも、切り出したどの部分でもつり合っている。断面力は「切り出した部分のつり合い」から求める。',
  },
  sectionForce: {
    title: '断面力',
    short: '部材を仮に切ったとき、切り口で左右が互いに及ぼし合う力。軸力・せん断力・曲げモーメントの3つ。',
    body: '断面力は部材全体として受け持つ力の量(kN、kN·m)。断面の中の一点の力の強さ(応力、N/mm²)とは別のもの。',
    see: ['axial', 'shear', 'moment', 'stress'],
  },
  axial: { title: '軸力', short: '部材の軸の方向に押す(圧縮)・引く(引張)力。', see: ['sectionForce'] },
  shear: { title: 'せん断力', short: '切り口を軸と直角の方向にずらそうとする力。', see: ['sectionForce'] },
  moment: {
    title: '曲げモーメント',
    short: '部材を曲げようとする力の大きさ。力 × 腕の長さ(kN·m)。',
    body: '曲げると、片側が縮み(圧縮)、反対側が伸びる(引張)。この教材では、下側が引張になる向きを正とし、曲げの図は引張になる側に描く。符号と描く側の約束は、分野やソフトによって違う。',
    see: ['sectionForce'],
  },
  stress: {
    title: '応力',
    short: '断面の中の一点にかかる、単位面積あたりの力(N/mm²)。',
    body: '断面力(部材全体の力)を断面の形で割り振ったもの。軸力なら σ = N/A、曲げなら縁で σ = M/Z。材料の強さと比べるのは応力。',
    see: ['sectionForce', 'strain'],
  },
  strain: { title: 'ひずみ', short: 'もとの長さに対する伸び縮みの割合(単位なし)。弾性の範囲では ε = σ/E。', see: ['stress'] },
  principal: {
    title: '主応力',
    short: '向きを変えて見たとき、せん断の応力が 0 になる向きの、引張・圧縮の応力。最大と最小の2つがある。',
    body: 'コンクリートのひび割れは、最大の主応力(引張)の向きと直角に入りやすい。FEM の出力の読み方は B3-4 で扱う。',
    see: ['stress'],
  },
  determinate: {
    title: '静定',
    short: 'つり合いの式だけで、反力と断面力がすべて決まる構造。単純梁・片持梁など。',
    body: '静定構造では、部材の硬さ(剛性)を変えても断面力は変わらない。',
    see: ['indeterminate'],
  },
  indeterminate: {
    title: '不静定',
    short: 'つり合いの式だけでは反力・断面力が決まらず、変形の条件も使って解く構造。両端固定梁・ラーメンなど。',
    body: '部材の硬さ(剛性)の比で、力の配り方が変わる。支え方や剛性の仮定が違えば、答えが変わる。',
    see: ['determinate', 'compat', 'stiffness'],
  },
  compat: {
    title: '適合条件',
    short: '変形がつじつまを合わせる条件。固定端では傾きと変位が 0、つながった部材は同じだけ動く、など。',
    see: ['indeterminate'],
  },
  stiffness: {
    title: '剛性',
    short: '変形のしにくさ。力 ÷ 変形。硬い部材ほど、同じ変形で大きな力を受け持つ。',
    body: '剛性は「どれだけ力が集まるか」を決め、耐力は「どこまで耐えられるか」を決める。別のもの。',
    see: ['strength'],
  },
  strength: { title: '耐力', short: '部材や構造が耐えられる力の上限。', see: ['stiffness'] },
  hinge: {
    title: '塑性ヒンジ',
    short: '曲げで断面全体が降伏し、それ以上の曲げを受け持てないまま回転だけが進む所。',
    body: '粘りのある部材では、塑性ヒンジができても壊れず、増えた分の荷重を別の場所が受け持つ(力の再配分)。',
    see: ['indeterminate'],
  },
  // --- A1-2 荷重・荷重組合せと設計法 ---
  deadLoad: {
    title: '固定荷重',
    short: '構造物そのものと、取り付けた物の重さ。いつも同じ大きさで働く(永続的な荷重)。',
    body: '寸法と材料の単位体積重量から計算できるので、ばらつきは小さい。ただし、仕上げ・設備・将来の舗装の打ち換えなど、図面に表れにくい重さを落としやすい。',
    see: ['liveLoad', 'combination'],
  },
  liveLoad: {
    title: '活荷重・積載荷重',
    short: '人・車・家具・物など、時間とともに大きさや位置が変わる荷重(変動する荷重)。',
    body: '道路橋では活荷重、建築では積載荷重と呼ぶことが多い。ばらつきが大きく、最も不利な位置に置いて断面力を求める。',
    see: ['deadLoad', 'loadFactor'],
  },
  combination: {
    title: '荷重の組合せ',
    short: '同時に作用すると考える荷重の組。常時・地震時・暴風時など。',
    body: 'すべての荷重の最大値が同時に来ることは、ほとんどない。そこで、同時に起こりうる組を決め、組ごとに照査する。どの組が厳しいかは、部材や照査の項目で変わる。',
    see: ['temporary', 'deadLoad', 'liveLoad'],
  },
  temporary: {
    title: '一時的な状態の割増し',
    short: '地震時・暴風時など、まれで短い間の状態では、許容値を常時より大きくすること(許容応力度設計法)。',
    body: 'まれな状態では、常時ほどの余裕を求めない、という考え方。割増しの値は基準・材料・荷重の組合せで決まる。限界状態設計法では、組合せごとの荷重係数でこれを表すので、二重に使わない。',
    see: ['combination', 'asd'],
  },
  hydro: {
    title: '静水圧',
    short: '止まっている水が面を押す圧力。深さに比例し、どの向きの面にも直角に働く。',
    body: '深さ h では p = γw h。壁に働く合力は三角形の面積 γw h²/2 で、底から h/3 の高さに働く。',
    sym: 'p = γw h',
    see: ['resultant', 'uplift'],
  },
  earthPressure: {
    title: '土圧',
    short: '土が壁などを横から押す圧力。深さに比例して大きくなる。',
    body: '土の鉛直の重さ γh に、土圧係数 K を掛けたもの。K は、壁が動くかどうか・どちらへ動くかで大きく変わる(静止・主働・受働)。地下水があれば、土圧と別に水圧も足す。',
    sym: 'p = Kγh',
    see: ['hydro', 'resultant'],
  },
  uplift: {
    title: '揚圧力',
    short: '構造物の底面を、下から押し上げる水の圧力。',
    body: '地下水の中にある構造物や、ダム・堰の底面に働く。構造物の重さを打ち消すので、浮き上がり・転倒・滑りに効く。空の状態(水槽の水を抜いたときなど)が最も不利になることが多い。',
    see: ['hydro'],
  },
  resultant: {
    title: '合力',
    short: '分布している力を、同じ働きをする1本の力にまとめたもの。',
    body: '大きさは分布の面積、働く位置は分布の重心。三角形の分布なら、大きい側から 1/3 の位置。',
    see: ['equilibrium'],
  },
  asd: {
    title: '許容応力度設計法',
    short: '荷重をそのまま使って求めた応力が、許容応力度(強さ ÷ 安全率)以下であることを確かめる方法。',
    body: '余裕を、材料の側の1つの安全率にまとめて持たせる。分かりやすいが、ばらつきの大きい荷重もそうでない荷重も、同じ余裕で扱うことになる。',
    sym: 'σ ≦ σa = 強さ ÷ 安全率',
    see: ['lsd', 'safetyFactor'],
  },
  lsd: {
    title: '限界状態設計法',
    short: '壊れる・使えなくなるなどの「限界の状態」を決め、荷重の側と材料の側に別々の係数を掛けて確かめる方法。',
    body: '荷重係数を掛けた荷重の効果 Sd が、材料係数などで割り引いた設計耐力 Rd 以下であることを確かめる。荷重ごとにばらつきに応じた係数を使える。部分係数法とも呼ぶ。',
    sym: 'Sd ≦ Rd',
    see: ['asd', 'loadFactor', 'materialFactor'],
  },
  safetyFactor: {
    title: '安全率',
    short: '強さ(耐えられる値)が、働く値の何倍あるか。',
    body: '許容応力度設計法では、余裕をこの数1つで持たせる。照査の結果として「安全率 = 耐力 ÷ 作用」を示すこともある。',
    see: ['asd'],
  },
  loadFactor: {
    title: '荷重係数',
    short: '限界状態設計法で、荷重に掛ける係数。ばらつきが大きい荷重ほど大きい。',
    body: '固定荷重は 1 に近く、活荷重はそれより大きくするのがふつう。値は基準・荷重の組合せごとに決まる。',
    see: ['lsd', 'materialFactor'],
  },
  materialFactor: {
    title: '材料係数',
    short: '限界状態設計法で、材料の強さを割り引く係数。ばらつきが大きい材料ほど大きい。',
    body: '工場で作る鋼は小さく、現場で打つコンクリートは大きめにするのがふつう。値は基準ごとに決まる。',
    see: ['lsd', 'loadFactor'],
  },
  rcMaterial: {
    title: 'コンクリートと鉄筋の性質',
    short: 'コンクリートは圧縮に強く引張に弱い。鉄筋は引張にも圧縮にも強いが、細くて座屈しやすく、さびる。',
    body: 'コンクリートの引張強度は圧縮強度のおよそ 1/10 以下。鉄筋で引張を受け持たせ、コンクリートで鉄筋を包んで座屈とさびから守る。熱による伸び縮みの割合がほぼ同じなので、温度が変わっても離れにくい。',
    see: ['bond', 'rcSection'],
  },
  bond: {
    title: '付着',
    short: '鉄筋とコンクリートがずれずに一緒に動くこと。鉄筋とコンクリートの間で力を伝える働き。',
    body: '異形鉄筋の表面の節がコンクリートにかみ合って生じる。付着がなければ、鉄筋はコンクリートの中で抜け、引張を受け持てない。',
    see: ['anchorage'],
  },
  rcSection: {
    title: '鉄筋コンクリートの断面',
    short: '曲げを受けると、圧縮側はコンクリート、引張側は鉄筋が受け持つ。引張側のコンクリートはひび割れて、ほとんど働かない。',
    body: '圧縮の合力 C と引張の合力 T は大きさが同じで向きが逆。その間の距離(腕の長さ z)を掛けたものが、断面が受け持つ曲げモーメント。',
    see: ['stressBlock', 'effectiveDepth'],
  },
  effectiveDepth: {
    title: '有効高さ',
    short: '断面の圧縮の縁から、引張鉄筋の中心までの距離 d。全高 h ではない。',
    body: '曲げ耐力はほぼ d に比例する。かぶりを厚くする・鉄筋を2段にすると d は小さくなる。計算に使った d が、図面のかぶりと鉄筋径から求まる値と合っているかが、レビューの基本の確かめ。',
    see: ['cover'],
  },
  stressBlock: {
    title: '等価応力ブロック',
    short: '壊れるときの圧縮側のコンクリートの応力(曲線の分布)を、同じ合力と位置になる四角い分布に置きかえたもの。',
    body: '応力 k1 f\'c(k1 は 0.85 前後)、深さ a = β x(β は 0.8 前後)。係数は基準で少し違う。圧縮の縁のひずみが終局ひずみ(0.0035 前後)に達したときを、曲げ耐力とする。',
    see: ['rcSection', 'balanced'],
  },
  balanced: {
    title: '釣合い鉄筋量',
    short: '鉄筋の降伏と、コンクリートの圧縮の縁の圧壊が、同時に起きる鉄筋の量。',
    body: 'これより少なければ鉄筋が先に降伏し、大きく変形してから壊れる(粘りがある)。多ければ鉄筋が降伏する前にコンクリートが押しつぶされ、急に壊れる。設計では、鉄筋の量をこれより十分少なくする上限を設ける(値は基準で決まる)。',
    see: ['ductility'],
  },
  ductility: {
    title: '粘り(じん性)',
    short: '耐力に達した後も、急に壊れずに大きく変形できる性質。',
    body: '鉄筋が先に降伏する壊れ方なら、ひび割れとたわみが大きくなって壊れる前に気付ける。地震で揺れのエネルギーを吸うのにも要る。',
    see: ['balanced'],
  },
  minRebar: {
    title: '最小鉄筋量',
    short: 'ひび割れた瞬間に壊れないよう、引張側に入れる鉄筋の量の下限。',
    body: 'コンクリートが割れると、それまで受け持っていた引張を鉄筋が引き継ぐ。鉄筋が受け持てる力がそれより小さいと、割れた瞬間に壊れる。乾燥収縮や温度のひび割れを分散させる役目もある。',
    see: ['balanced'],
  },
  shearCrack: {
    title: '斜めひび割れ(せん断ひび割れ)',
    short: '支点の近くで、梁の軸に対して斜めに入るひび割れ。せん断で生じる。',
    body: 'せん断力で、梁の中に斜めの方向の引張が生じ、それでコンクリートが割れる。スターラップがないと、この斜めひび割れが開いて急に壊れる(せん断破壊)。曲げの壊れ方より粘りがない。',
    see: ['stirrup'],
  },
  stirrup: {
    title: 'スターラップ(あばら筋)',
    short: '主鉄筋を囲むように、梁の軸と直角に入れる鉄筋。斜めひび割れを横切って、ひび割れが開くのを止める。',
    body: '受け持つせん断力は、斜めひび割れを横切る本数に比例する(間隔が狭いほど多い)。柱では帯鉄筋(フープ)と呼ぶ。',
    see: ['shearCrack'],
  },
  cover: {
    title: 'かぶり',
    short: 'コンクリートの表面から、いちばん外側の鉄筋の表面までの厚さ。',
    body: '鉄筋をさび(中性化・塩分)・火・付着の割れから守る。厚いほど長持ちするが、有効高さが小さくなり、ひび割れ幅は大きくなりがち。最小の値は、環境と部材で基準が決める。',
    see: ['carbonation', 'effectiveDepth'],
  },
  carbonation: {
    title: '中性化',
    short: '空気中の二酸化炭素で、コンクリートのアルカリ性が表面から失われていくこと。',
    body: 'コンクリートの中の鉄筋は、強いアルカリ性で、さびから守られている。中性化が鉄筋まで届き、水と酸素があると、鉄筋がさびる。さびは体積が増えるので、かぶりを割って落とす。深さはおおむね √(年数) に比例して進む。',
    see: ['cover'],
  },
  anchorage: {
    title: '定着',
    short: '鉄筋の端を、力を伝えたい位置から先へ十分な長さ埋め込んで、抜けないようにすること。',
    body: '付着で鉄筋の降伏の力を伝えきれる長さ(定着長)が要る。長さが取れない所はフック(折り曲げ)や機械式の定着具を使う。梁の端・柱との接合部・基礎で確かめる。',
    see: ['bond', 'lapSplice'],
  },
  lapSplice: {
    title: '継手(重ね継手)',
    short: '長さの足りない鉄筋どうしを、重ねて(または機械・溶接で)つなぐこと。',
    body: '重ね継手は、重ねた長さの間の付着で力を受け渡す。力の大きい所(曲げモーメントの最大の付近)や、同じ断面に集めて設けるのを避ける。',
    see: ['anchorage'],
  },
  crackWidth: {
    title: 'ひび割れ幅',
    short: 'コンクリートの表面に開くひび割れの幅(mm)。',
    body: '鉄筋コンクリートは、使っている間にひび割れるのが前提。幅を小さく抑えて、水や塩分が入って鉄筋がさびるのを防ぐ。細い鉄筋を多く、狭い間隔で入れると幅は小さくなる。',
    see: ['cover'],
  },
  // --- A1-4 鋼構造学 ---
  yieldSteel: {
    title: '降伏(鋼)',
    short: '応力が降伏点に届くと、力をほとんど増やさずに、伸びだけが大きく進むこと。',
    body: '鋼は降伏した後もしばらく同じ力を保って伸び(降伏棚)、その後ひずみ硬化で強さが上がって、引張強さに届いてから破断する。この粘りが、鋼構造の安全の余裕のもと。',
    see: ['plasticSteel'],
  },
  plasticSteel: {
    title: '塑性化・全塑性',
    short: '曲げを増やすと、断面の縁から内側へ降伏が広がること。断面全体が降伏した状態が全塑性(曲げは Mp)。',
    body: '縁が降伏しても、すぐには壊れない。内側の弾性の部分が受け持つので、曲げはまだ増える。どこまで増えるかは断面の形で決まる(形状係数)。',
    see: ['yieldSteel', 'hinge'],
  },
  columnBuckling: {
    title: '柱の座屈(全体座屈)',
    short: '圧縮を受ける細長い部材が、ある力で急に横へたわみ出して、耐えられなくなること。',
    body: '細長いほど(細長比が大きいほど)低い応力で起きる。実際の柱は、初期のたわみと残留応力のため、理想の柱の値(オイラー座屈応力)より低い応力で耐えられなくなる。',
    see: ['effLength', 'localBuckling'],
  },
  effLength: {
    title: '有効座屈長',
    short: '柱の座屈を考えるときの長さ。端の支え方と、途中の横からの支えで決まる。',
    body: '両端ピンなら部材の長さ。一端固定・他端自由なら 2 倍、両端固定なら 0.5 倍(理論の値。基準では実際の固定の度合いを見込んで少し長めにとる)。向きごと(強軸・弱軸)に違うことがある。',
    see: ['columnBuckling'],
  },
  localBuckling: {
    title: '局部座屈',
    short: '部材を作っている板の一部が、波打つように座屈すること。部材の全体はまっすぐなままでも起きる。',
    body: '板が薄く幅が広いほど(幅厚比が大きいほど)起きやすい。片側の縁が自由な板(H 形のフランジの片側)は、両側を支えられた板よりずっと起きやすい。',
    see: ['columnBuckling', 'panelBuckling'],
  },
  panelBuckling: {
    title: 'パネル座屈',
    short: '補剛材で区切られた板(パネル)の座屈。ウェブのせん断座屈や、補剛板の座屈。',
    body: '桁の高いウェブはせん断で斜めに波打つ。水平・垂直の補剛材で区切って、パネルを小さくして防ぐ。補剛材そのものの大きさ(剛さ)も照査する。',
    see: ['localBuckling'],
  },
  residualStress: {
    title: '残留応力',
    short: '溶接や圧延の冷え方の違いで、力をかける前から部材の中に残っている応力。',
    body: '溶接した縁は引張、その周りは圧縮が残ることが多い。圧縮の残留応力がある所は、外からの圧縮で早く降伏するので、柱の耐荷力を下げる。',
    see: ['columnBuckling'],
  },
  htBolt: {
    title: '高力ボルト摩擦接合',
    short: '高い強度のボルトで板を強く締めつけ、板どうしの摩擦で力を伝える接合。',
    body: '力を伝えるのは摩擦で、ボルトの軸はせん断を受けない(すべるまでは)。締めつける力(ボルト軸力)と接合面の状態(すべり係数)で耐力が決まるので、締め付けの管理と接合面の処理が大事。',
    see: ['filletWeld'],
  },
  filletWeld: {
    title: 'すみ肉溶接',
    short: '直角に交わる2枚の板の隅に、三角形の断面の溶接を盛る接合。',
    body: '力は、のど厚(三角形の最も薄い所)の面で伝わるとして計算する。完全溶込み溶接(板の厚さ全体を溶かし込む)に比べて手間が少ないが、強さはのど厚で決まる。',
    see: ['htBolt', 'fatigue'],
  },
  fatigue: {
    title: '疲労',
    short: '降伏点より低い応力でも、何度も繰り返すうちに亀裂が生まれて進み、壊れること。',
    body: '応力範囲(繰り返しの振れ幅)と回数で決まる。亀裂は溶接の止端・ボルトの孔など、応力が集中する所から生まれる。継手の形ごとに強度等級が決まっている。',
    see: ['stressConc'],
  },
  stressConc: {
    title: '応力集中',
    short: '孔・切欠き・溶接の止端など、形が急に変わる所で、応力が局部的に高くなること。',
    body: '広い板の小さな円孔の縁では、平均の約 3 倍になる。静的な強さにはあまり効かない(降伏して均される)が、疲労には大きく効く。',
    see: ['fatigue'],
  },
  // --- A1-5 土質力学・基礎工学 ---
  soilClass: {
    title: '土の分類',
    short: '土を、粒の大きさ(礫・砂・シルト・粘土)と、細かい粒の性質(粘り気)で分けること。',
    body: '粒の大きい砂・礫は水がよく抜け、強さは摩擦(φ)で決まる。細かい粘土は水が抜けにくく、強さは急に載せたときの粘着力(c)で考えることが多い。分類で、使う式と試験が変わる。',
    see: ['shearStrength'],
  },
  effectiveStress: {
    title: '有効応力',
    short: '土の中の応力のうち、粒どうしが押し合って受け持つ分。全応力から間隙水圧を引いたもの。',
    body: '土の強さ(ずれにくさ)と縮み方は、有効応力で決まる(テルツァギの有効応力の原理)。地下水位が上がる・間隙水圧が上がると、有効応力が減って土は弱くなる。',
    sym: "σ' = σ − u",
    see: ['porePressure'],
  },
  porePressure: {
    title: '間隙水圧',
    short: '土の粒の間にある水の圧力。',
    body: '水が流れていなければ、地下水面からの深さに比例する静水圧。急な載荷や地震の揺れでは、水が逃げる前に圧力が上がる(過剰間隙水圧)。',
    see: ['effectiveStress', 'liquefaction'],
  },
  nValue: {
    title: 'N 値(標準貫入試験)',
    short: 'ボーリングの孔で、ハンマーを落としてサンプラーを 30 cm 打ち込むのに要した回数。地盤の硬さの目安。',
    body: '安く速く測れるので広く使われるが、ばらつきが大きく、強さや変形のしにくさを直接測った値ではない。地盤定数に換算するときは、換算式と適用範囲を示す。',
    see: ['groundConst'],
  },
  labTest: {
    title: '室内試験',
    short: 'ボーリングで採った乱さない試料を、試験室で調べる試験。',
    body: '粒度・含水比などの物理試験、三軸圧縮・一軸圧縮などの強さの試験、圧密試験など。N 値からの換算より直接的だが、試料の乱れや代表性に注意が要る。',
    see: ['groundConst'],
  },
  groundConst: {
    title: '地盤定数',
    short: '設計の計算に使う、地盤の性質の値。単位体積重量・強度定数(c・φ)・変形係数・圧密の係数など。',
    body: '試験の値をそのまま使うのではなく、ばらつき・試験の方法・設計の目的(強さか、変形か)を考えて、層ごとに決める。',
    see: ['nValue', 'labTest', 'layerModel'],
  },
  layerModel: {
    title: '設計の地層モデル',
    short: '柱状図と試験の結果から、設計の計算に使うために地盤を何枚かの層に分けて、層ごとに定数を決めたもの。',
    body: '層の境界と地下水位を、柱状図の土質の記載と合わせる。N 値だけで区切ったり平均したりすると、薄い弱い層がならされて見えなくなる。',
    see: ['groundConst'],
  },
  shearStrength: {
    title: 'せん断強さ(モール・クーロン)',
    short: '土がずれて壊れるときの、面の上のせん断応力。粘着力と、有効応力 × 摩擦の和。',
    sym: "τf = c + σ' tan φ",
    body: '砂は c ≈ 0 で φ が効き、急に載せたときの粘土は φ = 0 として c で考えることが多い。',
    see: ['effectiveStress'],
  },
  bearingCapacity: {
    title: '支持力',
    short: '基礎の下の地盤が、すべって壊れずに支えられる力。',
    body: '基礎の下に土のくさびができ、まわりの土を押しのけてすべり面が地表まで抜けると壊れる。粘着力・根入れの土の重さ・基礎の下の土の重さの3つの項の和で求める(テルツァギの式の形)。',
    see: ['shearStrength', 'spreadFoundation'],
  },
  consolidation: {
    title: '圧密',
    short: '水で満たされた粘土が、荷重を受けて、水を少しずつ絞り出しながら縮むこと。',
    body: '粘土は水が抜けにくいので、沈下が何か月〜何年もかけて進む。沈下の量は圧密試験の e–log p の関係から、進み方は圧密係数と排水の距離から求める。',
    see: ['overconsolidation', 'effectiveStress'],
  },
  overconsolidation: {
    title: '過圧密・正規圧密',
    short: '粘土が、過去に今より大きな有効応力を受けたことがあれば過圧密、なければ正規圧密。',
    body: '過圧密の粘土は、過去の最大の応力(圧密降伏応力)までは、ほとんど縮まない。それを超えると急に縮みやすくなる。どちらとみなすかで、沈下量が何倍も違う。',
    see: ['consolidation'],
  },
  slopeStability: {
    title: '斜面安定',
    short: '斜面の土が、すべり面に沿ってすべり落ちないかを確かめること。',
    body: 'すべらせようとする力(土の重さの斜面方向の成分)と、すべりに抵抗する力(せん断強さ)の比を安全率とする。円弧すべりなど、すべり面の形を仮定して最も小さい安全率を探す。雨で間隙水圧が上がると安全率が下がる。',
    see: ['shearStrength', 'porePressure'],
  },
  liquefaction: {
    title: '液状化',
    short: '地下水位より下のゆるい砂が、地震の揺れで間隙水圧が上がり、有効応力を失って液体のようになること。',
    body: '有効応力が 0 に近づくと、砂の粒どうしが押し合わなくなり、ずれる強さがなくなる。建物の沈下・傾き、地中の管の浮き上がり、護岸の側方流動が起きる。',
    see: ['effectiveStress', 'porePressure'],
  },
  spreadFoundation: {
    title: '直接基礎',
    short: '構造物の重さを、基礎の底面から浅い地盤へ直接伝える基礎(フーチング・べた基礎)。',
    body: '支える地盤(支持層)が浅いときに使う。支持力・沈下・滑動・転倒を確かめる。',
    see: ['bearingCapacity', 'pile'],
  },
  pile: {
    title: '杭基礎',
    short: '杭で、浅い所の弱い地盤を通り越して、深い所の硬い地盤(支持層)へ力を伝える基礎。',
    body: '杭は、先端の支持と、側面(周面)の摩擦で力を受け持つ。支持層の深さが場所で違うと、杭が届かない所が出る(ボーリングの位置と本数に注意)。',
    see: ['spreadFoundation', 'negFriction'],
  },
  negFriction: {
    title: '負の摩擦力(ネガティブフリクション)',
    short: '杭のまわりの地盤が沈下すると、杭を下へ引きずり込む向きに働く摩擦。',
    body: '軟らかい粘土の上に盛土をしたり、地下水をくみ上げたりした所で起きる。杭の支持力を減らし、杭に余分な軸力を加える。',
    see: ['pile', 'consolidation'],
  },
  // --- A1-6 振動・地震工学 ---
  sdof: {
    title: '1自由度系',
    short: '1 つの質量が、1 本のばね(剛性)と減衰で地面につながり、1 つの向きにだけ動く模型。',
    body: '揺れ方を 1 つの変位で表せる、いちばん簡単な振動の模型。給水塔・1 層の建物・橋脚の上の桁などは、これでおおまかに表せる。多くの質量がある構造も、揺れ方(モード)ごとに 1自由度系の重ね合わせとして考えられる。',
    see: ['naturalPeriod', 'damping'],
  },
  naturalPeriod: {
    title: '固有周期',
    short: '構造物が、自由に揺れるときの 1 往復の時間。質量と剛性だけで決まる。',
    body: '重いほど・柔らかいほど長い。低い建物で 0.1〜0.5 秒、高層の建物で数秒、長い吊橋では 10 秒を超える。計算の値が、構造の規模と種類から見て妥当な桁かを確かめる。',
    sym: 'T = 2π√(m/k)',
    see: ['sdof', 'responseSpectrum'],
  },
  damping: {
    title: '減衰',
    short: '揺れのエネルギーが、熱などに変わって失われ、揺れが収まっていくこと。',
    body: '材料の内部の摩擦・接合部のすべり・地盤への逸散などが原因。設計では、速度に比例する力(粘性減衰)で表し、減衰定数 h で大きさを示す。値の決め方で応答が大きく変わるので、根拠を確かめる。',
    see: ['resonance'],
  },
  resonance: {
    title: '共振',
    short: '揺する周期が、構造物の固有周期に近いとき、揺れが大きく増えること。',
    body: '減衰が小さいほど、増え方が大きい(減衰 5% で約 10 倍)。地震の揺れは周期の成分が混ざっているので、構造の固有周期と、地盤が強く揺れる周期が近いと、揺れが大きくなる。',
    see: ['damping', 'responseSpectrum'],
  },
  responseSpectrum: {
    title: '応答スペクトル',
    short: '固有周期の違う1自由度系を、同じ地震で揺らしたときの最大の応答を、周期ごとに並べたグラフ。',
    body: '構造物の固有周期が分かれば、グラフから最大の加速度(慣性力)や変位を読める。地震の記録から求めたものは凸凹があり、設計では、多くの地震を包む、なめらかな形(設計スペクトル)を使う。',
    see: ['naturalPeriod', 'designSpectrum'],
  },
  designSpectrum: {
    title: '設計スペクトル',
    short: '基準が定める、設計に使う応答スペクトルの形。',
    body: '短い周期で一定、長い周期で小さくなる形が多い。地盤の種類(硬い・軟らかい)で、一定の範囲の長さが変わる。基準ごとに、地震の強さの段階(よく起きる地震・まれな大地震)と、減衰の扱いが違う。',
    see: ['responseSpectrum'],
  },
  inertiaForce: {
    title: '慣性力',
    short: '揺れる質量が、加速度に逆らって出す力。質量 × 加速度。地震の力の正体。',
    body: '質量の重心に働く。質量が大きいほど、重心が高いほど、根元の力(せん断力・転倒モーメント)が大きい。',
    sym: 'F = m a',
    see: ['seismicCoeff', 'addedMass'],
  },
  seismicCoeff: {
    title: '震度法',
    short: '地震の慣性力を、重さ × 震度 kh の横の力に置きかえ、静かにかけて照査する方法。',
    body: '震度は、応答の加速度を重力の加速度で割った値にあたる。固有周期を考えない一定の震度を使う方法と、固有周期に応じて震度を変える方法(修正震度法)がある。',
    sym: 'F = kh W',
    see: ['inertiaForce'],
  },
  addedMass: {
    title: '付加質量',
    short: '構造物の自重のほかに、揺れるときに一緒に動く質量(積載物・中の水・まわりの水や土など)。',
    body: '水の中の構造物では、まわりの水の一部も一緒に動く(動水圧)。水槽の水は、一緒に動く部分と、水面が揺れる部分(スロッシング)に分けて考えることが多い。入れ忘れると、固有周期も慣性力も変わる。',
    see: ['inertiaForce'],
  },
  ductilityRatio: {
    title: '塑性率',
    short: '降伏した後に、壊れずに粘って変形できる度合い。最大変位 ÷ 降伏変位。',
    body: '大きな地震に対して、弾性のままで耐える強さを持たせると不経済になる。降伏を許し、粘りで地震のエネルギーを吸収させるのが、多くの耐震設計の考え方。粘りは、せん断で壊れない・座屈しないなどの部材の細目で確保する。',
    see: ['ductility', 'seismicPerformance'],
  },
  seismicPerformance: {
    title: '耐震性能',
    short: '地震の強さの段階ごとに、構造物がどこまで傷んでよいかを決めた目標。',
    body: 'よく起きる中程度の地震では損傷させない(弾性)、まれな大地震では、損傷しても倒壊・落橋させない、という二段階の考え方が多い。どの段階の地震に、どの性能を求めたかを確かめる。',
    see: ['ductilityRatio'],
  },
  isolation: {
    title: '免震',
    short: '柔らかい支え(積層ゴムなど)で固有周期を長くし、地震の揺れを伝えにくくする方法。',
    body: '周期が長くなると加速度(慣性力)は小さくなるが、変位は大きくなるので、ダンパーで減衰を加え、まわりとの隙間を確保する。',
    see: ['resonance', 'responseSpectrum'],
  },
  // --- A1-7 水理学 ---
  continuity: {
    title: '連続式',
    short: '水は縮まないので、途中で出入りがなければ、どの断面でも流量(断面積 × 平均流速)が同じ、という関係。',
    body: '管が細くなると流速が上がる。分かれ・合流がある所では、入る流量の合計と出る流量の合計が等しい。',
    sym: 'Q = A1 v1 = A2 v2',
    see: ['bernoulli'],
  },
  bernoulli: {
    title: 'ベルヌーイの式',
    short: '流れに沿って、位置水頭 + 圧力水頭 + 速度水頭(全水頭)が一定、という関係。水のエネルギーの保存。',
    body: '流速が上がる所では圧力が下がる。実際には摩擦などで損失があるので、下流ほど全水頭が下がる(損失水頭を足して使う)。',
    sym: 'z + p/γw + v²/2g = H',
    see: ['continuity', 'energyLine', 'headLoss'],
  },
  energyLine: {
    title: 'エネルギー線と動水勾配線',
    short: '全水頭の高さを結んだ線がエネルギー線、位置水頭 + 圧力水頭(管に立てた細い管の水面の高さ)を結んだ線が動水勾配線。',
    body: '二つの線の差が速度水頭。動水勾配線が管より下に来る所は、管の中が負圧になる(空気が出る・つぶれるおそれ)。',
    see: ['bernoulli'],
  },
  headLoss: {
    title: '損失水頭',
    short: '流れの摩擦や、形の変わる所の渦で失われるエネルギーを、水頭で表したもの。',
    body: '摩擦損失は管の長さと速度水頭に比例し、直径に反比例する(流量が同じなら、直径の 5 乗に反比例)。形状損失は、入口・出口・曲がり・弁などで、速度水頭の何倍かで表す。',
    see: ['bernoulli'],
  },
  openChannel: {
    title: '開水路・等流',
    short: '水面が空気に触れて流れる水路(川・用水路・暗渠の満水でない流れ)。勾配・断面・粗さが一定の長い水路では、水深が変わらない流れ(等流)になる。',
    body: '等流の流速はマニングの式で求める。水深は、流量から逆に求める(等流水深)。',
    sym: 'v = (1/n) R^(2/3) I^(1/2)',
    see: ['froude'],
  },
  froude: {
    title: '常流と射流',
    short: 'フルード数が 1 より小さい、ゆっくり深い流れが常流、1 より大きい、速く浅い流れが射流。',
    body: '常流では、下流の状態(せき・橋脚)が上流の水位に影響する。射流から常流に変わる所では跳水が起き、大きな乱れで底や壁を傷める。',
    sym: 'Fr = v / √(g h)',
    see: ['openChannel'],
  },
  hydrodynamic: {
    title: '動水圧',
    short: '地震で構造物が揺れて水を押し動かすとき、静水圧に加えて生じる水の圧力。',
    body: 'ダム・水門・取水塔・橋脚など、水に接する構造物で考える。壁が硬いと仮定したウェスターガードの式がよく使われ、分布は放物線、合力は底から 0.4h の高さに働く。水の一部が構造と一緒に動く質量(付加質量)として扱うこともある。',
    see: ['hydro', 'addedMass'],
  },
  seepage: {
    title: '浸透',
    short: '土の粒の間を、水頭の高い方から低い方へ水が流れること。',
    body: '流速は動水勾配に比例する(ダルシーの法則)。流れる水は土の粒を流れの向きに押すので、上向きに流れる所では有効応力が減る。',
    sym: 'q = k i A',
    see: ['boiling', 'uplift', 'effectiveStress'],
  },
  boiling: {
    title: 'ボイリング・パイピング',
    short: '上向きの浸透で砂の有効応力が 0 になり、砂が沸き立つように吹き上がる現象(ボイリング)。それが続いて、土の中に水の通り道(パイプ)ができるのがパイピング。',
    body: '掘削の底や、堰・堤防の下流側で起きる。動水勾配が限界動水勾配に近づくと危ない。流れる距離を長くする(止水の矢板を深くする)、下流側に重しを置く、などで防ぐ。',
    sym: "ic = γ' / γw",
    see: ['seepage'],
  },
  // --- A1-8 材料劣化・維持管理 ---
  chloride: {
    title: '塩害',
    short: 'コンクリートの中に入った塩化物イオンが、鉄筋のさびを早める劣化。',
    body: '海の近くの飛来塩分や、冬の凍結防止剤で外から入るものと、材料(海砂など)から入るものがある。鉄筋の位置の濃度が一定の値を超えるとさび始め、さびの膨張でかぶりが割れると、さらに速く進む。外から入る塩化物イオンは、拡散の式(フィックの第 2 法則の解)で深さと年数の関係を見積もる。',
    sym: 'C(x, t) = C0 {1 − erf(x / 2√(D t))}',
    see: ['carbonation', 'cover'],
  },
  asr: {
    title: 'アルカリシリカ反応(ASR)',
    short: '骨材の中の反応する鉱物と、コンクリートの中のアルカリが反応してできるゲルが、水を吸って膨らみ、コンクリートを割る劣化。',
    body: '亀の甲のような網目のひび割れ、拘束の向きにそろったひび割れが特徴。水の供給を断つと進みが遅くなる。鉄筋が切れる(曲げ加工部などで破断する)ことがあるので、ひび割れが大きい場合は鉄筋の状態も調べる。',
    see: ['chloride'],
  },
  steelCorrosion: {
    title: '鋼材の腐食',
    short: '鋼が水と酸素で錆び、板厚が減ること。塗装の劣化した所、水や土砂がたまる所(桁の端・支承のまわり・継手)で進みやすい。',
    body: '板厚が減ると、断面積・断面係数が減り、局部座屈もしやすくなる。腐食で減った後の板厚を、超音波の厚さ計などで測って、照査に使う。',
    see: ['fatigueCrack'],
  },
  fatigueCrack: {
    title: '疲労き裂の進展',
    short: '繰り返しの応力で、溶接の止端などから生じたき裂が、少しずつ伸びていくこと。',
    body: '1 回の繰り返しで伸びる長さは、ΔK の m 乗に比例する(パリス則)。き裂が短いうちはゆっくり、長くなると急に速く進むので、見つけられる長さから限界の長さまでの回数(期間)をもとに、点検の間隔を決める考え方がある。',
    sym: 'da/dN = C ΔK^m、ΔK = Δσ √(π a)',
    see: ['fatigue', 'stressConc'],
  },
  soundness: {
    title: '健全度の判定',
    short: '点検で見た変状を、構造物の性能への影響と、措置の急ぎ具合で段階に分けること。',
    body: '例えば道路の橋の定期点検では、I(健全)・II(予防保全の段階)・III(早期に措置を講ずべき段階)・IV(緊急に措置を講ずべき段階)の 4 段階で判定する。変状の種類と程度だけでなく、原因と進み方を合わせて判断する。',
    see: ['remainingPerf'],
  },
  remainingPerf: {
    title: '残存性能',
    short: '劣化した後に、構造物に残っている性能(耐力・剛性・使いやすさ・耐久性)。',
    body: '調査で分かった劣化(鉄筋・鋼材の断面の減少、コンクリートの強さ、ひび割れ)を構造計算の入力に入れて求める。確かめた値か、推定した値か、調べていない部分の仮定かを区別して扱う。',
    see: ['soundness', 'repairMethod'],
  },
  repairMethod: {
    title: '補修と補強',
    short: '補修は、劣化の進みを止め、耐久性や見た目を戻すこと。補強は、耐力や剛性を、もとの設計の水準以上に高めること。',
    body: '補修の工法は、劣化の原因(中性化・塩害・ASR・腐食・疲労)に合わせて選ぶ。原因を断たずに表面だけ直すと、再び劣化する(断面修復の周りで、さびが進む「マクロセル腐食」など)。',
    see: ['remainingPerf', 'preventiveMaint'],
  },
  preventiveMaint: {
    title: '予防保全と事後保全',
    short: '予防保全は、性能が大きく落ちる前に手を入れること。事後保全は、変状が大きくなってから直すこと。',
    body: '劣化は、ある段階を越えると速く進むものが多い(塩害でかぶりが割れた後、疲労き裂が長くなった後)。早い段階で小さく直す方が、長い目で見た費用(ライフサイクルコスト)が小さくなることが多い。',
    see: ['repairMethod'],
  },
  // --- A1-9 法令・技術基準の体系 ---
  lawHierarchy: {
    title: '法令の体系',
    short: '法律(国会が定める)の下に、政令(内閣)、省令(各省の大臣)が続き、細目は告示で示される。上位の法令に反する下位の規定は効力をもたない。',
    body: '法律は大きな枠と義務を決め、細かいこと(技術的な基準・計算の方法)は政令・省令・告示に委ねる。条文の「〜で定める」の先をたどると、細目に行き着く。同じ段の決まりが食い違うときは、特別の決まりが一般の決まりより、新しい決まりが古い決まりより優先する、という考え方がある。',
    see: ['notice', 'voluntaryStd'],
  },
  notice: {
    title: '告示と通知',
    short: '告示は、大臣などが法令の委任を受けて細目を示すもので、法令と一体になって効く。通知(通達)は、行政機関の内部への解釈・運用の指示。',
    body: '技術基準の中には、通知の形で示され、発注者の側がそれに従って設計・審査をするものもある(例えば道路の橋の示方書)。どの形で示された基準かで、効く相手と強さが違う。',
    see: ['lawHierarchy'],
  },
  voluntaryStd: {
    title: '任意の基準',
    short: '学会の規準・示方書・指針、業界の基準、JIS など、それ自体には守る義務のない基準。',
    body: '法令・告示が引用したり、契約(仕様書)で指定したりすると、守る義務が生じる。任意の基準を使うときは、法令の規定を満たす方法として使えるのか(代わりになるのか)、それを補う資料なのかを確かめる。',
    see: ['lawHierarchy', 'contractSpec'],
  },
  contractSpec: {
    title: '契約で指定する基準',
    short: '工事や業務の契約では、仕様書(共通仕様書・特記仕様書)で、使う基準とその版を指定する。',
    body: '特記仕様書は、その契約だけの決まりで、共通仕様書より優先するのがふつう。任意の基準も、仕様書で指定されると守る義務が生じる。',
    see: ['voluntaryStd', 'transitional'],
  },
  transitional: {
    title: '経過措置',
    short: '基準が改められたとき、しばらくの間、前の版で設計してもよいとする決まり。',
    body: '改めた版の附則や、施行の通知で決まる。どの時点(契約の日・設計を始めた日・申請の日など)で判断するかも、そこに書かれている。経過措置で前の版を使う場合も、その理由と、改めた版との違いの影響を確かめる。',
    see: ['contractSpec'],
  },
  applyMutatis: {
    title: '準用',
    short: '適用範囲の外のものに、似たものの基準を当てはめて使うこと。',
    body: '基準の前提(構造の形式・寸法・材料・荷重・使い方)のどこが違うかを示し、その違いが結果に効かないこと、または補正したことを説明する必要がある。',
    see: ['alternative'],
  },
  alternative: {
    title: '代替の手法',
    short: '基準が標準とする方法の代わりに、同じ性能が確かめられる別の方法を使うこと。',
    body: '基準が、標準の方法と並べて「同等以上の性能が確かめられる方法」を認めている場合に使える(性能規定)。試験・詳しい解析・実績などで、同じ性能があることを示す。認める手続き(大臣の認定・審査など)が決まっているものもある。',
    see: ['applyMutatis'],
  },
  clauseReading: {
    title: '本文・解説・参考資料',
    short: '基準の本文は守るべき規定、解説はその根拠と考え方、参考資料は例やデータで、規定ではない。',
    body: '本文の語尾で強さが違う。「〜しなければならない」「〜するものとする」は守る規定、「〜を標準とする」は、理由があれば別の方法も使える規定、「〜するのがよい」「〜が望ましい」は推奨。解説の数値や例を、本文の規定のように引用しない。',
    see: ['voluntaryStd'],
  },
  mixStandards: {
    title: '基準の組み合わせ',
    short: '荷重は一つの基準、照査は別の基準、のように複数の基準を組み合わせて使うこと。',
    body: '基準ごとに、安全の余裕を荷重の側と材料の側にどう振り分けるかが違う。荷重係数・材料係数・安全率を、出どころの違う基準から取ると、余裕を二重に見込んだり、落としたりする。',
    see: ['asd', 'lsd', 'safetyFactor'],
  },
  // --- A2-1 土木の法令・技術基準 ---
  facilityLaw: {
    title: '施設ごとの法令の系列',
    short: '道路は道路法、河川は河川法、港湾は港湾法、鉄道は鉄道営業法、のように、施設の種類ごとに別々の法律の系列で決まりが作られている。',
    body: '系列ごとに、構造の基準(政令・省令)と技術基準(通知・告示・通達)の示し方が違う。一つの構造物が二つ以上の系列にまたがることも多い(川を渡る道路の橋など)。',
    see: ['lawHierarchy', 'permitConsult'],
  },
  permitConsult: {
    title: '許可・協議',
    short: 'ほかの施設の区域に構造物を設けるとき、その施設の管理者の許可を受けたり、協議したりすること。',
    body: '例えば河川の区域に橋脚を立てるには、河川管理者の許可が要る。審査で決まった条件(桁下の高さ・橋脚の位置・施工の時期の制限など)は、設計の条件になる。',
    see: ['facilityLaw'],
  },
  structOrder: {
    title: '構造令',
    short: '道路構造令・河川管理施設等構造令のように、施設の構造の一般的な技術的基準を決める政令。',
    body: '性能や寸法の最低限を「〜以上とする」の形で決めることが多い。細目は施行規則(省令)や、国の通知の技術基準で示される。',
    see: ['facilityLaw', 'freeboard'],
  },
  freeboard: {
    title: '余裕高',
    short: '堤防の高さや橋の桁下の高さを決めるとき、計画高水位の上に加える高さの余裕。',
    body: '波・流木・水位の計算の不確かさなどに備える。計画高水流量の区分で段々に決まり、流量が大きい川ほど大きい。',
    see: ['structOrder'],
  },
  techStdNotice: {
    title: '通知の技術基準と学会の示方書',
    short: '国が通知の形で示す技術基準(道路橋示方書の本文など)と、学会が刊行する示方書(コンクリート標準示方書など)は、名前が似ていても効き方が違う。',
    body: '通知の技術基準は、国の機関が設計・審査で従うもの。学会の示方書は任意の基準で、発注者の要領や契約で指定されて効く。どちらも、版を必ず書く。',
    see: ['notice', 'voluntaryStd'],
  },
  designManual: {
    title: '設計要領',
    short: '発注者(施設の管理者・事業者)が、技術基準の上に、自分の施設の管理の考え方を反映して作る設計の決まり。',
    body: '技術基準の決まりを細かくしたり、上乗せしたりする。契約で指定されると守る義務が生じる。要領が前提にしている技術基準の版も確かめる。',
    see: ['contractSpec', 'techStdNotice'],
  },
};

/** 用語と、式の中の記号の説明を合わせた表 */
const ENTRIES: Record<string, Entry> = { ...GLOSSARY, ...SYM_ENTRIES };

/** 説明の見出し(無ければ id) */
export const entryTitle = (k: string) => ENTRIES[k]?.title ?? k;
/** 説明があるか */
export const hasEntry = (k: string) => k in ENTRIES;

/** 図の中の数値の求め方。lines = 式(LaTeX)の段、上から順に。over = 記号の読み替え(開いた場所のものを引き継ぐ) */
export interface Derivation {
  title: string;
  lines: string[];
  note?: string;
  over?: SymOverride;
}
/** ポップアップに出すもの: 用語・記号の id か、数値の求め方 */
export type Item = string | Derivation;

const Ctx = createContext<(k: Item) => void>(() => {});
export const useGlossary = () => useContext(Ctx);

export function GlossaryProvider({ children }: { children: ReactNode }) {
  // 開いた順に積む(説明の中の記号・関連の用語を開くと積み、「戻る」で1つ前へ)
  const [stack, setStack] = useState<Item[]>([]);
  const closeRef = useRef<HTMLButtonElement>(null);
  const backRef = useRef<HTMLElement | null>(null);
  const top = stack.length ? stack[stack.length - 1] : null;
  useEffect(() => {
    if (!top) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setStack([]);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [top]);
  const open = (k: Item) => {
    setStack((s) => {
      if (!s.length) backRef.current = document.activeElement as HTMLElement;
      return [...s, k];
    });
  };
  const close = () => {
    setStack([]);
    backRef.current?.focus();
  };
  const back = () => setStack((s) => s.slice(0, -1));
  const e = typeof top === 'string' ? ENTRIES[top] : null;
  const d = top && typeof top !== 'string' ? top : null;
  const title = e ? e.title : d ? d.title : '';
  return (
    <Ctx.Provider value={open}>
      {children}
      {top && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 p-3 sm:items-center" onClick={close}>
          <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-studio-900 p-4 shadow-xl" onClick={(ev) => ev.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {d && <p className="text-xs font-bold text-comp">求め方</p>}
                <p className="text-lg font-bold">{title}</p>
              </div>
              <div className="flex shrink-0 gap-1.5">
                {stack.length > 1 && (
                  <button onClick={back} className="rounded-lg border border-studio-600 px-2.5 py-1 text-sm">
                    戻る
                  </button>
                )}
                <button ref={closeRef} onClick={close} className="rounded-lg border border-studio-600 px-2.5 py-1 text-sm">
                  閉じる
                </button>
              </div>
            </div>
            {e && (
              <>
                <p className="mt-2 text-[15px] font-bold leading-relaxed">{e.short}</p>
                {e.sym && <p className="num mt-2 rounded-lg bg-studio-800 px-2.5 py-1.5 text-[14px]">{e.sym}</p>}
                {e.body && <p className="mt-2 text-[14px] leading-[1.8] text-ink-dim">{e.body}</p>}
                {e.see && (
                  <p className="mt-3 flex flex-wrap gap-1.5 text-xs">
                    <span className="text-ink-dim">関連:</span>
                    {e.see.map((k) => (
                      <button key={k} onClick={() => open(k)} className="rounded-full border border-comp/50 px-2 py-0.5 font-bold text-comp">
                        {ENTRIES[k].title}
                      </button>
                    ))}
                  </p>
                )}
              </>
            )}
            {d && (
              <SymScope over={d.over ?? {}}>
                <ol className="mt-2 space-y-2 rounded-lg bg-studio-800 px-3 py-2 text-[16px]">
                  {d.lines.map((t, i) => (
                    <li key={i}>
                      <FitTex>{String.raw`\displaystyle ` + t}</FitTex>
                    </li>
                  ))}
                </ol>
                {d.note && <p className="mt-2 text-[14px] leading-[1.8] text-ink-dim">{d.note}</p>}
                <p className="mt-2 text-xs text-ink-dim">式の中の記号は、押すと説明が出る。</p>
              </SymScope>
            )}
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}

/** 押すと説明が出る用語 */
export function Term({ id, children }: { id: string; children?: ReactNode }) {
  const open = useGlossary();
  return (
    <button type="button" className="term" onClick={() => open(id)}>
      {children ?? GLOSSARY[id].title}
    </button>
  );
}
