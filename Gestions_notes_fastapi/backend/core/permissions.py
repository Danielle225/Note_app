from typing import Optional
from sqlalchemy.orm import Session
from models.utilisateurs import Utilisateur
from models.notes import Note
from models.partage_note import PartageNote
from core.exceptions import forbidden_exception, not_found_exception

class PermissionChecker:
    def __init__(self, db: Session):
        self.db = db

    def _get_partage(self, note: Note, user: Utilisateur) -> Optional[PartageNote]:
        return (
            self.db.query(PartageNote)
            .filter(
                PartageNote.note_id == note.id,
                PartageNote.partage_avec_utilisateur_id == user.id,
            )
            .first()
        )

    def can_read_note(self, user: Utilisateur, note: Note) -> bool:
        if note.owner_id == user.id:
            return True
        return self._get_partage(note, user) is not None

    def can_edit_note(self, user: Utilisateur, note: Note) -> bool:
        if note.owner_id == user.id:
            return True
        partage = self._get_partage(note, user)
        return partage is not None and partage.permission == "write"

    def can_delete_note(self, user: Utilisateur, note: Note) -> bool:
        return note.owner_id == user.id

    def can_share_note(self, user: Utilisateur, note: Note) -> bool:
        return note.owner_id == user.id

    def require_note_read_permission(self, user: Utilisateur, note: Note):
        if not self.can_read_note(user, note):
            raise forbidden_exception

    def require_note_edit_permission(self, user: Utilisateur, note: Note):
        if not self.can_edit_note(user, note):
            raise forbidden_exception

    def require_note_delete_permission(self, user: Utilisateur, note: Note):
        if not self.can_delete_note(user, note):
            raise forbidden_exception

    def require_note_share_permission(self, user: Utilisateur, note: Note):
        if not self.can_share_note(user, note):
            raise forbidden_exception