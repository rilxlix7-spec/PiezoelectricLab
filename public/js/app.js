/* PiezoLab application */
{
'use strict';
const E = window.PiezoEngine, REF = window.PIEZO_REF, I18N = window.PIEZO_I18N, CONTENT = window.PIEZO_CONTENT, Store = window.PiezoStore, Chart = window.PiezoChart;
const { esc, fmtVal } = window.PiezoFmt;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const LS = Store.LS;

/* ---------------- i18n ---------------- */
let lang = LS.get('pl.lang', (navigator.language || 'en').startsWith('ar') ? 'ar' : 'en');
const t = k => (I18N[lang] && I18N[lang][k] != null ? I18N[lang][k] : (I18N.en[k] != null ? I18N.en[k] : k));
function applyLang() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $$('[data-i18n]').forEach(el => { const v = t(el.dataset.i18n); if (typeof v === 'string') el.textContent = v; });
  $('#langBtn').textContent = t('lang'); $('#menuBtn').setAttribute('aria-label', t('menu')); $('#langBtn').lang = lang === 'ar' ? 'en' : 'ar';
  LS.set('pl.lang', lang);
}

/* ---------------- toast ---------------- */
let toastT; function toast(msg) { const el = $('#toast'); el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 3200); }

/* ---------------- downloads ---------------- */
let dl = null; if (window.claude && claude.use) claude.use('downloads').then(d => dl = d).catch(() => {});
async function saveFile(filename, data, csvFallback) {
  try {
    if (dl) { await dl.save({ filename, data }); toast(t('exp.saved')); return; }
    if (location.protocol.startsWith('http') && !window.claude) {
      const blob = data instanceof Blob ? data : new Blob([data]);
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast(t('exp.saved')); return;
    }
    throw new Error('no download');
  } catch (e) {
    if (e && e.code === 'declined') return;
    if (csvFallback) { try { await navigator.clipboard.writeText(csvFallback); toast(t('exp.fail')); } catch (_) { toast(t('err.generic')); } }
    else toast(t('err.generic'));
  }
}
function exportButtons(host, getChart, base) {
  host.innerHTML = `<button class="small" data-k="svg">${t('exp.svg')}</button><button class="small" data-k="png">${t('exp.png')}</button><button class="small" data-k="csv">${t('exp.csv')}</button><button class="small" data-k="copy">${t('exp.copy')}</button>`;
  host.onclick = async e => {
    const k = e.target.dataset.k; if (!k) return; const c = getChart(); if (!c) return;
    const name = 'PiezoLab_' + base;
    if (k === 'svg') saveFile(name + '.svg', c.toSVGString(), c.toCSV());
    else if (k === 'png') { try { const b = await c.toPNGBlob(); saveFile(name + '.png', b, c.toCSV()); } catch (_) { toast(t('err.generic')); } }
    else if (k === 'csv') saveFile(name + '.csv', c.toCSV(), c.toCSV());
    else { try { await navigator.clipboard.writeText(c.toCSV()); toast(t('exp.copied')); } catch (_) { toast(t('err.generic')); } }
  };
}

/* ---------------- design state ---------------- */
const PIEZO = E.MATERIALS.piezo, SUB = E.MATERIALS.substrate;
function defaultDesign() { return Object.assign({}, E.DEFAULTS, { piezo: 'PZT-5H', substrate: 'Aluminium 1050' }); }
let design = Object.assign(defaultDesign(), LS.get('pl.design', {}));
function engineParams(d) { const p = {}; for (const k of Object.keys(E.DEFAULTS)) p[k] = d[k]; return p; }
const modelCache = new Map();
function model(d) {
  const p = engineParams(d || design), key = JSON.stringify(p);
  if (modelCache.has(key)) return modelCache.get(key);
  const m = E.createModel(p); if (modelCache.size > 60) modelCache.clear(); modelCache.set(key, m); return m;
}
function isThesisBeam(d) { const p = engineParams(d), q = E.DEFAULTS; return ['L', 'b', 'ts', 'tp', 'Ys', 'rhos', 'Yp', 'rhop', 'd31', 'eps33', 'wbase', 'n', 'alpha', 'beta'].every(k => Math.abs(p[k] - q[k]) <= Math.abs(q[k]) * 1e-9); }
function persist() { LS.set('pl.design', design); }

/* Parameter UI definitions (display units) */
const PDEF = {
  L: { g: 'geom', u: 'mm', k: 1e-3, min: 30, max: 400, step: 1 },
  b: { g: 'geom', u: 'mm', k: 1e-3, min: 5, max: 80, step: 0.5 },
  ts: { g: 'geom', u: 'mm', k: 1e-3, min: 0.1, max: 4, step: 0.01 },
  tp: { g: 'geom', u: 'mm', k: 1e-3, min: 0.05, max: 1.5, step: 0.01 },
  Yp: { g: 'mat', u: 'GPa', k: 1e9, min: 1, max: 150, step: 0.1 },
  rhop: { g: 'mat', u: 'kg/m³', k: 1, min: 500, max: 12000, step: 10 },
  d31: { g: 'mat', u: 'pC/N', k: 1e-12, min: -400, max: 400, step: 1 },
  eps33: { g: 'mat', u: '×10⁻⁸ F/m', k: 1e-8, min: 0.001, max: 6, step: 0.0001 },
  Ys: { g: 'mat', u: 'GPa', k: 1e9, min: 1, max: 300, step: 0.5 },
  rhos: { g: 'mat', u: 'kg/m³', k: 1, min: 500, max: 20000, step: 10 },
  f: { g: 'exc', u: 'Hz', k: 1, min: 1, max: 2000, step: 0.1, log: true },
  wbase: { g: 'exc', u: 'mm', k: 1e-3, min: 0.05, max: 5, step: 0.05 },
  RL: { g: 'exc', u: 'kΩ', k: 1e3, min: 0.1, max: 10000, step: 0.1, log: true },
  n: { g: 'adv', u: '', k: 1, min: 10, max: 120, step: 1 },
  alpha: { g: 'adv', u: '1/s', k: 1, min: 0, max: 20, step: 0.01, damp: true },
  beta: { g: 'adv', u: 's', k: 1e-6, min: 0, max: 100, step: 0.01, damp: true, uLabel: '×10⁻⁶ s' }
};
const disp = (k, v) => +(v / PDEF[k].k).toPrecision(6);

/* ---------------- router ---------------- */
const PAGES = ['home', 'project', 'learn', 'design', 'simulate', 'analyze', 'applications', 'research'];
let current = null;
function route() {
  let h = (location.hash || '#home').slice(1); if (!PAGES.includes(h)) h = 'home';
  if (h !== current) {
    current = h;
    $$('section.page').forEach(s => s.classList.toggle('on', s.id === 'p-' + h));
    $$('nav.main a').forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + h ? 'page' : 'false'));
    $('#mainNav').classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', 'false');
    window.scrollTo(0, 0);
    document.title = (h === 'home' ? '' : t('nav.' + h) + ' · ') + 'PiezoLab – Piezoelectric Energy Harvesting Platform';
  }
  render[h] && render[h]();
}
const render = {};

/* ================================================================ HOME */
let heroRAF = 0;
render.home = function () {
  const m = model(defaultDesign()); const op = m.at(25); const md = m.modal(1)[0];
  const RO = REF.operating;
  $('#heroStats').innerHTML = [
    [RO.f1.matlab.toFixed(2) + ' Hz', t('ref.f1'), 'COMSOL ' + RO.f1.comsol + ' Hz'], ['25 Hz', t('ref.f'), 'f / f₁ = 0.599'], ['8 kΩ', t('ref.RL'), lang === 'ar' ? 'حمل مقاوم صرف' : 'purely resistive'],
    [RO.Vpeak.matlab.toFixed(4) + ' V', t('ref.V'), 'V_rms = ' + RO.Vrms.matlab.toFixed(4) + ' V'], [RO.P.matlab.toFixed(2) + ' µW', t('ref.P'), 'COMSOL ' + RO.P.comsol + ' µW'], ['5.11 %', t('ref.err'), '452.38 vs 476.74 µW']
  ].map(([b, s, sm], i) => `<div${i === 3 || i === 4 ? ' class="key"' : ''}><b>${b}</b><span>${esc(s)}</span><small>${esc(sm)}</small></div>`).join('');
  $('#refNote').textContent = t('ref.note');
  const stepIcons = [
    '<path d="M2 14 Q5 6 8 14 T14 14 T20 14 T26 14" fill="none" stroke="var(--accent-ink)" stroke-width="2.2" stroke-linecap="round"/><path d="M2 22h24" stroke="var(--muted)" stroke-width="1.5" opacity=".6"/>',
    '<rect x="2" y="7" width="4" height="14" rx="1" fill="var(--wall)"/><path d="M6 13 Q16 13 26 18" fill="none" stroke="var(--pzt)" stroke-width="4"/><path d="M6 13 Q16 13 26 18" fill="none" stroke="var(--al)" stroke-width="1.6"/>',
    '<rect x="4" y="6" width="20" height="5" rx="1.5" fill="var(--pzt)" opacity=".85"/><rect x="4" y="17" width="20" height="5" rx="1.5" fill="var(--pzt)" opacity=".85"/><path d="M9 8.5h4M11 6.5v4" stroke="#fff" stroke-width="1.6"/><path d="M15 19.5h4" stroke="#fff" stroke-width="1.6"/>',
    '<path d="M16 3 7 16h6l-2 9 10-14h-6z" fill="none" stroke="var(--accent-ink)" stroke-width="2.2" stroke-linejoin="round"/>'
  ];
  $('#flow4').innerHTML = t('home.steps').map((s, i) => `<div><span class="ico"><svg viewBox="0 0 28 28" aria-hidden="true">${stepIcons[i]}</svg></span><b>0${i + 1}</b><p>${esc(s)}</p></div>`).join('');
  const icons = {
    learn: '<path d="M6 8h12a4 4 0 0 1 4 4v20a3 3 0 0 0-3-3H6z M34 8H22a4 4 0 0 0-4 4v20a3 3 0 0 1 3-3h13z" fill="none" stroke="var(--accent-ink)" stroke-width="2.2"/>',
    design: '<rect x="4" y="18" width="6" height="16" fill="var(--wall)"/><rect x="10" y="20" width="26" height="3" fill="var(--pzt)"/><rect x="10" y="23" width="26" height="4" fill="var(--al)"/><rect x="10" y="27" width="26" height="3" fill="var(--pzt)"/><path d="M14 12h18M14 9v6M32 9v6" stroke="var(--accent-ink)" stroke-width="2"/>',
    simulate: '<path d="M3 26 Q12 6 20 20 T37 14" fill="none" stroke="var(--accent-ink)" stroke-width="2.6"/><path d="M3 32h34" stroke="var(--muted)"/>',
    analyze: '<path d="M5 34V6M5 34h31" stroke="var(--muted)" stroke-width="2"/><path d="M8 28l8-9 6 5 11-14" fill="none" stroke="var(--accent-ink)" stroke-width="2.6"/><circle cx="33" cy="10" r="2.6" fill="var(--pzt)"/>',
    applications: '<circle cx="20" cy="20" r="6" fill="none" stroke="var(--accent-ink)" stroke-width="2.4"/><path d="M8 8a17 17 0 0 0 0 24M32 8a17 17 0 0 1 0 24M13 13a10 10 0 0 0 0 14M27 13a10 10 0 0 1 0 14" fill="none" stroke="var(--accent-ink)" stroke-width="2"/>',
    research: '<circle cx="17" cy="17" r="10" fill="none" stroke="var(--accent-ink)" stroke-width="2.6"/><path d="M25 25l10 10" stroke="var(--accent-ink)" stroke-width="3"/>'
  };
  const fk = { learn: 'f.learn', design: 'f.design', simulate: 'f.simulate', analyze: 'f.analyze', applications: 'f.apps', research: 'f.research' };
  $('#featGrid').innerHTML = Object.keys(fk).map(k => `<a class="feat" href="#${k}"><span class="ico"><svg viewBox="0 0 40 40" aria-hidden="true">${icons[k]}</svg></span><h3>${esc(t('nav.' + k))}</h3><p>${esc(t(fk[k]))}</p></a>`).join('');
  const o = REF.operating;
  const rows = [['f₁', 'Hz', md.f.toFixed(2), o.f1.matlab, o.f1.comsol], ['w_tip', 'mm', (op.wtip * 1e3).toFixed(4), o.wtip.matlab, o.wtip.comsol], ['V_peak', 'V', op.Vpeak.toFixed(4), o.Vpeak.matlab, o.Vpeak.comsol], ['P_avg', 'µW', (op.P * 1e6).toFixed(2), o.P.matlab, o.P.comsol]];
  $('#homeValid').innerHTML = `<div class="scroll"><table style="color:inherit"><thead><tr><th style="color:var(--nmuted)"></th><th style="color:var(--nmuted)">${esc(t('an.engine'))}</th><th style="color:var(--nmuted)">MATLAB</th><th style="color:var(--nmuted)">COMSOL</th></tr></thead><tbody>${rows.map(r => `<tr><td style="border-color:var(--nline)">${r[0]} <span style="color:var(--nmuted)">(${r[1]})</span></td><td class="num" style="border-color:var(--nline);color:#8adbe6">${r[2]}</td><td class="num" style="border-color:var(--nline)">${r[3]}</td><td class="num" style="border-color:var(--nline)">${r[4]}</td></tr>`).join('')}</tbody></table></div><p class="small" style="color:var(--nmuted);margin:8px 0 0">f = 25 Hz · R<sub>L</sub> = 8 kΩ · w<sub>base</sub> = 1 mm</p>`;
  startHero(m, op);
};
function beamPath(xs, ys) { return xs.map((x, i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + ys[i].toFixed(1)).join(''); }
function startHero(m, op) {
  cancelAnimationFrame(heroRAF);
  const svg = $('#heroSvg'), sh = m.shape(op._s);
  const maxW = Math.max(...sh.mag), scale = 70 / maxW;
  const x0 = 90, x1 = 560, y0 = 140;
  svg.innerHTML = `<defs><linearGradient id="hg" x1="0" x2="1"><stop offset="0" stop-color="#26bfd3" stop-opacity="0"/><stop offset="1" stop-color="#26bfd3" stop-opacity=".9"/></linearGradient></defs>
    <g id="hBase"><rect x="40" y="96" width="50" height="88" rx="3" fill="var(--wall)"/><path d="M48 100v80M58 100v80M68 100v80M78 100v80" stroke="var(--nline2)"/></g>
    <rect x="30" y="250" width="70" height="24" rx="4" fill="var(--n3)" stroke="var(--nline2)"/><text x="65" y="266" text-anchor="middle" fill="var(--nmuted)" font-size="11">${esc(t('svg.shaker'))}</text>
    <path id="hRod" d="M65 250 V184" stroke="var(--nmuted)" stroke-width="5"/>
    <path id="hP" fill="none" stroke="var(--pzt)" stroke-width="13" stroke-linecap="butt"/><path id="hA" fill="none" stroke="var(--al)" stroke-width="7"/>
    <path id="hWire" fill="none" stroke="#26bfd3" stroke-width="1.6" opacity=".8"/>
    <g transform="translate(600 120)"><rect x="-22" y="-10" width="44" height="20" rx="3" fill="none" stroke="#26bfd3" stroke-width="2"/><text y="34" text-anchor="middle" fill="var(--nmuted)" font-size="11">8 kΩ</text></g>
    <circle id="hGlow" cx="600" cy="70" r="31" fill="#26bfd3" opacity=".1"/><text id="hV" x="600" y="75" text-anchor="middle" fill="var(--nink)" font-size="13" font-weight="600" font-family="Inter, sans-serif">0.00 V</text>
    <path d="M600 110 V94 M578 120 H560" stroke="#26bfd3" stroke-width="1.6"/>`;
  const P = $('#hP', svg), A = $('#hA', svg), W = $('#hWire', svg), G = $('#hGlow', svg), V = $('#hV', svg), B = $('#hBase', svg), R = $('#hRod', svg);
  const vMag = op.Vpeak, vPh = Math.atan2(op._s.Vi, op._s.Vr);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t0 = performance.now();
  function frame(now) {
    if (current !== 'home') return;
    const ph = reduce ? 0.6 : (now - t0) / 1000 * 2 * Math.PI * 0.7;
    const c = Math.cos(ph), s = Math.sin(ph);
    const xs = sh.x.map(x => x0 + (x / sh.x[sh.x.length - 1]) * (x1 - x0));
    const ys = sh.re.map((re, i) => y0 - (re * c - sh.im[i] * s) * scale);
    const d = beamPath(xs, ys); P.setAttribute('d', d); A.setAttribute('d', d);
    const by = -(sh.re[0] * c) * scale; B.setAttribute('transform', `translate(0 ${by})`); R.setAttribute('d', `M65 250 V${184 + by}`);
    const tipY = ys[ys.length - 1]; W.setAttribute('d', `M${x1} ${tipY} C 575 ${tipY} 570 120 578 120`);
    const v = vMag * Math.cos(ph + vPh); V.textContent = (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2) + ' V';
    G.setAttribute('opacity', (0.08 + 0.5 * Math.abs(v) / vMag).toFixed(2));
    if (!reduce) heroRAF = requestAnimationFrame(frame);
  }
  heroRAF = requestAnimationFrame(frame);
}

/* ================================================================ LEARN */
let topic = 'effect';
const TOPIC_ORDER = ['effect', 'harvesting', 'materials', 'cantilever', 'model', 'applications'];
const orderedTopics = C => TOPIC_ORDER.map(id => C.topics.find(x => x.id === id)).filter(Boolean);
render.learn = function () {
  const C = CONTENT[lang];
  $('#learnIntro').textContent = C.intro;
  const TP = orderedTopics(C);
  $('#toc').innerHTML = TP.map(tp => `<button role="tab" aria-selected="${tp.id === topic}" data-id="${tp.id}">${esc(tp.title)}</button>`).join('') + `<button role="tab" data-id="refs" aria-selected="${topic === 'refs'}">${esc(t('learn.refs'))}</button>`;
  const art = $('#article');
  if (topic === 'refs') {
    art.innerHTML = `<h2>${esc(t('learn.refs'))}</h2><ol>${REF.references.map(r => `<li style="margin-bottom:8px">${esc(r.authors)} (${r.year}). <i>${esc(r.title)}</i>. ${esc(r.venue)}.</li>`).join('')}</ol><p class="note">${esc(REF.source)}</p>`;
  } else {
    const i = Math.max(0, TP.findIndex(x => x.id === topic)), tp = TP[i]; topic = tp.id;
    const prev = TP[i - 1], next = TP[i + 1];
    art.innerHTML = `<h2>${esc(tp.title)}</h2>${tp.html}<div class="lnav">${prev ? `<button data-id="${prev.id}">${lang === 'ar' ? '→' : '←'} ${esc(prev.title)}</button>` : '<span></span>'}${next ? `<button data-id="${next.id}">${esc(next.title)} ${lang === 'ar' ? '←' : '→'}</button>` : ''}</div>`;
    const caps = C.caps[topic]; const figs = $$('figcaption[data-cap]', art);
    figs.forEach((f, j) => f.textContent = Array.isArray(caps) ? caps[j] || '' : caps || '');
    $$('[data-t]', art).forEach(el => el.textContent = C.fig[el.dataset.t] || '');
  }
  typeset(art);
};
function typeset(el) { if (window.renderMathInElement) { try { renderMathInElement(el, { delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }], throwOnError: false }); } catch (e) {} } else setTimeout(() => window.renderMathInElement && typeset(el), 400); }
document.addEventListener('click', e => {
  const b = e.target.closest('#toc button, .lnav button'); if (!b) return;
  topic = b.dataset.id; render.learn(); $('#article').scrollIntoView({ block: 'start', behavior: 'smooth' });
});

