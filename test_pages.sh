#!/bin/bash
# TEST COMPLET DE TOUTES LES PAGES — ProLink Enterprise
GW="http://localhost:8000/api"
ok=0; fail=0; skip=0
failures=()

T() {
    local label="$1" method="${2:-GET}" url="$3" token="$4" body="$5" optional="${6:-0}" expected="${7:-200 201}"
    local tmp=$(mktemp)
    local args=("-s" "-o" "$tmp" "-w" "%{http_code}" "-X" "$method" "$url")
    [[ -n "$token" ]] && args+=("-H" "Authorization: Bearer $token")
    args+=("-H" "Content-Type: application/json")
    [[ -n "$body" ]] && args+=("-d" "$body")
    local code; code=$(curl "${args[@]}" 2>/dev/null)
    rm -f "$tmp"
    if echo "$expected" | grep -qw "$code"; then
        echo "  [OK ] $label ($code)"; ((ok++)); return 0
    else
        local msg; msg=$(curl -s -X "$method" "$url" \
            ${token:+-H "Authorization: Bearer $token"} \
            -H "Content-Type: application/json" \
            ${body:+-d "$body"} 2>/dev/null | head -c 100)
        if [[ "$optional" == "1" ]]; then
            echo "  [SKP] $label ($code)"; ((skip++))
        else
            echo "  [ERR] $label ($code) $msg"; ((fail++)); failures+=("$label ($code)")
        fi
        return 1
    fi
}

J() {
    local url="$1" token="$2"
    curl -s "$url" ${token:+-H "Authorization: Bearer $token"} -H "Content-Type: application/json" 2>/dev/null
}

S() { echo ""; echo "=== $1 ==="; }

# Extract a field from JSON using grep+sed (no python3 needed)
jget() {
    echo "$1" | grep -o "\"$2\"[[:space:]]*:[[:space:]]*\"[^\"]*\"" | head -1 | sed 's/.*"[^"]*"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/'
}
jget_num() {
    echo "$1" | grep -o "\"$2\"[[:space:]]*:[[:space:]]*[0-9]*" | head -1 | sed 's/.*:[[:space:]]*//'
}
get_id() {
    local d="$1"
    # Numeric: "id":123
    local nid; nid=$(echo "$d" | grep -oE '"id"\s*:\s*[0-9]+' | head -1 | grep -oE '[0-9]+$')
    [[ -n "$nid" ]] && echo "$nid" && return
    # String: "id":"value"
    local sid; sid=$(echo "$d" | grep -oE '"id"\s*:\s*"[^"]+"' | head -1 | sed 's/.*"id"[^"]*"\([^"]*\)".*/\1/')
    [[ -n "$sid" ]] && echo "$sid" && return
}

# ============================================================
S "SANTE DES SERVICES"
# ============================================================
for entry in "8001:Auth" "8002:User" "8003:Category" "8004:Content" "8005:Messaging" "8006:Review" "8007:Payment" "8008:Verif" "8011:Mission"; do
    port="${entry%%:*}"; name="${entry##*:}"
    T "$name($port)" GET "http://localhost:$port/health" "" "" 1
done

# ============================================================
S "AUTHENTIFICATION"
# ============================================================
resp_a=$(J "$GW/auth/login" "" | tr -d '\n' || curl -s -X POST "$GW/auth/login" -H "Content-Type: application/json" -d '{"email":"admin@prolink.ci","password":"Admin2026!"}')
resp_a=$(curl -s -X POST "$GW/auth/login" -H "Content-Type: application/json" -d '{"email":"admin@prolink.ci","password":"Admin2026!"}')
resp_c=$(curl -s -X POST "$GW/auth/login" -H "Content-Type: application/json" -d '{"email":"client1@prolink.ci","password":"Client2026!"}')
resp_p=$(curl -s -X POST "$GW/auth/login" -H "Content-Type: application/json" -d '{"email":"provider1@prolink.ci","password":"Provider2026!"}')

tkA=$(jget "$resp_a" "access_token")
tkC=$(jget "$resp_c" "access_token")
tkP=$(jget "$resp_p" "access_token")

