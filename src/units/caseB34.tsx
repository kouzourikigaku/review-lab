// B3-4 の案件の図: 開口の周りの FEM の応力図(コンター)の定義・凡例を読み、判定にどの値を使っているかを確かめる
import { BOX } from "./boxcase.ts";
import { DocTable } from "./boxKit.tsx";
import { Loc, ReviewFig, Sheet, SheetLine } from "./caseKit.tsx";
import type { CheckItem, PageCtx, Step } from "./caseKit.tsx";
import { FEM_MESH, OPEN, crackM, femOpen } from "./boxmore.ts";
import { f2 } from "./caseDerive.ts";
import type { Focus } from "./structTypes.ts";

const NAMES = { recv: "受け取った報告書", fixed: "直した報告書" };
const LAY = {
  soil: "ghost",
  concrete: "solid",
  rebar: false,
  water: false,
  surcharge: false,
  pipe: true,
} as const;

const FR = femOpen("fixed");
const FF = femOpen("spring");
const FF2 = femOpen("spring", { dry: true });
const PEAK_R = FR.peak(FEM_MESH.recv);
const BAND_R = FR.band(FEM_MESH.recv);
const PEAK_F = FF.peak(FEM_MESH.fixed);
const BAND_F = FF.band(FEM_MESH.fixed);
const BAND_F2 = FF2.band(FEM_MESH.fixed);
/** 寸法を半分にするたびの、隅の応力の倍率(B3-2) */
const GROW = FF.peak(25) / FF.peak(50);
const FT = crackM(BOX.tWall).ft;
/** 隅の斜めの補強筋(構造細目の例) */
const DIAG = { d: 16, n: 2 };

const L = {
  map: (fx: boolean) =>
    ({
      view: "side",
      layers: LAY,
      extra: {
        fem: { contour: fx ? true : "fixed", tone: fx ? "teal" : "red" },
      },
    }) as Partial<Focus>,
  corner: (fx: boolean) =>
    ({
      view: "side",
      layers: LAY,
      extra: {
        fem: { contour: fx ? true : "fixed", tone: fx ? "teal" : "red" },
      },
      hi: ["pipe"],
      hiTone: "amber",
    }) as Partial<Focus>,
};

const step1: Step = {
  name: "応力図を読む",
  caption: "解析報告書 3.1 の応力図(図 3-1)と凡例",
  intro: (
    <>
      応力図は、<b>どの面の・どの向きの応力か</b>、<b>凡例の色の範囲</b>
      を読んでから見る。ソフトの既定の図は、凡例が最大値に合わせて自動で伸び縮みするので、小さい値でも赤く塗られる。
    </>
  ),
  focus: (calc) => L.map(calc === "fixed") as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    return (
      <Sheet
        doc="解析報告書(開口の周りの FEM)"
        chap="3.1"
        title="応力図(抜き書き)"
        page="3-2"
      >
        <SheetLine mark={look === 0} bad={!fx && opened[0]}>
          図 3-1:{" "}
          <Loc
            O={O}
            id="map"
            v={
              fx
                ? "側壁の外面の、鉛直方向の曲げ応力 σy(引張が正、N/mm²)"
                : "応力のコンター"
            }
            loc={L.map(fx)}
          />
        </SheetLine>
        <SheetLine mark={look === 1}>
          凡例:{" "}
          {fx ? (
            <>0 〜 ft = {f2(FT)} で固定。ft を超える所を赤、圧縮を青</>
          ) : (
            <>自動(0 〜 最大 {f2(PEAK_R)} を青 〜 赤)</>
          )}
        </SheetLine>
        <SheetLine>
          読み取り: 開口の周り(縁から {(OPEN.w / 2).toFixed(1)} m
          を拡大した図)の最大は開口の隅で {fx ? f2(PEAK_F) : f2(PEAK_R)}{" "}
          N/mm²(要素 {fx ? FEM_MESH.fixed : FEM_MESH.recv} mm)
        </SheetLine>
        <p className="mt-1 text-[11.5px] text-slate-600">
          左の列の色は、ft で固定した凡例で塗り直した物(3D の下の札が凡例)。
        </p>
      </Sheet>
    );
  },
  items: [
    {
      q: <>図の量(どの面・どの向き・符号・単位)が書かれているか。</>,
      look: <>報告書 3.1 の図 3-1 の題。</>,
      loc: L.map(false),
      recv: [
        "ng",
        <>
          「応力のコンター」だけ。シェルの応力は外面・内面・中央で違い、向き(鉛直・水平・主応力)でも違う。照査に使う量(外面の鉛直の曲げ)を、題と凡例に書かせる。
        </>,
      ],
      fixed: [
        "ok",
        <>外面の鉛直方向の曲げ応力 σy、引張が正、N/mm² と書いた。</>,
      ],
    },
    {
      q: <>凡例の色の範囲は、判定の目安と比べられる形か。</>,
      look: <>報告書 3.1 の凡例の行と、左の列の色。</>,
      loc: L.map(false),
      recv: [
        "note",
        <>
          自動の凡例で、最大 {f2(PEAK_R)}
          が赤になる。色だけを見ると隅が危なく見え、値を見ると小さい。どちらも、判定の目安(ft
          = {f2(FT)})と比べた形になっていない。ft
          で固定した凡例にさせる。左の列は FEM
          の範囲の全体を固定の凡例で塗った物で、開口の周りは淡い(赤は壁の上の端
          = 頂版との隅の曲げ)。
        </>,
      ],
      fixed: [
        "ok",
        <>
          0〜ft で固定。開口の周りでは隅だけが ft
          を超えて赤。壁の上・下の端の赤は頂版・底版との隅の曲げで、計算書 4.2
          で照査している所。
        </>,
      ],
    },
  ] as CheckItem[],
};

