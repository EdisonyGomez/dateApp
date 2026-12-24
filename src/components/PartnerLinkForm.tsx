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

export const PartnerLinkForm: React.FC = () => {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [partnerEmail, setPartnerEmail] = useState('')
  const [loading, setLoading] = useState(false)

  /* ───────────── link partner ───────────── */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!user) {
      toast.error('Entra a tu cuenta primero')
      return
    }
    if (!partnerEmail.trim()) {
      toast.error('Escribe el correo de tu pareja')
      return
    }
    if (partnerEmail === user.email) {
      toast.error('Ese es tu propio correo. Escribe el de tu pareja.')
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
        toast.error('No hay una cuenta con ese correo. Tu pareja debe registrarse primero.')
        return
      }
      if (partnerProfile.partner_id && partnerProfile.partner_id !== user.id) {
        toast.error('Esa cuenta ya está vinculada con otra persona')
        return
      }

      // establece el vínculo en ambas direcciones
      await SupabaseService.linkPartners(user.id, partnerProfile.id)
      await SupabaseService.linkPartners(partnerProfile.id, user.id)

      toast.success('Pareja vinculada 💕')
      setPartnerEmail('')
      // el resto de la app sabe del vínculo por el perfil
      await queryClient.invalidateQueries({ queryKey: ['profile', user.id] })
    } catch (err) {
      console.error(err)
      toast.error('No se pudo vincular. Revisa tu conexión e inténtalo de nuevo.')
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
        <CardTitle className="text-xl">Vincula a tu pareja</CardTitle>
        <CardDescription>Así leen las cartas del otro y sus avatares viven juntos</CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="partner-email">Correo de tu pareja</Label>
            <Input
              id="partner-email"
              type="email"
              placeholder="nombre@correo.com"
              value={partnerEmail}
              onChange={e => setPartnerEmail(e.target.value)}
              required
            />
            <p className="text-xs text-muted-foreground">Tu pareja ya debe tener una cuenta en el diario</p>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            <Heart className="h-4 w-4 mr-2" />
            {loading ? 'Vinculando…' : 'Vincular'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
