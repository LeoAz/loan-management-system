variable "cluster_name" {
  description = "Nom du cluster EKS"
  type        = string
}

variable "vpc_id" {
  description = "ID du VPC créé précédemment"
  type        = string
}

variable "private_subnets" {
  description = "Liste des sous-réseaux privés pour les nodes"
  type        = list(string)
}

variable "instance_types" {
  description = "Types d'instances EC2 (ex: t3.medium)"
  type        = list(string)
}

variable "capacity_type" {
  description = "ON_DEMAND ou SPOT"
  type        = string
}

variable "tags" {
  description = "Tags à appliquer"
  type        = map(string)
}