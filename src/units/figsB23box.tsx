// B2-3 の図(通しの案件のボックスカルバート): 力の流れと、計算書の追い方
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { C, Fig } from "../doc/ui.tsx";
import { ValB } from "../ui/derive.tsx";
import type { Derivation } from "../ui/glossary.tsx";
import {
  BOX,
  HGT,
  RECEIVED,
  SEC,
  SPAN,
  boxFrame,
  boxLoads,
  soilOnTop,
} from "./boxcase.ts";
import { ModelDiagram } from "./figsB23sheet.tsx";
import {
  DocPage,
  DocTable,
  FrameLine,
  MDiagram,
  Mark,
  mPoints,
} from "./boxKit.tsx";
import { caseDerivs, f1, f2, f3 } from "./caseDerive.ts";
import { CaseDrawing } from "./caseDrawing.tsx";
import type { ParamId } from "./caseParams.ts";
import { given, halo } from "./figKit.tsx";
import {
  CalcExpr,
  LocTok,
  ParamCardFor,
  ParamTok,
  isDryOwner,
  useLinkFocus,
  useStructure,
  useWide,
} from "./structure.tsx";
import type { Tok } from "./structure.tsx";
import { DEFAULT_LAYERS } from "./structTypes.ts";
import type { Focus, Part } from "./structTypes.ts";

const SOLID = {
  soil: "solid",
  concrete: "solid",
  rebar: false,
  water: false,
} as const;
const WET = { ...SOLID, soil: "ghost", water: true } as const;
const FLOW_FOCUS: Omit<Focus, "key">[] = [
  {
    caption: "図B2.3-1 ① 箱と骨組",
    view: "front",
    layers: { ...SOLID, surcharge: false },
    loads: { frame: true },
  },
  {
    caption: "図B2.3-1 ② 頂版の上の重さ",
    view: "oblique",
    layers: { ...WET, surcharge: true },
    hi: ["soilTop"],
    loads: { topLoad: true },
  },
  {
    caption: "図B2.3-1 ③ 自重",
    view: "oblique",
    layers: { ...SOLID, soil: "ghost", surcharge: false },
    loads: { self: true },
  },
  {
    caption: "図B2.3-1 ④ 底版の下から押し返す力",
    view: "oblique",
    layers: { ...WET, surcharge: false },
    loads: { react: true },
  },
  {
    caption: "図B2.3-1 ⑤ 横の土圧と水圧",
    view: "oblique",
    layers: { ...WET, surcharge: true },
    loads: { earth: "on" },
  },
  {
    caption: "図B2.3-1 ⑥ 曲げモーメント図",
    view: "oblique",
    layers: { ...SOLID, soil: "ghost", surcharge: false },
    loads: { moment: "good" },
  },
  {
    caption: "図B2.3-1 ⑦ せん断力図",
    view: "oblique",
    layers: { ...SOLID, soil: "ghost", surcharge: false },
    loads: { shear: "good" },
  },
];

function traceFocus(
  st: number,
  open: boolean,
  fixed: boolean,
  kind: "M" | "V",
): Focus {
  const key = `trace-${st}-${open}-${fixed}-${st === 3 ? kind : ""}`;
  const base = {
    key,
    view: "front" as const,
    layers: { ...SOLID, surcharge: false },
  };
  // 荷重・断面力の図を奥まで押し出して描くので、土は半透明にする
  const see = { ...SOLID, soil: "ghost" as const, surcharge: false };
  const red = (at: [number, number, number], text: string) => [
    { at, text, tone: "red" as const },
  ];
  if (st === 0)
    return {
      ...base,
      caption: "図B2.3-2 手順 1 入力: 部材の厚さ",
      hi: ["bottom"],
      hiTone: open ? "red" : "amber",
      tags: open
        ? red([SEC.cx, SEC.yB - 0.9, 0.1], "底版 図面 400 ↔ 計算書 350")
        : undefined,
    };
  if (st === 1)
    return {
      ...base,
      caption: "図B2.3-2 手順 2 荷重: 頂版の上と側壁",
      view: "oblique",
      layers: { ...WET, surcharge: true },
      hi: ["top"],
      hiTone: "amber",
      loads: {
        earth: fixed ? "on" : "dry",
        topLoad: fixed ? true : open ? "recvMissing" : "recv",
      },
      tags:
        open && !fixed
          ? red(
              [SEC.cx, SEC.yB - 0.9, 0.1],
              "地下水位 GL−1.5 m ↔ 計算書は水なし",
            )
          : undefined,
    };
  if (st === 2)
    return {
      ...base,
      caption: "図B2.3-2 手順 3 釣り合い",
      view: "oblique",
      layers: see,
      loads: {
        frame: true,
        earth: open ? (fixed ? "on" : "reversed") : undefined,
      },
    };
  if (st === 3)
    return {
      ...base,
      caption: `図B2.3-2 手順 4 形(${kind === "M" ? "曲げ" : "せん断"}、${fixed ? "直した" : "受け取った"}計算書)`,
      view: "oblique",
      layers: see,
      loads:
        kind === "M"
          ? { moment: fixed ? "good" : open ? "both" : "bad" }
          : { shear: fixed ? "good" : open ? "both" : "bad" },
      tags:
        open && !fixed
          ? red([SEC.cx, SEC.yT + 1.1, 0.1], "左右で違う(灰色 = 正しい形)")
          : undefined,
    };
  return {
    ...base,
    caption: `図B2.3-2 手順 5 照査へ(${fixed ? "直した" : "受け取った"}計算書)`,
    view: "oblique",
    layers: see,
    loads: { moment: fixed ? "good" : "bad" },
    hi: open && !fixed ? ["cornerTL", "cornerBR"] : undefined,
    tags:
      open && !fixed
        ? red(
            [SEC.cx, SEC.yT + 1.9, 0.1],
            "符号が逆の隅 = 外側の鉄筋の照査が無い",
          )
        : undefined,
  };
}

const T = (v: string, p: ParamId): Tok => ({ v, p });

/** 説明の中の小さな手順(番号・見出し・計算の行) */
function Sub({
  n,
  title,
  children,
}: {
  n: string;
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mt-2 rounded-lg border border-studio-600 bg-white px-3 py-2">
      <p className="text-[13.5px] font-bold">
        <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-700 text-[11.5px] text-white">
          {n}
        </span>
        {title}
      </p>
      <div className="text-[14px] leading-relaxed">{children}</div>
    </div>
  );
}

