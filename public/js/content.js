/* PiezoLab — Scientific Library content (English / Arabic).
   Equations and values follow the reference graduation project (Ch. 2–3).
   Trusted static content authored for this site. */
(function (root) {
  'use strict';

  const figBeam = `<figure class="fig"><svg viewBox="0 0 660 214" role="img" aria-label="Bimorph cantilever: PZT-5H / aluminium / PZT-5H, clamped at the base, with layer thicknesses tp and ts">
    <rect x="18" y="40" width="34" height="130" fill="var(--wall)" /><path d="M18 40 l-10 12 M18 64 l-10 12 M18 88 l-10 12 M18 112 l-10 12 M18 136 l-10 12" stroke="var(--muted)" />
    <rect x="52" y="86" width="470" height="12" fill="var(--pzt)"/><rect x="52" y="98" width="470" height="22" fill="var(--al)"/><rect x="52" y="120" width="470" height="12" fill="var(--pzt)"/>
    <text x="287" y="78" text-anchor="middle" class="lbl">PZT-5H</text>
    <text x="287" y="113" text-anchor="middle" class="lbl dark">Aluminium 1050</text>
    <text x="287" y="150" text-anchor="middle" class="lbl">PZT-5H</text>
    <path class="dim" d="M526 86 H546 M526 98 H546 M526 120 H546 M526 132 H546 M538 86 V132"/>
    <circle cx="538" cy="92" r="1.6" fill="var(--pzt)"/><circle cx="538" cy="109" r="1.6" fill="var(--muted)"/><circle cx="538" cy="126" r="1.6" fill="var(--pzt)"/>
    <text x="554" y="96.5" class="lbl th">tₚ = 0.25 mm</text>
    <text x="554" y="113.5" class="lbl th">tₛ = 1.00 mm</text>
    <text x="554" y="130.5" class="lbl th">tₚ = 0.25 mm</text>
    <path d="M52 182 H522" stroke="var(--muted)" marker-start="url(#a1)" marker-end="url(#a1)"/><text x="287" y="200" text-anchor="middle" class="lbl">L = 150 mm</text>
    <path d="M35 186 v18 M28 196 l7 8 7-8" stroke="var(--accent)" stroke-width="2" fill="none"/><text x="60" y="207" class="lbl acc">w<tspan baseline-shift="sub" font-size="9">base</tspan>(t)</text>
    <defs><marker id="a1" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L8 4 L0 8z" fill="var(--muted)"/></marker></defs>
  </svg><figcaption data-cap></figcaption></figure>`;

  const figPoling = `<figure class="fig"><svg viewBox="0 0 560 190" role="img" aria-label="Parallel connection of the two PZT layers">
    <rect x="70" y="40" width="250" height="26" fill="var(--pzt)"/><rect x="70" y="66" width="250" height="40" fill="var(--al)"/><rect x="70" y="106" width="250" height="26" fill="var(--pzt)"/>
    <path d="M195 62 v-18 M189 50 l6-8 6 8 M195 128 v-18 M189 116 l6-8 6 8" stroke="var(--ink)" stroke-width="2" fill="none"/>
    <text x="215" y="58" class="lbl">P ↑</text><text x="215" y="124" class="lbl">P ↑</text>
    <path d="M320 40 H400 V20 M320 132 H400 V20 H460" stroke="var(--accent)" stroke-width="2" fill="none"/>
    <path d="M70 86 H40 V160 M28 160 h24 M33 166 h14 M38 172 h4" stroke="var(--muted)" stroke-width="2" fill="none"/>
    <rect x="460" y="10" width="60" height="20" rx="3" fill="none" stroke="var(--accent)" stroke-width="2"/><text x="490" y="46" text-anchor="middle" class="lbl acc">R<tspan baseline-shift="sub" font-size="9">L</tspan></text>
    <path d="M520 20 H540 V172 H40" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="4 4" fill="none"/>
    <text x="195" y="92" text-anchor="middle" class="lbl dark">Al (ground, 0 V)</text>
    <text x="410" y="90" class="lbl">C<tspan baseline-shift="sub" font-size="9">p</tspan> = 2 C<tspan baseline-shift="sub" font-size="9">p,single</tspan></text>
  </svg><figcaption data-cap></figcaption></figure>`;

  const figEffect = `<figure class="fig"><svg viewBox="0 0 560 170" role="img" aria-label="Direct and converse piezoelectric effect">
    <g transform="translate(40 30)"><rect x="0" y="20" width="160" height="70" fill="var(--pzt)" opacity=".85"/><path d="M80 -12 v26 M72 6 l8 10 8-10" stroke="var(--ink)" stroke-width="2.2" fill="none"/><path d="M80 122 v-26 M72 104 l8-10 8 10" stroke="var(--ink)" stroke-width="2.2" fill="none"/>
    <text x="8" y="40" class="lbl big">+ + + +</text><text x="8" y="84" class="lbl big">− − − −</text><text x="80" y="140" text-anchor="middle" class="lbl acc" data-t="direct"></text></g>
    <g transform="translate(330 30)"><rect x="-10" y="26" width="180" height="58" fill="var(--pzt)" opacity=".85"/><rect x="0" y="20" width="160" height="70" fill="none" stroke="var(--muted)" stroke-dasharray="4 4"/>
    <circle cx="200" cy="55" r="16" fill="none" stroke="var(--accent)" stroke-width="2"/><text x="200" y="60" text-anchor="middle" class="lbl acc">V</text><path d="M170 30 H200 V39 M170 80 H200 V71" stroke="var(--accent)" stroke-width="2" fill="none"/>
    <text x="80" y="140" text-anchor="middle" class="lbl acc" data-t="converse"></text></g>
  </svg><figcaption data-cap></figcaption></figure>`;

  const figFlow = `<figure class="fig"><div class="flow">
    <span>Ambient vibration</span><b>→</b><span>Cantilever strain</span><b>→</b><span>Piezoelectric charge</span><b>→</b><span>Load / storage</span></div><figcaption data-cap></figcaption></figure>`;
  const figFlowAr = figFlow.replace('Ambient vibration', 'اهتزاز محيطي').replace('Cantilever strain', 'انفعال العارضة').replace('Piezoelectric charge', 'شحنة كهروضغطية').replace('Load / storage', 'حمل / تخزين');

  const T = {
    en: {
      intro: 'A structured library built from the reference graduation project. Each topic is short enough to read in a few minutes and links forward to the design and simulation tools.',
      topics: [
        { id: 'harvesting', title: 'Energy harvesting', html: `
<p class="lead">Vibration energy harvesting captures mechanical energy that is already present — machines, vehicles, structures, footsteps — and converts it into electricity for low-power electronics, reducing dependence on batteries and wiring.</p>
${figFlow}
<p>Three transduction mechanisms are commonly used: electromagnetic, electrostatic and piezoelectric. Piezoelectric transducers are attractive because they produce usable voltages directly from strain, with a compact solid-state structure and a fast dynamic response.</p>
<h3>Where it fits</h3>
<ul><li>Self-powered wireless sensors and IoT nodes in places where batteries are hard to replace.</li><li>Structural and machine condition monitoring, where vibration is the very quantity being observed.</li><li>Low-power electronics that can work in duty cycles from stored energy.</li></ul>
<h3>Performance indicators</h3>
<ul><li><b>Peak and RMS voltage</b>: \\(V_{rms} = V_{peak}/\\sqrt2\\) for harmonic excitation. PiezoLab always states which one is shown.</li><li><b>Average power</b> in a resistive load: \\(P_{avg} = V_{rms}^2/R_L = V_{peak}^2/(2R_L)\\).</li><li><b>Volumetric power density</b>: \\(P_{avg}\\) divided by the active piezo volume \\(2bLt_p\\) (thesis §5.3.3).</li><li><b>Optimal load</b>: power peaks at one load resistance that depends on the internal capacitance and the frequency; it tends to zero for both short and open circuit.</li></ul>
<h3>Why operate below resonance</h3>
<p>The reference project shows that most ambient vibration sources in plants and rotating machinery lie roughly in the 10–30 Hz band. It selects a 25 Hz operating point, below the first natural frequency (41.73 Hz), to keep the beam in the linear, stable regime and to protect the brittle PZT-5H layers (thesis §5.2.2).</p>
<p class="note">Next: see how the operating frequency changes power in <a href="#simulate">Simulate</a>.</p>` },

        { id: 'effect', title: 'Piezoelectric effect', html: `
<p class="lead">In 1880 Pierre and Jacques Curie showed that some crystals without a centre of symmetry develop electric charge when stressed — the <b>direct</b> effect. In 1881 Gabriel Lippmann predicted from thermodynamics the <b>converse</b> effect (strain from an applied field), which the Curies then confirmed experimentally.</p>
${figEffect}
<h3>Linear constitutive equations (strain–charge form)</h3>
<p>By superposition, the total strain and electric displacement each have a mechanical and an electrical part (thesis eqs. 1.2, 2.2):</p>
<div class="eq">\\[ S = s^{E}\\,\\sigma + d\\,E \\qquad D = d\\,\\sigma + \\varepsilon^{T} E \\]</div>
<h3>Stress–charge form used in the model</h3>
<p>For the slender beam (uniaxial plane stress along \\(x\\), field across the thickness \\(z\\)) the project uses (eqs. 1.3–2.3):</p>
<div class="eq">\\[ \\sigma_p = Y_p S - e_{31}E_3, \\qquad D_3 = e_{31}S + \\varepsilon_{33}^{S}E_3, \\qquad e_{31}=Y_p d_{31} \\]</div>
<h3>Poling</h3>
<p>After sintering, PZT grains contain randomly oriented ferroelectric domains, so the net polarisation is zero. Poling heats the ceramic below its Curie temperature \\(T_c\\) and applies a DC field of about 1–2 kV/mm to align the domains; a remanent polarisation \\(P_r\\) remains after the field is removed. Exceeding \\(T_c\\), or applying fields near the coercive field \\(E_c\\), risks depolarisation.</p>
<h3>Operating modes</h3>
<p>The cantilever works in the <b>31-mode</b>: the field is across the thickness (direction 3) while the strain is along the length (direction 1). Bending produces large axial strain from small forces, which makes 31-mode the practical choice for low-frequency harvesting even though \\(|d_{31}|\\) is smaller than \\(d_{33}\\).</p>` },

        { id: 'materials', title: 'Piezoelectric materials', html: `
<p class="lead">PZT ceramics are classed as <b>soft</b> (e.g. PZT-5A, PZT-5H — donor-doped, mobile domain walls, high \\(d_{ij}\\) and permittivity) or <b>hard</b> (e.g. PZT-4, PZT-8 — acceptor-doped, high mechanical quality factor \\(Q_m\\)). The comparison below follows thesis Table 2-2.</p>
<div class="scroll"><table class="stack"><thead><tr><th>Class</th><th>Examples</th><th>Key properties</th><th>For harvesting</th></tr></thead><tbody>
<tr><td>Single crystals</td><td>Quartz (α-SiO₂)</td><td>Weak coupling, d₁₁ ≈ 2.3 pC/N, Qm ~ 10⁵</td><td>Very stable, output too small</td></tr>
<tr><td>Bulk ferroelectric ceramics</td><td>PZT-5H, PZT-5A, PZT-4, BaTiO₃</td><td>High d and permittivity (d₃₁ ≈ −175 to −320 pC/N for PZT-5H); brittle, low cost</td><td>Most used in macro cantilevers — chosen in this project</td></tr>
<tr><td>Relaxor single crystals</td><td>PMN-PT, PZN-PT</td><td>d₃₃ > 2000 pC/N, k₃₃ ≈ 0.94, Tc ≈ 130–170 °C</td><td>Highest power density; expensive, fragile</td></tr>
<tr><td>Piezo polymers</td><td>PVDF, P(VDF-TrFE)</td><td>Flexible, εr ≈ 10, weak coefficients (d₃₁ ≈ 21 pC/N)</td><td>Flexible, wearable devices; lower output</td></tr>
<tr><td>Composites</td><td>MFC, 1-3 composites</td><td>PZT fibres in epoxy, interdigitated electrodes</td><td>Conformal surfaces; complex, low capacitance</td></tr>
<tr><td>Thin films</td><td>ZnO, AlN, PZT on Si</td><td>Sub-micron, MEMS-compatible</td><td>Integrated micro-sensors; small active volume</td></tr></tbody></table></div>
<h3>PZT-5H: published values vs. model inputs</h3>
<div class="scroll"><table><thead><tr><th>Property</th><th>Erturk & Inman (2011)</th><th>MATLAB input</th><th>COMSOL input</th></tr></thead><tbody>
<tr><td>Density ρ<sub>p</sub></td><td>7500 kg/m³</td><td>7600 kg/m³</td><td>7600 kg/m³</td></tr>
<tr><td>Young’s modulus Y<sub>p</sub> = 1/s₁₁ᴱ</td><td>60.6 GPa</td><td>63 GPa</td><td>63 GPa</td></tr>
<tr><td>d₃₁</td><td>−274 pC/N</td><td>−175 pC/N (≡ e₃₁ = −11.025 C/m²)</td><td>e₃₁ = −11.025 C/m²</td></tr>
<tr><td>ε₃₃ᵀ/ε₀ · ε₃₃ˢ/ε₀</td><td>3400 · 1470</td><td>ε̄₃₃ = 2.196×10⁻⁸ F/m</td><td>ε₃₃ˢ/ε₀ = 1433.6</td></tr>
<tr><td>Curie temperature</td><td>193 °C</td><td>—</td><td>—</td></tr></tbody></table></div>
<p class="note">Why d₃₁ = −175 pC/N in MATLAB? The 1D model neglects Poisson and transverse effects, so an equivalent d₃₁ was chosen such that \\(Y_p d_{31}\\) reproduces the same stress coefficient e₃₁ = −11.025 C/m² as the full 3D COMSOL material, and ε̄₃₃ includes the reduced matrix terms (thesis §2.4.3).</p>
<p>The Design tool also lists PZT-5A and PVDF with indicative literature values for exploration. These presets were <b>not</b> validated in the reference project and are flagged in the interface.</p>` },

        { id: 'cantilever', title: 'Cantilever beam theory', html: `
<p class="lead">A cantilever is clamped at one end and free at the other. The studied harvester is a <b>bimorph</b>: an aluminium 1050 substrate sandwiched between two identical PZT-5H layers, clamped at one end and excited at its base.</p>
${figBeam}
<div class="kv"><div><b>L</b><span>150 mm</span></div><div><b>b</b><span>25 mm</span></div><div><b>t<sub>s</sub></b><span>1.00 mm (Al)</span></div><div><b>t<sub>p</sub></b><span>0.25 mm (each PZT)</span></div><div><b>w<sub>base</sub></b><span>1.0 mm</span></div><div><b>R<sub>L</sub></b><span>8 kΩ</span></div></div>
<h3>Bending kinematics</h3>
<p>Under Euler–Bernoulli assumptions plane sections stay plane and normal to the neutral axis (\\(z=0\\), the mid-plane of the substrate). The axial displacement and strain are (eqs. 4.3, 5.3):</p>
<div class="eq">\\[ u(x,z,t) = -z\\,\\frac{\\partial w}{\\partial x}, \\qquad S(x,z,t) = -z\\,\\frac{\\partial^2 w}{\\partial x^2} \\]</div>
<p>When the beam bends, one PZT layer is in tension while the other is in compression. Both layers are poled in the same direction (+z), the inner electrodes touch the grounded aluminium, and the two outer electrodes are joined to one terminal: the <b>parallel connection</b>. Their charges add and the equivalent capacitance doubles.</p>
${figPoling}
<h3>Free vibration and natural frequencies</h3>
<p>Without electrical coupling (short circuit) the beam obeys \\(YI_{eq}\\,w'''' + m_{eq}\\,\\ddot w = 0\\) with clamped–free conditions \\(w(0)=w'(0)=0\\) and \\(w''(L)=w'''(L)=0\\). The classical Euler–Bernoulli solution gives</p>
<div class="eq">\\[ f_r = \\frac{\\lambda_r^2}{2\\pi L^2}\\sqrt{\\frac{YI_{eq}}{m_{eq}}}, \\qquad 1 + \\cos\\lambda_r\\cosh\\lambda_r = 0 \;\\Rightarrow\; \\lambda_r = 1.8751,\\ 4.6941,\\ 7.8548,\\ 10.9955 \\]</div>
<p>The ratios \\((\\lambda_r/\\lambda_1)^2 = 1 : 6.27 : 17.55 : 34.39\\) are exactly the frequency ratios the project’s FEM produced (thesis Table 5-1). For the reference beam \\(\\sqrt{YI_{eq}/m_{eq}} = \\sqrt{0.4576/0.1625} = 1.678\\ \\text{m}^2/\\text{s}\\), so \\(f_1 = 3.516 \\times 1.678 / (2\\pi \\times 0.15^2) \\approx 41.7\\) Hz, matching 41.73 Hz.</p>
<h3>How geometry tunes the beam</h3>
<ul><li>\\(f_1 \\propto \\dfrac{1}{L^2}\\): length is the strongest frequency lever.</li><li>\\(YI_{eq}\\) grows roughly with the cube of thickness while \\(m_{eq}\\) grows linearly, so \\(f_1\\) rises almost in proportion to thickness — see <a href="#analyze">Natural frequency vs. thickness</a>.</li><li>Width \\(b\\) scales both \\(YI_{eq}\\) and \\(m_{eq}\\) equally, so it leaves \\(f_1\\) unchanged while adding electrode area and capacitance.</li></ul>
<h3>Why the first mode</h3>
<p>In mode 1 the curvature \\(\\partial^2 w/\\partial x^2\\) keeps one sign over the whole length, so each layer is entirely in tension or compression and charge collects coherently on the continuous electrode. From mode 2 upward, inflection points appear (e.g. \\(x \\approx 0.117\\) m for mode 2) and opposite charges on the same electrode partly cancel each other — <b>charge cancellation</b> (thesis §5.3.1).</p>` },

        { id: 'model', title: 'Mathematical modeling', html: `
<p class="lead">The project turns a coupled electromechanical problem into a familiar mechanical one: the electrical effect enters the Euler–Bernoulli beam equation as an equivalent internal bending moment, and a circuit equation closes the system.</p>
<h3>1 · Assumptions</h3>
<ul><li>Slender Euler–Bernoulli beam (\\(L/(t_s+2t_p) \\gg 10\\)); shear and rotary inertia neglected.</li><li>Linear elastic, linear piezoelectric behaviour; small strains.</li><li>Perfect bonding; adhesive and electrode thickness neglected.</li><li>Symmetric section, uniform field \\(E_3 = V(t)/t_p\\); 31-mode only.</li><li>No mechanical damping — only the electrical damping of the load resistor.</li></ul>
<h3>2 · Stresses and bending moment</h3>
<div class="eq">\\[ \\sigma_s = -Y_s z\\,\\frac{\\partial^2 w}{\\partial x^2}, \\qquad \\sigma_p = -Y_p z\\,\\frac{\\partial^2 w}{\\partial x^2} - Y_p d_{31}\\frac{V(t)}{t_p} \\]</div>
<div class="eq">\\[ M(x,t) = -YI_{eq}\\,\\frac{\\partial^2 w}{\\partial x^2} + M_p(t), \\qquad M_p(t) = -M_e V(t) \\]</div>
<h3>3 · Equivalent section constants</h3>
<div class="eq">\\[ YI_{eq} = b\\left[\\frac{Y_s t_s^3}{12} + \\frac{Y_p t_p}{6}\\left(4t_p^2 + 6t_pt_s + 3t_s^2\\right)\\right] = 0.4576\\ \\text{N}\\cdot\\text{m}^2 \\]</div>
<div class="eq">\\[ m_{eq} = \\rho_s b t_s + 2\\rho_p b t_p = 0.1625\\ \\text{kg/m}, \\qquad M_e = Y_p d_{31} b (t_p + t_s) = -3.4453\\times10^{-4}\\ \\text{N}\\cdot\\text{m/V} \\]</div>
<h3>4 · Governing equation of motion (eq. 17.3)</h3>
<div class="eq">\\[ YI_{eq}\\frac{\\partial^4 w}{\\partial x^4} + m_{eq}\\frac{\\partial^2 w}{\\partial t^2} - \\frac{\\partial^2 M_p(x,t)}{\\partial x^2} = 0 \\]</div>
<h3>5 · Coupled circuit equation (eqs. 18.3–24.3)</h3>
<p>Integrating \\(D_3\\) over both electrodes gives the charge; Ohm’s law on the load then yields</p>
<div class="eq">\\[ C_p\\frac{dV}{dt} + \\frac{V}{R_{load}} - M_e\\frac{\\partial}{\\partial t}\\left(\\left.\\frac{\\partial w}{\\partial x}\\right|_{x=L} - \\left.\\frac{\\partial w}{\\partial x}\\right|_{x=0}\\right) = 0, \\qquad C_p = 2\\,\\frac{\\bar\\varepsilon_{33} b L}{t_p} = 6.5888\\times10^{-7}\\ \\text{F} \\]</div>
<h3>6 · Galerkin finite elements</h3>
<p>The beam is divided into \\(n = 50\\) two-node elements (\\(l = 3\\) mm) with cubic Hermite shape functions; each node carries deflection \\(w_i\\) and slope \\(\\theta_i\\). Together with one voltage DOF this gives 102 + 1 = <b>103</b> coupled degrees of freedom.</p>
<div class="eq">\\[ [k_e] = \\frac{YI_{eq}}{l^3}\\begin{bmatrix}12&6l&-12&6l\\\\6l&4l^2&-6l&2l^2\\\\-12&-6l&12&-6l\\\\6l&2l^2&-6l&4l^2\\end{bmatrix},\\quad [m_e] = \\frac{m_{eq}l}{420}\\begin{bmatrix}156&22l&54&-13l\\\\22l&4l^2&13l&-3l^2\\\\54&13l&156&-22l\\\\-13l&-3l^2&-22l&4l^2\\end{bmatrix} \\]</div>
<div class="eq">\\[ \\{\\theta_e\\} = M_e\\,[0,\\,-1,\\,0,\\,1]^T \\qquad \\begin{bmatrix}[K]-\\omega^2[M] & \\{\\Theta\\}\\\\ j\\omega\\{\\Theta\\}^T & j\\omega C_p + \\frac{1}{R_L}\\end{bmatrix}\\begin{Bmatrix}\\{U\\}\\\\V\\end{Bmatrix} = \\begin{Bmatrix}\\{F\\}\\\\0\\end{Bmatrix} \\]</div>
<h3>7 · Base excitation and outputs</h3>
<p>The root is driven harmonically: \\(w_1 = w_{base}\\), \\(\\theta_1 = 0\\), implemented as \\(F = F - K(:,1)\\,w_{base}\\). After solving,</p>
<div class="eq">\\[ w_{tip} = |w_{n+1}|,\\quad V_{peak} = |V|,\\quad V_{rms} = \\frac{V_{peak}}{\\sqrt2},\\quad P_{avg} = \\frac{V_{rms}^2}{R_L} = \\frac{V_{peak}^2}{2R_L} \\]</div>
<p class="note">PiezoLab’s calculation engine implements exactly this system in JavaScript and reproduces the thesis MATLAB results (f₁ = 41.73 Hz, w<sub>tip</sub> = 1.8899 mm, V<sub>peak</sub> = 2.6904 V, P = 452.38 µW at 25 Hz). See the validation table in <a href="#analyze">Analyze</a>.</p>` },

        { id: 'applications', title: 'Practical applications', html: `
<p class="lead">Harvesters of this kind are best matched to electronics that need small, steady power and sit where vibration is always present.</p>
<ul><li><b>Wireless sensor nodes</b> that measure, store energy and transmit in short bursts.</li><li><b>Machine condition monitoring</b> on pumps, motors and gearboxes, where the vibration that powers the node is also the signal being watched.</li><li><b>Structural health monitoring</b> of bridges and buildings under traffic and wind excitation.</li><li><b>IoT devices</b> in places where battery replacement is costly or unsafe.</li></ul>
<p>Practical systems add a power-conditioning stage (AC–DC rectifier, storage capacitor or battery, and possibly SSHI/SECE extraction circuits); the reference project models a purely resistive load and lists these circuits as future work.</p>
<p class="note">Explore each application in <a href="#applications">Applications</a>.</p>` }
      ],
      caps: { harvesting: 'Energy conversion chain of a vibration harvester.', effect: 'Left: stress produces surface charge (direct effect). Right: applied voltage produces strain (converse effect).', cantilever: ['Bimorph cantilever studied in the project (thesis Fig. 4-1).', 'Poling direction and parallel electrical connection (thesis Fig. 2-5).'] },
      fig: { direct: 'Direct effect', converse: 'Converse effect' }
    },

    ar: {
      intro: 'مكتبة منظَّمة مبنية على مشروع التخرج المرجعي. كل موضوع قصير يمكن قراءته في دقائق، ويقود إلى أدوات التصميم والمحاكاة.',
      topics: [
        { id: 'harvesting', title: 'حصد الطاقة', html: `
<p class="lead">يلتقط حصد الطاقة الاهتزازية الطاقةَ الميكانيكية الموجودة أصلاً في المحيط — الآلات والمركبات والمنشآت وخطوات المشي — ويحوّلها إلى كهرباء تغذّي الإلكترونيات منخفضة الاستهلاك، مما يقلّل الاعتماد على البطاريات والأسلاك.</p>
${figFlowAr}
<p>تُستخدم ثلاث آليات تحويل شائعة: الكهرومغناطيسية والكهروستاتيكية والكهروضغطية. وتتميّز المحوّلات الكهروضغطية بأنها تولّد جهداً مباشرةً من الانفعال، ببنية صلبة مدمجة واستجابة ديناميكية سريعة.</p>
<h3>مجالات الاستخدام</h3>
<ul><li>الحساسات اللاسلكية وأجهزة إنترنت الأشياء ذاتية التغذية في أماكن يصعب فيها استبدال البطاريات.</li><li>مراقبة حالة الآلات والمنشآت، حيث يكون الاهتزاز نفسه هو الكمية المُراقَبة.</li><li>الإلكترونيات منخفضة القدرة التي تعمل بدورات تشغيل متقطعة من طاقة مخزّنة.</li></ul>
<h3>مؤشرات الأداء</h3>
<ul><li><b>جهد الذروة والجهد الفعّال</b>: \\(V_{rms} = V_{peak}/\\sqrt2\\) للإثارة التوافقية، ويوضّح PiezoLab دائماً أيّهما يُعرض.</li><li><b>القدرة المتوسطة</b> في حمل مقاوم: \\(P_{avg} = V_{rms}^2/R_L = V_{peak}^2/(2R_L)\\).</li><li><b>كثافة القدرة الحجمية</b>: \\(P_{avg}\\) مقسومة على حجم المادة الفعالة \\(2bLt_p\\) (البند 3.3.5).</li><li><b>الحمل الأمثل</b>: تبلغ القدرة ذروتها عند مقاومة حمل محددة تعتمد على السعة الداخلية والتردد، وتتلاشى عند الدارة القصيرة والمفتوحة.</li></ul>
<h3>لماذا التشغيل دون الرنين</h3>
<p>يبيّن المشروع المرجعي أن معظم مصادر الاهتزاز في المنشآت والآلات الدوّارة تقع تقريباً في النطاق 10–30 Hz، ولذلك اختير تردد تشغيل 25 Hz أسفل التردد الطبيعي الأول (41.73 Hz) لإبقاء العارضة في النطاق الخطي المستقر وحماية طبقات PZT-5H الهشّة (البند 2.2.5).</p>
<p class="note">التالي: شاهد أثر تردد التشغيل على القدرة في <a href="#simulate">المحاكاة</a>.</p>` },

        { id: 'effect', title: 'الظاهرة الكهروضغطية', html: `
<p class="lead">في عام 1880 أثبت الأخوان بيير وجاك كوري أن بعض البلورات التي تفتقر إلى مركز تناظر تولّد شحنة كهربائية عند تعريضها لإجهاد — وهو <b>التأثير المباشر</b>. وفي 1881 استنتج غابرييل ليبمان نظرياً <b>التأثير العكسي</b> (انفعال ناتج عن مجال مطبَّق)، ثم أكّده الأخوان كوري تجريبياً.</p>
${figEffect}
<h3>المعادلات التأسيسية الخطية (صيغة الانفعال–الشحنة)</h3>
<p>وفق مبدأ التراكب، لكلٍّ من الانفعال الكلي والإزاحة الكهربائية مساهمة ميكانيكية وأخرى كهربائية (المعادلتان 1.2 و2.2):</p>
<div class="eq">\\[ S = s^{E}\\,\\sigma + d\\,E \\qquad D = d\\,\\sigma + \\varepsilon^{T} E \\]</div>
<h3>صيغة الإجهاد–الشحنة المعتمدة في النموذج</h3>
<p>للعارضة النحيفة (إجهاد مستوٍ أحادي المحور على امتداد \\(x\\) ومجال عبر السماكة \\(z\\)) يعتمد المشروع (المعادلتان 1.3–2.3):</p>
<div class="eq">\\[ \\sigma_p = Y_p S - e_{31}E_3, \\qquad D_3 = e_{31}S + \\varepsilon_{33}^{S}E_3, \\qquad e_{31}=Y_p d_{31} \\]</div>
<h3>الاستقطاب (Poling)</h3>
<p>بعد التلبيد تحتوي حبيبات PZT على مجالات فيروكهربائية عشوائية الاتجاه فتكون محصّلة الاستقطاب صفراً. تُسخَّن المادة دون درجة كوري \\(T_c\\) ويُطبَّق مجال مستمر قدره نحو 1–2 kV/mm لمحاذاة المجالات، فيبقى استقطاب متبقٍّ \\(P_r\\) بعد إزالة المجال. وتجاوز \\(T_c\\) أو تطبيق مجالات قريبة من المجال القسري \\(E_c\\) يعرّض المادة لإزالة الاستقطاب.</p>
<h3>أنساق التشغيل</h3>
<p>تعمل العارضة الكابولية في <b>النسق 31</b>: المجال عبر السماكة (الاتجاه 3) والانفعال على امتداد الطول (الاتجاه 1). يولّد الانحناء انفعالاً محورياً كبيراً بقوى صغيرة، ولذلك يُعدّ هذا النسق الخيار العملي لحصد الطاقة في الترددات المنخفضة رغم أن \\(|d_{31}|\\) أصغر من \\(d_{33}\\).</p>` },

        { id: 'materials', title: 'المواد الكهروضغطية', html: `
<p class="lead">يُصنَّف خزف PZT إلى <b>ليّن</b> (مثل PZT-5A وPZT-5H — مُشاب بأيونات مانحة، جدران مجالات متحركة، معاملات \\(d_{ij}\\) وسماحية مرتفعة) و<b>صلب</b> (مثل PZT-4 وPZT-8 — مُشاب بأيونات قابلة، عامل جودة ميكانيكي \\(Q_m\\) مرتفع). المقارنة أدناه وفق الجدول (2-2) في المشروع.</p>
<div class="scroll"><table class="stack"><thead><tr><th>الصنف</th><th>أمثلة</th><th>أبرز الخصائص</th><th>في حصد الطاقة</th></tr></thead><tbody>
<tr><td>البلورات المنفردة الطبيعية</td><td>الكوارتز (α-SiO₂)</td><td>اقتران ضعيف، d₁₁ ≈ 2.3 pC/N، ‏Qm ~ 10⁵</td><td>استقرار عالٍ لكن المردود ضئيل</td></tr>
<tr><td>الخزفيات الفيروكهربائية الكتلية</td><td>PZT-5H، PZT-5A، PZT-4، BaTiO₃</td><td>معاملات وسماحية مرتفعة (d₃₁ ≈ −175 إلى −320 pC/N لـ PZT-5H)، هشّة ومنخفضة التكلفة</td><td>الأكثر استخداماً في العارضات الماكروية — المعتمدة في المشروع</td></tr>
<tr><td>البلورات المنفردة الاسترخائية</td><td>PMN-PT، PZN-PT</td><td>d₃₃ > 2000 pC/N، ‏k₃₃ ≈ 0.94، ‏Tc ≈ 130–170 °C</td><td>أعلى كثافة قدرة لكنها باهظة وهشّة</td></tr>
<tr><td>البوليمرات الكهروضغطية</td><td>PVDF، P(VDF-TrFE)</td><td>مرنة، εr ≈ 10، معاملات ضعيفة (d₃₁ ≈ 21 pC/N)</td><td>للأجهزة المرنة والقابلة للارتداء؛ مردود أقل</td></tr>
<tr><td>المركّبات الكهروضغطية</td><td>MFC، مركّبات 1-3</td><td>ألياف PZT في إيبوكسي بأقطاب متداخلة</td><td>للأسطح المنحنية؛ تصنيع معقّد وسعة منخفضة</td></tr>
<tr><td>الأغشية الرقيقة</td><td>ZnO، AlN، PZT على السيليكون</td><td>سماكات دون الميكرومتر، متوافقة مع MEMS</td><td>للحساسات الدقيقة المدمجة؛ حجم فعّال صغير</td></tr></tbody></table></div>
<h3>PZT-5H: القيم المنشورة مقابل مدخلات النموذج</h3>
<div class="scroll"><table><thead><tr><th>الخاصية</th><th>Erturk & Inman (2011)</th><th>مدخل MATLAB</th><th>مدخل COMSOL</th></tr></thead><tbody>
<tr><td>الكثافة ρ<sub>p</sub></td><td>7500 kg/m³</td><td>7600 kg/m³</td><td>7600 kg/m³</td></tr>
<tr><td>معامل يونغ Y<sub>p</sub> = 1/s₁₁ᴱ</td><td>60.6 GPa</td><td>63 GPa</td><td>63 GPa</td></tr>
<tr><td>d₃₁</td><td>−274 pC/N</td><td>−175 pC/N (≡ e₃₁ = −11.025 C/m²)</td><td>e₃₁ = −11.025 C/m²</td></tr>
<tr><td>ε₃₃ᵀ/ε₀ · ε₃₃ˢ/ε₀</td><td>3400 · 1470</td><td>ε̄₃₃ = 2.196×10⁻⁸ F/m</td><td>ε₃₃ˢ/ε₀ = 1433.6</td></tr>
<tr><td>درجة حرارة كوري</td><td>193 °C</td><td>—</td><td>—</td></tr></tbody></table></div>
<p class="note">لماذا d₃₁ = −175 pC/N في MATLAB؟ يُهمل النموذج أحادي البعد أثر نسبة بواسون والتأثيرات العرضية، لذا اختير d₃₁ مكافئ بحيث يعطي \\(Y_p d_{31}\\) معامل الإجهاد نفسه e₃₁ = −11.025 C/m² المستخدم في مادة COMSOL ثلاثية الأبعاد، وتتضمّن ε̄₃₃ حدود المصفوفة المختزلة (البند 3.4.2).</p>
<p>تعرض أداة التصميم أيضاً PZT-5A وPVDF بقيم استرشادية من الأدبيات للاستكشاف فقط؛ وهذه القيم <b>لم</b> يجرِ التحقق منها في المشروع المرجعي، وهي مُعلَّمة في الواجهة.</p>` },

        { id: 'cantilever', title: 'نظرية العارضة الكابولية', html: `
<p class="lead">العارضة الكابولية مثبتة من طرف وحرة من الآخر. والحاصد المدروس عارضة <b>ثنائية الطبقة (Bimorph)</b>: ركيزة من الألومنيوم 1050 بين طبقتين متماثلتين من PZT-5H، مثبتة من طرف ومُثارة من قاعدتها.</p>
${figBeam}
<div class="kv"><div><b>L</b><span>150 mm</span></div><div><b>b</b><span>25 mm</span></div><div><b>t<sub>s</sub></b><span>1.00 mm (ألومنيوم)</span></div><div><b>t<sub>p</sub></b><span>0.25 mm (لكل طبقة)</span></div><div><b>w<sub>base</sub></b><span>1.0 mm</span></div><div><b>R<sub>L</sub></b><span>8 kΩ</span></div></div>
<h3>كينماتيكا الانحناء</h3>
<p>وفق فرضيات أويلر–برنولي تبقى المقاطع مستوية وعمودية على المحور المحايد (\\(z=0\\) في منتصف الركيزة). وتُعطى الإزاحة المحورية والانفعال بالعلاقتين (4.3 و5.3):</p>
<div class="eq">\\[ u(x,z,t) = -z\\,\\frac{\\partial w}{\\partial x}, \\qquad S(x,z,t) = -z\\,\\frac{\\partial^2 w}{\\partial x^2} \\]</div>
<p>عند انحناء العارضة تتعرّض إحدى الطبقتين للشد والأخرى للانضغاط. تُستقطب الطبقتان في الاتجاه نفسه (+z)، وتلامس الأقطاب الداخلية الألومنيوم المؤرَّض، ويُربط القطبان الخارجيان بطرف خرج واحد: <b>التوصيل على التوازي</b>، فتتجمّع الشحنات وتتضاعف السعة المكافئة.</p>
${figPoling}
<h3>الاهتزاز الحر والترددات الطبيعية</h3>
<p>في غياب الاقتران الكهربائي (دارة قصيرة) تحقق العارضة المعادلة \\(YI_{eq}\\,w'''' + m_{eq}\\,\\ddot w = 0\\) بشروط التثبيت والطرف الحر \\(w(0)=w'(0)=0\\) و\\(w''(L)=w'''(L)=0\\). ويعطي الحل الكلاسيكي لأويلر–برنولي:</p>
<div class="eq">\\[ f_r = \\frac{\\lambda_r^2}{2\\pi L^2}\\sqrt{\\frac{YI_{eq}}{m_{eq}}}, \\qquad 1 + \\cos\\lambda_r\\cosh\\lambda_r = 0 \;\\Rightarrow\; \\lambda_r = 1.8751,\\ 4.6941,\\ 7.8548,\\ 10.9955 \\]</div>
<p>النسب \\((\\lambda_r/\\lambda_1)^2 = 1 : 6.27 : 17.55 : 34.39\\) هي نفسها نسب الترددات التي أعطاها نموذج العناصر المحدودة في المشروع (الجدول 5-1). وللعارضة المرجعية \\(\\sqrt{YI_{eq}/m_{eq}} = \\sqrt{0.4576/0.1625} = 1.678\\ \\text{m}^2/\\text{s}\\)، فيكون \\(f_1 = 3.516 \\times 1.678 / (2\\pi \\times 0.15^2) \\approx 41.7\\) Hz مطابقاً للقيمة 41.73 Hz.</p>
<h3>كيف تضبط الأبعاد العارضة</h3>
<ul><li>\\(f_1 \\propto \\dfrac{1}{L^2}\\): الطول هو أقوى أداة لتغيير التردد.</li><li>تزداد \\(YI_{eq}\\) تقريباً مع مكعب السماكة بينما تزداد \\(m_{eq}\\) خطياً، لذا يرتفع \\(f_1\\) بما يقارب التناسب مع السماكة — راجع <a href="#analyze">التردد الطبيعي مقابل السماكة</a>.</li><li>العرض \\(b\\) يضاعف \\(YI_{eq}\\) و\\(m_{eq}\\) بالنسبة نفسها، فلا يغيّر \\(f_1\\) بينما يزيد مساحة الأقطاب والسعة.</li></ul>
<h3>لماذا النسق الأول</h3>
<p>في النسق الأول تحافظ \\(\\partial^2 w/\\partial x^2\\) على إشارة واحدة على كامل الطول، فتكون كل طبقة في شدّ خالص أو انضغاط خالص وتتجمّع الشحنات بانتظام على القطب المستمر. أما من النسق الثاني فما فوق فتظهر نقاط انقلاب (مثل \\(x \\approx 0.117\\) m في النسق الثاني) فتُلغي الشحنات المتعاكسة بعضها جزئياً على القطب نفسه — <b>إلغاء الشحنة</b> (البند 1.3.5).</p>` },

        { id: 'model', title: 'النمذجة الرياضية', html: `
<p class="lead">يحوّل المشروع المسألة الكهروميكانيكية المقترنة إلى مسألة ميكانيكية مألوفة: يدخل الأثر الكهربائي في معادلة أويلر–برنولي على هيئة عزم انحناء داخلي مكافئ، وتُغلَق المنظومة بمعادلة الدائرة الكهربائية.</p>
<h3>1 · الفرضيات</h3>
<ul><li>عارضة أويلر–برنولي نحيفة (\\(L/(t_s+2t_p) \\gg 10\\))؛ إهمال تشوهات القص والقصور الدوراني.</li><li>سلوك مرن وكهروضغطي خطي؛ انفعالات صغيرة.</li><li>التصاق تام؛ إهمال سماكة اللاصق والأقطاب.</li><li>مقطع متماثل ومجال منتظم \\(E_3 = V(t)/t_p\\)؛ النسق 31 فقط.</li><li>لا تخميد ميكانيكي — يقتصر التخميد على الأثر الكهربائي لمقاومة الحمل.</li></ul>
<h3>2 · الإجهادات وعزم الانحناء</h3>
<div class="eq">\\[ \\sigma_s = -Y_s z\\,\\frac{\\partial^2 w}{\\partial x^2}, \\qquad \\sigma_p = -Y_p z\\,\\frac{\\partial^2 w}{\\partial x^2} - Y_p d_{31}\\frac{V(t)}{t_p} \\]</div>
<div class="eq">\\[ M(x,t) = -YI_{eq}\\,\\frac{\\partial^2 w}{\\partial x^2} + M_p(t), \\qquad M_p(t) = -M_e V(t) \\]</div>
<h3>3 · الثوابت المكافئة للمقطع</h3>
<div class="eq">\\[ YI_{eq} = b\\left[\\frac{Y_s t_s^3}{12} + \\frac{Y_p t_p}{6}\\left(4t_p^2 + 6t_pt_s + 3t_s^2\\right)\\right] = 0.4576\\ \\text{N}\\cdot\\text{m}^2 \\]</div>
<div class="eq">\\[ m_{eq} = \\rho_s b t_s + 2\\rho_p b t_p = 0.1625\\ \\text{kg/m}, \\qquad M_e = Y_p d_{31} b (t_p + t_s) = -3.4453\\times10^{-4}\\ \\text{N}\\cdot\\text{m/V} \\]</div>
<h3>4 · معادلة الحركة الحاكمة (17.3)</h3>
<div class="eq">\\[ YI_{eq}\\frac{\\partial^4 w}{\\partial x^4} + m_{eq}\\frac{\\partial^2 w}{\\partial t^2} - \\frac{\\partial^2 M_p(x,t)}{\\partial x^2} = 0 \\]</div>
<h3>5 · معادلة الدائرة المقترنة (18.3–24.3)</h3>
<p>بتكامل \\(D_3\\) على القطبين نحصل على الشحنة، وبتطبيق قانون أوم على الحمل:</p>
<div class="eq">\\[ C_p\\frac{dV}{dt} + \\frac{V}{R_{load}} - M_e\\frac{\\partial}{\\partial t}\\left(\\left.\\frac{\\partial w}{\\partial x}\\right|_{x=L} - \\left.\\frac{\\partial w}{\\partial x}\\right|_{x=0}\\right) = 0, \\qquad C_p = 2\\,\\frac{\\bar\\varepsilon_{33} b L}{t_p} = 6.5888\\times10^{-7}\\ \\text{F} \\]</div>
<h3>6 · العناصر المحدودة بطريقة جاليركين</h3>
<p>تُقسَّم العارضة إلى \\(n = 50\\) عنصراً ثنائي العقدة (\\(l = 3\\) mm) بدوال شكل هيرميت التكعيبية؛ لكل عقدة إزاحة \\(w_i\\) وميل \\(\\theta_i\\). ومع درجة حرية الجهد يصبح المجموع 102 + 1 = <b>103</b> درجات حرية مقترنة.</p>
<div class="eq">\\[ [k_e] = \\frac{YI_{eq}}{l^3}\\begin{bmatrix}12&6l&-12&6l\\\\6l&4l^2&-6l&2l^2\\\\-12&-6l&12&-6l\\\\6l&2l^2&-6l&4l^2\\end{bmatrix},\\quad [m_e] = \\frac{m_{eq}l}{420}\\begin{bmatrix}156&22l&54&-13l\\\\22l&4l^2&13l&-3l^2\\\\54&13l&156&-22l\\\\-13l&-3l^2&-22l&4l^2\\end{bmatrix} \\]</div>
<div class="eq">\\[ \\{\\theta_e\\} = M_e\\,[0,\\,-1,\\,0,\\,1]^T \\qquad \\begin{bmatrix}[K]-\\omega^2[M] & \\{\\Theta\\}\\\\ j\\omega\\{\\Theta\\}^T & j\\omega C_p + \\frac{1}{R_L}\\end{bmatrix}\\begin{Bmatrix}\\{U\\}\\\\V\\end{Bmatrix} = \\begin{Bmatrix}\\{F\\}\\\\0\\end{Bmatrix} \\]</div>
<h3>7 · إثارة القاعدة والمخرجات</h3>
<p>تُثار القاعدة توافقياً: \\(w_1 = w_{base}\\) و\\(\\theta_1 = 0\\)، وتُطبَّق برمجياً بالعلاقة \\(F = F - K(:,1)\\,w_{base}\\). وبعد الحل:</p>
<div class="eq">\\[ w_{tip} = |w_{n+1}|,\\quad V_{peak} = |V|,\\quad V_{rms} = \\frac{V_{peak}}{\\sqrt2},\\quad P_{avg} = \\frac{V_{rms}^2}{R_L} = \\frac{V_{peak}^2}{2R_L} \\]</div>
<p class="note">يطبّق محرك الحساب في PiezoLab هذه المنظومة نفسها بلغة JavaScript ويعيد إنتاج نتائج MATLAB في المشروع (f₁ = 41.73 Hz، ‏w<sub>tip</sub> = 1.8899 mm، ‏V<sub>peak</sub> = 2.6904 V، ‏P = 452.38 µW عند 25 Hz). راجع جدول التحقق في <a href="#analyze">التحليل</a>.</p>` },

        { id: 'applications', title: 'التطبيقات العملية', html: `
<p class="lead">تناسب هذه الحاصدات الإلكترونيات التي تحتاج إلى قدرة صغيرة ومستقرة في أماكن يتوفر فيها الاهتزاز باستمرار.</p>
<ul><li><b>عُقد الحساسات اللاسلكية</b> التي تقيس وتخزّن الطاقة وترسل البيانات على دفعات قصيرة.</li><li><b>مراقبة حالة الآلات</b> كالمضخات والمحركات وصناديق التروس، حيث يكون الاهتزاز المغذّي هو الإشارة المراقَبة أيضاً.</li><li><b>مراقبة السلامة الإنشائية</b> للجسور والمباني تحت إثارة المرور والرياح.</li><li><b>أجهزة إنترنت الأشياء</b> في أماكن يكون فيها استبدال البطاريات مكلفاً أو غير آمن.</li></ul>
<p>تضيف الأنظمة العملية مرحلة تكييف للقدرة (مقوّم تيار متردد–مستمر، ومكثّف أو بطارية للتخزين، وربما دوائر استخلاص SSHI/SECE)؛ أما المشروع المرجعي فيمثّل حملاً مقاوماً صرفاً ويقترح هذه الدوائر عملاً مستقبلياً.</p>
<p class="note">استكشف كل تطبيق في صفحة <a href="#applications">التطبيقات</a>.</p>` }
      ],
      caps: { harvesting: 'سلسلة تحويل الطاقة في حاصد الاهتزاز.', effect: 'يساراً: الإجهاد يولّد شحنة سطحية (التأثير المباشر). يميناً: الجهد المطبَّق يولّد انفعالاً (التأثير العكسي).', cantilever: ['العارضة ثنائية الطبقة المدروسة في المشروع (الشكل 4-1).', 'اتجاه الاستقطاب والتوصيل الكهربائي على التوازي (الشكل 2-5).'] },
      fig: { direct: 'التأثير المباشر', converse: 'التأثير العكسي' }
    }
  };
  T.figBeam = figBeam;
  root.PIEZO_CONTENT = T;
})(window);
