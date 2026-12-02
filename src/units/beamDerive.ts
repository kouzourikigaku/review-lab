// 図1-2 の数値(反力・固定端の曲げ・V と M の山・たわみ)の求め方。押すと出るポップアップの中身。
// 数値は beam.ts と同じ式から出し、beamDerive.test.ts で solveBeam の結果と合うことを確かめる。
import type { Derivation } from '../ui/glossary.tsx';
import { cutAt } from './beam.ts';
import type { Load, Support } from './beam.ts';

/** 式の中の数(小数2桁まで、末尾の 0 は省く。負は -) */
export const tn = (v: number, d = 2) => {
  const t = String(Number(Math.abs(v).toFixed(d)));
  return v < -1e-9 && Number(t) !== 0 ? `-${t}` : t;
};
const SUP_NAME: Record<Support, string> = { simple: '単純梁', cantilever: '片持梁', fixed: '両端固定' };

interface Ctx {
  sup: Support;
  load: Load;
  L: number;
  EI: number;
  RA: number;
  RB: number;
  MA: number;
  MB: number;
}

/** 荷重の値(与えた値) */
export function loadDerive(c: Ctx): Derivation {
  if (c.load.kind === 'udl')
    return {
      title: `等分布荷重 w = ${c.load.w} kN/m`,
      lines: [String.raw`w = ${c.load.w}\ \text{kN/m}`, String.raw`w L = ${c.load.w} \times ${c.L} = ${tn(c.load.w * c.L)}\ \text{kN}\ \ (\text{合計})`],
      note: '例として与えた荷重。梁の 1 m ごとに 10 kN が載る。合計は集中荷重の 60 kN と同じにしてあり、載り方の違いだけを比べられる。',
    };
  return {
    title: `集中荷重 P = ${c.load.P} kN`,
    lines: [String.raw`P = ${c.load.P}\ \text{kN},\quad a = ${tn(c.load.a)}\ \text{m}`],
    note: '例として与えた荷重(等分布荷重の合計と同じ 60 kN)。位置 a は、図で動かしている値。',
  };
}

