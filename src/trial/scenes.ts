// 試作「決める練習」(#T)の場面の一覧・見方・計算書の背骨。画面の部品は kit.tsx、場面のページは T01.tsx〜。
import { f2 } from "../units/caseDerive.ts";
import { BOX, T3, T10, T11, T13 } from "./calc.ts";

/** 見方(場面をまたいで繰り返す、判断の決め手の種類) */
export type Lens = "src" | "margin" | "stage" | "ideal" | "world" | "scale";
export const LENS: Record<Lens, { name: string; q: string; desc: string }> = {
  src: {
    name: "出どころ",
    q: "その力は、何から来るか",
    desc: "箱を押す力は、土・水・車・自分の重さから来る。抜けている物、二重に数えた物、いつも有るとは限らない物を探す。",
  },
  margin: {
    name: "余裕",
    q: "何に対する余裕か",
    desc: "強さ・ひび割れ・浮き上がりは、別々の余裕を持つ。1 つに余裕があっても、ほかが足りないことがある。理想の値やいつも有るとは限らない重さで作った余裕は、見かけの余裕。",
  },
  stage: {
    name: "施工中",
    q: "完成した時と、造っている時は別の構造物",
    desc: "埋め戻す前は上に土が無く軽い。土留めの切梁は工事の間だけ働く。完成した時の計算が OK でも、造っている途中で困ることがある。",
  },
  ideal: {
    name: "理想と実物",
    q: "計算の理想と、実物は違う",
    desc: "まっすぐな柱、鋭い角、無限に細かい要素は、計算の中だけの物。実物は少し曲がり、角は丸く、ひび割れて力を回す。理想の値をそのまま判定に使わない。",
  },
  world: {
    name: "想定した世界",
    q: "計算が置いた前提は、現場と合うか",
    desc: "水位・地盤・支え方・使った柱状図は、計算が「こういう世界だ」と置いた前提。現場と違えば、正しく解いても答えは違う。前提は 1 つの数でなく、幅で考える。",
  },
  scale: {
    name: "桁と向き",
    q: "答えの大きさと向きを、自分で確かめる",
    desc: "左右対称の箱なら力の図も左右対称。荷重の合計と支える力は等しい。版の曲げは wL²/8 の桁。1 分で確かめられ、入力の誤りの多くはここで見つかる。",
  },
};
export const LENS_ORDER: Lens[] = ["src", "margin", "stage", "ideal", "world", "scale"];

/** 成果品の背骨。設計計算書の 6 つの段と、ほかの書類 */
export type SpineId = "cond" | "load" | "model" | "force" | "check" | "detail" | "survey" | "report" | "plan";
export const SPINE_MAIN: { id: SpineId; no: string; name: string; what: string; err: string; look: string }[] = [
  {
    id: "cond",
    no: "1",
    name: "設計条件",
    what: "寸法・土被り・地下水位・土と材料の重さと強さ・活荷重・使う基準",
    err: "現場と違う前提(水位・地盤)、古い版の基準",
    look: "調査資料・仕様書と 1 行ずつ照らす",
  },
  {
    id: "load",
    no: "2",
    name: "荷重",
    what: "頂版・側壁・底版にかかる力(土・水・車・自重)",
    err: "抜け・二重・向きの誤り",
    look: "合計を自分で数えた桁と比べる",
  },
  {
    id: "model",
    no: "3",
    name: "モデル",
    what: "骨組(部材の中心線)・支え方・荷重の入れ方",
    err: "支え方が現場と違う、荷重の入力の向き",
    look: "支点と荷重の図",
  },
  {
    id: "force",
    no: "4",
    name: "断面力",
    what: "曲げ・せん断・軸力の図と表(電算の出力)",
    err: "入力の誤りが、形の崩れとして出る",
    look: "左右対称か、隅と中央の和が wL²/8 か",
  },
  {
    id: "check",
    no: "5",
    name: "照査",
    what: "コンクリート・鉄筋・せん断の応力と許容値の比べ",
    err: "照査の漏れ、使った断面力の取り違え",
    look: "余裕がいちばん小さい行",
  },
  {
    id: "detail",
    no: "6",
    name: "細目・図面",
    what: "かぶり・鉄筋の間隔・継手、配筋図・数量",
    err: "計算書と図面の食い違い",
    look: "計算書の鉄筋と配筋図",
  },
];
export const SPINE_SIDE: { id: SpineId; name: string }[] = [
  { id: "survey", name: "調査資料" },
  { id: "report", name: "解析報告書" },
  { id: "plan", name: "施工計画書" },
];

