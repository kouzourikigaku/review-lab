// 試作「決める練習」の数字の求め方(押すと出る)。値は calc.ts と案件の計算から。
import { BOX, HGT, SPAN, boxFrame, boxLoads, sidePressure, soilOnTop } from "../units/boxcase.ts";
import type { BoxOpt } from "../units/boxcase.ts";
import { f1, f2, f3 } from "../units/caseDerive.ts";
import type { Derivation } from "../ui/glossary.tsx";
import { SY } from "../units/steel.ts";
import type { StrutSec } from "../units/boxmore.ts";
import { ALLOW, OPEN, SOIL_N, SV, TEMP, asOf, excWidth, strutBuckle, strutCheck, bendStress, boxWeight, crackWidth, uplift } from "../units/boxmore.ts";
import { T7, T8, T9, T11 } from "./calc.ts";
import type { CheckRow, T7Mode } from "./calc.ts";

const d = (title: string, lines: string[], note?: string): Derivation => ({ title, lines, note });
const t = (s: string) => String.raw`\text{${s}}`;

/** 側壁の深さ z の横の圧力(土圧 + 水圧) */
export function sideP(z: number, dry = false, gwl: number = BOX.gwl, where = "側壁の下の端"): Derivation {
  const s = sidePressure(z, dry, gwl);
  const lines = dry
    ? [
        String.raw`${t("縦の重さ")}\ ${BOX.live} + ${BOX.gSoil} \times ${f3(s.h1)} = ${f2(s.sv)}\ ${t("kN/m²")}`,
        String.raw`${t("横の土圧")}\ ${BOX.K0} \times ${f2(s.sv)} = ${f2(s.pe)}`,
        String.raw`${t("水圧")}\ 0\quad(${t("水が箱より下")})`,
        String.raw`${t("合計")}\ ${f2(s.p)}\ ${t("kN/m²")}`,
      ]
    : [
        String.raw`${t("縦の重さ")}\ ${BOX.live} + ${BOX.gSoil} \times ${f3(s.h1)} + ${f2(s.gE)} \times ${f3(s.h2)} = ${f2(s.sv)}`,
        String.raw`${t("横の土圧")}\ ${BOX.K0} \times ${f2(s.sv)} = ${f2(s.pe)}`,
        String.raw`${t("水圧")}\ ${BOX.gW} \times ${f3(s.h2)} = ${f2(s.u)}`,
        String.raw`${t("合計")}\ ${f2(s.pe)} + ${f2(s.u)} = ${f2(s.p)}\ ${t("kN/m²")}`,
      ];
  return d(
    `${where}の横の圧力(${dry ? "水が箱より下" : `水位 GL−${f1(gwl)} m`})`,
    lines,
    `深さ ${f3(z)} m(地表から骨組の節点まで)。縦の重さ = 活荷重 + 土の重さ(水位より下は水の中の重さ ${f2(BOX.gSat)} − ${BOX.gW} = ${f2(BOX.gSat - BOX.gW)})。土は縦の重さの ${BOX.K0} 倍で横を押し、水は向きによらず同じ力で押す。`,
  );
}

/** 版の中央の曲げ(骨組の解析)と、手で確かめる wL²/8 */
export function slabMid(o: BoxOpt, k: 0 | 2, label?: string): Derivation {
  const f = boxFrame(o);
  const m = f.members[k];
  const mid = m.at(SPAN / 2).M;
  const end = m.at(0).M;
  const q = k === 2 ? f.ld.top : f.ld.bot;
  const name = k === 2 ? "頂版" : "底版";
  return d(
    `${name}の中央の曲げ${label ? `(${label})` : ""}`,
    [
      String.raw`${t("骨組の解析(部材の中心線、奥行き 1 m)")}\quad ${f2(mid)}\ ${t("kN·m")}`,
      String.raw`${t("確かめ: 隅")}\ ${f2(Math.abs(end))} + ${t("中央")}\ ${f2(mid)} = ${f2(Math.abs(end) + mid)}`,
      String.raw`\dfrac{qL^2}{8} = \dfrac{${f2(q)} \times ${f2(SPAN)}^2}{8} = ${f2((q * SPAN * SPAN) / 8)}`,
    ],
    `版に一様にかかる力 q = ${f2(q)} kN/m²、骨組の長さ L = ${f2(SPAN)} m。両端が締められても、隅と中央の曲げの和は、両端が自由な時の wL²/8 に等しい。隅が強く締まるほど、中央は小さくなる。`,
  );
}

/** 版の端(ハンチの端)の曲げ */
export function slabEnd(o: BoxOpt, k: 0 | 2, x: number, label?: string): Derivation {
  const f = boxFrame(o);
  const M = f.members[k].at(x).M;
  return d(
    `${k === 2 ? "頂版" : "底版"}の端の曲げ${label ? `(${label})` : ""}`,
    [String.raw`${t("骨組の解析")}\quad ${f2(M)}\ ${t("kN·m(負 = 外側が引っ張られる)")}`],
    `照査の位置は、隅の節点から ${f3(x)} m(側壁の厚さの半分 + ハンチ)。`,
  );
}

