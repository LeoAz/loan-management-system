require 'aws-sdk-sqs'

class EventPublisher
  def self.publish(queue_name, message_body)
    sqs = Aws::SQS::Client.new(
      endpoint: ENV.fetch('AWS_SQS_ENDPOINT', 'http://localstack:4566'),
      region: ENV.fetch('AWS_REGION', 'us-east-1'),
      access_key_id: ENV.fetch('AWS_ACCESS_KEY_ID', 'test'),
      secret_access_key: ENV.fetch('AWS_SECRET_ACCESS_KEY', 'test')
    )

    # Résoudre l'URL de la queue par son nom si ce n'est pas déjà une URL
    queue_url = if queue_name.start_with?('http')
                  queue_name
                else
                  sqs.get_queue_url(queue_name: queue_name).queue_url
                end

    Rails.logger.info "📤 [EventPublisher] Publication vers URL: #{queue_url}"

    res = sqs.send_message(
      queue_url: queue_url,
      message_body: message_body.is_a?(String) ? message_body : message_body.to_json
    )
    
    Rails.logger.info "✅ [EventPublisher] Message envoyé (ID: #{res.message_id}) sur #{queue_name}"
  rescue => e
    Rails.logger.error "❌ [FileService] EventPublisher error: #{e.message}"
  end
end
