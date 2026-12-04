// B2-1 の案件の図: 計算書 2 章の設計条件と荷重の一覧の値を、1 つずつ出典(一般図・柱状図・指針)と照合し、
// 照合した値で荷重を積み直す。水位が変わる幅(ケース分け)も確かめる
import {
  BOX,
  HGT,
  RECEIVED,
  SEC,
  SPAN,
  boxFrame,
  boxLoads,
} from "./boxcase.ts";
import { DocTable } from "./boxKit.tsx";
import { Loc, ReviewFig, Sheet, SheetLine } from "./caseKit.tsx";
import type { CheckItem, PageCtx, Step } from "./caseKit.tsx";
import { f2 } from "./caseDerive.ts";
import { ParamTok } from "./structure.tsx";
import type { Focus } from "./structTypes.ts";

const NAMES = { recv: "受け取った成果品", fixed: "直した成果品" };
const LAY = {
  soil: "ghost",
  concrete: "solid",
  rebar: false,
  water: true,
  surcharge: true,
  pipe: false,
} as const;

const LR = boxLoads(RECEIVED);
const LF = boxLoads({});
const F1 = boxFrame({});
/** ケース 2: 水位が低い時(地下水が底版より下)。活荷重は入れる */
const F2 = boxFrame({ dry: true });
const mid = (f: ReturnType<typeof boxFrame>, name: string) => {
  const m = f.members.find((x) => x.name === name)!;
  return m.at(m.len / 2).M;
};
const end = (f: ReturnType<typeof boxFrame>, name: string) => {
  const m = f.members.find((x) => x.name === name)!;
  return Math.abs(m.at(0).M);
};
const CASES = [
  { part: "頂版の中央", c1: mid(F1, "頂版"), c2: mid(F2, "頂版") },
  { part: "底版の中央", c1: mid(F1, "底版"), c2: mid(F2, "底版") },
  { part: "隅(底版の端)", c1: end(F1, "底版"), c2: end(F2, "底版") },
];

const L = {
  gwl: {
    view: "front",
    layers: LAY,
    extra: { boring: "survey" },
    points: [
      {
        at: [SPAN / 2 - 1.0, SEC.gl - BOX.gwl],
        text: `柱状図 GL−${BOX.gwl.toFixed(1)} m`,
      },
    ],
  } as Partial<Focus>,
  live: {
    view: "front",
    layers: LAY,
    hi: ["top"],
    hiTone: "amber",
    loads: { topLoad: true },
  } as Partial<Focus>,
  dims: {
    view: "front",
    layers: { ...LAY, water: false },
    hi: ["top", "bottom", "left", "right"],
    hiTone: "amber",
    dims: [
      {
        a: [SPAN + 0.9, SEC.yT],
        b: [SPAN + 0.9, SEC.gl],
        text: `土被り ${BOX.cover.toFixed(1)} m`,
        tone: "amber",
      },
    ],
  } as Partial<Focus>,
  top: (fx: boolean) =>
    ({
      view: "front",
      layers: LAY,
      hi: ["top"],
      hiTone: fx ? "amber" : "red",
      loads: { topLoad: fx ? true : "recvMissing" },
    }) as Partial<Focus>,
  side: (fx: boolean) =>
    ({
      view: "front",
      layers: LAY,
      hi: ["left", "right"],
      hiTone: fx ? "amber" : "red",
      loads: { earth: fx ? "on" : "dry" },
      points: [{ at: [0, HGT] }, { at: [0, 0] }],
    }) as Partial<Focus>,
  mid: {
    view: "front",
    layers: LAY,
    loads: { moment: "good" },
    points: [
      { at: [SPAN / 2, HGT], text: "頂版の中央" },
      { at: [SPAN / 2, 0], text: "底版の中央" },
    ],
  } as Partial<Focus>,
};

