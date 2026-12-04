// B3-5 の案件の図: FEM の解析報告書で、線形の解析で足りるか(ひび割れが入るか・入ったら何が変わるか)を確かめる
import { BOX, SITE, SPAN, boxFrame } from "./boxcase.ts";
import { DocTable } from "./boxKit.tsx";
import { Loc, ReviewFig, Sheet, SheetLine } from "./caseKit.tsx";
import type { CheckItem, PageCtx, Step } from "./caseKit.tsx";
import {
  FEM_MESH,
  asOf,
  bendStress,
  boxSupport,
  crackM,
  crackWidth,
  effDepthOf,
  effI,
  femOpen,
} from "./boxmore.ts";
import { f1, f2, f3 } from "./caseDerive.ts";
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

/** 受け取った報告書の「ひび割れない」の根拠(開口の隅の値、B3-4) */
const PEAK_R = femOpen("fixed").peak(FEM_MESH.recv);
const MCR_TOP = crackM(BOX.tTop);
const MCR_BOT = crackM(BOX.tBot);
const FT = MCR_TOP.ft;
/** 計算書 3.6(B2 で直した物)の、版の中央の曲げ(ケース 1・2) */
const midOf = (o: object, k: 0 | 2) => boxFrame(o).members[k].at(SPAN / 2).M;
const C = {
  bot1: midOf({}, 0),
  bot2: midOf({ dry: true }, 0),
  top1: midOf({}, 2),
  top2: midOf({ dry: true }, 2),
};
/** 計算書 3.6 の、ハンチの端の曲げの大きさの最大(ケース 1・2) */
const HUNCH = Math.max(
  ...[{}, { dry: true }].flatMap((o) => {
    const [bot, wall, top] = boxFrame(o).members;
    const fs = BOX.tWall / 2 + SITE.haunch;
    return [
      bot.at(fs).M,
      top.at(fs).M,
      wall.at(BOX.tBot / 2 + SITE.haunch).M,
      wall.at(wall.len - BOX.tTop / 2 - SITE.haunch).M,
    ].map(Math.abs);
  }),
);
/** 直した報告書の FEM(地盤のばね)、ケース 2。底版の中央の半分にひび割れ後の剛性を入れて解き直す */
const HE = BOX.tWall / 2 + SITE.haunch;
const vals = (r: ReturnType<typeof boxSupport>) => ({
  mid: r.members[0].at(SPAN / 2).M,
  end: r.members[0].at(HE).M,
});
const S0 = boxSupport("spring", 1, { dry: true });
const V0 = vals(S0);
const BAR = SITE.bars.botIn;
const D_BOT = effDepthOf("botIn", BOX.tBot);
const AS_BOT = asOf(BAR.d, BAR.s);
const EI = effI(BOX.tBot, V0.mid, AS_BOT, D_BOT);
const V1 = vals(boxSupport("spring", 1, { dry: true }, 24, EI.r));
const SS = bendStress(V1.mid, AS_BOT, D_BOT).ss;
const CW = crackWidth(SS, SITE.coverIn * 1000, BAR.s, BAR.d);
const pct = (a: number, b: number) =>
  `${(((a - b) / Math.abs(b)) * 100).toFixed(1)} %`;

const L = {
  mid: (text?: string) =>
    ({
      view: "front",
      layers: LAY,
      hi: ["bottom"],
      hiTone: "amber",
      points: [{ at: [SPAN / 2, 0], text }],
    }) as Partial<Focus>,
  both: {
    view: "front",
    layers: LAY,
    hi: ["top", "bottom"],
    hiTone: "amber",
    points: [
      { at: [SPAN / 2, 0] },
      { at: [SPAN / 2, BOX.hIn + (BOX.tTop + BOX.tBot) / 2] },
    ],
  } as Partial<Focus>,
  spring: (text?: string) =>
    ({
      view: "front",
      layers: LAY,
      hi: ["bottom"],
      hiTone: "amber",
      extra: { springs: "spring" },
      points: [{ at: [SPAN / 2, 0], text }],
    }) as Partial<Focus>,
};

