// 試作「決める練習」の、受け取った設計計算書の目次とページ(場面をまたいで同じページを指す)
import type { SpineId } from "./scenes.ts";

export type TocRow = { no: string; name: string; from: number; to: number; spine: SpineId | null; machine?: boolean };
/** 設計計算書(第 1 回の提出)の目次。付録は電算の入力・出力の全データ */
export const TOC: TocRow[] = [
  { no: "1", name: "設計条件", from: 1, to: 6, spine: "cond" },
  { no: "2", name: "荷重", from: 7, to: 14, spine: "load" },
  { no: "3", name: "解析のモデル(骨組・支え方・荷重の入れ方)", from: 15, to: 20, spine: "model" },
  { no: "4", name: "断面力(曲げ・せん断・軸力の図と表)", from: 21, to: 40, spine: "force" },
  { no: "5", name: "照査(応力度の照査・総括表)", from: 41, to: 62, spine: "check" },
  { no: "6", name: "細目(かぶり・間隔・継手)・数量", from: 63, to: 80, spine: "detail" },
  { no: "付録 A", name: "電算の入力データ(節点・部材・荷重の一覧)", from: 81, to: 120, spine: null, machine: true },
  { no: "付録 B", name: "電算の出力データ(全節点・全部材の断面力)", from: 121, to: 180, spine: null, machine: true },
];
export const PAGES_ALL = TOC[TOC.length - 1].to;
export const PAGES_MACHINE = TOC.filter((r) => r.machine).reduce((a, r) => a + r.to - r.from + 1, 0);
/** 場面で指すページ */
export const PG = {
  cond: 2, // 設計条件の表
  topLoad: 9, // 頂版の荷重の内訳
  loadSum: 14, // 荷重の合計
  model: 16, // 骨組と荷重の図
  moment: 22, // 曲げの図
  summary: 41, // 照査の総括表
  rebar: 64, // 鉄筋の間隔
} as const;
