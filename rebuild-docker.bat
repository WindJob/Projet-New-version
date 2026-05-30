@echo off
REM Script de rebuild Docker pour Windows
REM Usage: rebuild-docker.bat [quick|full|clean]

setlocal enabledelayedexpansion

REM Couleurs
for /F %%A in ('echo prompt $H ^| cmd') do set "BS=%%A"

if "%1"=="" (
    set MODE=quick
) else (
    set MODE=%1
)

echo.
echo ===========================================================
echo   🐳 Docker Rebuild Script - ServiceHub
echo ===========================================================
echo.
echo Mode selectionne: %MODE%
echo.

if "%MODE%"=="quick" (
    echo.
    echo 🚀 Mode Rebuild QUICK - Frontend seulement
    echo ───────────────────────────────────────────────────────
    echo.

    echo [1/3] Building frontend image...
    docker-compose build --no-cache frontend
    if errorlevel 1 (
        echo ❌ Build failed!
        exit /b 1
    )
    echo ✅ Frontend build successful!
    echo.

    echo [2/3] Restarting frontend container...
    docker-compose restart frontend
    echo ✅ Frontend restarted!
    echo.

    echo [3/3] Verification...
    timeout /t 5 /nobreak
    docker-compose ps
    echo.
    echo ✅ Rebuild QUICK completed!
    echo 🌐 Frontend available: http://localhost:3000

) else if "%MODE%"=="full" (
    echo.
    echo 🔨 Mode Rebuild FULL - Complet 30-45 minutes
    echo ───────────────────────────────────────────────────────
    echo.
    echo ⏱️  Ceci peut prendre 30-45 minutes. Patience...
    timeout /t 3 /nobreak
    echo.

    echo [1/5] Stopping all containers...
    docker-compose down
    echo ✅ Containers stopped!
    echo.

    echo [2/5] Rebuilding all images (NO CACHE)...
    docker-compose build --no-cache
    if errorlevel 1 (
        echo ❌ Build failed!
        exit /b 1
    )
    echo ✅ Full build successful!
    echo.

    echo [3/5] Starting databases...
    docker-compose up -d postgres mongodb redis
    echo ✅ Databases started!
    echo.

    echo [4/5] Waiting for databases...
    echo ⏱️  Waiting 15 seconds for initialization...
    timeout /t 15 /nobreak
    echo.

    echo [5/5] Starting all services...
    docker-compose up -d
    echo ✅ Services started!
    echo.

    echo ⏱️  Waiting 30 seconds for startup...
    timeout /t 30 /nobreak
    echo.

    echo Verification finale...
    docker-compose ps
    echo.

    echo Testing API Gateway...
    curl -s http://localhost:8000/health
    echo.

    echo ✅ Rebuild FULL completed!
    echo 🌐 Frontend: http://localhost:3000
    echo 🔌 API Gateway: http://localhost:8000/health

) else if "%MODE%"=="clean" (
    echo.
    echo 🧹 Mode CLEAN - Nettoyage complet + Rebuild
    echo ───────────────────────────────────────────────────────
    echo.
    echo ⚠️  ATTENTION: Ceci supprimera TOUTES les donnees Docker!
    echo ⚠️  Les volumes seront SUPPRIMES!
    echo.
    set /p confirmation="Etes-vous sur? (oui/non): "

    if /i not "!confirmation!"=="oui" (
        echo Operation annulee
        exit /b 0
    )
    echo.

    echo [1/6] Stopping all containers...
    docker-compose down
    echo ✅ Containers stopped!
    echo.

    echo [2/6] Removing all images...
    docker-compose down --rmi all
    echo ✅ Images removed!
    echo.

    echo [3/6] Cleaning Docker system...
    docker system prune -f
    echo ✅ System cleaned!
    echo.

    echo [4/6] Rebuilding all images...
    docker-compose build --no-cache
    if errorlevel 1 (
        echo ❌ Build failed!
        exit /b 1
    )
    echo ✅ Build successful!
    echo.

    echo [5/6] Starting databases...
    docker-compose up -d postgres mongodb redis
    echo ✅ Databases started!
    echo.

    echo [6/6] Starting all services...
    echo ⏱️  Waiting 15 seconds...
    timeout /t 15 /nobreak
    docker-compose up -d

    echo ⏱️  Waiting 30 seconds for startup...
    timeout /t 30 /nobreak
    echo.

    docker-compose ps
    echo ✅ CLEAN Rebuild completed!

) else (
    echo ❌ Mode invalide: %MODE%
    echo Modes disponibles: quick, full, clean
    exit /b 1
)

echo.
echo ===========================================================
echo   🎉 Script Completed!
echo ===========================================================
echo.
echo 📚 Verifications recommandees:
echo    1. Ouvrir http://localhost:3000 pour le frontend
echo    2. Tester http://localhost:8000/health pour l'API
echo    3. Verifier docker-compose logs pour les erreurs
echo    4. Lire DOCKER_REBUILD_GUIDE.md pour le depannage
echo.

endlocal
pause

