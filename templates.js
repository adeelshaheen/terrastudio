// Terraform Templates Library
// Covers: AWS, Azure, GCP, VMware vSphere, Proxmox, OpenStack

module.exports = {

  // ════════════════════════════════════════════════════════
  //  PROVIDER CONFIGURATIONS
  // ════════════════════════════════════════════════════════

  'provider-aws': {
    name: 'AWS Provider',
    provider: 'aws',
    category: 'provider',
    description: 'AWS provider configuration with common variables',
    filename: 'versions.tf',
    content: `terraform {
  required_version = ">= 1.5.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region

  # Optional: Use specific profile from ~/.aws/credentials
  # profile = "my-profile"

  default_tags {
    tags = {
      ManagedBy   = "Terraform"
      Environment = var.environment
    }
  }
}

variable "aws_region" {
  description = "AWS region to deploy resources"
  type        = string
  default     = "us-east-1"
}

variable "environment" {
  description = "Environment name (dev, staging, prod)"
  type        = string
  default     = "dev"
}
`
  },

  'provider-azure': {
    name: 'Azure Provider',
    provider: 'azure',
    category: 'provider',
    description: 'Azure Resource Manager provider configuration',
    filename: 'versions.tf',
    content: `terraform {
  required_version = ">= 1.5.0"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.0"
    }
  }
}

provider "azurerm" {
  features {
    resource_group {
      prevent_deletion_if_contains_resources = false
    }
  }

  # Authentication via environment variables:
  # ARM_CLIENT_ID, ARM_CLIENT_SECRET, ARM_SUBSCRIPTION_ID, ARM_TENANT_ID
  # Or use Azure CLI: az login
}

variable "location" {
  description = "Azure region for resources"
  type        = string
  default     = "East US"
}

variable "environment" {
  description = "Environment name"
  type        = string
  default     = "dev"
}

variable "resource_group_name" {
  description = "Name of the resource group"
  type        = string
  default     = "my-terraform-rg"
}
`
  },

  'provider-gcp': {
    name: 'GCP Provider',
    provider: 'gcp',
    category: 'provider',
    description: 'Google Cloud Platform provider configuration',
    filename: 'versions.tf',
    content: `terraform {
  required_version = ">= 1.5.0"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.0"
    }
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
  zone    = var.zone

  # Auth via Application Default Credentials:
  # gcloud auth application-default login
  # Or set GOOGLE_CREDENTIALS env var to service account key JSON
}

variable "project_id" {
  description = "GCP Project ID"
  type        = string
}

variable "region" {
  description = "GCP region"
  type        = string
  default     = "us-central1"
}

variable "zone" {
  description = "GCP zone"
  type        = string
  default     = "us-central1-a"
}

variable "environment" {
  description = "Environment name"
  type        = string
  default     = "dev"
}
`
  },

  'provider-vsphere': {
    name: 'VMware vSphere Provider',
    provider: 'vsphere',
    category: 'provider',
    description: 'VMware vSphere provider for on-premises virtualization',
    filename: 'versions.tf',
    content: `terraform {
  required_version = ">= 1.5.0"

  required_providers {
    vsphere = {
      source  = "hashicorp/vsphere"
      version = "~> 2.6"
    }
  }
}

provider "vsphere" {
  user                 = var.vsphere_user
  password             = var.vsphere_password
  vsphere_server       = var.vsphere_server
  allow_unverified_ssl = var.vsphere_allow_unverified_ssl
}

variable "vsphere_user" {
  description = "vSphere administrator username"
  type        = string
  default     = "administrator@vsphere.local"
}

variable "vsphere_password" {
  description = "vSphere administrator password"
  type        = string
  sensitive   = true
}

variable "vsphere_server" {
  description = "vSphere server hostname or IP"
  type        = string
}

variable "vsphere_allow_unverified_ssl" {
  description = "Allow self-signed SSL certificates"
  type        = bool
  default     = true
}

variable "vsphere_datacenter" {
  description = "vSphere datacenter name"
  type        = string
}

variable "vsphere_datastore" {
  description = "vSphere datastore name"
  type        = string
}

variable "vsphere_cluster" {
  description = "vSphere cluster name"
  type        = string
}

variable "vsphere_network" {
  description = "vSphere network name"
  type        = string
  default     = "VM Network"
}
`
  },

  'provider-proxmox': {
    name: 'Proxmox Provider',
    provider: 'proxmox',
    category: 'provider',
    description: 'Proxmox VE provider for on-premises virtualization (bpg/proxmox)',
    filename: 'versions.tf',
    content: `terraform {
  required_version = ">= 1.5.0"

  required_providers {
    proxmox = {
      source  = "bpg/proxmox"
      version = "~> 0.60"
    }
  }
}

provider "proxmox" {
  endpoint  = var.proxmox_endpoint
  api_token = var.proxmox_api_token
  insecure  = var.proxmox_insecure

  ssh {
    agent    = true
    username = var.proxmox_ssh_user
  }
}

variable "proxmox_endpoint" {
  description = "Proxmox API endpoint URL (e.g., https://192.168.1.10:8006/)"
  type        = string
}

variable "proxmox_api_token" {
  description = "Proxmox API token (format: USER@REALM!TOKEN_NAME=TOKEN_VALUE)"
  type        = string
  sensitive   = true
}

variable "proxmox_insecure" {
  description = "Skip TLS verification for self-signed certs"
  type        = bool
  default     = true
}

variable "proxmox_ssh_user" {
  description = "Proxmox SSH username for cloud-init operations"
  type        = string
  default     = "root"
}

variable "proxmox_node" {
  description = "Proxmox node name"
  type        = string
  default     = "pve"
}
`
  },

  'provider-openstack': {
    name: 'OpenStack Provider',
    provider: 'openstack',
    category: 'provider',
    description: 'OpenStack provider for private cloud infrastructure',
    filename: 'versions.tf',
    content: `terraform {
  required_version = ">= 1.5.0"

  required_providers {
    openstack = {
      source  = "terraform-provider-openstack/openstack"
      version = "~> 1.54"
    }
  }
}

provider "openstack" {
  auth_url    = var.auth_url
  user_name   = var.os_username
  password    = var.os_password
  tenant_name = var.os_tenant_name
  region      = var.os_region

  # Alternative: use clouds.yaml
  # cloud = "mycloud"
}

variable "auth_url" {
  description = "OpenStack Keystone Auth URL"
  type        = string
}

variable "os_username" {
  description = "OpenStack username"
  type        = string
}

variable "os_password" {
  description = "OpenStack password"
  type        = string
  sensitive   = true
}

variable "os_tenant_name" {
  description = "OpenStack project/tenant name"
  type        = string
}

variable "os_region" {
  description = "OpenStack region"
  type        = string
  default     = "RegionOne"
}
`
  },

  // ════════════════════════════════════════════════════════
  //  AWS RESOURCES
  // ════════════════════════════════════════════════════════

  'aws-ec2-vpc': {
    name: 'AWS EC2 + VPC',
    provider: 'aws',
    category: 'compute',
    description: 'EC2 instance with VPC, public subnet, internet gateway & security group',
    filename: 'main.tf',
    content: `# ── VPC ──────────────────────────────────────────────────
resource "aws_vpc" "main" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_support   = true
  enable_dns_hostnames = true
  tags = { Name = "\${var.prefix}-vpc" }
}

resource "aws_internet_gateway" "main" {
  vpc_id = aws_vpc.main.id
  tags   = { Name = "\${var.prefix}-igw" }
}

resource "aws_subnet" "public" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = "10.0.1.0/24"
  availability_zone       = "\${var.aws_region}a"
  map_public_ip_on_launch = true
  tags                    = { Name = "\${var.prefix}-public-subnet" }
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.main.id
  }
  tags = { Name = "\${var.prefix}-public-rt" }
}

resource "aws_route_table_association" "public" {
  subnet_id      = aws_subnet.public.id
  route_table_id = aws_route_table.public.id
}

# ── Security Group ─────────────────────────────────────────
resource "aws_security_group" "web" {
  name        = "\${var.prefix}-web-sg"
  description = "Allow SSH and HTTP"
  vpc_id      = aws_vpc.main.id

  ingress {
    description = "SSH"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.allowed_cidr]
  }

  ingress {
    description = "HTTP"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "HTTPS"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = { Name = "\${var.prefix}-web-sg" }
}

# ── EC2 Instance ───────────────────────────────────────────
data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"] # Canonical

  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd/ubuntu-jammy-22.04-amd64-server-*"]
  }

  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
}

resource "aws_instance" "web" {
  ami                    = data.aws_ami.ubuntu.id
  instance_type          = var.instance_type
  subnet_id              = aws_subnet.public.id
  vpc_security_group_ids = [aws_security_group.web.id]
  key_name               = var.key_name

  root_block_device {
    volume_size           = 20
    volume_type           = "gp3"
    encrypted             = true
    delete_on_termination = true
  }

  tags = { Name = "\${var.prefix}-web" }
}

# ── Variables ──────────────────────────────────────────────
variable "prefix" {
  description = "Resource name prefix"
  type        = string
  default     = "myapp"
}

variable "instance_type" {
  description = "EC2 instance type"
  type        = string
  default     = "t3.micro"
}

variable "key_name" {
  description = "EC2 Key Pair name for SSH access (must exist in AWS)"
  type        = string
  default     = ""
}

variable "allowed_cidr" {
  description = "CIDR block allowed for SSH access"
  type        = string
  default     = "0.0.0.0/0"
}

# ── Outputs ────────────────────────────────────────────────
output "instance_id" {
  value = aws_instance.web.id
}

output "public_ip" {
  value       = aws_instance.web.public_ip
  description = "Public IP address of the EC2 instance"
}

output "public_dns" {
  value = aws_instance.web.public_dns
}

output "vpc_id" {
  value = aws_vpc.main.id
}
`
  },

  'aws-s3': {
    name: 'AWS S3 Bucket',
    provider: 'aws',
    category: 'storage',
    description: 'S3 bucket with versioning, encryption and access logging',
    filename: 'main.tf',
    content: `resource "aws_s3_bucket" "main" {
  bucket = var.bucket_name
  tags   = { Name = var.bucket_name }
}

resource "aws_s3_bucket_versioning" "main" {
  bucket = aws_s3_bucket.main.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "main" {
  bucket = aws_s3_bucket.main.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "main" {
  bucket                  = aws_s3_bucket.main.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

variable "bucket_name" {
  description = "S3 bucket name (must be globally unique)"
  type        = string
}

output "bucket_id"  { value = aws_s3_bucket.main.id }
output "bucket_arn" { value = aws_s3_bucket.main.arn }
`
  },

  'aws-rds': {
    name: 'AWS RDS Database',
    provider: 'aws',
    category: 'database',
    description: 'RDS MySQL/PostgreSQL instance in a private subnet',
    filename: 'main.tf',
    content: `resource "aws_db_subnet_group" "main" {
  name       = "\${var.prefix}-db-subnet-group"
  subnet_ids = var.subnet_ids
  tags       = { Name = "\${var.prefix}-db-subnet-group" }
}

resource "aws_security_group" "rds" {
  name        = "\${var.prefix}-rds-sg"
  vpc_id      = var.vpc_id
  description = "RDS access"

  ingress {
    from_port   = var.db_port
    to_port     = var.db_port
    protocol    = "tcp"
    cidr_blocks = [var.allowed_cidr]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_db_instance" "main" {
  identifier             = "\${var.prefix}-db"
  engine                 = var.db_engine
  engine_version         = var.db_engine_version
  instance_class         = var.db_instance_class
  allocated_storage      = var.db_storage_gb
  storage_type           = "gp3"
  storage_encrypted      = true

  db_name  = var.db_name
  username = var.db_username
  password = var.db_password

  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.rds.id]

  backup_retention_period = 7
  skip_final_snapshot     = false
  final_snapshot_identifier = "\${var.prefix}-db-final-snapshot"
  deletion_protection     = false

  tags = { Name = "\${var.prefix}-db" }
}

variable "prefix"         { type = string; default = "myapp" }
variable "vpc_id"         { type = string }
variable "subnet_ids"     { type = list(string) }
variable "allowed_cidr"   { type = string; default = "10.0.0.0/8" }
variable "db_engine"      { type = string; default = "postgres" }
variable "db_engine_version" { type = string; default = "15.4" }
variable "db_instance_class" { type = string; default = "db.t3.micro" }
variable "db_storage_gb"  { type = number; default = 20 }
variable "db_port"        { type = number; default = 5432 }
variable "db_name"        { type = string; default = "appdb" }
variable "db_username"    { type = string; default = "dbadmin" }
variable "db_password"    { type = string; sensitive = true }

output "db_endpoint" { value = aws_db_instance.main.endpoint }
output "db_port"     { value = aws_db_instance.main.port }
`
  },

  'aws-eks': {
    name: 'AWS EKS Cluster',
    provider: 'aws',
    category: 'kubernetes',
    description: 'EKS Kubernetes cluster with managed node group',
    filename: 'main.tf',
    content: `# IAM Role for EKS Control Plane
resource "aws_iam_role" "eks_cluster" {
  name = "\${var.cluster_name}-cluster-role"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action    = "sts:AssumeRole"
      Effect    = "Allow"
      Principal = { Service = "eks.amazonaws.com" }
    }]
  })
}

resource "aws_iam_role_policy_attachment" "eks_cluster" {
  policy_arn = "arn:aws:iam::aws:policy/AmazonEKSClusterPolicy"
  role       = aws_iam_role.eks_cluster.name
}

# IAM Role for Node Group
resource "aws_iam_role" "eks_nodes" {
  name = "\${var.cluster_name}-node-role"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action    = "sts:AssumeRole"
      Effect    = "Allow"
      Principal = { Service = "ec2.amazonaws.com" }
    }]
  })
}

resource "aws_iam_role_policy_attachment" "eks_worker_node" {
  policy_arn = "arn:aws:iam::aws:policy/AmazonEKSWorkerNodePolicy"
  role       = aws_iam_role.eks_nodes.name
}

resource "aws_iam_role_policy_attachment" "eks_cni" {
  policy_arn = "arn:aws:iam::aws:policy/AmazonEKS_CNI_Policy"
  role       = aws_iam_role.eks_nodes.name
}

resource "aws_iam_role_policy_attachment" "eks_ecr" {
  policy_arn = "arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryReadOnly"
  role       = aws_iam_role.eks_nodes.name
}

# EKS Cluster
resource "aws_eks_cluster" "main" {
  name     = var.cluster_name
  version  = var.kubernetes_version
  role_arn = aws_iam_role.eks_cluster.arn

  vpc_config {
    subnet_ids              = var.subnet_ids
    endpoint_private_access = true
    endpoint_public_access  = true
  }

  depends_on = [aws_iam_role_policy_attachment.eks_cluster]
  tags       = { Name = var.cluster_name }
}

# Managed Node Group
resource "aws_eks_node_group" "main" {
  cluster_name    = aws_eks_cluster.main.name
  node_group_name = "\${var.cluster_name}-nodes"
  node_role_arn   = aws_iam_role.eks_nodes.arn
  subnet_ids      = var.subnet_ids
  instance_types  = [var.node_instance_type]
  ami_type        = "AL2_x86_64"
  disk_size       = 50

  scaling_config {
    desired_size = var.node_desired
    min_size     = var.node_min
    max_size     = var.node_max
  }

  depends_on = [
    aws_iam_role_policy_attachment.eks_worker_node,
    aws_iam_role_policy_attachment.eks_cni,
    aws_iam_role_policy_attachment.eks_ecr
  ]
}

variable "cluster_name"       { type = string; default = "my-eks-cluster" }
variable "kubernetes_version" { type = string; default = "1.29" }
variable "subnet_ids"         { type = list(string) }
variable "node_instance_type" { type = string; default = "t3.medium" }
variable "node_desired"       { type = number; default = 2 }
variable "node_min"           { type = number; default = 1 }
variable "node_max"           { type = number; default = 5 }

output "cluster_endpoint"  { value = aws_eks_cluster.main.endpoint }
output "cluster_name"      { value = aws_eks_cluster.main.name }
output "kubeconfig_cmd"    { value = "aws eks update-kubeconfig --region \${var.aws_region} --name \${var.cluster_name}" }
`
  },

  // ════════════════════════════════════════════════════════
  //  AZURE RESOURCES
  // ════════════════════════════════════════════════════════

  'azure-vm': {
    name: 'Azure Virtual Machine',
    provider: 'azure',
    category: 'compute',
    description: 'Linux VM with VNet, NIC, public IP and NSG',
    filename: 'main.tf',
    content: `resource "azurerm_resource_group" "main" {
  name     = var.resource_group_name
  location = var.location
}

resource "azurerm_virtual_network" "main" {
  name                = "\${var.prefix}-vnet"
  address_space       = ["10.0.0.0/16"]
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
}

resource "azurerm_subnet" "main" {
  name                 = "\${var.prefix}-subnet"
  resource_group_name  = azurerm_resource_group.main.name
  virtual_network_name = azurerm_virtual_network.main.name
  address_prefixes     = ["10.0.1.0/24"]
}

resource "azurerm_public_ip" "main" {
  name                = "\${var.prefix}-pip"
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  allocation_method   = "Static"
  sku                 = "Standard"
}

resource "azurerm_network_security_group" "main" {
  name                = "\${var.prefix}-nsg"
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name

  security_rule {
    name                       = "SSH"
    priority                   = 1001
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "22"
    source_address_prefix      = "*"
    destination_address_prefix = "*"
  }

  security_rule {
    name                       = "HTTP"
    priority                   = 1002
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "80"
    source_address_prefix      = "*"
    destination_address_prefix = "*"
  }
}

resource "azurerm_network_interface" "main" {
  name                = "\${var.prefix}-nic"
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name

  ip_configuration {
    name                          = "internal"
    subnet_id                     = azurerm_subnet.main.id
    private_ip_address_allocation = "Dynamic"
    public_ip_address_id          = azurerm_public_ip.main.id
  }
}

resource "azurerm_network_interface_security_group_association" "main" {
  network_interface_id      = azurerm_network_interface.main.id
  network_security_group_id = azurerm_network_security_group.main.id
}

resource "azurerm_linux_virtual_machine" "main" {
  name                  = "\${var.prefix}-vm"
  resource_group_name   = azurerm_resource_group.main.name
  location              = azurerm_resource_group.main.location
  size                  = var.vm_size
  admin_username        = var.admin_username
  network_interface_ids = [azurerm_network_interface.main.id]

  admin_ssh_key {
    username   = var.admin_username
    public_key = var.ssh_public_key
  }

  os_disk {
    caching              = "ReadWrite"
    storage_account_type = "Premium_LRS"
    disk_size_gb         = 64
  }

  source_image_reference {
    publisher = "Canonical"
    offer     = "0001-com-ubuntu-server-jammy"
    sku       = "22_04-lts-gen2"
    version   = "latest"
  }

  tags = { environment = var.environment }
}

variable "prefix"              { type = string; default = "myapp" }
variable "resource_group_name" { type = string; default = "my-terraform-rg" }
variable "vm_size"             { type = string; default = "Standard_B2s" }
variable "admin_username"      { type = string; default = "azureuser" }
variable "ssh_public_key"      { type = string; description = "SSH public key content" }
variable "environment"         { type = string; default = "dev" }

output "public_ip"   { value = azurerm_public_ip.main.ip_address }
output "vm_id"       { value = azurerm_linux_virtual_machine.main.id }
output "private_ip"  { value = azurerm_network_interface.main.private_ip_address }
`
  },

  'azure-aks': {
    name: 'Azure AKS Cluster',
    provider: 'azure',
    category: 'kubernetes',
    description: 'Azure Kubernetes Service cluster',
    filename: 'main.tf',
    content: `resource "azurerm_resource_group" "aks" {
  name     = "\${var.cluster_name}-rg"
  location = var.location
}

resource "azurerm_kubernetes_cluster" "main" {
  name                = var.cluster_name
  location            = azurerm_resource_group.aks.location
  resource_group_name = azurerm_resource_group.aks.name
  dns_prefix          = var.cluster_name
  kubernetes_version  = var.kubernetes_version

  default_node_pool {
    name                = "default"
    node_count          = var.node_count
    vm_size             = var.node_vm_size
    enable_auto_scaling = true
    min_count           = var.node_min
    max_count           = var.node_max
    os_disk_size_gb     = 50
  }

  identity {
    type = "SystemAssigned"
  }

  network_profile {
    network_plugin    = "azure"
    load_balancer_sku = "standard"
  }

  tags = { environment = var.environment }
}

variable "cluster_name"       { type = string; default = "my-aks-cluster" }
variable "kubernetes_version" { type = string; default = "1.29" }
variable "node_count"         { type = number; default = 2 }
variable "node_min"           { type = number; default = 1 }
variable "node_max"           { type = number; default = 5 }
variable "node_vm_size"       { type = string; default = "Standard_D2s_v3" }
variable "environment"        { type = string; default = "dev" }

output "kube_config"          { value = azurerm_kubernetes_cluster.main.kube_config_raw; sensitive = true }
output "cluster_endpoint"     { value = azurerm_kubernetes_cluster.main.kube_config[0].host }
`
  },

  // ════════════════════════════════════════════════════════
  //  GCP RESOURCES
  // ════════════════════════════════════════════════════════

  'gcp-compute': {
    name: 'GCP Compute Instance',
    provider: 'gcp',
    category: 'compute',
    description: 'GCP Compute Engine VM with VPC and firewall rules',
    filename: 'main.tf',
    content: `resource "google_compute_network" "main" {
  name                    = "\${var.prefix}-vpc"
  auto_create_subnetworks = false
}

resource "google_compute_subnetwork" "main" {
  name          = "\${var.prefix}-subnet"
  ip_cidr_range = "10.0.1.0/24"
  region        = var.region
  network       = google_compute_network.main.id
}

resource "google_compute_firewall" "ssh" {
  name    = "\${var.prefix}-allow-ssh"
  network = google_compute_network.main.name

  allow {
    protocol = "tcp"
    ports    = ["22"]
  }

  source_ranges = [var.allowed_cidr]
  target_tags   = ["web-server"]
}

resource "google_compute_firewall" "http" {
  name    = "\${var.prefix}-allow-http"
  network = google_compute_network.main.name

  allow {
    protocol = "tcp"
    ports    = ["80", "443"]
  }

  source_ranges = ["0.0.0.0/0"]
  target_tags   = ["web-server"]
}

resource "google_compute_address" "main" {
  name   = "\${var.prefix}-ip"
  region = var.region
}

resource "google_compute_instance" "main" {
  name         = "\${var.prefix}-vm"
  machine_type = var.machine_type
  zone         = var.zone

  boot_disk {
    initialize_params {
      image = "ubuntu-os-cloud/ubuntu-2204-lts"
      size  = 50
      type  = "pd-ssd"
    }
  }

  network_interface {
    subnetwork = google_compute_subnetwork.main.id
    access_config {
      nat_ip = google_compute_address.main.address
    }
  }

  metadata = {
    ssh-keys = "\${var.ssh_user}:\${var.ssh_public_key}"
  }

  tags   = ["web-server"]
  labels = { environment = var.environment, managed_by = "terraform" }
}

variable "prefix"         { type = string; default = "myapp" }
variable "machine_type"   { type = string; default = "e2-medium" }
variable "ssh_user"       { type = string; default = "ubuntu" }
variable "ssh_public_key" { type = string; description = "SSH public key content" }
variable "allowed_cidr"   { type = string; default = "0.0.0.0/0" }
variable "environment"    { type = string; default = "dev" }

output "public_ip"    { value = google_compute_address.main.address }
output "instance_id"  { value = google_compute_instance.main.id }
output "internal_ip"  { value = google_compute_instance.main.network_interface[0].network_ip }
`
  },

  'gcp-gke': {
    name: 'GCP GKE Cluster',
    provider: 'gcp',
    category: 'kubernetes',
    description: 'Google Kubernetes Engine cluster with node pool',
    filename: 'main.tf',
    content: `resource "google_container_cluster" "main" {
  name     = var.cluster_name
  location = var.region

  remove_default_node_pool = true
  initial_node_count       = 1

  network    = google_compute_network.main.name
  subnetwork = google_compute_subnetwork.main.name

  ip_allocation_policy {}
  networking_mode = "VPC_NATIVE"
}

resource "google_container_node_pool" "main" {
  name       = "\${var.cluster_name}-node-pool"
  location   = var.region
  cluster    = google_container_cluster.main.name
  node_count = var.node_count

  autoscaling {
    min_node_count = var.node_min
    max_node_count = var.node_max
  }

  node_config {
    machine_type = var.machine_type
    disk_size_gb = 50
    disk_type    = "pd-standard"

    oauth_scopes = [
      "https://www.googleapis.com/auth/logging.write",
      "https://www.googleapis.com/auth/monitoring",
      "https://www.googleapis.com/auth/devstorage.read_only"
    ]

    labels = { cluster = var.cluster_name }
    tags   = ["gke-node"]
  }
}

resource "google_compute_network" "main" {
  name                    = "\${var.cluster_name}-vpc"
  auto_create_subnetworks = false
}

resource "google_compute_subnetwork" "main" {
  name          = "\${var.cluster_name}-subnet"
  ip_cidr_range = "10.10.0.0/16"
  region        = var.region
  network       = google_compute_network.main.id

  secondary_ip_range {
    range_name    = "pods"
    ip_cidr_range = "10.20.0.0/16"
  }
  secondary_ip_range {
    range_name    = "services"
    ip_cidr_range = "10.30.0.0/16"
  }
}

variable "cluster_name"  { type = string; default = "my-gke-cluster" }
variable "node_count"    { type = number; default = 2 }
variable "node_min"      { type = number; default = 1 }
variable "node_max"      { type = number; default = 5 }
variable "machine_type"  { type = string; default = "e2-medium" }

output "cluster_endpoint"  { value = google_container_cluster.main.endpoint; sensitive = true }
output "cluster_ca_cert"   { value = google_container_cluster.main.master_auth[0].cluster_ca_certificate; sensitive = true }
`
  },

  // ════════════════════════════════════════════════════════
  //  VMWARE VSPHERE
  // ════════════════════════════════════════════════════════

  'vsphere-vm': {
    name: 'vSphere VM from Template',
    provider: 'vsphere',
    category: 'compute',
    description: 'Clone a VM from an existing vSphere template with customization',
    filename: 'main.tf',
    content: `# ── Data Sources ──────────────────────────────────────────
data "vsphere_datacenter" "dc" {
  name = var.vsphere_datacenter
}

data "vsphere_datastore" "datastore" {
  name          = var.vsphere_datastore
  datacenter_id = data.vsphere_datacenter.dc.id
}

data "vsphere_compute_cluster" "cluster" {
  name          = var.vsphere_cluster
  datacenter_id = data.vsphere_datacenter.dc.id
}

data "vsphere_network" "network" {
  name          = var.vsphere_network
  datacenter_id = data.vsphere_datacenter.dc.id
}

data "vsphere_virtual_machine" "template" {
  name          = var.vm_template
  datacenter_id = data.vsphere_datacenter.dc.id
}

# ── Virtual Machine ────────────────────────────────────────
resource "vsphere_virtual_machine" "vm" {
  name             = var.vm_name
  resource_pool_id = data.vsphere_compute_cluster.cluster.resource_pool_id
  datastore_id     = data.vsphere_datastore.datastore.id
  folder           = var.vm_folder

  num_cpus               = var.vm_cpus
  num_cores_per_socket   = var.vm_cores_per_socket
  memory                 = var.vm_memory_mb
  guest_id               = data.vsphere_virtual_machine.template.guest_id
  scsi_type              = data.vsphere_virtual_machine.template.scsi_type

  network_interface {
    network_id   = data.vsphere_network.network.id
    adapter_type = data.vsphere_virtual_machine.template.network_interface_types[0]
  }

  disk {
    label            = "disk0"
    size             = var.vm_disk_size_gb
    thin_provisioned = data.vsphere_virtual_machine.template.disks[0].thin_provisioned
  }

  clone {
    template_uuid = data.vsphere_virtual_machine.template.id

    customize {
      linux_options {
        host_name = var.vm_hostname
        domain    = var.vm_domain
      }

      network_interface {
        ipv4_address = var.vm_ip_address
        ipv4_netmask = var.vm_netmask
      }

      ipv4_gateway    = var.vm_gateway
      dns_server_list = var.vm_dns_servers
    }
  }

  # Enable VMware Tools synchronization
  sync_time_with_host = true
}

# ── Variables ──────────────────────────────────────────────
variable "vm_name"           { type = string; description = "VM display name in vSphere" }
variable "vm_hostname"       { type = string; description = "Guest OS hostname" }
variable "vm_domain"         { type = string; default = "local" }
variable "vm_folder"         { type = string; default = "" }
variable "vm_template"       { type = string; description = "Template name to clone from" }
variable "vm_cpus"           { type = number; default = 2 }
variable "vm_cores_per_socket" { type = number; default = 1 }
variable "vm_memory_mb"      { type = number; default = 4096; description = "RAM in MB" }
variable "vm_disk_size_gb"   { type = number; default = 60 }
variable "vm_ip_address"     { type = string; description = "Static IP address" }
variable "vm_netmask"        { type = number; default = 24 }
variable "vm_gateway"        { type = string }
variable "vm_dns_servers"    { type = list(string); default = ["8.8.8.8", "8.8.4.4"] }

# ── Outputs ────────────────────────────────────────────────
output "vm_id"         { value = vsphere_virtual_machine.vm.id }
output "vm_ip"         { value = vsphere_virtual_machine.vm.default_ip_address }
output "vm_uuid"       { value = vsphere_virtual_machine.vm.uuid }
output "vm_guest_ip"   { value = vsphere_virtual_machine.vm.guest_ip_addresses }
`
  },

  // ════════════════════════════════════════════════════════
  //  PROXMOX
  // ════════════════════════════════════════════════════════

  'proxmox-vm': {
    name: 'Proxmox QEMU VM',
    provider: 'proxmox',
    category: 'compute',
    description: 'Proxmox VM cloned from a cloud-init template',
    filename: 'main.tf',
    content: `resource "proxmox_virtual_environment_vm" "vm" {
  node_name = var.proxmox_node
  vm_id     = var.vm_id
  name      = var.vm_name
  tags      = ["terraform", var.environment]

  # Clone from existing template
  clone {
    vm_id = var.template_vm_id
    full  = true
  }

  agent {
    enabled = true # Requires qemu-guest-agent in template
  }

  cpu {
    cores   = var.vm_cpus
    sockets = 1
    type    = "x86-64-v2-AES"
  }

  memory {
    dedicated = var.vm_memory_mb
  }

  # Primary disk
  disk {
    datastore_id = var.datastore
    interface    = "scsi0"
    size         = var.vm_disk_gb
    file_format  = "raw"
    iothread     = true
    discard      = "on"
  }

  # Network
  network_device {
    bridge  = var.network_bridge
    model   = "virtio"
    vlan_id = var.vlan_id
  }

  # Cloud-init configuration
  initialization {
    datastore_id = var.datastore

    ip_config {
      ipv4 {
        address = var.vm_ip == "dhcp" ? "dhcp" : "\${var.vm_ip}/\${var.vm_cidr}"
        gateway = var.vm_ip == "dhcp" ? null : var.vm_gateway
      }
    }

    dns {
      servers = var.dns_servers
      domain  = var.dns_domain
    }

    user_account {
      username = var.vm_user
      password = var.vm_password
      keys     = var.ssh_public_keys
    }
  }

  # Startup/shutdown order
  startup {
    order      = 1
    up_delay   = 60
    down_delay = 60
  }
}

variable "vm_id"           { type = number; description = "Proxmox VM ID (100-999999999)" }
variable "vm_name"         { type = string }
variable "template_vm_id"  { type = number; description = "Source template VM ID to clone from" }
variable "vm_cpus"         { type = number; default = 2 }
variable "vm_memory_mb"    { type = number; default = 2048 }
variable "vm_disk_gb"      { type = number; default = 32 }
variable "datastore"       { type = string; default = "local-lvm" }
variable "network_bridge"  { type = string; default = "vmbr0" }
variable "vlan_id"         { type = number; default = null }
variable "vm_ip"           { type = string; default = "dhcp"; description = "IP address or 'dhcp'" }
variable "vm_cidr"         { type = number; default = 24 }
variable "vm_gateway"      { type = string; default = "" }
variable "dns_servers"     { type = list(string); default = ["8.8.8.8", "1.1.1.1"] }
variable "dns_domain"      { type = string; default = "local" }
variable "vm_user"         { type = string; default = "ubuntu" }
variable "vm_password"     { type = string; sensitive = true; default = "" }
variable "ssh_public_keys" { type = list(string); default = [] }
variable "environment"     { type = string; default = "dev" }

output "vm_id"         { value = proxmox_virtual_environment_vm.vm.vm_id }
output "vm_name"       { value = proxmox_virtual_environment_vm.vm.name }
output "vm_ip_address" { value = try(proxmox_virtual_environment_vm.vm.ipv4_addresses[1][0], "dhcp") }
`
  },

  'proxmox-lxc': {
    name: 'Proxmox LXC Container',
    provider: 'proxmox',
    category: 'compute',
    description: 'Proxmox LXC container from a template image',
    filename: 'main.tf',
    content: `# Download LXC template image
resource "proxmox_virtual_environment_download_file" "ubuntu_lxc" {
  content_type = "vztmpl"
  datastore_id = "local"
  node_name    = var.proxmox_node
  url          = "https://images.linuxcontainers.org/images/ubuntu/jammy/amd64/default/\${formatdate("YYYYMMDD_hhmm", timestamp())}/rootfs.tar.xz"

  lifecycle {
    ignore_changes = [url]
  }
}

resource "proxmox_virtual_environment_container" "lxc" {
  node_name    = var.proxmox_node
  vm_id        = var.container_id
  description  = "Managed by Terraform"
  tags         = ["terraform", var.environment]

  unprivileged = true
  start_on_boot = true

  initialization {
    hostname = var.hostname

    ip_config {
      ipv4 {
        address = var.container_ip == "dhcp" ? "dhcp" : "\${var.container_ip}/\${var.container_cidr}"
        gateway = var.container_ip == "dhcp" ? null : var.gateway
      }
    }

    dns {
      servers = var.dns_servers
    }

    user_account {
      password = var.root_password
      keys     = var.ssh_public_keys
    }
  }

  disk {
    datastore_id = var.datastore
    size         = var.disk_gb
  }

  cpu {
    cores = var.cpu_cores
  }

  memory {
    dedicated = var.memory_mb
    swap      = var.swap_mb
  }

  network_interface {
    name   = "eth0"
    bridge = var.network_bridge
  }

  operating_system {
    template_file_id = proxmox_virtual_environment_download_file.ubuntu_lxc.id
    type             = "ubuntu"
  }
}

variable "container_id"    { type = number; description = "LXC container ID" }
variable "hostname"        { type = string }
variable "cpu_cores"       { type = number; default = 1 }
variable "memory_mb"       { type = number; default = 512 }
variable "swap_mb"         { type = number; default = 512 }
variable "disk_gb"         { type = number; default = 8 }
variable "datastore"       { type = string; default = "local-lvm" }
variable "network_bridge"  { type = string; default = "vmbr0" }
variable "container_ip"    { type = string; default = "dhcp" }
variable "container_cidr"  { type = number; default = 24 }
variable "gateway"         { type = string; default = "" }
variable "dns_servers"     { type = list(string); default = ["8.8.8.8"] }
variable "root_password"   { type = string; sensitive = true }
variable "ssh_public_keys" { type = list(string); default = [] }
variable "environment"     { type = string; default = "dev" }

output "container_id"  { value = proxmox_virtual_environment_container.lxc.vm_id }
output "hostname"      { value = proxmox_virtual_environment_container.lxc.initialization[0].hostname }
`
  },

  // ════════════════════════════════════════════════════════
  //  OPENSTACK
  // ════════════════════════════════════════════════════════

  'openstack-instance': {
    name: 'OpenStack Compute Instance',
    provider: 'openstack',
    category: 'compute',
    description: 'OpenStack instance with network, security groups and floating IP',
    filename: 'main.tf',
    content: `# ── Key Pair ───────────────────────────────────────────────
resource "openstack_compute_keypair_v2" "main" {
  name       = "\${var.prefix}-keypair"
  public_key = var.ssh_public_key
}

# ── Security Groups ────────────────────────────────────────
resource "openstack_networking_secgroup_v2" "web" {
  name        = "\${var.prefix}-web-sg"
  description = "Web server security group"
}

resource "openstack_networking_secgroup_rule_v2" "ssh" {
  direction         = "ingress"
  ethertype         = "IPv4"
  protocol          = "tcp"
  port_range_min    = 22
  port_range_max    = 22
  remote_ip_prefix  = "0.0.0.0/0"
  security_group_id = openstack_networking_secgroup_v2.web.id
}

resource "openstack_networking_secgroup_rule_v2" "http" {
  direction         = "ingress"
  ethertype         = "IPv4"
  protocol          = "tcp"
  port_range_min    = 80
  port_range_max    = 80
  remote_ip_prefix  = "0.0.0.0/0"
  security_group_id = openstack_networking_secgroup_v2.web.id
}

# ── Network ────────────────────────────────────────────────
resource "openstack_networking_network_v2" "main" {
  name           = "\${var.prefix}-network"
  admin_state_up = true
}

resource "openstack_networking_subnet_v2" "main" {
  name            = "\${var.prefix}-subnet"
  network_id      = openstack_networking_network_v2.main.id
  cidr            = "192.168.100.0/24"
  ip_version      = 4
  dns_nameservers = ["8.8.8.8", "8.8.4.4"]
}

resource "openstack_networking_router_v2" "main" {
  name                = "\${var.prefix}-router"
  admin_state_up      = true
  external_network_id = var.external_network_id
}

resource "openstack_networking_router_interface_v2" "main" {
  router_id = openstack_networking_router_v2.main.id
  subnet_id = openstack_networking_subnet_v2.main.id
}

# ── Compute Instance ───────────────────────────────────────
resource "openstack_compute_instance_v2" "main" {
  name            = "\${var.prefix}-instance"
  image_name      = var.image_name
  flavor_name     = var.flavor_name
  key_pair        = openstack_compute_keypair_v2.main.name
  security_groups = ["default", openstack_networking_secgroup_v2.web.name]

  network {
    uuid = openstack_networking_network_v2.main.id
  }

  metadata = {
    managed_by  = "terraform"
    environment = var.environment
  }
}

# ── Floating IP ────────────────────────────────────────────
resource "openstack_networking_floatingip_v2" "main" {
  pool = var.floating_ip_pool
}

resource "openstack_compute_floatingip_associate_v2" "main" {
  floating_ip = openstack_networking_floatingip_v2.main.address
  instance_id = openstack_compute_instance_v2.main.id
}

# ── Variables ──────────────────────────────────────────────
variable "prefix"              { type = string; default = "myapp" }
variable "image_name"          { type = string; default = "Ubuntu-22.04" }
variable "flavor_name"         { type = string; default = "m1.small" }
variable "ssh_public_key"      { type = string }
variable "external_network_id" { type = string; description = "External network UUID for router gateway" }
variable "floating_ip_pool"    { type = string; default = "public" }
variable "environment"         { type = string; default = "dev" }

# ── Outputs ────────────────────────────────────────────────
output "instance_id"    { value = openstack_compute_instance_v2.main.id }
output "floating_ip"    { value = openstack_networking_floatingip_v2.main.address }
output "private_ip"     { value = openstack_compute_instance_v2.main.access_ip_v4 }
output "ssh_command"    { value = "ssh ubuntu@\${openstack_networking_floatingip_v2.main.address}" }
`
  },

  // ════════════════════════════════════════════════════════
  //  BACKEND CONFIGURATIONS
  // ════════════════════════════════════════════════════════

  'backend-s3': {
    name: 'AWS S3 Backend',
    provider: 'aws',
    category: 'backend',
    description: 'Remote state stored in S3 with DynamoDB locking',
    filename: 'backend.tf',
    content: `terraform {
  backend "s3" {
    bucket         = "my-terraform-state-bucket"
    key            = "environments/prod/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "terraform-state-lock"
    encrypt        = true
    # kms_key_id   = "arn:aws:kms:us-east-1:ACCOUNT_ID:key/KEY_ID"
  }
}

# Pre-requisites - create these resources manually or in a separate bootstrap:
# aws s3api create-bucket --bucket my-terraform-state-bucket --region us-east-1
# aws s3api put-bucket-versioning --bucket my-terraform-state-bucket --versioning-configuration Status=Enabled
# aws s3api put-bucket-encryption --bucket my-terraform-state-bucket --server-side-encryption-configuration '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'
# aws dynamodb create-table --table-name terraform-state-lock --attribute-definitions AttributeName=LockID,AttributeType=S --key-schema AttributeName=LockID,KeyType=HASH --billing-mode PAY_PER_REQUEST
`
  },

  'backend-azure': {
    name: 'Azure Blob Backend',
    provider: 'azure',
    category: 'backend',
    description: 'Remote state stored in Azure Blob Storage',
    filename: 'backend.tf',
    content: `terraform {
  backend "azurerm" {
    resource_group_name  = "terraform-state-rg"
    storage_account_name = "tfstatestorage"
    container_name       = "tfstate"
    key                  = "prod/terraform.tfstate"
    use_oidc             = true
  }
}

# Pre-requisites:
# az group create --name terraform-state-rg --location "East US"
# az storage account create --name tfstatestorage --resource-group terraform-state-rg --sku Standard_LRS
# az storage container create --name tfstate --account-name tfstatestorage
`
  },

  'backend-gcs': {
    name: 'GCP GCS Backend',
    provider: 'gcp',
    category: 'backend',
    description: 'Remote state stored in Google Cloud Storage',
    filename: 'backend.tf',
    content: `terraform {
  backend "gcs" {
    bucket = "my-terraform-state-bucket"
    prefix = "terraform/state"
  }
}

# Pre-requisites:
# gsutil mb -p PROJECT_ID -l US gs://my-terraform-state-bucket
# gsutil versioning set on gs://my-terraform-state-bucket
`
  },

  // ════════════════════════════════════════════════════════
  //  UTILITY / MULTI-CLOUD
  // ════════════════════════════════════════════════════════

  'variables-common': {
    name: 'Common Variables File',
    provider: 'all',
    category: 'utility',
    description: 'Standard variables.tf structure',
    filename: 'variables.tf',
    content: `# ── Project Variables ──────────────────────────────────────
variable "project_name" {
  description = "Name of the project or application"
  type        = string
}

variable "environment" {
  description = "Deployment environment"
  type        = string
  default     = "dev"

  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "Environment must be 'dev', 'staging', or 'prod'."
  }
}

variable "owner" {
  description = "Team or person responsible for this infrastructure"
  type        = string
  default     = "platform-team"
}

variable "cost_center" {
  description = "Cost center for billing attribution"
  type        = string
  default     = ""
}

# ── Network Variables ──────────────────────────────────────
variable "vpc_cidr" {
  description = "CIDR block for the VPC"
  type        = string
  default     = "10.0.0.0/16"

  validation {
    condition     = can(cidrnetmask(var.vpc_cidr))
    error_message = "Must be a valid CIDR block."
  }
}

variable "allowed_ssh_cidrs" {
  description = "List of CIDRs allowed for SSH access"
  type        = list(string)
  default     = ["0.0.0.0/0"]
}

# ── Common Tags ────────────────────────────────────────────
locals {
  common_tags = {
    Project     = var.project_name
    Environment = var.environment
    Owner       = var.owner
    ManagedBy   = "Terraform"
    CostCenter  = var.cost_center
  }
}
`
  },

  'outputs-common': {
    name: 'Common Outputs File',
    provider: 'all',
    category: 'utility',
    description: 'Template outputs.tf structure',
    filename: 'outputs.tf',
    content: `# ── Infrastructure Outputs ─────────────────────────────────
# Add your outputs below. Outputs are displayed after 'terraform apply'
# and can be queried with 'terraform output'

# Example:
# output "web_server_ip" {
#   description = "Public IP address of the web server"
#   value       = aws_instance.web.public_ip
# }

# output "database_connection_string" {
#   description = "Database connection endpoint"
#   value       = aws_db_instance.main.endpoint
#   sensitive   = false  # Set to true for passwords/secrets
# }
`
  }
};
