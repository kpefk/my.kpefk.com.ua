'use client'

import { Loader2 } from 'lucide-react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

import { useRevokeApiToken } from '../api/app-access'

interface RevokeTokenButtonProps {
  tokenId: string
  title: string
  description: string
}

/** Відкликання токена застосунку або API-ключа з підтвердженням. */
export function RevokeTokenButton({ tokenId, title, description }: RevokeTokenButtonProps) {
  const revoke = useRevokeApiToken()

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="sm" disabled={revoke.isPending}>
          {revoke.isPending && <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />}
          Відкликати
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Скасувати</AlertDialogCancel>
          <AlertDialogAction onClick={() => revoke.mutate(tokenId)}>Відкликати</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
