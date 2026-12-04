// B3-1 の案件の図: 側壁の管の開口の周りを解いた FEM の解析報告書で、目的・手法を選んだ理由・範囲を確かめ、
// 結果を骨組の計算と比べて、問いに答えているかを確かめる
import { BOX, SITE, SPAN, boxFrame } from "./boxcase.ts";
import { DocTable } from "./boxKit.tsx";
import { Loc, ReviewFig, Sheet, SheetLine } from "./caseKit.tsx";
import type { CheckItem, PageCtx, Step } from "./caseKit.tsx";
import {
  ALLOW,
  BAR_TBL,
  FEM_MESH,
  OPEN,
  asOf,
  bendStress,
  effDepthOf,
  femOpen,
} from "./boxmore.ts";
import { f1, f2 } from "./caseDerive.ts";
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

/** 受け取った報告書の FEM(底版の下を固定: B3-3 の誤り、要素 200 mm: B3-2) */
const FR = femOpen("fixed");
/** 直した報告書の FEM(地盤のばね、要素 50 mm)。荷重のケース 1・2 */
const FF1 = femOpen("spring");
const FF2 = femOpen("spring", { dry: true });
const bandR = FR.band(FEM_MESH.recv);
const peakR = FR.peak(FEM_MESH.recv);
const bandF1 = FF1.band(FEM_MESH.fixed);
const bandF2 = FF2.band(FEM_MESH.fixed);
const bandF = Math.max(bandF1, bandF2);
const csF = bandF2 > bandF1 ? 2 : 1;

/** 計算書 3 章の骨組(B2 で直した物)の、開口の下の縁の高さの側壁の曲げ */
const Y_EDGE = FR.yEdge;
const wallM = (o = {}) => Math.abs(boxFrame(o).members[1].at(Y_EDGE).M);
const MF1 = wallM();
const MF2 = wallM({ dry: true });
/** 開口で切られた幅の分が、両横の幅 1.0 m の帯に半分ずつ移る、という手計算の目安 */
const BAND_B = 1.0;
const RAISE = 1 + OPEN.w / (2 * BAND_B);
const est = (M: number) => M * RAISE;

/** 補強筋: 開口で切られる外側の主鉄筋の本数と、両横に足す本数 */
const BAR = SITE.bars.rightOut;
const CUT = Math.floor((OPEN.w * 1000) / BAR.s);
const ADD = Math.ceil(CUT / 2) + 1;
const D_W = effDepthOf("rightOut", BOX.tWall);
const AS_BAND = asOf(BAR.d, BAR.s) + ADD * BAR_TBL[BAR.d].A;
const SS = bendStress(bandF, AS_BAND, D_W);

/** 範囲の端から開口の縁までの距離 */
const REACH = OPEN.seg / 2 - OPEN.w / 2;

const PT_EDGE: [number, number] = [SPAN, Y_EDGE];
const L = {
  fem: (fx: boolean) =>
    ({
      view: "oblique",
      layers: LAY,
      extra: { fem: { tone: fx ? "teal" : "red" } },
    }) as Partial<Focus>,
  edge: (fx: boolean, text?: string) =>
    ({
      view: "front",
      layers: LAY,
      extra: { fem: { tone: fx ? "teal" : "red" } },
      points: [{ at: PT_EDGE, text }],
    }) as Partial<Focus>,
  frame: {
    view: "front",
    layers: LAY,
    hi: ["right"],
    hiTone: "amber",
    points: [{ at: PT_EDGE, text: `M = −${f2(MF1)}` }],
  } as Partial<Focus>,
};

