// 施工計画書(仮設・土留め・排水)。施工の受注者が作る。版ごとに前提を替えて、同じ作り方で作る。
// 第 1 版 = 土留めと側壁の離れ 0.3 m(場面 10 の誤り)。第 2 版(改訂)= 離れ 1.0 m、切梁は固有値解析で OK とした(場面 11)、
// 排水は頂版を打った後に止める(場面 12)。第 3 版 = 切梁を H-250 に上げ、排水の停止を埋め戻し 0.74 m の後に直した版(場面 13)。
import { BOX, HGT, SPAN } from "../../units/boxcase.ts";
import { f1, f2 } from "../../units/caseDerive.ts";
import { FS_UPLIFT, TEMP, excWidth, strutBuckle, strutCheck, uplift } from "../../units/boxmore.ts";
import { T10, T11, T12 } from "../calc.ts";
import { eigD, excD, needD, strutD, upliftD } from "../der.ts";
import { V } from "../kit.tsx";
import { H, LnP, Note, Tbl } from "./core.tsx";
import type { Book, BookPage } from "./core.tsx";
import { repCover, repToc } from "./reports.tsx";

export type PlanEd = 1 | 2 | 3;
const ED: Record<PlanEd, { name: string; date: string }> = {
  1: { name: "第 1 版", date: "令和 ○ 年 9 月" },
  2: { name: "第 2 版(改訂)", date: "令和 ○ 年 10 月" },
  3: { name: "第 3 版", date: "令和 ○ 年 11 月" },
};
const zBot = BOX.cover + HGT + BOX.tTop / 2 + BOX.tBot / 2; // 底版の下面の深さ
const pg = (key: string, title: string, body: () => React.ReactNode): BookPage => ({ key, chap: key, title, body });

/** 仮設の断面図: 土留め(鋼矢板)・切梁・箱、離れの寸法 */
function ShoringFig({ gap }: { gap: number }) {
  const K = 52;
  const wEx = excWidth(gap);
  const pile = TEMP.depth + 3.0; // 鋼矢板の長さ(例: 掘削の底から 3 m 根入れ)
  const ox = 96;
  const oy = 34;
  const X = (x: number) => ox + x * K;
  const Y = (z: number) => oy + z * K;
  const W = X(wEx) + 150;
  const Hh = Y(pile) + 30;
  const bL = gap; // 箱の外面(左)
  const bR = gap + SPAN + BOX.tWall;
  const tW = BOX.tWall;
  const zT = BOX.cover;
  const dimY = Y(TEMP.depth) + 22;
  return (
    <svg viewBox={`0 0 ${W} ${Hh}`} className="mt-2 block h-auto w-full max-w-[520px]" role="img" aria-label="仮設の断面図">
      <line x1={X(-1.2)} x2={X(wEx + 1.2)} y1={Y(0)} y2={Y(0)} stroke="#0f172a" strokeWidth={1.4} />
      <text x={X(-1.2)} y={Y(0) - 6} fontSize={11.5} fill="#334155">
        GL
      </text>
      {/* 掘削の底 */}
      <line x1={X(0)} x2={X(wEx)} y1={Y(TEMP.depth)} y2={Y(TEMP.depth)} stroke="#8a6d3b" strokeWidth={1.4} />
      {/* 鋼矢板 */}
      <rect x={X(0) - 7} y={Y(-0.3)} width={7} height={(pile + 0.3) * K} fill="#64748b" />
      <rect x={X(wEx)} y={Y(-0.3)} width={7} height={(pile + 0.3) * K} fill="#64748b" />
      {/* 箱(完成の位置、破線) */}
      <rect x={X(bL)} y={Y(zT)} width={(bR - bL) * K} height={(zBot - zT) * K} fill="#f1f5f9" stroke="#0f172a" strokeWidth={1.2} strokeDasharray="6 4" />
      <rect x={X(bL + tW)} y={Y(zT + BOX.tTop)} width={(bR - bL - 2 * tW) * K} height={(zBot - zT - BOX.tTop - BOX.tBot) * K} fill="white" stroke="#0f172a" strokeWidth={1} strokeDasharray="6 4" />
      {/* 切梁 */}
      {TEMP.struts.map((z, i) => (
        <g key={z}>
          <rect x={X(0)} y={Y(z) - 4} width={wEx * K} height={8} fill="#0f766e" />
          <text x={X(wEx) + 12} y={Y(z) + 4} fontSize={11.5} fill="#0f766e">
            切梁 {i + 1} 段 GL−{f1(z)}
          </text>
        </g>
      ))}
      {/* 寸法 */}
      <g stroke="#475569" fill="#475569" fontSize={11.5}>
        <line x1={X(0)} x2={X(bL)} y1={dimY} y2={dimY} />
        <line x1={X(bR)} x2={X(wEx)} y1={dimY} y2={dimY} />
        <line x1={X(0)} x2={X(wEx)} y1={dimY + 22} y2={dimY + 22} />
        {[0, bL, bR, wEx].map((x) => (
          <line key={x} x1={X(x)} x2={X(x)} y1={dimY - 6} y2={dimY + 28} />
        ))}
        <text x={X(0) - 12} y={dimY + 4} textAnchor="end" stroke="none">
          離れ {gap * 1000}
        </text>
        <text x={X(wEx) + 12} y={dimY + 4} textAnchor="start" stroke="none">
          離れ {gap * 1000}
        </text>
        <text x={(X(0) + X(wEx)) / 2} y={dimY + 18} textAnchor="middle" stroke="none">
          掘削の幅 {(wEx * 1000).toLocaleString()}
        </text>
      </g>
      <text x={X(0) - 12} y={Y(pile) + 16} fontSize={11.5} fill="#334155">
        鋼矢板(例: III 型、長さ {f1(pile + 0.3)} m)
      </text>
    </svg>
  );
}

