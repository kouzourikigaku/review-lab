// 通しの案件の荷重の「求め方」(図・計算の行・図面の数値で共通に使う)
import type { Derivation } from "../ui/glossary.tsx";
import {
  BOX,
  HGT,
  SPAN,
  boxLoads,
  sidePressure,
  soilOnTop,
} from "./boxcase.ts";
import type { BoxOpt } from "./boxcase.ts";

/** 四捨五入(手で丸めた値と合うよう、2 進の誤差を除いて 5 を切り上げる) */
const fx = (v: number, d: number) => {
  const k = 10 ** d;
  const r = (Math.sign(v) * Math.round(Math.abs(v) * k + 1e-7)) / k;
  return (r + 0).toFixed(d);
};
export const f1 = (v: number) => fx(v, 1);
export const f2 = (v: number) => fx(v, 2);
export const f3 = (v: number) => fx(v, 3);

/** 荷重の求め方の一式。o.dry = 地下水を考えない計算(受け取った計算書の考え方) */
export function caseDerivs(o: BoxOpt = {}) {
  const ld = boxLoads(o);
  const gwl = o.gwl ?? BOX.gwl;
  const so = soilOnTop(o.dry, gwl);
  const wTop = ld.top * SPAN;
  const wWall = 2 * ld.selfWall * HGT;
  const wBot = ld.selfBot * SPAN;
  const soilLine = o.dry
    ? String.raw`\text{土}: ${BOX.gSoil} \times ${BOX.cover.toFixed(1)} = ${f2(so.w)}`
    : String.raw`\text{土}: ${BOX.gSoil} \times ${f1(so.h1)} + ${BOX.gSat} \times ${f1(so.h2)} = ${f2(so.w)}`;
  const top: Derivation = {
    title: `頂版にかかる荷重 = ${f2(ld.top)} kN/m² → ${f1(wTop)} kN`,
    lines: [
      soilLine,
      o.live
        ? String.raw`${f2(so.w)} + \underbrace{${BOX.gConc} \times ${BOX.tTop}}_{\text{頂版の自重}} = ${f2(ld.top)}\ \mathrm{kN/m^2}\ \ (\text{活荷重が無い})`
        : String.raw`${f2(so.w)} + \underbrace{${BOX.live}}_{\text{活荷重}} + \underbrace{${BOX.gConc} \times ${BOX.tTop}}_{\text{頂版の自重}} = ${f2(ld.top)}\ \mathrm{kN/m^2}`,
      String.raw`${f2(ld.top)} \times ${SPAN} = ${f1(wTop)}\ \mathrm{kN}\ \ (\text{奥行き 1 m あたり})`,
    ],
    note: o.live
      ? "受け取った計算書の値。土を全部 18 kN/m³ で数え(地下水なし)、活荷重 10 kN/m² を入れ忘れている。"
      : o.dry
        ? "地下水を考えない計算(受け取った計算書の考え方)。土を全部 18 kN/m³ で数えている。"
        : `土は地下水位(GL−${gwl.toFixed(1)} m)より上を 18、下を 19 kN/m³(飽和)で数えた。頂版の上の縦の重さは、水を含めた全体の重さ(全応力)。値は説明のための例。`,
  };
  const wall: Derivation = {
    title: `側壁の自重 = ${f1(wWall)} kN`,
    lines: [
      String.raw`${BOX.gConc} \times ${BOX.tWall} \times ${HGT} \times 2 = ${f1(wWall)}\ \mathrm{kN}`,
    ],
    note: "骨組の部材の長さ(中心線の高さ 2.875 m)で数えた。",
  };
  const bot: Derivation = {
    title: `底版の自重 = ${f1(wBot)} kN`,
    lines: [
      String.raw`${BOX.gConc} \times ${ld.tBot} \times ${SPAN} = ${f1(wBot)}\ \mathrm{kN}`,
    ],
    note: "",
  };
  const down: Derivation = {
    title: `下向きの合計 = ${f1(ld.total)} kN`,
    lines: [
      String.raw`${f1(wTop)} + ${f1(wWall)} + ${f1(wBot)} = ${f1(ld.total)}\ \mathrm{kN}`,
    ],
    note: "奥行き 1 m あたり。",
  };
  const up: Derivation = {
    title: `底版の下から押し返す力 = ${f2(ld.react)} kN/m² → ${f1(ld.react * SPAN)} kN`,
    lines: [
      String.raw`\frac{${f1(ld.total)}}{${SPAN}} = ${f2(ld.react)}\ \mathrm{kN/m^2},\qquad ${f2(ld.react)} \times ${SPAN} = ${f1(ld.react * SPAN)}\ \mathrm{kN}`,
      ...(o.dry
        ? []
        : [
            String.raw`\text{うち水圧}\ ${BOX.gW} \times ${f2(5.25 - gwl)} = ${f2(ld.uBot)},\quad \text{地盤}\ ${f2(ld.react - ld.uBot)}`,
          ]),
    ],
    note: o.dry
      ? "底版の下の反力を等分布と仮定した。下向きの合計と必ず等しい。"
      : "底版の下の反力を等分布と仮定した。下から押す力は、地盤が押す分と、水圧(底版の下面の深さ 5.25 m − 地下水位 1.5 m = 3.75 m の水圧)の和で、合計は下向きの合計と等しい。",
  };
  const side = (at: "top" | "bot"): Derivation => {
    const s = at === "top" ? ld.sTop : ld.sBot;
    const where =
      at === "top" ? "上端(頂版の中心線の深さ)" : "下端(底版の中心線の深さ)";
    const lines = o.dry
      ? [
          String.raw`${BOX.K0} \times (${BOX.live} + ${BOX.gSoil} \times ${f3(s.z)}) = ${f2(s.p)}\ \mathrm{kN/m^2}`,
        ]
      : [
          String.raw`\text{縦の有効な重さ} = ${BOX.live} + ${BOX.gSoil} \times ${f1(s.h1)} + ${f1(s.gE)} \times ${f3(s.h2)} = ${f2(s.sv)}`,
          String.raw`\text{土圧} = ${BOX.K0} \times ${f2(s.sv)} = ${f3(s.pe)},\qquad \text{水圧} = ${BOX.gW} \times ${f3(s.h2)} = ${f3(s.u)}`,
          String.raw`\text{横の圧力} = ${f3(s.pe)} + ${f3(s.u)} = ${f2(s.p)}\ \mathrm{kN/m^2}`,
        ];
    return {
      title: `側壁の横の圧力の${where} = ${f2(s.p)} kN/m²`,
      lines,
      note: o.dry
        ? `深さ ${f3(s.z)} m。地下水を考えない計算(受け取った計算書)。0.5 = 静止土圧係数、10 = 活荷重、18 = 土の単位体積重量。`
        : `深さ ${f3(s.z)} m。地下水位から下 ${f3(s.h2)} m は、土の重さを 19 − 9.8 = 9.2 kN/m³(浮力を引いた重さ)で数え、水圧を別に足す。水圧は向きによらず同じなので K0 を掛けない。`,
    };
  };
  const Hs = ((ld.pTop + ld.pBot) / 2) * HGT;
  const sideSum: Derivation = {
    title: `側壁の横の圧力の合力 = ${f1(Hs)} kN(片側)`,
    lines: [
      String.raw`\frac{${f2(ld.pTop)} + ${f2(ld.pBot)}}{2} \times ${HGT} = ${f1(Hs)}\ \mathrm{kN}`,
    ],
    note: "台形の面積。左右で同じ大きさ、向きが逆。",
  };
  return {
    ld,
    so,
    wTop,
    wWall,
    wBot,
    top,
    wall,
    bot,
    down,
    up,
    side,
    Hs,
    sideSum,
  };
}

/** 深さ z の、土の柱の図のための値 */
export const pressureAt = (z: number, dry = false, gwl: number = BOX.gwl) => sidePressure(z, dry, gwl);
