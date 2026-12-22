// The Firestore rules tests. They need the emulator, so they are not part of
// `pnpm test`: run them with `pnpm test:rules` (needs Java 25 or newer).
import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		include: ['tests/rules/**/*.test.ts'],
		// One emulator, one project: the files must not clear each other's data.
		fileParallelism: false,
		testTimeout: 20_000,
		hookTimeout: 30_000
	}
});
