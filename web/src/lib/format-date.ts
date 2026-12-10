const formatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  // Fixed zone and locale: the server and the browser print the same text (no hydration mismatch).
  timeZone: 'UTC',
});

/** "Dec 10, 2026" from an ISO date string. */
export function formatDate(iso: string): string {
  return formatter.format(new Date(iso));
}
