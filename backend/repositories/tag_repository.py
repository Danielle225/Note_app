from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func
from models.tag import Tag
from repositories.base import BaseRepository

class TagRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_or_create(self, tag_nom: str) -> Tag:
        """Obtenir ou créer un tag"""
        tag_nom = tag_nom.lower().strip()
        tag = self.db.query(Tag).filter(Tag.nom == tag_nom).first()

        if not tag:
            tag = Tag(nom=tag_nom)
            self.db.add(tag)
            self.db.flush()  
        
        return tag

    def get_by_name(self, tag_nom: str) -> Optional[Tag]:
        """Obtenir un tag par nom"""
        return self.db.query(Tag).filter(Tag.nom == tag_nom.lower().strip()).first()

    def get_popular_tags(self, utilisateur_id: int, limit: int = 20) -> List[Tag]:
        """Obtenir les tags les plus utilisés par un utilisateur"""
        from models.notes import Note
        from models.tag import note_tags
        
        return (
            self.db.query(Tag, func.count(note_tags.c.note_id).label('count'))
            .join(note_tags)
            .join(Note)
            .filter(Note.owner_id == utilisateur_id, Note.est_supprime == False)
            .group_by(Tag.id)
            .order_by(func.count(note_tags.c.note_id).desc())
            .limit(limit)
            .all()
        )

    def search_tags(self, utilisateur_id: int, query: str, limit: int = 10) -> List[Tag]:
        """Rechercher parmi les tags utilisés dans les notes de l'utilisateur.

        La table des tags est commune à tous les utilisateurs : sans ce filtre,
        l'auto-complétion révélait les tags des autres.
        """
        from models.notes import Note
        from models.tag import note_tags

        return (
            self.db.query(Tag)
            .join(note_tags, note_tags.c.tag_id == Tag.id)
            .join(Note, Note.id == note_tags.c.note_id)
            .filter(
                Note.owner_id == utilisateur_id,
                Note.est_supprime == False,
                Tag.nom.contains(query.lower().strip(), autoescape=True),
            )
            .distinct()
            .order_by(Tag.nom)
            .limit(limit)
            .all()
        )