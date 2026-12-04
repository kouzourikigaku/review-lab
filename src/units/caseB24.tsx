// B2-4 の案件の図: 計算書 4 章の曲げ・せん断の照査の表を、4.1 の照査の位置・曲げの符号・判定の基準と照合し、照査の漏れを探す
import { BOX, RECEIVED, SITE, boxFrame } from "./boxcase.ts";
import type { BarFace } from "./boxcase.ts";
import { DocTable } from "./boxKit.tsx";
import { Loc, ReviewFig, Sheet, SheetLine } from "./caseKit.tsx";
import type { CheckItem, PageCtx, Step } from "./caseKit.tsx";
import { ALLOW, bendStress, effDepthOf, asOf, shearStress } from "./boxmore.ts";
import { f2 } from "./caseDerive.ts";
import { peakRowsOf, ptOf } from "./figsB23sheet.tsx";
import type { Focus } from "./structTypes.ts";

const NAMES = { recv: "受け取った計算書", fixed: "直した計算書" };
const LAY = {
  soil: "ghost",
  concrete: "ghost",
  rebar: false,
  water: false,
  surcharge: false,
  pipe: false,
} as const;

const T = [BOX.tBot, BOX.tWall, BOX.tTop, BOX.tWall];
const IN: BarFace[] = ["botIn", "rightIn", "topIn", "leftIn"];
const OUT: BarFace[] = ["botOut", "rightOut", "topOut", "leftOut"];
const barName = (f: BarFace) => `D${SITE.bars[f].d}@${SITE.bars[f].s}`;

export type Row = {
  name: string;
  pos: string;
  k: number;
  x: number;
  M: number;
  V: number;
  face: BarFace;
  d: number;
  sc: number;
  ss: number;
  tau: number;
  cs?: string;
};
function rowsOf(
  frames: { f: ReturnType<typeof boxFrame>; cs: string }[],
): Row[] {
  const base = peakRowsOf(frames[0].f);
  return base.map((w, i) => {
    // ケースが 2 つあれば、位置ごとに曲げの大きい方を取る(せん断も、そのケースの値)
    const cand = frames.map(({ f, cs }) => {
      const p = peakRowsOf(f)[i];
      const r = f.members[p.k].at(p.x);
      return { r, cs, p };
    });
    const pick = cand.reduce((a, b) =>
      Math.abs(b.r.M) > Math.abs(a.r.M) ? b : a,
    );
    const vmax = Math.max(...cand.map((c) => Math.abs(c.r.V)));
    const M = pick.r.M;
    const face = M >= 0 ? IN[w.k] : OUT[w.k];
    const d = effDepthOf(face, T[w.k]);
    const bar = SITE.bars[face];
    const s = bendStress(M, asOf(bar.d, bar.s), d);
    return {
      name: w.name,
      pos: w.pos,
      k: pick.p.k,
      x: pick.p.x,
      M,
      V: vmax,
      face,
      d,
      sc: s.sc,
      ss: s.ss,
      tau: shearStress(vmax, d),
      cs: frames.length > 1 ? pick.cs : undefined,
    };
  });
}
const FR = boxFrame(RECEIVED);
export const RR = rowsOf([{ f: FR, cs: "" }]);
export const RF = rowsOf([
  { f: boxFrame({}), cs: "1" },
  { f: boxFrame({ dry: true }), cs: "2" },
]);
/** 受け取った計算書で、直した計算書と曲げの符号が逆の行(ハンチの端) */
const FLIP = RR.map((r, i) =>
  Math.sign(r.M) !== Math.sign(RF[i].M) ? i : -1,
).filter((i) => i >= 0);
export const MID = RR.map((r, i) => (r.pos === "正の最大" ? i : -1)).filter(
  (i) => i >= 0,
);
/** せん断の最大の行 */
const iVmax = (rows: Row[]) =>
  rows.reduce((a, r, i) => (r.tau > rows[a].tau ? i : a), 0);
const VR = iVmax(RR);
const VF = iVmax(RF);

const outBars = (rows: number[], src: Row[], tone: "red" | "teal") =>
  [...new Set(rows.map((i) => OUT[src[i].k]))].map((face) => ({
    face,
    s: SITE.bars[face].s,
    tone,
  }));