const step1: Step = {
  name: "目的・手法・範囲",
  caption: "特記仕様書の求めと、解析報告書 1 章の目的・手法・範囲",
  intro: (
    <>
      FEM の報告書は、結果の図より先に 1 章を読む。
      <b>何を確かめるのか(部位・現象)</b>、<b>どの量をどの基準で判定するのか</b>
      、骨組の計算では足りない理由、を確かめる。ここが無いと、結果の色の図が何の答えなのか決まらない。
    </>
  ),
  focus: (calc) => L.fem(calc === "fixed") as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    return (
      <>
        <Sheet
          doc="特記仕様書"
          chap="第 3 条"
          title="設計の条件(抜粋)"
          page="2"
        >
          <SheetLine mark={look === 0}>
            (6)側壁を貫く管(φ {SITE.pipe.dia * 1000})の箱抜き(
            {OPEN.w} × {OPEN.h} m)の周りは、FEM
            で力の流れを確かめ、開口の補強筋を決めること。
          </SheetLine>
        </Sheet>
        <div className="mt-2">
          <Sheet
            doc="解析報告書(開口の周りの FEM)"
            chap="1"
            title="解析の概要"
            page="1-1"
          >
            <SheetLine mark={look === 0}>
              1.1 目的:{" "}
              {fx ? (
                <>
                  開口で切られる側壁の外側の主鉄筋の代わりに置く
                  <b>補強筋の量</b>を決める。開口の横の帯(幅 {BAND_B.toFixed(1)}{" "}
                  m)の<b>曲げ(外側の引張)</b>を求め、計算書 4.2
                  の許容応力度で照査する。
                </>
              ) : (
                <>開口部の周辺を詳細に検討するため、FEM 解析を行う。</>
              )}
            </SheetLine>
            {!fx && opened[0] && (
              <SheetLine bad>
                何を(部位・現象)・どの量で・どの基準で判定するかが無い
              </SheetLine>
            )}
            <SheetLine mark={look === 1}>
              1.2 手法: シェル要素(厚さ {BOX.tWall * 1000} mm)、線形弾性、Ec ={" "}
              {(BOX.Ec / 1e7).toFixed(1)} × 10⁷ kN/m²。
              {fx && (
                <>
                  骨組(奥行き 1 m
                  の帯)は、開口で切られた力が横の帯に寄る流れを表せないため。
                </>
              )}
            </SheetLine>
            {!fx && opened[1] && (
              <SheetLine bad>骨組の計算では足りない理由が無い</SheetLine>
            )}
            <SheetLine mark={look === 2}>
              1.3 範囲: 箱の{" "}
              <Loc
                O={O}
                id="seg"
                v={`${OPEN.seg.toFixed(1)} m`}
                loc={L.fem(fx)}
              />{" "}
              の区間(開口の中心 ± {(OPEN.seg / 2).toFixed(1)}{" "}
              m)。範囲の外と、ほかの部材は計算書 3 章の骨組の結果を使う。
            </SheetLine>
          </Sheet>
        </div>
      </>
    );
  },
  items: [
    {
      q: (
        <>
          目的が「何を・どの量で・どの基準で確かめる」の形になっているか。仕様書の求め(補強筋を決める)に合うか。
        </>
      ),
      look: <>仕様書 第 3 条(6)と、報告書 1.1 の目的。</>,
      loc: L.fem(false),
      recv: [
        "ng",
        <>
          「詳細に検討する」だけで、部位・現象・判定の量・基準が無い。仕様書は
          <b>補強筋を決める</b>
          ことを求めている。目的を書き直させ、取り出す量(帯の曲げ)と判定(4.2
          の許容応力度)を先に決めさせる。
        </>,
      ],
      fixed: [
        "ok",
        <>
          補強筋の量を決めるため、開口の横の帯の曲げを求め、4.2
          で照査する、と書いた。
        </>,
      ],
    },
    {
      q: <>骨組の計算では足りない理由が書かれているか。</>,
      look: <>報告書 1.2 の手法。</>,
      loc: L.edge(false),
      recv: [
        "ng",
        <>
          要素と材料だけで、FEM を使う理由が無い。骨組は奥行き 1 m
          の帯で解くので、開口があっても無くても同じ曲げになる。
          <b>開口の横に力が寄る</b>
          のを見るには、壁を面で解く必要がある、と書かせる。
        </>,
      ],
      fixed: ["ok", <>開口の横に力が寄る流れを表すため、と書いた。</>],
    },
    {
      q: (
        <>
          FEM
          の範囲は、開口の周りに限られ、範囲の端の乱れが開口に届かない長さか。
        </>
      ),
      look: <>報告書 1.3 の範囲と、左の列の紫の枠(FEM の範囲)。</>,
      loc: L.fem(false),
      recv: [
        "ok",
        <>
          開口の縁から範囲の端まで {f2(REACH)} m で、側壁の内空の高さ{" "}
          {BOX.hIn.toFixed(1)} m
          より長い(切り出しの目安は、見たい所から部材の高さ程度以上。図B3.1-3)。ほかの部材は骨組の結果を使う。
        </>,
      ],
      fixed: ["ok", <>同じ。</>],
    },
  ] as CheckItem[],
};

