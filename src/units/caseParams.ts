// 通しの案件の計算に出る数字の「意味・出どころ・図と模型の中の場所・解説の節」。
// 計算の行(CalcExpr)の数字を押すと、ここに書いた内容が出て、図面と 3D の模型でその場所が光る。
import { BOX, HGT, SPAN } from "./boxcase.ts";

export type ParamId =
  | "K0"
  | "q"
  | "gt"
  | "gsat"
  | "gw"
  | "gE"
  | "gwl"
  | "zTop"
  | "zBot"
  | "h2Top"
  | "h2Bot"
  | "cover"
  | "tTop"
  | "tBot"
  | "tWall"
  | "gc"
  | "span"
  | "hgt";

export type Param = {
  /** 記号(画面の札に出す。式の記号ではなく、名前の略) */
  sym: string;
  name: string;
  value: string;
  unit: string;
  /** 何を表す数か */
  meaning: string;
  /** どの書類のどこに書いてある数か(発注者が照合する相手) */
  src: string;
  /** 図面・模型のどこに出ているか */
  where: string;
  /** 意味を説明している節(#単元/節) */
  links: [hash: string, label: string][];
};

const f3 = (v: number) => v.toFixed(3);
const zTop = BOX.cover + BOX.tTop / 2;
const zBot = zTop + HGT;