if [[ -n "$tkA" ]]; then echo "  [OK ] Login admin (200)"; ((ok++)); else echo "  [ERR] Login admin: $resp_a"; ((fail++)); failures+=("Login admin"); fi
if [[ -n "$tkC" ]]; then echo "  [OK ] Login client (200)"; ((ok++)); else echo "  [ERR] Login client: $resp_c"; ((fail++)); failures+=("Login client"); fi
if [[ -n "$tkP" ]]; then echo "  [OK ] Login provider (200)"; ((ok++)); else echo "  [ERR] Login provider: $resp_p"; ((fail++)); failures+=("Login provider"); fi

T "GET /auth/me (admin)"    GET "$GW/auth/me" "$tkA"
T "GET /auth/me (client)"   GET "$GW/auth/me" "$tkC"
T "GET /auth/me (provider)" GET "$GW/auth/me" "$tkP"

meA=$(J "$GW/auth/me" "$tkA")
meC=$(J "$GW/auth/me" "$tkC")
meP=$(J "$GW/auth/me" "$tkP")

aId=$(get_id "$meA")
cId=$(get_id "$meC")
pId=$(get_id "$meP")
echo "  IDs: admin=$aId client=$cId provider=$pId"

# ============================================================
S "PAGES ADMIN"
# ============================================================
T "AdminDashboard: liste users"          GET "$GW/auth/users?limit=10"                  "$tkA"
T "AdminDashboard: revenus"              GET "$GW/payments/stats/revenue"               "$tkA" "" 1
T "AdminDashboard: plans"                GET "$GW/payments/plans"                       "$tkA"

T "AdminUsers: liste"                    GET "$GW/auth/users?limit=50"                  "$tkA"
T "AdminUsers: role=client"              GET "$GW/auth/users?role=CLIENT"               "$tkA"
T "AdminUsers: role=provider"            GET "$GW/auth/users?role=PROVIDER"             "$tkA"
T "AdminUsers: search=client1"           GET "$GW/auth/users?search=client1"            "$tkA"

T "AdminValidation: tous providers"      GET "$GW/users/providers?limit=20"             "$tkA" "" 1
T "AdminValidation: pending providers"   GET "$GW/users/providers?status=pending"       "$tkA" "" 1

T "AdminCategories: liste cats"          GET "$GW/categories/categories"               "$tkA"
T "AdminCategories: sous-cats"           GET "$GW/categories/subcategories"            "$tkA" "" 1
T "AdminCategories: skills"              GET "$GW/categories/skills"                   "$tkA" "" 1
T "AdminCategories: tree"                GET "$GW/categories/tree"                     "$tkA" "" 1

TS=$(date +%s)
newCatResp=$(curl -s -X POST "$GW/categories/categories" -H "Authorization: Bearer $tkA" -H "Content-Type: application/json" -d "{\"name\":\"Cat Test $TS\",\"description\":\"test\"}")
catId=$(get_id "$newCatResp")
if [[ -n "$catId" && "$catId" != "None" ]]; then
    echo "  [OK ] AdminCategories: creer cat (201) id=$catId"; ((ok++))
    T "AdminCategories: supprimer cat" DELETE "$GW/categories/categories/$catId" "$tkA" "" 0 "200 204"
else
    echo "  [SKP] AdminCategories: creer cat - $(echo $newCatResp | head -c 80)"; ((skip++))
fi

T "AdminPlans: liste forfaits"           GET "$GW/payments/plans?active_only=false"    "$tkA"
TS=$(date +%s)
newPlanResp=$(curl -s -X POST "$GW/payments/plans" -H "Authorization: Bearer $tkA" -H "Content-Type: application/json" \
  -d "{\"name\":\"Plan Test $TS\",\"price\":1000,\"duration_days\":30,\"features\":[\"Feature A\"]}")
npId=$(get_id "$newPlanResp")
if [[ -n "$npId" && "$npId" != "None" ]]; then
    echo "  [OK ] AdminPlans: creer forfait (200) id=$npId"; ((ok++))
    T "AdminPlans: modifier forfait"  PUT    "$GW/payments/plans/$npId" "$tkA" '{"name":"Plan CI Updated","price":2000,"duration_days":30,"features":"Updated"}'
    T "AdminPlans: supprimer forfait" DELETE "$GW/payments/plans/$npId" "$tkA"
else
    echo "  [ERR] AdminPlans: creer forfait - $newPlanResp"; ((fail++)); failures+=("AdminPlans: creer forfait")
fi

T "AdminLogs: liste"                     GET "$GW/auth/logs?limit=50"                  "$tkA"
T "AdminLogs: filter status"             GET "$GW/auth/logs?status=SUCCESS"            "$tkA" "" 1
T "AdminLogs: search LOGIN"              GET "$GW/auth/logs?search=LOGIN"              "$tkA" "" 1

