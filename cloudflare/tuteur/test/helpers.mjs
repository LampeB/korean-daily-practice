// Faux Cloudflare Access, Supabase et API Claude autour du Worker compilé.
import { SignJWT, exportJWK, generateKeyPair } from 'jose';
import worker from '../dist/worker.js';

const ORIGIN = 'https://tuteur.test';
export const env = {
  ACCESS_AUD: 'aud', ACCESS_TEAM: 'equipe', ALLOWED_EMAILS: 'eleve@example.com',
  SUPABASE_URL: 'https://db.test', SUPABASE_KEY: 'pk', TUTOR_DB_SECRET: 'secret', TUTOR_MODEL: 'claude-haiku-5-5',
};
const { publicKey, privateKey } = await generateKeyPair('RS256');
const jwk = { ...(await exportJWK(publicKey)), kid: 'k', alg: 'RS256' };
export const token = (email = 'eleve@example.com', aud = 'aud') => new SignJWT({ email })
  .setProtectedHeader({ alg: 'RS256', kid: 'k' }).setIssuer('https://equipe.cloudflareaccess.com')
  .setAudience(aud).setIssuedAt().setExpirationTime('5m').sign(privateKey);

export const calls = [];
export const upstream = { sql: () => [], claude: () => 'ok', stop: 'end_turn' };
const sse = events => events.map(e => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join('');
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = String(input?.url ?? input);
  if (url.includes('/cdn-cgi/access/certs')) return Response.json({ keys: [jwk] });
  if (url.startsWith('https://db.test/')) {
    const body = JSON.parse(init.body); calls.push({ url, body });
    return Response.json(upstream.sql(body.p_query));
  }
  if (url.startsWith('https://api.anthropic.com/')) {
    const body = JSON.parse(init.body); calls.push({ url, body });
    const usage = { input_tokens: 1, output_tokens: 1 };
    const parts = upstream.claude(body).match(/[\s\S]{1,40}/g);
    return new Response(sse([
      { type: 'message_start', message: { id: 'm', type: 'message', role: 'assistant', model: body.model, content: [], stop_reason: null, stop_sequence: null, usage } },
      { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
      ...parts.map(text => ({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } })),
      { type: 'content_block_stop', index: 0 },
      { type: 'message_delta', delta: { stop_reason: upstream.stop, stop_sequence: null }, usage },
      { type: 'message_stop' },
    ]), { headers: { 'Content-Type': 'text/event-stream' } });
  }
  return realFetch(input, init);
};

export async function call(path, { method = 'GET', body, jwt, origin = ORIGIN, extra = {}, base = ORIGIN } = {}) {
  const headers = { 'Content-Type': 'application/json', ...(origin ? { Origin: origin } : {}) };
  if (jwt) headers['Cf-Access-Jwt-Assertion'] = jwt;
  return worker.fetch(new Request(base + path, { method, headers, body: body && JSON.stringify(body) }),
    { ...env, ...extra }, { waitUntil() {} });
}
