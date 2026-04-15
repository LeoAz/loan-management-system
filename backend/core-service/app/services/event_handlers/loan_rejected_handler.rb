module EventHandlers
  class LoanRejectedHandler < BaseHandler
    def process_event
      loan = LoanFolder.find_by(id: @data['id'] || @data['loan_id'])
      return unless loan
      Rails.logger.info "[LoanRejectedHandler] Dossier rejeté #{loan.folder_number} (commentaire: #{@data['rejection_comment'] || loan.rejection_comment})"
    end
  end
end