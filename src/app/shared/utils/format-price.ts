/** 120000 → "120 000" (ingichka bo'shliq bilan, dizayn bo'yicha). */
export function formatPrice(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
