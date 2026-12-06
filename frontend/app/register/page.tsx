"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { AuthService } from "@/services/auth.service"
import { useToast } from "@/contexts/ToastContext"
import { cn, getApiErrorMessage } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { AuthShell, authButtonClass, authInputClass } from "@/components/auth/AuthShell"
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react"

const MIN_PASSWORD_LENGTH = 8

/** Score 0–4 : longueur, majuscule, chiffre, caractère spécial */
function passwordScore(password: string): number {
  if (!password) return 0
  let score = password.length >= MIN_PASSWORD_LENGTH ? 1 : 0
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++
  if (/\d/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++
  return score
}

const STRENGTH = [
  { label: "Trop court", color: "bg-rose-400", text: "text-rose-600" },
  { label: "Faible", color: "bg-orange-400", text: "text-orange-600" },
  { label: "Correct", color: "bg-amber-400", text: "text-amber-700" },
  { label: "Bon", color: "bg-lime-500", text: "text-lime-700" },
  { label: "Excellent", color: "bg-emerald-500", text: "text-emerald-700" },
]

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const { addToast } = useToast()
  const router = useRouter()

  const score = passwordScore(formData.password)
  const strength = STRENGTH[score]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (formData.password.length < MIN_PASSWORD_LENGTH) {
      addToast({
        type: "erreur",
        message: `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères`,
      })
      return
    }

    setLoading(true)

    try {
      await AuthService.register({
        email: formData.email,
        mot_de_passe: formData.password,
      })

      addToast({
        type: "reussi",
        message: "Compte créé avec succès ! Vous pouvez maintenant vous connecter.",
      })

      router.push("/login")
    } catch (error) {
      addToast({
        type: "erreur",
        message: getApiErrorMessage(error as any, "Erreur lors de la création du compte"),
      })
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  return (
    <AuthShell
      mode="register"
      title={
        <>
          Créez votre <em>espace.</em>
        </>
      }
      subtitle="Gratuit, sans engagement. Quelques secondes suffisent."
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
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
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
              autoComplete="new-password"
              value={formData.password}
              onChange={(e) => handleChange("password", e.target.value)}
              placeholder={`${MIN_PASSWORD_LENGTH} caractères minimum`}
              className={`${authInputClass} pr-11`}
              required
              minLength={MIN_PASSWORD_LENGTH}
              disabled={loading}
              aria-describedby="password-strength"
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

          {/* Indicateur de robustesse */}
          <div id="password-strength" className="pt-1" aria-live="polite">
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4].map((step) => (
                <span
                  key={step}
                  className={cn(
                    "h-1 rounded-full transition-colors duration-300",
                    formData.password && score >= step ? strength.color : "bg-zinc-200"
                  )}
                />
              ))}
            </div>
            <p className="mt-1.5 text-xs text-zinc-500">
              {formData.password ? (
                <>
                  Robustesse : <span className={cn("font-medium", strength.text)}>{strength.label}</span>
                </>
              ) : (
                "Mélangez majuscules, chiffres et symboles pour un mot de passe solide."
              )}
            </p>
          </div>
        </div>

        <Button type="submit" className={`${authButtonClass} mt-2`} disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Création du compte…
            </>
          ) : (
            <>
              Créer mon compte
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </Button>
      </form>
    </AuthShell>
  )
}
