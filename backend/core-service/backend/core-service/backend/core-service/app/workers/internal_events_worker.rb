# backend/core-service/app/workers/internal_events_worker.rb
class InternalEventsWorker
  include Shoryuken::Worker
  
  shoryuken_options queue: 'scolaris-core-internal-events', auto_delete: true

  def perform(_sqs_msg, body)
    data = body.is_a?(String) ? JSON.parse(body) : body

    puts "📥 [InternalWorker] Message reçu de SQS (internal) : #{data['event_type']}_#{data['action']}"
    Rails.logger.info "📥 [InternalWorker] Message reçu de SQS (internal) : #{data['event_type']}_#{data['action']}"

    EventDispatcher.dispatch(data)

    puts "✅ [InternalWorker] Message traité"
  rescue JSON::ParserError => e
    puts "❌ [InternalWorker] Erreur JSON : #{e.message}"
    Rails.logger.error "❌ [InternalWorker] Erreur JSON : #{e.message}"
  rescue => e
    puts "❌ [InternalWorker] Erreur : #{e.message}"
    Rails.logger.error "❌ [InternalWorker] Erreur : #{e.message}"
    # Optionnel: on peut lever l'erreur pour que Shoryuken retente si nécessaire
    # raise e
  end
end
