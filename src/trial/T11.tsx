// 場面 11: 切梁は H-200 のままでよいか(理想と実物・余裕)
import { useState } from "react";
import { SEC, SPAN } from "../units/boxcase.ts";
import { TEMP, strutBuckle } from "../units/boxmore.ts";
import type { StrutSec } from "../units/boxmore.ts";
import { Loc, Sheet, SheetLine } from "../units/caseKit.tsx";
import { f1, f2 } from "../units/caseDerive.ts";
import { Val } from "../ui/derive.tsx";
import { T10, T11 } from "./calc.ts";
import { curveD, eigD, excD, needD, perryD, strutD } from "./der.ts";
import type { F } from "./focus.ts";
import { Choose, FocusBox, More, P, Pair, ScenePage, Sec, Situation, V, Who, Words } from "./kit.tsx";

const ID = "T11";
const O = `${ID}-look`;
const LAY = { soil: "ghost", concrete: "solid", rebar: false, water: false, surcharge: false, pipe: false } as const;
const sn = (s: StrutSec) => s.name.split("×")[0];
const strut = (ok: boolean, bow = 0, sec: StrutSec = TEMP.sec, text?: string): F => ({
  view: "oblique",
  layers: LAY,
  extra: {
    open: true,
    shoring: { gap: T10.gapNeed, tone: "teal", strutTone: ok ? "teal" : "red", ...(bow ? { bow, bowText: text } : {}), secName: sec.name },
  },
  points: [{ at: [SPAN / 2, SEC.gl - TEMP.struts[0]], text: `1 段目 ${sn(sec)}: 長さ ${f2(T11.l)} m` }],
});
const SECS = [TEMP.sec, TEMP.secFix];

/** 柱の強さの曲線: 理想(固有値解析)と実物(耐荷力の曲線) */
function CurveFig({ sec }: { sec: StrutSec }) {
  const b = strutBuckle(T11.l, sec);
  const x0 = 52;
  const kx = 170; // λ̄ 1
  const y0 = 246;
  const ky = 190; // σ/σy 1
  const X = (v: number) => x0 + v * kx;
  const Y = (v: number) => y0 - v * ky;
  const curve = (lb: number) => (lb <= 0.2 ? 1 : lb <= 1 ? 1.109 - 0.545 * lb : 1 / (0.773 + lb * lb));
  const xs = Array.from({ length: 81 }, (_, k) => (2 * k) / 80);
  const pE = xs.filter((v) => v >= 0.96).map((v) => `${X(v).toFixed(1)},${Y(1 / (v * v)).toFixed(1)}`);
  const pC = xs.map((v) => `${X(v).toFixed(1)},${Y(curve(v)).toFixed(1)}`);
  const lb = b.weak.lb;
  const yE = b.weak.se / 235;
  const yC = b.weak.ratio;
  const yN = (b.s * T11.need) / 235;
  const ok = yC >= yN;
  return (
    <svg viewBox="0 0 420 286" className="mt-2 w-full rounded-lg border border-studio-600 bg-white" role="img" aria-label={`柱の強さの曲線と、${sn(sec)} の切梁`}>
      <text x={8} y={16} fontSize={12.5} fontWeight={700} fill="#475569">
        柱の耐える応力(降伏点に対する割合)
      </text>
      <line x1={x0} x2={X(2)} y1={y0} y2={y0} stroke="#64748b" />
      <line x1={x0} x2={x0} y1={y0} y2={Y(1.1)} stroke="#64748b" />
      {[0.5, 1, 1.5, 2].map((v) => (
        <text key={v} x={X(v)} y={y0 + 15} textAnchor="middle" fontSize={11} fill="#475569">
          {v}
        </text>
      ))}
      <text x={X(2)} y={y0 + 31} textAnchor="end" fontSize={11} fill="#475569">
        細長さ(右ほど細長い)
      </text>
      {[0.5, 1].map((v) => (
        <text key={v} x={x0 - 4} y={Y(v) + 4} textAnchor="end" fontSize={11} fill="#475569">
          {v}
        </text>
      ))}
      <polyline points={pE.join(" ")} fill="none" stroke="#94a3b8" strokeWidth={1.8} strokeDasharray="6 4" />
      <text x={X(1.62)} y={Y(1 / (1.62 * 1.62)) - 8} fontSize={11.5} fill="#64748b">
        理想の柱
      </text>
      <polyline points={pC.join(" ")} fill="none" stroke="#1e3a8a" strokeWidth={2.2} />
      <text x={X(0.02)} y={Y(1) - 8} fontSize={11.5} fill="#1e3a8a">
        実物の柱の曲線
      </text>
      {/* 要る強さ */}
      <line x1={X(lb) - 34} x2={X(lb) + 34} y1={Y(yN)} y2={Y(yN)} stroke="#e11d48" strokeWidth={2} />
      <Val how={needD()} x={X(lb) - 38} y={Y(yN) - 6} textAnchor="end" fontSize={11.5} fontWeight={700} fill="#e11d48">
        {`要る ${f2(T11.need)} 倍`}
      </Val>
      <line x1={X(lb)} x2={X(lb)} y1={y0} y2={Y(yE)} stroke="#cbd5e1" />
      <circle cx={X(lb)} cy={Y(yE)} r={4.5} fill="#94a3b8" />
      <Val how={eigD(sec)} x={X(lb) + 8} y={Y(yE) - 6} fontSize={12.5} fontWeight={700} fill="#64748b">
        {`固有値 ${f2(b.fEig)} 倍`}
      </Val>
      <circle cx={X(lb)} cy={Y(yC)} r={4.5} fill={ok ? "#0f766e" : "#e11d48"} />
      <Val how={curveD(sec)} x={X(lb) - 8} y={Y(yC) + 18} textAnchor="end" fontSize={12.5} fontWeight={700} fill={ok ? "#0f766e" : "#e11d48"}>
        {`曲線 ${f2(b.fCurve)} 倍`}
      </Val>
    </svg>
  );
}

