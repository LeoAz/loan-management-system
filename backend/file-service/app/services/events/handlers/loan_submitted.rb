module Events
  module Handlers
    class LoanSubmitted
      def self.call(payload)
        folder_number = payload['folder_number'] || payload[:folder_number] || payload['id'] || payload[:id]
        country_name  = payload['country_name'] || payload[:country_name]
        timestamp     = Time.now.utc.iso8601

        key = if folder_number
                "markers/loan_submitted_#{folder_number}.txt"
              else
                "markers/loan_submitted_#{SecureRandom.uuid}.txt"
              end

        content_lines = [
          "Event: LOAN_SUBMITTED",
          "Folder: #{folder_number}",
          "Country: #{country_name}",
          "At: #{timestamp}"
        ].join("\n")

        s3 = Aws::S3::Client.new(
          endpoint: ENV['AWS_S3_ENDPOINT'],
          region: ENV.fetch('AWS_DEFAULT_REGION', 'us-east-1'),
          access_key_id: ENV.fetch('AWS_ACCESS_KEY_ID', 'test'),
          secret_access_key: ENV.fetch('AWS_SECRET_ACCESS_KEY', 'test'),
          force_path_style: true
        )

        bucket = ENV.fetch('AWS_BUCKET_NAME')
        s3.put_object(bucket: bucket, key: key, body: content_lines)
        Rails.logger.info "🧩 [LoanSubmitted] Marqueur S3 uploadé -> s3://#{bucket}/#{key}"
      rescue => e
        Rails.logger.error "❌ [LoanSubmitted] Échec upload S3: #{e.message}"
      end
    end
  end
end
