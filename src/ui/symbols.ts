// 式の中の記号を、押すと説明が出るようにするための表。
// Tex・FitTex が式を描く前に tagSymbols で記号を \htmlData{sym=…}{…} で包み、押されたら用語の説明(glossary.tsx)を開く。
// 新しい記号を式に出したら、SYM_ENTRIES と SYMS の両方に足す(点検は scratchpad の audit の手順。押せない記号を 0 にする)。

/** 用語の説明と同じ形(glossary.tsx の Entry)。sym = 式や代表的な値 */
export interface SymEntry {
  title: string;
  short: string;
  body?: string;
  sym?: string;
  see?: string[];
}

export const SYM_ENTRIES: Record<string, SymEntry> = {
  // --- つり合い・反力・断面力(A1-1) ---
  s_SFx: { title: 'ΣFx(左右の力の合計)', short: '構造物(または切り出した部分)に働く、左右の向きの力の合計。', body: '静止していれば 0。右向きを正とすることが多い。', see: ['equilibrium'] },
  s_SFy: { title: 'ΣFy(上下の力の合計)', short: '構造物(または切り出した部分)に働く、上下の向きの力の合計。', body: '静止していれば 0。上向きを正とすることが多い。荷重の合計と反力の合計が等しい、という確かめに使う。', see: ['equilibrium', 'reaction'] },
  s_SM: { title: 'ΣM(回そうとする力の合計)', short: 'ある点のまわりに、構造物を回そうとする力(力 × 腕の長さ)の合計。', body: '静止していれば、どの点のまわりで考えても 0。反力を求めるときは、未知の反力が通る点のまわりで考えると、未知数が1つ減る。断面力の曲げモーメント M とは別の使い方。', see: ['equilibrium', 'moment'] },
  s_R: { title: 'RA・RB(反力)', short: '支点 A(左)・B(右)が梁を押し返す力。上向きを正とする。', body: '図1-1・1-2 の灰色の矢印。単純梁に等分布荷重なら、左右に半分ずつ。', sym: '例: 単純梁・等分布荷重で RA = RB = wL/2', see: ['reaction'] },
  s_x: { title: 'x(位置)', short: '梁の左端からの距離(m)。', body: '断面力の式は、x の位置で梁を切ったときの値を表す。', see: ['sectionForce'] },
  s_w: { title: 'w(分布荷重の強さ)', short: '梁の長さ 1 m あたりにかかる荷重(kN/m)。下向きを正とする。', body: '等分布荷重なら、梁全体の荷重の合計は w × L。', sym: '図1-2 では 10 kN/m', see: ['sectionForce'] },
  s_V: { title: 'V(せん断力)', short: '切り口を、軸と直角にずらそうとする力(kN)。', body: '切り口より左にある上下の力の合計(上向きが正)。図1-2 の「切る位置」で、反力から切り口までの荷重を引いた値になる。', sym: 'V = (左の反力) − (切り口より左の荷重)', see: ['shear', 'sectionForce'] },
  s_M: { title: 'M(曲げモーメント)', short: '部材を曲げようとする力の大きさ(kN·m)。下側が引張になる向きを正とする。', body: '切り口より左にある力に、切り口までの距離を掛けて足したもの(固定端があれば、その曲げも足す)。', see: ['moment', 'sectionForce'] },
  s_MB: { title: 'MB(右端の固定端の曲げモーメント)', short: '右端が固定されているとき、壁が梁の回転を止めることで生じる曲げモーメント。', body: '右端(x = L)での曲げモーメントの値。両端固定で荷重が左右対称なら MA と同じ。集中荷重が左右どちらかに寄ると、荷重に近い端の方が大きい。', see: ['moment', 'indeterminate'] },
  s_MA: { title: 'MA(固定端の曲げモーメント)', short: '左端が固定されているとき、壁が梁の回転を止めることで生じる曲げモーメント。', body: '左端(x = 0)での曲げモーメントの値。単純梁(ピンの支点)では 0。両端固定・等分布荷重なら −wL²/12(上側が引張)。', see: ['moment', 'indeterminate'] },
  s_Pload: { title: 'P(集中荷重)', short: '1点に集中してかかる荷重(kN)。下向きを正とする。', body: '図1-2 では 60 kN(等分布荷重の合計と同じ大きさ)。集中荷重の位置では、せん断力図が P だけ段差になる。', see: ['sectionForce'] },
  s_a: { title: 'a(集中荷重の位置)', short: '梁の左端から、集中荷重がかかる点までの距離(m)。', body: '図1-2 では、矢印をつかんで動かせる。', see: ['sectionForce'] },
  s_dMdx: { title: 'dM/dx(曲げモーメントの傾き)', short: '位置 x が少し進んだときの、曲げモーメントの増え方。せん断力 V に等しい。', body: '曲げモーメント図の傾きを見れば、せん断力が分かる。傾きが 0 になる所(V = 0)で、曲げモーメントが最大または最小になる。', see: ['moment', 'shear'] },
  s_dVdx: { title: 'dV/dx(せん断力の傾き)', short: '位置 x が少し進んだときの、せん断力の増え方。下向きの分布荷重 w に −1 を掛けたもの。', body: '等分布荷重なら傾きが一定なので、せん断力図は直線になる。荷重のない区間では傾き 0(せん断力は一定)。', see: ['shear'] },
  s_N: { title: 'N(軸力)', short: '部材の軸の方向に押す・引く力(kN)。', body: 'この教材では引張を正とする(分野・ソフトで逆のこともある)。', see: ['axial'] },
  s_A: { title: 'A(断面積)', short: '部材を輪切りにした面の面積(mm²)。', body: '幅 200 mm・高さ 400 mm の長方形なら 80,000 mm²。', see: ['stress'] },
  s_I: { title: 'I(断面二次モーメント)', short: '断面の形で決まる、曲げにくさの量(mm⁴)。', body: '中立軸から遠い所に材料が多いほど大きい。長方形なら bh³/12 で、高さを2倍にすると8倍。', sym: '長方形: I = bh³/12', see: ['stiffness'] },
  s_y: { title: 'y(中立軸からの距離)', short: '断面の中の点の、中立軸(曲げで伸びも縮みもしない線)からの距離(mm)。', body: '曲げの応力は y に比例し、上下の縁(y が最大)で最大になる。', see: ['stress'] },
  s_Z: { title: 'Z(断面係数)', short: '曲げで縁に生じる応力を求めるための、断面の量(mm³)。', body: 'I を、中立軸から縁までの距離で割ったもの。長方形なら bh²/6。', sym: '長方形: Z = bh²/6', see: ['stress'] },
  s_sig: { title: 'σ(応力)', short: '断面の中の一点にかかる、単位面積あたりの力(N/mm²)。', body: '軸力なら断面の平均 N/A、曲げなら中立軸からの距離に比例する。', see: ['stress'] },
  s_sigmax: { title: 'σmax(縁の最大応力)', short: '曲げで、断面の上下の縁に生じる最大の応力。', body: '材料の強さと比べるのは、ふつうこの縁の値。', sym: 'σmax = M/Z', see: ['stress'] },
  s_eps: { title: 'ε(ひずみ)', short: 'もとの長さに対する伸び縮みの割合(単位なし)。', body: '弾性の範囲では応力に比例する(ε = σ/E)。', see: ['strain'] },
  s_E: { title: 'E(ヤング係数)', short: '材料の伸びにくさ(N/mm²)。応力 ÷ ひずみ。', body: '鋼でおよそ 2.0×10⁵ N/mm²、コンクリートはその 1/10 前後(強度で変わる)。強さ(どこまで耐えるか)とは別の量。', see: ['stiffness', 'strain'] },
  s_EI: { title: 'EI(曲げ剛性)', short: '材料の伸びにくさ E と、断面の曲げにくさ I を掛けた、梁の曲げにくさ(kN·m²)。', body: 'たわみは EI に反比例する。不静定の構造では、EI の比で力の配り方が変わる。', see: ['stiffness'] },
  s_delta: { title: 'δ(たわみ)', short: '荷重で梁が下がる量(mm)。', body: '単純梁に等分布荷重なら中央で最大。スパン L の4乗に比例するので、スパンが少し違うだけで大きく変わる。', sym: '単純梁・等分布: δ = 5wL⁴/(384EI)', see: ['compat'] },
  s_L: { title: 'L(スパン)', short: '梁の支点の間の長さ(m)。', body: '図1-2 では 6 m。', see: ['sectionForce'] },
  s_Mp: { title: 'Mp(全塑性モーメント)', short: '断面全体が降伏して、それ以上曲げに耐えられなくなるときの曲げモーメント。', body: 'ここに届いた所が塑性ヒンジになる。粘りがあれば、曲げを Mp に保ったまま回転し、増えた荷重はほかの所が受け持つ。', see: ['hinge'] },
  s_w1: { title: 'w1(最初に Mp に届く荷重)', short: '両端固定梁で、端の曲げが先に Mp に届くときの等分布荷重。', sym: 'w1 = 12Mp/L²', see: ['hinge'] },
  s_wu: { title: 'wu(崩壊する荷重)', short: '端と中央の3か所が Mp に届き、梁が崩壊の形になるときの等分布荷重。', body: '粘りがあれば w1 の 4/3 倍まで耐える(力の再配分)。', sym: 'wu = 16Mp/L²', see: ['hinge', 'indeterminate'] },

  // --- 荷重・組合せ・設計法(A1-2) ---
  s_D: { title: 'D(固定荷重)', short: '構造物そのものの重さなど、いつも同じ大きさで働く荷重。', body: '材料の単位体積重量と寸法から求めるので、ばらつきが小さい。', see: ['deadLoad'] },
  s_Llive: { title: 'L(活荷重・積載荷重)', short: '人・車・物など、時間とともに大きさや位置が変わる荷重。', body: 'ばらつきが大きいので、限界状態設計法では固定荷重より大きな荷重係数を掛けるのがふつう。この単元の L はスパンではなく、この荷重を表す。', see: ['liveLoad'] },
  s_gD: { title: 'γD(固定荷重の荷重係数)', short: '固定荷重に掛ける係数。ばらつきが小さいので 1 に近い。', body: 'この単元の値(1.1)は説明用の仮の値。実際の値は、基準・荷重の組合せごとに決まる。', see: ['loadFactor'] },
  s_gL: { title: 'γL(活荷重の荷重係数)', short: '活荷重に掛ける係数。ばらつきが大きいので γD より大きい。', body: 'この単元の値(1.3)は説明用の仮の値。実際の値は、基準・荷重の組合せごとに決まる。', see: ['loadFactor'] },
  s_gm: { title: 'γm(材料係数)', short: '材料の強さのばらつきを見込んで、強さを割り引く係数。', body: '強さの特性値を γm で割って設計の強さにする。この単元の値(1.3)は説明用の仮の値。', see: ['materialFactor'] },
  s_gw: { title: 'γw(水の単位体積重量)', short: '水 1 m³ の重さ。およそ 9.8 kN/m³。', body: '海水では少し重い(およそ 10.1 kN/m³)。土砂を含む水も重くなる。', see: ['hydro'] },
  s_gs: { title: 'γ(土の単位体積重量)', short: '土 1 m³ の重さ(kN/m³)。', body: '土の種類と湿り具合で変わる(この単元の例では 18 kN/m³)。地下水より下では、浮力の分を引いた値(水中単位体積重量)を使う。', see: ['earthPressure'] },
  s_h: { title: 'h(深さ・高さ)', short: '水面や地表面から測った深さ(m)。', body: '静水圧・土圧は深さに比例して大きくなる。', see: ['hydro', 'earthPressure'] },
  s_p: { title: 'p(圧力の強さ)', short: '壁 1 m² あたりにかかる力(kN/m² = kPa)。', body: '静水圧は p = γw h、土圧は p = Kγh。深さに比例するので、分布は三角形になる。', see: ['hydro', 'earthPressure'] },
  s_P: { title: 'P(圧力の合力)', short: '三角形に分布する圧力を、1本の力にまとめたもの(壁の奥行き 1 m あたり、kN/m)。', body: '三角形の面積なので、深さ h の2乗に比例する。働く位置は底から h/3 の高さ。', sym: '静水圧: P = γw h²/2', see: ['resultant', 'hydro'] },
  s_K: { title: 'K(土圧係数)', short: '土の鉛直の重さのうち、どれだけが横向きの圧力になるかの割合。', body: '壁が動かないとき(静止土圧 K0)、土から離れる向きに動くとき(主働土圧 Ka、小さい)、土を押す向きに動くとき(受働土圧 Kp、大きい)で値が大きく違う。', see: ['earthPressure'] },
  s_Ka: { title: 'Ka(主働土圧係数)', short: '壁が土から離れる向きに少し動いたときの土圧係数。', body: 'ランキンの理論では Ka = (1 − sin φ)/(1 + sin φ)。φ = 30° で 1/3。', see: ['earthPressure'] },
  s_K0: { title: 'K0(静止土圧係数)', short: '壁が動かないときの土圧係数。', body: '正規圧密の土では、経験式 K0 = 1 − sin φ(ヤーキーの式)がよく使われる。φ = 30° で 0.5。', see: ['earthPressure'] },
  s_Kp: { title: 'Kp(受働土圧係数)', short: '壁が土を押す向きに動いたときの土圧係数。', body: 'ランキンの理論では Kp = (1 + sin φ)/(1 − sin φ)。φ = 30° で 3。大きく動かないと発揮されないので、設計では割り引いて使うことが多い。', see: ['earthPressure'] },
  s_phi: { title: 'φ(内部摩擦角)', short: '土の粒どうしの、ずれにくさを角度で表した値。', body: '砂で 30° 前後。大きいほど土は崩れにくく、主働土圧は小さい。', see: ['earthPressure'] },
  s_hw: { title: 'hw(底面から地下水面までの高さ)', short: '構造物の底面から、地下水面(または外の水面)までの高さ(m)。', body: '揚圧力の強さは γw hw。どの水位を使うか(ふだん・洪水時・工事中)で値が大きく変わるので、設計条件の水位の根拠を確かめる。', see: ['uplift'] },
  s_B: { title: 'B(底面の幅)', short: '構造物の底面の幅(m)。', body: '揚圧力の合力は、底面の水圧 × 幅(奥行き 1 m あたり)。', see: ['uplift'] },
  s_Ma: { title: 'Ma(許容曲げモーメント)', short: '常時に使ってよい曲げモーメントの上限(許容応力度設計法)。', body: '暴風時・地震時などの一時的な状態では、これに割増しの係数を掛けた値と比べる。この単元の値(80 kN·m)は例の値。', see: ['asd', 'temporary'] },
  s_U: { title: 'U(揚圧力)', short: '構造物の底面を、下から押し上げる水の圧力の合力。', body: '底面の深さの水圧 × 底面の面積。構造物の重さを打ち消す向きに働くので、浮き上がりや滑りの照査で効く。', see: ['uplift'] },
  s_W: { title: 'W(構造物の重さ)', short: '浮き上がりに抵抗する、構造物(と上に載る土など)の重さ。', body: '浮き上がりの照査では、重さを大きめに見ると危険側なので、確実に期待できる重さだけを数える。', see: ['uplift'] },
  s_S: { title: 'S(荷重の効果)', short: '荷重によって部材に生じる断面力や応力。', body: '荷重そのものではなく、構造に入れて計算した結果の量(軸力・曲げモーメント・応力など)。', see: ['lsd'] },
  s_Rr: { title: 'R(抵抗・耐力)', short: '部材が耐えられる断面力や応力の上限。', body: '材料の強さと断面の寸法から決まる。この単元の R は反力ではない。', see: ['strength', 'lsd'] },
  s_sa: { title: 'σa(許容応力度)', short: '材料の強さを安全率で割った、使ってよい応力の上限。', body: '許容応力度設計法では、荷重を掛け算せずに求めた応力が、これ以下であることを確かめる。', sym: 'σa = 強さ ÷ 安全率', see: ['asd', 'safetyFactor'] },
  s_Fs: { title: 'Fs(安全率)', short: '強さ(耐えられる値)が、働く値の何倍あるか。', body: '許容応力度設計法では、余裕をこの1つの数にまとめて持たせる。この単元の値(1.7)は説明用の仮の値。', see: ['safetyFactor'] },
  s_Sd: { title: 'Sd(設計の荷重の効果)', short: '荷重係数を掛けた荷重で求めた断面力。', sym: 'Sd = γD·D + γL·L から求めた断面力', see: ['lsd', 'loadFactor'] },
  s_Rd: { title: 'Rd(設計耐力)', short: '材料係数などで割り引いた耐力。', sym: 'Rd = 耐力の特性値 ÷ γm', see: ['lsd', 'materialFactor'] },
  s_tauf: { title: 'τf(せん断強さ)', short: '土がずれて壊れるときの、面の上のせん断応力。', body: '粘着力のない土(砂など)では τf = σ tan φ。面を押す力 σ が大きいほど、ずれにくい。', see: ['earthPressure'] },
  s_sig1: { title: 'σ1(最大主応力)', short: '土の一点で、向きを変えて見たときに最も大きい垂直応力。', body: '主働状態では縦の σv、受働状態では横の σh が σ1 になる。', see: ['earthPressure'] },
  s_sig3: { title: 'σ3(最小主応力)', short: '土の一点で、向きを変えて見たときに最も小さい垂直応力。', body: 'σ1 との差が大きいほど、土はずれて壊れやすい。', see: ['earthPressure'] },
  s_sigv: { title: 'σv(鉛直応力)', short: '深さ z の土を、上から押す応力(上の土の重さ)。', body: '地表面に載る物がなく地下水もなければ σv = γz。壁が動いても変わらない。', sym: 'σv = γz', see: ['earthPressure'] },
  s_sigh: { title: 'σh(水平応力)', short: '深さ z の土が、横に押す応力。壁が受ける土圧はこれ。', body: 'σv と違い、壁が動くと変わる。σh = Kσv。', sym: 'σh = K σv', see: ['earthPressure'] },
  s_u: { title: 'u(底面の水圧)', short: '構造物の底面の深さでの水圧(kPa)。', sym: 'u = γw hw', see: ['uplift'] },
  s_z: { title: 'z(深さ)', short: '地表面から測った深さ(m)。', see: ['earthPressure'] },
  s_gc: { title: 'γc(コンクリートの単位体積重量)', short: 'コンクリート 1 m³ の重さ(kN/m³)。', body: '鉄筋コンクリートで 24〜24.5 kN/m³ 程度が多い(基準で値が決まる)。この単元の例では 24.5。', see: ['deadLoad'] },
  s_Ac: { title: 'Ac(コンクリートの断面積)', short: '断面の中で、コンクリートが占める面積(m²)。奥行き 1 m あたりの重さは γc Ac。', see: ['deadLoad'] },
  s_Rk: { title: 'Rk(耐力の特性値)', short: '材料の強さの特性値(規格値など)から求めた耐力。', body: '多くの材料がそれ以上の強さを持つように決めた値。', see: ['materialFactor'] },
  // ---- A1-3 鉄筋コンクリート
  s_brc: { title: 'b(断面の幅)', short: '長方形の断面の幅(mm)。', body: 'この単元の例では 400 mm。', see: ['rcSection'] },
  s_drc: { title: 'd(有効高さ)', short: '断面の圧縮の縁から、引張鉄筋の中心までの距離(mm)。', body: '全高 h ではない。h − かぶり − スターラップの径 − 主鉄筋の径/2。曲げ耐力はほぼ d に比例するので、図面の寸法から求まる値と合っているかを確かめる。この単元の例では 600 mm。', sym: 'd = h − c − φs − φ/2', see: ['effectiveDepth'] },
  s_hsec: { title: 'h(断面の全高)', short: '断面の上の縁から下の縁までの高さ(mm)。', body: 'この単元の例では 670 mm。', see: ['rcSection'] },
  s_As: { title: 'As(引張鉄筋の断面積)', short: '引張側に入れた主鉄筋の断面積の合計(mm²)。', body: 'D25 1本で 506.7 mm²(公称の断面積)。3-D25 なら 1,520 mm²。', see: ['rcSection'] },
  s_Aw: { title: 'Aw(スターラップ1組の断面積)', short: '1か所に入れたスターラップの、せん断を受け持つ足の断面積の合計(mm²)。', body: 'D13 の2本足なら 2 × 126.7 = 253.4 mm²。', see: ['stirrup'] },
  s_fy: { title: 'fy(鉄筋の降伏強度)', short: '鉄筋が降伏する応力(N/mm²)。', body: 'SD345 なら 345 N/mm²(規格の下限の値)。', see: ['ductility'] },
  s_fwy: { title: 'fwy(スターラップの降伏強度)', short: 'スターラップの鉄筋が降伏する応力(N/mm²)。', body: 'この単元の例では主鉄筋と同じ 345 N/mm²。', see: ['stirrup'] },
  s_fc: { title: "f'c(コンクリートの圧縮強度)", short: 'コンクリートが押しつぶされるときの応力(N/mm²)。設計基準強度。', body: '円柱の試験体を押して決める。この単元の例では 24 N/mm²。引張強度はこのおよそ 1/10 以下。', see: ['rcMaterial'] },
  s_ft: { title: 'ft(コンクリートの引張強度)', short: 'コンクリートが引張で割れるときの応力(N/mm²)。', body: '圧縮強度のおよそ 1/10 以下で、ばらつきも大きい。この単元では土木学会示方書の特性値の形 0.23 f\'c^(2/3) を使った(24 N/mm² で約 1.9)。', see: ['rcMaterial'] },
  s_fvc: { title: 'fvc(コンクリートのせん断強度の基本の値)', short: 'コンクリートが受け持つせん断の、単位面積あたりの強さ(N/mm²)。', body: '土木学会示方書の形では 0.20 f\'c^(1/3)(上限あり)。安全係数は掛けていない。', see: ['shearCrack'] },
  s_Es: { title: 'Es(鉄筋のヤング係数)', short: '鉄筋の伸びにくさ(N/mm²)。', body: '2.0×10⁵ N/mm²。降伏するまでは σs = Es εs。', see: ['rcMaterial'] },
  s_ecu: { title: 'εcu(コンクリートの終局ひずみ)', short: 'コンクリートが圧縮で壊れるときの、縁のひずみ。', body: '多くの基準で 0.0035 前後(強度が高いと小さくなる)。曲げ耐力は、圧縮の縁がこのひずみに達したときで決める。', see: ['stressBlock'] },
  s_es: { title: 'εs(鉄筋のひずみ)', short: '引張鉄筋の位置でのひずみ。', body: '断面のひずみは直線に分布する(平面保持)ので、εs = εcu (d − x)/x。εy を超えていれば鉄筋は降伏している。', see: ['balanced'] },
  s_ey: { title: 'εy(鉄筋の降伏ひずみ)', short: '鉄筋が降伏し始めるひずみ。', sym: 'εy = fy / Es', body: 'SD345 で 345 / 200,000 ≈ 0.0017。', see: ['ductility'] },
  s_sigs: { title: 'σs(鉄筋の応力)', short: '鉄筋1本あたりの、単位面積あたりの引張の力(N/mm²)。', body: '降伏するまでは Es εs、降伏した後は fy で頭打ち。', see: ['rcSection'] },
  s_ablk: { title: 'a(等価応力ブロックの深さ)', short: '圧縮側の応力を、一様な四角い分布に置きかえたときの深さ(mm)。', body: 'a = β x(β は 0.8 前後。基準で違う)。', see: ['stressBlock'] },
  s_xna: { title: 'x(中立軸の深さ)', short: '圧縮の縁から、ひずみが 0 になる位置(中立軸)までの深さ(mm)。', body: 'x より上が圧縮、下が引張。鉄筋が多いほど x は深くなる。', see: ['stressBlock', 'balanced'] },
  s_Trc: { title: 'T(鉄筋の引張力)', short: '引張鉄筋が受け持つ力の合計(kN)。', sym: 'T = As σs(降伏していれば As fy)', see: ['rcSection'] },
  s_Crc: { title: 'C(コンクリートの圧縮力)', short: '圧縮側のコンクリートが受け持つ力の合計(kN)。', sym: 'C = k1 f\'c b a', body: '断面の中の力のつり合いから、C = T。', see: ['stressBlock'] },
  s_zarm: { title: 'z(腕の長さ)', short: '圧縮力 C と引張力 T の間の距離(mm)。', body: '曲げ耐力 = T × z。等価応力ブロックでは z = d − a/2。ひび割れた後の概算では約 7d/8、せん断の式では d/1.15。', see: ['rcSection'] },
  s_Mu: { title: 'Mu(曲げ耐力)', short: '断面が耐えられる最大の曲げモーメント(kN·m)。', body: 'この単元では安全係数を掛けない値。設計では材料係数・部材係数で割り引く。', see: ['stressBlock'] },
  s_Mcr: { title: 'Mcr(ひび割れ曲げモーメント)', short: 'コンクリートの引張の縁が割れるときの曲げモーメント(kN·m)。', sym: 'Mcr = ft Z', body: '鉄筋が受け持てる力が Mcr より小さいと、ひび割れた瞬間に壊れる。これを防ぐのが最小鉄筋量。', see: ['minRebar'] },
  s_k1: { title: 'k1(応力ブロックの応力の係数)', short: '等価応力ブロックの応力を f\'c の何倍とするか。', body: 'この単元では 0.85(基準で少し違う)。', see: ['stressBlock'] },
  s_beta1: { title: 'β(応力ブロックの深さの係数)', short: '等価応力ブロックの深さ a を、中立軸の深さ x の何倍とするか。', body: 'この単元では 0.8(基準で違う。強度が高いと小さくなる)。', see: ['stressBlock'] },
  s_Vc: { title: 'Vc(コンクリートが受け持つせん断耐力)', short: 'スターラップなしで、コンクリートが受け持てるせん断力(kN)。', body: '圧縮側のコンクリート・ひび割れ面のかみ合い・主鉄筋のだぼの働きの合計。基準の式で、強度・有効高さ・鉄筋量から求める。', see: ['shearCrack'] },
  s_Vs: { title: 'Vs(スターラップが受け持つせん断耐力)', short: '斜めのひび割れを横切るスターラップが受け持てるせん断力(kN)。', sym: 'Vs = Aw fwy z / s', see: ['stirrup'] },
  s_src: { title: 's(スターラップの間隔)', short: 'スターラップを梁の軸の方向に並べる間隔(mm)。', body: '狭いほど、斜めのひび割れを横切る本数が増える。間隔には上限がある(値は基準で決まる)。', see: ['stirrup'] },
  s_bd: { title: 'βd(寸法の効果)', short: '有効高さが大きいほど、せん断の強さが下がることを表す係数。', sym: 'βd = (1000/d)^(1/4)', body: '大きな部材ほど、ひび割れ面のかみ合いが効きにくい。上限がある。', see: ['shearCrack'] },
  s_bp: { title: 'βp(主鉄筋の量の効果)', short: '引張鉄筋が多いほど、せん断の強さが上がることを表す係数。', sym: 'βp = (100 As/(b d))^(1/3)', body: '鉄筋が多いとひび割れが開きにくく、だぼの働きも増える。上限がある。', see: ['shearCrack'] },
  s_n: { title: 'n(本数)', short: '斜めのひび割れを横切るスターラップの組の数。', see: ['stirrup'] },
  s_crc: { title: 'c(かぶり)', short: 'コンクリートの表面から、いちばん外側の鉄筋(多くはスターラップ)の表面までの厚さ(mm)。', body: '鉄筋を、さび・火・付着の割れから守る。図面の寸法で確かめる。', see: ['cover'] },
  s_kc: { title: 'k(中性化の速さの係数)', short: '中性化の深さが √(年) に比例して進むときの係数(mm/√年)。', body: 'セメントの種類・水セメント比・屋内か屋外かで大きく変わる。この単元の値は説明用の例。', see: ['carbonation'] },
  s_tyr: { title: 't(年数)', short: 'コンクリートを打ってからの年数。', see: ['carbonation'] },
  s_dia: { title: 'φ(鉄筋の直径)', short: '鉄筋の公称の直径(mm)。', body: 'D25 で 25.4 mm、D13 で 12.7 mm。定着長や重ね継手の長さは、直径の何倍(例: 40φ)で表すことが多い。', see: ['anchorage'] },
  s_phiS: { title: 'φs(スターラップの直径)', short: 'スターラップの鉄筋の公称の直径(mm)。D13 で 12.7 mm。', see: ['stirrup'] },
  s_tau: { title: 'τ(付着の強さ)', short: '鉄筋とコンクリートの間で、ずれずに伝えられる単位面積あたりの力(N/mm²)。', body: '異形鉄筋の節がコンクリートにかみ合って生じる。コンクリートの強度・かぶり・鉄筋の位置で変わる。この単元の値(2.0)は説明用の例。', see: ['bond', 'anchorage'] },
  s_ld: { title: 'l(定着長)', short: '鉄筋を、力を伝えたい位置から先へ埋め込む長さ(mm)。', body: '付着で鉄筋の降伏の力を伝えきれる長さが要る。', see: ['anchorage'] },
  s_pi: { title: 'π(円周率)', short: '3.14…。鉄筋の周の長さは π φ。' },
  s_Lrc: { title: 'L(スパン)', short: '梁の支点の間の長さ(m)。', body: '図3-2 では 4 m。', see: ['rcSection'] },
  s_bsec: { title: 'b(断面の幅)', short: '長方形の断面の幅(mm)。', body: '図1-3 では 200 mm。', see: ['stress'] },
  s_Hf: { title: 'H(水平力)', short: '構造物を横に押す力(kN)。地震・風などで生じる。', body: '図1-4 では、上の梁を介して2本の柱に分かれて伝わる。', see: ['stiffness'] },
  // --- A1-4 鋼構造学 ---
  s_sy: { title: 'σy(降伏点)', short: '鋼が降伏し始める応力(N/mm²)。', body: 'この単元では SM400 の例として 235 N/mm²(規格の値は板厚で変わる)。ここを超えると、力をほとんど増やさずに伸びが進む。', see: ['yieldSteel'] },
  s_su: { title: 'σu(引張強さ)', short: '鋼が耐えられる最大の応力(N/mm²)。', body: 'SM400 の「400」は、引張強さの下限が 400 N/mm² という意味。降伏した後、ひずみ硬化で強さが上がって、ここに届く。', see: ['yieldSteel'] },
  s_eyst: { title: 'εy(降伏ひずみ)', short: '鋼が降伏し始めるときのひずみ。', sym: 'εy = σy / E', body: 'SM400(σy = 235)で約 0.0012。1 m の部材が 1.2 mm 伸びたところで降伏する。', see: ['yieldSteel'] },
  s_My: { title: 'My(降伏モーメント)', short: '曲げで、断面の縁が降伏し始めるときの曲げモーメント。', sym: 'My = σy Z', body: '弾性の計算(σ = M/Z)が成り立つ上限。', see: ['plasticSteel'] },
  s_Zp: { title: 'Zp(塑性断面係数)', short: '断面全体が降伏したときの曲げモーメントを求めるための、断面の量(mm³)。', sym: 'Mp = σy Zp', body: '中立軸の上下の面積に、それぞれの図心までの距離を掛けて足したもの。長方形なら bh²/4(Z の 1.5 倍)。', see: ['plasticSteel'] },
  s_fshape: { title: 'f(形状係数)', short: 'Zp / Z = Mp / My。縁が降伏してから、断面全体が降伏するまでに、曲げがどれだけ増えるか。', body: '長方形 1.5、H 形 1.1〜1.15 程度。H 形は材料が縁(フランジ)に集まっているので、縁が降伏した時点で、すでに耐力の大部分を使っている。', see: ['plasticSteel'] },
  s_curv: { title: 'φ(曲率)', short: '部材がどれだけ曲がっているかの量(1/mm)。曲がりの半径の逆数。', body: '断面のひずみは、中立軸からの距離 × φ。φy は縁が降伏し始めるときの曲率。', see: ['plasticSteel'] },
  s_phiy: { title: 'φy(降伏曲率)', short: '断面の縁がちょうど降伏ひずみ εy に届くときの曲率。', sym: 'φy = εy / (h/2)', see: ['plasticSteel'] },
  s_hrect: { title: 'h(断面の高さ)', short: '曲げを受ける断面の全高(mm)。', see: ['plasticSteel'] },
  s_lam: { title: 'λ(細長比)', short: '柱の細長さ。有効座屈長 L を断面二次半径 r で割った値(単位なし)。', sym: 'λ = L / r', body: '大きいほど座屈しやすい。弱軸(r の小さい向き)で大きくなる。', see: ['columnBuckling'] },
  s_lamb: { title: 'λ̄(細長比パラメータ)', short: '細長比を、材料の強さで割り戻した値。オイラー座屈応力がちょうど降伏点になるとき 1。', sym: 'λ̄ = (λ/π)√(σy/E) = √(σy/σe)', body: '材料の違う柱を同じ曲線で比べるために使う。', see: ['columnBuckling'] },
  s_r: { title: 'r(断面二次半径)', short: '断面の I を A で割って平方根をとった長さ(mm)。断面が曲がりにくい向きほど大きい。', sym: 'r = √(I/A)', body: 'H 形では、ウェブの向き(弱軸)の r が強軸の 1/2〜1/4 ほどしかない。', see: ['columnBuckling'] },
  s_Lcol: { title: 'L(有効座屈長)', short: '柱の座屈の長さ(mm)。両端ピンなら部材の長さ。', body: '端の支え方で変わる(一端固定・他端自由で 2 倍、両端固定で 0.5 倍)。横からの支え(つなぎ材)があれば、その間隔で考える。', see: ['columnBuckling'] },
  s_se: { title: 'σe(弾性座屈応力)', short: 'まっすぐで、どこまでも弾性の、理想の柱や板が座屈する応力(N/mm²)。', body: '柱ならオイラー座屈応力 π²E/λ²。実際の部材は初期のたわみ・残留応力・降伏で、これより低い応力で耐えられなくなる。', see: ['columnBuckling', 'localBuckling'] },
  s_scr: { title: 'σcr(耐荷力)', short: '実際の部材が耐えられる応力(N/mm²)。初期のたわみ・残留応力・降伏を見込んだ曲線から求める。', body: 'この単元では道路橋示方書(平成24年版まで)の曲線の形で、安全率は掛けていない。', see: ['columnBuckling', 'localBuckling'] },
  s_Rpl: { title: 'R(幅厚比パラメータ)', short: '板の幅厚比を、材料の強さと支え方で割り戻した値。√(σy/σe)。', body: 'R ≦ 0.7 なら、降伏するまで局部座屈しない(この単元の曲線)。', see: ['localBuckling'] },
  s_kpl: { title: 'k(座屈係数)', short: '板の支え方と力のかかり方で決まる係数。', body: '圧縮を受ける両縁支持板(箱の板)で 4.0、片側が自由な板(H 形のフランジの片側)で 0.43。自由な縁がある板は、ずっと座屈しやすい。', see: ['localBuckling'] },
  s_nu: { title: 'ν(ポアソン比)', short: '縦に縮むとき横に広がる割合。鋼で 0.3。', see: ['localBuckling'] },
  s_tpl: { title: 't(板厚)', short: '板の厚さ(mm)。', see: ['localBuckling'] },
  s_bpl: { title: 'b(板の幅)', short: '局部座屈を考える板の幅(mm)。両縁支持板なら支える板(ウェブ)の間、自由突出板なら支えから自由な縁まで。', see: ['localBuckling'] },
  s_Pst: { title: 'P(継手に働く力)', short: '継手で、一方の板から他方の板へ伝える力(kN)。', see: ['htBolt', 'filletWeld'] },
  s_Nb: { title: 'N(設計ボルト軸力)', short: '高力ボルトを締めつけて、板どうしを押しつけている力(kN)。', body: 'F10T M22 で 205 kN(道路橋示方書の値)。締めつけが足りないと、すべり耐力が出ない。', see: ['htBolt'] },
  s_mu: { title: 'μ(すべり係数)', short: '接合面の、すべりにくさの係数。', body: '接合面の処理(黒皮を除いた面・無機ジンクリッチペイントなど)で決まる。この単元では 0.4 の例。', see: ['htBolt'] },
  s_mf: { title: 'm(摩擦面の数)', short: '1本のボルトが締めつけている、すべりうる面の数。', body: '母板を上下の添接板ではさむと 2 面。', see: ['htBolt'] },
  s_nb: { title: 'n(ボルトの本数)', short: '継手の片側に並ぶ高力ボルトの本数。', see: ['htBolt'] },
  s_leg: { title: 's(脚長)', short: 'すみ肉溶接の、三角形の断面の辺の長さ(mm)。', body: '図面の溶接記号に書かれる寸法。', see: ['filletWeld'] },
  s_throat: { title: 'a(のど厚)', short: 'すみ肉溶接で、力を伝える最も薄い所の厚さ(mm)。', sym: 'a = s / √2(等脚のとき)', body: '溶接の応力は、のど厚 × 溶接の長さの面積で割って求める。', see: ['filletWeld'] },
  s_lw: { title: 'l(溶接の長さ)', short: '力を伝える溶接の、有効な長さ(mm)。', body: '始めと終わりは欠陥が出やすいので、基準で有効長の決め方がある。', see: ['filletWeld'] },
  s_tauw: { title: 'τ(溶接のせん断応力)', short: 'のど厚の面に働く、単位面積あたりの力(N/mm²)。', see: ['filletWeld'] },
  s_ds: { title: 'Δσ(応力範囲)', short: '1回の繰り返しで、応力が最も大きい時と最も小さい時の差(N/mm²)。', body: '疲労は、応力の大きさよりも、この振れ幅で決まる。死荷重による一定の応力は含まない。', see: ['fatigue'] },
  s_dsf: { title: 'Δσf(200 万回の疲労強度)', short: '200 万回の繰り返しで壊れる応力範囲。継手の強度等級ごとに決まる(N/mm²)。', body: '日本鋼構造協会の指針の値で、等級 B 155、D 100、E 80、G 50 など。', see: ['fatigue'] },
  s_Ncyc: { title: 'N(繰り返しの回数)', short: '疲労で壊れるまでの、応力の繰り返しの回数。', body: '応力範囲を半分にすると、回数は 8 倍(傾き m = 3)。', see: ['fatigue'] },
};

