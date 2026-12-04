// 構造物の 3D・図面の表示の状態(図と連動させるための型)

export type ViewName = 'oblique' | 'front' | 'top' | 'inside' | 'side';
export type Part = 'top' | 'bottom' | 'left' | 'right' | 'pipe' | 'cornerTL' | 'cornerTR' | 'cornerBL' | 'cornerBR' | 'soilTop';

export type Layers = {
  concrete: 'solid' | 'ghost';
  soil: 'solid' | 'ghost' | 'off';
  rebar: boolean;
  water: boolean;
  surcharge: boolean;
  pipe: boolean;
  labels: boolean;
};

export type Loads = {
  frame?: boolean; // 骨組の線(部材の中心線)
  soilTop?: boolean; // 頂版の上の土と活荷重の矢印
  live?: 'on' | 'missing'; // 活荷重(missing = 計算書に無い)
  self?: boolean; // 自重(コンクリートを色付け)
  react?: boolean; // 地盤の反力
  earth?: 'on' | 'reversed'; // 側壁の土圧(reversed = 右の側壁の向きが逆)
  moment?: 'good' | 'bad' | 'both'; // 曲げモーメント図(both = 誤りと、灰色の正しい図)
  uplift?: boolean; // 浮力(地下水)
};

export type Tag = {
  at: [number, number, number];
  text: string;
  tone?: 'red' | 'amber' | 'navy' | 'teal' | 'blue';
};

/** 図から 3D・図面へ渡す「いま見ている所」 */
export type Focus = {
  key: string;
  caption: string;
  view?: ViewName;
  layers?: Partial<Layers>;
  hi?: Part[];
  hiTone?: 'red' | 'amber';
  loads?: Loads;
  tags?: Tag[];
};

export const DEFAULT_LAYERS: Layers = {
  concrete: 'solid',
  soil: 'solid',
  rebar: false,
  water: false,
  surcharge: true,
  pipe: true,
  labels: true,
};
