/** Backend `PagedList<T>` — barcha ro'yxat/qidiruv natijalari. */
export interface PagedList<T> {
  data: T[];
  total: number;
}
