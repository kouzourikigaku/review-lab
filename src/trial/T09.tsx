// 場面 9: 地震の計算に、どの柱状図を使わせるか(想定した世界・余裕)
import { useState } from "react";
import { Loc, Sheet, SheetLine } from "../units/caseKit.tsx";
import { f1, f2 } from "../units/caseDerive.ts";
import { Val } from "../ui/derive.tsx";
import { T9 } from "./calc.ts";
import { quakeDu, quakeTs, quakeU0 } from "./der.ts";
import type { F } from "./focus.ts";
import { Choose, FocusBox, More, P, Pair, ScenePage, Sec, Situation, V, Who, Words } from "./kit.tsx";

const ID = "T9";
const O = `${ID}-look`;
const LAY = { soil: "ghost", concrete: "solid", rebar: false, water: false, surcharge: false, pipe: false } as const;
type W = "site" | "far";
const look = (b: "survey" | "recv" | "both", q?: "survey" | "recv" | "both", hi = false): F => ({
  view: "front",
  layers: LAY,
  hi: hi ? ["top", "bottom"] : [],
  hiTone: "amber",
  extra: { boring: b, ...(q ? { quake: q } : {}) },
});
const G = { site: T9.site, far: T9.far };
const COL = { site: "#0f766e", far: "#e11d48" };
const mm = (v: number) => f2(v * 1000);
const DU_RATE = T9.far.du / T9.site.du;

/** 深さ方向の地盤の変位(地表から基盤まで)と、箱の上下の差 */
function DepthFig({ show }: { show: W[] }) {
  const x0 = 64;
  const kx = 3.4; // 1 mm の変位
  const y0 = 34;
  const zMax = T9.far.H + 1.5;
  const ky = 236 / zMax;
  const Y = (z: number) => y0 + z * ky;
  const g0 = T9.site;
  const prof = (w: W) => {
    const g = G[w];
    const pts = Array.from({ length: 41 }, (_, k) => {
      const z = (g.H * k) / 40;
      return `${(x0 + g.u(z) * 1000 * kx).toFixed(1)},${Y(z).toFixed(1)}`;
    });
    const xT = x0 + g.uT * 1000 * kx;
    const xB = x0 + g.uB * 1000 * kx;
    const yMid = (Y(g.zT) + Y(g.zB)) / 2;
    return (
      <g key={w}>
        <polygon points={[`${x0},${Y(0)}`, ...pts, `${x0},${Y(g.H)}`].join(" ")} fill={COL[w]} fillOpacity={0.1} stroke={COL[w]} strokeWidth={2} />
        <line x1={x0 - 30} x2={x0 + 300} y1={Y(g.H)} y2={Y(g.H)} stroke={COL[w]} strokeDasharray="6 4" />
        <text x={x0 + 300} y={Y(g.H) - 4} textAnchor="end" fontSize={11.5} fill={COL[w]}>
          {`基盤 GL−${f1(g.H)}(${w === "site" ? "No.1" : "No.2"})`}
        </text>
        <Val how={quakeU0(w)} x={x0 + g.u0 * 1000 * kx} y={y0 - 6} textAnchor="middle" fontSize={13} fontWeight={700} fill={COL[w]}>
          {f1(g.u0 * 1000)}
        </Val>
        {/* 箱の上と下の差 */}
        <path d={`M${xB},${Y(g.zB)}V${yMid}H${xT}V${Y(g.zT)}`} stroke={COL[w]} strokeWidth={2.4} fill="none" />
        <Val how={quakeDu(w)} x={xT + 5} y={yMid + 5} fontSize={13} fontWeight={700} fill={COL[w]}>
          {`差 ${mm(g.du)}`}
        </Val>
      </g>
    );
  };
  return (
    <svg viewBox="0 0 420 300" className="mt-2 w-full rounded-lg border border-studio-600 bg-white" role="img" aria-label="深さごとの地盤の変位と、箱の上と下の差">
      <text x={8} y={14} fontSize={12.5} fontWeight={700} fill="#475569">
        地震の時の地盤の変位(mm、右へ)
      </text>
      <rect x={x0 - 30} y={Y(g0.zT)} width={330} height={Y(g0.zB) - Y(g0.zT)} fill="#94a3b8" fillOpacity={0.25} />
      <text x={x0 - 26} y={(Y(g0.zT) + Y(g0.zB)) / 2 + 4} fontSize={12} fontWeight={700} fill="#334155">
        箱
      </text>
      <line x1={x0} x2={x0} y1={y0} y2={Y(zMax)} stroke="#64748b" />
      <line x1={x0 - 30} x2={x0 + 300} y1={y0} y2={y0} stroke="#64748b" />
      <text x={x0 - 4} y={y0 + 12} textAnchor="end" fontSize={11} fill="#475569">
        GL
      </text>
      {[5, 10, 15, 20].map((z) => (
        <text key={z} x={x0 - 4} y={Y(z) + 4} textAnchor="end" fontSize={11} fill="#475569">
          −{z}
        </text>
      ))}
      {show.map(prof)}
    </svg>
  );
}

