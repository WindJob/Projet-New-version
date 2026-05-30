# TEST COMPLET DE TOUTES LES PAGES
$GW = "http://localhost:8000/api"
$ok = 0; $fail = 0; $skip = 0
$failures = @()

function T {
    param([string]$L,[string]$M="GET",[string]$U,[hashtable]$H=@{},[string]$B=$null,[int[]]$E=@(200,201),[switch]$O)
    try {
        $p = @{ Uri=$U; Method=$M; Headers=$H; TimeoutSec=10; UseBasicParsing=$true; ErrorAction="Stop" }
        if ($B) { $p.Body = $B }
        $r = Invoke-WebRequest @p
        $c = [int]$r.StatusCode
        if ($c -in $E) {
            Write-Host "  [OK ] $L ($c)" -ForegroundColor Green
            $script:ok++
            return ($r.Content | ConvertFrom-Json)
        } else {
            Write-Host "  [ERR] $L code=$c" -ForegroundColor Red
            $script:fail++; $script:failures += "$L ($c)"; return $null
        }
    } catch {
        $c = 0; try { $c = [int]$_.Exception.Response.StatusCode } catch {}
        $m2 = if ($_.ErrorDetails.Message) { $_.ErrorDetails.Message } else { $_.Exception.Message }
        $m2 = $m2.Substring(0, [Math]::Min(90,$m2.Length))
        if ($O) { Write-Host "  [SKP] $L ($c)" -ForegroundColor DarkYellow; $script:skip++ }
        else    { Write-Host "  [ERR] $L ($c) $m2" -ForegroundColor Red; $script:fail++; $script:failures += "$L ($c)" }
        return $null
    }
}
function H { param([string]$tk) return @{ "Authorization"="Bearer $tk"; "Content-Type"="application/json" } }
function S { param([string]$t) Write-Host ""; Write-Host "=== $t ===" -ForegroundColor Cyan }

# ===========================
S "SANTE DES SERVICES"
# ===========================
$svcs = @("http://localhost:8001/health","http://localhost:8002/health","http://localhost:8003/health",
          "http://localhost:8004/health","http://localhost:8005/health","http://localhost:8006/health",
          "http://localhost:8007/health","http://localhost:8008/health","http://localhost:8011/health")
$names = @("Auth(8001)","User(8002)","Category(8003)","Content(8004)","Messaging(8005)",
           "Review(8006)","Payment(8007)","Verif(8008)","Mission(8011)")
for ($i=0;$i -lt $svcs.Count;$i++) { T -L $names[$i] -U $svcs[$i] -O | Out-Null }

# ===========================
S "AUTHENTIFICATION"
# ===========================
$h0 = @{ "Content-Type"="application/json" }

$rA = T -L "Login admin"    -M POST -U "$GW/auth/login" -H $h0 -B '{"email":"admin@prolink.ci","password":"Admin123!"}' -E @(200)
$rC = T -L "Login client"   -M POST -U "$GW/auth/login" -H $h0 -B '{"email":"client1@prolink.ci","password":"Admin123!"}' -E @(200)
$rP = T -L "Login provider" -M POST -U "$GW/auth/login" -H $h0 -B '{"email":"provider1@prolink.ci","password":"Admin123!"}' -E @(200)

$tkA = $rA.access_token; $tkC = $rC.access_token; $tkP = $rP.access_token
$hA = H $tkA; $hC = H $tkC; $hP = H $tkP

$meA = T -L "GET /auth/me (admin)"    -U "$GW/auth/me" -H $hA -O
$meC = T -L "GET /auth/me (client)"   -U "$GW/auth/me" -H $hC -O
$meP = T -L "GET /auth/me (provider)" -U "$GW/auth/me" -H $hP -O

$aId = $meA.id; $cId = $meC.id; $pId = $meP.id
Write-Host "  IDs — admin=$aId client=$cId provider=$pId" -ForegroundColor DarkCyan

