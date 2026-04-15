#!/bin/bash

# --- Configuration ---
PROJECT_PREFIX="scolaris"
GATEWAY_URL="http://localhost:8080"
LOCALSTACK_URL="http://localhost:4566"

# Couleurs
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
PURPLE='\033[0;35m'
NC='\033[0m'

echo -e "${BLUE}====================================================${NC}"
echo -e "${BLUE}   MAINTENANCE & CHECKLIST - SCOLARIS LOAN          ${NC}"
echo -e "${BLUE}====================================================${NC}\n"

# --- 0. Hard Reset des Bases de Données ---
echo -e "${PURPLE}0. Vérification et Reset des bases de données...${NC}"

# Utilisation de listes simples pour compatibilité maximale (macOS/Linux)
DATABASES=("auth_db" "core_db" "file_db" "event_db" "mailer_db" "notification_db")
SERVICES=("auth-service" "core-service" "file-service" "event-service" "mailer-service" "notification-service")

for i in "${!DATABASES[@]}"; do
    db=${DATABASES[$i]}
    service=${SERVICES[$i]}

    echo -ne "🔄 Resetting ${YELLOW}$db${NC} (via $service)... "

    # Force la fermeture des connexions
    docker compose exec -T db psql -U postgres -c "SELECT pg_terminate_backend(pg_stat_activity.pid) FROM pg_stat_activity WHERE pg_stat_activity.datname = '$db' AND pid <> pg_backend_pid();" > /dev/null 2>&1

    # Drop/Create et Prepare/Migrate
    docker compose exec -T db psql -U postgres -c "DROP DATABASE IF EXISTS $db;" > /dev/null 2>&1
    docker compose exec -T db psql -U postgres -c "CREATE DATABASE $db;" > /dev/null 2>&1
    docker compose exec -T $service bin/rails db:migrate > /dev/null 2>&1
    docker compose exec -T $service bin/rails tmp:cache:clear > /dev/null 2>&1

    echo -e "${GREEN}Terminé${NC}"
done

echo -e "${YELLOW}Attente de stabilisation des services (3s)...${NC}"
sleep 3

echo -e "\n${BLUE}--- DÉMARRAGE DES TESTS DE SANTÉ ---${NC}\n"

# --- 1. Vérification des services HTTP via la Gateway ---
echo -e "${YELLOW}1. Services Web (via Gateway 8080)${NC}"

check_http() {
    local name=$1
    local path=$2
    local status=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 "${GATEWAY_URL}${path}")

    if [[ "$status" =~ ^(200|401|404|301)$ ]]; then
        echo -e "[${GREEN} OK ${NC}] $name répond (Status: $status)"
    else
        echo -e "[${RED}FAIL${NC}] $name est injoignable (Status: $status)"
    fi
}

check_http "Frontend     " "/"
check_http "Auth Service " "/api/auth/health"
check_http "Core Service " "/api/loans/health"
check_http "File Service " "/api/files/health"
check_http "Event Service" "/api/events/health"
check_http "Mailer Service" "/api/mailer/health"
check_http "Notification Service" "/api/notifications/health"

# --- 2. Infrastructure Cloud ---
echo -e "\n${YELLOW}2. Infrastructure Cloud (Localstack)${NC}"
localstack_health=$(curl -s --max-time 2 "${LOCALSTACK_URL}/_localstack/health")
if [[ $localstack_health == *"\"s3\": \"available\""* || $localstack_health == *"\"s3\": \"running\""* ]]; then
    echo -e "[${GREEN} OK ${NC}] Localstack est opérationnel"
else
    echo -e "[${RED}FAIL${NC}] Localstack est hors-ligne"
fi

# --- 3. Workers ---
echo -e "\n${YELLOW}3. Services Background (Docker Status)${NC}"
check_worker() {
    local service_name=$1
    local container_id=$(docker ps -q -f name="${PROJECT_PREFIX}-${service_name}")
    if [ -n "$container_id" ]; then
        echo -e "[${GREEN} OK ${NC}] $service_name est actif"
    else
        echo -e "[${RED}FAIL${NC}] Conteneur $service_name introuvable"
    fi
}
check_worker "mailer-service"
check_worker "notification-service"
check_worker "event-service"

echo -e "\n${BLUE}====================================================${NC}"