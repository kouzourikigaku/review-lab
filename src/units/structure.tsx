// 構造物の 3D・図面のパネルと、図との連動(図が「いま見ている所」を渡すと、3D と図面がそこを見せる)
import { Suspense, createContext, lazy, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { BOX, SEC, SITE, barLines } from './boxcase.ts';
import type { BarFace } from './boxcase.ts';
import { DEFAULT_LAYERS } from './structTypes.ts';
import type { Focus, Layers, Part, ViewName } from './structTypes.ts';

const Viewer3D = lazy(() => import('../three/BoxViewer3D.tsx'));

type Store = {
  focus: Focus | null;
  setFocus: (f: Focus) => void;
  layers: Layers;
  setLayers: (f: (l: Layers) => Layers) => void;
  view: { name: ViewName; n: number };
  setView: (v: ViewName) => void;
};
const Ctx = createContext<Store | null>(null);

export function StructureProvider({ children, initial, layers: init }: { children: ReactNode; initial?: Focus; layers?: Partial<Layers> }) {
  const [focus, setF] = useState<Focus | null>(initial ?? null);
  const [layers, setL] = useState<Layers>({
    ...DEFAULT_LAYERS,
    ...init,
    ...initial?.layers,
  });
  const [view, setV] = useState({
    name: initial?.view ?? ('oblique' as ViewName),
    n: 0,
  });
  const cur = useRef<string | null>(initial?.key ?? null);
  const setView = useCallback((name: ViewName) => setV((v) => ({ name, n: v.n + 1 })), []);
  const setFocus = useCallback(
    (f: Focus) => {
      if (cur.current === f.key) return;
      cur.current = f.key;
      setF(f);
      if (f.layers) setL((l) => ({ ...l, ...f.layers }));
      if (f.view) setView(f.view);
    },
    [setView],
  );
  const value = useMemo(() => ({ focus, setFocus, layers, setLayers: setL, view, setView }), [focus, setFocus, layers, view, setView]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStructure = () => useContext(Ctx);

/** 図の中の操作(段・手順)を、構造物のパネルに伝える。図が画面の中ほどに来たときも、その図の状態を伝える */
export function useLinkFocus(ref: RefObject<HTMLElement | null>, focus: Focus) {
  const st = useContext(Ctx);
  const setFocus = st?.setFocus;
  const latest = useRef(focus);
  latest.current = focus;
  useEffect(() => {
    if (!setFocus || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    if (r.bottom > 0 && r.top < window.innerHeight) setFocus(focus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus.key, setFocus]);
  useEffect(() => {
    if (!setFocus || !ref.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setFocus(latest.current), { rootMargin: '-40% 0px -40% 0px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref, setFocus]);
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

const VIEW_NAMES: [ViewName, string][] = [
  ['oblique', '斜め'],
  ['front', '断面'],
  ['top', '上'],
  ['side', '横'],
  ['inside', '中'],
];

function Chip({ on, onClick, children, title }: { on?: boolean; onClick: () => void; children: ReactNode; title?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      title={title}
      className={`min-h-[30px] shrink-0 rounded-full border px-2.5 text-[12.5px] font-bold whitespace-nowrap ${on ? 'border-slate-700 bg-slate-700 text-white' : 'border-studio-600 bg-white text-ink-dim'}`}
    >
      {children}
    </button>
  );
}

/** 構造物のパネル(3D と図面)。sticky = 画面の上に残る */
export function StructurePanel({ sticky = false, title = '構造物' }: { sticky?: boolean; title?: string }) {
  const st = useContext(Ctx)!;
  const gl = useMemo(hasWebGL, []);
  const [tab, setTab] = useState<'3d' | 'dwg'>(gl ? '3d' : 'dwg');
  const [open, setOpen] = useState(true);
  const [full, setFull] = useState(false);
  const [zoom, setZoom] = useState({ f: 1, n: 0 });
  const { layers, setLayers, focus, view, setView } = st;
  useEffect(() => {
    if (!full) return;
    document.body.style.overflow = 'hidden';
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setFull(false);
    window.addEventListener('keydown', esc);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', esc);
    };
  }, [full]);
  const set = (p: Partial<Layers>) => setLayers((l) => ({ ...l, ...p }));
  const soilNext = { solid: 'ghost', ghost: 'off', off: 'solid' } as const;
  const soilName = { solid: '土', ghost: '土 半透明', off: '土 なし' } as const;
  const chips = (
    <>
      {tab === '3d' &&
        VIEW_NAMES.map(([v, name]) => (
          <Chip key={v} on={view.name === v} onClick={() => (setView(v), v === 'side' && layers.soil === 'solid' && set({ soil: 'ghost' }))} title="視点">
            {name}
          </Chip>
        ))}
      {tab === '3d' && <span className="mx-0.5 shrink-0 self-center text-studio-600">|</span>}
      <Chip on={layers.rebar} onClick={() => set(layers.rebar ? { rebar: false } : { rebar: true, concrete: 'ghost' })}>
        鉄筋
      </Chip>
      <Chip on={layers.water} onClick={() => set({ water: !layers.water })}>
        地下水位
      </Chip>
      <Chip on={layers.surcharge} onClick={() => set({ surcharge: !layers.surcharge })}>
        上載荷重
      </Chip>
      {tab === '3d' && (
        <>
          <Chip on={layers.concrete === 'ghost'} onClick={() => set({ concrete: layers.concrete === 'ghost' ? 'solid' : 'ghost' })}>
            コンクリート 半透明
          </Chip>
          <Chip on={layers.soil !== 'solid'} onClick={() => set({ soil: soilNext[layers.soil] })} title="押すごとに 不透明 → 半透明 → なし">
            {soilName[layers.soil]}
          </Chip>
          <Chip on={layers.pipe} onClick={() => set({ pipe: !layers.pipe })}>
            管
          </Chip>
          <Chip on={layers.labels} onClick={() => set({ labels: !layers.labels })}>
            名前
          </Chip>
        </>
      )}
    </>
  );
  const viewerBox = full ? 'fixed inset-0 z-[60] flex flex-col bg-white' : '';
  const viewH = full ? 'flex-1' : `rounded-lg border border-studio-600 ${sticky ? 'h-[clamp(170px,30vh,280px)]' : 'h-[clamp(280px,46vh,500px)]'}`;
  const body = (
    <div className={viewerBox}>
      {full && (
        <div className="flex items-center gap-2 border-b border-studio-600 px-3 py-2">
          <p className="min-w-0 flex-1 truncate text-[13px] font-bold">{focus?.caption ?? title}</p>
          <button type="button" onClick={() => setFull(false)} className="min-h-[34px] rounded-lg border border-studio-600 px-3 text-[13px] font-bold">
            閉じる
          </button>
        </div>
      )}
      <div className={`relative overflow-hidden ${viewH} bg-gradient-to-b from-sky-100 via-sky-50 to-white`}>
        {tab === '3d' ? (
          <Suspense fallback={<p className="p-3 text-[13px] text-ink-dim">3D の模型を読み込み中…</p>}>
            <Viewer3D layers={layers} focus={focus} view={view} zoom={zoom} free={full} />
          </Suspense>
        ) : (
          <SectionDrawing layers={layers} focus={focus} />
        )}
        {tab === '3d' && (
          <div className="absolute right-1.5 bottom-1.5 flex flex-col gap-1">
            <button
              type="button"
              aria-label="近づく"
              onClick={() => setZoom((z) => ({ f: 0.8, n: z.n + 1 }))}
              className="h-8 w-8 rounded-md border border-studio-600 bg-white/90 text-[16px] font-bold"
            >
              +
            </button>
            <button
              type="button"
              aria-label="離れる"
              onClick={() => setZoom((z) => ({ f: 1.25, n: z.n + 1 }))}
              className="h-8 w-8 rounded-md border border-studio-600 bg-white/90 text-[16px] font-bold"
            >
              −
            </button>
            {!full && (
              <button type="button" aria-label="全画面で見る" onClick={() => setFull(true)} className="h-8 w-8 rounded-md border border-studio-600 bg-white/90 text-[14px] font-bold">
                ⤢
              </button>
            )}
          </div>
        )}
        {tab === '3d' && !full && <p className="pointer-events-none absolute top-1 left-2 text-[11px] text-slate-500">横になぞる = 回す・2 本指 = 拡大</p>}
      </div>
      <div className={`flex gap-1.5 ${full ? 'flex-wrap border-t border-studio-600 px-2 py-2' : sticky ? 'mt-1 overflow-x-auto pb-1' : 'mt-2 flex-wrap'}`}>{chips}</div>
    </div>
  );
  const head = (
    <div className="flex items-center gap-1.5">
      <span className="shrink-0 text-[13px] font-bold">{title}</span>
      <span className="min-w-0 flex-1 truncate text-[12px] text-ink-dim">{focus && <>連動: {focus.caption}</>}</span>
      <div className="flex shrink-0 overflow-hidden rounded-md border border-studio-600 text-[12px] font-bold">
        {gl && (
          <button type="button" onClick={() => setTab('3d')} aria-pressed={tab === '3d'} className={`min-h-[28px] px-2 ${tab === '3d' ? 'bg-slate-700 text-white' : 'bg-white'}`}>
            3D
          </button>
        )}
        <button type="button" onClick={() => setTab('dwg')} aria-pressed={tab === 'dwg'} className={`min-h-[28px] px-2 ${tab === 'dwg' ? 'bg-slate-700 text-white' : 'bg-white'}`}>
          図面
        </button>
      </div>
      {sticky && (
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="min-h-[28px] shrink-0 rounded-md border border-studio-600 px-2 text-[12px] font-bold">
          {open ? '畳む' : '開く'}
        </button>
      )}
    </div>
  );
  if (sticky)
    return (
      <div className="sticky top-0 z-30 -mx-4 mb-3 border-b border-studio-600 bg-white px-4 pt-1.5 pb-1 shadow-[0_4px_10px_rgba(15,23,42,0.08)]" data-structure-panel="">
        {head}
        {open && <div className="mt-1">{body}</div>}
      </div>
    );
  return (
    <div className="mt-3" data-structure-panel="">
      {head}
      <div className="mt-1.5">{body}</div>
    </div>
  );
}

// ---------------------------------------------------------------- 図面(一般図・配筋図の断面)
export function SectionDrawing({ layers, focus }: { layers: Layers; focus: Focus | null }) {
  const k = 50;
  const X = (x: number) => 190 + (x - SEC.cx) * k;
  const Y = (y: number) => 40 + (SEC.gl - y) * k;
  const { xL, xR, yB, yT, xiL, xiR, yiB, yiT, gl } = SEC;
  const h = SITE.haunch;
  const gwl = gl - SITE.gwlDepth;
  const hi = new Set<Part>(focus?.hi ?? []);
  const tone = focus?.hiTone === 'amber' ? '#d97706' : '#e11d48';
  const memb: Record<string, [number, number, number, number]> = {
    top: [xL, xR, yiT, yT],
    bottom: [xL, xR, yB, yiB],
    left: [xL, xiL, yB, yT],
    right: [xiR, xR, yB, yT],
  };
  const bars = barLines();
  const dots: [number, number][] = [];
  if (layers.rebar)
    (Object.keys(bars) as BarFace[]).forEach((f) => {
      const [x0, y0, x1, y1] = bars[f];
      const len = Math.hypot(x1 - x0, y1 - y0);
      const off = (SITE.bars[f].d + SITE.dist.d) / 2000;
      const n = {
        topOut: [0, -1],
        botOut: [0, 1],
        leftOut: [1, 0],
        rightOut: [-1, 0],
        topIn: [0, 1],
        botIn: [0, -1],
        leftIn: [-1, 0],
        rightIn: [1, 0],
      }[f];
      for (let t = 0.1; t <= len - 0.05; t += SITE.dist.s / 1000) dots.push([x0 + ((x1 - x0) * t) / len + n[0] * off, y0 + ((y1 - y0) * t) / len + n[1] * off]);
    });
  const dimV = (x: number, y0: number, y1: number, text: string, color = '#334155') => (
    <g key={text + y0} stroke={color} fill={color}>
      <path d={`M${x},${Y(y0)}V${Y(y1)}M${x - 3},${Y(y0)}h6M${x - 3},${Y(y1)}h6`} fill="none" />
      <text x={x - 5} y={(Y(y0) + Y(y1)) / 2 + 4} textAnchor="end" fontSize={11.5} stroke="none">
        {text}
      </text>
    </g>
  );
  return (
    <div className="h-full w-full overflow-auto bg-white">
      <svg viewBox="0 0 380 330" className="mx-auto h-full max-h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="断面図">
        <text x={6} y={14} fontSize={11.5} fill="#64748b">
          断面図(単位 mm)
        </text>
        {/* 地表・道路 */}
        <line x1={X(xL - 1.6)} y1={Y(gl)} x2={X(xR + 1.6)} y2={Y(gl)} stroke="#334155" strokeWidth={1.2} />
        <line x1={X(xL - 1.6)} y1={Y(gl) - 2} x2={X(xR + 1.6)} y2={Y(gl) - 2} stroke="#44474d" strokeWidth={3} />
        <text x={X(xL - 1.6)} y={Y(gl) - 7} fontSize={11.5} fill="#334155">
          GL(道路)
        </text>
        {layers.surcharge &&
          [0.15, 0.4, 0.65, 0.9].map((t) => {
            const x = X(xL + (xR - xL) * t);
            return <path key={t} d={`M${x},${Y(gl) - 26}V${Y(gl) - 5}m-3,-5l3,5l3,-5`} fill="none" stroke="#d97706" strokeWidth={1.5} />;
          })}
        {layers.surcharge && (
          <text x={X(xR) + 4} y={Y(gl) - 18} fontSize={11.5} fill="#b45309">
            活荷重 {BOX.live} kN/m²
          </text>
        )}
        {layers.water && (
          <g>
            <line x1={X(xL - 1.6)} y1={Y(gwl)} x2={X(xR + 1.6)} y2={Y(gwl)} stroke="#2563eb" strokeDasharray="6 3" />
            <path d={`M${X(xR + 1.1)},${Y(gwl) - 9}h10l-5,8z`} fill="none" stroke="#2563eb" />
            <text x={X(xR + 1.1) - 4} y={Y(gwl) - 4} fontSize={11.5} fill="#2563eb" textAnchor="end">
              地下水位 GL−{(SITE.gwlDepth * 1000).toLocaleString()}
            </text>
          </g>
        )}
        {/* 本体 */}
        <path
          d={`M${X(xL)},${Y(yB)}H${X(xR)}V${Y(yT)}H${X(xL)}Z M${X(xiL + h)},${Y(yiB)}L${X(xiL)},${Y(yiB + h)}V${Y(yiT - h)}L${X(xiL + h)},${Y(yiT)}H${X(xiR - h)}L${X(xiR)},${Y(yiT - h)}V${Y(yiB + h)}L${X(xiR - h)},${Y(yiB)}Z`}
          fill={layers.rebar ? '#f1f5f9' : '#dfe4ea'}
          fillRule="evenodd"
          stroke="#1f2937"
          strokeWidth={1.4}
        />
        {Object.entries(memb).map(([p, [x0, x1, y0, y1]]) =>
          hi.has(p as Part) ? <rect key={p} x={X(x0)} y={Y(y1)} width={(x1 - x0) * k} height={(y1 - y0) * k} fill={tone} fillOpacity={0.35} stroke={tone} strokeWidth={1.5} /> : null,
        )}
        {(['cornerTL', 'cornerTR', 'cornerBL', 'cornerBR'] as Part[]).map((p) => {
          if (!hi.has(p)) return null;
          const cx = p.endsWith('L') ? X(xL) : X(xR);
          const cy = p.includes('T') ? Y(yT) : Y(yB);
          return <circle key={p} cx={cx} cy={cy} r={14} fill={tone} fillOpacity={0.3} stroke={tone} strokeWidth={1.5} />;
        })}
        {layers.rebar && (
          <g>
            {(Object.keys(bars) as BarFace[]).map((f) => {
              const [x0, y0, x1, y1] = bars[f];
              return <line key={f} x1={X(x0)} y1={Y(y0)} x2={X(x1)} y2={Y(y1)} stroke="#b4530f" strokeWidth={SITE.bars[f].d >= 19 ? 1.9 : 1.3} />;
            })}
            {dots.map(([x, y], i) => (
              <circle key={i} cx={X(x)} cy={Y(y)} r={1.3} fill="#7a4a22" />
            ))}
          </g>
        )}
        <text x={X(SEC.cx)} y={Y((yiB + yiT) / 2) + 4} textAnchor="middle" fontSize={12} fill="#334155">
          {(BOX.bIn * 1000).toLocaleString()} × {(BOX.hIn * 1000).toLocaleString()}
        </text>
        {/* 寸法 */}
        {dimV(X(xL) - 22, yB, yiB, '400', hi.has('bottom') ? tone : '#334155')}
        {dimV(X(xL) - 22, yiB, yiT, '2,500')}
        {dimV(X(xL) - 22, yiT, yT, '350', hi.has('top') ? tone : '#334155')}
        {dimV(X(xL) - 22, yT, gl, '土被り 2,000')}
        <g stroke="#334155" fill="#334155">
          <path d={`M${X(xL)},${Y(yB) + 16}H${X(xR)}M${X(xL)},${Y(yB) + 12}v8M${X(xiL)},${Y(yB) + 12}v8M${X(xiR)},${Y(yB) + 12}v8M${X(xR)},${Y(yB) + 12}v8`} fill="none" />
          <text x={X(SEC.cx)} y={Y(yB) + 29} textAnchor="middle" fontSize={11.5} stroke="none">
            3,000
          </text>
          <text x={(X(xL) + X(xiL)) / 2} y={Y(yB) + 29} textAnchor="middle" fontSize={11} stroke="none">
            350
          </text>
          <text x={(X(xR) + X(xiR)) / 2} y={Y(yB) + 29} textAnchor="middle" fontSize={11} stroke="none">
            350
          </text>
        </g>
        <text x={X(xiL + h) + 2} y={Y(yiT - h) + 12} fontSize={10.5} fill="#64748b">
          ハンチ 150
        </text>
        {layers.rebar && (
          <g fontSize={11} fill="#7c2d12">
            <text x={X(xR) + 6} y={Y(yT) + 8}>
              外 D{SITE.bars.topOut.d}@{SITE.bars.topOut.s}
            </text>
            <text x={X(xR) + 6} y={Y(yiT) + 4}>
              内 D{SITE.bars.topIn.d}@{SITE.bars.topIn.s}
            </text>
            <text x={X(xR) + 6} y={Y(HGT_MID) + 4}>
              壁 外 D{SITE.bars.rightOut.d}@{SITE.bars.rightOut.s}
            </text>
            <text x={X(xR) + 6} y={Y(HGT_MID) + 18}>
              壁 内 D{SITE.bars.rightIn.d}@{SITE.bars.rightIn.s}
            </text>
            <text x={X(xR) + 6} y={Y(yB) - 2}>
              底版 D{SITE.bars.botIn.d}@{SITE.bars.botIn.s}
            </text>
            <text x={X(xR) + 6} y={Y(yB) + 12} fill="#7a4a22">
              配力筋 D{SITE.dist.d}@{SITE.dist.s}
            </text>
          </g>
        )}
        {focus?.tags?.map((t, i) => (
          <text key={i} x={X(t.at[0])} y={Y(t.at[1]) + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={TAG_COL[t.tone ?? 'navy']} stroke="#fff" strokeWidth={4} paintOrder="stroke">
            {t.text}
          </text>
        ))}
      </svg>
    </div>
  );
}
const HGT_MID = (SEC.yB + SEC.yT) / 2;
const TAG_COL = {
  red: '#e11d48',
  amber: '#b45309',
  navy: '#1f2a44',
  teal: '#0f766e',
  blue: '#2563eb',
} as const;
