require 'aws-sdk-sqs'

Aws.config.update({
  region: ENV.fetch('AWS_DEFAULT_REGION', 'us-east-1'),
  endpoint: ENV.fetch('AWS_SQS_ENDPOINT', 'http://localstack:4566'),
  access_key_id: ENV.fetch('AWS_ACCESS_KEY_ID', 'test'),
  secret_access_key: ENV.fetch('AWS_SECRET_ACCESS_KEY', 'test'),
})

sqs_client = Aws::SQS::Client.new

Shoryuken.configure_server do |config|
  config.sqs_client = sqs_client
  puts "✅ Shoryuken Server configuré pour Localstack"
end

Shoryuken.configure_client do |config|
  config.sqs_client = sqs_client
end