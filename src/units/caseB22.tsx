// B2-2 の案件の図: 計算書 3 章の頂版の曲げ・せん断を、単純梁の手計算(wL²/8・wL/2)と左右の対称で確かめる
import { HGT, RECEIVED, SPAN, boxFrame, boxLoads } from "./boxcase.ts";
import { DocTable } from "./boxKit.tsx";
import { Loc, ReviewFig, Sheet, SheetLine } from "./caseKit.tsx";
import type { CheckItem, PageCtx, Step } from "./caseKit.tsx";
import { f2 } from "./caseDerive.ts";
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

/** 頂版の両端と中央の断面力(左 = 左上の隅、右 = 右上の隅) */
function topOf(o: object) {
  const f = boxFrame(o);
  const m = f.members.find((v) => v.name === "頂版")!;
  // 頂版は右上の隅(x = 0)から左上の隅(x = L)へ向かう
  const r = m.at(0);
  const l = m.at(m.len);
  const c = m.at(m.len / 2);
  // 部材の中の曲げの最大と、その位置(右上の隅から)
  let Mx = -Infinity;
  let xMx = 0;
  for (let k = 0; k <= 400; k++) {
    const x = (m.len * k) / 400;
    const v = m.at(x).M;
    if (v > Mx) [Mx, xMx] = [v, x];
  }
  return {
    w: f.ld.top,
    Ml: l.M,
    Mr: r.M,
    Mc: c.M,
    Vl: Math.abs(l.V),
    Vr: Math.abs(r.V),
    Mx,
    xMx,
  };
}
const TR = topOf(RECEIVED);
const TF = topOf({});
const W_OK = boxLoads({}).top;
const M0 = (W_OK * SPAN ** 2) / 8;
const V0 = (W_OK * SPAN) / 2;
/** 計算書の値から戻した単純梁の曲げ M中 −(M左 + M右)/2 */
const back = (t: typeof TR) => t.Mc - (t.Ml + t.Mr) / 2;

const pts = [
  { at: [0, HGT] as [number, number], text: "左上" },
  { at: [SPAN / 2, HGT] as [number, number], text: "中央" },
  { at: [SPAN, HGT] as [number, number], text: "右上" },
];
const L = {
  m: (fx: boolean) =>
    ({
      view: "front",
      layers: LAY,
      hi: ["top"],
      hiTone: fx ? "amber" : "red",
      loads: { moment: fx ? "good" : "both" },
      points: pts,
    }) as Partial<Focus>,
  corner: (fx: boolean) =>
    ({
      view: "front",
      layers: LAY,
      hi: ["cornerTL", "cornerTR"],
      hiTone: fx ? "amber" : "red",
      loads: { moment: fx ? "good" : "both" },
      points: [pts[0], pts[2]],
    }) as Partial<Focus>,
  v: (fx: boolean) =>
    ({
      view: "front",
      layers: LAY,
      hi: ["top"],
      hiTone: fx ? "amber" : "red",
      loads: { shear: fx ? "good" : "both" },
      points: [pts[0], pts[2]],
    }) as Partial<Focus>,
  load: {
    view: "front",
    layers: { ...LAY, soil: "ghost" },
    hi: ["top"],
    hiTone: "amber",
    loads: { topLoad: true },
  } as Partial<Focus>,
};

function Memo({ kind, mark }: { kind: "M" | "V"; mark: boolean }) {
  return (
    <Sheet
      project={false}
      doc="発注者の手計算のメモ"
      title={
        kind === "M"
          ? "頂版を単純梁に置き換える(曲げ)"
          : "頂版を単純梁に置き換える(せん断)"
      }
      page="—"
    >
      <SheetLine mark={mark}>
        荷重 w = {f2(W_OK)} kN/m²(
        <a href="#B2-1" className="font-bold text-comp underline">
          B2-1
        </a>{" "}
        で照合した値)× 奥行き 1 m、支間 L = {f2(SPAN)} m(側壁の中心の間)
      </SheetLine>
      <SheetLine mark={mark}>
        {kind === "M" ? (
          <>
            単純梁の中央の曲げ M0 = wL²/8 = {f2(W_OK)} × {f2(SPAN)}² / 8 ={" "}
            <b>{f2(M0)}</b> kN·m。骨組では、隅の曲げで M0
            が中央と両端に分かれる: M中 −(M左 + M右)/2 = M0
          </>
        ) : (
          <>
            両端のせん断 V = wL/2 = {f2(W_OK)} × {f2(SPAN)} / 2 ={" "}
            <b>{f2(V0)}</b> kN。左右の隅の曲げが違うと、その差 /L
            だけ左右で増減する
          </>
        )}
      </SheetLine>
    </Sheet>
  );
}