const step2: Step = {
  name: "どの値で判定するか",
  caption: "解析報告書 3.2 の結論(直した報告書は 4 章の照査)",
  intro: (
    <>
      判定には、<b>要素を細かくしても変わらない量</b>
      (帯の曲げなどの断面力)を使う。入隅の点の応力は細かくするほど増え続ける(
      <a href="#B3-2" className="font-bold text-comp underline">
        B3-2
      </a>
      )ので、その値で「小さい」とも「大きい」とも言えない。隅は、値ではなく構造細目で手当てする。
    </>
  ),
  focus: (calc) => L.corner(calc === "fixed") as Omit<Focus, "key" | "caption">,
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    return (
      <>
        <Sheet
          doc="解析報告書(開口の周りの FEM)"
          chap={fx ? "4" : "3.2"}
          title={fx ? "照査" : "結論"}
          page={fx ? "4-1" : "3-3"}
        >
          {fx ? (
            <>
              <SheetLine mark={look === 0}>
                4.1 帯の曲げ: {f2(BAND_F)}(ケース 1)・{f2(BAND_F2)}(ケース
                2)kN·m/m。要素 {FEM_MESH.fixed} mm
                で収束を確かめた値(2.3)。補強筋を足した鉄筋で σs ≤ 180(B3-1)
              </SheetLine>
              <SheetLine mark={look === 1}>
                4.2 開口の隅:{" "}
                <Loc O={O} id="corner" v="入隅の特異点" loc={L.corner(fx)} />
                。値は要素の寸法で決まるので判定に使わない。ひび割れる前提で、各隅に斜めの補強筋
                D{DIAG.d} を {DIAG.n} 本ずつ入れ、ひび割れの幅を抑える
              </SheetLine>
            </>
          ) : (
            <>
              <DocTable
                head={["着目する所", "量", "値"]}
                rows={[
                  ["開口の横の帯", "曲げの平均 kN·m/m", f2(BAND_R)],
                  [
                    <Loc O={O} id="corner" v="開口の隅" loc={L.corner(fx)} />,
                    `最大の応力 N/mm²(要素 ${FEM_MESH.recv} mm)`,
                    f2(PEAK_R),
                  ],
                ]}
                mark={look === 0 ? [1] : []}
              />
              <SheetLine
                mark={look === 0 || look === 1}
                bad={opened[0] || opened[1]}
              >
                3.2 結論: 開口の周りの応力は小さく、開口の補強は要らない。
              </SheetLine>
            </>
          )}
        </Sheet>
        {!fx && opened[0] && (
          <div className="mt-2">
            <Sheet
              project={false}
              doc="発注者のメモ"
              title="隅の値は、要素の寸法で決まる"
              page="—"
            >
              <SheetLine mark>
                入隅の応力は、要素の寸法を半分にするたびに約 {GROW.toFixed(2)}{" "}
                倍(B3-2)。{FEM_MESH.recv} mm の {f2(PEAK_R)}{" "}
                は、要素を細かくすれば ft
                を超えるかもしれない値で、「小さい」の根拠にならない
              </SheetLine>
            </Sheet>
          </div>
        )}
      </>
    );
  },
  items: [
    {
      q: <>結論・判定に使った値は、要素を細かくしても変わらない量か。</>,
      look: <>報告書 3 章の表の隅の行と、3.2 の結論。</>,
      loc: L.corner(false),
      recv: [
        "ng",
        <>
          結論の「応力は小さい」は、隅の最大 {f2(PEAK_R)}
          を見たもの。入隅の点の値は要素の寸法で決まり(答え合わせのメモ)、判定に使えない。判定は帯の曲げ(断面力)で、4.2
          の許容応力度で行わせる。
        </>,
      ],
      fixed: [
        "ok",
        <>
          帯の曲げ {f2(BAND_F)}・{f2(BAND_F2)}{" "}
          で照査し、隅の値は判定に使わないと書いた。
        </>,
      ],
    },
    {
      q: <>判定に使えない隅は、どう手当てしているか。</>,
      look: <>3.2 の結論(直した報告書は 4.2 の開口の隅)。</>,
      loc: L.corner(true),
      recv: [
        "ng",
        <>
          「補強は要らない」で、隅の手当てが無い。正しいモデル・細かい要素では隅の値は
          ft = {f2(FT)} を超える({FEM_MESH.fixed} mm で {f2(PEAK_F)}
          )。ひび割れる前提で、斜めの補強筋を入れさせる。
        </>,
      ],
      fixed: [
        "ok",
        <>
          隅はひび割れる前提にし、各隅に D{DIAG.d} を {DIAG.n}{" "}
          本ずつ斜めに入れた(構造細目)。
        </>,
      ],
    },
  ] as CheckItem[],
};

