// B シリーズの地図: 通しの案件(ボックスカルバート)の成果品の、どこを各単元で見るか
import { SEE_B22 } from "../units/caseB22.tsx";
import { SEE_B24 } from "../units/caseB24.tsx";
import { S_DRAW, SEE_B25 } from "../units/caseB25.tsx";
import { SEE_B31 } from "../units/caseB31.tsx";
import { SEE_B32 } from "../units/caseB32.tsx";
import { SEE_B33 } from "../units/caseB33.tsx";
import { SEE_B34 } from "../units/caseB34.tsx";
import { SEE_B35 } from "../units/caseB35.tsx";
import { SEE_B36 } from "../units/caseB36.tsx";
import { SEE_B37 } from "../units/caseB37.tsx";
import { SEE_B38 } from "../units/caseB38.tsx";
import { SEE_B39 } from "../units/caseB39.tsx";
import { useEffect, useState } from "react";
import { BOX, SEC, SITE, SPAN, boxLoads } from "../units/boxcase.ts";
import {
  StructureProvider,
  Workspace,
  useStructure,
} from "../units/structure.tsx";
import type { Focus } from "../units/structTypes.ts";
import { H2, byId, partText, unitHref } from "./parts.tsx";

const WL8 = ((boxLoads().top * SPAN ** 2) / 8).toFixed(1);

type Doc =
  | "spec"
  | "std"
  | "survey"
  | "c1"
  | "c2"
  | "c3"
  | "c4"
  | "c5"
  | "gen"
  | "rebar"
  | "qty"
  | "fem"
  | "cons";
const DOCS: Record<Doc, [name: string, sub: string]> = {
  spec: ["仕様書・要求性能", "目的・内空・供用期間・耐震性能"],
  std: ["適用基準", "示方書・指針とその版"],
  survey: ["調査資料", "ボーリング・地下水位"],
  c1: ["1 設計条件", "寸法・材料・地盤"],
  c2: ["2 荷重", "土・活荷重・土圧・水"],
  c3: ["3 構造解析", "骨組・断面力"],
  c4: ["4 断面計算", "曲げ・せん断の照査"],
  c5: ["5 構造細目", "かぶり・定着・継手"],
  gen: ["一般図", "寸法・位置"],
  rebar: ["配筋図", "鉄筋の径・間隔"],
  qty: ["数量計算書", "コンクリート・鉄筋"],
  fem: ["解析報告書", "開口の FEM・耐震"],
  cons: ["施工計画・維持管理", "仮設・点検"],
};

