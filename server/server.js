/* PiezoLab server: serves the static frontend and a small REST API.
   Endpoints
     GET    /api/health
     GET    /api/materials
     POST   /api/simulate            { params, optimalLoad?, sweep?: {f0,f1,N} }  -> server-side FEM run
     GET    /api/designs             (X-Client-Id)          list own designs
     POST   /api/designs             { name, params }       save
     DELETE /api/designs/:id
     GET    /api/resources           approved community resources
     POST   /api/submissions         suggest a resource (pending review)
     GET    /api/submissions/mine
     GET    /api/admin/submissions              (Authorization: Bearer ADMIN_TOKEN)
     PATCH  /api/admin/submissions/:id { status: approved|rejected }
     DELETE /api/admin/resources/:id
*/
'use strict';
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const Engine = require('../public/js/engine.js');
const { open } = require('./db');

const TYPES = ['paper', 'book', 'thesis', 'project', 'tutorial', 'dataset', 'software', 'standard', 'other'];
const MAX = { title: 200, authors: 300, venue: 200, url: 500, abstract: 2000, name: 80 };

function createApp(opts = {}) {
  const db = opts.db || open(opts.dbFile);
  const ADMIN_TOKEN = opts.adminToken != null ? opts.adminToken : (process.env.ADMIN_TOKEN || '');
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdnjs.cloudflare.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdnjs.cloudflare.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'https://cdnjs.cloudflare.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'"]
      }
    }
  }));
  app.use(express.json({ limit: '64kb' }));
  const apiLimiter = rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false });
  const writeLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many submissions, try again later' } });
  app.use('/api', apiLimiter);

  const clientId = req => {
    const c = String(req.get('X-Client-Id') || '');
    return /^[a-z0-9]{16,64}$/i.test(c) ? c : null;
  };
  const requireClient = (req, res, next) => { const c = clientId(req); if (!c) return res.status(400).json({ error: 'Missing or invalid X-Client-Id header' }); req.client = c; next(); };
  const requireAdmin = (req, res, next) => {
    const h = String(req.get('Authorization') || '');
    const tok = h.startsWith('Bearer ') ? h.slice(7) : '';
    if (!ADMIN_TOKEN || tok.length !== ADMIN_TOKEN.length || !crypto.timingSafeEqual(Buffer.from(tok), Buffer.from(ADMIN_TOKEN))) return res.status(401).json({ error: 'Unauthorized' });
    next();
  };
  const id = () => crypto.randomBytes(9).toString('base64url');

  function cleanParams(p) {
    if (!p || typeof p !== 'object') throw Object.assign(new Error('params must be an object'), { status: 400 });
    const out = {};
    for (const k of Object.keys(Engine.DEFAULTS)) if (p[k] != null) {
      const v = Number(p[k]);
      if (!Number.isFinite(v)) throw Object.assign(new Error(`${k} must be a number`), { status: 400 });
      out[k] = v;
    }
    const full = Object.assign({}, Engine.DEFAULTS, out);
    const errs = Engine.validate(full);
    if (errs.length) throw Object.assign(new Error('Invalid parameters'), { status: 422, details: errs });
    return full;
  }
  function cleanSubmission(s) {
    const errors = [], o = {};
    for (const k of Object.keys(MAX)) o[k] = String(s[k] == null ? '' : s[k]).trim().slice(0, MAX[k]);
    o.type = TYPES.includes(s.type) ? s.type : 'other';
    o.year = parseInt(s.year, 10);
    if (o.title.length < 5) errors.push({ field: 'title', key: 'err.title' });
    if (o.authors.length < 2) errors.push({ field: 'authors', key: 'err.authors' });
    if (!(o.year >= 1880 && o.year <= new Date().getFullYear() + 1)) errors.push({ field: 'year', key: 'err.year' });
    if (o.url && !/^https:\/\/[^\s<>"']+$/i.test(o.url)) errors.push({ field: 'url', key: 'err.url' });
    return { value: o, errors };
  }

  app.get('/api/health', (req, res) => res.json({ ok: true, engine: 'PiezoLab 1D Galerkin FEM', time: Date.now() }));
  app.get('/api/materials', (req, res) => res.json({ materials: Engine.MATERIALS, defaults: Engine.DEFAULTS, limits: Engine.LIMITS }));

  app.post('/api/simulate', (req, res, next) => {
    try {
      const p = cleanParams(req.body.params || req.body);
      const out = Engine.analyze(p, { optimalLoad: !!req.body.optimalLoad });
      if (req.body.sweep) {
        const { f0 = 1, f1 = 100, N = 200 } = req.body.sweep;
        const a = Number(f0), b = Number(f1), n = Math.round(Number(N));
        if (!(a > 0 && b > a && b <= 5000 && n >= 2 && n <= 5000)) return res.status(422).json({ error: 'sweep must satisfy 0 < f0 < f1 ≤ 5000 and 2 ≤ N ≤ 5000' });
        out.sweep = Engine.createModel(p).sweepFrequency(a, b, n).map(r => ({ f: r.f, wtip: r.wtip, Vpeak: r.Vpeak, P: r.P }));
      }
      res.json(out);
    } catch (e) { next(e); }
  });

  app.get('/api/designs', requireClient, (req, res) => {
    const rows = db.prepare('SELECT id, name, params_json, updated_at FROM designs WHERE client_id = ? ORDER BY updated_at DESC LIMIT 100').all(req.client);
    res.json({ designs: rows.map(r => ({ id: r.id, name: r.name, params: JSON.parse(r.params_json), updated: r.updated_at })) });
  });
  app.post('/api/designs', requireClient, writeLimiter, (req, res, next) => {
    try {
      const name = String(req.body.name || '').trim().slice(0, 80);
      if (!name) return res.status(422).json({ error: 'Name required', details: [{ field: 'name', key: 'err.name' }] });
      const params = cleanParams(req.body.params);
      const extra = {};
      for (const k of ['piezo', 'substrate']) if (typeof req.body.params[k] === 'string') extra[k] = req.body.params[k].slice(0, 40);
      const now = Date.now(), rid = id();
      const count = db.prepare('SELECT COUNT(*) n FROM designs WHERE client_id = ?').get(req.client).n;
      if (count >= 100) return res.status(409).json({ error: 'Design limit reached (100)' });
      db.prepare('INSERT INTO designs (id, client_id, name, params_json, created_at, updated_at) VALUES (?,?,?,?,?,?)').run(rid, req.client, name, JSON.stringify(Object.assign(params, extra)), now, now);
      res.status(201).json({ design: { id: rid, name, params: Object.assign(params, extra), updated: now } });
    } catch (e) { next(e); }
  });
  app.delete('/api/designs/:id', requireClient, (req, res) => {
    const r = db.prepare('DELETE FROM designs WHERE id = ? AND client_id = ?').run(String(req.params.id), req.client);
    if (!r.changes) return res.status(404).json({ error: 'Not found' });
    res.json({ ok: true });
  });

  app.get('/api/resources', (req, res) => {
    const rows = db.prepare("SELECT id, title, authors, year, type, venue, url, abstract FROM submissions WHERE status = 'approved' ORDER BY reviewed_at DESC LIMIT 500").all();
    res.json({ resources: rows });
  });
  app.post('/api/submissions', requireClient, writeLimiter, (req, res) => {
    const { value, errors } = cleanSubmission(req.body || {});
    if (errors.length) return res.status(422).json({ error: 'Validation failed', details: errors });
    const pending = db.prepare("SELECT COUNT(*) n FROM submissions WHERE client_id = ? AND status = 'pending'").get(req.client).n;
    if (pending >= 10) return res.status(429).json({ error: 'You already have 10 submissions waiting for review' });
    const rid = id();
    db.prepare('INSERT INTO submissions (id, client_id, title, authors, year, type, venue, url, abstract, name, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .run(rid, req.client, value.title, value.authors, value.year, value.type, value.venue, value.url, value.abstract, value.name, Date.now());
    res.status(201).json({ ok: true, id: rid });
  });
  app.get('/api/submissions/mine', requireClient, (req, res) => {
    res.json({ submissions: db.prepare('SELECT id, title, status, created_at FROM submissions WHERE client_id = ? ORDER BY created_at DESC LIMIT 50').all(req.client) });
  });
  app.get('/api/admin/submissions', requireAdmin, (req, res) => {
    res.json({ submissions: db.prepare("SELECT id, title, authors, year, type, venue, url, abstract, name, created_at FROM submissions WHERE status = 'pending' ORDER BY created_at").all() });
  });
  app.patch('/api/admin/submissions/:id', requireAdmin, (req, res) => {
    const status = req.body.status;
    if (!['approved', 'rejected'].includes(status)) return res.status(422).json({ error: 'status must be approved or rejected' });
    const r = db.prepare('UPDATE submissions SET status = ?, reviewed_at = ? WHERE id = ?').run(status, Date.now(), String(req.params.id));
    if (!r.changes) return res.status(404).json({ error: 'Not found' });
    res.json({ ok: true });
  });
  app.delete('/api/admin/resources/:id', requireAdmin, (req, res) => {
    const r = db.prepare("UPDATE submissions SET status = 'rejected', reviewed_at = ? WHERE id = ?").run(Date.now(), String(req.params.id));
    if (!r.changes) return res.status(404).json({ error: 'Not found' });
    res.json({ ok: true });
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
  app.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: '1h', extensions: ['html'] }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Internal error' : err.message, details: err.details });
  });
  app.locals.db = db;
  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  if (!process.env.ADMIN_TOKEN) console.warn('[PiezoLab] ADMIN_TOKEN not set: moderation endpoints are disabled.');
  createApp().listen(port, () => console.log(`PiezoLab running on http://localhost:${port}`));
}
module.exports = { createApp };
