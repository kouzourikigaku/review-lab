// 場面 1: 地下水を、設計条件にどう入れさせるか(想定した世界・出どころ)
import { useState } from "react";
import { BOX, SEC, SPAN } from "../units/boxcase.ts";
import { STRATA } from "../units/boxmore.ts";
import { DocTable } from "../units/boxKit.tsx";
import { Loc, Sheet } from "../units/caseKit.tsx";
import { f1, f2 } from "../units/caseDerive.ts";
import type { Focus } from "../units/structTypes.ts";
import { FACE_SLAB, T1 } from "./calc.ts";
import { buoy, sideP, slabEnd, slabMid, upliftD } from "./der.ts";
import { Choose, FocusBox, More, P, Pair, ScenePage, Sec, Situation, V, Who, Words } from "./kit.tsx";

type F = Omit<Focus, "key" | "caption">;
const ID = "T1";
const O = `${ID}-look`;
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
            道路の下を横断する箱(ボックスカルバート)の設計を、これから始める。受注者の案は、地下水を「考えない」。理由は「近くの工事で、この深さで水は出なかったと聞いた」。
          </P>
          <P>
            一方、調査の柱状図 No.1 には、孔内水位 GL−{f1(BOX.gwl)} m とある。測ったのは調査の 1 回だけ。
          </P>
        </Situation>
        <Who>あなたは発注者の担当者。受注者は設計を請け負った会社。設計の前提は、発注者が決めて受注者に渡す。</Who>
      </Sec>

      <Sec n="2" title="何が起きうるか" id="look2">
        <P>同じ箱・同じ土で、水だけが違う 2 つの世界を比べる。押すと、模型と図面の力の矢印が切り替わる。</P>
        <TwoWorlds />
      </Sec>

      <Sec n="3" title="見る所" id="look" fkey={O} focus={BORING} caption="柱状図 No.1 と、設計条件の案">
        <div className="grid gap-2 rounded-lg bg-slate-100 p-2">
          <Sheet doc="調査報告書" chap="付録 1" title="柱状図 No.1(箱の位置)" page="付-3">
            <DocTable
              head={["深さ(GL から)", "地層", "N 値"]}
              rows={STRATA.slice(0, 3).map((s) => [`${f1(s.top)}〜${f1(s.bot)} m`, s.name, String(s.N)])}
            />
            <p className="mt-1.5 text-[12.5px] text-slate-800">
              孔内水位:{" "}
              <Loc O={O} id="gwl" v={`GL−${f1(BOX.gwl)} m`} loc={BORING} />
              (掘り終えた翌朝に 1 回測った)
            </p>
          </Sheet>
          <Sheet doc="設計条件の打合せ資料(案)" title="設計条件" page="2">
            <DocTable
              head={["項目", "案"]}
              rows={[
                ["土被り", `${f1(BOX.cover)} m`],
                ["土の重さ", `${BOX.gSoil} kN/m³`],
                ["活荷重", `${BOX.live} kN/m²(地表に換算)`],
                ["地下水", "考えない(近くの工事で、この深さで水は出なかった)"],
              ]}
            />
          </Sheet>
        </div>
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
          note="②の横から押す力・浮力と、この 1 組を合わせて決める。"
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
                  横から押す力を、下の端で {f2(T1.pBotDry)} と小さく見たまま照査が進む(水が有れば {f2(T1.pBotWet)})。浮き上がりは一度も確かめない。浮き上がりは、工事の途中で箱が浮くかどうかに直結する(場面 12)。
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
                柱状図 No.1 の孔内水位 GL−{f1(BOX.gwl)} m と、打合せ資料(案)の「地下水」の行。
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
          <b>水が有ると、なぜ版の真ん中が小さくなるか。</b>版の隅と中央の曲げの和は、版に一様にかかる力だけで決まる(wL²/8)。横から強く押されると隅が強く締まり、和のうち隅が持つ分が増え、中央の分が減る。底版の端(ハンチの端)の曲げは、水が有る世界で{" "}
          <V how={slabEnd({}, 0, FACE_SLAB, "水あり")}>{f2(T1.endWet)}</V>、水が無い世界で{" "}
          <V how={slabEnd({ dry: true }, 0, FACE_SLAB, "水なし")}>{f2(T1.endDry)}</V>。
        </p>
        <p className="mt-2">
          <b>土と水の押し方の違い。</b>土は、上からの重さの {BOX.K0} 倍(静止土圧係数)で横を押す。水は、向きによらず同じ力で押す。水の中の土は浮力で軽くなり({f2(BOX.gSat - BOX.gW)} kN/m³)、土が押す力は減るが、水の押す力がそれ以上に加わる。
        </p>
        <p className="mt-2">
          <b>浮き上がり。</b>完成した箱(上に土が {f1(BOX.cover)} m)は、水位 GL−{f1(BOX.gwl)} m で安全率{" "}
          <V how={upliftD(true, false)}>{f2(T1.upliftFs)}</V>。地下水を考えない設計では、この確かめ自体が無くなる。工事の途中の浮き上がりは、場面 12 で見る。
        </p>
        <p className="mt-2">
          <b>1 回の測定。</b>孔内水位は、掘った後の 1 回の値。雨の多い季節には上がることがある。設計の前提を「1 つの数」でなく「幅」で持つ考え方は、場面 13 で、現場で水位が違った時に試される。
        </p>
      </More>
    </ScenePage>
  );
}