/** 頂版の荷重の合計 */
export function topLoad(o: BoxOpt = {}): Derivation {
  const L = boxLoads(o);
  const st = soilOnTop(o.dry, o.gwl ?? BOX.gwl);
  return d(
    "頂版の上から押す力",
    [
      String.raw`${t("土")}\ ${BOX.gSoil} \times ${f2(st.h1)} + ${BOX.gSat} \times ${f2(st.h2)} = ${f2(st.w)}`,
      String.raw`${t("自重")}\ ${BOX.gConc} \times ${BOX.tTop} = ${f2(L.selfTop)}`,
      o.live ? String.raw`${t("活荷重")}\ 0\quad(${t("省いた")})` : String.raw`${t("活荷重")}\ ${BOX.live}`,
      String.raw`${t("合計")}\ ${f2(L.top)}\ ${t("kN/m²")}`,
    ],
    `土被り ${f1(BOX.cover)} m のうち、水位より上 ${f2(st.h1)} m は ${BOX.gSoil}、下 ${f2(st.h2)} m は水を含んだ ${BOX.gSat} kN/m³ で数える(上から押す力は、水を含めた全体の重さ)。`,
  );
}

/** 浮力(底版の下の水圧) */
export function buoy(gwl: number = BOX.gwl): Derivation {
  const z = BOX.cover + BOX.tTop + BOX.hIn + BOX.tBot;
  return d(
    `底版の下の水圧(浮力、水位 GL−${f1(gwl)} m)`,
    [String.raw`${BOX.gW} \times (${f2(z)} - ${f2(gwl)}) = ${f2(BOX.gW * (z - gwl))}\ ${t("kN/m²")}`],
    `底版の下面は GL−${f2(z)} m。水位からの深さの分の水圧が、底版を下から押し上げる。`,
  );
}

/** 浮き上がりの安全率 */
export function upliftD(soil: boolean | number, full: boolean, gwl: number = BOX.gwl, label = ""): Derivation {
  const u = uplift(soil, full, gwl);
  const bw = boxWeight();
  const hs = soil === true ? BOX.cover : soil === false ? 0 : soil;
  return d(
    `浮き上がりの安全率${label ? `(${label})` : ""}`,
    [
      String.raw`${t("浮力")}\ U = ${BOX.gW} \times ${f2(u.hw)} \times ${f2(u.B)} = ${f2(u.U)}\ ${t("kN/m")}`,
      String.raw`${t("箱の重さ")}\ ${f3(bw.A)} \times ${BOX.gConc} = ${f2(u.Wc)}`,
      String.raw`${t("上の土")}\ ${f2(u.Ws)}\quad(${t("厚さ")}\ ${f2(hs)}\ ${t("m")})` + (full ? String.raw`,\quad ${t("内空の水")}\ ${f2(u.Ww)}` : ""),
      String.raw`F_s = \dfrac{${f2(u.W)}}{${f2(u.U)}} = ${f2(u.Fs)}`,
    ],
    `奥行き 1 m あたり。浮力 = 水の重さ × 底版の下面の水位からの深さ × 底版の幅。重さには、いつも有る物だけを数える(内空の水・車は数えない)。側面の土との摩擦は見込まない。必要な安全率は 1.2(例)。`,
  );
}

/** 照査の表の 1 行の鉄筋の応力 */
export function rowSs(r: CheckRow, label = ""): Derivation {
  const As = asOf(r.bar.d, r.bar.s);
  const b = bendStress(r.M, As, r.d);
  return d(
    `${r.name}の${r.pos}の鉄筋の応力${label ? `(${label})` : ""}`,
    [
      String.raw`${t("曲げ")}\ ${f2(Math.abs(r.M))}\ ${t("kN·m")},\quad ${t(`鉄筋 D${r.bar.d}@${r.bar.s}`)}\ (${f1(As)}\ ${t("mm²")}),\quad d = ${f1(r.d)}\ ${t("mm")}`,
      String.raw`k = ${f3(b.k)},\quad \text{j} = 1 - k/3 = ${f3(b.j)}`,
      String.raw`\sigma_s = \dfrac{M}{A_s\,\text{j}\,d} = \dfrac{${f2(Math.abs(r.M))} \times 10^6}{${f1(As)} \times ${f3(b.j)} \times ${f1(r.d)}}`,
      String.raw`= ${f1(b.ss)}\ ${t("N/mm²")}`,
      String.raw`${t("許容")}\ ${ALLOW.ssa}\ ${t("N/mm²")}`,
    ],
    `${r.side}が引っ張られる(${r.side}の鉄筋で持つ)。荷重のケース ${r.cs}(1 = 地下水あり、2 = 地下水が箱より下)。k は中立軸の位置の割合、j は押す力と引く力の距離の割合(ヤング係数比 n = ${ALLOW.n})。`,
  );
}
/** せん断の応力 */
export function rowTau(r: CheckRow, label = ""): Derivation {
  return d(
    `${r.name}の${r.pos}のせん断の応力${label ? `(${label})` : ""}`,
    [
      String.raw`\tau = \dfrac{V}{b\,d} = \dfrac{${f2(r.V)} \times 10^3}{1000 \times ${f1(r.d)}} = ${f3(r.tau)}\ ${t("N/mm²")}`,
      String.raw`${t("許容")}\ ${ALLOW.ta}\ ${t("N/mm²")},\quad ${t("割合")}\ ${f2(r.tau / ALLOW.ta)}`,
    ],
    "せん断の力 V は、照査の位置(ハンチの端)の値。幅 b = 1000 mm(奥行き 1 m)。",
  );
}
/** コンクリートの応力 */
export function rowSc(r: CheckRow): Derivation {
  const As = asOf(r.bar.d, r.bar.s);
  const b = bendStress(r.M, As, r.d);
  return d(
    `${r.name}の${r.pos}のコンクリートの応力`,
    [
      String.raw`\sigma_c = \dfrac{2M}{k\,\text{j}\,b\,d^2} = \dfrac{2 \times ${f2(Math.abs(r.M))} \times 10^6}{${f3(b.k)} \times ${f3(b.j)} \times 1000 \times ${f1(r.d)}^2}`,
      String.raw`= ${f2(b.sc)}\ ${t("N/mm²")}`,
      String.raw`${t("許容")}\ ${f2(ALLOW.sca)}\ ${t("N/mm²")}`,
    ],
    "曲げで押される側のコンクリートの縁の応力。",
  );
}

