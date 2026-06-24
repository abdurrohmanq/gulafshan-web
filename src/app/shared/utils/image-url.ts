/**
 * Mahsulot rasm variantlari bir xil yo'lda saqlanadi, faqat fayl nomi farq qiladi:
 *   .../{id}/thumb.webp   — 300px, kvadrat kesilgan (kartochka/avatar)
 *   .../{id}/medium.webp  — 800px, nisbat saqlangan (katta ko'rinish, hero)
 *   .../{id}/original.webp — 2000px (to'liq ko'rinish)
 *
 * Qidiruv natijasi faqat `thumbnailUrl` qaytaradi; katta joyda ko'rsatish uchun
 * shu yerda medium variantga almashtiramiz (qo'shimcha so'rov/indeks shart emas).
 */
export function mediumImage(thumbnailUrl: string): string {
  return thumbnailUrl.replace(/\/thumb\.webp$/, '/medium.webp');
}
