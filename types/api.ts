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
    public details?: unknown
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
