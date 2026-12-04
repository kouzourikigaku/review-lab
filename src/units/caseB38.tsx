// B3-8 の案件の図: 浮き上がりの照査で、重さに数えた物(内空の水)と、箱がいちばん軽い時(埋め戻しの前・排水を止めた後)を確かめる
import { BOX, SITE } from "./boxcase.ts";
import { DocTable } from "./boxKit.tsx";
import { Loc, ReviewFig, Sheet, SheetLine } from "./caseKit.tsx";
import type { CheckItem, PageCtx, Step } from "./caseKit.tsx";
import {
  FS_UPLIFT,
  TEMP,
  boxWeight,
  uplift,
  upliftBackfill,
} from "./boxmore.ts";
import { f2 } from "./caseDerive.ts";
import type { Focus } from "./structTypes.ts";

const NAMES = { recv: "受け取った成果品", fixed: "直した成果品" };
const LAY = {
  soil: "ghost",
  concrete: "solid",
  rebar: false,
  water: true,
  surcharge: false,
  pipe: false,
} as const;

const BW = boxWeight();
/** 完成時(内空に水を数えた・数えない)と、施工時(埋め戻しの前、内空は空) */
const UF = uplift(true, true);
const UE = uplift(true, false);
const UC = uplift(false, false);
/** 施工時に Fs = 1.2 になる、頂版の上の埋め戻しの厚さ */
const HB = upliftBackfill();
const UB = uplift(HB, false);
/** 底版の下面の深さ(GL から) */
const Z_BASE = BOX.cover + BOX.tTop + BOX.hIn + BOX.tBot;
const okng = (fs: number) => (fs >= FS_UPLIFT ? "≥" : "<");

const L = {
  full: (fx: boolean) =>
    ({
      view: "front",
      layers: LAY,
      loads: { uplift: true },
      extra: fx ? {} : { innerWater: true },
    }) as Partial<Focus>,
  water: {
    view: "front",
    layers: LAY,
    extra: { innerWater: true },
  } as Partial<Focus>,
  uplift: {
    view: "front",
    layers: LAY,
    loads: { uplift: true },
  } as Partial<Focus>,
  pit: (fx: boolean) =>
    ({
      view: "front",
      layers: LAY,
      loads: { uplift: true },
      extra: {
        open: "flooded",
        shoring: {
          gap: TEMP.gapNeed,
          quiet: true,
          ...(fx ? { secName: TEMP.secFix.name } : {}),
        },
      },
    }) as Partial<Focus>,
};

