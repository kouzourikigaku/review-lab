// B シリーズの図で共通に使う部品: 受け取った/直した成果品の切り替え、確かめる項目(見る所・答え合わせ)、
// 成果品のページの見た目、手順を追う図(ReviewFig)。B2-3 の図の形を、ほかの単元でも同じに使う。
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { Fig } from "../doc/ui.tsx";
import { BOX } from "./boxcase.ts";
import { Mark } from "./boxKit.tsx";
import { LocTok, useLinkFocus, useStructure } from "./structure.tsx";
import type { Focus } from "./structTypes.ts";

export type Calc = "recv" | "fixed";
/** 切り替えの名前(既定は計算書) */
export type Names = { recv: string; fixed: string };
export const CALC_NAMES: Names = {
  recv: "受け取った計算書",
  fixed: "直した計算書",
};

/** 受け取った・直した成果品の切り替え(ページの表示だけを替える。確かめる項目の答えは両方を並べて出す) */
export function CalcSeg({
  v,
  set,
  names = CALC_NAMES,
}: {
  v: Calc;
  set: (c: Calc) => void;
  names?: Names;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[13px]">
      <span className="text-[12.5px] font-bold text-ink-dim">
        ページの表示:
      </span>
      {(["recv", "fixed"] as Calc[]).map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => set(c)}
          aria-pressed={v === c}
          className={`min-h-[32px] rounded-full border px-2.5 font-bold ${v === c ? (c === "fixed" ? "border-emerald-600 bg-emerald-600 text-white" : "border-rose-600 bg-rose-600 text-white") : "border-studio-600 bg-white text-ink-dim"}`}
        >
          {names[c]}
        </button>
      ))}
    </div>
  );
}

export type Verdict = "ok" | "ng" | "note";
/** 確かめる項目: 問い・見る所(模型と図面で示す場所)・受け取った成果品と直した成果品の判定 */
export type CheckItem = {
  q: ReactNode;
  look: ReactNode;
  loc?: Partial<Focus>;
  recv: [Verdict, ReactNode];
  fixed: [Verdict, ReactNode];
};
const VERD: Record<Verdict, [string, string]> = {
  ok: ["OK", "bg-emerald-600"],
  ng: ["NG", "bg-rose-600"],
  note: ["要確認", "bg-amber-500"],
};

/** いま「見る所」を示している項目の番号(押した場所の札から読む) */
export function useLook(owner: string) {
  const st = useStructure();
  const id = st?.pin?.owner === owner ? st.pin.id : "";
  return id.startsWith("chk") ? Number(id.slice(3)) : null;
}
/** いま押している、表の数字の札の名前 */
export function usePinId(owner: string) {
  const st = useStructure();
  return st?.pin?.owner === owner ? st.pin.id : null;
}

