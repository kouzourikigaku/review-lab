// 項目 ① 前提は現場と合うか、1: 地下水を、設計条件にどう入れさせるか
import { useState } from "react";
import { BOX, SEC, SPAN } from "../units/boxcase.ts";
import { f1, f2 } from "../units/caseDerive.ts";
import type { Focus } from "../units/structTypes.ts";
import { ForceFig, LoadFig } from "./book/frameFig.tsx";
import { LOOK } from "./book/registry.ts";
import { DocRef, Look } from "./book/Viewer.tsx";
import { FACE_SLAB, T1 } from "./calc.ts";
import { buoy, sideP, slabEnd, slabMid } from "./der.ts";
import { Choose, FocusBox, More, P, Pair, ScenePage, Sec, Situation, V, Words } from "./kit.tsx";

type F = Omit<Focus, "key" | "caption">;
const ID = "T1";
const zBot = T1.wet.zBot;
const LAY = { soil: "ghost", concrete: "solid", water: true, surcharge: true, rebar: false, pipe: false } as const;
const WET: F = { view: "oblique", layers: LAY, loads: { earth: "on", uplift: true } };
const DRY: F = { view: "oblique", layers: { ...LAY, water: false }, loads: { earth: "dry" } };
const BORING: F = {
  view: "front",
  layers: { ...LAY, surcharge: false },
  extra: { boring: "survey" },
  points: [{ at: [SPAN / 2 - 1.0, SEC.gl - BOX.gwl] }],
};

