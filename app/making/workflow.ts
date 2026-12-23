export const steps = [
  { id: 'episode', label: 'New episode', doing: 'Story and narration are ready' },
  { id: 'music', label: 'Music choice', doing: 'Choosing the background music' },
  { id: 'video', label: 'Video', doing: 'Making the video' },
  { id: 'check', label: 'Final check', doing: 'Watching it before release' },
  { id: 'booking', label: 'Booking', doing: 'Setting the release date' },
  { id: 'done', label: 'Done', doing: 'Release date set' },
] as const;

const seriesNames = { mahabharata: 'Mahabharata', ramayana: 'Ramayana' };
const states = ['running', 'finished', 'hold'];
const STALE = 15 * 60_000;

export type Episode = {
  series: keyof typeof seriesNames;
  number: number;
  step: typeof steps[number]['id'];
  state: 'running' | 'finished' | 'hold';
  /** Seconds since 1970. */
  since: number;
};
/** `updated` and `now` are the server's clock in milliseconds. */
export type Status = { episode: Episode | null; updated: number | null; now: number };

export const stepIndex = (episode: Episode) => steps.findIndex(step => step.id === episode.step);

/** The episode, null for "none", or undefined when the data is not exactly the five public facts. */
export function parseEpisode(data: unknown): Episode | null | undefined {
  if (data === null) return null;
  if (typeof data !== 'object' || Array.isArray(data)) return undefined;
  const item = data as Record<string, unknown>;
  const valid = Object.keys(item).sort().join() === 'number,series,since,state,step'
    && typeof item.series === 'string' && Object.hasOwn(seriesNames, item.series)
    && Number.isInteger(item.number) && (item.number as number) > 0 && (item.number as number) < 1000
    && steps.some(step => step.id === item.step) && states.includes(item.state as string)
    && Number.isSafeInteger(item.since) && (item.since as number) > 0;
  return valid ? item as Episode : undefined;
}

export function duration(seconds: number) {
  if (seconds < 60) return 'just started';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min`;
  if (seconds < 48 * 3600) return `${Math.floor(seconds / 3600)} hr`;
  return `${Math.floor(seconds / 86400)} days`;
}

/** What the status line says. `now` is the server's time, moved forward by the page. */
export function view({ episode, updated }: Status, now: number) {
  if (!episode) return { badge: 'Resting', live: false, title: 'No episode in progress', text: 'The next one will light up here' };
  const title = `${seriesNames[episode.series]} Episode ${episode.number}`;
  const doing = steps[stepIndex(episode)].doing;
  if (episode.state === 'finished') {
    const date = new Date(episode.since * 1000).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' });
    return { badge: 'Finished', live: false, title, text: `${doing} · ${date}` };
  }
  if (episode.state === 'hold') return { badge: 'On hold', live: false, title, text: 'The release date is not set yet' };
  if (!updated || now - updated > STALE) return { badge: 'Last update', live: false, title, text: doing };
  return { badge: 'Live', live: true, title, text: `${doing} · ${duration(now / 1000 - episode.since)}` };
}

/** The line a spark should follow between two updates, if the workflow has one. */
export function moveBetween(before: Episode | null, after: Episode | null) {
  if (!before || !after || before.series !== after.series || before.number !== after.number) return null;
  const from = stepIndex(before), to = stepIndex(after);
  return to > from || (before.step === 'check' && after.step === 'video') ? { from, to } : null;
}
