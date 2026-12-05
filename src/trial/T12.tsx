// 場面 12: 頂版を打ったら排水を止める計画を認めるか(施工中・余裕)
import { useState } from "react";
import { BOX, SEC, SPAN } from "../units/boxcase.ts";
import { uplift } from "../units/boxmore.ts";
import { Loc, Sheet, SheetLine } from "../units/caseKit.tsx";
import { f2 } from "../units/caseDerive.ts";
import { Val } from "../ui/derive.tsx";
import { T10, T12 } from "./calc.ts";
import { upliftD } from "./der.ts";
import type { F } from "./focus.ts";
import { pageNo } from "./book/registry.ts";
import { Choose, FocusBox, More, P, Pair, ScenePage, Sec, Situation, V, Who, Words } from "./kit.tsx";

const ID = "T12";
const O = `${ID}-look`;
const LAY = { soil: "ghost", concrete: "solid", rebar: false, water: true, surcharge: false, pipe: false } as const;
const shore = { gap: T10.gapNeed, tone: "teal" as const, quiet: true };
/** 段階: 頂版の上の埋め戻しの厚さ(m)。true = 埋め戻しの完了 */
type Stage = { k: string; label: string; h: number | true; f: F };
const stageF = (h: number | true, ok: boolean): F =>
  h === true
    ? { view: "front", layers: LAY, hi: ["bottom"], hiTone: "amber" }
    : {
        view: "front",
        layers: LAY,
        hi: ["bottom"],
        hiTone: ok ? "amber" : "red",
        extra: { open: "flooded", shoring: shore },
        points: [{ at: [SPAN / 2, SEC.yT + 0.2], text: h > 0 ? `頂版の上の埋め戻し ${f2(h)} m(図は省略)` : "頂版の上に土が無い" }],
      };
const STAGES: Stage[] = [
  { k: "top", label: "頂版を打った後", h: 0, f: stageF(0, false) },
  { k: "hb", label: `${f2(T12.hb)} m 埋めた`, h: T12.hb, f: stageF(T12.hb, true) },
  { k: "done", label: "埋め戻しの完了", h: true, f: stageF(true, true) },
];
const hLabel = (h: number | true) => (h === true ? `完成(上の土 ${f2(T12.cover)} m)` : `上の土 ${f2(h)} m`);

/** 上向き(浮力)と下向き(重さ)の比べ */
function UpFig({ h }: { h: number | true }) {
  const u = uplift(h, false);
  const k = 300 / 260;
  const x0 = 96;
  const need = u.U * T12.need;
  const ok = u.Fs >= T12.need;
  return (
    <svg viewBox="0 0 420 180" className="mt-2 w-full rounded-lg border border-studio-600 bg-white" role="img" aria-label="浮力と重さの比べ">
      <text x={8} y={16} fontSize={12.5} fontWeight={700} fill="#475569">
        奥行き 1 m あたりの力(kN)
      </text>
      <text x={x0 - 6} y={52} textAnchor="end" fontSize={12} fontWeight={700} fill="#1d4ed8">
        浮力(上向き)
      </text>
      <rect x={x0} y={38} width={u.U * k} height={20} fill="#3b82f6" fillOpacity={0.6} />
      <Val how={upliftD(h, false, undefined, hLabel(h))} x={x0 + u.U * k - 4} y={53} textAnchor="end" fontSize={12} fontWeight={700} fill="#1e3a8a">
        {f2(u.U)}
      </Val>
      <text x={x0 - 6} y={96} textAnchor="end" fontSize={12} fontWeight={700} fill="#334155">
        重さ(下向き)
      </text>
      <rect x={x0} y={82} width={u.Wc * k} height={20} fill="#94a3b8" />
      <text x={x0 + 4} y={96} fontSize={11.5} fill="#1e293b">
        箱
      </text>
      {u.Ws > 0 && <rect x={x0 + u.Wc * k} y={82} width={u.Ws * k} height={20} fill="#a16207" fillOpacity={0.55} />}
      {u.Ws > 0 && (
        <text x={x0 + u.Wc * k + 4} y={96} fontSize={11.5} fill="#1e293b">
          土
        </text>
      )}
      <Val how={upliftD(h, false, undefined, hLabel(h))} x={x0 + u.W * k + 4} y={97} fontSize={12} fontWeight={700} fill="#334155">
        {f2(u.W)}
      </Val>
      <line x1={x0 + need * k} x2={x0 + need * k} y1={30} y2={112} stroke="#e11d48" strokeDasharray="5 4" strokeWidth={1.6} />
      <text x={x0 + need * k} y={126} textAnchor="middle" fontSize={11.5} fill="#e11d48">
        {`浮力 × ${T12.need}`}
      </text>
      <text x={8} y={160} fontSize={14} fontWeight={700} fill={ok ? "#0f766e" : "#e11d48"}>
        安全率
      </text>
      <Val how={upliftD(h, false, undefined, hLabel(h))} x={62} y={160} fontSize={16} fontWeight={700} fill={ok ? "#0f766e" : "#e11d48"}>
        {f2(u.Fs)}
      </Val>
      <text x={110} y={160} fontSize={12.5} fill="#475569">
        {`(要る ${T12.need}。1 を下回ると浮く)`}
      </text>
    </svg>
  );
}