function Sections() {
  const [i, setI] = useState(0);
  const sec = SECS[i];
  const b = strutBuckle(T11.l, sec);
  const ok = b.fCurve >= T11.need;
  return (
    <FocusBox k={`${ID}-s-${i}`} caption={`1 段目の切梁 ${sn(sec)}(1 次の座屈の形、誇張)`} f={strut(ok, 0.35, sec)}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="切梁の部材を選ぶ">
        {SECS.map((s, k) => (
          <button
            key={s.name}
            type="button"
            aria-pressed={i === k}
            onClick={() => setI(k)}
            className={`min-h-[34px] rounded-lg border px-3 text-[14px] font-bold ${i === k ? "border-slate-800 bg-slate-800 text-white" : "border-studio-600 bg-white"}`}
          >
            {sn(s)}
            {k === 0 ? "(計画)" : ""}
          </button>
        ))}
      </div>
      <CurveFig sec={sec} />
      <p className="mt-2">
        {i === 0 ? (
          <>
            点線は、まっすぐな理想の柱(固有値解析)。実線は、少し曲がり、製作の応力が残り、降伏もする実物の柱。同じ切梁でも、理想の柱なら <V how={eigD(sec)}>{f2(b.fEig)}</V> 倍、実物の柱は <V how={curveD(sec)}>{f2(b.fCurve)}</V> 倍で、要る <V how={needD()}>{f2(T11.need)}</V> 倍に届かない。
          </>
        ) : (
          <>
            太い部材は、曲がりにくく(細長さが小さい)、断面積も大きい。実物の柱の曲線で <V how={curveD(sec)}>{f2(b.fCurve)}</V> 倍、照査の割合は <V how={strutD(T11.l, sec)}>{f2(T11.ratioFix)}</V>。
          </>
        )}
      </p>
    </FocusBox>
  );
}

