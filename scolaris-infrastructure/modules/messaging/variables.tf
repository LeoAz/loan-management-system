variable "name" {
  type        = string
  description = "Préfixe pour le nommage"
}

variable "domain_name" {
  type        = string
  description = "Domaine pour l'envoi d'emails via SES"
}

variable "tags" {
  type    = map(string)
  default = {}
}