from typing import List, Optional
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, and_, func
from models.notes import Note
from models.note_version import NoteVersion
from models.tag import Tag
from models.partage_note import PartageNote
from schemas.note_schema import NoteCreate, NoteUpdate
from repositories.base import BaseRepository

class NoteRepository(BaseRepository[Note, NoteCreate, NoteUpdate]):
    def __init__(self, db: Session):
        super().__init__(Note, db)

    def get_user_notes(self, utilisateur_id: int, skip: int = 0, limit: int = 100) -> List[Note]:
        """
        Récupère toutes les notes accessibles à un utilisateur (hors corbeille) :
        - Ses propres notes (owner_id == utilisateur_id)
        - Les notes partagées avec lui (via PartageNote)
        """
        
        return  (
            self.db.query(Note)
            .options(joinedload(Note.tags))
            .outerjoin(PartageNote, Note.id == PartageNote.note_id)
            .filter(
                or_(
                    Note.owner_id == utilisateur_id,
                    PartageNote.partage_avec_utilisateur_id == utilisateur_id
                ),
                Note.est_supprime == False
            )
            .distinct()  # Important pour éviter les doublons
            .order_by(Note.epingle.desc(), Note.date_modification.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )

    def get_user_note_by_id(self, note_id: int, utilisateur_id: int) -> Optional[Note]:
        """Retourne une note si l'utilisateur la possède OU si elle a été partagée avec lui (hors corbeille)."""
        return (
            self.db.query(Note)
            .options(joinedload(Note.tags))
            .outerjoin(PartageNote, Note.id == PartageNote.note_id)
            .filter(
                Note.id == note_id,
                or_(
                    Note.owner_id == utilisateur_id,
                    PartageNote.partage_avec_utilisateur_id == utilisateur_id
                ),
                Note.est_supprime == False
            )
            .distinct()
            .first()
        )

    def get_owned_note(self, note_id: int, owner_id: int) -> Optional[Note]:
        """Retourne une note (hors corbeille) uniquement si l'utilisateur en est le propriétaire."""
        return (
            self.db.query(Note)
            .options(joinedload(Note.tags))
            .filter(
                Note.id == note_id,
                Note.owner_id == owner_id,
                Note.est_supprime == False
            )
            .first()
        )

    def get_note_by_id_including_trashed(self, note_id: int, utilisateur_id: int) -> Optional[Note]:
        """Retourne une note (corbeille comprise) si l'utilisateur en est le propriétaire."""
        return (
            self.db.query(Note)
            .options(joinedload(Note.tags))
            .filter(Note.id == note_id, Note.owner_id == utilisateur_id)
            .first()
        )

    def get_trashed_notes(self, utilisateur_id: int, skip: int = 0, limit: int = 100) -> List[Note]:
        """Récupère les notes dans la corbeille de l'utilisateur."""
        return (
            self.db.query(Note)
            .options(joinedload(Note.tags))
            .filter(
                Note.owner_id == utilisateur_id,
                Note.est_supprime == True
            )
            .order_by(Note.date_suppression.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )

    def get_trashed_note_by_id(self, note_id: int, utilisateur_id: int) -> Optional[Note]:
        return (
            self.db.query(Note)
            .filter(
                Note.id == note_id,
                Note.owner_id == utilisateur_id,
                Note.est_supprime == True
            )
            .first()
        )

    def get_public_note_by_token(self, token: str) -> Optional[Note]:
        return (
            self.db.query(Note)
            .options(joinedload(Note.tags))
            .filter(and_(Note.token_publique == token, Note.visibilite == "public", Note.est_supprime == False))
            .first()
        )

    def search_user_notes(self, utilisateur_id: int, query: str, skip: int = 0, limit: int = 100) -> List[Note]:
        search_filter = or_(
            Note.titre.icontains(query, autoescape=True),
            Note.contenu.icontains(query, autoescape=True)
        )
        
        return (
            self.db.query(Note)
            .options(joinedload(Note.tags))
            .filter(and_(Note.owner_id == utilisateur_id, search_filter, Note.est_supprime == False))
            .order_by(Note.date_modification.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )

    def filter_user_notes_by_visibility(self, utilisateur_id: int, visibilite: str, skip: int = 0, limit: int = 100) -> List[Note]:
        return (
            self.db.query(Note)
            .options(joinedload(Note.tags))
            .filter(and_(Note.owner_id == utilisateur_id, Note.visibilite == visibilite, Note.est_supprime == False))
            .order_by(Note.date_modification.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )

    def filter_user_notes_by_tag(self, utilisateur_id: int, nom_tag: str, skip: int = 0, limit: int = 100) -> List[Note]:
        return (
            self.db.query(Note)
            .options(joinedload(Note.tags))
            .join(Note.tags)
            .filter(and_(Note.owner_id == utilisateur_id, Tag.nom == nom_tag.lower(), Note.est_supprime == False))
            .order_by(Note.date_modification.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )

    def count_user_notes(self, utilisateur_id: int) -> int:
        return self.db.query(Note).filter(Note.owner_id == utilisateur_id, Note.est_supprime == False).count()

    def get_shared_with_user(self, utilisateur_id: int, skip: int = 0, limit: int = 100) -> List[Note]:
        return (
            self.db.query(Note)
            .options(joinedload(Note.tags))
            .join(PartageNote, Note.id == PartageNote.note_id)
            .filter(PartageNote.partage_avec_utilisateur_id == utilisateur_id, Note.est_supprime == False)
            .distinct()
            .order_by(Note.date_modification.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )

    def get_note_versions(self, note_id: int, skip: int = 0, limit: int = 50) -> List[NoteVersion]:
        return (
            self.db.query(NoteVersion)
            .filter(NoteVersion.note_id == note_id)
            .order_by(NoteVersion.date_version.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )

    def get_version_by_id(self, version_id: int, note_id: int) -> Optional[NoteVersion]:
        return (
            self.db.query(NoteVersion)
            .filter(NoteVersion.id == version_id, NoteVersion.note_id == note_id)
            .first()
        )

    def add_version(self, note: Note, utilisateur_id: int, titre: str = None, contenu: str = None, visibilite: str = "prive") -> NoteVersion:
        version = NoteVersion(
            note_id=note.id,
            utilisateur_id=utilisateur_id,
            titre=titre if titre is not None else note.titre,
            contenu=contenu if contenu is not None else note.contenu,
            visibilite=visibilite if visibilite is not None else (note.visibilite or "prive"),
        )
        self.db.add(version)
        self.db.flush()
        return version