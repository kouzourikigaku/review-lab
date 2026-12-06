// 構造物の 3D・図面のパネルと、図との連動(図が「いま見ている所」を渡すと、3D と図面がそこを見せる)。
// PC(幅 1024px 以上)では本文の右に、縦いっぱいの列(上 = 3D、下 = 図面)として置く。スマホでは上に残るパネルにする。
import {
  Suspense,
  createContext,
  lazy,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode, RefObject } from "react";
import { SEC, HGT } from "./boxcase.ts";
import { CaseDrawing } from "./caseDrawing.tsx";
import { AT_BOTTOM, COLUMN_PARAMS, PARAMS } from "./caseParams.ts";
import type { ParamId } from "./caseParams.ts";
import { BOX } from "./boxcase.ts";
import { DEFAULT_LAYERS } from "./structTypes.ts";
import type { Focus, Layers, Part, ViewName } from "./structTypes.ts";

const Viewer3D = lazy(() => import("../three/BoxViewer3D.tsx"));

type ParamSel = { id: ParamId; owner: string };
/** 計算書の数字が指す場所(押した数字の持ち主・名前と、模型・図面に足す物) */
export type Pin = { owner: string; id: string; focus: Partial<Focus> };
/** 左の列の図面の場所に開く書類(成果品)。key が変わると開き直す */
export type SideDoc = { key: string; title: string; render: () => ReactNode };
type Store = {
  focus: Focus | null;
  setFocus: (f: Focus) => void;
  layers: Layers;
  setLayers: (f: (l: Layers) => Layers) => void;
  view: { name: ViewName; n: number };
  setView: (v: ViewName) => void;
  param: ParamSel | null;
  setParam: (p: ParamSel | null) => void;
  pin: Pin | null;
  setPin: (p: Pin | null) => void;
  side: SideDoc | null;
  setSide: (d: SideDoc | null) => void;
  /** 模型と図面の列を出しているか(場面のページは、押した時だけ出す) */
  panel: boolean;
  setPanel: (b: boolean) => void;
};
/** 押した数字の持ち主の図が、いまの焦点か(持ち主の名前と焦点の key の、どちらかがもう一方で始まる) */
const ownedBy = (owner: string, key: string) =>
  owner.startsWith(key) || key.startsWith(owner);
const Ctx = createContext<Store | null>(null);

export function StructureProvider({
  children,
  initial,
  layers: init,
  panel: panelInit = true,
}: {
  children: ReactNode;
  initial?: Focus;
  layers?: Partial<Layers>;
  /** 初めに模型と図面の列を出すか */
  panel?: boolean;
}) {
  const [focus, setF] = useState<Focus | null>(initial ?? null);
  const [layers, setL] = useState<Layers>({
    ...DEFAULT_LAYERS,
    ...init,
    ...initial?.layers,
  });
  const [view, setV] = useState({
    name: initial?.view ?? ("oblique" as ViewName),
    n: 0,
  });
  const [param, setParamS] = useState<ParamSel | null>(null);
  const [pin, setPinS] = useState<Pin | null>(null);
  const [side, setSideS] = useState<SideDoc | null>(null);
  const [panel, setPanel] = useState(panelInit);
  // 場所の札・数字の札・書類を開いた時は、列を出す
  const setSide = useCallback((d: SideDoc | null) => {
    setSideS(d);
    if (d) setPanel(true);
  }, []);
  const curPin = useRef<Pin | null>(null);
  const cur = useRef<string | null>(initial?.key ?? null);
  const curParam = useRef<ParamSel | null>(null);
  const setView = useCallback(
    (name: ViewName) => setV((v) => ({ name, n: v.n + 1 })),
    [],
  );
  const setFocus = useCallback(
    (f: Focus) => {
      if (cur.current === f.key) return;
      // 押した数字は、その数字の持ち主の図が画面にある間は残す
      if (curParam.current && !ownedBy(curParam.current.owner, f.key)) {
        curParam.current = null;
        setParamS(null);
      }
      if (curPin.current && !ownedBy(curPin.current.owner, f.key)) {
        curPin.current = null;
        setPinS(null);
      }
      cur.current = f.key;
      setF(f);
      if (f.layers) setL((l) => ({ ...l, ...f.layers }));
      if (f.view) setView(f.view);
    },
    [setView],
  );
  const setParam = useCallback(
    (p: ParamSel | null) => {
      curParam.current = p;
      setParamS(p);
      if (p) {
        curPin.current = null;
        setPinS(null);
      }
      if (p) setPanel(true);
      if (p && COLUMN_PARAMS.has(p.id)) setView("front");
    },
    [setView],
  );
  const setPin = useCallback(
    (p: Pin | null) => {
      curPin.current = p;
      setPinS(p);
      if (p) {
        curParam.current = null;
        setParamS(null);
        setPanel(true);
        setView(p.focus.view ?? "front");
      }
    },
    [setView],
  );
  const value = useMemo(
    () => ({
      focus,
      setFocus,
      layers,
      setLayers: setL,
      view,
      setView,
      param,
      setParam,
      pin,
      setPin,
      side,
      setSide,
      panel,
      setPanel,
    }),
    [focus, setFocus, layers, view, setView, param, setParam, pin, setPin, side, setSide, panel],
  );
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
    const io = new IntersectionObserver(
      ([e]) => e.isIntersecting && setFocus(latest.current),
      { rootMargin: "-40% 0px -40% 0px" },
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref, setFocus]);
}

