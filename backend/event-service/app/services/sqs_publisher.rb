class SqsPublisher
  def self.publish(action, payload)
    client = Aws::SQS::Client.new(
      endpoint: ENV.fetch('AWS_SQS_ENDPOINT', 'http://localstack:4566'),
      region: ENV.fetch('AWS_DEFAULT_REGION', 'us-east-1'),
      access_key_id: ENV.fetch('AWS_ACCESS_KEY_ID', 'test'),
      secret_access_key: ENV.fetch('AWS_SECRET_ACCESS_KEY', 'test')
    )

    queue_url = ENV.fetch('AWS_MAILER_QUEUE_URL', 'http://localstack:4566/000000000000/scolaris-mailer-queue')

    sqs_params = {
      queue_url: queue_url,
      message_body: { 
        event_type: action,
        payload: payload 
      }.to_json
    }

    if queue_url.include?('.fifo')
      sqs_params[:message_group_id] = payload['folder_number'] || action
      sqs_params[:message_deduplication_id] = Digest::SHA256.hexdigest("#{action}-#{payload['id']}-#{Time.current.to_f}")
    end

    client.send_message(sqs_params)
    puts "📤 Message publié vers la file Mailer"
  rescue => e
    puts "❌ Erreur SqsPublisher : #{e.message}"
  end

  def self.publish_to_file_service(action, payload)
    client = Aws::SQS::Client.new(
      endpoint: ENV.fetch('AWS_SQS_ENDPOINT', 'http://localstack:4566'),
      region: ENV.fetch('AWS_DEFAULT_REGION', 'us-east-1'),
      access_key_id: ENV.fetch('AWS_ACCESS_KEY_ID', 'test'),
      secret_access_key: ENV.fetch('AWS_SECRET_ACCESS_KEY', 'test')
    )

    queue_url = ENV.fetch('AWS_FILE_QUEUE_URL', 'http://localstack:4566/000000000000/scolaris-file-uploads-queue')

    client.send_message(
      queue_url: queue_url,
      message_body: { 
        event_type: action,
        payload: payload 
      }.to_json
    )
    puts "📤 Message publié vers la file File Service"
  rescue => e
    puts "❌ Erreur SqsPublisher (File Service) : #{e.message}"
  end

  def self.publish_to_core_service(action, payload)
    client = Aws::SQS::Client.new(
      endpoint: ENV.fetch('AWS_SQS_ENDPOINT', 'http://localstack:4566'),
      region: ENV.fetch('AWS_DEFAULT_REGION', 'us-east-1'),
      access_key_id: ENV.fetch('AWS_ACCESS_KEY_ID', 'test'),
      secret_access_key: ENV.fetch('AWS_SECRET_ACCESS_KEY', 'test')
    )

    queue_url = ENV.fetch('AWS_CORE_INTERNAL_QUEUE_URL', 'http://localstack:4566/000000000000/scolaris-core-internal-events')

    client.send_message(
      queue_url: queue_url,
      message_body: { 
        event_type: action,
        data: payload # Core dispatcher expects 'data'
      }.to_json
    )
    puts "📤 Message publié vers la file Core Internal Service"
  rescue => e
    puts "❌ Erreur SqsPublisher (Core Internal Service) : #{e.message}"
  end
end