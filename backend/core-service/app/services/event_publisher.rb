class EventPublisher
  TYPE_MAPPING = {
    "loan_folder_created"   => "LOAN_CREATED",
    "loan_folder_submitted" => "LOAN_SUBMITTED",
    "loan_folder_validated" => "LOAN_APPROVED",
    "loan_folder_rejected"  => "LOAN_REJECTED",
    "loan_folder_incomplete" => "LOAN_INCOMPLETE",
    "loan_folder_closed"    => "LOAN_CLOSED",
    "complaint_submitted"   => "COMPLAINT_SUBMITTED",
    "complaint_approved"   => "COMPLAINT_APPROVED",
    "complaint_rejected"   => "COMPLAINT_REJECTED"
  }.freeze

  def self.publish(event_type:, action:, data: {})
    type_key = action.present? ? "#{event_type}_#{action}" : event_type
    mapped_type = TYPE_MAPPING[type_key] || type_key.upcase
    mapped_type = mapped_type.chomp("_")
    # Normalisation pour FILE_UPLOAD (nomenclature un event/un handler attendu par le file-service)
    mapped_type = "FILE_UPLOAD" if ["FILE_UPLOAD", "DOCUMENT_UPLOAD", "FILE"].include?(mapped_type)
    mapped_type = "DOCUMENT_DELETED" if mapped_type == "DOCUMENT_DELETED" || (event_type == "DOCUMENT" && action == "DELETED")

    payload = data.deep_symbolize_keys

    # Si c'est une plainte, on récupère le dossier associé pour enrichir le payload
    if mapped_type.start_with?("COMPLAINT_") && payload[:loan_folder_id]
      loan = LoanFolder.find_by(id: payload[:loan_folder_id])
      if loan
        payload[:folder_number]     ||= loan.folder_number
        payload[:amount_requested]  ||= loan.amount_requested
        payload[:amount]            ||= loan.amount_requested
        payload[:country_id]        ||= loan.country_id
        payload[:country_name]      ||= loan.country&.name
        payload[:applicant_name]    ||= "#{loan.applicant&.first_name} #{loan.applicant&.last_name}"
        payload[:applicant_email]   ||= loan.applicant&.email
        payload[:applicant_phone]   ||= loan.applicant&.phone
      end

      # Mapping du commentaire admin pour les plaintes rejetées vers le champ attendu par le mailer
      if mapped_type == "COMPLAINT_REJECTED" && payload[:id]
        complaint = Complaint.unscoped.find_by(id: payload[:id])
        payload[:rejection_comment] ||= complaint.admin_comment if complaint
      end

      # Enrichissement pour COMPLAINT_SUBMITTED avec la pièce jointe
      if mapped_type == "COMPLAINT_SUBMITTED" && payload[:id]
        complaint = Complaint.find_by(id: payload[:id])
        if complaint && (doc = complaint.documents.first)
          file_data = FileServiceClient.fetch_download_url(doc.file_service_identifier, :raw)
          payload[:document_key] = file_data['s3_key'] if file_data && file_data['s3_key']
        end
      end
    end

    if payload[:id] && (loan = LoanFolder.find_by(id: payload[:id]))
      payload[:folder_number]     ||= loan.folder_number
      payload[:amount_requested]  ||= loan.amount_requested
      payload[:amount]            ||= loan.amount_requested
      payload[:country_id]        ||= loan.country_id
      payload[:country_name]      ||= loan.country&.name
      payload[:applicant_name]    ||= "#{loan.applicant&.first_name} #{loan.applicant&.last_name}"
      payload[:applicant_email]   ||= loan.applicant&.email
      payload[:applicant_phone]   ||= loan.applicant&.phone
      payload[:status]            ||= loan.status
      payload[:rejection_comment] ||= loan.rejection_comment if loan.rejected?
    end

    if mapped_type == "LOAN_SUBMITTED" || mapped_type == "LOAN_CREATED"
      # Super Admins (toujours notifiés)
      super_admins = User.where(role: :super_admin).pluck(:email)

      # Admins et Superviseurs du pays concerné
      country_staff = []
      if payload[:country_id]
        country_staff = User.joins(:countries)
                            .where(role: [ :administrator, :supervisor ], countries: { id: payload[:country_id] })
                            .pluck(:email)
      end

      payload[:admin_recipients] = (super_admins + country_staff).uniq
    end

    if mapped_type == "COMPLAINT_SUBMITTED"
      super_admins = User.where(role: :super_admin).pluck(:email)

      country_staff = []
      if payload[:country_id]
        country_staff = User.joins(:countries)
                            .where(role: [ :administrator, :supervisor ], countries: { id: payload[:country_id] })
                            .pluck(:email)
      end

      payload[:admin_recipients] = (super_admins + country_staff).uniq
    end

    sqs = Aws::SQS::Client.new(
      endpoint: ENV.fetch("AWS_SQS_ENDPOINT", "http://localstack:4566"),
      region: ENV.fetch("AWS_DEFAULT_REGION", "us-east-1"),
      access_key_id: ENV.fetch("AWS_ACCESS_KEY_ID", "test"),
      secret_access_key: ENV.fetch("AWS_SECRET_ACCESS_KEY", "test")
    )

    # On ne publie PAS sur la queue principale pour les événements traités par le file-service
    # car on veut envoyer DIRECTEMENT à la file du file-service pour traitement
    is_direct_file_event = (mapped_type == "DOCUMENT_DELETED" || mapped_type == "FILE_UPLOAD")

    queue_url = ENV.fetch("AWS_EVENTS_QUEUE_URL", "http://localstack:4566/000000000000/scolaris-events-queue")

    # Correction pour Localstack: s'assurer que l'hôte 'localstack' est utilisé à l'intérieur du réseau docker
    if ENV["RAILS_ENV"] == "development" && queue_url.to_s.include?("localhost.localstack.cloud")
      queue_url = queue_url.gsub("sqs.us-east-1.localhost.localstack.cloud", "localstack")
    end

    if is_direct_file_event
      file_queue_url = ENV.fetch("AWS_FILE_UPLOADS_QUEUE_URL", "http://localstack:4566/000000000000/scolaris-file-uploads-queue")
      sqs.send_message(queue_url: file_queue_url, message_body: { event_type: mapped_type, payload: payload }.to_json)
      Rails.logger.info "📤 [Core] Event publié (File-Service): #{mapped_type} (URL: #{file_queue_url})"
      return
    end

    internal_queue_url = ENV["AWS_INTERNAL_EVENTS_QUEUE_URL"]

    body = {
      event_type: mapped_type,
      payload: payload
    }.to_json

    sqs_params = {
      queue_url: queue_url.to_s,
      message_body: body
    }

    if queue_url.to_s.include?(".fifo")
      sqs_params[:message_group_id] = payload[:folder_number].to_s.presence || mapped_type
      sqs_params[:message_deduplication_id] = Digest::SHA256.hexdigest("#{mapped_type}-#{payload[:id]}-#{payload[:status]}-#{Time.current.to_f}")
    end

    # 1. Publication vers la file externe choisie (Bus ou Direct File Service)
    res = sqs.send_message(sqs_params)
    Rails.logger.info "📤 [Core] Event publié (Externe): #{mapped_type} (URL: #{queue_url}, MsgId: #{res.message_id})"

    # 2. Publication vers la file interne (Core internal)
    if internal_queue_url.present?
      # Pour la file interne, on garde le format 'data' attendu par le dispatcher interne du Core si besoin
      # mais comme on a mis à jour le dispatcher pour accepter les deux, 'payload' est OK.
      internal_params = {
        queue_url: internal_queue_url.to_s,
        message_body: body
      }
      if internal_queue_url.to_s.include?(".fifo")
        internal_params[:message_group_id] = payload[:folder_number].to_s.presence || mapped_type
        internal_params[:message_deduplication_id] = Digest::SHA256.hexdigest("internal-#{mapped_type}-#{payload[:id]}-#{Time.current.to_f}")
      end
      sqs.send_message(internal_params)
      Rails.logger.info "📤 [Core] Event publié (Interne): #{mapped_type} (URL: #{internal_queue_url})"
    end
  rescue => e
    Rails.logger.error "❌ [Core] EventPublisher error: #{e.message}"
  end
end
