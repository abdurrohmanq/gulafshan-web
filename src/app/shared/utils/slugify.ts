/** "Spatifillum (Tinchlik guli)" → "spatifillum-tinchlik-guli". URL-friendly slug. */
export function slugify(value: string): string {
  const map: Record<string, string> = { "o'": 'o', "g'": 'g', ʻ: '', ' ': '-' };
  return value
    .toLowerCase()
    .replace(/o'|g'|ʻ/g, (m) => map[m] ?? '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
