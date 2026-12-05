// 報告書: 土質調査報告書(抜き書き)・解析報告書(開口の周りの FEM、第 1 版と解き直し)・解析報告書(地震の時)。
// 数字はすべて計算(boxmore.ts・calc.ts)から出す。主な数字は、押すと求め方が出る。
// 第 1 版の FEM は底版の下を固定した(場面 7 の誤り)。解き直しは要素 200 mm の隅の 1 点で開口の補強を決めた(場面 8)。
// 地震の時の報告書は、箱から離れた柱状図 No.2 で地盤を決めた(場面 9)。
import type { ReactNode } from "react";
import { BOX, HGT, SEC, SITE, SPAN } from "../../units/boxcase.ts";
import { f1, f2, f3 } from "../../units/caseDerive.ts";
import { FEM_MESH, KV, OPEN, SOIL_N, STRATA, STRATA_RECV, SV, femOpen } from "../../units/boxmore.ts";
import type { Stratum } from "../../units/boxmore.ts";
import { T7, T8, T9 } from "../calc.ts";
import type { T7Mode } from "../calc.ts";
import { ftD, kvD, peakD, quakeDu, quakeTs, quakeU0, settleD, supForce, supM, supMember } from "../der.ts";
import { V, dv } from "../kit.tsx";
import { LnP, Note, Tbl, pageNos, projectName } from "./core.tsx";
import type { Book, BookPage } from "./core.tsx";

// ---------------------------------------------------------------- 報告書の共通の前付け
export function repCover(title: string, sub: string, date: string, who: string, extra?: ReactNode): BookPage {
  return {
    key: "cover",
    title: "表紙",
    front: true,
    body: () => (
      <div className="py-10 text-center">
        <p className="text-[13px] text-slate-600">{projectName}</p>
        <p className="mt-4 text-[24px] font-bold tracking-[0.2em] text-slate-900">{title}</p>
        <p className="mt-3 text-[15px] text-slate-700">({sub})</p>
        <p className="mt-10 text-[13px] text-slate-600">{date}</p>
        <p className="mt-1 text-[13px] text-slate-600">{who}</p>
        {extra}
        <p className="mt-10 text-[11px] text-slate-500">学習のための架空の案件の例。値・基準は説明のための例。</p>
      </div>
    ),
  };
}
export function repToc(get: () => Book): BookPage {
  return {
    key: "toc",
    title: "目次",
    front: true,
    body: () => {
      const b = get();
      const nos = pageNos(b);
      return (
        <>
          <p className="text-center text-[16px] font-bold tracking-[0.4em]">目次</p>
          <Tbl
            head={["節", "題", "ページ"]}
            num={[2]}
            rows={b.pages
              .map((p, i) => ({ p, i }))
              .filter(({ p }) => !p.front)
              .map(({ p, i }) => [p.chap ?? "", p.title, nos[i]])}
          />
        </>
      );
    },
  };
}
const pg = (key: string, title: string, body: () => ReactNode, chap: string = key): BookPage => ({ key, chap, title, body });

// ---------------------------------------------------------------- 土質調査報告書
/** 柱状図の表(地層・深さ・N 値・土の種類) */
function strataTable(st: Stratum[], ids?: string[]) {
  return (
    <Tbl
      head={["深さ(GL から)", "地層", "N 値", "土の種類"]}
      num={[2]}
      ids={ids}
      rows={st.map((s) => [`${f1(s.top)}〜${f1(s.bot)} m`, s.name, s.N >= 50 ? "50 以上" : String(s.N), s.soil === "clay" ? "粘性土" : "砂質土"])}
    />
  );
}
const zBot = BOX.cover + HGT + BOX.tTop / 2 + BOX.tBot / 2; // 底版の下面の深さ