// ======================================================================
/** 図B2.3-1: 力の流れ(段を進めると、荷重・反力・横の圧力・曲げが順に出る。数字を押すと出どころが出る) */
const STAGES = [
  "箱と骨組",
  "頂版の上の重さ",
  "自重",
  "下から押し返す力",
  "横の土圧と水圧",
  "曲げモーメント図",
  "せん断力図",
];
// 解説のページへ飛んで戻ったときに、同じ段・手順から続けられるよう、ページの外に覚えておく
const memo = { flow: 0, trace: 0 };
export function FlowFig() {
  const [s, setS0] = useState(memo.flow);
  const setS = (v: number) => setS0((memo.flow = v));
  const ref = useRef<HTMLDivElement>(null);
  const focus: Focus = { key: `flow-${s}`, ...FLOW_FOCUS[s] };
  useLinkFocus(ref, focus);
  const st = useStructure();
  const wide = useWide();
  const dv = caseDerivs();
  const dry = caseDerivs({ dry: true });
  const ld = dv.ld;
  const r = boxFrame();
  const mp = mPoints(r.members);
  const zT = ld.sTop;
  const zB = ld.sBot;
  const own = (k: string) => `flow-${s}-${k}`;
  const mv = (title: string, v: number, note: string) =>
    given(
      `${title} = ${f1(v)} kN·m`,
      String.raw`M = ${f1(v)}\ \mathrm{kN\cdot m}\ \ (\text{骨組解析の結果、内側引張を正})`,
      note,
    );
  const vT = Math.abs(r.members[2].at(0).V);
  const vB = Math.abs(r.members[0].at(0).V);
  const dVt: Derivation = {
    title: `頂版の端のせん断力 = ${f1(vT)} kN`,
    lines: [
      String.raw`V = \frac{w L}{2} = \frac{${f2(ld.top)} \times ${SPAN}}{2} = ${f1(vT)}\ \mathrm{kN}`,
    ],
    note: "w = 頂版の荷重(②)、L = 骨組の幅。左右対称なので、版の荷重の合計を両端が半分ずつ受ける。骨組解析の値と同じ。",
  };
  const dVb: Derivation = {
    title: `底版の端のせん断力 = ${f1(vB)} kN`,
    lines: [
      String.raw`w = ${f2(ld.react)} - ${f2(ld.selfBot)} = ${f2(ld.bot)}\ \mathrm{kN/m^2}`,
      String.raw`V = \frac{w L}{2} = \frac{${f2(ld.bot)} \times ${SPAN}}{2} = ${f1(vB)}\ \mathrm{kN}`,
    ],
    note: "底版は、下から押し返す力(④)から、底版の自重(③)を引いた分で上へ押される。",
  };
  const dSum: Derivation = {
    title: `頂版の隅と中央の曲げの和 = ${f1(-mp.tl + mp.topMax)} kN·m`,
    lines: [
      String.raw`${f1(-mp.tl)} + ${f1(mp.topMax)} = ${f1(-mp.tl + mp.topMax)} = \frac{w L^2}{8} = \frac{${f2(ld.top)} \times ${SPAN}^2}{8} = ${f1((ld.top * SPAN ** 2) / 8)}`,
    ],
    note: "両端に同じ曲げがかかる梁では、端の曲げ(の大きさ)と中央の曲げの和が、単純梁の中央の曲げ wL²/8 に等しい。電算の出力を手で確かめられる関係。",
  };
  const stageBody = [
    <>
      <p>
        道路の下 {BOX.cover.toFixed(1)} m に埋まった、内空 {BOX.bIn.toFixed(1)}{" "}
        × {BOX.hIn.toFixed(1)} m の箱。電算は、これを
        <b>部材の中心線の骨組</b>
        (赤の点線)に置き換えて解く。寸法は、内空 + 部材の厚さの半分ずつ。
      </p>
      <CalcExpr
        id={own("L")}
        label="骨組の幅"
        toks={["3.000 + ", T("0.350", "tWall"), " = "]}
        result={<ParamTok v="3.350 m" p="span" owner={own("L")} />}
      />
      <CalcExpr
        id={own("H")}
        label="骨組の高さ"
        toks={[
          "2.500 + ",
          T("0.350", "tTop"),
          " ÷ 2 + ",
          T("0.400", "tBot"),
          " ÷ 2 = ",
        ]}
        result={<ParamTok v="2.875 m" p="hgt" owner={own("H")} />}
      />
    </>,
    <>
      <p>
        頂版には、上の土・車の荷重(活荷重)・頂版の自重がかかる。土は
        <b>
          地下水位(GL−{BOX.gwl.toFixed(1)} m)より上を 18、下を水を含んだ 19
          kN/m³
        </b>{" "}
        で数える。
      </p>
      <CalcExpr
        id={own("top")}
        label="頂版の荷重"
        toks={[
          T("18", "gt"),
          " × ",
          T("1.5", "gwl"),
          " + ",
          T("19", "gsat"),
          " × (",
          T("2.0", "cover"),
          " − 1.5) + ",
          T("10", "q"),
          " + ",
          T("24.5", "gc"),
          " × ",
          T("0.35", "tTop"),
          " =",
        ]}
        result={<ValB how={dv.top}>{f2(ld.top)} kN/m²</ValB>}
      />
      <p className="mt-1.5">
        幅 {SPAN} m で <ValB how={dv.top}>{f1(dv.wTop)} kN</ValB>(奥行き 1 m
        あたり)。19 は、水の中の土 9.2 と水 9.8 の和(19 = 9.2 + 9.8)。図B2.3-2
        の直した計算書のように、土 9.2 と水圧 9.8 に分けて書いても合計は同じ。
      </p>
    </>,
    <>
      <p>側壁と底版の自重を足す(コンクリートを黄色で示す)。</p>
      <CalcExpr
        id={own("w")}
        label="側壁"
        toks={[
          T("24.5", "gc"),
          " × ",
          T("0.35", "tWall"),
          " × ",
          T("2.875", "hgt"),
          " × 2 =",
        ]}
        result={<ValB how={dv.wall}>{f1(dv.wWall)} kN</ValB>}
      />
      <CalcExpr
        id={own("b")}
        label="底版"
        toks={[
          T("24.5", "gc"),
          " × ",
          T("0.40", "tBot"),
          " × ",
          T("3.35", "span"),
          " =",
        ]}
        result={<ValB how={dv.bot}>{f1(dv.wBot)} kN</ValB>}
      />
      <p className="mt-1.5">
        下向きの合計は <ValB how={dv.down}>{f1(ld.total)} kN</ValB>。
      </p>
    </>,
    <>
      <p>
        下向きの合計を、底版の下から押し返す(地盤反力)。
        <ValB how={dv.up}>{f2(ld.react)} kN/m²</ValB> × {SPAN} m =
        下向きの合計。箱は水の中にあるので、その一部は
        <b>水圧(浮力)</b>
        で、残りを地盤が受け持つ(図面の青い部分)。
      </p>
      <p className="mt-1.5">
        計算書では、この地盤反力も<b>荷重として入れる</b>
        。だから荷重の合計は 0 になり、骨組を止める仮の支点の反力も 0
        になるはず(図B2.3-2 の手順 3)。浮き上がりは別に照査する(
        <a href="#B3-8" className="font-bold text-comp underline">
          B3-8
        </a>
        )。
      </p>
    </>,
    <>
      <p>
        側壁を横から押す力は、<b>土が押す力(土圧)</b>と<b>水が押す力(水圧)</b>
        の和。骨組では、頂版の中心線から底版の中心線までの側壁に、台形でかける。上端の値を
        4 つの手順で求める(下端も同じ)。
      </p>
      <Sub n="1" title="深さ z を決める(骨組の端の高さ)">
        <CalcExpr
          id={own("z1")}
          label="上端"
          toks={[T("2.0", "cover"), " + ", T("0.35", "tTop"), " ÷ 2 = "]}
          result={<ParamTok v="2.175 m" p="zTop" owner={own("z1")} />}
        />
        <CalcExpr
          id={own("z2")}
          label="下端"
          toks={[T("2.175", "zTop"), " + ", T("2.875", "hgt"), " = "]}
          result={<ParamTok v="5.050 m" p="zBot" owner={own("z2")} />}
        />
      </Sub>
      <Sub
        n="2"
        title="深さ z の、土の縦の有効な重さ(断面 1 m² の土の柱の重さ)"
      >
        <p className="text-[13px] text-ink-dim">
          活荷重 + 水位より上の土 + 水位より下の土(浮力の分だけ軽い: 19 − 9.8 =
          9.2)
        </p>
        <CalcExpr
          id={own("sv")}
          toks={[
            T("10", "q"),
            " + ",
            T("18", "gt"),
            " × ",
            T("1.5", "gwl"),
            " + ",
            T("9.2", "gE"),
            " × ",
            T(f3(zT.h2), "h2Top"),
            ` = ${f2(zT.sv)} kN/m²`,
          ]}
        />
      </Sub>
      <Sub n="3" title="横へ向け直す(静止土圧係数 K0 を掛ける)">
        <CalcExpr
          id={own("pe")}
          toks={[T("0.5", "K0"), ` × ${f2(zT.sv)} = ${f3(zT.pe)} kN/m²`]}
        />
      </Sub>
      <Sub
        n="4"
        title="水圧を足す(水圧は向きによらず同じなので、K0 は掛けない)"
      >
        <CalcExpr
          id={own("u")}
          toks={[
            T("9.8", "gw"),
            " × ",
            T(f3(zT.h2), "h2Top"),
            ` = ${f3(zT.u)} kN/m²`,
          ]}
        />
        <p className="mt-1">
          横の圧力(上端)= {f3(zT.pe)} + {f3(zT.u)} ={" "}
          <ValB how={dv.side("top")}>{f2(zT.p)} kN/m²</ValB>。同じ手順で下端(z =
          5.050、水位から 3.550)は{" "}
          <ValB how={dv.side("bot")}>{f2(zB.p)} kN/m²</ValB>
          。合力は片側 <ValB how={dv.sideSum}>{f1(dv.Hs)} kN</ValB>{" "}
          で、左右同じ大きさ・逆向き。
        </p>
      </Sub>
      <div className="mt-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2">
        <p className="text-[12.5px] font-bold text-rose-800">
          受け取った計算書の式(図B2.3-2 の荷重の表)
        </p>
        <CalcExpr
          id={own("dry")}
          tone="red"
          toks={[
            T("0.5", "K0"),
            " × (",
            T("10", "q"),
            " + ",
            T("18", "gt"),
            " × ",
            T("2.175", "zTop"),
            ` ) = ${f2(dry.ld.pTop)}`,
          ]}
        />
        <p className="mt-1 text-[13.5px] leading-relaxed">
          土を<b>全部 18 kN/m³</b> で数え、
          <b>水圧も入れていない</b>(地下水を考えていない)。上端{" "}
          {f2(dry.ld.pTop)}・下端 {f2(dry.ld.pBot)} は、正しくは {f2(zT.p)}・
          {f2(zB.p)}
          (下端で約 {(zB.p / dry.ld.pBot).toFixed(2)}{" "}
          倍)。調査の柱状図の地下水位(GL−1.5
          m)が設計条件に入っていないのが元で、
          <a href="#B1-3" className="font-bold text-comp underline">
            B1-3
          </a>{" "}
          で照合する誤り。
        </p>
      </div>
    </>,
    <>
      <p>
        釣り合った荷重で骨組を解くと、隅は外側が引張(負)、版の中央は内側が引張(正)。頂版の隅と中央の曲げの和は、手で求めた{" "}
        <ValB how={dSum}>wL²/8 = {f1((ld.top * SPAN ** 2) / 8)}</ValB> kN·m
        に等しい。
      </p>
      <p className="mt-1.5">
        隅{" "}
        <ValB how={mv("左上の隅", mp.tl, "外側が引張(負)。")}>{f1(mp.tl)}</ValB>
        ・頂版の中央{" "}
        <ValB how={mv("頂版の中央", mp.topMax, "内側が引張(正)。")}>
          +{f1(mp.topMax)}
        </ValB>
        ・底版の中央{" "}
        <ValB how={mv("底版の中央", mp.botMax, "内側が引張(正)。")}>
          +{f1(mp.botMax)}
        </ValB>{" "}
        kN·m。<b>左右対称の構造と荷重なので、図も左右対称になる。</b>
        この形と値が、計算書を見るときの比べる物になる(図B2.3-2)。
      </p>
    </>,
    <>
      <p>
        <b>せん断力</b>
        は、部材を切ったとき、切り口を部材と直角の向きにずらそうとする力。版では
        <b>両端(隅のそば)で最大、中央で 0</b>
        。0 になる所は、曲げが最大になる所。左右対称なので、両端の大きさは同じ。
      </p>
      <p className="mt-1.5">
        端の値は、版にかかる荷重の合計の半分。頂版の端{" "}
        <ValB how={dVt}>{f1(vT)}</ValB> kN、底版の端{" "}
        <ValB how={dVb}>{f1(vB)}</ValB> kN。せん断の照査(4
        章)はこの端の近くの値で行うので、曲げの図と同じく、計算書を見るときの比べる物になる(図B2.3-2
        の手順 4)。
      </p>
    </>,
  ];
  const stageBtn = (i: number) => (
    <button
      key={STAGES[i]}
      type="button"
      onClick={() => setS(i)}
      aria-pressed={s === i}
      className={`min-h-[32px] rounded-full border px-2.5 text-[12.5px] font-bold ${s === i ? "border-comp bg-comp text-white" : "border-studio-600 bg-white text-ink-dim"}`}
    >
      {i + 1}. {STAGES[i]}
    </button>
  );
  return (
    <Fig
      n="B2.3-1"
      title="力の流れ: 電算が何を解いているのかを、先に頭に入れる"
      caption="通しの案件(架空)。奥行き 1 m あたり。寸法・荷重は説明のための例。紫の下線の数字は、押すと意味と出どころが出て、図面と模型でその場所が光る。"
    >
      <div ref={ref}>
        <div className="flex flex-wrap gap-1.5">
          {STAGES.map((_, i) => stageBtn(i))}
        </div>
        {!wide && (
          <div className="mt-2 aspect-[560/448] w-full overflow-hidden rounded-lg border border-studio-600">
            <CaseDrawing
              layers={{
                ...(st?.layers ?? DEFAULT_LAYERS),
                ...FLOW_FOCUS[s].layers,
              }}
              focus={focus}
              param={
                st?.param?.owner.startsWith(`flow-${s}`) ? st.param.id : null
              }
              paramDry={isDryOwner(st?.param?.owner)}
              sheet={false}
            />
          </div>
        )}
        {wide && (
          <p className="mt-2 text-[12.5px] text-ink-dim">
            図面と模型は左の列。段を進めると、左の列に荷重が 1 つずつ現れる。
          </p>
        )}
        <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-[14.5px] leading-relaxed">
          {stageBody[s]}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={s === 0}
            onClick={() => setS(s - 1)}
            className="min-h-[34px] rounded-lg border border-studio-600 px-3 text-[13px] font-bold disabled:opacity-40"
          >
            前へ
          </button>
          <button
            type="button"
            disabled={s === STAGES.length - 1}
            onClick={() => setS(s + 1)}
            className="min-h-[34px] rounded-lg border border-comp bg-comp px-3 text-[13px] font-bold text-white disabled:opacity-40"
          >
            次へ
          </button>
        </div>
      </div>
    </Fig>
  );
}

