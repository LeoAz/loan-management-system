output "db_endpoint" {
  description = "L'adresse de connexion RDS"
  value       = aws_db_instance.postgres.endpoint
}

output "redis_endpoint" {
  description = "L'adresse de connexion Redis"
  value       = aws_elasticache_cluster.redis.cache_nodes[0].address
}