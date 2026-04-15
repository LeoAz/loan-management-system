class SnsNotificationsController < ApplicationController
  # On ignore la vérification CSRF seulement si elle est définie
  skip_before_action :verify_authenticity_token, raise: false

  def create
    raw_body = request.body.read
    return render json: { error: 'Empty body' }, status: :bad_request if raw_body.blank?

    payload = JSON.parse(raw_body)
    sns_type = request.headers['x-amz-sns-message-type']

    case sns_type
    when 'SubscriptionConfirmation'
      handle_confirmation(payload)
    when 'Notification'
      handle_notification(payload)
    else
      render json: { error: 'Unknown type' }, status: :bad_request
    end
  rescue JSON::ParserError => e
    render json: { error: "Invalid JSON: #{e.message}" }, status: :bad_request
  end

  private

  def handle_confirmation(payload)
    confirmation_url = payload['SubscribeURL']

    # Correction pour Localstack dans Docker : remplacer toutes les variantes de localhost par localstack
    if Rails.env.development?
      confirmation_url = confirmation_url.gsub('localhost.localstack.cloud', 'localstack')
                                       .gsub('localhost', 'localstack')
                                       .gsub('127.0.0.1', 'localstack')
    end

    # Utilisation de Net::HTTP pour confirmer l'abonnement
    Net::HTTP.get(URI.parse(confirmation_url))
    
    Rails.logger.info "[SNS] Abonnement confirmé via : #{confirmation_url}"
    render json: { status: 'confirmed' }, status: :ok
  end

  def handle_notification(payload)
    # Le message réel est une chaîne JSON dans la clé 'Message'
    message_content = JSON.parse(payload['Message']) rescue payload['Message']

    # Envoi au worker Shoryuken (notification_worker) via SQS
    # On peut soit appeler le worker directement s'il supporte l'appel synchrone/Sidekiq
    # mais ici on utilise Shoryuken sur SQS.
    # Pour simplifier le test et la communication, on peut router vers le worker.
    
    NotificationWorker.new.perform(nil, message_content.to_json)

    Rails.logger.info "[SNS] Notification traitée par NotificationWorker"
    render json: { status: 'accepted' }, status: :ok
  end
end