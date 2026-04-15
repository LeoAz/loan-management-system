class EventWorker
  include Shoryuken::Worker

  shoryuken_options queue: "scolaris-events-queue", auto_delete: true

  def perform(_sqs_msg, body)
    $stdout.sync = true
    puts "📥 [EventWorker] Message reçu du SQS (body length: #{body.length})"
    begin
      data = JSON.parse(body)
      event_type = data["event_type"]
      action = data["action"]
      payload = data["data"] || data["payload"] || {}
      metadata = data["metadata"] || {}

      full_event_type = action ? "#{event_type}_#{action}" : event_type

      puts "--- 📥 Bus d'Événements : #{full_event_type} (Payload ID: #{payload['id'] || payload['external_id'] || 'N/A'}) ---"

      event_log = ::EventLog.create!(
        event_type: full_event_type,
        payload: payload,
        metadata: metadata.merge(processed_at: Time.current)
      )
      puts "💾 Archivé dans l'Event Store (ID: #{event_log.id})"

      dispatch_to_mailer(full_event_type, payload) if notification_required?(full_event_type)
      dispatch_to_file_service(full_event_type, payload) if file_processing_required?(full_event_type)
      dispatch_to_core_service(full_event_type, payload, data) if core_processing_required?(full_event_type)

      puts "✅ Fin du traitement"
    rescue => e
      puts "❌ Erreur EventWorker : #{e.message}"
      puts e.backtrace.first(10).join("\n")
    end
  end

  private

  def notification_required?(type)
    [ "LOAN_CREATED", "LOAN_SUBMITTED", "LOAN_APPROVED", "LOAN_REJECTED", "LOAN_CLOSED", "LOAN_APPLICATION_UPDATED", "COMPLAINT_SUBMITTED", "COMPLAINT_APPROVED", "COMPLAINT_REJECTED", "PAYMENT_OVERDUE" ].include?(type)
  end

  def file_processing_required?(type)
    [ "FILE_UPLOAD", "DOCUMENT_DELETED" ].include?(type)
  end

  def core_processing_required?(type)
    base_types = [ "DOCUMENT_UPLOADED", "LOAN_CREATED", "LOAN_SUBMITTED", "LOAN_APPROVED", "LOAN_REJECTED", "LOAN_CLOSED", "REPAYMENT_CREATED" ]
    sync_types = [ "user_created", "user_updated", "user_deleted", "country_created", "country_updated", "country_deleted" ]
    base_types.include?(type) || sync_types.include?(type)
  end

  def dispatch_to_mailer(type, payload)
    puts "➡️  Dispatch vers le Mailer Service pour : #{type}"
    ::SqsPublisher.publish(type, payload)
  end

  def dispatch_to_file_service(type, payload)
    puts "➡️  Dispatch vers le File Service pour : #{type}"
    ::SqsPublisher.publish_to_file_service(type, payload)
  end

  def dispatch_to_core_service(type, payload, original_data = nil)
    puts "➡️  Dispatch vers le Core Service pour : #{type}"
    ::SqsPublisher.publish_to_core_service(type, payload)
  end
end
