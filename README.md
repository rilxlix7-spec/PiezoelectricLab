# PiezoLab – Piezoelectric Energy Harvesting Platform

*Explore. Learn. Design. Simulate.*

PiezoLab is a bilingual (English / Arabic) web platform for piezoelectric vibration energy harvesting. It does two jobs:

1. **Scientific platform.** It presents the reference graduation project, its verified MATLAB/COMSOL results and a learning library.
2. **Engineering laboratory.** Visitors design, simulate, analyze and compare bimorph cantilever harvesters with a live finite-element engine.

The scientific foundation is the graduation project *"Vibrational Energy Harvesting Using Piezoelectric Materials: Analysis of an Aluminum Cantilever Beam with Two PZT-5H Layers"* (prepared by Emtenan Ebrahim Grifa; supervised by Eng. Al Kasim Camour; 2026).

---

## 1. Features

| Section | What it does |
|---|---|
| **Home** | Animated beam driven by the engine. A labelled **Reference model results** panel shows f₁ = 41.73 Hz, f = 25 Hz, R_L = 8 kΩ, V_peak = 2.6904 V (V_rms = 1.9024 V), P = 452.38 µW and the 5.11 % MATLAB–COMSOL power difference. It also gives a consistency check, P = V_peak²/(2R_L). |
| **Case study** | The original project: overview, beam configuration, material inputs, mathematical model, MATLAB methodology (the 4 scripts), COMSOL validation tables, main findings, recommendations and references. Marked as *Original research result*. |
| **Learn** | Library in EN/AR covering the piezoelectric effect, energy harvesting, materials, cantilever beam theory (including the analytical check of f₁), mathematical modeling (eqs. 1.3–24.3, FEM matrices) and applications. Equations are rendered with KaTeX, which is bundled locally. |
| **Design** | Change geometry, materials (PZT-5H from the thesis; PZT-5A and PVDF flagged as literature values; custom), excitation, load and mesh. The page shows a beam preview, cross-section, section constants, f₁–f₄, operating point, optimal load and engineering warnings (near resonance, field near the coercive value, large deflection). You can save, load, delete, export and import designs as JSON. |
| **Simulate** | Sliders for L, b, tₛ, tₚ, f, R_L and w_base. The beam is animated in time, with a voltage trace, live readouts, the frequency response (power, voltage or tip displacement over a selectable range) and the first four mode shapes. Every value is recomputed by the FEM. Precomputed thesis points are drawn as ◇. |
| **Analyze** | Power vs tₚ, power vs f, voltage or power vs R_L (optimum marked), and f₁ vs thickness (tₛ, tₚ or total). Up to 4 configurations can be overlaid: the current design, thesis variants or saved designs. There is a comparison table, an "at first resonance" mode, and validation tables against thesis Tables 5-1 to 5-6. Each chart exports to SVG, PNG or CSV. |
| **Theme & language** | Dark/light switch in the header, saved in the browser (localStorage) and applied before the page paints; follows the system setting until chosen. Full English/Arabic interface with LTR/RTL layouts. |
| **Applications** | Wireless sensors, machinery monitoring, bridges and SHM, IoT, and low-power electronics. |
| **Research** | The thesis, its 12 references with search and type filter, educational resources, and a **contribution form with moderation** (pending → approved/rejected). |

### Calculation engine (`public/js/engine.js`)

The engine is a line-by-line port of the thesis MATLAB code (Appendix A: `Modal_FRF.m`, `Fixed_25Hz.m`, `Mode1_Load.m`, `Parametric_25Hz.m`):

- Euler–Bernoulli bimorph with 50 Hermite cubic elements and 103 coupled DOF (102 mechanical + 1 voltage).
- YI_eq, m_eq, M_e and C_p exactly as in the thesis (§4.3.2). The coupled system [K − ω²M, Θ; jωΘᵀ, jωC_p + 1/R_L].
- Base excitation applied as `F = F − K(:,1)·w_base`.
- A banded complex solver, so a 10,000-point frequency sweep takes about 0.4 s. The generalised eigenproblem is solved by Cholesky reduction followed by Householder/QL.
- Optimal load search, and the single-mode reduced model (`Mode1_Load.m`).
- Optional Rayleigh damping. It is **off by default**: the thesis model is undamped and lists damping as future work.
- The same file runs in the browser and in Node (the server uses it for `/api/simulate`).

**Validation:** `npm test` checks the engine against thesis Tables 5-1, 5-2, 5-3 and 5-4 and Fig. 5-2. Every published digit is reproduced, for example f₁ = 41.73 Hz, w_tip = 1.8899 mm, V_peak = 2.6904 V, P = 452.38 µW, and all 12 parametric cases.

---

## 2. Project structure