# ===========================
S "PAGES ADMIN"
# ===========================
# AdminDashboard
T -L "AdminDashboard: stats users"      -U "$GW/auth/stats"                     -H $hA | Out-Null
T -L "AdminDashboard: liste users"      -U "$GW/auth/users?limit=10"             -H $hA | Out-Null
T -L "AdminDashboard: revenus"          -U "$GW/payments/stats/revenue"          -H $hA -O | Out-Null

# AdminUsers
T -L "AdminUsers: liste"                -U "$GW/auth/users?limit=50"             -H $hA | Out-Null
T -L "AdminUsers: role=client"          -U "$GW/auth/users?role=client"          -H $hA | Out-Null
T -L "AdminUsers: role=provider"        -U "$GW/auth/users?role=provider"        -H $hA | Out-Null
T -L "AdminUsers: search=client1"       -U "$GW/auth/users?search=client1"       -H $hA | Out-Null

# AdminValidation
T -L "AdminValidation: providers"       -U "$GW/users/providers?limit=20"        -H $hA -O | Out-Null
T -L "AdminValidation: pending"         -U "$GW/users/providers?status=pending"  -H $hA -O | Out-Null

# AdminCategories
T -L "AdminCategories: liste"           -U "$GW/categories"                      -H $hA | Out-Null
T -L "AdminCategories: sous-cats"       -U "$GW/categories/subcategories"        -H $hA -O | Out-Null
T -L "AdminCategories: skills"          -U "$GW/categories/skills"               -H $hA -O | Out-Null
$newCat = '{"name":"Cat Test Auto","description":"test"}'
$createdCat = T -L "AdminCategories: creer cat"  -M POST -U "$GW/categories"     -H $hA -B $newCat -E @(200,201) -O
if ($createdCat.id) {
    T -L "AdminCategories: supprimer cat" -M DELETE -U "$GW/categories/$($createdCat.id)" -H $hA -E @(200,204) -O | Out-Null
}

# AdminPlans
$plans = T -L "AdminPlans: liste forfaits" -U "$GW/payments/plans?active_only=false" -H $hA
$np = T -L "AdminPlans: creer forfait" -M POST -U "$GW/payments/plans" -H $hA -B '{"name":"Plan CI Test","price":1000,"duration_days":30,"features":["Feature A"]}' -E @(200,201)
if ($np.id) {
    $upd = '{"name":"Plan CI Updated","price":2000,"duration_days":30,"features":"Updated feat"}'
    T -L "AdminPlans: modifier forfait"  -M PUT    -U "$GW/payments/plans/$($np.id)" -H $hA -B $upd -E @(200) | Out-Null
    T -L "AdminPlans: supprimer forfait" -M DELETE -U "$GW/payments/plans/$($np.id)" -H $hA -E @(200) | Out-Null
}

# AdminLogs
T -L "AdminLogs: liste"                 -U "$GW/auth/logs?limit=50"              -H $hA | Out-Null
T -L "AdminLogs: filter status"         -U "$GW/auth/logs?status=SUCCESS"        -H $hA -O | Out-Null
T -L "AdminLogs: search LOGIN"          -U "$GW/auth/logs?search=LOGIN"          -H $hA -O | Out-Null

# AdminReports
T -L "AdminReports: liste"              -U "$GW/auth/reports?limit=50"           -H $hA | Out-Null
$repB = '{"reporter_email":"admin@prolink.ci","reporter_name":"Admin","target_email":"test@test.ci","target_name":"Test User","reason":"spam","description":"test report","urgency":"low"}'
$newRep = T -L "AdminReports: creer rapport" -M POST -U "$GW/auth/reports" -H $hA -B $repB -E @(200,201) -O
if ($newRep.id) {
    T -L "AdminReports: changer statut" -M PUT -U "$GW/auth/reports/$($newRep.id)/status" -H $hA -B '{"status":"resolved"}' -E @(200) -O | Out-Null
}

