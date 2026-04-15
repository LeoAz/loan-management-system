module EventHandlers
  class DocumentUploadedHandler < BaseHandler
    def process_event
      Rails.logger.info "[DocumentUploadedHandler] Traitement de l'événement DOCUMENT_UPLOADED"

      file_service_identifier = @data[:file_service_identifier] || @data["file_service_identifier"]
      owner_type = @data[:owner_type] || @data["owner_type"]
      owner_id = @data[:owner_id] || @data["owner_id"]
      category = @data[:category] || @data["category"]
      filename = @data[:filename] || @data["filename"]

      unless file_service_identifier && owner_type && owner_id
        Rails.logger.warn "[DocumentUploadedHandler] Données incomplètes - file_service_identifier: #{file_service_identifier}, owner_type: #{owner_type}, owner_id: #{owner_id}"
        return
      end

      owner = find_owner(owner_type, owner_id)
      return unless owner

      document = owner.documents.find_or_initialize_by(file_service_identifier: file_service_identifier.to_s)
      document.assign_attributes(
        filename: filename,
        category: category || "general"
      )

      if document.save
        Rails.logger.info "[DocumentUploadedHandler] Document #{file_service_identifier} créé avec succès pour #{owner_type}##{owner_id}"

        log_document_activity(owner, filename)
      else
        Rails.logger.error "[DocumentUploadedHandler] Erreur de sauvegarde: #{document.errors.full_messages.join(', ')}"
      end
    end

    private

    def find_owner(owner_type, owner_id)
      owner_class = owner_type.constantize
      owner = owner_class.find_by(id: owner_id)

      unless owner
        Rails.logger.warn "[DocumentUploadedHandler] Owner introuvable: #{owner_type}##{owner_id}"
      end

      owner
    rescue NameError
      Rails.logger.error "[DocumentUploadedHandler] Type d'owner invalide: #{owner_type}"
      nil
    end

    def log_document_activity(owner, filename)
      folder = resolve_folder(owner)
      return unless folder

      LoanActivity.log(
        folder,
        "document.attached",
        "Nouveau document attaché: #{filename}",
        folder.created_by
      )
    rescue => e
      Rails.logger.error "[DocumentUploadedHandler] Erreur lors du log d'activité: #{e.message}"
    end

    def resolve_folder(owner)
      case owner
      when LoanFolder
        owner
      when Repayment
        owner.loan_folder
      when Stakeholder
        LoanFolder.find_by(applicant_id: owner.id) || LoanFolder.find_by(guarantor_id: owner.id)
      when Complaint
        owner.loan_folder
      else
        nil
      end
    end
  end
end