/** ひび割れ幅(記号は別の意味の説明と取り違えないよう、言葉で書く) */
export function crackD(ss: number, c: number, s: number, phi: number): Derivation {
  const w = crackWidth(ss, c, s, phi);
  return d(
    `ひび割れ幅(鉄筋の間隔 ${s} mm)`,
    [
      String.raw`${t("幅")} = ${t("係数")} \times ${t("長さの項")} \times ${t("伸びの項")}`,
      String.raw`${t("長さの項")} = 4 \times ${t("かぶり")} + 0.7 \times (${t("間隔")} - ${t("径")})`,
      String.raw`= 4 \times ${c} + 0.7 \times (${s} - ${phi}) = ${f1(w.L)}\ ${t("mm")}`,
      String.raw`${t("伸びの項")} = ${t("応力")} \div 200000 + 0.00015`,
      String.raw`= ${f1(ss)} \div 200000 + 0.00015 = ${w.e.toFixed(6)}`,
      String.raw`${t("幅")} = ${f3(w.k)} \times ${f1(w.L)} \times ${w.e.toFixed(6)} = ${f3(w.w)}\ ${t("mm")}`,
      String.raw`${t("目安")}\ 0.005 \times ${t("かぶり")} = 0.005 \times ${c} = ${f3(w.wa)}\ ${t("mm")}`,
    ],
    `示方書の形の式(例)。係数 ${f3(w.k)} は、鉄筋とコンクリートの付き方・コンクリートの質・鉄筋の段数から決まる値に 1.1 を掛けたもの。かぶり ${c} mm、鉄筋の径 ${phi} mm、応力 = 鉄筋の応力(N/mm²)、200000 = 鉄筋のヤング係数、0.00015 = 乾燥収縮などでコンクリートが縮む分。間隔が広いほど、ひび割れの本数が減って 1 本の幅が広がる。目安は一般の環境の例。`,
  );
}

export { HGT, SPAN };

/** 下向きの合計と、地盤の反力の合計(つり合い) */
export function balance(o: BoxOpt = {}): Derivation {
  const L = boxLoads(o);
  const down = L.top * SPAN + 2 * L.selfWall * HGT + L.selfBot * SPAN;
  return d(
    "下向きの合計と、上向きの合計",
    [
      String.raw`${t("下向き")}\ \underbrace{${f2(L.top)} \times ${f2(SPAN)}}_{\text{頂版}} + \underbrace{2 \times ${f3(L.selfWall)} \times ${f3(HGT)}}_{\text{側壁の自重}} + \underbrace{${f2(L.selfBot)} \times ${f2(SPAN)}}_{\text{底版の自重}} = ${f1(down)}\ ${t("kN")}`,
      String.raw`${t("上向き")}\ ${f2(L.react)} \times ${f2(SPAN)} = ${f1(L.react * SPAN)}\ ${t("kN")}`,
      String.raw`${t("差")}\ ${f1(L.react * SPAN - down)}\ ${t("kN")}`,
    ],
    `奥行き 1 m あたり。箱が止まっているなら、下向きと上向きの合計は等しい(差は 0)。差が出たら、どちらかの表に抜けがある。`,
  );
}

