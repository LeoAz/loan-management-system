# 1. Fondations Réseau
module "vpc" {
  source             = "./modules/vpc"
  name               = local.name
  region             = var.region
  single_nat_gateway = true
  tags               = local.tags
}

# 2. Cluster Kubernetes (EKS)
module "eks" {
  source          = "./modules/eks"
  cluster_name    = local.name
  vpc_id          = module.vpc.vpc_id
  private_subnets = module.vpc.private_subnets
  instance_types  = var.instance_types
  capacity_type   = var.capacity_type
  tags            = local.tags
}

# 3. Bases de données & Cache (Correction des variables passées)
module "data" {
  source           = "./modules/data"
  name             = local.name
  vpc_id           = module.vpc.vpc_id
  subnet_group     = module.vpc.database_subnet_group_name
  database_subnets = module.vpc.database_subnets
  db_password      = var.db_password
  tags             = local.tags
}

# 4. Stockage S3
module "storage" {
  source = "./modules/storage"
  name   = local.name
}

# 5. Messagerie
module "messaging" {
  source      = "./modules/messaging"
  name        = local.name
  domain_name = var.domain_name
}

# 6. Outils Logiciels
module "helm_addons" {
  source         = "./modules/helm_addons"
  cluster_name   = module.eks.cluster_name
  oidc_arn       = module.eks.oidc_provider_arn
  access_entries = module.eks.access_entries
}

# 7. Registres d'images (ECR)
module "ecr" {
  source = "./modules/ecr"
  name   = local.name
  tags   = local.tags
}