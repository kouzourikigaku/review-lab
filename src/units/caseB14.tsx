// B1-4 の案件の図: 施工計画書の仮設図(土留め・切梁)で、箱が造れるか(外側の型枠・防水の作業の空間)と、
// 掘削の幅と切梁の計算の前提が合うかを確かめる
import { BOX, SEC, SPAN } from "./boxcase.ts";
import { DocTable } from "./boxKit.tsx";
import { Loc, ReviewFig, Sheet, SheetLine } from "./caseKit.tsx";
import type { CheckItem, PageCtx, Step } from "./caseKit.tsx";
import { TEMP, excWidth, strutCheck } from "./boxmore.ts";
import { f2 } from "./caseDerive.ts";
import type { Focus } from "./structTypes.ts";

const NAMES = { recv: "受け取った成果品", fixed: "直した成果品" };
const LAY = {
  soil: "ghost",
  concrete: "solid",
  rebar: false,
  water: false,
  surcharge: false,
  pipe: false,
} as const;

/** 箱の外幅(側壁の外面の間) */
const BW = SPAN + BOX.tWall;
/** 底版の下面の深さ(GL から) */
const Z_BASE = BOX.cover + BOX.tTop + BOX.hIn + BOX.tBot;
/** 側壁の高さの中ほど(骨組の座標) */
const HALF = (SEC.yB + SEC.yT) / 2;
const gapOf = (fx: boolean) => (fx ? TEMP.gapNeed : TEMP.gapRecv);
const S_RECV = strutCheck(TEMP.lRecv);
const S_FULL_R = strutCheck(excWidth(TEMP.gapRecv));
const S_FULL_F = strutCheck(excWidth(TEMP.gapNeed));

const shoring = (fx: boolean, strut = false) =>
  ({
    view: "front",
    layers: LAY,
    extra: {
      open: true,
      shoring: {
        gap: gapOf(fx),
        tone: fx ? "teal" : "red",
        ...(strut ? { strutTone: fx ? "teal" : "red" } : {}),
        ...(fx ? { secName: TEMP.secFix.name } : {}),
      },
    },
  }) as Partial<Focus>;
const L = {
  gap: (fx: boolean) =>
    ({
      ...shoring(fx),
      hi: ["left", "right"],
      hiTone: fx ? "amber" : "red",
      points: [{ at: [SEC.xR + gapOf(fx) / 2, HALF] }],
    }) as Partial<Focus>,
  strut2: (fx: boolean) =>
    ({
      ...shoring(fx),
      points: [
        {
          at: [SEC.xL - gapOf(fx) / 2, SEC.gl - TEMP.struts[1]],
          text: `2 段目 GL−${TEMP.struts[1].toFixed(1)}(盛替え)`,
        },
      ],
    }) as Partial<Focus>,
  strut: (fx: boolean) =>
    ({
      ...shoring(fx, true),
      points: [
        {
          at: [SPAN / 2, SEC.gl - TEMP.struts[0]],
          text: `1 段目 GL−${TEMP.struts[0].toFixed(1)}: 長さ ${f2(excWidth(gapOf(fx)))} m`,
        },
      ],
    }) as Partial<Focus>,
  depth: (fx: boolean) =>
    ({
      ...shoring(fx),
      hi: ["bottom"],
      hiTone: "amber",
      dims: [
        {
          a: [SPAN + 1.4, SEC.gl - TEMP.depth],
          b: [SPAN + 1.4, SEC.gl],
          text: `掘削 ${f2(TEMP.depth)} m`,
          tone: "amber",
        },
      ],
    }) as Partial<Focus>,
};

function Plan({
  fx,
  O,
  mark,
  bad,
}: {
  fx: boolean;
  O: string;
  mark: number[];
  bad: number[];
}) {
  return (
    <Sheet
      doc="施工計画書"
      chap="3"
      title="仮設(土留め・切梁)と施工の手順"
      page="3-1"
    >
      <DocTable
        head={["項目", "計画"]}
        rows={[
          ["土留めの壁", "鋼矢板、切梁 2 段(図 T-01)"],
          [
            "壁の内面と側壁の外面の離れ",
            <Loc
              O={O}
              id="p-gap"
              v={`${f2(gapOf(fx))} m(両側)`}
              loc={L.gap(fx)}
            />,
          ],
          [
            "切梁の深さ",
            <Loc
              O={O}
              id="p-st"
              v={`1 段目 GL−${TEMP.struts[0].toFixed(1)}・2 段目 GL−${TEMP.struts[1].toFixed(1)}`}
              loc={L.strut2(fx)}
            />,
          ],
          [
            "施工の手順",
            <>
              ① 掘削・切梁 → ② 均し → ③ 底版と側壁の下部 → ④{" "}
              <Loc
                O={O}
                id="p-mk"
                v="2 段目を、側壁の下部と土留めの壁の間の短い梁に盛り替える"
                loc={L.strut2(fx)}
              />{" "}
              → ⑤ 側壁の上部・頂版(<b>外側の型枠</b>)→ ⑥ 型枠を外し、
              <b>外面の防水</b> → ⑦ 埋め戻し・切梁の撤去
            </>,
          ],
        ]}
        mark={mark}
        bad={bad}
      />
    </Sheet>
  );
}

