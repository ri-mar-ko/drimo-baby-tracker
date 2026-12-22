import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// Static SPA: all data lives client-side and in Firebase, so no SSR is needed.
			// index.html as the SPA entry: Cloudflare serves it for unknown paths.
			adapter: adapter({ fallback: 'index.html' }),
			// Absolute asset URLs, so the fallback page works on nested paths
			// like /overview/sleep (relative ./_app would resolve under /overview/).
			// BASE_PATH: for a copy served from a folder, e.g. /drimo on GitHub Pages.
			paths: { relative: false, base: (process.env.BASE_PATH ?? '') as '' | `/${string}` }
		})
	],
	test: {
		include: ['src/**/*.test.ts'],
		// The suite reads Slovak text; English tests switch with setLang('en', 'en-US').
		setupFiles: ['src/test-setup.ts'],
		// Slovak time, so the clock-change days (23 h / 25 h) are exercised.
		env: { TZ: 'Europe/Bratislava' }
	}
});