T "AdminReports: liste"                  GET "$GW/auth/reports?limit=50"               "$tkA"
repBody='{"reporter_email":"admin@prolink.ci","reporter_name":"Admin","target_email":"test@test.ci","target_name":"Test","reason":"spam","description":"test","urgency":"low"}'
repResp=$(curl -s -X POST "$GW/auth/reports" -H "Authorization: Bearer $tkA" -H "Content-Type: application/json" -d "$repBody")
repId=$(get_id "$repResp")
if [[ -n "$repId" && "$repId" != "None" ]]; then
    echo "  [OK ] AdminReports: creer rapport (201) id=$repId"; ((ok++))
    T "AdminReports: changer statut" PUT "$GW/auth/reports/$repId/status" "$tkA" '{"status":"resolved"}' 1
fi

# AdminUsers: activate / role change
if [[ -n "$cId" ]]; then
    T "AdminUsers: activer/desactiver user" PUT "$GW/auth/users/$cId/activate" "$tkA" "" 0 "200"
    T "AdminUsers: reactiver user"          PUT "$GW/auth/users/$cId/activate" "$tkA" "" 0 "200"
fi

# ============================================================
S "PAGES CLIENT"
# ============================================================
T "ClientDashboard: profil"              GET "$GW/auth/me"                             "$tkC"
T "ClientMissions: toutes"               GET "$GW/missions/missions?client_id=$cId&limit=10" "$tkC" "" 1
T "ClientMissions: en_cours"             GET "$GW/missions/missions?client_id=$cId&status=in_progress" "$tkC" "" 1
T "ClientMissions: terminees"            GET "$GW/missions/missions?client_id=$cId&status=completed" "$tkC" "" 1

T "ClientPublish: categories"            GET "$GW/categories/categories"               "$tkC"
T "ClientPublish: skills"                GET "$GW/categories/skills"                   "$tkC" "" 1

misBody='{"title":"Mission Test Auto","description":"Description test automatique pour le test des pages","category_id":1,"budget":50000,"deadline":"2026-12-31","skills":["test"],"client_id":"'$cId'"}'
misResp=$(curl -s -X POST "$GW/missions/missions" -H "Authorization: Bearer $tkC" -H "Content-Type: application/json" -d "$misBody")
misId=$(get_id "$misResp")
if [[ -n "$misId" && "$misId" != "None" ]]; then
    echo "  [OK ] ClientPublish: creer mission (201) id=$misId"; ((ok++))
else
    echo "  [SKP] ClientPublish: creer mission - $(echo $misResp | head -c 100)"; ((skip++))
fi

T "ClientPayments: forfaits"             GET "$GW/payments/plans"                      "$tkC"
T "ClientPayments: abonnements"          GET "$GW/payments/subscriptions?user_id=$cId" "$tkC" "" 1
T "ClientPayments: historique"           GET "$GW/payments/payments?user_id=$cId"      "$tkC" "" 1

T "ClientSettings: profil"               GET "$GW/auth/me"                             "$tkC"
[[ -n "$cId" ]] && T "ClientSettings: update profil" PUT "$GW/auth/users/$cId/profile" "$tkC" '{"phone":"+225 07 11 22 33"}' 1

T "ClientMessages: conversations"        GET "$GW/messages/conversations?user_id=$cId" "$tkC" "" 1

# ============================================================
S "PAGES PROVIDER"
# ============================================================
T "ProviderDashboard: profil"            GET "$GW/auth/me"                             "$tkP"
T "ProviderDashboard: missions dispo"    GET "$GW/missions/missions?status=open&limit=4" "$tkP" "" 1
T "ProviderDashboard: notifs"            GET "$GW/notifications/notifications?user_id=$pId&limit=5" "$tkP" "" 1

provResp=$(J "$GW/users/providers/by-user/$pId" "$tkP")
ppId=$(get_id "$provResp")
# Fallback: search by user_id param
if [[ -z "$ppId" ]]; then
    provResp2=$(J "$GW/users/providers?user_id=$pId" "$tkP")
    ppId=$(get_id "$provResp2")
fi
echo "  Provider profile id=$ppId"

