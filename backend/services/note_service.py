from datetime import datetime, timezone
from typing import List, Optional
from sqlalchemy.orm import Session

from core.exceptions import AuthorizationException, NotFoundException, ValidationException
from core.permissions import PermissionChecker
from models.notes import Note
from models.note_version import NoteVersion
from models.utilisateurs import Utilisateur
from repositories.note_repository import NoteRepository
from repositories.tag_repository import TagRepository
from schemas.note_schema import NoteCreate, NoteUpdate, VisibilityEnum

class NoteService:

    def __init__(self, db: Session):
        self.db = db
        self.note_repository = NoteRepository(db)
        self.tag_repository = TagRepository(db)
        self.permissions = PermissionChecker(db)

    def create_note(self, note_data: NoteCreate, utilisateur: Utilisateur) -> Note:
        note = Note(
            titre=note_data.titre,
            contenu=note_data.contenu,
            owner_id=utilisateur.id,
            visibilite=note_data.visibilite,
        )
        if note_data.visibilite == "public":
            note.generate_public_token()

        self.db.add(note)
        self.db.flush()

        if note_data.tags:
            for tag_nom in note_data.tags:
                tag = self.tag_repository.get_or_create(tag_nom)
                note.tags.append(tag)

        self.db.commit()
        self.db.refresh(note)
        return note

    def get_user_notes(self, utilisateur_id: int, skip: int = 0, limit: int = 100) -> List[Note]:
        return self.note_repository.get_user_notes(utilisateur_id, skip, limit)

    def get_trashed_notes(self, utilisateur_id: int, skip: int = 0, limit: int = 100) -> List[Note]:
        return self.note_repository.get_trashed_notes(utilisateur_id, skip, limit)

    def get_note_by_id(self, note_id: int, utilisateur: Utilisateur) -> Note:
        note = self.note_repository.get_user_note_by_id(note_id, utilisateur.id)
        if not note:
            raise NotFoundException("Note non trouvée")
        self.permissions.require_note_read_permission(utilisateur, note)
        return note

    def _snapshot_version(self, note: Note, utilisateur: Utilisateur):
        """Enregistre l'état actuel de la note comme version."""
        self.note_repository.add_version(
            note,
            utilisateur_id=utilisateur.id,
            titre=note.titre,
            contenu=note.contenu,
            visibilite=note.visibilite or "prive",
        )

    def update_note(self, note_id: int, note_data: NoteUpdate, utilisateur: Utilisateur) -> Note:
        note = self.get_note_by_id(note_id, utilisateur)
        self.permissions.require_note_edit_permission(utilisateur, note)

        # Une version n'est créée que si le titre ou le contenu change réellement
        # (épingler, changer les tags ou la visibilité ne crée pas de version)
        titre_change = note_data.titre is not None and note_data.titre != note.titre
        contenu_change = note_data.contenu is not None and note_data.contenu != note.contenu
        if titre_change or contenu_change:
            self._snapshot_version(note, utilisateur)

        if note_data.titre is not None:
            note.titre = note_data.titre
        if note_data.contenu is not None:
            note.contenu = note_data.contenu
        if note_data.visibilite is not None:
            nouvelle_visibilite = VisibilityEnum(note_data.visibilite).value
            if nouvelle_visibilite != note.visibilite:
                # Seul le propriétaire peut changer la visibilité (et donc publier la note)
                if note.owner_id != utilisateur.id:
                    raise AuthorizationException("Seul le propriétaire peut modifier la visibilité de la note")
                note.visibilite = nouvelle_visibilite

            if nouvelle_visibilite == "public":
                # On conserve le lien existant : le régénérer casserait les liens déjà diffusés
                if not note.token_publique:
                    note.generate_public_token()
            else:
                note.token_publique = None

        if note_data.epingle is not None and note_data.epingle != note.epingle:
            # L'épinglage est stocké sur la note : un destinataire qui épinglerait
            # la note modifierait aussi l'affichage du propriétaire.
            if note.owner_id != utilisateur.id:
                raise AuthorizationException("Seul le propriétaire peut épingler cette note")
            note.epingle = note_data.epingle

        if note_data.tags is not None:
            note.tags.clear()
            for tag_nom in note_data.tags:
                tag = self.tag_repository.get_or_create(tag_nom)
                note.tags.append(tag)

        self.db.commit()
        self.db.refresh(note)
        return note

    def delete_note(self, note_id: int, utilisateur: Utilisateur) -> bool:
        """Place une note dans la corbeille (soft delete)."""
        note = self.note_repository.get_note_by_id_including_trashed(note_id, utilisateur.id)
        if not note:
            raise NotFoundException("Note non trouvée")
        self.permissions.require_note_delete_permission(utilisateur, note)

        note.est_supprime = True
        note.date_suppression = datetime.now(timezone.utc)
        self.db.commit()
        return True

    def restore_note(self, note_id: int, utilisateur: Utilisateur) -> Note:
        note = self.note_repository.get_trashed_note_by_id(note_id, utilisateur.id)
        if not note:
            raise NotFoundException("Note non trouvée dans la corbeille")
        self.permissions.require_note_delete_permission(utilisateur, note)

        note.est_supprime = False
        note.date_suppression = None
        self.db.commit()
        self.db.refresh(note)
        return note

    def delete_note_permanent(self, note_id: int, utilisateur: Utilisateur) -> bool:
        note = self.note_repository.get_trashed_note_by_id(note_id, utilisateur.id)
        if not note:
            raise NotFoundException("Note non trouvée dans la corbeille")
        self.permissions.require_note_delete_permission(utilisateur, note)

        self.db.delete(note)
        self.db.commit()
        return True

    def get_note_versions(self, note_id: int, utilisateur: Utilisateur, skip: int = 0, limit: int = 50) -> List[NoteVersion]:
        note = self.get_note_by_id(note_id, utilisateur)
        self.permissions.require_note_read_permission(utilisateur, note)
        return self.note_repository.get_note_versions(note_id, skip, limit)

    def restore_version(self, note_id: int, version_id: int, utilisateur: Utilisateur) -> Note:
        note = self.get_note_by_id(note_id, utilisateur)
        self.permissions.require_note_edit_permission(utilisateur, note)

        version = self.note_repository.get_version_by_id(version_id, note_id)
        if not version:
            raise NotFoundException("Version non trouvée")

        self._snapshot_version(note, utilisateur)
        # Seuls le titre et le contenu sont restaurés : la visibilité (et le lien
        # public) reste celle choisie actuellement par le propriétaire.
        note.titre = version.titre
        note.contenu = version.contenu

        self.db.commit()
        self.db.refresh(note)
        return note

    def export_note_markdown(self, note_id: int, utilisateur: Utilisateur) -> str:
        """Retourne le contenu Markdown prêt à exporter."""
        note = self.get_note_by_id(note_id, utilisateur)
        self.permissions.require_note_read_permission(utilisateur, note)

        tags_part = ", ".join(f"#{tag.nom}" for tag in note.tags) if note.tags else ""
        header = f"# {note.titre}\n"
        if tags_part:
            header += f"\n**Tags :** {tags_part}\n"
        header += f"\n_Exporté le {datetime.now().strftime('%d/%m/%Y %H:%M')}_\n\n---\n\n"
        return header + (note.contenu or "")

    def get_public_note_by_token(self, token: str) -> Optional[Note]:
        return self.note_repository.get_public_note_by_token(token)

    def search_notes(self, utilisateur_id: int, query: str, skip: int = 0, limit: int = 100) -> List[Note]:
        return self.note_repository.search_user_notes(utilisateur_id, query, skip, limit)

    def filter_notes_by_visibilite(self, utilisateur_id: int, visibilite: str, skip: int = 0, limit: int = 100) -> List[Note]:
        return self.note_repository.filter_user_notes_by_visibility(utilisateur_id, visibilite, skip, limit)

    def filter_notes_by_tag(self, utilisateur_id: int, tag_nom: str, skip: int = 0, limit: int = 100) -> List[Note]:
        return self.note_repository.filter_user_notes_by_tag(utilisateur_id, tag_nom, skip, limit)