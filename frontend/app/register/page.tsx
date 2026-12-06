"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { AuthService } from "@/services/auth.service"
import { useToast } from "@/contexts/ToastContext"
import { getApiErrorMessage } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Search,
  Share2,
  ShieldCheck,
  StickyNote,
  UserPlus,
} from "lucide-react"

const FEATURES = [
  {
    icon: StickyNote,
    title: "Notes illimitées",
    description: "Créez et organisez toutes vos idées avec l'éditeur Markdown",
  },
  {
    icon: Share2,
    title: "Partage en un clic",
    description: "Partagez vos notes avec permissions de lecture ou d'écriture",
  },
  {
    icon: Search,
    title: "Recherche intelligente",
    description: "Retrouvez vos notes par mot-clé, tags ou visibilité",
  },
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (formData.password.length < 8) {
      addToast({
        type: "erreur",
        message: "Le mot de passe doit contenir au moins 8 caractères",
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
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-2">
      {/* ===== Panneau gauche : marque ===== */}
      <div className="relative hidden overflow-hidden bg-slate-950 lg:flex lg:flex-col lg:justify-between p-12 xl:p-16">
        {/* Décors */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-indigo-600/30 blur-3xl" />
          <div className="absolute bottom-0 -left-24 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(99,102,241,0.12),transparent_55%)]" />
        </div>

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20 backdrop-blur">
            <StickyNote className="h-6 w-6 text-white" />
          </div>
          <span className="text-xl font-semibold tracking-tight text-white">
            Notes App
          </span>
        </div>

        <div className="relative max-w-md">
          <h1 className="text-4xl xl:text-5xl font-bold leading-tight tracking-tight text-white">
            Vos notes,
            <br />
            <span className="bg-gradient-to-r from-indigo-300 via-blue-300 to-sky-400 bg-clip-text text-transparent">
              organisées autrement.
            </span>
          </h1>
          <p className="mt-6 text-lg text-slate-300">
            Rejoignez Notes App et centralisez toutes vos idées au même endroit.
          </p>

          <ul className="mt-10 space-y-5">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex items-start gap-4">
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15">
                  <Icon className="h-5 w-5 text-blue-300" />
                </div>
                <div>
                  <p className="font-medium text-white">{title}</p>
                  <p className="text-sm text-slate-400">{description}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex items-center gap-2 text-sm text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Vos données sont sécurisées et privées
          </div>
        </div>

        <p className="relative text-sm text-slate-500">
          © 2026 Notes App — Tous droits réservés
        </p>
      </div>

      {/* ===== Panneau droit : formulaire ===== */}
      <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-12 sm:px-8 lg:min-h-0">
        <div className="w-full max-w-md">
          {/* Logo mobile */}
          <div className="mb-10 flex flex-col items-center lg:hidden">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 shadow-lg">
              <StickyNote className="h-7 w-7 text-white" />
            </div>
            <span className="mt-3 text-lg font-semibold tracking-tight">
              Notes App
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-950">
              <UserPlus className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-gray-900">
                Créer un compte
              </h2>
              <p className="text-sm text-muted-foreground">
                Quelques secondes suffisent
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium">
                Email *
              </Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                  placeholder="votre@email.com"
                  className="h-12 rounded-lg pl-10 bg-background focus-visible:ring-2"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium">
                Mot de passe *
              </Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={(e) => handleChange("password", e.target.value)}
                  placeholder="Au moins 8 caractères"
                  className="h-12 rounded-lg pl-10 pr-12 bg-background focus-visible:ring-2"
                  required
                  disabled={loading}
                  minLength={8}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1/2 h-10 w-10 -translate-y-1/2 text-muted-foreground hover:bg-transparent hover:text-foreground"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  <span className="sr-only">
                    {showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                  </span>
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Doit contenir au moins 8 caractères
              </p>
            </div>

            <Button
              type="submit"
              className="w-full h-12 rounded-lg bg-slate-950 text-white hover:bg-slate-800 shadow-lg shadow-slate-950/10"
              disabled={loading}
            >
              {loading ? (
                "Création du compte..."
              ) : (
                <>
                  Créer mon compte
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <div className="mt-8 flex items-center gap-3 text-sm text-muted-foreground">
            <div className="h-px flex-1 bg-gray-100" />
            ou
            <div className="h-px flex-1 bg-gray-100" />
          </div>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Vous avez déjà un compte ?{" "}
            <Link
              href="/login"
              className="font-semibold text-gray-900 underline-offset-4 hover:underline"
            >
              Se connecter
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}