/* ================================================================ DESIGN */
let formBuilt = false, formLang = null;
function buildForm() {
  const groups = { geom: [], mat: [], exc: [], adv: [] };
  const opt = (obj, sel) => Object.keys(obj).map(k => `<option value="${esc(k)}" ${k === sel ? 'selected' : ''}>${esc(k)}</option>`).join('') + `<option value="custom" ${sel === 'custom' ? 'selected' : ''}>${esc(t('mat.custom'))}</option>`;
  for (const [k, d] of Object.entries(PDEF)) {
    const label = t('p.' + k);
    const html = `<div class="prm" data-k="${k}"><label for="n-${k}"><span>${esc(label)}</span><span class="u">${esc(d.uLabel || d.u)}</span></label>
      <input type="range" id="r-${k}" aria-label="${esc(label)}" min="${d.log ? Math.log10(d.min) : d.min}" max="${d.log ? Math.log10(d.max) : d.max}" step="${d.log ? 0.001 : d.step}">
      <input type="number" id="n-${k}" min="${d.min}" max="${d.max}" step="${d.step}" inputmode="decimal"><div class="msg" hidden></div></div>`;
    groups[d.g].push(html);
  }
  const f = $('#designForm');
  f.innerHTML = `<fieldset><legend>${esc(t('g.geom'))}</legend>${groups.geom.join('')}</fieldset>
    <fieldset><legend>${esc(t('g.mat'))}</legend>
      <div class="prm"><label for="selPiezo">${esc(t('p.piezo'))}</label><select id="selPiezo" style="grid-column:1/-1">${opt(PIEZO, design.piezo)}</select><div id="piezoNote" class="small" style="grid-column:1/-1"></div></div>
      ${groups.mat.slice(0, 4).join('')}
      <div class="prm"><label for="selSub">${esc(t('p.sub'))}</label><select id="selSub" style="grid-column:1/-1">${opt(SUB, design.substrate)}</select></div>
      ${groups.mat.slice(4).join('')}</fieldset>
    <fieldset><legend>${esc(t('g.exc'))}</legend>${groups.exc.join('')}</fieldset>
    <fieldset><legend>${esc(t('g.adv'))}</legend>${groups.adv[0]}<details style="margin-top:12px"><summary>${esc(t('p.damp'))}</summary><p class="small muted">${esc(t('damp.note'))}</p>${groups.adv.slice(1).join('')}</details></fieldset>`;
  syncForm();
  f.addEventListener('input', onFormInput);
  f.addEventListener('change', onFormInput);
  formBuilt = true; formLang = lang;
}
function syncForm() {
  for (const [k, d] of Object.entries(PDEF)) {
    const v = disp(k, design[k]);
    const r = $('#r-' + k), n = $('#n-' + k); if (!r) continue;
    r.value = d.log ? Math.log10(Math.max(d.min, v)) : v;
    if (document.activeElement !== n) n.value = v;
  }
  $('#selPiezo').value = design.piezo; $('#selSub').value = design.substrate;
  const pm = PIEZO[design.piezo];
  $('#piezoNote').innerHTML = pm ? `<span class="tag ${pm.source === 'thesis' ? 'ref' : 'lit'}">${esc(t(pm.source === 'thesis' ? 'mat.thesis' : 'mat.lit'))}</span> <span class="muted">${esc(I18N[lang]['matnote.' + design.piezo] || pm.note)}</span>` : '';
}
function onFormInput(e) {
  const el = e.target;
  if (el.id === 'selPiezo') { design.piezo = el.value; if (PIEZO[el.value]) Object.assign(design, pick(PIEZO[el.value], ['Yp', 'rhop', 'd31', 'eps33'])); syncForm(); return update(); }
  if (el.id === 'selSub') { design.substrate = el.value; if (SUB[el.value]) Object.assign(design, pick(SUB[el.value], ['Ys', 'rhos'])); syncForm(); return update(); }
  const box = el.closest('.prm'); if (!box || !box.dataset.k) return;
  const k = box.dataset.k, d = PDEF[k];
  let v = el.type === 'range' ? (d.log ? 10 ** +el.value : +el.value) : parseFloat(el.value);
  const msg = $('.msg', box);
  if (!isFinite(v) || v < d.min || v > d.max) {
    box.classList.add('err'); msg.hidden = false;
    msg.textContent = lang === 'ar' ? `أدخل قيمة بين ${d.min} و${d.max} ${d.u}` : `Enter a value between ${d.min} and ${d.max} ${d.u}`;
    return;
  }
  box.classList.remove('err'); msg.hidden = true;
  if (k === 'n') v = Math.round(v);
  if (k === 'd31' && v === 0) { box.classList.add('err'); msg.hidden = false; msg.textContent = lang === 'ar' ? 'يجب ألا يساوي d₃₁ صفراً' : 'd₃₁ must be non-zero'; return; }
  if (el.type === 'range') { v = +(+v.toPrecision(4)); $('#n-' + k).value = v; } else $('#r-' + k).value = d.log ? Math.log10(v) : v;
  design[k] = v * d.k;
  if (['Yp', 'rhop', 'd31', 'eps33'].includes(k) && design.piezo !== 'custom') { design.piezo = 'custom'; $('#selPiezo').value = 'custom'; syncForm(); }
  if (['Ys', 'rhos'].includes(k) && design.substrate !== 'custom') { design.substrate = 'custom'; $('#selSub').value = 'custom'; }
  update();
}
const pick = (o, ks) => ks.reduce((a, k) => (a[k] = o[k], a), {});
let updQueued = false;
function update() { persist(); if (updQueued) return; updQueued = true; requestAnimationFrame(() => { updQueued = false; drawDesign(); }); }

