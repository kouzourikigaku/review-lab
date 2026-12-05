// 試作「決める練習」(#T)のページの一覧(App.tsx から使う)
import TIndex from "./TIndex.tsx";
import Shelf from "./book/Shelf.tsx";
import SceneT1 from "./T01.tsx";
import SceneT2 from "./T02.tsx";
import SceneT3 from "./T03.tsx";
import SceneT4 from "./T04.tsx";
import SceneT5 from "./T05.tsx";
import SceneT6 from "./T06.tsx";
import SceneT7 from "./T07.tsx";
import SceneT8 from "./T08.tsx";
import SceneT9 from "./T09.tsx";
import SceneT10 from "./T10.tsx";
import SceneT11 from "./T11.tsx";
import SceneT12 from "./T12.tsx";
import SceneT13 from "./T13.tsx";
import SceneT14 from "./T14.tsx";

export const TRIAL: Record<string, () => React.JSX.Element> = {
  T: TIndex,
  D: Shelf,
  T1: SceneT1,
  T2: SceneT2,
  T3: SceneT3,
  T4: SceneT4,
  T5: SceneT5,
  T6: SceneT6,
  T7: SceneT7,
  T8: SceneT8,
  T9: SceneT9,
  T10: SceneT10,
  T11: SceneT11,
  T12: SceneT12,
  T13: SceneT13,
  T14: SceneT14,
};
