"use client"

import { useState } from "react"
import type { Note } from "@/types"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Check, Download, Eye, History, MoreHorizontal, Pencil, Pin, Share2, Trash2 } from "lucide-react"
import { formatDate } from "@/lib/utils"
import { ShareModal } from "@/components/ShareModal"
import { NoteViewModal } from "@/components/NoteViewModal"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { useAuth } from "@/contexts/AuthContext"

interface NoteCardProps {
  note: Note
  onEdit: (note: Note) => void
  onDelete: (id: string) => void
  onVisibilityChange: (id: string, visibilite: Note["visibilite"]) => void
  onTogglePin?: (note: Note) => void
  onVersions?: (note: Note) => void
  onExport?: (note: Note) => void
}

const visibiliteLabels: Record<Note["visibilite"], string> = {
  prive: "Privé",
  partage: "Partagé",
  public: "Public",
}

export function NoteCard({ note, onEdit, onDelete, onVisibilityChange, onTogglePin, onVersions, onExport }: NoteCardProps) {
  const [isShareModalOpen, setIsShareModalOpen] = useState(false)
  const [isViewModalOpen, setIsViewModalOpen] = useState(false)
  const { user } = useAuth()
  // L'épinglage est réservé au propriétaire (le backend refuse sinon)
  const isOwner = !note.owner_id || note.owner_id === user?.id

  const visibiliteColors: Record<Note["visibilite"], string> = {
    prive: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
    partage: "bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200",
    public: "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200",
  }

  return (
    <Card className="h-full flex flex-col hover:shadow-lg transition-shadow dark:border-gray-800 dark:bg-gray-900 dark:shadow-none">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start gap-2">
          <button
            type="button"
            onClick={() => setIsViewModalOpen(true)}
            className="flex items-start gap-1.5 min-w-0 flex-1 text-left"
          >
            {note.epingle && <Pin className="h-4 w-4 text-yellow-500 shrink-0 mt-1 fill-yellow-500" />}
            <h3 className="font-semibold text-lg line-clamp-2 group-hover:underline dark:text-gray-100">{note.titre}</h3>
          </button>
          <Badge className={`${visibiliteColors[note.visibilite]} shrink-0`}>{visibiliteLabels[note.visibilite]}</Badge>
        </div>
      </CardHeader>

      <CardContent className="flex-1">
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setIsViewModalOpen(true)}
            className="text-gray-600 dark:text-gray-400 text-left w-full"
          >
            <p className="line-clamp-3">{note.contenu}</p>
          </button>

          {note.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {note.tags.map((tag) => (
                <Badge key={tag.id} variant="outline" className="text-xs">
                  {tag.nom}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </CardContent>

      <CardFooter className="pt-3 border-t dark:border-gray-800">
        <div className="w-full flex justify-between items-center">
          <span className="text-xs text-gray-500 dark:text-gray-400">{formatDate(note.date_creation)}</span>

          <div className="flex items-center gap-1">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="sm" onClick={() => setIsViewModalOpen(true)}>
                    <Eye className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Voir la note</TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="sm" onClick={() => onEdit(note)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Modifier</TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" aria-label="Plus d'actions">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                {onTogglePin && isOwner && (
                  <DropdownMenuItem onClick={() => onTogglePin(note)}>
                    {note.epingle ? (
                      <>
                        <Check className="mr-2 h-4 w-4" />
                        Épinglée
                      </>
                    ) : (
                      <>
                        <Pin className="mr-2 h-4 w-4" />
                        Épingler
                      </>
                    )}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => setIsShareModalOpen(true)}>
                  <Share2 className="mr-2 h-4 w-4" />
                  Partager
                </DropdownMenuItem>
                {note.visibilite === "partage" && (
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      <Share2 className="mr-2 h-4 w-4" />
                      Gérer le partage
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                      <DropdownMenuItem onClick={() => setIsShareModalOpen(true)}>
                        Inviter des collaborateurs
                      </DropdownMenuItem>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                )}
                {onVersions && (
                  <DropdownMenuItem onClick={() => onVersions(note)}>
                    <History className="mr-2 h-4 w-4" />
                    Historique des versions
                  </DropdownMenuItem>
                )}
                {onExport && (
                  <DropdownMenuItem onClick={() => onExport(note)}>
                    <Download className="mr-2 h-4 w-4" />
                    Exporter (Markdown)
                  </DropdownMenuItem>
                )}

                <DropdownMenuSeparator />

                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>Visibilité</DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    {(["prive", "partage", "public"] as Note["visibilite"][]).map((v) => (
                      <DropdownMenuItem key={v} onClick={() => onVisibilityChange(note.id, v)}>
                        {note.visibilite === v && <Check className="mr-2 h-4 w-4" />}
                        {visibiliteLabels[v].charAt(0).toUpperCase() + visibiliteLabels[v].slice(1)}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>

                <DropdownMenuSeparator />

                <DropdownMenuItem onClick={() => onDelete(note.id)} className="text-red-600 dark:text-red-400">
                  <Trash2 className="mr-2 h-4 w-4" />
                  Corbeille
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardFooter>

      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        note={note}
      />

      <NoteViewModal
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        note_id={note.id}
        onEdit={onEdit}
        onDelete={onDelete}
        onVersions={onVersions}
        onExport={onExport}
        onShare={(note) => {
          setIsViewModalOpen(false)
          setIsShareModalOpen(true)
        }}
      />
    </Card>
  )
}