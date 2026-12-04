// 試作「決める練習」(#T)のページの一覧(App.tsx から使う)
import TIndex from "./TIndex.tsx";
import SceneT1 from "./T01.tsx";

export const TRIAL: Record<string, () => React.JSX.Element> = {
  T: TIndex,
  T1: SceneT1,
};
