"use client"

import type React from "react"
import { useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/contexts/ToastContext"
import { getApiErrorMessage } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { AuthShell, authButtonClass, authInputClass } from "@/components/auth/AuthShell"
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, Trash2 } from "lucide-react"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const { login, user } = useAuth()
  const { addToast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      await login(email, password)

      addToast({
        type: "reussi",
        message: "Connexion réussie ! Redirection en cours...",
      })
    } catch (error) {
      addToast({
        type: "erreur",
        message: getApiErrorMessage(error as any, "Erreur de connexion"),
      })
    } finally {
      setLoading(false)
    }
  }

  const clearStorage = () => {
    localStorage.clear()
    sessionStorage.clear()
    addToast({
      type: "info",
      message: "Stockage vidé, page rechargée.",
    })
    setTimeout(() => {
      window.location.reload()
    }, 1000)
  }

  return (
    <AuthShell
      mode="login"
      title={
        <>
          Bon <em>retour.</em>
        </>
      }
      subtitle="Connectez-vous pour retrouver vos notes là où vous les avez laissées."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email" className="text-[13px] font-medium text-zinc-700">
            Email
          </Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@exemple.com"
              className={authInputClass}
              required
              disabled={loading}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" className="text-[13px] font-medium text-zinc-700">
            Mot de passe
          </Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className={`${authInputClass} pr-11`}
              required
              disabled={loading}
            />
            <button
              type="button"
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
              onClick={() => setShowPassword(!showPassword)}
              disabled={loading}
              aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <Button type="submit" className={`${authButtonClass} mt-2`} disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Connexion…
            </>
          ) : (
            <>
              Se connecter
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </Button>
      </form>

      {user && (
        <div className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
          <p className="mb-2 text-sm text-emerald-700">
            Connexion réussie ! Si la redirection ne fonctionne pas :
          </p>
          <Button
            onClick={() => (window.location.href = "/dashboard")}
            className="w-full rounded-lg"
            variant="outline"
          >
            Aller au tableau de bord
          </Button>
        </div>
      )}

      {process.env.NODE_ENV === "development" && (
        <div className="mt-6 flex justify-center border-t border-zinc-100 pt-4">
          <Button
            onClick={clearStorage}
            variant="ghost"
            size="sm"
            className="text-zinc-400 hover:text-zinc-900"
          >
            <Trash2 className="h-4 w-4" />
            Vider le cache (Debug)
          </Button>
        </div>
      )}
    </AuthShell>
  )
}