// ======================================================================
/** 図B2.3-2: 計算書を追う(手順を押して進み、見つけたことを確かめる) */
const STEPS = ["入力", "荷重", "釣り合い", "形", "照査へ"] as const;

function MiniDrawing() {
  // 一般図の断面(寸法は mm)
  const k = 38;
  const ox = 40;
  const oy = 170;
  const X = (x: number) => ox + x * k;
  const Y = (y: number) => oy - y * k;
  const tw = BOX.tWall;
  const W = BOX.bIn + 2 * tw;
  const Ht = BOX.hIn + BOX.tTop + BOX.tBot;
  return (
    <svg
      viewBox="0 0 300 186"
      className="w-full"
      role="img"
      aria-label="一般図の断面"
    >
      <path
        d={`M${X(0)},${Y(0)}H${X(W)}V${Y(Ht)}H${X(0)}Z M${X(tw)},${Y(BOX.tBot)}V${Y(BOX.tBot + BOX.hIn)}H${X(tw + BOX.bIn)}V${Y(BOX.tBot)}Z`}
        fill="#e2e8f0"
        fillRule="evenodd"
        stroke="#334155"
      />
      <g fontSize={13} fill="#334155" fontFamily="ui-monospace, monospace">
        <text
          x={X(W / 2)}
          y={Y(BOX.tBot + BOX.hIn / 2) + 4}
          textAnchor="middle"
        >
          3,000 × 2,500
        </text>
        <text x={X(W) + 6} y={Y(Ht - BOX.tTop / 2) + 4}>
          頂版 350
        </text>
        <text
          x={X(W) + 6}
          y={Y(BOX.tBot / 2) + 4}
          fill="#be123c"
          fontWeight={700}
        >
          底版 400
        </text>
        <text
          x={X(W / 2)}
          y={Y(BOX.tBot + BOX.hIn / 2) + 22}
          textAnchor="middle"
        >
          側壁 350
        </text>
      </g>
      <text x={4} y={14} fontSize={12} fill="#64748b">
        一般図(断面、単位 mm)
      </text>
    </svg>
  );
}

