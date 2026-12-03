import { useEffect, useState } from 'react';
import BMap from './pages/BMap.tsx';
import Overview from './pages/Overview.tsx';
import UnitPage from './pages/UnitPage.tsx';
import { byId } from './pages/parts.tsx';
import LessonA11 from './units/A11.tsx';
import LessonA12 from './units/A12.tsx';
import LessonA13 from './units/A13.tsx';
import LessonA14 from './units/A14.tsx';
import LessonA15 from './units/A15.tsx';
import LessonA16 from './units/A16.tsx';
import LessonA17 from './units/A17.tsx';
import LessonA18 from './units/A18.tsx';
import LessonA19 from './units/A19.tsx';
import LessonA21 from './units/A21.tsx';
import LessonA22 from './units/A22.tsx';
import LessonA23 from './units/A23.tsx';
import LessonA24 from './units/A24.tsx';
import LessonA25 from './units/A25.tsx';
import LessonA26 from './units/A26.tsx';
import LessonA31 from './units/A31.tsx';
import LessonA32 from './units/A32.tsx';
import LessonA33 from './units/A33.tsx';
import LessonA34 from './units/A34.tsx';
import LessonA35 from './units/A35.tsx';
import LessonA36 from './units/A36.tsx';
import LessonB11 from './units/B11.tsx';
import LessonB12 from './units/B12.tsx';
import LessonB13 from './units/B13.tsx';
import LessonB14 from './units/B14.tsx';
import LessonB21 from './units/B21.tsx';
import LessonB22 from './units/B22.tsx';
import LessonB23 from './units/B23.tsx';
import LessonB24 from './units/B24.tsx';
import LessonB25 from './units/B25.tsx';
import LessonB31 from './units/B31.tsx';
import LessonB32 from './units/B32.tsx';
import LessonB33 from './units/B33.tsx';
import LessonB34 from './units/B34.tsx';
import LessonB35 from './units/B35.tsx';
import LessonB36 from './units/B36.tsx';
import LessonB37 from './units/B37.tsx';
import LessonB38 from './units/B38.tsx';
import LessonB39 from './units/B39.tsx';

const LESSONS: Record<string, () => React.JSX.Element> = { 'A1-1': LessonA11, 'A1-2': LessonA12, 'A1-3': LessonA13, 'A1-4': LessonA14, 'A1-5': LessonA15, 'A1-6': LessonA16, 'A1-7': LessonA17, 'A1-8': LessonA18, 'A1-9': LessonA19, 'A2-1': LessonA21, 'A2-2': LessonA22, 'A2-3': LessonA23, 'A2-4': LessonA24, 'A2-5': LessonA25, 'A2-6': LessonA26, 'A3-1': LessonA31, 'A3-2': LessonA32, 'A3-3': LessonA33, 'A3-4': LessonA34, 'A3-5': LessonA35, 'A3-6': LessonA36, 'B1-1': LessonB11, 'B1-2': LessonB12, 'B1-3': LessonB13, 'B1-4': LessonB14, 'B2-1': LessonB21, 'B2-2': LessonB22, 'B2-3': LessonB23, 'B2-4': LessonB24, 'B2-5': LessonB25, 'B3-1': LessonB31, 'B3-2': LessonB32, 'B3-3': LessonB33, 'B3-4': LessonB34, 'B3-5': LessonB35, 'B3-6': LessonB36, 'B3-7': LessonB37, 'B3-8': LessonB38, 'B3-9': LessonB39 };

/** 画面はハッシュで切り替える(# なし = 全体概要、#A1-1 = 単元。古い形 #/u/A1-1 も読む)。ページ内の節へはスクロールで移る */
function useRoute() {
  const read = () => decodeURIComponent(location.hash.replace(/^#\/?(u\/)?/, ''));
  const [r, setR] = useState(read);
  useEffect(() => {
    const on = () => {
      setR(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return r;
}

export default function App() {
  const r = useRoute();
  const id = r;
  const u = byId[id];
  const Lesson = u ? LESSONS[u.id] : undefined;
  const isMap = id === 'B';
  useEffect(() => {
    document.title = u ? `${u.id} ${u.t}|レビューラボ` : isMap ? 'B シリーズの地図|レビューラボ' : 'レビューラボ — 設計レビュー教育体系';
  }, [u, isMap]);
  return (
    <div className="min-h-dvh">
      <header className="border-b border-studio-600 bg-studio-900">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-2.5">
          <a href="#" className="font-bold">
            レビューラボ
          </a>
          <span className="text-xs text-ink-dim">設計レビュー教育体系</span>
          {(u || isMap) && (
            <a href="#" className="ml-auto text-sm text-comp">
              全体概要へ
            </a>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 pt-5 pb-16">{u ? Lesson ? <Lesson /> : <UnitPage u={u} /> : isMap ? <BMap /> : <Overview />}</main>
    </div>
  );
}
