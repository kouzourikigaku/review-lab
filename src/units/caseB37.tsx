// B3-7 の案件の図: 地震の時の解析報告書(応答変位法)で、地層をどの柱状図で決めたかと、箱に効く地盤の変位(上下の差)を確かめる
import { DocTable } from "./boxKit.tsx";
import { Loc, ReviewFig, Sheet, SheetLine } from "./caseKit.tsx";
import type { CheckItem, PageCtx, Step } from "./caseKit.tsx";
import { STRATA, STRATA_RECV, SV, groundMotion } from "./boxmore.ts";
import type { Stratum } from "./boxmore.ts";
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

const GR = groundMotion(STRATA_RECV);
const GF = groundMotion(STRATA);
const gOf = (fx: boolean) => (fx ? GF : GR);
const stOf = (fx: boolean) => (fx ? STRATA : STRATA_RECV);
const mm = (v: number) => (v * 1000).toFixed(2);
const base = (st: Stratum[]) => st[st.length - 1];
/** 直すと、箱の上下の変位の差が何倍になるか */
const RATE = GF.du / GR.du;

const L = {
  boring: (fx: boolean) =>
    ({
      view: "front",
      layers: LAY,
      extra: { boring: fx ? "survey" : "recv" },
    }) as Partial<Focus>,
  borings: {
    view: "front",
    layers: LAY,
    extra: { boring: "both" },
  } as Partial<Focus>,
  both: {
    view: "front",
    layers: LAY,
    extra: { boring: "both", quake: "both" },
  } as Partial<Focus>,
  disp: (fx: boolean) =>
    ({
      view: "front",
      layers: LAY,
      extra: { quake: fx ? "survey" : "recv" },
      hi: ["top", "bottom"],
      hiTone: "amber",
    }) as Partial<Focus>,
};

const step1: Step = {
  name: "どの柱状図で地層を決めたか",
  caption: "解析報告書 2 章(地盤の条件と固有周期)",
  intro: (
    <>
      応答変位法の入力は、<b>箱の位置の地層</b>
      (層の厚さ・N 値)と、<b>工学的基盤の深さ</b>
      。基盤が深いほど地盤の固有周期が長く、地盤の変位の形も変わる。どの柱状図を使ったかを、調査の報告書と比べる。
    </>
  ),
  focus: (calc) => L.boring(calc === "fixed") as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    const g = gOf(fx);
    const st = stOf(fx);
    return (
      <Sheet
        doc="解析報告書(地震の時、応答変位法)"
        chap="2"
        title="地盤の条件"
        page="2-1"
      >
        <SheetLine mark={look === 0} bad={!fx && opened[0]}>
          2.1 地層:{" "}
          <Loc
            O={O}
            id="boring"
            v={
              fx
                ? "柱状図 No.1(箱の位置)による"
                : "柱状図 No.2(箱から離れた位置)による"
            }
            loc={L.boring(fx)}
          />
          。工学的基盤は N ≥ 50 の砂礫
        </SheetLine>
        <DocTable
          head={["層", "深さ GL−m", "N 値", "Vs m/s", "H/Vs s"]}
          rows={[
            ...g.terms.map((t) => [
              t.s.name,
              `${t.s.top.toFixed(1)}〜${t.s.bot.toFixed(1)}`,
              t.s.N,
              t.vs.toFixed(1),
              t.r.toFixed(4),
            ]),
            [
              base(st).name,
              <Loc
                O={O}
                id="base"
                v={`${base(st).top.toFixed(1)}〜`}
                loc={L.boring(fx)}
              />,
              base(st).N,
              "—",
              "—",
            ],
          ]}
          mark={look === 0 ? [2, 3] : look === 1 ? [0, 1, 2] : []}
          bad={!fx && opened[0] ? [2, 3] : []}
        />
        <SheetLine mark={look === 1}>
          2.2 地盤の固有周期 Ts = 4 Σ H/Vs = 4 ×{" "}
          {g.terms.reduce((a, t) => a + t.r, 0).toFixed(4)} = {g.Ts.toFixed(3)}{" "}
          s(基盤まで H = {g.H.toFixed(1)} m)
        </SheetLine>
        <p className="mt-1 text-[11.5px] text-slate-600">
          Vs は N 値からの推定(粘性土 100 N^(1/3)、砂質土 80
          N^(1/3))。左の列の右の欄が柱状図。
        </p>
      </Sheet>
    );
  },
  items: [
    {
      q: <>地層は、箱の位置の柱状図で決めたか。</>,
      look: (
        <>報告書 2.1 の柱状図と、表の粘性土・基盤の深さ。左の列の柱状図。</>
      ),
      loc: L.borings,
      recv: [
        "ng",
        <>
          箱から離れた No.2 を使い、粘性土の下端(基盤の上端)を GL−
          {base(STRATA_RECV).top.toFixed(1)} m とした。箱の位置の No.1 では GL−
          {base(STRATA).top.toFixed(1)} m(
          <a href="#B1-3" className="font-bold text-comp underline">
            B1-3
          </a>
          ・
          <a href="#B2-1" className="font-bold text-comp underline">
            B2-1
          </a>{" "}
          と同じ柱状図)。基盤の深さは場所で変わるので、箱の位置の柱状図で決めさせる。
        </>,
      ],
      fixed: [
        "ok",
        <>No.1 で、基盤を GL−{base(STRATA).top.toFixed(1)} m とした。</>,
      ],
    },
    {
      q: <>地盤の固有周期の計算は、表の値と合うか。</>,
      look: <>2.2 の式と、表の H/Vs の列。</>,
      loc: L.boring(false),
      recv: [
        "note",
        <>
          式と足し算は合う(Ts = {GR.Ts.toFixed(3)}{" "}
          s)。ただし入力の粘性土の厚さが{" "}
          {(STRATA_RECV[2].bot - STRATA_RECV[2].top).toFixed(1)} m で、No.1 の{" "}
          {(STRATA[2].bot - STRATA[2].top).toFixed(1)} m より厚いので、Ts
          も長い(No.1 では {GF.Ts.toFixed(3)} s)。
        </>,
      ],
      fixed: ["ok", <>No.1 の層で Ts = {GF.Ts.toFixed(3)} s。</>],
    },
  ] as CheckItem[],
};

