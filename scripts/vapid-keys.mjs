// Makes a VAPID key pair for push reminders. Run it once: `pnpm vapid`.
// The public half goes into .env, the private half into a Cloudflare secret.
// Nothing is written to disk; copy both from the terminal.
const { publicKey, privateKey } = await crypto.subtle.generateKey(
	{ name: 'ECDSA', namedCurve: 'P-256' },
	true,
	['sign', 'verify']
);
const raw = Buffer.from(await crypto.subtle.exportKey('raw', publicKey));
const jwk = await crypto.subtle.exportKey('jwk', privateKey);

console.log('Public key, for .env:\n');
console.log(`VITE_VAPID_PUBLIC_KEY=${raw.toString('base64url')}\n`);
console.log('Private key, for the Cloudflare secret VAPID_PRIVATE_KEY (keep it out of git):\n');
console.log(JSON.stringify(jwk));