const step1: Step = {
  name: "作業の空間",
  caption: "施工計画書 3 と仮設図 T-01(埋め戻しの前)",
  intro: (
    <>
      施工の手順の 1 つずつについて、<b>その作業をする人と物が、どこに入るか</b>
      を仮設図で確かめる。完成した形の図面(一般図)だけでは、造れるかは分からない。
    </>
  ),
  focus: (calc) => shoring(calc === "fixed"),
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    return (
      <Plan
        fx={fx}
        O={O}
        mark={look === 0 ? [1, 3] : look === 1 ? [2, 3] : []}
        bad={!fx && opened[0] ? [1] : []}
      />
    );
  },
  items: [
    {
      q: <>側壁の外側の型枠を組んで外し、外面の防水をする空間があるか。</>,
      look: <>壁の内面と側壁の外面の離れと、手順の ⑤・⑥。</>,
      loc: L.gap(false),
      recv: [
        "ng",
        <>
          離れは <b>{f2(TEMP.gapRecv)} m</b>。型枠のパネルと締め付けの材だけで約
          0.3
          m、人が入って組み立て・解体する幅と、防水のシートを貼る作業を足すと、
          {f2(TEMP.gapNeed)} m は要る(例の値)。{f2(TEMP.gapRecv)} m
          では型枠を外せず、防水もできない。離れを広げさせる。
        </>,
      ],
      fixed: [
        "ok",
        <>
          離れを {f2(TEMP.gapNeed)} m にした。掘削の幅は{" "}
          {f2(excWidth(TEMP.gapRecv))} → {f2(excWidth(TEMP.gapNeed))} m
          に広がる(手順 2)。
        </>,
      ],
    },
    {
      q: (
        <>2 段目の切梁は、側壁の高さの中を通る。側壁を打つ前に、どう外すか。</>
      ),
      look: (
        <>切梁の深さ(2 段目 GL−{TEMP.struts[1].toFixed(1)})と、手順の ③・④。</>
      ),
      loc: L.strut2(false),
      recv: [
        "ok",
        <>
          箱は GL−{BOX.cover.toFixed(1)}〜{f2(Z_BASE)} m で、2 段目の切梁(GL−
          {TEMP.struts[1].toFixed(1)})を横切る。手順 ④
          で、側壁の下部を打ってから短い梁に盛り替え、全幅の切梁を外す、と書かれている。盛り替えの梁を受ける時の、側壁の下部のコンクリートの強度(打ってからの日数)も質問するとよい。
        </>,
      ],
      fixed: ["ok", <>同じ。</>],
    },
  ] as CheckItem[],
};

