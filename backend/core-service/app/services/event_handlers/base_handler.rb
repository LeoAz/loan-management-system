# backend/core-service/app/services/event_handlers/base_handler.rb
module EventHandlers
  class BaseHandler
    def call(data)
      @data = data.with_indifferent_access # Permet d'accéder à :auth_id ou "auth_id"
      @handler_name = self.class.name

      Rails.logger.info "🚀 [#{@handler_name}] Début du traitement..."
      
      process_event
      
      Rails.logger.info "🏁 [#{@handler_name}] Traitement réussi."
    rescue => e
      Rails.logger.error "💥 [#{@handler_name}] Erreur critique : #{e.message}"
      Rails.logger.error e.backtrace.first(5).join("\n")
      raise e 
    end

    protected

    def process_event
      raise NotImplementedError, "#{self.class.name} doit implémenter la méthode 'process_event'"
    end

    def find_country(code)
      return nil if code.blank?
      Country.find_by(code: code.to_s.upcase)
    end
  end
end