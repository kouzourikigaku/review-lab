import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HGT, RECEIVED, SPAN, boxFrame, boxLoads, frame, memberPeaks, sidePressure } from './boxcase.ts';

const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);

test('骨組の解き方: 正方形・同じ厚さ・四方から同じ圧力なら、隅は −wL²/12、中央は wL²/24', () => {
  const w = 50;
  const r = frame({ L: 3, H: 3, tTop: 0.3, tWall: 0.3, tBot: 0.3, top: w, bot: w, pTop: w, pBot: w, pRight: 1, selfWall: 0 });
  for (const m of r.members) {
    const p = memberPeaks(m);
    near(p.Mi, (-w * 9) / 12, 1e-6);
    near(p.Mj, (-w * 9) / 12, 1e-6);
    near(m.at(1.5).M, (w * 9) / 24, 1e-6);
  }
  near(r.R.H0, 0, 1e-6);
  near(r.R.V0, 0, 1e-6);
  near(r.R.V1, 0, 1e-6);
});

test('ボックスカルバート: 荷重と反力が釣り合い、左右対称で、隅の曲げがつながる', () => {
  const ld = boxLoads();
  // 地下水位 GL−1.5 m: 頂版の上の土 = 18 × 1.5 + 19 × 0.5、横は K0 × 有効応力 + 水圧
  near(ld.top, 10 + 18 * 1.5 + 19 * 0.5 + 24.5 * 0.35);
  near(ld.pTop, 0.5 * (10 + 27 + 9.2 * 0.675) + 9.8 * 0.675);
  near(ld.pBot, 0.5 * (10 + 27 + 9.2 * 3.55) + 9.8 * 3.55);
  // 地下水を考えない計算書の値(0.5 ×(10 + 18 × 2.175)など)
  const dry = boxLoads({ dry: true });
  near(dry.top, 54.575);
  near(dry.pTop, 24.575);
  near(dry.pBot, 50.45);
  near(ld.react * SPAN, ld.total);
  const r = boxFrame();
  near(r.R.H0, 0, 1e-6);
  near(r.R.V0, 0, 1e-6);
  near(r.R.V1, 0, 1e-6);
  const [bot, right, top, left] = r.members;
  // 隅で、部材の端の曲げが等しい(つながっている)
  near(bot.at(bot.len).M, right.at(0).M, 1e-6);
  near(right.at(right.len).M, top.at(0).M, 1e-6);
  near(top.at(top.len).M, left.at(0).M, 1e-6);
  near(left.at(left.len).M, bot.at(0).M, 1e-6);
  // 左右対称
  near(right.at(0.7).M, left.at(HGT - 0.7).M, 1e-6);
  near(memberPeaks(top).xMax, SPAN / 2, SPAN / 200 + 1e-9);
  // 頂版の中央のせん断は 0、端のせん断は wL/2
  near(top.at(SPAN / 2).V, 0, 1e-6);
  near(Math.abs(top.at(0).V), (ld.top * SPAN) / 2, 1e-6);
});

test('ボックスカルバート: 仕込んだ誤りは、仮の支点の反力・左右の非対称として出る', () => {
  const live = boxFrame({ live: true });
  near(Math.abs(live.R.V0 + live.R.V1), 10 * SPAN, 1e-6);
  const side = boxFrame({ side: true });
  const ld = boxLoads({ side: true });
  near(Math.abs(side.R.H0), (ld.pTop + ld.pBot) * HGT, 1e-6);
  const [, right, , left] = side.members;
  assert.ok(Math.abs(right.at(1).M - left.at(HGT - 1).M) > 5);
  const thick = boxFrame({ thick: true });
  near(thick.R.H0, 0, 1e-6);
});

test('受け取った計算書(誤り全部): 鉛直の差 = 活荷重、水平の差 = 地下水なしの片側の土圧の 2 倍', () => {
  const r = boxFrame(RECEIVED);
  near(Math.abs(r.R.V0 + r.R.V1), 10 * SPAN, 1e-6);
  const d = boxLoads({ dry: true });
  near(Math.abs(r.R.H0), (d.pTop + d.pBot) * HGT, 1e-6);
});

test('横の圧力: 地下水位より上は水圧なし、下は水圧を K0 を掛けずに足す', () => {
  const a = sidePressure(1.0);
  near(a.u, 0);
  near(a.p, 0.5 * (10 + 18));
  const b = sidePressure(3.5);
  near(b.u, 9.8 * 2);
  near(b.pe, 0.5 * (10 + 18 * 1.5 + 9.2 * 2));
});
