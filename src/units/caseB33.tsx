// B3-3 の案件の図: 開口の周りの FEM の解析報告書で、底版の下の支え方(境界条件)と、その根拠・結果への効き方を確かめる
import { BOX, SPAN, boxFrame } from "./boxcase.ts";
import { DocTable } from "./boxKit.tsx";
import { Loc, ReviewFig, Sheet, SheetLine } from "./caseKit.tsx";
import type { CheckItem, PageCtx, Step } from "./caseKit.tsx";
import { KV, SOIL_N, STRATA, boxSupport, femOpen } from "./boxmore.ts";
import { f1, f2 } from "./caseDerive.ts";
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

/** 受け取った報告書(底版の下を固定)と、直した報告書(地盤のばね)。荷重はケース 1 */
const SR = boxSupport("fixed");
const SF = boxSupport("spring");
/** 比べる骨組: 計算書 3 章(B2 で直した物、地盤反力は等分布) */
const CALC = boxFrame({});
const at = (m: { at: (x: number) => { M: number }; len: number }, x: number) =>
  m.at(x).M;
const vals = (r: {
  members: { at: (x: number) => { M: number }; len: number }[];
}) => ({
  mid: at(r.members[0], SPAN / 2),
  cor: at(r.members[0], 0),
});
const VR = vals(SR);
const VF = vals(SF);
const VC = vals(CALC);
/** 地盤が押し返す力(水圧を除く、kN/m²)の最大・最小・中央 */
const ground = (r: ReturnType<typeof boxSupport>) => {
  const g = r.pressure.map((p) => p.p - r.ld.uBot);
  return {
    max: Math.max(...g),
    min: Math.min(...g),
    mid: g[Math.floor(g.length / 2)],
    avg: r.ground,
  };
};
const GR = ground(SR);
const GF = ground(SF);
/** 底版の下の地層(柱状図 No.1) */
const Z_BASE = BOX.cover + BOX.tTop + BOX.hIn + BOX.tBot;
const BASE = STRATA.find((s) => s.top <= Z_BASE && s.bot > Z_BASE)!;
/** 開口の下の縁の高さの側壁の曲げ(B3-1 の帯の曲げのもと) */
const WR = Math.abs(femOpen("fixed").M);
const WF = Math.abs(femOpen("spring").M);

/** 大きさ(絶対値)の差の割合 */
const pct = (a: number, b: number) =>
  `${(((Math.abs(a) - Math.abs(b)) / Math.abs(b)) * 100).toFixed(1)} %`;
const L = {
  sup: (fx: boolean) =>
    ({
      view: "front",
      layers: LAY,
      extra: { springs: fx ? "spring" : "fixed" },
    }) as Partial<Focus>,
  mid: (fx: boolean) =>
    ({
      view: "front",
      layers: LAY,
      extra: { springs: fx ? "spring" : "fixed" },
      points: [{ at: [SPAN / 2, 0], text: `FEM ${f2(fx ? VF.mid : VR.mid)}` }],
    }) as Partial<Focus>,
  ground: (fx: boolean) =>
    ({
      view: "front",
      layers: LAY,
      extra: { springs: fx ? "spring" : "fixed" },
      points: [{ at: [SPAN / 2, 0] }, { at: [0, 0] }, { at: [SPAN, 0] }],
    }) as Partial<Focus>,
};