const step1: Step = {
  name: "重さに数えた物",
  caption: "設計計算書 2.5 の浮き上がり(完成時)",
  intro: (
    <>
      浮き上がりは、<b>箱がいちばん軽い時</b>
      に浮力に勝てるかを見る。重さには、<b>いつも有る物だけ</b>
      を数える。内空の水・上に載る車のように、無い時がある物は数えない。
    </>
  ),
  focus: (calc) => L.full(calc === "fixed") as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    const u = fx ? UE : UF;
    return (
      <Sheet
        doc="設計計算書"
        chap="2.5"
        title="浮き上がり(完成時、奥行き 1 m あたり)"
        page="2-7"
      >
        <DocTable
          head={["項目", "式", "kN/m"]}
          rows={[
            ["本体のコンクリート", `${f2(BW.A)} m² × ${BOX.gConc}`, f2(u.Wc)],
            [
              "頂版の上の土",
              `(${BOX.gSoil} × ${BOX.gwl.toFixed(1)} + ${BOX.gSat} × ${(BOX.cover - BOX.gwl).toFixed(1)})× ${f2(u.B)}`,
              f2(u.Ws),
            ],
            [
              <Loc O={O} id="ww" v="内空の水" loc={L.water} />,
              fx ? "数えない(空の時がある)" : `${BOX.gW} × ${f2(BW.inner)} m²`,
              f2(u.Ww),
            ],
            ["重さの合計 W", "", f2(u.W)],
            [
              <Loc O={O} id="U" v="浮力 U" loc={L.uplift} />,
              `${BOX.gW} × ${f2(u.hw)} × ${f2(u.B)}`,
              f2(u.U),
            ],
          ]}
          mark={look === 0 ? [2, 3] : look === 1 ? [4] : []}
          bad={!fx && opened[0] ? [2] : []}
        />
        <SheetLine mark={look === 0}>
          Fs = W / U = {f2(u.W)} / {f2(u.U)} = {f2(u.Fs)} {okng(u.Fs)}{" "}
          {FS_UPLIFT}
        </SheetLine>
        <p className="mt-1 text-[11.5px] text-slate-600">
          hw = 底版の下面 GL−{f2(Z_BASE)} − 地下水位 GL−{BOX.gwl.toFixed(1)} ={" "}
          {f2(u.hw)} m。側面の摩擦は見込まない。
        </p>
      </Sheet>
    );
  },
  items: [
    {
      q: <>重さに数えた物は、いつも有る物だけか。</>,
      look: <>2.5 の表の内空の水の行と、合計・Fs。</>,
      loc: L.water,
      recv: [
        "ng",
        <>
          内空の水 {f2(UF.Ww)} kN/m を重さに数え、Fs = {f2(UF.Fs)}
          。内空は空になる時がある(点検・清掃、水の無い時)。浮き上がりは軽い時で見るので、数えさせない。数えないと
          Fs = {f2(UE.Fs)}(まだ {FS_UPLIFT} 以上)。
        </>,
      ],
      fixed: [
        "ok",
        <>
          内空の水を数えず、Fs = {f2(UE.Fs)} ≥ {FS_UPLIFT}。
        </>,
      ],
    },
    {
      q: <>浮力の水位と幅は、柱状図・一般図と合うか。</>,
      look: <>2.5 の浮力の行と、表の下の hw。</>,
      loc: L.uplift,
      recv: [
        "ok",
        <>
          地下水位 GL−{BOX.gwl.toFixed(1)} m は柱状図 No.1(
          <a href="#B1-3" className="font-bold text-comp underline">
            B1-3
          </a>
          )、幅 {f2(UF.B)} m は箱の外幅で、合う。
        </>,
      ],
      fixed: ["ok", <>同じ。</>],
    },
  ] as CheckItem[],
};

