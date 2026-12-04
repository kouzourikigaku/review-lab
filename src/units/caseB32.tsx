// B3-2 の案件の図: 開口の周りの FEM の解析報告書で、要素の種類・寸法と、メッシュの収束の確かめ方を見る
import { BOX } from "./boxcase.ts";
import { DocTable } from "./boxKit.tsx";
import { Loc, ReviewFig, Sheet, SheetLine } from "./caseKit.tsx";
import type { CheckItem, PageCtx, Step } from "./caseKit.tsx";
import { FEM_MESH, OPEN, femOpen } from "./boxmore.ts";
import { f2 } from "./caseDerive.ts";
import type { Focus } from "./structTypes.ts";

const NAMES = { recv: "受け取った報告書", fixed: "直した報告書" };
const LAY = {
  soil: "ghost",
  concrete: "solid",
  rebar: false,
  water: false,
  surcharge: false,
  pipe: true,
} as const;

/** 直した報告書の FEM(地盤のばね、ケース 1)の、要素の寸法ごとの結果 */
const FF = femOpen("spring");
const SIZES = FF.sizes; // 200・100・50・25 mm
const ROWS = SIZES.map((h) => ({ h, band: FF.band(h), peak: FF.peak(h) }));
/** 細かい方の 3 つ(100・50・25)からの収束の次数と外挿値(リチャードソン) */
const [cA, cB, cC] = ROWS.slice(1).map((r) => r.band);
const ORDER = Math.log2((cB - cA) / (cC - cB));
const EXTRA = cC + (cC - cB) / (2 ** ORDER - 1);
const USE = ROWS.find((r) => r.h === FEM_MESH.fixed)!;
const [pA, pB, pC] = ROWS.slice(1).map((r) => r.peak);
/** 隅の最大の応力が、寸法を半分にするたびに何倍になるか */
const GROW = pC / pB;
/** 開口の幅・帯の幅に入る要素の数 */
const nIn = (len: number, h: number) => Math.round((len * 1000) / h);

const L = {
  mesh: (fx: boolean) =>
    ({
      view: "side",
      layers: LAY,
      extra: {
        fem: { mesh: fx ? "fine" : "coarse", tone: fx ? "teal" : "red" },
      },
    }) as Partial<Focus>,
  shell: {
    view: "oblique",
    layers: LAY,
    hi: ["right"],
    hiTone: "amber",
    extra: { fem: { tone: "teal" } },
  } as Partial<Focus>,
};

