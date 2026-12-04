import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOX, RECEIVED, SITE, SPAN, boxFrame } from './boxcase.ts';
import { ALLOW, FEM_MESH, KV, asOf, crackWidth, effI, effDepthOf, shearStress, STRATA, STRATA_RECV, TEMP, barWeight, bendStress, boxSupport, crackM, excWidth, femOpen, groundMotion, FS_UPLIFT, upliftBackfill, strutBuckle, strutCheck, STRUT_NEED, uplift } from './boxmore.ts';

const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);

test('一般の骨組: 等分布の地盤反力なら B2-3 の骨組と同じ答え', () => {
  const a = boxFrame();
  const b = boxSupport('uniform');
  for (let k = 0; k < 4; k++)
    for (const x of [0, 0.5, 1.2]) {
      near(a.members[k].at(x).M, b.members[k].at(x).M, 1e-6);
      near(a.members[k].at(x).V, b.members[k].at(x).V, 1e-6);
    }
});

test('地盤のばね: 反力の合計 = 荷重の合計、底版の端ほど反力が大きい、固定では底版の曲げがほぼ 0', () => {
  const s = boxSupport('spring');
  const n = s.pressure.length - 1;
  const h = SPAN / n;
  const sum = s.pressure.reduce((a, p, k) => a + p.p * (k === 0 || k === n ? h / 2 : h), 0);
  near(sum, s.ld.total, 1e-6);
  assert.ok(s.pressure[0].p > s.pressure[n / 2].p);
  near(s.members[0].at(0).M, s.members[0].at(SPAN).M, 1e-6);
  const f = boxSupport('fixed');
  assert.ok(Math.abs(f.members[0].at(SPAN / 2).M) < 1);
  assert.ok(s.members[0].at(SPAN / 2).M > 40);
  assert.ok(KV.kv > 13000 && KV.kv < 15000);
});

test('断面の照査: 単鉄筋の応力の式(釣り合い)', () => {
  const r = bendStress(50, 2292, 320);
  // 圧縮の合力 = 引張の合力
  near((r.sc * r.x * 1000) / 2, r.ss * 2292, 1e-6);
  near(ALLOW.sca, 8);
});

test('浮き上がり: 埋め戻しの前・内空が空が最も軽い', () => {
  const a = uplift(true, true).Fs;
  const b = uplift(true, false).Fs;
  const c = uplift(false, false).Fs;
  assert.ok(a > b && b > c);
  assert.ok(c < 1.2 && b > 1.2);
});

test('切梁: 座屈の長さが長いほど許容が下がる。離れ 1.0 m の全長では NG', () => {
  assert.ok(strutCheck(TEMP.lRecv).ok);
  assert.ok(strutCheck(excWidth(TEMP.gapRecv)).ok);
  assert.ok(!strutCheck(excWidth(TEMP.gapNeed)).ok);
});

test('応答変位法: 基盤を深くとると、箱の上下の変位の差が小さく出る', () => {
  const a = groundMotion(STRATA);
  const b = groundMotion(STRATA_RECV);
  near(a.H, 14);
  near(b.H, 20);
  assert.ok(b.du < a.du);
});

test('FEM の模式: 隅の応力は要素を細かくすると増え続け、帯の曲げは一定の値に近づく', () => {
  const f = femOpen();
  const p = f.sizes.map(f.peak);
  const b = f.sizes.map(f.band);
  for (let k = 1; k < 4; k++) assert.ok(p[k] > p[k - 1] * 1.3);
  assert.ok(Math.abs(b[3] - b[2]) < Math.abs(b[1] - b[0]));
  assert.ok(crackM(0.35).Mcr > 38 && crackM(0.35).Mcr < 40);
});

test('鉄筋の数量: 間隔が倍なら本数は約半分', () => {
  const a = barWeight(125);
  const b = barWeight(250);
  assert.equal(a.n, 96);
  assert.equal(b.n, 48);
});

test('開口の帯の曲げ: 地盤のばねの FEM は骨組の目安に合い、底版の下を固定した FEM は目安よりずっと小さい(B3-1)', () => {
  const est = Math.abs(boxFrame({}).members[1].at(femOpen().yEdge).M) * (1 + 0.8 / 2);
  const ok = femOpen('spring').band(FEM_MESH.fixed);
  const bad = femOpen('fixed').band(FEM_MESH.recv);
  assert.ok(Math.abs(ok / est - 1) < 0.05);
  assert.ok(bad / est < 0.2);
});

test('メッシュの収束: 帯の曲げは次数 2 で外挿値に収束し、隅の応力は増え続ける(B3-2)', () => {
  const f = femOpen('spring');
  const [a, b, c] = [100, 50, 25].map((h) => f.band(h));
  near(Math.log2((b - a) / (c - b)), 2, 1e-9);
  near(c + (c - b) / 3, f.bandInf, 1e-9);
  assert.ok(f.peak(25) > f.peak(50) && f.peak(50) > f.peak(100));
});

test('底版の下を固定すると、底版の中央の曲げがほぼ 0 で、地盤の反力に引張が出る(B3-3)', () => {
  const fx = boxSupport('fixed');
  const sp = boxSupport('spring');
  const mid = (r: ReturnType<typeof boxSupport>) => r.members[0].at(SPAN / 2).M;
  assert.ok(Math.abs(mid(fx)) < 1);
  assert.ok(mid(sp) > 45);
  const g = (r: ReturnType<typeof boxSupport>) => r.pressure.map((p) => p.p - r.ld.uBot);
  assert.ok(Math.min(...g(fx)) < 0);
  assert.ok(Math.min(...g(sp)) > 0);
  near(fx.ground, sp.ground, 1e-6);
});

