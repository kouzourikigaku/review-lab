// 場面 10: 土留めと側壁の隙間を認めるか(施工中)
import { useState } from "react";
import { SEC } from "../units/boxcase.ts";
import { Loc, Sheet, SheetLine } from "../units/caseKit.tsx";
import { f1, f2 } from "../units/caseDerive.ts";
import { Val } from "../ui/derive.tsx";
import { TEMP } from "../units/boxmore.ts";
import { T10 } from "./calc.ts";
import { excD, strutD } from "./der.ts";
import type { F } from "./focus.ts";
import { Choose, FocusBox, More, P, Pair, ScenePage, Sec, Situation, V, Who, Words } from "./kit.tsx";

const ID = "T10";
const O = `${ID}-look`;
const LAY = { soil: "ghost", concrete: "solid", rebar: false, water: false, surcharge: false, pipe: false } as const;
const HALF = (SEC.yB + SEC.yT) / 2;
const shore = (gap: number, ok: boolean, strut?: boolean): F => ({
  view: "front",
  layers: LAY,
  hi: ["left", "right"],
  hiTone: ok ? "amber" : "red",
  extra: { open: true, shoring: { gap, tone: ok ? "teal" : "red", ...(strut != null ? { strutTone: strut ? "teal" : "red" } : {}) } },
  points: [{ at: [SEC.xR + gap / 2, HALF] }],
});
const GAPS = [T10.gapRecv, 0.6, T10.gapNeed];
const NEED_SUM = T10.need.reduce((a, n) => a + n.w, 0);

/** 側壁の外の隙間に、要る物が入るか(断面の一部、例の値) */
function GapFig({ gap }: { gap: number }) {
  const x0 = 150; // 側壁の外面
  const k = 230; // 1 m
  const y0 = 50;
  const h = 150;
  const xs = x0 + gap * k; // 土留めの壁の内面
  let acc = 0;
  const cols = ["#f59e0b", "#3b82f6", "#10b981"];
  return (
    <svg viewBox="0 0 420 260" className="mt-2 w-full rounded-lg border border-studio-600 bg-white" role="img" aria-label={`側壁の外の隙間 ${f1(gap)} m と、要る幅`}>
      <text x={8} y={16} fontSize={12.5} fontWeight={700} fill="#475569">
        側壁の外の隙間(横から見た断面、例の値)
      </text>
      {/* 側壁 */}
      <rect x={x0 - 16} y={y0} width={16} height={h} fill="#cbd5e1" stroke="#64748b" />
      <text x={x0 - 8} y={y0 + h + 16} textAnchor="middle" fontSize={11.5} fill="#475569">
        側壁
      </text>
      {/* 要る幅 */}
      {T10.need.map((n, i) => {
        const a = acc;
        acc += n.w;
        const xa = x0 + a * k;
        const over = acc > gap + 1e-9;
        return (
          <g key={n.name}>
            <rect x={xa} y={y0 + 18 + i * 40} width={n.w * k} height={30} fill={cols[i]} fillOpacity={over ? 0.25 : 0.55} stroke={over ? "#e11d48" : cols[i]} strokeDasharray={over ? "4 3" : undefined} />
            <text x={x0 - 22} y={y0 + 38 + i * 40} textAnchor="end" fontSize={11.5} fontWeight={700} fill={over ? "#e11d48" : "#1e293b"}>
              {`${n.name} ${f1(n.w)}`}
            </text>
          </g>
        );
      })}
      {/* 土留めの壁 */}
      <rect x={xs} y={y0 - 14} width={14} height={h + 14} fill={gap >= NEED_SUM ? "#0f766e" : "#e11d48"} fillOpacity={0.8} />
      <text x={xs - 4} y={y0 - 18} textAnchor={gap > 0.6 ? "end" : "start"} fontSize={11.5} fill="#475569">
        土留めの壁
      </text>
      <path d={`M${x0},${y0 + h + 30}H${xs}`} stroke="#334155" strokeWidth={1.4} markerStart="url(#t10a)" markerEnd="url(#t10a)" />
      <defs>
        <marker id="t10a" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0L10,5L0,10z" fill="#334155" />
        </marker>
      </defs>
      <text x={(x0 + xs) / 2} y={y0 + h + 46} textAnchor="middle" fontSize={13} fontWeight={700} fill="#334155">
        {`隙間 ${f1(gap)} m`}
      </text>
      <Val how={excD(gap)} x={8} y={y0 + h + 46} textAnchor="start" fontSize={12} fontWeight={700} fill="#475569">
        {`掘削の幅 ${f2(T10.width(gap))} m`}
      </Val>
    </svg>
  );
}

