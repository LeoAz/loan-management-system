class PublishEventJob
  include Sidekiq::Job

  sidekiq_options queue: 'event', retry: 3

  def perform(event_type, payload)
    message_body = {
      event_type: event_type,
      payload: payload,
      occurred_at: Time.now.utc
    }.to_json

    begin
      response = SNS_CLIENT.publish({
        topic_arn: "arn:aws:sns:us-east-1:000000000000:scolaris-events",
        message: message_body,
        message_attributes: {
          "event_type" => {
            string_value: event_type,
            data_type: "String"
          }
        }
      })

      Rails.logger.info "📢 [EVENT-SERVICE] Événement '#{event_type}' publié avec succès (MessageID: #{response.message_id})"
    rescue Aws::SNS::Errors::ServiceError => e
      Rails.logger.error "❌ [EVENT-SERVICE] Erreur SNS pour '#{event_type}': #{e.message}"
      raise e
    end
  end
end