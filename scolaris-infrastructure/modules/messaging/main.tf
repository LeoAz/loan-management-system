locals {
  queues = ["mailer", "notifications", "loan-events"]
}

resource "aws_sqs_queue" "app_queues" {
  for_each = toset(local.queues)

  name                      = "${var.name}-${each.key}-queue"
  message_retention_seconds = 1209600
  visibility_timeout_seconds = 60
  
  # Chiffrement (Sécurité)
  kms_master_key_id = "alias/aws/sqs"

  tags = var.tags
}

# --- SNS (Pour diffuser des événements à plusieurs services) ---
resource "aws_sns_topic" "app_updates" {
  name = "${var.name}-global-updates"
  
  # Chiffrement (Sécurité)
  sqs_success_feedback_sample_rate = 0 # Économie de logs si activé
  kms_master_key_id = "alias/aws/sns" # Utilise la clé par défaut gérée par AWS

  tags = var.tags
}
resource "aws_ses_domain_identity" "scolaris_email" {
  domain = var.domain_name
}