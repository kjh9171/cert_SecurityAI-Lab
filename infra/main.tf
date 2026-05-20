provider "aws" {
  region = var.aws_region
}

module "secu_audit" {
  source = "./modules/main"

  environment     = var.environment
  aws_region      = var.aws_region
  db_password     = var.db_password
  jwt_secret      = var.jwt_secret
  domain_name     = var.domain_name
}