function Gaps() {
  const [i, setI] = useState(0);
  const gap = GAPS[i];
  const ok = gap >= NEED_SUM - 1e-9;
  const r = T10.ratio(gap);
  return (
    <FocusBox k={`${ID}-g-${gap}`} caption={`土留めと側壁の隙間 ${f1(gap)} m`} f={shore(gap, ok)}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="隙間を選ぶ">
        {GAPS.map((g, k) => (
          <button
            key={g}
            type="button"
            aria-pressed={i === k}
            onClick={() => setI(k)}
            className={`min-h-[34px] rounded-lg border px-3 text-[14px] font-bold ${i === k ? "border-slate-800 bg-slate-800 text-white" : "border-studio-600 bg-white"}`}
          >
            {f1(g)} m
          </button>
        ))}
      </div>
      <GapFig gap={gap} />
      <p className="mt-2">
        {ok ? (
          <>型枠を組んで外し、外面に防水をして、埋め戻しを締め固める幅がある。掘削は広がり、切梁は長くなる(切梁の照査の割合 <V how={strutD(T10.width(gap))}>{f2(r)}</V>)。</>
        ) : (
          <>
            {gap <= 0.3 + 1e-9
              ? "型枠のパネルを置くと、人が入る幅が無い。型枠を外せず、外面の防水もできない。"
              : "人は入れるが、防水のシートを貼って保護する幅が足りない。"}
            掘削は狭く、切梁は短い(照査の割合 <V how={strutD(T10.width(gap))}>{f2(r)}</V>)。
          </>
        )}
      </p>
    </FocusBox>
  );
}