# ===========================
S "PAGES CLIENT"
# ===========================
T -L "ClientDashboard: profil"          -U "$GW/auth/me"                         -H $hC | Out-Null

$mUrl1 = "$GW/missions?client_id=$cId" + "&limit=10"
$mUrl2 = "$GW/missions?client_id=$cId" + "&status=active"
$mUrl3 = "$GW/missions?client_id=$cId" + "&status=completed"
T -L "ClientDashboard: missions"        -U $mUrl1                                -H $hC -O | Out-Null
T -L "ClientMissions: actives"          -U $mUrl2                                -H $hC -O | Out-Null
T -L "ClientMissions: terminees"        -U $mUrl3                                -H $hC -O | Out-Null

T -L "ClientPublish: categories"        -U "$GW/categories"                      -H $hC | Out-Null
T -L "ClientPublish: skills"            -U "$GW/categories/skills"               -H $hC -O | Out-Null

$misB = '{"title":"Mission Test Auto","description":"Description test automatique","category_id":1,"budget":50000,"deadline":"2026-12-31","skills":["test"]}'
$newMis = T -L "ClientPublish: creer mission" -M POST -U "$GW/missions" -H $hC -B $misB -E @(200,201) -O
$misId = $newMis.id

T -L "ClientPayments: forfaits"         -U "$GW/payments/plans"                  -H $hC | Out-Null
T -L "ClientPayments: abonnements"      -U "$GW/payments/subscriptions?user_id=$cId" -H $hC -O | Out-Null
T -L "ClientPayments: historique"       -U "$GW/payments/payments?user_id=$cId"  -H $hC -O | Out-Null

T -L "ClientSettings: profil"           -U "$GW/auth/me"                         -H $hC | Out-Null
if ($cId) {
    T -L "ClientSettings: update nom"   -M PUT -U "$GW/auth/users/$cId" -H $hC -B '{"first_name":"Client","last_name":"One"}' -E @(200) -O | Out-Null
}

T -L "ClientMessages: conversations"    -U "$GW/messages/conversations?user_id=$cId" -H $hC -O | Out-Null
T -L "ClientReviews: avis du client"    -U "$GW/reviews/by-user?user_id=$cId"    -H $hC -O | Out-Null

# ===========================
S "PAGES PROVIDER"
# ===========================
T -L "ProviderDashboard: profil"        -U "$GW/auth/me"                         -H $hP | Out-Null
T -L "ProviderDashboard: missions dispo"-U "$GW/missions?status=open&limit=4"    -H $hP -O | Out-Null
T -L "ProviderDashboard: notifs"        -U "$GW/notifications?user_id=$pId" + "&limit=5" -H $hP -O | Out-Null

$provProfs = T -L "Provider: profil provider"  -U "$GW/users/providers?user_id=$pId" -H $hP -O
$ppId = $null
if ($provProfs -is [array] -and $provProfs.Count -gt 0) { $ppId = $provProfs[0].id }
elseif ($provProfs.id) { $ppId = $provProfs.id }
Write-Host "  Provider profile id=$ppId" -ForegroundColor DarkCyan

T -L "ProviderMarketplace: ouvertes"    -U "$GW/missions?status=open&limit=20"   -H $hP -O | Out-Null
T -L "ProviderMarketplace: recherche"   -U "$GW/missions?status=open&search=test"-H $hP -O | Out-Null
T -L "ProviderProposals: mes propals"   -U "$GW/missions/proposals?provider_id=$pId" -H $hP -O | Out-Null

if ($ppId) {
    T -L "ProviderPortfolio: profil"    -U "$GW/users/providers/$ppId"           -H $hP -O | Out-Null
    T -L "ProviderPortfolio: avis recus"-U "$GW/reviews/provider/$ppId"          -H $hP -O | Out-Null
    T -L "ProviderVisibility: note"     -U "$GW/reviews/provider/$ppId/rating"   -H $hP -O | Out-Null
}