/** 4 つの隅の曲げ(骨組の解析)。左右対称なら左右で等しい */
export function corner(o: BoxOpt, which: "BL" | "BR" | "TR" | "TL", label = ""): Derivation {
  const f = boxFrame(o);
  const v = {
    BL: f.members[0].at(0).M,
    BR: f.members[0].at(SPAN).M,
    TR: f.members[2].at(0).M,
    TL: f.members[2].at(SPAN).M,
  };
  const name = { BL: "左下の隅", BR: "右下の隅", TR: "右上の隅", TL: "左上の隅" }[which];
  const pair = { BL: "BR", BR: "BL", TR: "TL", TL: "TR" }[which] as "BL";
  const pname = { BL: "左下の隅", BR: "右下の隅", TR: "右上の隅", TL: "左上の隅" }[pair];
  return d(
    `${name}の曲げ${label ? `(${label})` : ""}`,
    [
      String.raw`${t("骨組の解析(部材の中心線の節点)")}\quad ${f2(v[which])}\ ${t("kN·m")}`,
      String.raw`${t(`左右で対になる${pname}`)}\quad ${f2(v[pair])}\ ${t("kN·m")}`,
    ],
    "負 = 外側が引っ張られる、正 = 内側が引っ張られる。箱も荷重も左右対称なら、左右で対になる隅の曲げは、大きさも向きも等しい。",
  );
}

/** 左右の側壁を押す横の力の合計(つり合い) */
export function hBalance(reversed: boolean): Derivation {
  const L = boxLoads({});
  const Hs = ((L.pTop + L.pBot) / 2) * HGT;
  return d(
    `横の力の合計(${reversed ? "右の側壁の向きが逆" : "正しい向き"})`,
    [
      String.raw`${t("側壁 1 枚")}\ \dfrac{${f2(L.pTop)} + ${f2(L.pBot)}}{2} \times ${f3(HGT)} = ${f1(Hs)}\ ${t("kN")}`,
      reversed
        ? String.raw`${t("左から右へ")}\ ${f1(Hs)} + ${t("右の側壁も右へ")}\ ${f1(Hs)} = ${f1(2 * Hs)}\ ${t("kN")}`
        : String.raw`${t("左から右へ")}\ ${f1(Hs)} - ${t("右から左へ")}\ ${f1(Hs)} = 0`,
    ],
    "奥行き 1 m あたり、地下水ありのケース。左右から押す土と水は、つり合って箱を動かさない(合計 0)。向きを逆に入れると、両方が同じ向きに押し、箱を横へ押し流す力が残る。",
  );
}

/** 照査の表の 1 行の曲げ(骨組の解析の値) */
export function rowM(r: CheckRow, label = ""): Derivation {
  return d(
    `${r.name}の${r.pos}の曲げ${label ? `(${label})` : ""}`,
    [String.raw`${t("骨組の解析")}\quad M = ${f2(r.M)}\ ${t("kN·m")}\quad(${t(`ケース ${r.cs}`)})`],
    `照査の位置(ハンチの端、または版の中央)の値。正 = 内側が引っ張られる、負 = 外側が引っ張られる。2 つのケース(1 = 地下水あり、2 = 地下水が箱より下)のうち、曲げの大きい方を取った。`,
  );
}

// ---------------------------------------------------------------- T7 底版の下の支え方
const SUP_NAME: Record<T7Mode, string> = {
  fixed: "底版の下を固定(報告書)",
  spring: "地盤のばね",
  uniform: "等分布の反力(計算書の骨組)",
};
const supOf = (m: T7Mode) => (m === "fixed" ? T7.fixed : m === "spring" ? T7.spring : T7.uni);

/** 底版の中央・端の曲げ(支え方ごと、ケース 1) */
export function supM(m: T7Mode, where: "mid" | "end"): Derivation {
  const s = supOf(m);
  const v = where === "mid" ? s.mid : s.end;
  const name = where === "mid" ? "中央" : "端(隅の節点)";
  if (m === "uniform" && where === "mid") return slabMid({}, 0, "計算書の骨組、ケース 1");
  const lines = [String.raw`${t(m === "uniform" ? "骨組の解析" : "解析")}\quad ${f2(v)}\ ${t("kN·m")}`];
  if (m === "spring" && where === "mid")
    lines.push(
      String.raw`${t("確かめ: 隅")}\ ${f2(Math.abs(s.end))} + ${t("中央")}\ ${f2(s.mid)} = ${f2(Math.abs(s.end) + s.mid)}`,
      String.raw`${t("等分布なら")}\ \dfrac{qL^2}{8} = ${f2((T7.ld.bot * SPAN * SPAN) / 8)}`,
    );
  if (m === "fixed" && where === "mid")
    lines.push(String.raw`${t("節点の間隔")}\ ${f3(SPAN / (s.r.pressure.length - 1))}\ ${t("m ごとに、上下に止めた")}`);
  const note =
    m === "fixed"
      ? "底版の下面の節点を、全部、上下・左右に止めた。底版は、細かい間隔で止められた梁になり、ほとんど曲がれない。壁から来る力は、壁の真下の支点へ直接抜ける。"
      : m === "spring"
        ? `底版の節点を、地盤のばね(kv = ${Math.round(T7.kv.kv).toLocaleString()} kN/m³)で支えた。地盤は押されると少し沈み、沈んだ分だけ押し返す。押し返す力がほぼ一様なので、隅と中央の曲げの和は、等分布の時の qL²/8 に近い。`
        : "計算書の骨組。地盤が押し返す力を、底版の全長に一様な力として入れた。";
  return d(`底版の${name}の曲げ(${SUP_NAME[m]}、ケース 1)`, lines, `${note}正 = 内側が引っ張られる、負 = 外側が引っ張られる。`);
}

