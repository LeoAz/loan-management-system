module EventHandlers
  module Countries
    class CountryUpdatedHandler < BaseHandler
      def process_event
        country = Country.find_or_initialize_by(code: @data[:code].to_s.upcase)

        country.assign_attributes(
          name: @data[:name],
          code: @data[:code].to_s.upcase
        )

        country.save!
        Rails.logger.info "🌍 [Core] Pays #{country.code} mis à jour."
      end
    end
  end
end