export function soilBook(): Book {
  const b: Book = { id: "soil", kind: "rep", name: "土質調査報告書", ed: "設計の前の調査(抜き書き)", from: "調査の受注者", pages: [] };
  const base1 = STRATA[STRATA.length - 1].top;
  const base2 = STRATA_RECV[STRATA_RECV.length - 1].top;
  b.pages = [
    repCover("土質調査報告書", "抜き書き", "令和 ○ 年 2 月", "△△地質株式会社(調査の受注者・架空)"),
    repToc(() => b),
    pg("1", "調査の概要", () => (
      <>
        <Tbl
          head={["項目", "内容"]}
          ids={["no1", "no2"]}
          rows={[
            ["柱状図 No.1", "箱の位置(道路の中央の付近)。この調査で掘った。深さ 17 m"],
            ["柱状図 No.2", "箱から離れた位置。近くの別の工事の、既存の調査の柱状図(参考)。深さ 23 m"],
          ]}
        />
        <LnP>調査の内容: ボーリング・標準貫入試験(1 m ごと)・孔内水位の測定・土の単位体積重量の試験(乱さない試料)。</LnP>
        <Note>柱状図は付録 1・2。地層は、深さ方向に一様として整理した。</Note>
      </>
    )),
    pg("2", "地層の構成と基盤", () => (
      <>
        <LnP>2 本の柱状図とも、上から盛土・砂質土・粘性土・砂礫(N 値 50 以上)の順。砂礫の上面を、地震の時の工学的基盤とする。</LnP>
        <Tbl
          head={["柱状図", "位置", "粘性土の厚さ", "基盤の上面"]}
          ids={["base1", "base2"]}
          rows={[
            ["No.1", "箱の位置", `${f1(STRATA[2].bot - STRATA[2].top)} m`, `GL−${f1(base1)} m`],
            ["No.2", "箱から離れた位置", `${f1(STRATA_RECV[2].bot - STRATA_RECV[2].top)} m`, `GL−${f1(base2)} m`],
          ]}
        />
        <LnP id="diff">粘性土の層は、No.2 の方へ厚くなる(谷の形の古い地形と考えられる)。箱の位置の地層は、No.1 による。</LnP>
      </>
    )),
    pg("3.1", "土の単位体積重量", () => (
      <>
        <Tbl
          head={["地層", "湿潤 γt kN/m³", "飽和 γsat kN/m³"]}
          num={[1, 2]}
          ids={["fill", "sand", "clay"]}
          rows={[
            ["盛土・砂質土(箱の周り)", String(BOX.gSoil), String(BOX.gSat)],
            ["粘性土", "16", "17"],
          ]}
        />
        <Note>箱の周りの土(盛土・砂質土)の値を、設計に使う。</Note>
      </>
    )),
    pg("3.2", "地盤の定数(基礎の下)", () => (
      <>
        <LnP>
          底版の下(GL−{f2(zBot)} m 付近)は、砂質土(N 値 {SOIL_N})。
        </LnP>
        <Tbl
          head={["項目", "値", "求め方"]}
          ids={["n", "e0"]}
          rows={[
            ["N 値", String(SOIL_N), "標準貫入試験(GL−5〜−6 m の平均)"],
            ["変形係数 E0", `${KV.E0.toLocaleString()} kN/m²`, `2,800 × N 値(N 値からの推定)`],
          ]}
        />
        <Note>地盤のばね定数は、基礎の幅に応じて、設計の側で E0 から求める。E0 = 2,800 N は N 値からの推定の式の例。</Note>
      </>
    )),
    pg("付1", "柱状図 No.1(箱の位置)", () => (
      <>
        {strataTable(STRATA, ["s1", "s2", "s3", "s4"])}
        <LnP id="gwl">孔内水位: GL−{f1(BOX.gwl)} m(掘り終えた翌朝に 1 回測った)。</LnP>
      </>
    ), "付録 1"),
    pg("付2", "柱状図 No.2(箱から離れた位置、既存の資料)", () => (
      <>
        {strataTable(STRATA_RECV, ["s1", "s2", "s3", "s4"])}
        <LnP id="gwl">孔内水位: 記録なし。</LnP>
      </>
    ), "付録 2"),
  ];
  return b;
}

// ---------------------------------------------------------------- 解析報告書(開口の周りの FEM)
export type FemEd = 1 | 2;
const FEM_SUP: Record<FemEd, T7Mode> = { 1: "fixed", 2: "spring" };
const lEnd = (SPAN - T7.fixed.lMid) / 2;
/** 第 1 版(底版の下を固定)の、開口の隅の応力(要素 200 mm) */
const FIX_OPEN = femOpen("fixed");
const fixPeakD = () =>
  dv(
    "開口の隅の要素の応力(底版の下を固定、要素 200 mm)",
    [
      String.raw`\text{開口が無い時の外面の応力}\ \dfrac{6 \times ${f2(Math.abs(FIX_OPEN.M))}}{${f2(BOX.tWall)}^2} \div 1000 = ${f3(FIX_OPEN.s0)}\ \text{N/mm²}`,
      String.raw`\text{要素 200 mm の隅}\ ${f3(FIX_OPEN.s0)} \times 1.65 = ${f3(FIX_OPEN.peak(200))}`,
    ],
    `開口の下の縁の高さの側壁の曲げ ${f2(Math.abs(FIX_OPEN.M))} kN·m(底版の下を固定、ケース 1)。固定すると、側壁の開口の高さの曲げが小さくなり、隅の値も小さい。数値は説明のための例。`,
  );