export function planBook(ed: PlanEd): Book {
  const gap = ed === 1 ? T10.gapRecv : T10.gapNeed;
  const l = excWidth(gap);
  const sec = ed === 3 ? TEMP.secFix : TEMP.sec;
  const b: Book = { id: `plan${ed}`, kind: "rep", name: "施工計画書(仮設・土留め・排水)", ed: ED[ed].name, from: "受注者(施工)", pages: [] };
  b.pages = [
    repCover("施工計画書", `仮設・土留め・排水、${ED[ed].name}`, ED[ed].date, "□□建設株式会社(施工の受注者・架空)"),
    repToc(() => b),
    pg("1", "工事の概要", () => (
      <>
        <LnP>本体: 鉄筋コンクリートのボックスカルバート(内空 {f1(BOX.bIn)} × {f1(BOX.hIn)} m、延長 12.0 m、土被り {f1(BOX.cover)} m)。設計図書(設計計算書 第 2 回の提出・図面・特記仕様書)による。</LnP>
        <LnP>仮設: 鋼矢板の土留めと切梁で掘削し、掘削の中の地下水はポンプで排水する。道路は片側ずつ通行を切り替える。</LnP>
        {ed > 1 && <LnP id="rev">{ed === 2 ? "第 1 版への指摘(土留めと側壁の離れ)により、3.1・4・5.2 を改訂した。" : "第 2 版への指摘(切梁の照査・排水の停止の時期)により、5.2・6.2 を改訂した。"}</LnP>}
      </>
    )),
    pg("3.1", "土留めの配置", () => (
      <>
        <Tbl
          head={["項目", "内容"]}
          ids={["gap", "width", "depth", "strut"]}
          rows={[
            ["土留めの壁の内面と、側壁の外面の離れ", `${f2(gap)} m(両側)`],
            [
              "掘削の幅(= 切梁の長さ)",
              <span key="w">
                <V how={excD(gap)}>{f2(l)}</V> m
              </span>,
            ],
            ["掘削の深さ", `GL−${f2(TEMP.depth)} m(底版の下面 + 均しコンクリート・基礎砕石 0.3 m)`],
            ["切梁", `${sec.name} を 2 段(GL−${f1(TEMP.struts[0])}・−${f1(TEMP.struts[1])} m)、水平の間隔 ${f1(TEMP.spacing)} m、中間杭なし`],
          ]}
        />
        <ShoringFig gap={gap} />
        <Note>寸法は mm。箱は完成の位置(破線)。2 段目の切梁は、側壁を造る前に、底版の上に受け替えて外す(4 の ③)。{ed === 1 ? "掘削の幅を最小にして、土留め・切梁・残土を減らした。" : "離れは、側壁の外の作業の幅(4)とした。"}</Note>
      </>
    )),
    pg("4", "施工の手順", () => (
      <>
        <LnP>① 土留め(鋼矢板)の打ち込み</LnP>
        <LnP>② 掘削と、切梁の取り付け(上から順に 2 段)</LnP>
        <LnP>③ 基礎砕石・均しコンクリート、底版の鉄筋とコンクリート。2 段目の切梁を、底版の上の受け台に受け替える</LnP>
        <LnP>④ 側壁・頂版の鉄筋と、内・外の型枠。コンクリート</LnP>
        <LnP id="s5">⑤ 外側の型枠を外し、側壁の外面の防水</LnP>
        <LnP id="s6">⑥ 埋め戻し(30 cm ごとに締め固め、左右を同じ高さで)。埋め戻しに合わせて、下の段から切梁を外す</LnP>
        {ed > 1 && (
          <LnP id="work">
            側壁の外の作業の幅: {T10.need.map((n) => `${n.name} ${f1(n.w)} m`).join("・")}、合計 {f1(T10.need.reduce((a, n) => a + n.w, 0))} m。離れ(3.1)は、この幅とした。
          </LnP>
        )}
      </>
    )),
    pg("5.1", "土留めの計算(要約)", () => (
      <>
        <LnP>土留めの壁は、掘削の段階ごとに、弾塑性の地盤の上の梁として計算した(計算書は別冊)。</LnP>
        <LnP id="N">切梁 1 本の軸力の最大 N = {TEMP.N} kN(水平の間隔 {f1(TEMP.spacing)} m)。2 段とも、この値で照査する。</LnP>
        <Note>軸力は説明のための例の値。</Note>
      </>
    )),
    pg("5.2", "切梁の照査", () => {
      if (ed === 1)
        return (
          <>
            <LnP>
              {sec.name}、長さ(座屈の長さ)<V how={excD(gap)}>{f2(l)}</V> m、軸力 {TEMP.N} kN。
            </LnP>
            <LnP id="check">
              許容応力度で照査: σ / σca の割合 <V how={strutD(l)}>{f2(strutCheck(l).ratio)}</V> ≦ 1 → OK
            </LnP>
            <Note>σca = 道路橋の柱の耐荷力の曲線 ÷ 安全率 1.7 × 仮設の割増し 1.5(例)。</Note>
          </>
        );
      if (ed === 2)
        return (
          <>
            <LnP>
              {sec.name}、長さ <V how={excD(gap)}>{f2(l)}</V> m、軸力 {TEMP.N} kN(水平の間隔 {f1(TEMP.spacing)} m)。
            </LnP>
            <LnP id="eig">解析: 座屈の固有値解析(はり要素、まっすぐな部材、両端ピン)。</LnP>
            <LnP id="judge">
              1 次の固有値 <V how={eigD()}>{f2(strutBuckle(l).fEig)}</V> ≧ <V how={needD()}>{f2(T11.need)}</V>(= 安全率 1.7 ÷ 仮設の割増し 1.5)→ OK
            </LnP>
            <Note>部材は第 1 版と同じ。長さが延びたので、照査の方法を見直した。</Note>
          </>
        );
      return (
        <>
          <LnP id="fix">
            第 2 版への指摘により、部材を {sec.name} に上げた。長さ <V how={excD(gap)}>{f2(l)}</V> m、軸力 {TEMP.N} kN。
          </LnP>
          <LnP id="check">
            許容応力度で照査: 割合 <V how={strutD(l, sec)}>{f2(strutCheck(l, TEMP.N, sec).ratio)}</V> ≦ 1 → OK
          </LnP>
          <Note>σca = 道路橋の柱の耐荷力の曲線 ÷ 安全率 1.7 × 仮設の割増し 1.5(例)。</Note>
        </>
      );
    }),
    pg("6.1", "排水の方法", () => (
      <>
        <LnP>掘削の底の隅に釜場を設け、水中ポンプで排水する。地下水位を、掘削の底(GL−{f2(TEMP.depth)} m)より下に保つ。</LnP>
        <LnP>設計の地下水位: GL−{f1(BOX.gwl)} m(設計計算書 1.3)。</LnP>
      </>
    )),
    pg("6.2", "排水の期間", () =>
      ed < 3 ? (
        <>
          <LnP id="stop">排水の停止: 頂版のコンクリートを打った後(ポンプの費用を減らす)。</LnP>
          <LnP id="fs">浮き上がり: 設計計算書(第 2 回の提出)7.1 による(安全率 {f2(T12.done.Fs)})。</LnP>
        </>
      ) : (
        <>
          <LnP id="stop">
            排水の停止: 頂版の上を {f2(T12.hb)} m 以上埋め戻した後。それまで排水を続ける(地下水位 GL−{f1(BOX.gwl)} m の前提)。
          </LnP>
          <H>施工の段階ごとの浮き上がりの安全率(内空は空)</H>
          <Tbl
            head={["段階", "上の土", "安全率"]}
            num={[2]}
            ids={["top", "hb", "done"]}
            rows={[
              ["頂版を打った後", "0 m", <V key="a" how={upliftD(0, false, undefined, "上の土 0 m")}>{f2(T12.open.Fs)}</V>],
              ["埋め戻しの途中", `${f2(T12.hb)} m`, <V key="b" how={upliftD(T12.hb, false, undefined, `上の土 ${f2(T12.hb)} m`)}>{f2(uplift(T12.hb, false).Fs)}</V>],
              ["埋め戻しの完了", `${f2(BOX.cover)} m`, <V key="c" how={upliftD(true, false, undefined, "完成")}>{f2(T12.done.Fs)}</V>],
            ]}
          />
          <LnP id="fs">必要な安全率 {FS_UPLIFT} を満たす厚さで、排水を止める。</LnP>
        </>
      ),
    ),
    pg("7", "埋め戻し", () => (
      <>
        <LnP>材料は、特記仕様書 2.3 の現場の発生土(礫まじりの砂質土)。厚さ 30 cm ごとに締め固め、左右の側壁を同じ高さで進める。</LnP>
        <LnP>頂版の上の 1 層目は、小型の締固めの機械で行う。</LnP>
      </>
    )),
  ];
  return b;
}
