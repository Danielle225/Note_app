from typing import Optional
from sqlalchemy import func
from sqlalchemy.orm import Session
from models.utilisateurs import Utilisateur
from schemas.utilisateur_schema import UserCreate, UserUpdate
from repositories.base import BaseRepository
from utils.security import hash_password, verify_password

def normalize_email(email: str) -> str:
    """Les adresses email sont comparées et stockées en minuscules."""
    return email.strip().lower()


class UserRepository(BaseRepository[Utilisateur, UserCreate, UserUpdate]):
    def __init__(self, db: Session):
        super().__init__(Utilisateur, db)

    def get_by_email(self, email: str) -> Optional[Utilisateur]:
        """Obtenir un utilisateur par email"""
        return (
            self.db.query(Utilisateur)
            .filter(func.lower(Utilisateur.email) == normalize_email(email))
            .order_by(Utilisateur.id)
            .first()
        )

    def create_user(self, user_create: UserCreate) -> Utilisateur:
        """Créer un nouvel utilisateur avec mot de passe hashé"""
        hashed_password = hash_password(user_create.mot_de_passe)
        db_user = Utilisateur(
            email=normalize_email(user_create.email),
            mot_de_passe=hashed_password
        )
        self.db.add(db_user)
        self.db.commit()
        self.db.refresh(db_user)
        return db_user

    def authenticate(self, email: str, mot_de_passe: str) -> Optional[Utilisateur]:
        """Authentifier un utilisateur"""
        utilisateur = self.get_by_email(email)
        if not utilisateur or not verify_password(mot_de_passe, utilisateur.mot_de_passe):
            return None
        return utilisateur

    def is_active(self, utilisateur: Utilisateur) -> bool:
        """Vérifier si l'utilisateur est actif"""
        return utilisateur.est_actif

    def update_profile(self, utilisateur: Utilisateur, email: Optional[str] = None, mot_de_passe: Optional[str] = None) -> Utilisateur:
        """Mettre à jour l'email et/ou le mot de passe de l'utilisateur."""
        if email is not None:
            utilisateur.email = normalize_email(email)
        if mot_de_passe is not None:
            utilisateur.mot_de_passe = hash_password(mot_de_passe)

        self.db.commit()
        self.db.refresh(utilisateur)
        return utilisateur