const step1: Step = {
  name: "ひび割れが入るか",
  caption:
    "解析報告書のひび割れの判断と、計算書 3.6 の曲げ・ひび割れ曲げモーメント",
  intro: (
    <>
      線形の解析で足りるかは、まず<b>ひび割れが入るか</b>
      で決まる。判断は、収束する量(断面の曲げ)と
      <b>ひび割れ曲げモーメント Mcr</b>
      を比べて行う。入隅の点の応力(B3-4)では判断できない。
    </>
  ),
  focus: () => L.both as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    return (
      <>
        <Sheet
          doc="解析報告書(開口の周りの FEM)"
          chap={fx ? "4.3" : "3.3"}
          title="ひび割れ"
          page={fx ? "4-3" : "3-4"}
        >
          {fx ? (
            <DocTable
              head={["断面", "M(ケース 1・2)", "Mcr", "ひび割れ"]}
              rows={[
                [
                  <Loc
                    O={O}
                    id="bot"
                    v="底版の中央"
                    loc={L.mid(`M ${f2(C.bot2)}`)}
                  />,
                  `${f2(C.bot1)}・${f2(C.bot2)}`,
                  f2(MCR_BOT.Mcr),
                  C.bot2 > MCR_BOT.Mcr ? "入る(ケース 2)" : "入らない",
                ],
                [
                  "頂版の中央",
                  `${f2(C.top1)}・${f2(C.top2)}`,
                  f2(MCR_TOP.Mcr),
                  C.top2 > MCR_TOP.Mcr
                    ? "入る"
                    : `入らない(${((C.top2 / MCR_TOP.Mcr) * 100).toFixed(0)} %)`,
                ],
                [
                  "ハンチの端",
                  `${f2(HUNCH)} 以下`,
                  f2(MCR_TOP.Mcr),
                  HUNCH > MCR_TOP.Mcr ? "入る" : "入らない",
                ],
              ]}
              mark={look === 0 ? [0, 1, 2] : look === 1 ? [0] : []}
            />
          ) : (
            <SheetLine mark={look === 0} bad={opened[0]}>
              開口の周りの応力の最大 {f2(PEAK_R)} N/mm² は引張強度 ft = {f2(FT)}{" "}
              以下なので、ひび割れは生じない。線形の解析で足りる。
            </SheetLine>
          )}
        </Sheet>
        <div className="mt-2">
          <Sheet
            doc="設計計算書"
            chap="3.6"
            title="版の中央の曲げ(抜き書き)"
            page="3-8"
          >
            <SheetLine mark={look === 1}>
              底版の中央: {f2(C.bot1)}(ケース 1)・
              <Loc
                O={O}
                id="c-bot"
                v={f2(C.bot2)}
                loc={L.mid(`M ${f2(C.bot2)}`)}
              />
              (ケース 2)、頂版の中央: {f2(C.top1)}・{f2(C.top2)} kN·m/m
            </SheetLine>
          </Sheet>
        </div>
        {!fx && opened[1] && (
          <div className="mt-2">
            <Sheet
              project={false}
              doc="発注者の手計算のメモ"
              title="ひび割れ曲げモーメント Mcr = ft × b t²/6"
              page="—"
            >
              <SheetLine mark>
                ft = 0.23 f'ck^(2/3) = {f2(FT)}。底版(t = {BOX.tBot * 1000}):
                Mcr = {f2(FT)} × 1000 × {BOX.tBot * 1000}² / 6 / 10⁶ ={" "}
                {f2(MCR_BOT.Mcr)} &lt; <b>{f2(C.bot2)}</b>(ケース 2)。頂版(t ={" "}
                {BOX.tTop * 1000}): Mcr = {f2(MCR_TOP.Mcr)} ≥ {f2(C.top2)}
              </SheetLine>
            </Sheet>
          </div>
        )}
      </>
    );
  },
  items: [
    {
      q: <>「ひび割れない」の根拠は、収束する量で判断しているか。</>,
      look: (
        <>報告書のひび割れの節(受け取った報告書は 3.3、直した報告書は 4.3)。</>
      ),
      loc: L.both,
      recv: [
        "ng",
        <>
          根拠は開口の隅の点の応力 {f2(PEAK_R)}
          (入隅の特異点で、要素の寸法で決まる値:{" "}
          <a href="#B3-4" className="font-bold text-comp underline">
            B3-4
          </a>
          。しかも底版の下を固定したモデルの値)。断面の曲げとひび割れ曲げモーメントを比べさせる。
        </>,
      ],
      fixed: [
        "ok",
        <>版の中央・ハンチの端の曲げを、それぞれの厚さの Mcr と比べた。</>,
      ],
    },
    {
      q: <>ひび割れが入る所があるか(計算書の曲げと Mcr を比べる)。</>,
      look: (
        <>
          計算書 3.6 の版の中央の曲げ(答え合わせで、Mcr の手計算のメモが出る)。
        </>
      ),
      loc: L.mid(`M ${f2(C.bot2)}`),
      recv: [
        "ng",
        <>
          底版の中央はケース 2 で {f2(C.bot2)} &gt; Mcr {f2(MCR_BOT.Mcr)} で、
          <b>ひび割れが入る</b>。頂版の中央も {f2(C.top2)}(Mcr の{" "}
          {((C.top2 / MCR_TOP.Mcr) * 100).toFixed(0)}{" "}
          %)と近い。「ひび割れない」は誤り。
        </>,
      ],
      fixed: [
        "ok",
        <>
          底版の中央がケース 2 で Mcr を超える(入る)と書き、次の 4.4
          で、入った後に何が変わるかを確かめた。
        </>,
      ],
    },
  ] as CheckItem[],
};

