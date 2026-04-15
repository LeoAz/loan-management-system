module EventHandlers
  module Countries
    class CountryDeletedHandler < BaseHandler
      def process_event
        country = find_country(@data[:code])

        if country
          country.discard!
          Rails.logger.info "🌍 [Core] Pays #{country.code} désactivé (discard) via Delete."
        else
          Rails.logger.warn "⚠️ [Core] Pays #{@data[:code]} non trouvé pour suppression."
        end
      end
    end
  end
end