/** PC の幅か(本文と構造物の列を横に並べる) */
export function useWide(px = 1024) {
  const q = `(min-width: ${px}px)`;
  const [w, setW] = useState(
    () => typeof window !== "undefined" && window.matchMedia(q).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setW(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return w;
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

const VIEW_NAMES: [ViewName, string][] = [
  ["oblique", "斜め"],
  ["front", "断面"],
  ["top", "上"],
  ["side", "横"],
  ["inside", "中"],
];

type Show = "on" | "ghost" | "off";
const SHOW_CLS: Record<Show, string> = {
  on: "border-slate-800 bg-slate-800 text-white",
  ghost: "border-slate-400 bg-slate-300 text-slate-800",
  off: "border-studio-600 bg-white text-ink-dim",
};
const SHOW_NAME: Record<Show, string> = {
  on: "表示中",
  ghost: "半透明",
  off: "非表示",
};
/** 表示の切り替え(黒 = 表示中・灰色 = 半透明・白 = 非表示) */
function Chip({
  show,
  onClick,
  children,
  title,
}: {
  show: Show;
  onClick: () => void;
  children: ReactNode;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={show !== "off"}
      aria-label={`${typeof children === "string" ? children : ""} ${SHOW_NAME[show]}`}
      title={title ?? SHOW_NAME[show]}
      className={`min-h-[28px] shrink-0 rounded-full border px-2.5 text-[12.5px] font-bold whitespace-nowrap ${SHOW_CLS[show]}`}
    >
      {children}
    </button>
  );
}
/** 視点の選択 */
function ViewChip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      title="視点"
      className={`min-h-[28px] shrink-0 rounded-md border px-2 text-[12.5px] font-bold whitespace-nowrap ${on ? "border-comp bg-comp/10 text-comp" : "border-studio-600 bg-white text-ink-dim"}`}
    >
      {children}
    </button>
  );
}
const yes = (b: boolean): Show => (b ? "on" : "off");

/** 押した数字が指す場所を、焦点に足す */
function withPin(f: Focus | null, p: Pin | null): Focus | null {
  if (!p) return f;
  const b: Focus = f ?? { key: "pin", caption: "" };
  const q = p.focus;
  return {
    ...b,
    key: `${b.key}|pin:${p.id}`,
    view: q.view ?? b.view,
    tags: [...(b.tags ?? []), ...(q.tags ?? [])],
    dims: [...(b.dims ?? []), ...(q.dims ?? [])],
    points: [...(b.points ?? []), ...(q.points ?? [])],
    hi: q.hi ? [...(b.hi ?? []), ...q.hi] : b.hi,
    hiTone: q.hiTone ?? b.hiTone,
    loads: q.loads ? { ...(b.loads ?? {}), ...q.loads } : b.loads,
    extra: q.extra ? { ...(b.extra ?? {}), ...q.extra } : b.extra,
  };
}

/** 押した数字を、3D の模型の注記・寸法に足す */
function withParam(f: Focus | null, p: ParamId | null): Focus | null {
  if (!p) return f;
  const base: Focus = f
    ? { ...f, tags: [...(f.tags ?? [])], dims: [...(f.dims ?? [])] }
    : { key: "param", caption: "", tags: [], dims: [] };
  const P = PARAMS[p];
  const xc = SEC.xL - 2.6;
  const gl = SEC.gl;
  const zLev = AT_BOTTOM.has(p) ? 0 : HGT; // 骨組の座標の y
  const t = (at: [number, number, number], text: string) =>
    base.tags!.push({ at, text, tone: "red" });
  const d = (a: [number, number], b: [number, number], text: string) =>
    base.dims!.push({ a, b, text, tone: "red" });
  const lab = `${P.sym} = ${P.value}${P.unit ? " " + P.unit : ""}`;
  if (p === "zTop" || p === "zBot") d([xc, gl], [xc, zLev], lab);
  else if (p === "h2Top" || p === "h2Bot")
    d([xc, gl - BOX.gwl], [xc, zLev], lab);
  else if (p === "cover") d([SEC.xR + 0.6, SEC.yT], [SEC.xR + 0.6, gl], lab);
  else if (p === "q") t([SEC.cx, gl + 1.0, 0.1], lab + "(活荷重)");
  else if (p === "gt") t([xc, gl - BOX.gwl / 2, 0.1], lab);
  else if (p === "gsat" || p === "gE") t([xc, gl - BOX.gwl - 0.5, 0.1], lab);
  else if (p === "gwl") t([xc - 0.6, gl - BOX.gwl + 0.3, 0.1], lab);
  else if (p === "K0")
    t([SEC.xL - 0.9, zLev + 0.35, 0.1], `${lab}: 縦の重さを横へ`);
  else if (p === "gw")
    t([SEC.xL - 0.9, zLev - 0.35, 0.1], `${lab}: 水圧は向きによらず同じ`);
  else if (p === "tTop" || p === "tBot" || p === "tWall") {
    const part: Part[] =
      p === "tTop" ? ["top"] : p === "tBot" ? ["bottom"] : ["left", "right"];
    base.hi = [...(base.hi ?? []), ...part];
    base.hiTone = "amber";
  } else if (p === "span" || p === "hgt")
    base.loads = { ...(base.loads ?? {}), frame: true };
  if (COLUMN_PARAMS.has(p)) base.view = "front";
  base.key = base.key + "|" + p;
  return base;
}

/** 地下水を考えない計算(受け取った計算書)の数字の組か(札の組の名前で決める) */
export const isDryOwner = (o?: string) => Boolean(o && o.endsWith("-dry"));

type Mode = "dock" | "sticky" | "inline";
type Pane = "both" | "3d" | "dwg";

/** 構造物のパネル(3D と図面)。dock = PC の左の列、sticky = スマホで画面の上に残る、inline = ページの中に置く */
export function StructurePanel({
  mode = "inline",
  title = "構造物",
}: {
  mode?: Mode;
  title?: string;
}) {
  const st = useContext(Ctx)!;
  const gl = useMemo(hasWebGL, []);
  const [pane, setPane] = useState<Pane>(
    gl ? (mode === "dock" ? "both" : "3d") : "dwg",
  );
  const [open, setOpen] = useState(true);
  const [full, setFull] = useState(false);
  const [zoom, setZoom] = useState({ f: 1, n: 0 });
  const { layers, setLayers, view, setView, param, pin } = st;
  // 書類は PC の列(dock)と全画面にだけ開く(スマホは Workspace が全画面で重ねる)
  const side = mode === "dock" || full ? st.side : null;
  const sideKey = side?.key;
  useEffect(() => {
    if (sideKey) setPane((p) => (p === "3d" ? "both" : p));
  }, [sideKey]);
  const focus = useMemo(() => withPin(st.focus, pin), [st.focus, pin]);
  useEffect(() => {
    if (!full) return;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", esc);
    };
  }, [full]);
  const pid = param?.id ?? null;
  const f3d = useMemo(() => withParam(focus, pid), [focus, pid]);
  const l3d = useMemo<Layers>(
    () =>
      pid && COLUMN_PARAMS.has(pid)
        ? {
            ...layers,
            water: true,
            surcharge: true,
            soil: layers.soil === "solid" ? "ghost" : layers.soil,
          }
        : layers,
    [layers, pid],
  );
  const set = (p: Partial<Layers>) => setLayers((l) => ({ ...l, ...p }));
  const soilNext = { solid: "ghost", ghost: "off", off: "solid" } as const;
  const soilShow = { solid: "on", ghost: "ghost", off: "off" } as const;
  const show3d = pane !== "dwg" && gl;
  const showDwg = pane !== "3d";
  const chips = (
    <>
      {show3d &&
        VIEW_NAMES.map(([v, name]) => (
          <ViewChip
            key={v}
            on={view.name === v}
            onClick={() => (
              setView(v),
              v === "side" && layers.soil === "solid" && set({ soil: "ghost" })
            )}
          >
            {name}
          </ViewChip>
        ))}
      {show3d && (
        <span className="mx-0.5 shrink-0 self-center text-studio-600">|</span>
      )}
      {show3d && (
        <>
          <Chip
            show={layers.concrete === "ghost" ? "ghost" : "on"}
            onClick={() =>
              set({ concrete: layers.concrete === "ghost" ? "solid" : "ghost" })
            }
            title="押すごとに 表示 ↔ 半透明"
          >
            コンクリート
          </Chip>
          <Chip
            show={soilShow[layers.soil]}
            onClick={() => set({ soil: soilNext[layers.soil] })}
            title="押すごとに 表示 → 半透明 → 非表示"
          >
            土
          </Chip>
        </>
      )}
      <Chip
        show={yes(layers.rebar)}
        onClick={() =>
          set(
            layers.rebar
              ? { rebar: false }
              : { rebar: true, concrete: "ghost" },
          )
        }
      >
        鉄筋
      </Chip>
      <Chip
        show={yes(layers.water)}
        onClick={() => set({ water: !layers.water })}
      >
        地下水位
      </Chip>
      <Chip
        show={yes(layers.surcharge)}
        onClick={() => set({ surcharge: !layers.surcharge })}
      >
        上載荷重
      </Chip>
      {show3d && (
        <>
          <Chip
            show={yes(layers.pipe)}
            onClick={() => set({ pipe: !layers.pipe })}
          >
            管
          </Chip>
          <Chip
            show={yes(layers.labels)}
            onClick={() => set({ labels: !layers.labels })}
          >
            名前
          </Chip>
        </>
      )}
      <span className="flex shrink-0 items-center gap-1 self-center text-[11px] text-ink-dim">
        <i className="inline-block h-2.5 w-2.5 rounded-full bg-slate-800" />
        表示
        <i className="ml-1 inline-block h-2.5 w-2.5 rounded-full bg-slate-300" />
        半透明
        <i className="ml-1 inline-block h-2.5 w-2.5 rounded-full border border-studio-600 bg-white" />
        非表示
      </span>
    </>
  );
  const zoomBtns = (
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
        <button
          type="button"
          aria-label="全画面で見る"
          onClick={() => setFull(true)}
          className="h-8 w-8 rounded-md border border-studio-600 bg-white/90 text-[14px] font-bold"
        >
          ⤢
        </button>
      )}
    </div>
  );
  const v3d = (
    <div
      className={`relative min-h-0 overflow-hidden rounded-lg border border-studio-600 bg-gradient-to-b from-sky-100 via-sky-50 to-white ${full ? "flex-1" : mode === "dock" ? "flex-[0.85]" : ""}`}
      style={
        mode === "dock" || full
          ? undefined
          : {
              height:
                mode === "sticky"
                  ? "clamp(170px,30vh,280px)"
                  : "clamp(280px,46vh,500px)",
            }
      }
    >
      <Suspense
        fallback={
          <p className="p-3 text-[13px] text-ink-dim">3D の模型を読み込み中…</p>
        }
      >
        <Viewer3D
          layers={l3d}
          focus={f3d}
          view={view}
          zoom={zoom}
          free={full}
        />
      </Suspense>
      {zoomBtns}
      {!full && (
        <p className="pointer-events-none absolute top-1 left-2 text-[11px] text-slate-500">
          {mode === "dock"
            ? "ドラッグ = 回す・ホイール = 拡大"
            : "横になぞる = 回す・2 本指 = 拡大"}
        </p>
      )}
    </div>
  );
  const dwg = (
    <div
      className={`relative min-h-0 overflow-hidden rounded-lg border border-studio-600 bg-white ${full ? "flex-1" : mode === "dock" ? (side ? "flex-[2]" : "flex-[1.15]") : ""}`}
      style={
        mode === "dock" || full
          ? undefined
          : {
              height:
                mode === "sticky"
                  ? "clamp(170px,30vh,280px)"
                  : "clamp(280px,46vh,500px)",
            }
      }
    >
      {side ? (
        side.render()
      ) : (
        <CaseDrawing
          layers={layers}
          focus={focus}
          param={pid}
          paramDry={isDryOwner(param?.owner)}
        />
      )}
    </div>
  );
  const paneSel = (
    <div className="flex shrink-0 overflow-hidden rounded-md border border-studio-600 text-[12px] font-bold">
      {(
        [
          ["both", side ? "3D + 書類" : "3D + 図面"],
          ["3d", "3D"],
          ["dwg", side ? "書類" : "図面"],
        ] as [Pane, string][]
      )
        .filter(([p]) => gl || p === "dwg")
        .filter(([p]) => mode === "dock" || full || p !== "both")
        .map(([p, name]) => (
          <button
            key={p}
            type="button"
            onClick={() => setPane(p)}
            aria-pressed={pane === p}
            className={`min-h-[28px] px-2 ${pane === p ? "bg-slate-700 text-white" : "bg-white"}`}
          >
            {name}
          </button>
        ))}
    </div>
  );
  const caption = (
    <span className="min-w-0 flex-1 truncate text-[12px] text-ink-dim">
      {focus && <>連動: {focus.caption}</>}
    </span>
  );
  if (full)
    return (
      <div
        className="fixed inset-0 z-[60] flex flex-col bg-white"
        data-structure-panel=""
      >
        <div className="flex items-center gap-2 border-b border-studio-600 px-3 py-2">
          <p className="min-w-0 flex-1 truncate text-[13px] font-bold">
            {focus?.caption ?? title}
          </p>
          {paneSel}
          <button
            type="button"
            onClick={() => setFull(false)}
            className="min-h-[34px] rounded-lg border border-studio-600 px-3 text-[13px] font-bold"
          >
            閉じる
          </button>
        </div>
        <div
          className={`flex min-h-0 flex-1 gap-2 p-2 ${pane === "both" ? "flex-row" : "flex-col"}`}
        >
          {show3d && v3d}
          {showDwg && dwg}
        </div>
        <div className="flex flex-wrap gap-1.5 border-t border-studio-600 px-2 py-2">
          {chips}
        </div>
      </div>
    );
  if (mode === "dock")
    return (
      <div
        className="flex h-full flex-col rounded-xl border border-studio-600 bg-white p-2 shadow-sm"
        data-structure-panel=""
      >
        <div className="flex items-center gap-1.5 px-1 pb-1.5">
          <span className="shrink-0 text-[13px] font-bold">{title}</span>
          {caption}
          {paneSel}
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          {show3d && v3d}
          {showDwg && dwg}
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">{chips}</div>
      </div>
    );
  const head = (
    <div className="flex items-center gap-1.5">
      <span className="shrink-0 text-[13px] font-bold">{title}</span>
      {caption}
      {paneSel}
      {mode === "sticky" && (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="min-h-[28px] shrink-0 rounded-md border border-studio-600 px-2 text-[12px] font-bold"
        >
          {open ? "畳む" : "開く"}
        </button>
      )}
    </div>
  );
  const body = (
    <>
      {show3d ? v3d : dwg}
      <div
        className={`flex gap-1.5 ${mode === "sticky" ? "mt-1 overflow-x-auto pb-1" : "mt-2 flex-wrap"}`}
      >
        {chips}
      </div>
    </>
  );
  if (mode === "sticky")
    return (
      <div
        className="sticky top-0 z-30 -mx-4 mb-3 border-b border-studio-600 bg-white px-4 pt-1.5 pb-1 shadow-[0_4px_10px_rgba(15,23,42,0.08)]"
        data-structure-panel=""
      >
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

/**
 * ページの骨組: PC では左に本文、右に縦いっぱいの構造物の列。スマホでは見出しの下に、上に残るパネルを置く。
 * PC の本文の幅は読みやすい幅(約 46 字)にとどめ、残りを図と模型に使う。
 */
export function Workspace({
  head,
  children,
  title = "案件の構造物",
}: {
  head?: ReactNode;
  children: ReactNode;
  title?: string;
}) {
  const wide = useWide();
  const st = useContext(Ctx);
  const panel = st?.panel ?? true;
  if (!wide)
    return (
      <>
        {head}
        {panel && <StructurePanel mode="sticky" title={title} />}
        {children}
        {st?.side && (
          <div className="fixed inset-0 z-[70] flex flex-col bg-white" role="dialog" aria-label={st.side.title}>
            {st.side.render()}
          </div>
        )}
      </>
    );
  if (!panel)
    return (
      <div className="mx-auto max-w-[760px]">
        {head}
        {children}
      </div>
    );
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,680px)] gap-6">
      <aside className="sticky top-[58px] h-[calc(100dvh-70px)] self-start">
        <StructurePanel mode="dock" title={title} />
      </aside>
      <div className="min-w-0">
        {head}
        {children}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- 計算の行(数字を押すと、出どころが出る)