test('ひび割れ: 底版の中央はケース 2 で Mcr を超え、剛性を下げても曲げの変わり方は 1 % 未満(B3-5)', () => {
  const o = { dry: true };
  const m0 = boxSupport('spring', 1, o).members[0].at(SPAN / 2).M;
  assert.ok(m0 > crackM(BOX.tBot).Mcr);
  const e = effI(BOX.tBot, m0, asOf(19, 125), effDepthOf('botIn', BOX.tBot));
  assert.ok(e.r < 1);
  const m1 = boxSupport('spring', 1, o, 24, e.r).members[0].at(SPAN / 2).M;
  assert.ok(m1 < m0 && (m0 - m1) / m0 < 0.01);
  const w = crackWidth(bendStress(m1, asOf(19, 125), effDepthOf('botIn', BOX.tBot)).ss, 50, 125, 19);
  assert.ok(w.w < w.wa);
});

test('切梁: 固有値の倍率は要る値を超えるが、設計曲線では足りず、H-250 で足りる。L/1000 の初期のたわみでも残留応力なしの解析は危険側(B3-6)', () => {
  const l = excWidth(TEMP.gapNeed);
  const b = strutBuckle(l);
  assert.ok(b.fEig > STRUT_NEED && b.fCurve < STRUT_NEED);
  near(strutCheck(l).ratio, STRUT_NEED / b.fCurve, 1e-9);
  assert.ok(strutCheck(l, TEMP.N, TEMP.secFix).ratio < 1);
  const e = b.perryAt((l * 1000) / 1000);
  assert.ok(e.f > b.fCurve && e.f < b.fEig);
  assert.ok(b.perryAt((l * 1000) / 10000).f > e.f);
});

test('地震の時: 離れた柱状図(基盤が深い)では地表の変位は大きいが、箱の上と下の差は小さい(B3-7)', () => {
  const r = groundMotion(STRATA_RECV);
  const f = groundMotion(STRATA);
  assert.ok(r.Ts > f.Ts && r.u0 > f.u0);
  assert.ok(r.du < f.du);
  near(r.du, r.uT - r.uB, 1e-12);
});

test('浮き上がり: 内空の水を数えると重く出る。埋め戻しの前は 1 を下回り、要る厚さまで埋め戻すと目安に届く(B3-8)', () => {
  assert.ok(uplift(true, true).Fs > uplift(true, false).Fs);
  assert.ok(uplift(true, false).Fs >= FS_UPLIFT);
  assert.ok(uplift(false, false).Fs < 1);
  near(uplift(true, false).Fs, uplift(2, false).Fs, 1e-12);
  const h = upliftBackfill();
  assert.ok(h > 0 && h < 2);
  near(uplift(h, false).Fs, FS_UPLIFT, 1e-9);
});

test('検算: 釣り合いは支え方によらず合う。ばねを 0.5〜2 倍に振ると、底版の中央の曲げはわずか、沈下は約 4 倍動く(B3-9)', () => {
  const g = ['uniform', 'fixed', 'spring'].map((m) => boxSupport(m as 'uniform').ground);
  near(g[0], g[1], 1e-6);
  near(g[0], g[2], 1e-6);
  const r = [0.5, 2].map((k) => boxSupport('spring', k, { dry: true }));
  const m = r.map((x) => x.members[0].at(SPAN / 2).M);
  assert.ok((m[0] - m[1]) / m[1] < 0.05);
  assert.ok(r[0].settle! / r[1].settle! > 3.5);
});

test('配筋図の @250 で造ると、受け取った計算書の底版の中の曲げで σs が許容値を超える(B2-5)', () => {
  const bot = boxFrame(RECEIVED).members[0];
  let M = -Infinity;
  for (let i = 0; i <= 400; i++) M = Math.max(M, bot.at((bot.len * i) / 400).M);
  const d = effDepthOf('botIn', BOX.tBot);
  assert.ok(bendStress(M, asOf(19, 125), d).ss <= ALLOW.ssa);
  assert.ok(bendStress(M, asOf(19, 250), d).ss > ALLOW.ssa);
  const fx = boxFrame({ dry: true }).members[0];
  assert.ok(bendStress(fx.at(fx.len / 2).M, asOf(19, SITE.bars.botIn.s), d).ss <= ALLOW.ssa);
});

test('荷重のケース: 水位が低い時は、版の中央の曲げが大きく、隅の曲げが小さい(B2-1)', () => {
  const at = (o: object, name: string, x: 'mid' | 'end') => {
    const m = boxFrame(o).members.find((v) => v.name === name)!;
    return Math.abs(m.at(x === 'mid' ? m.len / 2 : 0).M);
  };
  assert.ok(at({ dry: true }, '頂版', 'mid') > at({}, '頂版', 'mid'));
  assert.ok(at({ dry: true }, '底版', 'mid') > at({}, '底版', 'mid'));
  assert.ok(at({ dry: true }, '底版', 'end') < at({}, '底版', 'end'));
});

test('せん断の照査(B2-4): 受け取った断面力では底版の左のハンチの端で τ > τa、直した断面力ではハンチの端の全部で τ ≤ τa', () => {
  const face = BOX.tWall / 2 + SITE.haunch;
  const d = effDepthOf('botOut', BOX.tBot);
  const tR = shearStress(boxFrame(RECEIVED).members[0].at(face).V, d);
  assert.ok(tR > ALLOW.ta);
  for (const o of [{}, { dry: true }]) {
    const f = boxFrame(o);
    for (const [k, t, fc] of [[0, BOX.tBot, 'botOut'], [2, BOX.tTop, 'topOut']] as const) {
      const m = f.members[k];
      for (const x of [face, m.len - face]) assert.ok(shearStress(m.at(x).V, effDepthOf(fc, t)) <= ALLOW.ta);
    }
  }
});