const L = {
  flip: (fx: boolean) =>
    ({
      view: "front",
      layers: LAY,
      loads: { moment: fx ? "good" : "both" },
      extra: { bars: outBars(FLIP, RF, fx ? "teal" : "red") },
      points: FLIP.map((i) => ({ at: ptOf(RR[i].k, RR[i].x) })),
    }) as Partial<Focus>,
  mid: (fx: boolean) =>
    ({
      view: "front",
      layers: LAY,
      loads: { moment: fx ? "good" : "both" },
      points: MID.map((i) => ({
        at: ptOf((fx ? RF : RR)[i].k, (fx ? RF : RR)[i].x),
        text: `${(fx ? RF : RR)[i].name}の中`,
      })),
    }) as Partial<Focus>,
  allow: {
    view: "front",
    layers: LAY,
    hi: ["top", "bottom", "left", "right"],
    hiTone: "amber",
  } as Partial<Focus>,
  shear: (fx: boolean) =>
    ({
      view: "front",
      layers: LAY,
      loads: { shear: fx ? "good" : "both" },
      points: [
        {
          at: ptOf(
            (fx ? RF : RR)[fx ? VF : VR].k,
            (fx ? RF : RR)[fx ? VF : VR].x,
          ),
          text: "せん断の最大",
        },
      ],
    }) as Partial<Focus>,
};

const judge = (r: Row) =>
  r.sc <= ALLOW.sca && r.ss <= ALLOW.ssa ? "OK" : "NG";

const step1: Step = {
  name: "曲げの照査の表",
  caption: "計算書 4.2 の曲げの照査と、4.1 の照査の位置",
  intro: (
    <>
      照査の表の 1 行ずつで、
      <b>
        4.1 の位置の曲げ → その符号で引張になる側の鉄筋 → 応力度 → 判定の基準
      </b>
      の順に追う。曲げの符号が変わりうる所(隅の近く)は、内側・外側の両方の鉄筋を照査しておく。
    </>
  ),
  focus: (calc) => ({
    view: "front",
    layers: LAY,
    loads: { moment: calc === "fixed" ? "good" : "bad" },
  }),
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    const R = fx ? RF : RR;
    return (
      <Sheet
        doc="設計計算書"
        chap="4.2"
        title={`曲げの照査(許容応力度、M は内側の引張を正)`}
        page="4-2"
      >
        <DocTable
          head={["部材・位置", "M kN·m", "引張側の鉄筋", "σc", "σs", "判定"]}
          rows={R.map((r, i) => [
            <Loc
              O={O}
              id={`b${i}`}
              v={`${r.name} ${r.pos.replace("のハンチの端", "")}`}
              loc={{
                view: "front",
                layers: LAY,
                loads: { moment: fx ? "good" : "bad" },
                extra: {
                  bars: [
                    {
                      face: r.face,
                      s: SITE.bars[r.face].s,
                      tone: fx ? "teal" : "red",
                    },
                  ],
                },
                points: [{ at: ptOf(r.k, r.x), text: `M = ${f2(r.M)}` }],
              }}
            />,
            <>
              {f2(r.M)}
              {r.cs && (
                <span className="text-[10.5px] text-slate-500">
                  (ケース {r.cs})
                </span>
              )}
            </>,
            `${r.face.endsWith("In") ? "内側" : "外側"} ${barName(r.face)}`,
            f2(r.sc),
            f2(r.ss),
            judge(r),
          ])}
          mark={look === 0 ? FLIP : look === 1 ? MID : []}
          bad={!fx && opened[0] ? FLIP : []}
        />
        <SheetLine mark={look === 2}>
          許容応力度: σca = f'ck/3 = {f2(ALLOW.sca)}、σsa = {ALLOW.ssa}{" "}
          N/mm²(SD345、常時)。ヤング係数比 n = {ALLOW.n}
        </SheetLine>
        {!fx && opened[0] && (
          <SheetLine bad>
            外側の鉄筋の照査が無い行(4
            か所)。直した断面力では、ここは負の曲げで外側が引張
          </SheetLine>
        )}
      </Sheet>
    );
  },
  items: [
    {
      q: (
        <>
          ハンチの端で曲げが正(内側が引張)の行は、外側の鉄筋も照査しているか。
        </>
      ),
      look: (
        <>
          4.2 の表の、ハンチの端で M
          が正の行(引張側の鉄筋の列)。左の列で、その位置の外側の鉄筋。
        </>
      ),
      loc: L.flip(false),
      recv: [
        "ng",
        <>
          {FLIP.map((i) => `${RR[i].name}の${RR[i].pos}(${f2(RR[i].M)})`).join(
            "・",
          )}{" "}
          は、内側の鉄筋だけを照査。隅の近くの正の曲げは、荷重の誤り(
          <a href="#B2-3" className="font-bold text-comp underline">
            B2-3
          </a>
          )の印でもあり、直した断面力では負になって<b>外側の鉄筋が引張</b>
          になる。その照査が表に無い。
        </>,
      ],
      fixed: [
        "ok",
        <>
          ハンチの端は全部が負の曲げで、外側の鉄筋を照査した(σs は{" "}
          {f2(
            Math.max(
              ...RF.filter((r) => r.face.endsWith("Out")).map((r) => r.ss),
            ),
          )}{" "}
          以下)。
        </>,
      ],
    },
    {
      q: <>版の中の正の曲げは、荷重のケースの大きい方で照査しているか。</>,
      look: <>4.2 の表の、頂版・底版の正の最大の行。</>,
      loc: L.mid(false),
      recv: [
        "note",
        <>
          ケースが 1 つだけ(
          <a href="#B2-1" className="font-bold text-comp underline">
            B2-1
          </a>
          )。この表の値({f2(RR[MID[0]].M)}・{f2(RR[MID[1]].M)}
          )は誤った荷重の値なので、大小は比べられない。ケースを分けて解き直させる。
        </>,
      ],
      fixed: [
        "ok",
        <>
          頂版 {f2(RF[MID[0]].M)}・底版 {f2(RF[MID[1]].M)} はケース
          2(水位が低い時)の値で照査し、σs {f2(RF[MID[0]].ss)}・
          {f2(RF[MID[1]].ss)} ≤ {ALLOW.ssa}。
        </>,
      ],
    },
    {
      q: <>判定の基準(許容応力度)は、材料と荷重の状態に合っているか。</>,
      look: (
        <>4.2 の表の下の許容応力度の行と、2.2 の材料(f'ck {BOX.fck}・SD345)。</>
      ),
      loc: L.allow,
      recv: [
        "ok",
        <>
          σca = {BOX.fck}/3 = {f2(ALLOW.sca)}、σsa = {ALLOW.ssa}
          (常時)で合う。地震時の割り増しを常時に使っていない。
        </>,
      ],
      fixed: ["ok", <>同じ。</>],
    },
  ] as CheckItem[],
};

