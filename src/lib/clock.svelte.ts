import { createSubscriber } from 'svelte/reactivity';

/** Reactive `Date.now()` that ticks only while something reads it. */
class Clock {
	#subscribe = createSubscriber((update) => {
		const id = setInterval(update, 1000);
		return () => clearInterval(id);
	});

	get now(): number {
		this.#subscribe();
		return Date.now();
	}
}

export const clock = new Clock();
