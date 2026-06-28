import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import * as signalR from '@microsoft/signalr';
import { environment } from '@env/environment';
import { TokenStorage } from '@core/auth/token-storage.service';

/** Bitta bildirishnoma (REST `isRead` bilan; real-time push'da `isRead=false`). */
export interface NotificationItem {
  id: string;
  type: string;
  /** Til-neytral fallback (o'zbekcha). UI `type`+`data` orqali tarjima qiladi. */
  title: string;
  message: string;
  /** Tarjima parametrlari JSON (masalan {"storeName":"Green House"}) yoki null. */
  data: string | null;
  actionUrl: string | null;
  isRead: boolean;
  createdAtUtc: string;
}

/** SignalR `ReceiveNotification` payload'i (backend NotificationDto — isRead yo'q). */
interface PushedNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  data: string | null;
  actionUrl: string | null;
  createdAtUtc: string;
}

/** Bir vaqtda ko'rinadigan maksimal toast soni (yangisi kelsa eng eskisi chiqib ketadi). */
const MAX_TOASTS = 4;
const PAGE_SIZE = 20;

/**
 * In-app bildirishnoma tizimi: REST (boshlang'ich yuk + o'qildi) + SignalR (real-time).
 * Signal-asosida — bell komponenti `unreadCount`/`notifications`/`toast`'ni kuzatadi.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly tokens = inject(TokenStorage);
  private readonly router = inject(Router);

  private hub?: signalR.HubConnection;

  readonly unreadCount = signal(0);
  readonly notifications = signal<NotificationItem[]>([]);
  /** Ekranda ko'rinadigan toast'lar (yangi kelganlar; har biri TOAST_MS dan keyin o'chadi). */
  readonly toasts = signal<NotificationItem[]>([]);

  private readonly baseUrl = `${environment.marketplaceApiUrl}/notifications`;
  private readonly hubUrl =
    `${environment.marketplaceApiUrl.replace(/\/api\/v1\/?$/, '')}/hubs/notifications`;

  /** Login'dan keyin: SignalR ulanadi + boshlang'ich ma'lumot yuklanadi. Idempotent. */
  async startConnection(): Promise<void> {
    if (this.hub) return;

    this.hub = new signalR.HubConnectionBuilder()
      .withUrl(this.hubUrl, {
        accessTokenFactory: () => this.tokens.accessToken() ?? '',
        withCredentials: false,
      })
      .withAutomaticReconnect()
      .build();

    this.hub.on('ReceiveNotification', (n: PushedNotification) => {
      const item: NotificationItem = { ...n, isRead: false };
      this.notifications.update((list) => [item, ...list]);
      this.unreadCount.update((c) => c + 1);
      this.pushToast(item);
    });

    this.hub.on('UpdateUnreadCount', (count: number) => this.unreadCount.set(count));

    // Ulanish uzilib-tiklangach, o'tkazib yuborilgan bo'lishi mumkin — qaytadan sinxronlaymiz.
    this.hub.onreconnected(() => void this.loadInitial());

    try {
      await this.hub.start();
    } catch {
      // Ulanish bo'lmasa ham REST orqali boshlang'ich yuk bo'ladi.
    }

    await this.loadInitial();
  }

  /** Logout'da: ulanishni uzadi va holatni tozalaydi. */
  async stopConnection(): Promise<void> {
    await this.hub?.stop().catch(() => {});
    this.hub = undefined;
    this.notifications.set([]);
    this.unreadCount.set(0);
    this.toasts.set([]);
  }

  markAsRead(id: string): void {
    const target = this.notifications().find((n) => n.id === id);
    if (target && target.isRead) return;

    this.http.put(`${this.baseUrl}/${id}/read`, {}).subscribe({
      next: () => {
        this.unreadCount.update((c) => Math.max(0, c - 1));
        this.notifications.update((list) =>
          list.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      },
    });
  }

  markAllAsRead(): void {
    this.http.put(`${this.baseUrl}/read-all`, {}).subscribe({
      next: () => {
        this.unreadCount.set(0);
        this.notifications.update((list) => list.map((n) => ({ ...n, isRead: true })));
      },
    });
  }

  onNotificationClick(n: NotificationItem): void {
    this.dismissToast(n.id);
    if (!n.isRead) this.markAsRead(n.id);
    if (n.actionUrl) void this.router.navigateByUrl(n.actionUrl);
  }

  dismissToast(id: string): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private async loadInitial(): Promise<void> {
    try {
      const [count, items] = await Promise.all([
        firstValueFrom(this.http.get<number>(`${this.baseUrl}/unread-count`)),
        firstValueFrom(
          this.http.get<NotificationItem[]>(`${this.baseUrl}?page=1&pageSize=${PAGE_SIZE}`),
        ),
      ]);
      this.unreadCount.set(count ?? 0);
      this.notifications.set(items ?? []);
    } catch {
      // Init xatosi jim — keyingi real-time yoki qayta ochilganda yangilanadi.
    }
  }

  private pushToast(item: NotificationItem): void {
    // Avtomatik o'chmaydi — admin `×` bilan yopadi yoki bosib o'tadi. Eng yangi MAX_TOASTS tasi turadi.
    this.toasts.update((list) => [item, ...list.filter((t) => t.id !== item.id)].slice(0, MAX_TOASTS));
  }
}
