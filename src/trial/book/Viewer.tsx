// 成果品を開いて読む窓。場面からは左の列(PC)か全画面(スマホ)に開き、棚のページ(#D)では右に置く。
// 書類の全ページを縦に並べ、指されたページ・行へ送って色を付ける。図面は拡大できる。
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useStructure } from "../../units/structure.tsx";
import { HiCtx, PageCtx, pageNos, projectName } from "./core.tsx";
import type { Book, Target } from "./core.tsx";
import { BOOKS, bookById, refsTo } from "./registry.ts";

function PageCard({ b, i, no }: { b: Book; i: number; no: string }) {
  const p = b.pages[i];
  const body = useMemo(() => p.body(), [p]);
  if (b.kind === "dwg")
    return (
      <section data-page={p.key} className="mb-3 bg-white shadow-[0_1px_4px_rgba(15,23,42,0.25)]">
        {body}
      </section>
    );
  return (
    <section data-page={p.key} className="mx-auto mb-3 max-w-[780px] bg-white px-4 pt-2 pb-3 shadow-[0_1px_4px_rgba(15,23,42,0.25)]">
      <div className="flex items-baseline gap-2 border-b border-slate-300 pb-1 text-[10.5px] text-slate-500">
        <span className="min-w-0 truncate">
          {b.name}({b.ed}) {projectName}
        </span>
        <span className="ml-auto shrink-0">p. {no}</span>
      </div>
      <div className="pt-2">
        {!p.front && (
          <p className="mb-1 text-[14px] font-bold text-slate-900">
            {p.chap && <>{p.chap} </>}
            {p.title}
          </p>
        )}
        {body}
      </div>
      <p className="mt-3 text-center text-[10.5px] text-slate-400">— {no} —</p>
    </section>
  );
}

/** 書類の窓。t = 開いた時に指す所。onClose があれば閉じるボタンを出す */
export function DocViewer({ t, onClose, shelf = false }: { t: Target; onClose?: () => void; shelf?: boolean }) {
  const [docId, setDocId] = useState(t.doc);
  // 狭い画面で図面の 1 か所を指す時は、拡大して開く(図面の文字が読める大きさ)
  const [zoom, setZoom] = useState(() => (bookById[t.doc].kind === "dwg" && t.ln && typeof window !== "undefined" && window.innerWidth < 640 ? 2 : 1));
  const b = bookById[docId];
  const nos = useMemo(() => pageNos(b), [b]);
  const box = useRef<HTMLDivElement>(null);
  const hi = docId === t.doc ? { page: t.page, ln: t.ln } : null;
  const [cur, setCur] = useState(t.doc === docId ? t.page : b.pages[0].key);
  const go = (page: string, ln?: string, smooth = false) => {
    const el0 = box.current;
    if (!el0) return;
    const el = (ln && el0.querySelector(`[data-ln="${CSS.escape(`${page}:${ln.split("+")[0]}`)}"]`)) || el0.querySelector(`[data-page="${CSS.escape(page)}"]`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const rb = el0.getBoundingClientRect();
    const top = r.top - rb.top + el0.scrollTop - (ln ? el0.clientHeight * 0.3 : 6);
    const left = ln ? r.left - rb.left + el0.scrollLeft - el0.clientWidth * 0.3 : 0;
    el0.scrollTo({ top, left, behavior: smooth ? "smooth" : "auto" });
  };
  // 開いた時・書類を替えた時・拡大した時に、指す所へ送る(図は後で高さが決まるので、2 回送る)
  useLayoutEffect(() => {
    const p = docId === t.doc ? t.page : b.pages[0].key;
    const ln = docId === t.doc ? t.ln : undefined;
    go(p, ln);
    const r = requestAnimationFrame(() => go(p, ln));
    return () => cancelAnimationFrame(r);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docId, zoom]);
  // いま見ているページ(上の欄に出す)
  useEffect(() => {
    const el0 = box.current;
    if (!el0) return;
    const on = () => {
      const top = el0.getBoundingClientRect().top + el0.clientHeight * 0.35;
      let k = b.pages[0].key;
      el0.querySelectorAll<HTMLElement>("[data-page]").forEach((s) => {
        if (s.getBoundingClientRect().top <= top) k = s.dataset.page!;
      });
      setCur(k);
    };
    el0.addEventListener("scroll", on, { passive: true });
    on();
    return () => el0.removeEventListener("scroll", on);
  }, [b]);
  const isDwg = b.kind === "dwg";
  const refs = refsTo(docId, cur);
  return (
    <div className="flex h-full min-h-0 flex-col bg-slate-200" data-doc-viewer="">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-300 bg-white px-2 py-1.5">
        <select
          aria-label="書類を選ぶ"
          value={docId}
          onChange={(e) => setDocId(e.target.value)}
          className="min-h-[30px] max-w-[48%] min-w-0 rounded-md border border-studio-600 bg-white px-1 text-[12.5px] font-bold"
        >
          {BOOKS.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}({x.ed})
            </option>
          ))}
        </select>
        <select
          aria-label="ページへ移る"
          value={cur}
          onChange={(e) => {
            setCur(e.target.value);
            go(e.target.value, undefined, true);
          }}
          className="min-h-[30px] max-w-[40%] min-w-0 flex-1 rounded-md border border-studio-600 bg-white px-1 text-[12.5px]"
        >
          {b.pages.map((p, i) => (
            <option key={p.key} value={p.key}>
              {isDwg ? "" : `p.${nos[i]} `}
              {p.chap ? `${p.chap} ` : ""}
              {p.title}
            </option>
          ))}
        </select>
        {isDwg && (
          <button
            type="button"
            onClick={() => setZoom((z) => (z === 1 ? 2 : 1))}
            className="min-h-[30px] rounded-md border border-studio-600 bg-white px-2 text-[12.5px] font-bold"
          >
            {zoom === 1 ? "拡大" : "幅に合わせる"}
          </button>
        )}
        {onClose && (
          <button type="button" onClick={onClose} className="ml-auto min-h-[30px] rounded-md border border-studio-600 bg-white px-2.5 text-[12.5px] font-bold">
            {shelf ? "閉じる" : "閉じる(図面に戻す)"}
          </button>
        )}
      </div>
      {refs.length > 0 && (
        <p className="border-b border-slate-300 bg-slate-50 px-2 py-1 text-[11.5px] text-slate-600">
          このページを使う場面:{" "}
          {refs.map((r, i) => (
            <span key={r.scene + i}>
              {i > 0 && "・"}
              <a href={`#${r.scene}`} className="font-bold text-comp">
                {r.label}
              </a>
            </span>
          ))}
        </p>
      )}
      <div ref={box} className="min-h-0 flex-1 overflow-auto p-2">
        <HiCtx.Provider value={hi}>
          <div style={isDwg ? { width: `${zoom * 100}%` } : undefined}>
            {b.pages.map((p, i) => (
              <PageCtx.Provider key={p.key} value={p.key}>
                <PageCard b={b} i={i} no={nos[i]} />
              </PageCtx.Provider>
            ))}
          </div>
        </HiCtx.Provider>
      </div>
    </div>
  );
}