interface Sym {
  /** 場所ごとの読み替え(SymScope)で使う名前 */
  key: string;
  /** 式(LaTeX)の中での書き方の正規表現(捕捉のかっこは使わない) */
  re: string;
  id: string;
}

/** \sigma_{a} と \sigma_a(1文字なら {} なしも)の両方に合う形 */
const g = (cmd: string, sub?: string) =>
  sub === undefined
    ? `\\\\${cmd}(?![a-zA-Z_])`
    : sub.length === 1
      ? `\\\\${cmd}_(?:\\{${sub}\\}|${sub}(?![a-zA-Z]))`
      : `\\\\${cmd}_\\{${sub}\\}`;
/** 添え字つきの1文字(R_A・M_p など) */
const s = (c: string, sub: string) => `(?<!\\\\[a-zA-Z]*)(?<![a-zA-Z_^])${c}_(?:\\{${sub}\\}|${sub}(?![a-zA-Z]))`;
/** 大文字1文字の記号(\frac などの命令の中・添え字・上付きの中でない。wL⁴ のように小文字の後に続けて書いてもよい) */
const L = (c: string) => `(?<!\\\\[a-zA-Z]*)(?<![_^])${c}(?![a-z_])`;
/** 小文字1文字の量(wL⁴ のように並べて書くので、前後の文字は気にしない。命令・添え字・上付きの中は除く) */
const W = (c: string) => `(?<!\\\\[a-zA-Z]*)(?<![_^])${c}(?!_)`;