/** 反力 RA・RB と、固定端の曲げ MA・MB(支え方と荷重の 6 通り) */
export function supportDerive(c: Ctx): Derivation {
  const { sup, load, L } = c;
  const name = SUP_NAME[sup];
  if (load.kind === 'udl') {
    const w = load.w;
    if (sup === 'simple')
      return {
        title: `${name}の反力 RA = RB = ${tn(c.RA)} kN`,
        lines: [
          String.raw`\Sigma M = 0\ (\text{B のまわり}):\ R_A \times ${L} = ${tn(w * L)} \times ${tn(L / 2)}`,
          String.raw`R_A = \frac{w L}{2} = \frac{${w} \times ${L}}{2} = ${tn(c.RA)}\ \text{kN}`,
          String.raw`\Sigma F_y = 0:\ R_B = ${tn(w * L)} - ${tn(c.RA)} = ${tn(c.RB)}\ \text{kN}`,
        ],
        note: '等分布荷重は、合計(w × L)が中央に集まった1本の力に置きかえて、B のまわりの回そうとする力のつり合いを書く。左右対称なので、反力は半分ずつ。',
      };
    if (sup === 'cantilever')
      return {
        title: `${name}の反力 RA = ${tn(c.RA)} kN、固定端の曲げ MA = ${tn(c.MA)} kN·m`,
        lines: [
          String.raw`\Sigma F_y = 0:\ R_A = w L = ${w} \times ${L} = ${tn(c.RA)}\ \text{kN}`,
          String.raw`\Sigma M = 0:\ M_A = -\frac{w L^2}{2} = -${tn(w * L)} \times ${tn(L / 2)} = ${tn(c.MA)}\ \text{kN·m}`,
        ],
        note: '支えは左端の固定だけなので、荷重の合計をすべて左端で受ける。固定端の曲げは、荷重の合計 × 左端から合計の位置(中央)までの距離。上側が引張になるので負。',
      };
    return {
      title: `${name}の反力 ${tn(c.RA)} kN、固定端の曲げ ${tn(c.MA)} kN·m`,
      lines: [
        String.raw`R_A = R_B = \frac{w L}{2} = ${tn(c.RA)}\ \text{kN}`,
        String.raw`M_A = M_B = -\frac{w L^2}{12} = -\frac{${w} \times ${L}^2}{12} = ${tn(c.MA)}\ \text{kN·m}`,
      ],
      note: '両端固定の梁は、つり合いの式(3つ)より未知の数(反力2つと固定端の曲げ2つ)が多い(不静定)。両端で梁の傾きが 0 という条件(適合条件)を足して解くと、この式になる。反力は左右対称なので半分ずつ。',
    };
  }
  const { P, a } = load;
  const b = L - a;
  if (sup === 'simple')
    return {
      title: `${name}の反力 RA = ${tn(c.RA)} kN、RB = ${tn(c.RB)} kN`,
      lines: [
        String.raw`\Sigma M = 0\ (\text{B のまわり}):\ R_A \times L = P \times (L - a)`,
        String.raw`R_A = \frac{${P} \times (${L} - ${tn(a)})}{${L}} = ${tn(c.RA)}\ \text{kN}`,
        String.raw`\Sigma F_y = 0:\ R_B = P - R_A = ${P} - ${tn(c.RA)} = ${tn(c.RB)}\ \text{kN}`,
      ],
      note: '荷重に近い支点ほど、多くを受け持つ。B のまわりで、荷重が回そうとする力(P × B までの距離)と、RA が回し返す力(RA × L)がつり合う。',
    };
  if (sup === 'cantilever')
    return {
      title: `${name}の反力 RA = ${tn(c.RA)} kN、固定端の曲げ MA = ${tn(c.MA)} kN·m`,
      lines: [String.raw`\Sigma F_y = 0:\ R_A = P = ${P}\ \text{kN}`, String.raw`\Sigma M = 0:\ M_A = -P a = -${P} \times ${tn(a)} = ${tn(c.MA)}\ \text{kN·m}`],
      note: '荷重をすべて左端の固定で受ける。固定端の曲げは、荷重 × 固定端からの距離。上側が引張になるので負。',
    };
  return {
    title: `${name}の反力と固定端の曲げ`,
    lines: [
      String.raw`M_A = -\frac{P a (L - a)^2}{L^2} = -\frac{${P} \times ${tn(a)} \times ${tn(b)}^2}{${L}^2} = ${tn(c.MA)}\ \text{kN·m}`,
      String.raw`M_B = -\frac{P a^2 (L - a)}{L^2} = -\frac{${P} \times ${tn(a)}^2 \times ${tn(b)}}{${L}^2} = ${tn(c.MB)}\ \text{kN·m}`,
      String.raw`R_A = \frac{P (L - a)^2 (L + 2a)}{L^3} = ${tn(c.RA)}\ \text{kN}`,
      String.raw`R_B = P - R_A = ${tn(c.RB)}\ \text{kN}`,
    ],
    note: '両端固定の梁は不静定で、つり合いの式だけでは決まらない。両端で梁の傾きが 0 という条件(適合条件)を足して解いた結果が、この公式(梁の公式集にある形)。荷重に近い端ほど、固定端の曲げも反力も大きい。',
  };
}

/** 位置 x で切ったときの V と M(切り口より左のつり合い)。V・M の山の値の求め方に使う */
export function cutDerive(c: Ctx, x: number, what: 'V' | 'M', title: string, why: string): Derivation {
  const k = cutAt(c.RA, c.MA, c.load, x);
  const udl = c.load.kind === 'udl';
  const leftLoad = udl ? String.raw`w\,x = ${c.load.kind === 'udl' ? c.load.w : 0} \times ${tn(x)} = ${tn(k.F)}` : k.F > 0 ? String.raw`P = ${tn(k.F)}` : '0';
  const head = c.sup === 'simple' ? '' : 'M_A + ';
  const lines =
    what === 'V'
      ? [String.raw`(\text{左の荷重}) = ${leftLoad}\ \text{kN}`, String.raw`V = R_A - (\text{左の荷重}) = ${tn(c.RA)} - ${tn(k.F)} = ${tn(k.V)}\ \text{kN}`]
      : [
          String.raw`x = ${tn(x)}\ \text{m}:\ (\text{左の荷重}) = ${leftLoad}\ \text{kN}`,
          String.raw`M = ${head}R_A\,x - (\text{左の荷重}) \times (${udl ? 'x/2' : 'x - a'})`,
          String.raw`= ${c.sup === 'simple' ? '' : `${tn(c.MA)} + `}${tn(c.RA)} \times ${tn(x)}${k.F > 0 ? String.raw` - ${tn(k.F)} \times ${tn(k.e)}` : ''} = ${tn(k.M)}\ \text{kN·m}`,
        ];
  return { title, lines, note: `${why}切り口より左の部分だけで力を足す(図の下の式と同じ求め方)。` };
}