function metricsHTML(items) { return items.map(([l, v, hi]) => `<div class="metric${hi ? ' hi' : ''}"><span>${esc(l)}</span><b>${v}</b></div>`).join(''); }
function fmtP(P) { return P >= 1 ? P.toFixed(3) + ' W' : P >= 1e-3 ? (P * 1e3).toFixed(3) + ' mW' : (P * 1e6).toFixed(2) + ' µW'; }
function fmtR(R) { return R >= 1e6 ? (R / 1e6).toFixed(3) + ' MΩ' : R >= 1e3 ? (R / 1e3).toFixed(2) + ' kΩ' : R.toFixed(0) + ' Ω'; }
function warnings(d, m, op, modes) {
  const w = []; const f1 = modes[0].f;
  if (modes.some(md => Math.abs(d.f - md.f) / md.f < 0.1)) w.push(t('w.res'));
  else if (d.f > f1) w.push(t('w.above'));
  if (op.E3 > 0.5e6) w.push(t('w.field'));
  if (op.wrel / d.L > 0.05) w.push(t('w.defl'));
  if (PIEZO[d.piezo] && PIEZO[d.piezo].source !== 'thesis') w.push(t('w.lit'));
  return w;
}
function drawDesign() {
  let m;
  try { m = model(); } catch (err) { $('#warns').innerHTML = `<div>${esc(err.message)}</div>`; return; }
  const c = m.constants, modes = m.modal(4), op = m.at(design.f), d = design;
  let opt = null; try { opt = m.optimalLoad(d.f); } catch (e) {}
  $('#constGrid').innerHTML = metricsHTML([
    [t('k.YI'), c.YI.toPrecision(4) + ' N·m²'], [t('k.m'), c.m.toPrecision(4) + ' kg/m'], [t('k.Me'), c.Me.toExponential(4) + ' N·m/V'], [t('k.Cp'), (c.Cp * 1e9).toPrecision(5) + ' nF'], [t('k.mass'), (c.m * d.L * 1e3).toPrecision(4) + ' g']
  ]);
  $('#opGrid').innerHTML = metricsHTML([
    [t('o.P'), fmtP(op.P), true], [t('o.Vpeak'), op.Vpeak.toPrecision(5) + ' V', true], [t('o.Vrms'), op.Vrms.toPrecision(5) + ' V'],
    [t('o.wtip'), (op.wtip * 1e3).toPrecision(5) + ' mm'], [t('o.wrel'), (op.wrel * 1e3).toPrecision(4) + ' mm'], [t('o.E3'), (op.E3 / 1e3).toPrecision(4) + ' kV/m'],
    [t('o.pd'), (op.powerDensity * 1e6).toPrecision(5) + ' µW/cm³'], [t('o.ratio'), (d.f / modes[0].f).toFixed(3)],
    ...(opt ? [[t('o.Ropt'), fmtR(opt.RL)], [t('o.Popt'), fmtP(opt.P)]] : [])
  ]);
  const ws = warnings(d, m, op, modes);
  $('#warns').innerHTML = ws.length ? ws.map(x => `<div>${esc(x)}</div>`).join('') : `<div class="ok">${esc(t('w.ok'))}</div>`;
  $('#modeMini').innerHTML = `<div class="small muted">${esc(t('design.modes'))}</div><table><tbody>${modes.map(md => `<tr><td>f<sub>${md.mode}</sub></td><td class="num" style="text-align:end">${md.f.toFixed(2)} Hz</td><td class="num muted" style="text-align:end">${(md.f / modes[0].f).toFixed(2)}</td></tr>`).join('')}</tbody></table>`;
  drawSide(d, m, op); drawSection(d);
}
function drawSide(d, m, op) {
  const svg = $('#sideSvg'); const W = 640, x0 = 70, maxLen = 520;
  const len = Math.min(maxLen, maxLen * d.L / 0.2 + 120 * 0) ;
  const pxPerM = len / d.L; const tTot = d.ts + 2 * d.tp;
  const thickScale = Math.max(1, Math.min(40, 24 / (tTot * pxPerM)));
  const hp = d.tp * pxPerM * thickScale, hs = d.ts * pxPerM * thickScale, y = 92 - (hs / 2 + hp);
  const sh = m.shape(op._s), mx = Math.max(...sh.mag.map((v, i) => Math.abs(v - d.wbase * 0) )), sc = 26 / (Math.max(...sh.mag) || 1);
  const xs = sh.x.map(x => x0 + x * pxPerM), ys = sh.re.map(v => 92 - v * sc);
  const yb = 120; // thickness labels sit below the beam, clear of the deflection curve and the L dimension
  svg.innerHTML = `<rect x="${x0 - 34}" y="40" width="34" height="104" fill="var(--wall)"/>
    <rect x="${x0}" y="${y}" width="${len}" height="${hp}" fill="var(--pzt)"/><rect x="${x0}" y="${y + hp}" width="${len}" height="${hs}" fill="var(--al)"/><rect x="${x0}" y="${y + hp + hs}" width="${len}" height="${hp}" fill="var(--pzt)"/>
    <path d="${beamPath(xs, ys)}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4" opacity=".9"/>
    <path d="M${x0} 166 H${x0 + len}" stroke="var(--muted)"/><path d="M${x0} 160v12M${x0 + len} 160v12" stroke="var(--muted)"/>
    <text x="${x0 + len / 2}" y="184" text-anchor="middle" font-size="13" fill="var(--ink)" font-family="Inter, sans-serif">L = ${(d.L * 1e3).toFixed(1)} mm</text>
    <rect x="${x0 + len - 150}" y="${yb + 3}" width="10" height="10" rx="2" fill="var(--pzt)"/><text x="${x0 + len - 134}" y="${yb + 12}" font-size="12" fill="var(--ink)" font-family="Inter, sans-serif">tₚ = ${(d.tp * 1e3).toFixed(2)} mm</text>
    <rect x="${x0 + len - 150}" y="${yb + 21}" width="10" height="10" rx="2" fill="var(--al)"/><text x="${x0 + len - 134}" y="${yb + 30}" font-size="12" fill="var(--ink)" font-family="Inter, sans-serif">tₛ = ${(d.ts * 1e3).toFixed(2)} mm</text>
    <text x="${x0}" y="22" font-size="12" fill="var(--muted)">${esc(t('design.side'))}${thickScale.toFixed(0)}) · <tspan fill="var(--accent-ink)">— — w(x) @ ${d.f.toPrecision(4)} Hz</tspan></text>`;
}
function drawSection(d) {
  // Cross-section to scale (same scale k for width and thickness); tₚ / tₛ labelled beside each layer.
  const svg = $('#secSvg'); const tTot = d.ts + 2 * d.tp; const k = Math.min(190 / d.b, 80 / tTot);
  const w = d.b * k, hp = d.tp * k, hs = d.ts * k, x = 14, y = (78 - (hs + 2 * hp)) / 2 + 4;
  const bx = x + w + 12, c1 = y + hp / 2, c2 = y + hp + hs / 2, c3 = y + 1.5 * hp + hs;
  const l2 = c2, l1 = Math.min(c1, l2 - 15), l3 = Math.max(c3, l2 + 15);
  const lab = (c, l, txt) => `<path d="M${bx} ${c} L${bx + 8} ${l} H${bx + 12}" class="lead"/><text x="${bx + 16}" y="${l + 4}" font-size="12" fill="var(--ink)" font-family="Inter, sans-serif">${txt}</text>`;
  svg.innerHTML = `<rect x="${x}" y="${y}" width="${w}" height="${hp}" fill="var(--pzt)"/><rect x="${x}" y="${y + hp}" width="${w}" height="${hs}" fill="var(--al)"/><rect x="${x}" y="${y + hp + hs}" width="${w}" height="${hp}" fill="var(--pzt)"/>
  <path class="lead" d="M${x + w + 3} ${y} H${bx + 3} M${x + w + 3} ${y + hp} H${bx + 3} M${x + w + 3} ${y + hp + hs} H${bx + 3} M${x + w + 3} ${y + 2 * hp + hs} H${bx + 3} M${bx} ${y} V${y + 2 * hp + hs}"/>
  ${lab(c1, l1, `tₚ = ${(d.tp * 1e3).toFixed(2)} mm`)}${lab(c2, l2, `tₛ = ${(d.ts * 1e3).toFixed(2)} mm`)}${lab(c3, l3, `tₚ = ${(d.tp * 1e3).toFixed(2)} mm`)}
  <text x="${x + w / 2}" y="104" text-anchor="middle" font-size="11.5" fill="var(--muted)" font-family="Inter, sans-serif">b = ${(d.b * 1e3).toFixed(1)} mm · h = ${(tTot * 1e3).toFixed(2)} mm</text>`;
}
async function refreshSaved() {
  $('#storeMode').textContent = t('store.' + Store.mode);
  let list = []; try { list = await Store.listDesigns(); } catch (e) { list = []; }
  savedCache = list;
  $('#savedList').innerHTML = list.length ? list.map(s => `<li><span>${esc(s.name)} <span class="small muted num">${new Date(s.updated).toLocaleDateString(lang === 'ar' ? 'ar' : 'en-GB')}</span></span><span style="display:flex;gap:6px"><button class="small" data-load="${esc(s.id)}">${esc(t('btn.load'))}</button><button class="small" data-del="${esc(s.id)}">${esc(t('btn.delete'))}</button></span></li>`).join('') : `<li class="muted small">${esc(t('design.none'))}</li>`;
  fillCmpSelect();
}
let savedCache = [];
render.design = function () {
  if (!formBuilt || formLang !== lang) { buildForm(); }
  syncForm(); drawDesign(); refreshSaved();
  $('#dName').placeholder = t('design.name');
};
function loadParams(p) {
  const clean = {}; for (const k of Object.keys(E.DEFAULTS)) if (typeof p[k] === 'number' && isFinite(p[k])) clean[k] = p[k];
  const next = Object.assign(defaultDesign(), clean, { piezo: PIEZO[p.piezo] || p.piezo === 'custom' ? p.piezo : 'custom', substrate: SUB[p.substrate] || p.substrate === 'custom' ? p.substrate : 'custom' });
  const errs = E.validate(engineParams(next)); if (errs.length) throw new Error(errs.map(e => e.message).join('; '));
  design = next; persist(); syncForm(); drawDesign();
}
document.addEventListener('click', async e => {
  const id = e.target.closest('button') && e.target.closest('button').id;
  if (id === 'bReset') { design = defaultDesign(); persist(); syncForm(); drawDesign(); }
  else if (id === 'bSim') location.hash = '#simulate';
  else if (id === 'bAn') location.hash = '#analyze';
  else if (id === 'bExport') { const data = JSON.stringify({ app: 'PiezoLab', version: 1, units: 'SI', design }, null, 2); saveFile('PiezoLab_design.json', data, data); }
  else if (id === 'bSave') {
    try { await Store.saveDesign($('#dName').value, Object.assign({}, design)); $('#dName').value = ''; toast(t('saved.ok')); refreshSaved(); }
    catch (err) { toast(err.key ? t(err.key) : (err.message || t('err.generic'))); }
  }
  const ld = e.target.closest('[data-load]'), dl2 = e.target.closest('[data-del]');
  if (ld) { const s = savedCache.find(x => x.id === ld.dataset.load); if (s) { try { loadParams(s.params); toast(s.name); } catch (err) { toast(err.message); } } }
  if (dl2) { try { await Store.deleteDesign(dl2.dataset.del); toast(t('deleted')); refreshSaved(); } catch (err) { toast(t('err.generic')); } }
});
document.addEventListener('change', e => {
  if (e.target.id !== 'bImport') return;
  const f = e.target.files[0]; if (!f) return;
  if (f.size > 200000) { toast(t('err.filesize')); return; }
  f.text().then(txt => { const j = JSON.parse(txt); loadParams(j.design || j); toast('✓'); }).catch(err => toast(t('err.badfile') + err.message)).finally(() => e.target.value = '');
});

