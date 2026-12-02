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
};

/** 用語と、式の中の記号の説明を合わせた表 */
const ENTRIES: Record<string, Entry> = { ...GLOSSARY, ...SYM_ENTRIES };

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
