// 設計計算書(第 1 回・第 2 回の提出)。同じ作り方で、提出の回ごとの前提(誤りの有無)だけを替えて作る。
// 第 1 回 = 頂版の活荷重の入れ忘れ・右の側壁の土圧と水圧の向きが逆(場面 3・4)。第 2 回 = 直した版(場面 5・6)。
// 数字はすべて骨組の解析と照査の計算から出す。本文の主な数字は、押すと求め方が出る。
import { BOX, HGT, SITE, SPAN, boxFrame, boxLoads, deformShape, soilOnTop } from "../../units/boxcase.ts";
import type { BarFace, BoxOpt } from "../../units/boxcase.ts";
import { f1, f2, f3 } from "../../units/caseDerive.ts";
import { ALLOW, BAR_TBL, FS_UPLIFT, SOIL_N, asOf, barCount, bendStress, boxWeight, uplift } from "../../units/boxmore.ts";
import { CASES_OK, CASES_RECV1, FACE_SLAB, FACE_WALL_BOT, FACE_WALL_TOP, T14, checkRows } from "../calc.ts";
import type { CheckRow } from "../calc.ts";
import { rowM, rowSc, rowSs, rowTau, sideP, topLoad, upliftD } from "../der.ts";
import { V, dv } from "../kit.tsx";
import { Eq, H, LnP, Note, Tbl, pageNos } from "./core.tsx";
import type { Book, BookPage } from "./core.tsx";
import { ForceFig, LoadFig, ModelFig } from "./frameFig.tsx";

export type Ed = 1 | 2 | 3;
const ED_NAME: Record<Ed, string> = { 1: "第 1 回の提出", 2: "第 2 回の提出", 3: "第 3 回の提出(変更)" };
const ED_DATE: Record<Ed, string> = { 1: "令和 ○ 年 5 月", 2: "令和 ○ 年 7 月", 3: "令和 ○ 年 12 月" };
/** 提出の回ごとの地下水位(第 3 回は、掘削の時に見つかった水位に変えた) */
export const edGwl = (ed: Ed) => (ed === 3 ? T14.gwl : BOX.gwl);
/** 提出の回ごとの、荷重のケースの前提(第 3 回は、地下水が箱より下のケースを消した = 場面 14 の誤り) */
export function edCases(ed: Ed): { o: BoxOpt; cs: 1 | 2 }[] {
  return ed === 1 ? CASES_RECV1 : ed === 3 ? [{ o: { gwl: T14.gwl }, cs: 1 }] : CASES_OK;
}
const caseName = (cs: 1 | 2, gwl: number = BOX.gwl) => (cs === 1 ? `ケース 1(地下水位 GL−${f1(gwl)} m)` : "ケース 2(地下水が箱より下)");
const NAME_K = ["底版", "右の側壁", "頂版", "左の側壁"];
const DIV = 20; // 電算のモデルの、部材 1 本あたりの要素の数
const ROWS = 40; // 付録の 1 ページの行の数

// ---------------------------------------------------------------- 数量(延長 12 m、概算)
/** 主鉄筋 1 本の長さ(m、例の決め方): 外側 = 外形 − かぶり × 2、内側 = 内空 + 両端の定着 0.6 m */
export const BAR_LEN: Record<BarFace, number> = {
  topOut: SPAN + BOX.tWall - 2 * SITE.coverOut,
  botOut: SPAN + BOX.tWall - 2 * SITE.coverOut,
  leftOut: HGT + BOX.tTop / 2 + BOX.tBot / 2 - 2 * SITE.coverOut,
  rightOut: HGT + BOX.tTop / 2 + BOX.tBot / 2 - 2 * SITE.coverOut,
  topIn: BOX.bIn + 2 * 0.6,
  botIn: BOX.bIn + 2 * 0.6,
  leftIn: BOX.hIn + 2 * 0.6,
  rightIn: BOX.hIn + 2 * 0.6,
};
const FACES: BarFace[] = ["topIn", "topOut", "botIn", "botOut", "leftIn", "leftOut", "rightIn", "rightOut"];
const FACE_NAME: Record<BarFace, string> = {
  topIn: "頂版 内側",
  topOut: "頂版 外側",
  botIn: "底版 内側",
  botOut: "底版 外側",
  leftIn: "左の側壁 内側",
  leftOut: "左の側壁 外側",
  rightIn: "右の側壁 内側",
  rightOut: "右の側壁 外側",
};
export function quantity() {
  const len = SITE.length;
  const main = FACES.map((f) => {
    const { d, s } = SITE.bars[f];
    const n = barCount(len - 0.1, s);
    const w = n * BAR_LEN[f] * BAR_TBL[d].w;
    return { f, d, s, n, one: BAR_LEN[f], w };
  });
  // 配力筋: 各面に D13@250、長さ = 延長 − 0.1 m
  const dist = FACES.map((f) => {
    const n = barCount(BAR_LEN[f] - 0.1, SITE.dist.s);
    return { f, n, w: n * (len - 0.1) * BAR_TBL[SITE.dist.d].w };
  });
  const byD: Record<number, number> = {};
  main.forEach((m) => (byD[m.d] = (byD[m.d] ?? 0) + m.w));
  byD[SITE.dist.d] = (byD[SITE.dist.d] ?? 0) + dist.reduce((a, x) => a + x.w, 0);
  const conc = boxWeight().A * len;
  return { len, main, dist, byD, total: Object.values(byD).reduce((a, x) => a + x, 0), conc, A: boxWeight().A };
}

