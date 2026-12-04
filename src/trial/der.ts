// 試作「決める練習」の数字の求め方(押すと出る)。値は calc.ts と案件の計算から。
import { BOX, HGT, SPAN, boxFrame, boxLoads, sidePressure, soilOnTop } from "../units/boxcase.ts";
import type { BoxOpt } from "../units/boxcase.ts";
import { f1, f2, f3 } from "../units/caseDerive.ts";
import type { Derivation } from "../ui/glossary.tsx";
import { ALLOW, asOf, bendStress, boxWeight, crackWidth, uplift } from "../units/boxmore.ts";
import type { CheckRow } from "./calc.ts";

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