export default function SceneT11() {
  return (
    <ScenePage id={ID} initial={{ key: `${ID}-init`, caption: `計画の切梁 ${sn(TEMP.sec)}(長さ ${f2(T11.l)} m)`, ...strut(false) }} layers={{ surcharge: false, pipe: false }}>
      <Sec n="1" title="場面" id="scene">
        <Situation from="受注者(施工)の「施工計画書(改訂)」" ask={`切梁は ${sn(TEMP.sec)} のままでよいか`}>
          <P>
            場面 10 の指摘で、隙間を {f1(T10.gapNeed)} m に広げた改訂版が届いた。切梁は <V how={excD(T10.gapNeed)}>{f2(T11.l)}</V> m に長くなった。添え書きに「切梁は {sn(TEMP.sec)} のまま。FEM の座屈の固有値解析で、座屈する荷重は軸力の {f2(T11.fEig)} 倍。要る {f2(T11.need)} 倍を十分に上回るので OK」。
          </P>
        </Situation>
        <Who>切梁が座屈すると、土留めが内側へ倒れ、中で働く人の上に土が来る。仮設でも、照査の重さは本体と変わらない。</Who>
      </Sec>

      <Sec n="2" title="何が起きうるか" id="look2">
        <P>部材を切り替える。模型の 1 段目の切梁が、1 次の座屈の形(誇張)で曲がる。</P>
        <Sections />
      </Sec>

      <Sec n="3" title="見る所" id="look" fkey={O} focus={strut(false, 0.35)} caption="施工計画書の切梁の照査">
        <div className="grid gap-2 rounded-lg bg-slate-100 p-2">
          <Sheet doc="施工計画書(仮設・土留め、改訂)" chap="5.2" title="切梁の照査" page="5-6">
            <SheetLine>
              1 段目 {TEMP.sec.name}、長さ <V how={excD(T10.gapNeed)}>{f2(T11.l)}</V> m、軸力 {TEMP.N} kN(水平の間隔 {T11.spacing} m)
            </SheetLine>
            <SheetLine mark bad>
              解析: <Loc O={O} id="eig" v="座屈の固有値解析(はり要素、まっすぐな部材)" loc={strut(false, 0.35, TEMP.sec, "1 次の座屈モード(固有値解析、形は誇張)")} />
            </SheetLine>
            <SheetLine bad>
              1 次の固有値 <V how={eigD()}>{f2(T11.fEig)}</V> ≧ {f2(T11.need)} → OK
            </SheetLine>
          </Sheet>
          <Sheet doc="施工計画書(当初)" chap="5.2" title="切梁の照査(当初、参考)" page="5-6">
            <SheetLine>
              長さ <V how={excD(T10.gapRecv)}>{f2(T11.lOld)}</V> m、許容応力度で照査: 割合 <V how={strutD(T11.lOld)}>{f2(T11.ratioOld)}</V> → OK
            </SheetLine>
          </Sheet>
        </div>
        <Pair
          a={{ label: "固有値解析(理想の柱)", v: <V how={eigD()}>{f2(T11.fEig)}</V>, src: `倍。要る ${f2(T11.need)} 倍` }}
          b={{ label: "実物の柱の曲線", v: <V how={curveD()}>{f2(T11.fCurve)}</V>, src: `倍。要る ${f2(T11.need)} 倍(照査の割合 ${f2(T11.ratio)})` }}
          note="照査の方法が、当初の「許容応力度(実物の柱の曲線)」から、改訂で「固有値解析(理想の柱)」に変わっている。変わったのは部材でなく、確かめ方。"
        />
      </Sec>

      <Sec n="4" title="決める" id="decide">
        <Choose
          id={ID}
          base={strut(false, 0.35)}
          choices={[
            {
              key: "eig",
              label: `固有値 ${f2(T11.fEig)} が ${f2(T11.need)} を上回るので、${sn(TEMP.sec)} のままで認める。`,
              verdict: "bad",
              tempt: "FEM の解析で確かめている。数字にも余裕がある。",
              result: (
                <>
                  固有値は、まっすぐな理想の柱の値。実物の柱の曲線では <V how={curveD()}>{f2(T11.fCurve)}</V> 倍で、要る {f2(T11.need)} 倍に届かない(照査の割合 <V how={strutD(T11.l)}>{f2(T11.ratio)}</V>)。見えていた余裕は、理想の値で作った見かけの余裕。
                </>
              ),
              focus: strut(false, 0.35),
            },
            {
              key: "pile",
              label: "掘削の真ん中に中間杭を立て、座屈の長さを半分にさせる。部材は変えない。",
              verdict: "bad",
              tempt: "座屈の長さが半分なら、細い部材でも足りる。",
              result: (
                <>
                  計算は通る(長さ {f2(TEMP.lRecv)} m で割合 <V how={strutD(TEMP.lRecv)}>{f2(T11.ratioPile)}</V>)。ただ、掘削の真ん中は箱が入る所。中間杭は底版を貫き、地下水の中の底版に、杭を抜いた跡の穴が残る。仮設の都合で、本体に弱い所を作る。
                </>
              ),
              focus: strut(true),
            },
            {
              key: "narrow",
              label: `部材はそのまま、切梁の水平の間隔を ${T11.spacing} → ${T11.narrow.sp} m に狭めさせる。`,
              verdict: "ok",
              tempt: "1 本が受け持つ幅が減れば、軸力が減る。",
              result: (
                <>
                  軸力は {f1(T11.narrow.N)} kN になり、照査の割合は <V how={strutD(T11.l, TEMP.sec, `間隔 ${T11.narrow.sp} m`, T11.narrow.N)}>{f2(T11.narrow.ratio)}</V> で足りる。ただ、切梁の本数が増え、箱の型枠・鉄筋を降ろす隙間が狭くなる。腹起し(切梁を受ける横の材)の計算も変わる。
                </>
              ),
              focus: strut(true),
            },
            {
              key: "up",
              label: `実物の柱の曲線で照査し直させ、切梁を ${sn(TEMP.secFix)} に上げさせる。`,
              verdict: "best",
              result: (
                <>
                  {sn(TEMP.secFix)} は、曲線で <V how={curveD(TEMP.secFix)}>{f2(strutBuckle(T11.l, TEMP.secFix).fCurve)}</V> 倍、照査の割合 <V how={strutD(T11.l, TEMP.secFix)}>{f2(T11.ratioFix)}</V>。照査の方法も、当初の許容応力度(実物の柱)に戻る。作業の空間は変わらない。
                </>
              ),
              focus: strut(true, 0, TEMP.secFix),
            },
          ]}
          answer={{
            conclusion: `固有値解析では認めない。実物の柱の曲線で照査し直させ、切梁を ${sn(TEMP.secFix)} に上げさせる。`,
            reason: (
              <>
                座屈の固有値は、まっすぐで弾性のままの理想の柱が座屈する荷重。実物の鋼の柱は、少し曲がり、製作の時の応力が残り、降伏もするので、それより低い荷重で耐えられなくなる。だから柱は、それを見込んだ曲線で照査する。理想の値に対して「要る倍率」を比べても、安全率の意味が無い。
              </>
            ),
            where: <>施工計画書 5.2 の解析の方法(固有値解析、まっすぐな部材)と、当初の照査の方法からの変わり方。</>,
          }}
        />
      </Sec>

      <Sec n="5" title="言葉にする" id="words">
        <Words
          id={ID}
          say={
            <>
              土留めを突っ張る梁が長くなり、強さが足りなくなっていました。計画では、まっすぐな理想の梁として計算していて、実物の梁より強く見えていました。実物の梁の性質を入れた計算で確かめ直し、1 回り太い材に替えさせます。工事の作業の空間は変わりません。
            </>
          }
          ask={
            <>
              施工計画書 5.2 の切梁の照査は、座屈固有値(理想的な直線部材)によっており、初期不整・残留応力を考慮していない。柱の基準耐荷力曲線による許容応力度で照査すること。照査の結果、{TEMP.sec.name} では許容値を超えるため、部材を見直すこと。
            </>
          }
        />
      </Sec>

      <More units={[["B3-6", "座屈解析・初期不整の照査"], ["A1-4", "鋼構造学"], ["B1-4", "施工性・維持管理性の確認"]]}>
        <p>
          <b>曲がりだけを入れると。</b>長さの 1/1000({f1(T11.e0)} mm)の曲がりを入れた柱の式(ペリーの式)では <V how={perryD()}>{f2(T11.perry)}</V> 倍。理想の <V how={eigD()}>{f2(T11.fEig)}</V> より大きく下がるが、曲線の <V how={curveD()}>{f2(T11.fCurve)}</V> よりは上。曲線は、残っている応力や現場の偏心も見込んでいる。FEM で座屈を確かめるなら、初めの曲がりを入れた非線形の解析にさせる。
        </p>
        <p className="mt-2">
          <b>{f1((T11.ratio - 1) * 100)} % の超過。</b>照査の割合 <V how={strutD(T11.l)}>{f2(T11.ratio)}</V> は、許容を {f1((T11.ratio - 1) * 100)} % 超えるだけに見える。安全率 1.7 は、曲線のばらつきや荷重の見込み違いのための物で、仮設だから削ってよい物ではない。NG は NG として、直し方を選ぶ。
        </p>
        <p className="mt-2">
          <b>1 つを直すと、他が動く。</b>場面 10 で隙間を広げたから、切梁が長くなった。仮設の計画は、変えた所の先の計算まで、出し直させる。
        </p>
      </More>
    </ScenePage>
  );
}
