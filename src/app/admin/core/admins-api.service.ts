import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';

/** Admin/super-admin foydalanuvchi (Identity `/users/admins`). */
export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  roles: string[];
  createdAtUtc: string;
  lastLoginAtUtc: string | null;
}

export interface CreateAdminRequest {
  fullName: string;
  email: string;
  password: string;
  role: 'Admin' | 'SuperAdmin';
}

/** Identity API — admin foydalanuvchilarni boshqarish (faqat SuperAdmin). */
@Injectable({ providedIn: 'root' })
export class AdminsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.identityApiUrl}/users/admins`;

  /** `GET /users/admins` — Admin + SuperAdmin rolidagilar. */
  getAll(): Observable<AdminUser[]> {
    return this.http.get<AdminUser[]>(this.baseUrl);
  }

  /** `POST /users/admins` — yangi admin. Id qaytaradi. */
  create(request: CreateAdminRequest): Observable<string> {
    return this.http.post<string>(this.baseUrl, request);
  }

  /** `DELETE /users/admins/{id}` — admin rollarini olib tashlaydi. */
  remove(userId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${userId}`);
  }
}