function MPage({
  fixed,
  ghost,
  kind,
}: {
  fixed: boolean;
  ghost: boolean;
  kind: "M" | "V";
}) {
  const r = boxFrame(fixed ? {} : RECEIVED);
  const good = boxFrame();
  const mp = mPoints(r.members);
  const [bot, , top] = r.members;
  const aV = (v: number) => Math.abs(v);
  const k = 50;
  const ox = 70;
  const oy = 200;
  const X = (x: number) => ox + x * k;
  const Y = (y: number) => oy - y * k;
  const s = kind === "M" ? 0.0075 : 0.0045;
  const col = fixed ? C.teal : C.red;
  const lab = (
    x: number,
    y: number,
    v: number,
    anchor: "start" | "end" | "middle",
    sign = true,
  ) => (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontSize={14}
      fontWeight={700}
      fill={col}
      fontFamily="ui-monospace, monospace"
      style={halo}
    >
      {sign && v > 0 ? "+" : ""}
      {f1(v)}
    </text>
  );
  return (
    <svg
      viewBox="0 0 310 250"
      className="mx-auto w-full max-w-[440px]"
      role="img"
      aria-label={kind === "M" ? "曲げモーメント図" : "せん断力図"}
    >
      <FrameLine ox={ox} oy={oy} k={k} />
      {!fixed && ghost && (
        <g opacity={0.5}>
          <MDiagram
            members={good.members}
            ox={ox}
            oy={oy}
            k={k}
            s={s}
            color="#94a3b8"
            kind={kind}
          />
        </g>
      )}
      <MDiagram
        members={r.members}
        ox={ox}
        oy={oy}
        k={k}
        s={s}
        color={col}
        kind={kind}
      />
      {kind === "M" ? (
        <>
          {lab(X(0) - 8, Y(HGT) - 8, mp.tl, "end")}
          {lab(X(SPAN) + 8, Y(HGT) - 8, mp.tr, "start")}
          {lab(X(0) - 8, Y(0) + 18, mp.bl, "end")}
          {lab(X(SPAN) + 8, Y(0) + 18, mp.br, "start")}
          {lab(
            X(mp.topX),
            Y(HGT) + mp.topMax * s * k + 14,
            mp.topMax,
            "middle",
          )}
          {lab(X(mp.botX), Y(0) - mp.botMax * s * k - 6, mp.botMax, "middle")}
        </>
      ) : (
        <>
          {lab(X(0) - 8, Y(HGT) - 8, aV(top.at(top.len).V), "end", false)}
          {lab(X(SPAN) + 8, Y(HGT) - 8, aV(top.at(0).V), "start", false)}
          {lab(X(0) - 8, Y(0) + 18, aV(bot.at(0).V), "end", false)}
          {lab(X(SPAN) + 8, Y(0) + 18, aV(bot.at(bot.len).V), "start", false)}
        </>
      )}
      <text x={4} y={14} fontSize={12} fill="#64748b">
        {kind === "M" ? "内側引張を正(kN·m)" : "版の両端の値は大きさ(kN)"}
        {!fixed && ghost ? "。灰色 = 直した計算" : ""}
      </text>
    </svg>
  );
}