const step2: Step = {
  name: "箱に効く変位",
  caption: "解析報告書 3 章(地盤の変位)",
  intro: (
    <>
      箱を変形させるのは、地盤の変位の大きさではなく、
      <b>箱の上と下の変位の差</b>
      。基盤が深いと、地表の変位は大きくなるが、変位の分布がゆるやかになって、箱の高さの中の差は小さくなることがある。
    </>
  ),
  focus: (calc) => L.disp(calc === "fixed") as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    const g = gOf(fx);
    return (
      <Sheet
        doc="解析報告書(地震の時、応答変位法)"
        chap="3"
        title="地盤の変位"
        page="3-1"
      >
        <SheetLine mark={look === 1}>
          3.1 地表の変位の振幅 u0 = (2/π²) Sv Ts = (2/π²) × {SV} ×{" "}
          {g.Ts.toFixed(3)} = {mm(g.u0)} mm。深さ z の変位 u(z) = u0 cos(πz /
          2H)、H = {g.H.toFixed(1)} m
        </SheetLine>
        <DocTable
          head={["位置", "深さ GL−m", "変位 mm"]}
          rows={[
            [
              <Loc O={O} id="uT" v="頂版の上面" loc={L.disp(fx)} />,
              g.zT.toFixed(2),
              mm(g.uT),
            ],
            [
              <Loc O={O} id="uB" v="底版の下面" loc={L.disp(fx)} />,
              g.zB.toFixed(2),
              mm(g.uB),
            ],
            ["上と下の差(箱に効く変位)", "—", mm(g.du)],
          ]}
          mark={look === 0 ? [2] : look === 1 ? [0, 1] : []}
        />
        {fx ? (
          <SheetLine mark={look === 0}>
            3.2 差 {mm(GF.du)} mm で、地震の時の断面力を求め直した(No.2 の層の{" "}
            {mm(GR.du)} mm の {f2(RATE)} 倍)
          </SheetLine>
        ) : (
          <SheetLine mark={look === 0} bad={opened[0]}>
            3.2 地表の変位 {mm(GR.u0)} mm は大きめの値で、安全側の設定である
          </SheetLine>
        )}
        <p className="mt-1 text-[11.5px] text-slate-600">
          Sv =
          基盤の速度応答スペクトル(m/s、例の値)。左の列の帯が地盤の変位(誇張)。
        </p>
      </Sheet>
    );
  },
  items: [
    {
      q: <>「安全側」の判断を、箱に効く量(上と下の差)で行っているか。</>,
      look: <>3 章の表の差の行と、3.2 の結論。</>,
      loc: L.disp(false),
      recv: [
        "ng",
        <>
          地表の変位 {mm(GR.u0)} mm(No.1 では {mm(GF.u0)}
          )が大きいことを「安全側」とした。箱に効く上と下の差は {mm(GR.du)} mm
          で、No.1 の {mm(GF.du)} mm の {f2(GR.du / GF.du)}{" "}
          倍(危険側)。地盤の変位による断面力は、この差にほぼ比例する。No.1
          の層で求め直させる。
        </>,
      ],
      fixed: [
        "ok",
        <>
          差 {mm(GF.du)} mm({f2(RATE)} 倍)で断面力を求め直した。
        </>,
      ],
    },
    {
      q: <>変位の分布の形(基盤までの深さ H)を、箱の深さと合わせて見たか。</>,
      look: <>3.1 の u(z) の式の H と、左の列の変位の帯の傾き。</>,
      loc: L.both,
      recv: [
        "note",
        <>
          H = {GR.H.toFixed(1)} m では、箱のある GL−{GR.zT.toFixed(1)}〜
          {GR.zB.toFixed(2)} m は cos の形のゆるい所で、帯がほぼ縦になる。H ={" "}
          {GF.H.toFixed(1)} m
          では箱の高さの中で変位がより大きく変わる。地表の値だけでなく、箱の深さの値を表に出させる。
        </>,
      ],
      fixed: ["ok", <>箱の上と下の変位を表にし、差で断面力を求めた。</>],
    },
  ] as CheckItem[],
};