const step2: Step = {
  name: "いちばん軽い時はいつか",
  caption: "計算書 2.5(施工時)と、施工計画書の排水",
  intro: (
    <>
      完成した箱より軽いのは、<b>埋め戻しの前</b>
      (頂版の上に土が無い)。その時に<b>排水を止めていると</b>
      、掘った中に地下水が戻り、浮力がかかる。施工計画書の排水を止める時期と合わせて見る。
    </>
  ),
  focus: (calc) => L.pit(calc === "fixed") as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    return (
      <>
        <Sheet doc="施工計画書" chap="3.4" title="排水" page="3-4">
          <SheetLine mark={look === 0} bad={!fx && opened[0]}>
            釜場の排水:{" "}
            <Loc
              O={O}
              id="drain"
              v={
                fx
                  ? `埋め戻しが頂版の上 ${f2(HB)} m(GL−${f2(BOX.cover - HB)} m)に届くまで続ける(計算書 2.5(2))`
                  : "本体のコンクリートを打ち終えたら(手順 ⑤ の後)止める"
              }
              loc={L.pit(fx)}
            />
          </SheetLine>
          <SheetLine>
            手順: ⑤ 側壁の上部・頂版 → ⑥ 外面の防水 → ⑦ 埋め戻し・切梁の撤去(
            <a href="#B1-4" className="font-bold text-comp underline">
              B1-4
            </a>
            )
          </SheetLine>
        </Sheet>
        <div className="mt-2">
          <Sheet
            doc="設計計算書"
            chap="2.5(2)"
            title="浮き上がり(施工時)"
            page="2-8"
          >
            {fx ? (
              <>
                <SheetLine mark={look === 0}>
                  埋め戻しの前・内空は空: W = {f2(UC.W)}(本体だけ)、U ={" "}
                  {f2(UC.U)}、Fs = {f2(UC.Fs)} &lt; {FS_UPLIFT}(1.0
                  を下回り、箱が浮く)
                </SheetLine>
                <SheetLine mark={look === 1}>
                  頂版の上に {f2(HB)} m 埋め戻すと W = {f2(UC.W)} + {f2(UB.Ws)}{" "}
                  = {f2(UB.W)}、Fs = {f2(UB.Fs)}
                  。排水はそれまで続ける
                </SheetLine>
              </>
            ) : (
              <SheetLine mark={look === 0 || look === 1} bad={opened[0]}>
                (施工時の照査が無い)
              </SheetLine>
            )}
          </Sheet>
        </div>
        {!fx && opened[0] && (
          <div className="mt-2">
            <Sheet
              project={false}
              doc="発注者のメモ"
              title="排水を止めた後、埋め戻しの前"
              page="—"
            >
              <SheetLine mark>
                水が GL−{SITE.gwlDepth.toFixed(1)} m まで戻ると、U = {f2(UC.U)}
                。重さは本体だけの {f2(UC.W)} で、Fs = {f2(UC.Fs)}
              </SheetLine>
            </Sheet>
          </div>
        )}
      </>
    );
  },
  items: [
    {
      q: <>箱がいちばん軽い時(埋め戻しの前)に、地下水が戻ることはないか。</>,
      look: <>施工計画書 3.4 の排水を止める時期と、手順の ⑤〜⑦。</>,
      loc: L.pit(false),
      recv: [
        "ng",
        <>
          排水を ⑤ の後に止めると、⑦
          の埋め戻しまでの間に、掘った中の水が地下水位まで戻る。頂版の上に土が無く、内空も空なので
          Fs = {f2(UC.Fs)}
          (答え合わせのメモ)で、箱が浮く。仕様書が求める施工時の照査(
          <a href="#B1-1" className="font-bold text-comp underline">
            B1-1
          </a>
          )も無い。
        </>,
      ],
      fixed: [
        "ok",
        <>
          施工時を照査し、Fs = {f2(UC.Fs)} &lt; {FS_UPLIFT}{" "}
          なので排水を続けることにした。
        </>,
      ],
    },
    {
      q: <>対策は、いつまで排水を続けるかを数で決めているか。</>,
      look: <>計算書 2.5(2)と、施工計画書 3.4。</>,
      loc: L.pit(false),
      recv: [
        "ng",
        <>
          照査が無いので、決まっていない。Fs = {FS_UPLIFT}{" "}
          になる埋め戻しの厚さを計算させ、排水を止める時期として施工計画書に書かせる。
        </>,
      ],
      fixed: [
        "ok",
        <>
          頂版の上 {f2(HB)} m(GL−{f2(BOX.cover - HB)} m)まで埋め戻すと Fs ={" "}
          {f2(UB.Fs)}
          。排水をそこまで続けると、計算書と施工計画書の両方に書いた。
        </>,
      ],
    },
  ] as CheckItem[],
};

export function UpliftCaseFig() {
  return (
    <ReviewFig
      n="B3.8-1"
      id="b38"
      title="浮き上がりの照査で、重さに数えた物と、箱がいちばん軽い時を確かめる"
      caption={`案件の架空の計算書 2.5 と施工計画書(奥行き 1 m あたり)。安全率の目安 ${FS_UPLIFT} は例の値で、側面の摩擦は見込まない。左の列の手順 2 は、排水を止めた後・埋め戻しの前の状態。`}
      steps={[step1, step2]}
      names={NAMES}
    />
  );
}

/** 地図(#B)の行の文 */
export const SEE_B38 = `浮き上がりの照査で内空の水を重さに数えた(Fs ${f2(UF.Fs)}。数えないと ${f2(UE.Fs)})。施工時の照査が無く、排水を止めた後・埋め戻しの前は Fs ${f2(UC.Fs)} で箱が浮く。`;

/** 学習項目 1 の、見つかったことの表(値は計算から) */
export const FIND_B38: string[][] = [
  [
    "重さに数えた物",
    "計算書 2.5",
    "いつも有る物か",
    `内空の水 ${f2(UF.Ww)} kN/m を数えて Fs ${f2(UF.Fs)}。数えないと ${f2(UE.Fs)}`,
  ],
  [
    "いちばん軽い時はいつか",
    "施工計画書 3.4・計算書 2.5",
    "排水を止める時期",
    `施工時の照査が無い。排水を止めた後・埋め戻しの前は Fs ${f2(UC.Fs)}。頂版の上 ${f2(HB)} m まで埋め戻すまで排水を続けさせる`,
  ],
];