// ---------------------------------------------------------------- 電算のモデル(要素に分けた骨組)
type Node = { n: number; x: number; y: number; k: number; q: number };
function nodes(): Node[] {
  const out: Node[] = [];
  const S: [number, number][] = [
    [0, 0],
    [SPAN, 0],
    [SPAN, HGT],
    [0, HGT],
  ];
  const U: [number, number][] = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  for (let k = 0; k < 4; k++) {
    const L = k % 2 === 0 ? SPAN : HGT;
    for (let q = 0; q < DIV; q++) {
      const x = (L * q) / DIV;
      out.push({ n: k * DIV + q + 1, x: S[k][0] + U[k][0] * x, y: S[k][1] + U[k][1] * x, k, q });
    }
  }
  return out;
}
/** 要素 e(1〜80)の、部材の番号と、部材の始点からの両端の位置 */
function elem(e: number) {
  const k = Math.floor((e - 1) / DIV);
  const q = (e - 1) % DIV;
  const L = k % 2 === 0 ? SPAN : HGT;
  const i = e;
  const j = e === 4 * DIV ? 1 : e + 1;
  return { e, k, q, i, j, x0: (L * q) / DIV, x1: (L * (q + 1)) / DIV, L };
}
const ELEMS = Array.from({ length: 4 * DIV }, (_, i) => elem(i + 1));
const chunk = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

// ---------------------------------------------------------------- 求め方(この計算書の数字)
function reactD(o: BoxOpt, cs: 1 | 2) {
  const L = boxLoads(o);
  return dv(
    `底版の下の地盤の反力(ケース ${cs})`,
    [
      String.raw`\text{頂版}\ ${f2(L.topOk)} \times ${f2(SPAN)} + \text{側壁}\ 2 \times ${f3(L.selfWall)} \times ${f3(HGT)} + \text{底版}\ ${f2(L.selfBot)} \times ${f2(SPAN)}`,
      String.raw`= ${f2(L.total)}\ \text{kN}`,
      String.raw`\text{反力}\ ${f2(L.total)} \div ${f2(SPAN)} = ${f2(L.react)}\ \text{kN/m²}`,
    ],
    "奥行き 1 m あたり。箱の重さと、頂版に載る物の合計を、底版の幅(骨組の長さ)に一様に分けた。底版の自重は、反力と打ち消し合うので、骨組には差し引いた値を入れる。",
  );
}

// ---------------------------------------------------------------- ページ
function coverPage(ed: Ed): BookPage {
  return {
    key: "cover",
    title: "表紙",
    front: true,
    body: () => (
      <div className="py-10 text-center">
        <p className="text-[13px] text-slate-600">{BOX.name.replace("(架空の案件)", "")}</p>
        <p className="mt-4 text-[26px] font-bold tracking-[0.3em] text-slate-900">設計計算書</p>
        <p className="mt-3 text-[15px] text-slate-700">({ED_NAME[ed]})</p>
        <p className="mt-10 text-[13px] text-slate-600">{ED_DATE[ed]}</p>
        <p className="mt-1 text-[13px] text-slate-600">○○設計株式会社(受注者・架空)</p>
        <p className="mt-10 text-[11px] text-slate-500">この計算書は、学習のための架空の案件の例。値・基準は説明のための例。</p>
      </div>
    ),
  };
}

export type TocRow = { no: string; name: string; from: string; to: string; n: number; machine: boolean; key: string };
const CHAPTERS: { no: string; name: string; pre: string; machine?: boolean }[] = [
  { no: "1", name: "設計条件", pre: "1." },
  { no: "2", name: "荷重", pre: "2." },
  { no: "3", name: "解析のモデル(骨組・支え方・荷重の入れ方)", pre: "3." },
  { no: "4", name: "断面力(曲げ・せん断の図と表)", pre: "4." },
  { no: "5", name: "照査(応力度の照査・総括表)", pre: "5." },
  { no: "6", name: "細目・数量", pre: "6." },
  { no: "7", name: "浮き上がり", pre: "7." },
  { no: "付録 A", name: "電算の入力データ(節点・要素・荷重の一覧)", pre: "A-", machine: true },
  { no: "付録 B", name: "電算の出力データ(変位・断面力・反力の一覧)", pre: "B-", machine: true },
];
/** 目次(章ごとのページの範囲) */
export function tocOf(b: Book): TocRow[] {
  const nos = pageNos(b);
  return CHAPTERS.map((c) => {
    const idx = b.pages.map((p, i) => (p.key.startsWith(c.pre) ? i : -1)).filter((i) => i >= 0);
    return { no: c.no, name: c.name, from: nos[idx[0]], to: nos[idx[idx.length - 1]], n: idx.length, machine: Boolean(c.machine), key: b.pages[idx[0]].key };
  });
}

function tocPage(get: () => Book): BookPage {
  return {
    key: "toc",
    title: "目次",
    front: true,
    body: () => {
      const b = get();
      const nos = pageNos(b);
      const toc = tocOf(b);
      return (
        <>
          <p className="text-center text-[16px] font-bold tracking-[0.4em]">目次</p>
          <Tbl
            head={["章", "内容", "ページ", "枚数"]}
            num={[2, 3]}
            rows={toc.map((r) => [r.no, r.name, r.from === r.to ? r.from : `${r.from}〜${r.to}`, String(r.n)])}
            ids={toc.map((r) => `ch-${r.no}`)}
          />
          <H>節の一覧</H>
          <Tbl
            head={["節", "題", "ページ"]}
            num={[2]}
            rows={b.pages
              .map((p, i) => ({ p, i }))
              .filter(({ p }) => !p.front && !p.key.endsWith("b"))
              .map(({ p, i }) => [p.chap ?? "", p.title, nos[i]])}
          />
        </>
      );
    },
  };
}

