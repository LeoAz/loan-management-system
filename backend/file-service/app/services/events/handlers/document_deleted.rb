module Events::Handlers
  class DocumentDeleted
    def self.call(payload)
      document_id = payload['file_service_identifier']
      
      document = Document.find_by(id: document_id)
      
      # Si on ne trouve pas par ID, on peut essayer de passer par des métadonnées si présentes 
      # (Optionnel : ici on renforce juste la robustesse de l'idempotence)
      
      unless document
        Rails.logger.warn "⚠️ [DocumentDeleted] Document non trouvé dans File Service : #{document_id}. L'opération est peut-être déjà terminée."
        return
      end

      # 1. Suppression de l'objet dans S3
      begin
        s3 = Aws::S3::Client.new(
          endpoint: ENV.fetch('AWS_ENDPOINT_URL', 'http://localstack:4566'),
          region: ENV.fetch('AWS_REGION', 'us-east-1'),
          access_key_id: ENV.fetch('AWS_ACCESS_KEY_ID', 'test'),
          secret_access_key: ENV.fetch('AWS_SECRET_ACCESS_KEY', 'test'),
          force_path_style: true
        )
        s3.delete_object(
          bucket: ENV.fetch('AWS_BUCKET_NAME'),
          key: document.s3_key
        )
        Rails.logger.info "✅ [DocumentDeleted] Objet S3 supprimé : #{document.s3_key}"
      rescue Aws::S3::Errors::NoSuchKey
        Rails.logger.info "ℹ️ [DocumentDeleted] Objet S3 déjà absent : #{document.s3_key}"
      rescue => e
        Rails.logger.error "❌ [DocumentDeleted] Erreur lors de la suppression S3 : #{e.message}"
      end

      # 2. Suppression de l'enregistrement en base de données
      document.destroy
      Rails.logger.info "✅ [DocumentDeleted] Document #{document_id} supprimé de la DB File Service"
    end
  end
end
