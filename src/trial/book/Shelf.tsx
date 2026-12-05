// 成果品の棚(#D)。案件の書類を、提出の回ごとに並べる。書類を押すと右(スマホは下)で開く。
// #D/書類/ページ/行 で、そのページ・行を開く(場面の「見る所」と同じ形)。
import { useEffect, useState } from "react";
import { pageNos } from "./core.tsx";
import type { Target } from "./core.tsx";
import { bookById } from "./registry.ts";
import { DocViewer } from "./Viewer.tsx";

function parse(): Target | null {
  const p = decodeURIComponent(location.hash).replace(/^#\/?/, "").split("/");
  if (p[0] !== "D" || !p[1] || !bookById[p[1]]) return null;
  const b = bookById[p[1]];
  const page = b.pages.some((x) => x.key === p[2]) ? p[2] : b.pages[0].key;
  return { doc: p[1], page, ln: p[3] || undefined };
}

let n = 0;
export default function Shelf() {
  const [t, setT] = useState<(Target & { n: number }) | null>(() => {
    const p = parse();
    return p ? { ...p, n: 0 } : null;
  });
  useEffect(() => {
    const on = () => {
      const p = parse();
      if (p) setT({ ...p, n: ++n });
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const open = (doc: string, page?: string) => {
    const b = bookById[doc];
    setT({ doc, page: page ?? b.pages[0].key, n: ++n });
    history.replaceState(history.state, "", `#D/${doc}/${encodeURIComponent(page ?? b.pages[0].key)}/`);
  };
  const groups = [
    { name: "設計の前の調査", ids: ["soil"] },
    { name: "第 1 回の提出(設計)", ids: ["calc1"] },
    { name: "第 2 回の提出(設計)", ids: ["calc2", "dwg2", "spec"] },
    { name: "解析の報告(設計)", ids: ["fem1", "fem2", "dwg12", "quake"] },
    { name: "施工計画(施工)", ids: ["plan1", "plan2", "plan3"] },
    { name: "第 3 回の提出(設計・変更)", ids: ["calc3"] },
  ];
  return (
    <div>
      <p className="text-[12.5px] font-bold text-ink-dim">
        <a href="#T" className="text-comp">
          決める練習(試作)
        </a>{" "}
        › 成果品の棚
      </p>
      <h1 className="mt-1 text-[24px] font-bold">成果品の棚</h1>
      <p className="mt-1 max-w-[760px] text-[14.5px] leading-relaxed">
        場面に出てくる案件の書類。場面の「見る所」は、ここにある書類のページと行を指す。書類は学習のための架空の物で、値は説明のための例。
      </p>
      <div className="mt-4 grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="grid content-start gap-3">
          {groups.map((g) => (
            <div key={g.name}>
              <p className="text-[13px] font-bold text-ink-dim">{g.name}</p>
              <div className="mt-1 grid gap-1.5">
                {g.ids.map((id) => {
                  const b = bookById[id];
                  const nos = pageNos(b);
                  const on = t?.doc === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => open(id)}
                      aria-pressed={on}
                      className={`rounded-lg border px-3 py-2 text-left ${on ? "border-sky-800 bg-sky-50" : "border-studio-600 bg-white hover:border-slate-500"}`}
                    >
                      <span className="block text-[15px] font-bold">{b.name}</span>
                      <span className="block text-[12.5px] text-ink-dim">
                        {b.ed}・{b.from}・{b.kind === "dwg" ? `${b.pages.length} 枚` : `${nos.filter((x) => /^\d/.test(x)).length} ページ`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="h-[calc(100dvh-110px)] min-h-[480px] overflow-hidden rounded-xl border border-studio-600">
          {t ? (
            <DocViewer key={`${t.doc}/${t.page}/${t.ln}/${t.n}`} t={t} shelf />
          ) : (
            <p className="p-4 text-[14px] text-ink-dim">左の書類を押すと、ここに開く。</p>
          )}
        </div>
      </div>
    </div>
  );
}