function condPages(ed: Ed): BookPage[] {
  return [
    {
      key: "1.1",
      chap: "1.1",
      title: "構造物の概要",
      body: () => (
        <>
          <Tbl
            head={["項目", "内容"]}
            rows={[
              ["工事の名前", BOX.name.replace("(架空の案件)", "") + "(架空)"],
              ["構造の形式", "鉄筋コンクリートの 1 連のボックスカルバート(場所打ち)"],
              ["内空", `幅 ${f1(BOX.bIn)} m × 高さ ${f1(BOX.hIn)} m`],
              ["延長", `${f1(SITE.length)} m(道路と直角に交差。目地なし)`],
              ["土被り", `${f1(BOX.cover)} m(道路の路面から頂版の上面まで)`],
              ["上の道路", "車道 8.0 m(2 車線)、両側に歩道 2.0 m"],
              ["基礎", `直接基礎(底版の下は砂質土、N 値 ${SOIL_N} 程度。土質調査報告書による)`],
              ["貫通する管", `右の側壁に φ${SITE.pipe.dia * 1000} の管(箱抜き 800 × 800)`],
            ]}
          />
          <Note>位置・形・寸法は、一般図(S-01)と構造図(S-02)による。坑口の処理(ウイング・のり面)は、この計算書では扱わない。</Note>
        </>
      ),
    },
    {
      key: "1.2",
      chap: "1.2",
      title: "設計の方法と適用基準",
      body: () => (
        <>
          <H>(1) 適用基準</H>
          <LnP>発注者が指定した版の、道路土工のカルバートの指針、および道路橋の示方書(コンクリート橋編)による。</LnP>
          <H>(2) 設計の方法</H>
          <LnP id="method">許容応力度法により、常時の荷重に対して照査する。地震の時の照査は、別の解析報告書による。</LnP>
          <LnP id="model">断面力は、箱を部材の中心線で表した骨組(奥行き 1 m あたり)で求める。底版の下の地盤の反力は、一様な分布とする。</LnP>
          <LnP>隅のハンチは、骨組の計算では無視する。照査の位置は、ハンチの端と、版の中央とする。</LnP>
          <H>(3) 計算機</H>
          <LnP>骨組の解析は、平面骨組の解析の汎用プログラム(1 部材を {DIV} 要素に分割)による。入力と出力は付録 A・B に示す。</LnP>
        </>
      ),
    },
    {
      key: "1.3",
      chap: "1.3",
      title: "設計条件",
      body: () => (
        <>
          <Tbl
            head={["項目", "値", "出どころ"]}
            ids={["dim", "cover", "thick", "live", "soil", "k0", "gwl", "gw", "gc", "mat"]}
            rows={[
              ["内空", "3,000 × 2,500 mm", "協議"],
              ["土被り", `${f1(BOX.cover)} m`, "道路の縦断図"],
              ["部材の厚さ", `頂版 ${BOX.tTop * 1000}・側壁 ${BOX.tWall * 1000}・底版 ${BOX.tBot * 1000} mm`, "仮定(照査で確認)"],
              ["活荷重", `q = ${BOX.live} kN/m²(T 荷重を地表に換算)`, "基準"],
              ["土の単位体積重量", `γt = ${BOX.gSoil}、γsat = ${BOX.gSat} kN/m³`, "土質調査報告書"],
              ["静止土圧係数", `K0 = ${BOX.K0}`, "基準"],
              ["地下水位", ed === 3 ? `GL−${f1(edGwl(ed))} m(掘削の時の確認。第 2 回は GL−${f1(BOX.gwl)} m)` : `GL−${f1(BOX.gwl)} m(柱状図 No.1)`, ed === 3 ? "施工の受注者の報告" : "土質調査報告書"],
              ["水の単位体積重量", `γw = ${BOX.gW} kN/m³`, ""],
              ["鉄筋コンクリート", `γc = ${BOX.gConc} kN/m³`, "基準"],
              ["材料", `コンクリート f'ck = ${BOX.fck} N/mm²、鉄筋 SD345`, "特記仕様書"],
            ]}
          />
          <Note>値は説明のための例。</Note>
        </>
      ),
    },
    {
      key: "1.4",
      chap: "1.4",
      title: "材料と許容応力度",
      body: () => (
        <>
          <Tbl
            head={["材料", "項目", "値"]}
            num={[2]}
            ids={["fck", "sca", "ta", "ssa", "n", "cov"]}
            rows={[
              ["コンクリート", "設計基準強度 f'ck", `${BOX.fck} N/mm²`],
              ["", "許容曲げ圧縮応力度 σca", `${f2(ALLOW.sca)} N/mm²`],
              ["", "許容せん断応力度 τa(斜引張鉄筋なし)", `${ALLOW.ta} N/mm²`],
              ["鉄筋 SD345", "許容引張応力度 σsa", `${ALLOW.ssa} N/mm²`],
              ["", "ヤング係数比 n", String(ALLOW.n)],
              ["かぶり", "土に接する面 / 内空の面(鉄筋の表面まで)", `${SITE.coverOut * 1000} / ${SITE.coverIn * 1000} mm`],
            ]}
          />
          <Note>許容値は説明のための例(常時)。</Note>
        </>
      ),
    },
    {
      key: "1.5",
      chap: "1.5",
      title: "荷重のケース",
      body: () => (
        <>
          {ed === 3 ? (
            <>
              <LnP id="one">地下水位を GL−{f1(edGwl(ed))} m に変えたので、次の 1 つのケースで断面力を求め、照査する。</LnP>
              <Tbl head={["ケース", "地下水", "効く所"]} ids={["c1"]} rows={[["ケース 1", `地下水位 GL−${f1(edGwl(ed))} m(掘削の時の確認)`, "側壁を押す水圧が大きい"]]} />
              <LnP id="drop">第 2 回のケース 2(地下水が箱より下)は、水位が上がったので不要とし、削除した。</LnP>
            </>
          ) : (
            <>
              <LnP>地下水位は季節で変わるので、次の 2 つのケースで断面力を求め、照査の位置ごとに、曲げの大きい方で照査する。</LnP>
              <Tbl
                head={["ケース", "地下水", "効く所"]}
                ids={["c1", "c2"]}
                rows={[
                  ["ケース 1", `地下水位 GL−${f1(BOX.gwl)} m(柱状図)`, "側壁を押す水圧が大きい"],
                  ["ケース 2", "地下水が箱より下(水を考えない)", "側壁を押す力が小さく、頂版・底版の中央の曲げが大きい"],
                ]}
              />
            </>
          )}
          <LnP>荷重の種類: 上の土の重さ、活荷重、自重、側壁の土圧・水圧、底版の下の地盤の反力。</LnP>
        </>
      ),
    },
  ];
}

