import { DEFAULT_ACTIVE_EMOJIS } from '@domain/emoji';
import type { Emoji } from '@domain/reaction';
import { getActiveEmojis } from '$lib/services/emojis';

// Emoji offered by the picker. Starts with the defaults so the picker never breaks if the fetch fails.
export const activeEmojis = $state<{ list: Emoji[] }>({ list: [...DEFAULT_ACTIVE_EMOJIS] });

let loading: Promise<void> | null = null;

export function loadActiveEmojis(): Promise<void> {
	loading ??= getActiveEmojis()
		.then((emojis) => {
			if (emojis.length > 0) activeEmojis.list = emojis;
		})
		.catch((error) => {
			console.error('Failed to load active emojis, using defaults', error);
			loading = null;
		});
	return loading;
}