/* ================================================================ SIMULATE */
let simRAF = 0, simPlaying = true, simT0 = 0, simPhase = 0, frfChart = null, modesChart = null, simCache = null;
const fToS = f => Math.round(1000 * Math.log10(f) / Math.log10(2000)), sToF = s => +(10 ** (s / 1000 * Math.log10(2000))).toPrecision(4);
let simGeomLang = null;
function buildSimGeom() {
  const keys = ['L', 'b', 'ts', 'tp'];
  $('#simGeom').innerHTML = keys.map(k => { const d = PDEF[k]; return `<div><label for="sg-${k}"><span>${esc(t('p.' + k))}</span> · <span class="v" id="sgv-${k}"></span></label><input type="range" id="sg-${k}" data-k="${k}" min="${d.min}" max="${d.max}" step="${d.step}"></div>`; }).join('');
  simGeomLang = lang;
}
function syncSimGeom() { ['L', 'b', 'ts', 'tp'].forEach(k => { const v = disp(k, design[k]); $('#sg-' + k).value = v; $('#sgv-' + k).textContent = (k === 'L' || k === 'b' ? v.toFixed(1) : v.toFixed(2)) + ' mm'; }); }
$('#simGeom').addEventListener('input', e => {
  const k = e.target.dataset.k; if (!k) return;
  design[k] = +e.target.value * PDEF[k].k; syncSimGeom(); simInput(true);
});
render.simulate = function () {
  typeset($('#p-simulate .phead'));
  if (simGeomLang !== lang) buildSimGeom();
  syncSimGeom();
  $('#sF').value = fToS(design.f); $('#sR').value = Math.log10(design.RL); $('#sW').value = design.wbase * 1e3;
  if (!frfChart) {
    frfChart = new Chart($('#frfChart'), { x: { label: lang === 'ar' ? 'التردد' : 'Frequency', unit: 'Hz' }, y: { log: true } });
    modesChart = new Chart($('#modesChart'), { x: { label: lang === 'ar' ? 'الموضع على طول العارضة x' : 'Position along beam x', unit: 'mm' }, y: { label: lang === 'ar' ? 'الانحراف المطبَّع' : 'Normalised deflection', min: -1.1, max: 1.1 } });
    exportButtons($('[data-exp=frf]'), () => frfChart, 'frequency_response');
    exportButtons($('[data-exp=modes]'), () => modesChart, 'mode_shapes');
  }
  frfChart.opts.x.label = lang === 'ar' ? 'التردد' : 'Frequency'; modesChart.opts.x.label = lang === 'ar' ? 'الموضع على طول العارضة x' : 'Position along beam x'; modesChart.opts.y.label = lang === 'ar' ? 'الانحراف المطبَّع' : 'Normalised deflection';
  $('#sPlay').textContent = simPlaying ? t('sim.play') : t('sim.resume');
  simUpdate(true);
};
function simUpdate(full) {
  let m; try { m = model(); } catch (e) { $('#simWarns').innerHTML = `<div>${esc(e.message)}</div>`; return; }
  const op = m.at(design.f), modes = m.modal(4);
  simCache = { m, op, sh: m.shape(op._s), modes };
  $('#sFv').textContent = design.f.toPrecision(4) + ' Hz'; $('#sRv').textContent = fmtR(design.RL); $('#sWv').textContent = (design.wbase * 1e3).toFixed(2) + ' mm';
  $('#simRead').innerHTML = `<div class="big"><span>${esc(t('o.P'))}</span><b>${fmtP(op.P)}</b></div>
    <div><span>${esc(t('o.Vpeak'))}</span><b>${op.Vpeak.toPrecision(4)} V</b></div><div><span>${esc(t('o.Vrms'))}</span><b>${op.Vrms.toPrecision(4)} V</b></div>
    <div><span>${esc(t('o.wtip'))}</span><b>${(op.wtip * 1e3).toPrecision(4)} mm</b></div><div><span>${esc(t('o.ratio'))}</span><b>${(design.f / modes[0].f).toFixed(3)}</b></div>
    <div><span>f₁</span><b>${modes[0].f.toFixed(2)} Hz</b></div><div><span>${esc(t('o.E3'))}</span><b>${(op.E3 / 1e3).toPrecision(4)} kV/m</b></div>`;
  const ws = warnings(design, m, op, modes);
  $('#simWarns').innerHTML = ws.length ? ws.map(x => `<div>${esc(x)}</div>`).join('') : `<div class="ok">${esc(t('w.ok'))}</div>`;
  if (full !== false) drawFRF(); else frfMarker();
  if (full) drawModes(modes);
  startSim();
}
let frfKey = '';
function drawFRF() {
  const q = $('#frfQ').value, [a, b] = $('#frfR').value.split(',').map(Number);
  const key = JSON.stringify([engineParams(design), q, a, b]);
  const m = simCache.m;
  if (key !== frfKey) {
    frfKey = key;
    const N = b > 500 ? 4000 : 1500;
    const sw = m.sweepFrequency(a, b, N);
    const mult = q === 'P' ? 1e6 : q === 'wtip' ? 1e3 : 1;
    const unit = q === 'P' ? 'µW' : q === 'wtip' ? 'mm' : 'V';
    frfChart.opts.y = { log: true, label: t('q.' + q), unit };
    const series = [{ name: t('an.engine') + ' · R_L = ' + fmtR(design.RL), color: 'var(--c1)', points: sw.map(r => [r.f, r[q] * mult]) }];
    if (isThesisBeam(design) && Math.abs(design.RL - 8000) < 1e-6 && Math.abs(design.wbase - 1e-3) < 1e-12) {
      const pf = REF.parametric.f; const key2 = q === 'P' ? 'P' : q === 'wtip' ? 'wtip' : 'Vpeak';
      series.push({ name: t('an.matlab'), type: 'points', marker: 'diamond', color: 'var(--c2)', points: pf.map(r => [r.v, r[key2]]) });
      const rs = REF.resonance; series.push({ name: '', hideLegend: true, type: 'points', marker: 'diamond', color: 'var(--c2)', points: [[rs.f, q === 'P' ? rs.P * 1e6 : q === 'wtip' ? rs.wtip : rs.Vpeak]] });
    }
    frfChart.series = series;
    frfChart.annotations = simCache.modes.filter(md => md.f >= a && md.f <= b).map(md => ({ x: md.f, y: (() => { const r = m.metrics(m.solve(md.f * 0.9995)); return r[q] * mult; })(), label: 'f' + md.mode + ' ' + md.f.toFixed(1), color: 'var(--c3)' }));
  }
  frfMarker();
}
function frfMarker() { frfChart.markers = [{ x: design.f, label: design.f.toPrecision(4) + ' Hz', color: 'var(--accent-ink)' }]; frfChart.draw(); }
function drawModes(modes) {
  const cols = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)'];
  modesChart.series = modes.map((md, i) => ({ name: (lang === 'ar' ? 'النسق ' : 'Mode ') + md.mode + ': ' + md.f.toFixed(2) + ' Hz', color: cols[i], points: md.shape.map((v, j) => [j * design.L / design.n * 1e3, v]) }));
  modesChart.draw();
}
function startSim() {
  cancelAnimationFrame(simRAF);
  const svg = $('#simSvg'), vs = $('#vSvg');
  const { op, sh } = simCache; const L = design.L;
  const maxW = Math.max(...sh.mag) || 1, scale = 90 / maxW;
  const x0 = 110, x1 = 600, y0 = 140;
  svg.innerHTML = `<g id="sBase"><rect x="50" y="86" width="60" height="108" rx="3" fill="var(--wall)"/></g><path id="sRod" stroke="var(--nmuted)" stroke-width="6"/>
    <rect x="40" y="262" width="80" height="26" rx="4" fill="var(--n3)" stroke="var(--nline2)"/><text x="80" y="279" text-anchor="middle" fill="var(--nmuted)" font-size="11">w_base</text>
    <path d="M${x0} ${y0} H${x1}" stroke="var(--nline2)" stroke-dasharray="4 5"/>
    <path id="sP" fill="none" stroke="var(--pzt)" stroke-width="15"/><path id="sA" fill="none" stroke="var(--al)" stroke-width="8"/>
    <circle id="sTip" r="5" fill="#26bfd3"/><text id="sTipT" fill="var(--nink2)" font-size="12" font-family="Inter, sans-serif"></text>
    <g transform="translate(660 140)"><rect x="-24" y="-11" width="48" height="22" rx="3" fill="none" stroke="#26bfd3" stroke-width="2"/><text y="36" text-anchor="middle" fill="var(--nmuted)" font-size="11">${esc(fmtR(design.RL))}</text></g>
    <path id="sWire" fill="none" stroke="#26bfd3" stroke-width="1.6"/>`;
  vs.innerHTML = `<path d="M0 60H720" stroke="var(--nline2)"/><path id="vTr" fill="none" stroke="#26bfd3" stroke-width="2"/><path id="wTr" fill="none" stroke="var(--pzt)" stroke-width="1.4" opacity=".7"/><circle id="vDot" r="4" fill="#26bfd3"/>`;
  const P = $('#sP'), A = $('#sA'), Tip = $('#sTip'), TipT = $('#sTipT'), B = $('#sBase'), R = $('#sRod'), Wr = $('#sWire'), vTr = $('#vTr'), wTr = $('#wTr'), vDot = $('#vDot');
  const vMag = op.Vpeak, vPh = Math.atan2(op._s.Vi, op._s.Vr);
  const tipR = sh.re[sh.re.length - 1], tipI = sh.im[sh.im.length - 1], tipMag = Math.hypot(tipR, tipI), tipPh = Math.atan2(tipI, tipR);
  const visHz = 0.6, slow = design.f / visHz;
  $('#simInfo').textContent = `${t('sim.slow')} ×${slow.toPrecision(3)} · ${t('sim.exag')}${(scale * 1e-3 / ((x1 - x0) / L / 1e3)).toPrecision(3)}`;
  $('#vInfo').textContent = `|V| = ${vMag.toPrecision(4)} V · φ = ${(vPh * 180 / Math.PI).toFixed(1)}°`;
  const cyc = 2.5;
  const vPts = [], wPts = []; for (let i = 0; i <= 240; i++) { const th = i / 240 * cyc * 2 * Math.PI; vPts.push([i * 3, 60 - 46 * Math.cos(th + vPh)]); wPts.push([i * 3, 60 - 46 * Math.cos(th + tipPh)]); }
  vTr.setAttribute('d', beamPath(vPts.map(p => p[0]), vPts.map(p => p[1]))); wTr.setAttribute('d', beamPath(wPts.map(p => p[0]), wPts.map(p => p[1])));
  let last = performance.now();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function frame(now) {
    if (current !== 'simulate') return;
    if (simPlaying && !reduce) simPhase += (now - last) / 1000 * 2 * Math.PI * visHz; last = now;
    const c = Math.cos(simPhase), s = Math.sin(simPhase);
    const xs = sh.x.map(x => x0 + x / L * (x1 - x0)), ys = sh.re.map((re, i) => y0 - (re * c - sh.im[i] * s) * scale);
    const d = beamPath(xs, ys); P.setAttribute('d', d); A.setAttribute('d', d);
    const by = -(sh.re[0] * c) * scale; B.setAttribute('transform', `translate(0 ${by})`); R.setAttribute('d', `M80 262 V${194 + by}`);
    const ty = ys[ys.length - 1]; Tip.setAttribute('cx', x1); Tip.setAttribute('cy', ty);
    TipT.setAttribute('x', x1 - 40); TipT.setAttribute('y', ty - 14); TipT.textContent = ((tipR * c - tipI * s) * 1e3).toFixed(3) + ' mm';
    Wr.setAttribute('d', `M${x1} ${ty} C 620 ${ty} 625 140 636 140`);
    const th = simPhase % (cyc * 2 * Math.PI); const vx = th / (cyc * 2 * Math.PI) * 720;
    vDot.setAttribute('cx', vx); vDot.setAttribute('cy', 60 - 46 * Math.cos(simPhase + vPh));
    simRAF = requestAnimationFrame(frame);
  }
  simRAF = requestAnimationFrame(frame);
}
let simDeb = 0;
function simInput(full) { clearTimeout(simDeb); persist(); simDeb = setTimeout(() => simUpdate(full), 30); }
$('#sF').addEventListener('input', e => { design.f = sToF(+e.target.value); $('#sFv').textContent = design.f.toPrecision(4) + ' Hz'; simInput(false); });
$('#sR').addEventListener('input', e => { design.RL = +(10 ** +e.target.value).toPrecision(4); simInput(true); });
$('#sW').addEventListener('input', e => { design.wbase = +e.target.value * 1e-3; simInput(true); });
$('#sPlay').addEventListener('click', () => { simPlaying = !simPlaying; $('#sPlay').textContent = simPlaying ? t('sim.play') : t('sim.resume'); });
$('#sReset').addEventListener('click', () => { Object.assign(design, pick(E.DEFAULTS, ['L', 'b', 'ts', 'tp', 'f', 'RL', 'wbase'])); persist(); frfKey = ''; render.simulate(); });
$('#frfQ').addEventListener('change', drawFRF); $('#frfR').addEventListener('change', drawFRF);

