"""Liens publics : création, stabilité du lien, révocation et droits."""
from conftest import API, create_note, share


def public_link(client, headers, note_id):
    return client.post(f"{API}/sharing/notes/{note_id}/public-link", headers=headers)


def get_token(client, headers, note_id):
    return client.get(f"{API}/notes/notes/{note_id}", headers=headers).json()["token_publique"]


def test_public_note_is_readable_without_account(client, alice):
    note = create_note(client, alice, contenu="# Bonjour", tags=["cours"])
    token = public_link(client, alice, note["id"]).json()["data"]["token"]

    response = client.get(f"{API}/sharing/public/{token}")

    assert response.status_code == 200
    body = response.json()
    assert body["titre"] == "Note d'Alice"
    assert [t["nom"] for t in body["tags"]] == ["cours"]
    # Aucune information sur le propriétaire ni sur le jeton n'est exposée
    assert "owner_id" not in body and "token_publique" not in body


def test_unknown_token_returns_404(client):
    assert client.get(f"{API}/sharing/public/jeton-inexistant").status_code == 404


def test_editing_public_note_keeps_its_link(client, alice):
    """Bug 3 : chaque modification régénérait le jeton et cassait les liens diffusés."""
    note = create_note(client, alice, visibilite="public")
    token = get_token(client, alice, note["id"])
    assert token

    response = client.put(
        f"{API}/notes/notes/{note['id']}",
        json={"titre": "Titre modifié", "contenu": "Nouveau contenu", "visibilite": "public"},
        headers=alice,
    )

    assert response.status_code == 200
    assert response.json()["token_publique"] == token
    assert client.get(f"{API}/sharing/public/{token}").json()["titre"] == "Titre modifié"


def test_creating_link_twice_keeps_same_token(client, alice):
    note = create_note(client, alice)

    first = public_link(client, alice, note["id"]).json()["data"]
    second = public_link(client, alice, note["id"]).json()["data"]

    assert first["token"] == second["token"]
    assert second["was_already_public"] is True


def test_revoked_link_stops_working(client, alice):
    note = create_note(client, alice)
    token = public_link(client, alice, note["id"]).json()["data"]["token"]

    assert client.delete(f"{API}/sharing/notes/{note['id']}/public-link", headers=alice).status_code == 200

    assert client.get(f"{API}/sharing/public/{token}").status_code == 404
    assert client.get(f"{API}/notes/notes/{note['id']}", headers=alice).json()["visibilite"] == "prive"


def test_making_note_private_then_public_issues_new_token(client, alice):
    note = create_note(client, alice, visibilite="public")
    old_token = get_token(client, alice, note["id"])

    client.put(f"{API}/notes/notes/{note['id']}", json={"visibilite": "prive"}, headers=alice)
    assert get_token(client, alice, note["id"]) is None
    assert client.get(f"{API}/sharing/public/{old_token}").status_code == 404

    client.put(f"{API}/notes/notes/{note['id']}", json={"visibilite": "public"}, headers=alice)
    new_token = get_token(client, alice, note["id"])
    assert new_token and new_token != old_token


def test_trashed_note_is_no_longer_public(client, alice):
    note = create_note(client, alice, visibilite="public")
    token = get_token(client, alice, note["id"])

    client.delete(f"{API}/notes/notes/{note['id']}", headers=alice)

    assert client.get(f"{API}/sharing/public/{token}").status_code == 404


def test_recipient_cannot_create_or_revoke_public_link(client, alice, bob):
    """Bug 2 : un destinataire (même en lecture seule) pouvait rendre la note publique."""
    note = create_note(client, alice, visibilite="partage")
    share(client, alice, note["id"], "bob@example.com", "read")

    assert public_link(client, bob, note["id"]).status_code == 404
    assert get_token(client, alice, note["id"]) is None

    public_link(client, alice, note["id"])
    assert client.delete(f"{API}/sharing/notes/{note['id']}/public-link", headers=bob).status_code == 404
    assert get_token(client, alice, note["id"]) is not None