function Borings() {
  const OPTS: { k: string; label: string; show: W[]; f: F }[] = [
    { k: "far", label: "No.2(報告書)", show: ["far"], f: look("recv", "recv", true) },
    { k: "site", label: "No.1(箱の位置)", show: ["site"], f: look("survey", "survey", true) },
    { k: "both", label: "重ねる", show: ["far", "site"], f: look("both", "both", true) },
  ];
  const [i, setI] = useState(0);
  const o = OPTS[i];
  return (
    <FocusBox k={`${ID}-b-${o.k}`} caption={`地震の時の地盤の変位(${o.label})`} f={o.f}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="柱状図を選ぶ">
        {OPTS.map((x, k) => (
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
      <DepthFig show={o.show} />
      <p className="mt-2">
        {o.k === "far" ? (
          <>
            No.2 は軟らかい粘性土が GL−{f1(T9.far.H)} m まで続く。地表は大きく動く(<V how={quakeU0("far")}>{f1(T9.far.u0 * 1000)}</V> mm)が、深さ方向の変化はなだらかで、箱の上と下の差は <V how={quakeDu("far")}>{mm(T9.far.du)}</V> mm。
          </>
        ) : o.k === "site" ? (
          <>
            箱の位置の No.1 は、基盤が GL−{f1(T9.site.H)} m と浅い。地表の動きは小さい(<V how={quakeU0("site")}>{f1(T9.site.u0 * 1000)}</V> mm)が、浅い所で急に変わり、箱の上と下の差は <V how={quakeDu("site")}>{mm(T9.site.du)}</V> mm。
          </>
        ) : (
          <>
            地表の動きは No.2 が大きい。箱を押し曲げる上下の差は No.1 が大きい(No.2 は No.1 の {f2(DU_RATE)} 倍)。大きい数字が、箱に厳しいとは限らない。
          </>
        )}
      </p>
    </FocusBox>
  );
}

export default function SceneT9() {
  return (
    <ScenePage id={ID} initial={{ key: `${ID}-init`, caption: "解析報告書が使った地層(No.2)", ...look("recv") }} layers={{ surcharge: false, pipe: false }}>
      <Sec n="1" title="場面" id="scene">
        <Situation from="受注者(設計)の「解析報告書(地震の時、応答変位法)」" ask="地震の計算に、どの柱状図を使わせるか">
          <P>
            地震の時の報告書が届いた。地盤の条件は、箱から離れた柱状図 No.2 で決めている。問い合わせると「No.2 の方が軟らかい層が厚く、地表の揺れ(変位)が大きい。大きい方を使ったので安全側です」。
          </P>
        </Situation>
        <Who>地震の時、箱は地盤と一緒に動く。箱を傷めるのは、揺れの大きさそのものではなく、箱の上と下で地盤が違う量だけ動くこと。</Who>
      </Sec>

      <Sec n="2" title="何が起きうるか" id="look2">
        <P>柱状図を切り替える。図の色の線が、深さごとの地盤の変位。灰色の帯が箱のある深さ。</P>
        <Borings />
      </Sec>

      <Sec n="3" title="見る所" id="look" fkey={O} focus={look("both")} caption="報告書の地盤の条件と、柱状図">
        <div className="grid gap-2 rounded-lg bg-slate-100 p-2">
          <Sheet doc="解析報告書(地震の時)" chap="2.1" title="地盤の条件" page="2-1">
            <SheetLine mark bad>
              地層: <Loc O={O} id="recv" v={`柱状図 No.2 による。基盤(N ≧ 50)の上端 GL−${f1(T9.far.H)} m`} loc={look("recv")} />
            </SheetLine>
            <SheetLine>
              固有周期 Ts = <V how={quakeTs("far")}>{f2(T9.far.Ts)}</V> s、地表の変位 <V how={quakeU0("far")}>{f1(T9.far.u0 * 1000)}</V> mm
            </SheetLine>
            <SheetLine bad>No.1 より地表の変位が大きく、安全側の設定とした。</SheetLine>
          </Sheet>
          <Sheet doc="土質調査報告書" chap="2" title="柱状図の位置と基盤" page="2-3">
            <SheetLine>
              No.1(<Loc O={O} id="site" v="箱の位置" loc={look("survey")} />): 基盤の上端 GL−{f1(T9.site.H)} m
            </SheetLine>
            <SheetLine>No.2(箱から離れた位置): 基盤の上端 GL−{f1(T9.far.H)} m</SheetLine>
          </Sheet>
        </div>
        <Pair
          a={{ label: "報告書(No.2)の、箱の上下の差", v: <V how={quakeDu("far")}>{mm(T9.far.du)}</V>, src: `mm。地表は ${f1(T9.far.u0 * 1000)} mm と大きい` }}
          b={{ label: "箱の位置(No.1)の、箱の上下の差", v: <V how={quakeDu("site")}>{mm(T9.site.du)}</V>, src: `mm。地表は ${f1(T9.site.u0 * 1000)} mm と小さい` }}
          note="「大きい方を使ったので安全側」の大きい方は、地表の変位。箱に効く上下の差で比べると、No.2 は小さい方。"
        />
      </Sec>

      <Sec n="4" title="決める" id="decide">
        <Choose
          id={ID}
          base={look("both", "both")}
          choices={[
            {
              key: "keep",
              label: "地表の変位が大きい No.2 のままで、安全側として認める。",
              verdict: "bad",
              tempt: "地震は大きく揺れる方を想定するのが安全側。軟らかい層が厚い方が、厳しく見える。",
              result: (
                <>
                  箱の上下の差は <V how={quakeDu("far")}>{mm(T9.far.du)}</V> mm で、箱の位置の <V how={quakeDu("site")}>{mm(T9.site.du)}</V> mm の {f2(DU_RATE)} 倍。箱を押し曲げる地震の力を、約 {Math.round((1 - DU_RATE) * 10)} 割小さく見積もっている。「安全側」は、比べる量を取り違えた見かけの余裕。
                </>
              ),
              focus: look("recv", "recv", true),
            },
            {
              key: "add",
              label: "No.2 のままで、結果を 1.2 倍に割り増させる。",
              verdict: "bad",
              tempt: "柱状図の違いの分は、割り増しで吸収すればよい。解き直すより早い。",
              result: (
                <>
                  割り増しても {f2(T9.far.du * 1000 * 1.2)} mm で、No.1 の {mm(T9.site.du)} mm に届かない。割り増しの 1.2 に根拠が無く、足りるかどうかは解き直すまで分からない。
                </>
              ),
              focus: look("recv", "recv", true),
            },
            {
              key: "site",
              label: "箱の位置の No.1 で解き直させる。",
              verdict: "ok",
              tempt: "箱の位置の調査を使うのが筋。",
              result: (
                <>
                  箱の上下の差は <V how={quakeDu("site")}>{mm(T9.site.du)}</V> mm になり、この箱の位置では正しい。ただ、No.1 と No.2 で基盤の深さが {f1(T9.far.H - T9.site.H)} m 違う。地層は場所で変わる。どちらが箱に厳しいかを、比べないまま 1 つを選んだことになる。
                </>
              ),
              focus: look("survey", "survey", true),
            },
            {
              key: "both",
              label: "両方の柱状図で、箱の上下の差を比べさせ、大きい方で照査させる。",
              verdict: "best",
              result: (
                <>
                  比べる量を「箱の上下の差」と決めれば、No.1 の <V how={quakeDu("site")}>{mm(T9.site.du)}</V> mm が大きい方と分かる。地層の違いを、1 つの前提でなく幅として扱い、箱に厳しい側で確かめたことが、報告書に残る。
                </>
              ),
              focus: look("both", "both", true),
            },
          ]}
          answer={{
            conclusion: "両方の柱状図で箱の上下の差を比べさせ、大きい方(箱の位置の No.1)で照査させる。",
            reason: (
              <>
                「安全側」は、何を大きく見たかで決まる。箱を傷めるのは、地表の揺れの大きさではなく、箱の上と下の地盤の変位の差。軟らかい層が厚い No.2 は、地表は大きく揺れるが、深さ方向の変化がなだらかで、箱に効く差は小さい。地層は場所で変わるので、柱状図は 1 本を選ぶより、幅で確かめる。
              </>
            ),
            where: <>解析報告書 2.1 の地盤の条件(どの柱状図か、基盤の深さ)と、「安全側」と書いた理由。土質調査報告書の柱状図の位置。</>,
          }}
        />
      </Sec>

      <Sec n="5" title="言葉にする" id="words">
        <Words
          id={ID}
          say={
            <>
              地震の計算に、箱から離れた所の地盤の調査を使っていました。そこは地表の揺れは大きいのですが、箱の上と下の動きの差は小さく、箱に対しては甘い計算になっていました。箱の位置の調査も使って比べ、厳しい方で確かめさせます。
            </>
          }
          ask={
            <>
              解析報告書 2.1 の地盤条件は、構造物の位置から離れた柱状図 No.2 によっている。構造物の位置の柱状図 No.1 とあわせて、構造物の上床版・下床版位置の地盤変位の差を比較し、厳しい方の地盤条件で照査すること。地盤条件の選定理由を報告書に記載すること。
            </>
          }
        />
      </Sec>

      <More units={[["B3-7", "動的・耐震解析の照査"], ["A1-6", "振動・地震工学"], ["A1-5", "土質力学・基礎工学"]]}>
        <p>
          <b>固有周期の比べ。</b>No.1 は <V how={quakeTs("site")}>{f2(T9.site.Ts)}</V> s、No.2 は <V how={quakeTs("far")}>{f2(T9.far.Ts)}</V> s。軟らかい層が厚いほど、ゆっくり大きく揺れる。揺れの形(深さ方向の cos の形)は、基盤の深さで伸び縮みする。浅い基盤ほど、浅い所で変位が急に変わる。
        </p>
        <p className="mt-2">
          <b>見かけの余裕。</b>大きい数字を選ぶと安全側に見える。その数字が、判定に効く量か(ここでは上下の差か)を、先に決めてから比べる。場面 5 の「何に対する余裕か」と同じ問い。
        </p>
      </More>
    </ScenePage>
  );
}
