class SqsPublisher
  def self.publish(event_name, payload)
    sqs = Aws::SQS::Client.new(
      endpoint: ENV.fetch('AWS_ENDPOINT_URL', 'http://localstack:4566'),
      region: ENV.fetch('AWS_DEFAULT_REGION', 'us-east-1')
    )
    
    queue_url = sqs.get_queue_url(queue_name: 'scolaris-events-queue').queue_url
    uri = URI.parse(queue_url)
    uri.host = 'localstack'
    
    message_body = {
      event: event_name,
      payload: payload,
      timestamp: Time.now.to_i
    }.to_json

    sqs.send_message(queue_url: uri.to_s, message_body: message_body)
    puts "📤 [SQS] Événement publié : #{event_name}"
  rescue StandardError => e
    puts "❌ [SQS] Erreur d'envoi : #{e.message}"
  end
end