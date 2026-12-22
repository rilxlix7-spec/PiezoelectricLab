// API tests (in-memory SQLite)
const test = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../server/server.js');
const { open } = require('../server/db.js');

test('REST API', async t => {
  const app = createApp({ db: open(':memory:'), adminToken: 'secret-token-123' });
  const srv = app.listen(0); const base = `http://127.0.0.1:${srv.address().port}/api/`;
  const H = { 'Content-Type': 'application/json', 'X-Client-Id': 'abcdefghijklmnop1234' };
  const j = async (p, o = {}) => { const r = await fetch(base + p, Object.assign({ headers: H }, o)); return [r.status, await r.json()]; };
  try {
    let [s, b] = await j('health'); assert.equal(s, 200); assert.ok(b.ok);
    [s, b] = await j('simulate', { method: 'POST', body: JSON.stringify({ params: { f: 25 }, optimalLoad: true }) });
    assert.equal(s, 200); assert.ok(Math.abs(b.operating.P * 1e6 - 452.38) < 0.01); assert.ok(b.optimalLoad.RL > 1000);
    [s, b] = await j('simulate', { method: 'POST', body: JSON.stringify({ params: { L: 5 } }) }); assert.equal(s, 422); assert.ok(b.details.length);
    [s, b] = await j('designs', { method: 'POST', body: JSON.stringify({ name: 'Test', params: { ts: 0.8e-3, piezo: 'PZT-5H' } }) }); assert.equal(s, 201);
    const did = b.design.id;
    [s, b] = await j('designs'); assert.equal(b.designs.length, 1); assert.equal(b.designs[0].params.ts, 0.8e-3);
    [s] = await j('designs/' + did, { method: 'DELETE' }); assert.equal(s, 200);
    [s, b] = await j('submissions', { method: 'POST', body: JSON.stringify({ title: 'x', authors: '', year: 3000, url: 'javascript:alert(1)' }) }); assert.equal(s, 422); assert.equal(b.details.length, 4);
    [s, b] = await j('submissions', { method: 'POST', body: JSON.stringify({ title: 'A bimorph study', authors: 'Doe, J.', year: 2024, type: 'paper', url: 'https://example.org/p' }) }); assert.equal(s, 201);
    [s] = await j('admin/submissions'); assert.equal(s, 401);
    const AH = Object.assign({}, H, { Authorization: 'Bearer secret-token-123' });
    [s, b] = await j('admin/submissions', { headers: AH }); assert.equal(b.submissions.length, 1);
    [s] = await j('admin/submissions/' + b.submissions[0].id, { method: 'PATCH', headers: AH, body: JSON.stringify({ status: 'approved' }) }); assert.equal(s, 200);
    [s, b] = await j('resources'); assert.equal(b.resources.length, 1); assert.equal(b.resources[0].title, 'A bimorph study');
    const r = await fetch(base.replace('/api/', '/')); assert.equal(r.status, 200); assert.match(await r.text(), /PiezoLab/);
  } finally { srv.close(); }
});