const step1: Step = {
  name: "要素の種類と寸法",
  caption: "解析報告書 2 章のモデル(要素の種類と寸法)",
  intro: (
    <>
      要素の<b>種類</b>
      は、見たい挙動(ここでは側壁の面外の曲げ)を表せるか。要素の
      <b>寸法</b>
      は、見たい所(開口の横)で値が変わる速さに追いつく細かさか。メッシュの図と寸法の表で確かめる。
    </>
  ),
  focus: (calc) => L.mesh(calc === "fixed") as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    return (
      <Sheet
        doc="解析報告書(開口の周りの FEM)"
        chap="2"
        title="解析のモデル"
        page="2-1"
      >
        <SheetLine mark={look === 0}>
          2.1 要素:{" "}
          <Loc O={O} id="shell" v="4 節点のシェル要素" loc={L.shell} />
          (側壁の板厚の中央の面に置く)、厚さ {BOX.tWall * 1000}{" "}
          mm。面外の曲げと面内の力を表す。
        </SheetLine>
        <SheetLine mark={look === 1}>
          2.2 要素の寸法:{" "}
          <Loc
            O={O}
            id="size"
            v={
              fx
                ? `開口の縁から ${(OPEN.w / 2).toFixed(1)} m の範囲 ${FEM_MESH.fixed} mm、ほか ${FEM_MESH.recv} mm`
                : `${FEM_MESH.recv} mm(一様)`
            }
            loc={L.mesh(fx)}
          />
          。
        </SheetLine>
        {!fx && opened[1] && (
          <SheetLine bad>
            開口の幅 {OPEN.w * 1000} mm に {nIn(OPEN.w, FEM_MESH.recv)}{" "}
            要素。見たい所だけを細かくしていない
          </SheetLine>
        )}
        <p className="mt-1 text-[11.5px] text-slate-600">
          左の列の側壁の外面の線が、要素の境(メッシュ)。開口の周りの紫の枠が FEM
          の範囲。
        </p>
      </Sheet>
    );
  },
  items: [
    {
      q: <>要素の種類は、見たい挙動(側壁の面外の曲げ)を表せるか。</>,
      look: <>報告書 2.1 の要素。</>,
      loc: L.shell,
      recv: [
        "ok",
        <>
          土圧で側壁が面の外へ曲がるのを見るので、板の曲げを表すシェル要素で足りる。厚さ{" "}
          {BOX.tWall * 1000} mm は、壁の高さ {BOX.hIn.toFixed(1)} m・開口{" "}
          {OPEN.w} m に比べて薄く、板として扱える。
        </>,
      ],
      fixed: ["ok", <>同じ。</>],
    },
    {
      q: <>見たい所(開口の周り)の要素は、値の変化を表せる細かさか。</>,
      look: <>報告書 2.2 の要素の寸法と、左の列のメッシュ。</>,
      loc: L.mesh(false),
      recv: [
        "ng",
        <>
          全部 {FEM_MESH.recv} mm で、開口の幅に {nIn(OPEN.w, FEM_MESH.recv)}{" "}
          要素・横の帯(幅 1.0 m)に {nIn(1.0, FEM_MESH.recv)}{" "}
          要素。力が開口の横に寄る変化は、開口の寸法の中で起こるので粗い。開口の周りだけ細かくし、次の手順の収束で寸法を決めさせる。
        </>,
      ],
      fixed: [
        "ok",
        <>
          開口の縁から {(OPEN.w / 2).toFixed(1)} m を {FEM_MESH.fixed}{" "}
          mm(開口の幅に {nIn(OPEN.w, FEM_MESH.fixed)}{" "}
          要素)。寸法は収束の表(2.3)で決めた。
        </>,
      ],
    },
  ] as CheckItem[],
};

