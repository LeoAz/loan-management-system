module Notifications
  class AttachmentService
    def self.fetch(key)
      s3 = Aws::S3::Client.new
      bucket = ENV.fetch('AWS_BUCKET_NAME', 'scolaris-loan-documents')
      
      begin
        response = s3.get_object(bucket: bucket, key: key)
        response.body.read
      rescue Aws::S3::Errors::NoSuchKey
        Rails.logger.error "[AttachmentService] Fichier introuvable sur S3 : #{key}"
        nil
      rescue StandardError => e
        Rails.logger.error "[AttachmentService] Erreur lors de la récupération S3 : #{e.message}"
        nil
      end
    end
  end
end