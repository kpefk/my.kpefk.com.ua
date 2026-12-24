import { ApiKeyList } from './api-key-list'
import { ApiQuickStart } from './api-quick-start'
import { ApiReference } from './api-reference'
import { CreateApiKeyDialog } from './create-api-key-dialog'

export function ApiKeysClient() {
  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-medium tracking-tight">API-ключі</h1>
          <p className="text-sm text-muted-foreground">
            Доступ до MyKPEFK для власних ботів, програм, курсових і дипломних робіт
          </p>
        </div>
        <CreateApiKeyDialog />
      </div>
      <ApiKeyList />
      <ApiQuickStart />
      <ApiReference />
    </div>
  )
}
