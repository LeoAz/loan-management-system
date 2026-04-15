output "kubeconfig_command" {
  description = "Commande pour configurer kubectl"
  value       = "aws eks update-kubeconfig --region ${var.region} --name ${module.eks.cluster_name} --profile ${var.aws_profile}"
}

output "rds_endpoint" {
  value = module.data.db_endpoint
}

output "redis_endpoint" {
  value = module.data.redis_endpoint
}

output "sqs_queues" {
  value = module.messaging.sqs_urls
}

output "s3_buckets" {
  value = module.storage.bucket_names
}

output "ecr_repository_urls" {
  value = module.ecr.repository_urls
}