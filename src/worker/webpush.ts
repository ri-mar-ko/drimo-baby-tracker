// Web Push with WebCrypto only: VAPID (RFC 8292) and aes128gcm payload
// encryption (RFC 8291 / RFC 8188).

export interface Subscription {
	endpoint: string;
	/** Browser's P-256 public key, base64url (uncompressed point). */
	p256dh: string;
	/** Browser's auth secret, base64url. */
	auth: string;
}

export interface Vapid {
	/** P-256 private key as a JWK (with x, y, d). */
	jwk: JsonWebKey;
	/** Contact for the push service, e.g. the app URL. */
	subject: string;
}

const enc = new TextEncoder();

export const b64url = {
	encode(bytes: Uint8Array): string {
		let s = '';
		for (const b of bytes) s += String.fromCharCode(b);
		return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
	},
	decode(s: string): Uint8Array<ArrayBuffer> {
		const bin = atob(s.replaceAll('-', '+').replaceAll('_', '/'));
		return Uint8Array.from(bin, (c) => c.charCodeAt(0));
	}
};

function concat(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
	const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
	let i = 0;
	for (const p of parts) {
		out.set(p, i);
		i += p.length;
	}
	return out;
}

async function hkdf(
	salt: Uint8Array<ArrayBuffer>,
	ikm: Uint8Array<ArrayBuffer>,
	info: Uint8Array<ArrayBuffer>,
	length: number
) {
	const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
	const bits = await crypto.subtle.deriveBits(
		{ name: 'HKDF', hash: 'SHA-256', salt, info },
		key,
		length * 8
	);
	return new Uint8Array(bits);
}

/**
 * Encrypt `payload` for one subscription. `local` and `salt` are only passed
 * by tests; normally both are fresh for every message.
 */
export async function encrypt(
	sub: Pick<Subscription, 'p256dh' | 'auth'>,
	payload: Uint8Array<ArrayBuffer>,
	local?: CryptoKeyPair,
	salt: Uint8Array<ArrayBuffer> = crypto.getRandomValues(new Uint8Array(16))
): Promise<Uint8Array<ArrayBuffer>> {
	const uaPublic = b64url.decode(sub.p256dh);
	const authSecret = b64url.decode(sub.auth);
	const pair =
		local ??
		((await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
			'deriveBits'
		])) as CryptoKeyPair);
	const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
	const uaKey = await crypto.subtle.importKey(
		'raw',
		uaPublic,
		{ name: 'ECDH', namedCurve: 'P-256' },
		false,
		[]
	);
	const ecdh = new Uint8Array(
		await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, pair.privateKey, 256)
	);

	const ikm = await hkdf(
		authSecret,
		ecdh,
		concat(enc.encode('WebPush: info\0'), uaPublic, asPublic),
		32
	);
	const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
	const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);

	const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
	// One record: the payload, then the 0x02 "last record" delimiter.
	const cipher = new Uint8Array(
		await crypto.subtle.encrypt(
			{ name: 'AES-GCM', iv: nonce },
			key,
			concat(payload, new Uint8Array([2]))
		)
	);

	const header = new Uint8Array(21);
	header.set(salt);
	new DataView(header.buffer).setUint32(16, 4096);
	header[20] = asPublic.length;
	return concat(header, asPublic, cipher);
}

export async function vapidAuth(endpoint: string, vapid: Vapid): Promise<string> {
	const head = b64url.encode(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
	const claims = b64url.encode(
		enc.encode(
			JSON.stringify({
				aud: new URL(endpoint).origin,
				exp: Math.floor(Date.now() / 1000) + 12 * 3600,
				sub: vapid.subject
			})
		)
	);
	const key = await crypto.subtle.importKey(
		'jwk',
		vapid.jwk,
		{ name: 'ECDSA', namedCurve: 'P-256' },
		false,
		['sign']
	);
	const sig = await crypto.subtle.sign(
		{ name: 'ECDSA', hash: 'SHA-256' },
		key,
		enc.encode(`${head}.${claims}`)
	);
	const k = concat(new Uint8Array([4]), b64url.decode(vapid.jwk.x!), b64url.decode(vapid.jwk.y!));
	return `vapid t=${head}.${claims}.${b64url.encode(new Uint8Array(sig))}, k=${b64url.encode(k)}`;
}

/**
 * A push service is reached over https. The address comes from a phone, through
 * a document every member of the family can write, so anything else is refused.
 */
export function isPushEndpoint(endpoint: unknown): boolean {
	if (typeof endpoint !== 'string') return false;
	try {
		return new URL(endpoint).protocol === 'https:';
	} catch {
		return false;
	}
}

/** Send one message. 404/410 mean the subscription is gone for good. */
export async function sendPush(
	sub: Subscription,
	message: unknown,
	vapid: Vapid
): Promise<Response> {
	const body = await encrypt(sub, enc.encode(JSON.stringify(message)));
	return fetch(sub.endpoint, {
		method: 'POST',
		headers: {
			Authorization: await vapidAuth(sub.endpoint, vapid),
			'Content-Encoding': 'aes128gcm',
			'Content-Type': 'application/octet-stream',
			// A reminder that arrives much later is no use.
			TTL: '900',
			Urgency: 'high'
		},
		body,
		// A push service answers at once; one that doesn't must not hold up the rest.
		signal: AbortSignal.timeout(10_000)
	});
}
