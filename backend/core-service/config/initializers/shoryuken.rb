require 'aws-sdk-sqs'

sqs_options = {
  region: ENV.fetch('AWS_REGION', 'us-east-1'),
  endpoint: ENV.fetch('AWS_SQS_ENDPOINT', 'http://localstack:4566'),
  access_key_id: ENV.fetch('AWS_ACCESS_KEY_ID', 'test'),
  secret_access_key: ENV.fetch('AWS_SECRET_ACCESS_KEY', 'test'),
  verify_checksums: false
}

sqs_client = Aws::SQS::Client.new(sqs_options)

Shoryuken.configure_server do |config|
  config.sqs_client = sqs_client
  Shoryuken.logger.level = Logger::INFO

  puts "✅ Shoryuken Server configuré pour le Core Service"
  puts "📍 Endpoint: #{sqs_options[:endpoint]}"
end

Shoryuken.configure_client do |config|
  config.sqs_client = sqs_client
end