const step1: Step = {
  name: "支え方と根拠",
  caption: "解析報告書 2.4 の境界条件と、土質調査の値",
  intro: (
    <>
      箱は地盤の上に置かれ、地盤は押されると少し沈む。
      <b>支え方は、実物の支えを表しているか</b>
      、支えの値(ばね)が調査の結果とつながっているかを確かめる。支えを硬くしすぎると、曲がるはずの部材が曲がらない。
    </>
  ),
  focus: (calc) => L.sup(calc === "fixed") as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    return (
      <>
        <Sheet
          doc="解析報告書(開口の周りの FEM)"
          chap="2.4"
          title="境界条件"
          page="2-5"
        >
          <SheetLine mark={look === 0} bad={!fx && opened[0]}>
            底版の下:{" "}
            <Loc
              O={O}
              id="sup"
              v={
                fx
                  ? "鉛直は地盤のばね、水平は 1 点だけ止める"
                  : "下面の節点を全部固定(鉛直・水平)"
              }
              loc={L.sup(fx)}
            />
            。
          </SheetLine>
          {fx ? (
            <SheetLine mark={look === 1}>
              ばね定数 kv = E0/0.3 ×(Bv/0.3)^(−3/4) = {KV.E0.toLocaleString()}
              /0.3 ×(
              {KV.Bv.toFixed(2)}/0.3)^(−3/4) ={" "}
              <b>{Math.round(KV.kv).toLocaleString()}</b> kN/m³(E0 は計算書
              2.1・土質調査報告書から。Bv = 底版の幅)
            </SheetLine>
          ) : (
            !fx &&
            opened[1] && (
              <SheetLine bad>
                地盤の性質(N 値・変形係数)が、モデルのどこにも使われていない
              </SheetLine>
            )
          )}
          <SheetLine>
            側面の土・水の圧力は荷重として入れる(計算書 2.3 と同じ、ケース 1)。
          </SheetLine>
        </Sheet>
        <div className="mt-2">
          <Sheet
            doc="土質調査報告書"
            chap="3.2"
            title="地盤の定数(抜き書き)"
            page="3-4"
          >
            <SheetLine mark={look === 1}>
              底版の下(GL−{Z_BASE.toFixed(2)} m)は{BASE.name}、N = {SOIL_N}
              、変形係数 E0 = 2,800 N = {KV.E0.toLocaleString()} kN/m²
            </SheetLine>
          </Sheet>
        </div>
      </>
    );
  },
  items: [
    {
      q: <>底版の下の支え方は、実物(地盤の上に置いた箱)を表しているか。</>,
      look: <>報告書 2.4 の底版の下の境界条件と、左の列の支えの絵。</>,
      loc: L.sup(false),
      recv: [
        "ng",
        <>
          下面を全部固定すると、地盤が<b>少しも沈まない</b>
          ことになり、底版が曲がれない。地盤のばねで支えさせる(水平は荷重が左右で釣り合うので
          1 点だけ止める)。
        </>,
      ],
      fixed: [
        "ok",
        <>鉛直を地盤のばねで支え、中央の沈下は {f1(SF.settle! * 1000)} mm。</>,
      ],
    },
    {
      q: <>支えの値(ばね定数)は、調査の結果から出ているか。</>,
      look: <>報告書 2.4 と、土質調査報告書 3.2 の底版の下の地盤。</>,
      loc: L.sup(true),
      recv: [
        "ng",
        <>
          固定なので、地盤の値が使われていない。底版の下の{BASE.name}(N ={" "}
          {SOIL_N}、
          <a href="#B1-3" className="font-bold text-comp underline">
            B1-3
          </a>
          )の変形係数からばね定数を出させる。
        </>,
      ],
      fixed: [
        "ok",
        <>
          E0 = {KV.E0.toLocaleString()} から kv ={" "}
          {Math.round(KV.kv).toLocaleString()} kN/m³。計算書 2.1
          の地盤の値と同じ出典。
        </>,
      ],
    },
  ] as CheckItem[],
};

