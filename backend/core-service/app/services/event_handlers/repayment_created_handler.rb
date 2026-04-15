module EventHandlers
  class RepaymentCreatedHandler < BaseHandler
    def process_event
      repayment_id = @data[:repayment_id]
      document_metadata = @data[:document_metadata]
      
      return unless repayment_id && document_metadata.present?

      repayment = Repayment.find_by(id: repayment_id)
      unless repayment
        Rails.logger.warn "[RepaymentCreatedHandler] Remboursement #{repayment_id} introuvable"
        return
      end

      # Si on a déjà un file_service_identifier, on crée le document directement
      if document_metadata[:file_service_identifier].present?
        create_document(repayment, document_metadata)
      else
        # Sinon on pourrait imaginer une logique d'attente ou autre, 
        # mais ici on va considérer que si le handler est appelé avec des métadonnées, 
        # c'est pour lier un document.
        Rails.logger.info "[RepaymentCreatedHandler] Métadonnées reçues pour #{repayment_id}, en attente de finalisation d'upload si nécessaire."
      end
    end

    private

    def create_document(repayment, metadata)
      # On vérifie si le document n'existe pas déjà
      return if repayment.documents.exists?(file_service_identifier: metadata[:file_service_identifier])

      repayment.documents.create!(
        file_service_identifier: metadata[:file_service_identifier],
        filename: metadata[:filename],
        category: metadata[:category] || 'repayment_proof'
      )
      
      Rails.logger.info "[RepaymentCreatedHandler] Document #{metadata[:file_service_identifier]} lié au remboursement #{repayment.id}"
      
      # Log d'activité sur le dossier de prêt
      # On essaie de récupérer l'utilisateur qui a créé le remboursement si dispo, sinon nil
      user = repayment.loan_folder.created_by 

      LoanActivity.log(
        repayment.loan_folder, 
        'repayment.document_attached', 
        "Preuve de paiement ajoutée : #{metadata[:filename]}", 
        user
      )
    end
  end
end
