import type { Emoji } from '@domain/reaction';
import type { EmojiStats } from '@domain/emoji';
import { apiFetch } from './api';

export async function getActiveEmojis(): Promise<Emoji[]> {
	const response = await apiFetch('/api/emojis/active', { method: 'GET' });
	if (!response.ok) throw new Error('Failed to get active emojis');
	const data = await response.json();
	return data.emojis;
}

export async function getEmojiStats(): Promise<EmojiStats> {
	const response = await apiFetch('/api/stats/emoji', { method: 'GET' });
	if (!response.ok) throw new Error('Failed to get emoji stats');
	return await response.json();
}
