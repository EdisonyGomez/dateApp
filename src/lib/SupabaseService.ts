// src/lib/SupabaseService.ts
import { DiaryEntry, User } from '@/types'
import { supabase } from './supabase'
import { compressPhoto } from './compressPhoto'
import { DIARY_PHOTOS_BUCKET, toPhotoPath } from './diaryPhotos'


// Ordena la pareja de forma estable para unicidad (a < b)
function sortPair(a: string, b: string): { user_a: string; user_b: string } {
  return a < b ? { user_a: a, user_b: b } : { user_a: b, user_b: a }
}

export class SupabaseService {
  /* ──────────────── AUTH / PERFILES ──────────────── */
  static async signUp(email: string, password: string, name: string) {
    const { data: auth, error } = await supabase.auth.signUp({ email, password })
    if (error) throw error
    // crea perfil
    await supabase.from('profiles').insert({
      id: auth.user.id,
      email,
      name
    })
    return auth.user
  }

  static async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return data.user
  }

  static async linkPartners(userId: string, partnerId: string) {
    const { error } = await supabase
      .from('profiles')
      .update({ partner_id: partnerId })
      .eq('id', userId)
    if (error) throw error
  }

  /* ──────────────── ENTRADAS DIARIO ──────────────── */
  /* ─────── crear entrada ─────── */
  static async createDiaryEntry(entry: Omit<DiaryEntry, 'id' | 'createdAt' | 'updatedAt'>) {
    const { userId, isPrivate, ...rest } = entry
    const insertData = {
      user_id: userId,
      is_private: isPrivate,
      ...rest
    }
    const { data, error } = await supabase
      .from('diary_entries')
      .insert(insertData)
      .select()
      .single()
    if (error) throw error
    return SupabaseService.toCamel(data)
  }

  /* ─────── actualizar entrada ─────── */
  static async updateDiaryEntry(id: string, updates: Partial<DiaryEntry>) {
    const snakeUpdates: any = {}
    if (updates.isPrivate !== undefined) snakeUpdates.is_private = updates.isPrivate
    if (updates.title) snakeUpdates.title = updates.title
    if (updates.content) snakeUpdates.content = updates.content
    if (updates.date) snakeUpdates.date = updates.date
    if (updates.mood) snakeUpdates.mood = updates.mood
    if (updates.photos) snakeUpdates.photos = updates.photos

    // fotos actuales, para borrar los archivos que la edición haya quitado
    let previousPhotos: string[] = []
    if (updates.photos) {
      const { data: current } = await supabase
        .from('diary_entries')
        .select('photos')
        .eq('id', id)
        .maybeSingle()
      previousPhotos = current?.photos ?? []
    }

    const { data, error } = await supabase
      .from('diary_entries')
      .update(snakeUpdates)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error

    const kept = new Set((updates.photos ?? []).map(toPhotoPath))
    await SupabaseService.removePhotos(previousPhotos.filter(ref => !kept.has(toPhotoPath(ref))))
    return SupabaseService.toCamel(data)
  }


  static async deleteDiaryEntry(id: string) {
    const { data, error } = await supabase
      .from('diary_entries')
      .delete()
      .eq('id', id)
      .select('photos')
    if (error) throw error
    // con RLS, borrar sin permiso no da error: simplemente no borra nada
    if (!data?.length) throw new Error('Entry was not deleted')

    await SupabaseService.removePhotos(data[0].photos ?? [])
  }

  /* ─────── obtener entradas ─────── */
  static async getDiaryEntries(userId: string, partnerId?: string) {
    const { data, error } = await supabase
      .from('diary_entries')
      .select(`
      id,
      content,
      date,
      mood,
      title,
      created_at,
      updated_at,
      is_private,
      user_id,
      photos,
      profiles (
        id,
        name,
        avatar_url
      )
    `)
      .or(`user_id.eq.${userId},user_id.eq.${partnerId ?? '00000000-0000-0000-0000-000000000000'}`)
      .order('date', { ascending: false });

    if (error) throw error;
    return data.map(SupabaseService.toCamel);
  }

  /* ──────────────── FOTOS ──────────────── */
  /** Comprime y sube una foto; devuelve su ruta en el bucket (para mostrarla: usePhotoUrls). */
  static async uploadPhoto(original: File, userId: string) {
    const file = await compressPhoto(original)
    const ext = file.name.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase() ?? 'jpg'
    const path = `${userId}/${crypto.randomUUID()}.${ext}`

    const { error } = await supabase
      .storage
      .from(DIARY_PHOTOS_BUCKET)
      // nombre único → el contenido nunca cambia y se puede cachear un año
      .upload(path, file, { cacheControl: '31536000' })

    if (error) throw error
    return path
  }

  /** Borra los archivos de esas fotos. No lanza: un huérfano no debe romper la acción principal. */
  static async removePhotos(refs: string[]) {
    const paths = refs.map(toPhotoPath).filter((path): path is string => path !== null)
    if (paths.length === 0) return
    const { error } = await supabase.storage.from(DIARY_PHOTOS_BUCKET).remove(paths)
    if (error) console.error('Error removing photos:', error)
  }

  /* ─────── util: snake → camel ─────── */
  private static toCamel(row: any): DiaryEntry {
    return {
      ...row,
      userId: row.user_id,
      isPrivate: row.is_private
    }
  }


      // ===== Couple Media =====

  static async getCoupleMedia(userId: string, otherId: string) {
    const { user_a, user_b } = sortPair(userId, otherId)

    const { data, error } = await supabase
      .from('couple_media')
      .select('*')
      .eq('user_a', user_a)
      .eq('user_b', user_b)
      .order('created_at', { ascending: false })

    if (error) throw error

    return (data ?? []).map((row: any) => ({
      id: row.id,
      userA: row.user_a,
      userB: row.user_b,
      title: row.title,
      ratingA: row.rating_a,
      ratingB: row.rating_b,
      createdBy: row.created_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }))
  }

  static async addCoupleMedia(params: { userId: string; otherId: string; title: string; myRating?: number | null }) {
    const { user_a, user_b } = sortPair(params.userId, params.otherId)
    const isA = params.userId === user_a

    const payload: any = {
      user_a,
      user_b,
      title: params.title.trim(),
      created_by: params.userId,
      rating_a: isA ? (params.myRating ?? null) : null,
      rating_b: !isA ? (params.myRating ?? null) : null,
    }

    const { data, error } = await supabase
      .from('couple_media')
      .upsert(payload, {
        onConflict: 'user_a,user_b,title',
        ignoreDuplicates: false,
      })
      .select('*')
      .single()

    if (error) throw error

    return {
      id: data.id,
      userA: data.user_a,
      userB: data.user_b,
      title: data.title,
      ratingA: data.rating_a,
      ratingB: data.rating_b,
      createdBy: data.created_by,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    }
  }

  static async rateCoupleMedia(params: { id: string; userId: string; rating: number }) {
    // Primero identificamos si el usuario es A o B
    const { data: row, error: errGet } = await supabase
      .from('couple_media')
      .select('id, user_a, user_b')
      .eq('id', params.id)
      .single()

    if (errGet) throw errGet

    const isA = params.userId === row.user_a
    const updatePayload: any = isA ? { rating_a: params.rating } : { rating_b: params.rating }

    const { error } = await supabase
      .from('couple_media')
      .update(updatePayload)
      .eq('id', params.id)

    if (error) throw error
  }


  
}
