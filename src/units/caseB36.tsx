// B3-6 の案件の図: 仮設の切梁の座屈の検討書で、固有値の倍率を何と比べたかと、初期不整を入れた解析の前提を確かめる
import { SEC } from "./boxcase.ts";
import { DocTable } from "./boxKit.tsx";
import { Loc, ReviewFig, Sheet, SheetLine } from "./caseKit.tsx";
import type { CheckItem, PageCtx, Step } from "./caseKit.tsx";
import {
  STRUT_NEED,
  TEMP,
  excWidth,
  strutBuckle,
  strutCheck,
} from "./boxmore.ts";
import { f2 } from "./caseDerive.ts";
import type { Focus } from "./structTypes.ts";

const NAMES = { recv: "受け取った検討書", fixed: "直した検討書" };
const LAY = {
  soil: "ghost",
  concrete: "solid",
  rebar: false,
  water: false,
  surcharge: false,
  pipe: false,
} as const;

/** 切梁の長さ(B1-4 で直した離れの掘削の幅)= 座屈の長さ(中間杭なし) */
const LEN = excWidth(TEMP.gapNeed);
const SR = TEMP.sec;
const SF = TEMP.secFix;
const BR = strutBuckle(LEN);
const BF = strutBuckle(LEN, SF);
const CR = strutCheck(LEN);
const CF = strutCheck(LEN, TEMP.N, SF);
/** 受け取った検討書の初期のたわみ L/10000 と、製作の許容の目安 L/1000(mm) */
const E_R = (LEN * 1000) / 10000;
const E_F = (LEN * 1000) / 1000;
const PR = BR.perryAt(E_R);
const PF = BR.perryAt(E_F);
const P0 = BR.perryAt(0);
const f1 = (v: number) => v.toFixed(1);

const shoring = (fx: boolean, bow: boolean) =>
  ({
    layers: LAY,
    extra: {
      open: true,
      shoring: {
        gap: TEMP.gapNeed,
        strutTone: fx ? "teal" : "red",
        ...(fx ? { secName: TEMP.secFix.name } : {}),
        ...(bow
          ? {
              bow: 0.45,
              bowText: `1 次の座屈モード: 弱軸(水平の向き)、形は誇張`,
            }
          : {}),
      },
    },
  }) as Partial<Focus>;
const L = {
  strut: (fx: boolean) =>
    ({
      ...shoring(fx, false),
      view: "front",
      points: [
        {
          at: [SEC.cx, SEC.gl - TEMP.struts[0]],
          text: `1 段目: 長さ ${f2(LEN)} m・中間杭なし`,
        },
      ],
    }) as Partial<Focus>,
  mode: (fx: boolean) =>
    ({ ...shoring(fx, true), view: "top" }) as Partial<Focus>,
};

