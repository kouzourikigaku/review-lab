import { useRef, useState } from 'react';
import { C, Fig, Seg } from '../doc/ui.tsx';
import { DragX, Grip } from '../ui/drag.tsx';
import { SymT, Val } from '../ui/derive.tsx';
import type { Derivation } from '../ui/glossary.tsx';
import { HowToRead } from './figsA21.tsx';
import { QUAKE, ROUTE_H, RE_MAX, RS_MIN, quake, routesRC } from './route.ts';
import type { Kind, Soil } from './route.ts';

const NAVY = '#1f2a44';
const GRAY = '#64748b';
const VIOLET = '#6d28d9';
const ORANGE = '#ea580c';
const GREEN = '#16a34a';
const halo = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' } as const;
const tn = (v: number, d = 2) => String(Number(v.toFixed(d)));
const t0 = (v: number) => Math.round(v).toLocaleString();
const DRAG_SVG = { touchAction: 'pan-y pinch-zoom' } as const;
const DRAG_SVG_Y = { touchAction: 'pinch-zoom' } as const;
const given = (title: string, tex: string, note: string): Derivation => ({ title, lines: [tex], note });
const I = ({ id, children }: { id: string; children: string }) => (
  <tspan fontStyle="italic">
    <SymT id={id}>{children}</SymT>
  </tspan>
);
const Is = ({ id, m, s }: { id: string; m: string; s: string }) => (
  <>
    <tspan fontStyle="italic">
      <SymT id={id}>{m}</SymT>
    </tspan>
    <tspan fontSize="0.72em" dy={3}>
      <SymT id={id}>{s}</SymT>
    </tspan>
    <tspan dy={-3}> </tspan>
  </>
);

