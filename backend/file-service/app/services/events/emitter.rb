module Events
  class Emitter
    def self.call(event_type, payload)
      message = {
        event_type: event_type,
        payload: payload,
        header: { source: "file_service", timestamp: Time.now.to_i }
      }.to_json

      # On utilise systématiquement le bus pour FILE_UPLOAD (le dispatcher le gérera)
      # ou on peut envoyer direct à la file du worker si on veut court-circuiter.
      # Ici, la file attendue par le worker est scolaris-file-uploads-queue.
      
      file_uploads_queue = ENV.fetch("AWS_FILE_UPLOADS_QUEUE_URL", "http://localstack:4566/000000000000/scolaris-file-uploads-queue")
      
      if event_type.to_s == "FILE_UPLOAD"
        EventPublisher.publish(file_uploads_queue, message)
        Rails.logger.info "📤 [FileService] FILE_UPLOAD envoyé DIRECTEMENT à #{file_uploads_queue}"
      else
        bus_queue_url = ENV.fetch("AWS_EVENTS_QUEUE_URL", "http://localstack:4566/000000000000/scolaris-events-queue")
        EventPublisher.publish(bus_queue_url, message)
        Rails.logger.info "📤 [FileService] Message publié sur #{bus_queue_url}"
      end
      Rails.logger.info "🛰️ [Emitter] Événement envoyé : #{event_type}"

      if event_type.to_s == "DOCUMENT_UPLOADED"
        core_internal_url = ENV.fetch("AWS_INTERNAL_EVENTS_QUEUE_URL", "http://localstack:4566/000000000000/scolaris-core-internal-events")
        EventPublisher.publish(core_internal_url, message)
        Rails.logger.info "📤 [FileService] DOCUMENT_UPLOADED publié vers Core (interne) : #{core_internal_url}"
      end
    end
  end
end
