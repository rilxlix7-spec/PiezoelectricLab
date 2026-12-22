/* Precomputed numerical results transcribed from the reference graduation
   project (MATLAB 1D Galerkin FEM and COMSOL Multiphysics 6.0 2D plane-stress).
   These are SIMULATION results, not experimental measurements.
   Source: thesis Ch. 5, Tables 5-1 … 5-6, Figs. 5-2 … 5-10. */
(function (root) {
  const REF = {
    source: 'Grifa, E. E. (2026). Vibrational Energy Harvesting Using Piezoelectric Materials: Analysis of an Aluminum Cantilever Beam with Two PZT-5H Layers. B.Sc. graduation project, Dept. of Mechanical & Industrial Engineering. Supervisor: Eng. Al Kasim Camour.',
    kind: 'Precomputed numerical results (MATLAB 1D FEM / COMSOL 2D). Not experimental measurements.',
    modal: [ // Table 5-1 (MATLAB, short circuit) and Table 5-5 (COMSOL)
      { mode: 1, matlab: 41.73, omega: 262.20, ratio: 1.00, theory: 1.00, comsol: 42.23, diff: 1.18, nodes: '—' },
      { mode: 2, matlab: 261.54, omega: 1643.30, ratio: 6.27, theory: 6.27, comsol: 262.93, diff: 0.53, nodes: 'x ≈ 0.117 m' },
      { mode: 3, matlab: 732.31, omega: 4601.24, ratio: 17.55, theory: 17.55, comsol: 733.04, diff: 0.10, nodes: 'x ≈ 0.075, 0.130 m' },
      { mode: 4, matlab: 1435.04, omega: 9016.62, ratio: 34.39, theory: 34.39, comsol: 1433.50, diff: 0.11, nodes: 'x ≈ 0.053, 0.097, 0.134 m' }
    ],
    operating: { // Table 5-2 and Table 5-6, f = 25 Hz, RL = 8 kΩ, w_base = 1 mm
      f1: { matlab: 41.73, comsol: 42.23, unit: 'Hz', diff: '0.50 Hz (1.18%)' },
      wtip: { matlab: 1.8899, comsol: 1.9278, unit: 'mm', diff: '0.0379 mm (1.97%)' },
      Vpeak: { matlab: 2.6904, comsol: 2.7618, unit: 'V', diff: '0.0714 V (2.59%)' },
      Vrms: { matlab: 1.9024, comsol: 1.9529, unit: 'V', diff: '0.0505 V (2.59%)' },
      P: { matlab: 452.38, comsol: 476.74, unit: 'µW', diff: '24.36 µW (5.11%)' },
      wrel: { matlab: 0.8899, unit: 'mm' },
      E3: { matlab: 10.76, comsol: 11.05, unit: 'kV/m' }
    },
    resonance: { f: 41.18, wtip: 85.20, Vpeak: 333.17, P: 6.94, Ropt: 13.53, Pmax: 8.15 }, // Fig. 5-2, 5-3
    parametric: { // Table 5-4 at 25 Hz (except f study), RL = 8 kΩ
      tp: [ { v: 0.15, wtip: 2.1404, Vpeak: 2.4253, Vrms: 1.7149, P: 367.63, pd: 326.78 },
            { v: 0.25, wtip: 1.8899, Vpeak: 2.6904, Vrms: 1.9024, P: 452.38, pd: 241.27 },
            { v: 0.35, wtip: 1.6989, Vpeak: 2.5401, Vrms: 1.7961, P: 403.25, pd: 153.62 } ],
      ts: [ { v: 0.80, wtip: 2.6669, Vpeak: 4.2570, Vrms: 3.0101, P: 1132.62, pd: 604.06 },
            { v: 1.00, wtip: 1.8899, Vpeak: 2.6904, Vrms: 1.9024, P: 452.38, pd: 241.27 },
            { v: 1.20, wtip: 1.5712, Vpeak: 1.9957, Vrms: 1.4112, P: 248.92, pd: 132.76 } ],
      b:  [ { v: 20, wtip: 1.8844, Vpeak: 2.3105, Vrms: 1.6338, P: 333.66, pd: 222.44 },
            { v: 25, wtip: 1.8899, Vpeak: 2.6904, Vrms: 1.9024, P: 452.38, pd: 241.27 },
            { v: 30, wtip: 1.8949, Vpeak: 2.9954, Vrms: 2.1180, P: 560.75, pd: 249.22 } ],
      f:  [ { v: 15, wtip: 1.2316, Vpeak: 0.4828, Vrms: 0.3414, P: 14.57, pd: 7.77 },
            { v: 20, wtip: 1.4690, Vpeak: 1.2202, Vrms: 0.8628, P: 93.05, pd: 49.63 },
            { v: 25, wtip: 1.8899, Vpeak: 2.6904, Vrms: 1.9024, P: 452.38, pd: 241.27 } ]
    },
    mode1: [ // Table 5-3 (single-mode model, RL = 8 kΩ) and Fig. 5-6
      { tp: 0.15, f1: 38.80, fres: 38.36, wtip: 142.66, Vpeak: 341.70, P: 7.30, Ropt: 16.3, Pmax: 8.937 },
      { tp: 0.25, f1: 41.73, fres: 41.25, wtip: 88.60, Vpeak: 343.09, P: 7.36, Ropt: 10.24, Pmax: 7.58 },
      { tp: 0.35, f1: 45.10, fres: 44.63, wtip: 74.80, Vpeak: 394.04, P: 9.70, Ropt: 7.743, Pmax: 9.705 }
    ],
    references: [
      { id: 1, authors: 'Erturk, A., & Inman, D. J.', year: 2009, title: 'An experimentally validated bimorph cantilever model for piezoelectric energy harvesting from base excitations', venue: 'Smart Materials and Structures, 18(2), 025009', type: 'paper' },
      { id: 2, authors: 'Crawley, E. F., & de Luis, J.', year: 1987, title: 'Use of piezoelectric actuators as elements of intelligent structures', venue: 'AIAA Journal, 25(10), 1373–1385', type: 'paper' },
      { id: 3, authors: 'Erturk, A., & Inman, D. J.', year: 2008, title: 'On mechanical modeling of cantilevered piezoelectric vibration energy harvesters', venue: 'Journal of Intelligent Material Systems and Structures, 19(11), 1311–1325', type: 'paper' },
      { id: 4, authors: 'Erturk, A., & Inman, D. J.', year: 2011, title: 'Piezoelectric Energy Harvesting', venue: 'John Wiley & Sons', type: 'book' },
      { id: 5, authors: 'Wang, Q. M., & Cross, L. E.', year: 1999, title: 'Constitutive equations of symmetrical triple layer piezoelectric benders', venue: 'IEEE Trans. Ultrasonics, Ferroelectrics, and Frequency Control, 46(6), 1343–1351', type: 'paper' },
      { id: 6, authors: 'Erturk, A., & Inman, D. J.', year: 2008, title: 'Issues in mathematical modeling of piezoelectric energy harvesters', venue: 'Smart Materials and Structures, 17(6), 065016', type: 'paper' },
      { id: 7, authors: 'Benjeddou, A.', year: 2000, title: 'Advances in piezoelectric finite element modeling of adaptive structural elements: a survey', venue: 'Computers & Structures, 76(1–3), 347–363', type: 'paper' },
      { id: 8, authors: 'Logan, D. L.', year: 2017, title: 'A First Course in the Finite Element Method (6th ed.)', venue: 'Cengage Learning', type: 'book' },
      { id: 9, authors: 'Ma, X., Wilson, A., Rahn, C. D., & Trolier-McKinstry, S.', year: 2019, title: 'Efficient energy harvesting using piezoelectric unimorph and bimorph cantilevers modeled via Galerkin finite element method', venue: 'Journal of Vibration and Acoustics, 141(2), 021004', type: 'paper' },
      { id: 10, authors: 'De Marqui Jr, C., Erturk, A., & Inman, D. J.', year: 2009, title: 'An electromechanical finite element model for piezoelectric energy harvester plates', venue: 'Journal of Sound and Vibration, 327(1–2), 9–25', type: 'paper' },
      { id: 11, authors: 'ANSI/IEEE', year: 1988, title: 'IEEE Standard on Piezoelectricity (Std 176-1987)', venue: 'The Institute of Electrical and Electronics Engineers', type: 'standard' },
      { id: 12, authors: 'COMSOL AB', year: 2021, title: 'COMSOL Multiphysics v. 6.0 — Structural Mechanics Module and AC/DC Module User’s Guide', venue: 'COMSOL AB, Stockholm', type: 'software' }
    ]
  };
  if (typeof module === 'object' && module.exports) module.exports = REF; else root.PIEZO_REF = REF;
})(typeof self !== 'undefined' ? self : this);
