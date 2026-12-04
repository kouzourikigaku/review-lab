// B1-1 の案件の図: 特記仕様書の要求を、計算書の要求性能の表と成果品の一覧の中で 1 つずつ探す
import { HGT, SEC, SPAN } from "./boxcase.ts";
import { DocTable } from "./boxKit.tsx";
import { Loc, ReviewFig, Sheet } from "./caseKit.tsx";
import type { CheckItem, PageCtx, Step } from "./caseKit.tsx";
import { uplift } from "./boxmore.ts";
import { f2 } from "./caseDerive.ts";
import type { Focus } from "./structTypes.ts";

const NAMES = { recv: "受け取った成果品", fixed: "直した成果品" };
const GHOST = {
  soil: "ghost",
  concrete: "solid",
  rebar: false,
  water: false,
  surcharge: true,
  pipe: true,
} as const;

/** 仕様書・成果品の項目が指す場所 */
const L = {
  body: {
    hi: ["top", "bottom", "left", "right"],
    hiTone: "amber",
    view: "oblique",
  } as Partial<Focus>,
  quake: {
    extra: { quake: "survey" },
    view: "oblique",
    tags: [
      {
        at: [SEC.cx, SEC.yB - 0.55, -2],
        text: "地震の時は、地盤の変位で箱が揺すられる",
        tone: "amber",
      },
    ],
  } as Partial<Focus>,
  uplift: {
    loads: { uplift: true },
    view: "oblique",
    points: [{ at: [SPAN / 2, 0], text: "浮力(底版の下の水圧)" }],
  } as Partial<Focus>,
  temp: { extra: { shoring: { gap: 1.0 } }, view: "oblique" } as Partial<Focus>,
  open: { extra: { fem: {} }, view: "side" } as Partial<Focus>,
  durab: {
    hi: ["top", "bottom", "left", "right"],
    hiTone: "amber",
    view: "front",
    points: [{ at: [SPAN / 2, HGT], text: "かぶり 70(土の側)・50(内空の側)" }],
  } as Partial<Focus>,
};

function Spec({ O, mark = [] }: { O: string; mark?: number[] }) {
  return (
    <Sheet doc="特記仕様書" chap="第 3 条" title="設計の条件" page="2">
      <DocTable
        head={["項目", "指定"]}
        rows={[
          ["設計供用期間", <Loc O={O} id="sp-life" v="100 年" loc={L.durab} />],
          [
            "常時",
            <Loc
              O={O}
              id="sp-n"
              v="部材の応力度が許容応力度以下"
              loc={L.body}
            />,
          ],
          ["L1 地震", "地震の後も健全で、補修なしで使える"],
          [
            "L2 地震",
            <Loc
              O={O}
              id="sp-l2"
              v="損傷が限定的で、機能を速やかに回復できる"
              loc={L.quake}
            />,
          ],
          [
            "照査の範囲",
            <>
              <Loc O={O} id="sp-body" v="本体(常時・地震時)" loc={L.body} />、
              <Loc
                O={O}
                id="sp-up"
                v="浮き上がり(完成時・施工時)"
                loc={L.uplift}
              />
              、
              <Loc O={O} id="sp-temp" v="仮設(土留め・切梁)" loc={L.temp} />、
              <Loc O={O} id="sp-open" v="側壁の開口の周り" loc={L.open} />
            </>,
          ],
          ["適用基準", "カルバートの設計指針(架空)2024 年版"],
        ]}
        mark={mark}
      />
      <p className="mt-1 text-[11.5px] text-slate-600">
        発注者が示す書類。業務の範囲と、満たすべき性能を決める。
      </p>
    </Sheet>
  );
}