const step1: Step = {
  name: "曲げを wL²/8 で",
  caption: "計算書 3.6 の頂版の曲げと、単純梁の手計算",
  intro: (
    <>
      骨組の答えは、隅の曲げの分だけ単純梁と違う。だが
      <b>中央の曲げから両端の平均を引いた値は、単純梁の wL²/8 に戻る</b>
      (釣り合いだけで決まる)。これで、電算の答えの桁と、入った荷重を確かめる。
    </>
  ),
  focus: (calc) => ({
    view: "front",
    layers: LAY,
    loads: { moment: calc === "fixed" ? "good" : "both" },
    points: pts,
  }),
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    const t = fx ? TF : TR;
    return (
      <>
        <Sheet
          doc="設計計算書"
          chap="3.6"
          title="断面力(頂版、曲げ kN·m、内側の引張を正)"
          page="3-8"
        >
          <DocTable
            head={["位置", "左上の隅", "中央", "右上の隅"]}
            rows={[
              [
                "曲げ M",
                <Loc O={O} id="m-l" v={f2(t.Ml)} loc={L.corner(fx)} />,
                <Loc O={O} id="m-c" v={f2(t.Mc)} loc={L.m(fx)} />,
                <Loc O={O} id="m-r" v={f2(t.Mr)} loc={L.corner(fx)} />,
              ],
            ]}
            mark={look !== null ? [0] : []}
            bad={!fx && (opened[1] || opened[2]) ? [0] : []}
          />
          <SheetLine>頂版の荷重(2.3): w = {f2(t.w)} kN/m²</SheetLine>
          <p className="mt-1 text-[11.5px] text-slate-600">
            左の列の図の数字は、部材の中の曲げの最大(せん断が 0 の所)。
            {fx
              ? `直した計算書は左右対称で、最大 ${f2(t.Mx)} は中央。`
              : `受け取った計算書は左右が非対称で、最大 ${f2(t.Mx)} は中央から左上の隅の側へ ${f2(t.xMx - SPAN / 2)} m ずれる。この確かめ方には中央の値を使う。`}
          </p>
        </Sheet>
        <Memo kind="M" mark={look === 1} />
        {opened[0] && (
          <SheetLine mark>
            計算書の値から戻すと: {f2(t.Mc)} −({f2(t.Ml)} + {f2(t.Mr)})/2 ={" "}
            <b>{f2(back(t))}</b> kN·m = {f2(t.w)} × {f2(SPAN)}² / 8
          </SheetLine>
        )}
      </>
    );
  },
  items: [
    {
      q: (
        <>
          計算書の曲げの 3 つの値から単純梁の曲げを戻すと、計算書自身の荷重の
          wL²/8 と合うか。
        </>
      ),
      look: <>3.6 の頂版の 3 つの値と、同じ計算書の w。</>,
      loc: L.m(false),
      recv: [
        "ok",
        <>
          {f2(TR.Mc)} −({f2(TR.Ml)} + {f2(TR.Mr)})/2 = {f2(back(TR))} ={" "}
          {f2(TR.w)} × {f2(SPAN)}²/8。
          <b>骨組は、入った荷重に対しては正しく解けている</b>
          。違うなら、入力ではなく解き方(モデル)を疑う。
        </>,
      ],
      fixed: [
        "ok",
        <>
          {f2(back(TF))} = {f2(TF.w)} × {f2(SPAN)}²/8 で合う。
        </>,
      ],
    },
    {
      q: <>戻した値は、照合した荷重の M0 = wL²/8 と合うか。</>,
      look: <>戻した値と、手計算のメモの M0。</>,
      loc: L.load,
      recv: [
        "ng",
        <>
          戻した値 {f2(back(TR))} は、M0 = {f2(M0)} の{" "}
          {((back(TR) / M0) * 100).toFixed(0)} %。
          <b>荷重が {f2(TR.w)} しか入っていない</b>(照合した値は {f2(W_OK)}
          )。頂版の活荷重(
          <a href="#B1-2" className="font-bold text-comp underline">
            B1-2
          </a>
          )と水位の下の土(
          <a href="#B1-3" className="font-bold text-comp underline">
            B1-3
          </a>
          )が抜けている。
        </>,
      ],
      fixed: [
        "ok",
        <>
          {f2(TF.Mc)} + {f2(Math.abs(TF.Ml))} = {f2(back(TF))} = M0。
        </>,
      ],
    },
    {
      q: <>左上と右上の隅の曲げは、等しいか。</>,
      look: (
        <>
          3.6 の左上・右上の隅の値(符号も)。形と荷重が左右対称なら、等しいはず。
        </>
      ),
      loc: L.corner(false),
      recv: [
        "ng",
        <>
          左上 {f2(TR.Ml)}、右上 {f2(TR.Mr)} で、<b>符号まで違う</b>
          。左右対称の箱で左右が違うのは、左右で違う荷重が入ったため。右の側壁の土圧の向きが逆(
          <a href="#B2-3" className="font-bold text-comp underline">
            B2-3
          </a>
          )。
        </>,
      ],
      fixed: ["ok", <>左右とも {f2(TF.Ml)} で等しい。</>],
    },
  ] as CheckItem[],
};