/** モデルの図: 右の側壁の 6 m の区間と、開口・要素の分け方 */
function MeshFig() {
  const K = 70;
  const wH = SEC.yT - SEC.yB;
  const ox = 30;
  const oy = 26;
  const W = OPEN.seg * K + 60;
  const Hh = wH * K + 70;
  const cz = OPEN.seg / 2;
  const opY = SITE.pipe.y - SEC.yB;
  const X = (z: number) => ox + z * K;
  const Y = (y: number) => oy + (wH - y) * K;
  const h = FEM_MESH.recv / 1000;
  // 要素の線は、開口の縁から 200 mm ごと(開口の縁が要素の境になる)
  const lines = (a0: number, len: number) => {
    const out: number[] = [];
    for (let v = a0 - Math.floor(a0 / h + 1e-9) * h; v < len - 1e-9; v += h) if (v > 1e-9) out.push(v);
    return out;
  };
  const xs = lines(cz - OPEN.w / 2, OPEN.seg);
  const ys = lines(opY - OPEN.h / 2, wH);
  return (
    <svg viewBox={`0 0 ${W} ${Hh}`} className="mt-2 block h-auto w-full max-w-[520px]" role="img" aria-label="モデルの範囲と要素の分け方">
      <rect x={X(0)} y={Y(wH)} width={OPEN.seg * K} height={wH * K} fill="#f1f5f9" stroke="#0f172a" strokeWidth={1.5} />
      <g stroke="#94a3b8" strokeWidth={0.6} pointerEvents="none">
        {xs.map((z) => (
          <line key={`x${z}`} x1={X(z)} x2={X(z)} y1={Y(wH)} y2={Y(0)} />
        ))}
        {ys.map((y) => (
          <line key={`y${y}`} x1={X(0)} x2={X(OPEN.seg)} y1={Y(y)} y2={Y(y)} />
        ))}
      </g>
      <rect x={X(cz - OPEN.w / 2)} y={Y(opY + OPEN.h / 2)} width={OPEN.w * K} height={OPEN.h * K} fill="white" stroke="#0f172a" strokeWidth={1.5} />
      <text x={X(cz)} y={Y(opY) + 4} fontSize={11} textAnchor="middle" fill="#334155">
        開口
      </text>
      <text x={X(0)} y={Y(wH) - 8} fontSize={11.5} fill="#334155">
        右の側壁(外から見る)延長 {f1(OPEN.seg)} m の区間
      </text>
      <text x={X(0)} y={Y(0) + 18} fontSize={11.5} fill="#334155">
        要素 {FEM_MESH.recv} mm の四角形(一様)。開口 {OPEN.w * 1000} × {OPEN.h * 1000} mm
      </text>
      <text x={X(0)} y={Y(0) + 36} fontSize={11.5} fill="#334155">
        頂版・底版・左の側壁も、同じ寸法の要素で分けた(図は省略)
      </text>
    </svg>
  );
}
/** 境界条件の図: 底版の下の支え方 */
function SupportFig({ ed }: { ed: FemEd }) {
  const K = 70;
  const ox = 40;
  const oy = 20;
  const X = (x: number) => ox + (x - SEC.xL) * K;
  const Y = (y: number) => oy + (SEC.yT - y) * K;
  const W = (SEC.xR - SEC.xL) * K + 80;
  const Hh = (SEC.yT - SEC.yB) * K + 70;
  const n = 12;
  const yb = Y(SEC.yB);
  return (
    <svg viewBox={`0 0 ${W} ${Hh}`} className="mt-2 block h-auto w-full max-w-[360px]" role="img" aria-label="底版の下の支え方">
      <rect x={X(SEC.xL)} y={Y(SEC.yT)} width={(SEC.xR - SEC.xL) * K} height={(SEC.yT - SEC.yB) * K} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
      <rect x={X(SEC.xiL)} y={Y(SEC.yiT)} width={(SEC.xiR - SEC.xiL) * K} height={(SEC.yiT - SEC.yiB) * K} fill="white" stroke="#0f172a" strokeWidth={1.5} />
      {Array.from({ length: n + 1 }, (_, i) => {
        const x = X(SEC.xL) + ((SEC.xR - SEC.xL) * K * i) / n;
        return ed === 1 ? (
          <g key={i} stroke="#0f172a" fill="none">
            <polygon points={`${x},${yb} ${x - 6},${yb + 11} ${x + 6},${yb + 11}`} fill="white" />
            <line x1={x - 8} x2={x + 8} y1={yb + 14} y2={yb + 14} />
          </g>
        ) : (
          <polyline key={i} points={`${x},${yb} ${x},${yb + 3} ${x - 4},${yb + 6} ${x + 4},${yb + 10} ${x - 4},${yb + 14} ${x},${yb + 17} ${x},${yb + 20}`} stroke="#0f172a" fill="none" />
        );
      })}
      <text x={W / 2} y={Hh - 8} fontSize={11.5} textAnchor="middle" fill="#334155">
        {ed === 1 ? "底版の下面の節点: 鉛直・水平とも固定" : "底版の下面の節点: 鉛直のばね(地盤)"}
      </text>
    </svg>
  );
}

