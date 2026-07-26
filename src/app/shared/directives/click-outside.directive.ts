import { Directive, ElementRef, HostListener, inject, output } from '@angular/core';

/**
 * Element (va uning ichidagi tugma) tashqarisiga bosilganda `clickOutside` chiqaradi.
 * Ochiladigan menyu/dropdownlarни ekranning istalgan joyiga bosib yopish uchun.
 *
 * `position: fixed` backdrop tugmasidan afzalligi: `backdrop-blur`/`filter`/`transform`
 * bo'lgan ota element `fixed` ni viewport o'rniga o'ziga bog'lab qo'yadi — backdrop butun
 * ekranни qoplamaydi. Bu direktiva DOM'даги `contains` tekshiruviга tayanadi, shuning uchun
 * ota elementlардаги filtrlардан mustaqil ishlaydi.
 *
 * Ishlatish: dropdown wrapper'iga (ham ochish tugmasi, ham menyuни o'z ichiga olgan
 * `relative` element) qo'yiladi:
 *   <div class="relative" (clickOutside)="close()"> ... </div>
 */
@Directive({
  selector: '[clickOutside]',
})
export class ClickOutsideDirective {
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly clickOutside = output<void>();

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node | null;
    if (target !== null && !this.elementRef.nativeElement.contains(target)) {
      this.clickOutside.emit();
    }
  }
}