const step1: Step = {
  name: "固有値の倍率を何と比べたか",
  caption: "切梁の座屈の検討書 3 章(固有値座屈解析と判定)",
  intro: (
    <>
      固有値座屈解析の倍率は、まっすぐで弾性のままの理想の柱の値。
      <b>座屈の形(モード)と長さ</b>
      を確かめるのに使い、耐力の判定は、初期のたわみ・残留応力を含んだ
      <b>設計曲線</b>で行う。
    </>
  ),
  focus: (calc) => L.mode(calc === "fixed") as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    return (
      <>
        <Sheet
          doc="切梁の座屈の検討書(1 段目)"
          chap="3"
          title="固有値座屈解析"
          page="3-1"
        >
          <SheetLine mark={look === 0}>
            3.1 モデル:{" "}
            <Loc
              O={O}
              id="model"
              v={`梁要素、長さ ${f2(LEN)} m、両端ピン(腹起しとの接合)`}
              loc={L.strut(fx)}
            />
            。部材 {SR.name}、軸力 {TEMP.N} kN(σ = {f2(BR.s)} N/mm²)
          </SheetLine>
          <DocTable
            head={["モード", "向き", "固有値の倍率"]}
            rows={[
              [
                1,
                <Loc
                  O={O}
                  id="mode1"
                  v="弱軸(水平にふくらむ)"
                  loc={L.mode(fx)}
                />,
                f2(BR.fEig),
              ],
              [2, "強軸(鉛直にふくらむ)", f2(BR.fEig2)],
            ]}
            mark={look === 0 ? [0] : look === 1 ? [0] : []}
          />
          {fx ? (
            <>
              <SheetLine mark={look === 1}>
                3.2 判定(設計曲線): λ = {f1(BR.weak.lam)}、σcr = {f2(CR.scr)}
                、σca = σcr/1.7 × 1.5 = {f2(CR.sca)}。σ/σca = {f2(CR.s)}/
                {f2(CR.sca)} = {f2(CR.ratio)} &gt; 1.0 で足りない
              </SheetLine>
              <SheetLine mark={look === 1}>
                → {SF.name} に上げる: λ = {f1(BF.weak.lam)}、σ/σca = {f2(CF.s)}/
                {f2(CF.sca)} = {f2(CF.ratio)} ≤ 1.0。
                {"固有値の倍率は、座屈の向き(弱軸)と長さの確かめにだけ使う"}
              </SheetLine>
            </>
          ) : (
            <SheetLine mark={look === 1} bad={opened[1]}>
              3.2 判定: 1 次の倍率 {f2(BR.fEig)} ≥ 1.7/1.5 = {f2(STRUT_NEED)}{" "}
              なので座屈しない。{SR.name} のままとする
            </SheetLine>
          )}
        </Sheet>
        {!fx && opened[1] && (
          <div className="mt-2">
            <Sheet
              project={false}
              doc="発注者のメモ"
              title="同じ切梁を、設計曲線で見ると"
              page="—"
            >
              <SheetLine mark>
                λ = {f1(BR.weak.lam)}: 固有値の σe = {f2(BR.weak.se)}
                、設計曲線の σcr = {f2(CR.scr)} N/mm²。倍率は {f2(BR.fEig)} と{" "}
                {f2(BR.fCurve)}。要る {f2(STRUT_NEED)} に足りない(σ/σca ={" "}
                {f2(CR.ratio)})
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
        <>解析のモデル(長さ・端の条件・座屈の向き)は、仮設図の切梁と合うか。</>
      ),
      look: <>3.1 のモデルと、左の列の仮設図(切梁の途中に支えがあるか)。</>,
      loc: L.strut(false),
      recv: [
        "ok",
        <>
          長さ {f2(LEN)} m は、
          <a href="#B1-4" className="font-bold text-comp underline">
            B1-4
          </a>{" "}
          で直した離れ {f2(TEMP.gapNeed)} m
          の掘削の幅と合い、中間杭は無い。両端ピンは腹起しとの接合で通例。1
          次のモードは弱軸(水平の向き)で、細長比 λ = {f1(BR.weak.lam)}。
        </>,
      ],
      fixed: ["ok", <>同じ(部材は {SF.name})。</>],
    },
    {
      q: <>固有値の倍率を、何と比べて判定したか。</>,
      look: <>3 章の表の 1 次の倍率と、3.2 の判定。</>,
      loc: L.mode(false),
      recv: [
        "ng",
        <>
          理想の柱の倍率 {f2(BR.fEig)} を、許容応力度の安全率(1.7/1.5 ={" "}
          {f2(STRUT_NEED)})と比べた。設計曲線の倍率は {f2(BR.fCurve)}{" "}
          で足りず、σ/σca = {f2(CR.ratio)}
          (答え合わせのメモ)。固有値で判定すると見逃す。設計曲線で判定させ、部材を上げさせる。
        </>,
      ],
      fixed: [
        "ok",
        <>
          設計曲線で判定し、{SF.name} に上げて σ/σca = {f2(CF.ratio)}
          。固有値は向きと長さの確かめに使った。
        </>,
      ],
    },
  ] as CheckItem[],
};