export function femBook(ed: FemEd): Book {
  const m = FEM_SUP[ed];
  const s = ed === 1 ? T7.fixed : T7.spring;
  const open = ed === 1 ? FIX_OPEN : femOpen("spring");
  const p200 = open.peak(200);
  const peakHow = ed === 1 ? fixPeakD() : peakD(200);
  const okOpen = p200 <= T8.ft;
  const b: Book = {
    id: `fem${ed}`,
    kind: "rep",
    name: "解析報告書(開口の周りの FEM)",
    ed: ed === 1 ? "第 1 版" : "第 2 版(解き直し)",
    from: "受注者(設計)",
    pages: [],
  };
  b.pages = [
    repCover("解析報告書", `開口の周りの FEM、${ed === 1 ? "第 1 版" : "第 2 版(解き直し)"}`, ed === 1 ? "令和 ○ 年 8 月" : "令和 ○ 年 9 月", "○○設計株式会社(受注者・架空)"),
    repToc(() => b),
    pg("1", "目的と範囲", () => (
      <>
        <LnP id="aim">右の側壁の管の箱抜き({OPEN.w * 1000} × {OPEN.h * 1000} mm)の周りの応力を求め、開口の補強の要・不要を決める。あわせて、箱の全体の断面力を、骨組の計算書(第 2 回の提出)と比べる。</LnP>
        <LnP>範囲: 箱の延長のうち、開口を中央に含む {f1(OPEN.seg)} m の区間。頂版・側壁・底版を板の要素で表す。</LnP>
        {ed === 2 && <LnP id="redo">第 1 版の境界条件(底版の下を固定)について指摘を受け、底版の下を地盤のばねに改めて解き直した。</LnP>}
      </>
    )),
    pg("2.1", "解析のモデル", () => (
      <>
        <LnP>線形弾性の板(シェル)の要素。コンクリートのヤング係数 Ec = {(BOX.Ec / 1e7).toFixed(1)} × 10⁷ kN/m²、ポアソン比 0.2。ひび割れによる剛性の低下は考えない。</LnP>
        <MeshFig />
        <Note>延長の向きの両端は、箱が続くとして、対称の条件とした。</Note>
      </>
    )),
    pg("2.2", "要素の寸法", () => (
      <>
        <LnP id="size">要素の寸法: 全域で {T8.recvMesh} mm の四角形(一様)。</LnP>
        <LnP>開口の隅の要素も、同じ寸法とした。</LnP>
      </>
    )),
    pg("2.3", "荷重", () => (
      <>
        <LnP id="case">荷重は、設計計算書(第 2 回の提出)のケース 1(地下水位 GL−{f1(BOX.gwl)} m)と同じとする。</LnP>
        <Tbl
          head={["荷重", "値"]}
          num={[1]}
          rows={[
            ["頂版の上から(土・活荷重・自重)", `${f2(T7.ld.top)} kN/m²`],
            ["側壁の土圧・水圧(上の端 〜 下の端)", `${f2(T7.ld.pTop)} 〜 ${f2(T7.ld.pBot)} kN/m²`],
            ["底版の下の水圧(上向き)", `${f2(T7.ld.uBot)} kN/m²`],
            ["自重", `鉄筋コンクリート ${BOX.gConc} kN/m³`],
          ]}
        />
      </>
    )),
    pg("2.4", "境界条件", () => (
      <>
        {ed === 1 ? (
          <LnP id="bc">底版の下: 下面の節点を全部固定(鉛直・水平)。</LnP>
        ) : (
          <LnP id="bc">
            底版の下: 下面の節点を、鉛直の地盤のばねで支える。ばね定数 kv = <V how={kvD()}>{Math.round(KV.kv).toLocaleString()}</V> kN/m³(土質調査報告書 3.2 の E0 = {KV.E0.toLocaleString()} kN/m² から)。水平は 1 点で止める。
          </LnP>
        )}
        <SupportFig ed={ed} />
        <LnP>側面の土・水の圧力は、荷重として入れる(2.3)。</LnP>
      </>
    )),
    pg("4.1", "変形", () => (
      <>
        <LnP id="settle">
          底版の中央の沈下: {ed === 1 ? "0 mm(固定)" : <><V how={settleD()}>{f1(T7.spring.settle * 1000)}</V> mm</>}。
        </LnP>
      </>
    )),
    pg("4.2", "頂版・側壁の断面力", () => (
      <>
        <Tbl
          head={["位置", "曲げ kN·m"]}
          num={[1]}
          ids={["top", "wall", "open"]}
          rows={[
            ["頂版の中央", <V key="t" how={supMember(m, "top")}>{f2(s.topMid)}</V>],
            ["側壁の中央", <V key="w" how={supMember(m, "wall")}>{f2(s.wallMid)}</V>],
            ["右の側壁、開口の下の縁の高さ(開口から離れた断面)", f2(open.M)],
          ]}
        />
        <Note>奥行き 1 m あたり。正 = 内側が引っ張られる、負 = 外側が引っ張られる。ケース 1。</Note>
      </>
    )),
    pg("4.3", "底版の断面力と反力", () => (
      <>
        <Tbl
          head={["位置", "曲げ kN·m", "地盤の反力の合計 kN"]}
          num={[1, 2]}
          ids={["end", "mid"]}
          rows={[
            [`端(壁側 ${f2(lEnd)} m)`, <V key="e" how={supM(m, "end")}>{f2(s.end)}</V>, <V key="ef" how={supForce(m, "end")}>{f1(s.fEnd)}</V>],
            [`中央・真ん中(${f2(s.lMid)} m)`, <V key="m" how={supM(m, "mid")}>{f2(s.mid)}</V>, <V key="mf" how={supForce(m, "mid")}>{f1(s.fMid)}</V>],
          ]}
        />
        <Note>
          奥行き 1 m あたり。反力は水圧を除いた地盤の力で、+ = 上向き。端の反力は左右それぞれの値。曲げの「端」は隅の節点の値。合計 2 × {f1(s.fEnd)} + ({f1(s.fMid)}) = {f1(2 * s.fEnd + s.fMid)} kN。
        </Note>
      </>
    )),
    ...(ed === 1
      ? [
          pg("5.1", "底版", () => (
            <>
              <LnP id="mid">
                FEM の底版の中央の曲げは <V how={supM("fixed", "mid")}>{f2(T7.fixed.mid)}</V> kN·m で、ほぼ 0 である。設計計算書の骨組(地盤の反力を一様に与えた)の <V how={supM("uniform", "mid")}>{f2(T7.uni.mid)}</V> kN·m は、安全側に過ぎる。
              </LnP>
              <LnP id="prop">
                底版の内側の主鉄筋を、D{T7.bar.d}@{T7.bar.s} から最小の D{T7.plan.d}@{T7.plan.s} に減らすことを提案する。
              </LnP>
            </>
          )),
          pg("5.2", "開口の周り", () => (
            <>
              <LnP id="peak">
                開口の隅の最大の応力 <V how={peakHow}>{f2(p200)}</V> N/mm² {okOpen ? "≦" : ">"} 引張の強さ ft <V how={ftD()}>{f2(T8.ft)}</V> N/mm²
              </LnP>
              <LnP id="judge">{okOpen ? "→ ひび割れは生じない。開口の補強は不要とする。" : "→ 開口の補強が要る。"}</LnP>
            </>
          )),
        ]
      : [
          pg("5.1", "開口の周りの照査", () => (
            <>
              <LnP id="peak">
                開口の隅の最大の応力 <V how={peakHow}>{f2(p200)}</V> N/mm² {okOpen ? "≦" : ">"} 引張の強さ ft <V how={ftD()}>{f2(T8.ft)}</V> N/mm²
              </LnP>
              <LnP id="judge">{okOpen ? "→ ひび割れは生じない。開口の補強は不要とする(配筋図 S-12)。" : "→ 開口の補強が要る。"}</LnP>
            </>
          )),
          pg("5.2", "底版", () => (
            <>
              <LnP id="mid">
                底版の中央の曲げは <V how={supM("spring", "mid")}>{f2(T7.spring.mid)}</V> kN·m で、設計計算書の骨組の <V how={supM("uniform", "mid")}>{f2(T7.uni.mid)}</V> kN·m とほぼ同じ。底版の鉄筋は、設計計算書のとおりとする。
              </LnP>
            </>
          )),
        ]),
  ];
  return b;
}

