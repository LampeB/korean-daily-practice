import test from 'node:test';
import assert from 'node:assert/strict';
import { call, calls, token, upstream } from './helpers.mjs';

const jwt = await token();
const KEY = { ANTHROPIC_API_KEY: 'k' };

test('tout est fermé sans connexion Access valide', async () => {
  for (const path of ['/', '/api/config']) assert.equal((await call(path)).status, 401);
  assert.equal((await call('/', { jwt: await token('autre@example.com') })).status, 401);
  assert.equal((await call('/', { jwt: await token(undefined, 'autre-app') })).status, 401);
  assert.equal((await call('/', { jwt, extra: { ACCESS_AUD: undefined } })).status, 401);
  assert.equal((await call('/api/sql', { method: 'POST', body: { query: 'select 1' } })).status, 401);
});

test('la page est servie avec son adaptateur', async () => {
  const r = await call('/', { jwt });
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.ok(html.indexOf('self.claude = {') > 0 && html.indexOf('self.claude = {') < html.indexOf('const PROJECT='));
});

test('une autre origine ne peut pas appeler la base', async () => {
  const before = calls.length;
  for (const origin of ['https://ailleurs.test', null])
    assert.equal((await call('/api/sql', { method: 'POST', jwt, origin, body: { query: 'select 1' } })).status, 403);
  assert.equal(calls.length, before);
});

test('les requêtes partent vers Supabase avec le secret du serveur', async () => {
  upstream.sql = () => [{ c: 'x' }];
  const r = await call('/api/sql', { method: 'POST', jwt, body: { query: 'select 1' } });
  assert.deepEqual(await r.json(), [{ c: 'x' }]);
  assert.deepEqual(calls.at(-1).body, { p_secret: 'secret', p_query: 'select 1' });
});

test('Claude : désactivé sans clé, réponse en continu avec clé', async () => {
  const body = { task: 'chat', messages: [{ role: 'user', content: 'salut' }] };
  assert.equal((await call('/api/claude', { method: 'POST', jwt, body })).status, 503);
  upstream.claude = () => '안녕하세요 '.repeat(20);
  const r = await call('/api/claude', { method: 'POST', jwt, body, extra: KEY });
  const events = (await r.text()).trim().split('\n').map(l => JSON.parse(l));
  assert.equal(events.filter(e => e.t).map(e => e.t).join(''), '안녕하세요 '.repeat(20));
  assert.deepEqual(events.at(-1), { done: true });
  assert.equal(calls.at(-1).body.model, 'claude-haiku-5-5');
});

test('Claude : une réponse coupée est signalée, une tâche inconnue refusée', async () => {
  upstream.stop = 'max_tokens';
  const body = { task: 'chat', messages: [{ role: 'user', content: 'salut' }] };
  const r = await call('/api/claude', { method: 'POST', jwt, body, extra: KEY });
  assert.match((await r.text()).trim().split('\n').at(-1), /coupée/);
  upstream.stop = 'end_turn';
  assert.equal((await call('/api/claude', { method: 'POST', jwt, body: { ...body, task: 'x' }, extra: KEY })).status, 400);
});
