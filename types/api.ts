export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public errors?: string[],
    /**
     * Сире тіло відповіді з помилкою. Потрібне, коли backend повертає
     * структуровані деталі понад `message` — наприклад blockingConflicts
     * при спробі опублікувати розклад із конфліктами.
     */
    public details?: unknown,
    /**
     * 401 від перевірки облікових даних (вхід, поточний пароль), а не
     * завершена сесія — UI показує повідомлення бекенду, а не «Сеанс завершився».
     */
    public credentialCheck: boolean = false
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export type SortOrder = 'asc' | 'desc'

/** Повідомлення бекенду з ApiError, інакше — запасний текст. */
export function apiErrorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback
}