export default function SceneT10() {
  return (
    <ScenePage id={ID} initial={{ key: `${ID}-init`, caption: `施工計画書の土留め(隙間 ${f1(T10.gapRecv)} m)`, ...shore(T10.gapRecv, false) }} layers={{ surcharge: false, pipe: false }}>
      <Sec n="1" title="場面" id="scene">
        <Situation from="受注者(施工)の「施工計画書(仮設・土留め)」" ask={`土留めと側壁の隙間 ${f1(T10.gapRecv)} m を認めるか`}>
          <P>
            施工の受注者から施工計画書が届いた。鋼矢板の土留めの内面と、箱の側壁の外面の隙間は {f1(T10.gapRecv)} m。添え書きに「掘削の幅を最小にして、土留め・切梁・残土を減らした。設計の照査はすべて OK」。
          </P>
        </Situation>
        <Who>設計の計算書は、完成した箱を確かめる。箱を造る間に、人と材料がどこに立つかは、施工計画書にしか書かれない。</Who>
      </Sec>

      <Sec n="2" title="何が起きうるか" id="look2">
        <P>隙間を変える。側壁の外で、型枠・人・防水がどれだけの幅を取るか(例の値)。</P>
        <Gaps />
      </Sec>

      <Sec n="3" title="見る所" id="look" fkey={O} focus={shore(T10.gapRecv, false)} caption="施工計画書の仮設図と手順">
        <div className="grid gap-2 rounded-lg bg-slate-100 p-2">
          <Sheet doc="施工計画書(仮設・土留め)" chap="3.1" title="土留めの配置" page="3-2">
            <SheetLine mark bad>
              土留めの壁の内面と側壁の外面の離れ: <Loc O={O} id="gap" v={`${f2(T10.gapRecv)} m(両側)`} loc={shore(T10.gapRecv, false)} />
            </SheetLine>
            <SheetLine>
              掘削の幅 <V how={excD(T10.gapRecv)}>{f2(T10.wRecv)}</V> m、切梁 {TEMP.sec.name} を 2 段
            </SheetLine>
          </Sheet>
          <Sheet doc="施工計画書(仮設・土留め)" chap="4" title="施工の手順" page="4-1">
            <SheetLine>① 土留めの打ち込み → ② 掘削・切梁 → ③ 底版 → ④ 側壁・頂版(内・外の型枠)</SheetLine>
            <SheetLine mark bad>
              ⑤ <Loc O={O} id="form" v="外側の型枠を外し、外面の防水" loc={{ ...shore(T10.gapRecv, false), hi: ["right"] }} /> → ⑥ 埋め戻し・切梁の撤去
            </SheetLine>
          </Sheet>
        </div>
        <Pair
          a={{ label: "施工計画書の隙間", v: <>{f2(T10.gapRecv)}</>, src: "m(両側)" }}
          b={{ label: "手順 ⑤ に要る幅(例)", v: <>{f2(NEED_SUM)}</>, src: `m(${T10.need.map((n) => `${n.name} ${f1(n.w)}`).join("・")})` }}
          note="手順は ⑤ で側壁の外に人が入ることを前提にしている。前提の幅が、配置図に無い。"
        />
      </Sec>

      <Sec n="4" title="決める" id="decide">
        <Choose
          id={ID}
          base={shore(T10.gapRecv, false)}
          choices={[
            {
              key: "accept",
              label: "設計の照査は OK で、掘削も小さく済む。そのまま認める。",
              verdict: "bad",
              tempt: "掘削・残土・土留めが減り、費用も工期も小さい。設計の照査には関係しない。",
              result: (
                <>
                  手順 ⑤ で、外側の型枠を外せず、外面の防水もできない。地下水の中の側壁が、防水の無いまま埋まる。埋め戻しも狭くて締め固められず、上の道路が沈む。設計の照査が OK でも、その箱が設計どおりに造れない。
                </>
              ),
              focus: shore(T10.gapRecv, false),
            },
            {
              key: "pile",
              label: "隙間はそのまま。外側は土留めの鋼矢板を型枠の代わりにさせる。",
              verdict: "bad",
              tempt: "外の型枠が要らなければ、隙間は要らない。",
              result: (
                <>
                  鋼矢板にコンクリートを直接打つので、外面の防水ができない。矢板はコンクリートに付いて抜けず、残すことになる(材料の費用が戻ってくる)。隙間で減らした費用が、別の所で出ていく。
                </>
              ),
              focus: shore(0.05, false),
            },
            {
              key: "widen",
              label: `隙間を ${f1(T10.gapNeed)} m に広げさせる。`,
              verdict: "ok",
              tempt: "作業の幅があれば、手順どおりに造れる。",
              result: (
                <>
                  造れるようになる。ただ、掘削の幅は <V how={excD(T10.gapRecv)}>{f2(T10.wRecv)}</V> → <V how={excD(T10.gapNeed)}>{f2(T10.wNeed)}</V> m に広がり、切梁も同じだけ長くなる。施工計画書の切梁の計算は、狭い幅のまま。
                </>
              ),
              focus: shore(T10.gapNeed, true),
            },
            {
              key: "widenCheck",
              label: `隙間を ${f1(T10.gapNeed)} m に広げさせ、広げた幅で土留め・切梁の計算をやり直させる。`,
              verdict: "best",
              result: (
                <>
                  切梁の長さが <V how={excD(T10.gapNeed)}>{f2(T10.wNeed)}</V> m になると、照査の割合は <V how={strutD(T10.wRecv)}>{f2(T10.ratio(T10.gapRecv))}</V> → <V how={strutD(T10.wNeed)}>{f2(T10.ratio(T10.gapNeed))}</V> で、1 を超える。隙間を直すと、仮設の別の所が足りなくなる。それを見つけるのが、この「やり直し」(場面 11)。
                </>
              ),
              focus: shore(T10.gapNeed, true, T10.ratio(T10.gapNeed) <= 1),
            },
          ]}
          answer={{
            conclusion: `隙間を ${f1(T10.gapNeed)} m に広げさせ、広げた幅で土留め・切梁の計算をやり直させる。`,
            reason: (
              <>
                完成した箱の計算は、造る途中の作業の空間を確かめない。手順 ⑤ は人が側壁の外に入る前提なのに、配置図にその幅が無い。仮設は 1 つを直すと他が動く。隙間を広げれば掘削が広がり、切梁が長くなる。
              </>
            ),
            where: <>施工計画書 3.1 の離れ(配置図)と、4 の手順 ⑤(外側の型枠・防水)。2 つが食い違っている。</>,
          }}
        />
      </Sec>

      <Sec n="5" title="言葉にする" id="words">
        <Words
          id={ID}
          say={
            <>
              工事の計画では、箱の壁と周りの土留めの間が 30 cm しかなく、外側の型枠を外したり、防水をしたりする人が入れません。1 m に広げさせます。広げると土留めを突っ張る梁が長くなるので、その強さも計算し直させます。
            </>
          }
          ask={
            <>
              施工計画書 3.1 の土留め壁内面と側壁外面の離れ({f2(T10.gapRecv)} m)では、4 の手順 ⑤(外型枠の解体・外面防水)および埋戻しの締固めの作業空間が確保できない。作業に必要な離れを確保し、その掘削幅で土留め・切梁の計算を行うこと。
            </>
          }
        />
      </Sec>

      <More units={[["B1-4", "施工性・維持管理性の確認"], ["B3-6", "座屈解析・初期不整の照査"]]}>
        <p>
          <b>手順と配置図を重ねる。</b>施工計画書は、手順(文)と仮設図(図)が別の章にある。手順の 1 行ずつ、「その時、人と材料はどこに立つか」を仮設図に置いてみる。
        </p>
        <p className="mt-2">
          <b>要る幅の値。</b>この場面の内訳({T10.need.map((n) => `${n.name} ${f1(n.w)} m`).join("、")})は説明のための例。実際は、型枠の工法・防水の工法・締固めの機械で決まる。施工計画書に、その根拠を書かせる。
        </p>
      </More>
    </ScenePage>
  );
}
