class FileEventWorker
  include Shoryuken::Worker
  shoryuken_options queue: 'scolaris-file-uploads-queue', auto_delete: true
  
  def perform(_sqs_msg, body)
    $stdout.sync = true
    data = body.is_a?(String) ? JSON.parse(body) : body

    Rails.logger.info "📨 [FileEventWorker] Message reçu: #{data.inspect[0..500]}"

    if s3_notification?(data)
      Rails.logger.info "🧭 [FileEventWorker] Notification S3 détectée"
      Events::Handlers::S3UploadHandler.call(data)
    else
      event_type = data['event_type']
      # Support both 'payload' and 'data' keys for incoming events
      payload    = data['payload'] || data['data'] || {}

      Rails.logger.info "🧭 [FileEventWorker] event_type=#{event_type} | payload_keys=#{payload.keys}"

      if event_type.present?
        Events::Dispatcher.dispatch(event_type, payload)
      else
        Rails.logger.warn "⚠️ [FileEventWorker] Message sans event_type reçu"
      end
    end
  rescue JSON::ParserError => e
    Rails.logger.error "❌ [FileEventWorker] Erreur de parsing JSON: #{e.message}"
  rescue => e
    Rails.logger.error "❌ [FileEventWorker] Erreur critique: #{e.message}"
  end

  private

  def s3_notification?(data)
    data.is_a?(Hash) && data.key?('Records') && data['Records'].first&.key?('s3')
  end
end