// ---------------------------------------------------------------- 解析報告書(地震の時)
export function quakeBook(): Book {
  const g = T9.far;
  const b: Book = { id: "quake", kind: "rep", name: "解析報告書(地震の時)", ed: "第 1 版(抜き書き)", from: "受注者(設計)", pages: [] };
  b.pages = [
    repCover("解析報告書", "地震の時、応答変位法。抜き書き", "令和 ○ 年 9 月", "○○設計株式会社(受注者・架空)"),
    repToc(() => b),
    pg("1", "目的と方法", () => (
      <>
        <LnP>地震の時(レベル 1 相当、例)の箱の断面力を、応答変位法で求めて照査する。</LnP>
        <LnP>地盤の変位: 深さ z の変位 u(z) = u0 cos(πz / 2H)。H = 基盤の上面の深さ、u0 = 地表の変位 =(2/π²)Sv Ts。</LnP>
        <LnP>基盤の速度の応答 Sv = {SV} m/s(例)。箱は、上の面と下の面の地盤の変位の差だけ、横に押し曲げられる。</LnP>
      </>
    )),
    pg("2.1", "地盤の条件", () => (
      <>
        <LnP id="strata">
          地層: 柱状図 No.2 による(土質調査報告書 付録 2)。基盤(N 値 50 以上)の上面 GL−{f1(g.H)} m。
        </LnP>
        <Tbl
          head={["地層", "厚さ m", "N 値", "Vs m/s", "厚さ ÷ Vs"]}
          num={[1, 2, 3, 4]}
          rows={g.terms.map((x) => [x.s.name, f1(x.h), String(x.s.N), f1(x.vs), x.r.toFixed(4)])}
        />
        <LnP id="why">No.1 より地表の変位が大きく、安全側の設定とした。</LnP>
        <Note>Vs は N 値からの換算(粘性土 100 N^(1/3)、砂質土 80 N^(1/3)、例の形)。</Note>
      </>
    )),
    pg("2.2", "地盤の固有周期と地表の変位", () => (
      <>
        <LnP id="ts">
          固有周期 Ts = 4 Σ(厚さ ÷ Vs)= <V how={quakeTs("far")}>{f3(g.Ts)}</V> s
        </LnP>
        <LnP id="u0">
          地表の変位 u0 = <V how={quakeU0("far")}>{f1(g.u0 * 1000)}</V> mm
        </LnP>
      </>
    )),
    pg("3", "箱の位置の地盤の変位", () => (
      <>
        <Tbl
          head={["位置", "深さ", "変位 mm"]}
          num={[2]}
          ids={["top", "bot", "du"]}
          rows={[
            ["箱の上の面", `GL−${f2(g.zT)} m`, <V key="t" how={quakeDu("far", "top")}>{f2(g.uT * 1000)}</V>],
            ["箱の下の面", `GL−${f2(g.zB)} m`, <V key="b" how={quakeDu("far", "bot")}>{f2(g.uB * 1000)}</V>],
            [<b key="d">上と下の差</b>, "", <b key="v"><V how={quakeDu("far")}>{f2(g.du * 1000)}</V></b>],
          ]}
        />
        <LnP>この差を、地盤のばねを介して、箱の骨組に強制変位として与える。</LnP>
      </>
    )),
    pg("4", "断面力と照査", () => (
      <>
        <LnP>3 の変位の差による断面力に、常時の断面力を加えて照査した。許容応力度は地震の時の割増し(1.5 倍、例)。</LnP>
        <LnP id="judge">すべての照査位置で、許容応力度以下である(照査の表は、この抜き書きでは省く)。</LnP>
      </>
    )),
  ];
  return b;
}
