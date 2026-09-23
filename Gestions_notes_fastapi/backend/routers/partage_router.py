from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from database.database import get_db
from models.utilisateurs import Utilisateur
from core.auth import get_current_user
from schemas.note_schema import NoteResponse, PublicNoteResponse
from core.exceptions import NotFoundException, ValidationException

from services.partage_service import PartageService

SERVER_ERROR_MESSAGE = "Erreur interne du serveur"

router = APIRouter()


def _extract_error(exc) -> str:
    error_message = str(exc)
    if exc.args and isinstance(exc.args[0], dict) and 'message' in exc.args[0]:
        error_message = exc.args[0]['message']
    return error_message


@router.post("/{note_id}/share/{user_email}", response_model=dict)
def share_note_with_user(
    note_id: int,
    user_email: str,
    permission: str = Query("read", description="Permission accordée: 'read' ou 'write'"),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    try:
        if permission not in ["read", "write"]:
            raise ValidationException("La permission doit être 'read' ou 'write'")
        sharing_service = PartageService(db)
        result = sharing_service.share_note_with_user(note_id, user_email, current_user.id, permission)
        return result
    except (NotFoundException, ValidationException) as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST if isinstance(e, ValidationException) else status.HTTP_404_NOT_FOUND,
            detail=_extract_error(e)
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=SERVER_ERROR_MESSAGE
        )


@router.delete("/{note_id}/share/{user_email}")
def unshare_note_with_user(
    note_id: int,
    user_email: str,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    try:
        sharing_service = PartageService(db)
        result = sharing_service.unshare_note_with_user(note_id, user_email, current_user.id)
        return result
    except (NotFoundException, ValidationException) as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST if isinstance(e, ValidationException) else status.HTTP_404_NOT_FOUND,
            detail=_extract_error(e)
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=SERVER_ERROR_MESSAGE
        )


@router.get("/shared-with-me", response_model=List[NoteResponse])
def get_notes_shared_with_me(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Récupérer les notes partagées avec moi"""
    sharing_service = PartageService(db)
    return sharing_service.get_notes_shared_with_user(current_user.id, skip, limit)


@router.get("/notes/{note_id}/shared-with", response_model=List[dict])
def get_note_shares(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    try:
        sharing_service = PartageService(db)
        shares = sharing_service.get_note_shares(note_id, current_user.id)
        return shares
    except (NotFoundException, ValidationException) as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND if isinstance(e, NotFoundException) else status.HTTP_400_BAD_REQUEST,
            detail=_extract_error(e)
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=SERVER_ERROR_MESSAGE
        )


@router.post("/notes/{note_id}/public-link", response_model=dict)
def create_public_link(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    """Créer un lien public pour une note"""
    try:
        sharing_service = PartageService(db)
        result = sharing_service.create_public_link(note_id, current_user.id)
        return result
    except (NotFoundException, ValidationException) as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND if isinstance(e, NotFoundException) else status.HTTP_400_BAD_REQUEST,
            detail=_extract_error(e)
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=SERVER_ERROR_MESSAGE
        )


@router.delete("/notes/{note_id}/public-link")
def revoke_public_link(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: Utilisateur = Depends(get_current_user)
):
    try:
        sharing_service = PartageService(db)
        result = sharing_service.revoke_public_link(note_id, current_user.id)
        return result
    except (NotFoundException, ValidationException) as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND if isinstance(e, NotFoundException) else status.HTTP_400_BAD_REQUEST,
            detail=_extract_error(e)
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=SERVER_ERROR_MESSAGE
        )


@router.get("/public/{token}", response_model=PublicNoteResponse)
def get_public_note(
    token: str,
    db: Session = Depends(get_db)
):
    try:
        sharing_service = PartageService(db)
        note = sharing_service.get_public_note_by_token(token)
        if not note:
            raise NotFoundException("Note publique non trouvée")
        return note
    except NotFoundException:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note publique non trouvée"
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=SERVER_ERROR_MESSAGE
        )