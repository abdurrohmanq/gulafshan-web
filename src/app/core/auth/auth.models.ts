// Identity API auth kontraktlari (Gulafshan.Identity.API/Features/Auth).

/** POST /auth/authenticate — telefon raqam orqali kirish yoki ro'yxatdan o'tish. */
export interface AuthenticateRequest {
  phoneNumber: string;
  /** Yangi foydalanuvchi yaratilganda ixtiyoriy ism (login uchun shart emas). */
  fullName?: string | null;
}

/** POST /auth/authenticate javobi (AuthenticateResponse). */
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAtUtc: string;
  /** Faqat /authenticate qaytaradi; /refresh-token qaytarmaydi. */
  isNewUser?: boolean;
}

/** POST /auth/refresh-token — eski (muddati o'tgan) access token + refresh token. */
export interface RefreshTokenRequest {
  accessToken: string;
  refreshToken: string;
}

/** GET /users/me — joriy foydalanuvchi. */
export interface CurrentUser {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
}

/** POST /auth/login — admin paneli uchun (email + parol). */
export interface LoginRequest {
  email: string;
  password: string;
}

export const UserRole = {
  Customer: 'Customer',
  Seller: 'Seller',
  Admin: 'Admin',
  SuperAdmin: 'SuperAdmin',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];
