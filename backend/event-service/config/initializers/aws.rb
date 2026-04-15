# Configure AWS SDK for Localstack in development
if Rails.env.development?
  Aws.config.update(
    endpoint: ENV.fetch('AWS_SQS_ENDPOINT', 'http://localstack:4566'),
    region: ENV.fetch('AWS_DEFAULT_REGION', 'us-east-1'),
    access_key_id: ENV.fetch('AWS_ACCESS_KEY_ID', 'test'),
    secret_access_key: ENV.fetch('AWS_SECRET_ACCESS_KEY', 'test')
  )
end