export type SceneMeta = {
  id: string;
  act: number;
  /** 一覧に出す短い名前 */
  name: string;
  /** 決めること(問い) */
  ask: string;
  lenses: Lens[];
  spine: SpineId[];
  min: number;
  /** この場面で持ち帰る 1 文(ページの冒頭に出す) */
  take?: string;
};
export const ACTS: { n: number; name: string; lead: string }[] = [
  { n: 1, name: "設計条件を決める", lead: "設計を始める前に、計算が置く前提を決める。" },
  { n: 2, name: "設計計算書を受け取る", lead: "計算書を、背骨に沿って読む。誤りを見つけたら、それが判断を変えるかまで決める。" },
  { n: 3, name: "解析報告書を受け取る", lead: "FEM・地震の解析は、何を確かめるための物か、置いた世界は現場か。" },
  { n: 4, name: "施工計画を承認する", lead: "造っている途中の構造物は、完成した物と別の物。" },
  { n: 5, name: "想定と違うことが起きた", lead: "現場が前提と違った時、何をやり直させ、何はそのままでよいか。" },
  { n: 6, name: "一人で読む", lead: "変更の計算書を 1 冊、自分で読んで決める。" },
];
export const SCENES: SceneMeta[] = [
  {
    id: "T1",
    act: 1,
    name: "地下水",
    ask: "地下水を、設計条件にどう入れさせるか",
    lenses: ["world", "src"],
    spine: ["cond", "survey"],
    min: 10,
    take: "地下水位は、1 回測っただけの値で、季節で動く。水が有る時と無い時とで、箱の厳しい所は違う。",
  },
  { id: "T2", act: 2, name: "どこから読むか", ask: "厚い計算書の、どこを先に開くか", lenses: ["world", "src", "scale", "margin"], spine: ["cond", "load", "model", "force", "check", "detail"], min: 15 },
  { id: "T3", act: 2, name: "頂版の荷重", ask: `頂版の荷重 ${f2(T3.recvTop)} を認めるか`, lenses: ["src", "margin"], spine: ["load"], min: 15 },
  { id: "T4", act: 2, name: "左右で違う曲げ", ask: "「NG なので鉄筋を太くした」案を認めるか", lenses: ["scale"], spine: ["model", "force", "check"], min: 15 },
  { id: "T5", act: 2, name: "全部 OK の照査", ask: "全部 OK の照査の表で、承認してよいか", lenses: ["margin"], spine: ["check"], min: 15 },
  { id: "T6", act: 2, name: "配筋図の間隔", ask: "強さは足りる、と言う配筋図のまま造らせるか", lenses: ["margin"], spine: ["detail", "check"], min: 15 },
  { id: "T7", act: 3, name: "底版を止めた FEM", ask: "「FEM で底版の曲げは 0」を認めるか", lenses: ["world"], spine: ["report", "model"], min: 15 },
  { id: "T8", act: 3, name: "開口の隅の応力", ask: "開口の隅の応力で、補強の量を決めさせるか", lenses: ["ideal"], spine: ["report", "check"], min: 15 },
  {
    id: "T9",
    act: 3,
    name: "地震の柱状図",
    ask: "地震の計算に、どの柱状図を使わせるか",
    lenses: ["world", "margin"],
    spine: ["report", "survey"],
    min: 10,
    take: "「大きい方を使ったので安全側」かどうかは、何を大きくしたかで決まる。地盤の前提は、箱に効く量で比べて選ぶ。",
  },
  { id: "T10", act: 4, name: "壁の外の隙間", ask: `土留めと側壁の隙間 ${T10.gapRecv.toFixed(1)} m を認めるか`, lenses: ["stage"], spine: ["plan"], min: 10 },
  { id: "T11", act: 4, name: "切梁の強さ", ask: `切梁は ${T11.sec.name.split("×")[0]} のままでよいか`, lenses: ["ideal", "margin"], spine: ["plan"], min: 15 },
  { id: "T12", act: 4, name: "排水を止める時期", ask: "頂版を打ったら排水を止める計画を認めるか", lenses: ["stage", "margin"], spine: ["plan", "check"], min: 15 },
  {
    id: "T13",
    act: 5,
    name: "水位が高かった",
    ask: `水位が ${(BOX.gwl - T13.found.gwl).toFixed(1)} m 高かった。設計をやり直させるか`,
    lenses: ["world", "margin"],
    spine: ["cond", "check", "plan"],
    min: 10,
    take: "前提が外れても、全部をやり直す必要はない。答えごとに、その前提への敏感さが違う。敏感な所だけを直させる。",
  },
  { id: "T14", act: 6, name: "変更の計算書", ask: "変更の計算書を承認するか", lenses: ["world", "src", "scale", "margin", "stage"], spine: ["cond", "load", "model", "force", "check", "detail"], min: 30 },
];
export const sceneById: Record<string, SceneMeta> = Object.fromEntries(SCENES.map((s) => [s.id, s]));

