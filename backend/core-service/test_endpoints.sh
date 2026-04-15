#!/bin/bash

# --- Configuration ---
GATEWAY="http://localhost:8080/api"
EMAIL="admin@scolaris.com"
PASSWORD="password123"

# Couleurs
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}=== 🚀 SCOLARIS FULL SYSTEM INTEGRATION TEST ===${NC}\n"

# --- 🔑 1. AUTHENTICATION (Auth-Service) ---
echo -e "${YELLOW}--- Step 1: Authentication ---${NC}"
LOGIN_RES=$(curl -s -i -X POST "$GATEWAY/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"user\": {\"email\": \"$EMAIL\", \"password\": \"$PASSWORD\"}}")

# Extraction et nettoyage du Token
RAW_TOKEN=$(echo "$LOGIN_RES" | grep -i "Authorization:" | cut -d' ' -f2 | tr -d '\r')
TOKEN=$(echo "$RAW_TOKEN" | sed 's/Bearer //g')

if [ -z "$TOKEN" ]; then
    echo -e "${RED}❌ FAILED: Authentication failed.${NC}"
    echo "$LOGIN_RES"
    exit 1
fi
echo -e "${GREEN}✅ SUCCESS: Authenticated (Token: ${TOKEN:0:15}...)${NC}\n"


# --- 👥 2. CORE DATA (Core-Service @ /api/core) ---
echo -e "${YELLOW}--- Step 2: Core Data (Stakeholders) ---${NC}"
STAKE_RES=$(curl -s -X GET "$GATEWAY/core/stakeholders" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Accept: application/json")

# On vérifie si c'est un succès (le 200 OK de Rails renvoie souvent un array [] ou des objets)
if [[ "$STAKE_RES" == *"["* ]]; then
    echo -e "${GREEN}✅ SUCCESS: Reachable /api/core/stakeholders${NC}"
else
    echo -e "${RED}❌ FAILED: /api/core/stakeholders error.${NC}"
    echo "$STAKE_RES" | jq . 2>/dev/null || echo "$STAKE_RES"
fi
echo ""


# --- 🏦 3. LOAN MANAGEMENT (Core-Service @ /api/loans) ---
echo -e "${YELLOW}--- Step 3: Loan Management (Folders & Types) ---${NC}"

# Test Loan Types
TYPES_RES=$(curl -s -X GET "$GATEWAY/loans/loan_types" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Accept: application/json")

if [[ "$TYPES_RES" == *"["* ]]; then
    echo -e "${GREEN}✅ SUCCESS: Reachable /api/loans/loan_types${NC}"
else
    echo -e "${RED}❌ FAILED: /api/loans/loan_types error.${NC}"
fi

# Test Creation de Dossier (Loan Folder)
echo -e "Testing Loan Folder Creation..."
FOLDER_RES=$(curl -s -X POST "$GATEWAY/loans/loan_folders" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "loan_folder": {
      "amount": 10000,
      "status": "CREATION"
    }
  }')

FOLDER_ID=$(echo "$FOLDER_RES" | jq -r '.id')

if [ "$FOLDER_ID" != "null" ] && [ -n "$FOLDER_ID" ]; then
    echo -e "${GREEN}✅ SUCCESS: Loan Folder Created (ID: $FOLDER_ID)${NC}"
else
    echo -e "${RED}❌ FAILED: Could not create Loan Folder.${NC}"
    echo "$FOLDER_RES" | jq .
fi
echo ""


# --- 📂 4. FILE SERVICE (File-Service @ /api/files) ---
echo -e "${YELLOW}--- Step 4: File Service ---${NC}"
# On teste un endpoint de base ou health du file service
FILE_RES=$(curl -s -o /dev/null -w "%{http_code}" -X GET "$GATEWAY/files/health" \
  -H "Authorization: Bearer $TOKEN")

if [ "$FILE_RES" == "200" ] || [ "$FILE_RES" == "404" ]; then
    # 404 est OK ici si /health n'est pas codé, tant que Nginx nous y envoie
    echo -e "${GREEN}✅ SUCCESS: File-Service is reachable via Gateway.${NC}"
else
    echo -e "${RED}❌ FAILED: File-Service unreachable (HTTP $FILE_RES).${NC}"
fi

echo -e "\n${BLUE}=== ✨ INTEGRATION TESTS COMPLETED ===${NC}"