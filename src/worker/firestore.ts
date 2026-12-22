// Minimal Firestore REST client for the cron, signed in as a service account
// (which bypasses the security rules).

export interface ServiceAccount {
	project_id: string;
	client_email: string;
	private_key: string;
}

type Value =
	| { nullValue: null }
	| { booleanValue: boolean }
	| { integerValue: string }
	| { doubleValue: number }
	| { stringValue: string }
	| { timestampValue: string }
	| { mapValue: { fields?: Record<string, Value> } }
	| { arrayValue: { values?: Value[] } };

export interface Doc {
	name: string;
	fields?: Record<string, Value>;
}

/** Firestore value → plain JS. Timestamps become epoch milliseconds. */
export function decode(v: Value): unknown {
	if ('nullValue' in v) return null;
	if ('booleanValue' in v) return v.booleanValue;
	if ('integerValue' in v) return Number(v.integerValue);
	if ('doubleValue' in v) return v.doubleValue;
	if ('stringValue' in v) return v.stringValue;
	if ('timestampValue' in v) return Date.parse(v.timestampValue);
	if ('mapValue' in v) return decodeFields(v.mapValue.fields);
	return (v.arrayValue.values ?? []).map(decode);
}

export function decodeFields(fields: Record<string, Value> = {}): Record<string, unknown> {
	return Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, decode(v)]));
}

/** Plain JS → Firestore value (numbers: integers only). */
export function encode(v: unknown): Value {
	if (v === null || v === undefined) return { nullValue: null };
	if (typeof v === 'boolean') return { booleanValue: v };
	if (typeof v === 'number')
		return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
	if (typeof v === 'string') return { stringValue: v };
	if (Array.isArray(v)) return { arrayValue: { values: v.map(encode) } };
	return {
		mapValue: {
			fields: Object.fromEntries(Object.entries(v as object).map(([k, x]) => [k, encode(x)]))
		}
	};
}

const b64url = (s: string | ArrayBuffer) =>
	btoa(typeof s === 'string' ? s : String.fromCharCode(...new Uint8Array(s)))
		.replaceAll('+', '-')
		.replaceAll('/', '_')
		.replace(/=+$/, '');

// An isolate often lives for several cron runs; reuse the token while it's valid.
let cached: { token: string; until: number } | null = null;

async function accessToken(sa: ServiceAccount): Promise<string> {
	if (cached && cached.until > Date.now()) return cached.token;
	const now = Math.floor(Date.now() / 1000);
	const unsigned = `${b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64url(
		JSON.stringify({
			iss: sa.client_email,
			scope: 'https://www.googleapis.com/auth/datastore',
			aud: 'https://oauth2.googleapis.com/token',
			iat: now,
			exp: now + 3600
		})
	)}`;
	const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g, '')), (c) =>
		c.charCodeAt(0)
	);
	const key = await crypto.subtle.importKey(
		'pkcs8',
		der,
		{ name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
		false,
		['sign']
	);
	const sig = await crypto.subtle.sign(
		'RSASSA-PKCS1-v1_5',
		key,
		new TextEncoder().encode(unsigned)
	);
	const res = await fetch('https://oauth2.googleapis.com/token', {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams({
			grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
			assertion: `${unsigned}.${b64url(sig)}`
		})
	});
	if (!res.ok) throw new Error(`token: ${res.status} ${await res.text()}`);
	const { access_token, expires_in } = (await res.json()) as {
		access_token: string;
		expires_in: number;
	};
	cached = { token: access_token, until: Date.now() + (expires_in - 300) * 1000 };
	return access_token;
}

/**
 * `emulator`: the Firestore emulator's host and port, for running the cron on
 * this computer. It takes "owner" for a token and skips the rules, as a
 * service account does on the real service.
 */
export function firestore(sa: ServiceAccount, emulator?: string) {
	const origin = emulator ? `http://${emulator}/v1` : 'https://firestore.googleapis.com/v1';
	const base = `${origin}/projects/${sa.project_id}/databases/(default)/documents`;
	const call = async (url: string, init: RequestInit = {}) => {
		const token = emulator ? 'owner' : await accessToken(sa);
		const res = await fetch(url, {
			...init,
			headers: { Authorization: `Bearer ${token}`, ...init.headers }
		});
		if (!res.ok) throw new Error(`firestore: ${res.status} ${await res.text()}`);
		return res.json();
	};
	return {
		/** All documents of a top-level collection (a handful here). */
		async list(collection: string): Promise<Doc[]> {
			const out = (await call(`${base}/${collection}?pageSize=300`)) as { documents?: Doc[] };
			return out.documents ?? [];
		},
		/** Set only the given top-level or dotted fields; a path missing from `fields` is deleted. */
		async patch(name: string, paths: string[], fields: Record<string, unknown>) {
			const mask = paths.map((p) => `updateMask.fieldPaths=${encodeURIComponent(p)}`).join('&');
			await call(`${origin}/${name}?${mask}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					fields: (encode(fields) as { mapValue: { fields: object } }).mapValue.fields
				})
			});
		}
	};
}
