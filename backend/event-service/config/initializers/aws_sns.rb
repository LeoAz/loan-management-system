require 'aws-sdk-sns'

SNS_CLIENT = Aws::SNS::Client.new(
  region: ENV.fetch('AWS_REGION', 'us-east-1'),
  access_key_id: ENV.fetch('AWS_ACCESS_KEY_ID', 'test'),
  secret_access_key: ENV.fetch('AWS_SECRET_ACCESS_KEY', 'test'),
  endpoint: ENV.fetch('AWS_ENDPOINT', 'http://localstack:4566'),
)