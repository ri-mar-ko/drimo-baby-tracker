// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		interface PageState {
			/** A bottom sheet is open; the system back button closes it. */
			sheet?: boolean;
		}
		// interface Platform {}
	}
}

export {};
