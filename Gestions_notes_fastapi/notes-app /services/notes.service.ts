import type { Note, Tag, NoteInput, NoteVersion } from "@/types"
import { httpClient } from "@/lib/http-client"
import { API_CONFIG } from "@/lib/config"
import { AuthStorage } from "@/lib/auth-storage"

function normalizeTag(tag: any): Tag {
  return { id: String(tag.id), nom: tag.nom }
}

export function normalizeNote(note: any): Note {
  return {
    id: String(note.id),
    titre: note.titre,
    contenu: note.contenu,
    visibilite: note.visibilite as Note["visibilite"],
    tags: Array.isArray(note.tags) ? note.tags.map(normalizeTag) : [],
    owner_id: note.owner_id != null ? String(note.owner_id) : undefined,
    public_token: note.token_publique ?? undefined,
    epingle: !!note.epingle,
    date_creation: note.date_creation,
    date_modification: note.date_modification,
  }
}

export class NotesService {
  static async getAllNotes(): Promise<Note[]> {
    const notes = await httpClient.get<any[]>(API_CONFIG.ENDPOINTS.NOTES)
    return notes.map(normalizeNote)
  }

  static async getNoteById(id: string): Promise<Note> {
    const note = await httpClient.get<any>(API_CONFIG.ENDPOINTS.NOTE_BY_ID(id))
    return normalizeNote(note)
  }

  static async createNote(noteData: NoteInput): Promise<Note> {
    const note = await httpClient.post<any>(API_CONFIG.ENDPOINTS.NOTES, {
      titre: noteData.titre,
      contenu: noteData.contenu,
      visibilite: noteData.visibilite,
      tags: noteData.tags,
    })
    return normalizeNote(note)
  }

  static async updateNote(id: string, updates: Partial<Note>): Promise<Note> {
    const note = await httpClient.put<any>(API_CONFIG.ENDPOINTS.NOTE_BY_ID(id), {
      titre: updates.titre,
      contenu: updates.contenu,
      visibilite: updates.visibilite,
      epingle: updates.epingle,
      tags: updates.tags ? updates.tags.map(tag => tag.nom) : updates.tags, 
    })
    return normalizeNote(note)
  }

  static async deleteNote(id: string): Promise<void> {
    await httpClient.delete(API_CONFIG.ENDPOINTS.NOTE_BY_ID(id))
  }

  static async getTrashedNotes(): Promise<Note[]> {
    const notes = await httpClient.get<any[]>(API_CONFIG.ENDPOINTS.TRASH)
    return notes.map(normalizeNote)
  }

  static async restoreNote(id: string): Promise<Note> {
    const note = await httpClient.post<any>(API_CONFIG.ENDPOINTS.RESTORE(id))
    return normalizeNote(note)
  }

  static async deleteNotePermanent(id: string): Promise<void> {
    await httpClient.delete(API_CONFIG.ENDPOINTS.DELETE_PERMANENT(id))
  }

  static async getNoteVersions(id: string): Promise<NoteVersion[]> {
    const versions = await httpClient.get<any[]>(API_CONFIG.ENDPOINTS.NOTE_VERSIONS(id))
    return versions.map((version: any) => ({
      id: String(version.id),
      note_id: String(version.note_id),
      titre: version.titre,
      contenu: version.contenu ?? "",
      visibilite: (version.visibilite || "prive") as Note["visibilite"],
      date_version: version.date_version,
    }))
  }

  static async restoreVersion(id: string, versionId: string): Promise<Note> {
    const note = await httpClient.post<any>(API_CONFIG.ENDPOINTS.RESTORE_VERSION(id, versionId))
    return normalizeNote(note)
  }

  static async exportNote(id: string, titre: string): Promise<void> {
    const baseURL = API_CONFIG.BASE_URL
    const token = typeof window !== "undefined" ? AuthStorage.getToken() : null

    const response = await fetch(`${baseURL}${API_CONFIG.ENDPOINTS.EXPORT_NOTE(id)}`, {
      method: "GET",
      headers: {
        Accept: "text/markdown",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })

    if (!response.ok) {
      const data = await response.json().catch(() => null)
      throw {
        response: {
          data,
          status: response.status,
          statusText: response.statusText,
        },
        message: `Erreur HTTP ${response.status}`,
      }
    }

    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    const safeTitle = titre.replace(/[^a-zA-Z0-9 _-]/g, "").trim() || "note"
    link.download = `${safeTitle.slice(0, 50)}.md`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  static async searchNotes(query: string, skip = 0, limit = 10): Promise<Note[]> {
    const notes = await httpClient.get<any[]>(`${API_CONFIG.ENDPOINTS.SEARCH_NOTES}?query=${encodeURIComponent(query)}&skip=${skip}&limit=${limit}`)
    return notes.map(normalizeNote)
  }

  static async searchByTag(tag: string): Promise<Note[]> {
    const notes = await httpClient.get<any[]>(API_CONFIG.ENDPOINTS.FILTER_BY_TAG(encodeURIComponent(tag)))
    return notes.map(normalizeNote)
  }
}