// 先に書いたものが優先(長い書き方を先に)
const SYMS: Sym[] = [
  // 文字の部分(\text{…} など)は触らない
  // 改行の間隔(\\[2pt] など)は触らない
  { key: '', re: `\\\\\\\\\\[[^\\]]*\\]`, id: '' },
  { key: '', re: `\\\\(?:text|mathrm|operatorname|textbf|mathbf|textcolor|color|begin|end)\\{[^{}]*\\}`, id: '' },
  { key: 'fc', re: `f'_(?:\\{c\\}|c)`, id: 's_fc' },
  { key: 'lamb', re: `\\\\bar\\{\\\\lambda\\}`, id: 's_lamb' },
  { key: 'lam', re: g('lambda'), id: 's_lam' },
  { key: 'sy', re: g('sigma', 'y'), id: 's_sy' },
  { key: 'su', re: g('sigma', 'u'), id: 's_su' },
  { key: 'se', re: g('sigma', 'e'), id: 's_se' },
  { key: 'scr', re: g('sigma', 'cr'), id: 's_scr' },
  { key: 'dsf', re: `\\\\Delta\\s*\\\\sigma_(?:\\{f\\}|f(?![a-zA-Z]))`, id: 's_dsf' },
  { key: 'ds', re: `\\\\Delta\\s*\\\\sigma(?![_a-zA-Z])`, id: 's_ds' },
  { key: 'phiy', re: `${g('varphi', 'y')}|${g('phi', 'y')}`, id: 's_phiy' },
  { key: 'nu', re: g('nu'), id: 's_nu' },
  { key: 'mu', re: g('mu'), id: 's_mu' },
  { key: 'My', re: s('M', 'y'), id: 's_My' },
  { key: 'Zp', re: s('Z', 'p'), id: 's_Zp' },
  { key: 'Nb', re: s('N', 'b'), id: 's_Nb' },
  { key: 'fwy', re: `f_\\{wy\\}`, id: 's_fwy' },
  { key: 'fvc', re: `f_\\{vc\\}`, id: 's_fvc' },
  { key: 'Mcr', re: `M_\\{cr\\}`, id: 's_Mcr' },
  { key: 'ecu', re: `\\\\varepsilon_\\{cu\\}`, id: 's_ecu' },
  { key: 'es', re: g('varepsilon', 's'), id: 's_es' },
  { key: 'ey', re: g('varepsilon', 'y'), id: 's_ey' },
  { key: 'sigs', re: g('sigma', 's'), id: 's_sigs' },
  { key: 'bd', re: g('beta', 'd'), id: 's_bd' },
  { key: 'bp', re: g('beta', 'p'), id: 's_bp' },
  { key: 'beta1', re: g('beta'), id: 's_beta1' },
  { key: 'tau', re: g('tau'), id: 's_tau' },
  { key: 'pi', re: g('pi'), id: 's_pi' },
  { key: 'phiS', re: `\\\\phi_(?:\\{s\\}|s(?![a-zA-Z]))`, id: 's_phiS' },
  { key: 'As', re: s('A', 's'), id: 's_As' },
  { key: 'Aw', re: s('A', 'w'), id: 's_Aw' },
  { key: 'fy', re: s('f', 'y'), id: 's_fy' },
  { key: 'ft', re: s('f', 't'), id: 's_ft' },
  { key: 'Es', re: s('E', 's'), id: 's_Es' },
  { key: 'Mu', re: s('M', 'u'), id: 's_Mu' },
  { key: 'Vc', re: s('V', 'c'), id: 's_Vc' },
  { key: 'Vs', re: s('V', 's'), id: 's_Vs' },
  { key: 'k1', re: s('k', '1'), id: 's_k1' },
  { key: 'SFx', re: `\\\\Sigma\\s*F_(?:\\{x\\}|x)`, id: 's_SFx' },
  { key: 'SFy', re: `\\\\Sigma\\s*F_(?:\\{y\\}|y)`, id: 's_SFy' },
  { key: 'SM', re: `\\\\Sigma\\s*M(?![_a-zA-Z])`, id: 's_SM' },
  { key: 'dMdx', re: `\\\\frac\\{dM\\}\\{dx\\}|dM/dx`, id: 's_dMdx' },
  { key: 'dVdx', re: `\\\\frac\\{dV\\}\\{dx\\}|dV/dx`, id: 's_dVdx' },
  { key: 'sigmax', re: `\\\\sigma_\\{\\\\max\\}`, id: 's_sigmax' },
  { key: 'sa', re: g('sigma', 'a'), id: 's_sa' },
  { key: 'sig1', re: g('sigma', '1'), id: 's_sig1' },
  { key: 'sig3', re: g('sigma', '3'), id: 's_sig3' },
  { key: 'sigv', re: g('sigma', 'v'), id: 's_sigv' },
  { key: 'sigh', re: g('sigma', 'h'), id: 's_sigh' },
  { key: 'tauf', re: g('tau', 'f'), id: 's_tauf' },
  { key: 'sig', re: g('sigma'), id: 's_sig' },
  { key: 'eps', re: `${g('varepsilon')}|${g('epsilon')}`, id: 's_eps' },
  { key: 'delta', re: g('delta'), id: 's_delta' },
  { key: 'phi', re: `${g('varphi')}|${g('phi')}`, id: 's_phi' },
  { key: 'gD', re: g('gamma', 'D'), id: 's_gD' },
  { key: 'gL', re: g('gamma', 'L'), id: 's_gL' },
  { key: 'gm', re: g('gamma', 'm'), id: 's_gm' },
  { key: 'gw', re: g('gamma', 'w'), id: 's_gw' },
  { key: 'gc', re: g('gamma', 'c'), id: 's_gc' },
  { key: 'gs', re: g('gamma'), id: 's_gs' },
  { key: 'R', re: `${s('R', 'A')}|${s('R', 'B')}`, id: 's_R' },
  { key: 'Rd', re: s('R', 'd'), id: 's_Rd' },
  { key: 'Rk', re: s('R', 'k'), id: 's_Rk' },
  { key: 'Sd', re: s('S', 'd'), id: 's_Sd' },
  { key: 'Mp', re: s('M', 'p'), id: 's_Mp' },
  { key: 'MA', re: s('M', 'A'), id: 's_MA' },
  { key: 'MB', re: s('M', 'B'), id: 's_MB' },
  { key: 'w1', re: s('w', '1'), id: 's_w1' },
  { key: 'wu', re: s('w', 'u'), id: 's_wu' },
  { key: 'Ka', re: s('K', 'a'), id: 's_Ka' },
  { key: 'K0', re: s('K', '0'), id: 's_K0' },
  { key: 'Kp', re: s('K', 'p'), id: 's_Kp' },
  { key: 'Fs', re: s('F', 's'), id: 's_Fs' },
  { key: 'hw', re: s('h', 'w'), id: 's_hw' },
  { key: 'Ma', re: s('M', 'a'), id: 's_Ma' },
  { key: 'Ac', re: s('A', 'c'), id: 's_Ac' },
  { key: 'EI', re: `(?<!\\\\[a-zA-Z]*)(?<![a-zA-Z_^])EI(?![a-z_])`, id: 's_EI' },
  { key: 'V', re: L('V'), id: 's_V' },
  { key: 'M', re: L('M'), id: 's_M' },
  { key: 'N', re: L('N'), id: 's_N' },
  { key: 'A', re: L('A'), id: 's_A' },
  { key: 'I', re: L('I'), id: 's_I' },
  { key: 'Z', re: L('Z'), id: 's_Z' },
  { key: 'E', re: L('E'), id: 's_E' },
  { key: 'L', re: L('L'), id: 's_L' },
  { key: 'D', re: L('D'), id: 's_D' },
  { key: 'P', re: L('P'), id: 's_Pload' },
  { key: 'K', re: L('K'), id: 's_K' },
  { key: 'U', re: L('U'), id: 's_U' },
  { key: 'W', re: L('W'), id: 's_W' },
  { key: 'S', re: L('S'), id: 's_S' },
  { key: 'Rr', re: L('R'), id: 's_Rr' },
  { key: 'B', re: L('B'), id: 's_B' },
  { key: 'x', re: W('x'), id: 's_x' },
  { key: 'w', re: W('w'), id: 's_w' },
  { key: 'y', re: W('y'), id: 's_y' },
  { key: 'h', re: W('h'), id: 's_h' },
  { key: 'p', re: W('p'), id: 's_p' },
  { key: 'a', re: W('a'), id: 's_a' },
  { key: 'z', re: W('z'), id: 's_z' },
  { key: 'u', re: W('u'), id: 's_u' },
  { key: 'T', re: L('T'), id: 's_Trc' },
  { key: 'C', re: L('C'), id: 's_Crc' },
  { key: 'b', re: W('b'), id: 's_brc' },
  { key: 'd', re: W('d'), id: 's_drc' },
  { key: 's', re: W('s'), id: 's_src' },
  { key: 'c', re: W('c'), id: 's_crc' },
  { key: 'k', re: W('k'), id: 's_kc' },
  { key: 't', re: W('t'), id: 's_tyr' },
  { key: 'l', re: W('l'), id: 's_ld' },
  { key: 'n', re: W('n'), id: 's_n' },
  { key: 'r', re: W('r'), id: 's_r' },
  { key: 'm', re: W('m'), id: 's_mf' },
  { key: 'f', re: W('f'), id: 's_fshape' },
  // 上で拾わなかった添え字は触らない(添え字の中の文字を、別の記号として包まない)
  { key: '', re: `_\\{[^{}]*\\}`, id: '' },
];