function loadPages(ed: Ed): BookPage[] {
  const cs = edCases(ed);
  return [
    {
      key: "2.1",
      chap: "2.1",
      title: "頂版に作用する荷重",
      body: () => (
        <>
          {cs.map(({ o, cs: c }) => {
            const L = boxLoads(o);
            const st = soilOnTop(o.dry, o.gwl);
            const rows: React.ReactNode[][] = [];
            const ids: string[] = [];
            if (st.h1 > 0) {
              rows.push(["土(水位より上)", `${BOX.gSoil} × ${f2(st.h1)}`, f2(BOX.gSoil * st.h1)]);
              ids.push(`c${c}-soil1`);
            }
            if (st.h2 > 0) {
              rows.push(["土(水位より下)", `${BOX.gSat} × ${f2(st.h2)}`, f2(BOX.gSat * st.h2)]);
              ids.push(`c${c}-soil2`);
            }
            if (!o.live) {
              rows.push(["活荷重", "", f2(BOX.live)]);
              ids.push(`c${c}-live`);
            }
            rows.push(["頂版の自重", `${BOX.gConc} × ${BOX.tTop}`, f2(L.selfTop)]);
            ids.push(`c${c}-self`);
            rows.push([
              <b key="t">合計</b>,
              "",
              <b key="v">
                <V how={topLoad(o)}>{f2(L.top)}</V>
              </b>,
            ]);
            ids.push(`c${c}-sum`);
            return (
              <div key={c}>
                <H>{caseName(c, o.gwl)}</H>
                <Tbl head={["荷重", "計算", "kN/m²"]} num={[2]} rows={rows} ids={ids} />
              </div>
            );
          })}
          <Note>土の重さは、水位より下も、水を含んだ全体の重さ(γsat)で数える。</Note>
        </>
      ),
    },
    {
      key: "2.2",
      chap: "2.2",
      title: "側壁に作用する土圧・水圧",
      body: () => (
        <>
          <LnP>土圧 = K0 ×(活荷重 + 土の有効な重さ)、水圧 = γw ×(水位からの深さ)。深さは地表から骨組の節点まで。</LnP>
          {cs.map(({ o, cs: c }) => {
            const L = boxLoads(o);
            const rows = [L.sTop, L.sBot].map((s, i) => [
              i === 0 ? "上の端" : "下の端",
              f3(s.z),
              f2(s.sv),
              f2(s.pe),
              f2(s.u),
              <V key="p" how={sideP(s.z, o.dry, o.gwl ?? BOX.gwl, i === 0 ? "側壁の上の端" : "側壁の下の端")}>
                {f2(s.p)}
              </V>,
            ]);
            return (
              <div key={c}>
                <H>{caseName(c, o.gwl)}</H>
                <Tbl head={["位置", "深さ m", "縦の重さ", "土圧", "水圧", "合計 kN/m²"]} num={[1, 2, 3, 4, 5]} rows={rows} ids={[`c${c}-top`, `c${c}-bot`]} />
              </div>
            );
          })}
          <Note>左右の側壁に、同じ大きさで内向きに作用する。</Note>
        </>
      ),
    },
    {
      key: "2.3",
      chap: "2.3",
      title: "自重と底版の反力",
      body: () => (
        <>
          {cs.map(({ o, cs: c }) => {
            const L = boxLoads(o);
            return (
              <div key={c}>
                <H>{caseName(c, o.gwl)}</H>
                <Tbl
                  head={["項目", "計算", "値"]}
                  num={[2]}
                  ids={[`c${c}-wall`, `c${c}-botself`, `c${c}-total`, `c${c}-react`, `c${c}-net`]}
                  rows={[
                    ["側壁の自重", `${BOX.gConc} × ${BOX.tWall}`, `${f3(L.selfWall)} kN/m`],
                    ["底版の自重", `${BOX.gConc} × ${BOX.tBot}`, `${f2(L.selfBot)} kN/m²`],
                    ["鉛直の荷重の合計", `${f2(L.topOk)} × ${f2(SPAN)} + 2 × ${f3(L.selfWall)} × ${f3(HGT)} + ${f2(L.selfBot)} × ${f2(SPAN)}`, `${f2(L.total)} kN`],
                    [
                      "地盤の反力",
                      `${f2(L.total)} ÷ ${f2(SPAN)}`,
                      <V key="r" how={reactD(o, c)}>
                        {f2(L.react)} kN/m²
                      </V>,
                    ],
                    ["底版に入れる荷重", `${f2(L.react)} − ${f2(L.selfBot)}(上向き)`, `${f2(L.bot)} kN/m²`],
                  ]}
                />
              </div>
            );
          })}
          <Note>側壁の自重は、部材の軸の向きの荷重として入れる。</Note>
        </>
      ),
    },
  ];
}

