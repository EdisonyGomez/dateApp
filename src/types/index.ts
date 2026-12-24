import { Session, User as SupabaseUser } from '@supabase/supabase-js'

export interface User {
  id: string;
  email?: string;
  name: string;
  partnerId?: string;
  createdAt: Date;
  avatar_url?: string | null;
}

export interface DiaryEntry {
  id: string
  userId: string
  date: string
  title: string
  content: string
  /** id del ánimo; ver src/lib/diary/moods.ts */
  mood: string
  isPrivate: boolean
  photos: string[]
  createdAt: string
  updatedAt: Date
  profiles?: {
    id: string
    name: string
    avatar_url?: string | null
  }
}


// Lo que expondrás como pareja al resto de la app
export interface Partner {
  id: string
  name: string
  avatar_url?: string | null
  /** cómo se ve su avatar 3D; se lee con parseLook */
  avatar_look?: unknown
}


export interface AuthContextType {
  user: SupabaseUser | null
  session: Session | null
  partner: Partner | null
  loading: boolean
  signUp: (email: string, password: string, name: string) => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  profile?: Profile | null 
  /** todavía no se sabe quién es la pareja ni cómo se ven los dos */
  coupleLoading: boolean
}

export interface Profile {
  /** el de la app y los avisos; null = nunca se ha elegido, y falta si la base aún no lo guarda */
  language?: string | null;
  dream_destinations: any[];
  relationship_milestones: any[];
  pet_names: any[];
  love_languages: any[];
  future_goals: any[];
  couple_song: string;
  love_story: string;
  anniversaries: {};
  favorite_activities: any[];
  special_places: any[];
  partner_id: string | null
  name: string
  avatar_url?: string | null
  id: string
  birthday?: string
  meet_date?: string
  chinese_day?: string
  profession?: string
  languages?: string[]
  favorite_foods?: string[]
  hobbies?: string[]
  favorite_music?: string
  favorite_songs?: string[]
  favorite_movies?: string[]
  /** idioma que el usuario está practicando ('en' | 'es') — Daily Surprise */
  learning_language?: "en" | "es" | null
  /** tema visual del perfil ('china' | 'colombia' | 'default') */
  profile_theme?: string | null
  /** cómo se ve su avatar 3D; se lee con parseLook */
  avatar_look?: unknown
}


export interface GameQuestion {
  id: string
  question: string
  category: 'deep' | 'fun' | 'memory' | 'future' | 'intimate'
  created_at?: string
  created_by?: string
  is_active?: boolean
}

export interface GameStreak {
  currentStreak: number
  longestStreak: number
  lastPlayedDate: string
  totalQuestionsAnswered: number
}

export interface GameResponse {
  id: string
  question_id: string
  question: string
  answer: string
  date: string
  category: string
  user_id: string
  created_at: string
  is_private: boolean
  profiles: {
    id: string
    name: string
    avatar_url?: string
  }
}

export interface GameReaction {
  id: string
  response_id: string
  user_id: string
  emoji: string
  created_at: string
}

export interface DailyQuestion {
  id: string
  question_id: string
  date: string
  created_at: string
  game_questions: GameQuestion
}

export interface GameStats {
  currentStreak: number
  longestStreak: number
  totalQuestionsAnswered: number
  lastPlayedDate: string
}

export type CategoryColors = Record<GameQuestion['category'], string>
export type CategoryEmojis = Record<GameQuestion['category'], string>

export interface ReactionSummary {
  emoji: string
  count: number
  reacted: boolean
}

// src/types/index.ts (o donde definas tus tipos)
export interface GameResponseReply {
  id: string
  response_id: string
  user_id: string
  content: string
  is_private: boolean
  created_at: string
  // opcional, si sueles “embedear” el perfil del autor:
  profiles?: {
    id: string
    name: string
    avatar_url: string | null
  }
}

export type RepliesByResponseId = Record<string, GameResponseReply[]>
