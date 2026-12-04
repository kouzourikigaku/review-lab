// 場面 3: 頂版の荷重を認めるか(出どころ・余裕)
import { useState } from "react";
import { DocTable } from "../units/boxKit.tsx";
import { Loc, Sheet, SheetLine } from "../units/caseKit.tsx";
import { f1, f2 } from "../units/caseDerive.ts";
import { ALLOW, BOX, FACE_WALL_TOP, HGT, SPAN, T3 } from "./calc.ts";
import { balance, rowSs, slabMid, topLoad } from "./der.ts";
import { PG } from "./doc.ts";
import { GHOST } from "./focus.ts";
import type { F } from "./focus.ts";
import { Choose, FocusBox, More, P, Pair, ScenePage, Sec, Situation, V, Who, Words, dv } from "./kit.tsx";

const ID = "T3";
const O = `${ID}-look`;
const LIVE_OFF = { live: true } as const;
const LAY = { ...GHOST, surcharge: true, water: true };
const LOAD_RECV: F = { view: "front", layers: LAY, loads: { topLoad: "recvMissing" }, extra: { recv: LIVE_OFF }, hi: ["top"] };
const LOAD_OK: F = { view: "front", layers: LAY, loads: { topLoad: true }, hi: ["top"] };
const MOMENT: F = { view: "front", layers: { ...LAY, concrete: "ghost", water: false }, loads: { moment: "both" }, extra: { recv: LIVE_OFF } };
const TOP_MID = { points: [{ at: [SPAN / 2, HGT] as [number, number] }], hi: ["top" as const] };

/** 左の側壁の上の端の曲げ(骨組の解析) */
const wallTop = (no: boolean) =>
  dv(
    `左の側壁の上の端の曲げ(${no ? "活荷重なし" : "活荷重あり"})`,
    [String.raw`\text{骨組の解析}\quad ${f2(no ? T3.wallTopNo : T3.wallTopOk)}\ \text{kN·m(負 = 外側が引っ張られる)}`],
    `照査の位置は、隅の節点から ${f2(FACE_WALL_TOP)} m 下(頂版の厚さの半分 + ハンチ)。頂版が強く押されて隅が回ると、側壁の上の端も一緒に曲げられる。地下水ありのケース。`,
  );

/** ② 計算書の荷重・車が載った荷重・曲げの比べ */
function Worlds() {
  const [w, setW] = useState<"recv" | "ok" | "m">("recv");
  const f = w === "recv" ? LOAD_RECV : w === "ok" ? LOAD_OK : MOMENT;
  const NAMES = { recv: "計算書の荷重", ok: "車が載った荷重", m: "曲げを比べる" } as const;
  return (
    <FocusBox k={`${ID}-w-${w}`} caption={NAMES[w]} f={f}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="見る物を切り替える">
        {(Object.keys(NAMES) as (keyof typeof NAMES)[]).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={w === k}
            onClick={() => setW(k)}
            className={`min-h-[34px] rounded-lg border px-2.5 text-[14px] font-bold ${w === k ? "border-amber-700 bg-amber-700 text-white" : "border-studio-600 bg-white"}`}
          >
            {NAMES[k]}
          </button>
        ))}
      </div>
      {w === "recv" && (
        <p className="mt-2">
          頂版に載る物は、上の土・頂版の自重・道路を通る車(活荷重)。計算書は車を入れず <V how={topLoad(LIVE_OFF)}>{f2(T3.recvTop)}</V> kN/m²。道路の下の箱に、車が一台も通らない世界。
        </p>
      )}
      {w === "ok" && (
        <p className="mt-2">
          車を入れると <V how={topLoad({})}>{f2(T3.okTop)}</V> kN/m²(1 m² に {BOX.live} kN、約 1 トン)。土被りが {f1(BOX.cover)} m と浅いので、車の分は荷重の約 {Math.round((BOX.live / T3.okTop) * 100)} % を占める。
        </p>
      )}
      {w === "m" && (
        <p className="mt-2">
          赤 = 計算書(車なし)、灰色 = 車あり。頂版の真ん中の曲げは <V how={slabMid(LIVE_OFF, 2, "活荷重なし")}>{f2(T3.midNo)}</V> と{" "}
          <V how={slabMid({}, 2, "活荷重あり")}>{f2(T3.midOk)}</V> kN·m。頂版が押されて隅が回るので、側壁の上の端も{" "}
          <V how={wallTop(true)}>{f2(T3.wallTopNo)}</V> と <V how={wallTop(false)}>{f2(T3.wallTopOk)}</V> で違う。
        </p>
      )}
    </FocusBox>
  );
}

