<script lang="ts" generics="T extends string">
	let { value = $bindable(), options }: { value: T; options: { value: T; label: string }[] } =
		$props();
</script>

<div class="flex rounded-full bg-card-2 p-1" role="tablist">
	{#each options as o (o.value)}
		<button
			role="tab"
			aria-selected={value === o.value}
			class={[
				'h-11 flex-1 rounded-full text-sm font-medium transition-colors',
				// the night theme's card is darker than the track: the raised paper tone there
				value === o.value ? 'bg-card text-ink shadow-card dark:bg-(--paper)' : 'text-muted'
			]}
			onclick={() => (value = o.value)}
		>
			{o.label}
		</button>
	{/each}
</div>
