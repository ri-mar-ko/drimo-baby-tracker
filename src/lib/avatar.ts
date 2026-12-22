// The baby's photo for the bubble: a centred square, 256 px, JPEG. It lives in
// the workspace doc (Firestore caps a doc at 1 MiB) and syncs to the partner,
// so it is kept around 25 kB.

export const AVATAR_PX = 256;
export const AVATAR_MAX_BYTES = 25_000;
export const EMOJI_PREFIX = 'emoji:';

/** Emoji avatars offered next to a photo. */
export const avatarEmojis = ['🐣', '🐻', '🐰', '🦊', '🐼', '🐨', '🦁', '🐸', '🌼', '⭐'] as const;

export const avatarEmoji = (avatar?: string | null) =>
	avatar?.startsWith(EMOJI_PREFIX) ? avatar.slice(EMOJI_PREFIX.length) : null;

/** The largest centred square of a w × h image. */
export function squareCrop(w: number, h: number) {
	const size = Math.min(w, h);
	return { sx: (w - size) / 2, sy: (h - size) / 2, size };
}

/** Decoded size of a base64 data URL, in bytes. */
export function dataUrlBytes(url: string): number {
	const b64 = url.slice(url.indexOf(',') + 1);
	const pad = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
	return Math.floor((b64.length * 3) / 4) - pad;
}

/** Crop, scale and compress a chosen photo; lower quality, then size, until it fits. */
export async function avatarFromFile(file: Blob): Promise<string> {
	const url = URL.createObjectURL(file);
	try {
		// An <img> applies the EXIF rotation of phone photos.
		const img = new Image();
		img.src = url;
		await img.decode();
		const { sx, sy, size } = squareCrop(img.naturalWidth, img.naturalHeight);
		let out = '';
		for (const px of [AVATAR_PX, 192]) {
			const canvas = document.createElement('canvas');
			canvas.width = canvas.height = px;
			const ctx = canvas.getContext('2d')!;
			// JPEG has no transparency: a PNG's clear parts would turn black.
			ctx.fillStyle = '#fff';
			ctx.fillRect(0, 0, px, px);
			ctx.imageSmoothingQuality = 'high';
			ctx.drawImage(img, sx, sy, size, size, 0, 0, px, px);
			for (const q of [0.8, 0.7, 0.6, 0.5]) {
				out = canvas.toDataURL('image/jpeg', q);
				if (dataUrlBytes(out) <= AVATAR_MAX_BYTES) return out;
			}
		}
		return out;
	} finally {
		URL.revokeObjectURL(url);
	}
}
