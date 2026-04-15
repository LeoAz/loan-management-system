#!/bin/sh
set -e

# Si node_modules est absent ou si package.json a changé (optionnel, npm install est idempotent)
if [ ! -d "node_modules" ]; then
  echo "📦 node_modules absent, installation des dépendances..."
  npm install
elif [ "$FORCE_INSTALL" = "true" ]; then
  echo "🔄 Force installation des dépendances..."
  npm install
fi

# Nettoyage optionnel du cache Vite si recharts pose toujours problème
if [ "$CLEAN_VITE_CACHE" = "true" ]; then
  echo "🧹 Nettoyage du cache Vite..."
  rm -rf node_modules/.vite
fi

echo "🚀 Lancement du serveur de développement frontend..."
exec "$@"