export function StressMapFig() {
  return (
    <ReviewFig
      n="B3.4-1"
      id="b34"
      title="応力図の定義と凡例を読み、判定に使う値を確かめる"
      caption={`案件の架空の解析報告書(B3-1〜B3-3 と同じ開口 ${OPEN.w} × ${OPEN.h} m の周りの FEM)。左の列の色は、帯の曲げと入隅の形から作った模式で、受け取った報告書は底版の下を固定したモデル、直した報告書は地盤のばねのモデル。斜めの補強筋の本数は例。`}
      steps={[step1, step2]}
      names={NAMES}
    />
  );
}

/** 地図(#B)の行の文 */
export const SEE_B34 = `応力図の量(面・向き)が書かれず、凡例は自動。結論の「応力は小さい」は、開口の隅の最大 ${f2(PEAK_R)}(入隅の特異点の値)を見たもので、判定に使えない。隅の手当ても無い。`;

/** 学習項目 1 の、見つかったことの表(値は計算から) */
export const FIND_B34: string[][] = [
  [
    "応力図を読む",
    "解析報告書 3.1",
    "照査に使う量",
    "図の量(面・向き・符号)が無く、凡例は自動で最大に合わせている",
  ],
  [
    "どの値で判定するか",
    "解析報告書 3.2",
    "B3-2 の収束の表",
    `結論は隅の最大 ${f2(PEAK_R)}(特異点)を見たもの。帯の曲げで判定させ、隅は斜めの補強筋で手当てさせる`,
  ],
];
