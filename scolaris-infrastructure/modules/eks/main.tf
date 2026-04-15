module "aws_eks" {
  source  = "terraform-aws-modules/eks/aws"
  version = "~> 20.0"

  cluster_name    = var.cluster_name
  cluster_version = "1.30"

  # Accès réseau (Sécurité renforcée : On ne laisse pas tout ouvert)
  vpc_id     = var.vpc_id
  subnet_ids = var.private_subnets
  cluster_endpoint_public_access  = true
  cluster_endpoint_private_access = true

  # Configuration des machines (Node Groups)
  eks_managed_node_groups = {
    scolaris_nodes = {
      min_size     = 1
      max_size     = 2
      desired_size = 1

      instance_types = var.instance_types
      capacity_type  = var.capacity_type # SPOT par défaut pour économiser 70-90%
    }
  }

  # IRSA (IAM Roles for Service Accounts)
  enable_irsa = true

  # --- AJOUT CRUCIAL : Autorise l'administrateur Terraform ---
  # Par défaut, EKS 1.30+ utilise les "Access Entries". 
  # On autorise le créateur du cluster à administrer le Kubernetes.
  enable_cluster_creator_admin_permissions = true

  tags = var.tags
}