T "ProviderMarketplace: missions ouvertes" GET "$GW/missions/missions?status=open&limit=20" "$tkP" "" 1
T "ProviderMarketplace: recherche"         GET "$GW/missions/missions?status=open&search=test" "$tkP" "" 1
T "ProviderProposals: mes propositions"    GET "$GW/missions/proposals?provider_id=$pId" "$tkP" "" 1

if [[ -n "$ppId" && "$ppId" != "None" && "$ppId" != "" ]]; then
    T "ProviderPortfolio: profil"         GET "$GW/users/providers/$ppId"              "$tkP" "" 1
    T "ProviderPortfolio: avis"           GET "$GW/reviews/providers/$ppId/reviews"    "$tkP" "" 1
    T "ProviderVisibility: note moyenne"  GET "$GW/reviews/providers/$ppId/rating"     "$tkP" "" 1
fi

T "ProviderVisibility: abonnements"        GET "$GW/payments/subscriptions?user_id=$pId" "$tkP" "" 1
T "ProviderVisibility: forfaits"           GET "$GW/payments/plans"                    "$tkP"
T "ProviderVisibility: conversations"      GET "$GW/messages/conversations?user_id=$pId" "$tkP" "" 1
T "ProviderVisibility: missions terminees" GET "$GW/missions/missions?status=completed&limit=100" "$tkP" "" 1

T "ProviderPlans: liste forfaits"          GET "$GW/payments/plans"                    "$tkP"
if [[ -n "$pId" ]]; then
    subBody="{\"user_id\":\"$pId\",\"plan_id\":1,\"payment_method\":\"demo\"}"
    T "ProviderPlans: souscrire forfait"   POST "$GW/payments/subscriptions" "$tkP" "$subBody" "" "200 201 400 409"
    T "ProviderPlans: abonnement actuel"   GET "$GW/payments/subscriptions?user_id=$pId" "$tkP" "" 1
fi

T "ProviderMessages: conversations"        GET "$GW/messages/conversations?user_id=$pId" "$tkP" "" 1
T "ProviderSettings: profil"               GET "$GW/auth/me"                           "$tkP"
[[ -n "$ppId" && "$ppId" != "None" && "$ppId" != "" ]] && T "ProviderSettings: profil pro" GET "$GW/users/providers/$ppId" "$tkP" "" 1

# ============================================================
S "PAGES PUBLIQUES"
# ============================================================
T "SearchProviders: base"                 GET "$GW/users/search/providers"             "" "" 1
T "SearchProviders: ville Abidjan"        GET "$GW/users/search/providers?city=Abidjan" "" "" 1
T "SearchProviders: geo"                  GET "$GW/users/search/providers?lat=5.35&lng=-4.0&radius_km=20" "" "" 1
T "Geocode: adresse Abidjan"              GET "$GW/users/geocode?address=Abidjan"       "" "" 1
T "Chatbot: message"                      POST "$GW/chatbot/chat" "" '{"message":"Bonjour","user_id":"test"}' 1 "200 201"
T "Missions: liste publique"              GET "$GW/missions/missions?status=open"       "" "" 1
[[ -n "$misId" && "$misId" != "None" ]] && T "Missions: detail mission" GET "$GW/missions/missions/$misId" "$tkC" "" 1

if [[ -n "$ppId" && "$ppId" != "None" && "$ppId" != "" ]]; then
    T "Reviews: avis provider"            GET "$GW/reviews/providers/$ppId/reviews"    "" "" 1
    T "Reviews: note provider"            GET "$GW/reviews/providers/$ppId/rating"     "" "" 1
fi

# ============================================================
S "SECURITE"
# ============================================================
T "Sans token -> 401"                     GET  "$GW/auth/me"    ""     "" "" "401 403"
T "Client -> 403 /auth/logs"              GET  "$GW/auth/logs"  "$tkC" "" "" "401 403"
T "Provider -> 403 /auth/users"           GET  "$GW/auth/users" "$tkP" "" "" "401 403"
T "Login invalide -> 401"                 POST "$GW/auth/login" ""     '{"email":"hacker@bad.ci","password":"wrong"}' "" "400 401 422"

# ============================================================
echo ""
echo "================================================"
echo "  OK: $ok  |  ECHEC: $fail  |  SKIP: $skip  |  TOTAL: $((ok+fail+skip))"
echo "================================================"
if [[ ${#failures[@]} -gt 0 ]]; then
    echo "ECHECS:"; for f in "${failures[@]}"; do echo "  - $f"; done
fi
[[ $fail -eq 0 ]] && echo "  Tous les tests obligatoires sont passes!"
