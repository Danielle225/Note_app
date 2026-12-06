"""Authentification : inscription, connexion et accès protégé."""
from conftest import API, PASSWORD


def test_register_then_login(client):
    response = client.post(f"{API}/auth/register", json={"email": "new@example.com", "mot_de_passe": PASSWORD})
    assert response.status_code == 201
    assert response.json()["user"]["email"] == "new@example.com"

    response = client.post(f"{API}/auth/login", json={"email": "new@example.com", "mot_de_passe": PASSWORD})
    assert response.status_code == 200
    assert response.json()["token_type"] == "bearer"


def test_duplicate_email_is_rejected(client, alice):
    response = client.post(f"{API}/auth/register", json={"email": "alice@example.com", "mot_de_passe": PASSWORD})
    assert response.status_code == 400


def test_short_password_is_rejected(client):
    response = client.post(f"{API}/auth/register", json={"email": "court@example.com", "mot_de_passe": "1234"})
    assert response.status_code == 422


def test_wrong_password_returns_401_with_message(client, alice):
    """Le frontend (bug 6) doit afficher ce message au lieu de recharger la page."""
    response = client.post(f"{API}/auth/login", json={"email": "alice@example.com", "mot_de_passe": "mauvais"})

    assert response.status_code == 401
    assert response.json()["detail"] == "Identifiants invalides."


def test_protected_routes_require_token(client):
    assert client.get(f"{API}/notes/notes/").status_code == 401
    assert client.get(f"{API}/auth/me").status_code == 401


def test_invalid_token_is_rejected(client):
    response = client.get(f"{API}/notes/notes/", headers={"Authorization": "Bearer jeton-invalide"})
    assert response.status_code == 401


def test_email_is_case_insensitive(client):
    """Bug 9 : « Alice@… » ne pouvait pas se connecter et créait un second compte."""
    response = client.post(f"{API}/auth/register", json={"email": "Alice.Martin@Example.com", "mot_de_passe": PASSWORD})
    assert response.status_code == 201
    assert response.json()["user"]["email"] == "alice.martin@example.com"

    login = client.post(f"{API}/auth/login", json={"email": "ALICE.MARTIN@example.COM", "mot_de_passe": PASSWORD})
    assert login.status_code == 200

    duplicate = client.post(f"{API}/auth/register", json={"email": "alice.martin@EXAMPLE.com", "mot_de_passe": PASSWORD})
    assert duplicate.status_code == 400


def test_share_with_email_in_different_case(client, alice, bob):
    note = client.post(
        f"{API}/notes/notes/",
        json={"titre": "Partage", "contenu": "x", "visibilite": "partage"},
        headers=alice,
    ).json()

    response = client.post(f"{API}/sharing/{note['id']}/share/BOB@Example.com", headers=alice)

    assert response.status_code == 200
    assert client.get(f"{API}/notes/notes/{note['id']}", headers=bob).status_code == 200


def test_token_expiry_is_computed_in_utc(client, alice):
    """Bug 13 : l'expiration était calculée en heure locale du serveur."""
    import time
    from jose import jwt
    from utils.security import ACCESS_TOKEN_EXPIRE_MINUTES, ALGORITHM, SECRET_KEY

    token = alice["Authorization"].split()[1]
    payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])

    expected_expiry = time.time() + ACCESS_TOKEN_EXPIRE_MINUTES * 60
    assert abs(payload["exp"] - expected_expiry) < 60
    assert abs(payload["iat"] - time.time()) < 60


def test_me_returns_current_user(client, alice):
    response = client.get(f"{API}/auth/me", headers=alice)
    assert response.status_code == 200
    assert response.json()["email"] == "alice@example.com"
