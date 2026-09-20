import type { Note, Tag, NoteInput } from "@/types"
import { httpClient } from "@/lib/http-client"
import { API_CONFIG } from "@/lib/config"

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
      tags: updates.tags ? updates.tags.map(tag => tag.nom) : updates.tags, 
    })
    return normalizeNote(note)
  }

  static async deleteNote(id: string): Promise<void> {
    await httpClient.delete(API_CONFIG.ENDPOINTS.NOTE_BY_ID(id))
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
