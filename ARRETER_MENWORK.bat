@echo off
chcp 65001 >nul
title MENWork Enterprise — Arrêt

:: Autoriser les scripts PowerShell si nécessaire
powershell -Command "if ((Get-ExecutionPolicy -Scope CurrentUser) -eq 'Restricted') { Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned -Force }" >nul 2>&1

:: Arrêter toute la plateforme
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0STOP_ALL.ps1"

echo.
echo  Appuie sur une touche pour fermer cette fenetre...
pause >nul