/** 地盤(支え)が押し返す力を、壁側の端と真ん中に分けた合計 */
export function supForce(m: T7Mode, where: "end" | "mid"): Derivation {
  const s = supOf(m);
  const lEnd = (SPAN - s.lMid) / 2;
  return d(
    `支えが押し返す力(${SUP_NAME[m]})`,
    [
      String.raw`${t(`壁側の端(${f2(lEnd)} m)`)}\ ${f1(s.fEnd)}\ ${t("kN(左右それぞれ)")}`,
      String.raw`${t(`真ん中(${f2(s.lMid)} m)`)}\ ${f1(s.fMid)}\ ${t("kN")}`,
      String.raw`${t("合計")}\ 2 \times ${f1(s.fEnd)} + (${f1(s.fMid)}) = ${f1(2 * s.fEnd + s.fMid)}\ ${t("kN")}`,
      String.raw`${t("箱の重さ・荷重")}\ ${f2(s.r.ground)} \times ${f2(SPAN)} = ${f1(s.total)}\ ${t("kN")}`,
    ],
    (where === "mid" && m === "fixed"
      ? `真ん中は負(下向き): 支点が、底版を下へ引いている。水の押し上げ ${f2(T7.ld.uBot)} kN/m² が底版の自重 ${f2(T7.ld.selfBot)} kN/m² より大きく、止めた節点が、浮こうとする底版を押さえている。実物の地盤は、底版を引っ張れない。`
      : "") +
      `奥行き 1 m あたり、水圧を除いた、地盤(支え)の力。+ = 上向き(押し返す)。支え方が違っても、合計は箱の重さと荷重に等しい。違うのは、どこで受けるか。`,
  );
}

/** 地盤のばね定数 */
export function kvD(): Derivation {
  const K = T7.kv;
  return d(
    "地盤のばね定数(鉛直)",
    [
      String.raw`${t("変形係数 E0")} = 2800 \times ${t("N 値")}\ ${SOIL_N} = ${K.E0.toLocaleString()}\ ${t("kN/m²")}`,
      String.raw`${t("kv")} = \dfrac{${t("E0")}}{0.3} \times \left(\dfrac{${t("Bv")}}{0.3}\right)^{-3/4}`,
      String.raw`= \dfrac{${K.E0}}{0.3} \times \left(\dfrac{${f2(K.Bv)}}{0.3}\right)^{-3/4}`,
      String.raw`= ${Math.round(K.kv).toLocaleString()}\ ${t("kN/m³")}`,
    ],
    `底版の下の地層は、柱状図 No.1 の N 値 ${SOIL_N} の砂質土(土質調査報告書)。Bv = 底版の幅(外形)。式の形は道路橋の基礎の式の形(説明のための例)。固定は、kv を無限に大きくしたのと同じ。`,
  );
}

/** 地盤のばねの沈下(中央) */
export function settleD(): Derivation {
  const s = T7.spring;
  return d(
    "底版の沈下(地盤のばね)",
    [
      String.raw`${t("解析(中央)")}\ ${f1(s.settle * 1000)}\ ${t("mm")}`,
      String.raw`${t("確かめ")}\ \dfrac{${t("押す力")}}{${t("kv")}} = \dfrac{${f2(s.r.ground)}}{${Math.round(T7.kv.kv).toLocaleString()}} = ${f1((s.r.ground / T7.kv.kv) * 1000)}\ ${t("mm")}`,
    ],
    "地盤は、押されると沈み、沈んだ分だけ押し返す。底版の下を固定すると、沈下は 0。地盤を、どれだけ押しても沈まない岩として扱ったことになる。",
  );
}

/** 側壁・頂版の中央の曲げ(支え方ごと) */
export function supMember(m: T7Mode, which: "wall" | "top"): Derivation {
  const s = supOf(m);
  const name = which === "wall" ? "側壁" : "頂版";
  const v = which === "wall" ? s.wallMid : s.topMid;
  const o = which === "wall" ? T7.spring.wallMid : T7.spring.topMid;
  return d(
    `${name}の中央の曲げ(${SUP_NAME[m]}、ケース 1)`,
    [
      String.raw`${t("解析")}\quad ${f2(v)}\ ${t("kN·m")}`,
      ...(m === "spring" ? [] : [String.raw`${t("地盤のばねの時")}\quad ${f2(o)}\ ${t("kN·m")}`]),
    ],
    "正 = 内側が引っ張られる。底版の下を止めると、底版が曲がらない分、隅が強く締まり、側壁と頂版の曲げの分け方も変わる。",
  );
}

