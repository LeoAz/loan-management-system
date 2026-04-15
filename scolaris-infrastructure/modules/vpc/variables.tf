variable "name" {
  description = "Nom de base pour les ressources"
  type        = string
}

variable "region" {
  description = "Région AWS"
  type        = string
}

variable "single_nat_gateway" {
  description = "Si true, une seule NAT Gateway pour tout le VPC (économie)"
  type        = bool
}

variable "tags" {
  description = "Tags à appliquer aux ressources"
  type        = map(string)
}