const step2: Step = {
  name: "支え方で何が変わるか",
  caption: "解析報告書 3 章の底版の曲げと地盤の反力、計算書 3.6 との比較",
  intro: (
    <>
      支え方の誤りは、<b>支えの近くの部材の曲げ</b>と<b>反力の分布</b>
      に出る。計算書の骨組(地盤反力を等分布にした物)と並べ、反力に地盤が引っ張る(負の)所が無いかを見る。
    </>
  ),
  focus: (calc) => L.mid(calc === "fixed") as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    const V = fx ? VF : VR;
    const G = fx ? GF : GR;
    return (
      <>
        <Sheet
          doc="解析報告書(開口の周りの FEM)"
          chap="3.3"
          title="底版の曲げと地盤の反力(開口から離れた断面、ケース 1)"
          page="3-5"
        >
          <DocTable
            head={["量", "FEM", "計算書 3.6"]}
            rows={[
              [
                <Loc
                  O={O}
                  id="mid"
                  v="底版の中央の曲げ kN·m/m"
                  loc={L.mid(fx)}
                />,
                f2(V.mid),
                f2(VC.mid),
              ],
              ["底版の端(隅)の曲げ kN·m/m", f2(V.cor), f2(VC.cor)],
              [
                <Loc
                  O={O}
                  id="grd"
                  v="地盤の反力 kN/m²(水圧を除く)"
                  loc={L.ground(fx)}
                />,
                `中央 ${f2(G.mid)}・最大 ${f1(G.max)}・最小 ${f1(G.min)}`,
                `${f2(G.avg)}(等分布)`,
              ],
            ]}
            mark={look === 0 ? [0, 1] : look === 1 ? [2] : []}
            bad={
              !fx ? [...(opened[0] ? [0] : []), ...(opened[1] ? [2] : [])] : []
            }
          />
          <SheetLine mark={look === 1}>
            反力の合計 = {f2(G.avg)} × {SPAN.toFixed(2)} = {f1(G.avg * SPAN)}{" "}
            kN/m(荷重の合計と釣り合う)
          </SheetLine>
          <p className="mt-1 text-[11.5px] text-slate-600">
            左の列の紫の丸の札が、FEM の底版の中央の値。
          </p>
        </Sheet>
      </>
    );
  },
  items: [
    {
      q: (
        <>
          底版の曲げは、計算書の骨組と大きく違わないか。違うなら理由が説明できるか。
        </>
      ),
      look: <>報告書 3.3 の表の、底版の中央・端の曲げ(FEM と計算書 3.6)。</>,
      loc: L.mid(false),
      recv: [
        "ng",
        <>
          中央 {f2(VR.mid)}(計算書 {f2(VC.mid)})・端 {f2(VR.cor)}({f2(VC.cor)}
          )。固定で底版が曲がれず、<b>正の曲げがほぼ 0</b>
          。この値で照査すると危険側。側壁の下の方の曲げも小さくなり({f2(WR)} ↔
          ばね {f2(WF)})、B3-1 の帯の曲げが目安の 0.11 倍になった原因。
        </>,
      ],
      fixed: [
        "ok",
        <>
          中央 {f2(VF.mid)}・端 {f2(VF.cor)} で、計算書との差は{" "}
          {pct(VF.mid, VC.mid)}・{pct(VF.cor, VC.cor)}
          。ばねで中央が少し沈み、反力が端へ寄る分だけ中央の曲げが小さい。
        </>,
      ],
    },
    {
      q: <>地盤の反力の分布は、地盤が出せる力か(引っ張っていないか)。</>,
      look: <>報告書 3.3 の表の、地盤の反力の行と合計の行。</>,
      loc: L.ground(false),
      recv: [
        "ng",
        <>
          合計は釣り合うが、中央が {f2(GR.mid)}(地盤が<b>引っ張る</b>
          )、端の節点に {f1(GR.max)}・{f1(GR.min)}{" "}
          の集中。地盤は引っ張れないので、支え方が実物と違う印。合計の釣り合いだけでは、この誤りは見つからない。
        </>,
      ],
      fixed: [
        "ok",
        <>
          {f1(GF.min)}〜{f1(GF.max)} kN/m²
          で全部が押す向き。端が少し大きい(底版がたわむため)。
        </>,
      ],
    },
  ] as CheckItem[],
};

export function SupportFig() {
  return (
    <ReviewFig
      n="B3.3-1"
      id="b33"
      title="FEM の支え方(境界条件)を、実物・調査・計算書の骨組と照らして確かめる"
      caption={`案件の架空の解析報告書(B3-1 と同じ FEM)の、開口から離れた断面の値。底版を ${SR.pressure.length - 1} に分けた骨組で、支え方を変えて解いた値(奥行き 1 m あたり、ケース 1)。地盤のばね定数の式と変形係数は例。`}
      steps={[step1, step2]}
      names={NAMES}
    />
  );
}

/** 地図(#B)の行の文 */
export const SEE_B33 = `底版の下を固定にして、地盤のばねにしていない。底版の中央の曲げが ${f2(VR.mid)}(計算書 ${f2(VC.mid)})になり、地盤の反力に引張(中央 ${f2(GR.mid)})が出る。`;

/** 学習項目 1 の、見つかったことの表(値は計算から) */
export const FIND_B33: string[][] = [
  [
    "支え方と根拠",
    "解析報告書 2.4",
    "土質調査報告書 3.2",
    `底版の下を全部固定。地盤の値が使われていない(ばね定数 kv = ${Math.round(KV.kv).toLocaleString()} kN/m³ で支えさせる)`,
  ],
  [
    "支え方で何が変わるか",
    "解析報告書 3.3",
    "計算書 3.6",
    `底版の中央の曲げ ${f2(VR.mid)}(計算書 ${f2(VC.mid)})。反力の合計は釣り合うが、中央に引張 ${f2(GR.mid)}`,
  ],
];
