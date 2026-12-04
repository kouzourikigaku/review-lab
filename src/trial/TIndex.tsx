// 試作「決める練習」(#T)の入口: ゴール・案件と立場・場面の流れ・見方・計算書の背骨・場面の一覧
import { useState } from "react";
import { BOX, SPAN } from "../units/boxcase.ts";
import { f1 } from "../units/caseDerive.ts";
import { StructureProvider, Workspace } from "../units/structure.tsx";
import type { Focus } from "../units/structTypes.ts";
import { ACTS, LENS, LENS_ORDER, SCENES, SPINE_MAIN, SPINE_SIDE } from "./scenes.ts";
import type { SpineId } from "./scenes.ts";
import { FocusBox, LensChip, SpineMap, SpyProvider, load } from "./kit.tsx";

type F = Omit<Focus, "key" | "caption">;
const GHOST = { soil: "ghost", concrete: "solid", rebar: false, water: true, surcharge: false, pipe: false } as const;
/** 背骨の段ごとに、模型で見せる物 */
const SPINE_FOCUS: Record<SpineId, F> = {
  cond: { view: "oblique", layers: { soil: "ghost", concrete: "solid", water: true, surcharge: true, rebar: false, pipe: true } },
  load: { view: "front", layers: GHOST, loads: { topLoad: true, earth: "on", react: true } },
  model: { view: "front", layers: { ...GHOST, concrete: "ghost", water: false }, loads: { frame: true } },
  force: { view: "front", layers: { ...GHOST, water: false }, loads: { moment: "good" } },
  check: { view: "front", layers: { ...GHOST, concrete: "ghost", rebar: true, water: false }, hi: ["top", "bottom", "left", "right"], hiTone: "amber" },
  detail: {
    view: "front",
    layers: { ...GHOST, concrete: "ghost", rebar: true, water: false },
    extra: { bars: [{ face: "botIn", s: 125, tone: "teal" }] },
  },
  survey: { view: "front", layers: GHOST, extra: { boring: "survey" } },
  report: { view: "oblique", layers: { ...GHOST, soil: "off", water: false, pipe: true }, extra: { fem: { mesh: "fine", contour: true } } },
  plan: { view: "front", layers: GHOST, extra: { open: true, shoring: { gap: 1.0 } } },
};

function H2({ children, id }: { children: string; id: string }) {
  return (
    <h2 id={id} className="mt-9 scroll-mt-20 border-b-2 border-studio-600 pb-1 text-[20px] font-bold">
      {children}
    </h2>
  );
}

function Spine() {
  const [pick, setPick] = useState<SpineId>("cond");
  const main = SPINE_MAIN.find((s) => s.id === pick);
  const side = SPINE_SIDE.find((s) => s.id === pick);
  const SIDE_TEXT: Partial<Record<SpineId, [string, string]>> = {
    survey: ["柱状図・地下水位・地盤の強さ", "設計条件の前提の出どころ。計算書の 1 章と照らす"],
    report: ["FEM・地震の解析。骨組では見られない所を確かめる", "何を確かめるための解析か、置いた前提は現場か"],
    plan: ["土留め・切梁・排水・埋め戻しの順番", "造っている途中の構造物が持つか"],
  };
  return (
    <FocusBox k={`T-spine-${pick}`} caption={`背骨: ${main ? `${main.no} ${main.name}` : side?.name}`} f={SPINE_FOCUS[pick]}>
      <p>押すと、その段が構造物のどこを扱うかが、模型と図面に出る。</p>
      <div className="mt-2 rounded-lg border border-studio-600 bg-white p-2.5">
        <SpineMap at={[]} onPick={setPick} pick={pick} />
      </div>
      <div className="mt-2 rounded-lg border border-violet-300 bg-violet-50/60 px-3 py-2 text-[14.5px] leading-[1.8]">
        {main ? (
          <dl className="grid grid-cols-[5.5em_1fr] gap-x-2 gap-y-1">
            <dt className="font-bold">書いてある物</dt>
            <dd>{main.what}</dd>
            <dt className="font-bold">起きやすい誤り</dt>
            <dd>{main.err}</dd>
            <dt className="font-bold">先に見る所</dt>
            <dd>{main.look}</dd>
          </dl>
        ) : (
          <dl className="grid grid-cols-[5.5em_1fr] gap-x-2 gap-y-1">
            <dt className="font-bold">書いてある物</dt>
            <dd>{SIDE_TEXT[pick]?.[0]}</dd>
            <dt className="font-bold">見る所</dt>
            <dd>{SIDE_TEXT[pick]?.[1]}</dd>
          </dl>
        )}
      </div>
      <p className="mt-2">
        上の段ほど、誤りの影響が大きい。条件が違えば、荷重から先の全部が違う。下の段の誤りは、その段だけで済むことが多い。だから厚い計算書は、<b>上の段から、少しずつ</b>読む(場面 2)。
      </p>
    </FocusBox>
  );
}

