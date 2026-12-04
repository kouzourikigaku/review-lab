// 試作「決める練習」(#T)の場面の判断が、計算と合っているか
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALLOW, FS_UPLIFT, T1, T3, T4, T5, T6, T7, T8, T9, T11, T12, T13, T14 } from '../trial/calc.ts';

const allOk = (rows: { ss: number; sc: number; tau: number }[]) =>
  rows.every((r) => r.ss <= ALLOW.ssa && r.sc <= ALLOW.sca && r.tau <= ALLOW.ta);

test('T1: 地下水があると横の圧力が大きく、無いと底版の中央の曲げが大きい(両方のケースが要る)', () => {
  assert.ok(T1.pBotWet > T1.pBotDry * 1.3);
  assert.ok(T1.midDry > T1.midWet * 1.05);
  assert.ok(Math.abs(T1.endWet) > Math.abs(T1.endDry));
});

test('T3: 活荷重を入れると荷重は 2 割増えるが、頂版の鉄筋の応力は許容値の半分以下。両端 + 中央 = wL²/8', () => {
  assert.ok(T3.loadRatio > 1.2 && T3.loadRatio < 1.25);
  assert.ok(T3.ssOk <= ALLOW.ssa / 2);
  assert.ok(Math.abs(Math.abs(T3.endOk) + T3.midOk - T3.wl8) < 0.01);
});

test('T4: 受け取った計算書は左右の隅の曲げが違い、NG が出る。正しく解けば今の鉄筋で全部 OK', () => {
  assert.ok(Math.sign(T4.cRecv.BL) !== Math.sign(T4.cRecv.BR));
  assert.ok(Math.abs(T4.cOk.BL - T4.cOk.BR) < 1e-6);
  assert.ok(T4.ngRecv.length >= 1);
  assert.ok(allOk(T4.rowsOk));
  assert.ok(T4.flip.length >= 1);
});

test('T5: 第 2 回の照査は全部 OK で、余裕がいちばん小さいのは底版の端のせん断', () => {
  assert.ok(allOk(T5.rows));
  assert.equal(T5.w.all.kind, 'tau');
  assert.equal(T5.rows[T5.w.all.i].name, '底版');
  assert.ok(T5.w.ss.ratio < 0.5);
});

test('T6: @250 は強さは足りるが、ひび割れ幅が許容を超える。@200 も超える。@125 は足りる', () => {
  assert.ok(T6.s250.ss <= ALLOW.ssa);
  assert.ok(T6.s250.w > T6.s250.wa);
  assert.ok(T6.s200.w > T6.s200.wa);
  assert.ok(T6.s125.w <= T6.s125.wa);
});

test('T7: 底版の下を固定すると中央の曲げはほぼ 0、ばねなら骨組とほぼ同じ', () => {
  assert.ok(Math.abs(T7.fixed.mid) < 1);
  assert.ok(T7.diff < 0.05);
  // 支え方が違っても、支えが押し返す力の合計は同じ。固定では真ん中が下向き(地盤が引っ張る)
  for (const m of [T7.fixed, T7.spring, T7.uni]) assert.ok(Math.abs(2 * m.fEnd + m.fMid - m.total) < 0.5);
  assert.ok(T7.fixed.fMid < 0 && T7.spring.fMid > 0);
  // 受注者の案(D13@250)は、ばねの曲げで許容を超える
  assert.ok(T7.plan.ss > ALLOW.ssa);
});

test('T8: 開口の隅の応力は要素を細かくするほど増え、横の帯の曲げは一定に近づく', () => {
  for (let i = 1; i < T8.peaks.length; i++) assert.ok(T8.peaks[i].v > T8.peaks[i - 1].v * 1.3);
  const n = T8.bands.length;
  assert.ok(Math.abs(T8.bands[n - 1].v - T8.bands[n - 2].v) / T8.bands[n - 1].v < 0.01);
  assert.ok(T8.bandSs <= ALLOW.ssa);
});

test('T9: 遠い柱状図は地表の揺れが大きいが、箱の上下の差は箱の位置の柱状図の方が大きい', () => {
  assert.ok(T9.far.u0 > T9.site.u0);
  assert.ok(T9.ratio > 1.3);
});

test('T11: 固有値の倍率は足りるが、設計曲線では足りない。H-250 なら足りる', () => {
  assert.ok(T11.fEig >= T11.need);
  assert.ok(T11.fCurve < T11.need);
  assert.ok(T11.ratio > 1 && T11.ratioFix <= 1);
});

test('T12: 完成時は浮かないが、埋め戻しの前は浮く。0.74 m 埋めれば 1.2', () => {
  assert.ok(T12.done.Fs >= FS_UPLIFT && T12.open.Fs < FS_UPLIFT);
  assert.ok(Math.abs(T12.atHb.Fs - FS_UPLIFT) < 1e-6);
});

test('T13: 水位が 0.5 m 高くても強さと完成時は足りるが、排水を止める埋め戻しは厚くなる', () => {
  assert.ok(T13.found.tau.ratio < 1);
  assert.ok(T13.found.done.Fs >= FS_UPLIFT && T13.top.done.Fs >= FS_UPLIFT);
  assert.ok(T13.found.hb > T13.plan.hb + 0.2);
  assert.ok(T13.oldStop.Fs < FS_UPLIFT);
});

test('T14: 第 3 回は水が無いケースが抜けて底版の中央が小さく、排水の停止が古い水位のまま', () => {
  assert.ok(T14.rowsRecv[T14.iMid].M < T14.rowsOk[T14.iMid].M);
  assert.ok(T14.atOld.Fs < FS_UPLIFT);
  assert.ok(allOk(T14.rowsOk));
});
