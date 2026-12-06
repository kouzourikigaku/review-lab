// 試作「決める練習」(#T)の場面のページの部品。
// 1 つの場面 = ① 場面(誰から何が届き、何を決めるか)→ ② 何が起きうるか(現象、模型)→ ③ 見る所(成果品の 1〜2 か所と、比べる 1 組の数字)
// → ④ 決める(選ぶまで答えは出ない)→ ⑤ 帰結と正解 → ⑥ 言葉にする(依頼主への一言・受注者への指摘の文)→ もっと詳しく。
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import { StructureProvider, Workspace, useStructure, useWide } from "../units/structure.tsx";
import type { Focus, Layers } from "../units/structTypes.ts";
import { ValB } from "../ui/derive.tsx";
import type { Derivation } from "../ui/glossary.tsx";
import { LENS, LENS_ORDER, ORDER, SPINE_MAIN, SPINE_SIDE, TOOLS, itemOf, sceneById } from "./scenes.ts";
import type { Lens, SceneMeta, SpineId } from "./scenes.ts";

type F = Omit<Focus, "key" | "caption">;

// ---------------------------------------------------------------- 数字
/** 求め方の出る数字 */
export function V({ how, children }: { how: Derivation; children: ReactNode }) {
  return <ValB how={how}>{children}</ValB>;
}
export const dv = (title: string, lines: string[], note?: string): Derivation => ({ title, lines, note });

// ---------------------------------------------------------------- 覚えておく(この端末の中だけ)
const KEY = (id: string, k: string) => `review-lab:trial:${id}:${k}`;
export function load(id: string, k: string): string | null {
  try {
    return localStorage.getItem(KEY(id, k));
  } catch {
    return null;
  }
}
export function save(id: string, k: string, v: string | null) {
  try {
    if (v == null) localStorage.removeItem(KEY(id, k));
    else localStorage.setItem(KEY(id, k), v);
  } catch {
    /* 保存できない環境では覚えない */
  }
}

// ---------------------------------------------------------------- 見方・背骨
export function LensChip({ l, on, onClick }: { l: Lens; on?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      title={LENS[l].q}
      className={`min-h-[28px] rounded-full border px-2.5 text-[12.5px] font-bold ${on ? "border-teal-700 bg-teal-700 text-white" : "border-teal-600/60 bg-white text-teal-800"}`}
    >
      見方: {LENS[l].name}
    </button>
  );
}
/** 見方のチップの列(押すと、その見方の説明が出る) */
export function Lenses({ ls }: { ls: Lens[] }) {
  const [open, setOpen] = useState<Lens | null>(null);
  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {ls.map((l) => (
          <LensChip key={l} l={l} on={open === l} onClick={() => setOpen(open === l ? null : l)} />
        ))}
      </div>
      {open && (
        <p className="mt-1.5 rounded-md border border-teal-600/40 bg-teal-50 px-2.5 py-1.5 text-[13.5px] leading-relaxed">
          <b>{LENS[open].q}</b>。{LENS[open].desc}
        </p>
      )}
    </div>
  );
}

