/**
 * Web Push with WebCrypto only (runs in Deno and Node): message encryption (RFC 8291, aes128gcm)
 * and the VAPID signature (RFC 8292). Tested in src/notifications/webpush.test.ts with the RFC's own example.
 */
type Bytes = Uint8Array<ArrayBuffer>;

export interface Subscription {
  endpoint: string;
  p256dh: string;
  auth: string;
}
export interface VapidKeys {
  publicKey: string;
  privateJwk: JsonWebKey;
}

const EC = { name: 'ECDH', namedCurve: 'P-256' };
const enc = new TextEncoder();

export function toB64url(bytes: ArrayBuffer | Bytes): string {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function fromB64url(s: string): Bytes {
  return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
}
function concat(...parts: Bytes[]): Bytes {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

async function hkdf(salt: Bytes, secret: Bytes, info: Bytes, length: number): Promise<Bytes> {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

export async function generateVapidKeys(): Promise<VapidKeys> {
  const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  return {
    publicKey: toB64url(await crypto.subtle.exportKey('raw', pair.publicKey)),
    privateJwk: await crypto.subtle.exportKey('jwk', pair.privateKey),
  };
}

/** `fixed` is for the RFC test only; normally the sender key and salt are fresh for each message. */
export async function encryptPayload(text: string, sub: Subscription, fixed?: { pair: CryptoKeyPair; salt: Bytes }): Promise<Bytes> {
  const pair = fixed?.pair ?? ((await crypto.subtle.generateKey(EC, true, ['deriveBits'])) as CryptoKeyPair);
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const theirs = fromB64url(sub.p256dh);
  const ours = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const theirKey = await crypto.subtle.importKey('raw', theirs, EC, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: theirKey }, pair.privateKey, 256));
  const ikm = await hkdf(fromB64url(sub.auth), shared, concat(enc.encode('WebPush: info\0'), theirs, ours), 32);
  const key = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']);
  const body = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, concat(enc.encode(text), new Uint8Array([2]))),
  );
  // Header: salt, record size 4096, sender key length, sender key.
  return concat(salt, new Uint8Array([0, 0, 16, 0, ours.length]), ours, body);
}

export async function vapidHeader(endpoint: string, keys: VapidKeys, subject: string, nowMs: number): Promise<string> {
  const part = (o: unknown) => toB64url(enc.encode(JSON.stringify(o)));
  const unsigned = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({
    aud: new URL(endpoint).origin,
    exp: Math.floor(nowMs / 1000) + 12 * 3600,
    sub: subject,
  })}`;
  const key = await crypto.subtle.importKey('jwk', keys.privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(unsigned));
  return `vapid t=${unsigned}.${toB64url(sig)}, k=${keys.publicKey}`;
}

/** 'gone' = the browser removed this subscription; 'retry' = the push service had a temporary problem. */
export async function sendPush(sub: Subscription, payload: unknown, keys: VapidKeys, subject: string): Promise<'ok' | 'gone' | 'retry'> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10_000);
  try {
    const res = await fetch(sub.endpoint, {
      method: 'POST',
      redirect: 'manual',
      signal: ctrl.signal,
      headers: {
        authorization: await vapidHeader(sub.endpoint, keys, subject, Date.now()),
        'content-encoding': 'aes128gcm',
        'content-type': 'application/octet-stream',
        ttl: '3600',
        urgency: 'high',
      },
      body: await encryptPayload(JSON.stringify(payload), sub),
    });
    if (res.ok) return 'ok';
    console.error('push', new URL(sub.endpoint).host, res.status, (await res.text()).slice(0, 200));
    return res.status === 404 || res.status === 410 ? 'gone' : 'retry';
  } catch (e) {
    console.error('push', new URL(sub.endpoint).host, String(e));
    return 'retry';
  } finally {
    clearTimeout(timer);
  }
}
