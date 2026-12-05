// 特記仕様書(工事、案)。図面とともに受注者(設計)が作り、第 2 回の提出に含めた物。条文と値は説明のための例。
import { BOX, SITE } from "../../units/boxcase.ts";
import { H, LnP, Note } from "./core.tsx";
import type { Book, BookPage } from "./core.tsx";

const page = (key: string, title: string, body: () => React.ReactNode): BookPage => ({ key, chap: `第 ${key} 章`, title, body });

export function specBook(): Book {
  const pages: BookPage[] = [
    page("1", "総則", () => (
      <>
        <LnP id="scope">1. この特記仕様書は、{BOX.name.replace("(架空の案件)", "")}の本体の工事に適用する。</LnP>
        <LnP>2. この仕様書に定めの無い事項は、発注者の土木工事共通仕様書による。</LnP>
        <LnP id="dwg">3. 構造物の形・寸法・配筋は、図面(S-01・S-02・S-11)による。図面と計算書が合わない時は、監督職員と協議する。</LnP>
        <Note>学習のための架空の案件の例。条文と値は説明のための例。</Note>
      </>
    )),
    page("2", "材料", () => (
      <>
        <H>2.1 コンクリート</H>
        <LnP id="conc">呼び強度 {BOX.fck} N/mm²、スランプ 8 cm、粗骨材の最大寸法 25 mm、水セメント比 55 % 以下。</LnP>
        <H>2.2 鉄筋</H>
        <LnP id="bar">鉄筋コンクリート用棒鋼 SD345(D13〜D19)。</LnP>
        <H>2.3 埋め戻しの材料</H>
        <LnP id="fill">現場の発生土のうち、礫まじりの砂質土を使う。単位体積重量は、設計の値(湿潤 {BOX.gSoil} kN/m³)を大きく超えないこと。</LnP>
      </>
    )),
    page("3", "鉄筋の加工と組立", () => (
      <>
        <LnP id="space">1. 鉄筋は、図面に示す径・間隔で組み立てる。間隔の許容差は ±20 mm とする。</LnP>
        <LnP id="cover">
          2. かぶり(鉄筋の表面まで)は、土に接する面 {SITE.coverOut * 1000} mm、内空の面 {SITE.coverIn * 1000} mm 以上とし、スペーサーで確保する。
        </LnP>
        <LnP id="lap">3. 継手は重ね継手とし、継手の位置は同じ断面に集めない。</LnP>
        <LnP id="check">4. 組み立てた鉄筋は、コンクリートを打つ前に、径・間隔・かぶりを監督職員の立会いで確認する。</LnP>
      </>
    )),
    page("4", "コンクリートの施工", () => (
      <>
        <LnP id="lift">1. 打込みは、底版 → 側壁と頂版の 2 回に分ける。打継目は、底版の上面からハンチの上 150 mm の位置とする。</LnP>
        <LnP id="cure">2. 養生は、湿潤の状態で 7 日以上とする。</LnP>
        <LnP id="crack">3. 打ち込んだ後に有害なひび割れが見つかった時は、監督職員に報告し、処置を協議する。</LnP>
      </>
    )),
    page("5", "土工と地下水", () => (
      <>
        <H>5.1 掘削と土留め</H>
        <LnP id="shore">土留め・切梁の形と、外型枠・防水の作業の幅は、施工計画書に示し、監督職員の承諾を得る。</LnP>
        <H>5.2 地下水の排水</H>
        <LnP id="drain">
          掘削の中の地下水は、ポンプで排水する。排水を止める時期は、箱の浮き上がりに対して安全になる埋め戻しの厚さを施工計画書に示し、監督職員の承諾を得る。
        </LnP>
        <H>5.3 埋め戻し</H>
        <LnP id="back">埋め戻しは、厚さ 30 cm ごとに締め固め、左右の側壁を同じ高さで進める。</LnP>
      </>
    )),
  ];
  return { id: "spec", kind: "spec", name: "特記仕様書(工事・案)", ed: "第 2 回の提出", from: "受注者(設計)", pages };
}
