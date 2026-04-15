class NotificationWorker
  include Shoryuken::Worker

  shoryuken_options queue: "scolaris-notification-queue", auto_delete: true

  def perform(_sqs_msg, body)
    $stdout.sync = true
    data = JSON.parse(body) rescue {}

    notification_type = data["type"] || data["notification_type"] # 'WHATSAPP' or 'SMS'
    payload = data["payload"] || data
    recipient = data["recipient"] || payload["phone_number"] || payload["applicant_phone"]
    message = data["message"]

    case notification_type
    when "WHATSAPP"
      handle_whatsapp_notification(recipient, message, payload)
    when "SMS"
      handle_sms_notification(recipient, message, payload)
    else
      # Support legacy events if needed, or just log
      event_type = data["event_type"]
      if event_type
        handle_event_notification(event_type, payload)
      else
        Rails.logger.info "ℹ️ [NOTIFICATION] Événement ignoré ou type inconnu : #{notification_type || event_type}"
      end
    end
  rescue => e
    Rails.logger.error "❌ [NOTIFICATION-SERVICE] Erreur : #{e.message}"
    Rails.logger.error e.backtrace.join("\n")
  end

  private

  def handle_whatsapp_notification(recipient, message, payload)
    return unless recipient.present?
    
    message ||= "Notification SCOLARIS : #{payload['event_type']}"
    Rails.logger.info "📱 [WHATSAPP] Envoi à #{recipient} : #{message}"
    # Ici, l'intégration réelle avec Twilio ou une autre API WhatsApp
    # WhatsAppService.send_message(recipient, message)
    
    # Simulation de succès
    Rails.logger.info "✅ [WHATSAPP] Message envoyé avec succès à #{recipient}"
  end

  def handle_sms_notification(recipient, message, payload)
    return unless recipient.present?
    
    message ||= "Notification SCOLARIS : #{payload['event_type']}"
    Rails.logger.info "💬 [SMS] Envoi à #{recipient} : #{message}"
    # Ici, l'intégration réelle avec Twilio ou un autre fournisseur SMS
    # SmsService.send_message(recipient, message)
    
    # Simulation de succès
    Rails.logger.info "✅ [SMS] Message envoyé avec succès à #{recipient}"
  end

  def handle_event_notification(event_type, payload)
    # Exemple de gestion automatique basée sur les événements existants
    message = case event_type
    when "LOAN_APPROVED"
      "Félicitations ! Votre prêt #{payload['folder_number']} a été approuvé."
    when "PAYMENT_OVERDUE"
      "Rappel : Votre paiement pour le dossier #{payload['folder_number']} est en retard."
    else
      "Notification SCOLARIS : #{event_type}"
    end

    recipient = payload["phone_number"] || payload["applicant_phone"]
    
    if recipient.present?
      # Par défaut on envoie sur les deux ou un seul selon la logique métier
      handle_whatsapp_notification(recipient, message, payload)
      handle_sms_notification(recipient, message, payload)
    else
      Rails.logger.warn "⚠️ [NOTIFICATION] Aucun numéro de téléphone trouvé pour l'événement #{event_type}"
    end
  end
end
