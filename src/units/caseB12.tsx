// B1-2 の案件の図: 計算書が使った基準の版を、仕様書の指定と照合し、版の違いが効く条項を荷重の表までたどる
import { BOX, HGT, RECEIVED, SEC, SPAN, boxLoads } from "./boxcase.ts";
import { DocTable } from "./boxKit.tsx";
import { Loc, ReviewFig, Sheet, SheetLine } from "./caseKit.tsx";
import type { CheckItem, PageCtx, Step } from "./caseKit.tsx";
import { f2 } from "./caseDerive.ts";
import { ParamTok } from "./structure.tsx";
import type { Focus } from "./structTypes.ts";

const NAMES = { recv: "受け取った成果品", fixed: "直した成果品" };
const GHOST = {
  soil: "ghost",
  concrete: "solid",
  rebar: false,
  water: false,
  surcharge: true,
  pipe: false,
} as const;

const LR = boxLoads(RECEIVED);
const LF = boxLoads({});
/** 側壁の上端の、上載荷重による横の圧力(K0 × q) */
const KQ = BOX.K0 * BOX.live;

const L = {
  top: {
    hi: ["top"],
    hiTone: "amber",
    view: "oblique",
    loads: { topLoad: true },
  } as Partial<Focus>,
  topMissing: {
    hi: ["top"],
    hiTone: "red",
    view: "front",
    loads: { topLoad: "recvMissing" },
  } as Partial<Focus>,
  cover: {
    view: "front",
    dims: [
      {
        a: [SPAN + 0.9, SEC.yT],
        b: [SPAN + 0.9, SEC.gl],
        text: `土被り ${BOX.cover.toFixed(1)} m`,
        tone: "amber",
      },
    ],
  } as Partial<Focus>,
  side: {
    hi: ["left", "right"],
    hiTone: "amber",
    view: "front",
    loads: { earth: "on" },
    points: [
      { at: [0, HGT], text: `上端: K0·q = ${KQ.toFixed(1)} kN/m² を含む` },
    ],
  } as Partial<Focus>,
};

function Spec({ mark }: { mark: boolean }) {
  return (
    <Sheet doc="特記仕様書" chap="第 3 条" title="設計の条件(抜粋)" page="2">
      <DocTable
        head={["項目", "指定"]}
        rows={[["適用基準", "カルバートの設計指針(架空)2024 年版"]]}
        mark={mark ? [0] : []}
      />
    </Sheet>
  );
}

const step1: Step = {
  name: "版を照合",
  caption: "計算書 1.1 の適用基準と、仕様書の指定",
  intro: (
    <>
      計算書の最初の適用基準の一覧を開き、<b>名前だけでなく版(発行年)</b>
      を仕様書の指定と 1
      行ずつ照合する。名前が合っていても、版が違えば条文が違う。
    </>
  ),
  focus: () => ({ view: "oblique", layers: GHOST }),
  page: ({ calc, look, opened, O }: PageCtx) => {
    const ed = calc === "fixed" ? "2024 年版" : "2016 年版";
    return (
      <>
        <Spec mark={look === 0} />
        <Sheet doc="設計計算書" chap="1.1" title="適用基準" page="1-1">
          <DocTable
            head={["基準", "版", "使った範囲"]}
            rows={[
              [
                "カルバートの設計指針(架空)",
                ed,
                <Loc
                  O={O}
                  id="a-range"
                  v="荷重・断面力・断面計算"
                  loc={L.top}
                />,
              ],
              ["同 指針の許容応力度の表", ed, "断面計算(4 章)"],
            ]}
            mark={look === 0 ? [0, 1] : look === 1 ? [0, 1] : []}
            bad={calc === "recv" && opened[0] ? [0, 1] : []}
          />
        </Sheet>
      </>
    );
  },
  items: [
    {
      q: <>計算書が使った指針の版は、仕様書の指定と合うか。</>,
      look: <>仕様書の「適用基準」と、計算書 1.1 の「版」の列。</>,
      loc: L.top,
      recv: [
        "ng",
        <>
          計算書は <b>2016 年版</b>、仕様書の指定は 2024
          年版。名前は同じでも版が違う。どの条文が変わったか(手順
          2)を確かめ、指定の版で計算し直させる。
        </>,
      ],
      fixed: ["ok", <>2024 年版に直した。</>],
    },
    {
      q: <>一覧に、基準ごとの「使った範囲」が書かれているか。</>,
      look: <>計算書 1.1 の「使った範囲」の列。</>,
      loc: L.top,
      recv: [
        "ok",
        <>
          荷重から断面計算まで、全部を同じ指針で行ったと読める。版の違いが、荷重から照査まで全部に及ぶことも分かる。
        </>,
      ],
      fixed: ["ok", <>同じ。</>],
    },
  ] as CheckItem[],
};

