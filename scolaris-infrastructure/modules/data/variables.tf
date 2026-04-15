variable "vpc_id" {
  type = string
}

variable "subnet_group" {
  type        = string
  description = "Nom du groupe de sous-réseaux pour RDS"
}

variable "database_subnets" {
  type        = list(string)
  description = "IDs des sous-réseaux pour Redis"
}

variable "name" {
  type = string
}

variable "db_password" {
  type      = string
  sensitive = true
}

variable "tags" {
  type    = map(string)
  default = {}
}