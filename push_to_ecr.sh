#!/bin/bash

# Configuration
REGION="eu-west-3"
PROFILE="leoaz-scolarisfinance"
PROJECT_NAME="scolaris-loan-app" # Doit correspondre au nom dans Terraform

# Récupérer l'ID du compte AWS
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text --profile $PROFILE)
ECR_URL="${ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com"

echo "🚀 Connexion à Amazon ECR..."
aws ecr get-login-password --region $REGION --profile $PROFILE | docker login --username AWS --password-stdin $ECR_URL

services=(
  "auth-service"
  "core-service"
  "event-service"
  "file-service"
  "mailer-service"
  "notification-service"
  "frontend"
  "gateway"
)

for service in "${services[@]}"
do
  echo "--------------------------------------------------------"
  echo "📦 Building & Pushing $service..."
  
  REPO_NAME="scolaris-${service}"
  FULL_REPO_URL="${ECR_URL}/${REPO_NAME}"
  
  # Déterminer le chemin du Dockerfile et le contexte
  if [[ "$service" == "frontend" ]]; then
    DOCKERFILE="frontend/Dockerfile.prod"
    CONTEXT="frontend"
  elif [[ "$service" == "gateway" ]]; then
    DOCKERFILE="gateway/Dockerfile" # Supposons qu'il existe ou qu'on utilise l'image par défaut si modifiée
    CONTEXT="gateway"
  else
    DOCKERFILE="backend/${service}/Dockerfile"
    CONTEXT="backend/${service}"
  fi

  if [ ! -f "$DOCKERFILE" ]; then
    echo "⚠️  Dockerfile non trouvé pour $service à $DOCKERFILE. Skipping."
    continue
  fi

  echo "🔨 Building image..."
  docker build --platform linux/amd64 -t $REPO_NAME -f $DOCKERFILE $CONTEXT

  echo "🏷️  Tagging image..."
  docker tag ${REPO_NAME}:latest ${FULL_REPO_URL}:latest

  echo "⬆️  Pushing to ECR..."
  docker push ${FULL_REPO_URL}:latest
  
  echo "✅ $service terminé."
done

echo "🎉 Toutes les images ont été poussées vers ECR !"
