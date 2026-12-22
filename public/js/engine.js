/*!
 * PiezoLab calculation engine
 * --------------------------------------------------------------------------
 * A faithful JavaScript port of the 1D Galerkin finite-element model of a
 * parallel-connected PZT/Al/PZT bimorph cantilever under harmonic base
 * excitation, as derived in the reference graduation project:
 *
 *   "Vibrational Energy Harvesting Using Piezoelectric Materials: Analysis of
 *    an Aluminum Cantilever Beam with Two PZT-5H Layers" (Imtenan Ibrahim
 *    Muftah Qraifa, supervised by Eng. Alqasim Kamour, 2026), Ch. 3–4 and
 *    Appendix A (Modal_FRF.m, Fixed_25Hz.m, Mode1_Load.m, Parametric_25Hz.m).
 *
 * Equations used (thesis notation):
 *   YI_eq = b [ Ys ts^3/12 + Yp tp (4tp^2 + 6 tp ts + 3 ts^2)/6 ]
 *   m_eq  = rho_s b ts + 2 rho_p b tp
 *   M_e   = Yp d31 b (tp + ts)               (piezoelectric moment coefficient)
 *   C_p   = 2 eps33_bar b L / tp             (parallel connection)
 *   [k_e] = YI/l^3 [12 6l -12 6l; 6l 4l^2 -6l 2l^2; ...]   (Hermite cubic)
 *   [m_e] = m l/420 [156 22l 54 -13l; ...]
 *   {theta_e} = M_e [0 -1 0 1]^T
 *   [ K - w^2 M      Theta        ] {U}   {F}
 *   [ j w Theta^T    j w Cp + 1/R ] {V} = {0}
 *   BCs: w1 = w_base, theta1 = 0 (prescribed base motion, F = F - K(:,1) w_base)
 *   Outputs: w_tip = |w_{n+1}|, V_peak = |V|, V_rms = V_peak/sqrt2,
 *            P_avg = V_rms^2 / R
 *
 * The only addition beyond the thesis is an OPTIONAL Rayleigh damping matrix
 * C = alpha M + beta K (default 0 = thesis model, undamped). The thesis lists
 * mechanical damping as recommended future work (§6.4). It is off by default.
 *
 * Works in browsers (window.PiezoEngine) and Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PiezoEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const EPS0 = 8.854e-12;

  /* Reference model, thesis Table 4-1 / Appendix A. eps33 per Appendix A:
     eps_33 = 1433.6*eps0 + ((-6.62281)^2 + 23.2403^2)/63e9 = 2.1963e-8 F/m */
  const THESIS_EPS33 = 1433.6 * EPS0 + ((-6.62281) ** 2 + 23.2403 ** 2) / 63e9;

  const DEFAULTS = Object.freeze({
    L: 0.15,          // m   total beam length
    b: 0.025,         // m   width
    ts: 1.0e-3,       // m   aluminium substrate thickness
    tp: 0.25e-3,      // m   single PZT layer thickness
    Ys: 70e9,         // Pa  substrate Young's modulus
    rhos: 2700,       // kg/m3
    Yp: 63e9,         // Pa  piezo Young's modulus
    rhop: 7600,       // kg/m3
    d31: -175e-12,    // C/N
    eps33: THESIS_EPS33, // F/m effective 1D permittivity
    RL: 8000,         // ohm
    wbase: 1.0e-3,    // m   base displacement amplitude
    f: 25,            // Hz  excitation frequency
    n: 50,            // elements
    alpha: 0,         // 1/s Rayleigh mass coefficient (extension, default off)
    beta: 0           // s   Rayleigh stiffness coefficient (extension, default off)
  });

  /* Material presets. PZT-5H & Al-1050 = thesis inputs (Table 2-4 / 4-1).
     Others are indicative literature values, flagged as not validated by
     the reference project. eps33 for those uses the standard 1D plane-stress
     reduction eps33_bar = eps33^T - d31^2 * Yp. */
  const MATERIALS = {
    piezo: {
      'PZT-5H': { Yp: 63e9, rhop: 7600, d31: -175e-12, eps33: THESIS_EPS33, source: 'thesis',
        note: 'Reference project inputs (Table 2-4, Table 4-1, Appendix A).' },
      'PZT-5A': { Yp: 1 / 16.4e-12, rhop: 7750, d31: -171e-12,
        eps33: 1700 * EPS0 - (171e-12) ** 2 / 16.4e-12, source: 'literature',
        note: 'Indicative literature values: s11E = 16.4e-12 m²/N, d31 = −171 pC/N, ρ = 7750 kg/m³, ε33T/ε0 = 1700 (Erturk & Inman, 2011). Not validated in the reference project.' },
      'PVDF': { Yp: 3e9, rhop: 1780, d31: 21e-12,
        eps33: 10 * EPS0 - (21e-12) ** 2 * 3e9, source: 'literature',
        note: 'Indicative polymer values: d31 ≈ 21 pC/N and εr ≈ 10 (thesis Table 2-2), ρ = 1780 kg/m³, Y ≈ 2–4 GPa (3 GPa used). Not validated in the reference project.' }
    },
    substrate: {
      'Aluminium 1050': { Ys: 70e9, rhos: 2700, source: 'thesis', note: 'Reference project inputs (Table 2-4).' }
    }
  };

  /* Validation limits (meaningful error messages for UI/API) */
  const LIMITS = {
    L: [0.01, 1.0, 'm'], b: [0.002, 0.2, 'm'], ts: [0.05e-3, 10e-3, 'm'], tp: [0.02e-3, 5e-3, 'm'],
    Ys: [1e8, 500e9, 'Pa'], rhos: [100, 25000, 'kg/m³'], Yp: [1e8, 500e9, 'Pa'], rhop: [100, 25000, 'kg/m³'],
    d31: [-1e-9, 1e-9, 'C/N'], eps33: [1e-12, 1e-6, 'F/m'], RL: [1, 1e9, 'Ω'], wbase: [1e-7, 0.05, 'm'],
    f: [0.1, 5000, 'Hz'], n: [4, 200, '–'], alpha: [0, 1000, '1/s'], beta: [0, 1e-2, 's']
  };

  function validate(p) {
    const errors = [];
    for (const k of Object.keys(LIMITS)) {
      const v = p[k];
      const [lo, hi, u] = LIMITS[k];
      if (typeof v !== 'number' || !isFinite(v)) { errors.push({ field: k, message: `${k} must be a finite number` }); continue; }
      if (v < lo || v > hi) errors.push({ field: k, message: `${k} = ${v} ${u} is outside the supported range [${lo}, ${hi}] ${u}` });
    }
    if (p.d31 === 0) errors.push({ field: 'd31', message: 'd31 must be non-zero (no electromechanical coupling otherwise)' });
    if (!Number.isInteger(p.n)) errors.push({ field: 'n', message: 'n (number of elements) must be an integer' });
    return errors;
  }

  function params(over) {
    const p = Object.assign({}, DEFAULTS, over || {});
    const errs = validate(p);
    if (errs.length) { const e = new Error(errs.map(x => x.message).join('; ')); e.details = errs; throw e; }
    return p;
  }

  /* Equivalent section constants, thesis §4.3.2 */
  function constants(p) {
    const { b, ts, tp, Ys, Yp, rhos, rhop, d31, eps33, L } = p;
    const YI = b * (Ys * ts ** 3 / 12 + Yp * tp * (4 * tp ** 2 + 6 * tp * ts + 3 * ts ** 2) / 6);
    const m = rhos * b * ts + 2 * rhop * b * tp;
    const Me = Yp * d31 * b * (tp + ts);
    const Cp = 2 * (eps33 * b * L / tp);
    return { YI, m, Me, Cp };
  }

  /* Assemble global K, M (dense, ndof x ndof) and Theta vector */
  function assemble(p, c) {
    const n = p.n, l = p.L / n, ndof = 2 * (n + 1);
    const K = new Float64Array(ndof * ndof), M = new Float64Array(ndof * ndof), Th = new Float64Array(ndof);
    const kf = c.YI / l ** 3, mf = c.m * l / 420;
    const ke = [12, 6 * l, -12, 6 * l, 6 * l, 4 * l * l, -6 * l, 2 * l * l, -12, -6 * l, 12, -6 * l, 6 * l, 2 * l * l, -6 * l, 4 * l * l];
    const me = [156, 22 * l, 54, -13 * l, 22 * l, 4 * l * l, 13 * l, -3 * l * l, 54, 13 * l, 156, -22 * l, -13 * l, -3 * l * l, -22 * l, 4 * l * l];
    const th = [0, -1, 0, 1];
    for (let e = 0; e < n; e++) {
      const o = 2 * e;
      for (let i = 0; i < 4; i++) {
        Th[o + i] += c.Me * th[i];
        for (let j = 0; j < 4; j++) {
          K[(o + i) * ndof + o + j] += kf * ke[i * 4 + j];
          M[(o + i) * ndof + o + j] += mf * me[i * 4 + j];
        }
      }
    }
    return { K, M, Th, ndof, l };
  }

  /* Complex band LU with partial pivoting; solves A x = B for several RHS.
     A given as (re, im) dense row-major n x n with lower bandwidth kl, upper ku. */
  function bandSolve(n, Are, Aim, kl, ku, rhs) {
    const R = rhs.map(r => ({ re: Float64Array.from(r.re), im: Float64Array.from(r.im) }));
    const kuu = kl + ku;
    for (let k = 0; k < n; k++) {
      const rmax = Math.min(n - 1, k + kl);
      let piv = k, best = -1;
      for (let i = k; i <= rmax; i++) {
        const a = Are[i * n + k], b = Aim[i * n + k], m = a * a + b * b;
        if (m > best) { best = m; piv = i; }
      }
      if (best === 0) throw new Error('Singular system (excitation exactly at an undamped resonance?)');
      const cmax = Math.min(n - 1, k + kuu);
      if (piv !== k) {
        for (let j = k; j <= cmax; j++) {
          let t = Are[k * n + j]; Are[k * n + j] = Are[piv * n + j]; Are[piv * n + j] = t;
          t = Aim[k * n + j]; Aim[k * n + j] = Aim[piv * n + j]; Aim[piv * n + j] = t;
        }
        for (const r of R) {
          let t = r.re[k]; r.re[k] = r.re[piv]; r.re[piv] = t;
          t = r.im[k]; r.im[k] = r.im[piv]; r.im[piv] = t;
        }
      }
      const pr = Are[k * n + k], pi = Aim[k * n + k], pd = pr * pr + pi * pi;
      for (let i = k + 1; i <= rmax; i++) {
        const ar = Are[i * n + k], ai = Aim[i * n + k];
        if (ar === 0 && ai === 0) continue;
        const fr = (ar * pr + ai * pi) / pd, fi = (ai * pr - ar * pi) / pd;
        for (let j = k; j <= cmax; j++) {
          const br = Are[k * n + j], bi = Aim[k * n + j];
          Are[i * n + j] -= fr * br - fi * bi;
          Aim[i * n + j] -= fr * bi + fi * br;
        }
        for (const r of R) {
          const br = r.re[k], bi = r.im[k];
          r.re[i] -= fr * br - fi * bi;
          r.im[i] -= fr * bi + fi * br;
        }
      }
    }
    for (const r of R) {
      for (let i = n - 1; i >= 0; i--) {
        let sr = r.re[i], si = r.im[i];
        const cmax = Math.min(n - 1, i + kuu);
        for (let j = i + 1; j <= cmax; j++) {
          const ar = Are[i * n + j], ai = Aim[i * n + j];
          sr -= ar * r.re[j] - ai * r.im[j];
          si -= ar * r.im[j] + ai * r.re[j];
        }
        const dr = Are[i * n + i], di = Aim[i * n + i], dd = dr * dr + di * di;
        r.re[i] = (sr * dr + si * di) / dd;
        r.im[i] = (si * dr - sr * di) / dd;
      }
    }
    return R;
  }

  /* Model object: assemble once, evaluate many frequencies/loads cheaply */
  function createModel(over) {
    const p = params(over);
    const c = constants(p);
    const A = assemble(p, c);
    const { K, M, Th, ndof } = A;
    const nf = ndof - 2; // free DOFs 2..ndof-1 (0-based)

    function solve(f, RL) {
      RL = RL == null ? p.RL : RL;
      const w = 2 * Math.PI * f;
      const Are = new Float64Array(nf * nf), Aim = new Float64Array(nf * nf);
      const Fre = new Float64Array(nf), Fim = new Float64Array(nf);
      const Tre = new Float64Array(nf), Tim = new Float64Array(nf);
      for (let i = 0; i < nf; i++) {
        const gi = i + 2;
        const jlo = Math.max(0, i - 3), jhi = Math.min(nf - 1, i + 3);
        for (let j = jlo; j <= jhi; j++) {
          const gj = j + 2, kk = K[gi * ndof + gj], mm = M[gi * ndof + gj];
          Are[i * nf + j] = kk - w * w * mm;
          Aim[i * nf + j] = w * (p.alpha * mm + p.beta * kk);
        }
        // F = -D(:,0) * wbase  (column of base displacement DOF)
        const k0 = K[gi * ndof], m0 = M[gi * ndof];
        Fre[i] = -(k0 - w * w * m0) * p.wbase;
        Fim[i] = -(w * (p.alpha * m0 + p.beta * k0)) * p.wbase;
        Tre[i] = Th[gi];
      }
      const [a, cvec] = bandSolve(nf, Are, Aim, 3, 3, [{ re: Fre, im: Fim }, { re: Tre, im: Tim }]);
      // electrical row: j w Th^T U + j w Th0*wbase + Y V = 0 ; U = a - c V
      let tar = Th[0] * p.wbase, tai = 0, tcr = 0, tci = 0;
      for (let i = 0; i < nf; i++) { tar += Tre[i] * a.re[i]; tai += Tre[i] * a.im[i]; tcr += Tre[i] * cvec.re[i]; tci += Tre[i] * cvec.im[i]; }
      // numerator = -j w (tar + j tai) = w*tai - j w tar
      const nr = w * tai, ni = -w * tar;
      // denominator = Y - j w (tcr + j tci) = (1/R + w tci) + j (w Cp - w tcr)
      const dr = 1 / RL + w * tci, di = w * c.Cp - w * tcr, dd = dr * dr + di * di;
      const Vr = (nr * dr + ni * di) / dd, Vi = (ni * dr - nr * di) / dd;
      // displacement vector incl. base DOFs
      const Ure = new Float64Array(ndof), Uim = new Float64Array(ndof);
      Ure[0] = p.wbase; Ure[1] = 0;
      for (let i = 0; i < nf; i++) {
        Ure[i + 2] = a.re[i] - (cvec.re[i] * Vr - cvec.im[i] * Vi);
        Uim[i + 2] = a.im[i] - (cvec.re[i] * Vi + cvec.im[i] * Vr);
      }
      return { f, RL, Vr, Vi, Ure, Uim };
    }

    function metrics(s) {
      const tipR = s.Ure[ndof - 2], tipI = s.Uim[ndof - 2];
      const Vpeak = Math.hypot(s.Vr, s.Vi), Vrms = Vpeak / Math.SQRT2;
      const P = Vrms * Vrms / s.RL;
      const vol = 2 * p.b * p.L * p.tp; // m3 of piezo
      return {
        f: s.f, RL: s.RL,
        wtip: Math.hypot(tipR, tipI),
        wrel: Math.hypot(tipR, tipI) - p.wbase,   // thesis: w_tip - w_base
        Vpeak, Vrms, P,
        Ipeak: Vpeak / s.RL,
        E3: Vpeak / p.tp,                       // V/m
        powerDensity: P / (vol * 1e6),          // W/cm3
        phaseV: Math.atan2(s.Vi, s.Vr)
      };
    }

    function at(f, RL) { const s = solve(f, RL); return Object.assign(metrics(s), { _s: s }); }

    function shape(s, npts) {
      // returns x, |w|, Re w, Im w at nodes
      const n = p.n, out = { x: [], re: [], im: [], mag: [] };
      for (let i = 0; i <= n; i++) {
        out.x.push(i * p.L / n);
        out.re.push(s.Ure[2 * i]); out.im.push(s.Uim[2 * i]);
        out.mag.push(Math.hypot(s.Ure[2 * i], s.Uim[2 * i]));
      }
      return out;
    }

    function sweepFrequency(f0, f1, N, RL) {
      const res = [];
      for (let i = 0; i < N; i++) {
        const f = f0 + (f1 - f0) * i / (N - 1);
        try { res.push(metrics(solve(f, RL))); } catch (e) { res.push({ f, wtip: NaN, Vpeak: NaN, Vrms: NaN, P: NaN }); }
      }
      return res;
    }

    function sweepLoad(f, R0, R1, N) {
      const res = [], l0 = Math.log10(R0), l1 = Math.log10(R1);
      for (let i = 0; i < N; i++) res.push(metrics(solve(f, 10 ** (l0 + (l1 - l0) * i / (N - 1)))));
      return res;
    }

    function optimalLoad(f, R0 = 1e2, R1 = 1e8) {
      // coarse log scan then golden-section refinement on log10(R)
      const scan = sweepLoad(f, R0, R1, 61);
      let bi = 0; scan.forEach((r, i) => { if (r.P > scan[bi].P) bi = i; });
      let a = Math.log10(scan[Math.max(0, bi - 1)].RL), b = Math.log10(scan[Math.min(scan.length - 1, bi + 1)].RL);
      const g = (Math.sqrt(5) - 1) / 2, Pf = x => metrics(solve(f, 10 ** x)).P;
      let x1 = b - g * (b - a), x2 = a + g * (b - a), f1 = Pf(x1), f2 = Pf(x2);
      for (let it = 0; it < 40; it++) {
        if (f1 > f2) { b = x2; x2 = x1; f2 = f1; x1 = b - g * (b - a); f1 = Pf(x1); }
        else { a = x1; x1 = x2; f1 = f2; x2 = a + g * (b - a); f2 = Pf(x2); }
      }
      const R = 10 ** ((a + b) / 2);
      return metrics(solve(f, R));
    }

    let _modal = null;
    function modal(nModes = 4) {
      if (_modal && _modal.length >= nModes) return _modal.slice(0, nModes);
      _modal = generalizedEigen(K, M, ndof, 2, Math.max(nModes, 4), p);
      return _modal.slice(0, nModes);
    }

    /* Single-mode reduced model, thesis Mode1_Load.m (relative coordinates,
       mode shape normalised to 1 at the tip). Used for Table 5-3 / Fig. 5-5/5-6. */
    let _m1 = null;
    function mode1() {
      if (_m1) return _m1;
      const md = modal(1)[0];
      // rebuild full eigenvector incl. rotations from modal(): recompute via eigen once more
      const full = generalizedEigenVec1(K, M, ndof, p);
      const phi = full;
      let m1 = 0, k1 = 0, th1 = 0, fb = 0;
      for (let i = 0; i < ndof; i++) {
        let Mi = 0, Ki = 0, Mb = 0;
        for (let j = Math.max(0, i - 3); j <= Math.min(ndof - 1, i + 3); j++) {
          Mi += M[i * ndof + j] * phi[j]; Ki += K[i * ndof + j] * phi[j];
          if (j % 2 === 0) Mb += M[i * ndof + j] * p.wbase;
        }
        m1 += phi[i] * Mi; k1 += phi[i] * Ki; th1 += phi[i] * Th[i]; fb += phi[i] * Mb;
      }
      _m1 = { m1, k1, th1, force1: fb, f1: md.f };
      return _m1;
    }
    function mode1At(f, RL) {
      RL = RL == null ? p.RL : RL;
      const r = mode1(), w = 2 * Math.PI * f;
      // [k1 - w^2 m1, th1; j w th1, 1/R + j w Cp] [q; V] = [w^2 force1; 0]
      const a = r.k1 - w * w * r.m1, Fq = w * w * r.force1;
      // V = -j w th1 q / (1/R + j w Cp)  ->  q (a + th1 * (-j w th1)/(Y)) = Fq
      const Yr = 1 / RL, Yi = w * c.Cp, Yd = Yr * Yr + Yi * Yi;
      // (-j w th1)/(Yr + j Yi) = (-j w th1)(Yr - j Yi)/Yd = (-w th1 Yi - j w th1 Yr)/Yd
      const hr = -w * r.th1 * Yi / Yd, hi = -w * r.th1 * Yr / Yd;
      const Ar = a + r.th1 * hr, Ai = r.th1 * hi, Ad = Ar * Ar + Ai * Ai;
      const qr = Fq * Ar / Ad, qi = -Fq * Ai / Ad;
      const Vr = qr * hr - qi * hi, Vi = qr * hi + qi * hr;
      const Vpeak = Math.hypot(Vr, Vi);
      return { f, RL, wtip: Math.hypot(p.wbase + qr, qi), Vpeak, Vrms: Vpeak / Math.SQRT2, P: Vpeak * Vpeak / (2 * RL) };
    }

    return { params: p, constants: c, ndof, solve, metrics, at, shape, sweepFrequency, sweepLoad, optimalLoad, modal, mode1, mode1At };
  }

  /* ---- Generalised symmetric eigenproblem K x = lambda M x on free DOFs ---- */
  function generalizedEigen(K, M, ndof, fixed, nModes, p) {
    const n = ndof - fixed;
    const Kf = new Float64Array(n * n), Mf = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      Kf[i * n + j] = K[(i + fixed) * ndof + j + fixed];
      Mf[i * n + j] = M[(i + fixed) * ndof + j + fixed];
    }
    // Cholesky M = L L^T
    const L = new Float64Array(n * n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j <= i; j++) {
        let s = Mf[i * n + j];
        for (let k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k];
        if (i === j) { if (s <= 0) throw new Error('Mass matrix not positive definite'); L[i * n + i] = Math.sqrt(s); }
        else L[i * n + j] = s / L[j * n + j];
      }
    }
    // C = L^-1 K L^-T : first Y = L^-1 K (forward subst on columns), then C = Y L^-T
    const Y = new Float64Array(n * n);
    for (let col = 0; col < n; col++) for (let i = 0; i < n; i++) {
      let s = Kf[i * n + col];
      for (let k = 0; k < i; k++) s -= L[i * n + k] * Y[k * n + col];
      Y[i * n + col] = s / L[i * n + i];
    }
    const C = new Float64Array(n * n);
    for (let row = 0; row < n; row++) for (let i = 0; i < n; i++) {
      let s = Y[row * n + i];
      for (let k = 0; k < i; k++) s -= L[i * n + k] * C[row * n + k];
      C[row * n + i] = s / L[i * n + i];
    }
    // symmetrise
    const V = []; for (let i = 0; i < n; i++) { V.push(new Float64Array(n)); for (let j = 0; j < n; j++) V[i][j] = 0.5 * (C[i * n + j] + C[j * n + i]); }
    const d = new Float64Array(n), e = new Float64Array(n);
    tred2(n, V, d, e); tql2(n, V, d, e);
    const idx = Array.from({ length: n }, (_, i) => i).sort((a, b) => d[a] - d[b]);
    const modes = [];
    for (let m = 0; m < Math.min(nModes, n); m++) {
      const k = idx[m];
      const y = new Float64Array(n); for (let i = 0; i < n; i++) y[i] = V[i][k];
      // x = L^-T y (back substitution)
      const x = new Float64Array(n);
      for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let j = i + 1; j < n; j++) s -= L[j * n + i] * x[j]; x[i] = s / L[i * n + i]; }
      const wn = Math.sqrt(Math.max(d[k], 0));
      const disp = [0]; for (let i = 0; i < n; i += 2) disp.push(x[i]);
      let mx = 0; disp.forEach(v => { if (Math.abs(v) > Math.abs(mx)) mx = v; });
      let norm = disp.map(v => v / Math.abs(mx));
      if (norm[norm.length - 1] < 0) norm = norm.map(v => -v);
      // nodes (interior zero crossings)
      const nodesX = [];
      for (let i = 1; i < norm.length; i++) if (norm[i - 1] * norm[i] < 0) {
        const t = norm[i - 1] / (norm[i - 1] - norm[i]);
        nodesX.push((i - 1 + t) * p.L / p.n);
      }
      modes.push({ mode: m + 1, omega: wn, f: wn / (2 * Math.PI), shape: norm, nodes: nodesX.filter(xx => xx > 1e-6) });
    }
    return modes;
  }

  /* First-mode eigenvector incl. rotation DOFs, normalised to tip displacement = 1 */
  function generalizedEigenVec1(K, M, ndof, p) {
    const fixed = 2, n = ndof - fixed;
    // inverse iteration with Rayleigh shift 0: solve K x_{k+1} = M x_k on free DOFs
    const Kf = new Float64Array(n * n), Mf = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      Kf[i * n + j] = K[(i + fixed) * ndof + j + fixed]; Mf[i * n + j] = M[(i + fixed) * ndof + j + fixed];
    }
    let x = new Float64Array(n); for (let i = 0; i < n; i += 2) x[i] = ((i / 2 + 1) / (n / 2)) ** 2;
    for (let it = 0; it < 60; it++) {
      const rhs = new Float64Array(n);
      for (let i = 0; i < n; i++) { let s = 0; for (let j = Math.max(0, i - 3); j <= Math.min(n - 1, i + 3); j++) s += Mf[i * n + j] * x[j]; rhs[i] = s; }
      const [sol] = bandSolve(n, Float64Array.from(Kf), new Float64Array(n * n), 3, 3, [{ re: rhs, im: new Float64Array(n) }]);
      const tip = sol.re[n - 2]; x = sol.re.map(v => v / tip);
    }
    const phi = new Float64Array(ndof); for (let i = 0; i < n; i++) phi[i + fixed] = x[i];
    return phi;
  }

  // Householder tridiagonalisation (from JAMA / EISPACK tred2)
  function tred2(n, V, d, e) {
    for (let j = 0; j < n; j++) d[j] = V[n - 1][j];
    for (let i = n - 1; i > 0; i--) {
      let scale = 0, h = 0;
      for (let k = 0; k < i; k++) scale += Math.abs(d[k]);
      if (scale === 0) {
        e[i] = d[i - 1];
        for (let j = 0; j < i; j++) { d[j] = V[i - 1][j]; V[i][j] = 0; V[j][i] = 0; }
      } else {
        for (let k = 0; k < i; k++) { d[k] /= scale; h += d[k] * d[k]; }
        let f = d[i - 1], g = Math.sqrt(h);
        if (f > 0) g = -g;
        e[i] = scale * g; h = h - f * g; d[i - 1] = f - g;
        for (let j = 0; j < i; j++) e[j] = 0;
        for (let j = 0; j < i; j++) {
          f = d[j]; V[j][i] = f; g = e[j] + V[j][j] * f;
          for (let k = j + 1; k <= i - 1; k++) { g += V[k][j] * d[k]; e[k] += V[k][j] * f; }
          e[j] = g;
        }
        f = 0;
        for (let j = 0; j < i; j++) { e[j] /= h; f += e[j] * d[j]; }
        const hh = f / (h + h);
        for (let j = 0; j < i; j++) e[j] -= hh * d[j];
        for (let j = 0; j < i; j++) {
          f = d[j]; g = e[j];
          for (let k = j; k <= i - 1; k++) V[k][j] -= (f * e[k] + g * d[k]);
          d[j] = V[i - 1][j]; V[i][j] = 0;
        }
      }
      d[i] = h;
    }
    for (let i = 0; i < n - 1; i++) {
      V[n - 1][i] = V[i][i]; V[i][i] = 1;
      const h = d[i + 1];
      if (h !== 0) {
        for (let k = 0; k <= i; k++) d[k] = V[k][i + 1] / h;
        for (let j = 0; j <= i; j++) {
          let g = 0;
          for (let k = 0; k <= i; k++) g += V[k][i + 1] * V[k][j];
          for (let k = 0; k <= i; k++) V[k][j] -= g * d[k];
        }
      }
      for (let k = 0; k <= i; k++) V[k][i + 1] = 0;
    }
    for (let j = 0; j < n; j++) { d[j] = V[n - 1][j]; V[n - 1][j] = 0; }
    V[n - 1][n - 1] = 1; e[0] = 0;
  }

  // Symmetric tridiagonal QL (from JAMA / EISPACK tql2)
  function tql2(n, V, d, e) {
    for (let i = 1; i < n; i++) e[i - 1] = e[i];
    e[n - 1] = 0;
    let f = 0, tst1 = 0;
    const eps = Math.pow(2, -52);
    for (let l = 0; l < n; l++) {
      tst1 = Math.max(tst1, Math.abs(d[l]) + Math.abs(e[l]));
      let m = l;
      while (m < n) { if (Math.abs(e[m]) <= eps * tst1) break; m++; }
      if (m > l) {
        do {
          let g = d[l], p = (d[l + 1] - g) / (2 * e[l]), r = Math.hypot(p, 1);
          if (p < 0) r = -r;
          d[l] = e[l] / (p + r); d[l + 1] = e[l] * (p + r);
          const dl1 = d[l + 1]; let h = g - d[l];
          for (let i = l + 2; i < n; i++) d[i] -= h;
          f += h;
          p = d[m];
          let c = 1, c2 = c, c3 = c, el1 = e[l + 1], s = 0, s2 = 0;
          for (let i = m - 1; i >= l; i--) {
            c3 = c2; c2 = c; s2 = s;
            g = c * e[i]; h = c * p; r = Math.hypot(p, e[i]);
            e[i + 1] = s * r; s = e[i] / r; c = p / r;
            p = c * d[i] - s * g; d[i + 1] = h + s * (c * g + s * d[i]);
            for (let k = 0; k < n; k++) {
              h = V[k][i + 1];
              V[k][i + 1] = s * V[k][i] + c * h;
              V[k][i] = c * V[k][i] - s * h;
            }
          }
          p = -s * s2 * c3 * el1 * e[l] / dl1;
          e[l] = s * p; d[l] = c * p;
        } while (Math.abs(e[l]) > eps * tst1);
      }
      d[l] = d[l] + f; e[l] = 0;
    }
  }

  /* Convenience: one-shot analysis used by the API and UI */
  function analyze(over, opts) {
    opts = opts || {};
    const mdl = createModel(over);
    const op = mdl.at(mdl.params.f);
    const modes = mdl.modal(opts.modes || 4);
    const out = {
      inputs: mdl.params,
      constants: mdl.constants,
      modes: modes.map(m => ({ mode: m.mode, f: m.f, omega: m.omega, nodes: m.nodes })),
      operating: strip(op),
      shape: mdl.shape(op._s)
    };
    if (opts.optimalLoad) out.optimalLoad = strip(mdl.optimalLoad(mdl.params.f));
    return out;
  }
  function strip(o) { const r = Object.assign({}, o); delete r._s; return r; }

  return { EPS0, THESIS_EPS33, DEFAULTS, MATERIALS, LIMITS, validate, params, constants, createModel, analyze };
});
