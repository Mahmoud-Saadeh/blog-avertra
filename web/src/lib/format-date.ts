const formatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  // Fixed zone and locale: the server and the browser print the same text (no hydration mismatch).
  timeZone: 'UTC',
});

export function formatDate(iso: string): string {
  return formatter.format(new Date(iso));
}
