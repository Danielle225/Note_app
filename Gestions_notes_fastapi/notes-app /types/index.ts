export interface User {
  id: string
  email: string
  date_creation?: string
  est_actif?: boolean
}

export interface RegisterData {
  email: string
  mot_de_passe: string
}

export interface LoginData {
  email: string
  mot_de_passe: string
}

export interface LoginResponse {
  user: User
  token: string
  refreshToken?: string
}

export interface AuthContextType {
  user: User | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  loading: boolean
  setCurrentUser?: (user: User) => void
}
export interface Tag{
    id: string
    nom: string
}
// Types pour les notes
export interface Note {
  id: string
  titre: string
  contenu: string
  visibilite: "prive" | "partage" | "public"
  tags: Tag[]
  owner_id?: string
  public_token?: string
  epingle?: boolean
  date_creation: string
  date_modification?: string
}

export type NoteInput = Omit<Note, "id" | "date_creation" | "date_modification" | "owner_id">

export interface NoteVersion {
  id: string
  note_id: string
  titre: string
  contenu: string
  visibilite: Note["visibilite"]
  date_version: string
}

export interface TrashedNote extends Note {
  date_suppression?: string
}

export interface UpdateProfileData {
  email?: string
  mot_de_passe?: string
  mot_de_passe_actuel?: string
}

export interface NotesFilters {
  search: string
  visibilite: "all" | "prive" | "partage" | "public"
  tags: Tag[]
}

// Types pour les erreurs API
export interface ApiError {
  message: string
  status: number
  code?: string  
  errors?: Record<string, string[]>
  response?: {
    data: any
    status: number
    statusText: string
  }
  data?: {
    note_id?: number
    owner_id?: number
    email?: string
    target_email?: string
    action?: string
    error_details?: string
    [key: string]: any
  }
}



// Types pour les toasts
export interface Toast {
  id?: string
  type: "reussi" | "erreur" | "avertissement" | "info"
  message: string
  duration?: number
}

export interface ToastContextType {
  toasts: Toast[]
  addToast: (toast: Omit<Toast, "id">) => void
  removeToast: (id: string) => void
}
