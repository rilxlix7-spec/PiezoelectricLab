// Engine regression tests against the reference thesis (Tables 5-1 … 5-4)
const test = require('node:test');
const assert = require('node:assert');
const E = require('../public/js/engine.js');
const REF = require('../public/data/reference.js');
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: got ${a}, expected ${b} ±${tol}`);

test('section constants (thesis §4.3.2)', () => {
  const c = E.createModel().constants;
  close(c.YI, 0.4576, 1e-4, 'YI_eq'); close(c.m, 0.1625, 1e-9, 'm_eq');
  close(c.Me, -3.4453e-4, 1e-8, 'Me'); close(c.Cp, 6.5888e-7, 1e-11, 'Cp');
});
test('natural frequencies (Table 5-1)', () => {
  const m = E.createModel().modal(4);
  REF.modal.forEach((r, i) => close(m[i].f, r.matlab, 0.006, 'f' + r.mode));
});
test('operating point 25 Hz / 8 kΩ (Table 5-2)', () => {
  const r = E.createModel().at(25), o = REF.operating;
  close(r.wtip * 1e3, o.wtip.matlab, 6e-5, 'wtip'); close(r.Vpeak, o.Vpeak.matlab, 6e-5, 'Vpeak');
  close(r.Vrms, o.Vrms.matlab, 6e-5, 'Vrms'); close(r.P * 1e6, o.P.matlab, 6e-3, 'P');
});
test('parametric study (Table 5-4)', () => {
  const map = { tp: v => ({ tp: v * 1e-3 }), ts: v => ({ ts: v * 1e-3 }), b: v => ({ b: v * 1e-3 }), f: v => ({ f: v }) };
  for (const [k, list] of Object.entries(REF.parametric)) for (const row of list) {
    const p = map[k](row.v), m = E.createModel(p), r = m.at(m.params.f);
    close(r.wtip * 1e3, row.wtip, 6e-5, `${k}=${row.v} wtip`); close(r.Vpeak, row.Vpeak, 6e-5, `${k}=${row.v} Vpeak`);
    close(r.P * 1e6, row.P, 0.011, `${k}=${row.v} P`); close(r.powerDensity * 1e6, row.pd, 0.011, `${k}=${row.v} pd`);
  }
});
test('first resonance peak (Fig. 5-2)', () => {
  const sw = E.createModel().sweepFrequency(1, 2000, 10000).filter(s => s.f <= 100);
  const b = sw.reduce((a, c) => c.P > a.P ? c : a);
  close(b.f, 41.18, 0.01, 'f_res'); close(b.wtip * 1e3, 85.20, 0.01, 'wtip'); close(b.Vpeak, 333.17, 0.01, 'V'); close(b.P, 6.94, 0.005, 'P');
});
test('single-mode model (Table 5-3)', () => {
  for (const row of REF.mode1) {
    const m = E.createModel({ tp: row.tp * 1e-3 }); let best = { P: 0 };
    for (let i = 0; i <= 5000; i++) { const x = m.mode1At(20 + 50 * i / 5000); if (x.P > best.P) best = x; }
    close(best.f, row.fres, 0.006, 'fres'); close(best.Vpeak, row.Vpeak, 0.006, 'V'); close(best.P, row.P, 0.006, 'P');
  }
});
test('validation rejects bad input', () => {
  assert.throws(() => E.createModel({ L: -1 }), /outside the supported range/);
  assert.throws(() => E.createModel({ d31: 0 }), /non-zero/);
  assert.throws(() => E.createModel({ f: NaN }), /finite/);
});