/** 成果品の背骨(設計計算書の 6 つの段 + ほかの書類)。at = この場面で開く所 */
export function SpineMap({ at, onPick, pick }: { at: SpineId[]; onPick?: (id: SpineId) => void; pick?: SpineId | null }) {
  const on = new Set(at);
  const cls = (id: SpineId) =>
    pick === id
      ? "border-violet-700 bg-violet-700 text-white"
      : on.has(id)
        ? "border-slate-800 bg-slate-800 text-white"
        : "border-studio-600 bg-white text-ink-dim";
  const Tag = onPick ? "button" : "span";
  return (
    <div className="text-[12.5px]" aria-label="成果品の背骨">
      <div className="flex flex-wrap items-center gap-1">
        <span className="mr-0.5 font-bold text-ink-dim">設計計算書</span>
        {SPINE_MAIN.map((s, i) => (
          <span key={s.id} className="flex items-center gap-1">
            <Tag
              {...(onPick ? { type: "button" as const, onClick: () => onPick(s.id), "aria-pressed": pick === s.id } : {})}
              className={`rounded-md border px-1.5 py-0.5 font-bold ${cls(s.id)}`}
            >
              {s.no} {s.name}
            </Tag>
            {i < SPINE_MAIN.length - 1 && <span className="text-ink-dim">→</span>}
          </span>
        ))}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-1">
        <span className="mr-0.5 font-bold text-ink-dim">ほかの書類</span>
        {SPINE_SIDE.map((s) => (
          <Tag
            key={s.id}
            {...(onPick ? { type: "button" as const, onClick: () => onPick(s.id), "aria-pressed": pick === s.id } : {})}
            className={`rounded-md border px-1.5 py-0.5 font-bold ${cls(s.id)}`}
          >
            {s.name}
          </Tag>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- 読んでいる所を左の列に映す
// 画面の上から 3 割(スマホは 6 割)の線より上に頭がある焦点のうち、いちばん下の物を映す(短い節が隣の長い節に負けない)。
type Spy = { reg: (k: string, el: HTMLElement, f: Focus) => void; unreg: (k: string) => void };
const SpyCtx = createContext<Spy | null>(null);
export function SpyProvider({ children }: { children: ReactNode }) {
  const st = useStructure();
  const items = useRef(new Map<string, { el: HTMLElement; f: Focus }>());
  const setFocus = st?.setFocus;
  const pick = useCallback(() => {
    if (!setFocus) return;
    // PC は画面の上から 3 割。スマホは上に模型のパネルが残るので、その下の読む所(6 割)
    const line = window.innerHeight * (window.innerWidth >= 1024 ? 0.3 : 0.62);
    let best: { top: number; f: Focus } | null = null;
    let first: { top: number; f: Focus } | null = null;
    items.current.forEach(({ el, f }) => {
      const r = el.getBoundingClientRect();
      if (r.height === 0) return;
      if (r.top <= line && (!best || r.top > best.top)) best = { top: r.top, f };
      if (r.bottom > 0 && (!first || r.top < first.top)) first = { top: r.top, f };
    });
    const b = (best ?? first) as { f: Focus } | null;
    if (b) setFocus(b.f);
  }, [setFocus]);
  const raf = useRef(0);
  const later = useCallback(() => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(pick);
  }, [pick]);
  useEffect(() => {
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    later();
    return () => {
      window.removeEventListener("scroll", later);
      window.removeEventListener("resize", later);
    };
  }, [later]);
  const spy = useRef<Spy>({
    reg: () => {},
    unreg: () => {},
  });
  spy.current.reg = (k, el, f) => {
    const had = items.current.get(k);
    items.current.set(k, { el, f });
    // 押して焦点が変わった時(登録し直し)は、読む線によらず、すぐ映す。次にスクロールした時に、線の規則へ戻る
    if (had && had.f.key !== f.key && setFocus) setFocus(f);
    else later();
  };
  spy.current.unreg = (k) => {
    items.current.delete(k);
    later();
  };
  return <SpyCtx.Provider value={spy.current}>{children}</SpyCtx.Provider>;
}
/** この要素を、焦点の候補として登録する(focus.key が変われば登録し直す) */
let spyN = 0;
export function useSpy(ref: RefObject<HTMLElement | null>, focus: Focus) {
  const spy = useContext(SpyCtx);
  const id = useRef(`spy${++spyN}`);
  const latest = useRef(focus);
  latest.current = focus;
  useEffect(() => {
    if (!spy || !ref.current) return;
    spy.reg(id.current, ref.current, latest.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spy, focus.key]);
  useEffect(() => {
    const k = id.current;
    return () => spy?.unreg(k);
  }, [spy]);
}

// ---------------------------------------------------------------- ページの骨組
/** 模型と図面の列を出す・しまう */
export function ModelBtn({ small = false }: { small?: boolean }) {
  const st = useStructure();
  if (!st) return null;
  const on = st.panel;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => st.setPanel(!on)}
      className={`shrink-0 rounded-lg border font-bold ${small ? "px-2 py-0.5 text-[13px]" : "min-h-[34px] px-2.5 text-[13.5px]"} ${on ? "border-slate-800 bg-slate-800 text-white" : "border-studio-600 bg-white text-ink hover:border-slate-500"}`}
    >
      {on ? "模型と図面をしまう" : "模型と図面で見る"}
    </button>
  );
}

function SceneHead({ m }: { m: SceneMeta }) {
  const it = itemOf(m.id);
  const group = it ? it.scenes : TOOLS.scenes;
  const k = group.indexOf(m.id) + 1;
  return (
    <header className="mb-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-[12.5px] font-bold text-ink-dim">
          <a href="#T" className="text-comp">
            決める練習(試作)
          </a>{" "}
          › {it ? `${it.no} ${it.name}` : TOOLS.name} › {k} / {group.length}・約 {m.min} 分
        </p>
        <ModelBtn />
      </div>
      <h1 className="mt-1 text-[24px] leading-snug font-bold">{m.ask}</h1>
      {m.take && (
        <p className="mt-2.5 rounded-lg border-l-4 border-amber-500 bg-amber-50 px-3 py-2 text-[15.5px] leading-[1.8]">
          <span className="mr-1.5 text-[12.5px] font-bold text-amber-800">持ち帰ること</span>
          {m.take}
        </p>
      )}
    </header>
  );
}

function SceneNav({ id }: { id: string }) {
  const k = ORDER.indexOf(id);
  const prev = sceneById[ORDER[k - 1]];
  const next = sceneById[ORDER[k + 1]];
  const it = itemOf(id);
  const nit = next && itemOf(next.id);
  return (
    <nav className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-studio-600 pt-4 text-[14px] font-bold">
      {prev ? (
        <a href={`#${prev.id}`} className="text-comp">
          ‹ {prev.name}
        </a>
      ) : (
        <span />
      )}
      <a href="#T" className="text-comp">
        項目の一覧
      </a>
      {next ? (
        <a href={`#${next.id}`} className="text-comp">
          {nit && nit !== it ? `次の項目 ${nit.no}: ` : !nit && it ? "道具: " : ""}
          {next.name} ›
        </a>
      ) : (
        <span />
      )}
    </nav>
  );
}

/** 場面のページ(本文が主。模型と図面は、押した時・場所の札を押した時に出す) */
export function ScenePage({ id, initial, layers, children }: { id: string; initial?: Focus; layers?: Partial<Layers>; children: ReactNode }) {
  const m = sceneById[id];
  useEffect(() => {
    save(id, "seen", "1");
  }, [id]);
  return (
    <StructureProvider initial={initial} layers={layers} panel={false}>
      <SpyProvider>
        <Workspace head={<SceneHead m={m} />}>
          {children}
          <SceneNav id={id} />
        </Workspace>
      </SpyProvider>
    </StructureProvider>
  );
}

/** 節(focus を渡すと、画面の中ほどに来た時に左の列がそれを映す) */
export function Sec({
  n,
  title,
  id,
  focus,
  fkey,
  caption,
  children,
}: {
  n?: string;
  title: string;
  id?: string;
  focus?: F;
  /** 焦点の名前(省くと節の id) */
  fkey?: string;
  caption?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  return (
    <section ref={ref} id={id} className="mt-7 scroll-mt-20">
      <h2 className="flex items-baseline gap-2 text-[19px] font-bold">
        {n && <span className="rounded-md bg-slate-800 px-1.5 text-[14px] text-white">{n}</span>}
        {title}
      </h2>
      {focus && <LinkFocus el={ref} f={focus} k={fkey ?? id ?? title} caption={caption ?? title} />}
      <div className="mt-2 text-[15px] leading-[1.85]">{children}</div>
    </section>
  );
}
function LinkFocus({ el, f, k, caption }: { el: RefObject<HTMLElement | null>; f: F; k: string; caption: string }) {
  useSpy(el, { key: k, caption, ...f });
  return null;
}
/** 節の中の一部に焦点を持たせる(図の切り替えなど) */
export function FocusBox({ f, k, caption, children, className = "" }: { f: F; k: string; caption: string; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useSpy(ref, { key: k, caption, ...f });
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

export function P({ children }: { children: ReactNode }) {
  return <p className="mt-2">{children}</p>;
}

// ---------------------------------------------------------------- ① 場面
/** 届いた物と、決めること */
/** 場面(誰から何が届いたか)。決めることは、ページの見出しの問いと同じなので出さない(ask は書き手のメモ) */
export function Situation({ from, children }: { from: ReactNode; children: ReactNode; ask?: ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-300 bg-white px-3.5 py-3 shadow-sm">
      <p className="text-[12.5px] font-bold text-ink-dim">届いた物: {from}</p>
      <div className="mt-1 text-[15px] leading-[1.85]">{children}</div>
    </div>
  );
}

/** 立場の注(誰が・何を出したか) */
export function Who({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-[13.5px] leading-relaxed text-ink-dim">{children}</p>;
}

// ---------------------------------------------------------------- ③ 比べる 1 組の数字
export type Side = { label: ReactNode; v: ReactNode; src: ReactNode };
export function Pair({ a, b, note }: { a: Side; b: Side; note?: ReactNode }) {
  const box = (s: Side) => (
    <div className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2">
      <p className="text-[13px] font-bold text-ink-dim">{s.label}</p>
      <p className="mt-0.5 font-mono text-[22px] leading-tight font-bold tabular-nums">{s.v}</p>
      <p className="mt-0.5 text-[12.5px] leading-snug text-ink-dim">{s.src}</p>
    </div>
  );
  return (
    <div className="mt-3 rounded-xl border-2 border-amber-400 bg-amber-50 p-2.5">
      <p className="mb-1.5 text-[13px] font-bold text-amber-900">比べる 1 組の数字</p>
      <div className="flex items-stretch gap-2">
        {box(a)}
        <span className="self-center text-[20px] font-bold text-amber-800">↔</span>
        {box(b)}
      </div>
      {note && <p className="mt-1.5 text-[13.5px] leading-relaxed">{note}</p>}
    </div>
  );
}

// ---------------------------------------------------------------- ④ 決める ⑤ 帰結と正解
export type Verdict = "best" | "ok" | "bad";
export type Choice = {
  key: string;
  label: ReactNode;
  verdict: Verdict;
  /** 選びたくなる理由(いちばん良い判断には要らない) */
  tempt?: ReactNode;
  /** その判断をした時に起きること */
  result: ReactNode;
  /** その帰結を模型・図面で見せる */
  focus?: F;
};
export type Answer = { conclusion: ReactNode; reason: ReactNode; where: ReactNode };
const VERD: Record<Verdict, [string, string, string]> = {
  best: ["いちばん良い判断", "bg-emerald-600", "border-emerald-500"],
  ok: ["悪くはないが、足りない所がある", "bg-amber-500", "border-amber-400"],
  bad: ["この判断だと困ること", "bg-rose-600", "border-rose-400"],
};
function Badge({ v }: { v: Verdict }) {
  return <span className={`inline-block rounded px-1.5 text-[12px] font-bold text-white ${VERD[v][1]}`}>{VERD[v][0]}</span>;
}

/** 正解の箱(結論 → 理由 → 根拠の場所) */
export function AnswerBox({ head, a }: { head: string; a: Answer }) {
  return (
    <div className="mt-3 rounded-xl border-2 border-emerald-500 bg-emerald-50/50 px-3.5 py-3">
      <p className="text-[12.5px] font-bold text-emerald-800">{head}</p>
      <dl className="mt-1 grid gap-1.5 text-[15px] leading-[1.8]">
        <div>
          <dt className="inline font-bold">結論。</dt> <dd className="inline">{a.conclusion}</dd>
        </div>
        <div>
          <dt className="inline font-bold">理由。</dt> <dd className="inline">{a.reason}</dd>
        </div>
        <div>
          <dt className="inline font-bold">根拠の場所。</dt> <dd className="inline">{a.where}</dd>
        </div>
      </dl>
    </div>
  );
}

/** 選ぶ → 決める → 選んだ判断の帰結・正解・ほかの判断の帰結 */
export function Choose({ id, choices, answer, base }: { id: string; choices: Choice[]; answer: Answer; base?: F }) {
  const [sel, setSel] = useState<string | null>(() => load(id, "pick"));
  const [done, setDone] = useState(() => load(id, "pick") != null);
  const [view, setView] = useState<string | null>(null);
  const shown = view ?? sel;
  const ch = choices.find((c) => c.key === shown);
  const mine = choices.find((c) => c.key === sel);
  const best = choices.find((c) => c.verdict === "best")!;
  // 選択肢の列ごと焦点にする: 決める前は base、決めた後は見ている判断の帰結を左の列に映す
  const ref = useRef<HTMLDivElement>(null);
  const fk = done && ch ? `${id}-res-${ch.key}` : `${id}-choose`;
  useSpy(ref, {
    key: fk,
    caption: done && ch ? `${shown === sel ? "あなたの判断" : "ほかの判断"}の帰結` : "決める",
    ...(done && ch ? (ch.focus ?? base ?? {}) : (base ?? {})),
  });
  return (
    <div ref={ref}>
      <fieldset className="grid gap-1.5" disabled={done}>
        <legend className="sr-only">判断を選ぶ</legend>
        {choices.map((c, i) => (
          <label
            key={c.key}
            className={`flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-[15px] leading-relaxed ${sel === c.key ? "border-slate-800 bg-slate-50 ring-1 ring-slate-800" : "border-studio-600 bg-white"} ${done ? "cursor-default" : ""}`}
          >
            <input type="radio" name={`pick-${id}`} className="mt-1.5 shrink-0" checked={sel === c.key} onChange={() => setSel(c.key)} />
            <span>
              <b className="mr-1">{"ABCD"[i]}.</b>
              {c.label}
              {done && (
                <span className="ml-1.5">
                  <Badge v={c.verdict} />
                </span>
              )}
            </span>
          </label>
        ))}
      </fieldset>
      {!done ? (
        <button
          type="button"
          disabled={!sel}
          onClick={() => {
            setDone(true);
            save(id, "pick", sel);
          }}
          className="mt-2.5 min-h-[40px] rounded-lg bg-slate-800 px-4 text-[15px] font-bold text-white disabled:opacity-40"
        >
          {sel ? "これで決める" : "まず 1 つ選ぶ"}
        </button>
      ) : (
        <div className="mt-4">
          {mine && (
            <div className={`rounded-xl border-2 ${VERD[ch!.verdict][2]} bg-white px-3.5 py-3`}>
              <p className="text-[12.5px] font-bold text-ink-dim">
                {shown === sel ? "あなたの判断" : "もし、こう決めていたら"}: {"ABCD"[choices.indexOf(ch!)]}. <Badge v={ch!.verdict} />
              </p>
              <p className="mt-1 text-[15px] leading-[1.85]">{ch!.result}</p>
              {ch!.tempt && (
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-dim">
                  <b>選びたくなる理由</b>: {ch!.tempt}
                </p>
              )}
            </div>
          )}
          <AnswerBox head={`いちばん良い判断: ${"ABCD"[choices.indexOf(best)]}`} a={answer} />
          <div className="mt-3">
            <p className="text-[13px] font-bold text-ink-dim">ほかの判断も、帰結を見る(押すと上と模型が切り替わる)</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {choices.map((c, i) => (
                <button
                  key={c.key}
                  type="button"
                  aria-pressed={shown === c.key}
                  onClick={() => setView(c.key === sel ? null : c.key)}
                  className={`min-h-[32px] rounded-lg border px-2.5 text-[13.5px] font-bold ${shown === c.key ? "border-slate-800 bg-slate-800 text-white" : "border-studio-600 bg-white"}`}
                >
                  {"ABCD"[i]}
                  {c.key === sel ? "(あなた)" : ""}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setDone(false);
                  setView(null);
                  save(id, "pick", null);
                }}
                className="ml-auto min-h-[32px] rounded-lg border border-studio-600 bg-white px-2.5 text-[13px] text-ink-dim"
              >
                選び直す
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** いくつかを選ぶ(T2 の読む所、T14 の指摘) */
export type PickItem = { key: string; label: ReactNode; good: boolean; why: ReactNode };
export function ChooseMany({
  id,
  items,
  need,
  lead,
  answer,
  words = ["開くべき所。", "先に開く所ではない。"],
  base,
}: {
  id: string;
  items: PickItem[];
  need: number;
  lead?: ReactNode;
  answer?: Answer;
  /** 決めた後の、良い項目・良くない項目の頭の言葉 */
  words?: [string, string];
  /** 左の列に映す物 */
  base?: F;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [sel, setSel] = useState<string[]>(() => (load(id, "many") ?? "").split(",").filter(Boolean));
  const [done, setDone] = useState(() => load(id, "many") != null);
  const hit = sel.filter((k) => items.find((i) => i.key === k)?.good).length;
  const goods = items.filter((i) => i.good).length;
  useSpy(ref, { key: `${id}-many`, caption: "決める", ...(base ?? {}) });
  return (
    <div ref={ref}>
      {lead && <p className="mb-1.5 text-[14px] font-bold">{lead}</p>}
      <div className="grid gap-1.5">
        {items.map((it) => {
          const on = sel.includes(it.key);
          return (
            <label
              key={it.key}
              className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-[15px] leading-relaxed ${done ? (it.good ? "border-emerald-500 bg-emerald-50/50" : on ? "border-rose-400 bg-rose-50/60" : "border-studio-600 bg-white") : on ? "border-slate-800 bg-slate-50 ring-1 ring-slate-800" : "border-studio-600 bg-white"}`}
            >
              <input
                type="checkbox"
                className="mt-1.5 shrink-0"
                checked={on}
                disabled={done || (!on && sel.length >= need)}
                onChange={() => setSel(on ? sel.filter((k) => k !== it.key) : [...sel, it.key])}
              />
              <span>
                {it.label}
                {done && (
                  <span className="mt-0.5 block text-[13.5px] leading-relaxed">
                    <b className={it.good ? "text-emerald-700" : "text-rose-700"}>{it.good ? words[0] : words[1]}</b> {it.why}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>
      {!done ? (
        <button
          type="button"
          disabled={sel.length !== need}
          onClick={() => {
            setDone(true);
            save(id, "many", sel.join(","));
          }}
          className="mt-2.5 min-h-[40px] rounded-lg bg-slate-800 px-4 text-[15px] font-bold text-white disabled:opacity-40"
        >
          {sel.length === need ? "これで決める" : `あと ${need - sel.length} つ選ぶ`}
        </button>
      ) : (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <p className="text-[15px] font-bold">
            {goods} つのうち {hit} つ選べた。
          </p>
          <button
            type="button"
            onClick={() => {
              setDone(false);
              setSel([]);
              save(id, "many", null);
            }}
            className="ml-auto min-h-[32px] rounded-lg border border-studio-600 bg-white px-2.5 text-[13px] text-ink-dim"
          >
            選び直す
          </button>
        </div>
      )}
      {done && answer && <AnswerBox head="いちばん良い判断" a={answer} />}
    </div>
  );
}

// ---------------------------------------------------------------- ⑥ 言葉にする
export function Words({ id, say, ask }: { id: string; say: ReactNode; ask?: ReactNode }) {
  const [txt, setTxt] = useState(() => load(id, "say") ?? "");
  const [open, setOpen] = useState(false);
  return (
    <div>
      <p>
        まず自分の言葉で書く。<b>専門の言葉を使わず、30 秒で言える長さ</b>
        で。相手は、上司・事業の担当課・道路の管理者など、計算を読まない人。
      </p>
      <textarea
        value={txt}
        onChange={(e) => {
          setTxt(e.target.value);
          save(id, "say", e.target.value);
        }}
        rows={3}
        placeholder="例: ○○を確かめました。△△なので、□□させます。"
        className="mt-2 w-full rounded-lg border border-studio-600 bg-white px-3 py-2 text-[15px] leading-relaxed"
        aria-label="依頼主への一言を書く"
      />
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-1.5 min-h-[36px] rounded-lg border border-slate-800 bg-white px-3 text-[14px] font-bold"
        >
          例と比べる
        </button>
      ) : (
        <div className="mt-2 grid gap-2">
          <div className="rounded-lg border border-teal-600/50 bg-teal-50 px-3 py-2">
            <p className="text-[12.5px] font-bold text-teal-800">依頼主への一言(例)</p>
            <p className="mt-0.5 text-[15px] leading-[1.85]">{say}</p>
          </div>
          {ask && (
            <div className="rounded-lg border border-slate-400 bg-white px-3 py-2">
              <p className="text-[12.5px] font-bold text-ink-dim">受注者への指摘の文(例)</p>
              <p className="mt-0.5 text-[14.5px] leading-[1.8]">{ask}</p>
            </div>
          )}
          <p className="text-[13px] leading-relaxed text-ink-dim">
            比べる所: 何を確かめたか・何が起きうるか(現象の言葉で)・何をさせるか、の 3 つが入っているか。数字は 1 つか 2 つで足りる。
          </p>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- もっと詳しく
export function More({ children, units = [] }: { children: ReactNode; units?: [string, string][] }) {
  return (
    <details className="mt-7 rounded-xl border border-studio-600 bg-white px-3.5 py-2.5">
      <summary className="cursor-pointer text-[16px] font-bold">もっと詳しく</summary>
      <div className="mt-2 text-[14.5px] leading-[1.85]">{children}</div>
      {units.length > 0 && (
        <p className="mt-2 flex flex-wrap gap-1.5 text-[13px]">
          <span className="font-bold text-ink-dim">基礎の解説:</span>
          {units.map(([id, name]) => (
            <a key={id} href={`#${id}`} className="rounded-full border border-comp/50 bg-white px-2 py-0.5 font-bold text-comp">
              {id} {name} ›
            </a>
          ))}
        </p>
      )}
    </details>
  );
}

/** 幅に応じた「左の列」「上のパネル」の呼び方 */
export function usePanelName() {
  return useWide() ? "左の模型" : "上の模型";
}
export { LENS, LENS_ORDER };