function Stages() {
  const [i, setI] = useState(0);
  const s = STAGES[i];
  const u = uplift(s.h, false);
  return (
    <FocusBox k={`${ID}-st-${s.k}`} caption={`排水を止めた時(${s.label})`} f={s.f}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="段階を選ぶ">
        {STAGES.map((x, k) => (
          <button
            key={x.k}
            type="button"
            aria-pressed={i === k}
            onClick={() => setI(k)}
            className={`min-h-[34px] rounded-lg border px-3 text-[14px] font-bold ${i === k ? "border-slate-800 bg-slate-800 text-white" : "border-studio-600 bg-white"}`}
          >
            {x.label}
          </button>
        ))}
      </div>
      <UpFig h={s.h} />
      <p className="mt-2">
        {s.k === "top" ? (
          <>
            排水を止めると、地下水が戻って底版を押し上げる。頂版の上にまだ土が無く、箱の重さだけでは浮力に負ける(安全率 <V how={upliftD(0, false, undefined, hLabel(0))}>{f2(u.Fs)}</V>)。箱が浮く。
          </>
        ) : s.k === "hb" ? (
          <>頂版の上の土が重しになる。{f2(T12.hb)} m 埋めると、安全率が要る {T12.need} に届く。</>
        ) : (
          <>
            完成した箱は、上の土 {f2(T12.cover)} m が重しになり、安全率 <V how={upliftD(true, false, undefined, hLabel(true))}>{f2(u.Fs)}</V>。設計の計算書が確かめているのは、この状態。
          </>
        )}
      </p>
    </FocusBox>
  );
}