const RE = new RegExp(SYMS.map((v) => `(${v.re})`).join('|'), 'g');

/** 場所ごとの読み替え: 記号の名前(key)→ 開く説明の id。null なら押せなくする */
export type SymOverride = Record<string, string | null>;

/** 式の中の記号を \htmlData{sym=id}{…} で包む */
export function tagSymbols(tex: string, over?: SymOverride): string {
  return tex.replace(RE, (m: string, ...groups: unknown[]) => {
    const i = groups.findIndex((v, j) => j < SYMS.length && v !== undefined);
    const v = SYMS[i];
    if (!v || !v.id) return m;
    const id = over && v.key in over ? over[v.key] : v.id;
    return id ? `\\htmlData{sym=${id}}{${m}}` : m;
  });
}

/** A1-3: a は応力ブロックの深さ、x は中立軸の深さ、h は断面の全高、z は腕の長さ、φ は鉄筋の直径、L は図3-2 のスパン */
export const OVER_RC: SymOverride = { a: 's_ablk', x: 's_xna', h: 's_hsec', z: 's_zarm', phi: 's_dia', L: 's_Lrc' };

/** A1-2: L は活荷重(スパンではない)、P は水圧・土圧の合力(集中荷重ではない) */
export const OVER_LOADS: SymOverride = { L: 's_Llive', P: 's_P' };

/** A1-4: 鋼構造の記号の読み替え(a = のど厚、s = 脚長、l = 溶接の長さ、t・b = 板厚・板の幅、τ = 溶接のせん断応力、h = 断面の高さ、k = 座屈係数、R = 幅厚比パラメータ、P = 継手の力、N = 繰り返しの回数、n = ボルトの本数、εy = 鋼の降伏ひずみ、φ = 曲率、L = 有効座屈長) */
export const OVER_STEEL: SymOverride = {
  a: 's_throat',
  s: 's_leg',
  l: 's_lw',
  t: 's_tpl',
  b: 's_bpl',
  tau: 's_tauw',
  h: 's_hrect',
  k: 's_kpl',
  Rr: 's_Rpl',
  P: 's_Pst',
  N: 's_Ncyc',
  n: 's_nb',
  ey: 's_eyst',
  phi: 's_curv',
  L: 's_Lcol',
};
