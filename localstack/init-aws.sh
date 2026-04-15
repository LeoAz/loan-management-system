#!/bin/bash
echo "🚀 Initialisation de Localstack pour Scolaris..."

BUCKET_NAME="scolaris-loan-documents"
FILE_QUEUE_NAME="scolaris-file-uploads-queue" # Nouvelle file pour le File Service

# 1. Création des Queues SQS
echo "Initialisant SQS..."
awslocal sqs create-queue --queue-name scolaris-mailer-queue
awslocal sqs create-queue --queue-name scolaris-notification-queue
awslocal sqs create-queue --queue-name scolaris-events-queue
awslocal sqs create-queue --queue-name scolaris-core-internal-events # Nouvelle file interne pour le Core Service
awslocal sqs create-queue --queue-name $FILE_QUEUE_NAME # Pour les notifications S3
echo "Queues créées !"

# 2. Création du Bucket S3
echo "Initialisant S3..."
awslocal s3 mb s3://$BUCKET_NAME

echo "Configuration CORS pour S3..."
awslocal s3api put-bucket-cors \
  --bucket $BUCKET_NAME \
  --cors-configuration file:///etc/localstack/init/ready.d/cors-config.json

# 3. Liaison S3 -> SQS (L'automatisme)
echo "Configuration des notifications S3 vers SQS..."
FILE_QUEUE_ARN="arn:aws:sqs:us-east-1:000000000000:$FILE_QUEUE_NAME"

awslocal s3api put-bucket-notification-configuration \
  --bucket $BUCKET_NAME \
  --notification-configuration '{
    "QueueConfigurations": [
      {
        "QueueArn": "'$FILE_QUEUE_ARN'",
        "Events": ["s3:ObjectCreated:*"]
      }
    ]
  }'

# 4. SNS & Subscription (Ton code existant)
TOPIC_ARN=$(awslocal sns create-topic --name scolaris-events --query 'TopicArn' --output text)
awslocal sns subscribe \
    --topic-arn "$TOPIC_ARN" \
    --protocol http \
    --notification-endpoint http://scolaris-mailer-service:3004/sns/notifications

awslocal sns subscribe \
    --topic-arn "$TOPIC_ARN" \
    --protocol http \
    --notification-endpoint http://scolaris-notification-service:3005/sns/notifications

echo "✅ Configuration terminée : S3 lié à $FILE_QUEUE_NAME"