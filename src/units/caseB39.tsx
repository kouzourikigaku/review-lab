// B3-9 の案件の図: 解析報告書の検算(釣り合いと、骨組の計算との照合)と、地盤のばねを振った時の感度を確かめる
import { BOX, HGT, SPAN, boxFrame } from "./boxcase.ts";
import { DocTable } from "./boxKit.tsx";
import { Loc, ReviewFig, Sheet, SheetLine } from "./caseKit.tsx";
import type { CheckItem, PageCtx, Step } from "./caseKit.tsx";
import {
  ALLOW,
  KV,
  asOf,
  bendStress,
  boxSupport,
  effDepthOf,
} from "./boxmore.ts";
import { SITE } from "./boxcase.ts";
import { f2 } from "./caseDerive.ts";
import type { Focus } from "./structTypes.ts";

const NAMES = { recv: "受け取った報告書", fixed: "直した報告書" };
const LAY = {
  soil: "ghost",
  concrete: "solid",
  rebar: false,
  water: false,
  surcharge: false,
  pipe: false,
} as const;

type R = { members: { at: (x: number) => { M: number }; len: number }[] };
/** 照合する 4 つの着目点(ケース 1) */
const PTS = [
  {
    key: "bot",
    name: "底版の中央",
    at: [SPAN / 2, 0] as [number, number],
    m: (r: R) => r.members[0].at(SPAN / 2).M,
  },
  {
    key: "top",
    name: "頂版の中央",
    at: [SPAN / 2, HGT] as [number, number],
    m: (r: R) => r.members[2].at(SPAN / 2).M,
  },
  {
    key: "wall",
    name: "側壁の中央",
    at: [SPAN, HGT / 2] as [number, number],
    m: (r: R) => r.members[1].at(r.members[1].len / 2).M,
  },
  {
    key: "cor",
    name: "底版の隅(節点)",
    at: [0, 0] as [number, number],
    m: (r: R) => r.members[0].at(0).M,
  },
];
const FR = boxSupport("fixed");
const FS = boxSupport("spring");
const CALC = boxFrame({});
const ROWS = PTS.map((p) => ({
  ...p,
  recv: p.m(FR),
  fem: p.m(FS),
  calc: p.m(CALC),
}));
/** 地盤が持つ力の合計(奥行き 1 m)= 下向きの荷重の合計 − 底版の水圧 */
const SUM_LOAD = FR.ld.react * SPAN;
const SUM_WATER = FR.ld.uBot * SPAN;
const SUM_R = FR.ground * SPAN;
const SUM_F = FS.ground * SPAN;
/** ばねのモデルと骨組の差の大きさの最大(%) */
const MAX_DIFF = Math.max(
  ...ROWS.map(
    (r) => Math.abs((Math.abs(r.fem) - Math.abs(r.calc)) / r.calc) * 100,
  ),
);
const pct = (a: number, b: number) =>
  `${a * b < 0 ? "符号が逆" : `${(((Math.abs(a) - Math.abs(b)) / Math.abs(b)) * 100).toFixed(1)} %`}`;

/** 感度: 地盤のばねを 0.5・1・2 倍(ケース 2。底版の中央の曲げが大きいケース) */
const KS = [0.5, 1, 2];
const SENS = KS.map((k) => {
  const r = boxSupport("spring", k, { dry: true });
  return { k, mid: r.members[0].at(SPAN / 2).M, settle: (r.settle ?? 0) * 1000 };
});
const CALC2 = boxFrame({ dry: true }).members[0].at(SPAN / 2).M;
const D_BOT = effDepthOf("botIn", BOX.tBot);
const AS_BOT = asOf(SITE.bars.botIn.d, SITE.bars.botIn.s);
const SS = bendStress(CALC2, AS_BOT, D_BOT).ss;
const spread = (vs: number[]) =>
  ((Math.max(...vs) - Math.min(...vs)) / Math.min(...vs)) * 100;
const MID_SPREAD = spread(SENS.map((s) => s.mid));
const SET_RATE = SENS[0].settle / SENS[2].settle;

const L = {
  comp: (fx: boolean) =>
    ({
      view: "front",
      layers: LAY,
      loads: { moment: "good" },
      extra: { springs: fx ? "spring" : "fixed" },
    }) as Partial<Focus>,
  pt: (fx: boolean, i: number) =>
    ({
      view: "front",
      layers: LAY,
      extra: { springs: fx ? "spring" : "fixed" },
      points: [
        {
          at: PTS[i].at,
          text: `FEM ${f2(fx ? ROWS[i].fem : ROWS[i].recv)}・骨組 ${f2(ROWS[i].calc)}`,
        },
      ],
    }) as Partial<Focus>,
  sens: {
    view: "front",
    layers: LAY,
    extra: { springs: "spring" },
    hi: ["bottom"],
    hiTone: "amber",
  } as Partial<Focus>,
};