const step2: Step = {
  name: "せん断の照査",
  caption: "計算書 4.3 のせん断の照査",
  intro: (
    <>
      曲げの照査があっても、<b>せん断の照査は別に要る</b>
      (壊れ方が違い、せん断は鉄筋が降伏する前に急に壊れる)。表が無ければ、最も厳しい
      1 か所を自分で計算して、省いてよいかを確かめる。
    </>
  ),
  focus: (calc) => ({
    view: "front",
    layers: LAY,
    loads: { shear: calc === "fixed" ? "good" : "bad" },
  }),
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    const r = (fx ? RF : RR)[fx ? VF : VR];
    return (
      <>
        <Sheet doc="設計計算書" chap="4.3" title="せん断の照査" page="4-5">
          {fx ? (
            <DocTable
              head={["部材・位置", "V kN", "d mm", "τ = V/(b d)", "判定"]}
              rows={RF.filter((w) => w.pos !== "正の最大").map((w) => [
                `${w.name} ${w.pos.replace("のハンチの端", "")}`,
                f2(w.V),
                w.d.toFixed(1),
                f2(w.tau),
                w.tau <= ALLOW.ta ? "OK" : "NG",
              ])}
              mark={
                look !== null
                  ? RF.filter((w) => w.pos !== "正の最大")
                      .map((w, i) => (w === RF[VF] ? i : -1))
                      .filter((i) => i >= 0)
                  : []
              }
            />
          ) : (
            <SheetLine mark={look === 0} bad={opened[0]}>
              せん断の応力度は小さいので、照査を省略する。
            </SheetLine>
          )}
          <p className="mt-1 text-[11.5px] text-slate-600">
            左の列の図の数字は節点(部材の中心線の交点)の値。照査は 4.1
            のハンチの端の値で行う。
          </p>
          <SheetLine mark={look === 1}>
            許容せん断応力度 τa = {ALLOW.ta} N/mm²(斜引張鉄筋なし、f'ck{" "}
            {BOX.fck})
          </SheetLine>
        </Sheet>
        {opened[1] && (
          <Sheet
            project={false}
            doc="発注者の手計算のメモ"
            title="せん断の最も大きい所で、τ を出す"
            page="—"
          >
            <SheetLine mark>
              {r.name}の{r.pos}: V ={" "}
              <Loc O={O} id="v-max" v={f2(r.V)} loc={L.shear(fx)} /> kN、d ={" "}
              {r.d.toFixed(1)} mm(引張側 ={" "}
              {r.face.endsWith("In") ? "内側" : "外側"})、τ = {f2(r.V)} × 1000
              /(1000 × {r.d.toFixed(1)})= <b>{f2(r.tau)}</b>{" "}
              {r.tau <= ALLOW.ta ? "≤" : ">"} {ALLOW.ta}
            </SheetLine>
          </Sheet>
        )}
      </>
    );
  },
  items: [
    {
      q: (
        <>
          せん断の照査の表があるか。省略したなら、その根拠が数字で示されているか。
        </>
      ),
      look: <>4.3 のページ。</>,
      loc: L.shear(false),
      recv: [
        "ng",
        <>
          「小さいので省略」の 1
          行だけで、数字が無い。曲げとせん断の両方の照査の表を求める。
        </>,
      ],
      fixed: ["ok", <>ハンチの端の 8 か所で τ を出し、全部 τa 以下。</>],
    },
    {
      q: <>せん断の最も大きい所で τ = V/(b d) を自分で出すと、τa 以下か。</>,
      look: (
        <>
          3.6 のせん断の最大の位置の V と、引張側の有効高さ
          d(答え合わせで、手計算のメモが出る)。
        </>
      ),
      loc: L.shear(false),
      recv: [
        "ng",
        <>
          {RR[VR].name}の{RR[VR].pos}で V = {f2(RR[VR].V)}、d ={" "}
          {RR[VR].d.toFixed(1)} mm、τ ={" "}
          <b>
            {f2(RR[VR].tau)} &gt; {ALLOW.ta}
          </b>
          。受け取った断面力のままでも NG で、「小さい」は根拠が無かった。
        </>,
      ],
      fixed: [
        "ok",
        <>
          最大は{RF[VF].name}の{RF[VF].pos}で τ = {f2(RF[VF].tau)} ≤ {ALLOW.ta}
          。
        </>,
      ],
    },
  ] as CheckItem[],
};