/** ばね定数を変えた時の底版の中央の曲げ */
export function kvRange(): Derivation {
  return d(
    "ばね定数の幅と、底版の中央の曲げ",
    [
      String.raw`${t("kv × 1(土質調査の値)")}\quad ${f2(T7.spring.mid)}\ ${t("kN·m")}`,
      ...T7.kRange.map((x) => String.raw`${t(`kv × ${x.k}`)}\quad ${f2(x.mid)}\ ${t(`kN·m(沈下 ${f1(x.settle * 1000)} mm)`)}`),
      String.raw`${t("固定(kv が無限)")}\quad ${f2(T7.fixed.mid)}\ ${t("kN·m")}`,
    ],
    "ケース 1。ばねを半分・倍にしても、底版の中央の曲げはほとんど変わらない。100 倍(岩に近い)にして初めて大きく減り、固定で 0 になる。",
  );
}

// ---------------------------------------------------------------- T8 開口の隅の応力
const OPEN_W = OPEN.w;
/** 開口の隅の要素の応力(要素の寸法 h mm) */
export function peakD(h: number): Derivation {
  const v = T8.peaks.find((p) => p.h === h)?.v ?? (h === 12.5 ? T8.p125 : 0);
  const p200 = T8.peaks[0].v;
  const e = Math.log2(T8.grow); // 要素を半分にするたびの倍率の指数
  return d(
    `開口の隅の応力(要素 ${h} mm)`,
    [
      String.raw`${t("開口が無い時の外面の応力")}\ \dfrac{6 \times ${f2(Math.abs(T8.M))}}{${f2(BOX.tWall)}^2} \div 1000 = ${f3(T8.s0)}\ ${t("N/mm²")}`,
      String.raw`${t("要素 200 mm の隅")}\ ${f3(T8.s0)} \times 1.65 = ${f3(p200)}`,
      ...(h === 200 ? [] : [String.raw`${t(`要素 ${h} mm の隅`)}\ ${f3(p200)} \times (200/${h})^{${e.toFixed(3)}} = ${f3(v)}\ ${t("N/mm²")}`]),
    ],
    `開口の下の縁の高さの側壁の曲げ ${f2(Math.abs(T8.M))} kN·m(地盤のばね、ケース 1)、側壁の厚さ ${f2(BOX.tWall)} m。開口の隅のような、鋭い内側の角では、理想の板の理論で、応力は角に近づくほど増え、角そのものでは無限大になる。要素を半分にするたびに 2^${e.toFixed(3)} = ${f2(2 ** e)} 倍。数値は説明のための例。`,
  );
}

/** 開口の横の帯(幅 1.0 m)の曲げ */
export function bandD(h: number): Derivation {
  const v = T8.bands.find((p) => p.h === h)!.v;
  return d(
    `開口の横の帯の曲げ(要素 ${h} mm)`,
    [
      String.raw`${t(`解析(幅 1.0 m の平均、要素 ${h} mm)`)}\quad ${f2(v)}\ ${t("kN·m")}`,
      String.raw`${t("確かめ")}\ ${f2(Math.abs(T8.M))} \times \left(1 + \dfrac{${f1(OPEN_W)}}{2 \times 1.0}\right) = ${f2(T8.bandInf)}`,
    ],
    `開口で切られた幅 ${f1(OPEN_W)} m の分の曲げが、両横の帯(幅 1.0 m ずつ)に半分ずつ移る、と見た桁の確かめ。要素を細かくすると、この値に近づいて止まる(収束する)。`,
  );
}

/** コンクリートの引張の強さの目安 */
export function ftD(): Derivation {
  return d(
    "コンクリートの引張の強さ(目安)",
    [String.raw`${t("ft")} = 0.23 \times ${BOX.fck}^{2/3} = ${f2(T8.ft)}\ ${t("N/mm²")}`],
    `設計基準強度 ${BOX.fck} N/mm² から。引っ張る応力がこれを超えると、コンクリートにひび割れが入る目安。`,
  );
}

/** 側壁がひび割れる曲げ */
export function mcrD(): Derivation {
  return d(
    "側壁がひび割れる曲げ",
    [
      String.raw`${t("断面係数")}\ \dfrac{1000 \times ${BOX.tWall * 1000}^2}{6} = ${(T8.Z / 1e6).toFixed(2)} \times 10^6\ ${t("mm³")}`,
      String.raw`${t("ft × 断面係数")}\ ${f2(T8.ft)} \times ${(T8.Z / 1e6).toFixed(2)} = ${f2(T8.Mcr)}\ ${t("kN·m")}`,
    ],
    "奥行き 1 m あたり。帯の曲げがこれより小さければ、帯の全体としてはひび割れない。",
  );
}

