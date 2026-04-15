#!/bin/bash

echo "🛑 Arrêt de tous les containers Scolaris..."
docker compose down --remove-orphans

echo "🧹 Nettoyage des volumes (Base de données et Redis seront réinitialisées)..."
docker volume rm $(docker volume ls -q | grep scolaris) 2>/dev/null

echo "🕵️ Suppression des fichiers PID résiduels de Rails..."
find . -name "server.pid" -delete

echo "🏗️  Reconstruction et démarrage..."
docker compose up --build -d

echo "✅ Nettoyage terminé. Surveille les logs avec : docker compose logs -f"