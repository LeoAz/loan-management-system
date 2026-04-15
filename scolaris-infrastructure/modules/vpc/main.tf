module "aws_vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "~> 5.0"

  name = var.name
  cidr = "10.0.0.0/16"

  # On s'étale sur 3 zones pour la haute disponibilité (AZ)
  azs             = ["${var.region}a", "${var.region}b", "${var.region}c"]

  # Réseaux pour tes Pods Kubernetes (Invisibles du web)
  private_subnets = ["10.0.1.0/24", "10.0.2.0/24", "10.0.3.0/24"]

  # Réseaux pour tes Load Balancers (Accessibles du web)
  public_subnets  = ["10.0.101.0/24", "10.0.102.0/24", "10.0.103.0/24"]

  # Réseaux isolés pour RDS et Redis
  database_subnets = ["10.0.201.0/24", "10.0.202.0/24", "10.0.203.0/24"]

  # La NAT Gateway permet à tes microservices de sortir (ex: appeler une API SES)
  # sans être exposés en entrée.
  enable_nat_gateway = true
  single_nat_gateway = var.single_nat_gateway # Économie majeure en test

  create_database_subnet_group = true

  # Tags indispensables pour que EKS sache où placer les Load Balancers
  public_subnet_tags = {
    "kubernetes.io/role/elb" = 1
  }

  private_subnet_tags = {
    "kubernetes.io/role/internal-elb" = 1
  }

  tags = var.tags
}