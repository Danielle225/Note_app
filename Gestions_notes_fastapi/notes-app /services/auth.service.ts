import type { User, LoginResponse, UpdateProfileData } from "@/types"
import { httpClient } from "@/lib/http-client"
import { API_CONFIG } from "@/lib/config"
import { AuthStorage } from "@/lib/auth-storage"

export class AuthService {
  static async register(userData: {
    email: string
    mot_de_passe: string
  }): Promise<{ message: string }> {
    return httpClient.post<{ message: string }>(API_CONFIG.ENDPOINTS.REGISTER, userData)
  }

  static async login(email: string, mot_de_passe: string): Promise<LoginResponse> {
    try {
      // Revenir au JSON car FastAPI l'attend probablement
      const response = await httpClient.post<any>(API_CONFIG.ENDPOINTS.LOGIN, {
        email,
        mot_de_passe,
      })

      // Stocker le token et les données utilisateur
      if (response.access_token) {
        AuthStorage.setToken(response.access_token)
      }
      
      if (response.refresh_token) {
        AuthStorage.setRefreshToken(response.refresh_token)
      }

      const user: User = {
        id: String(response.user?.id ?? Date.now()),
        email: String(response.user?.email ?? email),
      }

      AuthStorage.setUser(user)

      return {
        user,
        token: response.access_token,
        refreshToken: response.refresh_token,
      }
    } catch (error) {
      throw error
    }
  }

  static async logout(): Promise<void> {
    try {
      await httpClient.post(API_CONFIG.ENDPOINTS.LOGOUT)
    } catch (error) {
      console.warn("Erreur lors de la déconnexion côté serveur:", error)
    } finally {
      AuthStorage.clearAll()
    }
  }

  static async getProfile(): Promise<User> {
    const data = await httpClient.get<any>(API_CONFIG.ENDPOINTS.ME)
    return {
      id: String(data.id),
      email: data.email,
      date_creation: data.date_creation,
      est_actif: data.est_actif,
    }
  }

  static async updateProfile(data: UpdateProfileData): Promise<User> {
    const response = await httpClient.put<any>(API_CONFIG.ENDPOINTS.ME, {
      email: data.email,
      mot_de_passe: data.mot_de_passe,
      mot_de_passe_actuel: data.mot_de_passe_actuel,
    })
    return {
      id: String(response?.user?.id ?? AuthStorage.getUser()?.id ?? Date.now()),
      email: response?.user?.email ?? data.email ?? AuthStorage.getUser()?.email,
      date_creation: response?.user?.date_creation,
      est_actif: response?.user?.est_actif,
    }
  }

 
}