export const PARAMS: Record<ParamId, Param> = {
  K0: {
    sym: "K0",
    name: "静止土圧係数",
    value: String(BOX.K0),
    unit: "",
    meaning:
      "土が横に押す力は、縦にかかる重さの何割か。箱の側壁は土に押されてもほとんど動かないので、壁が動かないときの「静止」の値を使う。",
    src: "設計条件書 2.2 地盤の定数(調査・基準の一般値から設計者が決める)",
    where: "図面: 土の柱の縦の重さを、紫の矢印で横に向け直す所",
    links: [
      ["A1-5/s3", "A1-5 土圧(主働・静止・受働)"],
      ["A1-2/s2", "A1-2 水圧・土圧"],
    ],
  },
  q: {
    sym: "q",
    name: "活荷重(地表の上載荷重に置き換えた値)",
    value: String(BOX.live),
    unit: "kN/m²",
    meaning:
      "道路を通る車の重さを、地表に一様に載る重さに置き換えた値。土の中を伝わって頂版を押し、側壁も横に押す(横には K0 倍、深さによらず同じ値を足す)。",
    src: "設計条件書 2.3 荷重(適用基準の活荷重から置き換えた値。基準と版は B1-2 で照合)",
    where: "図面・模型: 地表の上の黄色の矢印",
    links: [
      ["A1-2/s1", "A1-2 荷重の種類と性質"],
      ["B2-1/s1", "B2-1 荷重の一覧と組合せ"],
    ],
  },
  gt: {
    sym: "γt",
    name: "土の単位体積重量(地下水位より上)",
    value: String(BOX.gSoil),
    unit: "kN/m³",
    meaning:
      "土 1 m³ の重さ。深さ z の所の土の縦の重さは、断面 1 m² の土の柱の重さ = γ × 柱の高さ。",
    src: "土質調査報告書の室内試験 → 設計条件書 2.2 地盤の定数",
    where: "図面: 左の土の柱の、地下水位より上の部分",
    links: [
      ["A1-5/s2", "A1-5 N値・室内試験・地盤定数"],
      ["B1-3", "B1-3 調査結果の反映"],
    ],
  },
  gsat: {
    sym: "γsat",
    name: "土の単位体積重量(地下水位より下、飽和)",
    value: String(BOX.gSat),
    unit: "kN/m³",
    meaning:
      "水を含んだ土 1 m³ の重さ。縦の全体の重さ(全応力)に使う。横の土圧には、水の分を引いた有効な重さ(γsat − γw)を使う。",
    src: "土質調査報告書 → 設計条件書 2.2 地盤の定数",
    where: "図面: 左の土の柱の、地下水位より下の部分(青みの所)",
    links: [
      ["A1-5/s1", "A1-5 有効応力・間隙水圧"],
      ["B2-1/s2", "B2-1 水位・地盤の条件"],
    ],
  },
  gw: {
    sym: "γw",
    name: "水の単位体積重量",
    value: String(BOX.gW),
    unit: "kN/m³",
    meaning:
      "水 1 m³ の重さ。水圧 = γw × 水面からの深さ。水圧は向きによらず同じ大きさで押すので、横の水圧に K0 は掛けない。",
    src: "物理の定数(9.8 kN/m³。基準によって 10 を使う)",
    where: "図面: 側壁の外の青い三角(水圧)",
    links: [
      ["A1-7", "A1-7 水理学(静水圧)"],
      ["A1-2/s2", "A1-2 水圧・土圧"],
    ],
  },
  gE: {
    sym: "γ'",
    name: "水の中の土の有効な重さ(水中単位体積重量)",
    value: (BOX.gSat - BOX.gW).toFixed(1),
    unit: "kN/m³",
    meaning: `γsat − γw = ${BOX.gSat} − ${BOX.gW}。水の中の土は浮力を受けるので、土の粒どうしが押し合う力(有効応力)は、この重さで増える。横の土圧は有効応力から求め、水圧は別に足す。`,
    src: "設計条件書の γsat と γw から計算",
    where: "図面: 左の土の柱の、地下水位より下の部分",
    links: [
      ["A1-5/s1", "A1-5 有効応力・間隙水圧"],
      ["B2-1/s2", "B2-1 水位・地盤の条件(二重計上)"],
    ],
  },
  gwl: {
    sym: "GWL",
    name: "地下水位",
    value: `GL−${BOX.gwl.toFixed(1)}`,
    unit: "m",
    meaning:
      "地表から地下水の面までの深さ。この案件では頂版の上面(GL−2.0 m)より高く、箱は全部が水の中にある。水圧と浮き上がりの照査が要る。",
    src: "土質調査報告書の柱状図(孔内水位)→ 設計条件書 2.2。季節の変動も確かめる",
    where: "図面・模型: 青い破線(▽)",
    links: [
      ["B1-3", "B1-3 調査結果の反映"],
      ["B2-1/s2", "B2-1 水位・地盤の条件"],
      ["B3-8", "B3-8 浮き上がり・水圧"],
    ],
  },
  zTop: {
    sym: "z",
    name: "深さ(地表 → 頂版の中心線)",
    value: f3(zTop),
    unit: "m",
    meaning: `土被り ${BOX.cover.toFixed(3)} + 頂版の厚さの半分 ${f3(BOX.tTop / 2)}。電算は部材の中心線の骨組で解くので、側壁にかける土圧の上端は、頂版の中心線の高さになる(計算書は 2.17 と丸めて書いている)。`,
    src: "一般図の寸法(土被り・頂版の厚さ)+ 計算書 3.2 の骨組の節点の座標",
    where: "図面: 左の紫の寸法(地表から頂版の中心線まで)",
    links: [
      ["B2-3/case", "B2-3 図B2.3-1 ① 箱と骨組"],
      ["A1-1", "A1-1 構造力学(骨組のモデル)"],
    ],
  },
  zBot: {
    sym: "z",
    name: "深さ(地表 → 底版の中心線)",
    value: f3(zBot),
    unit: "m",
    meaning: `頂版の中心線の深さ ${f3(zTop)} + 骨組の高さ ${f3(HGT)}(= 内空 2.500 + 頂版 0.175 + 底版 0.200)。側壁にかける土圧の下端。`,
    src: "一般図の寸法 + 計算書 3.2 の骨組の節点の座標",
    where: "図面: 左の紫の寸法(地表から底版の中心線まで)",
    links: [["B2-3/case", "B2-3 図B2.3-1 ① 箱と骨組"]],
  },
  h2Top: {
    sym: "h",
    name: "地下水位から頂版の中心線までの深さ",
    value: f3(zTop - BOX.gwl),
    unit: "m",
    meaning: `${f3(zTop)} − 地下水位 ${BOX.gwl.toFixed(3)}。この厚さの土が水の中にあり、この深さの水圧がかかる。`,
    src: "一般図の寸法 + 柱状図の地下水位",
    where: "図面: 地下水位(青い破線)から頂版の中心線まで",
    links: [["A1-5/s1", "A1-5 有効応力・間隙水圧"]],
  },
  h2Bot: {
    sym: "h",
    name: "地下水位から底版の中心線までの深さ",
    value: f3(zBot - BOX.gwl),
    unit: "m",
    meaning: `${f3(zBot)} − 地下水位 ${BOX.gwl.toFixed(3)}。`,
    src: "一般図の寸法 + 柱状図の地下水位",
    where: "図面: 地下水位(青い破線)から底版の中心線まで",
    links: [["A1-5/s1", "A1-5 有効応力・間隙水圧"]],
  },
  cover: {
    sym: "土被り",
    name: "土被り(地表 → 頂版の上面)",
    value: BOX.cover.toFixed(1),
    unit: "m",
    meaning:
      "頂版の上に載る土の厚さ。頂版の荷重の大部分を決める。道路の縦断で場所により変わるので、計算に使った断面の位置も確かめる。",
    src: "一般図(縦断図・断面図)",
    where: "図面: 右の寸法の一番上 / 模型: 頂版の上の土",
    links: [["B2-1/s1", "B2-1 荷重の一覧と組合せ"]],
  },
  tTop: {
    sym: "t",
    name: "頂版の厚さ",
    value: BOX.tTop.toFixed(2),
    unit: "m",
    meaning: "頂版の自重(24.5 × 厚さ)と、曲げの剛さ・耐力を決める。",
    src: "一般図(断面)",
    where: "図面・模型: 頂版",
    links: [["B2-5", "B2-5 図面・計算書・数量の整合"]],
  },
  tBot: {
    sym: "t",
    name: "底版の厚さ",
    value: BOX.tBot.toFixed(2),
    unit: "m",
    meaning: "底版の自重と、曲げの剛さ・耐力を決める。",
    src: "一般図(断面)",
    where: "図面・模型: 底版",
    links: [["B2-5", "B2-5 図面・計算書・数量の整合"]],
  },
  tWall: {
    sym: "t",
    name: "側壁の厚さ",
    value: BOX.tWall.toFixed(2),
    unit: "m",
    meaning: "側壁の自重と、骨組の幅(内空 + 側壁の厚さ)を決める。",
    src: "一般図(断面)",
    where: "図面・模型: 側壁",
    links: [["B2-5", "B2-5 図面・計算書・数量の整合"]],
  },
  gc: {
    sym: "γc",
    name: "鉄筋コンクリートの単位体積重量",
    value: String(BOX.gConc),
    unit: "kN/m³",
    meaning: "部材の自重 = 24.5 × 厚さ(1 m² あたり)。",
    src: "適用基準の単位重量の表 → 設計条件書 2.1 材料",
    where: "図面・模型: コンクリートの部材",
    links: [
      ["A1-2/s1", "A1-2 荷重の種類と性質"],
      ["B2-1/s3", "B2-1 材料・断面"],
    ],
  },
  span: {
    sym: "L",
    name: "骨組の幅(側壁の中心線の間)",
    value: SPAN.toFixed(3),
    unit: "m",
    meaning: `内空 ${BOX.bIn.toFixed(3)} + 側壁の厚さ ${BOX.tWall.toFixed(3)}(左右の半分ずつ)。`,
    src: "一般図の寸法 → 計算書 3.2 の節点の座標",
    where: "図面: 赤の点線の骨組の幅",
    links: [["B2-3/case", "B2-3 図B2.3-1 ① 箱と骨組"]],
  },
  hgt: {
    sym: "H",
    name: "骨組の高さ(頂版と底版の中心線の間)",
    value: HGT.toFixed(3),
    unit: "m",
    meaning: `内空 ${BOX.hIn.toFixed(3)} + 頂版の半分 ${f3(BOX.tTop / 2)} + 底版の半分 ${f3(BOX.tBot / 2)}。`,
    src: "一般図の寸法 → 計算書 3.2 の節点の座標",
    where: "図面: 赤の点線の骨組の高さ",
    links: [["B2-3/case", "B2-3 図B2.3-1 ① 箱と骨組"]],
  },
};

/** 土の柱の図(深さ z の土の重さ → 横の圧力)で見せる数字 */
export const COLUMN_PARAMS = new Set<ParamId>([
  "K0",
  "q",
  "gt",
  "gsat",
  "gw",
  "gE",
  "gwl",
  "zTop",
  "zBot",
  "h2Top",
  "h2Bot",
]);
/** 深さを、底版の中心線で見せる数字 */
export const AT_BOTTOM = new Set<ParamId>(["zBot", "h2Bot"]);
