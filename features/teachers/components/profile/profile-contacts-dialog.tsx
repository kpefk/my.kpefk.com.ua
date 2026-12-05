'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

import { useUpdateTeacherContacts } from '../../api'

interface ProfileContactsDialogProps {
  teacherId: string
  phone: string | null
  publicEmail: string | null
  socialLinks: string[]
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ProfileContactsDialog(props: ProfileContactsDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {props.open && <ContactsForm {...props} />}
    </Dialog>
  )
}

function ContactsForm({ teacherId, phone, publicEmail, socialLinks, onOpenChange }: ProfileContactsDialogProps) {
  const [phoneValue, setPhone] = useState(phone ?? '')
  const [emailValue, setEmail] = useState(publicEmail ?? '')
  const [linksValue, setLinks] = useState(socialLinks.join('\n'))
  const save = useUpdateTeacherContacts(teacherId)

  const links = linksValue
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  const badLink = links.find((l) => !/^https:\/\/\S+$/.test(l))

  const handleSave = () => {
    save.mutate(
      { phone: phoneValue.trim() || null, publicEmail: emailValue.trim() || null, socialLinks: links },
      { onSuccess: () => onOpenChange(false) },
    )
  }

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Контактна інформація</DialogTitle>
        <DialogDescription>Ці дані бачитимуть усі, хто відкриє профіль.</DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="profile-phone">Телефон</Label>
          <Input
            id="profile-phone"
            type="tel"
            value={phoneValue}
            maxLength={32}
            placeholder="+38 (067) 000-00-00"
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="profile-email">E-mail</Label>
          <Input
            id="profile-email"
            type="email"
            value={emailValue}
            maxLength={254}
            placeholder="i.prizvyshche@kpefk.com.ua"
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="profile-links">Соціальні мережі</Label>
          <Textarea
            id="profile-links"
            rows={3}
            value={linksValue}
            placeholder={'https://www.facebook.com/…\nhttps://t.me/…'}
            onChange={(e) => setLinks(e.target.value)}
          />
          <p className="text-muted-foreground text-xs">Одне посилання на рядок, до 10.</p>
          {badLink && <p className="text-destructive text-sm">Посилання має починатися з https://</p>}
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Скасувати
        </Button>
        <Button onClick={handleSave} disabled={save.isPending || !!badLink || links.length > 10}>
          {save.isPending ? 'Збереження…' : 'Зберегти'}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
