# backend/core-service/app/workers/events_worker.rb
class EventsWorker
  include Shoryuken::Worker
  
  shoryuken_options queue: 'scolaris-events-queue', auto_delete: true

  def perform(_sqs_msg, body)
    data = body.is_a?(String) ? JSON.parse(body) : body

    # Debug STDOUT pour s'assurer que les logs apparaissent dans les logs du conteneur
    puts "[DEBUG] EventsWorker received: #{data.inspect}"
    Rails.logger.info "📥 [Worker] Message reçu de SQS : #{data['event_type']}_#{data['action']}"

    EventDispatcher.dispatch(data)

    # Confirmer la fin du traitement
    puts "[DEBUG] EventsWorker processed: #{data['event_type']}_#{data['action']}"
  rescue JSON::ParserError => e
    puts "[DEBUG] JSON parse error: #{e.message}"
    Rails.logger.error "❌ [Worker] Erreur de format JSON : #{e.message}"
  rescue => e
    puts "[DEBUG] Worker critical error: #{e.class} - #{e.message}\n#{e.backtrace&.first(5)&.join("\n")}"
    Rails.logger.error "❌ [Worker] Erreur critique : #{e.message}"
  end
end