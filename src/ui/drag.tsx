import { useRef } from 'react';
import type { KeyboardEvent, PointerEvent, ReactNode, RefObject } from 'react';

export const DRAG_SVG = { touchAction: 'pan-y pinch-zoom' } as const;

/** 画面上の位置を、SVG の座標に直す */
export function svgPoint(svg: SVGSVGElement, clientX: number, clientY: number) {
  const m = svg.getScreenCTM();
  if (!m) return { x: 0, y: 0 };
  const pt = svg.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const q = pt.matrixTransform(m.inverse());
  return { x: q.x, y: q.y };
}

/**
 * 図の中の、つかんで動かせる物(線・矢印・柱の縁など)。スライダーの代わりに使う。
 * スマホで横に動かせるよう、図の <svg> には style={DRAG_SVG}(縦のスクロールだけブラウザに任せる)を付ける。
 * SVG の中の要素の touch-action は効かないブラウザがあるため、<svg> に付ける。
 */
export function DragX(props: {
  svg: RefObject<SVGSVGElement | null>;
  /** つかめる範囲(SVG の座標) */
  hit: { x: number; y: number; w: number; h: number };
  /** 動かした先(SVG の座標。axis が 'y' なら y)を受け取り、値に直して丸める */
  onX: (v: number) => void;
  /** 動かす向き(既定は横) */
  axis?: 'x' | 'y';
  /** キーボードの ← → ↑ ↓ で動かす(-1 か +1。→ と ↑ が +1) */
  onStep: (dir: -1 | 1) => void;
  label: string;
  valueText: string;
  children?: ReactNode;
}) {
  const drag = useRef(false);
  const move = (e: PointerEvent) => {
    const svg = props.svg.current;
    if (!drag.current || !svg) return;
    const q = svgPoint(svg, e.clientX, e.clientY);
    props.onX(props.axis === 'y' ? q.y : q.x);
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') props.onStep(-1);
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') props.onStep(1);
    else return;
    e.preventDefault();
  };
  return (
    <g
      role="slider"
      tabIndex={0}
      aria-label={props.label}
      aria-valuetext={props.valueText}
      className="drag-x"
      style={{ cursor: props.axis === 'y' ? 'ns-resize' : 'ew-resize' }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = true;
        move(e);
      }}
      onPointerMove={move}
      onPointerUp={() => (drag.current = false)}
      onPointerCancel={() => (drag.current = false)}
      onKeyDown={key}
    >
      <rect x={props.hit.x} y={props.hit.y} width={props.hit.w} height={props.hit.h} fill="transparent" />
      {props.children}
    </g>
  );
}

/** つかめることを示す丸い取っ手(動かせる向きの矢印入り) */
export function Grip({ x, y, color, r = 11, dir = 'x' }: { x: number; y: number; color: string; r?: number; dir?: 'x' | 'y' }) {
  // 矢印は動かせる向き(横なら ◀▶、縦なら ▲▼)
  const d =
    dir === 'y'
      ? `M${x - 4.5},${y - 3}L${x},${y - 7.5}L${x + 4.5},${y - 3}Z M${x - 4.5},${y + 3}L${x},${y + 7.5}L${x + 4.5},${y + 3}Z`
      : `M${x - 3},${y - 4.5}L${x - 7.5},${y}L${x - 3},${y + 4.5}Z M${x + 3},${y - 4.5}L${x + 7.5},${y}L${x + 3},${y + 4.5}Z`;
  return (
    <g pointerEvents="none">
      <circle className="grip" cx={x} cy={y} r={r} fill="#fff" stroke={color} strokeWidth={2.5} />
      <path d={d} fill={color} />
    </g>
  );
}