function modelPages(ed: Ed): BookPage[] {
  const cs = edCases(ed);
  const sec = [
    ["頂版", BOX.tTop],
    ["側壁", BOX.tWall],
    ["底版", BOX.tBot],
  ] as const;
  return [
    {
      key: "3.1",
      chap: "3.1",
      title: "骨組のモデル",
      body: () => (
        <>
          <ModelFig />
          <Tbl
            head={["部材", "節点", "厚さ m", "断面積 m²", "断面 2 次モーメント m⁴"]}
            num={[2, 3, 4]}
            rows={[0, 1, 2, 3].map((k) => {
              const t = k === 0 ? BOX.tBot : k === 2 ? BOX.tTop : BOX.tWall;
              return [`${k + 1} ${NAME_K[k]}`, `${"①②③④"[k]}→${"①②③④"[(k + 1) % 4]}`, f2(t), f3(t), (t ** 3 / 12).toExponential(3)];
            })}
          />
          <LnP id="sup">支点: 節点 ① をピン、② をローラー(仮の支点)。荷重が釣り合っていれば、支点の反力は 0 になる。</LnP>
          <LnP>ヤング係数 Ec = {(BOX.Ec / 1e7).toFixed(1)} × 10⁷ kN/m²。ハンチは無視する。</LnP>
          <Note>厚さ: {sec.map(([n, t]) => `${n} ${t * 1000}`).join("・")} mm。</Note>
        </>
      ),
    },
    ...cs.map(({ o, cs: c }) => ({
      key: c === 1 ? "3.2" : "3.3",
      chap: c === 1 ? "3.2" : "3.3",
      title: `荷重の入力(ケース ${c})`,
      body: () => {
        const L = boxLoads(o);
        const f = boxFrame(o);
        const ms = f.members;
        return (
          <>
            <LoadFig o={o} case={c} />
            <Tbl
              head={["部材", "始点 kN/m²", "終点 kN/m²", "軸の向き kN/m"]}
              num={[1, 2, 3]}
              ids={["m1", "m2", "m3", "m4"]}
              rows={ms.map((m, k) => [`${k + 1} ${NAME_K[k]}`, f2(m.qa), f2(m.qb), k % 2 === 1 ? f3(k === 1 ? -L.selfWall : L.selfWall) : "0"])}
            />
            <LnP>分布荷重の向き: 部材の内向きを正。台形の荷重は、部材の始点と終点の値で入れる。</LnP>
            <Note>{caseName(c, o.gwl)}。</Note>
          </>
        );
      },
    })),
  ];
}

function forcePages(ed: Ed): BookPage[] {
  const cs = edCases(ed);
  const posRows = (o: BoxOpt) => {
    const f = boxFrame(o);
    return [
      ["頂版", "左の端", 2, SPAN - FACE_SLAB],
      ["頂版", "中央", 2, SPAN / 2],
      ["頂版", "右の端", 2, FACE_SLAB],
      ["底版", "左の端", 0, FACE_SLAB],
      ["底版", "中央", 0, SPAN / 2],
      ["底版", "右の端", 0, SPAN - FACE_SLAB],
      ["左の側壁", "上の端", 3, FACE_WALL_TOP],
      ["左の側壁", "下の端", 3, HGT - FACE_WALL_BOT],
      ["右の側壁", "上の端", 1, HGT - FACE_WALL_TOP],
      ["右の側壁", "下の端", 1, FACE_WALL_BOT],
    ].map(([n, p, k, x]) => ({ n: `${n} ${p}`, r: f.members[k as number].at(x as number) }));
  };
  return [
    ...cs.map(({ o, cs: c }) => ({
      key: c === 1 ? "4.1" : "4.2",
      chap: c === 1 ? "4.1" : "4.2",
      title: `曲げモーメント図(ケース ${c})`,
      body: () => (
        <>
          <ForceFig o={o} kind="M" label={`${ED_NAME[ed]}、ケース ${c}`} />
          <Note>{caseName(c, o.gwl)}。隅の値は骨組の節点の値。</Note>
        </>
      ),
    })),
    ...cs.map(({ o, cs: c }) => ({
      key: c === 1 ? "4.3" : "4.4",
      chap: c === 1 ? "4.3" : "4.4",
      title: `せん断力図(ケース ${c})`,
      body: () => (
        <>
          <ForceFig o={o} kind="V" label={`${ED_NAME[ed]}、ケース ${c}`} />
          <Note>{caseName(c, o.gwl)}。</Note>
        </>
      ),
    })),
    {
      key: "4.5",
      chap: "4.5",
      title: "照査位置の断面力",
      body: () => {
        const a = posRows(cs[0].o);
        if (cs.length === 1)
          return (
            <>
              <Tbl head={["位置", "M kN·m", "V kN", "N kN"]} num={[1, 2, 3]} rows={a.map((x) => [x.n, f2(x.r.M), f2(x.r.V), f2(x.r.N)])} />
              <Note>ケース 1 のみ。M は内側が引っ張られる向きを正、N は圧縮を正。照査の位置: 版の端はハンチの端(節点から {f3(FACE_SLAB)} m)、側壁の上の端・下の端も同じくハンチの端。</Note>
            </>
          );
        const b = posRows(cs[1].o);
        return (
          <>
            <Tbl
              head={["位置", "M₁ kN·m", "V₁ kN", "N₁ kN", "M₂ kN·m", "V₂ kN", "N₂ kN"]}
              num={[1, 2, 3, 4, 5, 6]}
              min={520}
              rows={a.map((x, i) => [x.n, f2(x.r.M), f2(x.r.V), f2(x.r.N), f2(b[i].r.M), f2(b[i].r.V), f2(b[i].r.N)])}
            />
            <Note>添え字 1・2 = ケース 1・2。M は内側が引っ張られる向きを正、N は圧縮を正。照査の位置: 版の端はハンチの端(節点から {f3(FACE_SLAB)} m)、側壁の上の端・下の端も同じくハンチの端。</Note>
          </>
        );
      },
    },
  ];
}

