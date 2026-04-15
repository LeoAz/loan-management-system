module EventHandlers
  class LoanSubmittedHandler < BaseHandler
    def process_event
      loan = LoanFolder.find_by(id: @data['id'] || @data['loan_id'])
      return unless loan
      
      # Logique : Envoyer un mail à l'admin ou au superviseur si nécessaire
      Rails.logger.info "[LoanSubmittedHandler] Dossier soumis #{loan.folder_number} (#{loan.country&.code})"
    end
  end
end