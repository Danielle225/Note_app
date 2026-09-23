"use client"

import { useState, useEffect, useCallback } from "react"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { Navbar } from "@/components/Navbar"
import { SearchBar } from "@/components/SearchBar"
import { StatusTabs } from "@/components/StatusTabs"
import { NoteCard } from "@/components/NoteCard"
import { NoteModal } from "@/components/NoteModal"
import { QuickNote } from "@/components/QuickNote"
import { VersionsModal } from "@/components/VersionsModal"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Check, Loader2, Plus, RefreshCw, RotateCcw, Trash2, Undo2 } from "lucide-react"
import { useNotes } from "@/hooks/useNotes"
import type { Note, NoteInput } from "@/types"
import { formatDate } from "@/lib/utils"

export default function DashboardPage() {
  const {
    notes, loading, filters, setFilters, createNote, updateNote, deleteNote, togglePin, refetch,
    trashNotes, trashLoading, fetchTrash, restoreNote, deleteNotePermanent,
    getNoteVersions, restoreVersion, exportNote,
  } = useNotes()

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingNote, setEditingNote] = useState<Note | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [showTrash, setShowTrash] = useState(false)
  const [versionsNote, setVersionsNote] = useState<Note | null>(null)
  const [noteToDeletePermanent, setNoteToDeletePermanent] = useState<Note | null>(null)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      const isTyping =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        const searchInput = document.getElementById("global-search-input") as HTMLInputElement | null
        searchInput?.focus()
        searchInput?.select()
        return
      }

      if (e.key.toLowerCase() === "n" && !e.metaKey && !e.ctrlKey && !e.altKey && !isTyping) {
        e.preventDefault()
        setEditingNote(null)
        setIsModalOpen(true)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  const enterTrash = useCallback(() => {
    setShowTrash(true)
    fetchTrash()
  }, [fetchTrash])

  const handleCreateNote = async (noteData: NoteInput) => {
    await createNote(noteData)
    setIsModalOpen(false)
  }

  const handleQuickNote = async (text: string) => {
    const firstLine = text.split("\n")[0].trim()
    const titre = firstLine.length > 100 ? firstLine.slice(0, 100) : firstLine || "Sans titre"
    await createNote({ titre, contenu: text, visibilite: "prive", tags: [] })
  }

  const handleUpdateNote = async (id: string, updates: Partial<Note>) => {
    await updateNote(id, updates)
    setEditingNote(null)
    setIsModalOpen(false)
  }

  const handleEditNote = (note: Note) => {
    setEditingNote(note)
    setIsModalOpen(true)
  }

  const handleVisibilityChange = async (id: string, visibilite: Note["visibilite"]) => {
    await updateNote(id, { visibilite })
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    if (showTrash) {
      await fetchTrash()
    } else {
      await refetch()
    }
    setRefreshing(false)
  }

  const openCreateModal = () => {
    setEditingNote(null)
    setIsModalOpen(true)
  }

  const confirmDeletePermanent = async () => {
    if (!noteToDeletePermanent) return
    await deleteNotePermanent(noteToDeletePermanent.id)
    setNoteToDeletePermanent(null)
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <Navbar />

        <main className="max-w-7xl mx-auto px-4 py-8">
          <div className="space-y-6">
            {/* En-tête avec boutons d'action */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                  {showTrash ? "Corbeille" : "Mes Notes"}
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  {showTrash
                    ? "Les notes supprimées sont conservées ici, vous pouvez les restaurer"
                    : "Gérez et organisez vos notes efficacement"}
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                  Astuce : <kbd className="px-1 py-0.5 text-[10px] bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded">N</kbd> pour créer une note,{" "}
                  <kbd className="px-1 py-0.5 text-[10px] bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded">Ctrl+K</kbd> pour rechercher
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  onClick={() => (showTrash ? setShowTrash(false) : enterTrash())}
                  className="flex items-center gap-2 bg-transparent"
                >
                  {showTrash ? <Undo2 className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
                  {showTrash ? "Retour aux notes" : "Corbeille"}
                </Button>
                <Button
                  variant="outline"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="flex items-center gap-2 bg-transparent"
                >
                  <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                  Actualiser
                </Button>
                {!showTrash && (
                  <Button onClick={openCreateModal} className="flex items-center gap-2">
                    <Plus className="h-4 w-4" />
                    Nouvelle note
                  </Button>
                )}
              </div>
            </div>

            {showTrash ? (
              <div className="space-y-4">
                {trashLoading ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                  </div>
                ) : trashNotes.length === 0 ? (
                  <Card className="dark:border-gray-800 dark:bg-gray-900">
                    <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
                      <Trash2 className="h-8 w-8 text-gray-400" />
                      <p className="text-gray-500 dark:text-gray-400 text-lg">
                        La corbeille est vide.
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {trashNotes.map((note) => (
                      <Card key={note.id} className="dark:border-gray-800 dark:bg-gray-900">
                        <CardContent className="p-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="font-semibold truncate dark:text-gray-100">{note.titre}</h3>
                              <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-1">
                                {note.contenu}
                              </p>
                              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                Supprimée le {formatDate(note.date_creation)}
                              </p>
                            </div>
                            <div className="flex gap-2 shrink-0">
                              <Badge variant="outline">{note.visibilite}</Badge>
                              <Button variant="outline" size="sm" onClick={() => restoreNote(note.id)}>
                                <RotateCcw className="h-4 w-4" />
                                Restaurer
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setNoteToDeletePermanent(note)}
                                className="text-red-600 hover:text-red-700 dark:text-red-400"
                              >
                                <Trash2 className="h-4 w-4" />
                                Supprimer
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Barre de note rapide */}
                <QuickNote onCreate={handleQuickNote} />

                {/* Barre de recherche */}
                <SearchBar filters={filters} onFiltersChange={setFilters} />

                {/* Onglets de visibilité */}
                <StatusTabs
                  notes={notes}
                  activeVisibility={filters.visibilite}
                  onVisibilityChange={(visibilite) => setFilters({ ...filters, visibilite })}
                />

                {/* Grille des notes */}
                {loading ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                  </div>
                ) : notes.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-500 dark:text-gray-400 text-lg">
                      {filters.search || filters.visibilite !== "all" || filters.tags.length > 0
                        ? "Aucune note ne correspond à vos critères de recherche."
                        : "Vous n'avez pas encore de notes. Créez votre première note !"}
                    </p>
                    {filters.search || filters.visibilite !== "all" || filters.tags.length > 0 ? (
                      <Button
                        variant="outline"
                        onClick={() => setFilters({ search: "", visibilite: "all", tags: [] })}
                        className="mt-4"
                      >
                        Effacer les filtres
                      </Button>
                    ) : (
                      <Button onClick={openCreateModal} className="mt-4">
                        <Plus className="h-4 w-4 mr-2" />
                        Créer ma première note
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {notes.map((note) => (
                      <NoteCard
                        key={note.id}
                        note={note}
                        onEdit={handleEditNote}
                        onDelete={deleteNote}
                        onVisibilityChange={handleVisibilityChange}
                        onTogglePin={togglePin}
                        onVersions={setVersionsNote}
                        onExport={(note) => exportNote(note.id, note.titre)}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </main>

        {/* Modal de création/édition */}
        <NoteModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false)
            setEditingNote(null)
          }}
          onSave={handleCreateNote}
          onUpdate={handleUpdateNote}
          note={editingNote}
        />

        {/* Modal de versions */}
        <VersionsModal
          isOpen={!!versionsNote}
          onClose={() => setVersionsNote(null)}
          note={versionsNote}
          onFetchVersions={getNoteVersions}
          onRestore={async (noteId, versionId) => {
            await restoreVersion(noteId, versionId)
          }}
        />

        {/* Confirmation suppression définitive */}
        <AlertDialog open={!!noteToDeletePermanent} onOpenChange={(open) => !open && setNoteToDeletePermanent(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Supprimer définitivement ?</AlertDialogTitle>
              <AlertDialogDescription>
                Cette action est irréversible. La note « {noteToDeletePermanent?.titre} » sera définitivement supprimée.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction onClick={confirmDeletePermanent} className="bg-red-600 hover:bg-red-700 text-white">
                <Check className="h-4 w-4 mr-2" />
                Supprimer définitivement
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </ProtectedRoute>
  )
}