const step2: Step = {
  name: "収束を確かめる",
  caption: "解析報告書 2.3 のメッシュの収束",
  intro: (
    <>
      要素の寸法を半分ずつにして解き、<b>判定に使う量が変わらなくなったか</b>
      を確かめる。収束する量(帯の曲げ)と、細かくするほど増え続ける量(入隅の点の応力)を区別する。
    </>
  ),
  focus: (calc) => L.mesh(calc === "fixed") as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened }: PageCtx) => {
    const fx = calc === "fixed";
    return (
      <Sheet
        doc="解析報告書(開口の周りの FEM)"
        chap="2.3"
        title="メッシュの収束(ケース 1)"
        page="2-4"
      >
        {fx ? (
          <>
            <DocTable
              head={[
                "開口の周りの要素 mm",
                "帯の曲げ kN·m/m",
                "隅の最大の応力 N/mm²",
              ]}
              rows={ROWS.map((r) => [r.h, f2(r.band), f2(r.peak)])}
              mark={
                look === 0
                  ? ROWS.map((_, i) => i).slice(1)
                  : look === 1
                    ? ROWS.map((_, i) => i)
                    : []
              }
            />
            <SheetLine mark={look === 0}>
              帯の曲げ(100・50・25 mm): 収束の次数 = log₂(({f2(cB)} − {f2(cA)}
              )/(
              {f2(cC)} − {f2(cB)}))= {ORDER.toFixed(2)}、外挿値 = {f2(EXTRA)}。
              {USE.h} mm の {f2(USE.band)} は外挿値の{" "}
              {((USE.band / EXTRA) * 100).toFixed(1)} % → {USE.h} mm で照査する
            </SheetLine>
            <SheetLine mark={look === 1}>
              隅の最大の応力は、寸法を半分にするたびに約 {GROW.toFixed(2)}{" "}
              倍に増え、収束しない(入隅の特異点)。判定には使わない
            </SheetLine>
          </>
        ) : (
          <>
            <SheetLine mark={look === 0} bad={opened[0]}>
              (この節が無い。要素の寸法は {FEM_MESH.recv} mm の 1
              つだけで解いている)
            </SheetLine>
            <SheetLine mark={look === 1}>
              3 章の結果: 帯の曲げと、隅の最大の応力({FEM_MESH.recv} mm
              の要素)を並べて示す
            </SheetLine>
          </>
        )}
      </Sheet>
    );
  },
  items: [
    {
      q: <>要素の寸法を変えて、判定に使う量が収束したことを確かめているか。</>,
      look: <>報告書 2.3(収束の表と、収束の次数・外挿値)。</>,
      loc: L.mesh(false),
      recv: [
        "ng",
        <>
          {FEM_MESH.recv} mm の 1
          つだけで、値がどれだけ動くか分からない。寸法を半分ずつにした 3
          つ以上で解かせる(直した報告書では、{FEM_MESH.recv} mm の値は外挿値の{" "}
          {((ROWS[0].band / EXTRA) * 100).toFixed(0)} %)。
        </>,
      ],
      fixed: [
        "ok",
        <>
          100・50・25 mm で、帯の曲げは次数 {ORDER.toFixed(1)} で収束し、外挿値{" "}
          {f2(EXTRA)}。照査に使う {USE.h} mm の {f2(USE.band)} は外挿値との差が{" "}
          {(((EXTRA - USE.band) / EXTRA) * 100).toFixed(1)} %。
        </>,
      ],
    },
    {
      q: <>収束する量と、細かくするほど増え続ける量を区別しているか。</>,
      look: <>2.3 の表の、帯の曲げと隅の最大の応力の列。</>,
      loc: L.mesh(true),
      recv: [
        "note",
        <>
          3
          章に隅の最大の応力が並んでいるが、収束を見ていないので、使える量か分からない。直した報告書の表では、隅の応力は{" "}
          {f2(pA)} → {f2(pB)} → {f2(pC)} と増え続ける。どの量で判定するかは{" "}
          <a href="#B3-4" className="font-bold text-comp underline">
            B3-4
          </a>
          で確かめる。
        </>,
      ],
      fixed: [
        "ok",
        <>
          帯の曲げは収束し、隅の応力は 1 段ごとに {GROW.toFixed(2)}{" "}
          倍で収束しない(入隅の特異点)と書き、判定に帯の曲げを使った。
        </>,
      ],
    },
  ] as CheckItem[],
};

export function MeshCaseFig() {
  return (
    <ReviewFig
      n="B3.2-1"
      id="b32"
      title="FEM の要素の種類・寸法と、メッシュの収束を確かめる"
      caption={`案件の架空の解析報告書(B3-1 と同じ開口の周りの FEM)。要素の寸法ごとの値は、骨組の曲げと開口の形から作った模式の値(帯の曲げは寸法の 2 乗で外挿値に近づき、入隅の点の応力は寸法の −0.46 乗で増える)。`}
      steps={[step1, step2]}
      names={NAMES}
    />
  );
}

/** 地図(#B)の行の文 */
export const SEE_B32 = `開口の周りの要素が ${FEM_MESH.recv} mm の一様で、開口の幅に ${nIn(OPEN.w, FEM_MESH.recv)} 要素。メッシュを変えて収束を確かめていない。直すと、帯の曲げは収束し、隅の応力は増え続ける(判定に使わない)。`;

/** 学習項目 1 の、見つかったことの表(値は計算から) */
export const FIND_B32: string[][] = [
  [
    "要素の種類と寸法",
    "解析報告書 2.1・2.2",
    "左の列のメッシュ",
    `シェル要素は合う。要素は ${FEM_MESH.recv} mm の一様で、開口の幅に ${nIn(OPEN.w, FEM_MESH.recv)} 要素と粗い`,
  ],
  [
    "収束を確かめる",
    "解析報告書 2.3",
    "3 章の結果",
    `収束の確認が無い。直すと帯の曲げは外挿値 ${f2(EXTRA)} に収束し、隅の応力は ${f2(pA)} → ${f2(pC)} と増え続ける`,
  ],
];
