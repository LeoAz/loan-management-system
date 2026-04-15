resource "aws_db_instance" "postgres" {
  identifier           = "${var.name}-db"
  engine               = "postgres"
  engine_version       = "17"
  instance_class       = "db.t3.micro"
  allocated_storage    = 10 # Réduit pour le test
  max_allocated_storage = 20 # Auto-scaling pour limiter les coûts fixes
  storage_encrypted    = true
  
  db_name              = "scolaris"
  username             = "postgres"
  password             = var.db_password
  db_subnet_group_name = var.subnet_group
  vpc_security_group_ids = [aws_security_group.rds_sg.id]

  # Sécurité & Coûts
  backup_retention_period = 1 # Minimal pour test
  skip_final_snapshot     = true
  publicly_accessible     = false
  multi_az               = false # Pas besoin de HA en test

  tags = var.tags
}

# --- Groupe de sous-réseaux pour Redis (Correction) ---
resource "aws_elasticache_subnet_group" "redis" {
  name       = "${var.name}-redis-subnets"
  subnet_ids = var.database_subnets
}

# --- Redis (ElastiCache) ---
resource "aws_elasticache_cluster" "redis" {
  cluster_id           = "${var.name}-redis"
  engine               = "redis"
  node_type            = "cache.t3.micro"
  num_cache_nodes      = 1
  port                 = 6379
  subnet_group_name    = aws_elasticache_subnet_group.redis.name
  
  # Sécurité : Groupes de sécurité (RDS SG réutilisé ou spécifique)
  security_group_ids = [aws_security_group.rds_sg.id]

  tags = var.tags
}

# --- Sécurité (Pare-feu) ---
resource "aws_security_group" "rds_sg" {
  name        = "${var.name}-rds-sg"
  description = "Autorise le trafic venant du VPC pour Postgres"
  vpc_id      = var.vpc_id

  ingress {
    from_port   = 5432
    to_port     = 5432
    protocol    = "tcp"
    cidr_blocks = ["10.0.0.0/16"] # À affiner plus tard avec les SGs des nodes EKS
  }

  ingress {
    from_port   = 6379
    to_port     = 6379
    protocol    = "tcp"
    cidr_blocks = ["10.0.0.0/16"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}