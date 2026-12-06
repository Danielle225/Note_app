from datetime import timedelta
from config import settings
from models.utilisateurs import Utilisateur
from core.exceptions import AuthenticationException, ValidationException
from repositories.utilisateur_repository import UserRepository, normalize_email
from schemas.auth_schema import LoginRequest
from utils.security import create_access_token, hash_password, verify_password
from sqlalchemy.orm import Session
from typing import Optional, Dict, Any


class AuthService:

    def __init__(self, db: Session):
        self.db = db
        self.utilisateur_repository = UserRepository(db)

    def signup(self, user_data: dict) -> Dict[str, Any]:
        """Inscription d'un nouvel utilisateur"""
        existing_user = self.utilisateur_repository.get_by_email(user_data.email)
        if existing_user:
            raise ValidationException("Cet email est déjà utilisé.")

        utilisateur = self.utilisateur_repository.create_user(user_data)

        return {
            "user": {
                "id": utilisateur.id,
                "email": utilisateur.email,
                "created_at": utilisateur.date_creation,
                "is_active": utilisateur.est_actif
            }
        }

    def login(self, login_data: LoginRequest) -> Dict[str, Any]:
        """Connexion d'un utilisateur existant"""
        utilisateur = self.utilisateur_repository.authenticate(login_data.email, login_data.mot_de_passe)
        if not utilisateur:
            raise AuthenticationException("Identifiants invalides.")
        if not self.utilisateur_repository.is_active(utilisateur):
            raise AuthenticationException("Utilisateur inactif.")

        access_token = create_access_token(
            data={"sub": str(utilisateur.id)}  
        )
        
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": {
                "id": utilisateur.id,
                "email": utilisateur.email
            }
        }

    def update_profile(self, utilisateur: Utilisateur, data) -> Dict[str, Any]:
        """Mettre à jour l'email et/ou le mot de passe de l'utilisateur connecté."""
        email = getattr(data, "email", None)
        new_password = getattr(data, "mot_de_passe", None)
        current_password = getattr(data, "mot_de_passe_actuel", None)

        if email is None and new_password is None:
            raise ValidationException("Aucune modification à appliquer.")

        if current_password:
            if not verify_password(current_password, utilisateur.mot_de_passe):
                raise ValidationException("Le mot de passe actuel est incorrect.")
        elif email is not None or new_password is not None:
            raise ValidationException("Le mot de passe actuel est requis pour modifier votre profil.")

        if email is not None:
            existing = self.utilisateur_repository.get_by_email(email)
            if existing and existing.id != utilisateur.id:
                raise ValidationException("Cet email est déjà utilisé.")
            utilisateur.email = normalize_email(email)

        if new_password is not None:
            utilisateur.mot_de_passe = hash_password(new_password)

        self.db.commit()
        self.db.refresh(utilisateur)

        return {
            "message": "Profil mis à jour avec succès.",
            "user": {
                "id": utilisateur.id,
                "email": utilisateur.email,
                "est_actif": utilisateur.est_actif,
                "date_creation": utilisateur.date_creation,
            }
        }