variable "cluster_name" {
  type        = string
  description = "Nom du cluster EKS"
}

variable "oidc_arn" {
  type        = string
  description = "ARN du fournisseur OIDC pour les rôles IAM des Pods"
}

variable "access_entries" {
  type        = any
  default     = null
  description = "Variable pour forcer la dépendance sur les accès EKS"
}