export type Tok = string | { v: string; p: ParamId };

/** 数字の札(押すと、その数字の意味・出どころ・図と模型の中の場所が出る)。owner = 札の組の名前(図の focus の key で始める) */
export function ParamTok({
  v,
  p,
  owner,
}: {
  v: string;
  p: ParamId;
  owner: string;
}) {
  const st = useContext(Ctx);
  const on = st?.param?.owner === owner && st.param.id === p;
  return (
    <button
      type="button"
      aria-pressed={on}
      title={PARAMS[p].name}
      onClick={() => st?.setParam(on ? null : { id: p, owner })}
      className={`rounded px-1 font-bold underline decoration-dotted underline-offset-4 ${on ? "bg-violet-700 text-white decoration-white" : "bg-violet-50 text-violet-800 decoration-violet-400 hover:bg-violet-100"}`}
      data-param={p}
    >
      {v}
    </button>
  );
}

/** 計算書の数字(場所の札)。押すと、図面と模型でその数字の場所が紫の丸・強調で出る */
export function LocTok({
  v,
  id,
  owner,
  loc,
  title,
  plain = false,
}: {
  v: ReactNode;
  id: string;
  owner: string;
  loc: Partial<Focus>;
  title?: string;
  /** 下線だけ(表の数字を目立たせすぎない) */
  plain?: boolean;
}) {
  const st = useContext(Ctx);
  const on = st?.pin?.owner === owner && st.pin.id === id;
  return (
    <button
      type="button"
      aria-pressed={on}
      title={title ?? "押すと図面・模型で場所を示す"}
      onClick={() => st?.setPin(on ? null : { id, owner, focus: loc })}
      className={`rounded px-0.5 text-left underline decoration-dotted underline-offset-4 ${on ? "bg-violet-700 text-white decoration-white" : plain ? "decoration-violet-400 hover:bg-violet-100" : "bg-violet-50 font-bold text-violet-800 decoration-violet-400 hover:bg-violet-100"}`}
      data-loc={id}
    >
      {v}
    </button>
  );
}