/* ================================================================ ANALYZE */
const CCOLS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)'];
let configs = null; const charts = {};
const THESIS_VARIANTS = [
  { id: 'ts080', name: 'tₛ = 0.80 mm', over: { ts: 0.8e-3 } }, { id: 'ts120', name: 'tₛ = 1.20 mm', over: { ts: 1.2e-3 } },
  { id: 'tp015', name: 'tₚ = 0.15 mm', over: { tp: 0.15e-3 } }, { id: 'tp035', name: 'tₚ = 0.35 mm', over: { tp: 0.35e-3 } },
  { id: 'b20', name: 'b = 20 mm', over: { b: 0.02 } }, { id: 'b30', name: 'b = 30 mm', over: { b: 0.03 } }
];
function fillCmpSelect() {
  const sel = $('#cmpAdd'); if (!sel) return;
  sel.innerHTML = `<option value="cur">${esc(t('an.current'))}</option><optgroup label="${esc(t('an.thesis'))}">${THESIS_VARIANTS.map(v => `<option value="tv:${v.id}">${esc(v.name)}</option>`).join('')}</optgroup>` +
    (savedCache.length ? `<optgroup label="${esc(t('design.saved'))}">${savedCache.map(s => `<option value="sv:${esc(s.id)}">${esc(s.name)}</option>`).join('')}</optgroup>` : '');
}
function cfgFrom(val) {
  if (val === 'cur') return { label: t('an.current'), d: Object.assign({}, design), live: true };
  if (val.startsWith('tv:')) { const v = THESIS_VARIANTS.find(x => x.id === val.slice(3)); return { label: v.name, d: Object.assign(defaultDesign(), v.over) }; }
  if (val.startsWith('sv:')) { const s = savedCache.find(x => x.id === val.slice(3)); if (s) return { label: s.name, d: Object.assign(defaultDesign(), s.params) }; }
  return null;
}
render.analyze = function () {
  if (!configs) configs = [{ label: t('an.current'), d: null, live: true }];
  configs.forEach(c => { if (c.live) { c.d = Object.assign({}, design); c.label = t('an.current'); } });
  if (!charts.c1) {
    charts.c1 = new Chart($('#c1'), {}); charts.c2 = new Chart($('#c2'), {}); charts.c3 = new Chart($('#c3'), {}); charts.c4 = new Chart($('#c4'), {});
    ['c1', 'c2', 'c3', 'c4'].forEach(k => exportButtons($(`[data-exp=${k}]`), () => charts[k], { c1: 'power_vs_tp', c2: 'power_vs_frequency', c3: 'voltage_vs_load', c4: 'f1_vs_ts' }[k]));
    $('#cmpBtn').addEventListener('click', () => { if (configs.length >= 4) { toast(t('err.max4')); return; } const c = cfgFrom($('#cmpAdd').value); if (c) { configs.push(c); render.analyze(); } });
    $('#cmpChips').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { configs.splice(+b.dataset.rm, 1); render.analyze(); } });
    $('#atRes').addEventListener('change', () => render.analyze());
    $('#c3q').addEventListener('change', () => drawAnalyze()); $('#c4q').addEventListener('change', () => drawAnalyze());
  }
  fillCmpSelect();
  $('#cmpChips').innerHTML = configs.map((c, i) => `<span class="chip"><i style="background:${CCOLS[i]}"></i>${esc(c.label)}${configs.length > 1 ? `<button data-rm="${i}" aria-label="Remove">×</button>` : ''}</span>`).join('');
  setTimeout(drawAnalyze, 0);
};
function drawAnalyze() {
  const atRes = $('#atRes').checked, ar = lang === 'ar';
  const showRef = configs.some(c => isThesisBeam(c.d) && Math.abs(c.d.RL - 8000) < 1e-6 && Math.abs(c.d.f - 25) < 1e-9) && !atRes;
  const S1 = [], S2 = [], S3 = [], S4 = [], ann3 = [];
  const rows = [];
  configs.forEach((cfg, i) => {
    const d = cfg.d, col = CCOLS[i]; let m;
    try { m = model(d); } catch (e) { return; }
    const f1 = m.modal(1)[0].f;
    const fop = atRes ? m.sweepFrequency(f1 * 0.95, f1 * 1.01, 600).reduce((a, b) => b.P > a.P ? b : a).f : d.f;
    // 1: P vs tp
    const tps = []; for (let k = 0; k <= 50; k++) tps.push(0.05e-3 + k * (0.6e-3 - 0.05e-3) / 50);
    S1.push({ name: cfg.label, color: col, points: tps.map(tp => { try { const mm = model(Object.assign({}, d, { tp })); let ff = fop; if (atRes) { const fr = mm.modal(1)[0].f; ff = mm.sweepFrequency(fr * 0.95, fr * 1.01, 300).reduce((a, b) => b.P > a.P ? b : a).f; } return [tp * 1e3, mm.at(ff).P * 1e6]; } catch (e) { return [tp * 1e3, NaN]; } }) });
    // 2: P vs f
    const fmax = Math.max(60, Math.min(2000, f1 * 1.6));
    S2.push({ name: cfg.label, color: col, points: m.sweepFrequency(1, fmax, 1200).map(r => [r.f, r.P * 1e6]) });
    // 3: V and P vs RL
    const lr = m.sweepLoad(fop, 100, 1e8, 140), c3P = $('#c3q').value === 'P';
    S3.push({ name: cfg.label + (c3P ? ' · P_avg' : ' · V_peak'), color: col, points: lr.map(r => [r.RL / 1e3, c3P ? r.P * 1e6 : r.Vpeak]) });
    const opt = m.optimalLoad(fop); ann3.push({ x: opt.RL / 1e3, y: c3P ? opt.P * 1e6 : opt.Vpeak, label: 'R_opt ' + fmtR(opt.RL), color: col });
    // 4: f1 vs ts
    const c4 = $('#c4q').value, xs4 = [];
    for (let k = 0; k <= 30; k++) xs4.push(c4 === 'ts' ? 0.2e-3 + k * (3e-3 - 0.2e-3) / 30 : c4 === 'tp' ? 0.05e-3 + k * (1e-3 - 0.05e-3) / 30 : 0.3 + k * (2.5 - 0.3) / 30);
    S4.push({ name: cfg.label, color: col, points: xs4.map(v => {
      const over = c4 === 'ts' ? { ts: v } : c4 === 'tp' ? { tp: v } : { ts: d.ts * v, tp: d.tp * v };
      const xv = c4 === 'h' ? (d.ts + 2 * d.tp) * v * 1e3 : v * 1e3;
      try { return [xv, model(Object.assign({}, d, over, { n: Math.min(d.n, 50) })).modal(1)[0].f]; } catch (e) { return [xv, NaN]; } }) });
    const op = m.at(fop);
    rows.push({ cfg, col, f1, fop, op, opt });
  });
  const P = REF.parametric;
  if (showRef) {
    S1.push({ name: t('an.matlab'), type: 'points', marker: 'diamond', color: 'var(--c5)', points: P.tp.map(r => [r.v, r.P]) });
    S2.push({ name: t('an.matlab'), type: 'points', marker: 'diamond', color: 'var(--c5)', points: P.f.map(r => [r.v, r.P]).concat([[REF.resonance.f, REF.resonance.P * 1e6]]) });
  }
  const sub = atRes ? t('an.res') : t('an.op') + (configs.length === 1 ? ` (${configs[0].d.f.toPrecision(4)} Hz)` : '');
  $('#c1s').textContent = sub + ' · R_L ' + (configs.length === 1 ? fmtR(configs[0].d.RL) : '');
  $('#c2s').textContent = 'R_L ' + (configs.length === 1 ? fmtR(configs[0].d.RL) : '') + ' · ' + (ar ? 'محور لوغاريتمي' : 'log scale');
  $('#c3s').textContent = sub; $('#c4s').textContent = ar ? 'دارة قصيرة، النسق الأول' : 'short circuit, first mode';
  charts.c1.opts = { x: { label: ar ? 'سماكة الطبقة tₚ' : 'Piezo layer thickness tₚ', unit: 'mm' }, y: { label: ar ? 'القدرة المتوسطة' : 'Average power', unit: 'µW', log: atRes, zero: !atRes }, title: t('an.c1') };
  charts.c2.opts = { x: { label: ar ? 'تردد الإثارة f' : 'Excitation frequency f', unit: 'Hz' }, y: { label: ar ? 'القدرة المتوسطة' : 'Average power', unit: 'µW', log: true }, title: t('an.c2') };
  const c3P = $('#c3q').value === 'P', c4 = $('#c4q').value;
  charts.c3.opts = { x: { label: ar ? 'مقاومة الحمل R_L' : 'Load resistance R_L', unit: 'kΩ', log: true }, y: c3P ? { label: ar ? 'القدرة المتوسطة' : 'Average power', unit: 'µW', zero: true } : { label: ar ? 'جهد الذروة' : 'Peak voltage', unit: 'V', zero: true }, title: t('an.c3') };
  charts.c4.opts = { x: { label: c4 === 'h' ? (ar ? 'السماكة الكلية tₛ + 2tₚ' : 'Total thickness tₛ + 2tₚ') : t('th.' + c4), unit: 'mm' }, y: { label: ar ? 'التردد الطبيعي الأول f₁' : 'First natural frequency f₁', unit: 'Hz', zero: true }, title: t('an.c4') };
  charts.c1.set({ series: S1, markers: configs.length === 1 ? [{ x: configs[0].d.tp * 1e3, label: (configs[0].d.tp * 1e3).toFixed(2) + ' mm', color: 'var(--muted)' }] : [] });
  charts.c2.set({ series: S2, markers: atRes ? [] : configs.map((c, i) => ({ x: c.d.f, color: CCOLS[i] })) });
  // add power on secondary: show as separate dashed series scaled? keep V; add power table instead
  charts.c3.set({ series: S3, annotations: ann3 });
  const mk4 = configs.length === 1 ? (c4 === 'ts' ? configs[0].d.ts : c4 === 'tp' ? configs[0].d.tp : configs[0].d.ts + 2 * configs[0].d.tp) * 1e3 : null;
  charts.c4.set({ series: S4, markers: mk4 != null ? [{ x: mk4, label: mk4.toFixed(2) + ' mm', color: 'var(--muted)' }] : [] });
  // comparison table
  $('#cmpTitle').textContent = t('an.compare');
  const H = ar ? ['التكوين', 'f₁ (Hz)', 'f (Hz)', 'w_tip (mm)', 'V_peak (V)', 'P (µW)', 'µW/cm³', 'R_opt', 'P(R_opt) (µW)'] : ['Configuration', 'f₁ (Hz)', 'f (Hz)', 'w_tip (mm)', 'V_peak (V)', 'P (µW)', 'µW/cm³', 'R_opt', 'P at R_opt (µW)'];
  $('#cmpTable').innerHTML = `<thead><tr>${H.map((h, i) => `<th class="${i ? 'num' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><td><span class="chip" style="border:0;padding:0;background:none"><i style="background:${r.col}"></i>${esc(r.cfg.label)}</span></td><td class="num">${r.f1.toFixed(2)}</td><td class="num">${r.fop.toFixed(2)}</td><td class="num">${(r.op.wtip * 1e3).toPrecision(5)}</td><td class="num">${r.op.Vpeak.toPrecision(5)}</td><td class="num">${(r.op.P * 1e6).toPrecision(6)}</td><td class="num">${(r.op.powerDensity * 1e6).toPrecision(5)}</td><td class="num">${fmtR(r.opt.RL)}</td><td class="num">${(r.opt.P * 1e6).toPrecision(6)}</td></tr>`).join('')}</tbody>`;
  drawValidation();
}
let validDone = null;
function drawValidation() {
  if (validDone === lang) return; validDone = lang;
  const ar = lang === 'ar', m = model(defaultDesign()), op = m.at(25), modes = m.modal(4), o = REF.operating;
  const pct = (a, b) => (Math.abs(a - b) / Math.abs(b) * 100);
  const H = ar ? ['المؤشر', 'المحرك', 'MATLAB المشروع', 'Δ المحرك/MATLAB', 'COMSOL المشروع'] : ['Quantity', 'Engine', 'Thesis MATLAB', 'Δ engine vs MATLAB', 'Thesis COMSOL'];
  const rowsV = [
    ...modes.map((md, i) => [`f${md.mode} (Hz)`, md.f, REF.modal[i].matlab, REF.modal[i].comsol, 2]),
    ['w_tip (mm)', op.wtip * 1e3, o.wtip.matlab, o.wtip.comsol, 4], ['w_tip − w_base (mm)', op.wrel * 1e3, o.wrel.matlab, null, 4],
    ['V_peak (V)', op.Vpeak, o.Vpeak.matlab, o.Vpeak.comsol, 4], ['V_rms (V)', op.Vrms, o.Vrms.matlab, o.Vrms.comsol, 4], ['P_avg (µW)', op.P * 1e6, o.P.matlab, o.P.comsol, 2], ['E₃ (kV/m)', op.E3 / 1e3, o.E3.matlab, o.E3.comsol, 2]
  ];
  $('#validTable').innerHTML = `<thead><tr>${H.map((h, i) => `<th class="${i ? 'num' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${rowsV.map(r => `<tr><td>${r[0]}</td><td class="num"><b>${r[1].toFixed(r[4])}</b></td><td class="num">${r[2]}</td><td class="num okd">${pct(r[1], r[2]).toFixed(3)} %</td><td class="num">${r[3] == null ? '—' : r[3]}</td></tr>`).join('')}</tbody>`;
  const PH = ar ? ['الحالة', 'w_tip (mm) المحرك / المشروع', 'V_peak (V) المحرك / المشروع', 'P (µW) المحرك / المشروع', 'µW/cm³ المحرك / المشروع'] : ['Case', 'w_tip (mm) engine / thesis', 'V_peak (V) engine / thesis', 'P (µW) engine / thesis', 'µW/cm³ engine / thesis'];
  const map = { tp: ['tₚ', 'mm', v => ({ tp: v * 1e-3 })], ts: ['tₛ', 'mm', v => ({ ts: v * 1e-3 })], b: ['b', 'mm', v => ({ b: v * 1e-3 })], f: ['f', 'Hz', v => ({ f: v })] };
  let pr = '';
  for (const [k, list] of Object.entries(REF.parametric)) for (const r of list) {
    const d = Object.assign(defaultDesign(), map[k][2](r.v)); const q = model(d).at(d.f);
    pr += `<tr><td>${map[k][0]} = ${r.v} ${map[k][1]}</td><td class="num"><b>${(q.wtip * 1e3).toFixed(4)}</b> / ${r.wtip}</td><td class="num"><b>${q.Vpeak.toFixed(4)}</b> / ${r.Vpeak}</td><td class="num"><b>${(q.P * 1e6).toFixed(2)}</b> / ${r.P}</td><td class="num"><b>${(q.powerDensity * 1e6).toFixed(2)}</b> / ${r.pd}</td></tr>`;
  }
  $('#paramTable').innerHTML = `<thead><tr>${PH.map((h, i) => `<th class="${i ? 'num' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${pr}</tbody>`;
  const MH = ar ? ['tₚ (mm)', 'f₁ (Hz)', 'f_res (Hz)', 'w_tip (mm)', 'V_peak (V)', 'P (W)', 'R_opt (kΩ)'] : ['tₚ (mm)', 'f₁ (Hz)', 'f_res (Hz)', 'w_tip (mm)', 'V_peak (V)', 'P (W)', 'R_opt (kΩ)'];
  let mr = '';
  for (const r of REF.mode1) {
    const mm = model(Object.assign(defaultDesign(), { tp: r.tp * 1e-3 }));
    let best = { P: 0 }; for (let i = 0; i <= 5000; i++) { const x = mm.mode1At(20 + 50 * i / 5000); if (x.P > best.P) best = x; }
    let bl = { P: 0 }; for (let i = 0; i < 100; i++) { const x = mm.mode1At(best.f, 10 ** (3 + 4 * i / 99)); if (x.P > bl.P) bl = x; }
    mr += `<tr><td class="num">${r.tp}</td><td class="num"><b>${mm.modal(1)[0].f.toFixed(2)}</b> / ${r.f1}</td><td class="num"><b>${best.f.toFixed(2)}</b> / ${r.fres}</td><td class="num"><b>${(best.wtip * 1e3).toFixed(2)}</b> / ${r.wtip}</td><td class="num"><b>${best.Vpeak.toFixed(2)}</b> / ${r.Vpeak}</td><td class="num"><b>${best.P.toFixed(2)}</b> / ${r.P}</td><td class="num"><b>${(bl.RL / 1e3).toFixed(2)}</b> / ${r.Ropt}</td></tr>`;
  }
  $('#m1Table').innerHTML = `<thead><tr>${MH.map(h => `<th class="num">${h}</th>`).join('')}</tr></thead><tbody>${mr}</tbody>`;
}