let openN = 0;
/** 書類を開く(PC は左の列、スマホは全画面。構造物の列が無いページでは棚へ移る) */
export function useOpenDoc() {
  const st = useStructure();
  return (t: Target) => {
    if (!st) {
      location.hash = `#D/${t.doc}/${encodeURIComponent(t.page)}/${t.ln ?? ""}`;
      return;
    }
    const b = bookById[t.doc];
    st.setSide({
      key: `${t.doc}/${t.page}/${t.ln ?? ""}/${++openN}`,
      title: `${b.name}(${b.ed})`,
      render: () => <DocViewer t={t} onClose={() => st.setSide(null)} />,
    });
  };
}

/** 書類のどこかを指す、短い札(文の中で使う) */
export function DocRef({ t, children }: { t: Target; children?: ReactNode }) {
  const open = useOpenDoc();
  const b = bookById[t.doc];
  const i = b.pages.findIndex((p) => p.key === t.page);
  const no = pageNos(b)[i];
  return (
    <button
      type="button"
      data-docref={`${t.doc}/${t.page}/${t.ln ?? ""}`}
      onClick={() => open(t)}
      className="mx-0.5 inline rounded border border-sky-700/40 bg-sky-50 px-1 text-[0.92em] font-bold text-sky-800 underline decoration-sky-700/40 underline-offset-2 hover:bg-sky-100"
    >
      {children ?? (b.kind === "dwg" ? b.pages[i].key : `p.${no}`)}
    </button>
  );
}

/** 「見る所」の 1 枚: 書類・ページ・行と、何を見るか。押すと開く */
export function Look({ t, what }: { t: Target; what: ReactNode }) {
  const open = useOpenDoc();
  const b = bookById[t.doc];
  const i = b.pages.findIndex((p) => p.key === t.page);
  const p = b.pages[i];
  const no = pageNos(b)[i];
  return (
    <button
      type="button"
      data-docref={`${t.doc}/${t.page}/${t.ln ?? ""}`}
      onClick={() => open(t)}
      className="flex w-full items-start gap-2.5 rounded-lg border border-sky-700/30 bg-white px-3 py-2 text-left shadow-sm hover:border-sky-700 hover:bg-sky-50"
    >
      <span className="mt-0.5 shrink-0 rounded bg-sky-800 px-1.5 py-0.5 text-[11px] font-bold text-white">{b.kind === "dwg" ? "図面" : "開く"}</span>
      <span className="min-w-0">
        <span className="block text-[12px] text-ink-dim">
          {b.name}({b.ed}){b.kind === "dwg" ? "" : ` p.${no}`}
        </span>
        <span className="block text-[14.5px] font-bold text-ink">
          {p.chap && <>{p.chap} </>}
          {p.title}
        </span>
        <span className="mt-0.5 block text-[13.5px] leading-relaxed text-ink">{what}</span>
      </span>
    </button>
  );
}