export function QuakeInputFig() {
  return (
    <ReviewFig
      n="B3.7-1"
      id="b37"
      title="応答変位法の入力(地層と基盤の深さ)と、箱に効く地盤の変位を確かめる"
      caption={`案件の架空の解析報告書。地盤の変位は、地盤の固有周期と基盤の速度応答スペクトル Sv = ${SV} m/s(例の値)からの簡易な式の形で、Vs は N 値からの推定。慣性力・周面のせん断力は省いた。`}
      steps={[step1, step2]}
      names={NAMES}
    />
  );
}

/** 地図(#B)の行の文 */
export const SEE_B37 = `箱から離れた柱状図 No.2 で、基盤を GL−${base(STRATA_RECV).top.toFixed(1)} m とした(箱の位置の No.1 では GL−${base(STRATA).top.toFixed(1)})。地表の変位は大きいが、箱に効く上と下の差は ${mm(GR.du)} mm で、No.1 の ${mm(GF.du)} mm より小さい。`;

/** 学習項目 1 の、見つかったことの表(値は計算から) */
export const FIND_B37: string[][] = [
  [
    "どの柱状図で地層を決めたか",
    "解析報告書 2 章",
    "柱状図 No.1(B1-3)",
    `離れた No.2 で基盤 GL−${base(STRATA_RECV).top.toFixed(1)}。No.1 では GL−${base(STRATA).top.toFixed(1)} で、Ts は ${GR.Ts.toFixed(2)} → ${GF.Ts.toFixed(2)} s`,
  ],
  [
    "箱に効く変位",
    "解析報告書 3 章",
    "箱の上と下の変位",
    `地表の変位の大きさで「安全側」とした。箱に効く差は ${mm(GR.du)} mm で、No.1 では ${mm(GF.du)} mm(${f2(RATE)} 倍)`,
  ],
];