type Row = {
  id: string;
  point: string;
  open: Doc[];
  cmp: Doc[];
  see: string;
  ready?: boolean;
  f: Omit<Focus, "key" | "caption">;
};
const ROWS: Row[] = [
  {
    id: "B1-1",
    point:
      "何のための構造か。要求性能が仕様書に書かれ、成果品がそれを全部満たす範囲になっているか。",
    open: ["spec"],
    cmp: ["c1", "fem"],
    see: "仕様書は L2 地震の照査を求めるのに、計算書 1.2 の L2 の行は指標・制限値が空欄で「別途」。成果品の一覧にも L2 の章が無い(L1 だけ)。",
    ready: true,
    f: {
      extra: { quake: "survey" },
      view: "oblique",
      layers: {
        soil: "ghost",
        surcharge: true,
        water: false,
        rebar: false,
        concrete: "solid",
      },
      tags: [
        {
          at: [SEC.cx, SEC.gl + 2.6, -6],
          text: "要求: 100 年・L1 と L2 の地震",
          tone: "amber",
        },
      ],
    },
  },
  {
    id: "B1-2",
    point: "計算書が使った基準と版が、仕様書の指定と合っているか。",
    open: ["c1"],
    cmp: ["spec", "std"],
    see: "計算書 1.1 の指針は 2016 年版(指定は 2024 年版)。旧版の「土被り 2 m 以上は頂版の活荷重を省いてよい」を使い、土被りちょうど 2.0 m の頂版の活荷重を 0 にしていた。",
    ready: true,
    f: {
      view: "oblique",
      layers: {
        surcharge: true,
        soil: "ghost",
        water: false,
        rebar: false,
        concrete: "solid",
      },
      loads: { topLoad: "recvMissing" },
      tags: [
        {
          at: [SEC.cx, SEC.gl + 2.6, -2],
          text: "活荷重の扱いは、どの版?",
          tone: "amber",
        },
      ],
    },
  },
  {
    id: "B1-3",
    point: "調査の結果(地盤・地下水)が、設計条件に正しく入っているか。",
    open: ["survey"],
    cmp: ["c1", "c2"],
    see: "柱状図の孔内水位は GL−1.5 m なのに、設計条件は「地下水なし」で、側壁の水圧が 0。2.5 の浮き上がりだけは GL−1.5 m を使い、計算書の中で前提が食い違う。",
    ready: true,
    f: {
      extra: { boring: "survey" },
      view: "front",
      layers: { water: true, soil: "ghost", rebar: false, concrete: "solid" },
      tags: [
        {
          at: [SEC.cx, SEC.gl - SITE.gwlDepth + 0.7, 0.1],
          text: "柱状図は GL−1.5 m ↔ 設計条件は「地下水なし」",
          tone: "red",
        },
      ],
    },
  },
  {
    id: "B1-4",
    point: "造れるか・点検できるか。仮設と本体の取り合い、点検の通路。",
    open: ["cons"],
    cmp: ["gen", "rebar"],
    see: "土留めの壁と側壁の外面の離れが 0.30 m で、外側の型枠を外せず、防水もできない。切梁の座屈の長さは、無い中間杭を前提にしていた。",
    ready: true,
    f: {
      extra: { open: true, shoring: { gap: 0.3, tone: "red" } },
      view: "oblique",
      layers: { soil: "off", water: false, rebar: false, concrete: "solid" },
      hi: ["right"],
      hiTone: "amber",
      tags: [
        {
          at: [SEC.xR + 1.4, 1.6, 0.1],
          text: "土留めとの間で型枠を外せるか",
          tone: "amber",
        },
      ],
    },
  },
  {
    id: "B2-1",
    point: "設計条件・荷重・材料の値と、その出典。",
    open: ["c1", "c2"],
    cmp: ["spec", "std", "survey", "gen"],
    see: "設計条件の値を出典と照合すると、地下水位「なし」・飽和の重さ無し・活荷重の出典が旧い版。照合した値で積み直すと、頂版の上 44.58 → 55.08、側壁の下端 50.45 → 69.62 kN/m²。荷重のケースが 1 つだけ。",
    ready: true,
    f: {
      view: "front",
      layers: {
        surcharge: true,
        soil: "solid",
        water: true,
        rebar: false,
        concrete: "solid",
      },
      hi: ["soilTop"],
      loads: { soilTop: true },
      tags: [
        {
          at: [SEC.xL - 2.2, SEC.gl - 1.85, 0.1],
          text: "土 18×1.5 + 19×0.5 + 活荷重 10",
          tone: "amber",
        },
      ],
    },
  },
  {
    id: "B2-2",
    point: "電算の答えの桁と大きさを、手の計算で確かめる。",
    open: ["c3"],
    cmp: ["c2"],
    see: SEE_B22,
    ready: true,
    f: {
      view: "oblique",
      layers: { rebar: false, concrete: "solid", soil: "ghost" },
      loads: { moment: "good" },
      tags: [
        {
          at: [SEC.cx, SEC.yT + 1.5, 0.1],
          text: `隅 + 中央 = wL²/8 = ${WL8}`,
          tone: "teal",
        },
      ],
    },
  },
  {
    id: "B2-3",
    point:
      "入力 → 荷重 → 釣り合い → 形 → 照査、の 1 本の筋で、電算の出力を追う。",
    open: ["c3"],
    cmp: ["gen", "c2", "survey", "c4"],
    see: "底版の厚さは入力の照合で、頂版の活荷重の入れ忘れと右の側壁の土圧の向きは、釣り合いと曲げの図の形で見える。地下水の抜け(B1-3)は、計算書の中だけでは見えない。",
    ready: true,
    f: {
      view: "oblique",
      layers: { rebar: false, concrete: "solid", soil: "ghost" },
      hi: ["bottom"],
      loads: { moment: "both" },
      tags: [
        {
          at: [SEC.cx, SEC.yB - 1.4, 0.1],
          text: "底版 図面 400 ↔ 計算書 350",
          tone: "red",
        },
      ],
    },
  },
  {
    id: "B2-4",
    point: "照査式・判定の基準が正しく、照査すべき断面と項目が漏れていないか。",
    open: ["c4"],
    cmp: ["c3", "std"],
    see: SEE_B24,
    ready: true,
    f: {
      view: "oblique",
      layers: { rebar: false, concrete: "solid", soil: "ghost" },
      hi: ["cornerTL", "cornerBR"],
      loads: { moment: "bad" },
      tags: [
        {
          at: [SEC.cx, SEC.yT + 0.9, 0.1],
          text: "符号が逆の隅 = 照査漏れ",
          tone: "red",
        },
      ],
    },
  },
  {
    id: "B2-5",
    point: "計算書の結果が、図面と数量に正しく移っているか。",
    open: ["rebar", "qty"],
    cmp: ["c4", "c5"],
    see: SEE_B25,
    ready: true,
    f: {
      extra: { bars: [{ face: "botIn", s: S_DRAW, tone: "red" }] },
      view: "oblique",
      layers: {
        rebar: false,
        concrete: "ghost",
        soil: "ghost",
        surcharge: false,
      },
      tags: [
        {
          at: [SEC.cx, SEC.yB - 0.55, 0.1],
          text: `計算書 D19@125 ↔ 配筋図 @${S_DRAW}`,
          tone: "red",
        },
      ],
    },
  },
  {
    id: "B3-1",
    point: "骨組の計算で足りない所だけ、FEM を使う理由と目的があるか。",
    open: ["fem"],
    cmp: ["spec", "c3"],
    see: SEE_B31,
    ready: true,
    f: {
      view: "side",
      layers: { pipe: true, soil: "ghost", concrete: "solid", rebar: false },
      hi: ["pipe"],
      extra: { fem: { tone: "red" } },
      tags: [
        {
          at: [SEC.xR + 2, SITE.pipe.y - 1.1, SITE.pipe.z],
          text: "開口の周りだけ FEM で見る理由",
          tone: "red",
        },
      ],
    },
  },
  {
    id: "B3-2",
    point: "要素・メッシュが、見たい挙動を表せるか。",
    open: ["fem"],
    cmp: ["gen"],
    see: SEE_B32,
    ready: true,
    f: {
      extra: { fem: { mesh: "coarse" } },
      view: "side",
      layers: { pipe: true, soil: "ghost", concrete: "solid", rebar: false },
      hi: ["pipe"],
      tags: [
        {
          at: [SEC.xR + 2, SITE.pipe.y - 1.1, SITE.pipe.z],
          text: "開口の隅のメッシュは収束?",
          tone: "red",
        },
      ],
    },
  },
  {
    id: "B3-3",
    point: "支えと荷重の入れ方が、実物と骨組の計算に合っているか。",
    open: ["fem"],
    cmp: ["c3", "survey"],
    see: SEE_B33,
    ready: true,
    f: {
      extra: { springs: "fixed" },
      view: "oblique",
      layers: { soil: "ghost", concrete: "solid", rebar: false },
      hi: ["bottom"],
      loads: { react: true },
      tags: [
        {
          at: [SEC.cx, SEC.yB - 2.0, 0.1],
          text: "底版の下は固定? 地盤のばね?",
          tone: "red",
        },
      ],
    },
  },
  {
    id: "B3-4",
    point: "応力・変形・反力の図を、どう読み、どの値で照査するか。",
    open: ["fem"],
    cmp: ["c3", "c4"],
    see: SEE_B34,
    ready: true,
    f: {
      extra: { fem: { contour: true } },
      view: "side",
      layers: { pipe: true, soil: "ghost", concrete: "solid", rebar: false },
      hi: ["pipe"],
      tags: [
        {
          at: [SEC.xR + 2, SITE.pipe.y - 1.1, SITE.pipe.z],
          text: "隅のピークの応力で照査していないか",
          tone: "red",
        },
      ],
    },
  },
  {
    id: "B3-5",
    point: "ひび割れ・降伏を考える必要があるか。線形の結果で足りるか。",
    open: ["fem"],
    cmp: ["c4"],
    see: SEE_B35,
    ready: true,
    f: {
      view: "oblique",
      layers: { pipe: false, soil: "ghost", concrete: "solid", rebar: false },
      hi: ["bottom"],
      tags: [
        {
          at: [SEC.cx, SEC.yB - 0.55, 0.1],
          text: "底版の中央は Mcr を超える?",
          tone: "amber",
        },
      ],
    },
  },
  {
    id: "B3-6",
    point: "座屈を考える必要がある部材があるか。",
    open: ["cons"],
    cmp: ["gen"],
    see: SEE_B36,
    ready: true,
    f: {
      extra: { shoring: { gap: 1.0, strutTone: "red", bow: 0.45 } },
      view: "oblique",
      layers: { soil: "ghost", concrete: "solid", rebar: false },
      tags: [
        {
          at: [SEC.cx, SEC.gl + 2.6, -6],
          text: "切梁は設計曲線で足りる?",
          tone: "amber",
        },
      ],
    },
  },
  {
    id: "B3-7",
    point: "地震の時の照査の方法(応答変位法)と、入力の地盤の条件。",
    open: ["fem"],
    cmp: ["survey", "spec"],
    see: SEE_B37,
    ready: true,
    f: {
      extra: { quake: "both", boring: "both" },
      view: "oblique",
      layers: { soil: "ghost", concrete: "solid", rebar: false },
      loads: { earth: "on" },
      tags: [
        {
          at: [SEC.xR + 2.6, -1.4, 0.1],
          text: "箱の上と下の変位の差は?",
          tone: "amber",
        },
      ],
    },
  },
  {
    id: "B3-8",
    point: "地盤・地下水と構造の関わり(浮き上がり・水圧)。",
    open: ["c2", "fem"],
    cmp: ["survey"],
    see: SEE_B38,
    ready: true,
    f: {
      extra: { innerWater: true },
      view: "oblique",
      layers: { water: true, soil: "ghost", concrete: "solid", rebar: false },
      loads: { uplift: true },
      tags: [
        {
          at: [SEC.cx, SEC.yB - 2.0, 0.1],
          text: "浮力 > 重さ? (内空が空の時)",
          tone: "blue",
        },
      ],
    },
  },
  {
    id: "B3-9",
    point:
      "解析の答えを、別の方法・手計算と比べたか。条件を振って結果がどう変わるか。",
    open: ["fem"],
    cmp: ["c3"],
    see: SEE_B39,
    ready: true,
    f: {
      view: "oblique",
      layers: { soil: "ghost", concrete: "solid", rebar: false },
      loads: { moment: "good" },
      tags: [
        {
          at: [SEC.cx, SEC.yT + 1.5, 0.1],
          text: "FEM ↔ 骨組の曲げを比べる",
          tone: "teal",
        },
      ],
    },
  },
];
const GROUPS: [string, string, string][] = [
  ["B-1", "B1 準備", "何を・何で・どの条件で"],
  ["B-2", "B2 計算書・図面", "入力から判定、図面へ"],
  ["B-3", "B3 解析", "FEM・耐震・地盤"],
];