const step1: Step = {
  name: "検算と照合",
  caption: "解析報告書 5 章の検算",
  intro: (
    <>
      <b>釣り合い</b>
      (反力の合計 =
      荷重の合計)は、解析が正しく解けたかの確かめで、モデルの作り方の誤りは見つけられない。モデルが実物を表しているかは、
      <b>別の方法(骨組の計算)と、着目点の値を比べて</b>確かめる。
    </>
  ),
  focus: (calc) => L.comp(calc === "fixed") as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    const sum = fx ? SUM_F : SUM_R;
    return (
      <>
        <Sheet
          doc="解析報告書(開口の周りの FEM)"
          chap="5"
          title="検算(ケース 1、奥行き 1 m)"
          page="5-1"
        >
          <SheetLine mark={look === 0}>
            5.1 釣り合い: 地盤が持つ力の合計 {f2(sum)} kN/m = 下向きの荷重の合計{" "}
            {f2(SUM_LOAD)} − 底版の水圧 {f2(SUM_WATER)} ={" "}
            {f2(SUM_LOAD - SUM_WATER)} kN/m。合う
          </SheetLine>
          {fx ? (
            <>
              <SheetLine mark={look === 1}>
                5.2 計算書 3.6 の骨組(地盤反力は等分布)との照合(曲げ kN·m/m)
              </SheetLine>
              <DocTable
                head={["着目点", "FEM(地盤のばね)", "骨組", "差"]}
                rows={ROWS.map((r, i) => [
                  <Loc
                    O={O}
                    id={`c-${r.key}`}
                    v={r.name}
                    loc={L.pt(true, i)}
                  />,
                  f2(r.fem),
                  f2(r.calc),
                  pct(r.fem, r.calc),
                ])}
                mark={look === 1 ? [0, 1, 2, 3] : []}
              />
              <SheetLine mark={look === 1}>
                差は最大 {MAX_DIFF.toFixed(1)}{" "}
                %。ばねでは反力が側壁の下に少し寄り、底版の中央の曲げが少し小さい
              </SheetLine>
            </>
          ) : (
            <SheetLine mark={look === 1} bad={opened[1]}>
              5.2 釣り合いが合うので、解析は正しい(ほかの照合は無い)
            </SheetLine>
          )}
        </Sheet>
        {!fx && opened[1] && (
          <div className="mt-2">
            <Sheet
              project={false}
              doc="発注者のメモ"
              title="受け取った報告書の値を、骨組と並べると"
              page="—"
            >
              <DocTable
                head={["着目点", "FEM(底版の下を固定)", "骨組", "差"]}
                rows={ROWS.map((r, i) => [
                  <Loc
                    O={O}
                    id={`r-${r.key}`}
                    v={r.name}
                    loc={L.pt(false, i)}
                  />,
                  f2(r.recv),
                  f2(r.calc),
                  pct(r.recv, r.calc),
                ])}
                mark={[0]}
              />
              <SheetLine mark>
                釣り合いは支え方が違っても合う({f2(SUM_R)}{" "}
                kN/m)。値を並べると底版の中央が合わず、支え方の誤り(
                <a href="#B3-3" className="font-bold text-comp underline">
                  B3-3
                </a>
                )に気づける
              </SheetLine>
            </Sheet>
          </div>
        )}
      </>
    );
  },
  items: [
    {
      q: <>釣り合いの検算は合っているか。</>,
      look: <>5.1 の、地盤が持つ力の合計と荷重の合計。</>,
      loc: L.comp(false),
      recv: [
        "ok",
        <>
          {f2(SUM_R)} kN/m
          で合う。ただし、底版の下を固定したモデルでも、地盤のばねのモデルでも同じ値になる(支えの力の配り方が違うだけ)。
        </>,
      ],
      fixed: ["ok", <>同じ({f2(SUM_F)} kN/m)。</>],
    },
    {
      q: <>別の方法(骨組の計算)と、着目点の値を比べたか。</>,
      look: <>5.2(照合の表があるか)。</>,
      loc: L.pt(false, 0),
      recv: [
        "ng",
        <>
          釣り合いだけで「正しい」とした。骨組と並べると、底版の中央が{" "}
          {f2(ROWS[0].recv)} と {f2(ROWS[0].calc)}
          で合わない(答え合わせのメモ)。着目点の値を、別の方法と比べた表を付けさせる。
        </>,
      ],
      fixed: [
        "ok",
        <>
          4 点を骨組と比べ、差は {pct(ROWS[0].fem, ROWS[0].calc)}{" "}
          などで、理由も書いた。
        </>,
      ],
    },
  ] as CheckItem[],
};

