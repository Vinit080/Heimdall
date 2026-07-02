terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

# Fetch the latest Ubuntu 22.04 AMI
data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"] # Canonical

  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd/ubuntu-jammy-22.04-amd64-server-*"]
  }
}

# Security Group for the SOC Platform
resource "aws_security_group" "heimdall_sg" {
  name        = "heimdall_sg"
  description = "Allow inbound HTTP/HTTPS/SSH traffic for Heimdall"

  ingress {
    description = "HTTPS"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "HTTP"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "SSH"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.admin_ip]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "Heimdall-Security-Group"
  }
}

# EC2 Instance
resource "aws_instance" "heimdall_server" {
  ami           = data.aws_ami.ubuntu.id
  instance_type = var.instance_type
  key_name      = var.key_name

  vpc_security_group_ids = [aws_security_group.heimdall_sg.id]

  # User Data Script to Auto-Install Docker and Deploy Heimdall
  user_data = <<-EOF
              #!/bin/bash
              apt-get update -y
              apt-get install -y docker.io docker-compose git
              systemctl enable docker
              systemctl start docker

              # Clone the repository
              git clone https://github.com/Vinit080/Heimdall.git /opt/Heimdall
              cd /opt/Heimdall

              # Create production .env file
              cat <<EOT >> backend/.env
              FLASK_ENV=production
              SECRET_KEY=$(openssl rand -hex 32)
              JWT_SECRET_KEY=$(openssl rand -hex 32)
              OPENAI_API_KEY=${var.openai_api_key}
              EOT

              # Spin up the stack
              docker-compose up --build -d
              EOF

  tags = {
    Name = "Heimdall-Production-Server"
  }
}
