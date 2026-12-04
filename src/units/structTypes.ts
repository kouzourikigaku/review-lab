// 構造物の 3D・図面の表示の状態(図と連動させるための型)

export type ViewName = "oblique" | "front" | "top" | "inside" | "side";
export type Part =
  | "top"
  | "bottom"
  | "left"
  | "right"
  | "pipe"
  | "cornerTL"
  | "cornerTR"
  | "cornerBL"
  | "cornerBR"
  | "soilTop";

export type Layers = {
  concrete: "solid" | "ghost";
  soil: "solid" | "ghost" | "off";
  rebar: boolean;
  water: boolean;
  surcharge: boolean;
  pipe: boolean;
  labels: boolean;
};

export type Loads = {
  frame?: boolean; // 骨組の線(部材の中心線)
  soilTop?: boolean; // 頂版の上の土と活荷重の矢印
  live?: "on" | "missing"; // 活荷重(missing = 計算書に無い)
  self?: boolean; // 自重(コンクリートを色付け)
  react?: boolean; // 地盤の反力
  earth?: "on" | "dry" | "reversed"; // 側壁の横の圧力(on = 土圧 + 水圧、dry = 地下水を考えない計算書の値、reversed = dry で右の側壁の向きが逆)
  moment?: "good" | "bad" | "both"; // 曲げモーメント図(both = 誤りと、灰色の正しい図)
  topLoad?: boolean | "recv" | "recvMissing"; // 頂版の上の荷重を内訳ごとに積む(recv = 受け取った計算書の値、recvMissing = それに無い活荷重を赤で示す)
  shear?: "good" | "bad" | "both"; // せん断力図
  uplift?: boolean; // 浮力(地下水)
};

export type Tag = {
  at: [number, number, number];
  text: string;
  tone?: "red" | "amber" | "navy" | "teal" | "blue" | "violet";
};

/** 計算書の数字が指す場所(骨組の座標 x・y、m)。図面と模型に紫の丸で出す */
export type Pt = { at: [number, number]; text?: string };

/**
 * 模型・図面に足す物(B シリーズの単元ごとの成果品に出てくる物)。
 * shoring = 土留めの壁と切梁(gap = 土留めの壁の内面と側壁の外面の離れ m)、boring = 柱状図(図面の右の欄)、
 * springs = 底版の下の支え方、fem = 開口の周りの FEM の範囲・メッシュ・応力の色、bars = 主鉄筋の間隔の強調、
 * quake = 地震の時の地盤の変位、innerWater = 内空の水、open = 埋め戻しの前(頂版の上と土留めの中に土が無い。flooded = 排水を止めた後)
 */
export type Extra = {
  shoring?: {
    gap: number;
    tone?: "red" | "teal";
    strutTone?: "red" | "teal";
    /** 1 段目の切梁を、1 次の座屈モードの形(水平の向きの正弦の半波、振幅 m・誇張)で描く */
    bow?: number;
    bowText?: string;
    /** 図面の切梁の札の部材名(省くと施工計画書の H-200) */
    secName?: string;
    /** 切梁・離れの札と離れの帯を出さない(土留めを背景として見せる時) */
    quiet?: boolean;
  };
  boring?: "survey" | "recv" | "both";
  springs?: "spring" | "fixed";
  fem?: { mesh?: "coarse" | "fine"; contour?: boolean | "fixed"; tone?: "red" | "teal" };
  bars?: {
    face:
      | "topIn"
      | "topOut"
      | "botIn"
      | "botOut"
      | "leftIn"
      | "leftOut"
      | "rightIn"
      | "rightOut";
    s: number;
    /** 鉄筋の径(mm)。省くと案件の配筋の径 */
    d?: number;
    tone: "red" | "teal";
  }[];
  quake?: "survey" | "recv" | "both";
  innerWater?: boolean;
  /** 受け取った計算書の前提(曲げ・せん断の図の「誤り」、頂版の荷重の recv)。省くと B シリーズの受け取った計算書 */
  recv?: import("./boxcase.ts").BoxOpt;
  /** 正しい計算の前提(曲げ・せん断の図の「正しい」)。省くと地下水ありの計算 */
  good?: import("./boxcase.ts").BoxOpt;
  /** 地下水位(地表からの深さ m)。省くと調査の値。模型・図面の水の面と札をこの高さに描く */
  gwl?: number;
  /** true = 掘っている時(掘削の中は排水して空)、flooded = 排水を止めた後(掘削の中に地下水位まで水) */
  open?: boolean | "flooded";
};

/** 図から 3D・図面へ渡す「いま見ている所」 */
export type Focus = {
  key: string;
  caption: string;
  view?: ViewName;
  layers?: Partial<Layers>;
  hi?: Part[];
  hiTone?: "red" | "amber";
  loads?: Loads;
  tags?: Tag[];
  /** 寸法の線(骨組の座標 x・y、m) */
  dims?: Dim[];
  /** 計算書の数字が指す場所 */
  points?: Pt[];
  /** 模型・図面に足す物 */
  extra?: Extra;
};

export type Dim = {
  a: [number, number];
  b: [number, number];
  text: string;
  tone?: Tag["tone"];
};

export const DEFAULT_LAYERS: Layers = {
  concrete: "solid",
  soil: "solid",
  rebar: false,
  water: false,
  surcharge: true,
  pipe: true,
  labels: true,
};
