/** Відповідь `GET /setup/status`. */
export interface SetupStatusDto {
  /** true = у системі немає жодного користувача, форма налаштування доступна. */
  needsSetup: boolean
}

/** Відповідь `POST /setup/administrator`. */
export interface FirstAdministratorDto {
  id: string
  email: string
  role: string
}