export default function SceneT12() {
  return (
    <ScenePage id={ID} initial={{ key: `${ID}-init`, caption: "頂版を打った後に排水を止めた時", ...STAGES[0].f }} layers={{ surcharge: false, pipe: false }}>
      <Sec n="1" title="場面" id="scene">
        <Situation from="受注者(施工)の「施工計画書(排水)」" ask="頂版を打ったら排水を止める計画を認めるか">
          <P>
            掘削の中の地下水は、ポンプでくみ上げて下げている。計画書は「頂版のコンクリートを打ったら、排水を止める(ポンプの費用を減らす)。浮き上がりは、設計の計算書で安全率 {f2(T12.done.Fs)} を確かめてある」。
          </P>
        </Situation>
        <Who>設計の計算書の浮き上がりは、完成した箱(上に土がある)の値。造っている途中の箱は、上に土が無く、軽い。</Who>
      </Sec>

      <Sec n="2" title="何が起きうるか" id="look2">
        <P>排水を止める段階を変える。模型は、止めた後に地下水が戻った様子。</P>
        <Stages />
      </Sec>

      <Sec n="3" title="見る所" id="look" fkey={O} focus={STAGES[0].f} caption="施工計画書の排水の計画と、計算書の浮き上がり">
        <div className="grid gap-2 rounded-lg bg-slate-100 p-2">
          <Sheet doc="施工計画書(排水)" chap="6.2" title="排水の期間" page="6-3">
            <SheetLine mark bad>
              排水の停止: <Loc O={O} id="stop" v="頂版のコンクリートを打った後" loc={STAGES[0].f} />
            </SheetLine>
            <SheetLine bad>浮き上がり: 設計計算書による(安全率 {f2(T12.done.Fs)})</SheetLine>
          </Sheet>
          <Sheet doc="設計計算書(第 2 回の提出)" chap="7.1" title="浮き上がりの照査" page={pageNo({ doc: "calc2", page: "7.1" })}>
            <SheetLine>
              完成時: 箱の重さ + 上の土 {f2(T12.cover)} m、安全率 <V how={upliftD(true, false, undefined, hLabel(true))}>{f2(T12.done.Fs)}</V> ≧ {T12.need} → OK
            </SheetLine>
            <SheetLine bad>
              施工時(上の土なし): <Loc O={O} id="none" v="照査なし" loc={STAGES[0].f} />
            </SheetLine>
          </Sheet>
        </div>
        <Pair
          a={{ label: "計画書が引いた安全率(完成時)", v: <V how={upliftD(true, false, undefined, hLabel(true))}>{f2(T12.done.Fs)}</V>, src: `上の土 ${f2(T12.cover)} m` }}
          b={{ label: "排水を止める時の安全率", v: <V how={upliftD(0, false, undefined, hLabel(0))}>{f2(T12.open.Fs)}</V>, src: "上の土なし。1 を下回る" }}
          note="同じ箱でも、上に土があるか無いかで、別の構造物になる。計画書は、完成した箱の数字で、造っている途中の箱を判断している。"
        />
      </Sec>

      <Sec n="4" title="決める" id="decide">
        <Choose
          id={ID}
          base={STAGES[0].f}
          choices={[
            {
              key: "plan",
              label: "設計の計算書で浮き上がりは確かめてあるので、計画どおり認める。",
              verdict: "bad",
              tempt: "安全率は要る値を十分に上回っている。ポンプの費用も減る。",
              result: (
                <>
                  頂版を打った後の箱は、上の土が無く、安全率 <V how={upliftD(0, false, undefined, hLabel(0))}>{f2(T12.open.Fs)}</V>。地下水が戻ると、箱が浮き上がる。浮いた箱は傾いて沈み、継ぎ目が開く。直すには、箱を造り直すほどの手間がかかる。
                </>
              ),
              focus: STAGES[0].f,
            },
            {
              key: "one",
              label: `安全率が 1 を超えれば浮かない。頂版の上を ${f2(T12.hTry)} m 埋めたら止めさせる。`,
              verdict: "bad",
              tempt: "浮力より重ければ、箱は浮かない。最小の埋め戻しで、早くポンプを止められる。",
              result: (
                <>
                  安全率は <V how={upliftD(T12.hTry, false, undefined, hLabel(T12.hTry))}>{f2(T12.atTry.Fs)}</V> で、ほとんど余裕が無い。水位は季節や雨で上がり、土の重さにもばらつきがある。1 は「浮く・浮かない」の境で、安全の目安ではない。
                </>
              ),
              focus: stageF(T12.hTry, false),
            },
            {
              key: "all",
              label: "埋め戻しが全部終わるまで、排水を続けさせる。",
              verdict: "ok",
              tempt: "完成した状態なら、計算書の安全率がそのまま使える。",
              result: (
                <>
                  浮かない。ただ、要る以上にポンプを回し続ける。止めてよい条件が計画書に書かれないので、現場の判断の決め手が残らない(水位が想定と違った時に、どこまで埋めれば止めてよいかが分からない)。
                </>
              ),
              focus: STAGES[2].f,
            },
            {
              key: "hb",
              label: `施工中の浮き上がりを照査させ、止める条件を「頂版の上を ${f2(T12.hb)} m 以上埋め戻した後」と計画書に書かせる。`,
              verdict: "best",
              result: (
                <>
                  {f2(T12.hb)} m 埋めると、安全率 <V how={upliftD(T12.hb, false, undefined, hLabel(T12.hb))}>{f2(T12.atHb.Fs)}</V> で要る {T12.need} に届く。止める条件が「日付」でなく「状態」で書かれるので、現場で確かめられる。前提の水位(GL−{BOX.gwl.toFixed(1)} m)が変われば、この厚さも変わる(場面 13)。
                </>
              ),
              focus: STAGES[1].f,
            },
          ]}
          answer={{
            conclusion: `施工中の浮き上がりを照査させ、排水を止める条件を「頂版の上を ${f2(T12.hb)} m 以上埋め戻した後」と書かせる。`,
            reason: (
              <>
                設計の計算書の浮き上がりは、上に土がある完成した箱の値。頂版を打った直後の箱は、上に土が無く、浮力に負ける。造っている途中は別の構造物として確かめる。止めてよい条件は、余裕(安全率 {T12.need})を持たせて、現場で確かめられる「状態」で決める。
              </>
            ),
            where: <>施工計画書 6.2 の排水の停止の時期と、設計計算書 7 の浮き上がりの照査(完成時だけで、施工時が無い)。</>,
          }}
        />
      </Sec>

      <Sec n="5" title="言葉にする" id="words">
        <Words
          id={ID}
          say={
            <>
              工事の計画では、箱の天井を造った直後に地下水のくみ上げを止める予定でしたが、その時点では上に土が無く、箱が水に浮いてしまいます。天井の上に {Math.round(T12.hb * 100)} cm 以上土を戻してから止めるよう、計画を直させます。
            </>
          }
          ask={
            <>
              施工計画書 6.2 の排水停止の時期(頂版打設後)について、施工時の浮上りに対する安全性が確認されていない。頂版上の埋戻し厚さに応じた浮上りの照査を行い、所要の安全率を確保できる埋戻し厚さ({f2(T12.hb)} m 以上)を排水停止の条件として計画書に記載すること。
            </>
          }
        />
      </Sec>

      <More units={[["B1-4", "施工性・維持管理性の確認"], ["A1-7", "水理学"], ["B2-4", "照査式・判定基準・照査漏れの確認"]]}>
        <p>
          <b>重さに数える物。</b>浮き上がりの重さには、いつも有る物だけを数える。車の重さ、内空にたまった水は数えない。造っている途中は、まだ無い物(上の土)も数えない。
        </p>
        <p className="mt-2">
          <b>水位で変わる。</b>この厚さは、地下水位 GL−{BOX.gwl.toFixed(1)} m の前提で出した。水位が高ければ浮力が増え、要る厚さも増える。止める条件は、水位を測ることと組にする。
        </p>
      </More>
    </ScenePage>
  );
}
