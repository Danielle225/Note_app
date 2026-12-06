"""Tags, recherche, épinglage et historique des versions."""
from conftest import API, create_note, share


# --- Bug 7 : les tags d'un utilisateur ne doivent pas fuiter vers les autres

def test_autocomplete_only_suggests_own_tags(client, alice, eve):
    create_note(client, alice, tags=["projet-secret"])
    create_note(client, eve, tags=["projet-perso"])

    eve_tags = client.get(f"{API}/notes/tags/autocomplete", params={"q": "projet"}, headers=eve).json()
    alice_tags = client.get(f"{API}/notes/tags/autocomplete", params={"q": "projet"}, headers=alice).json()

    assert eve_tags == [{"nom": "projet-perso"}]
    assert alice_tags == [{"nom": "projet-secret"}]


def test_autocomplete_ignores_trashed_notes(client, alice):
    note = create_note(client, alice, tags=["ancien"])
    client.delete(f"{API}/notes/notes/{note['id']}", headers=alice)

    assert client.get(f"{API}/notes/tags/autocomplete", params={"q": "anc"}, headers=alice).json() == []


def test_popular_tags_ignore_trashed_notes(client, alice):
    create_note(client, alice, tags=["actif"])
    trashed = create_note(client, alice, tags=["actif", "jete"])
    client.delete(f"{API}/notes/notes/{trashed['id']}", headers=alice)

    tags = client.get(f"{API}/notes/tags", headers=alice).json()

    assert tags == [{"nom": "actif", "count": 1}]


# --- Bug 8 : l'épinglage d'un destinataire ne doit pas affecter le propriétaire

def test_recipient_cannot_pin_shared_note(client, alice, bob):
    note = create_note(client, alice, visibilite="partage")
    share(client, alice, note["id"], "bob@example.com", "write")

    response = client.put(f"{API}/notes/notes/{note['id']}", json={"epingle": True}, headers=bob)

    assert response.status_code == 403
    assert client.get(f"{API}/notes/notes/{note['id']}", headers=alice).json()["epingle"] is False


def test_owner_can_pin_and_pinned_notes_come_first(client, alice):
    first = create_note(client, alice, titre="Première")
    create_note(client, alice, titre="Seconde")

    response = client.put(f"{API}/notes/notes/{first['id']}", json={"epingle": True}, headers=alice)

    assert response.status_code == 200
    assert client.get(f"{API}/notes/notes/", headers=alice).json()[0]["titre"] == "Première"


def test_recipient_edit_resending_current_pin_state_is_allowed(client, alice, bob):
    """Le frontend peut renvoyer l'état actuel : ce n'est pas un changement."""
    note = create_note(client, alice, visibilite="partage")
    share(client, alice, note["id"], "bob@example.com", "write")

    response = client.put(
        f"{API}/notes/notes/{note['id']}",
        json={"contenu": "Ajout de Bob", "epingle": False},
        headers=bob,
    )

    assert response.status_code == 200


# --- Bug 10 : recherche insensible à la casse, jokers SQL échappés

def test_search_is_case_insensitive(client, alice):
    create_note(client, alice, titre="Réunion Produit", contenu="Ordre du jour")

    # NB : les tests tournent sur SQLite, qui ne met en minuscules que les lettres
    # ASCII (« RÉUNION » n'y trouverait pas « Réunion »). Sur PostgreSQL, ILIKE
    # gère aussi les lettres accentuées selon la collation de la base.
    for query in ["réunion", "Réunion", "PRODUIT", "produit", "ORDRE"]:
        results = client.get(f"{API}/notes/notes/search/", params={"query": query}, headers=alice).json()
        assert [n["titre"] for n in results] == ["Réunion Produit"], query


def test_search_treats_percent_and_underscore_literally(client, alice):
    create_note(client, alice, titre="Remise de 50%", contenu="soldes")
    create_note(client, alice, titre="Autre note", contenu="rien")

    percent = client.get(f"{API}/notes/notes/search/", params={"query": "%"}, headers=alice).json()
    underscore = client.get(f"{API}/notes/notes/search/", params={"query": "_"}, headers=alice).json()

    assert [n["titre"] for n in percent] == ["Remise de 50%"]
    assert underscore == []


def test_search_only_returns_own_notes(client, alice, eve):
    create_note(client, alice, titre="Budget confidentiel")

    assert client.get(f"{API}/notes/notes/search/", params={"query": "budget"}, headers=eve).json() == []


# --- Bug 11 : une version seulement quand le titre ou le contenu change

def versions(client, headers, note_id):
    return client.get(f"{API}/notes/notes/{note_id}/versions", headers=headers).json()


def test_pinning_or_retagging_does_not_create_versions(client, alice):
    note = create_note(client, alice)

    client.put(f"{API}/notes/notes/{note['id']}", json={"epingle": True}, headers=alice)
    client.put(f"{API}/notes/notes/{note['id']}", json={"tags": ["a", "b"]}, headers=alice)
    client.put(f"{API}/notes/notes/{note['id']}", json={"visibilite": "partage"}, headers=alice)
    # Enregistrement sans changement réel (le formulaire renvoie les mêmes valeurs)
    client.put(
        f"{API}/notes/notes/{note['id']}",
        json={"titre": note["titre"], "contenu": note["contenu"]},
        headers=alice,
    )

    assert versions(client, alice, note["id"]) == []


def test_editing_content_creates_one_version_with_previous_state(client, alice):
    note = create_note(client, alice, contenu="Version 1")

    client.put(f"{API}/notes/notes/{note['id']}", json={"contenu": "Version 2"}, headers=alice)

    history = versions(client, alice, note["id"])
    assert len(history) == 1
    assert history[0]["contenu"] == "Version 1"


# --- Bug 12 : restaurer une version ne touche ni la visibilité ni le lien public

def test_restoring_version_keeps_visibility_and_public_link(client, alice):
    note = create_note(client, alice, contenu="Brouillon privé")
    client.put(f"{API}/notes/notes/{note['id']}", json={"contenu": "Texte final"}, headers=alice)
    old_version = versions(client, alice, note["id"])[0]

    token = client.post(f"{API}/sharing/notes/{note['id']}/public-link", headers=alice).json()["data"]["token"]

    response = client.post(f"{API}/notes/notes/{note['id']}/versions/{old_version['id']}/restore", headers=alice)

    assert response.status_code == 200
    restored = response.json()
    assert restored["contenu"] == "Brouillon privé"
    assert restored["visibilite"] == "public"
    assert restored["token_publique"] == token
    assert client.get(f"{API}/sharing/public/{token}").json()["contenu"] == "Brouillon privé"


def test_write_recipient_restoring_version_cannot_change_visibility(client, alice, bob):
    note = create_note(client, alice, visibilite="partage", contenu="Avant")
    share(client, alice, note["id"], "bob@example.com", "write")
    client.put(f"{API}/notes/notes/{note['id']}", json={"contenu": "Après"}, headers=alice)
    client.put(f"{API}/notes/notes/{note['id']}", json={"visibilite": "prive"}, headers=alice)
    version = versions(client, alice, note["id"])[0]
    assert version["visibilite"] == "partage"

    response = client.post(f"{API}/notes/notes/{note['id']}/versions/{version['id']}/restore", headers=bob)
    assert response.status_code == 200

    assert client.get(f"{API}/notes/notes/{note['id']}", headers=alice).json()["visibilite"] == "prive"