const step2: Step = {
  name: "入ったら何が変わるか",
  caption: "解析報告書 4.4 のひび割れ後の剛性と、ひび割れ幅",
  intro: (
    <>
      ひび割れが入ると、その所の曲げ剛性が下がり、<b>曲げが硬い所(隅)へ移る</b>
      。移り方が小さければ、線形の断面力で許容応力度の照査をしてよい。ただし、
      <b>ひび割れの幅</b>
      は使用性として別に照査する(水・土に接する面)。
    </>
  ),
  focus: () => L.spring(`M ${f2(V1.mid)}`) as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    return (
      <Sheet
        doc="解析報告書(開口の周りの FEM)"
        chap={fx ? "4.4" : "3.3"}
        title={
          fx
            ? "ひび割れ後の剛性と、ひび割れ幅(底版の中央、ケース 2)"
            : "ひび割れ(続き)"
        }
        page={fx ? "4-4" : "3-4"}
      >
        {fx ? (
          <>
            <SheetLine mark={look === 0}>
              剛性の倍率 Ie/Ig = (Mcr/Ma)³ + (1 − (Mcr/Ma)³) Icr/Ig ={" "}
              <b>{f3(EI.r)}</b>(Ma = FEM(地盤のばね)のケース 2 の {f2(V0.mid)}
              、Icr/Ig = {f3(EI.Icr / EI.Ig)}
              )を、底版の中央の半分に入れて解き直す
            </SheetLine>
            <DocTable
              head={["量", "線形", "ひび割れ後", "差"]}
              rows={[
                [
                  <Loc
                    O={O}
                    id="mid"
                    v="底版の中央の曲げ"
                    loc={L.spring(`M ${f2(V1.mid)}`)}
                  />,
                  f2(V0.mid),
                  f2(V1.mid),
                  pct(V1.mid, V0.mid),
                ],
                [
                  "底版のハンチの端の曲げ",
                  f2(V0.end),
                  f2(V1.end),
                  pct(Math.abs(V1.end), Math.abs(V0.end)),
                ],
              ]}
              mark={look === 0 ? [0, 1] : []}
            />
            <SheetLine mark={look === 1}>
              ひび割れ幅: σs = {f1(SS)}(内側 D{BAR.d}@{BAR.s}、d ={" "}
              {D_BOT.toFixed(1)})、w = 1.1 k1 k2 k3 {"{"}4c + 0.7(cs − φ){"}"}
              (σs/Es + ε'csd) = {CW.k.toFixed(3)} × {f1(CW.L)} ×{" "}
              {(CW.e * 1e6).toFixed(0)} × 10⁻⁶ = <b>{f3(CW.w)}</b> ≤ wa = 0.005
              c = {f2(CW.wa)} mm
            </SheetLine>
          </>
        ) : (
          <SheetLine
            mark={look === 0 || look === 1}
            bad={opened[0] || opened[1]}
          >
            (ひび割れは生じないとしたので、ひび割れ後の剛性とひび割れ幅の節が無い)
          </SheetLine>
        )}
      </Sheet>
    );
  },
  items: [
    {
      q: <>ひび割れ後の剛性の低下で、断面力がどれだけ変わるかを確かめたか。</>,
      look: <>報告書 4.4 の剛性の倍率と、線形・ひび割れ後の曲げの表。</>,
      loc: L.spring(`M ${f2(V1.mid)}`),
      recv: [
        "ng",
        <>
          確かめていない(ひび割れないとしたため)。ひび割れる所の剛性を下げて解き直し、断面力の変わり方を示させる。
        </>,
      ],
      fixed: [
        "ok",
        <>
          底版の中央は {f2(V0.mid)} → {f2(V1.mid)}({pct(V1.mid, V0.mid)}
          )、ハンチの端は {f2(V0.end)} → {f2(V1.end)}。Mcr
          を少し超えるだけなので、移り方は小さく、
          <b>線形の断面力で照査してよい</b>。非線形の FEM は要らない。
        </>,
      ],
    },
    {
      q: <>ひび割れ幅を、使用性として照査したか。</>,
      look: <>報告書 4.4 のひび割れ幅の行。</>,
      loc: L.mid(),
      recv: [
        "ng",
        <>
          無い。水・土に接する底版の内側の面で、ひび割れ幅を許容の幅と比べさせる。
        </>,
      ],
      fixed: [
        "ok",
        <>
          w = {f3(CW.w)} ≤ {f2(CW.wa)} mm(かぶり {SITE.coverIn * 1000}{" "}
          mm、一般の環境の例)。
        </>,
      ],
    },
  ] as CheckItem[],
};