// ---------------------------------------------------------------- T9 地震の柱状図
const gm = (w: "site" | "far") => (w === "site" ? T9.site : T9.far);
const BNAME = { site: "No.1(箱の位置)", far: "No.2(離れた位置)" };
/** 地盤の固有周期 */
export function quakeTs(w: "site" | "far"): Derivation {
  const g = gm(w);
  return d(
    `地盤の固有周期(柱状図 ${BNAME[w]})`,
    [
      ...g.terms.map(
        (x) =>
          String.raw`${t(`${x.s.name} N = ${x.s.N}`)}\quad ${t("Vs")} = ${x.s.soil === "clay" ? 100 : 80} \times ${x.s.N}^{1/3} = ${f1(x.vs)},\quad \dfrac{${f1(x.h)}}{${f1(x.vs)}} = ${x.r.toFixed(4)}`,
      ),
      String.raw`${t("Ts")} = 4 \times (${g.terms.map((x) => x.r.toFixed(4)).join(" + ")}) = ${f3(g.Ts)}\ ${t("s")}`,
    ],
    `基盤(N 値 50 以上の砂礫)より上の層の、厚さ ÷ 揺れの伝わる速さ Vs(m/s)を足して 4 倍する。基盤の上端は GL−${f1(g.H)} m。軟らかい層が厚いほど、ゆっくり大きく揺れる(Ts が長い)。Vs の式は N 値からの換算の形(例)。`,
  );
}
/** 地表の変位 */
export function quakeU0(w: "site" | "far"): Derivation {
  const g = gm(w);
  return d(
    `地表の変位(柱状図 ${BNAME[w]})`,
    [
      String.raw`${t("u0")} = \dfrac{2}{\pi^2} \times ${t("Sv")} \times ${t("Ts")}`,
      String.raw`= \dfrac{2}{\pi^2} \times ${SV} \times ${f3(g.Ts)} = ${f1(g.u0 * 1000)}\ ${t("mm")}`,
    ],
    `Sv = 基盤の揺れの強さ(速度の応答、m/s、例の値)。地表がいちばん大きく動き、基盤(GL−${f1(g.H)} m)で 0 になる。`,
  );
}
/** 箱の上と下の変位、その差 */
export function quakeDu(w: "site" | "far", which: "top" | "bot" | "du" = "du"): Derivation {
  const g = gm(w);
  const u = (z: number) => String.raw`${f1(g.u0 * 1000)} \times \cos\left(\dfrac{\pi \times ${f2(z)}}{2 \times ${f1(g.H)}}\right)`;
  return d(
    `箱の${which === "top" ? "上の面" : which === "bot" ? "下の面" : "上と下"}の地盤の変位(柱状図 ${BNAME[w]})`,
    [
      String.raw`${t(`上の面 GL−${f2(g.zT)}`)}\ ${u(g.zT)} = ${f2(g.uT * 1000)}\ ${t("mm")}`,
      String.raw`${t(`下の面 GL−${f2(g.zB)}`)}\ ${u(g.zB)} = ${f2(g.uB * 1000)}\ ${t("mm")}`,
      String.raw`${t("差")}\ ${f2(g.uT * 1000)} - ${f2(g.uB * 1000)} = ${f2(g.du * 1000)}\ ${t("mm")}`,
    ],
    "深さ z の変位は、地表の変位 × cos(πz / 2H)(H = 基盤の深さ)。箱は、上と下で地盤が別々に動いた差だけ、斜めに押し曲げられる。箱にかかる力は、地表の大きさでなく、この差にほぼ比例する。",
  );
}

// ---------------------------------------------------------------- T10・T11 仮設(離れと切梁)
/** 掘削の幅(= 切梁の長さ) */
export function excD(gap: number): Derivation {
  return d(
    `掘削の幅(離れ ${f1(gap)} m)`,
    [String.raw`${t("骨組の幅")}\ ${f2(SPAN)} + ${t("側壁の厚さ")}\ ${f2(BOX.tWall)} + 2 \times ${t("離れ")}\ ${f1(gap)} = ${f2(excWidth(gap))}\ ${t("m")}`],
    "土留めの壁の内面の間の幅。切梁は、この幅を突っ張る(切梁の長さ)。骨組の幅は側壁の中心の間なので、側壁の厚さ(半分 × 2)を足すと外面の間になる。",
  );
}

/** 切梁の座屈の照査(長さ l m、断面 sec) */
export function strutD(l: number, sec: StrutSec = TEMP.sec, label = "", N: number = TEMP.N): Derivation {
  const c = strutCheck(l, N, sec);
  const curve = c.lb <= 0.2 ? "1" : c.lb <= 1 ? String.raw`1.109 - 0.545\bar{\lambda}` : String.raw`\dfrac{1}{0.773 + \bar{\lambda}^2}`;
  return d(
    `切梁の照査(${sec.name.split("×")[0]}、長さ ${f2(l)} m${label ? `、${label}` : ""})`,
    [
      String.raw`\lambda = \dfrac{${f1(l * 1000)}}{${f1(sec.iy)}} = ${f1(c.lam)},\quad \bar{\lambda} = \dfrac{\lambda}{\pi}\sqrt{\dfrac{\sigma_y}{${t("E")}}} = ${f3(c.lb)}`,
      String.raw`\dfrac{\sigma_{cr}}{\sigma_y} = ${curve} = ${f3(c.scr / SY)}`,
      String.raw`${t("許容")} = \dfrac{${f3(c.scr / SY)} \times ${SY}}{1.7} \times 1.5 = ${f1(c.sca)}\ ${t("N/mm²")}`,
      String.raw`\sigma = \dfrac{${f1(N)} \times 10^3}{${sec.A}} = ${f1(c.s)}\ ${t("N/mm²")}`,
      String.raw`${t("割合")}\ \dfrac{${f1(c.s)}}{${f1(c.sca)}} = ${f3(c.s / c.sca)}`,
    ],
    `座屈の長さ = 切梁の全長(中間杭なし)、弱い向きの断面二次半径 ${sec.iy} mm、断面積 ${sec.A} mm²。軸力 ${f1(N)} kN は施工計画書の土留めの計算の値(例)。耐荷力の曲線は道路橋の柱の曲線の形、安全率 1.7、仮設の割増し 1.5。割合が 1 以下で OK。`,
  );
}