/** ② 水が有る世界と、水が箱より下の世界を切り替える */
function TwoWorlds() {
  const [w, setW] = useState<"wet" | "dry">("wet");
  return (
    <FocusBox k={`${ID}-world-${w}`} caption={w === "wet" ? `水位 GL−${f1(BOX.gwl)} m の世界` : "水が箱より下の世界"} f={w === "wet" ? WET : DRY}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="世界を切り替える">
        {(
          [
            ["wet", `水位 GL−${f1(BOX.gwl)} m の世界`],
            ["dry", "水が箱より下の世界"],
          ] as const
        ).map(([k, name]) => (
          <button
            key={k}
            type="button"
            aria-pressed={w === k}
            onClick={() => setW(k)}
            className={`min-h-[34px] rounded-lg border px-2.5 text-[14px] font-bold ${w === k ? "border-sky-700 bg-sky-700 text-white" : "border-studio-600 bg-white"}`}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg border border-studio-600 bg-white px-2 pt-1">
          <p className="text-[13px] font-bold text-ink-dim">箱を押す力</p>
          <LoadFig o={w === "wet" ? {} : { dry: true }} case={w === "wet" ? 1 : 2} />
        </div>
        <div className="rounded-lg border border-studio-600 bg-white px-2 pt-1">
          <p className="text-[13px] font-bold text-ink-dim">曲げ(引っ張られる側に描く)</p>
          <ForceFig o={w === "wet" ? {} : { dry: true }} kind="M" label={w === "wet" ? "水あり" : "水なし"} />
        </div>
      </div>
      {w === "wet" ? (
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            水は箱を<b>横から押す</b>。側壁の下の端では、土と水で{" "}
            <V how={sideP(zBot)}>{f2(T1.pBotWet)}</V> kN/m²。水の無い世界の {f2(T1.pRatio)} 倍。
          </li>
          <li>
            水は箱を<b>下から持ち上げる</b>。底版の下の水圧は <V how={buoy()}>{f2(T1.uBot)}</V> kN/m²。
          </li>
          <li>横から強く押されると、箱の 4 つの隅が締まる。その分、版の真ん中の曲げは小さくなる。</li>
        </ul>
      ) : (
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            横から押すのは土だけ。側壁の下の端で <V how={sideP(zBot, true)}>{f2(T1.pBotDry)}</V> kN/m²。
          </li>
          <li>下から持ち上げる水は無い。浮き上がりは起きない。</li>
          <li>隅を締める力が弱く、版の真ん中が大きく曲がる。</li>
        </ul>
      )}
    </FocusBox>
  );
}

export default function SceneT1() {
  return (
    <ScenePage id={ID} initial={{ key: `${ID}-init`, caption: "案件の箱と地下水", ...WET }} layers={{ surcharge: true, pipe: false }}>
      <Sec n="1" title="場面" id="scene">
        <Situation
          from="受注者(設計)の「設計条件の打合せ資料(案)」と、調査の柱状図 No.1"
          ask="設計条件の地下水を、どう決めて返すか"
        >
          <P>
            道路の下を横断する箱の設計を、これから始める。受注者の案は、地下水を「考えない」(近くの工事で水は出なかったと聞いた)。一方、調査の柱状図 No.1 には、孔内水位 GL−{f1(BOX.gwl)} m とある。測ったのは 1 回だけ。設計の前提は、発注者が決めて渡す。
          </P>
        </Situation>
      </Sec>

      <Sec n="2" title="何が起きうるか" id="look2">
        <P>同じ箱・同じ土で、水だけが違う 2 つの世界を比べる。</P>
        <TwoWorlds />
      </Sec>

      <Sec n="3" title="見る所" id="look" focus={BORING} caption="柱状図 No.1 の孔内水位">
        <Look t={LOOK.t1Gwl} what={<>孔内水位は、いつ、何回測った値か。</>} />
        <Pair
          a={{
            label: `底版の真ん中の曲げ(水位 GL−${f1(BOX.gwl)} m の世界)`,
            v: <V how={slabMid({}, 0, `水位 GL−${f1(BOX.gwl)} m`)}>{f2(T1.midWet)}</V>,
            src: "試しの計算(この教材で計算した値、kN·m)",
          }}
          b={{
            label: "同じ(水が箱より下の世界)",
            v: <V how={slabMid({ dry: true }, 0, "水が箱より下")}>{f2(T1.midDry)}</V>,
            src: "試しの計算",
          }}
          note="水が無い世界の方が、底版の真ん中は大きく曲がる。水が有る世界では、代わりに横から押す力と浮力が増える。"
        />
      </Sec>

      <Sec n="4" title="決める" id="decide">
        <Choose
          id={ID}
          base={WET}
          choices={[
            {
              key: "none",
              label: "案のとおり「地下水なし」で設計させる。",
              verdict: "bad",
              tempt: "現場で聞いた話には重みがある。水を入れると計算が増える。",
              result: (
                <>
                  横から押す力を、下の端で {f2(T1.pBotDry)} と小さく見たまま照査が進む(水が有れば {f2(T1.pBotWet)})。浮き上がりは一度も確かめない。浮き上がりは、工事の途中で箱が浮くかどうかに直結する(項目 ④)。
                </>
              ),
              focus: DRY,
            },
            {
              key: "gwl",
              label: `柱状図のとおり、水位 GL−${f1(BOX.gwl)} m で設計させる。`,
              verdict: "ok",
              tempt: "調査の結果に合わせるのは、いちばん正しく見える。",
              result: (
                <>
                  横から押す力と浮力は入る。ただ、水が引いた時の底版の真ん中の曲げ {f2(T1.midDry)} は、水が有る時の {f2(T1.midRatio)} 倍で、その世界を確かめない。
                </>
              ),
              focus: WET,
            },
            {
              key: "top",
              label: "安全側に、水位を地表(GL)にして設計させる。",
              verdict: "ok",
              tempt: "いちばん厳しい水位にすれば、全部が安全側になる気がする。",
              result: (
                <>
                  横から押す力と浮力は大きめに見る。ただ、版の真ん中が厳しいのは、水が<b>無い</b>世界の方。全部を厳しくする 1 つの世界は無い。浮き上がりで箱を重くするなど、要らない費用も出やすい。
                </>
              ),
              focus: { ...WET, extra: { gwl: 0 } },
            },
            {
              key: "both",
              label: `水位 GL−${f1(BOX.gwl)} m の世界と、水が箱より下の世界の、2 つで確かめさせる。`,
              verdict: "best",
              result: (
                <>
                  横から押す力・浮力は水が有る世界で、版の真ん中は水が無い世界で、それぞれ厳しい方を確かめられる。どちらの世界でも足りれば、水位がその間で動いても足りる。
                </>
              ),
              focus: WET,
            },
          ]}
          answer={{
            conclusion: `水位 GL−${f1(BOX.gwl)} m の世界と、水が箱より下の世界の 2 つで確かめさせる。浮き上がりも確かめさせる。`,
            reason: (
              <>
                水は箱を横から押し、下から持ち上げる。一方、水が引くと隅を締める力が弱まり、版の真ん中が大きく曲がる(隅 + 中央の和は同じで、配分が変わる)。厳しい所が世界ごとに違うので、1 つの世界では片方を見落とす。水位は 1 回測っただけで、季節で動く。
              </>
            ),
            where: (
              <>
                土質調査報告書の柱状図 No.1 の孔内水位 GL−{f1(BOX.gwl)} m<DocRef t={LOOK.t1Gwl} />と、打合せ資料(案)の「地下水」の行。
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
              地下水は地表から {f1(BOX.gwl)} m の所にあります。水は箱を横から押し、下から持ち上げます。逆に水が引くと、箱の真ん中が大きく曲がります。なので、水が有る時と無い時の両方で確かめさせます。
            </>
          }
          ask={
            <>
              設計条件の地下水位は、柱状図 No.1 の孔内水位 GL−{f1(BOX.gwl)} m とすること。あわせて、地下水位が箱より低い場合も荷重のケースとして照査すること。浮き上がりの照査も行うこと。
            </>
          }
        />
      </Sec>

      <More units={[["A1-5", "土質力学・基礎工学"], ["A1-7", "水理学"], ["B1-3", "既設の現況・調査結果の反映"]]}>
        <p>
          <b>水が有ると、なぜ版の真ん中が小さくなるか。</b>版の隅と中央の曲げの和は、版に一様にかかる力だけで決まる(wL²/8)。横から強く押されると隅が強く締まり、和のうち隅が持つ分が増え、中央の分が減る。底版の端の曲げは、水が有る世界で{" "}
          <V how={slabEnd({}, 0, FACE_SLAB, "水あり")}>{f2(T1.endWet)}</V>、水が無い世界で{" "}
          <V how={slabEnd({ dry: true }, 0, FACE_SLAB, "水なし")}>{f2(T1.endDry)}</V>。
        </p>
        <p className="mt-2">
          <b>この前提が、あとで外れたら。</b>工事が始まって、水位が想定と違うことが分かる場面は、この項目の 3 つ目(水位が高かった)で見る。
        </p>
      </More>
    </ScenePage>
  );
}
