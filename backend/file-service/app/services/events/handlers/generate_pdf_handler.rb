module Events
  module Handlers
    class GeneratePdfHandler
      def initialize(payload)
        @payload = payload
      end

      def execute
        document_id = @payload['document_id'] || @payload.dig('data', 'document_id')
        if document_id
          PdfGeneratorWorker.perform_async(document_id)
          Rails.logger.info "📨 [Handler] Job de génération PDF mis en file pour le doc : #{document_id}"
        else
          Rails.logger.error "❌ [Handler] Payload invalide pour GeneratePdfHandler (document_id manquant)"
        end
      end
    end
  end
end