```
piezolab/
├── public/                 static frontend (works on its own)
│   ├── index.html          single-page app (hash routes #home #project #learn #design #simulate #analyze #applications #research)
│   ├── css/app.css
│   ├── js/engine.js        FEM engine (browser + Node)
│   ├── js/app.js           router, pages, interactions
│   ├── js/charts.js        SVG charts (axes with units, log scales, hover, SVG/PNG/CSV export)
│   ├── js/store.js         storage adapter: REST API → Claude artifact db → localStorage
│   ├── js/i18n.js          UI strings EN/AR
│   ├── js/content.js       library content EN/AR
│   ├── data/reference.js   thesis results (precomputed, labelled as such)
│   └── vendor/katex/       KaTeX 0.16.9 (MIT)
├── server/
│   ├── server.js           Express app + REST API
│   ├── db.js               SQLite connection
│   └── schema.sql          database schema
├── tests/                  node:test suites (engine + API)
├── Dockerfile
└── package.json
```

## 3. Running locally

Requirements: Node.js 18+ (20 or 22 recommended).

```bash
npm install
ADMIN_TOKEN="choose-a-long-random-string" npm start
# open http://localhost:3000
npm test        # engine + API tests
```

Environment variables:

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | 3000 | HTTP port |
| `DB_FILE` | `data/piezolab.db` | SQLite file |
| `ADMIN_TOKEN` | *(empty: moderation disabled)* | Bearer token for moderation endpoints. In the UI, open Research → "Admin token" to approve or reject submissions. |

**Frontend only:** `public/` also works on its own on any static host (GitHub Pages, Netlify, S3). In that case designs and submissions are kept in the visitor's browser (localStorage).

## 4. REST API

| Method | Path | Notes |
|---|---|---|
| GET | `/api/health` | health check |
| GET | `/api/materials` | presets, defaults, validation limits |
| POST | `/api/simulate` | `{ params, optimalLoad?, sweep?: {f0,f1,N} }` → modes, operating point, deflection shape (server-side FEM) |
| GET / POST | `/api/designs` | per-browser designs (header `X-Client-Id`) |
| DELETE | `/api/designs/:id` | |
| GET | `/api/resources` | approved community resources |
| POST | `/api/submissions` | suggest a resource (validated, rate-limited) |
| GET | `/api/submissions/mine` | |
| GET | `/api/admin/submissions` | `Authorization: Bearer ADMIN_TOKEN` |
| PATCH | `/api/admin/submissions/:id` | `{status: "approved" \| "rejected"}` |
| DELETE | `/api/admin/resources/:id` | unpublish |

Security measures: helmet CSP and headers, a 64 KB JSON limit, rate limiting (120 requests/min; 30 writes/hour), server-side validation of every field, prepared SQL statements, `https://`-only links, a timing-safe admin token comparison, and all user content rendered as text (never as HTML).

## 5. Database (SQLite)

See `server/schema.sql`. There are two tables:

- **`designs`**: id, client_id, name, params_json (validated SI units), created and updated times.
- **`submissions`**: bibliographic fields, status (`pending` / `approved` / `rejected`), created and reviewed times.

## 6. Deployment

**Docker**

```bash
docker build -t piezolab .
docker run -p 3000:3000 -e ADMIN_TOKEN=... -v piezolab-data:/app/data piezolab
```

**Render / Railway / Fly.io:** create a Node web service with build command `npm install` and start command `npm start`. Set `ADMIN_TOKEN` and attach a persistent disk mounted at `/app/data`.

**VPS:** run `npm ci --omit=dev`, then keep the process running with `pm2 start server/server.js --name piezolab`, behind nginx with HTTPS.

## 7. Scientific integrity and limitations

- Reference results (Home panel, Case study, ◇ points, validation tables) are **precomputed numerical results from the thesis** (MATLAB 1D FEM / COMSOL 2D). They are not experimental measurements.
- Live results come from the same 1D model. Its assumptions, and therefore its limits, are the thesis assumptions: linear behaviour, small deflections, perfect bonding, 31-mode, and no mechanical damping. Near resonance the undamped model predicts very large responses. The UI warns about this, as the thesis does.
- PZT-5A and PVDF presets use indicative literature values that were **not validated** in the reference project. They are flagged in the UI.
- Not modelled: tip mass, non-linear and hysteretic behaviour, rectifier and storage circuits, and segmented electrodes (all listed as future work in the thesis).
- The tₚ = 0.15 mm R_opt in thesis Fig. 5-6 is a labelled marker (16.3 kΩ). The engine's 100-point scan finds the peak at 14.85 kΩ, with almost identical power (8.94 W vs 8.937 W). Both values are shown.

## 8. License

Code: MIT. KaTeX: MIT (see `public/vendor/katex/LICENSE`). Scientific content and results © the author of the reference graduation project.
