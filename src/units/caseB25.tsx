// B2-5 の案件の図: 計算書で照査した断面・鉄筋を配筋図と照合し、数量計算書がその配筋から再現できるかを確かめる
import { BOX, SITE, SPAN, barLines } from "./boxcase.ts";
import type { BarFace } from "./boxcase.ts";
import { DocTable } from "./boxKit.tsx";
import { Loc, ReviewFig, Sheet, SheetLine } from "./caseKit.tsx";
import type { CheckItem, PageCtx, Step } from "./caseKit.tsx";
import {
  ALLOW,
  BAR_TBL,
  BOT_IN_LEN,
  asOf,
  barWeight,
  bendStress,
  effDepthOf,
} from "./boxmore.ts";
import { f1, f2 } from "./caseDerive.ts";
import { MID, RF, RR } from "./caseB24.tsx";
import { ptOf } from "./figsB23sheet.tsx";
import { ParamTok } from "./structure.tsx";
import type { Focus } from "./structTypes.ts";

const NAMES = { recv: "受け取った成果品", fixed: "直した成果品" };
const LAY = {
  soil: "ghost",
  concrete: "ghost",
  rebar: false,
  water: false,
  surcharge: false,
  pipe: false,
} as const;

/** 受け取った配筋図の、底版の内側の主鉄筋の間隔(作図の誤り。計算書は SITE の @125) */
export const S_DRAW = 250;
const BOT = SITE.bars.botIn;
const sOf = (fx: boolean) => (fx ? BOT.s : S_DRAW);

/** 計算書 5.1・配筋図の鉄筋表の行(側壁は左右が同じ) */
const FACES: { f: BarFace; part: string; side: string; t: number }[] = [
  { f: "topOut", part: "頂版", side: "外側", t: BOX.tTop },
  { f: "topIn", part: "頂版", side: "内側", t: BOX.tTop },
  { f: "rightOut", part: "側壁", side: "外側", t: BOX.tWall },
  { f: "rightIn", part: "側壁", side: "内側", t: BOX.tWall },
  { f: "botOut", part: "底版", side: "外側", t: BOX.tBot },
  { f: "botIn", part: "底版", side: "内側", t: BOX.tBot },
];
const IBOT = FACES.length - 1;
const OTHERS = FACES.map((_, i) => i).filter((i) => i !== IBOT);
const bar = (f: BarFace, s = SITE.bars[f].s) => `D${SITE.bars[f].d}@${s}`;

/** 数量(延長 12 m の底版の内側の主鉄筋) */
const QR = barWeight(S_DRAW);
const QF = barWeight(BOT.s);
/** 底版の中の正の曲げを、配筋図の間隔の鉄筋で受けたときの応力度 */
const D_BOT = effDepthOf("botIn", BOX.tBot);
const MR = RR[MID[1]];
const MF = RF[MID[1]];
const AS_R = asOf(BOT.d, S_DRAW);
const SR = bendStress(MR.M, AS_R, D_BOT);

/** 底版の内側の鉄筋の上で、図面の鉄筋の札(中央)と重ならない所 */
const PT_BOT: [number, number] = [SPAN * 0.25, barLines().botIn[1]];
const L = {
  face: (f: BarFace, s: number, tone: "red" | "teal") =>
    ({
      view: "oblique",
      layers: LAY,
      extra: { bars: [{ face: f, s, tone }] },
      points: f === "botIn" ? [{ at: PT_BOT }] : undefined,
    }) as Partial<Focus>,
  sec: {
    view: "front",
    layers: LAY,
    hi: ["top", "bottom", "left", "right"],
    hiTone: "amber",
  } as Partial<Focus>,
  moment: (fx: boolean) =>
    ({
      view: "front",
      layers: LAY,
      loads: { moment: fx ? "good" : "bad" },
      extra: {
        bars: [{ face: "botIn", s: sOf(fx), tone: fx ? "teal" : "red" }],
      },
      points: [
        {
          at: ptOf(0, (fx ? MF : MR).x),
          text: `M = ${f2((fx ? MF : MR).M)}`,
        },
      ],
    }) as Partial<Focus>,
};
const botLoc = (fx: boolean) => L.face("botIn", sOf(fx), fx ? "teal" : "red");

