/* PiezoLab SVG chart component: labelled axes with units, linear/log scales,
   multiple series, hover read-out, markers, export to SVG / PNG / CSV. */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function niceNum(range, round) {
    const exp = Math.floor(Math.log10(range)), f = range / 10 ** exp;
    let nf;
    if (round) nf = f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10;
    else nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
    return nf * 10 ** exp;
  }
  function linTicks(min, max, n) {
    if (!(max > min)) { max = min + 1; }
    const step = niceNum(niceNum(max - min, false) / (n - 1), true);
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step, t = [];
    for (let v = lo; v <= hi + step * 0.5; v += step) t.push(+v.toPrecision(12));
    return { ticks: t, lo, hi };
  }
  function logTicks(min, max) {
    const lo = Math.floor(Math.log10(min)), hi = Math.ceil(Math.log10(max)), t = [];
    const span = hi - lo, every = span > 8 ? 2 : 1;
    for (let e = lo; e <= hi; e += every) t.push(10 ** e);
    return { ticks: t, lo: 10 ** lo, hi: 10 ** hi };
  }
  function fmt(v) {
    if (v === 0) return '0';
    const a = Math.abs(v);
    if (a >= 1e4 || a < 1e-3) {
      const e = Math.floor(Math.log10(a)), m = v / 10 ** e;
      return (Math.abs(m - 1) < 1e-9 ? '' : (+m.toFixed(2)) + '×') + '10' + sup(e);
    }
    return String(+v.toPrecision(4));
  }
  function sup(e) { const m = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }; return String(e).split('').map(c => m[c]).join(''); }
  function fmtVal(v) { if (!isFinite(v)) return '–'; const a = Math.abs(v); if (a !== 0 && (a >= 1e5 || a < 1e-3)) return v.toExponential(3); return String(+v.toPrecision(5)); }

  class Chart {
    constructor(el, opts) {
      this.el = el; this.opts = opts || {}; this.series = []; this.markers = [];
      el.classList.add('chart');
      el.innerHTML = '<div class="chart-legend" aria-hidden="false"></div><div class="chart-wrap"><svg role="img"></svg><div class="chart-tip" hidden></div></div>';
      this.legend = el.querySelector('.chart-legend');
      this.svg = el.querySelector('svg');
      this.tip = el.querySelector('.chart-tip');
      this.svg.setAttribute('aria-label', this.opts.title || 'Chart');
      this._ro = new ResizeObserver(() => this.draw());
      this._ro.observe(el.querySelector('.chart-wrap'));
      this.svg.addEventListener('pointermove', e => this._hover(e));
      this.svg.addEventListener('pointerleave', () => { this.tip.hidden = true; const c = this.svg.querySelector('.cross'); if (c) c.remove(); });
    }
    set(data) { Object.assign(this, data); this.draw(); return this; }
    _scale(ax, min, max, a, b) {
      if (ax.log) { const l0 = Math.log10(min), l1 = Math.log10(max); return v => a + (Math.log10(v) - l0) / (l1 - l0) * (b - a); }
      return v => a + (v - min) / (max - min) * (b - a);
    }
    _domain(axis, key) {
      const ax = this.opts[axis] || {};
      let lo = Infinity, hi = -Infinity;
      for (const s of this.series) for (const p of s.points) {
        const v = p[key === 'x' ? 0 : 1];
        if (!isFinite(v) || (ax.log && v <= 0)) continue;
        lo = Math.min(lo, v); hi = Math.max(hi, v);
      }
      if (ax.min != null) lo = ax.min; if (ax.max != null) hi = ax.max;
      if (!isFinite(lo)) { lo = ax.log ? 1 : 0; hi = ax.log ? 10 : 1; }
      if (ax.zero && !ax.log) lo = Math.min(lo, 0);
      if (lo === hi) { if (ax.log) { lo /= 2; hi *= 2; } else { lo -= Math.abs(lo) * 0.1 || 1; hi += Math.abs(hi) * 0.1 || 1; } }
      if (ax.log) return logTicks(lo, hi);
      if (ax.min != null && ax.max != null) { const r = linTicks(lo, hi, ax.ticks || 6); return { ticks: r.ticks, lo, hi }; }
      const pad = axis === 'y' && ax.min == null && ax.max == null ? (hi - lo) * 0.04 : 0;
      return linTicks(ax.zero ? lo : lo - pad, hi + pad, ax.ticks || 6);
    }
    draw() {
      const wrap = this.el.querySelector('.chart-wrap');
      const W = Math.max(280, wrap.clientWidth), H = this.opts.height || Math.round(Math.min(420, Math.max(240, W * 0.55)));
      const svg = this.svg; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H);
      const xa = this.opts.x || {}, ya = this.opts.y || {};
      const m = { l: 64, r: 16, t: 14, b: 50 };
      const X = this._domain('x', 'x'), Y = this._domain('y', 'y');
      const sx = this._scale(xa, X.lo, X.hi, m.l, W - m.r), sy = this._scale(ya, Y.lo, Y.hi, H - m.b, m.t);
      this._geom = { W, H, m, sx, sy, X, Y };
      let g = '';
      g += `<rect class="plot-bg" x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}"/>`;
      // grid & ticks
      const xt = X.ticks.filter(v => v >= X.lo - 1e-12 && v <= X.hi + 1e-12), yt = Y.ticks.filter(v => v >= Y.lo - 1e-12 && v <= Y.hi + 1e-12);
      const maxXLabels = Math.max(2, Math.floor((W - m.l - m.r) / 64));
      const xstep = Math.ceil(xt.length / maxXLabels);
      xt.forEach((v, i) => { const x = sx(v); g += `<line class="grid" x1="${x}" x2="${x}" y1="${m.t}" y2="${H - m.b}"/>`; if (i % xstep === 0) g += `<text class="tick" x="${x}" y="${H - m.b + 18}" text-anchor="middle">${esc(fmt(v))}</text>`; });
      if (xa.log) for (let d = X.lo; d < X.hi; d *= 10) for (let k = 2; k < 10; k++) { const v = d * k; if (v < X.hi) { const x = sx(v); g += `<line class="grid minor" x1="${x}" x2="${x}" y1="${m.t}" y2="${H - m.b}"/>`; } }
      yt.forEach(v => { const y = sy(v); g += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}"/><text class="tick" x="${m.l - 8}" y="${y + 4}" text-anchor="end">${esc(fmt(v))}</text>`; });
      g += `<line class="axis" x1="${m.l}" x2="${W - m.r}" y1="${H - m.b}" y2="${H - m.b}"/><line class="axis" x1="${m.l}" x2="${m.l}" y1="${m.t}" y2="${H - m.b}"/>`;
      const xl = xa.label ? `${xa.label}${xa.unit ? ' (' + xa.unit + ')' : ''}` : '';
      const yl = ya.label ? `${ya.label}${ya.unit ? ' (' + ya.unit + ')' : ''}` : '';
      g += `<text class="axis-label" x="${(m.l + W - m.r) / 2}" y="${H - 10}" text-anchor="middle">${esc(xl)}</text>`;
      g += `<text class="axis-label" transform="translate(16 ${(m.t + H - m.b) / 2}) rotate(-90)" text-anchor="middle">${esc(yl)}</text>`;
      g += `<defs><clipPath id="clip-${this._id || (this._id = Math.random().toString(36).slice(2))}"><rect x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}"/></clipPath></defs>`;
      g += `<g clip-path="url(#clip-${this._id})">`;
      // markers (vertical lines)
      for (const mk of this.markers) {
        if (!(mk.x >= X.lo && mk.x <= X.hi)) continue;
        const x = sx(mk.x);
        g += `<line class="marker" x1="${x}" x2="${x}" y1="${m.t}" y2="${H - m.b}" stroke="${mk.color || 'currentColor'}"/>`;
        if (mk.label) g += `<text class="marker-label" x="${x + 4}" y="${m.t + 12}" fill="${mk.color || 'currentColor'}">${esc(mk.label)}</text>`;
      }
      for (const s of this.series) {
        const pts = s.points.filter(p => isFinite(p[0]) && isFinite(p[1]) && (!xa.log || p[0] > 0) && (!ya.log || p[1] > 0));
        if (s.type !== 'points') {
          let d = '', pen = false;
          for (const p of pts) { const x = sx(p[0]), y = sy(p[1]); d += (pen ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); pen = true; }
          if (d) g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2}" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''} stroke-linejoin="round"/>`;
        }
        if (s.type === 'points' || s.marker) {
          for (const p of pts) {
            const x = sx(p[0]), y = sy(p[1]);
            if (s.marker === 'diamond') g += `<path d="M${x} ${y - 6}L${x + 6} ${y}L${x} ${y + 6}L${x - 6} ${y}Z" fill="${s.fill || 'var(--card)'}" stroke="${s.color}" stroke-width="2"/>`;
            else g += `<circle cx="${x}" cy="${y}" r="${s.r || 4}" fill="${s.fill || s.color}" stroke="${s.color}" stroke-width="1.5"/>`;
          }
        }
      }
      g += '</g>';
      // annotations (points with labels)
      for (const a of (this.annotations || [])) {
        if (!(a.x >= X.lo && a.x <= X.hi && a.y >= Y.lo && a.y <= Y.hi)) continue;
        const x = sx(a.x), y = sy(a.y), right = x < (m.l + W - m.r) / 2;
        g += `<circle cx="${x}" cy="${y}" r="5" fill="${a.color}" stroke="var(--card)" stroke-width="2"/>`;
        g += `<text class="annot" x="${x + (right ? 9 : -9)}" y="${Math.max(m.t + 12, y - 8)}" text-anchor="${right ? 'start' : 'end'}" fill="${a.color}">${esc(a.label)}</text>`;
      }
      svg.innerHTML = g;
      this.legend.innerHTML = this.series.filter(s => s.name && !s.hideLegend).map(s => `<span><i style="background:${s.color};${s.type === 'points' ? 'border-radius:50%;width:9px;height:9px' : ''}${s.dash ? ';background:repeating-linear-gradient(90deg,' + s.color + ' 0 4px,transparent 4px 7px)' : ''}"></i>${esc(s.name)}</span>`).join('');
    }
    _hover(e) {
      if (!this._geom || !this.series.length) return;
      const { m, W, H, sx, sy } = this._geom;
      const r = this.svg.getBoundingClientRect(), px = (e.clientX - r.left) * (W / r.width);
      if (px < m.l || px > W - m.r) { this.tip.hidden = true; return; }
      const xa = this.opts.x || {}, ya = this.opts.y || {};
      let rows = [], xv = null;
      for (const s of this.series) {
        let best = null, bd = Infinity;
        for (const p of s.points) { if (!isFinite(p[1])) continue; const d = Math.abs(sx(p[0]) - px); if (d < bd) { bd = d; best = p; } }
        if (best && bd < 40) { rows.push({ s, p: best }); if (xv == null) xv = best[0]; }
      }
      if (!rows.length) { this.tip.hidden = true; return; }
      const x = sx(rows[0].p[0]);
      let c = this.svg.querySelector('.cross');
      if (!c) { c = document.createElementNS(NS, 'line'); c.setAttribute('class', 'cross'); this.svg.appendChild(c); }
      c.setAttribute('x1', x); c.setAttribute('x2', x); c.setAttribute('y1', m.t); c.setAttribute('y2', H - m.b);
      this.tip.innerHTML = `<b>${esc(xa.label || 'x')}: ${esc(fmtVal(xv))} ${esc(xa.unit || '')}</b>` + rows.map(rw => `<div><i style="background:${rw.s.color}"></i>${esc(rw.s.name || '')}: ${esc(fmtVal(rw.p[1]))} ${esc(ya.unit || '')}</div>`).join('');
      this.tip.hidden = false;
      const tw = this.tip.offsetWidth, left = (x / W) * r.width;
      this.tip.style.left = Math.min(r.width - tw - 4, Math.max(4, left + 12)) + 'px';
      this.tip.style.top = '8px';
    }
    toSVGString() {
      const clone = this.svg.cloneNode(true);
      // Resolve theme tokens to plain colours: tokens may hold light-dark(), which most SVG tools can't read.
      const probe = document.createElement('span'); probe.style.display = 'none'; this.el.appendChild(probe);
      const col = (v, fb) => { probe.style.color = ''; probe.style.color = `var(${v})`; return getComputedStyle(probe).color || fb; };
      const ink = col('--ink', '#0e1a2b'), muted = col('--muted', '#5a6b80'), line = col('--line', '#d8dee6'), card = col('--card', '#fff');
      probe.remove();
      const style = `<style>text{font-family:Inter,'IBM Plex Sans Arabic',Arial,sans-serif;fill:${ink}}.tick{font-size:11px;fill:${muted}}.axis-label{font-size:12.5px;font-weight:600}.grid{stroke:${line};stroke-width:1}.grid.minor{opacity:.45}.axis{stroke:${muted}}.plot-bg{fill:${card}}.marker{stroke-dasharray:4 4;stroke-width:1.2}.marker-label,.annot{font-size:11px;font-weight:600}.cross{display:none}</style>`;
      clone.insertAdjacentHTML('afterbegin', style);
      // legend into svg
      const W = +clone.getAttribute('width'), H = +clone.getAttribute('height');
      const named = this.series.filter(s => s.name && !s.hideLegend);
      const extra = named.length ? 22 : 0, title = this.opts.title ? 26 : 0;
      clone.setAttribute('viewBox', `0 ${-(extra + title)} ${W} ${H + extra + title}`); clone.setAttribute('height', H + extra + title);
      clone.setAttribute('xmlns', NS);
      let lg = `<rect x="0" y="${-(extra + title)}" width="${W}" height="${H + extra + title}" fill="${card}"/>`;
      if (title) lg += `<text x="12" y="${-(extra + 8)}" font-size="14" font-weight="700">${esc(this.opts.title)}</text>`;
      let lx = 64; named.forEach(s => { lg += `<rect x="${lx}" y="${-16}" width="14" height="4" fill="${s.color}"/><text x="${lx + 20}" y="${-11}" font-size="11">${esc(s.name)}</text>`; lx += 30 + s.name.length * 6.2; });
      clone.querySelector('style').insertAdjacentHTML('afterend', lg);
      return '<?xml version="1.0" encoding="UTF-8"?>\n' + clone.outerHTML;
    }
    toPNGBlob(scale = 2) {
      return new Promise((res, rej) => {
        const svgStr = this.toSVGString();
        const img = new Image();
        const url = URL.createObjectURL(new Blob([svgStr], { type: 'image/svg+xml' }));
        img.onload = () => {
          const c = document.createElement('canvas'); c.width = img.width * scale; c.height = img.height * scale;
          const ctx = c.getContext('2d'); ctx.scale(scale, scale); ctx.drawImage(img, 0, 0);
          URL.revokeObjectURL(url); c.toBlob(b => b ? res(b) : rej(new Error('PNG encode failed')), 'image/png');
        };
        img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('SVG render failed')); };
        img.src = url;
      });
    }
    toCSV() {
      const xa = this.opts.x || {}, ya = this.opts.y || {};
      const q = s => '"' + String(s).replace(/"/g, '""') + '"';
      const lines = [`${q('series')},${q((xa.label || 'x') + (xa.unit ? ' [' + xa.unit + ']' : ''))},${q((ya.label || 'y') + (ya.unit ? ' [' + ya.unit + ']' : ''))}`];
      for (const s of this.series) for (const p of s.points) lines.push(`${q(s.name || '')},${p[0]},${p[1]}`);
      return lines.join('\n');
    }
  }
  root.PiezoChart = Chart;
  root.PiezoFmt = { fmt, fmtVal, esc };
})(window);
