// B1-3 の案件の図: 調査の柱状図(地層・孔内水位)を、計算書の設計条件と、その先の荷重・浮き上がりまで照合する
import { BOX, SEC, SPAN, boxLoads, sidePressure } from "./boxcase.ts";
import { DocTable } from "./boxKit.tsx";
import { Loc, ReviewFig, Sheet, SheetLine } from "./caseKit.tsx";
import type { CheckItem, PageCtx, Step } from "./caseKit.tsx";
import { KV, STRATA, uplift } from "./boxmore.ts";
import { f2 } from "./caseDerive.ts";
import { ParamTok } from "./structure.tsx";
import type { Focus } from "./structTypes.ts";

const NAMES = { recv: "受け取った成果品", fixed: "直した成果品" };

const LF = boxLoads({});
/** 底版の中心の深さでの、横の圧力(地下水なしの計算書の値と、直した値) */
const PR = sidePressure(LF.zBot, true);
const PF = sidePressure(LF.zBot, false);
const UP = uplift(true, true);
/** 底版の下面の深さ(GL から、m) */
const Z_BASE = BOX.cover + BOX.tTop + BOX.hIn + BOX.tBot;
const BASE = STRATA.find((s) => s.top <= Z_BASE && Z_BASE < s.bot)!;
const BELOW = STRATA.find((s) => s.top >= Z_BASE)!;
const yGW = SEC.gl - BOX.gwl;

const L = {
  boring: {
    extra: { boring: "survey" },
    view: "front",
    layers: { water: true, soil: "ghost" },
  } as Partial<Focus>,
  gwl: {
    extra: { boring: "survey" },
    view: "front",
    layers: { water: true, soil: "ghost" },
    points: [
      {
        at: [SPAN / 2 - 1.0, yGW],
        text: `孔内水位 GL−${BOX.gwl.toFixed(1)} m`,
      },
    ],
  } as Partial<Focus>,
  base: {
    extra: { boring: "survey", springs: "spring" },
    view: "front",
    hi: ["bottom"],
    hiTone: "amber",
    layers: { soil: "ghost" },
    points: [
      {
        at: [SPAN / 2, SEC.yB],
        text: `底版の下 GL−${Z_BASE.toFixed(2)} m: ${BASE.name} N=${BASE.N}`,
      },
    ],
  } as Partial<Focus>,
  side: {
    view: "front",
    layers: { soil: "ghost", water: true },
    loads: { earth: "on" },
    hi: ["left", "right"],
    hiTone: "amber",
  } as Partial<Focus>,
  sideDry: {
    view: "front",
    layers: { soil: "ghost", water: true },
    loads: { earth: "dry" },
    hi: ["left", "right"],
    hiTone: "red",
  } as Partial<Focus>,
  uplift: {
    view: "front",
    layers: { soil: "ghost", water: true },
    loads: { uplift: true },
    points: [{ at: [SPAN / 2, SEC.yB], text: "浮力 = 底版の下の水圧 × 幅" }],
  } as Partial<Focus>,
};

function Boring({ O, mark }: { O: string; mark: number[] }) {
  return (
    <Sheet
      doc="土質調査報告書"
      chap="付図 2"
      title="ボーリング柱状図 No.1(案件の位置)"
      page="付-2"
    >
      <DocTable
        head={["深さ GL−m", "土質", "N 値"]}
        rows={STRATA.map((s) => [
          `${s.top.toFixed(1)} 〜 ${s.bot.toFixed(1)}`,
          s === BASE ? (
            <Loc O={O} id="b-base" v={s.name} loc={L.base} />
          ) : (
            s.name
          ),
          String(s.N),
        ])}
        mark={mark}
      />
      <SheetLine mark={mark.includes(-1)}>
        孔内水位{" "}
        <Loc O={O} id="b-gwl" v={`GL−${BOX.gwl.toFixed(1)} m`} loc={L.gwl} />
        (掘り終えて 24 時間後に測った)
      </SheetLine>
    </Sheet>
  );
}