const step1: Step = {
  name: "計算書 → 配筋図",
  caption: "計算書 5.1 の配筋の一覧と、配筋図 S-11 の鉄筋表",
  intro: (
    <>
      照査に使った断面と鉄筋(計算書 5.1)を 1 行ずつ、配筋図の鉄筋表と比べる。
      <b>工事で造られるのは図面</b>
      なので、照査した鉄筋が図面に無ければ、照査は成り立たない。
    </>
  ),
  focus: (calc) => ({
    view: "oblique",
    layers: LAY,
    extra: {
      bars: [
        {
          face: "botIn",
          s: sOf(calc === "fixed"),
          tone: calc === "fixed" ? "teal" : "red",
        },
      ],
    },
  }),
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    return (
      <>
        <Sheet
          doc="設計計算書"
          chap="5.1"
          title="配筋とかぶりの一覧(照査に使った断面と鉄筋、奥行き 1 m あたり)"
          page="5-1"
        >
          <DocTable
            head={["部材・面", "厚さ mm", "主鉄筋", "d mm", "As mm²/m"]}
            rows={FACES.map((r, i) => [
              <Loc
                O={O}
                id={`c${i}`}
                v={`${r.part} ${r.side}`}
                loc={L.face(r.f, SITE.bars[r.f].s, "teal")}
              />,
              r.t * 1000,
              bar(r.f),
              effDepthOf(r.f, r.t).toFixed(1),
              asOf(SITE.bars[r.f].d, SITE.bars[r.f].s).toFixed(0),
            ])}
            mark={
              look === 0
                ? [IBOT]
                : look === 1
                  ? OTHERS
                  : look === 2
                    ? FACES.map((_, i) => i)
                    : []
            }
          />
          <SheetLine mark={look === 2}>
            かぶり: 土に接する面 {SITE.coverOut * 1000} mm、内空の面{" "}
            {SITE.coverIn * 1000} mm。d = 厚さ − かぶり − 主鉄筋の半径
          </SheetLine>
        </Sheet>
        <div className="mt-2">
          <Sheet doc="配筋図 S-11" title="鉄筋表(主鉄筋の抜き書き)" page="S-11">
            <DocTable
              head={["部材・面", "主鉄筋", "配力筋"]}
              rows={FACES.map((r, i) => [
                <Loc
                  O={O}
                  id={`d${i}`}
                  v={`${r.part} ${r.side}`}
                  loc={
                    i === IBOT
                      ? botLoc(fx)
                      : L.face(r.f, SITE.bars[r.f].s, "teal")
                  }
                />,
                i === IBOT ? bar(r.f, sOf(fx)) : bar(r.f),
                `D${SITE.dist.d}@${SITE.dist.s}`,
              ])}
              mark={look === 0 ? [IBOT] : look === 1 ? OTHERS : []}
              bad={!fx && opened[0] ? [IBOT] : []}
            />
            <SheetLine mark={look === 2}>
              部材の厚さ: 頂版{" "}
              <ParamTok v={`${BOX.tTop * 1000}`} p="tTop" owner={O} />
              ・側壁 <ParamTok v={`${BOX.tWall * 1000}`} p="tWall" owner={O} />
              ・底版 <ParamTok
                v={`${BOX.tBot * 1000}`}
                p="tBot"
                owner={O}
              />{" "}
              mm。かぶり 外 {SITE.coverOut * 1000}・内 {SITE.coverIn * 1000} mm
            </SheetLine>
            {!fx && opened[0] && (
              <SheetLine bad>
                底版の内側が @{S_DRAW}。計算書 5.1 は @{BOT.s}{" "}
                で照査していて、図面の鉄筋は半分
              </SheetLine>
            )}
          </Sheet>
        </div>
      </>
    );
  },
  items: [
    {
      q: <>底版の内側の主鉄筋は、計算書と配筋図で同じ太さ・間隔か。</>,
      look: (
        <>
          計算書 5.1
          と配筋図の鉄筋表の、底版の内側の行。左の列で、その鉄筋の並び。
        </>
      ),
      loc: botLoc(false),
      recv: [
        "ng",
        <>
          計算書は {bar("botIn")}(As {asOf(BOT.d, BOT.s).toFixed(0)}{" "}
          mm²/m)、配筋図は {bar("botIn", S_DRAW)}(As {AS_R.toFixed(0)}
          )。図面の鉄筋は
          <b>照査した量の半分</b>
          。どちらが正しいかを設計者に確かめさせ、図面を直すか、図面の配筋で照査し直させる。
        </>,
      ],
      fixed: ["ok", <>配筋図を {bar("botIn")} に直し、計算書と一致。</>],
    },
    {
      q: <>ほかの面の主鉄筋・配力筋は、計算書と配筋図で一致するか。</>,
      look: <>計算書 5.1 と鉄筋表の、底版の内側の行の他の 5 行。</>,
      loc: L.face("topIn", SITE.bars.topIn.s, "teal"),
      recv: [
        "ok",
        <>
          頂版・側壁・底版の外側の 5 行は、太さ・間隔とも一致。配力筋は D
          {SITE.dist.d}@{SITE.dist.s}。
        </>,
      ],
      fixed: ["ok", <>同じ。</>],
    },
    {
      q: <>照査に使った断面の厚さ・かぶりは、図面と同じか。</>,
      look: (
        <>計算書 5.1 の厚さ・かぶりの行と、配筋図の部材の厚さ・かぶりの行。</>
      ),
      loc: L.sec,
      recv: [
        "ok",
        <>
          断面の照査は底版 {BOX.tBot * 1000}・かぶり {SITE.coverOut * 1000}/
          {SITE.coverIn * 1000} で、図面と合う。ただし骨組の入力の底版の厚さは
          350(
          <a href="#B2-3" className="font-bold text-comp underline">
            B2-3
          </a>
          で見つけた誤り)。同じ部材の厚さを、章ごとに追う。
        </>,
      ],
      fixed: ["ok", <>同じ。骨組の入力も {BOX.tBot * 1000} に直した。</>],
    },
  ] as CheckItem[],
};