const step2: Step = {
  name: "条件を振った時の感度",
  caption: "解析報告書 5.3 の感度(地盤のばね)",
  intro: (
    <>
      値がよく分からない入力(ここでは地盤のばね)は、
      <b>幅を持たせて振り、答えがどれだけ動くか</b>
      を見る。動きが小さい量は、どの値でも判定が変わらない。動きが大きい量は、振った範囲の不利な側で確かめる。
    </>
  ),
  focus: () => L.sens as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    return (
      <Sheet
        doc="解析報告書(開口の周りの FEM)"
        chap="5.3"
        title="感度(ケース 2)"
        page="5-3"
      >
        {fx ? (
          <>
            <SheetLine mark={look === 0}>
              地盤のばね kv = {Math.round(KV.kv).toLocaleString()} kN/m³(N
              値からの推定)を 0.5・1・2 倍に振った
            </SheetLine>
            <DocTable
              head={[
                "kv の倍率",
                "底版の中央の曲げ kN·m/m",
                "底版の中央の沈下 mm",
              ]}
              rows={SENS.map((s) => [
                s.k,
                <Loc O={O} id={`s-${s.k}`} v={f2(s.mid)} loc={L.sens} />,
                f2(s.settle),
              ])}
              mark={look === 0 ? [0, 1, 2] : look === 1 ? [0, 2] : []}
            />
            <SheetLine mark={look === 1}>
              曲げの動きは {MID_SPREAD.toFixed(1)} % で小さい。照査は骨組の{" "}
              {f2(CALC2)}(大きい方)で、σs = {f2(SS)} ≤ {ALLOW.ssa}
              。判定は変わらない。沈下は kv に反比例して {f2(SENS[2].settle)}〜
              {f2(SENS[0].settle)} mm({SET_RATE.toFixed(1)} 倍)と大きく動く
            </SheetLine>
          </>
        ) : (
          <SheetLine mark={look === 0 || look === 1} bad={opened[0]}>
            (この節が無い。底版の下は固定の 1 通りだけで解いている)
          </SheetLine>
        )}
      </Sheet>
    );
  },
  items: [
    {
      q: <>値のよく分からない入力を、幅を持たせて振ったか。</>,
      look: <>5.3 の、振った入力と倍率。</>,
      loc: L.sens,
      recv: [
        "ng",
        <>
          支え方を 1 通りに決めて解いただけ。地盤のばねは N
          値からの推定で、ばらつきが大きい。倍率(例: 0.5〜2
          倍)を決めて振らせる。
        </>,
      ],
      fixed: ["ok", <>kv を 0.5・1・2 倍に振り、曲げと沈下を表にした。</>],
    },
    {
      q: <>振った結果で、判定が変わる量・大きく動く量を見分けたか。</>,
      look: <>5.3 の表と、その下の結論。</>,
      loc: L.sens,
      recv: [
        "ng",
        <>
          感度が無いので、どの量が地盤の条件に鈍いか・敏いかが分からない。直した報告書では、曲げは{" "}
          {MID_SPREAD.toFixed(1)} % しか動かないが、沈下は {SET_RATE.toFixed(1)}{" "}
          倍動く。沈下で決まる所(管の接続など)があれば、振った範囲の大きい方で確かめさせる。
        </>,
      ],
      fixed: [
        "ok",
        <>
          曲げは鈍く、判定は変わらない。沈下は敏いと書き、大きい方の{" "}
          {f2(SENS[0].settle)} mm を使うとした。
        </>,
      ],
    },
  ] as CheckItem[],
};

export function VerifyCaseFig() {
  return (
    <ReviewFig
      n="B3.9-1"
      id="b39"
      title="解析の検算(釣り合いと骨組との照合)と、地盤のばねを振った時の感度を確かめる"
      caption={`案件の架空の解析報告書(B3-1〜B3-5 と同じ)。値は、箱を骨組とし、底版の下を固定・地盤のばね(${Math.round(KV.kv).toLocaleString()} kN/m³ とその倍率)で支えて解いた模式。左の列の曲げの図は、比べる骨組(計算書 3.6)の物。`}
      steps={[step1, step2]}
      names={NAMES}
    />
  );
}

/** 地図(#B)の行の文 */
export const SEE_B39 = `検算は釣り合いだけで、骨組の計算と値を比べていない(比べると底版の中央が ${f2(ROWS[0].recv)} と ${f2(ROWS[0].calc)})。地盤のばねを振った感度も無い(振ると曲げは ${MID_SPREAD.toFixed(1)} %、沈下は ${SET_RATE.toFixed(1)} 倍動く)。`;

/** 学習項目 1 の、見つかったことの表(値は計算から) */
export const FIND_B39: string[][] = [
  [
    "検算と照合",
    "解析報告書 5 章",
    "計算書 3.6 の骨組",
    `釣り合い(${f2(SUM_R)} kN/m)だけで正しいとした。骨組と比べると底版の中央が ${f2(ROWS[0].recv)} と ${f2(ROWS[0].calc)} で合わない`,
  ],
  [
    "条件を振った時の感度",
    "解析報告書 5.3",
    "kv の 0.5〜2 倍",
    `感度が無い。振ると曲げは ${MID_SPREAD.toFixed(1)} % で判定は変わらず、沈下は ${f2(SENS[2].settle)}〜${f2(SENS[0].settle)} mm と動く`,
  ],
];