const step1: Step = {
  name: "柱状図と設計条件",
  caption: "柱状図 No.1 と、計算書 2.1 の設計条件",
  intro: (
    <>
      調査は、現地の条件(地層・地下水)を測った記録。計算書の設計条件の 1
      行ずつについて、<b>どの調査のどの値から決めたか</b>を柱状図で確かめる。
    </>
  ),
  focus: (calc) => ({
    view: "front",
    layers: { soil: "ghost", water: true, rebar: false, surcharge: true },
    extra: { boring: "survey" },
    tags:
      calc === "recv"
        ? [
            {
              at: [SPAN / 2, SEC.yiT - 0.45, 0.1],
              text: "計算書の設計条件は「地下水なし」",
              tone: "red",
            },
          ]
        : [],
  }),
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    return (
      <>
        <Boring
          O={O}
          mark={
            look === 0
              ? [-1]
              : look === 1
                ? [-1]
                : look === 2
                  ? [STRATA.indexOf(BASE), STRATA.indexOf(BELOW)]
                  : []
          }
        />
        <Sheet doc="設計計算書" chap="2.1" title="設計条件(地盤)" page="2-1">
          <DocTable
            head={["項目", "値", "出典"]}
            rows={[
              [
                <ParamTok v="地下水位" p="gwl" owner={O} />,
                fx ? `GL−${BOX.gwl.toFixed(1)} m` : "なし",
                fx ? "柱状図 No.1 の孔内水位" : "—",
              ],
              [
                "土の単位体積重量",
                fx ? (
                  <>
                    <ParamTok v={`${BOX.gSoil}`} p="gt" owner={O} />
                    (水位の上)・
                    <ParamTok v={`${BOX.gSat}`} p="gsat" owner={O} />
                    (水位の下)kN/m³
                  </>
                ) : (
                  <>
                    <ParamTok v={`${BOX.gSoil}`} p="gt" owner={O} />{" "}
                    kN/m³(全部の層)
                  </>
                ),
                "土質試験(湿潤・飽和)",
              ],
              [
                <Loc O={O} id="c-base" v="底版の下の地盤" loc={L.base} />,
                `${BASE.name} N = ${BASE.N}、E0 = 2800 N = ${KV.E0.toLocaleString()} kN/m²`,
                "柱状図 No.1",
              ],
            ]}
            mark={look === 0 ? [0] : look === 1 ? [1] : look === 2 ? [2] : []}
            bad={
              fx ? [] : [...(opened[0] ? [0] : []), ...(opened[1] ? [1] : [])]
            }
          />
        </Sheet>
      </>
    );
  },
  items: [
    {
      q: <>設計条件の地下水位は、柱状図の孔内水位と合うか。</>,
      look: <>柱状図の孔内水位と、計算書 2.1 の地下水位の行。</>,
      loc: L.gwl,
      recv: [
        "ng",
        <>
          柱状図は <b>GL−{BOX.gwl.toFixed(1)} m</b>
          、設計条件は「なし」で出典も空欄。頂版の上面は GL−
          {BOX.cover.toFixed(1)} m なので、<b>箱は全部が地下水の中</b>
          にある。水圧と浮き上がりが要る。季節の変動(高い水位)も質問する。
        </>,
      ],
      fixed: ["ok", <>GL−{BOX.gwl.toFixed(1)} m(柱状図 No.1)にした。</>],
    },
    {
      q: <>土の単位体積重量は、地下水位の上と下で分けているか。</>,
      look: <>計算書 2.1 の土の単位体積重量の行。</>,
      loc: L.gwl,
      recv: [
        "ng",
        <>
          地下水を入れないので、全部の層を {BOX.gSoil} kN/m³
          で数えた。水位の下は飽和の {BOX.gSat} kN/m³ で、土圧には水の中の重さ{" "}
          {f2(BOX.gSat - BOX.gW)} kN/m³ を使い、水圧を別に足す(手順 2)。
        </>,
      ],
      fixed: [
        "ok",
        <>
          水位の上 {BOX.gSoil}・下 {BOX.gSat} kN/m³ に分けた。
        </>,
      ],
    },
    {
      q: <>底版の下の地盤は、柱状図のどの層か。地盤の定数は合うか。</>,
      look: (
        <>
          柱状図で、底版の下面の深さ GL−{Z_BASE.toFixed(2)} m の層と、計算書 2.1
          の底版の下の地盤の行。
        </>
      ),
      loc: L.base,
      recv: [
        "ok",
        <>
          GL−{Z_BASE.toFixed(2)} m は {BASE.name}({BASE.top.toFixed(1)}〜
          {BASE.bot.toFixed(1)} m、N = {BASE.N})で、計算書と合う。地盤のばね kv
          = {Math.round(KV.kv).toLocaleString()} kN/m³ はこの E0 から求める(
          <a href="#B3-3" className="font-bold text-comp underline">
            B3-3
          </a>
          )。その {f2(BELOW.top - Z_BASE)} m 下から {BELOW.name}(N = {BELOW.N}
          )が続く。
        </>,
      ],
      fixed: ["ok", <>同じ。</>],
    },
  ] as CheckItem[],
};