/* ================================================================ APPLICATIONS */
const APPS = {
  en: [
    { k: 'sensor', h: 'Wireless sensors', p: 'Self-powered nodes that measure temperature, strain or acceleration and transmit in short bursts from stored energy.', l: ['Harvester charges a storage capacitor between transmissions', 'Removes battery replacement in hard-to-reach places', 'Pairs well with duty-cycled, low-power radios'] },
    { k: 'machine', h: 'Industrial machinery monitoring', p: 'Pumps, motors, compressors and gearboxes vibrate continuously, often in the 10–30 Hz band discussed in the reference project.', l: ['The vibration that powers the node is also the signal being monitored', 'Tune f₁ to the dominant machine frequency (adjust tₛ first, per thesis §6.3)', 'Operate below resonance for robustness to frequency drift'] },
    { k: 'bridge', h: 'Bridges & structural health monitoring', p: 'Traffic and wind excite bridges and buildings, providing a long-lived energy source for embedded sensors.', l: ['Low natural frequencies call for longer or tip-mass beams (future work in the thesis)', 'Distributed sensors without cabling along the structure', 'Continuous monitoring of strain, cracks and dynamic response'] },
    { k: 'iot', h: 'IoT devices', p: 'Connected devices in vehicles, HVAC ducts, rails and appliances where wiring is costly and battery service is inconvenient.', l: ['Combine with power management ICs and energy storage', 'Match the load resistance for maximum transfer (see Analyze)', 'Scale width b to raise power without changing f₁'] },
    { k: 'lowpower', h: 'Low-power electronic systems', p: 'Microcontrollers, timers and indicators that can work from tens to hundreds of microwatts on average.', l: ['The reference beam delivers ≈ 452 µW at 25 Hz into 8 kΩ (simulated)', 'Rectification and storage are required for DC electronics', 'Thinner substrate raised power 2.5× in the parametric study'] }
  ],
  ar: [
    { k: 'sensor', h: 'الحساسات اللاسلكية', p: 'عُقد ذاتية التغذية تقيس الحرارة أو الانفعال أو التسارع وترسل البيانات على دفعات قصيرة من طاقة مخزّنة.', l: ['يشحن الحاصد مكثّف تخزين بين عمليات الإرسال', 'يلغي الحاجة إلى استبدال البطاريات في الأماكن الصعبة', 'يتلاءم مع أجهزة الإرسال منخفضة القدرة ذات التشغيل المتقطع'] },
    { k: 'machine', h: 'مراقبة الآلات الصناعية', p: 'تهتز المضخات والمحركات والضواغط وصناديق التروس باستمرار، غالباً في النطاق 10–30 Hz الذي يناقشه المشروع المرجعي.', l: ['الاهتزاز الذي يغذّي العقدة هو نفسه الإشارة المراقَبة', 'اضبط f₁ على التردد السائد للآلة (ابدأ بتعديل tₛ وفق البند 3.6)', 'التشغيل دون الرنين يمنح مقاومة لانزياح التردد'] },
    { k: 'bridge', h: 'الجسور ومراقبة السلامة الإنشائية', p: 'تثير حركة المرور والرياح الجسور والمباني، فتوفّر مصدر طاقة طويل الأمد للحساسات المدمجة.', l: ['الترددات الطبيعية المنخفضة تتطلب عارضات أطول أو كتلة طرفية (عمل مستقبلي في المشروع)', 'حساسات موزعة دون كابلات على امتداد المنشأة', 'مراقبة مستمرة للانفعال والتشققات والاستجابة الديناميكية'] },
    { k: 'iot', h: 'أجهزة إنترنت الأشياء', p: 'أجهزة متصلة في المركبات وقنوات التكييف والسكك والأجهزة المنزلية حيث التمديدات مكلفة وصيانة البطاريات غير مريحة.', l: ['تُدمج مع دوائر إدارة القدرة وعناصر التخزين', 'طابق مقاومة الحمل لأقصى نقل للقدرة (راجع التحليل)', 'زِد العرض b لرفع القدرة دون تغيير f₁'] },
    { k: 'lowpower', h: 'الأنظمة الإلكترونية منخفضة القدرة', p: 'متحكمات دقيقة ومؤقتات ومؤشرات تعمل بمتوسط عشرات إلى مئات الميكروواط.', l: ['تعطي العارضة المرجعية ≈ 452 µW عند 25 Hz على 8 kΩ (محاكاة)', 'يلزم التقويم والتخزين لتغذية الإلكترونيات بتيار مستمر', 'رفع ترقيق الركيزة القدرة 2.5 مرة في الدراسة البارامترية'] }
  ]
};
const APP_ICONS = {
  sensor: '<rect x="38" y="44" width="44" height="52" rx="6" fill="var(--soft)" stroke="var(--accent-ink)" stroke-width="2.5"/><circle cx="60" cy="70" r="8" fill="var(--accent)"/><path d="M44 34a24 24 0 0 1 32 0M50 26a34 34 0 0 1 20 0" fill="none" stroke="var(--accent-ink)" stroke-width="2.5" stroke-linecap="round"/><rect x="20" y="96" width="80" height="8" fill="var(--pzt)"/>',
  machine: '<circle cx="48" cy="62" r="22" fill="none" stroke="var(--accent-ink)" stroke-width="3"/><circle cx="48" cy="62" r="8" fill="var(--accent)"/><path d="M48 34v-8M48 98v-8M20 62h-8M84 62h-8" stroke="var(--accent-ink)" stroke-width="5"/><rect x="74" y="78" width="34" height="5" fill="var(--pzt)"/><rect x="74" y="83" width="34" height="5" fill="var(--al)"/><path d="M66 96h48" stroke="var(--muted)"/>',
  bridge: '<path d="M8 76h104" stroke="var(--accent-ink)" stroke-width="4"/><path d="M30 76V40M90 76V40" stroke="var(--accent-ink)" stroke-width="4"/><path d="M30 40Q60 76 90 40M8 52Q19 70 30 40M90 40Q101 70 112 52" fill="none" stroke="var(--muted)" stroke-width="2"/><path d="M30 76v24M90 76v24" stroke="var(--accent-ink)" stroke-width="6"/><circle cx="60" cy="84" r="5" fill="var(--pzt)"/>',
  iot: '<circle cx="60" cy="60" r="10" fill="var(--accent)"/><circle cx="24" cy="30" r="7" fill="var(--soft)" stroke="var(--accent-ink)" stroke-width="2"/><circle cx="98" cy="34" r="7" fill="var(--soft)" stroke="var(--accent-ink)" stroke-width="2"/><circle cx="28" cy="94" r="7" fill="var(--soft)" stroke="var(--accent-ink)" stroke-width="2"/><circle cx="96" cy="92" r="7" fill="var(--soft)" stroke="var(--accent-ink)" stroke-width="2"/><path d="M30 35l22 18M92 39l-24 15M34 89l18-21M90 86l-22-18" stroke="var(--accent-ink)" stroke-width="2" stroke-dasharray="4 3"/>',
  lowpower: '<rect x="30" y="34" width="60" height="52" rx="4" fill="var(--soft)" stroke="var(--accent-ink)" stroke-width="2.5"/><path d="M40 34v-10M52 34v-10M64 34v-10M76 34v-10M40 96V86M52 96V86M64 96V86M76 96V86" stroke="var(--accent-ink)" stroke-width="2.5"/><path d="M62 44l-10 18h10l-6 16 16-22H62l6-12z" fill="var(--accent)"/>'
};
render.applications = function () {
  $('#appGrid').innerHTML = APPS[lang].map(a => `<article class="app"><svg viewBox="0 0 120 120" aria-hidden="true">${APP_ICONS[a.k]}</svg><div><h3>${esc(a.h)}</h3><p>${esc(a.p)}</p><ul>${a.l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></article>`).join('');
  $('#appNote').innerHTML = lang === 'ar' ? 'جرّب تكييف العارضة مع تطبيقك في <a href="#design">مصمّم العارضة</a>. القيم المعروضة محاكاة عددية للعارضة المرجعية وليست قياسات تجريبية.' : 'Try adapting the beam to your application in the <a href="#design">Beam designer</a>. Values quoted are numerical simulations of the reference beam, not experimental measurements.';
};

/* ================================================================ RESEARCH */
const EDU = [
  { t: 'IEEE Standard on Piezoelectricity (ANSI/IEEE Std 176-1987)', u: 'https://scholar.google.com/scholar?q=IEEE+Standard+on+Piezoelectricity+176-1987', d: { en: 'Definitions, notation and constitutive equations used throughout the library.', ar: 'التعاريف والرموز والمعادلات التأسيسية المستخدمة في المكتبة.' } },
  { t: 'Erturk & Inman — Piezoelectric Energy Harvesting (Wiley, 2011)', u: 'https://scholar.google.com/scholar?q=Erturk+Inman+Piezoelectric+Energy+Harvesting+2011', d: { en: 'The standard textbook on distributed-parameter harvester modelling.', ar: 'الكتاب المرجعي في نمذجة الحاصدات ذات المعاملات الموزعة.' } },
  { t: 'Logan — A First Course in the Finite Element Method', u: 'https://scholar.google.com/scholar?q=Logan+A+First+Course+in+the+Finite+Element+Method', d: { en: 'Beam elements with Hermite shape functions and the Galerkin method.', ar: 'عناصر العارضات بدوال هيرميت وطريقة جاليركين.' } }
];
let rState = { q: '', type: '' }, commCache = [];
render.research = function () {
  $('#thesisCard').innerHTML = `<span class="tag ref">${esc(t('type.project'))} · 2026</span><h3 style="margin:8px 0 4px;font-size:19px">${lang === 'ar' ? 'حصد الطاقة الاهتزازية باستخدام المواد الكهروضغطية: دراسة وتحليل عارضة كابولية من الألومنيوم مزودة بطبقتين من مادة PZT-5H' : 'Vibrational Energy Harvesting Using Piezoelectric Materials: Analysis of an Aluminum Cantilever Beam with Two PZT-5H Layers'}</h3>
    <p class="small muted" style="margin:0 0 8px">${lang === 'ar' ? 'إعداد المهندسة: إمتنان إبراهيم قريفة · تحت إشراف المهندس: القاسم كامور · قسم الهندسة الميكانيكية والصناعية · خريف 2026' : 'Prepared by: Emtenan Ebrahim Grifa · Supervised by: Eng. Al Kasim Camour · Dept. of Mechanical & Industrial Engineering · Fall 2026'}</p>
    <p style="margin:0">${lang === 'ar' ? 'نموذج عناصر محدودة أحادي البعد (103 درجات حرية) في MATLAB مع تحقق متبادل في COMSOL (79,167 درجة حرية) ودراسة بارامترية. هو الأساس العلمي لمنصة PiezoLab.' : '1D Galerkin FEM (103 DOF) in MATLAB, cross-verified with a 2D COMSOL model (79,167 DOF), plus a parametric study and load matching. The scientific foundation of PiezoLab.'}</p>`;
  $('#rSearch').placeholder = t('res.search');
  const types = Store.TYPES;
  $('#rType').innerHTML = `<option value="">${esc(t('res.all'))}</option>` + types.map(x => `<option value="${x}" ${rState.type === x ? 'selected' : ''}>${esc(t('type.' + x))}</option>`).join('');
  $('#rf-type').innerHTML = types.map(x => `<option value="${x}">${esc(t('type.' + x))}</option>`).join('');
  $('#eduList').innerHTML = EDU.map(e => `<div class="ref"><b>${esc(e.t)}</b><div class="meta">${esc(e.d[lang])}</div><a href="${e.u}" target="_blank" rel="noopener noreferrer">${esc(t('res.scholar'))} ↗</a></div>`).join('');
  drawRefs();
  loadCommunity();
  $('#adminBox').hidden = Store.mode !== 'api';
};
const match = (r, q) => !q || [r.title, r.authors, r.venue, r.abstract].join(' ').toLowerCase().includes(q.toLowerCase());
function drawRefs() {
  const list = REF.references.filter(r => (!rState.type || r.type === rState.type) && match(r, rState.q));
  $('#refList').innerHTML = list.map(r => `<div class="ref"><b>${esc(r.title)}</b><div class="meta">${esc(r.authors)} (${r.year}) · ${esc(r.venue)} · <span class="tag">${esc(t('type.' + r.type))}</span></div><a href="https://scholar.google.com/scholar?q=${encodeURIComponent(r.title)}" target="_blank" rel="noopener noreferrer">${esc(t('res.scholar'))} ↗</a></div>`).join('') || '<p class="muted">—</p>';
  const cl = commCache.filter(r => (!rState.type || r.type === rState.type) && match(r, rState.q));
  $('#commList').innerHTML = cl.length ? cl.map(r => `<div class="ref"><b>${esc(r.title)}</b><div class="meta">${esc(r.authors)} (${esc(r.year)})${r.venue ? ' · ' + esc(r.venue) : ''} · <span class="tag">${esc(t('type.' + (Store.TYPES.includes(r.type) ? r.type : 'other')))}</span></div>${r.abstract ? `<p class="small" style="margin:4px 0">${esc(r.abstract)}</p>` : ''}${/^https:\/\//i.test(r.url || '') ? `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(r.url.replace(/^https:\/\//, '').slice(0, 60))} ↗</a>` : ''}${Store.isAdmin ? ` <button class="small" data-rmres="${esc(r.id)}">${esc(t('res.remove'))}</button>` : ''}</div>`).join('') : `<p class="muted small">${esc(t('res.nocomm'))}</p>`;
}
async function loadCommunity() {
  try { commCache = await Store.listResources(); } catch (e) { commCache = []; }
  drawRefs();
  try { const mine = await Store.mySubmissions(); $('#mineCard').hidden = !mine.length; $('#mineList').innerHTML = mine.map(s => `<div class="ref"><b>${esc(s.title)}</b><div class="meta"><span class="tag">${esc(t('st.' + s.status))}</span></div></div>`).join(''); } catch (e) { $('#mineCard').hidden = true; }
  if (Store.isAdmin) {
    try {
      const p = await Store.pending(); $('#modCard').hidden = false; modCache = p;
      $('#modList').innerHTML = p.length ? p.map((s, i) => `<div class="ref"><b>${esc(s.title)}</b><div class="meta">${esc(s.authors)} (${esc(s.year)}) · ${esc(t('type.' + (Store.TYPES.includes(s.type) ? s.type : 'other')))}${s.name ? ' · ' + esc(s.name) : ''}</div>${s.abstract ? `<p class="small" style="margin:4px 0">${esc(s.abstract)}</p>` : ''}${s.url ? `<div class="small muted">${esc(s.url)}</div>` : ''}<div style="display:flex;gap:6px;margin-top:6px"><button class="small primary" data-mod="${i}" data-ok="1">${esc(t('res.approve'))}</button><button class="small" data-mod="${i}" data-ok="0">${esc(t('res.reject'))}</button></div></div>`).join('') : `<p class="muted small">${esc(t('res.nopending'))}</p>`;
    } catch (e) { $('#modCard').hidden = true; }
  }
}
let modCache = [];
$('#rSearch').addEventListener('input', e => { rState.q = e.target.value; drawRefs(); });
$('#rType').addEventListener('change', e => { rState.type = e.target.value; drawRefs(); });
$('#rForm').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, data = Object.fromEntries(new FormData(f).entries());
  $$('.msg', f).forEach(m => m.textContent = ''); $$('.bad', f).forEach(x => x.classList.remove('bad'));
  const st = $('#rfStatus'); st.textContent = '…';
  try {
    await Store.submit(data); f.reset(); st.textContent = t('f.sent'); st.style.color = 'var(--good)'; loadCommunity();
  } catch (err) {
    st.style.color = 'var(--bad)';
    if (err.errors) { err.errors.forEach(x => { const m = $(`.msg[data-for=${x.field}]`, f); if (m) m.textContent = t(x.key); const inp = f.elements[x.field]; if (inp) inp.classList.add('bad'); }); st.textContent = ''; }
    else st.textContent = err.key ? t(err.key) : (err.message || t('err.generic'));
  }
});
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-mod]'); if (b) { const it = modCache[+b.dataset.mod]; if (!it) return; b.disabled = true; try { await Store.moderate(it, b.dataset.ok === '1'); loadCommunity(); } catch (err) { toast(t('err.generic')); b.disabled = false; } }
  const r = e.target.closest('[data-rmres]'); if (r) { try { await Store.removeResource(r.dataset.rmres); loadCommunity(); } catch (err) { toast(t('err.generic')); } }
});
$('#adminSet').addEventListener('click', () => { Store.setAdminToken($('#adminTok').value.trim()); $('#adminTok').value = ''; loadCommunity(); });

