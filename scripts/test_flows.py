# -*- coding: utf-8 -*-
"""Test complet de tous les flux utilisateur ProLink Enterprise."""
import sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
import requests

BASE = "http://localhost:8000/api"
OK = 0; FAIL = 0

def login(email, pwd):
    r = requests.post(f"{BASE}/auth/login", json={"email": email, "password": pwd})
    return r.json()

def test(label, method, url, token=None, data=None, params=None):
    global OK, FAIL
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    try:
        fn = {"GET": requests.get, "POST": requests.post, "PUT": requests.put, "DELETE": requests.delete}[method]
        kwargs = dict(headers=headers, timeout=6)
        if data is not None: kwargs["json"] = data
        if params: kwargs["params"] = params
        r = fn(url, **kwargs)
        if r.status_code < 300:
            OK += 1
            info = ""
            try:
                d = r.json()
                if isinstance(d, list): info = f" [{len(d)} items]"
                elif isinstance(d, dict) and "total" in d: info = f" [total={d['total']}]"
                elif isinstance(d, dict) and "results" in d: info = f" [{len(d['results'])}/{d.get('total',0)}]"
            except: pass
            print(f"  OK   {label}{info}")
        else:
            FAIL += 1
            try: detail = r.json().get("detail", r.text[:100])
            except: detail = r.text[:100]
            print(f"  FAIL {label} [{r.status_code}] -- {detail}")
        return r.json() if r.status_code < 300 else None
    except Exception as e:
        FAIL += 1
        print(f"  ERR  {label} -- {e}")
        return None

adm  = login("admin@prolink.ci",    "Admin2026!")
cli  = login("client1@prolink.ci",  "Client2026!")
prov = login("provider1@prolink.ci","Provider2026!")
AT, AID = adm["access_token"],  str(adm["user_id"])
CT, CID = cli["access_token"],  str(cli["user_id"])
PT, PID = prov["access_token"], str(prov["user_id"])
print(f"Tokens OK — Admin={AID}, Client={CID}, Provider={PID}")

p = requests.get(f"{BASE}/users/providers/by-user/{PID}", headers={"Authorization": f"Bearer {PT}"}).json()
PROF_ID = str(p["id"])

# ── ADMIN PAGES ────────────────────────────────────────────────────────────────
print("\n=== COMPTE ADMIN ===")
test("GET /auth/me",             "GET",  f"{BASE}/auth/me",                     AT)
test("GET /auth/users",          "GET",  f"{BASE}/auth/users",                  AT)
test("GET payments/stats",       "GET",  f"{BASE}/payments/stats/revenue",      AT)
test("GET reviews/stats/global", "GET",  f"{BASE}/reviews/stats/global")
test("GET /auth/users/{id}",     "GET",  f"{BASE}/auth/users/{AID}",            AT)
test("GET categories/tree",      "GET",  f"{BASE}/categories/tree")
test("GET payments/plans",       "GET",  f"{BASE}/payments/plans")
test("GET content/posts",        "GET",  f"{BASE}/content/posts",               AT)
test("GET reviews/reviews",      "GET",  f"{BASE}/reviews/reviews",             AT)
test("GET verification/docs",    "GET",  f"{BASE}/verification/documents",      AT)

# ── CLIENT PAGES ───────────────────────────────────────────────────────────────
print("\n=== COMPTE CLIENT ===")
test("GET /auth/me",             "GET",  f"{BASE}/auth/me",                     CT)
test("GET missions",             "GET",  f"{BASE}/missions/missions",           CT, params={"client_id": CID})
test("GET client stats",         "GET",  f"{BASE}/missions/missions/stats/client/{CID}", CT)
test("GET subscriptions",        "GET",  f"{BASE}/payments/subscriptions",      CT, params={"user_id": CID})
test("GET payments history",     "GET",  f"{BASE}/payments/payments",           CT, params={"user_id": CID})
test("GET conversations",        "GET",  f"{BASE}/messages/conversations",      CT, params={"user_id": CID})
test("GET notifications",        "GET",  f"{BASE}/notifications/notifications", CT, params={"user_id": CID})
test("GET unread-count",         "GET",  f"{BASE}/notifications/users/{CID}/unread-count", CT)
test("GET search/providers",     "GET",  f"{BASE}/users/search/providers",      None, params={"limit": 5})

# Client publish mission
mission = test("POST mission (publish)", "POST", f"{BASE}/missions/missions", CT, {
    "title": "Dev API FastAPI", "description": "Backend senior", "budget": 250000,
    "category": "Informatique & Tech", "location": "Abidjan", "client_id": CID, "status": "open"
})
MID = str(mission["id"]) if mission else None

if MID:
    test("GET mission (workspace)", "GET", f"{BASE}/missions/missions/{MID}", CT)
    test("GET deliverables",        "GET", f"{BASE}/missions/missions/{MID}/deliverables", CT)

