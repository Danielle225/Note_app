"""
Migration des données de la base SQLite (notes.db) vers PostgreSQL/Neon DB.

Usage :
    python scripts/migrate_sqlite_to_neon.py   (depuis le dossier backend/)

La connexion cible est lue depuis la variable DATABASE_URL (fichier .env).
La source peut être surchargée via la variable SQLITE_DB_PATH (défaut: notes.db).
"""
import os
import sys

from dotenv import load_dotenv

load_dotenv()

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker

from database.database import Base
from models.utilisateurs import Utilisateur  # noqa: F401 - enregistre les modèles
from models.notes import Note  # noqa: F401
from models.tag import Tag  # noqa: F401
from models.partage_note import PartageNote  # noqa: F401


# Ordre respectant les clés étrangères
TABLES = [
    "utilisateurs",
    "tags",
    "notes",
    "note_tags",
    "partage_notes",
]

# Colonnes booléennes stockées en entier (0/1) dans SQLite
BOOLEAN_COLUMNS = {"est_actif"}


def get_sqlite_engine(path: str):
    if not os.path.exists(path):
        print(f"❌ Fichier SQLite introuvable : {path}")
        sys.exit(1)
    return create_engine(
        f"sqlite:///{path}", connect_args={"check_same_thread": False}
    )


def copy_table(sqlite_conn, neon_session, table: str) -> int:
    columns = [
        row[1]
        for row in sqlite_conn.execute(
            text(f'PRAGMA table_info("{table}")')
        ).fetchall()
    ]
    if not columns:
        print(f"⚠️  Table '{table}' absente de SQLite, ignorée.")
        return 0

    rows = sqlite_conn.execute(
        text(f'SELECT {", ".join(columns)} FROM "{table}"')
    ).mappings().all()

    if not rows:
        print(f"ℹ️  Table '{table}' : aucune donnée à migrer.")
        return 0

    quoted_cols = ", ".join(f'"{c}"' for c in columns)
    placeholders = ", ".join(f":{c}" for c in columns)
    insert_sql = text(
        f'INSERT INTO "{table}" ({quoted_cols}) VALUES ({placeholders}) '
        f"ON CONFLICT DO NOTHING"
    )

    payload = []
    for row in rows:
        record = dict(row)
        for col in BOOLEAN_COLUMNS:
            if col in record and record[col] is not None:
                record[col] = bool(record[col])
        payload.append(record)

    neon_session.execute(insert_sql, payload)
    neon_session.commit()
    print(f"✅ Table '{table}' : {len(rows)} ligne(s) migrée(s).")
    return len(rows)


def reset_sequence(neon_session, table: str) -> None:
    neon_session.execute(
        text(
            "SELECT setval("
            f"pg_get_serial_sequence('{table}', 'id'), "
            f"COALESCE((SELECT MAX(id) FROM \"{table}\"), 1), "
            f"(SELECT COUNT(*) > 0 FROM \"{table}\")"
            ")"
        )
    )
    neon_session.commit()


def main() -> None:
    neon_url = os.getenv("DATABASE_URL", "")
    sqlite_path = os.getenv("SQLITE_DB_PATH", "notes.db")

    if not neon_url.startswith("postgres"):
        print("❌ DATABASE_URL doit pointer vers PostgreSQL (Neon).")
        print(f"   Valeur actuelle : {neon_url!r}")
        sys.exit(1)

    sqlite_engine = get_sqlite_engine(sqlite_path)
    neon_engine = create_engine(neon_url)

    print("🔌 Test de connexion à Neon...")
    try:
        with neon_engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        print("✅ Connexion à Neon réussie.")
    except Exception as exc:  # noqa: BLE001
        print(f"❌ Connexion à Neon impossible : {exc}")
        sys.exit(1)

    print("🛠️  Création des tables sur Neon (si absentes)...")
    Base.metadata.create_all(bind=neon_engine)
    existing = inspect(neon_engine).get_table_names()
    print(f"📋 Tables présentes sur Neon : {existing}")

    neon_session = sessionmaker(bind=neon_engine)()
    sqlite_conn = sqlite_engine.connect()

    total = 0
    try:
        for table in TABLES:
            total += copy_table(sqlite_conn, neon_session, table)

        for table in ("utilisateurs", "tags", "notes", "partage_notes"):
            reset_sequence(neon_session, table)
        print("🔢 Séquences des clés primaires réinitialisées.")
    finally:
        sqlite_conn.close()
        neon_session.close()

    print(f"\n🎉 Migration terminée : {total} ligne(s) copiée(s) vers Neon DB.")


if __name__ == "__main__":
    main()
