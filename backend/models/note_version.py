from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database.database import Base


class NoteVersion(Base):
    __tablename__ = "note_versions"

    id = Column(Integer, primary_key=True)
    note_id = Column(Integer, ForeignKey("notes.id", ondelete="CASCADE"), nullable=False, index=True)
    utilisateur_id = Column(Integer, ForeignKey("utilisateurs.id", ondelete="CASCADE"), nullable=False)
    titre = Column(String(255), nullable=False)
    contenu = Column(Text)
    visibilite = Column(String(50), default="prive")
    date_version = Column(DateTime(timezone=True), server_default=func.now())

    note = relationship("Note", back_populates="versions")

    def __repr__(self):
        return f"<NoteVersion(id={self.id}, note_id={self.note_id}, date={self.date_version})>"