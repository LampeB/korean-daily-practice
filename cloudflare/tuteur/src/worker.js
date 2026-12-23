import Anthropic from '@anthropic-ai/sdk';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import page from './page.html';
import shim from './shim.js.txt';

const MAX_BODY = 400_000;
const EFFORT = { chat: 'low', correct: 'low', exercises: 'medium' };

const html = page.replace('<script>', () => `<script>${shim}</script>\n<script>`);

const HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex',
  'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data: 'self'; connect-src 'self'; media-src 'self' data: blob:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};
const json = (body, status = 200) => Response.json(body, { status, headers: HEADERS });

// Cloudflare Access filtre déjà l'adresse ; on revérifie ici pour que le Worker reste fermé si Access est mal réglé.
let jwks;
async function allowed(request, env) {
  if (!env.ACCESS_AUD || !env.ACCESS_TEAM || !env.ALLOWED_EMAILS) return false;
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) return false;
  const issuer = `https://${env.ACCESS_TEAM}.cloudflareaccess.com`;
  jwks ??= createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
  try {
    const { payload } = await jwtVerify(token, jwks, { issuer, audience: env.ACCESS_AUD, algorithms: ['RS256'] });
    return env.ALLOWED_EMAILS.toLowerCase().split(',').map(e => e.trim()).includes(String(payload.email).toLowerCase());
  } catch { return false; }
}

async function sql(body, env) {
  if (typeof body?.query !== 'string') return json({ error: 'Requête vide.' }, 400);
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/korean_tutor_sql`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_secret: env.TUTOR_DB_SECRET, p_query: body.query }),
  });
  if (!r.ok) {
    console.error('Supabase', r.status, (await r.text()).slice(0, 500));
    return json({ error: 'Supabase a refusé la requête.' }, 502);
  }
  return new Response(r.body, { headers: { ...HEADERS, 'Content-Type': 'application/json' } });
}

function claudeError(e) {
  if (e instanceof Anthropic.AuthenticationError) return 'La clé API Claude est invalide.';
  if (e instanceof Anthropic.RateLimitError) return 'Trop de demandes à la fois. Attends un instant et réessaie.';
  if (e instanceof Anthropic.BadRequestError && /credit balance/i.test(e.message)) return "Il n'y a plus de crédit sur ton compte API Claude.";
  return "Claude n'a pas pu répondre. Réessaie.";
}

function claude(body, env, ctx) {
  const messages = body?.messages;
  const valid = Array.isArray(messages) && messages.length && Object.hasOwn(EFFORT, body.task)
    && messages.every(m => ['user', 'assistant'].includes(m?.role) && typeof m.content === 'string' && m.content);
  if (!valid) return json({ error: 'Message vide.' }, 400);

  const { readable, writable } = new TransformStream();
  const writer = writable.getWriter(), encoder = new TextEncoder();
  const send = event => writer.write(encoder.encode(JSON.stringify(event) + '\n'));
  ctx.waitUntil((async () => {
    try {
      const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
      const stream = client.messages.stream({
        model: env.TUTOR_MODEL,
        max_tokens: 32000,
        thinking: { type: 'adaptive' },
        output_config: { effort: EFFORT[body.task] },
        messages: messages.map(({ role, content }) => ({ role, content })),
      });
      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') await send({ t: event.delta.text });
      }
      const { stop_reason: stop } = await stream.finalMessage();
      await send(stop === 'end_turn' ? { done: true }
        : { error: stop === 'refusal' ? "Claude n'a pas pu répondre à cette demande. Reformule-la." : 'La réponse de Claude a été coupée. Réessaie.' });
    } catch (e) {
      console.error('Claude', e?.status, e?.message);
      await send({ error: claudeError(e) }).catch(() => {});
    } finally { await writer.close().catch(() => {}); }
  })());
  return new Response(readable, { headers: { ...HEADERS, 'Content-Type': 'application/x-ndjson' } });
}

export default {
  async fetch(request, env, ctx) {
    if (!(await allowed(request, env))) return json({ error: 'Accès réservé.' }, 401);
    const url = new URL(request.url);
    if (request.method === 'GET') {
      if (url.pathname === '/') return new Response(html, { headers: { ...HEADERS, 'Content-Type': 'text/html; charset=utf-8' } });
      if (url.pathname === '/api/config') return json({ claude: !!env.ANTHROPIC_API_KEY });
      return json({ error: 'Page introuvable.' }, 404);
    }
    if (request.method !== 'POST') return json({ error: 'Méthode refusée.' }, 405);
    // Seule la page elle-même peut appeler l'API : un autre site ne peut pas profiter de la session ouverte.
    if (request.headers.get('Origin') !== url.origin) return json({ error: 'Origine refusée.' }, 403);
    const text = await request.text();
    if (text.length > MAX_BODY) return json({ error: 'Demande trop longue.' }, 413);
    let body;
    try { body = JSON.parse(text); } catch { return json({ error: 'Demande illisible.' }, 400); }
    if (url.pathname === '/api/sql') return sql(body, env);
    if (url.pathname === '/api/claude') return env.ANTHROPIC_API_KEY ? claude(body, env, ctx) : json({ error: "Claude n'est pas branché sur cette version." }, 503);
    return json({ error: 'Page introuvable.' }, 404);
  },
};
