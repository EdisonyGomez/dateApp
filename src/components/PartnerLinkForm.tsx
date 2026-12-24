// src/components/PartnerLinkForm.tsx
import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthProvider'
import { supabase } from '@/lib/supabase'
import { SupabaseService } from '@/lib/SupabaseService'
import { toast } from 'sonner'
import { Heart, Users } from 'lucide-react'
import { useTexts } from '@/hooks/useLanguage'
import { linkTexts } from './texts'

export const PartnerLinkForm: React.FC = () => {
  const t = useTexts(linkTexts)
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [partnerEmail, setPartnerEmail] = useState('')
  const [loading, setLoading] = useState(false)

  /* ───────────── link partner ───────────── */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!user) {
      toast.error(t.signInFirst)
      return
    }
    if (!partnerEmail.trim()) {
      toast.error(t.emptyEmail)
      return
    }
    if (partnerEmail === user.email) {
      toast.error(t.ownEmail)
      return
    }

    setLoading(true)

    try {
      // busca partner por email
      const { data: partnerProfile, error } = await supabase
        .from('profiles')
        .select('id, partner_id')
        .eq('email', partnerEmail.trim())
        .maybeSingle();           // ← no lanza PGRST116
      if (error || !partnerProfile) {
        toast.error(t.noAccount)
        return
      }
      if (partnerProfile.partner_id && partnerProfile.partner_id !== user.id) {
        toast.error(t.alreadyLinked)
        return
      }

      // establece el vínculo en ambas direcciones
      await SupabaseService.linkPartners(user.id, partnerProfile.id)
      await SupabaseService.linkPartners(partnerProfile.id, user.id)

      toast.success(t.linked)
      setPartnerEmail('')
      // el resto de la app sabe del vínculo por el perfil
      await queryClient.invalidateQueries({ queryKey: ['profile', user.id] })
    } catch (err) {
      console.error(err)
      toast.error(t.failed)
    } finally {
      setLoading(false)
    }
  }

  /* ───────────── UI ───────────── */
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center">
        <div className="flex justify-center mb-2">
          <div className="p-3 bg-pink-100 rounded-full">
            <Users className="h-6 w-6 text-pink-600" />
          </div>
        </div>
        <CardTitle className="text-xl">{t.title}</CardTitle>
        <CardDescription>{t.description}</CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="partner-email">{t.email}</Label>
            <Input
              id="partner-email"
              type="email"
              placeholder={t.emailExample}
              value={partnerEmail}
              onChange={e => setPartnerEmail(e.target.value)}
              required
            />
            <p className="text-xs text-muted-foreground">{t.hint}</p>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            <Heart className="h-4 w-4 mr-2" />
            {loading ? t.linking : t.link}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
