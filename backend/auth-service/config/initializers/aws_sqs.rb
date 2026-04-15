require 'aws-sdk-sqs'

begin
  endpoint = ENV['AWS_ENDPOINT_URL'] || 'http://localstack:4566'
  $sqs_client = Aws::SQS::Client.new(
    endpoint: endpoint,
    region: ENV['AWS_REGION'] || 'us-east-1',
    access_key_id: ENV['AWS_ACCESS_KEY_ID'] || 'test',
    secret_access_key: ENV['AWS_SECRET_ACCESS_KEY'] || 'test'
    # force_path_style est souvent géré via des plugins ou n'est pas supporté directement par Aws::SQS::Client de cette manière
  )
  
  # Récupérer l'URL de la queue
  queue_name = 'scolaris-events-queue'
  begin
    # On force l'usage de l'endpoint configuré pour construire l'URL de la queue si on est en localstack
    resp = $sqs_client.get_queue_url(queue_name: queue_name)
    queue_url = resp.queue_url
    
    # Si on est dans Docker, on remplace l'hôte si nécessaire
    if endpoint.include?('localstack')
      queue_url = queue_url.gsub(/https?:\/\/[^\/]+/, endpoint)
    end
    
    EVENT_BUS_QUEUE_URL = ENV['AWS_EVENTS_QUEUE_URL'] || queue_url
    Rails.logger.info "[SQS] Client initialisé sur #{endpoint}. Queue: #{EVENT_BUS_QUEUE_URL}"
  rescue Aws::SQS::Errors::NonExistentQueue
    Rails.logger.error "[SQS] La queue #{queue_name} n'existe pas."
    EVENT_BUS_QUEUE_URL = nil
  end
rescue StandardError => e
  Rails.logger.error "[SQS] Erreur d'initialisation : #{e.message}"
end