const step1: Step = {
  name: "値を出典と照合",
  caption: "計算書 2.2 の設計条件と、出典の書類",
  intro: (
    <>
      設計条件の表の<b>値と出典</b>を 1
      行ずつ、出典の書類(一般図・柱状図・指針)を開いて照合する。値だけ合っていても、出典の欄が空なら、どこから来た値かを質問する。
    </>
  ),
  focus: () => ({ view: "front", layers: LAY, extra: { boring: "survey" } }),
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    const rows = [
      [
        <ParamTok v="土被り" p="cover" owner={O} />,
        `${BOX.cover.toFixed(1)} m`,
        "一般図 S-01",
      ],
      [
        "部材の厚さ",
        <>
          頂版 <ParamTok v={`${BOX.tTop * 1000}`} p="tTop" owner={O} />
          ・側壁 <ParamTok v={`${BOX.tWall * 1000}`} p="tWall" owner={O} />
          ・底版 <ParamTok v={`${BOX.tBot * 1000}`} p="tBot" owner={O} /> mm
        </>,
        "一般図 S-01",
      ],
      [
        <ParamTok v="地下水位" p="gwl" owner={O} />,
        fx ? `GL−${BOX.gwl.toFixed(1)} m` : "なし",
        fx ? "柱状図 No.1" : "—",
      ],
      [
        "土の単位体積重量",
        fx ? (
          <>
            <ParamTok v={`${BOX.gSoil}`} p="gt" owner={O} />・
            <ParamTok v={`${BOX.gSat}`} p="gsat" owner={O} />
            (水位の下)kN/m³
          </>
        ) : (
          <>
            <ParamTok v={`${BOX.gSoil}`} p="gt" owner={O} /> kN/m³
          </>
        ),
        "土質試験",
      ],
      [
        <ParamTok v="活荷重" p="q" owner={O} />,
        fx
          ? `q = ${BOX.live} kN/m²(頂版・側壁)`
          : `q = ${BOX.live} kN/m²(側壁だけ。頂版は省略)`,
        fx ? "指針 2024 年版 4.2" : "指針 2016 年版 4.2",
      ],
      [
        <ParamTok v="静止土圧係数" p="K0" owner={O} />,
        `K0 = ${BOX.K0}`,
        "指針 4.3・土質試験",
      ],
      [
        "材料",
        <>
          γc = <ParamTok v={`${BOX.gConc}`} p="gc" owner={O} /> kN/m³、f'ck ={" "}
          {BOX.fck} N/mm²、SD345
        </>,
        "一般図 S-01 の材料の欄",
      ],
    ];
    return (
      <Sheet doc="設計計算書" chap="2.2" title="設計条件(値と出典)" page="2-2">
        <DocTable
          head={["項目", "値", "出典"]}
          rows={rows}
          mark={
            look === 0 ? [2, 3] : look === 1 ? [4] : look === 2 ? [0, 1, 6] : []
          }
          bad={
            fx ? [] : [...(opened[0] ? [2, 3] : []), ...(opened[1] ? [4] : [])]
          }
        />
      </Sheet>
    );
  },
  items: [
    {
      q: <>地下水位と、水位の下の土の重さは、出典と合うか。</>,
      look: (
        <>
          2.2 の地下水位・土の単位体積重量の行と、柱状図
          No.1(左の列の図面の右の欄)。
        </>
      ),
      loc: L.gwl,
      recv: [
        "ng",
        <>
          地下水位が「なし」で出典が空欄、柱状図は GL−{BOX.gwl.toFixed(1)}{" "}
          m。水位の下の飽和の重さ {BOX.gSat} kN/m³ も無い。なぜ抜けたかは{" "}
          <a href="#B1-3" className="font-bold text-comp underline">
            B1-3
          </a>
          。
        </>,
      ],
      fixed: [
        "ok",
        <>
          GL−{BOX.gwl.toFixed(1)} m(柱状図 No.1)、{BOX.gSoil}・{BOX.gSat}{" "}
          kN/m³。
        </>,
      ],
    },
    {
      q: <>活荷重の値と、どの部材に載せるかは、出典と合うか。</>,
      look: <>2.2 の活荷重の行(値・載せる所・出典の版)。</>,
      loc: L.live,
      recv: [
        "ng",
        <>
          値 {BOX.live} kN/m² は合うが、出典が指針の <b>2016 年版</b>
          で、頂版に載せていない。指定の 2024 年版では頂版にも載せる(
          <a href="#B1-2" className="font-bold text-comp underline">
            B1-2
          </a>
          )。
        </>,
      ],
      fixed: ["ok", <>2024 年版 4.2 で、頂版と側壁の両方に載せた。</>],
    },
    {
      q: <>寸法と材料の値は、一般図と合うか。</>,
      look: <>2.2 の土被り・部材の厚さ・材料の行と、左の列の一般図 S-01。</>,
      loc: L.dims,
      recv: [
        "ok",
        <>
          土被り {BOX.cover.toFixed(1)} m、厚さ {BOX.tTop * 1000}・
          {BOX.tWall * 1000}・{BOX.tBot * 1000} mm、f'ck {BOX.fck}・SD345
          で一般図と合う。この表の値が、解析のモデルにそのまま入ったかは{" "}
          <a href="#B2-3" className="font-bold text-comp underline">
            B2-3
          </a>{" "}
          で確かめる(底版の厚さの入力)。
        </>,
      ],
      fixed: ["ok", <>同じ。</>],
    },
  ] as CheckItem[],
};

