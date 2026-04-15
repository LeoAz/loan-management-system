module Events::Handlers
  class S3UploadHandler
    def self.call(data)
      return unless data['Records']

      data['Records'].each do |record|
        raw_key = record.dig('s3', 'object', 'key')
        next unless raw_key

        s3_key = CGI.unescape(raw_key)
        document = Document.find_by(s3_key: s3_key)

        unless document
          Rails.logger.info "ℹ️ [S3UploadHandler] Fichier ignoré (pas de record en DB) : #{s3_key}"
          next
        end

        if document.status == 'processing' || document.status == 'pending'
          document.update!(status: 'uploaded')
          Rails.logger.info "✅ [S3UploadHandler] Document #{document.id} marqué comme 'uploaded'"

          if s3_key.downcase.end_with?('.docx')
            PdfGeneratorWorker.perform_async(document.id)
            Rails.logger.info "⚙️ [S3UploadHandler] Conversion PDF lancée pour #{document.id}"
          end
        end
      end
    rescue => e
      Rails.logger.error "❌ [S3UploadHandler] Erreur lors du traitement : #{e.message}"
    end
  end
end