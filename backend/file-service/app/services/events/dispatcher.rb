module Events
  class Dispatcher
    EXCEPTIONS = {
      # Nomenclature alignée: un event/un handler
      'DOCUMENT_UPLOAD' => Events::Handlers::DocumentUploadHandler,
      'FILE_UPLOAD' => Events::Handlers::DocumentUploadHandler
    }.freeze

    def self.dispatch(event_name, payload)
      # 1. On vérifie d'abord les exceptions
      handler_class = EXCEPTIONS[event_name.to_s]

      # 2. Sinon, on utilise la logique dynamique
      if handler_class.nil?
        handler_name = event_name.to_s.underscore.camelize
        handler_class = "Events::Handlers::#{handler_name}".safe_constantize
      end

      # 3. Exécution
      if handler_class
        Rails.logger.info "🛰️ [Dispatcher] Routage vers #{handler_class}"
        handler_class.call(payload)
      else
        Rails.logger.warn "❓ [Dispatcher] Aucun handler trouvé pour : #{event_name}"
      end
    end
  end
end