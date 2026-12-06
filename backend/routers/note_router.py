from typing import List
from urllib.parse import quote
from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from database.database import get_db
from models.utilisateurs import Utilisateur
from core.auth import get_current_user
from schemas.note_schema import NoteCreate, NoteUpdate, NoteResponse, NoteVersionResponse
from services.note_service import NoteService
from repositories.tag_repository import TagRepository
from core.exceptions import NotFoundException, ValidationException

router = APIRouter()

VALID_VISIBILITES = ["prive", "partage", "public"]

@router.post("/notes/", response_model=NoteResponse, status_code=status.HTTP_201_CREATED)
def create_note(
    note_data: NoteCreate,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Créer une nouvelle note"""
    note_service = NoteService(db)
    note = note_service.create_note(note_data, utilisateur=current_user)
    return note

@router.get("/notes/", response_model=List[NoteResponse])
def get_my_notes(
    skip: int = Query(0, ge=0, description="Nombre d'éléments à ignorer"),
    limit: int = Query(100, ge=1, le=100, description="Nombre d'éléments à retourner"),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Récupérer toutes mes notes"""
    note_service = NoteService(db)
    notes = note_service.get_user_notes(current_user.id, skip, limit)
    return notes

@router.get("/notes/search/", response_model=List[NoteResponse])
def search_notes(
    query: str = Query(..., min_length=1, description="Terme de recherche"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Rechercher dans mes notes"""
    note_service = NoteService(db)
    notes = note_service.search_notes(current_user.id, query, skip, limit)
    return notes

@router.get("/notes/filter/visibility/{visibilite}", response_model=List[NoteResponse])
def filter_by_visibility(
    visibilite: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    if visibilite not in VALID_VISIBILITES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La visibilité doit être 'prive', 'partage' ou 'public'"
        )

    note_service = NoteService(db)
    notes = note_service.filter_notes_by_visibilite(current_user.id, visibilite, skip, limit)
    return notes

@router.get("/notes/filter/tag/{tag_nom}", response_model=List[NoteResponse])
def filter_by_tag(
    tag_nom: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Filtrer mes notes par tag"""
    note_service = NoteService(db)
    notes = note_service.filter_notes_by_tag(current_user.id, tag_nom, skip, limit)
    return notes

@router.get("/notes/trash/", response_model=List[NoteResponse])
def get_trashed_notes(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Récupérer les notes de la corbeille"""
    note_service = NoteService(db)
    return note_service.get_trashed_notes(current_user.id, skip, limit)

@router.post("/notes/{note_id}/restore", response_model=NoteResponse)
def restore_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Restaurer une note depuis la corbeille"""
    try:
        note_service = NoteService(db)
        return note_service.restore_note(note_id, current_user)
    except NotFoundException as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

@router.delete("/notes/{note_id}/permanent", status_code=status.HTTP_204_NO_CONTENT)
def delete_note_permanent(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Supprimer définitivement une note de la corbeille"""
    try:
        note_service = NoteService(db)
        note_service.delete_note_permanent(note_id, current_user)
        return None
    except NotFoundException as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

@router.get("/notes/{note_id}/versions", response_model=List[NoteVersionResponse])
def get_note_versions(
    note_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Historique des versions d'une note"""
    try:
        note_service = NoteService(db)
        return note_service.get_note_versions(note_id, current_user, skip, limit)
    except NotFoundException as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

@router.post("/notes/{note_id}/versions/{version_id}/restore", response_model=NoteResponse)
def restore_note_version(
    note_id: int,
    version_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Restaurer une version précédente d'une note"""
    try:
        note_service = NoteService(db)
        return note_service.restore_version(note_id, version_id, current_user)
    except NotFoundException as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except ValidationException as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))

@router.get("/notes/{note_id}/export")
def export_note_markdown(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Exporter une note au format Markdown (.md)"""
    try:
        note_service = NoteService(db)
        content = note_service.export_note_markdown(note_id, current_user)
    except NotFoundException as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

    from models.notes import Note
    note = db.query(Note).filter(Note.id == note_id).first()
    titre = note.titre if note else "note"
    safe_filename = "".join(c for c in titre if c.isalnum() or c in " _-").strip() or "note"
    filename = f"{safe_filename[:50]}.md"

    return Response(
        content=content,
        media_type="text/markdown; charset=utf-8",
        headers={
            "Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename)}"
        }
    )

@router.get("/tags", response_model=List[dict])
def get_my_popular_tags(
    limit: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Récupérer mes tags populaires"""
    tag_repository = TagRepository(db)
    tags_with_count = tag_repository.get_popular_tags(current_user.id, limit)

    return [
        {"nom": tag.nom, "count": count}
        for tag, count in tags_with_count
    ]

@router.get("/tags/autocomplete")
def autocomplete_tags(
    q: str = Query(..., min_length=1, description="Début du nom du tag"),
    limit: int = Query(10, ge=1, le=20),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Auto-complétion des tags"""
    tag_repository = TagRepository(db)
    tags = tag_repository.search_tags(current_user.id, q, limit)
    return [{"nom": tag.nom} for tag in tags]

@router.get("/notes/{note_id}", response_model=NoteResponse)
def get_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Récupérer une note spécifique"""
    try:
        note_service = NoteService(db)
        note = note_service.get_note_by_id(note_id, current_user)
        return note
    except NotFoundException as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

@router.put("/notes/{note_id}", response_model=NoteResponse)
def update_note(
    note_id: int,
    note_data: NoteUpdate,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Mettre à jour une note"""
    try:
        note_service = NoteService(db)
        note = note_service.update_note(note_id, note_data, current_user)
        return note
    except NotFoundException as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

@router.delete("/notes/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Supprimer une note"""
    try:
        note_service = NoteService(db)
        note_service.delete_note(note_id, current_user)
        return None
    except NotFoundException as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))