const step2: Step = {
  name: "初期不整を入れた解析",
  caption: "検討書 4 章(初期のたわみを入れた弾塑性の解析)",
  intro: (
    <>
      耐力を解析で求めるなら、<b>初期のたわみの形と大きさの根拠</b>と、
      <b>残留応力の扱い</b>
      を確かめる。入れ方しだいで耐力が変わり、設計曲線より大きく出れば危険側。
    </>
  ),
  focus: (calc) => L.mode(calc === "fixed") as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    return (
      <Sheet
        doc="切梁の座屈の検討書(1 段目)"
        chap="4"
        title="初期不整を入れた解析"
        page="4-1"
      >
        <SheetLine mark={look === 0}>
          4.1 初期のたわみ:{" "}
          <Loc
            O={O}
            id="imp"
            v={
              fx
                ? `1 次のモードの形、中央で L/1000 = ${f2(E_F)} mm(製作の許容の目安)`
                : `1 次のモードの形、中央で L/10000 = ${f2(E_R)} mm`
            }
            loc={L.mode(fx)}
          />
          。残留応力: 入れない
        </SheetLine>
        {fx ? (
          <>
            <DocTable
              head={["初期のたわみ", `${SR.name} の倍率`]}
              rows={[
                ["0(固有値と同じ)", f2(P0.f)],
                [`L/10000 = ${f2(E_R)} mm`, f2(PR.f)],
                [`L/1000 = ${f2(E_F)} mm`, f2(PF.f)],
                ["設計曲線(残留応力を含む)", f2(BR.fCurve)],
              ]}
              mark={look === 0 ? [1, 2] : look === 1 ? [2, 3] : []}
            />
            <SheetLine mark={look === 1}>
              4.2 残留応力を入れない解析は、L/1000 でも {f2(PF.f)} で設計曲線の{" "}
              {f2(BR.fCurve)} より大きい(危険側)。耐力は設計曲線で判定した(3.2、
              {SF.name} で {f2(BF.fCurve)} ≥ {f2(STRUT_NEED)})。解析は参考
            </SheetLine>
          </>
        ) : (
          <SheetLine
            mark={look === 0 || look === 1}
            bad={opened[0] || opened[1]}
          >
            4.2 結果: 限界荷重の倍率 {f2(PR.f)} ≥ {f2(STRUT_NEED)}
            。初期不整を入れても座屈しない
          </SheetLine>
        )}
        <p className="mt-1 text-[11.5px] text-slate-600">
          倍率は、軸力 {TEMP.N} kN
          に対する耐力の倍率。解析の値は、初期のたわみのある柱の縁が降伏する時(エアトン・ペリーの式)で求めた目安。
        </p>
      </Sheet>
    );
  },
  items: [
    {
      q: <>初期のたわみの形と大きさに、根拠があるか。</>,
      look: <>4.1 の初期のたわみ。</>,
      loc: L.mode(false),
      recv: [
        "ng",
        <>
          形は 1 次のモードで良いが、大きさ L/10000 = {f2(E_R)} mm
          は、製作の許容の目安 L/1000 = {f2(E_F)} mm の 1/10
          で、根拠が書かれていない。仮設の転用材は曲がりが大きいこともある。根拠のある大きさで解かせる。
        </>,
      ],
      fixed: ["ok", <>L/1000 で解き、大きさによる差を表で示した。</>],
    },
    {
      q: <>解析の耐力は、設計曲線と比べてどうか(残留応力を入れたか)。</>,
      look: <>4.2 の倍率と、3 章の設計曲線の倍率。</>,
      loc: L.mode(false),
      recv: [
        "ng",
        <>
          残留応力を入れていないので、L/1000 にしても {f2(PF.f)}
          で、設計曲線の {f2(BR.fCurve)}{" "}
          より大きい(危険側)。解析で耐力を出すなら残留応力を入れ、設計曲線と比べた根拠を示させる。ここでは設計曲線で判定させる。
        </>,
      ],
      fixed: ["ok", <>耐力は設計曲線で判定し、解析は参考とした。</>],
    },
  ] as CheckItem[],
};

export function StrutBuckleFig() {
  return (
    <ReviewFig
      n="B3.6-1"
      id="b36"
      title="切梁の座屈の検討で、固有値の倍率と初期不整の扱いを確かめる"
      caption={`案件の架空の検討書(施工計画書の付録。B1-4 で離れを ${f2(TEMP.gapNeed)} m に直した後の 1 段目の切梁)。倍率は柱の式(オイラー・設計曲線・エアトン・ペリーの式)で求めた模式の値で、軸力は例の値。左の列のふくらみは誇張。`}
      steps={[step1, step2]}
      names={NAMES}
    />
  );
}

/** 地図(#B)の行の文 */
export const SEE_B36 = `切梁(長さ ${f2(LEN)} m)の固有値の倍率 ${f2(BR.fEig)} を安全率と比べて「座屈しない」とした。設計曲線では σ/σca = ${f2(CR.ratio)} で足りない。初期のたわみは L/10000 で、残留応力も入れていない。`;

/** 学習項目 1 の、見つかったことの表(値は計算から) */
export const FIND_B36: string[][] = [
  [
    "固有値の倍率を何と比べたか",
    "検討書 3 章",
    "設計曲線(A1-4)",
    `固有値の倍率 ${f2(BR.fEig)} で判定。設計曲線では ${f2(BR.fCurve)} < ${f2(STRUT_NEED)}(σ/σca = ${f2(CR.ratio)})。${SF.name} に上げさせる(${f2(CF.ratio)})`,
  ],
  [
    "初期不整を入れた解析",
    "検討書 4 章",
    "製作の許容 L/1000",
    `初期のたわみ L/10000 = ${f2(E_R)} mm、残留応力なしで ${f2(PR.f)}。L/1000 でも ${f2(PF.f)} で設計曲線より大きく、危険側`,
  ],
];
