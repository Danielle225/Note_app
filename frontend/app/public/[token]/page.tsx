"use client"

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import ReactMarkdown from "react-markdown"
import { ArrowRight, Calendar, Check, Clock, Eye, FileX2, Link2, StickyNote, WifiOff } from "lucide-react"
import { API_CONFIG } from "@/lib/config"
import { displayFont } from "@/lib/fonts"
import { cn, formatDate } from "@/lib/utils"

interface PublicNote {
  id: number
  titre: string
  contenu: string
  date_creation: string
  date_modification?: string | null
  tags: { id: number; nom: string }[]
}

type State =
  | { status: "loading" }
  | { status: "ready"; note: PublicNote }
  | { status: "not_found" }
  | { status: "error" }

function readingTime(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
}

export default function PublicNotePage({ params }: { params: { token: string } }) {
  const [state, setState] = useState<State>({ status: "loading" })
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    // fetch direct (sans le client HTTP authentifié) : la page est accessible sans compte
    fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PUBLIC_NOTE(encodeURIComponent(params.token))}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    })
      .then(async (res) => {
        if (res.status === 404) return setState({ status: "not_found" })
        if (!res.ok) return setState({ status: "error" })
        const note: PublicNote = await res.json()
        setState({ status: "ready", note })
        document.title = `${note.titre} — Notes App`
      })
      .catch((err) => {
        if (err?.name !== "AbortError") setState({ status: "error" })
      })

    return () => controller.abort()
  }, [params.token])

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* presse-papier indisponible : on ignore */
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-zinc-900">
      {/* Barre supérieure */}
      <header className="sticky top-0 z-20 border-b border-zinc-200/70 bg-[#F6F5F1]/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900">
              <StickyNote className="h-4 w-4 text-amber-300" />
            </span>
            <span className="text-sm font-semibold tracking-tight">Notes App</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-600 sm:inline-flex">
              <Eye className="h-3.5 w-3.5" />
              Lecture seule
            </span>
            {state.status === "ready" && (
              <button
                onClick={copyLink}
                className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                {copied ? "Lien copié" : "Copier le lien"}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-10 sm:py-16">
        {state.status === "loading" && <NoteSkeleton />}

        {state.status === "ready" && <NoteArticle note={state.note} />}

        {state.status === "not_found" && (
          <EmptyState
            icon={<FileX2 className="h-6 w-6 text-zinc-500" />}
            title="Cette note n'est plus disponible"
            description="Le lien a peut-être été révoqué, la note rendue privée ou supprimée par son auteur."
          />
        )}

        {state.status === "error" && (
          <EmptyState
            icon={<WifiOff className="h-6 w-6 text-zinc-500" />}
            title="Impossible de charger la note"
            description="Le serveur ne répond pas pour le moment. Réessayez dans quelques instants."
            action={
              <button
                onClick={() => window.location.reload()}
                className="rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm font-medium hover:bg-zinc-50"
              >
                Réessayer
              </button>
            }
          />
        )}
      </main>

      {/* Appel à l'action */}
      {state.status !== "loading" && (
        <footer className="mx-auto max-w-3xl px-5 pb-16">
          <div className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-zinc-900 p-6 text-white sm:flex-row sm:items-center sm:p-8">
            <div>
              <p className={cn(displayFont.className, "text-2xl leading-tight sm:text-3xl")}>
                Vous aussi, <em className="text-amber-300">écrivez</em> et partagez.
              </p>
              <p className="mt-1 text-sm text-zinc-400">Notes Markdown, tags et liens publics — gratuitement.</p>
            </div>
            <Link
              href="/register"
              className="group inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 transition-colors hover:bg-amber-100"
            >
              Créer un compte
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </footer>
      )}
    </div>
  )
}

function NoteArticle({ note }: { note: PublicNote }) {
  const updated = note.date_modification && note.date_modification !== note.date_creation

  return (
    <article className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5" />
          {updated ? `Mis à jour le ${formatDate(note.date_modification!)}` : `Publié le ${formatDate(note.date_creation)}`}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" />
          {readingTime(note.contenu)} min de lecture
        </span>
      </div>

      <h1
        className={cn(
          displayFont.className,
          "mt-4 break-words text-[44px] leading-[1.02] tracking-tight sm:text-[60px]"
        )}
      >
        {note.titre}
      </h1>

      {note.tags.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {note.tags.map((tag) => (
            <span
              key={tag.id}
              className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-xs font-medium text-zinc-600"
            >
              #{tag.nom}
            </span>
          ))}
        </div>
      )}

      <div className="mt-10 rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-[0_1px_0_rgba(0,0,0,0.03),0_30px_60px_-40px_rgba(24,24,27,0.3)] sm:p-10">
        {note.contenu.trim() ? (
          <div className="prose prose-zinc max-w-none break-words prose-headings:tracking-tight prose-a:decoration-amber-400 prose-a:underline-offset-4 prose-pre:rounded-xl prose-img:rounded-xl">
            <ReactMarkdown>{note.contenu}</ReactMarkdown>
          </div>
        ) : (
          <p className="text-sm italic text-zinc-400">Cette note est vide.</p>
        )}
      </div>
    </article>
  )
}

function NoteSkeleton() {
  return (
    <div className="animate-pulse" aria-label="Chargement de la note">
      <div className="h-4 w-48 rounded-full bg-zinc-200" />
      <div className="mt-6 h-12 w-3/4 rounded-xl bg-zinc-200" />
      <div className="mt-3 h-12 w-1/2 rounded-xl bg-zinc-200" />
      <div className="mt-10 space-y-3 rounded-3xl border border-zinc-200 bg-white p-10">
        {[100, 92, 96, 70, 85].map((w, i) => (
          <div key={i} className="h-3 rounded-full bg-zinc-100" style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  )
}

function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-200 bg-white shadow-sm">
        {icon}
      </span>
      <h1 className={cn(displayFont.className, "mt-6 text-4xl tracking-tight")}>{title}</h1>
      <p className="mt-3 max-w-sm text-sm text-zinc-500">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
