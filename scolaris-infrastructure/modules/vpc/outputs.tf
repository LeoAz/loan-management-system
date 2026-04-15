output "database_subnet_group_name" {
  value = module.aws_vpc.database_subnet_group_name
}

output "database_subnets" {
  value = module.aws_vpc.database_subnets
}

output "vpc_id" {
  value = module.aws_vpc.vpc_id
}

output "private_subnets" {
  value = module.aws_vpc.private_subnets
}