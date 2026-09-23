import type { Note } from "@/types"
import { httpClient } from "@/lib/http-client"
import { API_CONFIG } from "@/lib/config"
import { normalizeNote } from "@/services/notes.service"

export interface ShareResult {
  message: string
  success: boolean
}

export interface PublicLinkResult {
  public_token: string
  public_url: string
  message: string
}

export interface NoteShare {
  email: string
  user_id: number
  shared_at: string
  permission: "read" | "write"
  status: string
}

function toShareResult(response: any, fallbackMessage: string): ShareResult {
  return {
    message: response?.message || fallbackMessage,
    success: response?.status === "success",
  }
}

export class SharingService {
  static async shareNoteWithUser(noteId: string, userEmail: string, permission: "read" | "write" = "read"): Promise<ShareResult> {
    const endpoint = `${API_CONFIG.ENDPOINTS.SHARE_NOTE(noteId, userEmail)}?permission=${permission}`
    const response = await httpClient.post<any>(endpoint)
    return toShareResult(response, "Note partagée avec succès")
  }

  static async unshareNoteWithUser(noteId: string, userEmail: string): Promise<ShareResult> {
    const response = await httpClient.delete<any>(API_CONFIG.ENDPOINTS.UNSHARE_NOTE(noteId, userEmail))
    return toShareResult(response, "Partage supprimé avec succès")
  }

  static async getSharedWithMe(skip = 0, limit = 20): Promise<Note[]> {
    const notes = await httpClient.get<any[]>(`${API_CONFIG.ENDPOINTS.SHARED_WITH_ME}?skip=${skip}&limit=${limit}`)
    return notes.map(normalizeNote)
  }

  static async getNoteShares(noteId: string): Promise<NoteShare[]> {
    const response = await httpClient.get<any>(API_CONFIG.ENDPOINTS.NOTE_SHARES(noteId))
    const shares = response?.data?.shares || []
    return shares.map((share: any) => ({
      email: share.email,
      user_id: share.user_id,
      shared_at: share.shared_at,
      permission: (share.permission === "write" ? "write" : "read") as NoteShare["permission"],
      status: share.status || "active",
    }))
  }

  static async createPublicLink(noteId: string): Promise<PublicLinkResult> {
    const response = await httpClient.post<any>(API_CONFIG.ENDPOINTS.CREATE_PUBLIC_LINK(noteId))
    return {
      public_token: response?.data?.token || "",
      public_url: response?.data?.public_url || "",
      message: response?.message || "Lien public créé avec succès",
    }
  }

  static async revokePublicLink(noteId: string): Promise<ShareResult> {
    const response = await httpClient.delete<any>(API_CONFIG.ENDPOINTS.REVOKE_PUBLIC_LINK(noteId))
    return toShareResult(response, "Lien public révoqué avec succès")
  }

  static async getPublicNote(token: string): Promise<Note> {
    const note = await httpClient.get<any>(API_CONFIG.ENDPOINTS.PUBLIC_NOTE(token))
    return normalizeNote(note)
  }
}