module Events::Handlers
  class DocumentUploadHandler
    MAX_WAIT_ATTEMPTS = 10
    WAIT_INTERVAL = 0.5

    def self.call(payload)
      temp_path = payload["temp_path"]
      full_path = Rails.root.join("tmp", "uploads", temp_path)

      Rails.logger.info "🔍 [DocumentUploadHandler] Début traitement - temp_path: #{temp_path}"

      wait_for_file(full_path)
      return unless File.exist?(full_path)

      s3_key = generate_s3_key(payload)
      upload_to_s3(full_path, s3_key, payload["content_type"])

      document = create_or_update_document(payload, s3_key)

      if document&.save
        Rails.logger.info "✅ [DocumentUploadHandler] Document #{document.id} enregistré avec succès"

        cleanup_temp_file(full_path)
        emit_document_uploaded(document, payload)
      else
        Rails.logger.error "❌ [DocumentUploadHandler] Erreur d'enregistrement: #{document&.errors&.full_messages&.join(', ')}"
      end
    rescue => e
      Rails.logger.error "❌ [DocumentUploadHandler] Erreur critique: #{e.message}"
      Rails.logger.error e.backtrace.first(5).join("\n")
    end

    class << self
      def wait_for_file(full_path)
        attempts = 0
        until File.exist?(full_path) || attempts >= MAX_WAIT_ATTEMPTS
          attempts += 1
          Rails.logger.warn "⏳ [DocumentUploadHandler] Fichier non trouvé, tentative #{attempts}/#{MAX_WAIT_ATTEMPTS}: #{full_path}"
          sleep(WAIT_INTERVAL)
        end

        unless File.exist?(full_path)
          log_available_files
          Rails.logger.error "❌ [DocumentUploadHandler] Fichier introuvable: #{full_path}"
        end
      end

      def log_available_files
        files = Dir.glob(Rails.root.join("tmp", "uploads", "*")).map { |f| File.basename(f) }
        Rails.logger.error "📁 [DocumentUploadHandler] Fichiers disponibles: #{files.inspect}"
      end

      def generate_s3_key(payload)
        PathGenerator.call(
          country: payload["country"],
          year: payload["year"] || Time.current.year.to_s,
          reference_id: payload["reference_id"],
          filename: payload["filename"]
        )
      end

      def upload_to_s3(file_path, s3_key, content_type)
        File.open(file_path, "rb") do |file|
          S3_CLIENT.put_object(
            bucket: ENV.fetch("AWS_BUCKET_NAME"),
            key: s3_key,
            body: file,
            content_type: content_type
          )
        end
        Rails.logger.info "✅ [DocumentUploadHandler] Fichier uploadé sur S3: #{s3_key}"
      end

      def create_or_update_document(payload, s3_key)
        document = find_existing_document(payload["document_id"])
        document ||= build_new_document(payload)

        document.assign_attributes(
          s3_key: s3_key,
          status: "uploaded",
          metadata: payload["metadata"] || {}
        )

        document
      end

      def find_existing_document(document_id)
        return nil unless document_id
        Document.find_by(id: document_id)
      end

      def build_new_document(payload)
        Document.new(
          country: payload["country"],
          year: payload["year"] || Time.current.year.to_s,
          reference_id: payload["reference_id"],
          filename: payload["filename"],
          content_type: payload["content_type"],
          metadata: payload["metadata"] || {}
        )
      end

      def cleanup_temp_file(file_path)
        FileUtils.rm(file_path)
        Rails.logger.info "🗑️ [DocumentUploadHandler] Fichier temporaire supprimé: #{file_path}"
      end

      def emit_document_uploaded(document, payload)
        document_uploaded_payload = {
          file_service_identifier: document.id,
          filename: document.filename,
          s3_key: document.s3_key,
          status: document.status,
          owner_type: payload.dig("metadata", "owner_type"),
          owner_id: payload.dig("metadata", "owner_id"),
          category: payload.dig("metadata", "category")
        }.compact

        Events::Emitter.call("DOCUMENT_UPLOADED", document_uploaded_payload)
      end
    end
  end
end
