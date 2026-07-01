import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

interface RatioOption {
  label: string;
  value: number;
}

interface DragStart {
  pointerX: number;
  pointerY: number;
  offsetX: number;
  offsetY: number;
}

const RATIOS: readonly RatioOption[] = [
  { label: '16:7', value: 16 / 7 },
  { label: '16:9', value: 16 / 9 },
  { label: '3:1', value: 3 },
  { label: '4:3', value: 4 / 3 },
  { label: '1:1', value: 1 },
];

/** Eksport qilinadigan rasmning maksimal eni (px) — katta fayllardan saqlanish. */
const MAX_OUTPUT_WIDTH = 1920;
const MAX_ZOOM = 3;

/**
 * Rasm kropperi: pan (surish) + zoom + format (nisbat) tanlash. Rasm ramkani doim to'liq
 * qoplaydi (cover); tanlangan qism canvas orqali kesib, JPEG File sifatida qaytariladi.
 */
@Component({
  selector: 'ui-image-cropper',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  templateUrl: './image-cropper.html',
})
export class UiImageCropper {
  /** Kesiladigan rasm manbasi (dataURL yoki URL). */
  readonly src = input.required<string>();
  /** Boshlang'ich nisbat (default 16:7 — banner). */
  readonly initialRatio = input<number>(16 / 7);

  readonly cropped = output<File>();
  readonly cancelled = output<void>();

  protected readonly ratios = RATIOS;

  private readonly frame = viewChild.required<ElementRef<HTMLElement>>('frame');
  private readonly image = viewChild.required<ElementRef<HTMLImageElement>>('img');

  protected readonly ratio = signal(16 / 7);
  protected readonly zoom = signal(1);
  protected readonly offsetX = signal(0);
  protected readonly offsetY = signal(0);
  protected readonly dragging = signal(false);

  protected readonly maxZoom = MAX_ZOOM;

  private readonly natural = signal({ width: 0, height: 0 });
  private readonly frameWidth = signal(0);
  private dragStart: DragStart | null = null;

  protected readonly frameHeight = computed(() => this.frameWidth() / this.ratio());

  /** Ramkani to'liq qoplash uchun minimal masshtab (zoom=1 shu). */
  private readonly baseScale = computed(() => {
    const nat = this.natural();
    const fw = this.frameWidth();
    if (!nat.width || !nat.height || !fw) return 1;
    return Math.max(fw / nat.width, this.frameHeight() / nat.height);
  });

  private readonly scale = computed(() => this.baseScale() * this.zoom());
  protected readonly displayWidth = computed(() => this.natural().width * this.scale());
  protected readonly displayHeight = computed(() => this.natural().height * this.scale());

  constructor() {
    this.ratio.set(this.initialRatio());
  }

  protected onImageLoad(): void {
    const img = this.image().nativeElement;
    this.natural.set({ width: img.naturalWidth, height: img.naturalHeight });
    this.frameWidth.set(this.frame().nativeElement.clientWidth);
    this.center();
  }

  @HostListener('window:resize')
  protected onResize(): void {
    this.frameWidth.set(this.frame().nativeElement.clientWidth);
    this.clamp();
  }

  protected setRatio(value: number): void {
    this.ratio.set(value);
    // Nisbat o'zgargach ramka o'lchami o'zgaradi — qaytadan markazlaymiz.
    this.center();
  }

  protected onZoom(event: Event): void {
    this.zoom.set(Number((event.target as HTMLInputElement).value));
    this.clamp();
  }

  // ── Pan (surish) ──
  protected onPointerDown(event: PointerEvent): void {
    this.dragging.set(true);
    this.dragStart = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      offsetX: this.offsetX(),
      offsetY: this.offsetY(),
    };
    this.frame().nativeElement.setPointerCapture(event.pointerId);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.dragStart) return;
    this.offsetX.set(this.dragStart.offsetX + (event.clientX - this.dragStart.pointerX));
    this.offsetY.set(this.dragStart.offsetY + (event.clientY - this.dragStart.pointerY));
    this.clamp();
  }

  protected onPointerUp(): void {
    this.dragging.set(false);
    this.dragStart = null;
  }

  private center(): void {
    this.offsetX.set((this.frameWidth() - this.displayWidth()) / 2);
    this.offsetY.set((this.frameHeight() - this.displayHeight()) / 2);
    this.clamp();
  }

  /** Rasm ramkadan chetga chiqib bo'sh joy qoldirmasligini ta'minlaydi. */
  private clamp(): void {
    const minX = this.frameWidth() - this.displayWidth();
    const minY = this.frameHeight() - this.displayHeight();
    this.offsetX.update((x) => Math.min(0, Math.max(minX, x)));
    this.offsetY.update((y) => Math.min(0, Math.max(minY, y)));
  }

  protected apply(): void {
    const nat = this.natural();
    if (!nat.width) return;

    const scale = this.scale();
    const frameW = this.frameWidth();
    const frameH = this.frameHeight();

    // Ramka manbadagi (natural px) koordinatalari.
    const srcW = Math.min(frameW / scale, nat.width);
    const srcH = Math.min(frameH / scale, nat.height);
    const srcX = Math.min(Math.max(-this.offsetX() / scale, 0), nat.width - srcW);
    const srcY = Math.min(Math.max(-this.offsetY() / scale, 0), nat.height - srcH);

    const outW = Math.round(Math.min(srcW, MAX_OUTPUT_WIDTH));
    const outH = Math.round(outW / this.ratio());

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(this.image().nativeElement, srcX, srcY, srcW, srcH, 0, 0, outW, outH);
    canvas.toBlob(
      (blob) => {
        if (blob) this.cropped.emit(new File([blob], 'banner.jpg', { type: 'image/jpeg' }));
      },
      'image/jpeg',
      0.9,
    );
  }
}