export default function TIndex() {
  const done = (id: string) => load(id, "pick") != null || load(id, "many") != null;
  return (
    <StructureProvider
      initial={{ key: "T-init", caption: "案件の構造物", view: "oblique", layers: { soil: "ghost", water: true, surcharge: true, pipe: true } }}
      layers={{ surcharge: true, pipe: true }}
    >
      <SpyProvider>
      <Workspace
        head={
          <header>
            <p className="text-[12.5px] font-bold text-ink-dim">試作のページ(A・B・C のシリーズとは別)</p>
            <h1 className="mt-1 text-[26px] leading-snug font-bold">決める練習: 1 つの案件を、受け取って決める</h1>
            <p className="mt-2 text-[15.5px] leading-[1.9]">
              発注者として成果品を読み、<b>決める</b>
              練習。1 つの架空の案件を、設計の前提を決める所から、工事中に想定と違うことが起きる所まで追う。各場面で、承認する・条件を付けて承認する・直させる、のどれかを選び、依頼主に一言で説明する。
            </p>
          </header>
        }
      >
        <H2 id="goal">ゴール</H2>
        <div className="mt-2 text-[15px] leading-[1.9]">
          <p>
            <b>決められること。</b>
            誤りを見つけることは、その途中にすぎない。見つけた誤りが判断を変えるか、どこまで直させるか、何はそのままでよいかまで決める。計算を全部やり直せることは目標にしない。
          </p>
          <p className="mt-2">そのために、計算書を次の 4 つの意味で「読める」ようにする。</p>
          <ol className="mt-1 list-decimal space-y-0.5 pl-6">
            <li>どこに何が書いてあるか分かる(計算書の背骨)。</li>
            <li>1 つの数字を、前提から照査まで、因果の鎖でたどれる。</li>
            <li>計算が置いた前提(想定した世界)が、どこに書いてあるか分かる。</li>
            <li>答えの桁と向きを、自分で確かめられる。</li>
          </ol>
        </div>

        <H2 id="case">案件とあなたの立場</H2>
        <div className="mt-2 text-[15px] leading-[1.9]">
          <p>
            道路の下を横断する、鉄筋コンクリートの箱(ボックスカルバート)。内空 {f1(BOX.bIn)} × {f1(BOX.hIn)} m、頂版 {BOX.tTop * 1000}・側壁 {BOX.tWall * 1000}・底版 {BOX.tBot * 1000} mm、土被り {f1(BOX.cover)} m。調査の柱状図には、地下水位 GL−{f1(BOX.gwl)} m。値は説明のための例。左の模型は、回して拡大できる(スマホでは上)。
          </p>
          <p className="mt-2">
            あなたは発注者の担当者。設計は設計会社が、工事は施工会社が請け負う(どちらも「受注者」)。受注者から届いた物を読み、決め、上司・事業の担当課・道路の管理者(ここでは「依頼主」とよぶ)に説明する。
          </p>
        </div>

        <H2 id="flow">1 つの場面の流れ</H2>
        <ol className="mt-2 grid gap-1.5 text-[15px] leading-relaxed">
          {[
            ["場面", "誰から何が届き、あなたが何を決めるか。"],
            ["何が起きうるか", "その判断で、構造物に何が起きうるか(模型で見る)。"],
            ["見る所", "成果品の 1〜2 か所と、比べる 1 組の数字。数字は押すと、求め方か場所が出る。"],
            ["決める", "選ぶまで、答えは出ない。選んだら、その判断の帰結を模型で見る。ほかの判断の帰結も見られる。"],
            ["言葉にする", "依頼主への一言を、まず自分で書く。例と、受注者への指摘の文と比べる。"],
            ["もっと詳しく", "理屈と基礎の解説(A・B の単元)への入口。"],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-2 rounded-lg border border-studio-600 bg-white px-3 py-1.5">
              <span className="shrink-0 rounded-md bg-slate-800 px-1.5 text-[14px] font-bold text-white">{i + 1}</span>
              <span>
                <b>{t}</b>: {d}
              </span>
            </li>
          ))}
        </ol>

        <H2 id="lens">6 つの見方</H2>
        <p className="mt-2 text-[15px] leading-[1.85]">判断の決め手は、ほとんどがこの 6 つのどれか。同じ見方が、違う場面で何度も出てくる。</p>
        <div className="mt-2 grid gap-2">
          {LENS_ORDER.map((l) => (
            <div key={l} className="rounded-lg border border-teal-600/40 bg-white px-3 py-2">
              <p className="flex flex-wrap items-center gap-2">
                <LensChip l={l} />
                <b className="text-[15px]">{LENS[l].q}</b>
              </p>
              <p className="mt-1 text-[14px] leading-relaxed">{LENS[l].desc}</p>
              <p className="mt-1 text-[13px] text-ink-dim">
                出てくる場面:{" "}
                {SCENES.filter((s) => s.lenses.includes(l)).map((s, i) => (
                  <span key={s.id}>
                    {i > 0 && "・"}
                    <a href={`#${s.id}`} className="font-bold text-comp">
                      {s.name}
                    </a>
                  </span>
                ))}
              </p>
            </div>
          ))}
        </div>

        <H2 id="spine">成果品の背骨</H2>
        <div className="mt-2 text-[15px] leading-[1.85]">
          <p>
            設計計算書は、どの案件でも同じ 6 つの段でできている。ほかの書類(調査資料・解析報告書・施工計画書)は、背骨の横から前提を足したり、確かめたりする。
          </p>
          <Spine />
        </div>

        <H2 id="list">場面の一覧</H2>
        <div className="mt-2 grid gap-4">
          {ACTS.map((a) => (
            <div key={a.n}>
              <p className="text-[16px] font-bold">
                第 {a.n} 幕 {a.name}
              </p>
              <p className="text-[13.5px] text-ink-dim">{a.lead}</p>
              <div className="mt-1.5 grid gap-1.5">
                {SCENES.filter((s) => s.act === a.n).map((s) => (
                  <a key={s.id} href={`#${s.id}`} className="block rounded-lg border border-studio-600 bg-white px-3 py-2 hover:border-slate-500">
                    <p className="flex flex-wrap items-baseline gap-x-2 text-[13px] text-ink-dim">
                      <span className="font-bold">
                        場面 {SCENES.indexOf(s) + 1}・{s.name}
                      </span>
                      <span>約 {s.min} 分</span>
                      <span>見方: {s.lenses.map((l) => LENS[l].name).join("・")}</span>
                      {done(s.id) && <span className="rounded bg-emerald-600 px-1.5 font-bold text-white">決めた</span>}
                    </p>
                    <p className="mt-0.5 text-[16px] leading-snug font-bold text-ink">{s.ask}</p>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-6 text-[13px] leading-relaxed text-ink-dim">
          数字の印: 紫の点線の数字は、押すと求め方が出る。紫の札の数字は、押すと模型と図面にその場所が出る。選んだ判断と書いた一言は、この端末の中だけに残る。案件の骨組の長さ L = {SPAN.toFixed(2)} m などの値は、すべて計算から出している。
        </p>
      </Workspace>
      </SpyProvider>
    </StructureProvider>
  );
}
