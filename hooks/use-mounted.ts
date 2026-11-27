import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/**
 * `false` під час SSR і гідратації, `true` після неї на клієнті.
 * Для UI, що залежить від клієнтського стану (напр. теми next-themes),
 * без setState в ефекті.
 */
export function useMounted(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}
