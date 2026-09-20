"use client"

import { useState, useEffect } from "react"
import type { Note, NoteVersion } from "@/types"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Clock, History, RotateCcw, Loader2 } from "lucide-react"
import { formatDate } from "@/lib/utils"
import ReactMarkdown from "react-markdown"

interface VersionsModalProps {
  isOpen: boolean
  onClose: () => void
  note: Note | null
  onFetchVersions: (noteId: string) => Promise<NoteVersion[]>
  onRestore: (noteId: string, versionId: string) => Promise<void>
}

export function VersionsModal({ isOpen, onClose, note, onFetchVersions, onRestore }: VersionsModalProps) {
  const [versions, setVersions] = useState<NoteVersion[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [restoringId, setRestoringId] = useState<string | null>(null)
  const [selectedVersion, setSelectedVersion] = useState<NoteVersion | null>(null)

  useEffect(() => {
    if (isOpen && note) {
      setVersions([])
      setSelectedVersion(null)
      setIsLoading(true)
      onFetchVersions(note.id)
        .then(setVersions)
        .catch(() => setVersions([]))
        .finally(() => setIsLoading(false))
    }
  }, [isOpen, note, onFetchVersions])

  const handleRestore = async (version: NoteVersion) => {
    if (!note) return
    setRestoringId(version.id)
    try {
      await onRestore(note.id, version.id)
      onClose()
    } catch {
    } finally {
      setRestoringId(null)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Historique des versions
          </DialogTitle>
          <DialogDescription>
            Toutes les versions de « {note?.titre} »
          </DialogDescription>
        </DialogHeader>

        {selectedVersion ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                Version du {formatDate(selectedVersion.date_version)}
              </div>
              <Button variant="outline" size="sm" onClick={() => setSelectedVersion(null)}>
                Retour à la liste
              </Button>
            </div>

            <div className="rounded-lg border p-4">
              <h3 className="text-lg font-semibold">{selectedVersion.titre}</h3>
              <div className="prose prose-sm max-w-none mt-3">
                <ReactMarkdown>{selectedVersion.contenu}</ReactMarkdown>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setSelectedVersion(null)}>
                Annuler
              </Button>
              <Button onClick={() => handleRestore(selectedVersion)} disabled={restoringId === selectedVersion.id}>
                {restoringId === selectedVersion.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RotateCcw className="h-4 w-4" />
                )}
                Restaurer cette version
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : versions.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <History className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Aucune version disponible. Les versions sont créées à chaque modification.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {versions.map((version) => (
                  <li
                    key={version.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border p-3 hover:bg-muted/50 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate">{version.titre}</p>
                      <p className="text-sm text-muted-foreground">
                        <Clock className="inline h-3.5 w-3.5 mr-1" />
                        {formatDate(version.date_version)}
                      </p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <Badge variant="outline" className="text-xs">
                        {version.visibilite}
                      </Badge>
                      <Button variant="outline" size="sm" onClick={() => setSelectedVersion(version)}>
                        Aperçu
                      </Button>
                      <Button size="sm" onClick={() => handleRestore(version)} disabled={restoringId === version.id}>
                        {restoringId === version.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <RotateCcw className="h-4 w-4" />
                        )}
                        Restaurer
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}