export default function SceneT3() {
  return (
    <ScenePage id={ID} initial={{ key: `${ID}-init`, caption: "頂版の荷重", ...LOAD_RECV }} layers={{ surcharge: true, pipe: false }}>
      <Sec n="1" title="場面" id="scene">
        <Situation from="受注者(設計)の「設計計算書(第 1 回の提出)」" ask={`頂版の荷重 ${f2(T3.recvTop)} kN/m² を認めるか。認めないなら、何をやり直させるか`}>
          <P>
            場面 2 で決めた順に読み始めた。設計条件の表は、場面 1 で決めたとおり(水位 GL−{f1(BOX.gwl)} m と、水が箱より下の 2 ケース)。次に荷重の章を開くと、頂版の荷重が {f2(T3.recvTop)} kN/m² とある。自分で数えた桁は、約 {Math.round(T3.okTop)}。
          </P>
        </Situation>
        <Who>計算書は「荷重 → 骨組の解析 → 照査」の順。荷重が違えば、その後の数字は全部、違う荷重を正しく計算した答えになる。</Who>
      </Sec>

      <Sec n="2" title="何が起きうるか" id="look2">
        <P>押すと、模型と図面が切り替わる。</P>
        <Worlds />
      </Sec>

      <Sec n="3" title="見る所" id="look" fkey={O} focus={{ ...LOAD_RECV, ...TOP_MID }} caption="計算書の頂版の荷重と、設計条件">
        <div className="grid gap-2 rounded-lg bg-slate-100 p-2">
          <Sheet doc="設計計算書(第 1 回の提出)" chap="2.2" title="頂版に作用する荷重(ケース 1: 地下水あり)" page={String(PG.topLoad)}>
            <DocTable
              head={["荷重", "計算", "kN/m²"]}
              rows={[
                ["土(水位より上)", `${BOX.gSoil} × ${f2(T3.h1)}`, f2(T3.soilUp)],
                ["土(水位より下)", `${BOX.gSat} × ${f2(T3.h2)}`, f2(T3.soilDown)],
                ["頂版の自重", `${BOX.gConc} × ${BOX.tTop}`, f2(T3.self)],
                [
                  "合計",
                  "",
                  <b key="t">
                    <Loc O={O} id="top" v={f2(T3.recvTop)} loc={{ ...LOAD_RECV, ...TOP_MID }} />
                  </b>,
                ],
              ]}
            />
          </Sheet>
          <Sheet doc="設計計算書(第 1 回の提出)" chap="1.3" title="設計条件(抜粋)" page={String(PG.cond)}>
            <SheetLine mark>
              活荷重: 地表に {BOX.live} kN/m²(T 荷重を地表の等分布に置き換えた値)
            </SheetLine>
            <SheetLine>土被り {f1(BOX.cover)} m、地下水位 GL−{f1(BOX.gwl)} m</SheetLine>
          </Sheet>
        </div>
        <Pair
          a={{ label: "計算書の頂版の荷重", v: <V how={topLoad(LIVE_OFF)}>{f2(T3.recvTop)}</V>, src: `p.${PG.topLoad}(kN/m²)` }}
          b={{ label: "自分で数えた頂版の荷重", v: <V how={topLoad({})}>{f2(T3.okTop)}</V>, src: "土 + 車 + 自重(kN/m²)" }}
          note={
            <>
              差は {f2(T3.okTop - T3.recvTop)}。設計条件の表には活荷重 {BOX.live} が書いてあるのに、頂版の荷重の表に無い。
            </>
          }
        />
      </Sec>

      <Sec n="4" title="決める" id="decide">
        <Choose
          id={ID}
          base={LOAD_RECV}
          choices={[
            {
              key: "accept",
              label: "2 割ほどの違いは、土の重さの見方の幅に収まる。このまま認める。",
              verdict: "bad",
              tempt: "土の重さ 18 か 19 かでも数 % は変わる。2 割なら幅のうちに見える。",
              result: (
                <>
                  違いは見方の幅でなく、車という物が丸ごと抜けたこと。頂版の真ん中の曲げを <V how={slabMid(LIVE_OFF, 2, "活荷重なし")}>{f2(T3.midNo)}</V>(正しくは <V how={slabMid({}, 2, "活荷重あり")}>{f2(T3.midOk)}</V>)と小さく見たまま、承認した計算書として残る。今回は鉄筋が足りていても、後で荷重を足す変更(場面 13)の時、その計算書の余裕から読み違える。
                </>
              ),
              focus: MOMENT,
            },
            {
              key: "thicker",
              label: "荷重を直させ、念のため頂版の鉄筋も 1 段太くさせる。",
              verdict: "ok",
              tempt: "荷重が足りなかったのだから、鉄筋も足りないはず、と考えたくなる。",
              result: (
                <>
                  安全な側だが、鉄筋を決めるのは照査。直した計算でも、頂版の真ん中の鉄筋の応力は <V how={rowSs(T3.row1Ok, "活荷重あり")}>{f1(T3.row1Ok.ss)}</V> N/mm² で、許容 {ALLOW.ssa} に対して余裕がある。太くするのは、要らない費用と、鉄筋の詰まり(コンクリートが回りにくい)。
                </>
              ),
              focus: LOAD_OK,
            },
            {
              key: "slabOnly",
              label: "車は頂版にしか載らないので、頂版の照査だけ手で直させる。",
              verdict: "ok",
              tempt: "直す所を狭くすれば、早く済む。",
              result: (
                <>
                  箱は 4 枚の版が隅でつながった 1 つの骨組。頂版が強く押されると隅が回り、側壁の上の端の曲げも <V how={wallTop(true)}>{f2(T3.wallTopNo)}</V> から{" "}
                  <V how={wallTop(false)}>{f2(T3.wallTopOk)}</V> に変わる。底版の下から押し返す力にも車の分が入る。頂版だけ直すと、計算書の中に、互いに合わない数字が残る。
                </>
              ),
              focus: MOMENT,
            },
            {
              key: "redo",
              label: "荷重を直させ、骨組の解析と照査をやり直させる。鉄筋は、やり直した照査で決める。",
              verdict: "best",
              result: (
                <>
                  頂版の真ん中の曲げは <V how={slabMid({}, 2, "活荷重あり")}>{f2(T3.midOk)}</V> kN·m になり、鉄筋の応力は <V how={rowSs(T3.row1Ok, "活荷重あり")}>{f1(T3.row1Ok.ss)}</V> N/mm²。許容 {ALLOW.ssa}{" "}
                  に収まるので、鉄筋はそのまま。照査の表の頂版の中央(水が箱より下のケースで決まる)も <V how={rowSs(T3.rowNo, "受け取った計算書")}>{f1(T3.rowNo.ss)}</V> →{" "}
                  <V how={rowSs(T3.rowOk, "直した計算")}>{f1(T3.rowOk.ss)}</V> で収まる。
                </>
              ),
              focus: LOAD_OK,
            },
          ]}
          answer={{
            conclusion: "荷重を直させ、骨組の解析と照査をやり直させる。鉄筋は、やり直した結果で決める(この案件では、今の鉄筋のままで足りる)。",
            reason: (
              <>
                抜けたのは「道路の下の箱に車が載る」という、出どころが丸ごと 1 つ。見方の幅の違いではない。直せば頂版の真ん中の曲げは約 {Math.round((T3.midOk / T3.midNo - 1) * 100)} % 増えるが、鉄筋の余裕の中に収まる。誤りを直すことと、鉄筋を変えることは、別の判断。
              </>
            ),
            where: (
              <>
                設計条件の表(p.{PG.cond})の活荷重 {BOX.live} kN/m² と、荷重の表(p.{PG.topLoad})の内訳。内訳に、車の行が無い。
              </>
            ),
          }}
        />
      </Sec>

      <Sec n="5" title="言葉にする" id="words">
        <Words
          id={ID}
          say={
            <>
              箱の上を通る車の重さが、計算から抜けていました。入れ直すと、箱の天井を曲げる力が {Math.round((T3.midOk / T3.midNo - 1) * 10)} 割ほど増えますが、今の鉄筋で十分に持ちます。計算は直させますが、造る物は変わりません。
            </>
          }
          ask={
            <>
              頂版に作用する荷重(p.{PG.topLoad})に、設計条件の活荷重 {BOX.live} kN/m² が計上されていない。全ケースで活荷重を計上し、骨組の解析と応力度の照査をやり直すこと。
            </>
          }
        />
      </Sec>

      <More units={[["A1-2", "荷重・荷重組合せと設計法"], ["B2-1", "設計条件・荷重・材料定数の照査"], ["B2-2", "手計算・概算による確認"]]}>
        <p>
          <b>つり合いで見つける。</b>箱が止まっているなら、下向きの力の合計と、地盤が押し返す力の合計は等しい。この計算書では、下向き{" "}
          <V how={balance(LIVE_OFF)}>{f1(T3.downRecv)}</V> kN に対し、上向き {f1(T3.upRecv)} kN。差 {f1(T3.upRecv - T3.downRecv)} kN は、車 {BOX.live} kN/m² × 骨組の長さ {f2(SPAN)} m
          と同じ。地盤の反力は別の表で正しい合計から出していたので、2 つの表が合わない。荷重の合計を見る時は、上と下の合計がそろっているかも見る。
        </p>
        <p className="mt-2">
          <b>手で確かめる桁。</b>両端が締められた版でも、隅と中央の曲げの和は wL²/8 になる。頂版なら <V how={slabMid({}, 2, "活荷重あり")}>{f2(T3.wl8)}</V> kN·m。荷重が 2 割違えば、この和も 2 割違う。
        </p>
        <p className="mt-2">
          <b>活荷重を地表に置き換える。</b>車の荷重(T 荷重)は、本当は車輪の位置に集中する。土被りが厚いと土の中で広がるので、地表の一様な荷重に置き換えて扱うことがある。値と置き換え方は、適用する基準の版で決まる(値は説明のための例)。
        </p>
      </More>
    </ScenePage>
  );
}
