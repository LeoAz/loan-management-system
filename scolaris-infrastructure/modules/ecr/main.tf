variable "name" {
  description = "Nom du projet"
  type        = string
}

variable "tags" {
  description = "Tags à appliquer aux ressources"
  type        = map(string)
  default     = {}
}

variable "services" {
  description = "Liste des services pour lesquels créer un dépôt ECR"
  type        = list(string)
  default     = [
    "auth-service",
    "core-service",
    "event-service",
    "file-service",
    "mailer-service",
    "notification-service",
    "frontend",
    "gateway"
  ]
}

resource "aws_ecr_repository" "repos" {
  for_each = toset(var.services)

  name                 = "scolaris-${each.value}"
  image_tag_mutability = "MUTABLE"

  image_scanning_configuration {
    scan_on_push = true
  }

  force_delete = true
  tags = var.tags
}

# Lifecycle policy pour nettoyer les images anciennes et non taguées (économie de coûts)
resource "aws_ecr_lifecycle_policy" "policy" {
  for_each = aws_ecr_repository.repos

  repository = each.value.name

  policy = <<EOF
{
    "rules": [
        {
            "rulePriority": 1,
            "description": "Keep last 5 images",
            "selection": {
                "tagStatus": "any",
                "countType": "imageCountMoreThan",
                "countNumber": 5
            },
            "action": {
                "type": "expire"
            }
        }
    ]
}
EOF
}

output "repository_urls" {
  value = { for k, v in aws_ecr_repository.repos : k => v.repository_url }
}
