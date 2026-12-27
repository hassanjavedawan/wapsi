import { GenerateCardPayload, WapsiCard } from '../types/wapsi';

export async function generateWapsiCard(
  payload: GenerateCardPayload,
  signal?: AbortSignal,
): Promise<WapsiCard> {
  const response = await fetch('/api/wapsi/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });

  let data: { card?: WapsiCard; error?: string } = {};
  try {
    data = (await response.json()) as { card?: WapsiCard; error?: string };
  } catch {
    throw new Error('Could not read the server response. Please try again.');
  }

  if (!response.ok || !data.card) {
    throw new Error(data.error || 'Could not generate your Wapsi Card. Please try again.');
  }

  // Ensure critical items are strictly sorted first and capped at 4 items
  const sortedAway = [...(data.card.while_you_were_away ?? [])]
    .sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'critical' ? -1 : 1))
    .slice(0, 4);

  return {
    ...data.card,
    open_question: data.card.open_question ?? null,
    while_you_were_away: sortedAway,
    reopen: data.card.reopen ?? [],
  };
}