/** 切梁の弾性座屈(まっすぐな理想の柱、固有値解析と同じ値) */
export function eigD(sec: StrutSec = TEMP.sec, l: number = T11.l): Derivation {
  const b = strutBuckle(l, sec);
  return d(
    `理想の柱の座屈(${sec.name.split("×")[0]}、固有値解析)`,
    [
      String.raw`\lambda = \dfrac{${f1(l * 1000)}}{${f1(sec.iy)}} = ${f1(b.weak.lam)}`,
      String.raw`\sigma_e = \dfrac{\pi^2 \times ${t("E")}}{\lambda^2} = \dfrac{\pi^2 \times 200000}{${f1(b.weak.lam)}^2} = ${f1(b.weak.se)}\ ${t("N/mm²")}`,
      String.raw`${t("倍率")}\ \dfrac{\sigma_e}{\sigma} = \dfrac{${f1(b.weak.se)}}{${f1(b.s)}} = ${f2(b.fEig)}`,
    ],
    "まっすぐで、どこまでも弾性の柱が座屈する応力(オイラーの式)。FEM の座屈の固有値解析は、この値(座屈の荷重 ÷ いまの荷重)を出す。実物の柱は少し曲がっていて、鋼には製作の時の応力が残り、降伏もするので、これより低い荷重で耐えられなくなる。",
  );
}
/** 耐荷力の曲線で見た倍率 */
export function curveD(sec: StrutSec = TEMP.sec, l: number = T11.l): Derivation {
  const b = strutBuckle(l, sec);
  return d(
    `実物の柱の耐荷力(${sec.name.split("×")[0]}、曲線)`,
    [
      String.raw`\bar{\lambda} = ${f3(b.weak.lb)},\quad \dfrac{\sigma_{cr}}{\sigma_y} = ${f3(b.weak.ratio)}`,
      String.raw`\sigma_{cr} = ${f3(b.weak.ratio)} \times ${SY} = ${f1(b.weak.scr)}\ ${t("N/mm²")}`,
      String.raw`${t("倍率")}\ \dfrac{\sigma_{cr}}{\sigma} = \dfrac{${f1(b.weak.scr)}}{${f1(b.s)}} = ${f2(b.fCurve)}`,
    ],
    "道路橋の柱の基準耐荷力曲線の形。少し曲がっていること・残っている応力・降伏を、多くの試験から見込んだ曲線。",
  );
}
/** 要る倍率 */
export function needD(): Derivation {
  return d(
    "切梁に要る倍率",
    [String.raw`\dfrac{${t("安全率")}\ 1.7}{${t("仮設の割増し")}\ 1.5} = ${f3(1.7 / 1.5)}`],
    "許容応力 = 耐荷力 ÷ 1.7 × 1.5 で照査するのと同じ判定を、「耐える力 ÷ いまの力」の倍率で書いた時に要る値。",
  );
}
/** 製作の許容の曲がりを入れた柱(ペリーの式) */
export function perryD(): Derivation {
  const b = strutBuckle(T11.l);
  const p = b.perryAt(T11.e0);
  return d(
    "曲がりを入れた柱の耐える力(ペリーの式)",
    [
      String.raw`${t("初めの曲がり")}\ ${t("L/1000")} = ${f1(T11.e0)}\ ${t("mm")}`,
      String.raw`${t("η")} = \dfrac{${f1(T11.e0)} \times ${TEMP.sec.b / 2}}{${f1(TEMP.sec.iy)}^2} = ${f3(p.eta)}`,
      String.raw`${t("縁が降伏する応力")}\ ${f1(p.su)}\ ${t("N/mm²")}`,
      String.raw`${t("倍率")}\ \dfrac{${f1(p.su)}}{${f1(b.s)}} = ${f2(p.f)}`,
    ],
    "長さの 1/1000 の曲がり(製作の許容の目安)だけを入れて、柱の縁が降伏する応力を求めた(ペリーの式)。残っている応力や、現場での曲がり・偏心は入っていない。設計の曲線は、これらも見込んで、さらに低い。",
  );
}