/** 確かめる項目(見る所 → 答え合わせで、受け取った・直した成果品の判定を並べる) */
export function Checks({
  items,
  owner,
  calc,
  opened,
  setOpened,
  onLook,
  names = CALC_NAMES,
}: {
  items: CheckItem[];
  owner: string;
  calc: Calc;
  opened: boolean[];
  setOpened: (o: boolean[]) => void;
  onLook?: (i: number) => void;
  names?: Names;
}) {
  const st = useStructure();
  const look = useLook(owner);
  return (
    <div className="mt-3">
      <p className="text-[13px] font-bold text-ink-dim">
        確かめる項目(答えは、両方の判定を並べて出す)
      </p>
      <ol className="mt-1.5 space-y-2">
        {items.map((it, i) => (
          <li
            key={i}
            className={`rounded-lg border px-3 py-2 text-[14px] leading-relaxed ${look === i ? "border-violet-500 bg-violet-50/70 ring-1 ring-violet-400" : "border-amber-300 bg-amber-50"}`}
          >
            <p>
              <Mark n={i + 1} /> {it.q}
            </p>
            <div className="mt-1 flex flex-wrap items-start gap-x-2 gap-y-1 text-[13.5px]">
              <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[12px] font-bold text-ink-dim ring-1 ring-studio-600">
                見る所
              </span>
              <span className="min-w-0 flex-1">{it.look}</span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {it.loc && (
                <button
                  type="button"
                  aria-pressed={look === i}
                  onClick={() => {
                    if (look === i) st?.setPin(null);
                    else {
                      st?.setPin({ owner, id: `chk${i}`, focus: it.loc! });
                      onLook?.(i);
                    }
                  }}
                  className={`min-h-[30px] rounded-md border px-2.5 text-[13px] font-bold ${look === i ? "border-violet-700 bg-violet-700 text-white" : "border-violet-400 bg-white text-violet-800"}`}
                >
                  {look === i ? "見る所を消す" : "見る所を光らせる"}
                </button>
              )}
              {!opened[i] && (
                <button
                  type="button"
                  onClick={() =>
                    setOpened(opened.map((v, k) => (k === i ? true : v)))
                  }
                  className="min-h-[30px] rounded-md border border-rose-400 bg-white px-2.5 text-[13px] font-bold text-rose-700"
                >
                  答え合わせ
                </button>
              )}
            </div>
            {opened[i] && (
              <div className="mt-1.5 grid gap-1" aria-live="polite">
                {(
                  [
                    ["recv", names.recv, it.recv],
                    ["fixed", names.fixed, it.fixed],
                  ] as [Calc, string, [Verdict, ReactNode]][]
                ).map(([c, name, [v, a]]) => (
                  <div
                    key={c}
                    className={`rounded-md border bg-white px-2 py-1.5 text-[13.5px] ${calc === c ? "border-slate-500" : "border-studio-600"}`}
                  >
                    <span className="mr-1.5 text-[12px] font-bold text-ink-dim">
                      {name}
                      {calc === c && "(いま表示中)"}
                    </span>
                    <span
                      className={`mr-1.5 inline-block rounded px-1.5 text-[12px] font-bold text-white ${VERD[v][1]}`}
                    >
                      {VERD[v][0]}
                    </span>
                    {a}
                  </div>
                ))}
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** 成果品のページの見た目(書類の名前・ページ番号・章と題) */
export function Sheet({
  doc,
  chap,
  title,
  page,
  children,
  project = true,
}: {
  /** false = 案件の書類ではない(基準・指針など)。案件の名前を付けない */
  project?: boolean;
  doc: string;
  chap?: string;
  title: string;
  page: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-md border border-slate-300 bg-white shadow-[0_2px_6px_rgba(15,23,42,0.12)]">
      <div className="flex items-baseline gap-2 border-b border-slate-300 px-3 py-1.5 text-[11px] text-slate-500">
        <span>
          {doc} {project && BOX.name.replace("(架空の案件)", "")}
        </span>
        <span className="ml-auto shrink-0">p. {page}</span>
      </div>
      <div className="px-3 pt-2 pb-3">
        <p className="text-[13px] font-bold text-slate-800">
          {chap && <>{chap} </>}
          {title}
        </p>
        {children}
      </div>
    </div>
  );
}

/** 書類の中の文(見る所の行は黄色、答え合わせの後の誤りは赤) */
export function SheetLine({
  children,
  mark = false,
  bad = false,
}: {
  children: ReactNode;
  mark?: boolean;
  bad?: boolean;
}) {
  return (
    <p
      className={`mt-1 rounded px-1 text-[12.5px] leading-relaxed text-slate-800 ${bad ? "bg-rose-100 outline outline-2 -outline-offset-2 outline-rose-500" : mark ? "bg-amber-100" : ""}`}
    >
      {children}
    </p>
  );
}

/** 場所の札を短く書く */
export function Loc({
  O,
  id,
  v,
  loc,
  plain = true,
}: {
  O: string;
  id: string;
  v: ReactNode;
  loc: Partial<Focus>;
  plain?: boolean;
}) {
  return <LocTok v={v} id={id} owner={O} loc={loc} plain={plain} />;
}

export type PageCtx = {
  calc: Calc;
  /** いま「見る所」を光らせている項目の番号 */
  look: number | null;
  /** 答え合わせを開いた項目 */
  opened: boolean[];
  /** 札の持ち主の名前 */
  O: string;
};
/** 手順を追う図の 1 つの手順 */
export type Step = {
  name: string;
  /** 左の列(模型・図面)に渡す焦点 */
  focus: (calc: Calc) => Omit<Focus, "key" | "caption">;
  /** 左の列の上に出す説明 */
  caption: string;
  intro?: ReactNode;
  page: (c: PageCtx) => ReactNode;
  items: CheckItem[];
};

const memo: Record<string, number> = {};
/**
 * 手順を追う図: 手順のボタン → 成果品のページ(受け取った/直したの切り替え)→ 確かめる項目。
 * 図が画面に入ると、左の列の模型・図面がその手順の焦点を映す。
 */
export function ReviewFig({
  n,
  title,
  caption,
  id,
  steps,
  names = CALC_NAMES,
  stepLabel = "手順",
}: {
  n: string;
  title: string;
  caption: string;
  id: string;
  steps: Step[];
  names?: Names;
  stepLabel?: string;
}) {
  const [si, setSi] = useState(memo[id] ?? 0);
  const [calc, setCalc] = useState<Calc>("recv");
  const [opened, setOpened] = useState<boolean[][]>(() =>
    steps.map((s) => s.items.map(() => false)),
  );
  const ref = useRef<HTMLDivElement>(null);
  const step = steps[si];
  const O = `${id}-s${si}`;
  const look = useLook(O);
  const focus: Focus = {
    key: `${O}-${calc}`,
    caption: `図${n} ${step.caption}(${names[calc]})`,
    ...step.focus(calc),
  };
  useLinkFocus(ref, focus);
  const go = (k: number) => {
    memo[id] = k;
    setSi(k);
  };
  return (
    <Fig n={n} title={title} caption={caption}>
      <div ref={ref}>
        {steps.length > 1 && (
          <div
            className="mb-2 flex flex-wrap gap-1.5"
            role="group"
            aria-label={stepLabel}
          >
            {steps.map((s, k) => (
              <button
                key={s.name}
                type="button"
                onClick={() => go(k)}
                aria-pressed={si === k}
                className={`min-h-[34px] rounded-lg border px-2.5 text-[13.5px] font-bold ${si === k ? "border-slate-800 bg-slate-800 text-white" : "border-studio-600 bg-white"}`}
              >
                {stepLabel} {k + 1} {s.name}
              </button>
            ))}
          </div>
        )}
        {step.intro && (
          <p className="mb-2 text-[14px] leading-relaxed">{step.intro}</p>
        )}
        <CalcSeg v={calc} set={setCalc} names={names} />
        <div className="mt-2 grid gap-2 rounded-lg bg-slate-100 p-2">
          {step.page({ calc, look, opened: opened[si], O })}
        </div>
        <Checks
          items={step.items}
          owner={O}
          calc={calc}
          opened={opened[si]}
          setOpened={(o) =>
            setOpened((all) => all.map((v, k) => (k === si ? o : v)))
          }
          names={names}
        />
      </div>
    </Fig>
  );
}