const step2: Step = {
  name: "配筋図 → 数量",
  caption: "数量計算書 3.2 の鉄筋の数量と、図面どおりに造ったときの応力度",
  intro: (
    <>
      数量計算書は図面から拾う。図面が照査と違えば、
      <b>数量も工事の費用も照査と違う物</b>
      になる。拾い方の決まりで本数・質量を自分で数え直し、図面どおりに造ったときの応力度も出す。
    </>
  ),
  focus: (calc) => botLoc(calc === "fixed") as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    const q = fx ? QF : QR;
    const m = fx ? MF : MR;
    const sm = bendStress(m.M, asOf(BOT.d, BOT.s), D_BOT);
    return (
      <>
        <Sheet
          doc="数量計算書"
          chap="3.2"
          title={`鉄筋の数量(本体、延長 ${SITE.length.toFixed(1)} m、抜き書き)`}
          page="3-4"
        >
          <DocTable
            head={["部材・面", "主鉄筋", "本数", "1 本 m", "質量 kg"]}
            rows={[
              [
                <Loc O={O} id="q-bot" v="底版 内側" loc={botLoc(fx)} />,
                bar("botIn", sOf(fx)),
                q.n,
                BOT_IN_LEN.toFixed(2),
                f1(q.W),
              ],
            ]}
            mark={look === 0 ? [0] : []}
            bad={!fx && opened[0] ? [0] : []}
          />
          <SheetLine mark={look === 0}>
            本数 =(延長 {SITE.length.toFixed(1)} − 端のあき 0.05 × 2)÷ 間隔
            の端数を切り捨て + 1。1 本 = 内空の幅 {BOX.bIn.toFixed(1)} + 定着
            0.6 × 2 = {BOT_IN_LEN.toFixed(2)} m、D{BOT.d} は {BAR_TBL[BOT.d].w}{" "}
            kg/m
          </SheetLine>
        </Sheet>
        <div className="mt-2">
          <Sheet
            doc="設計計算書"
            chap="4.2"
            title="曲げの照査(抜き書き)"
            page="4-2"
          >
            <SheetLine mark={look === 1}>
              底版 正の最大: M ={" "}
              <Loc O={O} id="m-bot" v={f2(m.M)} loc={L.moment(fx)} /> kN·m/m
              {m.cs && <>(ケース {m.cs})</>}、内側 {bar("botIn")}、d ={" "}
              {D_BOT.toFixed(1)} mm、σs = {f1(sm.ss)} ≤ {ALLOW.ssa} N/mm²
            </SheetLine>
          </Sheet>
        </div>
        {opened[1] && (
          <div className="mt-2">
            <Sheet
              project={false}
              doc="発注者の手計算のメモ"
              title="配筋図の鉄筋で、底版の中の σs を出し直す"
              page="—"
            >
              {fx ? (
                <SheetLine mark>
                  配筋図も {bar("botIn")}。As = {BAR_TBL[BOT.d].A} × 1000 /{" "}
                  {BOT.s} = {asOf(BOT.d, BOT.s).toFixed(0)} mm²/m で、計算書の
                  σs = {f1(sm.ss)} がそのまま成り立つ
                </SheetLine>
              ) : (
                <SheetLine mark>
                  As = {BAR_TBL[BOT.d].A} × 1000 / {S_DRAW} = {AS_R.toFixed(0)}{" "}
                  mm²/m、M = {f2(MR.M)}、d = {D_BOT.toFixed(1)} → σs ={" "}
                  <b>{f1(SR.ss)}</b> {SR.ss > ALLOW.ssa ? ">" : "≤"} {ALLOW.ssa}
                </SheetLine>
              )}
            </Sheet>
          </div>
        )}
      </>
    );
  },
  items: [
    {
      q: <>数量計算書の本数・質量は、照査した配筋(計算書)から再現できるか。</>,
      look: <>数量計算書 3.2 の底版の内側の行と、拾い方の決まりの行。</>,
      loc: botLoc(false),
      recv: [
        "ng",
        <>
          {QR.n} 本・{f1(QR.W)} kg は、配筋図の @{S_DRAW} から拾った値。計算書の
          @{BOT.s} なら {QF.n} 本・{f1(QF.W)} kg で、
          <b>{f1(QF.W - QR.W)} kg が費用に入っていない</b>
          。図面を直したら、数量も拾い直させる。
        </>,
      ],
      fixed: [
        "ok",
        <>
          @{BOT.s} で {QF.n} 本・{f1(QF.W)} kg。拾い方の決まりで数え直して一致。
        </>,
      ],
    },
    {
      q: (
        <>配筋図のとおりに造ると、計算書の曲げで鉄筋の応力度は許容値以下か。</>
      ),
      look: (
        <>
          計算書 4.2 の底版の正の最大の M
          と、配筋図の間隔(答え合わせで、手計算のメモが出る)。
        </>
      ),
      loc: L.moment(false),
      recv: [
        "ng",
        <>
          計算書の M = {f2(MR.M)} を図面の As {AS_R.toFixed(0)} で受けると σs ={" "}
          <b>
            {f1(SR.ss)} &gt; {ALLOW.ssa}
          </b>
          。この M
          は荷重の誤り(B2-3)を含むが、計算書の値のままでも、図面どおりに造ると照査で
          OK とした断面が成り立たない。せん断の τ = V/(b d)
          は鉄筋の量によらないので、この食い違いでは変わらない。
        </>,
      ],
      fixed: [
        "ok",
        <>
          直した計算書の M = {f2(MF.M)}(ケース {MF.cs})で、図面の @{BOT.s} の σs
          = {f1(bendStress(MF.M, asOf(BOT.d, BOT.s), D_BOT).ss)} ≤ {ALLOW.ssa}。
        </>,
      ],
    },
  ] as CheckItem[],
};

