module EventHandlers
  class LoanCreatedHandler < BaseHandler
    def process_event
      loan = LoanFolder.find_by(id: @data['id'] || @data['loan_id'])
      return unless loan
      Rails.logger.info "[LoanCreatedHandler] Dossier créé #{loan.folder_number} (#{loan.country&.code})"
      # La logique métier locale peut être ajoutée ici si nécessaire
    end
  end
end