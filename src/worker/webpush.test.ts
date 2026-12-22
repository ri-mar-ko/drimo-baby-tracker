import { createECDH, randomBytes } from 'node:crypto';
import ece from 'http_ece';
import { describe, expect, it } from 'vitest';
import { b64url, encrypt, isPushEndpoint, vapidAuth } from './webpush';

describe('encrypt', () => {
	it('produces aes128gcm that the reference implementation decrypts', async () => {
		// The browser's side of a subscription.
		const ua = createECDH('prime256v1');
		ua.generateKeys();
		const auth = randomBytes(16);
		const sub = {
			p256dh: b64url.encode(ua.getPublicKey()),
			auth: b64url.encode(auth)
		};
		const message = JSON.stringify({ title: 'Čoskoro budiť', body: 'okolo 14:05' });

		const body = await encrypt(sub, new TextEncoder().encode(message));
		const plain = ece.decrypt(Buffer.from(body), {
			version: 'aes128gcm',
			privateKey: ua,
			authSecret: b64url.encode(auth)
		});
		expect(plain.toString('utf8')).toBe(message);
	});
});

describe('vapidAuth', () => {
	it('signs a JWT for the push service that its public key verifies', async () => {
		const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
			'sign',
			'verify'
		])) as CryptoKeyPair;
		const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
		const header = await vapidAuth('https://fcm.googleapis.com/fcm/send/abc', {
			jwk,
			subject: 'https://example.app'
		});

		const [, jwt, k] = /^vapid t=([^,]+), k=(.+)$/.exec(header)!;
		const [head, claims, sig] = jwt.split('.');
		expect(JSON.parse(new TextDecoder().decode(b64url.decode(claims)))).toMatchObject({
			aud: 'https://fcm.googleapis.com',
			sub: 'https://example.app'
		});
		const pub = await crypto.subtle.importKey(
			'raw',
			b64url.decode(k),
			{ name: 'ECDSA', namedCurve: 'P-256' },
			false,
			['verify']
		);
		const ok = await crypto.subtle.verify(
			{ name: 'ECDSA', hash: 'SHA-256' },
			pub,
			b64url.decode(sig),
			new TextEncoder().encode(`${head}.${claims}`)
		);
		expect(ok).toBe(true);
	});
});

describe('isPushEndpoint', () => {
	it('takes only an https address', () => {
		expect(isPushEndpoint('https://fcm.googleapis.com/fcm/send/abc')).toBe(true);
		expect(isPushEndpoint('http://example.com/hook')).toBe(false);
		expect(isPushEndpoint('ftp://example.com/x')).toBe(false);
		expect(isPushEndpoint('not an address')).toBe(false);
		expect(isPushEndpoint(undefined)).toBe(false);
		expect(isPushEndpoint({ href: 'https://example.com' })).toBe(false);
	});
});