export function DrawingFig() {
  return (
    <ReviewFig
      n="B2.5-1"
      id="b25"
      title="照査した鉄筋が配筋図と数量に移っているかを、両方の向きで追う"
      caption={`案件の架空の計算書 5.1・4.2、配筋図 S-11 の鉄筋表、数量計算書 3.2(延長 ${SITE.length} m)。鉄筋の公称の断面積・単位質量は JIS の値、定着の長さ・端のあきは例の値。`}
      steps={[step1, step2]}
      names={NAMES}
    />
  );
}

/** 地図(#B)の行の文 */
export const SEE_B25 = `配筋図の底版の内側が ${bar("botIn", S_DRAW)} で、計算書の ${bar("botIn")} の半分。数量計算書も図面から拾って ${QR.n} 本・${f1(QR.W)} kg(計算書の配筋なら ${QF.n} 本・${f1(QF.W)} kg)。図面どおりに造ると σs = ${f1(SR.ss)} > ${ALLOW.ssa}。`;

/** 学習項目 1 の、見つかったことの表(値は計算から) */
export const FIND_B25: string[][] = [
  [
    "計算書 → 配筋図",
    "計算書 5.1",
    "配筋図 S-11 の鉄筋表",
    `底版の内側が、計算書 ${bar("botIn")}・図面 ${bar("botIn", S_DRAW)}。図面の鉄筋は照査した量の半分`,
  ],
  [
    "配筋図 → 数量",
    "数量計算書 3.2",
    "計算書 5.1・4.2",
    `数量も図面から拾って ${QR.n} 本・${f1(QR.W)} kg(照査した配筋なら ${QF.n} 本・${f1(QF.W)} kg)。図面どおりだと σs = ${f1(SR.ss)} > ${ALLOW.ssa}`,
  ],
];