/** 最大たわみ(公式)。値は m */
export function deflection(c: Ctx): { value: number; how: Derivation } {
  const { sup, load, L, EI } = c;
  const E = '2.0 \\times 10^4';
  const mm = (v: number) => String.raw`= ${tn(v * 1000, 1)}\ \text{mm}`;
  const ttl = (v: number) => `${SUP_NAME[sup]}の最大たわみ ${tn(v * 1000, 1)} mm`;
  const note = '梁の公式集にある式。曲げモーメント図を EI で割った曲率を、端の条件(支点で たわみ 0、固定端で傾き 0)に合わせて2回積分すると得られる。図の曲線は、同じことを数値で積分して描いた。';
  if (load.kind === 'udl') {
    const w = load.w;
    const [k, txt] = sup === 'simple' ? [5 / 384, String.raw`\frac{5 w L^4}{384 EI}`] : sup === 'cantilever' ? [1 / 8, String.raw`\frac{w L^4}{8 EI}`] : [1 / 384, String.raw`\frac{w L^4}{384 EI}`];
    const v = (k * w * L ** 4) / EI;
    const num = sup === 'simple' ? String.raw`\frac{5 \times ${w} \times ${L}^4}{384 \times ${E}}` : sup === 'cantilever' ? String.raw`\frac{${w} \times ${L}^4}{8 \times ${E}}` : String.raw`\frac{${w} \times ${L}^4}{384 \times ${E}}`;
    return { value: v, how: { title: ttl(v), lines: [String.raw`\delta = ${txt}`, String.raw`= ${num} = ${tn(v, 5)}\ \text{m}`, mm(v)], note: `${sup === 'cantilever' ? '最大は先端。' : '最大は中央。'}${note}` } };
  }
  const { P, a } = load;
  const b = L - a;
  if (sup === 'cantilever') {
    const v = (P * a * a * (3 * L - a)) / (6 * EI);
    return {
      value: v,
      how: { title: ttl(v), lines: [String.raw`\delta = \frac{P a^2 (3L - a)}{6 EI}`, String.raw`= \frac{${P} \times ${tn(a)}^2 \times (3 \times ${L} - ${tn(a)})}{6 \times ${E}} = ${tn(v, 5)}\ \text{m}`, mm(v)], note: `最大は先端(荷重より先は、まっすぐ傾いたまま伸びる)。${note}` },
    };
  }
  if (sup === 'simple') {
    const s = Math.min(a, b);
    const v = (P * s * (L * L - s * s) ** 1.5) / (9 * Math.sqrt(3) * L * EI);
    const sym = a >= b ? '(L - a)' : 'a';
    const sym2 = a >= b ? '(L - a)^2' : 'a^2';
    return {
      value: v,
      how: {
        title: ttl(v),
        lines: [String.raw`\delta = \frac{P ${sym} \{L^2 - ${sym2}\}^{3/2}}{9\sqrt{3}\,L\,EI}`, String.raw`= \frac{${P} \times ${tn(s)} \times (${L}^2 - ${tn(s)}^2)^{3/2}}{9\sqrt{3} \times ${L} \times ${E}} = ${tn(v, 5)}\ \text{m}`, mm(v)],
        note: `最大になる位置は荷重の真下ではなく、荷重から見て長い方の区間に少しずれる(荷重が中央なら中央)。式の ${a >= b ? 'L − a' : 'a'} は、荷重から近い方の支点までの距離。${note}`,
      },
    };
  }
  const lg = Math.max(a, b);
  const sh = Math.min(a, b);
  const v = (2 * P * lg ** 3 * sh ** 2) / (3 * EI * (3 * lg + sh) ** 2);
  const txt = a >= b ? String.raw`\frac{2 P a^3 (L - a)^2}{3 EI (L + 2a)^2}` : String.raw`\frac{2 P (L - a)^3 a^2}{3 EI (3L - 2a)^2}`;
  return {
    value: v,
    how: {
      title: ttl(v),
      lines: [String.raw`\delta = ${txt}`, String.raw`= \frac{2 \times ${P} \times ${tn(lg)}^3 \times ${tn(sh)}^2}{3 \times ${E} \times (3 \times ${tn(lg)} + ${tn(sh)})^2} = ${tn(v, 5)}\ \text{m}`, mm(v)],
      note: `最大になる位置は荷重の真下ではなく、荷重から見て長い方の区間に少しずれる(荷重が中央なら中央)。${note}`,
    },
  };
}