export function CrackFig() {
  return (
    <ReviewFig
      n="B3.5-1"
      id="b35"
      title="線形の解析で足りるかを、ひび割れが入るか・入ったら何が変わるかで確かめる"
      caption="案件の架空の解析報告書(B3-1〜B3-4 と同じ FEM)と、B2 で直した計算書 3.6。Mcr は全断面有効の断面係数と ft = 0.23 f'ck^(2/3)、剛性の倍率はブランソンの式の形。ひび割れ幅の式の係数・収縮のひずみ・許容の幅は例。"
      steps={[step1, step2]}
      names={NAMES}
    />
  );
}

/** 地図(#B)の行の文 */
export const SEE_B35 = `「ひび割れない、線形で足りる」の根拠が開口の隅の点の応力 ${f2(PEAK_R)}。計算書の底版の中央はケース 2 で ${f2(C.bot2)} > Mcr ${f2(MCR_BOT.Mcr)} で、ひび割れる。入った後の断面力の変わり方とひび割れ幅の照査が無い。`;

/** 学習項目 1 の、見つかったことの表(値は計算から) */
export const FIND_B35: string[][] = [
  [
    "ひび割れが入るか",
    "解析報告書 3.3",
    "計算書 3.6・Mcr",
    `「ひび割れない」の根拠が隅の点の応力。底版の中央はケース 2 で ${f2(C.bot2)} > Mcr ${f2(MCR_BOT.Mcr)}`,
  ],
  [
    "入ったら何が変わるか",
    "解析報告書(直した 4.4)",
    "ひび割れ後の剛性・ひび割れ幅",
    `剛性を下げた解き直しと、ひび割れ幅の照査が無い。直すと曲げの変わり方は ${pct(V1.mid, V0.mid)} で線形で足り、w = ${f3(CW.w)} ≤ ${f2(CW.wa)} mm`,
  ],
];
