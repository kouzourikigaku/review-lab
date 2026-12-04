// 3D の模型を React から使う(このファイルは遅延読み込みされる)
import { useEffect, useRef } from 'react';
import type { Focus, Layers, ViewName } from '../units/structTypes.ts';
import { BoxScene } from './boxScene.ts';

export type ViewCmd = { name: ViewName; n: number };
export type ZoomCmd = { f: number; n: number };

export default function BoxViewer3D({ layers, focus, view, zoom, free }: { layers: Layers; focus: Focus | null; view: ViewCmd; zoom: ZoomCmd; free: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const sc = useRef<BoxScene | null>(null);
  const first = useRef(true);
  useEffect(() => {
    const el = host.current!;
    const s = new BoxScene(el);
    sc.current = s;
    const ro = new ResizeObserver(() => s.resize());
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => s.setActive(e.isIntersecting));
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
      s.dispose();
      sc.current = null;
    };
  }, []);
  useEffect(() => sc.current?.setLayers(layers), [layers]);
  useEffect(() => sc.current?.setFocus(focus), [focus]);
  useEffect(() => {
    sc.current?.setView(view.name, !first.current);
    first.current = false;
  }, [view]);
  useEffect(() => {
    if (zoom.n) sc.current?.zoom(zoom.f);
  }, [zoom]);
  useEffect(() => {
    sc.current?.setFree(free);
    sc.current?.resize();
  }, [free]);
  return <div ref={host} className="relative h-full w-full" data-viewer3d="" />;
}