const step2: Step = {
  name: "抜けると何が変わるか",
  caption: "計算書 2.4 の側壁の圧力と、2.5 の浮き上がり",
  intro: (
    <>
      設計条件の 1 行の抜けは、その先の荷重の表に広がる。
      <b>同じ計算書の中の、地下水を使う所</b>
      (側壁の水圧・浮き上がり)を探し、どの水位を使ったかを確かめる。
    </>
  ),
  focus: (calc) => ({
    view: "front",
    layers: { soil: "ghost", water: true, rebar: false, surcharge: true },
    loads: { earth: calc === "fixed" ? "on" : "dry", uplift: true },
  }),
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    const P = fx ? PF : PR;
    return (
      <>
        <Sheet
          doc="設計計算書"
          chap="2.4"
          title="側壁の横の圧力(底版の中心の深さ)"
          page="2-5"
        >
          <DocTable
            head={["項目", "式", "値 kN/m²"]}
            rows={[
              ["深さ z", "", `${f2(LF.zBot)} m`],
              [
                "土圧",
                fx ? "K0 ×(q + 18 × 1.5 + 9.2 ×(z − 1.5))" : "K0 ×(q + 18 × z)",
                f2(P.pe),
              ],
              [
                <Loc O={O} id="c-u" v="水圧" loc={fx ? L.side : L.sideDry} />,
                fx ? "9.8 ×(z − 1.5)" : "—(地下水なし)",
                fx ? f2(P.u) : "0",
              ],
              [
                <Loc O={O} id="c-p" v="合計" loc={fx ? L.side : L.sideDry} />,
                "",
                f2(P.p),
              ],
            ]}
            mark={look === 1 ? [1, 2, 3] : []}
            bad={!fx && opened[1] ? [2, 3] : []}
          />
        </Sheet>
        <Sheet
          doc="設計計算書"
          chap="2.5"
          title="浮き上がり(完成時)"
          page="2-7"
        >
          <SheetLine mark={look === 0}>
            地下水位 GL−{BOX.gwl.toFixed(1)} m(柱状図 No.1)。底版の下面の水頭 hw
            = {f2(Z_BASE)} − {BOX.gwl.toFixed(1)} = {f2(UP.hw)} m
          </SheetLine>
          {!fx && opened[0] && (
            <p className="mt-1 text-[11.5px] font-bold text-rose-700">
              2.1 の設計条件は「地下水なし」(手順 1)。2.3・2.4
              は水位なしで計算している
            </p>
          )}
          <SheetLine mark={look === 2}>
            浮力 U = 9.8 × {f2(UP.hw)} × {f2(UP.B)} ={" "}
            <Loc O={O} id="c-U" v={f2(UP.U)} loc={L.uplift} /> kN/m(奥行き 1 m
            あたり)
          </SheetLine>
        </Sheet>
      </>
    );
  },
  items: [
    {
      q: <>2.5 の浮き上がりが使った水位は、2.1 の設計条件と同じか。</>,
      look: <>2.5 の 1 行目の地下水位と、手順 1 の 2.1 の地下水位の行。</>,
      loc: L.uplift,
      recv: [
        "ng",
        <>
          2.5 は柱状図の <b>GL−{BOX.gwl.toFixed(1)} m</b> を使っているのに、2.1
          は「地下水なし」。<b>同じ計算書の中で前提が食い違う</b>
          。設計者は水位を知っていたが、断面力の計算(2.3・2.4)には入れていない。どちらの水位で全体をそろえるかを質問する。
        </>,
      ],
      fixed: [
        "ok",
        <>
          2.1 を GL−{BOX.gwl.toFixed(1)} m にし、2.3〜2.5
          の全部を同じ水位で計算した。
        </>,
      ],
    },
    {
      q: <>側壁の横の圧力に、水圧が入っているか。</>,
      look: <>2.4 の水圧と合計の行。</>,
      loc: L.side,
      recv: [
        "ng",
        <>
          水圧が 0。土を全部 {BOX.gSoil} kN/m³ で数えたので土圧は大きめ(
          {f2(PR.pe)})だが、水圧 {f2(PF.u)} が抜け、合計は {f2(PR.p)}{" "}
          kN/m²(直すと {f2(PF.p)}、{((PF.p / PR.p - 1) * 100).toFixed(0)} %
          大きい)。側壁の曲げが小さく出る。値の照合は{" "}
          <a href="#B2-1" className="font-bold text-comp underline">
            B2-1
          </a>
          、解き直しは{" "}
          <a href="#B2-3" className="font-bold text-comp underline">
            B2-3
          </a>
          。
        </>,
      ],
      fixed: [
        "ok",
        <>
          土圧 {f2(PF.pe)} + 水圧 {f2(PF.u)} = {f2(PF.p)} kN/m²。
        </>,
      ],
    },
    {
      q: <>浮力 U は、柱状図の水位から計算されているか。</>,
      look: <>2.5 の浮力の行。</>,
      loc: L.uplift,
      recv: [
        "ok",
        <>
          U = 9.8 × {f2(UP.hw)} × {f2(UP.B)} = {f2(UP.U)} kN/m
          で、水位からの計算は合う。ただし照査は完成時だけ(
          <a href="#B1-1" className="font-bold text-comp underline">
            B1-1
          </a>
          )。軽い場合の照査は{" "}
          <a href="#B3-8" className="font-bold text-comp underline">
            B3-8
          </a>
          。
        </>,
      ],
      fixed: ["ok", <>同じ。</>],
    },
  ] as CheckItem[],
};