// ======================================================================
/** 図3.2-1: RC 造の高さと条件から、使える計算のルート(高さをつかんで動かす) */
export function RouteFig() {
  const [H, setH] = useState(20);
  const [wall, setWall] = useState<'ok' | 'ng'>('ng');
  const [rsre, setRsre] = useState<'ok' | 'ng'>('ng');
  const svg = useRef<SVGSVGElement>(null);
  const r = routesRC(H, wall === 'ok', rsre === 'ok');
  const x0 = 130;
  const x1 = 450;
  const HM = 80;
  const X = (h: number) => x0 + ((x1 - x0) * h) / HM;
  const ya = 236;
  const setTo = (v: number) => setH(Math.min(HM, Math.max(5, Math.round(v))));
  const dH = given(`建物の高さ H = ${H} m`, String.raw`H = ${H}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, '地盤面からの建物の高さ(RC 造の例)。塔屋などの扱いは、施行令の高さの算定の規定で確かめる。');
  const lim = (h: number, what: string): Derivation => given(`${what}の高さの上限 ${h} m`, String.raw`H \le ${h}\ \mathrm{m}\ \ (\text{法令の値})`, `RC 造で${what}を使える高さの上限(建築基準法施行令・告示の条件の要点)。ほかの条件(塔状比・強度の条件など)もある。原典での確認はまだ。`);
  const rows: { name: string; ok: boolean; upto: number | null; cond: string }[] = [
    { name: 'ルート 1', ok: r.r1, upto: ROUTE_H.r1, cond: wall === 'ok' ? '' : '壁・柱の量が足りない' },
    { name: 'ルート 2', ok: r.r2, upto: ROUTE_H.r2, cond: rsre === 'ok' ? '' : '剛性率・偏心率の条件を満たさない' },
    { name: 'ルート 3', ok: r.r3, upto: ROUTE_H.r3, cond: '' },
    { name: '限界耐力計算', ok: r.lim, upto: ROUTE_H.r3, cond: '' },
    { name: '時刻歴(大臣認定)', ok: r.th, upto: null, cond: '' },
  ];
  const usable = rows.filter((x) => x.ok).map((x) => x.name);
  return (
    <Fig n="3.2-1" title="計算のルート: 高さが上がるほど、また条件を満たさないほど、高度な計算が要る" caption="RC 造の建物で使える構造計算の方法の模式図。高さの上限と条件は、建築基準法施行令・告示の要点(ほかに塔状比・材料の強度などの条件がある。原典での確認はまだ)。">
      <p className="text-[13px] text-ink-dim">下の軸の ○ をつかんで左右に動かすと、建物の高さが変わる。条件も選べる。</p>
      <div className="flex flex-wrap gap-x-4">
        <Seg
          value={wall}
          options={[
            ['ok', '壁・柱の量: 満たす'],
            ['ng', '壁・柱の量: 足りない'],
          ]}
          onChange={setWall}
        />
        <Seg
          value={rsre}
          options={[
            ['ok', '剛性率・偏心率: 満たす'],
            ['ng', '剛性率・偏心率: 満たさない'],
          ]}
          onChange={setRsre}
        />
      </div>
      <svg ref={svg} viewBox="0 14 480 290" className="mt-1 w-full select-none" style={DRAG_SVG} role="group" aria-label="高さと条件から使える計算のルート">
        {[ROUTE_H.r1, ROUTE_H.r2, ROUTE_H.r3].map((h, k) => (
          <g key={h}>
            <line x1={X(h)} y1={44} x2={X(h)} y2={ya} stroke={GRAY} strokeDasharray="3 3" pointerEvents="none" />
            <Val how={lim(h, ['ルート 1', 'ルート 2', 'ルート 3・限界耐力計算'][k])} x={X(h)} y={36} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={GRAY} style={halo}>
              {h} m
            </Val>
          </g>
        ))}
        {rows.map((row, k) => {
          const y = 62 + k * 32;
          const end = row.upto === null ? x1 + 10 : X(row.upto);
          const inH = row.upto === null || H <= row.upto;
          return (
            <g key={row.name}>
              <text x={8} y={y + 5} fontSize={11.5} fontWeight={700} fill={C.ink}>
                {row.name}
              </text>
              <rect x={x0} y={y - 8} width={end - x0} height={16} rx={3} fill={row.ok ? GREEN : '#cbd5e1'} fillOpacity={row.ok ? 0.35 : 0.5} stroke={row.ok ? GREEN : GRAY} strokeDasharray={!row.ok && inH ? '4 3' : undefined} />
              <text x={x0 + 6} y={y + 4} fontSize={10.5} fill={row.ok ? GREEN : C.dim} fontWeight={700}>
                {row.ok ? '使える' : !inH ? `${row.upto} m を超えると使えない` : row.cond}
              </text>
            </g>
          );
        })}
        <line x1={X(H)} y1={44} x2={X(H)} y2={ya} stroke={VIOLET} strokeWidth={2} pointerEvents="none" />
        {/* 軸 */}
        <line x1={x0} y1={ya} x2={x1} y2={ya} stroke={GRAY} strokeWidth={3} strokeLinecap="round" />
        {[0, 20, 40, 60, 80].map((v) => (
          <text key={v} x={X(v)} y={ya + 24} textAnchor="middle" fontSize={10} fill={C.dim}>
            {v}
          </text>
        ))}
        <DragX svg={svg} hit={{ x: X(H) - 22, y: ya - 22, w: 44, h: 44 }} onX={(px) => setTo(((px - x0) / (x1 - x0)) * HM)} onStep={(dd) => setTo(H + dd)} label="建物の高さ" valueText={`${H} m`}>
          <Grip x={X(H)} y={ya} color={VIOLET} r={9} />
        </DragX>
        <Val how={dH} x={Math.min(Math.max(X(H), 160), 420)} y={ya + 44} textAnchor="middle" fontSize={12} fontWeight={700} fill={VIOLET} style={halo}>
          高さ <I id="s_Hbld">H</I> = {H} m
        </Val>
      </svg>
      <div className="mt-1.5 rounded-lg bg-studio-800 px-3 py-2 text-[14px] leading-relaxed" aria-live="polite">
        使える方法: <b>{usable.join('、')}</b>
        {H > ROUTE_H.r3 ? '(高さ 60 m を超えるので、時刻歴応答解析による大臣認定が要る)' : ''}
      </div>
      <HowToRead
        items={[
          <>帯の緑が、その高さと条件で使える計算の方法。灰の点線の帯は、高さの範囲には入るが条件を満たさない方法。</>,
          <>ルート 1 は壁・柱の量が十分な低い建物、ルート 2 は剛性率 ≧ {RS_MIN}・偏心率 ≦ {RE_MAX} などのバランスのよい建物に使える。条件を満たさなければ、保有水平耐力計算(ルート 3)などで、壊れるまでの耐力を確かめる。</>,
          <>計算書のルートの判定(高さ・剛性率・偏心率・壁の量)が、建物の条件と合っているかを確かめる。一貫計算のソフトの判定の出力と警告も見る。</>,
        ]}
      />
    </Fig>
  );
}

// ======================================================================
/** 図3.2-2: 地震層せん断力係数の分布(屋上をつかんで建物の高さを変える) */
export function AiFig() {
  const [h, setHb] = useState(20);
  const [kind, setKind] = useState<Kind>('RC');
  const [soil, setSoil] = useState<Soil>(2);
  const svg = useRef<SVGSVGElement>(null);
  const q = quake(h, kind, soil);
  const { Z, C0, W } = QUAKE;
  const yg = 340; // 地面
  const ky = 4.5; // 1 m あたり
  const bx = 40;
  const bw = 80;
  const ytop = yg - ky * h;
  const fh = (ky * h) / q.n;
  const cx0 = 200;
  const kc = 520; // Ci 1 あたり
  const setTo = (v: number) => setHb(Math.min(60, Math.max(8, Math.round(v))));
  const top = q.fl[q.n - 1];
  const base = q.fl[0];
  const dh = given(`建物の高さ h = ${h} m`, String.raw`h = ${h}\ \mathrm{m}\ \ (\text{つかんで動かした値})`, `階高 4 m とし、${q.n} 階建てとした。各階の重量は ${t0(W)} kN(例の値)。`);
  const dT: Derivation = { title: `設計用一次固有周期 T = ${tn(q.T)} s`, lines: [String.raw`T = h\,(0.02 + 0.01\,\alpha) = ${h} \times (0.02 + 0.01 \times ${kind === 'S' ? 1 : 0}) = ${tn(q.T)}\ \mathrm{s}`], note: 'α は、建物の高さのうち S 造の部分の割合(RC 造は 0、S 造は 1)。略算の式。' };
  const dRt: Derivation = {
    title: `振動特性係数 Rt = ${tn(q.Rt, 3)}`,
    lines: [
      q.T < q.Tc
        ? String.raw`T = ${tn(q.T)} < T_c = ${q.Tc}\ \Rightarrow\ R_t = 1`
        : q.T < 2 * q.Tc
          ? String.raw`T_c \le T < 2T_c:\ R_t = 1 - 0.2\left(\frac{T}{T_c} - 1\right)^2 = 1 - 0.2\left(\frac{${tn(q.T)}}{${q.Tc}} - 1\right)^2 = ${tn(q.Rt, 3)}`
          : String.raw`2T_c \le T:\ R_t = \frac{1.6\,T_c}{T} = \frac{1.6 \times ${q.Tc}}{${tn(q.T)}} = ${tn(q.Rt, 3)}`,
    ],
    note: `Tc は地盤の種別で決まる周期(第 ${soil} 種地盤で ${q.Tc} s)。建物の周期が長いほど、地震力は小さくなる。`,
  };
  const dAi = (f: (typeof q.fl)[number]): Derivation => ({
    title: `${f.i} 階の Ai = ${tn(f.Ai, 3)}`,
    lines: [String.raw`\alpha_i = \frac{\sum W_i}{\sum W} = \frac{${t0(f.sumW)}}{${t0(W * q.n)}} = ${tn(f.alpha, 3)}`, String.raw`A_i = 1 + \left(\frac{1}{\sqrt{\alpha_i}} - \alpha_i\right)\frac{2T}{1 + 3T} = ${tn(f.Ai, 3)}`],
    note: 'Ai 分布。上の階ほど大きく、建物の周期が長いほど、上の階の割り増しが大きい。',
  });
  const dCi = (f: (typeof q.fl)[number]): Derivation => ({
    title: `${f.i} 階の地震層せん断力係数 Ci = ${tn(f.Ci, 3)}`,
    lines: [String.raw`C_i = Z\,R_t\,A_i\,C_0 = ${Z} \times ${tn(q.Rt, 3)} \times ${tn(f.Ai, 3)} \times ${C0} = ${tn(f.Ci, 3)}`, String.raw`Q_i = C_i \sum W_i = ${tn(f.Ci, 3)} \times ${t0(f.sumW)} = ${t0(f.Q)}\ \mathrm{kN}`],
    note: `Z は地域係数(${Z}、例の値)、C0 は標準せん断力係数(一次設計で ${C0})。Qi は i 階が受け持つ地震力(その階より上の重量 × Ci)。`,
  });
  const dC0 = given(`標準せん断力係数 C0 = ${C0}`, String.raw`C_0 = ${C0}\ \ (\text{一次設計の値})`, '中くらいの地震(一次設計)の値。保有水平耐力の確かめ(二次設計)では 1.0 を使う。');
  return (
    <Fig n="3.2-2" title="地震力の分布: Ci = Z Rt Ai C0 は上の階ほど大きく、建物が高いほど Rt で小さくなる" caption={`各階の重量 ${t0(W)} kN・階高 4 m・地域係数 ${Z} は例の値。地震層せん断力係数の式は、建築基準法施行令 88 条と告示の形(原典での確認はまだ)。棒の長さは Ci に比例。`}>
      <p className="text-[13px] text-ink-dim">建物の屋上の ○ をつかんで上下に動かすと、高さが変わる。構造と地盤も選べる。</p>
      <div className="flex flex-wrap gap-x-4">
        <Seg
          value={kind}
          options={[
            ['RC', 'RC 造'],
            ['S', 'S 造'],
          ]}
          onChange={setKind}
        />
        <Seg
          value={soil}
          options={[
            [1, '第 1 種地盤(硬い)'],
            [2, '第 2 種'],
            [3, '第 3 種(軟らかい)'],
          ]}
          onChange={setSoil}
        />
      </div>
      <svg ref={svg} viewBox="0 18 480 352" className="mt-1 w-full select-none" style={DRAG_SVG_Y} role="group" aria-label="地震層せん断力係数の分布">
        <rect x={10} y={yg} width={460} height={6} fill="#e7e0d4" pointerEvents="none" />
        {/* 建物 */}
        <rect x={bx} y={ytop} width={bw} height={yg - ytop} fill="#e2e8f0" stroke={GRAY} />
        {q.fl.map((f) => (
          <line key={f.i} x1={bx} y1={yg - fh * f.i} x2={bx + bw} y2={yg - fh * f.i} stroke={GRAY} strokeWidth={0.8} />
        ))}
        <DragX svg={svg} axis="y" hit={{ x: bx + bw / 2 - 22, y: ytop - 22, w: 44, h: 44 }} onX={(py) => setTo((yg - py) / ky)} onStep={(dd) => setTo(h + dd)} label="建物の高さ" valueText={`${h} m`}>
          <Grip x={bx + bw / 2} y={ytop} color={VIOLET} r={9} dir="y" />
        </DragX>
        <Val how={dh} x={bx - 30} y={ytop - 28} fontSize={12} fontWeight={700} fill={VIOLET} style={halo}>
          <I id="s_hbld">h</I> = {h} m({q.n} 階)
        </Val>
        {/* Ci の棒 */}
        <line x1={cx0} y1={yg} x2={cx0} y2={Math.min(ytop, 100) - 14} stroke={GRAY} />
        <line x1={cx0 + kc * C0 * q.Rt} y1={yg} x2={cx0 + kc * C0 * q.Rt} y2={Math.min(ytop, 100) - 10} stroke={NAVY} strokeDasharray="4 3" pointerEvents="none" />
        <Val how={dC0} x={cx0 + kc * C0 * q.Rt} y={yg + 18} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={NAVY} style={halo}>
          <Is id="s_Rt" m="R" s="t" /><Is id="s_C0q" m="C" s="0" />
        </Val>
        {q.fl.map((f) => (
          <rect key={f.i} x={cx0} y={yg - fh * f.i + fh * 0.15} width={kc * f.Ci} height={fh * 0.7} fill={ORANGE} fillOpacity={0.7} />
        ))}
        <Val how={dCi(top)} x={cx0 + kc * top.Ci + (kc * top.Ci > 150 ? -6 : 6)} y={yg - fh * (q.n - 0.5) + 4} textAnchor={kc * top.Ci > 150 ? 'end' : 'start'} fontSize={11.5} fontWeight={700} fill={ORANGE} style={halo}>
          {q.n} 階 <Is id="s_Ci" m="C" s="i" />= {tn(top.Ci, 3)}
        </Val>
        <Val how={dCi(base)} x={cx0 + kc * base.Ci + 6} y={yg - fh * 0.5 + 4} fontSize={11.5} fontWeight={700} fill={ORANGE} style={halo}>
          1 階 {tn(base.Ci, 3)}、<Is id="s_Qi" m="Q" s="1" />= {t0(base.Q)} kN
        </Val>
        {/* 周期など */}
        <Val how={dT} x={200} y={40} fontSize={12} fontWeight={700} fill={C.ink}>
          <I id="s_Tbld">T</I> = {tn(q.T)} s
        </Val>
        <Val how={dRt} x={278} y={40} fontSize={12} fontWeight={700} fill={C.ink}>
          <Is id="s_Rt" m="R" s="t" />= {tn(q.Rt, 3)}
        </Val>
        <Val how={dAi(top)} x={360} y={40} fontSize={12} fontWeight={700} fill={C.ink}>
          最上階の <Is id="s_Ai" m="A" s="i" />= {tn(top.Ai, 2)}
        </Val>
      </svg>
      <HowToRead
        items={[
          <>左が建物の立面(階高 4 m)、右の橙の棒が各階の地震層せん断力係数 Ci(長さは Ci に比例)。紺の点線は Ai = 1 のときの値 Rt C0。</>,
          <>Ci は上の階ほど大きい(Ai 分布)。建物を高くすると周期 T が延びて、上の階の割り増しは増えるが、Rt で全体は小さくなる。軟らかい地盤ほど Tc が長く、Rt が下がりにくい。</>,
          <>計算書の地震力の表で、Z・Rt・Ai・C0・各階の重量 Wi が、建物の条件(地域・地盤の種別・高さ・構造)と合っているかを確かめる。</>,
        ]}
      />
    </Fig>
  );
}