function DocCard({ d, row, wide }: { d: Doc; row: Row; wide?: boolean }) {
  const isOpen = row.open.includes(d);
  const isCmp = row.cmp.includes(d);
  const cls = isOpen
    ? "border-amber-500 bg-amber-100 ring-2 ring-amber-400"
    : isCmp
      ? "border-sky-500 bg-sky-50 ring-2 ring-sky-300"
      : "border-studio-600 bg-white opacity-60";
  return (
    <div
      className={`rounded-md border px-1.5 py-1 transition-all duration-300 ${cls} ${wide ? "col-span-2" : ""}`}
    >
      <p className="text-[12.5px] font-bold leading-tight">
        {isOpen && <span className="mr-0.5 text-amber-700">●</span>}
        {isCmp && <span className="mr-0.5 text-sky-700">◆</span>}
        {DOCS[d][0]}
      </p>
      <p className="mt-0.5 text-[11px] leading-tight text-ink-dim">
        {DOCS[d][1]}
      </p>
    </div>
  );
}

const focusOf = (r: Row): Focus => ({
  key: "map-" + r.id,
  caption: `${r.id} ${byId[r.id].t}`,
  ...r.f,
});

export default function BMap() {
  return (
    <StructureProvider initial={focusOf(ROWS.find((r) => r.id === "B2-3")!)}>
      <MapBody />
    </StructureProvider>
  );
}

