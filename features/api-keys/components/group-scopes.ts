import type { ApiKeyScopeDto } from '../types'

export interface ScopeGroup {
  resource: string
  name: string
  read?: ApiKeyScopeDto
  write?: ApiKeyScopeDto
}

/** Права за розділами в порядку, який задав бекенд. */
export function groupScopes(scopes: ApiKeyScopeDto[]): ScopeGroup[] {
  const groups = new Map<string, ScopeGroup>()
  for (const scope of scopes) {
    const group = groups.get(scope.resource) ?? { resource: scope.resource, name: scope.resourceName }
    group[scope.action] = scope
    groups.set(scope.resource, group)
  }
  return [...groups.values()]
}
