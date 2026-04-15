# backend/mailer-service/test_sqs.rb
require 'aws-sdk-sqs'
require 'json'

sqs = Aws::SQS::Client.new(
  region: 'us-east-1',
  access_key_id: 'test',
  secret_access_key: 'test',
  endpoint: 'http://localstack:4566'
)

queue_url = "http://localstack:4566/000000000000/scolaris-mailer-queue"

# Format correspondant aux params de ton LoanMailer
message_body = {
  email: "etudiant.test@scolaris.com",
  amount: "5000 €"
}.to_json

puts "🚀 Envoi du message SQS..."
sqs.send_message(queue_url: queue_url, message_body: message_body)
puts "✅ Envoyé !"