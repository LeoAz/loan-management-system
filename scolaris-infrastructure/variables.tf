variable "region" {
  type    = string
  default = "eu-west-3"
}

variable "aws_profile" {
  type        = string
  description = "Le nom du profil configuré"
}

variable "project_name" {
  type    = string
  default = "scolaris-loan-app"
}

variable "environment" {
  type        = string
  description = "L'environnement (ex: test, prod)"
}

variable "db_password" {
  type        = string
  sensitive   = true
  description = "Mot de passe RDS PostgreSQL"
}

variable "domain_name" {
  type        = string
  description = "Domaine pour SES (ex: test.scolaris.com)"
}

variable "capacity_type" {
  type        = string
  description = "Type de capacité pour EKS (SPOT ou ON_DEMAND)"
  default     = "SPOT"
}

variable "instance_types" {
  type        = list(string)
  description = "Types d'instances EC2 pour les nodes"
  default     = ["t3.small"] # Réduit pour le test
}

variable "is_test_env" {
  type        = bool
  description = "Drapeau pour activer les optimisations de coût"
  default     = true
}