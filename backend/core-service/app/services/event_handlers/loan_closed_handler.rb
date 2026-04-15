module EventHandlers
  class LoanClosedHandler < BaseHandler
    def process_event
      loan = LoanFolder.find_by(id: @data['id'] || @data['loan_id'])
      return unless loan
      Rails.logger.info "[LoanClosedHandler] Dossier clôturé #{loan.folder_number}"
    end
  end
end