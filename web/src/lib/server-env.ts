/** Server only: the API origin for server-side fetches (the browser goes through /api). */
export function apiUrl(): string {
  const value = process.env.API_URL;
  if (!value) throw new Error('API_URL is not set: the web app needs the API origin');
  return value;
}
