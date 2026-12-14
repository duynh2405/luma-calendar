import { describe, expect, it } from 'vitest';

import { encryptPayload, fromB64url, generateVapidKeys, toB64url, vapidHeader } from '../../supabase/functions/push/webpush';

// RFC 8291, appendix A.
const AS_PUBLIC = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8';
const AS_PRIVATE = 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw';
const sub = {
  endpoint: 'https://push.example.net/push/abc',
  p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
  auth: 'BTBZMqHH6r4Tts7J_aSIgg',
};

describe('web push', () => {
  it('matches the RFC 8291 example', async () => {
    const raw = fromB64url(AS_PUBLIC);
    const jwk = { kty: 'EC', crv: 'P-256', x: toB64url(raw.slice(1, 33)), y: toB64url(raw.slice(33)), ext: true };
    const ec = { name: 'ECDH', namedCurve: 'P-256' };
    const pair = {
      publicKey: await crypto.subtle.importKey('jwk', jwk, ec, true, []),
      privateKey: await crypto.subtle.importKey('jwk', { ...jwk, d: AS_PRIVATE }, ec, true, ['deriveBits']),
    };
    const out = await encryptPayload('When I grow up, I want to be a watermelon', sub, { pair, salt: fromB64url('DGv6ra1nlYgDCS1FRnbzlw') });
    expect(toB64url(out)).toBe(
      'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',
    );
  });

  it('signs a VAPID token the push service can verify', async () => {
    const keys = await generateVapidKeys();
    const header = await vapidHeader('https://web.push.apple.com/abc', keys, 'https://example.com', 1_800_000_000_000);
    const [, t, k] = /^vapid t=(.+), k=(.+)$/.exec(header)!;
    const [h, p, s] = t.split('.');
    const pub = await crypto.subtle.importKey('raw', fromB64url(k), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, fromB64url(s), new TextEncoder().encode(`${h}.${p}`))).toBe(true);
    expect(JSON.parse(atob(p))).toEqual({ aud: 'https://web.push.apple.com', exp: 1_800_043_200, sub: 'https://example.com' });
  });
});