const step1: Step = {
  name: "要求を指標に",
  caption: "仕様書の要求性能と、計算書 1.2 の表",
  intro: (
    <>
      仕様書の言葉(「損傷が限定的」など)は、そのままでは合否が決まらない。計算書
      1.2 で、
      <b>何を(指標)・何と比べるか(制限値)・どこで照査したか</b>
      に直されているかを見る。
    </>
  ),
  focus: () => ({ view: "oblique", layers: GHOST, extra: { quake: "survey" } }),
  page: ({ calc, look, opened, O }: PageCtx) => {
    const l2 =
      calc === "fixed"
        ? [
            "L2 地震",
            "部材の曲げ・せん断",
            "降伏の曲げ・せん断耐力",
            "解析報告書(地震の時)5 章",
          ]
        : ["L2 地震", "—", "—", "別途"];
    return (
      <>
        <Spec
          O={O}
          mark={look === 0 ? [1] : look === 1 ? [3] : look === 2 ? [0] : []}
        />
        <Sheet
          doc="設計計算書"
          chap="1.2"
          title="要求性能と照査の方法"
          page="1-2"
        >
          <DocTable
            head={["状況", "指標", "制限値", "照査の場所"]}
            rows={[
              [
                "常時",
                <Loc O={O} id="r-n" v="応力度 σc・σs・τ" loc={L.body} />,
                "許容応力度",
                "計算書 4 章",
              ],
              [
                "L1 地震",
                "応力度",
                "許容応力度 × 1.5",
                "解析報告書(地震の時)4 章",
              ],
              [
                <Loc O={O} id="r-l2" v={l2[0]} loc={L.quake} />,
                l2[1],
                l2[2],
                l2[3],
              ],
              [
                <Loc O={O} id="r-d" v="耐久性" loc={L.durab} />,
                "かぶり・ひび割れ幅",
                "70・50 mm、0.005 c",
                "計算書 5 章",
              ],
            ]}
            mark={look === 0 ? [0] : look === 1 ? [2] : look === 2 ? [3] : []}
            bad={calc === "recv" && opened[1] ? [2] : []}
          />
        </Sheet>
      </>
    );
  },
  items: [
    {
      q: (
        <>
          常時の要求「応力度が許容応力度以下」は、指標と制限値に直されているか。
        </>
      ),
      look: <>仕様書の「常時」の行と、計算書 1.2 の「常時」の行。</>,
      loc: L.body,
      recv: [
        "ok",
        <>
          指標 = σc・σs・τ、制限値 = 許容応力度、照査は 4 章。仕様書の言葉と 1
          対 1 に対応している。
        </>,
      ],
      fixed: ["ok", <>受け取った成果品と同じ。</>],
    },
    {
      q: (
        <>
          L2
          地震の要求「損傷が限定的で、機能を速やかに回復できる」は、指標と制限値に直されているか。
        </>
      ),
      look: (
        <>
          仕様書の「L2 地震」の行と、計算書 1.2 の「L2
          地震」の行(指標・制限値・照査の場所の 3 つの欄)。
        </>
      ),
      loc: L.quake,
      recv: [
        "ng",
        <>
          行はあるが、指標と制限値が空欄で、照査の場所は「別途」。
          <b>
            何を確かめれば要求を満たすのかが決まっておらず、照査もされていない
          </b>
          。「別途」が何を指すかを質問し、指標・制限値・照査を求める(手順 2
          で、成果品の一覧にも無いことを確かめる)。
        </>,
      ],
      fixed: [
        "ok",
        <>
          指標 = 部材の曲げ・せん断、制限値 =
          降伏の曲げ・せん断耐力(損傷を限定する)、照査は解析報告書(地震の時)5
          章。地震の時の地盤の変位の求め方は{" "}
          <a href="#B3-7" className="font-bold text-comp underline">
            B3-7
          </a>
          。
        </>,
      ],
    },
    {
      q: <>設計供用期間 100 年は、何で確かめているか。</>,
      look: <>仕様書の「設計供用期間」と、計算書 1.2 の「耐久性」の行。</>,
      loc: L.durab,
      recv: [
        "ok",
        <>
          かぶり(土の側 70・内空の側 50 mm)とひび割れ幅で、5
          章で照査している。期間と耐久性の照査がつながっている。
        </>,
      ],
      fixed: ["ok", <>受け取った成果品と同じ。</>],
    },
  ] as CheckItem[],
};

