import type React from "react"
import Link from "next/link"
import { Check, Globe, Lock, StickyNote } from "lucide-react"
import { cn } from "@/lib/utils"
import { displayFont } from "@/lib/fonts"

interface AuthShellProps {
  mode: "login" | "register"
  title: React.ReactNode
  subtitle: string
  children: React.ReactNode
}

/** Classes partagées par les champs des formulaires d'authentification */
export const authInputClass =
  "h-11 rounded-xl border-zinc-200 bg-zinc-50/70 pl-10 text-zinc-900 placeholder:text-zinc-400 transition-colors focus-visible:border-zinc-900 focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-amber-300/40 focus-visible:ring-offset-0"

export const authButtonClass =
  "group h-11 w-full rounded-xl bg-zinc-900 text-white shadow-[0_8px_20px_-8px_rgba(24,24,27,0.6)] transition-all hover:bg-zinc-800 hover:shadow-[0_10px_24px_-8px_rgba(24,24,27,0.7)] active:scale-[0.99]"

export function AuthShell({ mode, title, subtitle, children }: AuthShellProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#F6F5F1] text-zinc-900">
      {/* Grille de points façon carnet */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(#d4d1c8_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_85%)]"
      />

      {/* En-tête */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 shadow-sm">
            <StickyNote className="h-[18px] w-[18px] text-amber-300" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight">Notes App</span>
        </Link>
        <p className="text-sm text-zinc-500">
          <span className="hidden sm:inline">
            {mode === "login" ? "Pas encore de compte ?" : "Déjà inscrit ?"}{" "}
          </span>
          <Link
            href={mode === "login" ? "/register" : "/login"}
            className="font-medium text-zinc-900 underline decoration-amber-400 decoration-2 underline-offset-4 hover:decoration-zinc-900"
          >
            {mode === "login" ? "Créer un compte" : "Se connecter"}
          </Link>
        </p>
      </header>

      <main className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-6 pb-16 pt-4 lg:min-h-[calc(100vh-88px)] lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pb-12">
        {/* ===== Colonne gauche : accroche + bureau de notes ===== */}
        <section className="hidden lg:block">
          <span className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white/70 px-3 py-1 text-xs font-medium text-zinc-600 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Markdown · Tags · Partage · Historique
          </span>

          <h1
            className={cn(
              displayFont.className,
              "mt-6 text-[64px] leading-[0.95] tracking-tight text-zinc-900 xl:text-[76px]"
            )}
          >
            Vos idées méritent
            <br />
            une <em className="text-amber-600">belle</em> page.
          </h1>
          <p className="mt-5 max-w-md text-[17px] leading-relaxed text-zinc-600">
            Écrivez en Markdown, classez avec des tags et partagez d&apos;un simple
            lien. Tout reste au même endroit.
          </p>

          <DeskOfNotes />
        </section>

        {/* ===== Colonne droite : formulaire ===== */}
        <section className="mx-auto w-full max-w-[440px] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-500">
          <div className="rounded-[28px] border border-zinc-200/80 bg-white p-7 shadow-[0_1px_0_rgba(0,0,0,0.03),0_30px_60px_-30px_rgba(24,24,27,0.25)] sm:p-9">
            {/* Bascule connexion / inscription */}
            <div className="grid grid-cols-2 rounded-xl bg-zinc-100 p-1 text-sm font-medium">
              <Link
                href="/login"
                aria-current={mode === "login" ? "page" : undefined}
                className={cn(
                  "rounded-lg py-2 text-center transition-all",
                  mode === "login"
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-500 hover:text-zinc-900"
                )}
              >
                Connexion
              </Link>
              <Link
                href="/register"
                aria-current={mode === "register" ? "page" : undefined}
                className={cn(
                  "rounded-lg py-2 text-center transition-all",
                  mode === "register"
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-500 hover:text-zinc-900"
                )}
              >
                Inscription
              </Link>
            </div>

            <h2 className={cn(displayFont.className, "mt-8 text-[40px] leading-none tracking-tight")}>
              {title}
            </h2>
            <p className="mt-3 text-sm text-zinc-500">{subtitle}</p>

            <div className="mt-8">{children}</div>
          </div>

          <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-zinc-500">
            <Lock className="h-3.5 w-3.5" />
            Connexion chiffrée — vos notes restent privées par défaut
          </p>
        </section>
      </main>
    </div>
  )
}

/** Composition décorative : trois notes posées sur le bureau */
function DeskOfNotes() {
  return (
    <div aria-hidden className="relative mt-12 h-[300px] max-w-[520px] select-none">
      {/* Note jaune : liste de tâches */}
      <div className="absolute left-0 top-4 w-[230px] -rotate-[5deg] rounded-2xl bg-[#FCE9A6] p-5 shadow-[0_20px_40px_-20px_rgba(120,80,0,0.45)] transition-transform duration-500 hover:-rotate-2 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-6 motion-safe:duration-700">
        <p className="text-sm font-semibold text-amber-950">Week-end</p>
        <ul className="mt-3 space-y-2 text-[13px] text-amber-900/90">
          {["Réserver le train", "Relire le rapport", "Appeler Marie"].map((item, i) => (
            <li key={item} className="flex items-center gap-2">
              <span
                className={cn(
                  "flex h-4 w-4 items-center justify-center rounded border",
                  i < 2 ? "border-amber-900 bg-amber-900 text-amber-100" : "border-amber-900/40"
                )}
              >
                {i < 2 && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              <span className={i < 2 ? "line-through decoration-amber-900/40" : ""}>{item}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex gap-1.5">
          <span className="rounded-full bg-amber-900/10 px-2 py-0.5 text-[11px] font-medium text-amber-900">#perso</span>
        </div>
      </div>

      {/* Note blanche : document Markdown partagé */}
      <div className="absolute left-[190px] top-0 w-[260px] rotate-[3deg] rounded-2xl border border-zinc-200 bg-white p-5 shadow-[0_24px_50px_-24px_rgba(24,24,27,0.35)] transition-transform duration-500 hover:rotate-1 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-6 motion-safe:duration-700 motion-safe:delay-150 motion-safe:fill-mode-both">
        <p className="font-mono text-[11px] text-zinc-400"># Réunion produit</p>
        <p className="mt-1 text-sm font-semibold text-zinc-900">Objectifs du trimestre</p>
        <div className="mt-3 space-y-1.5">
          <div className="h-2 w-full rounded-full bg-zinc-100" />
          <div className="h-2 w-4/5 rounded-full bg-zinc-100" />
          <div className="h-2 w-3/5 rounded-full bg-zinc-100" />
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div className="flex -space-x-2">
            {["bg-sky-300", "bg-rose-300", "bg-emerald-300"].map((c) => (
              <span key={c} className={cn("h-6 w-6 rounded-full ring-2 ring-white", c)} />
            ))}
          </div>
          <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700">Partagée</span>
        </div>
      </div>

      {/* Carte sombre : lien public */}
      <div className="absolute bottom-2 left-[110px] flex w-[280px] -rotate-[1deg] items-center gap-3 rounded-2xl bg-zinc-900 p-4 text-white shadow-[0_24px_50px_-20px_rgba(24,24,27,0.7)] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-6 motion-safe:duration-700 motion-safe:delay-300 motion-safe:fill-mode-both">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/15">
          <Globe className="h-[18px] w-[18px] text-emerald-300" />
        </span>
        <div className="min-w-0">
          <p className="text-[13px] font-medium">Lien public actif</p>
          <p className="truncate font-mono text-[11px] text-zinc-400">notes.app/public/x7Kp2…</p>
        </div>
      </div>
    </div>
  )
}
