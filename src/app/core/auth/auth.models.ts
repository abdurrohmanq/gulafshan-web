// Identity API auth kontraktlari (Gulafshan.Identity.API/Features/Auth).

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

/** POST /auth/login va /auth/refresh-token javobi. */
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAtUtc: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

/** GET /users/me — joriy foydalanuvchi. */
export interface CurrentUser {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
}

export const UserRole = {
  Customer: 'Customer',
  Seller: 'Seller',
  Admin: 'Admin',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];
