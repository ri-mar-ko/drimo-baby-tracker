<script lang="ts" module>
	export type IconName = 'wet' | 'dirty' | 'both' | 'sun' | 'moon' | 'star' | 'clock' | 'baby';
</script>

<script lang="ts">
	// Small icons in the Doodle style, used where the app once had emoji (drop,
	// poo, sun, moon, star). 64 grid, round caps, ink strokes, fills only
	// paper-white and the yellow accent. The stroke thickens as the icon shrinks
	// so a 20 px icon reads like a 56 px doodle (2.2 at 64 px, ~1.4 px on screen).
	let {
		name,
		size = 20,
		flat = false
	}: {
		name: IconName;
		size?: number;
		/** Outline only (no paper fill), e.g. on the ink pill of an active tab. */
		flat?: boolean;
	} = $props();

	const sw = $derived(Math.max(2.2, (1.4 * 64) / size));
	const paper = $derived(flat ? 'none' : 'var(--paper)');
</script>

<svg
	viewBox="0 0 64 64"
	width={size}
	height={size}
	fill="none"
	stroke="currentColor"
	stroke-width={sw}
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
	class="shrink-0"
>
	{#if name === 'wet'}
		<!-- a fat drop, a paper body and a little shine -->
		<path
			d="M32 7.5c-7.8 11-17 20.6-17 32.2 0 9.6 7.6 17 17 17s17-7.4 17-17C49 28.1 39.8 18.5 32 7.5z"
			fill={paper}
		/>
		<path d="M23.4 39.6c.2 4.4 2.8 7.8 6.6 9" />
	{:else if name === 'dirty'}
		<!-- a soft three-tier swirl, mustard like a breastfed baby's -->
		<path
			d="M12 50.4c0-4.8 3.6-7.8 7.6-8.4-1.6-4.6 2-8.8 6.8-9-1-5.2 2.4-9.4 6.8-11.4 1.6-.8 2.4-2.6 2-4.4 6 1.6 8.4 7.2 6.2 11.4 4.8.4 8 4.2 7 9 4.6.8 7.6 4.4 7.6 9 0 4-3.2 6.8-7.2 6.8H19.2c-4 0-7.2-2.4-7.2-7z"
			fill="var(--accent)"
		/>
		<path d="M21 42.4c3.8 1.6 8 1.8 12 .6M26.6 33.2c3.4 1.2 7 1.2 10.4 0" />
	{:else if name === 'both'}
		<!-- small drop over a small swirl -->
		<path
			d="M21 6.5c-4.4 6.2-9.6 11.6-9.6 18.2 0 5.4 4.2 9.6 9.6 9.6s9.6-4.2 9.6-9.6c0-6.6-5.2-12-9.6-18.2z"
			fill={paper}
		/>
		<path
			d="M27 55.8c0-3.4 2.4-5.4 5.4-5.8-1.2-3.2 1.4-6.2 4.8-6.4-.6-3.6 1.6-6.6 4.8-8 1.2-.6 1.6-1.8 1.4-3 4.2 1.2 6 5 4.4 8 3.4.2 5.6 3 4.8 6.4 3.2.6 5.4 3 5.4 6.4 0 2.8-2.2 4.8-5 4.8H32c-2.8 0-5-1.6-5-4.4z"
			fill="var(--accent)"
		/>
	{:else if name === 'sun'}
		<circle cx="32" cy="32" r="12" fill="var(--accent)" />
		<path
			d="M32 7.5v6.6M32 49.9v6.6M7.5 32h6.6M49.9 32h6.6M14.7 14.7l4.6 4.6M44.7 44.7l4.6 4.6M14.7 49.3l4.6-4.6M44.7 19.3l4.6-4.6"
		/>
	{:else if name === 'moon'}
		<path
			d="M38.6 9.4c-12 1.4-21 11-20.4 23.2.6 12.4 11 21.6 23.2 21 4.6-.2 8.6-1.8 11.8-4.4-2.8.6-5.4.8-8 .4-10.4-1.6-17.4-11.2-16-21.6.6-6.6 4.4-12 9.4-18.6z"
			fill={paper}
		/>
		<path
			d="M50 14l1.4 3 3 .4-2.2 2.2.6 3-2.8-1.4-2.8 1.4.6-3-2.2-2.2 3-.4z"
			fill="var(--accent)"
		/>
	{:else if name === 'star'}
		<path
			d="M32 7.8l7 14.4 15.8 2.2-11.4 11.2 2.8 15.6L32 43.8l-14.2 7.4 2.8-15.6L9.2 24.4 25 22.2z"
			fill="var(--accent)"
		/>
		<path d="M27.4 31.6c.8 1.8 2.6 2.8 4.6 2.8s3.8-1 4.6-2.8" />
	{:else if name === 'baby'}
		<!-- a baby's face: a curl on top, dot eyes, a smile, yellow cheeks -->
		<circle cx="32" cy="35" r="22" fill={paper} />
		<path d="M29.5 13.4c-1.6-3.6.4-7 3.8-7 3 0 4.6 2.8 3.2 5.2-1 1.6-3.2 1.4-3.6-.2" />
		<circle cx="24" cy="34" r="2.6" fill="currentColor" stroke="none" />
		<circle cx="40" cy="34" r="2.6" fill="currentColor" stroke="none" />
		<path d="M26.4 42.4c3.4 3.2 7.8 3.2 11.2 0" />
		<circle cx="18.6" cy="41" r="3.4" fill="var(--accent)" stroke="none" />
		<circle cx="45.4" cy="41" r="3.4" fill="var(--accent)" stroke="none" />
	{:else}
		<!-- clock face for the day timeline -->
		<circle cx="32" cy="33" r="21" fill={paper} />
		<path d="M32 20.4V33l8.4 5.6" />
		<circle cx="32" cy="33" r="2.4" fill="var(--accent)" />
		<path d="M24 8.6h16" />
	{/if}
</svg>