function rowTable(rows: CheckRow[], idx: number[], label: string, ids: string[]) {
  return (
    <Tbl
      head={["位置", "M kN·m", "鉄筋", "As mm²", "d mm", "σc", "σs", "V kN", "τ", "判定"]}
      num={[1, 3, 4, 5, 6, 7, 8]}
      min={600}
      ids={ids}
      rows={idx.map((i) => {
        const r = rows[i];
        const ng = r.ss > ALLOW.ssa || r.tau > ALLOW.ta || r.sc > ALLOW.sca;
        return [
          `${r.pos}(${r.side})`,
          <V key="m" how={rowM(r, label)}>
            {f2(r.M)}
          </V>,
          `D${r.bar.d}@${r.bar.s}`,
          f1(asOf(r.bar.d, r.bar.s)),
          f1(r.d),
          <V key="c" how={rowSc(r)}>
            {f2(r.sc)}
          </V>,
          <V key="s" how={rowSs(r, label)}>
            {f1(r.ss)}
          </V>,
          f2(r.V),
          <V key="t" how={rowTau(r, label)}>
            {f3(r.tau)}
          </V>,
          ng ? "NG" : "OK",
        ];
      })}
    />
  );
}

function checkPages(ed: Ed): BookPage[] {
  const rows = checkRows(edCases(ed));
  const label = ED_NAME[ed];
  const ids = rows.map((_, i) => `r${i}`);
  const memberPage = (key: string, title: string, idx: number[]) => ({
    key,
    chap: key,
    title,
    body: () => (
      <>
        {rowTable(
          rows,
          idx,
          label,
          idx.map((i) => ids[i]),
        )}
        <Note>
          σc・σs・τ の単位は N/mm²。許容値 σca = {f2(ALLOW.sca)}、σsa = {ALLOW.ssa}、τa = {ALLOW.ta}。{ed === 3 ? "ケース 1 の断面力。" : "曲げは 2 つのケースの大きい方。"}
        </Note>
      </>
    ),
  });
  const r0 = rows[4];
  const b0 = bendStress(r0.M, asOf(r0.bar.d, r0.bar.s), r0.d);
  return [
    {
      key: "5.1",
      chap: "5.1",
      title: "照査の方法",
      body: () => (
        <>
          <LnP>単鉄筋の長方形の断面(幅 b = 1,000 mm)として、曲げの応力度とせん断の応力度を求め、許容応力度と比べる。軸力は省く。</LnP>
          <Eq>k = √(2np + (np)²) − np、j = 1 − k/3、p = As /(b d)</Eq>
          <Eq>σc = 2M /(k j b d²)、σs = M /(As j d)</Eq>
          <Eq>τ = V /(b d)</Eq>
          <H>計算の例(底版の中央)</H>
          <Eq>
            M = {f2(r0.M)} kN·m、D{r0.bar.d}@{r0.bar.s}(As = {f1(asOf(r0.bar.d, r0.bar.s))} mm²)、d = {f1(r0.d)} mm
          </Eq>
          <Eq>
            p = {b0.p.toFixed(5)}、k = {f3(b0.k)}、j = {f3(b0.j)}
          </Eq>
          <Eq>
            σs = {f2(Math.abs(r0.M))} × 10⁶ ÷({f1(asOf(r0.bar.d, r0.bar.s))} × {f3(b0.j)} × {f1(r0.d)})= <V how={rowSs(r0, label)}>{f1(r0.ss)}</V> N/mm²
          </Eq>
          <LnP>有効高さ d = 部材の厚さ − かぶり − 主鉄筋の径の半分。</LnP>
        </>
      ),
    },
    memberPage("5.2", "頂版の照査", [0, 1, 2]),
    memberPage("5.3", "底版の照査", [3, 4, 5]),
    memberPage("5.4", "側壁の照査", [6, 7, 8, 9]),
    {
      key: "5.5",
      chap: "5.5",
      title: "照査の総括表",
      body: () => {
        const ngAny = rows.some((r) => r.ss > ALLOW.ssa || r.tau > ALLOW.ta || r.sc > ALLOW.sca);
        return (
          <>
            <Tbl
              head={["部材・位置", "引張側", "M kN·m", "鉄筋", `σc ≤ ${f2(ALLOW.sca)}`, `σs ≤ ${ALLOW.ssa}`, `τ ≤ ${ALLOW.ta}`, "判定"]}
              num={[2, 4, 5, 6]}
              min={560}
              ids={ids}
              rows={rows.map((r) => {
                const ng = r.ss > ALLOW.ssa || r.tau > ALLOW.ta || r.sc > ALLOW.sca;
                return [
                  `${r.name} ${r.pos}`,
                  r.side,
                  <V key="m" how={rowM(r, label)}>
                    {f2(r.M)}
                  </V>,
                  `D${r.bar.d}@${r.bar.s}`,
                  <V key="c" how={rowSc(r)}>
                    {f2(r.sc)}
                  </V>,
                  <V key="s" how={rowSs(r, label)}>
                    {f1(r.ss)}
                  </V>,
                  <V key="t" how={rowTau(r, label)}>
                    {f3(r.tau)}
                  </V>,
                  <b key="j">{ng ? "NG" : "OK"}</b>,
                ];
              })}
            />
            <LnP id="judge">
              {ngAny
                ? "判定: 許容応力度を超える照査位置がある(判定の欄の NG)。"
                : "判定: すべての照査位置で許容応力度以下であり、安全である。"}
            </LnP>
          </>
        );
      },
    },
  ];
}

