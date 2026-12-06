"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { Navbar } from "@/components/Navbar"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, Mail, Save, User as UserIcon, Calendar } from "lucide-react"
import { AuthService } from "@/services/auth.service"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/contexts/ToastContext"
import { getApiErrorMessage } from "@/lib/utils"
import { formatDate } from "@/lib/utils"

export default function ProfilePage() {
  const { user, setCurrentUser } = useAuth()
  const { addToast } = useToast()

  const [email, setEmail] = useState("")
  const [motDePasseActuel, setMotDePasseActuel] = useState("")
  const [nouveauMotDePasse, setNouveauMotDePasse] = useState("")
  const [confirmationMotDePasse, setConfirmationMotDePasse] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const profile = await AuthService.getProfile()
        setEmail(profile.email)
        if (setCurrentUser) setCurrentUser(profile)
      } catch (error) {
        addToast({
          type: "erreur",
          message: getApiErrorMessage(error, "Erreur lors du chargement du profil"),
        })
      } finally {
        setLoaded(true)
      }
    }
    if (user) loadProfile()
    else setLoaded(true)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (nouveauMotDePasse && nouveauMotDePasse !== confirmationMotDePasse) {
      addToast({
        type: "erreur",
        message: "Les mots de passe ne correspondent pas",
      })
      return
    }

    if ((nouveauMotDePasse || !motDePasseActuel) && !motDePasseActuel) {
      addToast({
        type: "erreur",
        message: "Veuillez saisir votre mot de passe actuel pour modifier le profil",
      })
      return
    }

    setIsSaving(true)
    try {
      const payload: Parameters<typeof AuthService.updateProfile>[0] = {
        email,
      }
      if (motDePasseActuel) payload.mot_de_passe_actuel = motDePasseActuel
      if (nouveauMotDePasse) payload.mot_de_passe = nouveauMotDePasse

      const updated = await AuthService.updateProfile(payload)
      if (setCurrentUser) setCurrentUser(updated)
      setMotDePasseActuel("")
      setNouveauMotDePasse("")
      setConfirmationMotDePasse("")
      addToast({
        type: "reussi",
        message: "Profil mis à jour avec succès",
      })
    } catch (error) {
      addToast({
        type: "erreur",
        message: getApiErrorMessage(error, "Erreur lors de la mise à jour du profil"),
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <Navbar />

        <main className="max-w-2xl mx-auto px-4 py-8">
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Mon profil</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Gérez vos informations personnelles et votre mot de passe
              </p>
            </div>

            {!loaded ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
              </div>
            ) : (
              <Card className="dark:border-gray-800 dark:bg-gray-900">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
                      <UserIcon className="h-6 w-6 text-gray-600 dark:text-gray-300" />
                    </div>
                    <div>
                      <CardTitle className="dark:text-gray-100">{email || "—"}</CardTitle>
                      <CardDescription className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        Membre depuis {user?.date_creation ? formatDate(user.date_creation) : "—"}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>

                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="email">Adresse e-mail</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          id="email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="pl-10 dark:bg-gray-800 dark:border-gray-700"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="mot_de_passe_actuel">Mot de passe actuel</Label>
                      <Input
                        id="mot_de_passe_actuel"
                        type="password"
                        value={motDePasseActuel}
                        onChange={(e) => setMotDePasseActuel(e.target.value)}
                        placeholder="Requis pour toute modification"
                        className="dark:bg-gray-800 dark:border-gray-700"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="nouveau_mot_de_passe">Nouveau mot de passe</Label>
                      <Input
                        id="nouveau_mot_de_passe"
                        type="password"
                        value={nouveauMotDePasse}
                        onChange={(e) => setNouveauMotDePasse(e.target.value)}
                        placeholder="Laisser vide pour ne pas changer"
                        className="dark:bg-gray-800 dark:border-gray-700"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="confirmation_mot_de_passe">Confirmer le nouveau mot de passe</Label>
                      <Input
                        id="confirmation_mot_de_passe"
                        type="password"
                        value={confirmationMotDePasse}
                        onChange={(e) => setConfirmationMotDePasse(e.target.value)}
                        placeholder="Confirmer le nouveau mot de passe"
                        className="dark:bg-gray-800 dark:border-gray-700"
                      />
                    </div>

                    <Button type="submit" disabled={isSaving} className="w-full">
                      {isSaving ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Save className="h-4 w-4 mr-2" />
                      )}
                      Enregistrer les modifications
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}
          </div>
        </main>
      </div>
    </ProtectedRoute>
  )
}