const step2: Step = {
  name: "範囲を一覧で",
  caption: "仕様書の照査の範囲と、成果品の一覧",
  intro: (
    <>
      仕様書の「照査の範囲」を 1 つずつ拾い、
      <b>成果品のどの書類のどの章にあるか</b>
      を一覧(目次)で探す。名前があっても、中身の場合分けが足りないことがある。
    </>
  ),
  focus: () => ({ view: "oblique", layers: GHOST }),
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    const rows = [
      ["設計計算書", <Loc O={O} id="l-c4" v="4 断面計算(常時)" loc={L.body} />],
      [
        "設計計算書",
        <Loc
          O={O}
          id="l-c25"
          v={fx ? "2.5 浮き上がり(完成時・施工時)" : "2.5 浮き上がり(完成時)"}
          loc={L.uplift}
        />,
      ],
      [
        "解析報告書(開口の周りの FEM)",
        <Loc
          O={O}
          id="l-f2"
          v={
            fx
              ? "1〜5 目的・モデル・結果・照査・検算"
              : "1〜3 目的・モデル・結果"
          }
          loc={L.open}
        />,
      ],
      [
        "解析報告書(地震の時)",
        <Loc
          O={O}
          id="l-f4"
          v="2〜4 地盤の条件・地盤の変位・L1 地震(応答変位法)"
          loc={L.quake}
        />,
      ],
      ...(fx
        ? [
            [
              "解析報告書(地震の時)",
              <Loc
                O={O}
                id="l-f5"
                v="5 L2 地震(応答変位法・部材の非線形)"
                loc={L.quake}
              />,
            ],
          ]
        : []),
      [
        "施工計画書",
        <Loc O={O} id="l-t" v="3 仮設(土留め・切梁)" loc={L.temp} />,
      ],
      ["図面・数量", "一般図・配筋図・仮設図、数量計算書"],
    ];
    const m =
      look === 0
        ? [0]
        : look === 1
          ? [3, ...(fx ? [4] : [])]
          : look === 2
            ? [1]
            : [];
    return (
      <>
        <Spec O={O} mark={look === null ? [] : [4]} />
        <Sheet doc="成果品の一覧" title="納める書類と章(目次)" page="0-1">
          <DocTable
            head={["書類", "章"]}
            rows={rows}
            mark={m}
            bad={
              !fx ? [...(opened[1] ? [3] : []), ...(opened[2] ? [1] : [])] : []
            }
          />
          {!fx && opened[1] && (
            <p className="mt-1 text-[11.5px] font-bold text-rose-700">
              L2 地震の章が無い(L1 の章だけ)
            </p>
          )}
        </Sheet>
      </>
    );
  },
  items: [
    {
      q: <>「本体(常時)」の照査は、成果品にあるか。</>,
      look: <>一覧の、設計計算書 4 章。</>,
      loc: L.body,
      recv: [
        "ok",
        <>
          4 章 断面計算(常時)にある。中身の照査の漏れは{" "}
          <a href="#B2-4" className="font-bold text-comp underline">
            B2-4
          </a>{" "}
          で確かめる。
        </>,
      ],
      fixed: ["ok", <>同じ。</>],
    },
    {
      q: <>「本体(地震時)」は、L1 と L2 の両方があるか。</>,
      look: <>一覧の、解析報告書(地震の時)の章(地震の章が何章あるか)。</>,
      loc: L.quake,
      recv: [
        "ng",
        <>
          解析報告書(地震の時)4 章の <b>L1 地震だけ</b>。L2 地震の章が無い。手順
          1 の「別途」は、成果品のどこにも無かった。L2 の照査を追加させる。
        </>,
      ],
      fixed: ["ok", <>5 章 L2 地震(応答変位法・部材の非線形)を加えた。</>],
    },
    {
      q: <>「浮き上がり(完成時・施工時)」の両方があるか。</>,
      look: <>一覧の、設計計算書 2.5(題の括弧の中の場合分け)。</>,
      loc: L.uplift,
      recv: [
        "ng",
        <>
          2.5 はあるが「完成時」だけで、仕様書が求める<b>施工時が無い</b>
          。埋め戻しの前(施工時)は頂版の上の土が無く、箱が軽い。施工時の照査を追加させる。中身は{" "}
          <a href="#B3-8" className="font-bold text-comp underline">
            B3-8
          </a>
          (内空が空の完成時の安全率 {f2(uplift(true, false).Fs)}、埋め戻しの前{" "}
          {f2(uplift(false, false).Fs)})。
        </>,
      ],
      fixed: ["ok", <>完成時・施工時の両方を照査した。</>],
    },
  ] as CheckItem[],
};

export function SpecFig() {
  return (
    <ReviewFig
      n="B1.1-1"
      id="b11"
      title="仕様書の要求を、計算書と成果品の一覧の中で 1 つずつ探す"
      caption="案件の架空の特記仕様書・計算書 1.2・成果品の一覧。紫の下線の項目は、押すと左の列の模型・図面で場所が出る(教材の印)。仕様書の表現と指針の名前は説明のための例。"
      steps={[step1, step2]}
      names={NAMES}
    />
  );
}
