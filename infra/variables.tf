variable "aws_region" {
  description = "The AWS region to deploy the infrastructure in"
  type        = string
  default     = "us-east-1"
}

variable "instance_type" {
  description = "The EC2 instance type"
  type        = string
  default     = "t3.medium" # t3.medium is recommended for Elasticsearch/Redis/Postgres
}

variable "key_name" {
  description = "The name of the SSH key pair to access the instance"
  type        = string
}

variable "admin_ip" {
  description = "Your local IP address to allow SSH access (e.g., 203.0.113.50/32)"
  type        = string
  default     = "0.0.0.0/0" # WARNING: Change this in production
}

variable "openai_api_key" {
  description = "OpenAI API Key for Phishing Analysis LLM"
  type        = string
  sensitive   = true
}