const step2: Step = {
  name: "せん断を wL/2 で",
  caption: "計算書 3.6 の頂版のせん断と、単純梁の手計算",
  intro: (
    <>
      せん断は、<b>両端の和が全部の荷重 wL</b>、両端の差が隅の曲げの差 /L
      になる。和で荷重を、差で左右の対称を確かめる。
    </>
  ),
  focus: (calc) => ({
    view: "front",
    layers: LAY,
    loads: { shear: calc === "fixed" ? "good" : "both" },
    points: [pts[0], pts[2]],
  }),
  page: ({ calc, look, opened, O }: PageCtx) => {
    const fx = calc === "fixed";
    const t = fx ? TF : TR;
    return (
      <>
        <Sheet
          doc="設計計算書"
          chap="3.6"
          title="断面力(頂版、せん断 kN)"
          page="3-8"
        >
          <DocTable
            head={["位置", "左上の端", "右上の端"]}
            rows={[
              [
                "せん断 V",
                <Loc O={O} id="v-l" v={f2(t.Vl)} loc={L.v(fx)} />,
                <Loc O={O} id="v-r" v={f2(t.Vr)} loc={L.v(fx)} />,
              ],
            ]}
            mark={look !== null ? [0] : []}
            bad={!fx && (opened[0] || opened[1]) ? [0] : []}
          />
        </Sheet>
        <Memo kind="V" mark={look === 0} />
      </>
    );
  },
  items: [
    {
      q: <>両端のせん断の和は、照合した荷重の wL と合うか。</>,
      look: <>3.6 の両端の値の和と、手計算のメモの V の 2 倍。</>,
      loc: L.v(false),
      recv: [
        "ng",
        <>
          {f2(TR.Vl)} + {f2(TR.Vr)} = {f2(TR.Vl + TR.Vr)} = {f2(TR.w)} ×{" "}
          {f2(SPAN)}(計算書の荷重とは合う)。照合した荷重では {f2(2 * V0)} で、
          {((1 - (TR.Vl + TR.Vr) / (2 * V0)) * 100).toFixed(0)} %
          足りない。曲げと同じく、荷重の抜け。
        </>,
      ],
      fixed: [
        "ok",
        <>
          {f2(TF.Vl)} × 2 = {f2(TF.Vl + TF.Vr)} = wL。
        </>,
      ],
    },
    {
      q: <>両端のせん断の差は、隅の曲げの差 /L と合うか。差は 0 か。</>,
      look: <>両端の差の半分と、手順 1 の左右の隅の曲げの差。</>,
      loc: L.corner(false),
      recv: [
        "ng",
        <>
          差の半分 ({f2(TR.Vr)} − {f2(TR.Vl)})/2 = {f2((TR.Vr - TR.Vl) / 2)} = (
          {f2(TR.Ml)} − ({f2(TR.Mr)}))/{f2(SPAN)} で、計算どうしは合う。だが
          <b>左右対称なら 0</b> のはず。右の端は wL/2
          より大きく、ここで照査すると、せん断が大きく出る側と小さく出る側がある。
        </>,
      ],
      fixed: ["ok", <>両端とも {f2(TF.Vl)} = wL/2 で、差は 0。</>],
    },
  ] as CheckItem[],
};

export function HandFig() {
  return (
    <ReviewFig
      n="B2.2-1"
      id="b22"
      title="頂版の曲げ・せん断を、単純梁の手計算と左右の対称で確かめる"
      caption={`案件の架空の計算書 3.6(頂版、奥行き 1 m あたり)と、発注者の手計算のメモ。支間は側壁の中心の間 ${f2(SPAN)} m。左の列の灰色の線は、直した計算書の断面力図。押せる数字は、左の列で場所が出る。`}
      steps={[step1, step2]}
      names={NAMES}
    />
  );
}

/** 学習項目 1 の、見つかったことの表(値は計算から) */
export const FIND_B22: string[][] = [
  [
    "曲げを wL²/8 で",
    "計算書 3.6 頂版の曲げ",
    "手計算の M0 = wL²/8(照合した荷重)",
    `戻した値 ${f2(back(TR))} は M0 = ${f2(M0)} の ${((back(TR) / M0) * 100).toFixed(0)} %。左上 ${TR.Ml > 0 ? "+" : ""}${f2(TR.Ml)}・右上 ${f2(TR.Mr)} で符号まで違う`,
  ],
  [
    "せん断を wL/2 で",
    "計算書 3.6 頂版のせん断",
    "手計算の V = wL/2",
    `両端の和 ${f2(TR.Vl + TR.Vr)} は wL = ${f2(2 * V0)} の ${(((TR.Vl + TR.Vr) / (2 * V0)) * 100).toFixed(0)} %。左右の差が 0 でない`,
  ],
];

/** 地図(#B)の行の文 */
export const SEE_B22 = `頂版の曲げの中央 −(両端の平均)を戻すと ${f2(back(TR))} で、照合した荷重の wL²/8 = ${f2(M0)} の ${((back(TR) / M0) * 100).toFixed(0)} %(荷重の抜け)。左上と右上の隅の曲げは符号まで違う(左右で違う荷重)。`;