export function BoringFig() {
  return (
    <ReviewFig
      n="B1.3-1"
      id="b13"
      title="調査の柱状図を、計算書の設計条件と、その先の荷重・浮き上がりまで照合する"
      caption={`案件の架空の柱状図 No.1・計算書 2.1・2.4・2.5。地層と N 値は説明のための例。左の列の図面の右の欄に柱状図、模型に地下水位(青)を出す。紫の下線の項目・押せる数字は、左の列で場所が出る。`}
      steps={[step1, step2]}
      names={NAMES}
    />
  );
}

/** 地図(#B)の行の文 */
export const SEE_B13 = `柱状図の孔内水位は GL−${BOX.gwl.toFixed(1)} m なのに、設計条件は「地下水なし」で、側壁の水圧が 0。2.5 の浮き上がりだけは GL−${BOX.gwl.toFixed(1)} m を使い、計算書の中で前提が食い違う。`;

/** 学習項目 1 の、見つかったことの表(値は計算から) */
export const FIND_B13: string[][] = [
  [
    "柱状図と設計条件",
    "計算書 2.1 設計条件",
    "柱状図 No.1(孔内水位・地層)",
    `孔内水位 GL−${BOX.gwl.toFixed(1)} m なのに「地下水なし」。土を全部 ${BOX.gSoil} kN/m³ で数えた`,
  ],
  [
    "抜けると何が変わるか",
    "計算書 2.4・2.5",
    "計算書 2.1",
    `2.5 の浮き上がりだけは GL−${BOX.gwl.toFixed(1)} m を使い、計算書の中で前提が食い違う。側壁の下端の水圧が 0(合計 ${f2(PR.p)} → ${f2(PF.p)} kN/m²)`,
  ],
];
