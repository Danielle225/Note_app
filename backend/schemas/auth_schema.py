from pydantic import BaseModel, EmailStr, Field
from typing import Optional

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    utilisateur_id: Optional[int] = None

class LoginRequest(BaseModel):
    email: EmailStr
    mot_de_passe: str

class RegisterRequest(BaseModel):
    email: EmailStr
    mot_de_passe: str = Field(..., min_length=8)

class UpdateProfileRequest(BaseModel):
    email: Optional[EmailStr] = None
    mot_de_passe: Optional[str] = Field(None, min_length=8, description="Nouveau mot de passe (min 8 caractères)")
    mot_de_passe_actuel: Optional[str] = Field(None, description="Mot de passe actuel, requis pour modifier l'email ou le mot de passe")