# -*- coding: utf-8 -*-
"""
Script de creation des utilisateurs de test ProLink Enterprise
Executer: C:\\Python314\\python.exe scripts\\seed_test_users.py
"""
import sys
import os
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

import json
from datetime import datetime

try:
    import psycopg2
    from psycopg2.extras import RealDictCursor
except ImportError:
    os.system("C:\\Python314\\python.exe -m pip install psycopg2-binary")
    import psycopg2
    from psycopg2.extras import RealDictCursor

import hashlib

def hash_password(p):
    return hashlib.sha256(p.encode()).hexdigest()

DB_URL = "postgresql://postgres:12032004@localhost:5432/platform_db?client_encoding=utf8"

TEST_USERS = [
    {
        "full_name": "Admin ProLink",
        "email": "admin@prolink.ci",
        "password": "Admin2026!",
        "role": "admin",
        "is_active": True,
        "email_verified": True,
        "phone": "+225 07 00 00 01",
    },
    {
        "full_name": "Kofi Asante",
        "email": "client1@prolink.ci",
        "password": "Client2026!",
        "role": "client",
        "is_active": True,
        "email_verified": True,
        "phone": "+225 07 11 22 33",
    },
    {
        "full_name": "Awa Diallo",
        "email": "client2@prolink.ci",
        "password": "Client2026!",
        "role": "client",
        "is_active": True,
        "email_verified": True,
        "phone": "+225 05 44 55 66",
    },
    {
        "full_name": "Ibrahim Coulibaly",
        "email": "provider1@prolink.ci",
        "password": "Provider2026!",
        "role": "provider",
        "is_active": True,
        "email_verified": True,
        "phone": "+225 07 77 88 99",
    },
    {
        "full_name": "Fatima Ouedraogo",
        "email": "provider2@prolink.ci",
        "password": "Provider2026!",
        "role": "provider",
        "is_active": True,
        "email_verified": True,
        "phone": "+225 05 22 33 44",
    },
]

PROVIDER_PROFILES = {
    "provider1@prolink.ci": {
        "title": "Developpeur Full-Stack Senior",
        "bio": "Developpeur passionne avec 8 ans d'experience en React, FastAPI et PostgreSQL.",
        "hourly_rate": 25000,
        "skills": ["React", "Python", "PostgreSQL", "API REST", "Docker"],
        "city": "Abidjan",
        "country": "Cote d'Ivoire",
        "experience_years": 8,
    },
    "provider2@prolink.ci": {
        "title": "Designer UX/UI & Consultante Digitale",
        "bio": "Creatrice d'experiences digitales pour l'Afrique de l'Ouest. 50+ projets clients.",
        "hourly_rate": 18000,
        "skills": ["Figma", "Adobe XD", "Branding", "Tailwind CSS", "Motion Design"],
        "city": "Ouagadougou",
        "country": "Burkina Faso",
        "experience_years": 5,
    },
}


def connect():
    return psycopg2.connect(DB_URL)


def user_exists(cur, email):
    cur.execute("SELECT id FROM users WHERE email = %s", (email,))
    return cur.fetchone()


def insert_user(cur, user):
    hashed = hash_password(user["password"])
    cur.execute("""
        INSERT INTO users (email, password_hash, full_name, role, is_active, email_verified, phone, created_at)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        ON CONFLICT (email) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            password_hash = EXCLUDED.password_hash,
            role = EXCLUDED.role,
            is_active = EXCLUDED.is_active
        RETURNING id
    """, (
        user["email"], hashed, user["full_name"],
        user["role"], user["is_active"], user.get("email_verified", False),
        user.get("phone"), datetime.utcnow()
    ))
    row = cur.fetchone()
    return row["id"] if row else None


def insert_provider_profile(cur, user_id, email, profile):
    # user_id in provider_profiles is VARCHAR(50), store as string
    cur.execute("""
        INSERT INTO provider_profiles (
            user_id, title, bio, hourly_rate, skills,
            city, country, experience_years, full_name, created_at
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        ON CONFLICT (user_id) DO UPDATE SET
            title = EXCLUDED.title,
            bio = EXCLUDED.bio,
            hourly_rate = EXCLUDED.hourly_rate
    """, (
        str(user_id), profile["title"], profile["bio"],
        profile["hourly_rate"], json.dumps(profile["skills"]),
        profile["city"], profile["country"], profile["experience_years"],
        next(u["full_name"] for u in TEST_USERS if u["email"] == email),
        datetime.utcnow()
    ))


def main():
    print("=" * 60)
    print("  ProLink Enterprise - Creation des utilisateurs de test")
    print("=" * 60)

    try:
        conn = connect()
        conn.autocommit = False
        cur = conn.cursor(cursor_factory=RealDictCursor)
        print("\n[OK] Connexion PostgreSQL etablie\n")
    except Exception as e:
        print(f"[ERREUR] Connexion : {e}")
        sys.exit(1)

    created = 0
    updated = 0

    for user in TEST_USERS:
        try:
            existing = user_exists(cur, user["email"])
            user_id = insert_user(cur, user)
            if user_id is None and existing:
                user_id = existing[0]

            if user["role"] == "PROVIDER" and user["email"] in PROVIDER_PROFILES:
                insert_provider_profile(cur, user_id, user["email"], PROVIDER_PROFILES[user["email"]])

            if existing:
                print(f"  [UPDATE] {user['email']} ({user['role'].lower()})")
                updated += 1
            else:
                print(f"  [CREE]   {user['email']} ({user['role'].lower()}) - MDP: {user['password']}")
                created += 1

        except Exception as e:
            print(f"  [ERREUR] {user['email']}: {e}")
            conn.rollback()
            conn.autocommit = False

    try:
        conn.commit()
        print(f"\n[OK] {created} utilisateurs crees, {updated} mis a jour\n")
    except Exception as e:
        conn.rollback()
        print(f"\n[ERREUR] Commit: {e}")
    finally:
        cur.close()
        conn.close()

    print("=" * 60)
    print("  Comptes de test disponibles")
    print("=" * 60)
    print()
    for u in TEST_USERS:
        print(f"  [{u['role'].upper():10}]  {u['email']:35}  MDP: {u['password']}")
    print()
    print("  URL de connexion : http://localhost:3000/login")
    print()


if __name__ == "__main__":
    main()
