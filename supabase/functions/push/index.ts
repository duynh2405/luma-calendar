// Web Push sender. Deploy without JWT verification (see supabase/config.toml):
//  - {"action":"key"}  from the app: returns the public key browsers subscribe with; creates the keys on the first call.
//  - {"action":"send"} from pg_cron: sends the due reminders. Needs the secret that only the database knows.
import { generateVapidKeys, sendPush, type Subscription } from './webpush.ts';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
};
const SUBJECT = 'https://luma-calendar.expo.app';
const URL_BASE = Deno.env.get('SUPABASE_URL')!;

function serviceKey(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacy) return legacy;
  const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>;
  const key = keys.default ?? Object.values(keys)[0];
  if (!key) throw new Error('no service key');
  return key;
}

async function rpc<T>(name: string, args: unknown = {}): Promise<T> {
  const key = serviceKey();
  const headers: Record<string, string> = { apikey: key, 'content-type': 'application/json' };
  if (!key.startsWith('sb_')) headers.authorization = `Bearer ${key}`;
  const res = await fetch(`${URL_BASE}/rest/v1/rpc/${name}`, { method: 'POST', headers, body: JSON.stringify(args) });
  const text = await res.text();
  if (!res.ok) throw new Error(`${name} ${res.status} ${text.slice(0, 200)}`);
  return (text ? JSON.parse(text) : null) as T;
}

interface Claimed {
  public_key: string;
  private_jwk: JsonWebKey;
  items: { user_id: string; id: string; title: string; body: string; subs: Subscription[] }[];
}

async function send(secret: string) {
  const job = await rpc<Claimed>('claim_due_pushes', { p_secret: secret });
  const keys = { publicKey: job.public_key, privateJwk: job.private_jwk };
  const gone = new Set<string>();
  const done: { user_id: string; id: string }[] = [];
  await Promise.all(
    job.items.map(async (it) => {
      const results = await Promise.all(
        it.subs.map(async (sub) => {
          const r = await sendPush(sub, { title: it.title, body: it.body, tag: it.id }, keys, SUBJECT);
          if (r === 'gone') gone.add(sub.endpoint);
          return r;
        }),
      );
      // Finished when one browser got it or none is left to try; otherwise the database hands it out again.
      if (results.includes('ok') || !results.includes('retry')) done.push({ user_id: it.user_id, id: it.id });
    }),
  );
  if (job.items.length) await rpc('finish_pushes', { done, gone: [...gone] });
  return { claimed: job.items.length, done: done.length, gone: gone.size };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });
  try {
    const { action } = await req.json();
    if (action === 'key') {
      let key = await rpc<string | null>('push_public_key');
      if (!key) {
        const k = await generateVapidKeys();
        key = await rpc<string>('push_config_init', { p_url: `${URL_BASE}/functions/v1/push`, p_public: k.publicKey, p_private: k.privateJwk });
      }
      return json({ key });
    }
    if (action === 'send') {
      const secret = req.headers.get('x-cron-secret');
      if (!secret) return json({ error: 'forbidden' }, 403);
      return json(await send(secret));
    }
    return json({ error: 'unknown action' }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: 'failed' }, 500); // details stay in the function log
  }
});