function detailPages(ed: Ed): BookPage[] {
  const q = quantity();
  return [
    {
      key: "6.1",
      chap: "6.1",
      title: "使用鉄筋と細目",
      body: () => (
        <>
          <H>(1) 主鉄筋(照査に用いた鉄筋)</H>
          <Tbl
            head={["部材", "内側", "外側"]}
            ids={["top", "wall", "bot"]}
            rows={[
              ["頂版", `D${SITE.bars.topIn.d}@${SITE.bars.topIn.s}`, `D${SITE.bars.topOut.d}@${SITE.bars.topOut.s}`],
              ["側壁", `D${SITE.bars.leftIn.d}@${SITE.bars.leftIn.s}`, `D${SITE.bars.leftOut.d}@${SITE.bars.leftOut.s}`],
              ["底版", `D${SITE.bars.botIn.d}@${SITE.bars.botIn.s}`, `D${SITE.bars.botOut.d}@${SITE.bars.botOut.s}`],
            ]}
          />
          <LnP>配力筋: 各面 D{SITE.dist.d}@{SITE.dist.s}。</LnP>
          <H>(2) 細目</H>
          <Tbl
            head={["項目", "決めた値", "基準の値(例)", "判定"]}
            ids={["cover", "gap", "max"]}
            rows={[
              ["かぶり(鉄筋の表面まで)", `外 ${SITE.coverOut * 1000}・内 ${SITE.coverIn * 1000} mm`, "外 70・内 50 mm 以上", "OK"],
              ["鉄筋のあき(最小)", `${SITE.bars.topIn.s - SITE.bars.topIn.d} mm`, "粗骨材の 4/3 倍・25 mm 以上", "OK"],
              ["鉄筋の間隔(最大)", "250 mm", "300 mm 以下", "OK"],
            ]}
          />
          {ed === 1 && <Note>5.5 で NG となった位置の鉄筋の変更は、別紙で協議する。</Note>}
        </>
      ),
    },
    {
      key: "6.2",
      chap: "6.2",
      title: "数量",
      body: () => (
        <>
          <Tbl
            head={["項目", "計算", "数量"]}
            num={[2]}
            ids={["conc"]}
            rows={[["コンクリート", `${f3(q.A)} m² × ${q.len} m`, `${f1(q.conc)} m³`]]}
          />
          <H>主鉄筋(延長 {q.len} m)</H>
          <Tbl
            head={["面", "鉄筋", "本数", "1 本 m", "質量 kg"]}
            num={[2, 3, 4]}
            ids={q.main.map((m) => `bar-${m.f}`)}
            rows={q.main.map((m) => [FACE_NAME[m.f], `D${m.d}@${m.s}`, String(m.n), f2(m.one), f1(m.w)])}
          />
          <H>径ごとの合計(配力筋を含む)</H>
          <Tbl
            head={["径", "質量 kg"]}
            num={[1]}
            rows={[
              ...Object.entries(q.byD)
                .sort((a, b) => Number(b[0]) - Number(a[0]))
                .map(([d, w]) => [`D${d}`, f1(w)]),
              [<b key="t">合計</b>, <b key="v">{f1(q.total)}</b>],
            ]}
          />
          <Note>概算。継手・フック・ハンチの補強筋は含まない。1 本の長さ: 外側 = 外形 − かぶり × 2、内側 = 内空 + 両端の定着 0.6 m。</Note>
        </>
      ),
    },
  ];
}

/** 変更の概要(第 3 回だけ。前付け) */
function changePage(): BookPage {
  return {
    key: "chg",
    title: "変更の概要",
    front: true,
    body: () => (
      <>
        <p className="text-center text-[16px] font-bold tracking-[0.3em]">変更の概要</p>
        <LnP>第 2 回の提出(承認済み)から、次のとおり変更した。</LnP>
        <LnP id="c1">
          ① 設計条件の地下水位を GL−{f1(BOX.gwl)} m から GL−{f1(T14.gwl)} m に変更した(掘削の時の確認による。1.3)。
        </LnP>
        <LnP id="c2">② 頂版の荷重・側壁の土圧と水圧を、変更した水位で計算し直した(2.1〜2.3)。断面力・照査も計算し直した(3〜5 章)。</LnP>
        <LnP id="c3">③ 荷重のケースを 1 つにした。水位が上がったので、地下水が箱より下のケース(第 2 回のケース 2)は不要とした(1.5)。</LnP>
        <LnP id="c4">④ 鉄筋・部材の厚さ・図面の変更は無い。浮き上がりも OK(7 章)。</LnP>
      </>
    ),
  };
}

// ---------------------------------------------------------------- 付録
function upliftPages(ed: Ed): BookPage[] {
  const gwl = edGwl(ed);
  const u = uplift(true, false, gwl);
  const bw = boxWeight();
  const ok = u.Fs >= FS_UPLIFT;
  const h2 = Math.min(BOX.cover, Math.max(0, BOX.cover - gwl)); // 上の土のうち、地下水位より下
  const h1 = BOX.cover - h2;
  return [
    {
      key: "7.1",
      chap: "7.1",
      title: "浮き上がりの照査",
      body: () => (
        <>
          <LnP id="scope">
            照査は、完成した状態(頂版の上に土被り {f2(BOX.cover)} m、内空は空)について行う。地下水位は GL−{f1(gwl)} m(1.3)。
          </LnP>
          <Tbl
            head={["項目", "計算", "値 kN/m"]}
            num={[2]}
            ids={["U", "Wc", "Ws", "W"]}
            rows={[
              ["浮力 U", `${BOX.gW} × ${f2(u.hw)} × ${f2(u.B)}`, f2(u.U)],
              ["箱の重さ", `${f3(bw.A)} × ${BOX.gConc}`, f2(u.Wc)],
              ["上の土", `(${BOX.gSoil} × ${f2(h1)} + ${BOX.gSat} × ${f2(h2)}) × ${f2(u.B)}`, f2(u.Ws)],
              ["重さの合計 W", "", f2(u.W)],
            ]}
          />
          <LnP id="fs">
            安全率 Fs = W / U ={" "}
            <V how={upliftD(true, false, gwl, `完成時、水位 GL−${f1(gwl)}`)}>{f2(u.Fs)}</V> {ok ? "≧" : "<"} {FS_UPLIFT} … {ok ? "OK" : "NG"}
          </LnP>
          <Note>奥行き 1 m あたり。重さには、いつも有る物だけを数える(内空の水・車は数えない)。側面の土との摩擦は見込まない。必要な安全率 {FS_UPLIFT}(例)。</Note>
        </>
      ),
    },
    ...(ed === 3
      ? [
          {
            key: "7.2",
            chap: "7.2",
            title: "施工時の浮き上がり",
            body: () => (
              <>
                <LnP id="stop">
                  施工時(頂版の上に土が無い時)は、掘削の中の地下水をポンプで下げて、浮き上がりを防ぐ。排水を止める時期は、従前のとおり、頂版の上を {f2(T14.hbOld)} m 以上埋め戻した後とする(施工計画書 6.2)。
                </LnP>
                <Note>{f2(T14.hbOld)} m は、第 2 回の提出の後の施工計画書の検討(必要な安全率 {FS_UPLIFT})による。</Note>
              </>
            ),
          },
        ]
      : []),
  ];
}