function MapBody() {
  const [sel, setSel] = useState("B2-3");
  const row = ROWS.find((r) => r.id === sel)!;
  const u = byId[sel];
  const st = useStructure();
  useEffect(() => {
    st?.setFocus(focusOf(row));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel]);
  const chip = (d: Doc, tone: "amber" | "sky") => (
    <span
      key={d}
      className={`mr-1 mb-1 inline-block rounded px-1.5 py-0.5 text-[12.5px] font-bold ${tone === "amber" ? "bg-amber-100 text-amber-800" : "bg-sky-100 text-sky-800"}`}
    >
      {DOCS[d][0]}
    </span>
  );
  return (
    <Workspace title="現場の模型">
      <p className={`text-sm font-bold ${partText.B}`}>第 2 部 B</p>
      <h1 className="mt-1 text-[24px] font-bold leading-snug">
        B シリーズの地図: 1 つの案件の成果品の、どこを見るか
      </h1>
      <p className="mt-3 text-[15px] leading-[1.8]">
        B シリーズの単元は、同じ 1 つの案件(道路の下を横断する 1 連の RC
        ボックスカルバート、架空)の成果品を、それぞれ違う所から見る。単元を押すと、
        <b className="text-amber-700">開く物(●)</b>と
        <b className="text-sky-700">比べる物(◆)</b>が光り、模型(PC
        では左の列、スマホでは上)もその単元で見る所を映す。模型は回して拡大でき、⤢
        で全画面になる。
      </p>

      <H2>単元を選ぶ</H2>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {GROUPS.map(([b, name, desc], gi) => (
          <div
            key={b}
            className={`rounded-lg border px-2 py-2 ${u.b === b ? "border-emerald-600 bg-emerald-600/10" : "border-studio-600"}`}
          >
            <p className="text-[13px] font-bold">
              {gi > 0 && <span className="mr-1 text-ink-dim">→</span>}
              {name}
              <span className="ml-1.5 text-[11.5px] font-normal text-ink-dim">
                {desc}
              </span>
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {ROWS.filter((r) => byId[r.id].b === b).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSel(r.id)}
                  aria-pressed={sel === r.id}
                  title={byId[r.id].t}
                  className={`min-h-[32px] rounded-md border px-2 text-[13px] font-bold ${sel === r.id ? "border-emerald-700 bg-emerald-700 text-white" : "border-studio-600 bg-white"}`}
                >
                  {r.id}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div
        className="mt-3 rounded-xl border-2 border-emerald-600 bg-white px-3 py-3"
        aria-live="polite"
      >
        <p className="text-[16px] font-bold">
          {u.id} {u.t}
          {row.ready && (
            <span className="ml-2 rounded bg-amber-500 px-1.5 py-0.5 align-[2px] text-[11px] text-white">
              案件で作り直した版
            </span>
          )}
        </p>
        <p className="mt-1.5 text-[14.5px] leading-relaxed">
          <b>論点</b> {row.point}
        </p>

        <div className="mt-3 rounded-lg bg-slate-100 p-2">
          <p className="mb-1.5 text-[11.5px] font-bold text-slate-500">
            発注者が示す物
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            <DocCard d="spec" row={row} />
            <DocCard d="std" row={row} />
            <DocCard d="survey" row={row} />
          </div>
          <p className="mt-3 mb-1.5 text-[11.5px] font-bold text-slate-500">
            設計計算書
          </p>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
            {(["c1", "c2", "c3", "c4", "c5"] as Doc[]).map((d) => (
              <DocCard key={d} d={d} row={row} />
            ))}
          </div>
          <p className="mt-3 mb-1.5 text-[11.5px] font-bold text-slate-500">
            図面・数量・そのほか
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            <DocCard d="gen" row={row} />
            <DocCard d="rebar" row={row} />
            <DocCard d="qty" row={row} />
            <DocCard d="fem" row={row} wide />
            <DocCard d="cons" row={row} />
          </div>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div>
            <p className="text-[12px] font-bold text-amber-800">● 開く物</p>
            <p className="mt-1">{row.open.map((d) => chip(d, "amber"))}</p>
          </div>
          <div>
            <p className="text-[12px] font-bold text-sky-800">◆ 比べる物</p>
            <p className="mt-1">{row.cmp.map((d) => chip(d, "sky"))}</p>
          </div>
        </div>
        <div className="mt-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2">
          <p className="text-[12px] font-bold text-rose-800">
            この案件での誤りの見え方(例)
          </p>
          <p className="mt-1 text-[14px] leading-relaxed">{row.see}</p>
        </div>
        <a
          href={unitHref(u.id)}
          className="mt-3 inline-block rounded-lg bg-comp px-3 py-2 text-[14px] font-bold text-white"
        >
          {u.id} の解説へ →
        </a>
      </div>
      <H2>案件</H2>
      <div className="mt-3">
        <table className="w-full text-[13.5px]">
          <tbody>
            {[
              ["名称", BOX.name],
              ["形式", "1 連の RC ボックスカルバート(現場打ち)"],
              [
                "内空",
                `幅 ${BOX.bIn.toFixed(1)} m × 高さ ${BOX.hIn.toFixed(1)} m`,
              ],
              ["土被り", `${BOX.cover.toFixed(1)} m(上は道路)`],
              ["材料", `コンクリート ${BOX.fck} N/mm²・鉄筋 SD345`],
              ["付帯", "側壁に管の貫通の開口が 1 か所"],
              [
                "地下水位",
                `地表から ${SITE.gwlDepth.toFixed(1)} m(調査の柱状図)`,
              ],
              [
                "配筋",
                "主鉄筋 D16〜D19・配力筋 D13(模型の鉄筋は、見やすいよう少し太く描いた)",
              ],
            ].map(([a, b]) => (
              <tr key={a} className="border-b border-studio-700">
                <th className="w-[4.5rem] py-1 pr-2 text-left align-top font-bold text-ink-dim">
                  {a}
                </th>
                <td className="py-1">{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-xs text-ink-dim">
        寸法・材料・配筋・地下水位は説明のための例。
      </p>

      <p className="mt-3 text-[13px] leading-relaxed text-ink-dim">
        誤りの例は、この案件の成果品に起こりうる誤りを、説明のために作ったもの。B2-3
        では、計算書のページを開いて、仕込んだ誤りを実際に探せる。
      </p>
    </Workspace>
  );
}
