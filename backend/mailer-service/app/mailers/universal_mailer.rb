class UniversalMailer < ApplicationMailer
  layout "mailer"

  def send_notification(payload)
    @payload = payload.with_indifferent_access
    @metadata = @payload[:metadata] || {}
    @variables = @payload[:variables] || {}

    if @payload[:document_key].present?
      begin
        s3 = Aws::S3::Client.new(
          endpoint: ENV.fetch('AWS_ENDPOINT_URL', 'http://localstack:4566'),
          region: ENV.fetch('AWS_DEFAULT_REGION', 'us-east-1'),
          access_key_id: ENV.fetch('AWS_ACCESS_KEY_ID', 'test'),
          secret_access_key: ENV.fetch('AWS_SECRET_ACCESS_KEY', 'test'),
          force_path_style: true
        )
        response = s3.get_object(bucket: ENV.fetch('AWS_BUCKET_NAME', 'scolaris-loan-documents'), key: @payload[:document_key])
        attachments[@payload[:document_key].split('/').last] = response.body.read
      rescue => e
        Rails.logger.error "Erreur S3 : #{e.message}"
      end
    end

    tpl_path  = @payload[:template_path].presence || 'universal_mailer'
    tpl_name  = @payload[:template].presence || @payload[:type]
    recipient = @payload[:to].presence || @payload[:email]

    mail(
      to: recipient,
      subject: @payload[:subject] || "Notification Scolaris",
      template_path: tpl_path,
      template_name: tpl_name,
      content_type: 'text/html; charset=UTF-8'
    )
  end
end