/** 札の組で押した数字の説明(札の組の下に置く) */
export function ParamCardFor({ owner }: { owner: string }) {
  const st = useContext(Ctx);
  const sel = st?.param?.owner === owner ? st.param.id : null;
  return sel ? <ParamCard id={sel} /> : null;
}

/** 計算の行。数字(札)を押すと、その数字の意味・出どころ・図と模型の中の場所が出る */
export function CalcExpr({
  id,
  label,
  toks,
  result,
  tone = "navy",
  card = true,
}: {
  id: string;
  label?: ReactNode;
  toks: Tok[];
  result?: ReactNode;
  tone?: "navy" | "red";
  card?: boolean;
}) {
  return (
    <div className="mt-1.5">
      <p
        className={`flex flex-wrap items-baseline gap-x-1 gap-y-1 font-mono text-[14.5px] leading-relaxed tabular-nums ${tone === "red" ? "text-rose-800" : "text-slate-800"}`}
      >
        {label && (
          <span className="mr-1 font-sans text-[13px] font-bold text-ink-dim">
            {label}
          </span>
        )}
        {toks.map((t, i) =>
          typeof t === "string" ? (
            <span key={i}>{t}</span>
          ) : (
            <ParamTok key={i} v={t.v} p={t.p} owner={id} />
          ),
        )}
        {result && <span className="ml-1 font-bold">{result}</span>}
      </p>
      {card && <ParamCardFor owner={id} />}
    </div>
  );
}

