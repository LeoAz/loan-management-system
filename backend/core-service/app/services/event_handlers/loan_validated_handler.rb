module EventHandlers
  class LoanValidatedHandler < BaseHandler
    def process_event
      loan = LoanFolder.find_by(id: @data['id'] || @data['loan_id'])
      return unless loan
      Rails.logger.info "[LoanValidatedHandler] Dossier validé #{loan.folder_number} du #{loan.start_date} au #{loan.end_date}"
      # Place pour actions locales si besoin
    end
  end
end