# Client settings update
test("PUT profile (client)", "PUT", f"{BASE}/auth/users/{CID}/profile", CT, {
    "full_name": "Kofi Asante", "phone": "+225 07 11 22 33"
})

# ── PROVIDER PAGES ─────────────────────────────────────────────────────────────
print("\n=== COMPTE PRESTATAIRE ===")
test("GET /auth/me",             "GET",  f"{BASE}/auth/me",                     PT)
test("GET provider profile",     "GET",  f"{BASE}/users/providers/by-user/{PID}", PT)
test("GET provider rating",      "GET",  f"{BASE}/reviews/providers/{PROF_ID}/rating")
test("GET missions (marketplace)","GET", f"{BASE}/missions/missions",           PT, params={"status": "open", "limit": 10})
test("GET proposals",            "GET",  f"{BASE}/missions/proposals",          PT, params={"provider_id": PID})
test("GET conversations",        "GET",  f"{BASE}/messages/conversations",      PT, params={"user_id": PID})
test("GET subscription",         "GET",  f"{BASE}/payments/subscriptions",      PT, params={"user_id": PID})
test("GET verif summary",        "GET",  f"{BASE}/verification/users/{PID}/verification-summary", PT)
test("GET verif documents",      "GET",  f"{BASE}/verification/documents",      PT, params={"user_id": PID})
test("GET reviews (provider)",   "GET",  f"{BASE}/reviews/providers/{PROF_ID}/reviews")

if MID:
    prop = test("POST proposal", "POST", f"{BASE}/missions/proposals", PT, {
        "mission_id": MID, "provider_id": PID,
        "amount": 230000, "message": "Je suis qualifie", "delivery_days": 7
    })

# Provider settings update
test("PUT provider profile", "PUT", f"{BASE}/users/providers/{PROF_ID}", PT, {
    "user_id": PID, "full_name": "Ibrahim Coulibaly",
    "title": "Developpeur Full-Stack Senior",
    "bio": "Dev passionne 8 ans exp.", "hourly_rate": 25000,
    "city": "Abidjan", "country": "Cote d Ivoire",
    "skills": ["React","Python","PostgreSQL"],
    "languages": ["Francais","Anglais"],
    "response_time": "< 24 heures", "is_available": True,
    "experience_years": 8, "location": "Abidjan",
    "subcategory_id": "", "certifications": [],
    "avatar_url": "", "portfolio": [], "presentation": "",
    "completion_rate": "98%"
})

# ── SHARED FLOWS ───────────────────────────────────────────────────────────────
print("\n=== FLUX CROISÉS ===")

# Messages
conv = test("POST conversation", "POST", f"{BASE}/messages/conversations", CT, {
    "participant_ids": [CID, PID], "title": "Discussion mission"
})
CONV_ID = str(conv["id"]) if conv else None
if CONV_ID:
    test("POST send message",  "POST", f"{BASE}/messages/messages", CT, {
        "conversation_id": CONV_ID, "sender_id": CID,
        "content": "Bonjour, disponible ?"
    })
    test("GET messages",       "GET",  f"{BASE}/messages/conversations/{CONV_ID}/messages", CT)
    test("PUT mark read",      "PUT",  f"{BASE}/messages/conversations/{CONV_ID}/read-all", PT,
         params={"user_id": PID})

# Review
test("POST review", "POST", f"{BASE}/reviews/reviews", CT, {
    "provider_id": PROF_ID, "client_id": CID,
    "rating": 5, "comment": "Excellent travail, tres professionnel"
})

# Notification
test("POST notification", "POST", f"{BASE}/notifications/notifications", AT, {
    "user_id": CID, "title": "Proposition recue",
    "message": "Un prestataire a repondu", "type": "info"
})

# Content/Portfolio
post = test("POST post portfolio", "POST", f"{BASE}/content/posts", PT, {
    "provider_id": PID, "title": "Refonte app Fintech",
    "content": "Conception et dev de l app", "category": "Tech"
})
POST_ID = str(post["id"]) if post else None
if POST_ID:
    test("POST like",          "POST", f"{BASE}/content/posts/{POST_ID}/like", CT, params={"user_id": CID})
    test("POST comment",       "POST", f"{BASE}/content/comments", CT, {
        "post_id": POST_ID, "user_id": CID, "content": "Beau travail !"
    })
    test("GET comments",       "GET",  f"{BASE}/content/posts/{POST_ID}/comments")

# Chatbot
r = test("POST chatbot", "POST", f"{BASE}/chatbot/chat", CT, {
    "user_id": CID, "message": "Comment trouver un prestataire ?"
})
if r: print(f"    Reponse: {str(r.get('response',''))[:80]}")

# ── SUMMARY ────────────────────────────────────────────────────────────────────
print(f"\n{'='*50}")
total = OK + FAIL
print(f"  RESULTATS : {OK}/{total} OK  |  {FAIL} echecs")
print(f"{'='*50}")
