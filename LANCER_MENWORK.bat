@echo off
chcp 65001 >nul
title MENWork Enterprise — Lancement

:: Autoriser les scripts PowerShell si nécessaire
powershell -Command "if ((Get-ExecutionPolicy -Scope CurrentUser) -eq 'Restricted') { Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned -Force }" >nul 2>&1

:: Lancer la plateforme complete (arrete et relance tout avec -Force)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0START_ALL.ps1" -Force

:: Lancer le watchdog en arriere-plan (fenetre minimisee)
start "MENWork Watchdog" /min powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0WATCHDOG.ps1"

echo.
echo  Plateforme lancee. Le watchdog surveille et redémarre les services automatiquement.
echo  Appuie sur une touche pour fermer cette fenetre...
pause >nul
