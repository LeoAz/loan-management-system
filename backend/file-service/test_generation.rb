require 'aws-sdk-sqs'
require 'json'

sqs = Aws::SQS::Client.new(
  endpoint: 'http://localhost:4566',
  region: 'us-east-1',
  access_key_id: 'test',
  secret_access_key: 'test'
)
queue_url = sqs.get_queue_url(queue_name: 'scolaris-events-queue').queue_url

payload = {
  event_type: 'GENERATE_LOAN_CONTRACT',
  payload: {
    loan_id: "LOAN-2026-XYZ",
    country: "CMR",
    first_name: "Jean",
    last_name: "Mermoz",
    amount: 1500000
  }
}

puts "🚀 Envoi de la demande de génération à SQS..."
sqs.send_message(
  queue_url: queue_url,
  message_body: payload.to_json
)

puts "✅ Message envoyé ! Vérifie les logs de tes conteneurs avec :"
puts "   docker compose logs -f file-events-worker file-worker"