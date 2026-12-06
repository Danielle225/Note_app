"""Partage entre utilisateurs : qui peut lire, modifier et repartager une note."""
from conftest import API, create_note, share


def test_owner_can_share_and_recipient_can_read(client, alice, bob):
    note = create_note(client, alice, visibilite="partage")

    assert share(client, alice, note["id"], "bob@example.com").status_code == 200

    response = client.get(f"{API}/notes/notes/{note['id']}", headers=bob)
    assert response.status_code == 200
    assert response.json()["titre"] == "Note d'Alice"


def test_note_is_invisible_to_non_recipients(client, alice, eve):
    note = create_note(client, alice)

    assert client.get(f"{API}/notes/notes/{note['id']}", headers=eve).status_code == 404
    assert client.get(f"{API}/notes/notes/", headers=eve).json() == []


def test_read_only_recipient_cannot_reshare(client, alice, bob, eve):
    """Bug 1 : un destinataire en lecture seule pouvait repartager la note (même en écriture)."""
    note = create_note(client, alice, visibilite="partage")
    share(client, alice, note["id"], "bob@example.com", "read")

    response = share(client, bob, note["id"], "eve@example.com", "write")

    assert response.status_code == 404
    assert client.get(f"{API}/notes/notes/{note['id']}", headers=eve).status_code == 404


def test_write_recipient_cannot_reshare_either(client, alice, bob, eve):
    note = create_note(client, alice, visibilite="partage")
    share(client, alice, note["id"], "bob@example.com", "write")

    assert share(client, bob, note["id"], "eve@example.com", "read").status_code == 404


def test_recipient_cannot_unshare_or_list_shares(client, alice, bob):
    note = create_note(client, alice, visibilite="partage")
    share(client, alice, note["id"], "bob@example.com", "write")

    unshare = client.delete(f"{API}/sharing/{note['id']}/share/bob@example.com", headers=bob)
    shares = client.get(f"{API}/sharing/notes/{note['id']}/shared-with", headers=bob)

    assert unshare.status_code == 404
    assert shares.status_code == 404


def test_read_only_recipient_cannot_edit(client, alice, bob):
    note = create_note(client, alice, visibilite="partage")
    share(client, alice, note["id"], "bob@example.com", "read")

    response = client.put(f"{API}/notes/notes/{note['id']}", json={"titre": "Piraté"}, headers=bob)

    assert response.status_code == 403


def test_write_recipient_can_edit_content(client, alice, bob):
    note = create_note(client, alice, visibilite="partage")
    share(client, alice, note["id"], "bob@example.com", "write")

    response = client.put(
        f"{API}/notes/notes/{note['id']}",
        # Le frontend renvoie toujours la visibilité actuelle : ce n'est pas un changement
        json={"titre": "Modifié par Bob", "visibilite": "partage"},
        headers=bob,
    )

    assert response.status_code == 200
    assert response.json()["titre"] == "Modifié par Bob"


def test_write_recipient_cannot_change_visibility(client, alice, bob):
    """Bug 2 (variante) : un éditeur ne doit pas pouvoir publier la note via la mise à jour."""
    note = create_note(client, alice, visibilite="partage")
    share(client, alice, note["id"], "bob@example.com", "write")

    response = client.put(f"{API}/notes/notes/{note['id']}", json={"visibilite": "public"}, headers=bob)

    assert response.status_code == 403
    owner_view = client.get(f"{API}/notes/notes/{note['id']}", headers=alice).json()
    assert owner_view["visibilite"] == "partage"
    assert owner_view["token_publique"] is None


def test_owner_can_unshare(client, alice, bob):
    note = create_note(client, alice, visibilite="partage")
    share(client, alice, note["id"], "bob@example.com")

    response = client.delete(f"{API}/sharing/{note['id']}/share/bob@example.com", headers=alice)

    assert response.status_code == 200
    assert client.get(f"{API}/notes/notes/{note['id']}", headers=bob).status_code == 404


def test_list_shares_returns_recipients(client, alice, bob, eve):
    """Bug 4 : cette route renvoyait une erreur 500."""
    note = create_note(client, alice, visibilite="partage")
    share(client, alice, note["id"], "bob@example.com", "read")
    share(client, alice, note["id"], "eve@example.com", "write")

    response = client.get(f"{API}/sharing/notes/{note['id']}/shared-with", headers=alice)

    assert response.status_code == 200
    shares = {s["email"]: s["permission"] for s in response.json()["data"]["shares"]}
    assert shares == {"bob@example.com": "read", "eve@example.com": "write"}


def test_cannot_share_twice_or_with_self(client, alice, bob):
    note = create_note(client, alice, visibilite="partage")
    share(client, alice, note["id"], "bob@example.com")

    assert share(client, alice, note["id"], "bob@example.com").status_code == 400
    assert share(client, alice, note["id"], "alice@example.com").status_code == 400


def test_invalid_permission_is_rejected(client, alice, bob):
    note = create_note(client, alice, visibilite="partage")

    assert share(client, alice, note["id"], "bob@example.com", "lecture").status_code == 400


def test_only_owner_can_delete(client, alice, bob):
    note = create_note(client, alice, visibilite="partage")
    share(client, alice, note["id"], "bob@example.com", "write")

    assert client.delete(f"{API}/notes/notes/{note['id']}", headers=bob).status_code == 404
    assert client.delete(f"{API}/notes/notes/{note['id']}", headers=alice).status_code == 204
