<script lang="ts">
	import { getEmojiStats } from '$lib/services/emojis';
	import type { EmojiStats } from '@domain/emoji';
	import { onMount } from 'svelte';

	let stats = $state<EmojiStats | null>(null);
	let error = $state<string | null>(null);

	onMount(async () => {
		try {
			stats = await getEmojiStats();
		} catch (e) {
			error = e instanceof Error ? e.message : 'Failed to load stats';
		}
	});

	const statusOrder = { pinned: 0, rotating: 1, bench: 2 };
	const rows = $derived(
		stats
			? [...stats.rows].sort(
					(a, b) => statusOrder[a.status] - statusOrder[b.status] || b.total - a.total
				)
			: []
	);
</script>

<div class="mx-auto max-w-3xl p-4">
	<h1 class="h1 mb-2">Emoji usage</h1>
	<p class="mb-6 opacity-70">
		Reactions added per month (UTC). Every 1st of the month the 2 least used rotating emoji are
		replaced by random bench emoji; pinned emoji never rotate.
	</p>

	{#if error}
		<p class="text-error-500">{error}</p>
	{:else if !stats}
		<p>Loading…</p>
	{:else}
		<div class="overflow-x-auto">
			<table class="table">
				<thead>
					<tr>
						<th>Emoji</th>
						<th>Status</th>
						{#each stats.months as month}
							<th class="text-right">{month}</th>
						{/each}
						<th class="text-right">Total</th>
					</tr>
				</thead>
				<tbody>
					{#each rows as row}
						<tr class:opacity-50={row.status === 'bench'}>
							<td title={row.label}><span class="text-2xl">{row.emoji}</span></td>
							<td>{row.status}</td>
							{#each row.monthlyCounts as count}
								<td class="text-right">{count}</td>
							{/each}
							<td class="text-right font-bold">{row.total}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>