function appendix(ed: Ed): BookPage[] {
  const cs = edCases(ed);
  const ns = nodes();
  const pages: BookPage[] = [];
  const push = (key: string, chap: string, title: string, head: string[], rows: string[][], note?: string) => {
    chunk(rows, ROWS).forEach((part, i) =>
      pages.push({
        key: i === 0 ? key : `${key}${"bcdef"[i - 1]}`,
        chap,
        title: i === 0 ? title : `${title}(続き)`,
        machine: true,
        body: () => (
          <>
            <Tbl head={head} rows={part} num={head.map((_, j) => j)} small />
            {note && i === 0 && <Note>{note}</Note>}
          </>
        ),
      }),
    );
  };
  push(
    "A-1",
    "A-1",
    "節点の座標",
    ["節点", "X m", "Y m", "部材"],
    ns.map((n) => [String(n.n), f3(n.x), f3(n.y), String(n.k + 1)]),
    "座標の原点は節点 1(左下の隅)。X = 右、Y = 上。",
  );
  push(
    "A-2",
    "A-2",
    "要素",
    ["要素", "i 端", "j 端", "長さ m", "断面"],
    ELEMS.map((e) => [String(e.e), String(e.i), String(e.j), f3(e.x1 - e.x0), String(e.k === 0 ? 3 : e.k === 2 ? 1 : 2)]),
    `断面 1 = 頂版 t ${BOX.tTop}、2 = 側壁 t ${BOX.tWall}、3 = 底版 t ${BOX.tBot}(m)。支点: 節点 1 = X・Y 固定、節点 ${DIV + 1} = Y 固定。`,
  );
  cs.forEach(({ o, cs: c }) => {
    const ms = boxFrame(o).members;
    const L = boxLoads(o);
    push(
      c === 1 ? "A-3" : "A-4",
      c === 1 ? "A-3" : "A-4",
      `要素の荷重(ケース ${c})`,
      ["要素", "i 端 kN/m", "j 端 kN/m", "軸 kN/m"],
      ELEMS.map((e) => {
        const m = ms[e.k];
        const qa = m.qa + ((m.qb - m.qa) * e.x0) / e.L;
        const qb = m.qa + ((m.qb - m.qa) * e.x1) / e.L;
        return [String(e.e), f3(qa), f3(qb), e.k % 2 === 1 ? f3(e.k === 1 ? -L.selfWall : L.selfWall) : "0.000"];
      }),
      "分布荷重は要素の内向き(箱の内側の向き)を正。",
    );
  });
  cs.forEach(({ o, cs: c }) => {
    const r = boxFrame(o);
    const sh = deformShape(r, DIV);
    push(
      c === 1 ? "B-1" : "B-2",
      c === 1 ? "B-1" : "B-2",
      `節点の変位(ケース ${c})`,
      ["節点", "δX mm", "δY mm"],
      ns.map((n) => {
        const p = sh[n.k][n.q];
        return [String(n.n), f3(p.dx * 1000), f3(p.dy * 1000)];
      }),
    );
  });
  cs.forEach(({ o, cs: c }) => {
    const ms = boxFrame(o).members;
    push(
      c === 1 ? "B-3" : "B-4",
      c === 1 ? "B-3" : "B-4",
      `要素の断面力(ケース ${c})`,
      ["要素", "Mi", "Vi", "Ni", "Mj", "Vj", "Nj"],
      ELEMS.map((e) => {
        const a = ms[e.k].at(e.x0);
        const b = ms[e.k].at(e.x1);
        return [String(e.e), f2(a.M), f2(a.V), f2(a.N), f2(b.M), f2(b.V), f2(b.N)];
      }),
      "M: kN·m(内側が引っ張られる向きを正)、V: kN、N: kN(圧縮を正)。",
    );
  });
  pages.push({
    key: "B-5",
    chap: "B-5",
    title: "支点の反力",
    machine: true,
    body: () => (
      <>
        <Tbl
          head={["ケース", "節点 1 RX kN", "節点 1 RY kN", `節点 ${DIV + 1} RY kN`]}
          num={[1, 2, 3]}
          ids={["c1", "c2"]}
          small
          rows={cs.map(({ o, cs: c }) => {
            const R = boxFrame(o).R;
            const z = (v: number) => f2(Math.abs(v) < 5e-3 ? 0 : v);
            return [`ケース ${c}`, z(R.H0), z(R.V0), z(R.V1)];
          })}
        />
        <Note>仮の支点の反力。荷重が釣り合っていれば 0。</Note>
      </>
    ),
  });
  return pages;
}

/** 設計計算書(提出の回 ed) */
export function calcBook(ed: Ed): Book {
  const b: Book = {
    id: `calc${ed}`,
    kind: "calc",
    name: "設計計算書",
    ed: ED_NAME[ed],
    from: "受注者(設計)",
    pages: [],
  };
  b.pages = [
    coverPage(ed),
    ...(ed === 3 ? [changePage()] : []),
    tocPage(() => b),
    ...condPages(ed),
    ...loadPages(ed),
    ...modelPages(ed),
    ...forcePages(ed),
    ...checkPages(ed),
    ...detailPages(ed),
    ...upliftPages(ed),
    ...appendix(ed),
  ];
  return b;
}