/** 発注者が決めること(伝える項目)。1 項目 = 中心の場面 + 続き */
export type Item = {
  /** 番号(① など) */
  no: string;
  key: string;
  name: string;
  /** 項目の要点(1 文) */
  point: string;
  scenes: string[];
  /** 新しい形に作り直したか */
  fresh?: boolean;
};
export const ITEMS: Item[] = [
  {
    no: "①",
    key: "world",
    name: "前提は、現場と合うか",
    point: "計算は、置いた前提の中でだけ正しい。前提を現場で確かめ、外れた時にどこが変わるかを知っておく。",
    scenes: ["T1", "T9", "T13"],
    fresh: true,
  },
  {
    no: "②",
    key: "margin",
    name: "余裕は、何に対するものか",
    point: "「全部 OK」でも、余裕は場所ごと・壊れ方ごとに違う。いちばん薄い所と、それが何で減るかを見る。",
    scenes: ["T5", "T8"],
  },
  {
    no: "③",
    key: "ideal",
    name: "精密な解析ほど、置いた世界を読む",
    point: "細かく解いた答えも、置いた世界の中でだけ正しい。支え方と荷重のケースが、計算書と同じかを先に見る。",
    scenes: ["T7"],
  },
  {
    no: "④",
    key: "stage",
    name: "造っている途中は、別の構造物",
    point: "完成した箱の計算が OK でも、上に土が無い時・切梁で支える時は、別の弱さがある。工事の段階ごとに確かめさせる。",
    scenes: ["T12", "T10", "T11"],
  },
  {
    no: "⑤",
    key: "change",
    name: "変更の時は、消えた所を見る",
    point: "変更の計算書では、変わった所より、黙って消えた所(荷重のケース・照査・前提)が危ない。",
    scenes: ["T14"],
  },
];
/** 項目に入れない、短い練習(答えの桁と向き・書類の照らし合わせ) */
export const TOOLS = {
  name: "道具: 答えの桁と向きを、1 分で確かめる",
  point: "荷重の合計・左右の対称・曲げの桁は、計算をやり直さなくても確かめられる。書類どうしの照らし合わせも、ここに入れる。",
  scenes: ["T2", "T3", "T4", "T6"],
};
/** 場面を読む順(項目の順、最後に道具) */
export const ORDER: string[] = [...ITEMS.flatMap((i) => i.scenes), ...TOOLS.scenes];
export const itemOf = (id: string): Item | undefined => ITEMS.find((i) => i.scenes.includes(id));
export const isTrialId = (id: string) => id === "T" || id === "D" || id in sceneById;
