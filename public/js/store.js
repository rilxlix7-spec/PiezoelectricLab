/* PiezoLab storage adapter.
   Backends, chosen at runtime (first that works):
     1. "api"      – self-hosted Node/Express + SQLite server (/api/*)
     2. "artifact" – Claude artifact database (claude.use("db"))
     3. "local"    – this browser only (localStorage)
   All methods return Promises and never expose raw backend objects. */
(function (root) {
  'use strict';
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  function clientId() { let c = LS.get('pl.client', null); if (!c) { c = uid() + uid(); LS.set('pl.client', c); } return c; }

  const MAX = { title: 200, authors: 300, venue: 200, url: 500, abstract: 2000, name: 80 };
  const TYPES = ['paper', 'book', 'thesis', 'project', 'tutorial', 'dataset', 'software', 'standard', 'other'];
  function cleanSubmission(s) {
    const errs = [];
    const o = {};
    for (const k of ['title', 'authors', 'venue', 'url', 'abstract', 'name']) {
      o[k] = String(s[k] == null ? '' : s[k]).trim().slice(0, MAX[k]);
    }
    o.type = TYPES.includes(s.type) ? s.type : 'other';
    o.year = parseInt(s.year, 10);
    if (o.title.length < 5) errs.push({ field: 'title', key: 'err.title' });
    if (o.authors.length < 2) errs.push({ field: 'authors', key: 'err.authors' });
    if (!(o.year >= 1880 && o.year <= new Date().getFullYear() + 1)) errs.push({ field: 'year', key: 'err.year' });
    if (o.url && !/^https:\/\/[^\s<>"']+$/i.test(o.url)) errs.push({ field: 'url', key: 'err.url' });
    return { value: o, errors: errs };
  }

  const Store = {
    mode: 'local', ready: null, user: null, db: null, isAdmin: false, userId: null, listeners: [],
    onChange(fn) { this.listeners.push(fn); },
    _emit() { this.listeners.forEach(f => { try { f(this.mode); } catch (e) {} }); },

    async init() {
      // 1. self-hosted API
      try {
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 2500);
        const r = await fetch('api/health', { signal: ctl.signal }); clearTimeout(t);
        if (r.ok && (await r.json()).ok) { this.mode = 'api'; this.isAdmin = !!LS.get('pl.adminToken', ''); this._emit(); return this.mode; }
      } catch (e) { /* not self-hosted */ }
      // 2. artifact db
      if (root.claude && typeof root.claude.use === 'function') {
        try {
          const [db, user] = await Promise.all([root.claude.use('db'), root.claude.use('user')]);
          if (db) {
            this.db = db; this.user = user;
            this.userId = user ? await user.id() : null;
            this.isAdmin = user ? !!(await user.canEdit()) : false;
            this.mode = 'artifact'; this._emit();
          }
        } catch (e) { /* stay local */ }
      }
      return this.mode;
    },

    async _api(path, opts) {
      opts = opts || {};
      const headers = { 'Content-Type': 'application/json', 'X-Client-Id': clientId() };
      const tok = LS.get('pl.adminToken', ''); if (tok) headers.Authorization = 'Bearer ' + tok;
      const r = await fetch('api/' + path, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { const e = new Error(j.error || ('HTTP ' + r.status)); e.details = j.details; throw e; }
      return j;
    },

    /* ---------- saved designs (private to the person) ---------- */
    async listDesigns() {
      if (this.mode === 'api') return (await this._api('designs')).designs;
      if (this.mode === 'artifact' && this.userId) {
        const snap = await this.db.collection('data/users/' + this.userId).get();
        return snap.docs.map(d => Object.assign({ id: d.id }, d.data())).filter(d => d.kind === 'design').sort((a, b) => b.updated - a.updated);
      }
      return LS.get('pl.designs', []);
    },
    async saveDesign(name, params) {
      name = String(name || '').trim().slice(0, 80);
      if (!name) throw Object.assign(new Error('Name required'), { key: 'err.name' });
      const rec = { kind: 'design', name, params, updated: Date.now() };
      if (this.mode === 'api') return (await this._api('designs', { method: 'POST', body: { name, params } })).design;
      if (this.mode === 'artifact' && this.userId) {
        const id = 'd_' + uid();
        await this.db.doc('data/users/' + this.userId + '/' + id).set(rec);
        return Object.assign({ id }, rec);
      }
      const list = LS.get('pl.designs', []); const r = Object.assign({ id: uid() }, rec);
      list.unshift(r); if (!LS.set('pl.designs', list.slice(0, 50))) throw new Error('Browser storage unavailable');
      return r;
    },
    async deleteDesign(id) {
      if (this.mode === 'api') return this._api('designs/' + encodeURIComponent(id), { method: 'DELETE' });
      if (this.mode === 'artifact' && this.userId) return this.db.doc('data/users/' + this.userId + '/' + id).delete();
      LS.set('pl.designs', LS.get('pl.designs', []).filter(d => d.id !== id));
    },

    /* ---------- community resources ---------- */
    async listResources() {
      if (this.mode === 'api') return (await this._api('resources')).resources;
      if (this.mode === 'artifact') {
        const snap = await this.db.collection('resources').get();
        return snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
      }
      return LS.get('pl.resources', []);
    },
    async submit(s) {
      const { value, errors } = cleanSubmission(s);
      if (errors.length) { const e = new Error('Validation failed'); e.errors = errors; throw e; }
      value.created = Date.now(); value.status = 'pending';
      if (this.mode === 'api') return this._api('submissions', { method: 'POST', body: value });
      if (this.mode === 'artifact') {
        if (!this.userId) throw Object.assign(new Error('Sign-in required'), { key: 'err.signin' });
        const ref = this.db.doc('submissions/' + this.userId);
        const snap = await ref.get();
        const items = snap.exists ? (snap.data().items || []).slice() : [];
        if (items.filter(i => i.status === 'pending').length >= 10) throw Object.assign(new Error('Too many pending'), { key: 'err.toomany' });
        items.push(Object.assign({ id: uid() }, value));
        await ref.set({ items });
        return { ok: true };
      }
      const list = LS.get('pl.pending', []); list.push(Object.assign({ id: uid() }, value)); LS.set('pl.pending', list);
      return { ok: true };
    },
    async mySubmissions() {
      if (this.mode === 'api') return (await this._api('submissions/mine')).submissions;
      if (this.mode === 'artifact' && this.userId) { const s = await this.db.doc('submissions/' + this.userId).get(); return s.exists ? s.data().items || [] : []; }
      return LS.get('pl.pending', []);
    },
    /* moderation (owner / editors in artifact mode; ADMIN_TOKEN in api mode) */
    async pending() {
      if (this.mode === 'api') return (await this._api('admin/submissions')).submissions;
      if (this.mode === 'artifact') {
        const snap = await this.db.collection('submissions').get();
        const out = [];
        snap.docs.forEach(d => (d.data().items || []).forEach(i => { if (i.status === 'pending') out.push(Object.assign({ owner: d.id }, i)); }));
        return out;
      }
      return LS.get('pl.pending', []).filter(i => i.status === 'pending');
    },
    async moderate(item, approve) {
      if (this.mode === 'api') return this._api('admin/submissions/' + encodeURIComponent(item.id), { method: 'PATCH', body: { status: approve ? 'approved' : 'rejected' } });
      const clean = cleanSubmission(item).value;
      if (this.mode === 'artifact') {
        if (approve) await this.db.doc('resources/' + item.id).set(Object.assign(clean, { approved: Date.now() }));
        const ref = this.db.doc('submissions/' + item.owner);
        const snap = await ref.get();
        if (snap.exists) await ref.set({ items: (snap.data().items || []).map(i => i.id === item.id ? Object.assign({}, i, { status: approve ? 'approved' : 'rejected' }) : i) });
        return;
      }
      const list = LS.get('pl.pending', []).map(i => i.id === item.id ? Object.assign({}, i, { status: approve ? 'approved' : 'rejected' }) : i);
      LS.set('pl.pending', list);
      if (approve) { const r = LS.get('pl.resources', []); r.push(Object.assign(clean, { id: item.id })); LS.set('pl.resources', r); }
    },
    async removeResource(id) {
      if (this.mode === 'api') return this._api('admin/resources/' + encodeURIComponent(id), { method: 'DELETE' });
      if (this.mode === 'artifact') return this.db.doc('resources/' + id).delete();
      LS.set('pl.resources', LS.get('pl.resources', []).filter(r => r.id !== id));
    },
    setAdminToken(t) { LS.set('pl.adminToken', t || ''); this.isAdmin = !!t; },
    LS, TYPES, cleanSubmission
  };
  root.PiezoStore = Store;
})(window);