const step2: Step = {
  name: "荷重を積み直す",
  caption: "計算書 2.3 の荷重の一覧と、荷重のケース",
  intro: (
    <>
      手順 1 で照合した値で、<b>荷重の一覧を手で積み直し</b>
      、計算書の値と比べる。水位のように変わる値は、変わる幅のどちらの端で厳しくなるか(ケース)も確かめる。
    </>
  ),
  focus: (calc) => ({
    view: "front",
    layers: LAY,
    loads: {
      topLoad: calc === "fixed" ? true : "recv",
      earth: calc === "fixed" ? "on" : "dry",
    },
  }),
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    const Lx = fx ? LF : LR;
    return (
      <>
        <Sheet
          doc="設計計算書"
          chap="2.3"
          title="荷重の一覧(奥行き 1 m あたり、kN/m²)"
          page="2-4"
        >
          <DocTable
            head={["部材", "内訳", "値"]}
            rows={[
              [
                <Loc O={O} id="t-top" v="頂版の上" loc={L.top(fx)} />,
                `土 ${f2(Lx.soil)} + 活荷重 ${fx ? f2(BOX.live) : "0"} + 自重 ${f2(Lx.selfTop)}`,
                f2(Lx.top),
              ],
              [
                <Loc O={O} id="t-st" v="側壁の上端" loc={L.side(fx)} />,
                `土圧 ${f2(Lx.sTop.pe)} + 水圧 ${f2(Lx.sTop.u)}`,
                f2(Lx.pTop),
              ],
              [
                <Loc O={O} id="t-sb" v="側壁の下端" loc={L.side(fx)} />,
                `土圧 ${f2(Lx.sBot.pe)} + 水圧 ${f2(Lx.sBot.u)}`,
                f2(Lx.pBot),
              ],
            ]}
            mark={look === 0 ? [0] : look === 1 ? [1, 2] : []}
            bad={
              fx
                ? []
                : [...(opened[0] ? [0] : []), ...(opened[1] ? [1, 2] : [])]
            }
          />
          {fx && (
            <SheetLine>
              頂版の上の土 {f2(LF.soil)} は、土の有効な重さ{" "}
              {f2(
                BOX.gSoil * BOX.gwl +
                  (BOX.gSat - BOX.gW) * (BOX.cover - BOX.gwl),
              )}{" "}
              と水圧 {f2(BOX.gW * (BOX.cover - BOX.gwl))}{" "}
              の和(左の模型は分けて示す)。
            </SheetLine>
          )}
          <SheetLine mark={look === 2}>
            荷重のケース:{" "}
            {fx
              ? "ケース 1 地下水位 GL−1.5 m、ケース 2 水位が低い時(底版より下)"
              : "常時 1 ケース(地下水なし)"}
          </SheetLine>
        </Sheet>
        {fx && (
          <Sheet
            doc="設計計算書"
            chap="3.5"
            title="ケースごとの曲げモーメント(kN·m、抜粋)"
            page="3-9"
          >
            <DocTable
              head={["位置", "ケース 1", "ケース 2", "大きい方"]}
              rows={CASES.map((c, k) => [
                <Loc O={O} id={`k${k}`} v={c.part} loc={L.mid} />,
                f2(Math.abs(c.c1)),
                f2(Math.abs(c.c2)),
                Math.abs(c.c2) > Math.abs(c.c1) ? "ケース 2" : "ケース 1",
              ])}
              mark={look === 2 ? [0, 1] : []}
            />
          </Sheet>
        )}
      </>
    );
  },
  items: [
    {
      q: <>頂版の上の荷重を、照合した値で積み直すと、計算書の値と合うか。</>,
      look: <>2.3 の頂版の上の行(内訳と値)。</>,
      loc: L.top(false),
      recv: [
        "ng",
        <>
          計算書の足し算は合う({f2(LR.soil)} + 0 + {f2(LR.selfTop)} ={" "}
          {f2(LR.top)})が、入れた値が違う。照合した値では 土 {f2(LF.soil)}(18 ×{" "}
          {BOX.gwl} + 19 × {f2(BOX.cover - BOX.gwl)})+ 活荷重 {f2(BOX.live)} +
          自重 {f2(LF.selfTop)} = <b>{f2(LF.top)}</b> で、
          {((LF.top / LR.top - 1) * 100).toFixed(0)} % 大きい。
        </>,
      ],
      fixed: ["ok", <>{f2(LF.top)} kN/m²。</>],
    },
    {
      q: <>側壁の上端・下端の圧力を、照合した値で積み直すと合うか。</>,
      look: <>2.3 の側壁の上端・下端の行(土圧と水圧)。</>,
      loc: L.side(false),
      recv: [
        "ng",
        <>
          水圧が 0 で、土を全部 {BOX.gSoil} で数えた。積み直すと上端{" "}
          {f2(LR.pTop)} → <b>{f2(LF.pTop)}</b>、下端 {f2(LR.pBot)} →{" "}
          <b>{f2(LF.pBot)}</b> kN/m²。
        </>,
      ],
      fixed: [
        "ok",
        <>
          上端 {f2(LF.pTop)}・下端 {f2(LF.pBot)} kN/m²(土圧 + 水圧)。
        </>,
      ],
    },
    {
      q: <>地下水位が変わる幅を考え、ケースを分けているか。</>,
      look: (
        <>2.3 の荷重のケースの行。直した成果品では 3.5 のケースごとの曲げ。</>
      ),
      loc: L.mid,
      recv: [
        "note",
        <>
          常時 1 ケースだけ。柱状図の水位は 1
          回測っただけで、季節で変わる。水位が下がると側壁の圧力が減り、隅で版を押さえる曲げが小さくなって、
          <b>版の中央の曲げは逆に大きくなる</b>
          。水位の変わる幅と、ケース分けを質問する。
        </>,
      ],
      fixed: [
        "ok",
        <>
          ケース 1(水位 GL−{BOX.gwl.toFixed(1)} m)とケース
          2(水位が低い時)を解いた。頂版の中央 {f2(Math.abs(CASES[0].c2))}
          ・底版の中央 {f2(Math.abs(CASES[1].c2))} はケース 2、隅{" "}
          {f2(CASES[2].c1)} はケース 1 が大きい。照査は大きい方で行う(
          <a href="#B2-4" className="font-bold text-comp underline">
            B2-4
          </a>
          )。
        </>,
      ],
    },
  ] as CheckItem[],
};

