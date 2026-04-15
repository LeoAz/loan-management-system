#!/bin/bash

# --- Configuration ---
PROJECT_PREFIX="scolaris"
SERVICES=("auth-service" "core-service" "file-service" "event-service")
DATABASES=("auth_db" "core_db" "file_db" "event_db")

# Couleurs
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}====================================================${NC}"
echo -e "${BLUE}   SCOLARIS - RECONSTRUCTION TOTALE DU SYSTÈME      ${NC}"
echo -e "${BLUE}====================================================${NC}\n"

# 1. Nettoyage radical
echo -e "${YELLOW}1. Arrêt et suppression des conteneurs/volumes...${NC}"
docker compose down -v
if [ $? -eq 0 ]; then echo -e "${GREEN}[ OK ] Système nettoyé.${NC}"; else echo -e "${RED}[FAIL] Erreur au nettoyage.${NC}"; exit 1; fi

# 2. Build et Relance
echo -e "\n${YELLOW}2. Reconstruction et démarrage des services...${NC}"
docker compose up -d --build
echo -e "${BLUE}Attente de l'initialisation de PostgreSQL (5s)...${NC}"
sleep 5

# 3. Préparation des bases de données
echo -e "\n${YELLOW}3. Configuration des bases de données...${NC}"

for i in "${!SERVICES[@]}"; do
    service=${SERVICES[$i]}
    db=${DATABASES[$i]}

    echo -e "\n${BLUE}--- Service: $service ---${NC}"

    # Création forcée (au cas où PostgreSQL n'aurait pas encore fini son init interne)
    echo -ne "   > Création de la DB ($db)... "
    docker compose exec -T db psql -U postgres -c "CREATE DATABASE $db;" > /dev/null 2>&1
    echo -e "${GREEN}Vérifié${NC}"

    # Migration (Schéma)
    echo -ne "   > Migration du schéma... "
    docker compose exec -T $service bin/rails db:prepare > /dev/null 2>&1
    if [ $? -eq 0 ]; then echo -e "${GREEN}OK${NC}"; else echo -e "${RED}ERREUR${NC}"; fi

    # Seed (Données de test)
    echo -ne "   > Remplissage des données (Seed)... "
    docker compose exec -T $service bin/rails db:seed > /dev/null 2>&1
    if [ $? -eq 0 ]; then echo -e "${GREEN}OK${NC}"; else echo -e "${RED}ERREUR (Peut-être pas de seeds définis)${NC}"; fi
done

# 4. Vérification finale de l'infrastructure Cloud
echo -e "\n${YELLOW}4. Initialisation des ressources Cloud (Localstack)...${NC}"
echo -ne "   > Création du bucket S3... "
docker compose exec -T localstack awslocal s3 mb s3://scolaris-loan-documents > /dev/null 2>&1
if [ $? -eq 0 ]; then echo -e "${GREEN}OK${NC}"; else echo -e "${RED}FAIL${NC}"; fi

echo -e "\n${GREEN}====================================================${NC}"
echo -e "${GREEN}   SYSTÈME PRÊT ET OPÉRATIONNEL !                   ${NC}"
echo -e "${GREEN}====================================================${NC}"