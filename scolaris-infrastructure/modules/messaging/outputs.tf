output "sqs_urls" {
  description = "URLs des files SQS"
  value       = { for k, v in aws_sqs_queue.app_queues : k => v.id }
}

output "sqs_arns" {
  description = "ARNs des files (pour les permissions IAM)"
  value       = { for k, v in aws_sqs_queue.app_queues : k => v.arn }
}

output "sns_topic_arn" {
  value = aws_sns_topic.app_updates.arn
}