export function TraceFig() {
  const [st, setSt0] = useState(memo.trace);
  const setSt = (v: number) => setSt0((memo.trace = v));
  const [open, setOpen] = useState<boolean[]>(STEPS.map(() => false));
  const [fixed, setFixed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [kind, setKind] = useState<"M" | "V">("M");
  useLinkFocus(ref, traceFocus(st, open[st], fixed, kind));
  const recv = boxFrame(RECEIVED);
  const good = boxFrame();
  const ldR = recv.ld;
  const ldG = boxLoads({ dry: true }); // 計算書の考え方(地下水なし)のまま、誤りだけ直した値
  const ldW = good.ld; // 地下水も入れて直した値
  // 札の組の名前: -dry で終わると、土の柱を地下水なしで描く
  const own = `trace-${st}-${open[st]}-${fixed}-${fixed ? "wet" : "dry"}`;
  const lo = `trace-${st}`; // 場所の札の持ち主
  const soW = soilOnTop(false);
  const s1 = ldW.sTop;
  const s2 = ldW.sBot;
  const NXY: [number, number][] = [
    [0, 0],
    [SPAN, 0],
    [SPAN, HGT],
    [0, HGT],
  ];
  const posTok = (v: string, at: [number, number]) => (
    <LocTok
      v={v}
      id={`p-${v}`}
      owner={lo}
      plain
      loc={{ points: [{ at, text: v }] }}
    />
  );
  const nodeTok = (n: number) => (
    <LocTok
      v={`節点 ${n + 1}`}
      id={`n${n}`}
      owner={lo}
      plain
      loc={{ points: [{ at: NXY[n], text: `節点 ${n + 1}` }] }}
    />
  );
  const T2 = (v: string, p: ParamId) => <ParamTok v={v} p={p} owner={own} />;
  const R = fixed ? good.R : recv.R;
  const Hs = ((ldG.pTop + ldG.pBot) / 2) * HGT;
  const mr = mPoints(recv.members);
  // 受け取った計算書の頂版の両端のせん断(頂版は右の隅から左へ測る)
  const vR = (() => {
    const t = recv.members[2];
    const tr = Math.abs(t.at(0).V);
    const tl = Math.abs(t.at(t.len).V);
    const dM = Math.abs(t.at(t.len).M - t.at(0).M);
    return { tl, tr, half: (tl + tr) / 2, dM, dm: dM / SPAN };
  })();
  const mg = mPoints(good.members);
  const dLive: Derivation = {
    title: `頂版の荷重(手で数えた値、地下水なしのまま)= ${f2(ldG.top)} kN/m²`,
    lines: [
      String.raw`${BOX.gSoil} \times ${BOX.cover.toFixed(1)} + ${BOX.live} + ${BOX.gConc} \times ${BOX.tTop} = 36.00 + 10.00 + 8.58 = ${f2(ldG.top)}`,
    ],
    note:
      "計算書の表は 44.58(活荷重 10.00 が無い)。側壁の土圧の欄では活荷重を入れているので、入れ忘れと分かる。地下水を入れて直すと " +
      f2(ldW.top) +
      "(図B2.3-1 ②)。",
  };
  const vSum = recv.R.V0 + recv.R.V1;
  const vHalf = vSum / 2;
  const vRot = recv.R.V1 - vHalf;
  const arm = (vRot * SPAN) / -recv.R.H0;
  const dV: Derivation = {
    title: `鉛直の反力の合計 = ${f1(recv.R.V0 + recv.R.V1)} kN`,
    lines: [
      String.raw`${f2(recv.R.V0)} + ${f2(recv.R.V1)} = ${f2(recv.R.V0 + recv.R.V1)}\ \mathrm{kN}`,
      String.raw`\text{活荷重}\ ${BOX.live} \times ${SPAN} = ${f2(BOX.live * SPAN)}\ \mathrm{kN}\ \ \text{と一致}`,
    ],
    note: "地盤の反力は活荷重を含めて数えたのに、頂版の荷重に活荷重が無いので、差が仮の支点に出た。",
  };
  const dH: Derivation = {
    title: `水平の反力 = ${f1(recv.R.H0)} kN`,
    lines: [
      String.raw`\text{片側の土圧の合力} = \frac{${f2(ldG.pTop)} + ${f2(ldG.pBot)}}{2} \times ${HGT} = ${f2(Hs)}`,
      String.raw`2 \times ${f2(Hs)} = ${f2(2 * Hs)}\ \mathrm{kN}\ \ (\text{反力の大きさと一致})`,
    ],
    note: "片側の土圧が 0 なら差は 1 倍、向きが逆なら 2 倍になる。2 倍なので、片側の土圧の向きが逆に入っている。",
  };
  // 4.1 の表で、符号が直した値と逆の数字(答え合わせの後に太字)
  const sgn = (v: number) =>
    open[4] && !fixed ? <b className="text-rose-700">{f1(v)}</b> : f1(v);
  const look = (items: ReactNode[]) => (
    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13.5px] leading-relaxed">
      {items.map((x, i) => (
        <li key={i}>{x}</li>
      ))}
    </ul>
  );
  const steps: {
    page: ReactNode;
    look: ReactNode;
    compare: ReactNode;
    find: ReactNode;
  }[] = [
    {
      page: (
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr]">
          <DocPage chap="3.2" title="節点と部材" page="3-2">
            <DocTable
              head={["節点", "X (m)", "Y (m)"]}
              rows={[0, 1, 2, 3].map((n) => [
                nodeTok(n),
                f3(NXY[n][0]),
                f3(NXY[n][1]),
              ])}
              mark={[0, 1, 2, 3]}
            />
            <DocTable
              head={["部材", "名称", "節点", "厚さ t (m)"]}
              rows={(
                [
                  ["底版", "bottom", fixed ? "0.400" : "0.350"],
                  ["右側壁", "right", "0.350"],
                  ["頂版", "top", "0.350"],
                  ["左側壁", "left", "0.350"],
                ] as [string, Part, string][]
              ).map(([n, part, t], i) => [
                String(i + 1),
                <LocTok
                  key="m"
                  v={n}
                  id={`m${i}`}
                  owner={lo}
                  plain
                  loc={{ hi: [part], hiTone: "amber" }}
                />,
                ["1-2", "2-3", "3-4", "4-1"][i],
                t,
              ])}
              mark={[0, 1, 2, 3]}
              bad={open[0] && !fixed ? [0] : []}
            />
          </DocPage>
          <div className="rounded-md border border-slate-300 bg-white p-2">
            <MiniDrawing />
          </div>
        </div>
      ),
      look: look(["節点の座標(骨組の寸法)", "部材ごとの厚さ"]),
      compare: look([
        <>
          一般図の寸法。幅 = 内空 3.000 + 側壁 0.350 = 3.350、高さ = 内空 2.500
          + 頂版 0.350/2 + 底版 0.400/2 = 2.875
        </>,
      ]),
      find: (
        <>
          <Mark n="!" tone="red" /> 受け取った計算書では、座標は合っているが
          <b>底版の厚さが 0.350</b>(一般図は 400 mm)。高さ 2.875 は 400 mm
          で出しているので、部材の表だけの入力の誤り。底版の曲げの剛さが
          (350/400)³ ≒ 0.67 倍になり、隅の曲げの分担が変わる。
        </>
      ),
    },
    {
      page: (
        <DocPage chap="3.3" title="荷重" page="3-3">
          {fixed ? (
            <DocTable
              head={["部位", "内訳", "値"]}
              rows={[
                [
                  "頂版",
                  <>
                    土(水位より上) {T2("18", "gt")}×{T2(f2(soW.h1), "gwl")}
                  </>,
                  f2(BOX.gSoil * soW.h1),
                ],
                [
                  "",
                  <>
                    土(水位より下、浮力を引く) {T2("9.2", "gE")}×{f2(soW.h2)}
                  </>,
                  f2((BOX.gSat - BOX.gW) * soW.h2),
                ],
                [
                  "",
                  <>
                    水圧 {T2("9.8", "gw")}×{f2(soW.h2)}
                  </>,
                  f2(BOX.gW * soW.h2),
                ],
                ["", <>活荷重 {T2("10", "q")}</>, f2(BOX.live)],
                [
                  "",
                  <>
                    自重 {T2("24.5", "gc")}×{T2("0.35", "tTop")}
                  </>,
                  f2(ldW.selfTop),
                ],
                ["", "計 (kN/m²)", f2(ldW.top)],
                [
                  "側壁",
                  <>
                    土圧 上端 {T2("0.5", "K0")}×({T2("10", "q")}+
                    {T2("18", "gt")}×{f2(s1.h1)}+{T2("9.2", "gE")}×
                    {T2(f3(s1.h2), "h2Top")})
                  </>,
                  f3(s1.pe),
                ],
                [
                  "",
                  <>
                    水圧 上端 {T2("9.8", "gw")}×{T2(f3(s1.h2), "h2Top")}
                  </>,
                  f3(s1.u),
                ],
                [
                  "",
                  <>
                    土圧 下端 {T2("0.5", "K0")}×({T2("10", "q")}+
                    {T2("18", "gt")}×{f2(s2.h1)}+{T2("9.2", "gE")}×
                    {T2(f3(s2.h2), "h2Bot")})
                  </>,
                  f3(s2.pe),
                ],
                [
                  "",
                  <>
                    水圧 下端 {T2("9.8", "gw")}×{T2(f3(s2.h2), "h2Bot")}
                  </>,
                  f3(s2.u),
                ],
                [
                  "",
                  "横の圧力 計 上端 / 下端 (kN/m²)",
                  `${f2(s1.p)} / ${f2(s2.p)}`,
                ],
                [
                  "",
                  <>
                    自重 {T2("24.5", "gc")}×{T2("0.35", "tWall")} (kN/m)
                  </>,
                  f2(ldW.selfWall),
                ],
                [
                  "底版",
                  <>
                    自重 {T2("24.5", "gc")}×{T2("0.40", "tBot")}
                  </>,
                  f2(ldW.selfBot),
                ],
                [
                  "",
                  <>
                    地盤反力 (kN/m²)。うち水圧 {T2("9.8", "gw")}×
                    {f2(5.25 - BOX.gwl)} = {f2(ldW.uBot)}
                  </>,
                  f2(ldW.react),
                ],
              ]}
              mark={[0, 1, 2, 5, 6, 7, 8, 9]}
            />
          ) : (
            <DocTable
              head={["部位", "内訳", "値"]}
              rows={[
                [
                  "頂版",
                  <>
                    土 {T2("18", "gt")}×{T2("2.00", "cover")}
                  </>,
                  "36.00",
                ],
                [
                  "",
                  <>
                    自重 {T2("24.5", "gc")}×{T2("0.35", "tTop")}
                  </>,
                  "8.58",
                ],
                ["", "計 (kN/m²)", f2(ldR.top)],
                [
                  "側壁",
                  <>
                    土圧 上端 {T2("0.5", "K0")}×({T2("10", "q")}+
                    {T2("18", "gt")}×{T2("2.175", "zTop")})
                  </>,
                  f2(ldR.pTop),
                ],
                [
                  "",
                  <>
                    土圧 下端 {T2("0.5", "K0")}×({T2("10", "q")}+
                    {T2("18", "gt")}×{T2("5.050", "zBot")})
                  </>,
                  f2(ldR.pBot),
                ],
                [
                  "",
                  <>
                    自重 {T2("24.5", "gc")}×{T2("0.35", "tWall")} (kN/m)
                  </>,
                  f2(ldR.selfWall),
                ],
                ["底版", <>自重 {T2("24.5", "gc")}×0.35</>, f2(ldR.selfBot)],
                ["", "地盤反力 (kN/m²)", f2(ldR.react)],
              ]}
              mark={[0, 1, 2, 3, 4, 5, 6, 7]}
              bad={open[1] ? [0, 2, 3, 4, 6, 7] : []}
            />
          )}
          <p className="mt-1.5 text-[11.5px] text-slate-500">
            紫の下線の数字は、押すと意味と出どころが出る(教材の印)。
          </p>
          <ParamCardFor owner={own} />
        </DocPage>
      ),
      look: look([
        "頂版の荷重の内訳と合計",
        "側壁の土圧の式(どの数が何から来ているか)",
        "底版の自重と地盤反力",
      ]),
      compare: look([
        "自分で数えた荷重(土・活荷重・自重)",
        "同じ表のほかの欄(土圧の式に何が入っているか)",
        "設計条件書・柱状図(地下水位 GL−1.5 m)",
      ]),
      find: (
        <>
          受け取った計算書では:
          <br />
          <Mark n="!" tone="red" /> 頂版の計が {f2(ldR.top)} で、
          <b>活荷重 10 kN/m² が無い</b>(手で数えると{" "}
          <ValB how={dLive}>{f2(ldG.top)}</ValB>)。側壁の土圧の式には 10
          が入っているので、入れ忘れと分かる。
          <br />
          <Mark n="!" tone="red" /> 底版の自重を <b>0.35 m</b> で数えている(手順
          1 と同じ誤り)。
          <br />
          <Mark n="!" tone="red" /> 頂版の土にも側壁の土圧にも
          <b>地下水が無い</b>。柱状図の水位は GL−1.5 m
          で、箱は水の中にある。頂版の土は、水位より下の {f2(soW.h2)} m
          を浮力を引いた 9.2 で数え、水圧 9.8 を足す(18 × {f2(soW.h1)} + 9.2 ×{" "}
          {f2(soW.h2)} + 9.8 × {f2(soW.h2)} = {f2(soW.w)}。計算書は 18 × 2.00 =
          36.00)。縦は土と水の合計なので差は小さいが、横は水圧に K0
          を掛けないので差が大きい(直すと上端 {f2(ldW.pTop)}・下端{" "}
          {f2(ldW.pBot)} kN/m²、図B2.3-1
          ⑤)。左右とも同じだけ抜けているので釣り合いでは見えず、設計条件との照合で見つける(
          <a href="#B1-3" className="font-bold text-comp underline">
            B1-3
          </a>
          )。
          <br />
          <Mark n="!" tone="red" /> 地盤反力 {f2(ldR.react)}{" "}
          も、底版の自重と地下水の誤りを引き継いでいる(直すと {f2(ldW.react)})。
        </>
      ),
    },
    {
      page: (
        <DocPage chap="3.5" title="支点の反力(仮の支点)" page="3-5">
          <p className="mt-1 text-[11.5px] text-slate-500">
            地盤反力は荷重として入れ、節点 1(ピン)・節点 2(ローラー)
            に仮の支点を置いた。○ = 節点、□ = 部材の番号。
          </p>
          <div className="mx-auto max-w-[540px]">
            <ModelDiagram calc={fixed ? "fixed" : "recv"} react />
          </div>
          <DocTable
            head={["支点", "水平 H (kN)", "鉛直 V (kN)"]}
            rows={[
              [nodeTok(0), `H1 = ${f2(R.H0 + 0)}`, `V1 = ${f2(R.V0 + 0)}`],
              [nodeTok(1), "—", `V2 = ${f2(R.V1 + 0)}`],
              ["合計", f2(R.H0 + 0), f2(R.V0 + R.V1 + 0)],
            ]}
            mark={[0, 1, 2]}
            bad={open[2] && !fixed ? [0, 1, 2] : []}
          />
          <div className="mt-2 rounded-md border border-sky-300 bg-sky-50 px-2.5 py-2 text-[13px] leading-relaxed text-slate-800">
            <p className="font-bold text-sky-900">
              なぜ 3 つとも 0 になるはずか(合計だけでなく、1 つずつ)
            </p>
            <p className="mt-0.5">
              上からの荷重も、地盤反力も、左右の土圧・水圧も、全部「荷重」として入れてある。仮の支点は、骨組が動き出さないよう止めているだけで、荷重を受け持たない。反力
              3 つ(H1・V1・V2)は、釣り合いの 3 本の式で 1
              つずつ決まる(いま表示中の計算書の値):
            </p>
            <ul className="mt-1 space-y-0.5 pl-1 font-mono text-[12.5px] tabular-nums">
              <li>
                水平: H1 + ΣPx = 0 → ΣPx = {f2(-R.H0 + 0)} なので H1 ={" "}
                {f2(R.H0 + 0)}
              </li>
              <li>
                回転(節点 1 の回り): V2 × L + ΣM1 = 0 → ΣM1 ={" "}
                {f2(-R.V1 * SPAN + 0)} kN·m なので V2 = {f2(R.V1 + 0)}
              </li>
              <li>
                鉛直: V1 + V2 + ΣPy = 0 → ΣPy = {f2(-(R.V0 + R.V1) + 0)} なので
                V1 = {f2(R.V0 + 0)}
              </li>
            </ul>
            <p className="mt-1">
              ΣPx・ΣPy・ΣM1 = 入れた荷重の水平の合計・鉛直の合計・節点 1
              の回りの回す力の合計。3 つとも釣り合っていれば、反力も 1 つずつ
              0。合計だけ 0 で V1 = +50・V2 = −50
              のようになるのは、箱を回す荷重が残っているとき。
            </p>
            <p className="mt-1 text-slate-600">
              地盤をばねで支える計算(
              <a href="#B3-3" className="font-bold text-comp underline">
                B3-3
              </a>
              )や、梁を支点で支える計算(図B2.3-7)では、支点が荷重を受け持つので、反力の合計が荷重の合計になる。どちらの考え方かは
              3.1 のモデル図で分かる(図B2.3-3)。
            </p>
          </div>
        </DocPage>
      ),
      look: look(["仮の支点の反力 H1・V1・V2 を 1 つずつと、合計"]),
      compare: look([
        "3 つとも 0(理由は表の下の青い枠)",
        "図B2.3-1 の荷重・土圧の合力",
      ]),
      find: (
        <>
          <Mark n="!" tone="red" /> 受け取った計算書では 3 つとも 0 にならない。
          <br />
          水平の H1 = <ValB how={dH}>{f2(recv.R.H0)} kN</ValB>
          は、片側の土圧の合力 {f2(Hs)} kN のちょうど 2 倍。
          <b>右の側壁の土圧の向きが逆</b>で、左右が同じ向きに押している。
          <br />
          鉛直の合計 <ValB how={dV}>{f2(vSum)} kN</ValB> は、活荷重 10 × {SPAN}{" "}
          = {f2(BOX.live * SPAN)} kN の抜け(手順 2)。
          <br />
          V1・V2 は 2 つの分の和: V1 = {f2(vHalf)} − {f2(vRot)} ={" "}
          {f2(recv.R.V0)}、V2 = {f2(vHalf)} + {f2(vRot)} = {f2(recv.R.V1)}。
          {f2(vHalf)} は活荷重の抜けの半分ずつ。±{f2(vRot)} は、同じ向きの土圧{" "}
          {f2(-recv.R.H0)} kN(合力の高さは底版から約 {f2(arm)} m)が箱を回す力{" "}
          {f2(vRot * SPAN)} kN·m を、{SPAN} m
          離れた左右の支点が逆向きに受けた分(
          {f2(vRot * SPAN)} ÷ {SPAN} = {f2(vRot)})。
          <br />
          「直した計算書」に切り替えると、3 つとも 0 になる。
        </>
      ),
    },
    {
      page: (
        <DocPage chap="3.6" title="断面力図" page="3-6">
          <div className="mb-1 flex gap-1.5">
            {(
              [
                ["M", "曲げモーメント図"],
                ["V", "せん断力図"],
              ] as const
            ).map(([k, t]) => (
              <button
                key={k}
                type="button"
                aria-pressed={kind === k}
                onClick={() => setKind(k)}
                className={`min-h-[28px] rounded-full border px-2.5 text-[12px] font-bold ${kind === k ? "border-slate-800 bg-slate-800 text-white" : "border-studio-600 bg-white text-ink-dim"}`}
              >
                {t}
              </button>
            ))}
          </div>
          <MPage fixed={fixed} ghost={open[3]} kind={kind} />
        </DocPage>
      ),
      look: look([
        "曲げモーメント図の形(左右対称か、隅と中央の符号)",
        "せん断力図の版の両端の値(左右で同じ大きさか)",
      ]),
      compare: look([
        "図B2.3-1 ⑥ の形(左右対称、隅は負・中央は正)",
        "図B2.3-1 ⑦ の形(両端で同じ大きさ = 版の荷重の半分、中央で 0)",
      ]),
      find: (
        <>
          <Mark n="!" tone="red" />{" "}
          受け取った計算書では、左右対称の構造と荷重なのに
          <b>図が左右で違う</b>。右下の隅 +{f1(mr.br)}・左上の隅 +{f1(mr.tl)}{" "}
          は内側が引張で、隅が負になる形と合わない。版の正の最大の位置も、中央(左の隅から{" "}
          {f3(SPAN / 2)} m)からずれている(頂版 {f3(mr.topX)} m・底版{" "}
          {f3(mr.botX)} m)。数値を読む前に、形で分かる。
          <br />
          <Mark n="!" tone="red" /> せん断力図も<b>左右で違う</b>。頂版の端は左{" "}
          {f2(vR.tl)}・右 {f2(vR.tr)} kN。和 {f1(vR.tl + vR.tr)} = w × L(
          {f2(ldR.top)} × {SPAN})は合っているが、半分ずつ({f2(vR.half)}
          )になっていない。右は {f2(vR.half)} + {f2(vR.dm)}、左は {f2(vR.half)}{" "}
          − {f2(vR.dm)}
          で、{f2(vR.dm)} = 左右の隅の曲げの差 {f2(vR.dM)} ÷ {SPAN}
          。隅の曲げが左右で違う分だけ、端のせん断も違う。
          <br />
          「直した計算書」に切り替えると、曲げは左右対称、せん断は頂版の両端とも{" "}
          {f1(Math.abs(good.members[2].at(0).V))} kN(= {f2(ldW.top)} × {SPAN} ÷
          2)になる。
        </>
      ),
    },
    {
      page: (
        <DocPage chap="4.1" title="照査に用いる断面力(曲げ、kN·m)" page="4-1">
          <DocTable
            head={["位置", "計算書", "直した値"]}
            rows={[
              [
                posTok("頂版 正の最大", [(fixed ? mg : mr).topX, HGT]),
                f1(mr.topMax),
                f1(mg.topMax),
              ],
              [posTok("頂版 左の隅", [0, HGT]), sgn(mr.tl), f1(mg.tl)],
              [posTok("頂版 右の隅", [SPAN, HGT]), f1(mr.tr), f1(mg.tr)],
              [
                posTok("底版 正の最大", [(fixed ? mg : mr).botX, 0]),
                f1(mr.botMax),
                f1(mg.botMax),
              ],
              [posTok("底版 左の隅", [0, 0]), f1(mr.bl), f1(mg.bl)],
              [posTok("底版 右の隅", [SPAN, 0]), sgn(mr.br), f1(mg.br)],
            ]}
            mark={[0, 1, 2, 3, 4, 5]}
            bad={open[4] && !fixed ? [0, 1, 2, 3, 4, 5] : []}
          />
          <p className="mt-1 text-[11.5px] text-slate-500">
            正の最大の位置は、受け取った計算書 頂版 {f3(mr.topX)}・底版{" "}
            {f3(mr.botX)} m、直した計算書 {f3(mg.topX)}・{f3(mg.botX)}{" "}
            m(左の隅から)。
          </p>
        </DocPage>
      ),
      look: look([
        "照査(4 章)に使った値が、3 章のどの出力から来たか",
        "値の大きさと符号",
      ]),
      compare: look(["直した値の列"]),
      find: (
        <>
          <Mark n="!" tone="red" /> 受け取った計算書では、6
          つとも直した値と違う。大きく出ている所(頂版の正の最大 {f1(mr.topMax)}
          ・右の隅 {f1(mr.tr)}、底版の正の最大 {f1(mr.botMax)}
          ・左の隅 {f1(mr.bl)})と、
          <b>
            符号が逆の所(頂版の左の隅 {f1(mr.tl)}、底版の右の隅 {f1(mr.br)}
            。表の太字)
          </b>
          が混ざる。符号が逆の隅は、外側の鉄筋の引張を照査していないことになり、危険側。「大きめだから安全」とは言えないので、直した計算で照査をやり直させる(
          <a href="#B2-4" className="font-bold text-comp underline">
            B2-4
          </a>
          )。
        </>
      ),
    },
  ];
  const cur = steps[st];
  return (
    <Fig
      n="B2.3-2"
      title="計算書を追う: 入力 → 荷重 → 釣り合い → 形 → 照査の順に見て、仕込んだ 4 つの誤りを見つける"
      caption="図B2.3-1 の案件の、架空の計算書の抜き出し。誤りは 4 つ(底版の厚さ・頂版の活荷重・地下水・右の側壁の土圧の向き)。"
    >
      <div ref={ref}>
        <p className="text-[13px] text-ink-dim">
          手順を押してページを開く。「見る所」と「比べる物」で探してから、答え合わせを押す。
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {STEPS.map((name, i) => (
            <button
              key={name}
              type="button"
              onClick={() => setSt(i)}
              aria-pressed={st === i}
              className={`min-h-[34px] rounded-lg border px-2.5 text-[13px] font-bold ${st === i ? "border-comp bg-comp text-white" : "border-studio-600 text-ink-dim"}`}
            >
              {i + 1}. {name}
              {open[i] && <span className="ml-1">✓</span>}
            </button>
          ))}
        </div>
        {
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[13px]">
            <span className="text-[12.5px] font-bold text-ink-dim">
              ページの表示:
            </span>
            {[false, true].map((v) => (
              <button
                key={String(v)}
                type="button"
                onClick={() => setFixed(v)}
                aria-pressed={fixed === v}
                className={`min-h-[32px] rounded-full border px-2.5 font-bold ${fixed === v ? (v ? "border-emerald-600 bg-emerald-600 text-white" : "border-rose-600 bg-rose-600 text-white") : "border-studio-600 text-ink-dim"}`}
              >
                {v ? "直した計算書" : "受け取った計算書"}
              </button>
            ))}
          </div>
        }
        <div className="mt-2 rounded-lg bg-slate-100 p-2">{cur.page}</div>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2">
            <p className="text-[12px] font-bold text-amber-800">見る所</p>
            {cur.look}
          </div>
          <div className="rounded-lg border border-sky-300 bg-sky-50 px-3 py-2">
            <p className="text-[12px] font-bold text-sky-800">比べる物</p>
            {cur.compare}
          </div>
        </div>
        {open[st] ? (
          <div
            className="mt-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-[14px] leading-relaxed"
            aria-live="polite"
          >
            <p className="text-[12px] font-bold text-rose-800">見つけたこと</p>
            {cur.find}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setOpen(open.map((v, i) => (i === st ? true : v)))}
            className="mt-2 min-h-[36px] w-full rounded-lg border border-rose-400 bg-white px-3 text-[13.5px] font-bold text-rose-700"
          >
            答え合わせ
          </button>
        )}
        <div className="mt-2 flex gap-2">
          {st > 0 && (
            <button
              type="button"
              onClick={() => setSt(st - 1)}
              className="min-h-[34px] rounded-lg border border-studio-600 px-3 text-[13px] font-bold"
            >
              前の手順
            </button>
          )}
          {st < STEPS.length - 1 && (
            <button
              type="button"
              onClick={() => setSt(st + 1)}
              className="ml-auto min-h-[34px] rounded-lg border border-comp bg-comp px-3 text-[13px] font-bold text-white"
            >
              次の手順
            </button>
          )}
        </div>
        <p className="mt-2 text-[12.5px] text-ink-dim">
          <span className="text-amber-300">■</span> 黄色の行 = 見る所、赤い枠 =
          誤り(答え合わせの後に出る)。
        </p>
      </div>
    </Fig>
  );
}