const step2: Step = {
  name: "結果を骨組と比べる",
  caption: "解析報告書 3 章の結果と、計算書 3 章の骨組の曲げ",
  intro: (
    <>
      FEM の結果は、<b>手計算・骨組で出せる目安と並べて</b>
      初めて信じられる。開口の横の帯の曲げは、開口が無いときの骨組の曲げに、切られた幅の分を足した程度になるはず。目安から大きく外れたら、モデル(支え・荷重・要素)を疑う。
    </>
  ),
  focus: (calc) => L.edge(calc === "fixed") as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    return (
      <>
        <Sheet
          doc="解析報告書(開口の周りの FEM)"
          chap="3"
          title="結果"
          page="3-1"
        >
          <DocTable
            head={["着目する所", "量", "値"]}
            rows={[
              [
                <Loc
                  O={O}
                  id="band"
                  v="開口の横の帯(幅 1.0 m)"
                  loc={L.edge(fx, "開口の下の縁")}
                />,
                "曲げの平均 kN·m/m",
                fx ? (
                  <>
                    {f2(bandF1)}(ケース 1)・{f2(bandF2)}(ケース 2)
                  </>
                ) : (
                  f2(bandR)
                ),
              ],
              [
                "開口の隅",
                `最大の応力 N/mm²(要素 ${fx ? FEM_MESH.fixed : FEM_MESH.recv} mm)`,
                f2(fx ? FF1.peak(FEM_MESH.fixed) : peakR),
              ],
            ]}
            mark={look === 0 ? [0] : []}
          />
          {fx ? (
            <>
              <SheetLine mark={look === 0}>
                3.2 骨組との比較: 計算書 3 章の側壁の曲げ(開口の下の縁の高さ){" "}
                {f2(MF1)} × {RAISE.toFixed(1)} = {f2(est(MF1))} ↔ FEM{" "}
                {f2(bandF1)}({f2(bandF1 / est(MF1))} 倍、ケース 1)
              </SheetLine>
              <SheetLine mark={look === 1}>
                4 照査: 切られる {CUT} 本の代わりに、両横に D{BAR.d} を {ADD}{" "}
                本ずつ。帯の As = {asOf(BAR.d, BAR.s).toFixed(0)} + {ADD} ×{" "}
                {BAR_TBL[BAR.d].A} = {AS_BAND.toFixed(0)} mm²/m、M = {f2(bandF)}
                (ケース {csF})、d = {D_W.toFixed(1)} → σs = {f1(SS.ss)} ≤{" "}
                {ALLOW.ssa}
              </SheetLine>
            </>
          ) : (
            <>
              {opened[0] && (
                <SheetLine bad>骨組・手計算の目安との比較が無い</SheetLine>
              )}
              <SheetLine mark={look === 1} bad={opened[1]}>
                3.2 結論: 開口の周りの応力は小さく、開口の補強は要らない。
              </SheetLine>
            </>
          )}
          <p className="mt-1 text-[11.5px] text-slate-600">
            隅の最大の応力は、要素を細かくすると増え続ける量で、判定には使わない(B3-2・B3-4)。
          </p>
        </Sheet>
        <div className="mt-2">
          <Sheet
            doc="設計計算書"
            chap="3.6"
            title="側壁の曲げ(抜き書き)"
            page="3-8"
          >
            <SheetLine mark={look === 0}>
              右の側壁、高さ {f2(Y_EDGE)} m(開口の下の縁): M ={" "}
              <Loc O={O} id="m-frame" v={`−${f2(MF1)}`} loc={L.frame} />
              (ケース 1)・−{f2(MF2)}(ケース 2)kN·m/m、外側の引張
            </SheetLine>
          </Sheet>
        </div>
        {!fx && opened[0] && (
          <div className="mt-2">
            <Sheet
              project={false}
              doc="発注者の手計算のメモ"
              title="帯の曲げの目安と、FEM の値を並べる"
              page="—"
            >
              <SheetLine mark>
                目安 = 骨組の {f2(MF1)} ×(1 + {OPEN.w} /(2 × {BAND_B.toFixed(1)}
                ))= {f2(est(MF1))}。FEM の {f2(bandR)} は目安の{" "}
                <b>{f2(bandR / est(MF1))} 倍</b>
              </SheetLine>
            </Sheet>
          </div>
        )}
      </>
    );
  },
  items: [
    {
      q: (
        <>
          FEM の結果を、骨組の計算(手計算の目安)と比べているか。比べると合うか。
        </>
      ),
      look: (
        <>
          報告書 3 章の帯の曲げと、計算書 3.6
          の側壁の曲げ(答え合わせで、手計算のメモが出る)。
        </>
      ),
      loc: L.edge(false, "開口の下の縁"),
      recv: [
        "ng",
        <>
          比べていない。目安 {f2(est(MF1))} に対して FEM は {f2(bandR)}(
          {f2(bandR / est(MF1))} 倍)で、開口があるのに
          <b>開口が無い骨組より小さい</b>
          。モデルがおかしい印で、底版の下の支え方(
          <a href="#B3-3" className="font-bold text-comp underline">
            B3-3
          </a>
          )を確かめさせる。
        </>,
      ],
      fixed: [
        "ok",
        <>
          3.2 で並べ、FEM {f2(bandF1)} ↔ 目安 {f2(est(MF1))}(
          {f2(bandF1 / est(MF1))}{" "}
          倍)。目安の考え方(切られた幅の分が両横に移る)で説明できる。
        </>,
      ],
    },
    {
      q: <>結論が、目的に答える判定(量・基準・OK/NG)になっているか。</>,
      look: <>報告書 3 章の結論(直した報告書は 4 章の照査)。</>,
      loc: L.edge(false),
      recv: [
        "ng",
        <>
          「小さいので補強は要らない」は、何と比べて小さいのかが無い。値も誤ったモデルの物。補強筋の量を、帯の曲げと
          4.2 の許容応力度で決めさせる。
        </>,
      ],
      fixed: [
        "ok",
        <>
          両横に D{BAR.d} を {ADD} 本ずつ足し、大きい方のケース {csF} の{" "}
          {f2(bandF)} で σs = {f1(SS.ss)} ≤ {ALLOW.ssa}。
        </>,
      ],
    },
  ] as CheckItem[],
};