function ParamCard({ id }: { id: ParamId }) {
  const P = PARAMS[id];
  const wide = useWide();
  return (
    <div
      className="mt-1.5 rounded-lg border-2 border-violet-300 bg-violet-50/60 px-3 py-2 text-[13.5px] leading-relaxed"
      aria-live="polite"
    >
      <p>
        <span className="mr-1.5 rounded bg-violet-700 px-1.5 py-0.5 font-mono text-[13px] font-bold text-white">
          {P.sym} = {P.value}
          {P.unit && ` ${P.unit}`}
        </span>
        <b>{P.name}</b>
      </p>
      <dl className="mt-1.5 grid grid-cols-[4.6em_1fr] gap-x-2 gap-y-1">
        <dt className="font-bold text-violet-900">意味</dt>
        <dd>{P.meaning}</dd>
        <dt className="font-bold text-violet-900">出どころ</dt>
        <dd>{P.src}</dd>
        <dt className="font-bold text-violet-900">図・模型</dt>
        <dd>
          {P.where}
          {wide ? "(左の列で紫・赤で示す)" : "(上のパネルの図面・3D で示す)"}
        </dd>
        <dt className="font-bold text-violet-900">解説</dt>
        <dd className="flex flex-wrap gap-1.5">
          {P.links.map(([h, name]) => (
            <a
              key={h}
              href={`#${h}`}
              className="rounded-full border border-comp/50 bg-white px-2 py-0.5 text-[12.5px] font-bold text-comp"
            >
              {name} ›
            </a>
          ))}
        </dd>
      </dl>
    </div>
  );
}