export function InputFig() {
  return (
    <ReviewFig
      n="B2.1-1"
      id="b21"
      title="設計条件と荷重の一覧の値を、出典と 1 つずつ照合し、積み直す"
      caption="案件の架空の計算書 2.2・2.3・3.5。押せる数字は、意味・出典・図面の場所が出る。ケース 2 は、地下水が底版より下にある時として、活荷重を入れて解いた値(説明のための例)。"
      steps={[step1, step2]}
      names={NAMES}
    />
  );
}

/** 地図(#B)の行の文 */
export const SEE_B21 = `設計条件の値を出典と照合すると、地下水位「なし」・飽和の重さ無し・活荷重の出典が旧い版。照合した値で積み直すと、頂版の上 ${f2(LR.top)} → ${f2(LF.top)}、側壁の下端 ${f2(LR.pBot)} → ${f2(LF.pBot)} kN/m²。荷重のケースが 1 つだけ。`;

/** 学習項目 1 の、見つかったことの表(値は計算から) */
export const FIND_B21: string[][] = [
  [
    "値を出典と照合",
    "計算書 2.2 設計条件",
    "一般図 S-01・柱状図 No.1・指針",
    "地下水位「なし」・飽和の重さが無い。活荷重の出典が 2016 年版で、頂版に載せていない",
  ],
  [
    "荷重を積み直す",
    "計算書 2.3 荷重の一覧",
    "手順 1 で照合した値",
    `頂版の上 ${f2(LR.top)} → ${f2(LF.top)}、側壁の下端 ${f2(LR.pBot)} → ${f2(LF.pBot)} kN/m²。ケースが 1 つだけ`,
  ],
];