export function FemPurposeFig() {
  return (
    <ReviewFig
      n="B3.1-1"
      id="b31"
      title="FEM の報告書で、目的・手法を選んだ理由・範囲を確かめ、結果を骨組と比べる"
      caption={`案件の架空の解析報告書(右の側壁の管の箱抜き ${OPEN.w} × ${OPEN.h} m の周り、箱の ${OPEN.seg} m の区間をシェル要素で解いた)。帯の曲げの FEM の値は、骨組の曲げと開口の形から作った模式の値。比べる骨組は、B2 で直した計算書 3 章。`}
      steps={[step1, step2]}
      names={NAMES}
    />
  );
}

/** 地図(#B)の行の文 */
export const SEE_B31 = `開口の周りの FEM の目的が「詳細に検討する」だけで、何をどの基準で判定するかが無い。骨組と比べてもいない。比べると、帯の曲げ ${f2(bandR)} は目安 ${f2(est(MF1))} の ${f2(bandR / est(MF1))} 倍で、モデルの誤りに気づける。`;

/** 学習項目 1 の、見つかったことの表(値は計算から) */
export const FIND_B31: string[][] = [
  [
    "目的・手法・範囲",
    "解析報告書 1 章",
    "特記仕様書 第 3 条",
    "目的が「詳細に検討する」だけで、判定の量・基準が無い。FEM を使う理由も無い。範囲(開口の中心 ± 3 m)は足りる",
  ],
  [
    "結果を骨組と比べる",
    "解析報告書 3 章",
    "計算書 3.6 の側壁の曲げ",
    `骨組と比べていない。帯の曲げ ${f2(bandR)} は目安 ${f2(est(MF1))} の ${f2(bandR / est(MF1))} 倍。結論「補強は要らない」に判定の根拠が無い`,
  ],
];
