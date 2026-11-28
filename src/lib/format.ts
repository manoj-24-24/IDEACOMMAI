/** Small presentation helpers shared by dashboard components. */

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

/** A short, human title derived from the first words of a transcript. */
export function deriveTitle(transcript: string, maxWords = 7): string | null {
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;

  const slice = words.slice(0, maxWords).join(" ");
  const trimmed = slice.replace(/[.,;:!?]+$/, "");
  return words.length > maxWords ? `${trimmed}…` : trimmed;
}

export function formatRelativeTime(timestamp: number, now = Date.now()): string {
  const diff = Math.max(0, now - timestamp);
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes === 1) return "1 min ago";
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours === 1) return "1 hour ago";
  if (hours < 24) return `${hours} hours ago`;

  const days = Math.floor(hours / 24);
  return days === 1 ? "1 day ago" : `${days} days ago`;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