const step2: Step = {
  name: "幅と切梁の計算",
  caption: "掘削の幅・深さと、施工計画書 4.2 の切梁の照査",
  intro: (
    <>
      仮設図の寸法は、仮設の計算の前提になる。
      <b>掘削の幅(= 切梁の長さ)と深さ</b>
      が、一般図の箱の寸法と、切梁の計算の座屈の長さに正しく移っているかを確かめる。
    </>
  ),
  focus: (calc) => shoring(calc === "fixed", true),
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    const g = gapOf(fx);
    return (
      <>
        <Sheet
          doc="施工計画書"
          chap="3.2"
          title="掘削の寸法(図 T-01)"
          page="3-2"
        >
          <DocTable
            head={["項目", "式", "値 m"]}
            rows={[
              [
                "掘削の幅(= 切梁の長さ)",
                `${f2(BW)} + 2 × ${f2(g)}`,
                <Loc O={O} id="w-b" v={f2(excWidth(g))} loc={L.strut(fx)} />,
              ],
              [
                "掘削の深さ",
                `${f2(Z_BASE)} + 0.30(均し・砕石)`,
                <Loc O={O} id="w-d" v={f2(TEMP.depth)} loc={L.depth(fx)} />,
              ],
            ]}
            mark={look === 0 ? [0] : look === 1 ? [1] : []}
          />
        </Sheet>
        <Sheet
          doc="施工計画書"
          chap="4.2"
          title="切梁の照査(1 段目、1 本あたり)"
          page="4-3"
        >
          <DocTable
            head={["項目", "値"]}
            rows={
              fx
                ? [
                    ["軸力 N", `${TEMP.N} kN`],
                    [
                      "座屈の長さ",
                      <Loc
                        O={O}
                        id="s-l"
                        v={`${f2(excWidth(g))} m(切梁の全長。中間杭なし)`}
                        loc={L.strut(fx)}
                      />,
                    ],
                    ["部材", `${TEMP.secFix.name} に上げた(照査は B3-6)`],
                  ]
                : [
                    ["軸力 N", `${TEMP.N} kN`],
                    [
                      "座屈の長さ",
                      <Loc
                        O={O}
                        id="s-l"
                        v={`${f2(TEMP.lRecv)} m(中間杭の間隔)`}
                        loc={L.strut(fx)}
                      />,
                    ],
                    ["部材", TEMP.sec.name],
                    [
                      "σ / σca",
                      `${f2(S_RECV.s)} / ${f2(S_RECV.sca)} = ${f2(S_RECV.ratio)} ≤ 1.0 OK`,
                    ],
                  ]
            }
            mark={look === 0 ? [1] : []}
            bad={!fx && opened[0] ? [1] : []}
          />
          {!fx && opened[0] && (
            <SheetLine bad>
              仮設図 T-01 に中間杭は無い(箱の中を通るので立てられない)
            </SheetLine>
          )}
        </Sheet>
      </>
    );
  },
  items: [
    {
      q: <>切梁の計算の座屈の長さは、仮設図の切梁と合うか。</>,
      look: (
        <>
          3.2 の掘削の幅と、4.2
          の座屈の長さ。左の列の仮設図で、切梁の途中に支え(中間杭)があるか。
        </>
      ),
      loc: L.strut(false),
      recv: [
        "ng",
        <>
          計算は座屈の長さ {f2(TEMP.lRecv)} m(中間杭の間隔)としたが、
          <b>仮設図に中間杭は無い</b>
          。杭は箱の位置を通るので立てられない。座屈の長さは切梁の全長{" "}
          {f2(excWidth(TEMP.gapRecv))} m で、そのときの σ/σca ={" "}
          {f2(S_FULL_R.ratio)}。いまは足りるが、手順 1 の離れを直すと{" "}
          {f2(excWidth(TEMP.gapNeed))} m で {f2(S_FULL_F.ratio)}
          (足りない)。中身は{" "}
          <a href="#B3-6" className="font-bold text-comp underline">
            B3-6
          </a>
          。
        </>,
      ],
      fixed: [
        "ok",
        <>
          座屈の長さを切梁の全長 {f2(excWidth(TEMP.gapNeed))} m にし、部材を{" "}
          {TEMP.secFix.name} に上げた(σ/σca ={" "}
          {f2(strutCheck(excWidth(TEMP.gapNeed), TEMP.N, TEMP.secFix).ratio)})。
        </>,
      ],
    },
    {
      q: <>掘削の深さは、一般図の底版の下面の深さと合うか。</>,
      look: <>3.2 の掘削の深さと、一般図(底版の下面 GL−{f2(Z_BASE)} m)。</>,
      loc: L.depth(false),
      recv: [
        "ok",
        <>
          {f2(Z_BASE)} + 0.30 = {f2(TEMP.depth)} m で合う。
        </>,
      ],
      fixed: ["ok", <>同じ。</>],
    },
  ] as CheckItem[],
};

export function TempFig() {
  return (
    <ReviewFig
      n="B1.4-1"
      id="b14"
      title="施工計画書の仮設図で、箱が造れるか・仮設の計算の前提が合うかを確かめる"
      caption={`案件の架空の施工計画書と仮設図 T-01(埋め戻しの前)。土留めの壁の色は、受け取った = 赤・直した = 青緑。切梁は ${TEMP.sec.name} を 2 段。型枠・防水に要る離れ ${f2(TEMP.gapNeed)} m と、切梁の軸力は説明のための例の値。`}
      steps={[step1, step2]}
      names={NAMES}
    />
  );
}

/** 地図(#B)の行の文 */
export const SEE_B14 = `土留めの壁と側壁の外面の離れが ${f2(TEMP.gapRecv)} m で、外側の型枠を外せず、防水もできない。切梁の座屈の長さは、無い中間杭を前提にしていた。`;

/** 学習項目 1 の、見つかったことの表(値は計算から) */
export const FIND_B14: string[][] = [
  [
    "作業の空間",
    "施工計画書 3(離れ・切梁・手順)",
    "仮設図 T-01・一般図",
    `土留めの壁と側壁の外面の離れが ${f2(TEMP.gapRecv)} m(要るのは ${f2(TEMP.gapNeed)} m)で、外側の型枠を外せず、防水もできない`,
  ],
  [
    "幅と切梁の計算",
    "施工計画書 3.2・4.2",
    "仮設図 T-01",
    `座屈の長さを ${f2(TEMP.lRecv)} m(中間杭)としたが、中間杭は無い。離れを直すと ${f2(excWidth(TEMP.gapNeed))} m で σ/σca = ${f2(S_FULL_F.ratio)}(B3-6)`,
  ],
];