T -L "ProviderVisibility: abonnements" -U "$GW/payments/subscriptions?user_id=$pId" -H $hP -O | Out-Null
T -L "ProviderVisibility: forfaits"    -U "$GW/payments/plans"                  -H $hP | Out-Null
T -L "ProviderVisibility: messages"    -U "$GW/messages/conversations?user_id=$pId" -H $hP -O | Out-Null
$mUrl4 = "$GW/missions?status=completed" + "&limit=100"
T -L "ProviderVisibility: missions term" -U $mUrl4                              -H $hP -O | Out-Null

T -L "ProviderPlans: liste"             -U "$GW/payments/plans"                  -H $hP | Out-Null
if ($pId) {
    $subB = "{`"user_id`":`"$pId`",`"plan_id`":1,`"payment_method`":`"demo`"}"
    T -L "ProviderPlans: souscrire"     -M POST -U "$GW/payments/subscriptions" -H $hP -B $subB -E @(200,201,400,409) | Out-Null
    T -L "ProviderPlans: abonnement"    -U "$GW/payments/subscriptions?user_id=$pId" -H $hP -O | Out-Null
}

T -L "ProviderMessages: conversations" -U "$GW/messages/conversations?user_id=$pId" -H $hP -O | Out-Null
T -L "ProviderSettings: profil"        -U "$GW/auth/me"                         -H $hP | Out-Null
if ($ppId) {
    T -L "ProviderSettings: profil pro" -U "$GW/users/providers/$ppId"          -H $hP -O | Out-Null
}

# ===========================
S "PAGES PUBLIQUES"
# ===========================
T -L "SearchProviders: base"           -U "$GW/users/search/providers"           -O | Out-Null
T -L "SearchProviders: ville=Abidjan"  -U "$GW/users/search/providers?city=Abidjan" -O | Out-Null
T -L "SearchProviders: skills"         -U "$GW/users/search/providers?skills=Plomberie" -O | Out-Null
T -L "SearchProviders: geo lat/lng"    -U "$GW/users/search/providers?lat=5.35&lng=-4.0&radius_km=20&sort_by=distance" -O | Out-Null
T -L "Geocode: adresse"                -U "$GW/users/geocode?address=Abidjan"    -O | Out-Null
T -L "Chatbot: message"                -M POST -U "$GW/chatbot/chat" -H $h0 -B '{"message":"Bonjour","user_id":"test"}' -E @(200,201) -O | Out-Null
T -L "Missions: liste publique"        -U "$GW/missions?status=open"             -O | Out-Null
if ($misId) {
    T -L "Missions: detail mission"    -U "$GW/missions/$misId"                  -H $hC -O | Out-Null
}
if ($ppId) {
    T -L "Reviews: avis provider"      -U "$GW/reviews/provider/$ppId"           -O | Out-Null
}

# ===========================
S "SECURITE"
# ===========================
T -L "Sans token -> 401"               -U "$GW/auth/me"                          -H $h0 -E @(401,403) | Out-Null
T -L "Client -> 403 /auth/logs"        -U "$GW/auth/logs"                        -H $hC -E @(401,403) | Out-Null
T -L "Provider -> 403 /auth/users"     -U "$GW/auth/users"                       -H $hP -E @(401,403) | Out-Null
T -L "Login invalide -> 401"           -M POST -U "$GW/auth/login" -H $h0 -B '{"email":"hacker@bad.ci","password":"wrong"}' -E @(401,400,422) | Out-Null

# ===========================
$tot = $ok + $fail + $skip
Write-Host ""
Write-Host "================================================" -ForegroundColor White
Write-Host "  OK: $ok  |  ECHEC: $fail  |  SKIP: $skip  |  TOTAL: $tot" -ForegroundColor White
Write-Host "================================================" -ForegroundColor White
if ($failures.Count -gt 0) {
    Write-Host "ECHECS:" -ForegroundColor Red
    $failures | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
}
if ($fail -eq 0) { Write-Host "  Tous les tests obligatoires sont passes!" -ForegroundColor Green }
