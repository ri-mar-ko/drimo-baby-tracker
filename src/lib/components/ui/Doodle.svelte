<script lang="ts">
	// Hand-drawn style illustrations for event types. Ink strokes use
	// currentColor; highlights use the accent colour.
	import type { EventType } from '#lib/types.ts';

	let { name, size = 56 }: { name: EventType | 'more'; size?: number } = $props();
</script>

<svg
	viewBox="0 0 64 64"
	width={size}
	height={size}
	fill="none"
	stroke="currentColor"
	stroke-width="2.2"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
	class="shrink-0"
>
	{#if name === 'sleep'}
		<!-- crescent moon in a nightcap -->
		<path
			d="M40 15.5c-10.6 1.2-18.4 9.6-18 20.3.5 10.9 9.6 19 20.4 18.4 4.1-.2 7.5-1.6 10.3-3.9-2.4.6-4.7.7-7.1.3-9.2-1.4-15.4-9.8-14.2-19 .6-5.9 4-10.6 8.6-16.1z"
			fill="var(--paper)"
		/>
		<path d="M27.5 19.8 43 10.6l3.2 14.1c-5.6-3.5-12.2-4.9-18.7-4.9z" fill="var(--accent)" />
		<circle cx="45.6" cy="9.4" r="3" fill="var(--accent)" />
		<path d="M30.2 35.8c1.4 1.3 3.2 1.4 4.6.2" />
		<path d="M30 44c2.2 1.5 4.9 1.6 7 .3" />
		<path d="M12 18.5l2.4 1.1M13.6 16.4l-.6 3.8M54 34l2 .8M55.4 32.4l-.6 3.4" stroke-width="1.8" />
	{:else if name === 'feed'}
		<!-- bottle -->
		<path d="M28.5 14.6c.4-4.6 2-7 3.6-7s3.2 2.4 3.6 7" />
		<rect x="23.2" y="14.6" width="17.8" height="8.6" rx="3" fill="var(--accent)" />
		<path
			d="M24.2 23.4c-2.8 2.4-4 5.6-4 9.4v17.6c0 3.7 2.6 6.2 6.2 6.2h11.4c3.6 0 6.2-2.5 6.2-6.2V32.8c0-3.8-1.2-7-4-9.4"
			fill="var(--paper)"
		/>
		<path d="M20.4 40.2c3.6-1.6 7-1.6 11.6.2 4.4 1.7 8.2 1.6 11.6-.2" stroke-width="1.8" />
		<path d="M38 30.5h3.2M38 35h3.2" stroke-width="1.8" />
	{:else if name === 'diaper'}
		<!-- diaper -->
		<path
			d="M9.8 21.4c7.2-1.2 14.6-1.8 22.2-1.8s15 .6 22.2 1.8c.4 2.4.4 4.6-.2 6.8C51.2 41 42.6 49.8 32 49.8S12.8 41 10 28.2c-.6-2.2-.6-4.4-.2-6.8z"
			fill="var(--paper)"
		/>
		<path
			d="M10.6 27.6c4.6 1.2 8.2 3.8 10.8 8.2M53.4 27.6c-4.6 1.2-8.2 3.8-10.8 8.2"
			stroke-width="1.8"
		/>
		<rect
			x="12.6"
			y="22.6"
			width="6"
			height="4.4"
			rx="1.4"
			fill="var(--accent)"
			stroke-width="1.6"
		/>
		<rect
			x="45.4"
			y="22.6"
			width="6"
			height="4.4"
			rx="1.4"
			fill="var(--accent)"
			stroke-width="1.6"
		/>
		<path d="M29 37.2h.1M35 37.2h.1" stroke-width="3" />
		<path d="M29.4 41.6c1.6 1.2 3.6 1.2 5.2 0" stroke-width="1.8" />
	{:else if name === 'tummy'}
		<!-- baby lying on tummy, head up -->
		<path d="M6 51.8c17-1.4 35.4-1.4 52 0" stroke-width="1.8" />
		<path
			d="M27.4 47.4c-.4-6.6 5.4-11 13.6-11.2 8.4-.2 13.8 3.4 14 8.2.2 3.8-3 6-8.8 6.2l-16 .2c-1.6 0-2.8-1.4-2.8-3.4z"
			fill="var(--paper)"
		/>
		<circle cx="19.6" cy="35.4" r="9.6" fill="var(--paper)" />
		<path d="M16.4 34.6h.1M22.8 34.6h.1" stroke-width="2.8" />
		<path d="M17.4 39c1.4 1 3 1 4.4 0" stroke-width="1.8" />
		<path d="M18.6 25.8c.4-2.6 2.4-3.6 4.4-2.6" fill="none" />
		<path d="M24.4 49.6c1.2-3 3.2-4.6 6.2-5" stroke-width="1.8" />
		<circle cx="47" cy="30.8" r="1.6" fill="var(--accent)" stroke="none" />
		<path
			d="M50.6 24.4l1.2 2.6 2.8.4-2 2 .4 2.8-2.4-1.4-2.6 1.4.6-2.8-2-2 2.8-.4z"
			fill="var(--accent)"
			stroke-width="1.4"
		/>
	{:else if name === 'vitaminD'}
		<path
			d="M32 9.6c-6.4 9.6-13.2 17.6-13.2 27.4 0 7.6 5.8 13.6 13.2 13.6s13.2-6 13.2-13.6C45.2 27.2 38.4 19.2 32 9.6z"
			fill="var(--accent)"
		/>
		<path d="M28.2 31.4v12.2h3.4c3.4 0 5.6-2.4 5.6-6.1s-2.2-6.1-5.6-6.1z" stroke-width="2" />
		<path d="M24.2 30c.6-2.6 1.8-4.8 3.2-6.8" stroke="var(--paper)" stroke-width="2" />
	{:else if name === 'medicine'}
		<!-- capsule, a tablet and a drop -->
		<g transform="rotate(-40 27 29.5)">
			<rect x="6" y="20" width="42" height="19" rx="9.5" fill="var(--paper)" />
			<path d="M27 20H15.5a9.5 9.5 0 0 0 0 19H27z" fill="var(--accent)" />
			<path d="M13.6 25.2c-1.4 1-2 2.4-2 4" stroke="var(--paper)" stroke-width="1.8" />
		</g>
		<circle cx="45.4" cy="45.6" r="10" fill="var(--paper)" />
		<path d="M39.6 51.4l11.6-11.6" stroke-width="1.8" />
		<path
			d="M17.4 56.4c-2.2 0-3.8-1.6-3.8-3.6 0-2.2 3.8-6.6 3.8-6.6s3.8 4.4 3.8 6.6c0 2-1.6 3.6-3.8 3.6z"
			fill="var(--accent)"
			stroke-width="1.8"
		/>
	{:else if name === 'bath'}
		<path
			d="M9.6 32.4h44.8c-.6 9.4-7.4 15.8-16.4 15.8H26c-9 0-15.8-6.4-16.4-15.8z"
			fill="var(--paper)"
		/>
		<path d="M18 48l-2.4 5M46 48l2.4 5" />
		<path d="M14.6 32.4V17.2c0-3.4 2.4-5.8 5.4-5.8 2.6 0 4.6 1.6 5.2 4" />
		<circle cx="35.4" cy="25" r="4" fill="var(--accent)" />
		<circle cx="44.4" cy="21" r="2.8" />
		<circle cx="42" cy="27.6" r="1.8" />
	{:else if name === 'temp'}
		<path
			d="M27.4 37.2V14.6c0-2.8 2-4.8 4.6-4.8s4.6 2 4.6 4.8v22.6a9.4 9.4 0 1 1-9.2 0z"
			fill="var(--paper)"
		/>
		<circle cx="32" cy="45.2" r="4.6" fill="var(--accent)" />
		<path d="M32 40.6V22.4" stroke-width="2.6" />
		<path d="M40.6 18.6h3.4M40.6 24.6h3.4M40.6 30.6h3.4" stroke-width="1.8" />
	{:else if name === 'growth'}
		<rect
			x="10"
			y="22"
			width="44"
			height="18"
			rx="3"
			fill="var(--paper)"
			transform="rotate(-12 32 31)"
		/>
		<path
			d="M17 32.6l-1-4.6M23.4 31.4l-1.8-8M29.8 30l-1-4.6M36.2 28.6l-1.8-8M42.6 27.2l-1-4.6M49 25.8l-1.8-8"
			stroke-width="1.8"
			transform="translate(0 6)"
		/>
		<circle cx="47" cy="45.6" r="4" fill="var(--accent)" />
	{:else if name === 'meal'}
		<!-- a bowl of puree with a spoon -->
		<path d="M9.6 30.4h44.8c0 12-9.6 20.6-22.4 20.6S9.6 42.4 9.6 30.4z" fill="var(--paper)" />
		<path d="M14.4 30.4c3-5.2 9.8-8 17.6-8s14.6 2.8 17.600 8z" fill="var(--accent)" />
		<path d="M24 53.6h16" />
		<path d="M38.6 26.600 50.400 12.200" />
		<ellipse
			cx="52.2"
			cy="10"
			rx="3.4"
			ry="4.6"
			transform="rotate(38 52.2 10)"
			fill="var(--paper)"
		/>
		<path d="M17.4 37.6c.8 3.2 2.800 5.800 5.600 7.400" stroke-width="1.8" />
	{:else if name === 'visit'}
		<!-- a stethoscope -->
		<path
			d="M18 10.6v14.200c0 6.200 4.600 10.800 10.400 10.800s10.400-4.600 10.400-10.800V10.600"
		/>
		<path d="M14.800 10.600h6.400M35.600 10.600h6.400" />
		<path d="M28.400 35.600v6.600c0 6 4.400 10.400 10 10.400s10-4.400 10-10.400v-3.200" />
		<circle cx="48.400" cy="33.200" r="5.800" fill="var(--accent)" />
		<circle cx="48.400" cy="33.200" r="1.600" fill="currentColor" stroke="none" />
	{:else if name === 'note'}
		<path
			d="M16.6 10.8h23.8l9 9v31.8c0 1.4-1 2.4-2.4 2.4H16.6c-1.4 0-2.4-1-2.4-2.4V13.2c0-1.4 1-2.4 2.4-2.4z"
			fill="var(--paper)"
		/>
		<path d="M40.4 10.8v9h9" />
		<path d="M21.4 29.4h20.4M21.4 36.6h20.4M21.4 43.8h12" stroke-width="1.8" />
		<path d="M38.6 46.4l9.6-9.6 3.4 3.4-9.6 9.6-4.4 1z" fill="var(--accent)" stroke-width="1.8" />
	{:else}
		<circle cx="32" cy="32" r="21" fill="var(--paper)" />
		<circle cx="22.6" cy="32" r="2.8" fill="currentColor" stroke="none" />
		<circle cx="32" cy="32" r="2.8" fill="var(--accent)" stroke-width="1.6" />
		<circle cx="41.4" cy="32" r="2.8" fill="currentColor" stroke="none" />
	{/if}
</svg>