export function CheckTableFig() {
  return (
    <ReviewFig
      n="B2.4-1"
      id="b24"
      title="曲げ・せん断の照査の表を、照査の位置・曲げの符号・判定の基準と照合する"
      caption={`案件の架空の計算書 4.2・4.3(奥行き 1 m あたり、許容応力度法)。照査の位置は 4.1(B2-3 の図B2.3-5)と同じ、部材の端はハンチの端・版の中は正の曲げの最大。応力度は単鉄筋の長方形の断面で、軸力を省いた例の値。`}
      steps={[step1, step2]}
      names={NAMES}
    />
  );
}

/** 地図(#B)の行の文 */
export const SEE_B24 = `4.2 の曲げの照査で、ハンチの端の正の曲げ(${FLIP.length} か所)は内側の鉄筋だけ。直した断面力では外側が引張なのに、外側の鉄筋の照査が無い。せん断は「小さいので省略」だが、自分で出すと τ = ${f2(RR[VR].tau)} > ${ALLOW.ta}。`;

/** 学習項目 1 の、見つかったことの表(値は計算から) */
export const FIND_B24: string[][] = [
  [
    "曲げの照査の表",
    "計算書 4.2",
    "4.1 の照査の位置と曲げの符号",
    `ハンチの端の正の曲げ ${FLIP.length} か所は内側の鉄筋だけ。直した断面力で引張になる外側の鉄筋の照査が無い`,
  ],
  [
    "せん断の照査",
    "計算書 4.3",
    "3.6 のせん断と有効高さ",
    `「小さいので省略」。最も大きい所で τ = ${f2(RR[VR].tau)} > ${ALLOW.ta}`,
  ],
];
