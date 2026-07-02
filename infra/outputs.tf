output "heimdall_public_ip" {
  description = "The public IP address of the Heimdall Server"
  value       = aws_instance.heimdall_server.public_ip
}

output "heimdall_url" {
  description = "The URL to access the Heimdall SOC Dashboard"
  value       = "http://${aws_instance.heimdall_server.public_ip}"
}
