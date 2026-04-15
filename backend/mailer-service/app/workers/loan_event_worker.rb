class LoanEventWorker
  include Shoryuken::Worker

  shoryuken_options queue: "scolaris-mailer-queue", auto_delete: true

  def perform(_sqs_msg, body)
    $stdout.sync = true
    data = JSON.parse(body)

    event_type = data["event_type"]
    payload    = data["payload"] || data

    case event_type
    when "LOAN_CREATED", "LOAN_SUBMITTED", "LOAN_APPROVED", "LOAN_REJECTED", "LOAN_CLOSED", "LOAN_INCOMPLETE"
      handle_loan_event(event_type, payload)
    when "COMPLAINT_SUBMITTED", "COMPLAINT_APPROVED", "COMPLAINT_REJECTED"
      handle_complaint_event(event_type, payload)
    when "PAYMENT_OVERDUE"
      handle_payment_reminder(payload)
    else
      Rails.logger.info "ℹ️ [MAILER] Événement ignoré: #{event_type}"
    end
  rescue => e
    Rails.logger.error "❌ [MAILER-SERVICE] Erreur : #{e.message}"
  end

  private

  def handle_loan_event(type, payload)
    subject = case type
    when "LOAN_CREATED"   then "Nouveau dossier de prêt créé #{payload['folder_number']}"
    when "LOAN_SUBMITTED" then "Nouvelle demande de prêt #{payload['folder_number']} - #{payload['amount_requested']} #{payload['currency'] || 'XOF'}"
    when "LOAN_APPROVED"  then "Félicitations ! Prêt validé #{payload['folder_number']} - #{payload['amount_requested']} #{payload['currency'] || 'XOF'}"
    when "LOAN_REJECTED"  then "Demande de prêt rejetée #{payload['folder_number']}"
    when "LOAN_INCOMPLETE" then "Dossier incomplet - Action requise #{payload['folder_number']}"
    when "LOAN_CLOSED"    then "Dossier clôturé #{payload['folder_number']}"
    end

    template = case type
    when "LOAN_CREATED", "LOAN_SUBMITTED" then "loan_submitted"
    when "LOAN_APPROVED"  then "loan_approved"
    when "LOAN_REJECTED"  then "loan_rejected"
    when "LOAN_INCOMPLETE" then "loan_incomplete"
    else
      Rails.logger.warn "⚠️ [MAILER] Événement prêt non géré: #{type}"
      return
    end

    recipients = payload["admin_recipients"] || [ ENV["DEFAULT_NOTIFICATION_EMAIL"].presence || "dev@scolaris.local" ]
    
    # Ajouter l'email de l'utilisateur s'il est présent
    recipients << payload["applicant_email"] if payload["applicant_email"].present?
    recipients.uniq!

    recipients.each do |recipient|
      UniversalMailer.send_notification({
        to: recipient,
        subject: subject,
        template_path: "loan_mailer",
        template: template,
        variables: payload
      }).deliver_now
      Rails.logger.info "✅ [MAILER] Notification envoyée à #{recipient} pour : #{subject} (template: #{template})"
    end
  end

  def handle_complaint_event(type, payload)
    subject = case type
    when "COMPLAINT_SUBMITTED" then "Nouvelle demande de résiliation #{payload['folder_number']}"
    when "COMPLAINT_APPROVED"  then "Résiliation approuvée #{payload['folder_number']}"
    when "COMPLAINT_REJECTED"  then "Résiliation rejetée #{payload['folder_number']}"
    end

    template = case type
    when "COMPLAINT_SUBMITTED" then "complaint_submitted"
    when "COMPLAINT_APPROVED"  then "complaint_approved"
    when "COMPLAINT_REJECTED"  then "complaint_rejected"
    else
      Rails.logger.warn "⚠️ [MAILER] Événement résiliation non géré: #{type}"
      return
    end

    recipients = payload["admin_recipients"] || [ ENV["DEFAULT_NOTIFICATION_EMAIL"].presence || "dev@scolaris.local" ]

    recipients.each do |recipient|
      UniversalMailer.send_notification({
        to: recipient,
        subject: subject,
        template_path: "loan_mailer",
        template: template,
        variables: payload,
        document_key: payload["document_key"]
      }).deliver_now
      Rails.logger.info "✅ [MAILER] Notification envoyée à #{recipient} pour : #{subject}"
    end
  end

  def handle_payment_reminder(payload)
    subject = "Rappel de paiement impayé - Dossier #{payload['folder_number']}"
    template = "payment_overdue"

    recipients = []
    recipients << payload["applicant_email"] if payload["applicant_email"].present?
    recipients << payload["guarantor_email"] if payload["guarantor_email"].present?
    recipients.uniq!

    if recipients.empty?
      Rails.logger.warn "⚠️ [MAILER] Aucun destinataire pour le rappel de paiement #{payload['folder_number']}"
      return
    end

    recipients.each do |recipient|
      UniversalMailer.send_notification({
        to: recipient,
        subject: subject,
        template_path: "loan_mailer",
        template: template,
        variables: payload
      }).deliver_now
      Rails.logger.info "✅ [MAILER] Relance de paiement envoyée à #{recipient} pour le dossier : #{payload['folder_number']}"
    end
  end
end
