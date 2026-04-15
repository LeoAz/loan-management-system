#!/bin/bash
set -e

# Supprimer le fichier pid s'il existe déjà
rm -f /app/tmp/pids/server.pid

# Exécuter la commande passée au container (CMD dans Dockerfile ou command dans compose)
exec "$@"