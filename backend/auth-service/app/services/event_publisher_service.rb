class EventPublisherService
  def self.publish(event_type, action, data)
    message_payload = {
      event_type: event_type,
      action: action, # 'created', 'updated', 'deleted'
      data: data,
      metadata: {
        origin_service: 'auth-service',
        timestamp: Time.current.to_i
      }
    }.to_json

    begin
      raise "EVENT_BUS_QUEUE_URL is nil" if EVENT_BUS_QUEUE_URL.nil?
      Rails.logger.info "[SQS][AUTH] Envoi → queue=#{EVENT_BUS_QUEUE_URL} event=#{event_type} action=#{action} payload=#{data.inspect}"
      resp = $sqs_client.send_message({
        queue_url: EVENT_BUS_QUEUE_URL,
        message_body: message_payload
      })
      Rails.logger.info "[SQS][AUTH] OK message_id=#{resp.message_id}"
    rescue StandardError => e
      Rails.logger.error "[SQS][AUTH] Échec d'envoi: #{e.class} - #{e.message}"
    end
  end
end