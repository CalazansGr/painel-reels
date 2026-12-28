@echo off
title Painel de Reels
cd /d "%~dp0"
python servidor.py --abrir
if errorlevel 1 pause
