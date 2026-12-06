// 試作「決める練習」(#T)の入口: ゴール・案件と立場・発注者が決めること(5 項目)と場面・道具
import { BOX } from "../units/boxcase.ts";
import { f1 } from "../units/caseDerive.ts";
import { ITEMS, TOOLS, sceneById } from "./scenes.ts";
import { load } from "./kit.tsx";

function SceneLink({ id, k }: { id: string; k: number }) {
  const s = sceneById[id];
  const done = load(id, "pick") != null || load(id, "many") != null;
  return (
    <a href={`#${id}`} className="flex items-baseline gap-2 rounded-lg border border-studio-600 bg-white px-3 py-1.5 hover:border-slate-500">
      <span className="shrink-0 text-[13px] font-bold text-ink-dim">{k}</span>
      <span className="text-[15px] leading-snug font-bold text-ink">{s.ask}</span>
      {done && <span className="ml-auto shrink-0 rounded bg-emerald-600 px-1.5 text-[12px] font-bold text-white">決めた</span>}
    </a>
  );
}

export default function TIndex() {
  return (
    <div className="mx-auto max-w-[760px]">
      <header>
        <p className="text-[12.5px] font-bold text-ink-dim">試作のページ(A・B・C のシリーズとは別)</p>
        <h1 className="mt-1 text-[26px] leading-snug font-bold">決める練習: 発注者が決める 5 つのこと</h1>
        <p className="mt-2 text-[15.5px] leading-[1.9]">
          誤りを見つけることは、途中にすぎない。ゴールは、受注者から届いた物を読んで<b>決められること</b>、そして依頼主に一言で説明できること。決める時の筋道は、ほとんどが次の 5 つのどれかになる。
        </p>
      </header>

      <div className="mt-6 grid gap-4">
        {ITEMS.map((it) => (
          <section key={it.key} className="rounded-xl border border-studio-600 bg-white/60 px-4 py-3">
            <h2 className="flex items-baseline gap-2 text-[19px] font-bold">
              <span className="text-[22px]">{it.no}</span>
              {it.name}
              {!it.fresh && <span className="ml-auto text-[12px] font-normal text-ink-dim">作り直す前の形</span>}
            </h2>
            <p className="mt-1 text-[15px] leading-[1.85]">{it.point}</p>
            <div className="mt-2 grid gap-1.5">
              {it.scenes.map((id, k) => (
                <SceneLink key={id} id={id} k={k + 1} />
              ))}
            </div>
          </section>
        ))}
        <section className="rounded-xl border border-dashed border-studio-600 px-4 py-3">
          <h2 className="flex items-baseline gap-2 text-[17px] font-bold">
            {TOOLS.name}
            <span className="ml-auto text-[12px] font-normal text-ink-dim">作り直す前の形</span>
          </h2>
          <p className="mt-1 text-[14.5px] leading-[1.85]">{TOOLS.point}</p>
          <div className="mt-2 grid gap-1.5">
            {TOOLS.scenes.map((id, k) => (
              <SceneLink key={id} id={id} k={k + 1} />
            ))}
          </div>
        </section>
      </div>

      <h2 className="mt-8 border-b-2 border-studio-600 pb-1 text-[18px] font-bold">案件とあなたの立場</h2>
      <p className="mt-2 text-[15px] leading-[1.9]">
        道路の下を横断する、鉄筋コンクリートの箱(ボックスカルバート)。内空 {f1(BOX.bIn)} × {f1(BOX.hIn)} m、土被り {f1(BOX.cover)} m。どの場面も、この 1 つの架空の案件。あなたは発注者の担当者で、設計会社・施工会社(受注者)から届いた物を読み、決め、上司や道路の管理者(依頼主)に説明する。値は説明のための例。
      </p>
      <p className="mt-2 text-[15px] leading-[1.9]">
        届いた書類(計算書・図面・報告書・施工計画書)は、
        <a href="#D" className="font-bold text-comp">
          成果品の棚
        </a>
        にある。場面の中の札を押すと、その書類の該当ページが開く。
      </p>
    </div>
  );
}
