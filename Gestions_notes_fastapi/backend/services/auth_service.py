from datetime import timedelta
from config import settings
from models.utilisateurs import Utilisateur
from core.exceptions import AuthenticationException, ValidationException
from repositories.utilisateur_repository import UserRepository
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