/* ================================================================ CASE STUDY */
const CS = {
  en: {
    title: 'Graduation project case study',
    sub: 'Vibrational Energy Harvesting Using Piezoelectric Materials: Analysis of an Aluminum Cantilever Beam with Two PZT-5H Layers — prepared by Emtenan Ebrahim Grifa, supervised by Eng. Al Kasim Camour, Dept. of Mechanical & Industrial Engineering, Fall 2026.',
    nav: ['Overview', 'Beam configuration', 'Material properties', 'Mathematical model', 'MATLAB methodology', 'COMSOL validation', 'Main findings', 'Recommendations', 'References'],
    overview: `<p>The project models, solves and evaluates a <b>bimorph cantilever vibration energy harvester</b>: an Aluminium 1050 substrate between two identical PZT-5H layers, connected electrically in <b>parallel</b> across a resistive load and driven by harmonic base motion.</p>
      <p>Its central idea is to keep the problem in a form familiar to mechanical engineers: the 1D stress–charge constitutive equations are folded into the Euler–Bernoulli beam equation, so the converse piezoelectric effect appears as an equivalent internal bending moment \\(M_p(t) = -M_eV(t)\\), coupled to a circuit equation.</p>
      <h3>Objectives</h3><ol><li>Use the piezoelectric constitutive equations to represent the beam in harvesting mode.</li><li>Derive the governing equations of the beam under external vibration, including the effect of the generated field.</li><li>Develop the Galerkin finite-element formulation.</li><li>Write code to compute voltage, charge and power and run a parametric study.</li><li>Validate the model against COMSOL Multiphysics.</li></ol>`,
    config: `<p>All dimensions were fixed identically in MATLAB and COMSOL (thesis Table 4-1).</p>`,
    matIntro: 'Inputs used in both programs (Tables 2-4 and 4-1).',
    model: `<p>Assumptions: slender Euler–Bernoulli beam, linear elasticity and piezoelectricity, perfect bonding, symmetric section with uniform field \\(E_3 = V/t_p\\), 31-mode only, and <b>no mechanical damping</b> (only the electrical damping of \\(R_L\\)).</p>
      <div class="eq">\\[ YI_{eq}\\frac{\\partial^4 w}{\\partial x^4} + m_{eq}\\frac{\\partial^2 w}{\\partial t^2} - \\frac{\\partial^2 M_p}{\\partial x^2} = 0, \\qquad C_p\\dot V + \\frac{V}{R_L} - M_e\\frac{\\partial}{\\partial t}\\left(w'(L) - w'(0)\\right) = 0 \\]</div>
      <div class="eq">\\[ YI_{eq} = 0.4576\\ \\text{N}\\cdot\\text{m}^2,\\quad m_{eq} = 0.1625\\ \\text{kg/m},\\quad M_e = -3.4453\\times10^{-4}\\ \\text{N}\\cdot\\text{m/V},\\quad C_p = 6.5888\\times10^{-7}\\ \\text{F} \\]</div>
      <p>The full derivation is in the library: <a href="#learn" data-topic="model">Mathematical modeling</a>.</p>`,
    matlab: `<p>The beam was divided into <b>n = 50</b> Hermite cubic elements (l = 3.0 mm, 51 nodes). Each node has deflection and slope; one voltage DOF is added, giving <b>103 coupled DOF</b>. The base is driven by prescribing \\(w_1 = w_{base}\\), \\(\\theta_1 = 0\\) through <code>F = F - K(:,1)*w_base</code>; outputs are \\(w_{tip} = |w_{n+1}|\\), \\(V_{peak} = |V|\\), \\(V_{rms} = V_{peak}/\\sqrt2\\), \\(P_{avg} = V_{rms}^2/R_L\\).</p>
      <div class="scroll"><table class="stack"><thead><tr><th>Script</th><th>Purpose</th></tr></thead><tbody>
      <tr><td><code>Modal_FRF.m</code></td><td>Eigenproblem for the first four modes; frequency sweep 0–2000 Hz (10,000 points); power vs. load at the first resonance.</td></tr>
      <tr><td><code>Fixed_25Hz.m</code></td><td>Deflection, tip displacement, voltage and power at f = 25 Hz, R<sub>L</sub> = 8 kΩ.</td></tr>
      <tr><td><code>Mode1_Load.m</code></td><td>Single-mode reduced model, 20–70 Hz, for t<sub>p</sub> ∈ {0.15, 0.25, 0.35} mm and load matching 1 kΩ–10 MΩ.</td></tr>
      <tr><td><code>Parametric_25Hz.m</code></td><td>Below-resonance parametric study of t<sub>p</sub>, t<sub>s</sub>, b and f.</td></tr></tbody></table></div>
      <p class="note">PiezoLab’s engine is a line-by-line JavaScript port of these scripts. The table in the validation block below shows that it reproduces the thesis values.</p>`,
    comsol: `<p>A 2D plane-stress model (out-of-plane thickness b = 0.025 m) in COMSOL Multiphysics 6.0 coupled <b>Solid Mechanics</b>, <b>Electrostatics</b> and an <b>Electrical Circuit</b> (R<sub>1</sub> = 8 kΩ). At x = 0, u<sub>x</sub> = 0 and u<sub>y</sub> = w<sub>base</sub> = 1 mm; the aluminium interfaces are grounded and the two outer surfaces share one terminal (parallel connection). A mapped quadrilateral mesh gave <b>79,167 DOF</b>. Study 1: eigenfrequencies. Study 2: frequency domain at 25 Hz.</p>`,
    comsolWhy: `<p>The small discrepancies are explained in the thesis by (1) power scaling with the square of voltage, roughly doubling the relative difference; (2) the 2D model including shear deformation and Poisson effects that 1D Euler–Bernoulli neglects; (3) the 2D field resolving edge concentrations, while the 1D model assumes a uniform \\(E_3 = V/t_p\\).</p>`,
    findings: [
      ['1 : 6.27 : 17.55 : 34.39', 'First four short-circuit frequency ratios — identical to the Euler–Bernoulli cantilever values (41.73, 261.54, 732.31, 1435.04 Hz).'],
      ['85.20 mm', 'Tip displacement at the first coupled resonance (41.18 Hz) with no mechanical damping: 56.8% of the length, beyond linear theory, with E ≈ 1.33 kV/mm near the coercive field. Hence the 25 Hz operating point.'],
      ['452.38 µW', 'Average power at 25 Hz and 8 kΩ: w_tip = 1.8899 mm (0.8899 mm relative), V_peak = 2.6904 V, V_rms = 1.9024 V, E₃ = 10.76 V/mm.'],
      ['×2.50', 'Reducing the aluminium thickness from 1.00 to 0.80 mm raised power to 1132.62 µW and power density to 0.6041 mW/cm³ — the most influential geometric parameter.'],
      ['tₚ = 0.25 mm', 'Total power peaks at the reference piezo thickness (452.38 µW, +23.05% over 0.15 mm); 0.35 mm gives 403.25 µW. The thinnest layer has the highest power density, 0.3268 mW/cm³.'],
      ['+68.06%', 'Widening the beam from 20 to 30 mm raised power from 333.66 to 560.75 µW with almost no change in tip displacement (< 0.29%).'],
      ['×31.05', 'Raising the excitation frequency from 15 to 25 Hz at constant base amplitude multiplied power (voltage ×5.57).'],
      ['16.3 → 7.74 kΩ', 'The optimal load at mode-1 resonance decreases as tₚ increases (0.15 → 0.35 mm), following the internal capacitance.']
    ],
    recs: `<h3>Design recommendations</h3><ul><li>Operate below the first natural frequency with a safety margin to protect the brittle PZT-5H layers.</li><li>Use the substrate thickness t<sub>s</sub> as the main tuning parameter for f₁.</li><li>Choose t<sub>p</sub> ≈ 0.25 mm for maximum total power, or ≈ 0.15 mm where power density matters.</li><li>Increase width b within the available space and match the load resistance to the operating frequency.</li><li>Use the 1D Galerkin FEM for early design and wide parametric sweeps before detailed multiphysics models.</li></ul>
      <h3>Limitations and future work</h3><ul><li>Add mechanical (e.g. Rayleigh) damping calibrated by experiment.</li><li>Model geometric and material non-linearity and ferroelectric hysteresis.</li><li>Study a tip mass and bandwidth-widening (bi-stable) designs.</li><li>Model real power-conditioning circuits (AC–DC rectifiers, SSHI/SECE).</li><li>Segmented electrodes to exploit higher modes without charge cancellation.</li><li>Experimental validation on an electrodynamic shaker.</li></ul>`,
    labels: { param: 'Parameter', sym: 'Symbol', val: 'Value', unit: 'Unit', mat: 'Material', prop: 'Property', matlab: 'MATLAB', comsol: 'COMSOL', diff: 'Difference', qty: 'Quantity', mode: 'Mode', engine: 'PiezoLab engine (live)' },
    geom: [['Total length', 'L', '0.15', 'm'], ['Width', 'b', '0.025', 'm'], ['Aluminium thickness', 'tₛ', '1.00 × 10⁻³', 'm'], ['PZT-5H layer thickness (each)', 'tₚ', '0.25 × 10⁻³', 'm'], ['Base displacement amplitude', 'w_base', '1.00 × 10⁻³', 'm'], ['Reference load resistance', 'R_L', '8000', 'Ω'], ['Operating frequency', 'f', '25', 'Hz']],
    distinguish: 'Results on this page are the original research results of the graduation project. Results you generate in Design, Simulate and Analyze are live calculations by the PiezoLab engine and are labelled “Live simulation”.'
  },
  ar: {
    title: 'دراسة حالة مشروع التخرج',
    sub: 'حصد الطاقة الاهتزازية باستخدام المواد الكهروضغطية: دراسة وتحليل عارضة كابولية من الألومنيوم مزودة بطبقتين من مادة PZT-5H — إعداد المهندسة: إمتنان إبراهيم قريفة، تحت إشراف المهندس: القاسم كامور، قسم الهندسة الميكانيكية والصناعية، خريف 2026.',
    nav: ['نظرة عامة', 'تكوين العارضة', 'خواص المواد', 'النموذج الرياضي', 'منهجية MATLAB', 'التحقق في COMSOL', 'أبرز النتائج', 'التوصيات', 'المراجع'],
    overview: `<p>يتناول المشروع نمذجة وحل وتقييم <b>حاصد طاقة اهتزازية كابولي ثنائي الطبقة</b>: ركيزة من الألومنيوم 1050 بين طبقتين متماثلتين من PZT-5H، موصولتين كهربائياً على <b>التوازي</b> عبر حمل مقاوم، تحت إثارة توافقية للقاعدة.</p>
      <p>فكرته المحورية إبقاء المسألة في صيغة مألوفة للمهندس الميكانيكي: تُدمج المعادلات التأسيسية أحادية البعد بصيغة الإجهاد–الشحنة في معادلة أويلر–برنولي، فيظهر الأثر الكهروضغطي العكسي كعزم انحناء داخلي مكافئ \\(M_p(t) = -M_eV(t)\\) مقترن بمعادلة الدائرة.</p>
      <h3>الأهداف</h3><ol><li>توظيف المعادلات التأسيسية الكهروضغطية لتمثيل العارضة في نسق حصد الطاقة.</li><li>اشتقاق المعادلات الحاكمة للعارضة تحت الاهتزاز الخارجي مع تضمين أثر المجال المتولد.</li><li>تطوير صياغة العناصر المحدودة بطريقة جاليركين.</li><li>كتابة شفرة لحساب الجهد والشحنة والقدرة وإجراء دراسة بارامترية.</li><li>التحقق من النموذج مقابل COMSOL Multiphysics.</li></ol>`,
    config: `<p>ثُبّتت جميع الأبعاد بشكل متطابق في MATLAB وCOMSOL (الجدول 4-1).</p>`,
    matIntro: 'المدخلات المستخدمة في البرنامجين (الجدولان 2-4 و4-1).',
    model: `<p>الفرضيات: عارضة أويلر–برنولي نحيفة، سلوك مرن وكهروضغطي خطي، التصاق تام، مقطع متماثل بمجال منتظم \\(E_3 = V/t_p\\)، النسق 31 فقط، و<b>دون تخميد ميكانيكي</b> (يقتصر التخميد على الأثر الكهربائي لـ \\(R_L\\)).</p>
      <div class="eq">\\[ YI_{eq}\\frac{\\partial^4 w}{\\partial x^4} + m_{eq}\\frac{\\partial^2 w}{\\partial t^2} - \\frac{\\partial^2 M_p}{\\partial x^2} = 0, \\qquad C_p\\dot V + \\frac{V}{R_L} - M_e\\frac{\\partial}{\\partial t}\\left(w'(L) - w'(0)\\right) = 0 \\]</div>
      <div class="eq">\\[ YI_{eq} = 0.4576\\ \\text{N}\\cdot\\text{m}^2,\\quad m_{eq} = 0.1625\\ \\text{kg/m},\\quad M_e = -3.4453\\times10^{-4}\\ \\text{N}\\cdot\\text{m/V},\\quad C_p = 6.5888\\times10^{-7}\\ \\text{F} \\]</div>
      <p>الاشتقاق الكامل في المكتبة: <a href="#learn" data-topic="model">النمذجة الرياضية</a>.</p>`,
    matlab: `<p>قُسّمت العارضة إلى <b>n = 50</b> عنصراً تكعيبياً من نوع هيرميت (l = 3.0 mm، و51 عقدة). لكل عقدة إزاحة وميل، وتُضاف درجة حرية للجهد، فيصبح المجموع <b>103 درجات حرية مقترنة</b>. تُثار القاعدة بفرض \\(w_1 = w_{base}\\) و\\(\\theta_1 = 0\\) عبر <code>F = F - K(:,1)*w_base</code>؛ والمخرجات \\(w_{tip} = |w_{n+1}|\\) و\\(V_{peak} = |V|\\) و\\(V_{rms} = V_{peak}/\\sqrt2\\) و\\(P_{avg} = V_{rms}^2/R_L\\).</p>
      <div class="scroll"><table class="stack"><thead><tr><th>الملف</th><th>الغرض</th></tr></thead><tbody>
      <tr><td><code>Modal_FRF.m</code></td><td>مسألة القيم الذاتية للأنساق الأربعة الأولى؛ مسح ترددي 0–2000 Hz (10,000 نقطة)؛ القدرة مقابل الحمل عند الرنين الأول.</td></tr>
      <tr><td><code>Fixed_25Hz.m</code></td><td>شكل الانحراف وإزاحة الطرف والجهد والقدرة عند f = 25 Hz و R<sub>L</sub> = 8 kΩ.</td></tr>
      <tr><td><code>Mode1_Load.m</code></td><td>نموذج مختزل للنسق الأول في النطاق 20–70 Hz لسماكات t<sub>p</sub> ∈ {0.15, 0.25, 0.35} mm ومطابقة الحمل 1 kΩ–10 MΩ.</td></tr>
      <tr><td><code>Parametric_25Hz.m</code></td><td>دراسة بارامترية دون الرنين لـ t<sub>p</sub> و t<sub>s</sub> و b و f.</td></tr></tbody></table></div>
      <p class="note">محرك PiezoLab نقل سطراً بسطر لهذه الشفرات إلى JavaScript، ويبيّن جدول التحقق أدناه أنه يعيد إنتاج قيم المشروع.</p>`,
    comsol: `<p>نموذج إجهاد مستوٍ ثنائي الأبعاد (سماكة خارج المستوى b = 0.025 m) في COMSOL Multiphysics 6.0 يربط <b>الميكانيكا الصلبة</b> و<b>الكهرباء الساكنة</b> و<b>الدائرة الكهربائية</b> (R<sub>1</sub> = 8 kΩ). عند x = 0: ‏u<sub>x</sub> = 0 و u<sub>y</sub> = w<sub>base</sub> = 1 mm؛ وأُرّضت أسطح التماس مع الألومنيوم وربط السطحان الخارجيان بطرف واحد (توصيل على التوازي). أعطت شبكة رباعية منتظمة <b>79,167 درجة حرية</b>. الدراسة 1: الترددات الذاتية. الدراسة 2: مجال التردد عند 25 Hz.</p>`,
    comsolWhy: `<p>يفسّر المشروع الفوارق الطفيفة بـ: (1) تناسب القدرة مع مربع الجهد فيتضاعف الفارق النسبي تقريباً؛ (2) احتواء النموذج ثنائي الأبعاد على تشوهات القص وأثر بواسون التي يهملها نموذج أويلر–برنولي؛ (3) التقاط النموذج ثنائي الأبعاد لتركّز المجال عند الحواف بينما يفترض النموذج أحادي البعد مجالاً منتظماً \\(E_3 = V/t_p\\).</p>`,
    findings: [
      ['1 : 6.27 : 17.55 : 34.39', 'نسب الترددات الأربعة الأولى في الدارة القصيرة — مطابقة للقيم النظرية لعارضة أويلر–برنولي (41.73 و261.54 و732.31 و1435.04 Hz).'],
      ['85.20 mm', 'إزاحة الطرف عند الرنين المقترن الأول (41.18 Hz) دون تخميد ميكانيكي: 56.8% من الطول، خارج حدود النظرية الخطية، مع مجال ≈ 1.33 kV/mm قرب المجال القسري. ولهذا اختير التشغيل عند 25 Hz.'],
      ['452.38 µW', 'القدرة المتوسطة عند 25 Hz و8 kΩ: ‏w_tip = 1.8899 mm (0.8899 mm نسبياً)، V_peak = 2.6904 V، ‏V_rms = 1.9024 V، ‏E₃ = 10.76 V/mm.'],
      ['×2.50', 'تقليل سمك الألومنيوم من 1.00 إلى 0.80 mm رفع القدرة إلى 1132.62 µW وكثافة القدرة إلى 0.6041 mW/cm³ — العامل الهندسي الأكثر تأثيراً.'],
      ['tₚ = 0.25 mm', 'تبلغ القدرة الكلية ذروتها عند السماكة المرجعية (452.38 µW، بزيادة 23.05% عن 0.15 mm)، وتعطي 0.35 mm قدرة 403.25 µW. أما الطبقة الأرق فتحقق أعلى كثافة قدرة 0.3268 mW/cm³.'],
      ['+68.06%', 'زيادة العرض من 20 إلى 30 mm رفعت القدرة من 333.66 إلى 560.75 µW مع ثبات شبه تام لإزاحة الطرف (أقل من 0.29%).'],
      ['×31.05', 'رفع تردد الإثارة من 15 إلى 25 Hz بسعة قاعدة ثابتة ضاعف القدرة (والجهد ×5.57).'],
      ['16.3 → 7.74 kΩ', 'تتناقص مقاومة الحمل المثلى عند رنين النسق الأول بزيادة tₚ (من 0.15 إلى 0.35 mm) تبعاً للسعة الداخلية.']
    ],
    recs: `<h3>التوصيات التصميمية</h3><ul><li>التشغيل أسفل التردد الطبيعي الأول بهامش أمان لحماية طبقات PZT-5H الهشّة.</li><li>اعتماد سمك الركيزة t<sub>s</sub> أداةً رئيسية لضبط f₁.</li><li>اختيار t<sub>p</sub> ≈ 0.25 mm لأقصى قدرة كلية، أو ≈ 0.15 mm عندما تكون كثافة القدرة هي الأولوية.</li><li>زيادة العرض b ضمن الحيز المتاح ومواءمة مقاومة الحمل مع تردد التشغيل.</li><li>توظيف نموذج جاليركين أحادي البعد في مراحل التصميم الأولى والمسوحات البارامترية الواسعة.</li></ul>
      <h3>المحددات والأعمال المستقبلية</h3><ul><li>تضمين التخميد الميكانيكي (مثل تخميد رايلي) بمعايرة تجريبية.</li><li>نمذجة اللاخطية الهندسية والمادية والتباطؤ الفيروكهربائي.</li><li>دراسة الكتلة الطرفية وتقنيات توسيع النطاق الترددي (ثنائية الاستقرار).</li><li>نمذجة دوائر تكييف القدرة الفعلية (مقومات AC–DC، ‏SSHI/SECE).</li><li>تجزئة الأقطاب للاستفادة من الأنساق العليا دون إلغاء الشحنة.</li><li>المصادقة التجريبية على طاولة اهتزاز كهروديناميكية.</li></ul>`,
    labels: { param: 'المعامل', sym: 'الرمز', val: 'القيمة', unit: 'الوحدة', mat: 'المادة', prop: 'الخاصية', matlab: 'MATLAB', comsol: 'COMSOL', diff: 'الفارق', qty: 'المؤشر', mode: 'النسق', engine: 'محرك PiezoLab (حي)' },
    geom: [['الطول الكلي', 'L', '0.15', 'm'], ['العرض', 'b', '0.025', 'm'], ['سمك الألومنيوم', 'tₛ', '1.00 × 10⁻³', 'm'], ['سمك طبقة PZT-5H (لكل طبقة)', 'tₚ', '0.25 × 10⁻³', 'm'], ['سعة اهتزاز القاعدة', 'w_base', '1.00 × 10⁻³', 'm'], ['مقاومة الحمل المرجعية', 'R_L', '8000', 'Ω'], ['تردد التشغيل', 'f', '25', 'Hz']],
    distinguish: 'النتائج في هذه الصفحة هي النتائج البحثية الأصلية لمشروع التخرج. أما النتائج التي تولّدها في التصميم والمحاكاة والتحليل فهي حسابات حيّة بمحرك PiezoLab ومُعلَّمة بعبارة «محاكاة حيّة».'
  }
};
render.project = function () {
  const C = CS[lang], L = C.labels, o = REF.operating;
  $('#csTitle').textContent = C.title; $('#csSub').textContent = C.sub;
  const ids = ['cs-overview', 'cs-config', 'cs-materials', 'cs-model', 'cs-matlab', 'cs-comsol', 'cs-findings', 'cs-recs', 'cs-refs'];
  $('#csNav').innerHTML = C.nav.map((n, i) => `<a href="#project" data-sec="${ids[i]}">${esc(n)}</a>`).join('');
  const sec = (i, html) => `<section id="${ids[i]}"><h2>${esc(C.nav[i])}</h2>${html}</section>`;
  const tbl = (head, rows, cls = '') => `<div class="scroll"><table class="${cls}"><thead><tr>${head.map((h, i) => `<th class="${i && cls.includes('vt') ? 'num' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td class="${i && cls.includes('vt') ? 'num' : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const ar = lang === 'ar';
  const mats = [
    [ar ? 'ألومنيوم 1050' : 'Aluminium 1050', ar ? 'معامل يونغ Yₛ' : 'Young’s modulus Yₛ', '70 GPa', '70 GPa'],
    ['', ar ? 'الكثافة ρₛ' : 'Density ρₛ', '2700 kg/m³', '2700 kg/m³'],
    ['PZT-5H', ar ? 'معامل يونغ Yₚ' : 'Young’s modulus Yₚ', '63 GPa', '63 GPa'],
    ['', ar ? 'الكثافة ρₚ' : 'Density ρₚ', '7600 kg/m³', '7600 kg/m³'],
    ['', ar ? 'معامل الاقتران العرضي' : 'Transverse coupling', 'd₃₁ = −175 pC/N (≡ e₃₁ = −11.025 C/m²)', 'e₃₁ = −11.025 C/m²'],
    ['', ar ? 'السماحية' : 'Permittivity', 'ε̄₃₃ = 2.1963 × 10⁻⁸ F/m', 'ε₃₃ˢ/ε₀ = 1433.6']
  ];
  const m = model(defaultDesign()), op = m.at(25), md = m.modal(4);
  const modal = REF.modal.map((r, i) => [r.mode, r.matlab, r.comsol, (r.comsol - r.matlab).toFixed(2) + ' Hz (' + r.diff.toFixed(2) + '%)', `<span style="color:var(--accent-ink)">${md[i].f.toFixed(2)}</span>`]);
  const opr = [
    ['f₁ (Hz)', o.f1.matlab, o.f1.comsol, o.f1.diff, md[0].f.toFixed(2)], ['w_tip (mm)', o.wtip.matlab, o.wtip.comsol, o.wtip.diff, (op.wtip * 1e3).toFixed(4)],
    ['V_peak (V)', o.Vpeak.matlab, o.Vpeak.comsol, o.Vpeak.diff, op.Vpeak.toFixed(4)], ['V_rms (V)', o.Vrms.matlab, o.Vrms.comsol, o.Vrms.diff, op.Vrms.toFixed(4)],
    ['P_avg (µW)', o.P.matlab, o.P.comsol, o.P.diff, (op.P * 1e6).toFixed(2)]
  ].map(r => [r[0], r[1], r[2], r[3], `<span style="color:var(--accent-ink)">${r[4]}</span>`]);
  $('#csBody').innerHTML =
    `<p class="note">${esc(C.distinguish)}</p>` +
    sec(0, C.overview) +
    sec(1, C.config + figBeamCS() + tbl([L.param, L.sym, L.val, L.unit], C.geom)) +
    sec(2, `<p class="muted">${esc(C.matIntro)}</p>` + tbl([L.mat, L.prop, L.matlab, L.comsol], mats)) +
    sec(3, C.model) + sec(4, C.matlab) +
    sec(5, C.comsol + `<h3>${esc(ar ? 'الترددات الطبيعية (الجدول 5-5)' : 'Natural frequencies (Table 5-5)')}</h3>` + tbl([L.mode, 'MATLAB (Hz)', 'COMSOL (Hz)', L.diff, L.engine], modal, 'vt') +
      `<h3>${esc(ar ? 'مؤشرات الأداء عند 25 Hz و8 kΩ (الجدول 5-6)' : 'Performance at 25 Hz, 8 kΩ (Table 5-6)')}</h3>` + tbl([L.qty, 'MATLAB (1D FEM)', 'COMSOL (2D)', L.diff, L.engine], opr, 'vt') + C.comsolWhy) +
    sec(6, `<div class="find">${C.findings.map(f => `<div><b>${esc(f[0])}</b><span>${esc(f[1])}</span></div>`).join('')}</div><p class="small muted" style="margin-top:12px">${esc(ar ? 'جميع القيم محاكاة عددية من المشروع وليست قياسات تجريبية.' : 'All values are numerical simulation results from the project, not experimental measurements.')}</p><p><a class="btn" href="#analyze">${esc(ar ? 'استكشف هذه الاتجاهات في التحليل' : 'Explore these trends in Analyze')}</a></p>`) +
    sec(7, C.recs) +
    sec(8, `<ol>${REF.references.map(r => `<li style="margin-bottom:6px">${esc(r.authors)} (${r.year}). <i>${esc(r.title)}</i>. ${esc(r.venue)}.</li>`).join('')}</ol>`);
  typeset($('#csBody'));
};
function figBeamCS() { const h = window.PIEZO_CONTENT && PIEZO_CONTENT.figBeam; return h ? `<div class="fig-host">${h}</div>` : ''; }
document.addEventListener('click', e => {
  const a = e.target.closest('#csNav a'); if (a) { e.preventDefault(); const el = document.getElementById(a.dataset.sec); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  const tl = e.target.closest('a[data-topic]'); if (tl) { topic = tl.dataset.topic; }
});

/* ================================================================ THEME */
const mqDark = matchMedia('(prefers-color-scheme: dark)');
const effectiveTheme = () => document.documentElement.getAttribute('data-theme') || (mqDark.matches ? 'dark' : 'light');
function syncThemeBtn() {
  const dark = effectiveTheme() === 'dark', b = $('#themeBtn'); if (!b) return;
  const label = t(dark ? 'theme.toLight' : 'theme.toDark');
  b.setAttribute('aria-label', label); b.title = label; b.setAttribute('aria-pressed', String(dark));
  $('.i-sun', b).style.display = dark ? '' : 'none'; $('.i-moon', b).style.display = dark ? 'none' : '';
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#08111f' : '#eef3f9';
}
function setTheme(th) {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) { root.classList.add('theme-anim'); clearTimeout(setTheme._t); setTheme._t = setTimeout(() => root.classList.remove('theme-anim'), 420); }
  root.setAttribute('data-theme', th); LS.set('pl.theme', th); syncThemeBtn();
}
$('#themeBtn').addEventListener('click', () => setTheme(effectiveTheme() === 'dark' ? 'light' : 'dark'));
mqDark.addEventListener && mqDark.addEventListener('change', syncThemeBtn);

/* ================================================================ boot */
$('#footRef').textContent = REF.source;
$('#langBtn').addEventListener('click', () => { lang = lang === 'ar' ? 'en' : 'ar'; applyLang(); syncThemeBtn(); validDone = null; frfKey = ''; current = null; route(); });
$('#menuBtn').addEventListener('click', () => { const n = $('#mainNav'); n.classList.toggle('open'); $('#menuBtn').setAttribute('aria-expanded', n.classList.contains('open')); });
window.addEventListener('hashchange', route);
applyLang(); syncThemeBtn(); route();
Store.onChange(() => { if (current === 'design') refreshSaved(); if (current === 'research') render.research(); });
Store.init();
}
