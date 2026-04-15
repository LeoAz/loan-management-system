#!/bin/bash
# bin/check_e2e.sh - Script d'audit de la chaîne d'événements (Scolaris)

set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}--- 🧹 [1/6] Purge de Mailcatcher ---${NC}"
curl -s -X DELETE http://localhost:1080/messages > /dev/null || echo "Mailcatcher non disponible ou vide"

echo -e "${BLUE}--- ⚙️ [2/6] Initialisation des Queues SQS (Localstack) ---${NC}"
docker compose exec -T core-service bundle exec rake events:ensure_queues

echo -e "${BLUE}--- 🔄 [3/6] Redémarrage des Workers ---${NC}"
docker compose restart event-worker mailer-worker file-events-worker
sleep 15

echo -e "${BLUE}--- 🚀 [4/6] Déclenchement Scénario : Création Dossier & Rejet ---${NC}"
docker compose exec -T core-service bundle exec rake events:test_loan

echo -e "${BLUE}--- ⏳ [5/6] Attente de traitement (10s) ---${NC}"
sleep 10

echo -e "${BLUE}--- 📊 [6/6] Rapport d'Audit E2E ---${NC}"

# Vérification Mailer
# On essaie jusqu'à 3 fois car Mailer-Service peut être lent à se connecter à Mailcatcher au redémarrage
MAILS_COUNT=0
for i in {1..3}; do
  echo -e "${BLUE}Tentative de vérification Mailcatcher ($i/3)...${NC}"
  MAILS_COUNT=$(curl -s http://localhost:1080/messages | jq 'length')
  if [ "$MAILS_COUNT" -gt 0 ]; then
    break
  fi
  sleep 5
done

if [ "$MAILS_COUNT" -gt 0 ]; then
  echo -e "${GREEN}✅ SUCCÈS : $MAILS_COUNT emails reçus dans Mailcatcher.${NC}"
  echo "Derniers sujets :"
  curl -s http://localhost:1080/messages | jq -r '.[].subject' | tail -n 5
else
  echo -e "${RED}❌ ÉCHEC : Aucun email reçu dans Mailcatcher.${NC}"
fi

# Vérification S3 (Optionnel)
echo -e "\n${BLUE}Vérification S3 (ActiveStorage) :${NC}"
docker compose exec -T file-service ruby verify_s3_upload.rb || echo -e "${RED}❌ ÉCHEC Test S3${NC}"

echo -e "\n${GREEN}--- Audit terminé ---${NC}"
