"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Zap } from "lucide-react"

interface QuickNoteProps {
  onCreate: (text: string) => void | Promise<void>
}

export function QuickNote({ onCreate }: QuickNoteProps) {
  const [text, setText] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return

    setSubmitting(true)
    try {
      await onCreate(trimmed)
      setText("")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-center gap-3 bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3 shadow-sm"
    >
      <Zap className="h-5 w-5 text-yellow-500 shrink-0" />
      <Input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setText("")
        }}
        placeholder="Note rapide : tapez une idée et validez avec Entrée..."
        className="flex-1 bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none placeholder:text-gray-500"
        disabled={submitting}
      />
      <Button type="submit" size="sm" disabled={submitting || !text.trim()}>
        Ajouter
      </Button>
    </form>
  )
}