const step2: Step = {
  name: "版の違いが効く所",
  caption: "指針の新旧の対照と、計算書 2.3 の頂版の荷重",
  intro: (
    <>
      版が違うと分かったら、<b>新旧の対照(改定の要点)</b>
      で、この構造物の条件(土被り {BOX.cover.toFixed(1)}{" "}
      m)に効く条文を探し、計算書の荷重の表までたどる。
    </>
  ),
  focus: (calc) => ({
    view: "front",
    layers: { ...GHOST, soil: "ghost" },
    loads: {
      topLoad: calc === "fixed" ? true : "recvMissing",
      earth: calc === "fixed" ? "on" : "dry",
    },
  }),
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    const Lx = fx ? LF : LR;
    return (
      <>
        <Sheet
          project={false}
          doc="カルバートの設計指針(架空)"
          chap="改定の要点"
          title="2016 年版と 2024 年版の対照(抜粋)"
          page="付-3"
        >
          <DocTable
            head={["条", "2016 年版", "2024 年版"]}
            rows={[
              [
                "4.2 活荷重",
                <>
                  土被りが 2 m 以上なら、
                  <Loc
                    O={O}
                    id="o-top"
                    v="頂版の活荷重を省いてよい"
                    loc={L.topMissing}
                  />
                </>,
                <>土被りによらず、頂版に活荷重を載せる</>,
              ],
              ["4.3 土圧", "側壁に、上載荷重 q による K0·q を足す", "同じ"],
            ]}
            mark={look === 0 || look === 1 ? [0] : look === 2 ? [1] : []}
          />
        </Sheet>
        <Sheet
          doc="設計計算書"
          chap="2.3"
          title="頂版の荷重(奥行き 1 m あたり)"
          page="2-4"
        >
          <DocTable
            head={["荷重", "式", "値 kN/m²"]}
            rows={[
              [
                "土の重さ",
                fx ? "18 × 1.5 + 19 × 0.5" : "18 × 2.0",
                f2(Lx.soil),
              ],
              [
                <ParamTok v="活荷重" p="q" owner={O} />,
                fx ? (
                  "q"
                ) : (
                  <>
                    省略(土被り{" "}
                    <ParamTok v={BOX.cover.toFixed(1)} p="cover" owner={O} /> m
                    ≥ 2 m)
                  </>
                ),
                fx ? f2(BOX.live) : "0",
              ],
              ["頂版の自重", "24.5 × 0.35", f2(Lx.selfTop)],
              [
                <Loc
                  O={O}
                  id="c-sum"
                  v="合計"
                  loc={fx ? L.top : L.topMissing}
                />,
                "",
                f2(Lx.top),
              ],
            ]}
            mark={look === 0 || look === 1 ? [1] : []}
            bad={!fx && opened[0] ? [1] : []}
          />
          {fx && (
            <SheetLine>
              土の重さは、調査の地下水位(GL−{BOX.gwl}{" "}
              m)の下を飽和の重さにした値(
              <a href="#B1-3" className="font-bold text-comp underline">
                B1-3
              </a>
              )。左の模型では、土の有効な重さ{" "}
              {f2(BOX.gSoil * 1.5 + (BOX.gSat - BOX.gW) * 0.5)} と水圧{" "}
              {f2(BOX.gW * 0.5)} に分けて示す。
            </SheetLine>
          )}
        </Sheet>
        <Sheet doc="設計計算書" chap="2.4" title="側壁の土圧(抜粋)" page="2-5">
          <SheetLine mark={look === 2}>
            側壁の上端: p = K0 ×(q + γ z)= {BOX.K0} ×({BOX.live} +
            …)、うち上載荷重の分 K0·q ={" "}
            <Loc O={O} id="c-kq" v={KQ.toFixed(1)} loc={L.side} />{" "}
            kN/m²(深さによらず一定)。
          </SheetLine>
        </Sheet>
      </>
    );
  },
  items: [
    {
      q: <>新旧で変わった条文のうち、この構造物に効くものはどれか。</>,
      look: <>対照の表の 4.2 と、計算書 2.3 の活荷重の行。</>,
      loc: L.topMissing,
      recv: [
        "ng",
        <>
          土被りは <b>ちょうど 2.0 m</b> で、2016 年版の 4.2
          の「省いてよい」に当たる。計算書は活荷重を省いた(0)。2024
          年版では省けない。版の違いが、この構造物の荷重を変えている。
        </>,
      ],
      fixed: [
        "ok",
        <>2024 年版の 4.2 のとおり、頂版に q = {BOX.live} kN/m² を載せた。</>,
      ],
    },
    {
      q: <>省いた活荷重は、頂版の荷重にどれだけ効くか。</>,
      look: <>計算書 2.3 の、活荷重の行と合計の行。</>,
      loc: L.topMissing,
      recv: [
        "ng",
        <>
          {BOX.live} kN/m² は、受け取った合計 {f2(LR.top)} kN/m² の{" "}
          {((BOX.live / LR.top) * 100).toFixed(0)}{" "}
          %。頂版の曲げ・せん断も、おおよそ同じ割合で小さく出る。2
          章の荷重の表の照合は{" "}
          <a href="#B2-1" className="font-bold text-comp underline">
            B2-1
          </a>
          、解き直した答えは{" "}
          <a href="#B2-3" className="font-bold text-comp underline">
            B2-3
          </a>
          。
        </>,
      ],
      fixed: [
        "ok",
        <>
          合計 {f2(LF.top)} kN/m²(活荷重 {BOX.live}{" "}
          と、地下水位を入れた土の重さを含む)で解き直した。
        </>,
      ],
    },
    {
      q: <>側壁の土圧の上載荷重 q は、同じ版の考え方で入っているか。</>,
      look: <>対照の表の 4.3 と、計算書 2.4 の K0·q。</>,
      loc: L.side,
      recv: [
        "ok",
        <>
          側壁には K0·q = {KQ.toFixed(1)} kN/m² が入っている(4.3 は新旧で同じ)。
          <b>同じ q を、頂版では省き、側壁では入れている</b>。旧版の 4.2
          を頂版にだけ使ったためで、ここは直さなくてよい。
        </>,
      ],
      fixed: ["ok", <>同じ。頂版と側壁の両方に q が入った。</>],
    },
  ] as CheckItem[],
};

export function EditionFig() {
  return (
    <ReviewFig
      n="B1.2-1"
      id="b12"
      title="計算書の基準の版を仕様書と照合し、版の違いが効く所を荷重の表までたどる"
      caption="案件の架空の仕様書・計算書 1.1・2.3・2.4 と、架空の指針の新旧の対照。指針の名前と条文は説明のための例。紫の下線の項目・押せる数字は、左の列の模型・図面で場所が出る。"
      steps={[step1, step2]}
      names={NAMES}
    />
  );
}
